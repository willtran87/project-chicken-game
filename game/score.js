// Two independent loop channels. The opening film has its own locked timeline.
// No campaign clock, league random draws or career writes happen here.
(() => {
'use strict';
const C=globalThis.CTL,U=C?.ui||{prefs:{}};
const names={
  title:'Ribbon in the Sky',
  yard:'Clover Lane',
  match:'Before the Bell',
  race:'Breakaway',
  market:'Going Twice',
  nest:'Under the Shell',
  club:'Last Call at the Coop',
  league:'Pennant Hall',
  grounds:'Parade by the Sea'
};
// A mini game brings its own music and says where in it the game has got to. A
// piece plays once, however long it is here. The ones to wait to go round.
const pieces={open:5.9,run:12.4,tally:4.6,win:20.4,carry:20.4,wait:Infinity};
const isPiece=key=>key.startsWith('music-game-'),isWait=key=>!!key?.startsWith('music-game-wait');
const channels=['music','ambience'].map(kind=>({kind,key:null,active:null,deferred:false}));
const positions=new Map(),loops=new Map(),effects=new Map(),tracks=new Map(),retiring=new Set();
tracks.limit=8;
let locationId='silent',air='silent',absent=false,context=null,duckTimer=0,piece=null,ending=0;
const isRunning=ac=>Boolean(ac&&(!ac.state||ac.state==='running'));
// A career deep link can paint the yard before a user gesture permits sound.
// Wait to download its loops until the first interaction.
let waitingForInput=typeof location!=='undefined'&&location.protocol!=='file:'&&!(typeof navigator!=='undefined'&&navigator.userActivation?.hasBeenActive);
function needsGesture(){
  return !inactive()&&(waitingForInput||channels.some(ch=>{
    if(ch.active?.media)return ch.active.blocked;
    const st=(ch.active?.source?.context||context)?.state;
    return Boolean(ch.key&&(st==='suspended'||st==='interrupted'));
  }));
}
function refreshButton(){C.opening?.refreshSound?.()}
function onStateChange(){
  if(isRunning(context)&&channels.some(ch=>ch.deferred))sync();
  else{refreshButton();C.soundscape?.sync?.()}
}
const path=key=>'./assets/'+key+'.mp3';
const level=(n,fallback=0)=>{const x=Number(n??fallback);return Number.isFinite(x)?Math.max(0,Math.min(1,x/100)):0};
const clamp01=x=>{const n=Number(x);return Number.isFinite(n)?Math.max(0,Math.min(1,n)):0};
const isHidden=()=>typeof document!=='undefined'&&Boolean(document.hidden);
const inactive=()=>absent||isHidden()||U.prefs?.mute||locationId==='silent';
function volume(kind){
  if(inactive()||U.prefs?.[kind]===false)return 0;
  const music=kind==='music';
  const v=level(music?U.prefs.musicVolume:U.prefs.ambienceVolume,music?36:39);
  if(music)return v;
  // Keep the nearby cart wheels and chickens behind the track. The crowd
  // control also follows the stands when they are full.
  const crowd=level(U.prefs.crowd,60);
  const scale={market:.50,yard:.48,title:.76,club:.64,league:.74,nest:.88,
    grounds:.74,match:crowd,race:crowd*1.32};
  return Math.min(1,v*(scale[locationId]??1));
}
function audioContext(){
  if(!context||context.state==='closed'){
    context=C.soundscape?.context?.()||null;
    context?.addEventListener?.('statechange',onStateChange);
  }
  return context;
}
// Decoding a recording keeps a processor core busy for up to a fifth of a second,
// and a new screen needs those cores to appear. So let the screen come first,
// then take one recording at a time, beginning with what should be playing. The
// old tune plays on until then.
const undecoded=[],SETTLE=450;
let decoding=false,movedAt=-SETTLE;
function decode(ac,key,bytes){
  return new Promise(done=>{
    undecoded.push({ac,key,bytes,done});
    if(!decoding)decodeAll();
  });
}
async function decodeAll(){
  decoding=true;
  while(undecoded.length){
    const wait=movedAt+SETTLE-performance.now();
    if(wait>0){await new Promise(go=>setTimeout(go,wait));continue}
    const first=undecoded.findIndex(job=>channels.some(ch=>ch.key===job.key));
    const [job]=undecoded.splice(Math.max(0,first),1);
    const sound=(async()=>job.ac.decodeAudioData(job.bytes))();
    job.done(sound);
    // One that never finishes must not hold up the rest.
    await Promise.race([sound,new Promise(go=>setTimeout(go,5000))]).catch(()=>{});
  }
  decoding=false;
}
// On the web, decode just the nearby music and field recordings. Limit
// resident PCM on phones. Opening index.html from disk uses native audio
// elements because file pages generally disallow fetch of sibling files.
function load(key,cache=loops){
  if(typeof location!=='undefined'&&location.protocol==='file:')return null;
  if(typeof fetch!=='function')return null;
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
  }).then(bytes=>decode(ac,key,bytes)).catch(()=>{
    if(cache.get(key)===entry)cache.delete(key);
    return null;
  });
  cache.set(key,entry);
  if(cache.size>(cache.limit||5))cache.delete(cache.keys().next().value);
  return entry;
}
function disconnectNodes(v){
  if(v.disconnected)return;
  v.disconnected=true;
  clearTimeout(v.cleanupTimer);
  try{v.source.onended=null}catch{}
  try{v.source.disconnect()}catch{}
  try{v.gain.disconnect()}catch{}
  try{v.pan?.disconnect()}catch{}
}
function dispose(v,immediate=false){
  if(!v||v.dead)return;
  v.dead=true;
  retiring.delete(v);
  if(typeof cancelAnimationFrame==='function')cancelAnimationFrame(v.frame);
  clearTimeout(v.timer);
  if(v.media){
    v.media.onended=v.media.onerror=v.media.onloadedmetadata=null;
    try{v.media.pause();v.media.removeAttribute('src');v.media.load()}catch{}
    return;
  }
  const ac=v.source?.context||context;
  const cur=v.gain?.gain?.value;
  if(!immediate&&!absent&&!isHidden()&&isRunning(ac)&&Number.isFinite(cur)&&cur>0.001){
    try{
      const t=ac.currentTime,g=v.gain.gain;
      g.cancelScheduledValues(t);g.setValueAtTime(cur,t);
      g.linearRampToValueAtTime(0,t+.012);
      v.source.onended=()=>disconnectNodes(v);
      v.source.stop(t+.015);
      v.cleanupTimer=setTimeout(()=>disconnectNodes(v),45);
      return;
    }catch{}
  }
  try{v.source.stop()}catch{}
  disconnectNodes(v);
}
function fade(v,target,duration){
  const goal=clamp01(target);
  if(!v||v.dead||goal===v.target)return;
  v.target=goal;
  const dur=Number.isFinite(duration)&&duration>0?duration:0;
  if(v.gain){
    const ac=v.source?.context||context;
    if(!ac||ac.state==='closed')return;
    const t=ac.currentTime,g=v.gain.gain,from=Number.isFinite(g.value)?g.value:0;
    g.cancelScheduledValues(t);g.setValueAtTime(from,t);
    if(dur>0)g.linearRampToValueAtTime(goal,t+dur);
    else g.setValueAtTime(goal,t);
  }else if(v.media){
    if(typeof cancelAnimationFrame==='function')cancelAnimationFrame(v.frame);
    if(!dur||typeof requestAnimationFrame!=='function'){v.media.volume=goal;return}
    const start=performance.now(),from=clamp01(v.media.volume);
    function ramp(now){
      if(v.dead)return;
      const progress=Math.min(1,Math.max(0,(now-start)/(dur*1000)));
      v.media.volume=clamp01(from+(goal-from)*progress);
      if(progress<1)v.frame=requestAnimationFrame(ramp);
    }
    v.frame=requestAnimationFrame(ramp);
  }
}
function voiceTime(v){
  if(!v)return 0;
  if(v.media)return Number.isFinite(v.media.currentTime)?Math.max(0,v.media.currentTime):0;
  const dur=v.source?.buffer?.duration||0;
  if(!dur)return 0;
  const ac=v.source.context||context;
  const raw=(ac?ac.currentTime:0)-v.started;
  return Number.isFinite(raw)?((raw%dur)+dur)%dur:0;
}
function retire(v,duration,immediate=false){
  if(!v||v.dead)return;
  positions.set(v.key,voiceTime(v));
  if(!duration)return dispose(v,immediate);
  const ac=v.source?.context||context;
  if(v.gain&&!isRunning(ac))return dispose(v,true);
  retiring.add(v);fade(v,0,duration);
  v.timer=setTimeout(()=>dispose(v,true),duration*1000+40);
}
function nativePlay(v){
  if(v.dead||v.pending)return;
  v.pending=true;
  Promise.resolve(v.media.play()).then(()=>{v.blocked=false;v.failed=false},e=>{
    v.blocked=e?.name==='NotAllowedError';
    v.failed=!v.blocked&&e?.name!=='AbortError';
  }).finally(()=>{
    v.pending=false;
    if(!v.dead){
      refreshButton();
      if(channels[1].active===v)C.soundscape?.sync?.();
    }
  });
}
function voice(key,buf,loop=true,side=0,offset=loop?positions.get(key)||0:0){
  const ac=buf?audioContext():null;
  if(!buf||!ac||ac.state==='closed'){
    if(typeof Audio==='undefined')return null;
    const media=new Audio(path(key));
    const v={key,media};
    media.loop=loop;media.volume=0;
    if(offset){
      try{media.currentTime=offset}catch{}
      media.onloadedmetadata=()=>{
        media.onloadedmetadata=null;
        if(!v.dead&&media.currentTime<.05){
          try{media.currentTime=media.duration>0?offset%media.duration:offset}catch{}
        }
      };
    }
    nativePlay(v);
    return v;
  }
  if(!isRunning(ac))return null;
  const source=ac.createBufferSource(),gain=ac.createGain();
  gain.gain.value=0;source.buffer=buf;source.loop=loop;
  const panVal=Math.max(-1,Math.min(1,Number(side)||0));
  const pan=panVal&&ac.createStereoPanner?ac.createStereoPanner():null;
  if(pan){pan.pan.value=panVal;pan.connect(ac.destination)}
  source.connect(gain);gain.connect(pan||ac.destination);
  const start=buf.duration>0?offset%buf.duration:0;
  source.start(0,start);
  return {key,source,gain,pan,started:ac.currentTime-start};
}
// Every version of the waiting music is the same eight bars, so one takes over
// from another without missing a beat.
const reached=channel=>piece.loop?isWait(channel.active?.key)?voiceTime(channel.active):0:Math.max(0,(performance.now()-piece.began)/1000);
async function change(channel,key,duration){
  const mini=isPiece(key),job=load(key,mini?tracks:loops);
  const buf=job?await job:null;
  // A pan or mute can complete while a download is in progress.
  if(channel.key!==key||inactive()||channel.active?.key===key)return;
  const at=mini?reached(channel):undefined;
  // It took so long to arrive that it is over.
  if(mini&&at>piece.length-.4)return;
  const next=mini?voice(key,buf,piece.loop,0,at):voice(key,buf);
  if(!next){
    const ac=buf?audioContext():null;
    if(ac&&ac.state!=='closed'&&!isRunning(ac)){
      channel.deferred=true;
      if(channel.active){retire(channel.active,0,true);channel.active=null}
      refreshButton();
    }
    return;
  }
  channel.deferred=false;
  if(channel.kind==='music'){clearTimeout(duckTimer);duckTimer=0}
  retire(channel.active,duration);
  channel.active=next;
  // A piece that starts at its beginning starts with a bang.
  fade(next,volume(channel.kind),mini&&!piece.loop?.012:duration);
  if(channel.kind==='ambience')C.soundscape?.sync?.();
}
// One short venue sound at a time. A new selection takes priority over
// the practice birds, even when the first download is still pending.
let cue;
const venueKey=id=>'olympics/grounds-'+id;
function cueLevel(ambient){
  if(inactive()||locationId!=='grounds')return 0;
  const p=U.prefs||{};
  return clamp01(ambient?(p.calm?0:volume('ambience')*level(p.birds,85)*.56):level(p.volume,80)*.56);
}
function silenceVenue(){
  const active=cue;
  cue=null;
  if(active?.voice)dispose(active.voice);
}
async function venueCue(id,ambient=false){
  if((ambient&&cue)||!cueLevel(ambient))return;
  silenceVenue();
  const request=cue={id,ambient},key=venueKey(id);
  try{
    const job=load(key,effects),buf=job?await job:null;
    if(cue!==request)return;
    const gain=cueLevel(ambient);
    if(!gain)return silenceVenue();
    const pan=(C.groundsArt?.sites?.[id]?.x||0)/320;
    const v=request.voice=voice(key,buf,false,pan);
    if(!v)return silenceVenue();
    const end=()=>{if(cue===request)silenceVenue()};
    if(v.media){
      v.media.onended=v.media.onerror=end;
      v.media.volume=clamp01(gain);v.target=clamp01(gain);
    }else{
      v.source.onended=end;
      fade(v,gain,.005);
    }
    // Some media-only browsers never dispatch ended after a blocked play.
    v.timer=setTimeout(end,1600);
  }catch{if(cue===request)silenceVenue()}
}
function sync(){
  if(waitingForInput){refreshButton();return}
  const off=inactive(),immediate=absent||isHidden();
  if(cue){
    const gain=cueLevel(cue.ambient);
    if(!gain)silenceVenue();
    else if(cue.voice)fade(cue.voice,gain,.035);
  }
  if(off){
    clearTimeout(duckTimer);duckTimer=0;
    for(const v of Array.from(retiring))dispose(v,immediate);
  }
  for(const ch of channels){
    const gain=volume(ch.kind),mini=ch.kind==='music'&&piece,key=!gain||mini&&!mini.id?null:mini?'music-game-'+mini.id:ch.kind+'-'+locationId;
    if(!key){
      if(ch.kind==='music'){clearTimeout(duckTimer);duckTimer=0}
      ch.key=null;ch.deferred=false;
      for(const v of Array.from(retiring))if(v.key.startsWith(ch.kind+'-'))dispose(v,immediate);
      retire(ch.active,mini&&!off?.16:0,immediate);ch.active=null;
    }else if(ch.active?.key===key){
      ch.key=key;ch.deferred=false;fade(ch.active,gain,.10);
    }else if(ch.key!==key||(ch.deferred&&isRunning(audioContext()))){
      ch.key=key;ch.deferred=false;
      const short=mini?isWait(ch.active?.key)&&mini.loop?.7:.14:ch.kind==='music'&&isPiece(ch.active?.key||'')?1.4:locationId==='race'||ch.active?.key.endsWith('-race')?.18:.8;
      change(ch,key,short);
    }
  }
  if(!off&&locationId==='grounds'&&(cueLevel(false)||cueLevel(true))){
    for(const e of U.olympicEvents||[])load(venueKey(e.key),effects);
  }
  // The race follows the lineup, so have its sound ready before the birds run.
  if(!off&&locationId==='match')for(const ch of channels)if(volume(ch.kind))load(ch.kind+'-race');
  if(off)C.soundscape?.stop?.();
  else C.soundscape?.setScene?.(air);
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
  if(locationId!==key){movedAt=performance.now();if(!piece)tracks.clear()}
  locationId=key;air=ambient;
  sync();
}
// Which piece a mini game is on, and how many seconds into it the game is. Say so
// as often as you like: it only moves the music when the two have come apart.
// Nothing hands the tune back to the place you are in. '' is a silence.
function stage(id=null,at=0){
  const began=performance.now()-at*1000,same=piece&&piece.id===id;
  if(id===null&&!piece||same&&(!id||piece.loop||Math.abs(began-piece.began)<170))return;
  clearTimeout(ending);
  const length=id?pieces[id.split('-')[0]]:0,ch=channels[0];
  piece=id===null?null:{id,began,length,loop:length===Infinity};
  if(same&&ch.active){retire(ch.active,.1);ch.active=ch.key=null}
  if(id&&!piece.loop)ending=setTimeout(()=>{piece=null;sync()},Math.max(0,length-at)*1000);
  sync();
}
// Fetch what is about to be wanted, so that it can start on the beat.
function ready(...ids){
  if(waitingForInput||!volume('music'))return;
  for(const id of ids)load('music-game-'+id,tracks);
}
function unlock(event){
  if(!U.prefs||event?.target?.closest?.('.wakeAudio'))return;
  if(waitingForInput){waitingForInput=false;sync()}
  if(U.prefs.mute)return;
  const ac=audioContext();
  if(ac?.state==='suspended'||ac?.state==='interrupted'){
    Promise.resolve(ac.resume()).then(()=>{
      if(isRunning(ac)&&channels.some(ch=>ch.deferred))sync();
      else{refreshButton();C.soundscape?.sync?.()}
    },()=>{});
  }
  for(const ch of channels)if(ch.active?.media?.paused&&!ch.active.failed)nativePlay(ch.active);
}
function describe(){
  const status={scene:locationId,title:!piece?.id?names[locationId]:/^(win|carry)/.test(piece.id)?'Carried Home':'The County Reel',piece:piece?.id,ambientScene:air};
  if(cue?.voice)status.venue={id:cue.id,practice:cue.ambient,volume:cue.voice.target};
  for(const {active:v,kind} of channels){
    const ac=v?.source?.context||context;
    status[kind]=v?{key:v.key,volume:v.target,playing:v.media?!v.media.paused:isRunning(ac),
      seconds:voiceTime(v)}:null;
  }
  return status;
}
function hasAmbience(){
  const a=channels[1].active;
  return !inactive()&&!!a&&(a.media?!a.media.paused&&!a.blocked:isRunning(a.source?.context||context));
}
function rampDuck(v,to,duration){
  if(!v||v.dead)return;
  const goal=clamp01(to),dur=Number.isFinite(duration)&&duration>0?duration:0;
  if(v.gain){
    const ac=v.source?.context||context;
    if(!ac||ac.state==='closed')return;
    const t=ac.currentTime,g=v.gain.gain,from=Number.isFinite(g.value)?g.value:0;
    g.cancelScheduledValues(t);g.setValueAtTime(from,t);
    if(dur>0)g.linearRampToValueAtTime(goal,t+dur);
    else g.setValueAtTime(goal,t);
  }else if(v.media){
    if(typeof cancelAnimationFrame==='function')cancelAnimationFrame(v.frame);
    if(!dur||typeof requestAnimationFrame!=='function'){v.media.volume=goal;return}
    const start=performance.now(),from=clamp01(v.media.volume);
    function step(now){
      if(v.dead)return;
      const p=Math.min(1,Math.max(0,(now-start)/(dur*1000)));
      v.media.volume=clamp01(from+(goal-from)*p);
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
  const f=clamp01(factor);
  clearTimeout(duckTimer);
  rampDuck(v,steady*f,.08);
  duckTimer=setTimeout(()=>{
    duckTimer=0;
    if(!inactive()&&channels[0].active===v&&!v.dead)rampDuck(v,volume('music'),.28);
  },Math.max(80,Number(ms)||900));
}
if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){
  for(const name of ['pointerdown','keydown','touchend','click'])document.addEventListener(name,unlock,{passive:true,capture:true});
  document.addEventListener('visibilitychange',sync);
}
if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){
  window.addEventListener('pagehide',()=>{absent=true;sync()});
  window.addEventListener('pageshow',e=>{if(e.persisted){absent=false;sync()}});
}
if(C)C.score={select,sync,describe,unlock,needsGesture,hasAmbience,duck,venueCue,silenceVenue,stage,ready,audible:()=>volume('music')>0};
})();
