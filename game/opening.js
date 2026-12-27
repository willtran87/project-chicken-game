// Keep the film and title outside the simulation. Only a menu selection can
// enter a slot, acquire a career lease or create a saved farm.
(() => {
'use strict';
const C=CTL,U=C.ui,{icon,btn,ib,esc}=U;
const {film,duration,sounds,shot}=C.openingFilm,art=C.openingArt;
const root=document.getElementById('opening'),popup=document.getElementById('popup');
const find=s=>root.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
let mode='',clock=0,paused=false,raf=0,resizing=false,scene,ctx,logo,menuState;
let last=0,lastPaint=0,preload=[];
const skip=()=>mode==='intro'&&landing();
// The track is one local mix. No race timers or career state are involved.
// play() may settle after a pause, skip or replay, so invalidate old requests.
const track=document.getElementById('openingTrack'),source=track.src;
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
const quiet=()=>U.prefs.mute||U.prefs.introVolume===0;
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
  if(mode!=='title')return;
  const button=find('[data-do="frontSound"]');
  if(button&&button.classList.contains('wakeAudio')!==Boolean(C.score.needsGesture()))updateSoundButton();
}
function updateSoundButton(){
  const old=find('[data-do="frontSound"]'),focused=document.activeElement===old;
  old.outerHTML=audioButton();
  if(focused)find('[data-do="frontSound"]').focus({preventScroll:true});
}
function stopMix(){
  request++;
  track.pause();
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
    track.volume=clamp(U.prefs.introVolume/100,0,1);
    alignMix();
    await track.play();
    if(id===request)alignMix();
  }catch(e){
    if(id!==request)return;
    if(e.name==='NotAllowedError')blocked=true;
    else if(track.src.startsWith('blob:')){
      // Some media backends only decode MP3 from a regular URL.
      const blob=track.src;
      track.src=source;URL.revokeObjectURL(blob);
      return startMix();
    }else{stopMix();fallback=true}
    updateSoundButton();
  }
}
function resize(){
  if(!mode)return;
  const cv=find('.reel'),aspect=root.clientWidth/Math.max(1,root.clientHeight),vertical=aspect<=1.1;
  const h=vertical?clamp(Math.round(254/aspect),426,595):clamp(Math.round(714/aspect),342,436);
  cv.width=clamp(Math.round(h*aspect),188,1350);cv.height=h;
  ctx=cv.getContext('2d',{alpha:false,willReadFrequently:true});ctx.imageSmoothingEnabled=false;
  scene=mode==='intro'?film(cv.width,cv.height):art.titleScene(cv.width,cv.height,vertical);
  resizing=false;
}
function render(){
  if(resizing)resize();
  const t=mode==='title'&&U.prefs.calm?0:clock;
  scene(ctx,t);
  if(mode==='intro')find('.progress').style.transform='scaleX('+Math.min(1,t/duration)+')';
}
function advance(dt){
  if(!mode||paused||popup.open||document.hidden)return;
  const prior=clock;
  clock+=dt;
  if(mode==='intro'){
    if(clock>=duration){landing();return}
    if(fallback&&!quiet()&&dt<.3)for(const [t,kind] of sounds)if(prior<t&&clock>=t)U.sfx(kind);
  }
  render();
}
function tick(now){
  raf=requestAnimationFrame(tick);
  if(resizing)render();
  if(popup.open||document.hidden||paused||mode==='title'&&U.prefs.calm){last=now;return}
  if(now-lastPaint>=(mode==='title'?50:30)){
    let dt=clamp((now-last)/1000,0,.1);
    if(mode==='intro'&&!track.paused&&!track.seeking&&track.readyState>=3){
      // Follow the soundtrack through dropped frames. Let the picture keep
      // moving during buffering and rejoin it when audio becomes available.
      if(track.currentTime>clock+.1)dt=track.currentTime-clock;
      else if(clock>track.currentTime+.18)alignMix();
    }
    last=lastPaint=now;
    advance(dt);
  }
  // Spread the expensive SDF poses across the establishing shots.
  if(preload.length&&now-lastPaint<3)preload.shift()();
}
function focusPrimary(){
  if(root.contains(document.activeElement))document.activeElement.blur();
}
function play(){
  C.score.select('silent');
  mode='intro';paused=blocked=fallback=false;clock=0;
  root.innerHTML='<canvas class="reel" role="img" aria-label="Daybreak on the farm. Three chickens sprint for the Golden Egg."></canvas>'+
    '<div class="filmTools">'+audioButton()+btn('pauseFilm','Pause')+btn('skipFilm','Skip '+icon('skip-forward',18),'skipFilm')+'</div><div class="progress"></div>';
  root.setAttribute('aria-label','Opening film');
  preload=[()=>art.model('cup'),()=>art.model('tent')];
  for(let i=0;i<3;i++)preload.push(()=>art.bird(0,'ready',i));
  for(let j=0;j<10;j++)for(let i=0;i<3;i++)preload.push(()=>art.bird(i,'run',j));
  preload.push(()=>art.bird(0,'idle'));
  resize();render();last=lastPaint=performance.now();
  startMix();
}
function landing(){
  stopMix();
  mode='title';clock=0;paused=false;preload=[];
  const s=menuState,o=s?.owners[0];
  const resume=s?'<small>'+esc(o.farm)+' · S'+s.season+' · Day '+s.day+'</small>':'';
  const primary=s?'Continue':'Start game';
  root.setAttribute('aria-label','Chicken League');
  root.innerHTML='<canvas class="reel" aria-hidden="true"></canvas>'+
    '<div role="navigation" class="frontMenu" aria-label="Main menu">'+
    btn('beginGame','<span>'+primary+'</span>'+resume,'beginGame')+
    btn('careers',icon('warehouse')+'Careers')+btn('watchIntro',icon('circle-play')+'Play intro')+
    '</div><div class="frontTools">'+audioButton()+ib('frontSettings','settings','Settings')+'</div>';
  logo??=art.logo();logo.className='wordmark'+(U.prefs.calm?'':' frontReveal');
  logo.setAttribute('role','img');logo.setAttribute('aria-label','Chicken League');
  root.insertBefore(logo,find('.frontMenu'));
  resize();render();last=lastPaint=performance.now();
  C.score.select('title');
  U.prefs.opened=true;U.savePrefs();
  focusPrimary();
}
function show(state,intro){
  if(mode)close();
  document.body.classList.toggle('calm',!!U.prefs.calm);
  document.body.classList.add('inOpening');
  for(const id of ['app','county'])document.getElementById(id).inert=true;
  root.hidden=false;menuState=state;
  prepareMix();
  if(intro&&!U.prefs.calm)play();else landing();
  raf=requestAnimationFrame(tick);
}
function close(){
  if(!mode)return;
  stopMix();cancelAnimationFrame(raf);mode='';
  scene=ctx=menuState=null;preload=[];
  root.hidden=true;root.replaceChildren();document.body.classList.remove('inOpening');
  for(const id of ['app','county'])document.getElementById(id).inert=false;
}
function togglePause(){
  paused=!paused;last=performance.now();
  if(paused)stopMix();else startMix();
  find('[data-do="pauseFilm"]').textContent=paused?'Resume':'Pause';
}
function sound(){
  if(mode==='title'&&find('.wakeAudio')){
    C.score.unlock();return;
  }
  if(mode==='intro'&&blocked){
    // On a fresh origin some browsers require a tap. Offer the whole cue
    // from the top, preserving an explicit pause and its position.
    blocked=false;
    if(!paused){clock=0;last=performance.now();render()}
  }else{
    const silent=mode==='intro'?quiet():U.prefs.mute;
    U.prefs.mute=!silent;
    if(mode==='intro'&&silent&&!U.prefs.introVolume)U.prefs.introVolume=80;
    U.savePrefs();
  }
  updateSoundButton();
  if(mode==='intro'){if(quiet())stopMix();else startMix()}
  else{C.score.sync();U.sfx('peck')}
}
function keys(e){
  if(!mode)return false;
  if(popup.open||e.altKey||e.ctrlKey||e.metaKey)return true;
  if(e.repeat&&['Enter',' ','Escape'].includes(e.key)){e.preventDefault();return true}
  if(e.key==='Escape'&&mode==='intro'){e.preventDefault();skip();return true}
  if(e.target.closest('button'))return true;
  if(e.key==='Enter'||e.key===' '){
    e.preventDefault();
    if(mode==='intro')find('[data-do="skipFilm"]').click();
    else find('.beginGame').click();
  }
  return true;
}
function describe(){
  return {screen:mode,phase:mode,soundtrack:C.score.describe(),slot:U.slot,saved:!!menuState,farm:menuState?.owners[0].farm,
    shot:mode==='intro'?shot(clock):null,paused,seconds:+clock.toFixed(2),
    audio:mode==='intro'?(quiet()?'muted':blocked?'needs tap':fallback?'effects':track.paused?'paused':'playing'):null,
    duration:mode==='intro'?duration:null,actions:[...(popup.open?popup:root).querySelectorAll('button[data-do]:enabled')].map(el=>el.dataset.do),
    text:(popup.open?popup:root).innerText};
}
window.addEventListener('resize',()=>{if(mode)resizing=true});
function resumeMix(){
  last=performance.now();
  if(track.paused)startMix();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMix();else resumeMix()});
window.addEventListener('pagehide',stopMix);
window.addEventListener('pageshow',e=>{if(e.persisted)resumeMix()});
const prior=window.advanceTime;
window.advanceTime=ms=>{
  if(!mode)return prior(ms);
  if(Number.isFinite(ms))advance(Math.max(0,ms)/1000);
  if(mode==='intro'&&!track.paused)alignMix();
  last=performance.now();
};
function sync(){
  document.body.classList.toggle('calm',!!U.prefs.calm);
  updateSoundButton();
  render();
}
C.opening={refreshSound,sync,active:()=>!!mode,show,close,play,skip,sound,togglePause,keys,describe};
})();
