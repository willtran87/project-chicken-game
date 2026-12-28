// Original, non-musical Foley for breed powers. Render once per sound, at
// first use. The renderer has its own noise stream and never reads a save.
(() => {
'use strict';
const C=globalThis.CTL,rate=24000;
const {sin,cos,PI,min,max,round,exp,sqrt}=Math,tau=2*PI;

// The shell begins to crack at 340 ms and bursts at 800 ms. Every layer
// gets rendered into one clip so skip, mute and replay act on the whole take.
function hatchSound(id,{air,wing,call,sparks,ping}){
  const pitch=[0,674,1130,1290,980,1450,800,937,870,1520,1040,665,1370,890,1190,745][id];
  for(const t of [.061,.328,.577]){
    call(t,.079,.32,pitch*.78,pitch*.42,.002,2,.34);
    air(t,.059,.48,2150,520,.002);
  }
  sparks(.34,.21,5,.58);sparks(.67,.16,8,.74);
  air(.795,.17,1.14,3170,730,.003);
  call(.8,.145,.4,315,89,.005,2,1.62);
  // A chick answering the sound of its own shell. Distinct inflection,
  // timing and breath for each breed, independent of the race and walk.
  function peep(at,scale=1,len=.16){
    const hz=pitch*scale;
    call(at,len*.53,.26,hz*.78,hz*1.19,.017,.84,.36);
    call(at+len*.38,len*.78,.25,hz*1.22,hz*.82,.014,1.41,.23);
    air(at,len,.16,hz,2*hz,.033);
  }
  switch(id){
    case 1: // Two hollow puffs become a tiny fire roar.
      for(const t of [.83,1.03]){
        air(t,.49,1.35,330,1610,.053,27);
        call(t,.38,.38,229,89,.03,1.3,2.2);sparks(t,.39,10,.42);
      }
      peep(1.46,1.18,.24);break;
    case 2: // Staggered buds and fluttering leaf tips.
      for(let i=0;i<6;i++){
        const t=.78+i*.093,hz=293+i*107;
        call(t,.084,.49,hz,hz*2.1,.01,2,.2);
        air(t,.23,.43,810,3100,.035,39);
      }
      peep(1.45);peep(1.64,1.09,.105);break;
    case 3: // Ice crazes from side to side.
      for(let i=0;i<7;i++){
        const t=.728+.077*i;
        air(t,.08,.6,3900,1400,.002);
        ping(t,.29,.24,1690+(i*691)%1599,1.64);
      }
      peep(1.44,1,.22);break;
    case 4: // A static snap, answering bolt and muffled thunder.
      for(const t of [.69,.834,.93,1.01]){
        call(t,.093,.47,2010,174,.002,2,3.7);air(t,.083,.83,3500,690,.001);
      }
      air(.93,.74,2.06,454,96,.025,14);peep(1.32,.93);peep(1.52,1.14);break;
    case 5: // Big wingbeats open into an ascending cry.
      wing(.72,.42,1.1);wing(1.02,.53,.95);
      call(.92,.65,.27,396,1455,.124,1.18,.32);peep(1.48,1,.29);break;
    case 6: // Receding, detuned calls.
      for(let i=0;i<4;i++){
        const t=.68+i*.21;
        call(t,.58,.34*(1-.19*i),388,680-41*i,.134,1.4);
        call(t,.56,.23*(1-.17*i),397,692-41*i,.145,1.4);
      }
      peep(1.09,.9,.23);break;
    case 7: // Wind up, click into place, then release a coiled spring.
      for(let i=0;i<8;i++){
        const t=.24+i*.096;
        ping(t,.049,.32,i%2?858:1570,2.1);air(t,.041,.83,2350,760,.001);
      }
      call(.96,.47,.51,251,943,.004,2.2,1.16);
      ping(1.288,.38,.32,659,2.71);peep(1.54,1,.09);break;
    case 8: // The shell bubbles up through a breaking wave.
      for(let i=0;i<14;i++){
        const hz=306+(i*311)%533;
        call(.46+i*.067,.078,.37,hz,hz*1.72,.006,1.98);
      }
      air(.79,.87,1.14,2340,370,.155,6);peep(1.49,1.19,.18);break;
    case 9: // The two halves ring like different thicknesses of glass.
      for(const hz of [1042,1051])ping(.81,.83,.32,hz,2.5);
      ping(1.09,.62,.19,1778,1.91);peep(1.28,.86,.22);break;
    case 10: // A heartbeat, a squeak, then bats leaving the rafters.
      for(const t of [.34,.47,.81,.94])call(t,.18,.52,171,66,.014,2.1,.52);
      for(let j=0;j<5;j++)wing(.9+j*.102,.145,1.6-j*.16);
      peep(1.08,1.43,.097);peep(1.44,.83,.19);break;
    case 11: // A soft hollow plop for each cap, with a dusty last puff.
      for(let j=0;j<5;j++){
        const hz=[303,243,416,331,197][j];
        call(.81+j*.095,.18,.6,hz*1.67,hz,.007,2,.54);
      }
      air(1.19,.49,.94,930,2740,.088,21);peep(1.47,1.18,.25);break;
    case 12: // Pinpricks joining up to form the constellation.
      for(let j=0;j<11;j++)ping(.67+j*.073,.36,.19,1396+(j*863)%1177,1.74);
      air(.59,1.18,.4,530,3200,.246,11);peep(1.41,1,.27);break;
    case 13: // Rubber chirp, reflection and an answering pair.
      peep(.76,.81,.21);peep(.997,1.18,.165);
      peep(1.256,.84,.115);peep(1.39,1.22,.115);
      call(1.54,.21,.33,1120,391,.009,2,.96);break;
    case 14: // Crossing comet tails.
      for(const t of [.771,1.05]){
        air(t,.61,1.21,2680,207,.13);
        call(t,.45,.25,1730,130,.073,1.6,.61);
        sparks(t+.19,.26,10,.41);
      }
      peep(1.53,1,.24);break;
    case 15: // Eclipse sweeps in and out, leaving one low call.
      call(.46,.63,.38,433,98,.174,1.16,1.37);
      air(.48,.64,.97,2270,167,.198,12);
      wing(1.1,.61,1.49);call(1.088,.64,.39,96,760,.112,1.55,.57);
      peep(1.53,.84,.26);break;
  }
}
function samples(breed,mode=false){
  if(!Number.isInteger(breed)||breed<1||breed>15)return null;
  const hatch=mode==='hatch',walk=mode===true;
  const out=new Float32Array(rate*(hatch?2:1));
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
  if(hatch)hatchSound(breed,{air,wing,call,sparks,ping});
  else switch(breed){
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
  if(!end)return null;
  const pcm=out.slice(0,end);
  let power=0,peak=0;
  for(const v of pcm){power+=v*v;peak=max(peak,Math.abs(v))}
  if(!(power>0&&peak>0))return null;
  const trim=({3:.8,9:.83,12:.73})[breed]||1;
  const gain=trim*min((walk?.014:.061)/sqrt(power/end),(walk?.085:.36)/peak);
  for(let i=0;i<end;i++)pcm[i]*=gain;
  return pcm;
}

const buffers=new Map(),voices=new Set(),lastStep=new WeakMap();
let nextStep=0,bufferCtx=null;
function buffer(ac,breed,mode){
  if(bufferCtx&&bufferCtx!==ac){buffers.clear();bufferCtx=ac}
  else if(!bufferCtx)bufferCtx=ac;
  const key=breed+'/'+mode;
  if(!buffers.has(key)){
    const data=samples(breed,mode);
    if(!data)return null;
    const b=ac.createBuffer(1,data.length,rate);
    b.getChannelData(0).set(data);
    buffers.set(key,b);
  }
  return buffers.get(key);
}
function level(kind){
  const prefs=C.ui?.prefs||{};
  if(prefs.mute||(typeof document!=='undefined'&&document.hidden))return 0;
  const rawBirds=Number(prefs.birds??85);
  const birds=Number.isFinite(rawBirds)?min(1,max(0,rawBirds/100)):0;
  if(kind!=='yard')return birds;
  if(prefs.ambience===false||prefs.calm||(typeof document!=='undefined'&&document.getElementById('popup')?.open))return 0;
  const rawAmb=Number(prefs.ambienceVolume??39);
  const amb=Number.isFinite(rawAmb)?max(0,rawAmb):0;
  return birds*min(1.3,sqrt(amb/39));
}
const isRunning=ac=>Boolean(ac&&(!ac.state||ac.state==='running'));
function release(v){
  if(!v||v.released)return;
  v.released=true;
  voices.delete(v);
  clearTimeout(v.timer);
  if(v.media){
    v.media.onended=v.media.onerror=v.media.onloadedmetadata=null;
    try{v.media.pause();v.media.removeAttribute('src');v.media.load()}catch{}
    return;
  }
  try{v.source.onended=null}catch{}
  try{v.source.disconnect()}catch{}
  try{v.gain.disconnect()}catch{}
  try{v.stereo?.disconnect()}catch{}
}
function stop(kind){
  for(const v of Array.from(voices)){
    if(kind&&kind!==v.kind)continue;
    voices.delete(v);
    if(v.media){release(v);continue}
    const ac=v.source?.context;
    const t=ac?.currentTime??0;
    if(!isRunning(ac)||v.startAt>t){
      try{v.source.stop()}catch{}
      release(v);
      continue;
    }
    try{
      const g=v.gain.gain,cur=Number.isFinite(g.value)?g.value:0;
      g.cancelScheduledValues(t);
      g.setValueAtTime(cur,t);
      g.linearRampToValueAtTime(0,t+.018);
      v.source.stop(t+.022);
      v.timer=setTimeout(()=>release(v),60);
    }catch{release(v)}
  }
}
function sync(scene){
  for(const v of Array.from(voices)){
    const vol=level(v.kind);
    if(!vol||scene==='silent'||(v.kind!=='preview'&&v.kind!==scene)){
      stop(v.kind);
    }else if(v.media)v.media.volume=min(1,max(0,vol*v.level));
    else{
      const ac=v.source?.context;
      if(!ac||ac.state==='closed'){release(v);continue}
      try{v.gain.gain.setTargetAtTime(vol*v.level,ac.currentTime,.014)}catch{}
    }
  }
}
function play(kind,breed,mode,pan=0,scale=1,speed=1,delay=0,offset=0){
  const volume=level(kind)*scale;
  if(!Number.isFinite(volume)||volume<=0||!breed)return false;
  const safeSpeed=max(.25,min(4,Number.isFinite(speed)?speed:1));
  const safeDelay=max(0,Number.isFinite(delay)?delay:0);
  const safeOffset=max(0,Number.isFinite(offset)?offset:0);
  const ac=C.soundscape?.context?.();
  if(!ac){
    if(typeof Audio==='undefined')return false;
    // Pre-rendered from samples() for media-only browsers.
    const file=mode==='hatch'?'hatch':mode?'footstep':'power';
    const url='./assets/'+file+'-'+breed+'.mp3';
    const media=new Audio(url),voice={kind,media,level:scale};
    media.volume=min(1,max(0,volume));
    if(safeOffset){
      try{media.currentTime=safeOffset}catch{}
      media.onloadedmetadata=()=>{
        media.onloadedmetadata=null;
        if(!voice.released&&media.currentTime<.05){
          try{media.currentTime=safeOffset}catch{}
        }
      };
    }
    media.preservesPitch=false;media.playbackRate=safeSpeed;
    media.onended=media.onerror=()=>release(voice);
    voices.add(voice);
    const start=()=>{if(!voice.released)Promise.resolve(media.play()).catch(()=>release(voice))};
    if(safeDelay)voice.timer=setTimeout(start,safeDelay*1000);
    else start();
    return true;
  }
  if(!isRunning(ac))return false;
  const clip=buffer(ac,breed,mode);
  if(!clip||safeOffset>=clip.duration)return false;
  const source=ac.createBufferSource(),gain=ac.createGain(),stereo=ac.createStereoPanner?.();
  const startAt=ac.currentTime+safeDelay;
  const voice={source,gain,stereo,kind,level:scale,startAt};
  source.buffer=clip;source.playbackRate.value=safeSpeed;
  gain.gain.value=volume;
  source.connect(gain);
  if(stereo){
    stereo.pan.value=max(-1,min(1,Number(pan)||0));
    gain.connect(stereo);stereo.connect(ac.destination);
  }else gain.connect(ac.destination);
  source.onended=()=>release(voice);
  voices.add(voice);
  try{source.start(startAt,safeOffset)}catch{release(voice);return false}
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
  if(C.soundscape?.currentScene?.()!=='yard'||!level('yard'))return;
  const pan=C.county?.yardPan?.(actor.x,actor.y);
  if(pan===null||pan===undefined)return;
  const now=C.soundscape?.context?.()?.currentTime??performance.now()/1000;
  if(now<nextStep-2)nextStep=0;
  const prev=lastStep.get(actor)??0;
  if(now<nextStep||(prev<=now+10&&now<prev))return;
  const pitch=.94+((actor.id*3+index*7)%13)*.01;
  if(play('yard',breed,true,pan,1,pitch)){
    nextStep=now+1.65;
    lastStep.set(actor,now+5.1+((actor.id+index)%6)*.48);
  }
}
function preview(breed,walk,offset=0){
  stop('preview');
  return play('preview',breed,walk,0,1,1,0,offset);
}
function trackStep(breed,lane,heat){
  return play('race',breed,true,lane?.32:-.32,.92,1.04+heat*.025);
}
C.signatureAudio={samples,rate,race,step,trackStep,preview,stop,sync};
})();
