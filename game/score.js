// Two independent loop channels. The opening film has its own locked timeline.
// No campaign clock, league random draws or career writes happen here.
(() => {
'use strict';
const C=CTL,U=C.ui;
const names={
  title:'Ribbon in the Sky',
  yard:'Clover Lane',
  match:'Before the Bell',
  race:'Breakaway',
  market:'Going Twice',
  nest:'Under the Shell',
  club:'Last Call at the Coop',
  league:'Pennant Hall'
};
const channels=['music','ambience'].map(kind=>({kind,key:null,active:null}));
const positions=new Map(),cache=new Map(),retiring=new Set();
let locationId='silent',air='silent',absent=false,context=null,duckTimer=0;
function needsGesture(){
  return !inactive()&&channels.some(ch=>ch.active?.media?ch.active.blocked:
    ch.key&&context?.state==='suspended');
}
function refreshButton(){C.opening?.refreshSound?.()}
const path=key=>'./assets/'+key+'.mp3';
const level=n=>Math.max(0,Math.min(1,n/100));
const inactive=()=>absent||document.hidden||U.prefs.mute||locationId==='silent';
function volume(kind){
  if(inactive()||U.prefs[kind]===false)return 0;
  const music=kind==='music';
  const v=level(music?U.prefs.musicVolume:U.prefs.ambienceVolume);
  if(music)return v;
  // Keep the nearby cart wheels and chickens behind the track. The crowd
  // control also follows the stands when they are full.
  const scale={market:.50,yard:.48,title:.76,club:.64,league:.74,nest:.88,
    match:level(U.prefs.crowd),race:level(U.prefs.crowd)*1.32};
  return v*(scale[locationId]??1);
}
function audioContext(){
  if(!context||context.state==='closed'){
    context=C.soundscape.context();
    context?.addEventListener('statechange',refreshButton);
  }
  return context;
}
// On the web, decode just the nearby music and field recordings. Limit
// resident PCM on phones. Opening index.html from disk uses native audio
// elements because file pages generally disallow fetch of sibling files.
function load(key){
  if(location.protocol==='file:')return null;
  const ac=audioContext();
  if(!ac?.decodeAudioData)return null;
  if(cache.has(key)){
    const entry=cache.get(key);
    cache.delete(key);cache.set(key,entry);
    return entry;
  }
  const entry=fetch(path(key)).then(r=>{
    if(!r.ok)throw Error('Audio unavailable');
    return r.arrayBuffer();
  }).then(bytes=>ac.decodeAudioData(bytes)).catch(()=>{
    if(cache.get(key)===entry)cache.delete(key);
    return null;
  });
  cache.set(key,entry);
  if(cache.size>5)cache.delete(cache.keys().next().value);
  return entry;
}
function dispose(v){
  if(!v||v.dead)return;
  v.dead=true;
  retiring.delete(v);
  cancelAnimationFrame(v.frame);clearTimeout(v.timer);
  if(v.media){
    v.media.pause();v.media.removeAttribute('src');v.media.load();
  }else{
    v.source.stop();v.source.disconnect();v.gain.disconnect();
  }
}
function fade(v,target,duration){
  if(v.dead||target===v.target)return;
  v.target=target;
  if(v.gain){
    const t=context.currentTime,g=v.gain.gain,from=g.value;
    g.cancelScheduledValues(t);g.setValueAtTime(from,t);
    g.linearRampToValueAtTime(target,t+duration);
  }else{
    cancelAnimationFrame(v.frame);
    const start=performance.now(),from=v.media.volume;
    function ramp(now){
      if(v.dead)return;
      const progress=Math.min(1,Math.max(0,(now-start)/(duration*1000)));
      v.media.volume=from+(target-from)*progress;
      if(progress<1)v.frame=requestAnimationFrame(ramp);
    }
    v.frame=requestAnimationFrame(ramp);
  }
}
function retire(v,duration){
  if(!v)return;
  const t=v.media?v.media.currentTime:(context.currentTime-v.started)%v.source.buffer.duration;
  positions.set(v.key,Math.max(0,t));
  if(!duration)return dispose(v);
  retiring.add(v);fade(v,0,duration);
  v.timer=setTimeout(()=>dispose(v),duration*1000+40);
}
function nativePlay(v){
  if(v.dead||v.pending)return;
  v.pending=true;
  v.media.play().then(()=>{v.blocked=false},e=>{v.blocked=e.name==='NotAllowedError'}).finally(()=>{
    v.pending=false;
    if(!v.dead)refreshButton();
  });
}
function voice(key,buf){
  const offset=positions.get(key)||0;
  if(!buf){
    const media=new Audio(path(key));
    const v={key,media};
    media.loop=true;media.volume=0;
    if(offset)media.currentTime=offset;
    nativePlay(v);
    return v;
  }
  const source=context.createBufferSource(),gain=context.createGain();
  gain.gain.value=0;source.buffer=buf;source.loop=true;
  source.connect(gain);gain.connect(context.destination);
  const start=offset%buf.duration;
  source.start(0,start);
  return {key,source,gain,started:context.currentTime-start};
}
async function change(channel,key,duration){
  const job=load(key);
  const buf=job?await job:null;
  // A pan or mute can complete while a download is in progress.
  if(channel.key!==key||inactive()||channel.active?.key===key)return;
  const next=voice(key,buf);
  retire(channel.active,duration);
  channel.active=next;
  fade(next,volume(channel.kind),duration);
}
function sync(){
  const off=inactive();
  if(off)for(const v of retiring)dispose(v);
  for(const ch of channels){
    const gain=volume(ch.kind),key=gain?ch.kind+'-'+locationId:null;
    if(!key){
      ch.key=null;retire(ch.active,0);ch.active=null;
      for(const v of retiring)if(v.key.startsWith(ch.kind+'-'))dispose(v);
    }else if(ch.active?.key===key){
      ch.key=key;fade(ch.active,gain,.10);
    }else if(ch.key!==key){
      ch.key=key;
      const short=locationId==='race'||ch.active?.key.endsWith('-race');
      change(ch,key,short?.18:.8);
    }
  }
  if(!off&&locationId==='match'&&volume('music'))load('music-race');
  if(off)C.soundscape.stop();
  else C.soundscape.setScene(air);
  refreshButton();
}
function select(next,ambient=next){
  const key=Object.hasOwn(names,next)?next:'silent';
  if(key==='race'&&locationId!==key){
    // Alternate downbeats between fixtures so a fast career gets both
    // halves of the tune. Held heats retain the same playhead.
    const second=U.s?.day%2===0;
    positions.set('music-race',second?12:0);
    positions.set('ambience-race',0);
  }
  locationId=key;air=ambient;
  sync();
}
function unlock(event){
  if(!U.prefs||U.prefs.mute||event?.target?.closest?.('.wakeAudio'))return;
  const ac=audioContext();
  if(ac?.state==='suspended'||ac?.state==='interrupted')ac.resume().catch(()=>{});
  for(const ch of channels)if(ch.active?.media?.paused)nativePlay(ch.active);
}
function describe(){
  const status={scene:locationId,title:names[locationId],ambientScene:air};
  for(const {active:v,kind} of channels){
    status[kind]=v?{key:v.key,volume:v.target,playing:v.media?!v.media.paused:context.state==='running',
      seconds:v.media?v.media.currentTime:(context.currentTime-v.started)%v.source.buffer.duration}:null;
  }
  return status;
}
function hasAmbience(){
  const a=channels[1].active;
  return !inactive()&&!!a&&(a.media?!a.media.paused&&!a.blocked:context?.state==='running');
}
function rampDuck(v,to,duration){
  if(!v||v.dead)return;
  if(v.gain){
    const t=context.currentTime,g=v.gain.gain,from=g.value;
    g.cancelScheduledValues(t);g.setValueAtTime(from,t);
    g.linearRampToValueAtTime(to,t+duration);
  }else{
    cancelAnimationFrame(v.frame);
    const start=performance.now(),from=v.media.volume;
    function step(now){
      if(v.dead)return;
      const p=Math.min(1,Math.max(0,(now-start)/(duration*1000)));
      v.media.volume=from+(to-from)*p;
      if(p<1)v.frame=requestAnimationFrame(step);
    }
    v.frame=requestAnimationFrame(step);
  }
}
function duck(ms=900,factor=.45){
  if(inactive())return;
  const v=channels[0].active;
  if(!v||v.dead)return;
  const steady=volume('music');
  if(!steady)return;
  const f=Math.max(0,Math.min(1,factor));
  clearTimeout(duckTimer);
  rampDuck(v,steady*f,.08);
  duckTimer=setTimeout(()=>{
    duckTimer=0;
    if(!inactive()&&channels[0].active===v&&!v.dead)rampDuck(v,volume('music'),.28);
  },Math.max(80,Number(ms)||900));
}
for(const name of ['pointerdown','keydown','touchend','click'])document.addEventListener(name,unlock,{passive:true,capture:true});
document.addEventListener('visibilitychange',sync);
window.addEventListener('pagehide',()=>{absent=true;sync()});
window.addEventListener('pageshow',e=>{if(e.persisted){absent=false;sync()}});
C.score={select,sync,describe,unlock,needsGesture,hasAmbience,duck};
})();
