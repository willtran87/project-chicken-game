// One camera for the county. Its position is independent of which desk, if
// any, is open. No pointer or camera operation writes to the career.
(() => {
'use strict';
const C=CTL,U=C.ui,M=C.countyModel,{towns,villages,width,height,left,top}=M;
const {min,max,round,abs,hypot}=Math,cap=(x,a,b)=>max(a,min(x,b));
const root=document.getElementById('county'),land=document.getElementById('terrain'),living=document.getElementById('living');
const surface=document.getElementById('objects'),ctx=land.getContext('2d',{alpha:false});
const atlas=new Image();
let image=null,sea,cam,w,h,scale,mode='focus',flight,queued,observer,resizeFrame,course,layoutKey;
const points=new Map();
// Let the browser cull offscreen keyboard targets without forcing a layout
// on every pointer event. The minimap always exposes all six destinations.
const visibleButtons=new IntersectionObserver(entries=>{
  for(const e of entries)e.target.tabIndex=e.isIntersecting?0:-1;
},{root});
const upperZoom=()=>max(5.5,min(10,w/170));
function request(id,index=null){
  queued={id,index};
}
function station(){
  return queued?.index;
}
function navigation(){
  const sites=Object.entries(towns).map(([key,t])=>{
    const label='Center on '+t.name;
    return `<button data-do="tab:${key}" class="beacon ${key===U.where()?'due':''}"
      aria-label="${label}" title="${label}" style="left:${(t.x-left)/width*100}%;top:${(t.y-top)/height*100}%">${C.itemIcon(key)}</button>`;
  }).join('');
  return `<nav class="gameDock countyNav timber" aria-label="County map and camera">
    <div class="radar" title="Click the map to travel">
      <div class="viewRect"></div>${sites}
    </div>
    <div class="mapKeys">
      <button data-do="more" class="overviewKey" aria-label="Show the whole county" title="Whole county (M)">${U.icon('maximize',16)}<span>Map</span></button>
      <button data-do="zoom:out" aria-label="Zoom out" title="Zoom out (−)">−</button>
      <button data-do="zoom:in" aria-label="Zoom in" title="Zoom in (+)">+</button>
    </div>
  </nav>
  <div class="mapHint">Drag to explore · Pinch to zoom</div>
  <div class="mapPrompt">${U.btn('continue',C.itemIcon(U.where())+U.phaseText()+U.icon('arrow-right',16),'gold')}</div>`;
}
function assets(){
  const pins=Object.entries(towns).map(([key,t])=>`<button data-do="fly:${key}" class="mapPin ${key===U.where()?'due':''}" aria-label="Visit ${t.name}">
    ${C.itemIcon(key)}<b>${t.name}</b></button>`).join('');
  return U.yardObjects()+villages.map(id=>C.locations.objects(id)).join('')+
    `<button data-do="raceGate" class="trackGate">${U.icon('flag',18)} Racetrack ${U.icon('chevron-right',14)}</button>`+pins;
}
function seaTile(){
  const tile=document.createElement('canvas');tile.width=tile.height=512;
  const t=tile.getContext('2d'),img=t.createImageData(512,512),pixels=new Uint32Array(img.data.buffer);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++)pixels[y*512+x]=M.sea(left+(x+.5)/2,top*2+y+.5);
  t.putImageData(img,0,0);
  return ctx.createPattern(tile,'repeat');
}
function loaded(source){
  image=source;root.classList.add('ready');if(cam)project();
}
atlas.onload=()=>loaded(atlas);
// A missing terrain cache can be recovered directly from the source models.
atlas.onerror=()=>loaded(M.draw());
atlas.src='./assets/county.png';
function viewport(){
  w=root.clientWidth;h=root.clientHeight;
  scale=min(devicePixelRatio||1,2,4096/max(w,h));
  const W=round(w*scale),H=round(h*scale);
  if(land.width!==W||land.height!==H){land.width=W;land.height=H;living.width=W;living.height=H;sea=null}
}
function pixel(n){return round(n*scale)/scale}
const at=(x,y)=>({x:w/2+(x-cam.x)*cam.k,y:h/2+(y-cam.y)*cam.k});
const ground=(x,y)=>({x:cam.x+(x-w/2)/cam.k,y:cam.y+(y-h/2)/cam.k});
function overview(){
  const margin=innerHeight>550?74:38;
  const k=min((w-12)/width,(h-margin*2)/height);
  return {x:left+width/2,y:0,k:max(.16,k)};
}
function limits(c){
  c.k=cap(c.k,overview().k,upperZoom());
  // Permit some water around all four shores, even in a portrait viewport.
  const clamp=(v,start,len,extent)=>{
    const d=(len*.5-min(extent*.36,len*.18))*min(1,2*(c.k/overview().k-1));
    return cap(v,start+len/2-d,start+len/2+d);
  };
  c.x=clamp(c.x,left,width,w/c.k);c.y=clamp(c.y,top,height,h/c.k);
  return c;
}
function target(id){
  const t=towns[id];
  let cx=w/2,cy=h/2,k;
  if(id==='yard'){
    const ticket=document.querySelector('.yardgrid .ticket'),vp=document.querySelector('.pasture');
    const compact=vp&&getComputedStyle(vp).position==='relative';
    const wide=U.farmWide||!ticket;
    const right=!wide&&!compact?w-ticket.offsetLeft:0;
    const available=wide?h:min(h,vp.clientHeight);
    cx=compact?w/2:(w-right+min(w*.075,108))/2;
    cy=available*(wide ? .51 : compact ? .55 : .47);
    k=min((w-right)/(compact?435:488),available/(wide?335:compact?337:356));
    if(!wide)document.body.style.setProperty('--yard-width',544*k+'px');
  }else if(id==='match'){
    // Frame the flags over the back straight as well as the near turn.
    k=min(w/569,(h-125)/333,h/372);
    cy+=14*k;
  }else{
    const map=document.querySelector('.fieldSpace'),r=map?.getBoundingClientRect();
    const content=r&&r.width&&r.height?r:{width:w,height:h-172,left:0,top:86};
    cx=content.left+content.width/2;cy=content.top+content.height/2;
    const [fw,fh]=C.village.layout(false,id).fit;
    k=min(content.width/fw,content.height/fh);
    if(content.width<580)k=min(content.width/442,content.height/fh);
    if(content.height>content.width*1.2)cy-=min(38,content.height*.06);
  }
  k=max(.56,k);
  return {x:t.x+(w/2-cx)/k,y:t.y+(h/2-cy)/k,k};
}
function terrain(){
  const {k}=cam,p=at(left,top);
  ctx.setTransform(scale,0,0,scale,0,0);
  // Filter the high-density terrain only on reduction. Magnification
  // always uses nearest neighbours so each sculpted pixel stays square.
  ctx.imageSmoothingEnabled=k*scale<1.65;
  if(!image){ctx.fillStyle='#358faa';ctx.fillRect(0,0,w,h);return}
  if(p.x>0||p.y>0||p.x+width*k<w||p.y+height*k<h){
    sea=sea||seaTile();
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(k/2,k/2);
    ctx.fillStyle=sea;ctx.fillRect(-p.x*2/k-1,-p.y*2/k-1,w*2/k+2,h*2/k+2);ctx.restore();
  }
  ctx.drawImage(image,p.x,p.y,width*k,height*k);
  if(U.s.phase==='fair'){
    ctx.save();
    ctx.globalCompositeOperation='multiply';
    ctx.fillStyle='#adb8ed';ctx.fillRect(0,0,w,h);
    ctx.restore();
  }
  const l=towns.league,[sx,sy]=C.leagueArt.layout(false).sites[3];
  const a=at(l.x+sx-24,l.y+sy-41);
  const card=C.leagueArt.scoreOverlay(...C.leagueArt.record(U.s,U.me()));
  ctx.drawImage(card,a.x,a.y,48*k,42*k);
  const b=at(towns.match.x-400,-232);
  if(b.x<w&&b.x+800*k>0&&b.y<h&&b.y+464*k>0){
    ctx.drawImage(C.racing.course(course,3,1,true),b.x,b.y,800*k,464*k);
  }
}
function center(el,x,y){
  el.style.left=pixel(x)+'px';el.style.top=pixel(y)+'px';
}
// Stay with the current place at the county overview. In free pan, wait
// briefly at a landmark before switching so crossing the map stays quiet.
let nearby=null,candidate=null,listenTimer;
function musicLocation(){return mode==='focus'?null:nearby}
// A bird's actual position in the current view, including in free pan.
function yardPan(x,y){
  if(!cam||flight||root.inert||root.classList.contains('distant'))return null;
  const p=at(towns.yard.x+x-272,towns.yard.y+y-160);
  if(p.x<0||p.x>w||p.y<0||p.y>h)return null;
  return .7*(2*p.x/w-1);
}
function followCamera(far){
  let place=null;
  if(mode==='free'&&!far){
    let best=300;
    for(const [id,t] of Object.entries(towns)){
      const d=hypot(cam.x-t.x,cam.y-t.y)-(id===nearby?38:0);
      if(d<best){best=d;place=id}
    }
  }
  if(place===candidate)return;
  clearTimeout(listenTimer);candidate=place;
  if(place&&nearby!==place)listenTimer=setTimeout(()=>{
    if(U.s&&mode==='free'&&candidate===place){nearby=place;U.syncScene()}
  },360);
}
function project(){
  if(!cam||!U.s)return;
  terrain();
  C.ambience?.paint(cam,w,h,scale,image);
  const k=cam.k;
  const far=mode==='all'||mode==='free'&&k<max(overview().k*1.19,min(1.25,w/446));
  followCamera(far);
  root.classList.toggle('distant',far);
  root.classList.toggle('smallScale',k<1.33);
  root.classList.toggle('roaming',mode==='free');
  const blocked=U.tab==='match'&&!U.trackOnly&&mode==='focus';
  const drawer=document.getElementById('counter');
  const covered=blocked||!!(mode==='focus'&&drawer&&getComputedStyle(drawer).position==='absolute');
  root.inert=covered;
  function place(el,id){
    const t=towns[id],c=at(t.x,t.y);
    const x=c.x-272*k,y=c.y-160*k;
    const visible=x<w&&x+544*k>0&&y<h&&y+320*k>0;
    el.hidden=!visible;
    if(!visible)return false;
    center(el,x,y);
    el.style.width=544*k+'px';el.style.height=320*k+'px';
    el.classList.toggle('nearby',mode==='focus'&&id!==U.tab);
    // At intermediate scales the nearest square has full detail. Other
    // buildings are still selectable and reveal their signs on hover.
    el.classList.toggle('outlying',mode==='free'&&(abs(c.x-w/2)>max(w*.34,k*175)||abs(c.y-h/2)>max(h*.31,k*100)));
    return true;
  }
  place(surface.querySelector('.pastureWorld'),'yard');
  C.locations.project(k,place);
  const track=surface.querySelector('.trackGate'),c=at(towns.match.x,62);
  center(track,c.x,c.y);
  track.hidden=c.x<-80||c.x>w+80||c.y<-40||c.y>h+40;
  const overviewVisible=mode==='all';
  for(const pin of surface.querySelectorAll('.mapPin')){
    const id=pin.dataset.do.split(':')[1],t=towns[id],p=at(t.x,t.y);
    const other=mode==='focus'&&id!==U.tab;
    const inset=w>590?92:55;
    const fits=p.x>inset&&p.x<w-inset&&p.y>92&&p.y<h-70;
    pin.hidden=!overviewVisible&&(!fits||!far&&!other);
    if(!pin.hidden)center(pin,p.x,p.y);
  }
  const rect=document.querySelector('.viewRect');
  if(rect){
    const a=ground(0,0);
    rect.style.cssText='left:'+(a.x-left)/width*100+'%;top:'+(a.y-top)/height*100+'%;width:'+w/k/width*100+'%;height:'+h/k/height*100+'%';
    const key=document.querySelector('.overviewKey');
    if(key.getAttribute('aria-pressed')!==String(overviewVisible)){
      key.setAttribute('aria-pressed',String(overviewVisible));
      key.setAttribute('aria-label',overviewVisible?'Return to '+towns[U.tab].name:'Show the whole county');
      key.querySelector('span').textContent=overviewVisible?'Back':'Map';
    }
  }
}
function stop(){
  if(flight)cancelAnimationFrame(flight.frame);
  flight=null;
}
function arrive(){
  document.querySelector('main')?.classList.add('painted');
  root.classList.remove('travelling');
}
function move(to,animate=true){
  stop();
  if(!cam||!animate||U.prefs.calm||document.hidden){
    cam=to;project();arrive();return;
  }
  const from={...cam},distance=hypot(from.x-to.x,from.y-to.y);
  if(distance*to.k<3&&abs(from.k-to.k)<.01){cam=to;project();arrive();return}
  const ms=cap(275+distance*.31,280,560),start=performance.now();
  const arc=min(.55,distance*min(to.k,from.k)/max(w,h)*.42);
  root.classList.add('travelling');
  const run=flight={};
  function step(time){
    if(flight!==run)return;
    const f=cap((time-start)/ms,0,1),u=f*f*(3-2*f);
    cam={x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u,
      k:(from.k+(to.k-from.k)*u)*(1-arc*4*u*(1-u))};
    project();
    if(f<1)run.frame=requestAnimationFrame(step);
    else{flight=null;arrive()}
  }
  project();run.frame=requestAnimationFrame(step);
}
function setMode(next){
  if(next==='focus'&&mode!=='focus'){
    clearTimeout(listenTimer);candidate=nearby=null;
    if(U.s)U.syncScene?.();
  }
  if(mode==='focus'&&next!=='focus'&&scrollY)window.scrollTo(0,0);
  mode=next;
  document.body.classList.toggle('exploring',mode!=='focus');
  document.body.classList.toggle('overview',mode==='all');
}
function free(){
  stop();setMode('free');arrive();
}
function whole(){
  if(mode==='all'){
    setMode('focus');move(target(U.tab));return;
  }
  setMode('all');move(overview());
}
function zoom(factor,x=w/2,y=h/2){
  const anchor=ground(x,y);
  free();
  const k=cap(cam.k*factor,overview().k,upperZoom());
  cam=limits({x:anchor.x-(x-w/2)/k,y:anchor.y-(y-h/2)/k,k});project();
}

// Keep the ground under the cursor or pinch midpoint fixed while scaling.
let anchor=null,dragging=false,suppress=false;
function centroid(){
  const [a,b]=points.values();
  if(!b)return {...a,d:0};
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:max(8,hypot(a.x-b.x,a.y-b.y))};
}
function lock(){
  const p=centroid();anchor={...p,world:ground(p.x,p.y),k:cam.k};
}
root.addEventListener('pointerdown',e=>{
  if(!cam||e.button!==0||points.size>=2)return;
  if(!points.size)suppress=false;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  lock();
  if(points.size>1){dragging=suppress=true;free()}
});
window.addEventListener('pointermove',e=>{
  if(!points.has(e.pointerId))return;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const p=centroid();
  if(!dragging&&hypot(p.x-anchor.x,p.y-anchor.y)<5)return;
  if(!dragging){dragging=suppress=true;free()}
  root.classList.add('dragging');
  const k=cap(anchor.k*(anchor.d?p.d/anchor.d:1),overview().k,upperZoom());
  cam=limits({x:anchor.world.x-(p.x-w/2)/k,y:anchor.world.y-(p.y-h/2)/k,k});
  project();
});
function end(e){
  if(!points.delete(e.pointerId))return;
  if(points.size)lock();
  else{dragging=false;root.classList.remove('dragging')}
}
for(const name of ['pointerup','pointercancel'])window.addEventListener(name,end);
window.addEventListener('blur',()=>{points.clear();dragging=false;root.classList.remove('dragging')});
root.addEventListener('click',e=>{
  if(e.detail&&suppress){e.stopImmediatePropagation();e.preventDefault();return}
  if(!cam||e.target.closest('button'))return;
  if(mode==='all'||root.classList.contains('distant')){
    const p=ground(e.clientX,e.clientY);
    setMode('free');move(limits({...p,k:max(cam.k*1.5,.9,min(w/506,h/345))}));
  }
},true);
root.addEventListener('wheel',e=>{
  if(!cam)return;
  e.preventDefault();
  const step=e.deltaMode===1?18:e.deltaMode===2?h:1;
  zoom(Math.exp(-cap(e.deltaY*step*(e.ctrlKey ? .008 : .00155),-.48,.48)),e.clientX,e.clientY);
},{passive:false});
root.addEventListener('dblclick',e=>{
  if(cam&&!e.target.closest('button')&&!suppress)zoom(1.48,e.clientX,e.clientY);
});
function keyboard(e){
  if(!cam||e.metaKey||e.ctrlKey||e.altKey||document.getElementById('popup').open||
    e.target.closest('input,textarea,select,[contenteditable]'))return false;
  const key=e.key.toLowerCase();
  if(key==='m'){if(!e.repeat)whole()}
  else if(key==='+'||key==='=')zoom(1.28);
  else if(key==='-')zoom(1/1.28);
  else if(key==='home'||key==='escape'&&mode!=='focus'){setMode('focus');move(target(U.tab))}
  else{
    const d={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]}[key];
    if(!d||U.playing()||e.target.closest('.counterBody,.match'))return false;
    free();cam=limits({x:cam.x+65*d[0]/cam.k,y:cam.y+65*d[1]/cam.k,k:cam.k});project();
  }
  e.preventDefault();return true;
}
function layout(){
  const field=document.querySelector('.fieldSpace');
  return [root.clientWidth,root.clientHeight,document.querySelector('.pasture')?.offsetHeight,field?.clientWidth,field?.clientHeight].join('/');
}
function resize(){
  resizeFrame=0;
  if(!cam)return;
  const key=layout();
  if(key===layoutKey)return;
  layoutKey=key;
  viewport();
  if(mode==='all')move(overview(),false);
  else if(mode==='focus')move(target(U.tab),false);
  else{cam=limits(cam);project()}
}
function mount(){
  const focus=queued;
  queued=null;
  if(focus||!cam)setMode('focus');
  viewport();
  visibleButtons.disconnect();
  surface.innerHTML=assets();
  for(const el of surface.querySelectorAll('button'))visibleButtons.observe(el);
  course=U.fixture().course;
  C.yardScene.mount();C.locations.mount();
  C.ambience?.sync(()=>(cam&&image?{cam,w,h,scale,image}:null));
  const radar=document.querySelector('.radar');
  radar.onclick=e=>{
    if(e.target.closest('button'))return;
    const r=radar.getBoundingClientRect();
    setMode('free');
    move(limits({x:left+width*(e.clientX-r.left)/r.width,y:top+height*(e.clientY-r.top)/r.height,k:max(cam.k,min(w/510,h/340))}));
  };
  if(!cam||focus)move(target(U.tab),!!cam&&!U.playing());
  else if(mode==='focus')move(target(U.tab),false);
  else{project();arrive()}
  observer?.disconnect();
  layoutKey=layout();
  observer=new ResizeObserver(()=>{if(!resizeFrame)resizeFrame=requestAnimationFrame(resize)});
  observer.observe(root);
  const panel=document.querySelector('.pasture,.fieldSpace');
  if(panel)observer.observe(panel);
}
function describe(){
  if(!cam)return null;
  return {mode,center:[cam.x,cam.y],zoom:cam.k,travelling:!!flight,ready:!!image,
    coordinates:'Projected ground units from the farm. Positive x right, y down. Zoom in CSS pixels per unit.',
    towns:Object.fromEntries(Object.entries(towns).map(([key,t])=>[key,{...t,screen:at(t.x,t.y)}]))};
}
// Reuse the already decoded terrain at its native resolution in the book.
function pastureCrop(ctx,w,h){
  const d=C.farmArt.density;
  if(image)ctx.drawImage(image,(-left-9-w/2)*d,(-top+49-h/2)*d,w*d,h*d,0,0,w,h);
  else{ctx.fillStyle='#89b742';ctx.fillRect(0,0,w,h)}
}
function suspend(){
  clearTimeout(listenTimer);candidate=nearby=null;
  stop();cam=null;observer?.disconnect();visibleButtons.disconnect();
  points.clear();dragging=false;root.classList.remove('dragging');
  surface.replaceChildren();
  C.yardScene.mount();C.locations.mount();
  C.ambience?.stop();
}
C.county={musicLocation,yardPan,suspend,pastureCrop,navigation,mount,request,station,whole,zoom,keyboard,describe};
})();
