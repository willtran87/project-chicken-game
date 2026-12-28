// A clip has one deterministic cue sheet. The game and the preview exporter
// mix the same dry sounds at the same points on the settled animation.
(() => {
'use strict';
const C=globalThis.CTL;
// The Pages bundle keeps the sample bank off the startup path. The source
// and the audio exporters still supply it directly. Early playback uses
// the same individual media files as browsers without Web Audio.
if(!C.olympicFoley&&typeof document!=='undefined'){
  const url=document.querySelector('meta[name="league-foley"]')?.content;
  if(url){
    const events=['pointerdown','keydown','touchend','click'];
    const load=()=>{
      for(const event of events)document.removeEventListener(event,load,true);
      const script=document.createElement('script');
      script.onload=()=>{if(!C.ui?.prefs?.calm)warm()};
      script.src=url;document.head?.append(script);
    };
    for(const event of events)document.addEventListener(event,load,{capture:true,passive:true});
  }
}
const rate=C.olympicFoley?.rate||22050;
const {min,max,round,sin,cos,PI,sqrt}=Math,cache=new Map();
const defaults={volume:80,birds:85,crowd:60};
const clamp=x=>{const n=Number(x);return Number.isFinite(n)?min(1,max(0,n)):0};
function levels(p=defaults){
  const cfg=p||defaults;
  return Object.fromEntries(Object.keys(defaults).map(k=>[k,cfg.mute?0:clamp((cfg[k]??defaults[k])/100)]));
}
function sample(name){
  if(cache.has(name))return cache.get(name);
  const clips=C.olympicFoley?.clips||{};
  let data;
  if(clips[name]){
    const bytes=atob(clips[name]);
    data=Float32Array.from(bytes,ch=>{
      const b=255^ch.charCodeAt(0);
      return (b&128?-1:1)*((((b&15)*8+132)<<((b>>4)&7))-132)/32768;
    });
  }else data=texture(name);
  // Match the loudest 20 ms of each sound. A click needs more headroom
  // than sustained rope creak or breath.
  const window=round(rate*.02);
  let peak=0,sum=0,power=0;
  for(let i=0;i<data.length;i++){
    peak=max(peak,Math.abs(data[i]));
    sum+=data[i]**2-(i>=window?data[i-window]**2:0);
    power=max(power,sum);
  }
  const trim=min(.8/max(peak,.001),.215/max(sqrt(power/window),.001));
  for(let i=0;i<data.length;i++)data[i]*=trim;
  cache.set(name,data);
  return data;
}
// Prepare every sound between frames, one at a time, before the first race.
let warming=false;
function warm(){
  const names=Object.keys(C.olympicFoley?.clips||{});
  if(warming||!names.length||!C.studio?.idle)return;
  warming=true;names.push(...Object.keys(lengths));
  const next=()=>{
    const name=names.pop();
    if(!name)return;
    sample(name);C.studio.idle(next);
  };
  C.studio.idle(next);
}
// Short, non-musical accents for materials, wind and the coach's whistle.
// A local noise stream never consumes a career roll.
const lengths={step:.09,thump:.16,hay:.19,pop:.108,twang:.26,stick:.15,stone:.11,
  whistle:.235,air:.46,wind:1,skid:.24};
function texture(name){
  if(!lengths[name])throw Error('Unknown Olympic sound '+name);
  const data=new Float32Array(round(rate*lengths[name]));
  let seed=731123,lp=0,slow=0,phase=0;
  for(let i=0;i<data.length;i++){
    const x=i/data.length,t=i/rate,tail=(1-x)**3;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    lp+=.32*(noise-lp);slow+=.063*(lp-slow);
    const grain=lp-slow;
    const sweep=(a,b)=>sin(phase+=2*PI*(a+(b-a)*x)/rate);
    let v=0;
    switch(name){
      case 'step':v=tail*(.58*sweep(196,84)+grain+noise*.21);break;
      case 'thump':v=tail*(sweep(143,54)+.45*slow+grain*(1-x));break;
      case 'pop':v=sin(PI*sqrt(x))**2*(sweep(320,1140)+.14*grain);break;
      case 'twang':v=tail*(sweep(390,104)+.3*sin(phase*2.03)+grain*.27);break;
      case 'stone':v=tail*(sin(t*5551)+.52*sin(t*8660)+.48*grain);break;
      case 'stick':v=tail*(sin(t*3683)+.54*sin(t*10335)+1.2*grain);break;
      case 'hay':v=(grain+noise*.3)*tail*(.55+.45*sin(t*221));break;
      case 'skid':v=(grain+slow)*sin(PI*sqrt(x))*(.72+.28*sin(t*167));break;
      case 'air':v=(.45*grain+slow)*sin(PI*x)**2;break;
      case 'wind':v=slow*sin(PI*x)*(.71+.18*sin(22*x)+.11*sin(47*x));break;
      case 'whistle':
        phase+=2*PI*(1770+85*sin(PI*x)+31*sin(174*t))/rate;
        v=(.67*sin(phase)+.13*sin(phase*1.94)+grain*.28)*(.78+.22*sin(208*t))*sin(PI*x)**.7;
        break;
    }
    data[i]=v*min(1,i/32,(data.length-i)/100);
  }
  return data;
}
// tanh to within .00002, and several times faster. A race has over
// half a million samples to soften before its first sound can play.
function soften(x){
  if(x>4||x<-4)return Math.tanh(x);
  const q=x*x;
  return x*(135135+q*(17325+q*(378+q)))/(135135+q*(62370+q*(3150+q*28)));
}
function mix(cues,seconds,prefs=defaults,speed=1){
  const dur=Number.isFinite(seconds)&&seconds>0?seconds:0;
  const spd=Number.isFinite(speed)&&speed>0?speed:1;
  const n=max(1,round(dur*rate)),left=new Float32Array(n),right=new Float32Array(n);
  const gain=levels(prefs);
  for(const {name,at,level,pan,pitch,channel} of cues){
    if(!gain[channel])continue;
    const a=sample(name),start=round(n*at),vol=(Number(level)||0)*gain[channel];
    const sp=max(-1,min(1,Number(pan)||0));
    const l=vol*sqrt((1-sp)*.5),r=vol*sqrt((1+sp)*.5);
    // Retime the gaps at ½× and 2×, preserving the identity of short calls.
    const step=(Number(pitch)||1)*spd**.24;
    if(!(step>0))continue;
    for(let j=start,p=0;j<n&&p<a.length-1;j++,p+=step){
      if(j<0)continue;
      const k=Math.floor(p),v=a[k]+(a[k+1]-a[k])*(p-k);
      left[j]+=l*v;right[j]+=r*v;
    }
  }
  const tail=.026*rate;
  for(let i=0;i<n;i++){
    const l=left[i],r=right[i];
    if(!l&&!r)continue;
    const out=min(1,(n-1-i)/tail);
    left[i]=out*soften(l);right[i]=out*soften(r);
  }
  return [left,right];
}
function sheet(key,v){
  const cues=[];
  const add=(at,name,level,pan=0,pitch=1,channel='birds')=>{
    if(at>=0&&at<1)cues.push({name,at,level,pan,pitch,channel});
  };
  function crowd(at,big){
    add(at,big?'cheer':'applause',big?.34:.21,.08,1.13,'crowd');
  }
  function whistle(at=0){
    add(at,'whistle',.21,-.08,1,'volume');
  }
  function steps(start,end,count,x1,x2,volume=.27){
    for(let i=0;i<count;i++){
      const u=i/max(1,count-1);
      add(start+(end-start)*u,'step',volume*(i%2?.73:1),x1+(x2-x1)*u,.91+((i*7)%11)*.031);
    }
  }

  if(key==='worms'){
    const turn=v.state.history.at(-1),p=turn.plays[0],banking=p.action==='bank';
    const side=p.target===2||p.target===3?.25:banking?-.49:p.action==='tug'?-.08:-.3;
    steps(.04,.26,p.action==='steal'?5:3,-.39,side);
    if(p.action==='dig'){
      add(.31,'scratch',.76,side,1.32);add(.47,'scuff',.61,side,1.45);
      add(.58,'pop',.33,side,1.04);
    }else if(banking){
      add(.37,'brush',.44,side,1.57);
      if(turn.plays.some(q=>q.blocked&&q.target===0)){
        add(.45,'knock',.59,side);add(.47,'twang',.38,side,1.54);
      }
      add(.64,'tap',.68,-.6,.98);add(.68,'pop',.26,-.6,1.3);
    }else if(p.action==='tug'){
      if(turn.tug.length>1)add(.31,'creak',.28,0,.97);
      add(.34,'twang',.46,0,.76);add(.46,'twang',.36,0,.94);
      add(.55,'pop',.45,0,turn.value===5?1.18:.88);
    }else{
      add(.17,'air',.44,side,1.34);
      add(.41,'flurry',.54,side,1.32);
      add(.56,p.gain?'pop':'skid',.44,side);
    }
    if(p.lost){add(.5,'brush',.47,side);add(.61,'squawk',.33,side,1.08)}
    else add(.67,p.gain||p.deposit?'buck':'murmur',.38,side,p.deposit?1.15:.96);
    steps(.75,.92,3,side,-.39,.19);
    if(v.state.done&&turn.table[0].bank>turn.before[0].bank+p.deposit)add(.926,'tap',.58,-.56);
  }
  if(key==='flight'){
    const {plan,shot,weather}=v,G=C.flightField;
    const start=v.mode==='run'?1:G.runShare(v);
    if(start){
      whistle();
      const n=plan.sprint?7:5;
      for(let i=1;i<=n;i++){
        const u=(i/n)**.76;
        add(.9*start*u,'knock',i%2?.34:.24,-.55+.24*u,1.42+.33*u);
      }
      if(plan.sprint)add(.42*start,'air',.34,-.36,1.52);
    }
    if(start<1){
      const {start:stroke,end}=G.strokeWindow(shot),landing=start+(1-start)*G.touchdown;
      const beat=start+(landing-start)*stroke,span=(landing-start)*(end-stroke);
      const side=-.34+stroke*.8;
      add(start,'thump',.46,-.32,1.15);
      add(start,'air',.41,-.32,.84);
      const gust=.085+Math.abs(weather.wind)*.04;
      for(let j=0;j<4;j++)add(start+(landing-start)*j*.22,'wind',gust,-.3+j*.19,.92+.11*j);
      const [sound,pitch]=plan.cue==='early'?['flutter',1.25]:plan.cue==='crest'?['flap',1.04]:['flurry',.81];
      add(beat,sound,.65,side,pitch);
      add(beat+span*.05,'air',.53,side,pitch*1.14);
      add(beat+span*.54,plan.cue==='flare'?'brush':sound,.43,side+.1,pitch*1.14);
      if(plan.cue==='early')add(beat+span*.83,'brush',.3,side+.14,1.45);
      add(landing,'thump',shot.tumble?.68:.46,.4,shot.tumble?.81:1.17);
      add(landing+.012,shot.tumble?'skid':'scuff',.54,.44,1.24);
      if(shot.tumble){
        add(landing+.051,'flurry',.61,.36);add(landing+.086,'squawk',.36,.4);
      }else{
        add(landing+.038,'cluck',.32,.44);crowd(landing+.05,true);
      }
    }
  }
  if(key==='obstacles'){
    const G=C.obstacleField,p=v.turn.splits[0],id=C.obstacles.stages[v.n].id;
    const {stopX,moving,pause,stop}=G.splitMotion(id,p);
    const fast=p.call==='push',slow=p.call==='steady';
    const time=x=>G.runEnd*(moving*(x-G.start)/(G.finish-G.start)+(x>stopX?pause:0))/v.limit;
    const hit=(x,name,volume,pitch=1)=>add(time(x),name,volume,(x-240)/460,pitch);
    whistle();steps(time(63),time(99),3,-.42,-.28);
    if(id==='hay'||id==='hoops'){
      const hay=id==='hay',reach=hay?(slow?29:fast?45:39):(slow?29:fast?22:37);
      for(const x of G.hurdles){
        hit(x-reach,hay?'hay':'step',.42);
        hit(x-reach+4,hay&&!slow&&!fast?'flutter':fast?'air':'brush',slow?.28:.5,fast?1.75:1.34);
        hit(x+reach,'thump',fast?.49:.34,slow?1.42:1.14);
      }
    }else if(id==='barrels'){
      for(const x of G.barrels){
        hit(x-18,'step',.29,1.13);hit(x,fast?'skid':'scuff',.46,fast?1.46:slow?1.03:1.27);
        hit(x+18,'step',.27,1.26);
      }
    }else if(id==='mud'){
      if(fast)['squelch','splash','slosh','squelch','slosh'].forEach((s,i)=>hit(126+55*i,s,.53,1+i*.061));
      else if(slow){
        for(let i=0;i<11;i++)hit(120+i*23,i%3?'step':'scratch',.28,1.36);
      }else for(const x of G.stones){
        hit(x,'stone',.35,1+(x%5)*.05);hit(x+3,'tap',.3,1.26);
      }
    }else{
      const n=slow?13:fast?7:9;
      for(let i=0;i<n;i++)hit(112+260*i/(n-1),i%2?'tap':'knock',.35,1.21+.12*(i%3));
      if(!slow&&!fast)for(const x of [124,224,330])hit(x,'flutter',.33,1.45);
      if(fast)hit(106,'air',.36);
    }
    if(p.stumble){
      const at=stop*G.runEnd/v.limit;
      add(at,'thump',.66);add(at+.012,id==='mud'?'slosh':'skid',.55);
      add(at+.042,'squawk',.37);
      add(at+.74*pause*G.runEnd/v.limit,'brush',.38,.05,1.33);
    }
    steps(time(389),time(424),3,.33,.41);
    const done=time(G.finish);
    add(done,'buck',.35,.41,1.08);crowd(done,v.n===4);
  }
  if(key==='relayRace'){
    const G=C.relayField,p=v.turn.splits[0],delay=p.fault?C.relayRace.penalty:0;
    const clean=p.duration-delay,n=v.n;
    // Invert the same slow-motion clock used by all four lanes. The home
    // runner may be several seconds behind before the pass even starts.
    const when=(distance,lost=0)=>{
      const target=v.turn.before[0]+distance*clean+lost;
      let lo=0,hi=1;
      for(let i=0;i<16;i++){
        const mid=(lo+hi)/2;
        if(G.raceClock(v,mid)<target)lo=mid;else hi=mid;
      }
      return G.runEnd*hi;
    };
    if(!n)whistle();
    const contact=G.contactAt(n);
    if(n){
      steps(when(.015),when(.24),5,-.43,-.18);
      if(p.whistle)whistle(when(G.signalAt));
      if(p.k===0)add(when(.255),'skid',.46,-.14);
      if(p.k===1)add(when(.26),'scuff',.36,-.12,1.72);
      if(p.k===2)add(when(.25),'flutter',.54,-.14,1.32);
    }else{
      steps(when(.01),when(.105),2,-.43,-.36);
      add(when(.025),['brush','scuff','flap'][p.k],.49,-.4,.94+.19*p.k);
    }
    if(p.fault){
      add(when(contact),n?'brush':'skid',.54,-.2);
      if(n){
        add(when(contact,delay*.28),'stick',.7,-.15,.76);
        add(when(contact,delay*.515),'knock',.49,-.13,1.25);
        add(when(contact,delay*.75),'tap',.4,-.11,1.47);
      }else add(when(contact,delay*.29),'thump',.58,-.34);
      add(when(contact,delay*.43),'squawk',.29,-.08);
    }
    if(n){
      add(when(.34,delay),'stick',.59,-.09,.96+p.k*.12);
      add(when(.36,delay),'tap',.39,-.06,1.48);
      add(when(.39,delay),'air',.4,-.01,1.18);
    }
    const count=(n?10:14)+p.k;
    for(let i=0;i<count;i++){
      const u=i/(count-1);
      add(when(n?.415+u*.56:.16+u*.81,delay),'step',i%2?.21:.32,-.12+.55*u,.94+(i%4)*.1);
    }
    const done=when(1,delay);
    add(done,'cluck',.36,.4);if(n===3)crowd(done,true);
  }
  if(key==='tug'){
    const t=v.turn,won=t.after>t.position,side=won?-.28:.28;
    add(.018,'scuff',.38,-.4,1.22);add(.09,'creak',.25,-.04,.93);
    if(t.a===0){
      add(.135,'thump',.56,-.48,.8);add(.18,'scratch',.53,-.5,1.23);
      add(.32,'strain',.37,-.12,.77);
    }else if(t.a===1){
      for(const at of [.31,.535]){
        add(at,'creak',.33,-.24,1.16);add(at+.04,'thump',.48,-.28,1.05);
      }
    }else{
      add(.17,'brush',.41,-.36,.93);add(.27,'strain',.46,-.15,1.08);
      add(.34,'flap',.62,-.32,1.06);add(.38,'thump',.64,-.33,.76);
    }
    if(t.b===2)add(.34,'flurry',.36,.41,1.22);
    if(t.b===0)add(.18,'knock',.27,.44,.83);
    const move=(won?t.a:t.b)===0?.48:.38;
    add(move,'skid',.46,-side,.76);add(move+.107,'scratch',.41,-side,1.06);
    if(Math.abs(t.after-t.position)>1)add(move+.19,'skid',.47,-side);
    add(.75,'twang',.33,side,.8);
    add(.775,won?'buck':'murmur',.43,-.32,won?1.03:.84);
    if(t.end)crowd(.78,won);
  }
  return cues.sort((a,b)=>a.at-b.at);
}

// On media-only browsers, trigger individual files as the animation crosses
// each cue. A seek or a hidden tab discards past cues, including old impacts.
function mediaTrack(cues,duration){
  const voices=new Set();
  let previous;
  function release(media){
    voices.delete(media);
    media.onended=media.onerror=null;
    media.pause();media.removeAttribute('src');
  }
  function stop(){
    for(const m of voices)release(m);
    previous=undefined;
  }
  function sync(elapsed,speed,prefs){
    if(typeof Audio==='undefined')return;
    const from=previous??(elapsed===0?-1:elapsed);
    previous=elapsed;
    const gain=levels(prefs);
    for(const c of cues){
      const when=c.at*duration;
      if(when<=from||when>elapsed||elapsed-when>120*speed||!gain[c.channel])continue;
      const media=new Audio('./assets/olympics/'+c.name+'.mp3');
      voices.add(media);
      media.preservesPitch=false;media.playbackRate=max(.25,min(4,(Number(c.pitch)||1)*speed**.24));
      media.volume=clamp(gain[c.channel]*c.level*.72);
      media.onended=media.onerror=()=>release(media);
      media.play()?.catch(()=>{if(voices.has(media))release(media)});
    }
  }
  return {sync,stop};
}

// One Web Audio source per playing clip. Seeking never launches transients,
// and resuming from the middle cannot replay a previous impact.
function track(key,v,duration){
  return timeline(sheet(key,v),v.canvas,duration);
}
const isRunning=ac=>Boolean(ac&&(!ac.state||ac.state==='running'));
function timeline(cues,canvas,duration){
  let current,buffer,bufferAc,pausedAc,signature,fallback,disabled=false;
  function cleanup(voice){
    if(!voice||voice.done)return;
    voice.done=true;
    clearTimeout(voice.timer);
    try{voice.source.onended=null}catch{}
    try{voice.source.disconnect()}catch{}
    try{voice.gain.disconnect()}catch{}
  }
  function stop(){
    fallback?.stop();
    if(!current)return;
    const voice=current;
    current=null;
    const {source,gain,ac}=voice;
    if(!isRunning(ac)){
      try{source.stop()}catch{}
      cleanup(voice);
      return;
    }
    const now=ac.currentTime,cur=Number.isFinite(gain.gain.value)?gain.gain.value:0;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(cur,now);
    gain.gain.linearRampToValueAtTime(0,now+.014);
    try{
      source.stop(now+.016);
      voice.timer=setTimeout(()=>cleanup(voice),50);
    }catch{cleanup(voice)}
  }
  function sync(elapsed,speed){
    if(disabled)return;
    const p=C.ui?.prefs||defaults;
    const hidden=typeof document!=='undefined'&&document.hidden;
    if(p.mute||p.calm||hidden||!(duration>0)||!(speed>0)||elapsed>=duration||!canvas?.isConnected)return stop();
    const lv=levels(p);
    const sig=[lv.volume,lv.crowd,lv.birds,speed].join('/');
    const offset=max(0,elapsed/(1000*speed));
    if(current&&isRunning(current.ac)&&signature===sig&&Math.abs(current.ac.currentTime-current.zero-offset)<.10)return;
    if(signature!==sig||current)stop();
    if(!lv.volume&&!lv.birds&&!lv.crowd)return stop();
    try{
      if(pausedAc&&pausedAc.state!=='closed'&&!isRunning(pausedAc))return stop();
      pausedAc=null;
      const ac=fallback||!C.olympicFoley?null:C.soundscape?.context?.();
      if(!ac||ac.state==='closed'){
        fallback??=mediaTrack(cues,duration);
        signature=sig;
        return fallback.sync(elapsed,speed,p);
      }
      if(!isRunning(ac)){pausedAc=ac;return stop()}
      if(!buffer||bufferAc!==ac||signature!==sig){
        const stereo=mix(cues,duration/(1000*speed),p,speed);
        buffer=ac.createBuffer(2,stereo[0].length,rate);
        for(let i=0;i<2;i++)buffer.getChannelData(i).set(stereo[i]);
        bufferAc=ac;
        signature=sig;
      }
      if(offset>=buffer.duration)return;
      const source=ac.createBufferSource(),gain=ac.createGain();
      source.buffer=buffer;
      source.connect(gain);gain.connect(ac.destination);
      const now=ac.currentTime;
      gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(1,now+.005);
      const voice={source,gain,ac,zero:now-offset,done:false,timer:0};
      source.onended=()=>cleanup(voice);
      source.start(now,offset);
      current=voice;
    }catch{
      // An unavailable audio device must not interrupt a saved turn.
      stop();disabled=true;
    }
  }
  return {sync,stop,cues};
}
C.olympicAudio={rate,sheet,mix,track,timeline,sample,warm,get names(){return [...Object.keys(C.olympicFoley?.clips||{}),...Object.keys(lengths)]}};
})();
