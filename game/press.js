// The Daily Cluck is printed. The lead story gets a press photograph of the two
// birds it is about, screened into dots of ink the way a newspaper would, and
// the day's other results run down the side of the page.
(() => {
'use strict';
const C=CTL,U=C.ui,S=C.studio,{countyArt:{hash}}=C,{clamp}=C.barnArt,{esc,icon}=U;
const {PI,ceil,cos,max,min,round}=Math;
const INK=[42,28,60],PAPER=[243,233,209],SPOT=[184,58,46];

// ---- The parts of the page around the stories.
const masthead=s=>`<header class="prMast"><small>Season ${s.season}</small><strong>The Daily Cluck</strong><small>Day ${s.day} of 8</small></header>`;
// Your next race: today's until you have run it, then tomorrow's. The first
// paper of a season has no results yet, so it lists the whole league's.
function coming(s,all){
  const now=s.phase==='yard'||s.phase==='lineup',mine=s.owners[0],card=now?s.fixtures:s.day<7&&s.schedule[s.day],yours=m=>!m.a||!m.b;
  const list=(card||[]).filter(m=>s.owners[m.a].div===mine.div||yours(m)).sort((a,b)=>yours(b)-yours(a)),c=list[0]&&C.courses[list[0].course];
  if(!c||!yours(list[0]))return '';
  if(!all)list.length=1;
  return `<div class="prNext"><h4>Racing ${now?'today':'tomorrow'}</h4>${list.map(m=>{
    const [a,b]=m.b?[m.a,m.b]:[m.b,m.a];
    return `<p>${esc(s.owners[a].farm)} v ${esc(s.owners[b].farm)}${yours(m)?`<small>${C.courseNames[m.course]}, ${c.ground==='Neutral'?'even':c.ground==='Mud'?'muddy':'dry'} ground</small>`:''}</p>`;
  }).join('')}</div>`;
}
// Every race in your league on the last day it raced, yours first.
function results(s){
  const mine=s.owners[0],day=s.matches.filter(m=>m.season===s.season).reduce((n,m)=>max(n,m.day),0),ours=k=>s.owners[k]?.div===mine.div;
  const list=s.matches.filter(m=>m.season===s.season&&m.day===day&&(ours(m.a)||ours(m.b))).sort((a,b)=>Number(!b.a||!b.b)-Number(!a.a||!a.b));
  const next=coming(s,!list.length);
  if(!list.length)return next&&`<aside class="prResults" aria-label="Fixtures">${next}</aside>`;
  const farm=(m,k,won)=>`<span class="${won?'won':''}">${esc(s.owners[k].farm)}</span>`;
  return `<aside class="prResults" aria-label="Results"><h4>${C.division(mine.div)}, day ${day}</h4>${list.map(m=>{
    const a=!m.b?m.b:m.a,b=a===m.a?m.b:m.a,n=a===m.a?m.score:3-m.score;
    return `<button type="button" data-do="watch:${m.id}" class="${a&&b?'':'mine'}" aria-label="Watch ${esc(s.owners[a].farm)} ${n}, ${esc(s.owners[b].farm)} ${3-n}">${farm(m,a,n>1)}<b>${n}</b>${farm(m,b,n<2)}<b>${3-n}</b></button>`;
  }).join('')}<small>${icon('circle-play',15)}Pick a race to watch it back</small>${next}</aside>`;
}
function photo(lead,s,pictured,match){
  const has=id=>s.birds[id]&&S.likeness(s.birds[id]);
  let pair=pictured?[has(pictured.id)]:[],words='Season '+lead.season+', day '+lead.day;
  if(match){
    const first=match.winner===match.a,up=first?match.x:match.y,down=first?match.y:match.x,[won,lost]=first?match.names:[match.names[1],match.names[0]];
    pair=[has(up),has(down)];
    if(won&&lost)words=won+' beat '+lost+' in the '+(C.courseNames[match.course]||'fair race')+', '+words.toLowerCase();
  }
  pair=pair.filter(Boolean);
  return `<figure class="prPhoto"><canvas width="8" height="4" aria-hidden="true" data-press="${esc(JSON.stringify([lead.id||0,pair]))}"></canvas><figcaption>${esc(words)}</figcaption></figure>`;
}

// ---- Taking the photograph.
const store=new Map(),prints=new Map();
let jobs=[];
function part(key,kind,args){
  const id=key+JSON.stringify(args),known=store.get(id);
  if(known)return known;
  const art=kind==='carried'?C.carriedArt:C.finaleArt;
  const made=S.strict()?Promise.resolve(art.draw(args)):new Promise(done=>{
    const ask=(tries=0)=>{if(!S.order('press:'+id,kind,()=>args,im=>im?done(im):im===null||tries>2?done(art.draw(args)):ask(tries+1),'urgent'))done(art.draw(args))};
    ask();
  });
  store.set(id,made);
  return made;
}
const gait={bob:6,lean:.2,lift:12,air:6,reach:19,wing:.42,beat:.55,thrust:4,duck:2.4,soar:.3,open:.74};
async function expose(w,h,pair){
  const u=round(h/250*200)/200,hy=round(h*.56),cx=round(w*.46),bird=(who,n,frame)=>part('bird','finale',['bird',who,{elevation:.02,pivot:.8,yaw:.92,...(pair.length>1?{action:'run',frame,frames:8,gait}:{action:'emote',frame:2,expression:'happy'})},n,{shade:[.72,.72,.72],light:[1.12,1.12,1.12]}]);
  const sizes=pair.length>1?[round(h*.98/2)*2,round(h*.74/2)*2]:[round(h*1.02/2)*2];
  const [sky,land,...birds]=await Promise.all([part('sky','carried',['sky',w,u,{cx,hy}]),part('land','carried',['land',w,h,u,{cx,hy,wide:true}]),...pair.map((who,i)=>bird(who,sizes[i],i?3:1))]);
  const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
  c.width=w;c.height=h;
  if(!g)return null;
  g.imageSmoothingEnabled=false;
  g.drawImage(sky,0,0);g.drawImage(land,0,h-land.height);g.drawImage(sky,0,0,w,hy,0,0,w,hy);
  const line=land.height-(h-hy);
  g.drawImage(land,0,0,w,line,0,hy-line,w,line);
  // The rail beside the course.
  g.fillStyle='#f6ead0';
  const rail=round(h*.6);
  for(let x=-round(8*u);x<w;x+=round(58*u))g.fillRect(x,rail-round(6*u),max(2,round(7*u)),round(h*.2));
  g.fillRect(0,rail,w,max(2,round(5*u)));g.fillRect(0,rail+round(18*u),w,max(2,round(5*u)));
  const at=pair.length>1?[[.67,.97],[.27,.87]]:[[.56,.99]];
  for(const i of [1,0]){
    const im=birds[i];if(!im)continue;
    const n=sizes[i],x=round(w*at[i][0]-n/2),y=round(h*at[i][1]-n*.82);
    g.globalAlpha=.5;g.fillStyle='#180c20';g.beginPath();g.ellipse(x+n/2,h*at[i][1]-n*.01,n*.27,n*.045,0,0,PI*2);g.fill();g.globalAlpha=1;
    // Paper left bare round the bird, so it stands clear of the field.
    const cut=document.createElement('canvas'),k=cut.getContext('2d');cut.width=cut.height=n;
    k.drawImage(im,0,0);k.globalCompositeOperation='source-in';k.fillStyle='#fff8e6';k.fillRect(0,0,n,n);
    const r=max(1,round(2*u));for(const [dx,dy] of [[-r,0],[r,0],[0,-r],[0,r],[-r,-r],[r,-r]])g.drawImage(cut,x+dx,y+dy);
    g.drawImage(im,x,y);
  }
  return c;
}
// Ink goes down in dots, set at an angle. The darker the picture, the bigger
// the dot. Anything properly red gets the second ink.
function screen(shot,size){
  const {width:w,height:h}=shot,g=shot.getContext('2d'),img=g.getImageData(0,0,w,h),p=img.data,k=PI*2/size*.7071;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    const r=p[i],q=p[i+1],b=p[i+2],l=clamp(((r*.3+q*.59+b*.11)/255-.08)*1.2),dot=(cos((x+y)*k)+cos((x-y)*k))/4+.5;
    const red=r>120&&r>q*1.9&&r>b*1.6,tone=l*l*(3-2*l),ink=tone<.94*dot+.03*hash(x,y,8),c=ink?red&&l>.2?SPOT:INK:red&&dot>.3?SPOT:PAPER;
    p[i]=c[0];p[i+1]=c[1];p[i+2]=c[2];p[i+3]=255;
  }
  g.putImageData(img,0,0);
  return shot;
}
async function develop(canvas){
  const [id,pair]=JSON.parse(canvas.dataset.press),box=canvas.parentElement,wide=box.clientWidth,tall=canvas.clientHeight;
  if(!wide||!tall)return;
  const ratio=window.devicePixelRatio||1,k=max(1,round(ratio)),w=ceil(wide*ratio/k),h=ceil(tall*ratio/k),key=[id,w,h,pair.map(b=>b.id)].join();
  let print=prints.get(key);
  if(!print){
    const shot=await expose(w,h,pair);
    if(!shot)return;
    print=screen(shot,clamp(h/62,3.4,5.6));prints.set(key,print);
    if(prints.size>4)prints.delete(prints.keys().next().value);
    if(store.size>16)for(const [k2] of store){if(store.size<=16)break;store.delete(k2)}
  }
  if(!canvas.isConnected)return;
  canvas.width=w;canvas.height=h;canvas.getContext('2d')?.drawImage(print,0,0);
  canvas.dataset.printed=key;
}
function mount(){
  jobs=[...document.querySelectorAll('canvas[data-press]')].filter(c=>!c.dataset.printed);
  for(const c of jobs)develop(c).catch(()=>{});
}
let late=0;
window.addEventListener('resize',()=>{clearTimeout(late);late=setTimeout(()=>{for(const c of document.querySelectorAll('canvas[data-press]'))delete c.dataset.printed;mount()},120)});
C.press={masthead,results,photo,mount};
})();
