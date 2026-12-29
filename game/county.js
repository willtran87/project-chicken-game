// One camera for the county. Its position is independent of which desk, if
// any, is open. No pointer or camera operation writes to the career.
(() => {
'use strict';
const C=CTL,U=C.ui,M=C.countyModel,D=C.daylight,{towns,villages,width,height,left,top}=M;
const {min,max,round,abs,hypot}=Math,cap=(x,a,b)=>max(a,min(x,b));
const root=document.getElementById('county'),land=document.getElementById('terrain'),living=document.getElementById('living');
const surface=document.getElementById('objects'),ctx=land.getContext('2d',{alpha:false});
let image=null,hour=null,sea,cam,w,h,scale,mode='focus',flight,queued,observer,resizeFrame,course,layoutKey;
const points=new Map();
let trackKey=null;
// Let the browser cull offscreen keyboard targets without forcing a layout
// on every pointer event. The map view always shows every destination.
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
  return `<nav class="gameDock" aria-label="Map camera">
    <button type="button" data-do="zoom:out" class="hudKey" aria-label="Zoom out" title="Zoom out (−)">−</button>
    <button type="button" data-do="zoom:in" class="hudKey" aria-label="Zoom in" title="Zoom in (+)">+</button>
  </nav>
  <div class="mapHint">Drag to explore · Pinch to zoom</div>
  <div class="mapPrompt">${U.btn('continue',C.itemIcon(U.where())+U.phaseText()+U.icon('arrow-right',16),'gold')}</div>`;
}
function assets(){
  const pins=Object.entries(towns).map(([key,t])=>`<button data-do="fly:${key}" class="mapPin ${key===U.where()?'due':''} ${U.shut('fly',key)?'shut':''}" aria-label="${U.shut('fly',key)||'Visit '+t.name}">
    ${C.itemIcon(key)}<b>${t.name}${U.shut('fly',key)?' <small>Day '+C.pull.places[key][0]+'</small>':''}</b><span class="mapModel" aria-hidden="true"></span></button>`).join('');
  return U.yardObjects()+C.grounds.objects()+villages.map(id=>C.locations.objects(id)).join('')+
    `<button data-do="raceGate" class="trackGate">${U.icon('flag',18)} Racetrack ${U.icon('chevron-right',14)}<span class="cupTarget" aria-hidden="true"></span></button>`+pins;
}
let seaCell=null;
function seaTile(){
  if(seaCell)return ctx.createPattern(seaCell,'repeat');
  const tile=seaCell=document.createElement('canvas');tile.width=tile.height=512;
  const t=tile.getContext('2d'),img=t.createImageData(512,512),pixels=new Uint32Array(img.data.buffer);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++)pixels[y*512+x]=D.sea(M.sea(left+(x+.5)/2,top*2+y+.5),hour);
  t.putImageData(img,0,0);
  return ctx.createPattern(tile,'repeat');
}
// The season is one long day, and the farm is drawn ahead for each hour of it.
// Keep today's picture and tomorrow's, and fade from one into the other.
const sheets=new Map(),asked=new Set();
let due=null,fade=null,fadeFrame=0;
function bring(name,then){
  if(sheets.has(name))return then?.(sheets.get(name));
  if(asked.has(name))return;
  asked.add(name);
  C.studio.sheet(D.sheet('county',name),()=>!image&&!!cam,source=>{
    asked.delete(name);
    if(!source&&name!=='noon'){
      // Without its own picture an hour borrows the plain one.
      if(due===name){due='noon';bring('noon',()=>turn('noon'))}
      return;
    }
    // A missing terrain cache can be recovered directly from the source models.
    sheets.set(name,source||M.draw());
    if(due===name)turn(name);
  });
}
function turn(name){
  if(hour===name&&image===sheets.get(name))return;
  if(fadeFrame){cancelAnimationFrame(fadeFrame);fadeFrame=0}
  fade=null;
  if(image&&hour!==name&&cam&&!U.prefs.calm&&!U.playing())fade={image,from:performance.now()};
  image=sheets.get(name);hour=name;sea=seaCell=null;
  for(const key of sheets.keys())if(key!==name)sheets.delete(key);
  root.classList.add('ready');root.dataset.hour=name;
  if(charted)chart();
  if(!cam||!U.s)return;
  outdoors();C.yardScene.mount();project();
  C.studio.idle(()=>{sea=sea||seaTile()});
  if(fade)fadeFrame=requestAnimationFrame(function step(now){
    fadeFrame=0;
    if(!fade||!cam||!U.s){fade=null;return}
    if(now-fade.from>1100||document.hidden)fade=null;
    terrain();
    if(fade)fadeFrame=requestAnimationFrame(step);
  });
}
// Called with a save as soon as there is one, and again whenever a day turns.
let later=0;
function follow(s){
  due=D.of(s);
  if(due!==hour)bring(due,()=>turn(due));
  clearTimeout(later);
  later=setTimeout(()=>C.studio.idle(()=>{if(U.s&&hour===due&&!U.prefs.fastGfx&&!U.playing())bring(D.after(U.s))}),6000);
  // Fetch the islands ahead too. Copying them to the graphics card while the
  // camera is pulling back would hold the whole map up.
  if(!U.prefs.calm)setTimeout(()=>C.studio.idle(()=>{if(U.s&&hour===due&&!U.playing())chart()}),2200);
}
// The outlying islands are decoration, so the map never waits for them.
let isles=null,charted='';
function chart(fallback=false){
  const name=fallback?'noon':(hour||'noon');
  if(!fallback&&charted===name)return;
  if(!fallback){charted=name;isles=null}
  const want=charted;
  C.studio.sheet(D.sheet('isles',name),()=>false,source=>{
    if(charted!==want)return;
    if(!source&&name!=='noon')return chart(true);
    isles=source||null;
    if(cam)project();
  });
}
// Today's obstacles on the map, and its course for the race.
function outdoors(){
  C.racing.prepare(course,3,1,true,()=>{if(cam&&U.s)project()});
}
// The map's size, kept from the last time the browser laid it out. Asking for
// it straight after the page is rewritten would lay everything out once more.
let size=null;
function viewport(){
  const [rw,rh]=size||[root.clientWidth,root.clientHeight];
  if(!rw||!rh){
    if(!w||!h){w=innerWidth||1;h=innerHeight||1;scale=min(devicePixelRatio||1,2,4096/max(w,h))}
    return;
  }
  w=rw;h=rh;
  scale=min(devicePixelRatio||1,2,4096/max(w,h));
  const W=max(1,round(w*scale)),H=max(1,round(h*scale));
  if(land.width!==W||land.height!==H){land.width=W;land.height=H;living.width=W;living.height=H;sea=null}
}
function pixel(n){return round(n*scale)/scale}
const at=(x,y)=>({x:w/2+(x-cam.x)*cam.k,y:h/2+(y-cam.y)*cam.k});
const ground=(x,y)=>({x:cam.x+(x-w/2)/cam.k,y:cam.y+(y-h/2)/cam.k});
function overview(){
  const margin=innerHeight>550?74:38;
  // On narrow portraits the camera can trim empty sea beyond both coasts.
  const portrait=w<=600&&h>w*1.32;
  // The tall egg basket and spire must clear the HUD in short landscape.
  const headroom=w<=640?63:w<=800?75:85;
  const k=min((w-12)/(portrait?1596:width),(h-margin*2)/height,(h-2*headroom)/926);
  return {x:portrait?177:left+width/2,y:0,k:max(.16,k)};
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
// Separate the place names from their buildings on phones. Keep the same
// ground coordinates when switching between a focused stop and free pan.
const headroom=()=>(document.querySelector('.gameHud')?.getBoundingClientRect().bottom||56)+4;
function phoneSites(){return w<=680||w<1020&&h<=540}
function sideSites(){return w>=500&&h<=540}
function target(id){
  const key=towns[id]?id:'yard';
  const t=towns[key],model=M.landmarks[key];
  const roof=t.y-model.y+model.rise*model.focus;
  let cx=w/2,cy=h/2,k;
  if(key==='yard'){
    // The whole walking diamond stays above the bird cards, and the barn's
    // weather vane stays below the top bar.
    const cards=document.querySelector('.flockStrip')?.getBoundingClientRect(),head=headroom();
    const bottom=(cards?.height?cards.top:h)-10;
    k=max(.5,min(w/451,(bottom-head)/(roof+108)));
    // On a low screen the barn stands between the calendar and the coins.
    if(sideSites())cx+=18;
    cy=min(bottom-108*k,max(h*.42,head+roof*k));
  }else if(key==='match'){
    // Frame the flags over the back straight as well as the near turn.
    if(U.trackOnly&&phoneSites()){
      const top=headroom()+2,prompt=document.querySelector('.mapPrompt')?.getBoundingClientRect();
      const row=prompt?.height?prompt.top+prompt.height/2:h-34;
      const bottom=sideSites()?h-10:row-34;
      trackKey=sideSites()?{x:w*.115,y:h/2}:{x:w*.22+2.5,y:row};
      k=min(w/(sideSites()?940:548),(bottom-top)/315);
      cy=(top+bottom)/2+18*k;
    }else{
      k=min(w/569,(h-125)/333,h/372);
      cy+=14*k;
    }
  }else{
    const map=document.querySelector('.fieldSpace'),r=map?.getBoundingClientRect();
    const content=r&&r.width&&r.height?r:{width:w,height:h-172,left:0,top:86};
    cx=content.left+content.width/2;cy=content.top+content.height/2;
    // Frame the actual top of the landmark and the lowest interactive
    // row independently. Leave fixed pixels for nameplates on small screens.
    const grounds=key==='grounds',league=key==='league';
    const above=roof+(grounds?22:4),below=grounds?113:league?122:94;
    if(phoneSites()&&document.getElementById('counter')||document.querySelector('.strip')){
      // The open counter leaves a view of the main building. The overlay
      // already owns input, so there is no need to fit its hidden signs.
      k=min(content.width/198,(content.height-10)/(above+16));
      cy+=(above-16)*k/2;
    }else if(phoneSites()){
      const side=sideSites(),top=content.top+8;
      const bottom=h-14;
      // In portrait reserve one row of signs, or two for the six venues.
      // In landscape both columns start below the place name and return key.
      const rows=grounds?3:2,signs=side?0:grounds?114:54;
      const space=bottom-top-signs-(grounds?14:32);
      k=max(.56,min((side?w*.56:w)/(grounds?376:412),space/(above+below)));
      cy=top+above*k+max(0,space-(above+below)*k)*.48;
      const start=side?(top+46+bottom-(rows*46-6))/2:cy+below*k+(grounds?14:32);
      root.style.setProperty('--sign-offset',round(start-cy)+'px');
    }else{
      const fit=grounds?376:content.width<520?439:C.village.layout(false,key).fit[0];
      const gap=grounds?24:league?12:31;
      k=min(content.width/fit,(content.height-gap)/(above+below));
      cy+=(above-below)*k/2-gap/2;
      if(!grounds&&content.height>content.width*1.2)cy-=min(24,content.height*.04);
    }
  }
  const floor=key==='yard'||key==='match'&&U.trackOnly&&sideSites() ? .5 : .56;
  k=max(floor,k);
  return {x:t.x+(w/2-cx)/k,y:t.y+(h/2-cy)/k,k};
}
// Water deepens away from the shore. The gradient starts past the shallows.
function offing(k){
  const c=at(174,0),r=1700*k;
  if(k>1.5)return;
  ctx.save();ctx.translate(c.x,c.y);ctx.scale(1,.6);
  const g=ctx.createRadialGradient(0,0,r*.62,0,0,r);
  g.addColorStop(0,'rgba(10,44,92,0)');g.addColorStop(1,'rgba(10,40,92,.54)');
  ctx.fillStyle=g;ctx.fillRect(-c.x-1,-c.y/.6-1,w+2,h/.6+2);ctx.restore();
}
function terrain(){
  const {k}=cam,p=at(left,top);
  ctx.setTransform(scale,0,0,scale,0,0);
  // Filter the high-density terrain only on reduction. Magnification
  // always uses nearest neighbours so each sculpted pixel stays square.
  ctx.imageSmoothingEnabled=k*scale<1.65;
  if(!image){ctx.fillStyle='#358faa';ctx.fillRect(0,0,w,h);return}
  const openSea=p.x>0||p.y>0||p.x+width*k<w||p.y+height*k<h;
  if(openSea){
    sea=sea||seaTile();
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(k/2,k/2);
    ctx.fillStyle=sea;ctx.fillRect(-p.x*2/k-1,-p.y*2/k-1,w*2/k+2,h*2/k+2);ctx.restore();
  }
  ctx.drawImage(image,p.x,p.y,width*k,height*k);
  offing(k);
  // A portrait yard can show a strip of water without any islands in view.
  if(isles)C.seaside.drawIsles(ctx,isles,at,k,w,h);
  else if(openSea&&!charted)C.seaside.drawIsles(ctx,null,at,k,w,h,chart);
  if(fade){
    ctx.globalAlpha=max(0,1-(performance.now()-fade.from)/1100);
    ctx.drawImage(fade.image,p.x,p.y,width*k,height*k);ctx.globalAlpha=1;
  }
  const l=towns.league,[sx,sy]=C.leagueArt.layout(false).sites[3];
  const a=at(l.x+sx-24,l.y+sy-41);
  const card=C.leagueArt.scoreOverlay(...C.leagueArt.record(U.s,U.me()));
  ctx.drawImage(D.dip(card,hour),a.x,a.y,48*k,42*k);
  const b=at(towns.match.x-400,-232);
  if(course!=null&&b.x<w&&b.x+800*k>0&&b.y<h&&b.y+464*k>0&&C.racing.prepare(course,3,1,true)){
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
  const k=cam.k;
  const baseZoom=overview().k;
  const far=mode==='all'||mode==='free'&&k<max(baseZoom*1.19,min(1.25,w/446));
  // Switch the model detail during the fast part of a camera move.
  cam.landmarks=far&&(mode!=='all'||k<=baseZoom*1.32);
  terrain();
  C.ambience?.paint(cam,w,h,scale,image);
  followCamera(far);
  root.classList.toggle('distant',far);
  root.classList.toggle('smallScale',k<1.33);
  root.classList.toggle('roaming',mode==='free');
  const blocked=U.tab==='match'&&!U.trackOnly&&mode==='focus';
  const drawer=document.getElementById('counter');
  const covered=blocked||!!(mode==='focus'&&drawer&&(drawer.matches('.strip,.supper,.cabinetry')||getComputedStyle(drawer).position==='absolute'));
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
    el.classList.toggle('phoneSites',mode==='focus'&&id===U.tab&&id!=='yard'&&phoneSites());
    // At intermediate scales the nearest square has full detail. Other
    // buildings are still selectable and reveal their signs on hover.
    el.classList.toggle('outlying',mode==='free'&&(abs(c.x-w/2)>max(w*.34,k*175)||abs(c.y-h/2)>max(h*.31,k*100)));
    return true;
  }
  const pastureEl=surface.querySelector('.pastureWorld');
  if(pastureEl)place(pastureEl,'yard');
  C.locations.project(k,place);
  const track=surface.querySelector('.trackGate');
  if(track){
    const c=at(towns.match.x,62);
    const cup=M.landmarks.match,point=at(cup.x,cup.y),reach=cup.rise*cup.focus*k;
    if(mode==='focus'&&U.trackOnly&&phoneSites()&&trackKey)Object.assign(c,trackKey);
    center(track,c.x,c.y);
    const cupTarget=track.querySelector('.cupTarget');
    if(cupTarget)cupTarget.style.cssText='width:'+reach+'px;height:'+(reach*1.2)+
      'px;margin-left:'+pixel(point.x-c.x)+'px;margin-top:'+pixel(point.y-c.y-reach*.4)+'px';
    track.hidden=c.x<-80||c.x>w+80||c.y<-40||c.y>h+40;
  }
  const overviewVisible=mode==='all';
  const coastLabels=overviewVisible&&w<=600&&h>w*1.32;
  const sideLabels=overviewVisible&&!coastLabels&&k<.36;
  root.classList.toggle('sideLabels',sideLabels);
  root.classList.toggle('coastLabels',coastLabels);
  for(const pin of surface.querySelectorAll('.mapPin')){
    const id=pin.dataset.do.split(':')[1],t=towns[id],p=at(t.x,t.y);
    const other=mode==='focus'&&id!==U.tab;
    const inset=id==='grounds'?(w>590?121:62):w>590?92:55;
    const fits=p.x>inset&&p.x<w-inset&&p.y>92&&p.y<h-70;
    // The new sign rows and columns take priority over neighbouring pins.
    const occupied=other&&phoneSites()&&U.tab!=='yard'&&(sideSites()||p.y>h-174);
    pin.hidden=!overviewVisible&&(!fits||!far&&!other||occupied);
    if(pin.hidden)continue;
    // Keep the seven landmarks visible under their nameplates. On a phone
    // put the two outside rows beyond the shore on short signposts.
    let x=p.x,y=p.y;
    const model=M.landmarks[id];
    if(sideLabels){
      // Space beside the short island is clearer than the paths between roofs.
      if(id==='league')y+=max(29,66*k);
      else if(id==='yard')y+=12*k;
      else x+=(id==='match'||id==='grounds'?1:-1)*112*k;
    }else if(coastLabels&&abs(t.y)>200){
      const north=t.y<0;
      y=h/2+(north?-502:456)*k+(north?-29:25);
      const end=north?(id==='nest'?210:188):id==='grounds'?79:49;
      pin.style.setProperty('--post',max(7,abs(y-p.y)-end*k-18)+'px');
    }else if(coastLabels&&id==='match'){
      y-=180*k+19;
    }else if(far){
      if(id==='nest')x-=max(0,60-22*k);
      const low=id==='grounds'||id==='club'||id==='market';
      const offset=low?86:id==='match'?98:62;
      const dockSpace=h>540?112:89;
      y+=min(max(32,offset*k),max(0,h-dockSpace-p.y));
    }
    center(pin,x,y);
    // One keyboard target for both the nameplate and its building. Pointer
    // drag and pinch still go through the county's usual gesture handling.
    const target=pin.querySelector('.mapModel');
    target.hidden=!cam.landmarks;
    if(!target.hidden){
      const point=at(model.x,model.y),[width,height]=model.hit;
      target.style.cssText='margin-left:'+pixel(point.x-x)+'px;margin-top:'+pixel(point.y-y)+'px;'+
        'width:'+max(30,width*k)+'px;height:'+max(30,height*k)+'px';
    }
  }
  const key=document.querySelector('.overviewKey');
  if(key&&key.getAttribute('aria-pressed')!==String(overviewVisible)){
    key.setAttribute('aria-pressed',String(overviewVisible));
    key.setAttribute('aria-label',overviewVisible?'Return to '+(towns[U.tab]?.name||'Farm'):'Show the whole county');
    const label=key.querySelector('span');
    if(label)label.textContent=overviewVisible?'Back':'Map';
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
// The start line and the league table fill the window, so nothing of the map
// shows behind them.
const covered=()=>!!C.carried?.open()||!!document.querySelector('main :is(.racePlan.hung,.supper,.cabinetry)');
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
    if(document.hidden||covered()){cam=to;flight=null;project();arrive();return}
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

// The right stick of a controller looks around the county.
function pan(dx,dy){
  if(!cam)return;
  free();cam=limits({x:cam.x+dx/cam.k,y:cam.y+dy/cam.k,k:cam.k});project();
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
  if(!cam||e.metaKey||e.ctrlKey||e.altKey||document.getElementById('popup')?.open||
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
  return [root.clientWidth,root.clientHeight,devicePixelRatio||1,document.querySelector('.flockStrip')?.getBoundingClientRect().top,field?.clientWidth,field?.clientHeight].join('/');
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
window.addEventListener('resize',()=>{
  size=null;
  if(cam&&!resizeFrame)resizeFrame=requestAnimationFrame(resize);
});
function mount(){
  const focus=queued;
  queued=null;
  if(focus||!cam)setMode('focus');
  viewport();
  visibleButtons.disconnect();
  surface.innerHTML=assets();
  for(const el of surface.querySelectorAll('button'))visibleButtons.observe(el);
  const next=U.fixture();
  course=next?.course??0;
  follow(U.s);
  outdoors();
  // Race planning prepares the same scene itself once its page is laid out.
  if(!U.prefs.calm&&next&&!document.querySelector('main .racePlan'))C.racing.prepare(course,U.matchTier(next),U.s.day);
  if(!seaCell)C.studio.idle(()=>{sea=sea||seaTile()});
  // Portraits and race sounds for the lineup and the Nest.
  if(!U.prefs.calm&&next){
    for(const [id,flip] of [[0,false],[0,true],[C.opponent(next),true]]){
      for(const k of U.s.owners[id]?.roster||[])C.spriteSoon(U.s.birds[k],{flip});
    }
    C.olympicAudio?.warm();
  }
  C.yardScene.mount();C.locations.mount();
  C.ambience?.sync(()=>(cam&&image?{cam,w,h,scale,image,resting:!!flight||covered()}:null));
  layoutKey=layout();
  if(!cam||focus)move(target(U.tab),!!cam&&!U.playing());
  else if(mode==='focus')move(target(U.tab),false);
  else{project();arrive()}
  observer?.disconnect();
  observer=new ResizeObserver(entries=>{
    if(entries.some(e=>e.target===root))size=[root.clientWidth,root.clientHeight];
    if(!resizeFrame)resizeFrame=requestAnimationFrame(resize);
  });
  observer.observe(root);
  const panel=document.querySelector('.yardDeck,.fieldSpace');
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
  clearTimeout(listenTimer);clearTimeout(later);later=0;candidate=nearby=null;
  if(resizeFrame){cancelAnimationFrame(resizeFrame);resizeFrame=0}
  if(fadeFrame){cancelAnimationFrame(fadeFrame);fadeFrame=0}
  fade=null;
  stop();cam=null;observer?.disconnect();visibleButtons.disconnect();
  points.clear();dragging=false;root.classList.remove('dragging');
  surface.replaceChildren();
  C.yardScene.mount();C.locations.mount();C.grounds?.mount?.();
  C.ambience?.stop();
}
C.county={musicLocation,yardPan,suspend,pastureCrop,navigation,mount,request,station,whole,zoom,pan,keyboard,describe,
  follow,get islands(){return isles},get hour(){return hour}};
})();
