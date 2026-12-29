// node design/mix-games.cjs [names]
// Compose, perform and master the music of the mini games. It is played by the
// orchestra in mix-opening.cjs, with a string band from the county added. Needs
// Node and FFmpeg. The noise is seeded, so the same source always renders the
// same music.
//
// 120 BPM in D major, like the title. Everything that has to meet the picture
// is written to the clock in game/bout.js and game/carried.js:
//   open     the name is mown, the flock cuts the field, then 3, 2, 1
//   run-*    twelve seconds, one tune for each game, ending on a held breath
//   wait 0-2 the same eight bars three ways, for choosing and for the coach
//   tally    time is called, and each bird mows a strip as long as its score
//   win      the ride home if you won, carry if you did the carrying
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync,spawnSync}=require('node:child_process');
const root=path.join(__dirname,'..'),file=(...p)=>path.join(root,...p);
const source=fs.readFileSync(file('design','mix-opening.cjs'),'utf8');
const cut=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);if(a<0||b<0)throw Error('The opening score has changed near: '+from);return source.slice(a,b)};
const kit=(cut('const {sin,cos,PI','// --- Recordings ---')+cut('function fft(','const doors='))
  .replace(/FILM=[\d.]+,LENGTH=[\d.]+/,'LENGTH=length').replace('let seed=20261227','let seed=start').replace('const n=s=>','const n=s=>typeof s==="number"?s:');
const orchestra=new Function('length','start',kit+';return {L,Rt,WL,WR,N,R,TAU,n,hz,rand,clamp,mix,place,make,swell,filter,noise,times,voices,boom,taiko,tick,cymbal,inhale,whoosh,heart,strings,bow,brass,braam,choir,glass,tone,hall}');

const BEAT=.5,BAR=2,S=.125,{sin,exp,min,max,PI,round,floor,abs,tanh}=Math;
const chords={D:[50,54,57],G:[55,59,62],A:[57,61,64],Bm:[59,62,66],E:[52,56,59],Em:[52,55,59],Bb:[58,62,65],C:[60,64,67],'F#m':[54,57,61]};

function band(o){
  const {R,TAU,hz,n,rand,place,make,filter,noise,times,voices,swell,clamp}=o;
  // A banjo string: a burst of noise going round and round a short loop.
  function pluck(note,at,vel=1,pan=0,len=.62,ring=.9965){
    const f=hz(n(note)),d=R/f-.5,size=Math.ceil(d)+2,line=new Float64Array(size);
    let low=0;for(let i=0;i<size;i++){low+=.62*((rand()*2-1)-low);line[i]=low}
    let p=0,last=0;
    const b=make(len,t=>{
      const q=(p-d+size*2)%size,i=floor(q),k=q-i,v=line[i]*(1-k)+line[(i+1)%size]*k,out=.5*(v+last)*ring;
      last=v;line[p]=out;p=(p+1)%size;return out*min(1,t*2400)*min(1,(len-t)*30);
    });
    place(filter(b,'high',190),at,1.05*vel,pan,.16);
    place(times(filter(b,'band',2300,1.1),t=>exp(-t*16)),at,1.1*vel,pan,.1);
  }
  const snare=(at,vel=1,pan=.05)=>{
    place(times(filter(noise(.22),'high',1500),t=>min(1,t*1800)*exp(-t*24)),at,.34*vel,pan,.24);
    let p=0;place(make(.12,t=>{p+=(178+110*exp(-t*60))/R;return sin(TAU*p)*exp(-t*34)}),at,.34*vel,pan,.12);
  };
  const brush=(at,vel=1,pan=.3)=>place(times(filter(noise(.09),'band',5200,.8),t=>min(1,t*500)*exp(-t*44)),at,.4*vel,pan,.12);
  const clap=(at,vel=1,pan=0)=>[0,.011,.023,.03].forEach((d,i)=>place(times(filter(noise(.14),'band',1250+i*90,1.2),t=>exp(-t*(i<3?120:26))),at+d,.52*vel,pan+(i-1.5)*.2,.34));
  const stomp=(at,vel=1)=>{o.boom(at,.36*vel,.42,112,48);place(times(filter(noise(.07),'band',420,1),t=>exp(-t*60)),at,.6*vel,0,.18)};
  const block=(at,vel=1,f=880,pan=0)=>place(make(.09,t=>(sin(TAU*f*t)+.4*sin(TAU*f*2.71*t))*exp(-t*70)*min(1,t*2500)),at,.24*vel,pan,.2);
  // Two reeds a little out of tune with each other.
  const reeds=(notes,at,len,vel=1,pan=-.2)=>notes.forEach((note,j)=>{
    const b=filter(voices(hz(n(note)),len,2,.09,.001),'low',2500,.7);
    place(filter(times(b,t=>swell(t,len,.012,.05)),'high',210),at,.16*vel/Math.sqrt(notes.length),pan+(j-1)*.16,.2);
  });
  const tuba=(note,at,len=.2,vel=1)=>o.brass([note],at,len,.36*vel,{attack:.018,release:.07,bite:620,floor:150});
  function fiddle(note,at,len,vel=1,pan=.25,slide=.5){
    const f=hz(n(note)),b=voices(t=>f*2**(-slide*exp(-t*34)/12)*(1+.0065*clamp((t-.14)*6)*sin(TAU*5.9*t)),len,2,.035,0);
    const body=filter(b,'band',1150,.55),air=filter(b,'band',3100,1.1),wood=filter(b,'low',640,.8);
    for(let i=0;i<b.length;i++)b[i]=body[i]*.95+air[i]*.5+wood[i]*.4;
    place(times(b,t=>swell(t,len,.018,.035)*(1-.28*clamp(t/len))),at,.21*vel,pan,.3);
  }
  function tin(note,at,len,vel=1,pan=-.25){
    const f=hz(n(note));let p=0;
    const b=make(len,t=>{p+=f*(1-.02*exp(-t*50)+.005*clamp((t-.1)*7)*sin(TAU*5.4*t))/R;return sin(TAU*p)+.16*sin(2*TAU*p)+.05*sin(3*TAU*p)});
    place(times(b,t=>swell(t,len,.022,.05)),at,.105*vel,pan,.42);
    place(times(filter(noise(len),'band',f,3.5),t=>swell(t,len,.01,.05)),at,.075*vel,pan,.3);
  }
  const bars=(note,at,vel=1,pan=.2)=>{const f=hz(n(note));place(make(.42,t=>(sin(TAU*f*t)*exp(-t*12)+.34*sin(TAU*f*3.93*t)*exp(-t*28)+.12*sin(TAU*f*9.2*t)*exp(-t*60))*min(1,t*1600)),at,.2*vel,pan,.28)};
  // A roll that comes up from nothing.
  const roll=(from,to,vel=1,step=.0625)=>{for(let at=from;at<to-.01;at+=step)snare(at,vel*(.16+.62*((at-from)/(to-from))**1.5)*(rand()*.2+.9),.05)};
  // The body of a line, given in steps. A dot is a rest.
  const line=(notes,at,play,step=S)=>notes.forEach((note,i)=>{if(note)play(note,at+i*step,i)});
  return {...o,pluck,snare,brush,clap,stomp,block,reeds,tuba,fiddle,tin,bars,roll,line};
}

// ---- The County Reel, which every game has a share of. Six bars: home, away,
// darker, away, higher, and then it climbs and will not come down.
const reel=[
  [78,81,78,74,69,74,78,81,83,81,78,74,76,78,76,74],
  [71,74,79,83,81,79,76,74,73,76,81,79,78,76,74,76],
  [78,83,86,83,78,74,71,74,78,83,86,83,85,83,81,78],
  [79,83,86,83,79,74,71,74,76,81,85,81,76,73,69,73],
  [80,83,88,83,80,76,80,83,81,85,88,85,81,76,81,85],
  [81,85,79,85,83,86,79,86,85,88,81,88,86,90,88,91]
];
// What the brass hold over the top of it: [note, from, for].
const call=[[74,0,.72],[69,.75,.24],[74,1,.48],[76,1.5,.48],[79,2,.98],[76,3,.48],[73,3.5,.48],
  [78,4,.98],[74,5,.48],[73,5.5,.48],[71,6,.48],[74,6.5,.48],[73,7,.98],[76,8,.48],[80,8.5,.48],[81,9,.98],[79,10,.48],[81,10.5,.48],[83,11,.48],[85,11.5,.46]];
const changes=['D','D','G','A','Bm','Bm','G','A','E','A','A','A'];

function run(k,game){
  const {boom,taiko,tick,cymbal,inhale,whoosh,strings,bow,brass,choir,glass,tone,hz,pluck,snare,brush,clap,stomp,block,reeds,tuba,fiddle,tin,bars,roll,line}=k;
  const lift=[.72,.76,.84,.88,.96,1.02],heavy=game==='tug',light=game==='flight';
  boom(0,.95,1.3);cymbal(0,.85);taiko(0,.9,.85);
  changes.forEach((name,h)=>{
    const at=h,v=lift[h>>1],[a,b,c]=chords[name],deep=a>55?a-24:a-12;
    // The floor: a tuba on the beat and reeds off it.
    if(heavy){tuba(deep,at,.34,1.15*v);tuba(deep,at+.375,.1,.8*v);tuba(deep+(h%2?3:0),at+.5,.2,1.05*v);tuba(deep+5,at+.75,.2,.9*v)}
    else{tuba(deep,at,.2,v);tuba(deep+7>45?deep-5:deep+7,at+.5,.2,.85*v)}
    if(!light)for(const d of [.25,.75])reeds([a,b,c],at+d,.13,.95*v);
    for(let i=0;i<8;i++){
      const t=at+i*S;
      if(game==='relayRace')snare(t,(i%4===2?.62:i%2?.17:.25)*v);
      else if(game==='worms')brush(t,(i%4===2?1:i%2?.42:.62)*v,(i%2?.4:-.3));
      else if(game==='obstacles'){if(i%2===0)block(t,(i%4?.95:.7)*v,i%4?1180:880,i%4?.4:-.4);if(i%4===3)brush(t,.6*v)}
      else if(light){if(i%2)tick(t,.45*v,i%4>1?.5:-.5)}
      else if(i%2)tick(t,.4*v,.4);
    }
    if(heavy){stomp(at,1.25*v);stomp(at+.375,.7*v);clap(at+.5,v);taiko(at,.8*v,.75);if(h%2)taiko(at+.75,.6*v,1)}
    else{stomp(at,.95*v);stomp(at+.5,.62*v);if(game!=='relayRace')snare(at+.5,.42*v);taiko(at,.36*v,.9)}
    if(h>=4)strings([a,b,c,a+12],at,1.02,.11*v,{attack:.05,release:.08,bright:1300,open:2300});
    if(h>=8)taiko(at+.5,.5*v,1.1,.2);
  });
  reel.forEach((bar,b)=>{
    const at=b*BAR,v=lift[b];
    if(game==='worms')line(bar,at,(note,t,i)=>{pluck(note-12,t,(i%4===0?1:i%2?.62:.78)*v,.12);if(b>1&&i%4===0)fiddle(note,t,.24,.7*v,-.35)});
    if(game==='relayRace')line(bar,at,(note,t,i)=>{fiddle(note,t,.122,(i%4===0?1:.72)*v,.2,i%4?0:.6);if(b>1&&i%2===0)pluck(note-12,t,.5*v,-.4)});
    if(game==='obstacles')line(bar,at,(note,t,i)=>{if(i%4===0||i%4===3||b>3)bars(note,t,(i%4===0?1:.7)*v,i%2?.4:-.1);if(i%8===0)brass([note-24,note-12],t,.16,.3*v,{attack:.012,bite:2600});if(b>1&&i%4===2)pluck(note-12,t,.6*v,.35)});
    if(light){
      line(bar,at,(note,t,i)=>{if(i%2===0)glass(note+12,t,.42*v,1.2,i%4?.5:-.5);bow(note-12,t,(i%4===0?.55:.3)*v,i%2?.45:-.45)});
      const [x,y]=[changes[b*2],changes[b*2+1]].map(c=>chords[c]);
      choir([x[0],x[1],x[2],x[0]+12],at,1.04,.12*v,{attack:.1,release:.1});choir([y[0],y[1],y[2],y[0]+12],at+1,1.04,.12*v,{attack:.1,release:.1});
    }
    if(heavy)line(bar,at,(note,t,i)=>{if(i%8===0||i%8===3||i%8===6)brass([note-24,note-36],t,i%8===6?.22:.3,.3*v,{attack:.014,bite:2100});if(b>1)pluck(note-24,t,(i%4===0?.8:.42)*v,.3)});
  });
  // The tune over the top. In the air it is a whistle from the first bar.
  for(const [note,at,len] of call){
    if(light)tin(note+12,at,len,(at<4?.9:1.1));
    if(at>=4||heavy&&at>=2)brass([note-12,note],at,len+.02,(at<8?.17:.23)*(heavy?1.15:1),{attack:.02,bite:3000});
    if(at>=8)strings([note,note+12],at,len+.03,.1,{attack:.03,release:.05,bright:2600,open:4200,count:5});
  }
  // The last three seconds, one at a time.
  roll(9,12,.9);
  [9,10,11].forEach((at,i)=>{tone(at,hz(81+2*i),.22,.13);tone(at,hz(93+2*i),.16,.05);boom(at,.5+.1*i,.5,130,48);taiko(at,.8+.1*i,.9)});
  [11,11.25,11.5,11.625,11.75,11.8125,11.875,11.9375].forEach((at,i)=>taiko(at,.5+.06*i,1.1,(i%2?1:-1)*.25));
  strings([69,73,76,79],9,2.98,.17,{attack:1.4,release:.03,bright:900,open:5200,grow:1,trem:14});
  whoosh(10.9,1.1,.5,-.6,.6,260,1700);inhale(12,.7,.8);
}

function open(k){
  const {boom,taiko,tick,cymbal,inhale,whoosh,strings,brass,choir,glass,pluck,snare,clap,stomp,roll,times,filter,noise,place,swell}=k;
  // Wind over standing wheat, and a blade going through it.
  place(times(filter(noise(2.6),'band',t=>520+240*sin(t*2.1),.6),t=>swell(t,2.6,.2,.5)),0,.3,.3,.2);
  strings([38,45],0,2.4,.17,{attack:.5,release:.1,bright:340,open:900});strings([62,69],.3,2.1,.09,{attack:1.1,release:.06,bright:900,open:4200,trem:9});
  for(let i=0;i<9;i++){const at=.16+i*.105;whoosh(at,.17,.34,-.8+i*.18,-.6+i*.18,900,3600);taiko(at,.2+.055*i,1.35-.03*i,-.7+i*.17);pluck([62,66,69,74,78,81,86,90,93][i]-12,at,.4+.05*i,-.6+i*.15)}
  // There it is.
  boom(1.2,1,1.5);cymbal(1.2,.8,2.2);taiko(1.2,1,.85);
  brass([50,57,62,66],1.2,.42,.33,{attack:.014,bite:3000});brass([74,69+12],1.2,.42,.2,{attack:.014,bite:3600});choir([62,66,69,74],1.2,.95,.12,{attack:.05,release:.3});
  // Everybody runs through it.
  for(let i=0;i<14;i++)taiko(1.68+i*.052,.24+.045*i,1.2+(i%3)*.1,-.8+i*.12);
  whoosh(1.6,.85,1,-1,1,240,2200);inhale(2.4,.4,.6);
  // Three, two, one.
  [[2.4,[45,52,57,61],[69,73]],[3.4,[47,54,59,62],[71,74]],[4.4,[49,55,57,64],[73,79]]].forEach(([at,low,high],i)=>{
    const v=.86+.12*i;
    boom(at,.95*v,.9);taiko(at,1.05*v,.8);clap(at,.7*v);cymbal(at,.28+.12*i,1.2);
    brass(low,at,.3,.34*v,{attack:.012,bite:2600});brass(high,at,.3,.2*v,{attack:.012,bite:3600});
    strings(low,at+.05,.92,.13*v,{attack:.3,release:.05,bright:600,open:1700+700*i,trem:12,grow:.6});
    taiko(at+.5,.45*v,1.1,.3);taiko(at+.75,.38*v,1.25,-.3);tick(at+.25,.6,.5);tick(at+.75,.6,-.5);stomp(at+.5,.6*v);
  });
  roll(4.4,5.4,.8);inhale(5.4,.55,.9);glass(93,4.4,.5);
}

// Eight bars that go round. The same tune, thin, fuller, and with its heart in
// its mouth, so that one can turn into the next at any moment.
const around=['D','D','G','D','Bm','G','Em','A'];
const amble=[[74,0,.7],[69,.75,.2],[74,1,.45],[78,1.5,.45],[76,2,.95],[74,3,.45],[69,3.5,.45],[71,4,.7],[74,4.75,.2],[79,5,.45],[78,5.5,.45],[76,6,.45],[74,6.5,.45],[69,7,.9],
  [78,8,.7],[74,8.75,.2],[83,9,.45],[81,9.5,.45],[79,10,.95],[78,11,.45],[74,11.5,.45],[76,12,.7],[78,12.75,.2],[79,13,.45],[76,13.5,.45],[73,14,.95],[76,15,.45],[73,15.5,.45]];
function wait(k,level){
  const {boom,taiko,tick,strings,brass,heart,bow,glass,pluck,snare,brush,clap,stomp,block,reeds,tuba,fiddle,tin,roll}=k,last=level===2;
  around.forEach((name,b)=>{
    const at=b*BAR,[r,t,f]=chords[name],deep=r>55?r-24:r-12,v=[.62,.8,.95][level];
    [0,1].forEach(h=>{tuba(deep,at+h,.24,.8*v);tuba(deep+7>45?deep-5:deep+7,at+h+.5,.2,.62*v)});
    for(let i=0;i<4;i++)if(!last)reeds([r,t,f],at+i*.5+.25,.12,(level?.8:.55));
    const rolls=[r,f,t+12,f,r+12,f,t+12,f];
    for(let i=0;i<16;i++){
      const s=at+i*S;
      if(level?true:i%2===0)pluck(rolls[(level?i:i/2)%8]+(level&&i>7?12:0),s,(i%4===0?.8:.5)*v,i%2?.3:-.1);
      if(level)brush(s,(i%4===2?.8:i%2?.3:.45)*v);else if(i%4===2)brush(s,.5);
      if(last){tick(s,(i%2?.35:.7),(i%2?1:-1)*.5);bow([r,r,f,r,t,r,f,r][i%8]-12+(r>55?0:12),s,(i%4===0?.8:.45),-.4)}
    }
    for(let i=0;i<4;i++){stomp(at+i*.5,(i%2?.45:.7)*v);if(level&&i%2)clap(at+i*.5,.45*v);if(last)taiko(at+i*.5,(i%2?.4:.7),i%2?1.15:.85)}
    if(last){heart(at,.42);heart(at+1,.42);strings([r-12,f-12,r,t],at,2.02,.15,{attack:.15,release:.12,bright:500,open:1500,trem:12})}
    else if(level)strings([r,t,f],at,2.02,.075,{attack:.3,release:.2,bright:900,open:1500});
  });
  for(const [note,at,len] of amble){
    if(level===0&&at<8)tin(note,at,len,.7);
    if(level===0&&at>=8)pluck(note,at,.55,.35,.9,.998);
    if(level===1)fiddle(note,at,len,.95);
    if(last){fiddle(note,at,len,.8,.35);brass([note-12],at,len,.13,{attack:.03,bite:1900})}
  }
  if(level)for(let i=0;i<4;i++)snare(15.5+i*S,.2+.12*i);
  if(last)roll(14,16,.6);
}

// Time. Four birds set off across the wheat, and only one of them does not stop.
function tally(k){
  const {boom,taiko,tick,cymbal,inhale,whoosh,strings,bow,brass,braam,choir,glass,pluck,snare,roll,times,filter,noise,place,swell}=k;
  boom(0,1.15,1.8);cymbal(0,.9,2.4);taiko(0,1.15,.75);braam(0,.9,.4,34);
  brass([46,53,58,62],0,.5,.33,{attack:.012,bite:2800});brass([70,74],0,.5,.2,{attack:.012,bite:3600});
  // Bb, C, and all of it going up.
  strings([46,53,58,62],.45,1.1,.17,{attack:.35,release:.06,bright:500,open:1700,trem:12});strings([48,55,60,64],1.45,1.2,.2,{attack:.1,release:.05,bright:900,open:3400,trem:14});
  brass([48,55,60],1.5,1.05,.2,{attack:.3,release:.05,bite:2200,grow:1});
  const climb=[58,62,65,70,62,65,70,74,65,70,74,77,72,76,79,84,76,79,84,88];
  climb.forEach((note,i)=>{const at=.5+i*.11;bow(note,at,.34+.032*i,i%2?.4:-.4);pluck(note-12,at,.3+.025*i,i%2?-.3:.3);tick(at,.35+.03*i,i%2?.6:-.6)});
  place(times(filter(noise(2.3),'band',t=>420*2**(t*1.25),.9),t=>(t/2.3)**1.7*min(1,(2.3-t)*18)),.5,.5,0,.3);
  roll(.6,2.7,.75);
  // The others have stopped. It shoots up past you.
  taiko(2.15,.8,.9);boom(2.15,.6,.6,140,50);whoosh(2.15,.85,1.1,-.3,.3,240,3200);
  choir([60,64,67,72],2.1,.72,.17,{attack:.4,release:.05,grow:.8});inhale(2.9,.5,.8);
  boom(2.9,.7,1.4);cymbal(2.9,.55,1.6);['D6','F#6','A6'].forEach((note,i)=>glass(note,2.92+i*.07,.8,1.8,(i-1)*.4));
}

// The way home. The winner is up on the bale at 2.5 and thrown at 3.5, 4.5 and
// 5.5. The hymn starts as they land.
const hymn=[[74,0,.7],[69,.75,.22],[74,1,.46],[76,1.5,.46],[78,2,.96],[81,3,.96],[79,4,.7],[78,4.75,.22],[76,5,.46],[74,5.5,.46],[76,6,.96],[69,7,.96],
  [74,8,.7],[69,8.75,.22],[74,9,.46],[78,9.5,.46],[81,10,.96],[83,11,.96],[81,12,.46],[79,12.5,.46],[78,13,.46],[76,13.5,.46],[74,14,1.9]];
const under=['D','D','D','Bm','G','G','A','A','D','D','F#m','G','A','A','D','D'];
const LAND=2.5;
function ride(k,won){
  const {boom,taiko,tick,cymbal,inhale,whoosh,strings,bow,brass,choir,glass,pluck,snare,brush,clap,stomp,reeds,tuba,fiddle,tin,roll}=k,v=won?1:.62;
  // Running feet, and the light coming up.
  strings(won?[45,52,57,62]:[45,52,57,59],0,2.45,.17,{attack:.5,release:.05,bright:600,open:won?3600:1700,trem:won?12:0,grow:.5});
  choir([57,62,64],.2,2.25,.1*v,{attack:1.2,release:.06,grow:.6});
  for(let i=0;i<20;i++){const at=i*S;taiko(at,(.16+.026*i)*(won?1:.55),1+(i%2)*.2,(i%2?1:-1)*.35);if(won)brush(at,.3+.03*i)}
  if(won){roll(.9,2.5,.8);inhale(2.5,.55,.8)}
  whoosh(2.02,.5,won?.9:.5,-.2,.2,260,1900);
  // Down onto the bale.
  boom(LAND,won?1.25:.6,won?2.2:1.2);taiko(LAND,1.2*v,.8);
  if(won){cymbal(LAND,1.1,3);brass([38,45,50,54,57],LAND,.9,.32,{attack:.012,bite:2700})}else cymbal(LAND,.22,2);
  under.forEach((name,h)=>{
    const at=LAND+h,[r,t,f]=chords[name],deep=r>55?r-24:r-12,end=h>13,soft=won?1:.7;
    if(h!==15){tuba(deep,at,end?1.8:.3,won?1:.6);if(!end)tuba(deep+7>45?deep-5:deep+7,at+.5,.22,won?.85:.5)}
    if(!end){
      for(const d of [.25,.75])reeds([r,t,f],at+d,.13,(won?.8:.55));
      const pick=[r,f,t+12,f,r+12,f,t+12,f];for(let i=0;i<8;i++)if(won||i%2===0)pluck(pick[i]+(won?12:0),at+i*S,(i%4===0?.62:.38)*soft,i%2?.45:-.35);
      if(won)for(let i=0;i<8;i++)snare(at+i*S,(i%4===2?.6:i%2?.1:.18));else{brush(at+.25,.5);brush(at+.75,.6)}
      stomp(at,won?1:.5);stomp(at+.5,won?.6:.3);
    }
    if(h===14){strings([r-12,f-12,r,t,f,r+12],at,2.6,won?.24:.16,{attack:.04,release:1.6,bright:2300,open:900});choir([r+12,t+12,f+12],at,2.5,.13*v,{attack:.08,release:1.5})}
    else if(!end){strings([r-12,f-12,r,t,f],at,1.03,won?.2:.13,{attack:.05,release:.09,bright:won?1700:1000,open:won?2900:1500});if(won)choir([r+12,t+12,f+12],at,1.04,.1,{attack:.08,release:.1})}
  });
  for(const [note,at,len] of hymn){
    const t=LAND+at,hold=at===14?2.3:len+.03;
    if(won){brass([note-12,note],t,hold,.27,{attack:.015,release:at===14?1:.1,bite:3600});if(at>=8)fiddle(note+12>93?note:note+12,t,hold,.6,.4)}
    else{fiddle(note,t,hold,.95,.15);if(at>=8)tin(note+12>93?note:note+12,t,hold,.65)}
  }
  // Up they go: hip, hip, hooray.
  [1,2,3].forEach((d,i)=>{const at=LAND+d;boom(at,won?.7+.1*i:.3,.7,140,46);taiko(at,(.8+.12*i)*v,.85);if(won){clap(at,.9);cymbal(at,.35+.15*i,1.4)}whoosh(at-.06,.55,won?.6:.35,-.2,.2,300,1500)});
  if(won){
    for(let i=0;i<26;i++)glass([86,90,93,98][i%4],LAND+.1+i*.5+(k.rand()-.5)*.08,.24,1.4,k.rand()*1.6-.8);
    roll(LAND+7,LAND+8,.6);cymbal(LAND+8,.7,2.4);boom(LAND+8,.7,1);roll(LAND+13,LAND+14,.85);
    boom(LAND+14,1.1,2.4);cymbal(LAND+14,1,3);taiko(LAND+14,1.1,.8);[86,90,93,98].forEach((note,i)=>glass(note,LAND+14.02+i*.07,.9-i*.1,2.6,(i%2?1:-1)*.5));
  }
}

// name: [seconds, seconds kept after that, loudness, loop, what to play]
const pieces={
  'game-open':[5.4,.5,-15.5,false,open],
  ...Object.fromEntries(['worms','flight','obstacles','relayRace','tug'].map(key=>['game-run-'+key,[12,.4,-16,false,k=>run(k,key)]])),
  ...Object.fromEntries([0,1,2].map(n=>['game-wait-'+n,[16,3,[-20,-18.5,-17][n],true,k=>wait(k,n)]])),
  'game-tally':[2.9,1.7,-14.5,false,tally],
  'game-win':[LAND+16,1.9,-14.5,false,k=>ride(k,true)],
  'game-carry':[LAND+16,1.9,-18,false,k=>ride(k,false)]
};
function render(name){
  const [body,tail,level,loop,play]=pieces[name],length=body+tail,o=orchestra(length+(loop?0:.1),20261229+Object.keys(pieces).indexOf(name)),k=band(o),{R}=o;
  play(k);
  const wet=[o.hall(o.WL),o.hall(o.WR)],count=round((loop?body:length)*R),out=[new Float64Array(count),new Float64Array(count)];
  [[o.L,wet[0]],[o.Rt,wet[1]]].forEach(([dry,hall],c)=>{
    for(let i=0;i<min(o.N,round(length*R));i++){
      const v=(dry[i]+hall[i]*.9)*.55,fade=loop?1:min(1,(count-i)/(tail*.8*R));
      // What rings on after the last bar rings on under the first.
      out[c][loop?i%count:i]+=v*fade;
    }
  });
  const master=out.map(ch=>{const low=o.filter(ch,'low',125,.6);return ch.map((v,i)=>tanh((v-.4*low[i])*1.15)*.9)});
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ctl-games-')),pcm=path.join(temp,'a.f32'),bytes=Buffer.alloc(count*8);
  const ff=(...args)=>spawnSync('ffmpeg',['-hide_banner','-nostdin','-y',...args],{maxBuffer:1<<26});
  const write=gain=>{for(let i=0;i<count;i++)for(const c of [0,1])bytes.writeFloatLE(master[c][i]*gain,i*8+c*4);fs.writeFileSync(pcm,bytes)};
  try{
    write(1);
    // Softer on top than the opening film. The loops, which go on for longer, are softer still.
    const tone=loop?'bass=g=5:f=150,treble=g=-9:f=2900':'treble=g=-5.5:f=3400';
    const input=['-f','f32le','-ar',String(R),'-ac','2','-i',pcm],heard=ff(...input,'-af',tone+',ebur128','-f','null','-').stderr.toString(),lufs=Number(heard.match(/I:\s*(-?[\d.]+) LUFS/g).at(-1).match(/-?[\d.]+/)[0]);
    write(10**((level-lufs)/20));
    const target=file('assets','music-'+name+'.mp3'),made=ff('-v','error',...input,'-af',tone+',alimiter=limit=0.8:attack=1.5:release=50:level=false','-c:a','libmp3lame','-q:a','4',target);
    if(made.status)throw Error(made.stderr.toString());
    console.log(name,(count/R).toFixed(2)+' s',level+' LUFS',round(fs.statSync(target).size/1024)+' KB');
  }finally{fs.rmSync(temp,{recursive:true,force:true})}
}
const wanted=process.argv.slice(2);
for(const name of Object.keys(pieces))if(!wanted.length||wanted.some(w=>name.includes(w)))render(name);
