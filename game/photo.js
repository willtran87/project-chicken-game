// The winning photograph. When a bird you bred takes the Golden Egg, the family
// it came from lines up in front of your barn: the champion with the egg, the
// parents behind, and the grandparents at the back. Nobody holds still until
// the flash goes off. The cards with the names are laid out first, and the
// picture is drawn to fit them.
(() => {
'use strict';
const C=CTL,U=C.ui,F=C.finaleArt,A=C.photoArt,S=C.studio,{clamp,smooth}=C.barnArt,{btn,esc}=U;
const {ceil,floor,max,min,round,sqrt}=Math;
const FLASH=1.5,SET=4.2,even=v=>max(2,round(v/2)*2);

// ---- Who is in it, nearest first: the champion, two parents, four grandparents.
const role=(b,i)=>i===1?(b.sex==='H'?'Mother':'Father'):i?(b.sex==='H'?'Grandma':'Grandpa'):'Champion';
function family(s){
  const rows=[],seen=new Set();
  let row=[s.owners[0].goldenBird];
  for(let i=0;i<3&&row.length;i++){
    row=[...new Set(row)].filter(id=>s.birds[id]&&!seen.has(id));
    row.forEach(id=>seen.add(id));
    if(row.length)rows.push(row.map(id=>s.birds[id]));
    row=row.flatMap(id=>s.birds[id].parents||[]);
  }
  return rows;
}
function words(s,champ){
  const m=s.goldenMatch,o=s.owners[0];
  if(!m)return champ.name+' won the Crown Final for '+o.farm+'.';
  const first=m.a===0,score=first?m.score:3-m.score;
  return `${champ.name} beat ${m.names[first?1:0]} of ${m.farms[first?1:0]} ${score}–${3-score} in the season ${m.season} Crown Final.`;
}

// ---- Pictures come from the art workers. One that is not here yet is null.
const store=new Map(),asked=new Set();
let live=null,raf=0,busy=false;
function picture(kind,args){
  const key=kind+JSON.stringify(args),known=store.get(key);
  if(known)return known;
  const make=()=>{const c=(kind==='photo'?A:F).draw(args);store.set(key,c);return c};
  if(S.strict())return make();
  if(asked.has(key))return null;
  asked.add(key);
  if(S.order('photo:'+key,kind,()=>args,image=>{
    asked.delete(key);
    if(!live)return image?.close?.();
    if(image)store.set(key,image);else if(image===null)make();
    wake();
  },'urgent'))return null;
  asked.delete(key);
  // Nobody to ask, so the page makes one itself each frame.
  if(busy)return null;
  busy=true;
  return make();
}
function forget(){for(const im of store.values())im.close?.();store.clear()}

// ---- Where everything goes, in drawn pixels.
function plan(L){
  const {frame,canvas}=L,ratio=window.devicePixelRatio||1,box=frame.getBoundingClientRect(),k=max(1,round(sqrt(innerWidth*innerHeight*ratio*ratio/4e5))),q=k/ratio;
  const w=ceil(box.width/q),h=ceil(box.height/q),at=el=>{const r=el.getBoundingClientRect();return {x:round((r.left-box.left)/q),y:round((r.top-box.top)/q),w:round(r.width/q),h:round(r.height/q)}};
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  canvas.style.width=w*q+'px';canvas.style.height=h*q+'px';
  const b=max(4,round(min(w,h)*.026)),iw=w-2*b,ih=h-2*b,u=round(clamp(min(iw/620,ih/300),.34,4)*100)/100,sign=at(frame.querySelector('.phSign'));
  const cards=[...frame.querySelectorAll('.phRow')].map(row=>[...row.children].map(li=>({cell:at(li),card:at(li.querySelector('.phName')),id:+li.querySelector('.phName').dataset.do.split(':')[1]})));
  // Highest row first, as on the page. Each stands on hay that its cards hang from.
  const steps=cards.map((row,i)=>{
    const y=min(...row.map(c=>c.card.y))-round(5*u),last=i===cards.length-1,mid=round(w/2);
    const reach=last&&cards.length>1?max(row[0].card.w/2+16*u,104*u):max(...row.map(c=>Math.abs(c.cell.x+c.cell.w/2-mid)))+min(row[0].cell.w/2,82*u)+4*u;
    return {y,x0:max(b-4,round(mid-reach)),x1:min(w-b+4,round(mid+reach)),end:h};
  });
  const birds=[];
  let egg=null;
  cards.forEach((row,i)=>{
    const star=i===cards.length-1,mid=w/2,roof=b+34*u,above=steps[i-1];
    const sizes=row.map(c=>{
      const x=round(c.cell.x+c.cell.w/2),under=Math.abs(x-mid)<sign.w/2+34*u,over=above&&cards[i-1].some(o=>Math.abs(o.card.x+o.card.w/2-x)<o.card.w/2+(star?46:26)*u);
      // Heads may come up past the row behind, but not over a name.
      const top=above?over?max(...cards[i-1].map(o=>o.card.y+o.card.h)):above.y-24*u:under?sign.y+sign.h:roof,air=steps[i].y-top;
      return min(air/.72,star?iw*.6:c.cell.w*(row.length>2?1.5:1.1),(star?230:row.length>2?170:200)*u);
    });
    row.forEach(c=>{
      const n=even(min(...sizes)),x=round(c.cell.x+c.cell.w/2),side=x<w/2-4?1:x>w/2+4?-1:.6;
      birds.push({b:L.s.birds[c.id],n,x:star?x-round(n*.2):x,y:steps[i].y+round(3*u),side,star,late:birds.length});
      if(star){const m=even(n*.5);egg={n:m,x:x+round(n*.4),y:steps[i].y+round(3*u)}}
    });
  });
  const hex=C.modes?.scarfColors?.[(L.s.owners[0].scarf||0)&7]?.hex||'#0998b7';
  return {w,h,b,iw,ih,u,q,steps,birds,egg,sign,barn:['barn',iw,ih,u,{cx:round(iw/2),floor:round(min(ih-10*u,(steps[steps.length-1].y+h-b)/2-b)),doors:{y:sign.y+sign.h-b+round(9*u),half:min(170,iw/u/2-34)},sign:{...sign,x:sign.x-b,y:sign.y-b},
    steps:steps.map(s=>({...s,y:s.y-b,x0:s.x0-b,x1:s.x1-b,end:ih})),flags:[parseInt(hex.slice(1),16),0xf4e4bc,0xe8ae3a]}]};
}
// Before the flash they look anywhere but at the camera.
const posed=f=>({elevation:.04,pivot:.8,action:f.star?'emote':'idle',frame:f.star?2:0,yaw:f.star?.34:f.side*.4,expression:'happy'});
const fidget=(f,i)=>({elevation:.04,pivot:.8,action:'idle',frame:[0,4,2][i%3],yaw:f.star?1.15:f.side*[-1.2,1.3,-.9,1.5][i%4],expression:i%4===2?'asleep':undefined});
const look=u=>({shade:[.62,.48,.6],light:[1.08,1.01,.9],rim:[{from:[0,-1],color:0xfff2c4,width:max(1,round(2*u)),power:.75,inner:.3}]});
const shadows=new WeakMap();
function shadow(im){
  let c=shadows.get(im);
  if(!c){
    c=document.createElement('canvas');c.width=im.width;c.height=im.height;
    const g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#1c0a20';g.fillRect(0,0,c.width,c.height);
    shadows.set(im,c);
  }
  return c;
}
function scene(L,set){
  const {geo}=L,{u,b,iw,ih}=geo,wall=picture('photo',geo.barn),prize=picture('photo',['prize',geo.egg.n]);
  const pics=geo.birds.map((f,i)=>picture('finale',['bird',S.likeness(f.b),set?posed(f):fidget(f,i),f.n,look(u)]));
  if(!wall||!prize||pics.some(im=>!im))return null;
  const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false});
  c.width=iw;c.height=ih;
  if(!g)return null;
  g.imageSmoothingEnabled=false;
  g.drawImage(wall,0,0);
  const put=(im,x,y,dark)=>{
    // The flash throws everybody's shadow back and to one side.
    if(dark){g.globalAlpha=.34;g.drawImage(shadow(im),x+round(9*u),y+round(3*u));g.globalAlpha=1}
    g.drawImage(im,x,y);
  };
  geo.birds.forEach((f,i)=>put(pics[i],f.x-b-f.n/2,f.y-b-round(f.n*.8),set));
  put(prize,geo.egg.x-b-round(prize.width/2),geo.egg.y-b-prize.height+round(2*u),set);
  return c;
}
function paint(now){
  busy=false;
  const L=live,{canvas,geo,still}=L,g=canvas.getContext('2d'),{w,h,b,u}=geo;
  if(!g)return true;
  L.print??=picture('photo',['print',w,h,b,round(clamp(min(w,h)*.13,12,60))]);
  L.set??=scene(L,true);
  if(!still)L.wait??=scene(L,false);
  if(!L.print||!L.set||!still&&!L.wait)return false;
  L.start??=now;
  const t=still?99:(now-L.start)/1000,shown=t>=FLASH;
  g.imageSmoothingEnabled=false;g.globalAlpha=1;g.globalCompositeOperation='source-over';
  g.clearRect(0,0,w,h);
  g.drawImage(shown?L.set:L.wait,b,b);
  const wash=(color,a,how='source-over')=>{if(a<=0)return;g.globalCompositeOperation=how;g.globalAlpha=min(1,a);g.fillStyle=color;g.fillRect(b,b,w-2*b,h-2*b);g.globalAlpha=1;g.globalCompositeOperation='source-over'};
  if(!shown)wash('#170b22',.5*(1-.1*smooth(0,.5,t))+.5*(1-smooth(0,.4,t)));
  else{
    // Out of the white in brown, and then the color comes up.
    wash('#a8713c',1-smooth(FLASH+.7,SET,t),'color');
    wash('#fffbe8',1.15*(1-smooth(FLASH+.06,FLASH+1.15,t)));
  }
  g.drawImage(L.print,0,0);
  if(shown&&!L.shown){
    L.shown=true;L.root.classList.remove('waiting');
    if(!still)C.soundscape?.stinger?.('golden-egg');
    L.root.querySelector('.cerDone')?.focus({preventScroll:true});
  }
  L.t=t;
  return t>=SET;
}
function wake(){if(live&&!raf)raf=requestAnimationFrame(tick)}
function tick(now){
  raf=0;
  if(!live)return;
  if(!live.canvas.isConnected||!live.root.closest('dialog')?.open){live=null;forget();return}
  if(!paint(now))wake();
}
function fit(){
  if(!live?.canvas.isConnected)return;
  Object.assign(live,{set:null,wait:null,print:null});
  forget();live.geo=plan(live);
  if(live.shown)live.still=true;
  wake();
}
let late=0;
window.addEventListener('resize',()=>{cancelAnimationFrame(late);late=requestAnimationFrame(fit)});

function open(){
  const s=U.s,o=s.owners[0],rows=family(s),champ=rows[0]?.[0],m=s.goldenMatch;
  if(!o.golden||!champ)return C.journey.open();
  const still=!!U.prefs.calm||S.strict(),name='Golden Egg champions';
  U.dialog(name,`<section class="finale photo waiting" aria-label="A photograph of ${esc(champ.name)} with the Golden Egg${rows[1]?' and family':''}, in front of the barn at ${esc(o.farm)}">
    <div class="phPrint"><canvas class="phScene" aria-hidden="true"></canvas><b class="phSign">${esc(o.farm)}</b>
      <div class="phFamily g${rows.length}">${rows.map((row,i)=>`<ul class="phRow r${i}">${row.map(b=>`<li><button type="button" class="phName${i?'':' star'}" data-do="bird:${b.id}"><b>${esc(b.name)}</b><small>${role(b,i)}</small></button></li>`).join('')}</ul>`).reverse().join('')}</div></div>
    <div class="phWords"><h3 class="phHold" aria-hidden="true">Hold still, everybody</h3><h3 class="phDone">${name}</h3><p class="phDone">${esc(words(s,champ))}</p>
      <div class="phGo">${btn('close','Done','gold primary cerDone')}${m?btn('watch:'+m.id,'Watch the final','finQuiet'):''}${btn('pedigree:'+champ.id,'Family tree','finQuiet')}${s.seasonReport&&C.ceremony?.podium?btn('podium','Season result','finQuiet'):''}</div></div></section>`);
  const root=document.querySelector('#popup .photo'),frame=root.querySelector('.phPrint');
  live={s,root,frame,canvas:frame.querySelector('.phScene'),still};
  live.geo=plan(live);
  if(!paint(performance.now()))wake();
}
C.photo={open,family,describe:()=>live?.canvas.isConnected?{shown:!!live.shown,done:live.t>=SET,still:live.still,birds:live.geo.birds.map(({b,x,y,n})=>({name:b.name,x,y,n})),q:live.geo.q}:null};
})();
