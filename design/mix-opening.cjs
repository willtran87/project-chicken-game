// node design/mix-opening.cjs
// Compose, perform and master the opening score. Everything is synthesized
// here except the crow, the crowd and the dawn air, which are recordings in
// this repository. Needs Node and FFmpeg. The noise is seeded, so the same
// source always renders the same track.
//
// 120 BPM in D minor, turning to D major for the title theme that follows.
// The film grew scene by scene, so each section keeps the clock it was written
// to. `shift` says how much later it plays; film time is the two together, and
// matches the cuts in game/opening-film.js.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..'),file=(...p)=>path.join(root,...p);
const {sin,cos,PI,exp,tanh,abs,min,max,floor,round,sqrt}=Math;
const R=48000,FILM=51.5,LENGTH=54.6,N=round(LENGTH*R),TAU=2*PI;
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,n)=>a+(b-a)*n;
let seed=20261227;
const rand=()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const white=()=>rand()*2-1,hz=note=>440*2**((note-69)/12);
const names={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const n=s=>names[s[0]]+(s.includes('#')?1:s.includes('b')?-1:0)+12*(+s.at(-1)+1);

// Dry stereo pair and a send to one shared hall.
const L=new Float64Array(N),Rt=new Float64Array(N),WL=new Float64Array(N),WR=new Float64Array(N);
let shift=0;
function place(buf,at,gain=1,pan=0,send=.2){
  const s=round((at+shift)*R),a=(pan+1)*PI/4,l=cos(a)*gain*1.2,r=sin(a)*gain*1.2;
  for(let i=max(0,-s);i<buf.length&&s+i<N;i++){
    L[s+i]+=buf[i]*l;Rt[s+i]+=buf[i]*r;WL[s+i]+=buf[i]*l*send;WR[s+i]+=buf[i]*r*send;
  }
}
const make=(len,f)=>{const b=new Float64Array(round(len*R));for(let i=0;i<b.length;i++)b[i]=f(i/R,i);return b};
const swell=(t,len,a,r)=>min(1,t/a,(len-t)/r);
// State variable filter with a cutoff that can move every sample.
function filter(buf,type,cut,q=.7){
  let a=0,b=0;const out=new Float64Array(buf.length),fixed=typeof cut==='number';
  for(let i=0;i<buf.length;i++){
    const g=Math.tan(PI*clamp(fixed?cut:cut(i/R),18,R*.45)/R),k=1/q,h=1/(1+g*(g+k));
    const v3=buf[i]-b,v1=h*(a+g*v3),v2=b+g*v1;
    a=2*v1-a;b=2*v2-b;
    out[i]=type==='low'?v2:type==='band'?v1*k:buf[i]-k*v1-v2;
  }
  return out;
}
const noise=len=>make(len,white);
const times=(buf,f)=>{for(let i=0;i<buf.length;i++)buf[i]*=f(i/R);return buf};
// Band-limited saw, so the high strings do not alias.
function saw(phase,step){
  let v=2*phase-1;
  if(phase<step){const t=phase/step;v-=t+t-t*t-1}
  else if(phase>1-step){const t=(phase-1)/step;v-=t*t+t+t+1}
  return v;
}
function voices(freq,len,count,spread,wobble=.003,rate=5.3){
  const out=new Float64Array(round(len*R));
  for(let j=0;j<count;j++){
    const tune=2**((count>1?(j/(count-1)-.5)*2*spread:0)/12),off=rand()*TAU,speed=rate*(.9+rand()*.2);
    let phase=rand();
    for(let i=0;i<out.length;i++){
      const t=i/R,f=(typeof freq==='function'?freq(t):freq)*tune*(1+wobble*min(1,t*2)*sin(TAU*speed*t+off)),step=f/R;
      phase+=step;if(phase>=1)phase-=1;
      out[i]+=saw(phase,step)/sqrt(count);
    }
  }
  return out;
}

// --- Percussion ---
function boom(at,gain=1,len=2.4,from=118,to=33){
  let p=0;
  const b=make(len,t=>{p+=(to+(from-to)*exp(-t*17))/R;return tanh(1.9*sin(TAU*p)*exp(-t*2.1))*min(1,t*900)});
  place(b,at,.86*gain,0,.12);
  place(times(filter(noise(.5),'low',t=>1900*exp(-t*16)+90),t=>exp(-t*13)),at,1.15*gain,0,.4);
}
function taiko(at,vel=1,tone=1,pan=0){
  for(let j=0;j<3;j++){
    let p=0,q=0;const f=74*tone*(1+(rand()-.5)*.07),late=rand()*.011;
    const b=make(.75,t=>{const k=1+1.05*exp(-t*36);p+=f*k/R;q+=f*1.59*k/R;return (sin(TAU*p)*exp(-t*7.5)+.42*sin(TAU*q)*exp(-t*13))*min(1,t*1500)});
    place(b,at+late,.36*vel,pan+(j-1)*.3,.3);
    place(times(filter(noise(.16),'band',540*tone,.9),t=>exp(-t*42)),at+late,.5*vel,pan+(j-1)*.3,.35);
  }
}
const tick=(at,gain=1,pan=0)=>place(times(filter(noise(.05),'band',2900,2.4),t=>exp(-t*110)),at,.42*gain,pan,.35);
function cymbal(at,gain=1,len=3){
  const b=filter(noise(len),'high',4300);
  place(times(b,t=>exp(-t*1.7)*(.45+.55*exp(-t*9))*min(1,t*400)),at,.26*gain,-.25,.3);
  place(times(filter(noise(len),'high',6100),t=>exp(-t*2.1)),at+.004,.2*gain,.3,.3);
}
// Suck the air toward a hit.
function inhale(end,len,gain=1,lo=500,hi=7000){
  place(times(filter(noise(len),'band',t=>lo*(hi/lo)**(t/len),.8),t=>(t/len)**3.4),end-len,.62*gain,-.2,.3);
  place(times(filter(noise(len),'high',5200),t=>(t/len)**5),end-len,.3*gain,.25,.3);
}
function whoosh(at,len,gain,from,to,low=280,high=1700){
  const shape=t=>sin(PI*clamp(t/len))**2,b=times(filter(noise(len),'band',t=>low+(high-low)*shape(t),1.1),shape);
  for(let k=0;k<6;k++){
    const part=b.map((v,i)=>v*max(0,1-abs(i/b.length*5-k)));
    place(part,at,gain,mix(from,to,k/5),.2);
  }
}
function heart(at,gain=1){
  for(const [d,v,f] of [[0,1,58],[.19,.72,50]]){
    let p=0;
    place(make(.34,t=>{p+=f*(1+.75*exp(-t*42))/R;return sin(TAU*p)*exp(-t*12)*min(1,t*420)}),at+d,.95*gain*v,0,.06);
    place(times(filter(noise(.08),'low',240),t=>exp(-t*50)),at+d,.9*gain*v,0,.05);
  }
}

// --- Orchestra ---
function strings(notes,at,len,gain,o={}){
  const {attack=.12,release=.2,bright=1900,open=bright,trem=0,count=7}=o;
  notes.forEach((note,j)=>{
    const b=filter(voices(hz(n(note)),len,count,.13),'low',t=>mix(bright,open,clamp(t/len)),.6);
    times(b,t=>swell(t,len,attack,release)*(trem?.62+.38*sin(TAU*trem*t+j):1)*(o.grow?(t/len)**o.grow:1));
    place(filter(b,'high',max(60,hz(n(note))*.6)),at,gain/sqrt(notes.length),(j/max(1,notes.length-1)-.5)*1.1,.42);
  });
}
const bow=(note,at,vel=1,pan=0,len=.17)=>{
  const b=filter(voices(hz(n(note)),len,4,.1,0),'low',t=>500+3600*vel*exp(-t*15),.8);
  place(times(b,t=>min(1,t*170)*exp(-t*13)),at,.33*vel,pan,.3);
};
function brass(notes,at,len,gain,o={}){
  const {attack=.06,release=.16,bite=2300,floor:base=260}=o;
  notes.forEach((note,j)=>{
    const f=hz(n(note)),level=t=>swell(t,len,attack,release)*(o.grow?mix(.25,1,(t/len)**1.6):mix(1,.82,clamp(t*2)));
    const b=filter(voices(t=>f*(1-.025*exp(-t*38)),len,4,.07,.0025,4.8),'low',t=>base+f*1.2+bite*level(t)**2,.75);
    for(let i=0;i<b.length;i++)b[i]=tanh(b[i]*1.4);
    place(times(b,level),at,gain/sqrt(notes.length),(j%2?1:-1)*(.12+.1*j),.36);
  });
}
// The low brass wall that says something very large has turned to look at you.
function braam(at,len,gain,root='D1'){
  const f=hz(n(root));
  for(const [k,v,pan] of [[1,1,0],[2,.9,-.35],[3,.5,.35],[4,.42,.15]]){
    const b=filter(voices(t=>f*k*(1-.03*exp(-t*20)),len,5,.12,.002),'low',t=>170+2500*exp(-t*2.6)*min(1,t*24),.9);
    place(times(b.map(x=>tanh(x*2.3)),t=>min(1,t*36)*exp(-t*1.5)*min(1,(len-t)*7)),at,.4*gain*v,pan,.32);
  }
}
function choir(notes,at,len,gain,o={}){
  const {attack=.7,release=.5}=o;
  notes.forEach((note,j)=>{
    const src=voices(hz(n(note)),len,6,.16,.006,5.1),b=new Float64Array(src.length);
    for(const [f,q,v] of [[720,7,1],[1130,8,.6],[2650,9,.24],[300,3,.35]]){const x=filter(src,'band',f,q);for(let i=0;i<b.length;i++)b[i]+=x[i]*v}
    place(times(b,t=>swell(t,len,attack,release)*(o.grow?(t/len)**o.grow:1)),at,gain*1.6/sqrt(notes.length),(j/max(1,notes.length-1)-.5)*1.3,.6);
  });
}
function glass(note,at,gain=1,len=3.4,pan=0){
  const f=hz(n(note));
  place(make(len,t=>[[1,1,1.1],[2.76,.36,2.4],[5.4,.17,4.6],[8.93,.07,8]].reduce((s,[k,v,d])=>s+sin(TAU*f*k*t)*v*exp(-t*d),0)*min(1,t*260)),at,.13*gain,pan,.7);
}
function tone(at,f,len,gain){
  place(make(len,t=>(sin(TAU*f*t)+.22*sin(TAU*2*f*t)+.1*sin(TAU*3*f*t))*min(1,t*300,(len-t)*26)),at,gain,0,.3);
}

// --- Recordings ---
function tape(name,o={}){
  const raw=execFileSync('ffmpeg',['-v','error','-ss',String(o.from||0),'-i',file(...name.split('/')),'-t',String(o.len||20),
    ...(o.af?['-af',o.af]:[]),'-ac','1','-ar',String(R),'-f','f32le','-'],{maxBuffer:1<<28});
  return Float64Array.from(new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)));
}
function level(buf,peak=.9){let m=0;for(const v of buf)m=max(m,abs(v));return m?buf.map(v=>v*peak/m):buf}
function crowd(at,len,gain,shape,af='highpass=f=180'){
  // Two takes from different places in the field recording fill the width.
  [[.4,-.75],[6.1,.75],[3.2,0]].forEach(([from,pan],j)=>
    place(times(level(tape('assets/ambience-race.mp3',{from,len,af})),shape),at,gain*(j===2?.7:1),pan,.22));
}

// --- Weather, water and small birds ---
function thunder(at,gain=1,pan=0){
  place(times(filter(noise(2.6),'low',t=>90+620*exp(-t*3.4)),t=>min(1,t*60)*exp(-t*1.5)*(.62+.38*sin(t*23+2*sin(t*7)))),at,1.5*gain,pan,.4);
  place(times(filter(noise(.34),'band',t=>2600*exp(-t*9)+300,.8),t=>exp(-t*11)),at,.6*gain,-pan,.35);
}
function water(at,gain=1,pan=0,big=1){
  place(times(filter(noise(.7*big),'band',t=>700+3600*exp(-t*7/big),.7),t=>min(1,t*160)*exp(-t*6.5/big)),at,.6*gain,pan,.25);
  place(times(filter(noise(.3),'low',520),t=>min(1,t*200)*exp(-t*13)),at,.8*gain,pan,.15);
  for(let i=0;i<14*big;i++){const f=900+rand()*2300,o=at+.06+rand()*.5*big;place(make(.05,t=>sin(TAU*(f*t+2600*t*t))*exp(-t*70)*min(1,t*900)),o,.055*gain*(.4+rand()),pan+rand()*.8-.4,.35)}
}
function flame(at,len,gain,pan=0){
  place(times(filter(noise(len),'band',t=>380+1700*exp(-t*3.2),.6),t=>min(1,t*26)*exp(-t*2.1/len)*(.82+.18*sin(TAU*21*t))*min(1,(len-t)*7)),at,.72*gain,pan,.22);
  place(times(filter(noise(len),'low',t=>210+520*exp(-t*4),.7),t=>min(1,t*30)*exp(-t*2.3/len)*min(1,(len-t)*7)),at+.02,.85*gain,-pan,.18);
  for(let i=0;i<18*len;i++)tick(at+.05+rand()*len,.4*rand()+.12,rand()*1.4-.7);
}
const peep=(at,gain=1,pan=0,f=2700)=>place(make(.11,t=>sin(TAU*(f*t+3400*t*t-9000*t*t*t))*min(1,t*220)*exp(-t*22)),at,.085*gain,pan,.4);
function shutter(at,gain,pan){for(const [d,f] of [[0,3300],[.055,2200]])place(times(filter(noise(.03),'band',f,1.5),t=>exp(-t*120)),at+d,.6*gain,pan,.3)}
function boot(at,gain,pan=0){
  place(times(filter(noise(.2),'band',t=>260+700*exp(-t*30),.9),t=>exp(-t*26)),at,.8*gain,pan,.9);
  place(times(filter(noise(.06),'high',2400),t=>exp(-t*85)),at+.012,.14*gain,pan,.9);
}
// A theme in brass and its octave.
const sing=(line,gain,o={},up=1)=>line.forEach(([note,at,len])=>brass([note,note.replace(/\d/,d=>+d+up)],at,len+.03,gain,{attack:.02,bite:3600,...o}));
// Every crowd scene in the race sits on the same bed.
const roar=(at,len,gain=.24)=>crowd(at,len,gain,t=>swell(t,len,.12,.14));

// ------------------------------------------------------------------
// 0.0 First light. Air, one low note and the crow.
place(times(level(tape('assets/ambience-title.mp3',{len:5,af:'highpass=f=1100'})),t=>swell(t,5,1,.5)),0,.13,-.3,.2);
place(times(filter(noise(5.2),'band',t=>330+150*sin(t*1.7)+90*sin(t*4.1),.7),t=>swell(t,5.2,1.6,.7)*(.7+.3*sin(t*2.3))),0,.24,.35,.2);
{
  const drone=(note,at,len,gain,open)=>place(times(filter(voices(hz(n(note)),len,5,.1,.001),'low',open,.7),t=>swell(t,len,1.2,.25)),at,gain,0,.2);
  drone('D1',.1,4.5,.42,t=>90+t*t*14);drone('D2',.4,4.2,.22,t=>110+t*t*24);drone('A2',1.4,3.2,.15,t=>140+t*t*50);
}
strings(['D5','A5'],1.1,3.45,.075,{attack:1.4,release:.12,bright:1800,open:5200,trem:7});
const rooster=tape('design/rooster-crow.wav');
place(rooster,2.4,.62,.06,.62);
// The far hills answer.
place(filter(rooster,'low',1500),2.74,.13,-.7,.5);place(filter(rooster,'low',1100),3.08,.075,.75,.5);
strings(['D3','A3','D4','E4'],2.5,2.05,.21,{attack:1.7,release:.06,bright:500,open:3600,grow:1.1});
brass(['D3','A3'],3.3,1.24,.16,{attack:1,release:.05,bite:1500,grow:1});
for(let i=0;i<13;i++)whoosh(2.62+i*.075+rand()*.03,.1,.13,-.7+i*.1,-.5+i*.12,900,2600);
inhale(4.5,1.1,.75);

// 4.5 to 10.5 The work. One groove, three places, three birds.
function graft(from,to,[root,fifth,third],vel){
  const cell=[root,root,fifth,root,third,root,fifth,third];
  for(let at=from,i=0;at<to-.01;at+=.125,i++){
    const slot=round((at-4)/.125),low=root.replace(/\d/,d=>d-1);
    bow(cell[slot%8],at,(slot%4===0?1:slot%2?.42:.66)*vel,-.3);
    if(slot%4===0){bow(low,at,.95*vel,.05,.24);taiko(at,.5*vel,.85)}
    if(slot%8===6)taiko(at,.34*vel,1.25,.3);
    tick(at,(slot%2?.3:.55)*vel,(slot%2?1:-1)*.5);
  }
}
// Rain on a tin roof, and somebody out in it anyway.
thunder(4.5,.95,-.3);boom(4.5,.8,1.6);cymbal(4.5,.35);
place(times(filter(noise(2.1),'high',2600),t=>swell(t,2.1,.03,.1)),4.48,.15,-.5,.12);place(times(filter(noise(2.1),'band',1500,.6),t=>swell(t,2.1,.03,.1)),4.48,.17,.5,.12);
graft(4.5,6.5,['D3','A3','F3'],.82);strings(['D2','A2'],4.6,1.9,.12,{bright:420,open:900});
sing([['D4',5,.48],['A4',5.5,.48],['G4',6,.24],['F4',6.25,.24]],.13,{bite:1700});
whoosh(5.4,.46,.42,-.2,.3,300,1500);thunder(5.53,.4,.5);water(5.9,1.7,.2);peep(6.0,.9,-.5);water(6.26,1.25,-.45);peep(6.33,1.2,-.5,3000);peep(6.42,.9,-.5,2600);
inhale(6.5,.2,.35);
// Wood under claw, twice a second, and nothing but air between.
place(times(level(tape('assets/ambience-title.mp3',{from:1,len:2.1,af:'highpass=f=1100'})),t=>swell(t,2.1,.03,.1)),6.48,.12,.3,.2);
graft(6.5,8.5,['F3','C4','A3'],.9);strings(['F2','C3','A3'],6.5,2,.13,{bright:700,open:1700});
sing([['A4',6.5,.48],['C5',7,.48],['F5',7.5,.36],['E5',7.875,.12],['C5',8,.48]],.14,{bite:2300},-1);
for(const at of [6.91,7.41,7.91,8.41]){
  place(make(.12,t=>(sin(TAU*410*t)+.5*sin(TAU*987*t))*exp(-t*48)*min(1,t*1500)),at,.8,.15,.3);place(times(filter(noise(.05),'band',1300,1.6),t=>exp(-t*90)),at,.95,.15,.3);
  for(const d of [.1,.21])whoosh(at+d,.13,.24,.1,.4,500,1700);
}
inhale(8.5,.2,.35);
// The hill at night. A long breath in; most of a straw flock goes out.
boom(8.5,.6,1.4);graft(8.5,9,['Bb2','F3','D3'],.8);strings(['Bb1','F2','D3'],8.5,2,.16,{bright:500,open:1300,trem:10});
inhale(9,.46,.7,220,2600);flame(9,1.15,.85,.1);boom(9.02,.75,1.2,110,34);brass(['A1','E2','A2','C#3'],9,.86,.24,{bite:2600});
[9.16,9.33,9.5].forEach((at,i)=>{taiko(at,.5+.1*i,1.2,.2+.25*i);place(times(filter(noise(.3),'band',t=>900+900*exp(-t*9),.8),t=>min(1,t*50)*exp(-t*9)),at,.4,.2+.25*i,.3)});
place(times(filter(noise(.5),'band',700,.8),t=>swell(t,.5,.08,.3)),9.98,.22,-.3,.4);inhale(10.5,.42,.6);

// 10.5 The road in. The valley opens, and it is full.
boom(10.5,.8,2.4,90,33);cymbal(10.5,.6,3.4);
choir(['Bb3','D4','F4','Bb4'],10.5,2.05,.17,{attack:.18,release:.25});choir(['C4','E4','G4','C5'],12.5,1.3,.18,{attack:.15,release:.2});choir(['A3','D4','F4','A4'],13.75,.76,.17,{attack:.12,release:.05});
strings(['Bb1','F2','D3','Bb3','F4','D5'],10.5,2.05,.25,{attack:.12,release:.2,bright:1500,open:3200});strings(['C2','G2','E3','C4','G4','E5'],12.5,1.28,.27,{attack:.08,release:.12,bright:1800,open:3800});
strings(['D2','A2','F3','D4','A4','F5'],13.75,.76,.28,{attack:.05,release:.03,bright:1800,open:5600,grow:.5});
brass(['Bb1','F2','Bb2'],10.5,1.95,.19,{attack:.1,bite:1200});brass(['C2','G2','C3'],12.5,1.2,.2,{attack:.08,bite:1500});brass(['D2','A2','D3'],13.75,.75,.22,{attack:.05,bite:2300,grow:1});
sing([['F4',10.5,.98],['Bb4',11.5,.48],['D5',12,.48],['C5',12.5,.72],['G4',13.25,.48],['A4',13.75,.72]],.2,{attack:.05,bite:2300},-1);
['F6','D6','Bb5','F6','G6','E6','C6','G6'].forEach((note,i)=>glass(note,10.62+i*.375,.55,2.2,(i%2?1:-1)*.5));
crowd(10.5,4,.17,t=>swell(t,4,.6,.12)*(.7+.3*sin(t*2.1)),'highpass=f=160,lowpass=f=1300');
[[10.92,-.5],[11.92,.5],[12.42,-.7],[13.42,.7]].forEach(([at,pan])=>{place(times(filter(noise(.5),'low',t=>150+900*exp(-t*16)),t=>exp(-t*8)),at,.62,pan,.8);for(let i=0;i<20;i++)place(times(filter(noise(.02),'high',3400),t=>exp(-t*200)),at+.12+rand()*.6,.14*rand(),pan+rand()*.5-.25,.6)});
peep(12.62,1.1,-.4,2500);peep(12.74,1.2,-.4,3000);peep(12.88,.8,-.4,2700);
inhale(14.5,.85,.8);

// 14.5 The Golden Egg. A hit, then darkness with something shining in it.
shift=10;
boom(4.5,1);taiko(4.5,1,.8);cymbal(4.5,.6);braam(4.5,1.5,.5);
['D6','A6','F6','D7','A5'].forEach((note,i)=>glass(note,4.62+i*.19,.95-i*.1,3,(i%2?1:-1)*.45));
choir(['D4','A4','F4'],4.6,2.05,.085,{attack:.9,release:.2});
strings(['D2','D3'],4.6,1.95,.15,{bright:420,open:900,trem:8});
// Relays, then the hum of a few thousand watts.
function relay(at,gain,pan,root){
  boom(at,.55*gain,1.1,92,41);
  place(make(.5,t=>[[187,1,9],[331,.7,13],[524,.6,17],[861,.5,24],[1377,.4,33],[2210,.25,46]].reduce((s,[f,v,d])=>s+sin(TAU*f*t)*v*exp(-t*d),0)*min(1,t*2500)),at,.2*gain,pan,.5);
  place(times(filter(noise(.12),'high',2100),t=>exp(-t*60)),at,.34*gain,pan,.3);
  place(times(filter(noise(.05),'high',2600),t=>exp(-t*90)),at+.115,.22*gain,pan,.3);
  brass(root,at,.46,.2*gain,{bite:1500});
  place(times(filter(voices(120,8.0-at,2,.02,0),'band',960,1.2),t=>swell(t,8-at,.05,.3)),at,.022,pan,.1);
}
relay(5.5,.9,-.65,['Bb1','Bb2','D3']);relay(6,1,.65,['C2','C3','E3']);relay(6.5,1.15,0,['F2','C3','F3','A3']);
cymbal(6.5,.8);taiko(6.5,1);
crowd(5.35,3,.27,t=>.18*swell(t,3,.2,.4)+clamp((t-1.05)/.22)*min(1,(3-t)/.55));
brass(['F2','C3','F3','A3','C4'],6.52,.98,.3,{attack:.05,release:.1,bite:2400});
[['C4',6.5,.24],['F4',6.75,.24],['A4',7,.5],['G4',7.5,.24],['A4',7.75,.24]].forEach(([note,at,len])=>brass([note,note.replace('4','5')],at,len+.04,.23,{attack:.02,bite:3300}));
brass(['C2','G2','C3','E3'],7.5,.5,.26,{attack:.03,release:.07});
choir(['F4','A4','C5'],6.5,1.02,.12,{attack:.12,release:.12});choir(['E4','G4','C5'],7.5,.52,.12,{attack:.06,release:.1});
[6.75,7,7.25,7.375,7.5,7.625,7.75,7.875].forEach((at,i)=>taiko(at,.42+.06*i,1.1,(i%2?1:-1)*.2));

// 18.0 The tunnel. The whole noise of the place, through a wall.
shift=0;
boom(18,.85,2,96,31);taiko(18,.8,.75);
crowd(18,2.1,.42,t=>(.5+.5*t/2.1)*min(1,t*4,(2.1-t)*12),'highpass=f=60,lowpass=f=320');
strings(['D1','D2','A2'],18.05,1.95,.2,{attack:.3,release:.05,bright:260,open:760});strings(['A4','D5'],18.6,1.4,.05,{attack:1,release:.05,bright:1500,open:3600,trem:9});
[18,18.5,19,19.5].forEach((at,i)=>{boot(at+.02,.75,(i%2?1:-1)*.12);boot(at+.11,.2,.4);boot(at+.31,.15,.5)});
[18.25,19.25].forEach(at=>heart(at,.62));
place(times(filter(voices(120,2,2,.02,0),'band',960,1.2),t=>swell(t,2,.05,.1)),18,.03,-.3,.2);
inhale(20,.5,.7);
// 20.0 Three abreast. One step to the beat, and every camera in the county.
[20,20.5,21,21.5].forEach((at,i)=>{taiko(at,1.05,.7);taiko(at+.02,.7,1);boom(at,.62+.06*i,.5,104,36);boot(at,.6);tick(at+.25,.8,.5);taiko(at+.375,.3+.05*i,1.3,.4)});
braam(20,1.05,.52,'D1');braam(21,1,.56,'Bb0');cymbal(20,.55);
[.12,.5,.62,.98,1.2,1.5,1.62,1.86].forEach((d,i)=>shutter(20+d,.75,(i%2?1:-1)*.7));
crowd(20,2.1,.2,t=>swell(t,2.1,.1,.06)*(.6+.4*t/2.1));
strings(['D3','A3','D4','F4'],20,1,.2,{attack:.04,release:.06,bright:1500,open:2500});strings(['Bb2','F3','D4','F4'],21,1,.22,{attack:.04,release:.04,bright:1700,open:3600});
sing([['D4',20,.46],['F4',20.5,.46],['A4',21,.46],['G4',21.5,.24],['F4',21.75,.22]],.24,{bite:2700},-1);
inhale(22,.28,.6);

// 22.0 The rivals. One hit for each pair of eyes, and a clock in the wall.
shift=14;
[[8,'D1',1],[8.75,'Bb0',1],[9.5,'A0',.8]].forEach(([at,root,v],i)=>{
  boom(at,.8*v,1.2);taiko(at,.95*v,.9);braam(at,.74,.62*v,root);inhale(at,.26,.45);
  whoosh(at-.05,.4,.42,i===1?.8:-.8,i===1?-.4:.4,300,2400);
});
bow('D5',8.06,.7,.3,.4);bow('Eb5',8.06,.6,-.3,.4);bow('F5',8.81,.7,-.3,.4);bow('E5',8.81,.6,.3,.4);
for(let i=0;i<12;i++)tick(8+i*.25,i<8?.9:.5,(i%2?1:-1)*.4);
strings(['D2','A2'],8,3,.13,{bright:380,open:640,trem:12,release:.35});
heart(9.62,.6);
// Eyes open. The light crosses his face at 10.5.
inhale(10.25,.55,.5,1800,8000);glass('A6',10.25,1.5,1.6);glass('Eb7',10.25,.6,1);
strings(['D4','A4','D5','E5'],10.25,.78,.2,{attack:.5,release:.04,bright:900,open:5200,grow:.7});
choir(['A4','D5'],10.3,.72,.09,{attack:.5,release:.05});

// 11.0 On your marks. The music leaves. A pulse, three lamps, nothing.
boom(11,.7,2.6,80,31);
place(times(filter(noise(3),'band',t=>280+70*sin(t*2),.7),t=>swell(t,3,.4,.3)),11,.12,-.3,.2);
[11.12,11.87,12.62,13.37].forEach((at,i)=>heart(at,.8+.08*i));
[11.5,12,12.5].forEach((at,i)=>{tone(at,hz(n('D5')),.2,.17);place(times(filter(noise(.06),'high',1800),t=>exp(-t*70)),at,.3,0,.3);taiko(at,.32+.1*i,.7)});
// Claws dig in.
for(let i=0;i<34;i++){const at=12.28+i*.017+rand()*.008;place(times(filter(noise(.035),'band',900+rand()*2300,1.6),t=>exp(-t*95)),at,.3*(.5+.5*sin(i*.55)**2),.1,.12)}
for(let j=0;j<4;j++){
  const lo=hz(n(['A3','D4','E4','A4'][j])),len=1.12;
  place(times(filter(voices(t=>lo*2**(t/len*.9),len,5,.2),'low',t=>700+3600*t/len,.7),t=>(t/len)**2.1*min(1,(len-t)*60)),12.48,.13,(j-1.5)*.4,.18);
}
inhale(14,.3,.8);

// 14.0 Breakaway.
tone(14,hz(n('D6')),.42,.13);boom(14,1.12);braam(14,1.2,.7);cymbal(14,1);taiko(14,1.1,.8);
for(let i=0;i<9;i++)place(times(filter(noise(.09),'band',500+rand()*1300,2),t=>exp(-t*50)),14+i*.022+rand()*.01,.6,rand()*1.6-.8,.2);
roar(13.96,1.5);
function drive(from,to,chord,vel=1){
  const [root,fifth,third]=chord,cell=[0,0,1,0,2,0,1,0];
  for(let i=0,at=from;at<to-.01;i++,at+=.125){
    const slot=round((at-14)/.125),note=[root,fifth,third][cell[slot%8]],accent=slot%4===0?1:slot%2?.6:.76;
    bow(note,at,accent*vel,-.35);bow(note.slice(0,-1)+(+note.at(-1)+1),at,accent*.7*vel,.35);
    if(slot%4===0){bow(root.slice(0,-1)+(+root.at(-1)-1),at,1.15*vel,0,.22);boom(at,.27*vel,.34,86,46)}
    taiko(at,(slot%8===0?.86:slot%8===3||slot%8===6?.68:slot%2?.2:.34)*vel,slot%2?1.35:1,(slot%2?1:-1)*.25);
    tick(at,(slot%2?.5:.8)*vel,(slot%2?1:-1)*.6);
  }
}
drive(14,15.25,['D3','A3','F3']);
brass(['D3','A3'],14.02,1.2,.22);[['D4',14,.48],['A4',14.5,.72]].forEach(([note,at,len])=>brass([note,note.replace('4','5')],at,len,.27,{attack:.02,bite:3600}));
// Over the camera and into the dust.
whoosh(14.72,.5,1,-.1,-1,160,1200);whoosh(14.8,.5,1,.1,1,160,1100);whoosh(14.98,.46,1.35,0,0,110,2600);

// 29.25 Shoulder to shoulder.
shift=0;
roar(29.2,4.1,.22);drive(29.25,30.25,['G2','D3','Bb2'],1);drive(30.25,31.25,['A2','E3','C#3'],1.05);
brass(['G1','D2','G2','Bb2'],29.25,.98,.25);brass(['A1','E2','A2','C#3'],30.25,.98,.27,{bite:2700});
sing([['Bb4',29.25,.48],['D5',29.75,.24],['G4',30,.24],['A4',30.25,.48],['C#5',30.75,.24],['E5',31,.24]],.27,{},-1);
// Two shoulders, one after the other. Then he finds the gap.
[[30,-.5],[30.5,.5]].forEach(([at,pan],i)=>{boom(at,.7+.1*i,.4,170,52);place(times(filter(noise(.18),'low',900),t=>exp(-t*24)),at,1.1,pan,.2);for(let j=0;j<7;j++)whoosh(at+.02+rand()*.16,.09,.24,pan,-pan,900,2800)});
whoosh(30.84,.42,.95,-.3,.7,200,1700);
// 31.25 The water jump. The drums stay on the bank.
taiko(31.25,.95,.8);boom(31.25,.6,.7);cymbal(31.3,.55,2.4);
drive(31.25,31.625,['F2','C3','A2'],.95);whoosh(31.6,.7,.8,-.6,.5,240,1500);
strings(['F2','C3','A3','F4','C5','A5'],31.625,1.14,.27,{attack:.1,release:.05,bright:2100,open:4600});choir(['F4','A4','C5','F5'],31.625,1.12,.17,{attack:.12,release:.06});
sing([['C5',31.625,.36],['F5',32,.72]],.24,{attack:.03,bite:3100},-1);
for(const [at,pan] of [[31.72,-.5],[31.9,.4],[32.05,0],[32.25,-.4],[32.45,.3]])whoosh(at,.17,.34,pan,pan,420,1500);
place(make(.09,t=>(sin(TAU*620*t)+.6*sin(TAU*1410*t))*exp(-t*60)),32.17,.4,0,.35);
inhale(32.79,.26,.5);
water(32.79,.8,-.5,1.2);water(32.85,.8,.5,1.2);water(32.91,1.25,0,1.5);boom(32.8,.8,.7,130,38);taiko(32.8,1,.75);
drive(32.75,33.25,['C3','G3','E3'],1);brass(['C2','G2','C3','E3'],32.8,.44,.25);

// 33.25 The bend. He draws level.
shift=18;
roar(15.2,1.14);cymbal(15.25,.7);drive(15.25,16.25,['Bb2','F3','D3']);
brass(['Bb1','F2','Bb2','D3'],15.25,1,.25);
[['D5',15.25,.48],['C5',15.75,.24],['Bb4',16,.24]].forEach(([note,at,len])=>brass([note,note.replace(/\d/,d=>d-1)],at,len+.03,.27,{attack:.02,bite:3600}));
choir(['F4','Bb4','D5'],15.25,1,.1,{attack:.1,release:.05});
// The dragon's fire takes the bend, and he goes over.
place(times(filter(noise(.84),'band',t=>380+1700*exp(-t*3.2),.6),t=>min(1,t*26)*exp(-t*2.5)*(.82+.18*sin(TAU*21*t))*min(1,(.84-t)*9)),15.65,.72,.15,.22);
place(times(filter(noise(.8),'low',t=>210+520*exp(-t*4),.7),t=>min(1,t*30)*exp(-t*2.8)*min(1,(.8-t)*9)),15.67,.85,-.1,.18);
for(let i=0;i<16;i++)tick(15.72+i*.034+rand()*.02,.4*rand()+.12,rand()*1.4-.5);
boom(15.75,.62,.42,120,42);taiko(16.03,.42,1.2,.35);taiko(16.24,.3,1.35,.5);

// 34.3 Down. One thin note where the crowd was, and a long way up to it.
shift=0;
place(make(2.7,t=>sin(TAU*3150*t)*min(1,t*30)*exp(-t*1.5)),34.3,.03,.2,.1);
{let p=0;place(make(2,t=>{p+=(96*exp(-t*3)+29)/R;return sin(TAU*p)*exp(-t*1.7)*min(1,t*200)}),34.3,.8,0,.25)}
crowd(34.3,2.1,.32,t=>exp(-t*1.1)*min(1,t*8,(2.1-t)*5),'highpass=f=90,lowpass=f=260');
heart(34.55,.85);heart(35.55,.7);
strings(['D2','A2'],34.6,1.9,.11,{attack:.7,release:.4,bright:300,open:420});
[['A4',34.8,.8],['G4',35.3,.7],['F4',35.8,.8]].forEach(([note,at,v],i)=>glass(note,at,v,2.4,(i-1)*.3));
place(make(.07,t=>sin(TAU*(1500*t+4200*t*t))*exp(-t*55)*min(1,t*900)),36.02,.13,-.4,.8);
// 36.3 One small voice. It cracks, so it tries again.
const small=times(tape('design/rooster-crow.wav',{af:'asetrate=84000,aresample=48000,highpass=f=500'}),t=>1);
place(times(filter(noise(2),'band',500,.6),t=>swell(t,2,.3,.3)),36.3,.05,0,.3);
peep(36.5,.7,.1,2300);peep(36.72,.8,.1,2500);inhale(37,.24,.16,1500,5000);
place(times(small.slice(0,round(.42*R)),t=>min(1,(.42-t)*14)),37,.52,.08,.75);place(small,37.62,.86,.08,.85);
place(filter(small,'low',2200),37.86,.15,-.7,.8);place(filter(small,'low',1700),38.04,.09,.75,.8);
strings(['D3','A3','D4','F#4'],37.3,1.28,.2,{attack:.9,release:.05,bright:600,open:4200,grow:1});choir(['D4','F#4','A4'],37.5,1.08,.1,{attack:.7,release:.05,grow:.8});
crowd(37.66,.98,.34,t=>(t/.98)**1.4*min(1,(.98-t)*20));heart(38.05,.7);

// 38.62 One claw, very heavy, after a hush.
shift=22;

inhale(16.62,.12,.9);boom(16.62,1.15,.9,140,30);taiko(16.62,1.25,.62);
place(times(filter(noise(.5),'band',t=>1500*exp(-t*5)+260,.8),t=>exp(-t*8)),16.62,.75,-.2,.35);
for(let i=0;i<15;i++)tick(16.68+i*.022+rand()*.01,.5*rand()+.15,rand()*1.6-.8);
inhale(17,.24,.8);
// 39.0 The chase. A kick on every beat, and each is worth a length.
shift=0;
roar(39,5.25,.25);boom(39,.9,1);cymbal(39,.85);
drive(39,40,['D3','A3','F3'],1.05);drive(40,41,['F3','C4','A3'],1.08);drive(41,41.75,['G2','D3','Bb2'],1.1);drive(41.75,43,['A2','E3','C#3'],1.12);
brass(['D2','A2','D3','F3'],39,.98,.26);brass(['F2','C3','F3','A3'],40,.98,.27);brass(['G1','D2','G2','Bb2'],41,.72,.27);
sing([['D5',39,.24],['A4',39.25,.24],['D5',39.5,.24],['F5',39.75,.24],['C5',40,.24],['F5',40.25,.24],['A5',40.5,.48],['G5',41,.48],['Bb4',41.5,.24]],.27,{bite:4000},-1);
[39,39.5,40,40.5].forEach((at,i)=>{boom(at,.5+.08*i,.4,150,46);whoosh(at,.4,.45+.12*i,i%2?.6:-.6,i%2?-.2:.2,260,1900);for(let j=0;j<5;j++)place(times(filter(noise(.08),'band',500+rand()*1200,2),t=>exp(-t*55)),at+rand()*.05,.42,rand()-.5,.2)});
whoosh(39.02,.4,1,.2,1,150,1300);
// 41.0 It looks round. It has been saving this.
inhale(41.75,.62,1,200,3200);
boom(41.75,1.05,1.3);braam(41.75,1.2,.6,'A0');cymbal(41.75,.8);flame(41.75,1.3,1.05,-.15);flame(42.25,.8,.7,.3);
choir(['A3','E4','G4','C#5'],41.8,1.2,.13,{attack:.3,release:.04,grow:.6});strings(['A3','C#4','E4','G4','A4'],41.75,1.25,.2,{attack:.2,release:.02,bright:1200,open:5600,trem:14,grow:.8});
[42.5,42.625,42.75,42.8125,42.875,42.9375].forEach((at,i)=>taiko(at,.55+.07*i,1.1,(i%2?1:-1)*.25));inhale(43,.4,.9);

// 43.0 Crown sprint. He goes through them.
shift=26;
boom(17,.85,1);cymbal(17,.8);
drive(17,17.625,['C3','G3','E3'],1.08);drive(17.625,18.25,['A2','E3','C#3'],1.16);
brass(['C2','G2','C3','E3'],17,.6,.27);brass(['A1','E2','A2','C#3','G3'],17.625,.62,.3,{bite:3000});
[['E5',17,.24],['G5',17.25,.36],['A4',17.625,.18],['C#5',17.8125,.18],['E5',18,.24]].forEach(([note,at,len])=>brass([note,note.replace(/\d/,d=>d-1)],at,len+.03,.29,{attack:.015,bite:4000}));
choir(['E4','G4','C5'],17,.62,.11,{attack:.05,release:.04});choir(['E4','A4','C#5'],17.625,.62,.13,{attack:.05,release:.03});
whoosh(17.12,.55,1,.95,-.95,200,1500);whoosh(17.62,.65,.95,.9,-.9,170,1900);

// 18.25 The lunge. Everything falls away but a heart and one high string.
{let p=0;place(make(2.2,t=>{p+=(118*exp(-t*2.3)+27)/R;return sin(TAU*p)*exp(-t*1.25)*min(1,t*200)}),18.25,.75,0,.2)}
heart(18.62,1.05);heart(19.37,1.1);heart(19.99,1.15);
crowd(18.25,2,.3,t=>swell(t,2,.1,.02)*.7,'highpass=f=120,lowpass=f=420');
strings(['D6'],18.35,1.9,.075,{attack:.9,release:.015,bright:2400,open:6400,count:3});
strings(['A4','C#5','E5'],19,1.25,.14,{attack:.8,release:.012,bright:800,open:5200,grow:1.4,trem:14});
choir(['A3','E4','A4'],18.5,1.75,.1,{attack:1,release:.015,grow:.8});
whoosh(18.78,.42,.5,-.3,.1,120,620);whoosh(19.52,.42,.6,-.1,.3,120,720);
inhale(20.25,1,1,300,8200);
// Tape, shutter, silence.
for(let i=0;i<26;i++)place(times(filter(noise(.022),'high',1500+rand()*3000),t=>exp(-t*170)),20.25+i*.0042,.55*(1-i/34),rand()-.5,.05);
place(times(filter(noise(.05),'band',3300,1.4),t=>exp(-t*90)),20.25,1,0,.04);place(times(filter(noise(.05),'band',2100,1.4),t=>exp(-t*80)),20.335,.6,0,.04);
place(make(.62,t=>sin(TAU*(3100+2900*(1-exp(-t*4)))*t)*exp(-t*3.4)*min(1,t*50)),20.3,.022,.1,.05);

// 20.75 The crowd finds its voice, and D minor finds its third.
crowd(20.72,3.85,.36,t=>min(1,t/.1)*(t<1.05?1:exp(-(t-1.05)*1.15))*min(1,(3.85-t)/.5));
taiko(20.75,1.1,.9);boom(20.75,.75,1);cymbal(20.75,.9);
brass(['D2','A2','D3','F#3'],20.75,1,.28,{attack:.04,release:.05,bite:2600,grow:1});
[['D4',20.75,.24],['A4',21,.24],['D5',21.25,.46]].forEach(([note,at,len])=>brass([note,note.replace(/\d/,d=>+d+1)],at,len+.03,.27,{attack:.015,bite:4000}));
choir(['D4','F#4','A4'],20.75,1,.12,{attack:.15,release:.04,grow:.4});
[21,21.25,21.5].forEach((at,i)=>taiko(at,.5+.1*i,1.1,(i%2?1:-1)*.25));
// 47.5 Morning. The theme from the first hill, with everyone in it.
shift=0;
roar(47.3,4.6,.27);cymbal(47.75,.75,3);
const hymn=[[47.75,['G2','D3','G3','B3'],['G4','B4','D5']],[48.75,['F#2','D3','A3','D4'],['F#4','A4','D5']],[49.75,['B1','F#2','B2','D3'],['F#4','B4','D5']],[50.75,['A1','E2','A2','C#3'],['E4','A4','C#5']]];
hymn.forEach(([at,low,high],i)=>{
  brass(low,at,.97,.27,{attack:.04,release:.06,bite:2300});choir(high,at,1.02,.14,{attack:.1,release:.08});strings([low[0],low[1],...high],at,1.02,.24,{attack:.04,release:.08,bright:2100,open:4200});
  boom(at,.62,.7);taiko(at,.95,.85);[.25,.5,.75].forEach((d,j)=>taiko(at+d,.4+.08*i+.05*j,1.15,(j%2?1:-1)*.25));
  for(let j=0;j<8;j++){bow([low[2],low[3]][j%2].replace(/\d/,d=>+d+1),at+j*.125,(j%4===0?.8:.45)*(i===1?.55:1),j%2?.4:-.4);tick(at+j*.125,.4,(j%2?1:-1)*.6)}
});
sing([['B4',47.75,.48],['D5',48.25,.24],['G5',48.5,.24],['F#5',48.75,.96],['D5',49.75,.36],['F#5',50.125,.36],['B5',50.5,.24],['A5',50.75,.48],['E5',51.25,.24],['E5',51.5,.22]],.27,{attack:.015,bite:3900},-1);
for(const [at,f] of [[47.95,2500],[48.1,2900],[48.4,3100]])peep(at,.9,.3,f);
// They do it together. One of them has been practising.
place(rooster,49,1,-.15,.5);place(small,49.08,.62,.3,.6);place(filter(rooster,'low',1500),49.36,.12,-.7,.5);
for(let i=0;i<16;i++)glass(['D6','F#6','A6','B6'][i%4],47.8+i*.24+rand()*.05,.34,1.6,rand()*1.6-.8);
[50.75,51,51.25,51.375,51.5,51.5625,51.625,51.6875].forEach((at,i)=>taiko(at,.5+.07*i,1.1,(i%2?1:-1)*.25));
inhale(51.75,.8,1);
// 51.75 The title lands.
shift=30;
boom(21.75,1.25,2.7,130,36.7);taiko(21.75,1.3,.8);cymbal(21.75,1.15,2.8);braam(21.75,1.7,.42);
brass(['D2','A2','D3','F#3','A3','D4'],21.75,1.55,.36,{attack:.02,release:.9,bite:2800});
brass(['F#4','A4','D5','F#5'],21.75,1.45,.25,{attack:.02,release:.85,bite:3600});
strings(['D3','A3','F#4','D5','A5'],21.75,2.3,.23,{attack:.03,release:1.5,bright:4200,open:1500});
choir(['D4','F#4','A4','D5'],21.75,2.2,.14,{attack:.05,release:1.4});
['D6','F#6','A6','D7'].forEach((note,i)=>glass(note,21.77+i*.07,1.1-i*.14,2.6,(i%2?1:-1)*.5));

// --- Hall, space and master ---
function fft(re,im,inverse){
  const size=re.length;
  for(let i=1,j=0;i<size;i++){
    let b=size>>1;for(;j&b;b>>=1)j^=b;j^=b;
    if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}
  }
  for(let len=2;len<=size;len<<=1){
    const a=TAU/len*(inverse?1:-1),half=len>>1,c=new Float64Array(half),s=new Float64Array(half);
    for(let k=0;k<half;k++){c[k]=cos(a*k);s[k]=sin(a*k)}
    for(let i=0;i<size;i+=len)for(let k=0;k<half;k++){
      const p=i+k,q=p+half,x=re[q]*c[k]-im[q]*s[k],y=re[q]*s[k]+im[q]*c[k];
      re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y;
    }
  }
  if(inverse)for(let i=0;i<size;i++){re[i]/=size;im[i]/=size}
}
function hall(input){
  const len=round(2.7*R),size=2**Math.ceil(Math.log2(N+len)),ir=new Float64Array(len);
  let low=0;
  for(let i=0;i<len;i++){
    const t=i/R,damp=clamp(.75*exp(-t*1.5)+.07);
    low+=damp*(white()-low);
    ir[i]=t<.024?0:low*exp(-t*2.55)*min(1,(t-.024)*70);
  }
  let energy=0;for(const v of ir)energy+=v*v;
  const a=new Float64Array(size),b=new Float64Array(size),c=new Float64Array(size),d=new Float64Array(size);
  a.set(input);c.set(ir.map(v=>v/sqrt(energy)));
  fft(a,b);fft(c,d);
  for(let i=0;i<size;i++){const x=a[i]*c[i]-b[i]*d[i];b[i]=a[i]*d[i]+b[i]*c[i];a[i]=x}
  fft(a,b,true);
  return a;
}
// Doors that close on the hall where the picture needs true quiet.
const doors=[[0,1],[27.42,1],[27.62,.12],[27.98,.12],[28,1],[44.25,1],[44.7,.5],[46.24,.6],[46.3,.05],[46.7,.05],[46.75,1],[LENGTH,1]];
// Ride the whole mix scene by scene. The hits only feel large next to a hush.
const rides=[[0,.34],[2.3,.3],[3.6,.36],[4.47,.5],[4.5,.72],[5.2,.56],[8.5,.56],[9,.62],[10.4,.5],[10.5,.6],[13.7,.56],[14.47,.5],
  [14.5,.8],[15.2,.42],[15.5,.5],[16,.55],[16.45,.5],[16.5,.68],[17.9,.7],[18,.68],[18.5,.5],[19.95,.52],[20,.64],[21.95,.64],
  [22,.66],[23.5,.62],[23.9,.42],[24.9,.6],[25,.44],[25.6,.36],[27.35,.4],[27.6,.34],[27.97,.36],[28,.78],[29.25,.62],[31.25,.64],[31.6,.56],[32.75,.6],[32.8,.68],[33.25,.62],[34.2,.66],
  [34.35,.44],[36.2,.34],[36.95,.38],[37.6,.46],[38.3,.54],[38.6,.56],[38.62,.68],[39,.7],[41.6,.66],[41.75,.74],[43,.72],[44.2,.82],
  [44.27,.52],[45.4,.4],[46.2,.62],[46.25,.7],[46.7,.6],[46.75,.62],[47.7,.64],[48.9,.62],[50.7,.66],[51.65,.68],[51.75,1],[LENGTH,1]];
function gate(t,line){const k=max(1,line.findIndex(([v])=>v>=t)),[a,x]=line[k-1],[b,y]=line[k];return mix(x,y,clamp((t-a)/(b-a||1)))}
const [hallL,hallR]=[hall(WL),hall(WR)],out=[new Float64Array(N),new Float64Array(N)];
for(let i=0;i<N;i++){
  const t=i/R,g=gate(t,doors),fade=gate(t,rides)*min(1,t/.05,max(0,(LENGTH-t)/1.4));
  out[0][i]=(L[i]+hallL[i]*g)*fade;out[1][i]=(Rt[i]+hallR[i]*g)*fade;
}
// Small speakers drop the sub and keep its headroom cost. Shelve it by 6 dB.
const master=out.map(ch=>{
  const low=filter(ch,'low',125,.6);
  return filter(ch.map((v,i)=>v-.5*low[i]),'high',28).map(v=>tanh(v)*.94);
});
const bytes=Buffer.alloc(N*8);
for(let i=0;i<N;i++){bytes.writeFloatLE(master[0][i],i*8);bytes.writeFloatLE(master[1][i],i*8+4)}
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ctl-score-')),pcm=path.join(temp,'score.f32');
try{
  fs.writeFileSync(pcm,bytes);
  const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-y',...args]);
  ff('-f','f32le','-ar',String(R),'-ac','2','-i',pcm,'-af','alimiter=limit=0.84:attack=2:release=60:level=false','-c:a','pcm_s16le',file('design','first-flight.wav'));
  ff('-i',file('design','first-flight.wav'),'-c:a','libmp3lame','-q:a','2',file('assets','first-flight.mp3'));
  console.log('Scored '+FILM+' s of film with a '+(LENGTH-FILM).toFixed(1)+' s tail');
}finally{fs.rmSync(temp,{recursive:true,force:true})}
