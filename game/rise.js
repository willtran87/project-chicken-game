// Road to the Golden Egg, on screen. The egg is the sun: every step you finish
// lifts it and opens a sunflower. rise-art.js paints the parts, journey.js says
// how far you have come, and this puts it all where the window has room.
(() => {
'use strict';
const C=CTL,A=C.riseArt,F=C.finaleArt,S=C.studio,{clamp,mix}=C.barnArt;
const {sin,PI,floor,ceil,min,max,round,sqrt}=Math;
const even=v=>max(2,round(v/2)*2);
// How much of the egg stands above the field, and clear of it once it is won.
const lift=step=>step>4?1.09:.13+step*.19;
const tones=[
  {shade:[.2,.15,.34],light:[.42,.3,.5],rim:0xffa04a,long:1.5,pall:'#070616'},{shade:[.31,.23,.42],light:[.64,.48,.58],rim:0xffb962,long:1.36,pall:'#0f0c22'},
  {shade:[.42,.32,.5],light:[.86,.66,.66],rim:0xffd27a,long:1.24,pall:'#17122e'},{shade:[.52,.42,.57],light:[.95,.78,.74],rim:0xffdd90,long:1.12,pall:'#1a1e34'},
  {shade:[.62,.52,.64],light:[1.04,.9,.82],rim:0xffe8a6,long:1,pall:'#182b37'},{shade:[.72,.62,.7],light:[1.12,1.02,.9],rim:0xfff3bd,long:.86,pall:'#173238'}];
const places={
  wide:{rx:88,ry:102,under:134,beds:[[-276,-24,52,-290,-8],[-164,46,42,-180,-6],[164,46,42,180,6],[276,-24,52,290,8]],birds:[[-48,100,132],[48,104,138],[0,112,92]],win:[[0,106,196],[-88,100,124],[90,102,130]]},
  tall:{rx:80,ry:93,under:170,beds:[[-148,-38,38,-158,-5],[-116,82,32,-124,-4],[116,82,32,124,4],[148,-38,38,158,5]],birds:[[-36,108,104],[38,112,108],[0,120,76]],win:[[0,114,148],[-58,104,92],[60,106,96]]}
};

// ---- Pictures come from the art workers, and the last few are kept.
const store=new Map(),asked=new Set();
let live=null,seen=null,busy=false;
function keep(key,image){
  store.set(key,image);
  if(store.size<=40)return;
  const wanted=new Set(live?.needs||[]);
  for(const [k,im] of store){if(store.size<=40)break;if(!wanted.has(k)){store.delete(k);im.close?.()}}
}
function picture(kind,args){
  const key=kind+JSON.stringify(args);
  live.needs.add(key);
  const known=store.get(key);
  if(known){store.delete(key);store.set(key,known);return known}
  const paint=()=>(kind==='rise'?A:F).draw(args);
  if(!S.strict()){
    if(asked.has(key))return null;
    asked.add(key);
    if(S.order('eggrise:'+key,kind,()=>args,image=>{asked.delete(key);if(image)keep(key,image);else if(image===null)keep(key,paint());wake()},'urgent'))return null;
    asked.delete(key);
    // Nobody to ask, so the page makes one itself each frame.
    if(busy)return null;
    busy=true;
  }
  const image=paint();
  keep(key,image);
  return image;
}

// ---- Where everything goes. The words are laid out first, and the picture
// takes the room they leave.
function plan(root,canvas){
  const width=root.clientWidth,height=root.clientHeight,ratio=window.devicePixelRatio||1,pw=max(1,round(width*ratio)),ph=max(1,round(height*ratio));
  const k=max(1,round(sqrt(pw*ph/4e5))),q=k/ratio,w=ceil(pw/k),h=ceil(ph/k),wide=w>h*1.05,p=places[wide?'wide':'tall'];
  const box=root.getBoundingClientRect(),near=sel=>root.querySelector(sel)?.getBoundingClientRect(),foot=near('.egFoot'),head=near('.jrnNav');
  // While you read badges the words are elsewhere, so the picture stays put.
  const end=foot?(foot.top-box.top)/q:live?.geo?.end&&live.geo.w===w&&live.geo.h===h?live.geo.end:h*(wide?.855:.72),start=wide||!head?0:(head.bottom-box.top)/q;
  // The lowest captions don't shrink with the picture, so leave them their height.
  const [,low,r]=p.beds[1],tag=foot?max(0,...[...root.querySelectorAll('.egStep:not(.egSun) .egTag')].map(el=>el.getBoundingClientRect().height))/q+10:0,over=wide?250:2*p.ry+18,reach=low+r*1.21;
  const u=round(clamp(min(w/(wide?720:400),(end-start)/(over+p.under),(end-start-tag)/(over+reach)),.3,4)*200)/200,under=max(p.under*u,reach*u+tag);
  const hy=round(end-under-(wide?0:max(0,end-start-over*u-under)*.4)),cx=round(w/2),spread=wide?clamp(w/(720*u),1,1.32):clamp(w/(400*u),1,1.25);
  const geo={w,h,u,q,cx,hy,wide,end,spread,rx:round(p.rx*u),ry:round(p.ry*u),beds:p.beds.map(([x,y,r,foot,lean])=>({x:round(cx+x*u*spread),y:round(hy+y*u),r:round(r*u),foot:round(cx+foot*u*spread),lean:lean*u}))};
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  canvas.style.width=w*q+'px';canvas.style.height=h*q+'px';
  return geo;
}
const eggY=(geo,up)=>geo.hy+geo.ry-up*geo.ry*2;
// Each flower is a button, and so is the egg.
function pin(root,geo,step){
  const set=(el,x,y,w,h,r)=>{el.style.cssText='left:'+(x*geo.q).toFixed(1)+'px;top:'+(y*geo.q).toFixed(1)+'px;width:'+(w*geo.q).toFixed(1)+'px;height:'+(h*geo.q).toFixed(1)+'px;--r:'+(r*geo.q).toFixed(1)+'px'};
  for(const el of root.querySelectorAll('.egStep')){
    const i=+el.dataset.journeyStep,b=geo.beds[i];
    if(b)set(el,b.x-b.r*1.1,b.y-b.r*1.05,b.r*2.2,b.r*2.1,b.r);
    else{const top=max(0,eggY(geo,lift(step))-geo.ry);set(el,geo.cx-geo.rx,top,geo.rx*2,geo.hy-top,geo.rx)}
  }
}
// ---- The flock. They watch the egg come up, and turn round once it is won.
function flock(geo,scene){
  const p=places[geo.wide?'wide':'tall'],{step,won,birds}=scene,t=tones[step],spots=won?p.win:birds.length<2?[[0,106,geo.wide?138:108]]:p.birds;
  return birds.map((b,i)=>{
    const [x,y,size]=spots[i],n=even(size*geo.u),side=x<0?-1:x>0?1:0,front=won||i===2;
    const pose=f=>({elevation:.1,pivot:.8,yaw:won?-side*.9+(side?0:.3):i===2?.7:side<0?2.5:side>0?-2.4:2.7,
      ...(front?{action:'emote',frame:won?2+(f+i)%3:2+f%2,expression:'happy'}:{action:'idle',frame:f*2})});
    const rims=[{from:[side?-side*.8:0,-.8],color:t.rim,width:n>150?4:3,power:.95,inner:.5},{from:[side?-side*.8:.7,-.1],color:t.rim,width:2,power:.7,inner:.3}];
    return {who:S.likeness(b),x:geo.cx+x*geo.u,y:geo.hy+y*geo.u,n,pose,look:{shade:t.shade,light:t.light,rim:rims},front,i};
  });
}
const sprite=(a,f)=>picture('finale',['bird',a.who,a.pose(f),a.n,a.look]);
const palls=new WeakMap();
function pall(image,color){
  if(palls.has(image))return palls.get(image);
  const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
  const g=c.getContext('2d');
  g.drawImage(image,0,0);g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,c.width,c.height);
  palls.set(image,c);return c;
}

// ---- One frame. `t` is seconds since it opened, and `from` is where the egg
// was the last time you looked.
const settle=v=>1-(1-clamp(v))**3,spring=v=>{const n=clamp(v);return n>=1?1:1-Math.cos(n*PI*1.35)*(1-n)**1.6};
function paint(now){
  busy=false;
  const L=live,{canvas,geo,scene,actors}=L,{step,states}=scene,{w,h,u,cx,hy,rx,ry,beds}=geo,g=canvas.getContext('2d');
  if(!g)return true;
  const final=eggY(geo,lift(step)),back=picture('rise',['sky',w,h,u,{cx,hy,cy:final},step]),front=picture('rise',['land',w,h,u,{cx,hy,beds,wide:geo.wide},step,states]),egg=picture('rise',['egg',rx,ry]);
  const heads=beds.map((b,i)=>picture('rise',['flower',states[i],b.r,step,i+3,Math.atan2(final-b.y,cx-b.x)]));
  const calm=!!C.ui?.prefs?.calm||S.strict(),first=actors.map(a=>sprite(a,calm?1:0));
  if(!back||!front||!egg||heads.some(v=>!v))return false;
  // Give the birds a moment to arrive with everything else.
  if(first.some(v=>!v)&&now-L.asked<1500&&!L.start)return false;
  if(!L.start){L.start=now;canvas.parentElement?.classList.add('is-risen')}
  const t=calm?99:(now-L.start)/1000,cy=eggY(geo,mix(lift(L.from),lift(step),settle((t-.15)/1.5)));
  g.imageSmoothingEnabled=false;
  g.drawImage(back,0,0);
  g.save();g.beginPath();g.rect(0,0,w,hy+2);g.clip();g.drawImage(egg,round(cx-egg.width/2),round(cy-egg.height/2));g.restore();
  g.drawImage(front,0,h-front.height);
  const seenNow=actors.map((a,i)=>{
    const f=calm?1:floor(t*(a.front?3:1.5)+a.i*1.7)%(a.front?6:4),image=sprite(a,a.front&&!scene.won?floor(f/3):f%4)||a.last||first[i];
    if(image)a.last=image;
    return image;
  });
  // Low sun: shadows fall toward you, and lean away from the egg.
  const {long,pall:ink}=tones[step];
  g.save();g.beginPath();g.rect(0,hy,w,h-hy);g.clip();g.globalAlpha=.78;
  actors.forEach((a,i)=>{const image=seenNow[i];if(!image)return;const foot=a.n*.8,lean=(a.x-cx)/u*.0032;g.setTransform(1,0,-lean*long,-long,round(a.x-a.n/2)+lean*foot*long,round(a.y-3*u)+foot*long);g.drawImage(pall(image,ink),0,0)});
  g.restore();
  actors.forEach((a,i)=>{const image=seenNow[i];if(image)g.drawImage(image,round(a.x-a.n/2),round(a.y-a.n*.8))});
  beds.forEach((b,i)=>{
    const image=heads[i],fresh=states[i]!=='later'&&!calm&&(L.opened||L.newly.has(i)),grow=fresh?.62+.38*spring((t-.35-i*.16)/.75):1,sway=calm||states[i]==='later'?0:round(sin(t*.9+i*1.9)*1.1*u);
    const size=round(image.width*grow);
    g.drawImage(image,round(b.x-size/2)+sway,round(b.y+(states[i]==='later'?b.r*.42:states[i]==='now'?b.r*.08:0)-size/2),size,size);
  });
  // Pollen drifts through whatever light there is.
  for(let i=0,n=round([20,40,64,80,96,110][step]*(geo.wide?1:.6));i<n;i++){
    const a=C.barnArt.hash(i,3,1),b=C.barnArt.hash(i,7,2),x=(a*w+sin(t*.4+i)*9*u+w)%w,y=((b*(h*.9)-(calm?0:t)*(3+a*5)*u)%(h*.9)+h*.9)%(h*.9);
    if(Math.abs(x-cx)/w>C.barnArt.hash(i,5,3))continue;
    g.fillStyle=i%3?'#ffd06a':'#fff6cc';g.fillRect(round(x),round(y),i%8?1:max(1,round(1.6*u)),i%8?1:max(1,round(1.6*u)));
  }
  return calm;
}
let raf=0,last=0;
function wake(){if(live&&!raf)raf=requestAnimationFrame(tick)}
function tick(now){
  raf=0;
  if(!live)return;
  if(!live.canvas.isConnected||!document.getElementById('popup')?.open){live=null;return}
  // Smooth while the egg is coming up, then no more than the flock needs.
  if(live.start&&now-live.start>2600&&now-last<66){wake();return}
  last=now;
  if(!paint(now)&&!document.hidden)if(live.start||asked.size||busy)wake();
}
// Show the road in `root`. `scene` is {id, step, states, birds, won}.
function show(root,scene){
  const canvas=root.querySelector('.egScene');
  if(!canvas?.getContext)return;
  const again=live&&live.scene.id===scene.id&&live.scene.step===scene.step&&live.start?live:null;
  const from=again?.from??(seen?.id===scene.id&&seen.step<scene.step?seen.step:max(0,scene.step-1));
  const newly=again?.newly??new Set(seen?.id===scene.id?scene.states.flatMap((st,i)=>st==='done'&&seen.states[i]!=='done'?[i]:[]):[]);
  live={canvas,scene,geo:again?.geo,needs:new Set(),from,newly,opened:again?again.opened:seen?.id!==scene.id,start:again?.start||0,asked:again?.asked||performance.now()};
  live.geo=plan(root,canvas);live.actors=flock(live.geo,scene);
  if(live.start)root.classList.add('is-risen');
  pin(root,live.geo,scene.step);
  seen={id:scene.id,step:scene.step,states:[...scene.states]};
  if(!paint(performance.now()))wake();
}
let late=0;
window.addEventListener('resize',()=>{cancelAnimationFrame(late);late=requestAnimationFrame(()=>{
  const root=live?.canvas.isConnected&&live.canvas.parentElement;
  if(!root)return;
  live.geo=plan(root,live.canvas);live.needs=new Set();live.actors=flock(live.geo,live.scene);pin(root,live.geo,live.scene.step);wake();
})});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
C.rise={show,describe:()=>live&&{step:live.scene.step,states:live.scene.states,ready:!!live.start,geo:live.geo}};
})();
