// Keep the film and title outside the simulation. Only a menu selection can
// enter a slot, acquire a career lease or create a saved farm.
(() => {
'use strict';
const C=globalThis.CTL,U=C.ui,{icon,btn,ib,esc}=U;
const {film,frame,duration,sounds,shot}=C.openingFilm,{titleScene,bang,lead,leave,sound:doors,stopSound:stopDoors}=C.openingTitle;
const root=typeof document!=='undefined'?document.getElementById('opening'):null;
const popup=typeof document!=='undefined'?document.getElementById('popup'):null;
const track=typeof document!=='undefined'?document.getElementById('openingTrack'):null;
if(!root||!track){
  C.opening={refreshSound(){},sync(){},active:()=>false,current:()=>null,show(){},close(){},depart(){},rehearse(){},play(){},skip(){},sound(){},togglePause(){},keys:()=>false,describe:()=>({screen:'',phase:''})};
  return;
}
const find=s=>root.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const prefLevel=(v,fallback=80)=>{const n=Number(v??fallback);return Number.isFinite(n)?clamp(n/100,0,1):fallback/100};
const introLevel=()=>prefLevel(U.prefs?.introVolume,80);
const sfxLevel=()=>prefLevel(U.prefs?.volume,80);
let mode='',clock=0,paused=false,raf=0,resizing=false,scene,ctx,title,menuState;
let last=0,lastPaint=0,cost=8,gap=33,preload=[],settled=0;
// full: the film ran straight into this title. lit: when the barn came up.
// left: when Start was pressed, and gone, what to do once everyone is out.
// late: the film ended before the barn was ready, so come out of its white.
let full=false,late=false,lit,left,gone,departTimer=0,departResetTimer=0,departDone=null;
const skip=()=>mode==='intro'&&landing();
// The track is one local mix. No race timers or career state are involved.
// play() may settle after a pause, skip or replay, so invalidate old requests.
// The last chord rings past the picture and lands under the title.
const source=track.src;
let request=0,blocked=false,fallback=false,prepared;
// A static server may return the entire MP3 for every range request. Use
// one seekable local copy per page. Direct file launches already support seeks.
function prepareMix(){
  if(location.protocol==='file:')return;
  prepared??=fetch(source).then(res=>{
    if(!res.ok)throw Error('Opening audio unavailable');
    return res.blob();
  }).then(blob=>{track.src=URL.createObjectURL(blob)}).catch(()=>{
    // Keep the native audio source if the browser can't create a blob.
  });
  return prepared;
}
const quiet=()=>Boolean(U.prefs.mute)||introLevel()===0;
function audioButton(){
  if(mode==='title'&&C.score.needsGesture()){
    return btn('frontSound',icon('volume-2',17)+'Play sound','wakeAudio');
  }
  if(mode==='intro'&&blocked&&!quiet()){
    return btn('frontSound',icon('volume-2',18)+'Play with sound','filmEnable');
  }
  const muted=mode==='intro'?quiet():U.prefs.mute;
  return ib('frontSound',muted?'volume-x':'volume-2',muted?'Enable sound':'Mute sound');
}
function refreshSound(){
  if(mode&&!track.paused){
    if(quiet())stopMix(true);
    else track.volume=introLevel();
  }
  if(mode!=='title')return;
  const button=find('[data-do="frontSound"]');
  if(button&&button.classList.contains('wakeAudio')!==Boolean(C.score.needsGesture()))updateSoundButton();
}
function updateSoundButton(){
  const old=find('[data-do="frontSound"]');
  if(!old)return;
  const focused=document.activeElement===old;
  old.outerHTML=audioButton();
  if(focused)find('[data-do="frontSound"]')?.focus({preventScroll:true});
}
function stopMix(allDoors=false){
  request++;
  track.pause();
  stopDoors?.(allDoors?undefined:'shut');
}
function alignMix(){
  if(track.readyState&&Math.abs(track.currentTime-clock)>.075)track.currentTime=clock;
}
async function startMix(){
  if(mode!=='intro'||paused||document.hidden||quiet()||blocked||fallback)return;
  const id=++request;
  try{
    await prepareMix();
    if(id!==request)return;
    track.volume=introLevel();
    alignMix();
    await track.play();
    if(id===request)alignMix();
  }catch(e){
    if(id!==request)return;
    if(e?.name==='NotAllowedError')blocked=true;
    else if(track.src.startsWith('blob:')){
      // Some media backends only decode MP3 from a regular URL.
      const blob=track.src;
      track.src=source;URL.revokeObjectURL(blob);
      return startMix();
    }else{stopMix();fallback=true}
    updateSoundButton();
  }
}
// The menu is written on the rail in front of the barn. Its height decides how
// much of the picture the rail takes, so measure it with every line it can have.
function menu(s){
  const o=s?.owners?.[0];
  return '<div role="navigation" class="frontMenu" aria-label="Main menu">'+
    btn('beginGame','<span>'+(s?'Continue':'Start game')+'</span>'+(s?'<small>'+esc(o?.farm||'Farm')+' · Season '+esc(s.season)+', day '+esc(s.day)+'</small>':''),'beginGame')+
    btn('quick','Quick play')+btn('careers','Careers')+
    (globalThis.chickenDesktop?btn('quit','Quit game'):btn('watchIntro','Play intro'))+'</div>';
}
function menuRoom(){
  const el=document.createElement('div');
  el.innerHTML=menu({season:1,day:1,owners:[{farm:'Farm'}]});
  const nav=el.firstChild;nav.style.cssText='visibility:hidden;min-height:0';
  root.append(nav);
  const n=nav.offsetHeight;nav.remove();
  return n;
}
function resize(){
  resizing=false;
  if(!mode)return;
  // Every film pixel covers a whole number of screen pixels. The title is on
  // the same grid, so nothing shifts when one runs into the other.
  const cv=find('.reel');
  if(!cv)return;
  const cw=root.clientWidth||window.innerWidth||0,ch=root.clientHeight||window.innerHeight||0;
  if(cw<1||ch<1){resizing=true;settled=performance.now()+100;return}
  const {w,h,k}=frame(cw,ch,window.devicePixelRatio||1);
  cv.width=w;cv.height=h;cv.style.cssText='width:'+w*k+'px;height:'+h*k+'px';
  ctx=cv.getContext('2d',{alpha:false,willReadFrequently:true});
  if(!ctx)return;
  ctx.imageSmoothingEnabled=false;
  root.style.setProperty('--px',k+'px');
  root.classList.toggle('tall',h>w*1.2);
  const room=Math.ceil(menuRoom()/k);
  if(title?.w!==w||title.h!==h||title.room!==room){
    title=titleScene(w,h,room);full=false;lit=undefined;root.classList.remove('lit');
  }
  root.style.setProperty('--rail',title.rail);
  scene=mode==='intro'?film(w,h):null;
  prepare();
}
// The film's sets come first. The barn is lit while the last shots play.
function prepare(){
  if(!title)return;
  const until=mode==='intro'?bang-lead:undefined;
  preload=[...(scene?.jobs||[]),...title.jobs(!!U.prefs.calm).map(job=>({until,step:job.step}))];
}
// Finish everything wanted between two times at once. Only the exporter waits.
function rehearse(from,to){
  for(const job of preload)if(!(job.until<from||job.until>to))while(!job.step());
}
// Once the film has gone to white, the picture outside is only light.
function outside(g){
  if(clock<duration-.02)return scene(g,clock);
  g.fillStyle='#fff6d2';g.fillRect(0,0,g.canvas.width,g.canvas.height);
}
const closing=()=>mode==='intro'&&clock>=bang-lead&&!!title?.doors;
function render(){
  if(!mode||!ctx||!title)return;
  if(mode==='intro'){
    if(!scene)return;
    if(closing())title.closing(ctx,clock-bang,outside);else outside(ctx);
    const bar=find('.progress');
    if(bar)bar.style.transform='scaleX('+Math.min(1,clock/duration)+')';
    return;
  }
  if(left!==undefined){title[title.doors?'opening':'flash'](ctx,clock-left);return}
  if(title.ready){lit??=clock;root.classList.add('lit')}
  if(U.prefs.calm)title.idle(ctx,2.2);
  else if(full)title.idle(ctx,clock,{bang:true});
  else title.idle(ctx,clock-(lit??clock)+.6,{fade:(clock-(lit??clock))/.5});
  if(late&&clock<.7){ctx.globalAlpha=1-clock/.7;ctx.fillStyle='#fff6d2';ctx.fillRect(0,0,title.w,title.h);ctx.globalAlpha=1}
}
function advance(dt){
  if(!mode||paused||popup?.open||document.hidden)return;
  const prior=clock,live=dt<.3;
  clock+=dt;
  if(mode==='intro'){
    if(clock>=bang){landing(true);return}
    if(prior<duration&&clock>=duration)C.score.select('title');
    if(prior<bang-lead&&closing()){
      root.classList.add('closing');
      // Any louder and it distorts on top of the last hit of the score.
      if(live&&!quiet())doors('shut',introLevel()*.4);
    }
    if(fallback&&!quiet()&&live)for(const [t,kind] of sounds)if(prior<t&&clock>=t)U.sfx(kind);
  }
  render();
  if(left!==undefined&&clock>=left+(title?.doors?leave:.35))gone?.();
}
function needsFrame(){
  if(!mode||document.hidden)return false;
  if(resizing)return true;
  if(paused||popup?.open)return false;
  const still=mode==='title'&&Boolean(U.prefs.calm)&&left===undefined;
  return !still||preload.length>0;
}
function sleep(){
  if(raf){cancelAnimationFrame(raf);raf=0}
  last=0;
}
function wake(){
  if(raf||!needsFrame())return;
  last=0;
  raf=requestAnimationFrame(tick);
}
function syncLoop(){
  if(needsFrame())wake();
  else sleep();
}
function tick(now){
  raf=0;
  if(!mode||document.hidden){last=0;return}
  if(resizing&&now>=settled){resize();render()}
  if(!last)last=now;
  if(lastPaint>now)lastPaint=0;
  const still=mode==='title'&&Boolean(U.prefs.calm)&&left===undefined;
  const hold=Boolean(popup?.open)||paused;
  if(hold||still)last=now;
  else if(now-lastPaint>=(mode==='title'&&left===undefined&&!(full&&clock<4)?50:30)){
    let dt=clamp((now-last)/1000,0,.1);
    if(mode==='intro'&&!track.paused&&!track.seeking&&track.readyState>=3){
      // Follow the soundtrack through dropped frames. Let the picture keep
      // moving during buffering and rejoin it when audio becomes available.
      if(track.currentTime>clock+.1)dt=track.currentTime-clock;
      else if(clock>track.currentTime+.18)alignMix();
    }
    gap+=(clamp(now-lastPaint,0,100)-gap)*.3;
    last=lastPaint=now;
    const start=performance.now();
    advance(dt);
    cost+=(performance.now()-start-cost)*.2;
  }
  if(mode&&!hold&&left===undefined&&!closing()&&preload.length){
    // Prepare what comes next in the time left over after each frame, in steps
    // short enough that the picture keeps moving on a slow device. A busy shot
    // is left alone when the next piece isn't wanted for a while: `cost` misses
    // the time the browser takes to paint, so watch the gap between frames too.
    const start=performance.now(),fine=C.openingLight.fine();
    let spare=title?.ready?fine?10:16:34;
    if(mode==='intro'){
      const wait=preload[0].until-clock,least=wait<5?fine?6:12:wait<12?fine?2:9:fine?0:6;
      spare=wait>5&&gap>37&&cost>12?least:clamp(27-cost,least,20);
    }
    const unlit=!title?.ready;
    while(preload.length&&performance.now()-start<spare){
      if(preload[0].until<=clock||preload[0].step())preload.shift();
    }
    if(still&&unlit&&title?.ready)render();
  }
  if(needsFrame()){if(!raf)raf=requestAnimationFrame(tick)}
  else sleep();
}
function focusPrimary(){
  if(root.contains(document.activeElement))document.activeElement.blur();
}
function play(){
  stopMix();
  C.score.select('silent');
  clearTimeout(departTimer);clearTimeout(departResetTimer);departTimer=departResetTimer=0;
  departDone=undefined;
  root.classList.remove('reveal','closing','lit','leaving');
  mode='intro';paused=blocked=fallback=full=late=false;lit=left=gone=undefined;clock=0;
  root.innerHTML='<canvas class="reel" role="img" aria-label="A white rooster calls up the sun, trains in the rain with a small chick at their heels, and sees the great stadium for the first time. Under the lights they race a hen and a dragon for the Golden Egg. Dragon fire knocks them down. The chick crows from the stands, the rooster gets up, charges through a wall of flame and wins by a beak. At sunrise the two of them crow together."></canvas>'+
    '<div class="filmTools">'+audioButton()+btn('pauseFilm','Pause')+btn('skipFilm','Skip '+icon('skip-forward',18),'skipFilm')+'</div><div class="progress"></div>';
  root.setAttribute('aria-label','Opening film');
  resize();render();last=lastPaint=performance.now();
  startMix();
  syncLoop();
}
function landing(finished=false){
  // A skip cuts straight to the barn. A full viewing sees its doors shut.
  const reveal=finished&&!U.prefs.calm;
  if(!reveal||track.paused)stopMix();
  clearTimeout(departTimer);clearTimeout(departResetTimer);departTimer=departResetTimer=0;
  departDone=undefined;
  mode='title';paused=false;lit=left=gone=undefined;clock=0;
  root.setAttribute('aria-label','Chicken League');
  root.classList.remove('closing','lit','leaving');
  root.classList.toggle('reveal',reveal);
  root.innerHTML='<canvas class="reel" role="img" aria-label="Chicken League, sawn through the doors of a barn. The sun shines in through the letters. A rooster, a chick, a hen and a dragon wait inside for the doors to open."></canvas>'+
    menu(menuState)+'<div class="frontTools">'+audioButton()+ib('frontSettings','settings','Settings')+'</div>';
  resize();
  full=reveal&&!!title?.ready;late=reveal&&!full;
  render();last=lastPaint=performance.now();
  C.score.select('title');
  U.prefs.opened=true;U.savePrefs();
  focusPrimary();
  syncLoop();
}
// Start: the doors swing open and everyone runs out into the light. Resolves
// once the light fills the screen. The caller then closes the title.
function depart(){
  if(mode!=='title'||U.prefs.calm||!title?.ready||document.hidden||left!==undefined)return;
  return new Promise(done=>{
    left=clock;departDone=done;root.classList.add('leaving');
    if(title.doors&&!U.prefs.mute)doors('open',sfxLevel()*.8);
    // The timer covers a tab that is hidden half way.
    clearTimeout(departTimer);clearTimeout(departResetTimer);
    departTimer=setTimeout(()=>gone?.(),leave*1000+900);
    gone=()=>{
      clearTimeout(departTimer);departTimer=0;gone=undefined;
      const resolve=departDone;departDone=null;resolve?.();
      // If the farm couldn't open after all, come back in and shut the doors.
      departResetTimer=setTimeout(()=>{departResetTimer=0;if(mode==='title'&&left!==undefined){left=undefined;root.classList.remove('leaving');render();syncLoop()}},1200);
    };
    syncLoop();
  });
}
function show(state,intro){
  if(mode)close();
  document.body.classList.toggle('calm',!!U.prefs.calm);
  document.body.classList.add('inOpening');
  for(const id of ['app','county']){const el=document.getElementById(id);if(el)el.inert=true}
  root.hidden=false;menuState=state;
  prepareMix();
  if(intro&&!U.prefs.calm)play();else landing();
  syncLoop();
}
function close(){
  if(!mode)return;
  clearTimeout(departTimer);clearTimeout(departResetTimer);departTimer=departResetTimer=0;
  const pendingDone=departDone;departDone=null;
  stopMix(Boolean(U.prefs.mute||document.hidden));
  sleep();
  resizing=false;mode='';
  const reducedMotion=U.prefs.calm||document.body.classList.contains('calm')||document.hidden||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  if(left!==undefined&&!reducedMotion){
    // The farm comes up out of the same light, once it has been drawn.
    const light=document.createElement('div');light.className='daylight';
    const cleanup=()=>{clearTimeout(timer);light.remove()};
    const timer=setTimeout(cleanup,900);
    light.onanimationend=cleanup;
    document.body.append(light);
  }
  // The shut barn is kept, so coming back to the title is instant.
  title?.rest();
  scene=ctx=menuState=null;preload=[];left=gone=undefined;root.classList.remove('leaving');
  root.hidden=true;root.replaceChildren();document.body.classList.remove('inOpening');
  for(const id of ['app','county']){const el=document.getElementById(id);if(el)el.inert=false}
  pendingDone?.();
}
function togglePause(){
  if(mode!=='intro')return;
  paused=!paused;last=performance.now();
  if(paused)stopMix();else startMix();
  const b=find('[data-do="pauseFilm"]');
  if(b)b.textContent=paused?'Resume':'Pause';
  syncLoop();
}
function sound(){
  if(mode==='title'&&find('.wakeAudio')){
    C.score.unlock();return;
  }
  if(mode==='intro'&&blocked){
    // On a fresh origin some browsers require a tap. Offer the whole cue
    // from the top unless the film is well under way, preserving an
    // explicit pause and its position.
    blocked=false;
    if(!paused&&clock<12){clock=0;last=performance.now();render()}
  }else{
    const silent=mode==='intro'?quiet():U.prefs.mute;
    U.prefs.mute=!silent;
    if(mode==='intro'&&silent&&!U.prefs.introVolume)U.prefs.introVolume=80;
    U.savePrefs();
  }
  updateSoundButton();
  if(mode==='intro'){if(quiet())stopMix(true);else startMix()}
  else{stopMix(U.prefs.mute);C.score.sync();U.sfx('peck')}
  syncLoop();
}
function keys(e){
  if(!mode)return false;
  if(popup?.open||e.altKey||e.ctrlKey||e.metaKey)return true;
  if(e.repeat&&['Enter',' ','Escape'].includes(e.key)){e.preventDefault();return true}
  if(e.key==='Escape'&&mode==='intro'){e.preventDefault();skip();return true}
  if(left!==undefined||e.target?.closest?.('button,input,select,textarea,a'))return true;
  if(e.key==='Enter'||e.key===' '){
    e.preventDefault();
    if(mode==='intro')find('[data-do="skipFilm"]')?.click();
    else find('.beginGame')?.click();
  }
  return true;
}
function describe(){
  return {screen:mode,phase:mode,soundtrack:C.score.describe(),slot:U.slot,saved:!!menuState,farm:menuState?.owners?.[0]?.farm,
    shot:mode==='intro'?shot(clock):null,ready:mode==='title'&&!!title?.ready,paused,seconds:+clock.toFixed(2),
    audio:mode==='intro'?(quiet()?'muted':blocked?'needs tap':fallback?'effects':track.paused?'paused':'playing'):null,
    duration:mode==='intro'?duration:null,actions:[...(popup?.open?popup:root).querySelectorAll('button[data-do]:enabled')].map(el=>el.dataset.do),
    text:(popup?.open?popup:root).innerText};
}
// The barn takes a moment to light, so wait until a window stops changing.
window.addEventListener('resize',()=>{if(mode){resizing=true;settled=performance.now()+(mode==='title'?160:0);wake()}});
function resumeMix(){
  last=performance.now();
  if(track.paused)startMix();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    stopMix(true);
    sleep();
  }else{
    resumeMix();
    syncLoop();
  }
});
if(popup){
  popup.addEventListener?.('close',()=>{if(mode)syncLoop()});
  if(typeof MutationObserver==='function'){
    try{
      new MutationObserver(()=>{if(mode)syncLoop()}).observe(popup,{attributes:true,attributeFilter:['open']});
    }catch{}
  }
}
window.addEventListener('pagehide',()=>stopMix(true));
window.addEventListener('pageshow',e=>{if(e.persisted){resumeMix();syncLoop()}});
const prior=window.advanceTime;
window.advanceTime=ms=>{
  if(!mode)return prior?.(ms);
  if(Number.isFinite(ms))advance(Math.max(0,ms)/1000);
  if(mode==='intro'&&!track.paused)alignMix();
  last=performance.now();
};
function sync(){
  document.body.classList.toggle('calm',!!U.prefs.calm);
  if(!mode)return;
  if(quiet())stopMix(true);
  else if(!track.paused)track.volume=introLevel();
  else if(mode==='intro')startMix();
  updateSoundButton();
  if(mode==='title')prepare();
  render();
  syncLoop();
}
C.opening={refreshSound,sync,active:()=>!!mode,current:()=>menuState,show,close,depart,rehearse,play,skip,sound,togglePause,keys,describe};
})();
