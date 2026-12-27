// Original, non-musical Foley for breed powers. Render once per sound, at
// first use. The renderer has its own noise stream and never reads a save.
(() => {
'use strict';
const C=globalThis.CTL,rate=24000;
const {sin,cos,PI,min,max,round,exp,sqrt}=Math,tau=2*PI;

function samples(breed,walk=false){
  const out=new Float32Array(rate);
  let end=0,seed=9497*breed+1327;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

  // Rise, then decay to zero. Use continuous phase for the sliding calls.
  function layer(at,len,amp,attack,fall,fn){
    const from=round(at*rate),n=round(len*rate),rise=max(1,round(attack*rate));
    for(let i=0;i<n;i++){
      const u=i/n;
      out[from+i]+=amp*min(i/rise,1)*(1-u)**fall*fn(u,i/rate);
    }
    end=max(end,from+n);
  }
  function call(at,len,amp,start,finish,attack=.004,fall=2,rough=0){
    let p=0;
    layer(at,len,amp,attack,fall,(u,t)=>{
      const hz=finish+(start-finish)*(1-u)**2;
      p+=tau*hz/rate;
      return sin(p+rough*(1-u)*sin(2.04*p))*(.93+.07*cos(97*t));
    });
  }
  // Resonant, moving band of noise with optional wing beats / turbulence.
  function air(at,len,amp,from,to,attack=.014,beats=0,damping=.8){
    let low=0,band=0;
    layer(at,len,amp,attack,1.22,(u,t)=>{
      const f=2*sin(PI*(from+(to-from)*u)/rate);
      low+=f*band;
      band+=f*(rand()*2-1-low-damping*band);
      return band*(beats?.61-.39*cos(tau*beats*t):1);
    });
  }
  function ping(at,len,amp,hz,ratio){
    call(at,len,amp,hz*1.015,hz,.002,2.7);
    call(at,len*.57,amp*.41,hz*ratio,hz*ratio,.001,3);
  }
  function sparks(at,len,n,amp){
    for(let i=0;i<n;i++){
      const delay=at+len*(i+rand())/n;
      air(delay,.014+.031*rand(),amp*(1-i/n*.72),2500+rand()*1500,780,.001);
    }
  }
  function jet(){
    air(0,.21,.96,1140,290,.009);
    sparks(.024,.14,5,.66);
    if(!walk){
      call(.004,.55,.56,191,61,.035,1.8,1.4);
      air(.016,.69,2.1,295,1120,.065,25);
      air(.06,.57,.6,2110,380,.14);
      sparks(.13,.47,13,.6);
    }
  }
  function wing(at,len,amp){
    air(at,len,amp,540,2750,len*.33);
    air(at+len*.16,len,amp*1.1,1100,300,len*.18);
  }
  switch(breed){
    case 1: // Dragon, fast ignition and two streams of flame.
      jet();
      break;
    case 2: // Bloom, opening buds and the rustle of unfurling leaves.
      for(let j=0;j<(walk?2:5);j++){
        const t=[0,.084,.18,.29,.43][j],hz=[377,624,488,838,1080][j];
        call(t,.109,.63,hz*.6,hz*1.37,.006,2.5,.26);
        air(t,.145,.41,3230,1280,.023,32);
      }
      if(!walk)air(.02,.61,.42,820,3300,.16,9);
      break;
    case 3: // Frost, a brittle fracture followed by narrow icicles.
      air(0,.1,1.08,3900,850,.002);
      sparks(.012,walk?.056:.21,walk?3:10,.86);
      ping(.033,walk?.19:.36,.48,1994,1.68);
      if(!walk){
        ping(.117,.35,.5,2510,1.62);
        ping(.185,.39,.31,3080,1.56);
        air(.09,.49,.71,1630,4140,.12);
      }
      break;
    case 4: // Storm, forked discharge with a short thunder roll.
      for(let j=0;j<(walk?2:5);j++){
        const t=[0,.041,.094,.174,.218][j];
        air(t,.056,.87,3830,480,.001);
        call(t,.064,.45,1390-j*160,95,.002,1.8,3);
      }
      if(!walk){
        air(.09,.55,2.6,510,128,.019,21);
        call(.112,.41,.61,122,46,.012,2.3,1.65);
      }
      break;
    case 5: // Phoenix, a hot updraft and a rising bird cry.
      wing(0,walk?.16:.34,1.24);
      call(.055,walk?.19:.41,.46,480,walk?830:1330,.055,1.1,.34);
      if(!walk){
        wing(.18,.42,.89);
        call(.34,.31,.29,1230,1790,.052,1.5,.22);
        sparks(.21,.41,10,.51);
      }
      break;
    case 6: // Ghost, airy hoots followed by successively fainter doubles.
      for(let j=0;j<(walk?1:3);j++){
        const t=j*.148,v=.63**j,len=walk?.29:.48;
        air(t,len,.64*v,710,1710,.119);
        call(t,len,.49*v,806-j*44,404-j*39,.109,1.3);
        call(t+.012,len,.28*v,815-j*44,397-j*39,.098,1.3);
      }
      break;
    case 7: // Clockwork, a tightening ratchet ending in a brass latch.
      for(let j=0;j<(walk?2:7);j++){
        const t=walk?j*.1:[0,.11,.19,.252,.301,.338,.419][j];
        air(t,.05,1.07,2110,530,.001);
        ping(t,.07,.59,j%2?904:1455,2.38);
      }
      if(!walk){
        ping(.419,.28,.64,583,2.76);
        call(.42,.143,.88,266,108,.002,2,.84);
      }
      break;
    case 8: // Tide, surf receding through a string of bubbles.
      air(0,walk?.23:.67,1.3,730,2410,walk?.06:.18,5.6);
      for(let j=0;j<(walk?2:8);j++){
        const hz=330+rand()*710;
        call(.033+j*.068,.078,.42,hz,hz*1.85,.004,2.6);
      }
      if(!walk)air(.2,.48,.88,2330,420,.05);
      break;
    case 9: // Crystal, a glass strike splitting into beating reflections.
      for(const hz of [972,979])ping(0,walk?.27:.66,.36,hz,2.42);
      if(!walk){
        ping(.108,.52,.29,1459,2.32);
        ping(.204,.49,.21,1941,2.41);
        air(.06,.48,.31,3300,1400,.17);
      }
      break;
    case 10: // Vampire, leathery flaps and a descending bat squeak.
      wing(0,.135,1.62);
      call(.021,.128,.26,2340,970,.016,2,.48);
      if(!walk){
        wing(.115,.15,1.53);wing(.243,.22,1.36);
        call(.175,.15,.22,2720,840,.01,1.8,.48);
        air(.18,.48,1.93,710,157,.12,14);
      }
      break;
    case 11: // Mushroom, hollow caps popping and a dusty spore puff.
      for(let j=0;j<(walk?1:3);j++){
        const t=[0,.128,.286][j],hz=[333,464,223][j];
        call(t,.141,.79,hz*1.82,hz,.007,2.4,.34);
        air(t+.021,.182,.56,1380,500,.018);
      }
      if(!walk)air(.23,.45,.92,2630,740,.056,24);
      break;
    case 12: // Celestial, pinpricks of light spread over a soft shimmer.
      air(0,walk?.25:.73,.37,1120,3500,.092,14);
      for(let j=0;j<(walk?3:9);j++){
        const t=[0,.05,.096,.194,.227,.29,.373,.414,.51][j];
        ping(t,walk?.14:.27,.31,1330+rand()*1220,1.85);
      }
      break;
    case 13: // Mimic, a rubbery cluck imitated by a higher, faster voice.
      for(let j=0;j<2;j++){
        const t=j*(walk?.105:.212),hz=468+j*155,d=(walk?.59:1)*(1-j*.21);
        call(t,.106*d,.7,hz*.71,hz*1.53,.006,1.46,.99);
        call(t+.07*d,.148*d,.53,hz*1.48,hz*.8,.008,2,1.23);
        air(t,.141*d,.36,2190,940,.008);
      }
      break;
    case 14: // Celestial Dragon, a comet sweep with a sparkling wake.
      air(0,walk?.224:.58,1.45,3090,265,.06);
      call(.026,walk?.17:.487,.42,1090,141,.059,1.3,.43);
      for(let j=0;j<(walk?2:6);j++)ping(.083+j*.079,walk?.13:.28,.19,2420-j*218,1.77);
      if(!walk){air(.16,.49,1.36,270,1210,.063,22);sparks(.22,.29,7,.49)}
      break;
    case 15: // Eclipse Phoenix, wings closing over a falling, darkened cry.
      call(0,walk?.23:.5,.42,929,218,.04,1.3,.62);
      air(.012,walk?.22:.36,.97,1540,279,.07,10);
      if(!walk){
        call(.213,.53,.64,194,59,.072,1.56,.96);
        wing(.29,.39,1.58);
        call(.37,.4,.29,320,664,.14,1.44,.31);
      }
      break;
    default:return null; // Classic
  }
  // Match perceived size across sparse and sustained sounds while keeping
  // headroom for two simultaneous birds and the whistle.
  const pcm=out.slice(0,end);
  let power=0,peak=0;
  for(const v of pcm){power+=v*v;peak=max(peak,Math.abs(v))}
  const trim=({3:.8,9:.83,12:.73})[breed]||1;
  const gain=trim*min((walk?.014:.061)/sqrt(power/end),(walk?.085:.36)/peak);
  for(let i=0;i<end;i++)pcm[i]*=gain;
  return pcm;
}

const buffers=new Map(),voices=new Set(),lastStep=new WeakMap();
let nextStep=0;
function buffer(ac,breed,walk){
  const key=breed*2+Number(walk);
  if(!buffers.has(key)){
    const data=samples(breed,walk);
    if(!data)return null;
    const b=ac.createBuffer(1,data.length,rate);
    b.getChannelData(0).set(data);
    buffers.set(key,b);
  }
  return buffers.get(key);
}
function level(kind){
  const prefs=C.ui.prefs;
  if(prefs.mute||document.hidden)return 0;
  const birds=min(1,max(0,prefs.birds/100));
  if(kind!=='yard')return birds;
  if(!prefs.ambience||prefs.calm||document.getElementById('popup').open)return 0;
  return birds*min(1.3,sqrt(prefs.ambienceVolume/39));
}
function release(v){
  voices.delete(v);
  if(v.media){
    clearTimeout(v.timer);
    v.media.onended=v.media.onerror=null;
    v.media.pause();v.media.removeAttribute('src');
    return;
  }
  v.source.disconnect();v.gain.disconnect();v.stereo?.disconnect();
}
function stop(kind){
  for(const v of voices){
    if(kind&&kind!==v.kind)continue;
    voices.delete(v);
    if(v.media){release(v);continue}
    const t=v.source.context.currentTime;
    v.gain.gain.cancelScheduledValues(t);
    v.gain.gain.setTargetAtTime(0,t,.004);
    v.source.stop(t+.022);
  }
}
function sync(scene){
  for(const v of voices){
    const vol=level(v.kind);
    if(!vol||scene==='silent'||(v.kind!=='preview'&&v.kind!==scene)){
      stop(v.kind);
    }else if(v.media)v.media.volume=min(1,vol*v.level);
    else v.gain.gain.setTargetAtTime(vol*v.level,v.source.context.currentTime,.014);
  }
}
function play(kind,breed,walk,pan=0,scale=1,speed=1,delay=0){
  const volume=level(kind)*scale;
  if(!volume||!breed)return false;
  const ac=C.soundscape.context();
  if(!ac){
    if(typeof Audio==='undefined')return false;
    // Pre-rendered from samples() for media-only browsers.
    const url='./assets/'+(walk?'footstep':'power')+'-'+breed+'.mp3';
    const media=new Audio(url),voice={kind,media,level:scale};
    media.volume=min(1,volume);
    media.preservesPitch=false;media.playbackRate=speed;
    media.onended=media.onerror=()=>release(voice);
    voices.add(voice);
    const start=()=>media.play().catch(()=>release(voice));
    if(delay)voice.timer=setTimeout(start,delay*1000);
    else start();
    return true;
  }
  if(ac.state==='closed'||(kind==='yard'&&ac.state!=='running'))return false;
  const clip=buffer(ac,breed,walk);
  if(!clip)return false;
  const source=ac.createBufferSource(),gain=ac.createGain(),stereo=ac.createStereoPanner?.();
  const voice={source,gain,stereo,kind,level:scale};
  source.buffer=clip;source.playbackRate.value=speed;
  gain.gain.value=volume;
  source.connect(gain);
  if(stereo){
    stereo.pan.value=pan;
    gain.connect(stereo);stereo.connect(ac.destination);
  }else gain.connect(ac.destination);
  source.onended=()=>release(voice);
  voices.add(voice);
  source.start(ac.currentTime+delay);
  return true;
}
// Use the recorded heat masks, including on replays. A slight separation
// between two attacks preserves the identity of each lane on mono speakers.
function race(lanes,speed){
  const dual=lanes[0]&&lanes[1];
  for(const [j,breed] of lanes.entries()){
    if(!breed)continue;
    const pitch=(speed>1?1.17:1)*(dual&&j&&lanes[0]===breed?1.07:1);
    play('race',breed,false,(j?1:-1)*(dual?.52:.25),dual?.79:1,pitch,dual&&j?.063:0);
  }
}
// Only audible contacts count toward the spacing budget. Use audio time
// so slow frames, tab switches and accelerated simulations never pile up.
function step(actor,breed,index){
  if(C.soundscape.currentScene()!=='yard'||!level('yard'))return;
  const pan=C.county.yardPan(actor.x,actor.y);
  if(pan===null)return;
  const now=C.soundscape.context()?.currentTime??performance.now()/1000;
  if(now<nextStep||now<(lastStep.get(actor)??0))return;
  const pitch=.94+((actor.id*3+index*7)%13)*.01;
  if(play('yard',breed,true,pan,1,pitch)){
    nextStep=now+1.65;
    lastStep.set(actor,now+5.1+((actor.id+index)%6)*.48);
  }
}
function preview(breed,walk){
  stop('preview');
  return play('preview',breed,walk);
}
C.signatureAudio={samples,rate,race,step,preview,stop,sync};
})();
