// The trophy cabinet is a real cabinet. Everything you have won stands under its
// own lamp, and everything you have not is an outline painted on the back board
// with the way to win it on the plate below. The plates are laid out first, and
// the picture is drawn to fit them.
(() => {
'use strict';
const C=CTL,U=C.ui,A=C.cabinetArt,S=C.studio,{clamp}=C.barnArt,{icon,esc}=U;
const {abs,ceil,floor,max,min,round,sqrt}=Math;
const {many}=U;

// ---- What is in it.
function rosettes(s){return Object.values(s.birds).reduce((n,b)=>n+(b.rosettes||[]).filter(r=>!r.owner).length,0)}
function shelves(s){
  const o=s.owners[0],champ=s.birds[o.goldenBird],found=Object.keys(s.discoveries||{}).map(Number).filter(n=>n>0),
    feathers=C.circuit.feathers(s.circuit),stars=rosettes(s),types=C.breeds.length-1;
  const thing=(kind,name,won,have,how,go,extra)=>({kind,name,won:!!won,words:won?have:how,go,extra});
  return [
    [thing('title','Tier title',o.titles,many(o.titles,'title'),'Win the day 8 trophy race','league:division'),
     thing('egg','Golden Egg',o.golden,champ?'Won by '+champ.name:'Won','Win the Crown Final with a chicken you bred',champ?'credits':'journey'),
     thing('raised','Raised Here',o.raised,many(o.raised,'champion'),'A bird you bred wins a title for another farm','alumni')],
    [thing('first','First win',o.career,many(o.career,'win'),'Win any league race','league:results'),
     thing('harvest','Harvest Cup',o.cups,many(o.cups||0,'cup'),'Win 3 cup rounds in a season','desk:4'),
     thing('shield','Relay Shield',o.shields,many(o.shields||0,'shield'),'Enter it from season 3','desk:5'),
     thing('rosette','All-Rounder',stars,many(stars,'rosette'),'One chicken wins all 3 skills','book:0')],
    U.olympicEvents.map(e=>{
      const medals=C[e.key].records(s).medals,best=medals.findIndex(Boolean),all=medals.reduce((a,b)=>a+b,0);
      return thing('medal',e.title,all,['Gold','Silver','Bronze'][best]+(all>1?', '+all+' in all':''),'No medal yet','olympics',[e.key,max(0,best)]);
    }),
    [thing('feathers','Legends Circuit',feathers,feathers+' of 42 feathers','Win feathers here','circuit',clamp(ceil(feathers/7),1,6)),
     thing('rack','Chicken types',found.length,found.length+' of '+types+' hatched','Hatch a special egg','book:1',found)]
  ];
}
let shown=null;
function page(){
  shown=shelves(U.s);
  const all=shown.flat(),won=all.filter(t=>t.won).length;
  return `<section class="cbRoom" aria-label="Trophies, ${won} of ${all.length} places filled"><div class="cbStage"><canvas class="cbScene" aria-hidden="true"></canvas>
    <div class="cbCase">${shown.map((row,i)=>`<ul class="cbShelf s${i}">${row.map(t=>`<li class="${t.kind}"><button type="button" data-do="${t.go}" class="cbPlace${t.won?' won':''}">
      <span class="cbPlate"><b>${t.name}</b> <small>${esc(t.words)}</small></span></button></li>`).join('')}</ul>`).join('')}</div></div></section>`;
}

// ---- Pictures come from the art workers, and are kept until the size changes.
const store=new Map(),asked=new Set();
let live=null,busy=false;
function picture(args){
  const key=JSON.stringify(args),known=store.get(key);
  live.needs.add(key);
  if(known)return known;
  const keep=image=>{
    store.set(key,image);
    if(store.size>44)for(const [k,im] of store){if(store.size<=44)break;if(!live?.needs.has(k)){store.delete(k);im.close?.()}}
  };
  if(!S.strict()){
    if(asked.has(key))return null;
    asked.add(key);
    if(S.order('cabinet:'+key,'cabinet',()=>args,image=>{asked.delete(key);if(image)keep(image);else if(image===null)keep(A.draw(args));wake()},'urgent'))return null;
    asked.delete(key);
    // Nobody to ask, so the page makes one itself each frame.
    if(busy)return null;
    busy=true;
  }
  const image=A.draw(args);
  keep(image);
  return image;
}

// ---- Where everything goes.
function plan(room){
  const panel=room.closest('#counter'),bar=document.querySelector('.gameHud')?.getBoundingClientRect().bottom||0;
  panel.style.setProperty('--bar',max(0,round(bar))+'px');
  const canvas=room.querySelector('.cbScene'),ratio=window.devicePixelRatio||1,k=max(1,round(sqrt(room.clientWidth*room.clientHeight*ratio*ratio/4e5))),q=k/ratio;
  const outer=room.getBoundingClientRect(),w=ceil(room.clientWidth/q),h=ceil(room.clientHeight/q);
  const at=el=>{const r=el.getBoundingClientRect();return {x:round((r.left-outer.left)/q),y:round((r.top-outer.top)/q),w:round(r.width/q),h:round(r.height/q)}};
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  canvas.style.width=w*q+'px';canvas.style.height=h*q+'px';
  const box=at(room.querySelector('.cbCase')),u=round(clamp(box.w/620,.55,4)*100)/100,places=[],rows=[];
  room.querySelectorAll('.cbShelf').forEach((ul,i)=>{
    const r=at(ul),lamps=[],plates=[...ul.children].map(li=>at(li.querySelector('.cbPlate'))),board=min(...plates.map(p=>p.y))-round(4*u);
    [...ul.children].forEach((li,j)=>{
      const p=at(li),t=shown[i][j],air=board-r.y,wide=t.kind==='rack'?1.7:1;
      const n=max(12,floor(min((p.w-4)/wide,(air-(t.kind==='medal'?3:9)*u)*(t.kind==='egg'?1:.94)))),x=round(p.x+p.w/2),y=t.kind==='medal'?r.y+round(3*u):board-n+1;
      lamps.push(x);places.push({t,n,x,y,w:round(n*wide),row:rows.length});
    });
    // Two short shelves can share one board.
    const same=rows.find(o=>abs(o.top-r.y)<2);
    if(same){same.lamps.push(...lamps);same.board=min(same.board,board);for(const p of places)if(p.row===rows.length)p.row=rows.indexOf(same)}
    else rows.push({top:r.y,board,end:r.y+r.h,lamps});
  });
  return {w,h,u,q,box,rows,places};
}

// ---- The case is put together once. After that only the lamps coming on and
// the odd glint on something polished are painted.
function gather(){
  const {geo}=live,{w,h,u,box,rows}=geo,scene=picture(['room',w,h,u,box,rows]),bulb=picture(['bulb',u]);
  const things=geo.places.map(({t,n})=>picture(['trophy',t.kind,n,t.won,t.extra]));
  if(!scene||!bulb||things.some(im=>!im))return null;
  const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false});
  c.width=w;c.height=h;
  if(!g)return null;
  g.imageSmoothingEnabled=false;
  g.drawImage(scene,0,0);
  geo.places.forEach((p,i)=>{
    const im=things[i],x=round(p.x-im.width/2);
    if(p.t.won&&p.t.kind!=='medal'){g.fillStyle='rgba(12,8,26,.5)';g.fillRect(x+round(p.w*.2),p.y+p.n-max(1,round(2*u)),round(p.w*.72),max(1,round(3*u)))}
    g.drawImage(im,x,p.y);
    g.drawImage(bulb,round(p.x-bulb.width/2),rows[p.row].top+round(3*u));
  });
  return c;
}
const lampAt=(time,i)=>{const t=time-.08-i*.17;return t<0?0:t<.05?.7:t<.11?.25:t<.3?.25+.75*(t-.11)/.19:1};
function glint(g,time){
  const {geo}=live,polished=geo.places.filter(p=>p.t.won&&!['rack','feathers','raised'].includes(p.t.kind));
  if(!polished.length)return null;
  const beat=floor(time/1.7),f=(time/1.7-beat)*1.7/.5;
  if(f>1||time<1.2)return null;
  const p=polished[beat*7%polished.length],s=max(1,round(geo.u)),r=round((1-abs(f-.5)*2)*9*geo.u),x=round(p.x-p.n*(p.t.kind==='medal'?.1:.14)),y=round(p.y+p.n*(p.t.kind==='medal'?.6:.24));
  g.fillStyle='#fffdf0';g.fillRect(x-r,y,r*2+s,s);g.fillRect(x,y-r,s,r*2+s);
  const m=round(r*.4);g.fillStyle='#fff3ae';g.fillRect(x-m,y-s,m*2+s,s*3);g.fillRect(x-s,y-m,s*3,m*2+s);
  return [x-r-s*2,y-r-s*2,r*2+s*5,r*2+s*5];
}
function paint(now){
  busy=false;
  const L=live,{canvas,geo}=L,g=canvas.getContext('2d',{alpha:false}),calm=!!U.prefs.calm||S.strict();
  if(!g)return true;
  L.still??=gather();
  if(!L.still)return false;
  if(!L.start){L.start=now;canvas.closest('#counter').classList.add('set')}
  const time=calm?99:(now-L.start)/1000,{rows,box}=geo;
  g.imageSmoothingEnabled=false;
  if(!L.lit){
    g.drawImage(L.still,0,0);
    rows.forEach((r,i)=>{
      const dark=1-lampAt(time,i);
      if(dark>0){g.fillStyle='rgba(8,6,22,'+(dark*.86).toFixed(2)+')';g.fillRect(box.x,r.top,box.w,r.end-r.top)}
    });
    L.lit=lampAt(time,rows.length-1)>=1;
    return calm;
  }
  if(calm)return true;
  if(L.spark){const [x,y,w,h]=L.spark.map((v,i)=>i<2?max(0,v):v);g.drawImage(L.still,x,y,w,h,x,y,w,h)}
  L.spark=glint(g,time);
  return false;
}
let raf=0,rest=0;
function wake(){if(live&&!raf){clearTimeout(rest);raf=requestAnimationFrame(tick)}}
function tick(now){
  raf=0;
  if(!live)return;
  if(!live.canvas.isConnected){live=null;return}
  const hidden=document.hidden||!!document.getElementById('popup')?.open,done=!(live.start&&hidden)&&paint(now);
  if(done||document.hidden||!(live.start||asked.size||busy))return;
  if(!live.lit||live.spark)return wake();
  clearTimeout(rest);rest=setTimeout(wake,hidden?300:70);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
function mount(){
  const room=document.querySelector('#counter .cbStage'),canvas=room?.querySelector('.cbScene');
  if(!canvas?.getContext||!shown){live=null;return}
  // The same cabinet drawn again, after a story is saved say, keeps its lamps on.
  const key=JSON.stringify(shown),again=live?.key===key&&live.start?live:null;
  live={canvas,key,room,needs:new Set(),start:again?.start||0};
  if(live.start)room.closest('#counter').classList.add('set');
  live.geo=plan(room);
  if(!paint(performance.now()))wake();
}
let late=0;
function fit(){
  if(!live?.canvas.isConnected)return;
  Object.assign(live,{needs:new Set(),still:null,lit:false,spark:null,geo:plan(live.room)});
  if(!paint(performance.now()))wake();
}
window.addEventListener('resize',()=>{cancelAnimationFrame(late);late=requestAnimationFrame(fit)});
C.cabinet={page,mount,shelves,describe:()=>live?.canvas.isConnected?{ready:!!live.start,lit:!!live.lit,won:shown.flat().filter(t=>t.won).map(t=>t.name),places:live.geo.places.map(({t,x,y,n,w})=>({name:t.name,x,y,n,w})),q:live.geo.q}:null};
})();
