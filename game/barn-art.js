// Race day is run past a long barn in low sun. Everything slow to draw is made
// here, once, by the art workers: the racers up close, the animals their
// shadows turn into, the boards of the barn and the earth in front of it.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{hash,noise}=A;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,sqrt,acos,atan2}=Math;
const clamp=(n,a=0,b=1)=>max(a,min(b,n)),mix=(a,b,n)=>a+(b-a)*n;
const smooth=(a,b,v)=>{const n=clamp((v-a)/(b-a));return n*n*(3-2*n)};
const hex=s=>s.split(' ').map(v=>parseInt(v,16));
const rgb=h=>[h>>16&255,h>>8&255,h&255];
const grain=(x,y)=>{const v=(x*.06711056+y*.00583715)%1*52.9829189;return v-floor(v)};
function blank(w,h){const c=document.createElement('canvas');c.width=max(1,w);c.height=max(1,h);return c}
// Paint pixel by pixel. color(x,y) gives 0xrrggbb, or -1 for nothing.
function etch(w,h,color){
  const c=blank(w,h),g=c.getContext('2d');
  if(!g)return c;
  const img=g.createImageData(w,h),px=new Uint32Array(img.data.buffer);
  for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p++){const v=color(x,y);if(v>=0)px[p]=(0xff000000|(v&255)<<16|v&0xff00|v>>16)>>>0}
  g.putImageData(img,0,0);
  return c;
}
// Pick a tone from a short list of inks, dithered so few inks go a long way.
const ink=(list,v,x,y,d=.9)=>list[clamp(floor(v*list.length+(grain(x,y)-.5)*d),0,list.length-1)];

// ---- The light on a racetrack: the farm's hours, dry or wet. A Mud race is run
// in the rain, and the rain takes its colour from the hour it falls in.
const split=c=>[c>>16&255,c>>8&255,c&255],pack=q=>q.reduce((n,v)=>n<<8|round(clamp(v,0,255)),0);
const blend=(a,b,n)=>pack(split(a).map((v,i)=>mix(v,split(b)[i],n))),dye=(c,k)=>pack(split(c).map((v,i)=>v*k[i]));
const css=c=>'#'+c.toString(16).padStart(6,'0');
const noon={turn:-1.1,base:4.35,key:3.1,cast:1.5,lit:[1.05,1.03,.96],shade:[.7,.78,.96],ground:.3,sky:[0xd6f6fb,0x9fe0f0,0x6fc4e4],windows:0};
const times={
  dawn:{high:.42,slate:0x8c86aa,shadow:0x6a4a86,rim:0xffe6d2,glow:0xffc8b0,shine:.3,mote:['#ffe2d0','#fff6ea'],
    stops:[[0,0x7f86c4],[.3,0xb79ccc],[.58,0xf2b0b4],[.8,0xffd2ae],[1,0xffeccb]],cloud:[0xe79aa8,0xffc4ae,0xffe3c4,0xfff4de],fields:[0x9aa5a6,0x86a08c,0x6f9474]},
  noon:{high:.8,slate:0x7a90a6,shadow:0x3c3a72,rim:0xfffce4,glow:0xfff2c0,shine:.2,mote:['#ffffff','#fff6c8'],
    stops:[[0,0x3f9fe0],[.5,0x7ccbf0],[1,0xd6f3f6]],cloud:[0xa9d3ea,0xd4ecf4,0xf3fbfb,0xffffff],fields:[0x9fd28a,0x7fc46a,0x5fae52]},
  gold:{high:.5,slate:0xb9926c,shadow:0x2c1636,rim:0xfff2b8,glow:0xffc860,shine:.3,mote:['#ffe9a0','#fff9dc'],
    stops:[[0,0x5f9fcb],[.45,0xb7cfc0],[.8,0xffe0a0],[1,0xffcf80]],cloud:[0xe0a070,0xffcb8c,0xffe9b8,0xfff8dc],fields:[0xc9b46a,0xa8ac58,0x7d9a4c]},
  dusk:{high:.3,slate:0x5c4470,shadow:0x2a1036,rim:0xffc27a,glow:0xff8a4a,shine:.34,mote:['#ffc890','#ffe6c0'],
    stops:[[0,0x2c2258],[.35,0x6e3a78],[.62,0xc7566a],[.82,0xf58a54],[1,0xffc872]],cloud:[0x6b2f5e,0xb84a62,0xf07f58,0xffc07a],fields:[0x7c4a62,0x5c3c56,0x40304a]},
  night:{high:.7,slate:0x1c2650,shadow:0x120a30,rim:0xffdc96,glow:0x7f9aff,shine:.14,mote:['#ffe27a','#fff8c0'],
    stops:[[0,0x0b1030],[.55,0x1a2458],[1,0x3a4486]],cloud:[0x161d48,0x1f2958,0x2c3870,0x42508e],fields:[0x28356a,0x1f2b58,0x182246]}
};
const soil=hex('74402f 935433 b26c38 cd8742 e2a552 f2c26c fcdc92 fff0bb'),bog=hex('43262c 5c3530 784735 935c3d ac7549 c69360 dcb584 f3dcb2');
const smoke=[0x8a5238,0xb57443,0xd99a55,0xf3c274,0xffe3a3,0xfff3cc],blades=[0x4d7a2f,0x74983a,0xa9b84c,0xdcdc74];
const scenes={},skies={},lights={};
for(const [name,t] of Object.entries(times)){
  const dry=C.daylight.hours[name]||noon,dark=!!dry.dark;
  for(const wet of [false,true]){
    const mood=name+(wet?'-wet':''),cool=k=>{const l=k[0]*.32+k[1]*.56+k[2]*.12;return k.map((v,i)=>mix(v,l*[.86,.96,1.12][i],.5)*(dark?1:.93))};
    const m=scenes[mood]=wet?{...dry,high:.9,key:dry.key*.74,cast:dry.cast*.5,lit:cool(dry.lit),shade:cool(dry.shade).map(v=>mix(v,1,.08)),windows:max(.7,dry.windows),wet:1,mist:0}:{...dry,high:t.high,mist:0};
    const grey=c=>wet?blend(c,t.slate,.54):c;
    skies[mood]={dark,stops:t.stops.map(([v,c])=>[v,grey(c)]),cloud:t.cloud.map((c,i)=>wet?dye(blend(c,t.slate,.64),[.8+i*.09,.8+i*.09,.84+i*.09]):c),fields:t.fields.map(c=>wet?blend(c,t.slate,.4):c)};
    const at=(c,n,k=1)=>dye(c,m.shade.map((v,i)=>mix(v,m.lit[i],n)*k));
    lights[mood]={
      shade:name==='gold'&&!wet?[.92,.74,.78]:m.shade.map(v=>mix(v,1,dark?.34:.2)),
      light:name==='gold'&&!wet?[1.12,1.03,.84]:m.lit.map(v=>(dark?mix(v,1,.4)*1.16:v*1.05)),
      rim:wet?blend(t.rim,0xe6f2ff,dark?.25:.5):t.rim,shadow:css(wet?blend(t.shadow,t.slate,.3):t.shadow),depth:name==='dawn'||wet?.82:.88,
      earth:(wet?bog:soil).map((c,i)=>name==='gold'&&!wet?c:at(c,i/7,dark?1.12:1)),
      dust:smoke.map((c,i)=>name==='gold'?c:at(c,i/5,dark?1.3:1)),
      grass:blades.map((c,i)=>css(at(c,.25+i*.2))),
      sky:wet?[...skies[mood].stops,[1,m.sky[0]]].map(([,c])=>c):null,mote:t.mote,glow:t.glow,shine:t.shine*(wet?.45:1),dark,wet,hour:name,
      drop:css(blend(t.stops[t.stops.length-1][1],0xffffff,dark?.35:.6)),splash:[css(blend(m.sky[1],0xffffff,.45)),css(blend(m.sky[0],0xffffff,.6)),css(m.sky[1])]
    };
  }
}
const lightFor=(ground,day)=>(day>=8?'night':C.daylight.clock[max(1,day)]||'noon')+(ground==='Mud'?'-wet':'');
const moodOf=m=>lights[m]?m:(m===true?'night':'gold');

// ---- The racers, sculpted at the size they are shown.
const gaits={
  dash:{bob:6,lean:.29,lift:12,air:6,reach:19,wing:.42,beat:.34,thrust:4,duck:2.4,soar:.14,open:.66},
  forage:{bob:4,lean:.42,lift:9,air:2,reach:15,wing:.12,beat:.16,thrust:5,duck:8.5},
  flair:{bob:7,lean:-.05,lift:14,air:5,reach:15,wing:.7,beat:.2,thrust:1,duck:0,soar:.88,open:.92},
  boost:{bob:6,lean:.4,lift:13,air:13,reach:20,wing:.7,beat:.5,thrust:7,duck:2.4,soar:.5,open:1.02,gape:5},
  awe:{bob:4,lean:-.04,lift:11,air:3,reach:15,wing:.5,beat:.4,thrust:0,duck:0,awe:1,gape:4,look:.2},
  tired:{bob:2,lean:.16,lift:6,air:0,reach:11,wing:-.1,beat:.2,thrust:2,duck:7,gape:4}
};
const joy={rise:7,feet:3,pitch:-.08,spread:1.2,bank:.06,dip:-.16,look:0,tilt:.06,tuck:0,gape:3,soar:.72,reach:.62};
const poses={
  idle:f=>({action:'idle',frame:f,yaw:.98}),
  // Down on the line, waiting for the off.
  ready:f=>({action:'leap',frame:2,yaw:1.08,accent:{rise:-1+.7*sin(f*PI/4),pitch:.1,nod:0,spread:.06*sin(f*PI/2),tilt:0}}),
  leap:f=>({action:'leap',frame:3+f*2,yaw:1.12}),
  strut:f=>{const a=f*PI/4,up=max(0,sin(a));return {action:'emote',frame:4,expression:'happy',yaw:.42+.14*sin(a),
    motion:{...joy,rise:3+7*up,feet:5*up,bank:.1*sin(a),tilt:.08*sin(a),soar:.58+.3*up,gape:1+4*up}}},
  hop:f=>{const a=f*PI/4,up=max(0,sin(a));return {action:'emote',frame:3,expression:'happy',yaw:.95,
    motion:{...joy,rise:2+8*up,feet:7*up,soar:undefined,spread:.5+.8*up,gape:4*up,tilt:.05*sin(a)}}},
  slump:f=>({action:'walk',frame:f*1.25,expression:'sad',yaw:1.75,accent:{rise:-2,pitch:.05,nod:.42,spread:0,tilt:0}}),
  sit:f=>({action:'idle',frame:f,expression:'sad',yaw:.9,accent:{rise:-5,pitch:.06,nod:.3,spread:0,tilt:.04}})
};
for(const [name,gait] of Object.entries(gaits))poses[name]=f=>({action:'run',frames:8,frame:f,gait,yaw:1.12,
  wind:{phase:f*PI/2,power:1.2},expression:name==='awe'?'surprised':undefined});
const frames={leap:8};
const pivot=.84,span=140;
// Tint the shadows and lights apart, then catch the edges that face the sun.
function racer(b,pose,frame,n,mood='gold',turn=0){
  const opt={span,pivot,elevation:.08,shadow:false,dither:.6,fluff:n>300?.5:0,...poses[pose](frame),resolution:n};
  opt.yaw+=turn;
  const it=C.sdf.bake(C.sculpt(b,opt),opt);
  let step;while(!(step=it.next()).done);
  const {raw,z}=step.value,{shade,light,rim,wet}=lights[moodOf(mood)],lit=rgb(rim),reach=max(2,round(n/84));
  const c=blank(n,n),g=c.getContext('2d');
  if(!g)return c;
  const img=g.createImageData(n,n),out=new Uint32Array(img.data.buffer);
  const hops=Array.from({length:reach},(_,i)=>[round(-.85*(i+1)),round(-.5*(i+1))]);
  for(let y=0,p=0;y<n;y++)for(let x=0;x<n;x++,p++){
    const v=raw[p];if(!v)continue;
    let r=v&255,q=v>>>8&255,s=v>>>16&255;
    const l=clamp((r*.32+q*.56+s*.12)/255*1.12-.04),k=l*l*(3-2*l);
    r*=mix(shade[0],light[0],k);q*=mix(shade[1],light[1],k);s*=mix(shade[2],light[2],k);
    // Wet feathers are darker, and shine in short streaks that run down them.
    if(wet){
      const d=mix(.8,.97,k),streak=l>.56&&noise(x*1.6,y*.42,5,77)>.62?.5:0;
      r=mix(r*d,lit[0],streak);q=mix(q*d,lit[1],streak);s=mix(s*d,lit[2],streak);
    }
    let hit=0;
    for(let i=0;i<reach;i++){
      const X=x+hops[i][0],Y=y+hops[i][1];
      if(X<0||Y<0||!raw[Y*n+X]){hit=1-i/reach;break}
      const e=Y*n+X;
      if(z[p]>-900&&z[e]>-900&&z[p]-z[e]>13){hit=(1-i/reach)*.55;break}
    }
    if(hit){const a=.85*(hit>.62?1:hit>.3?.72:.34+.2*(grain(x,y)>.5));r=mix(r,lit[0],a);q=mix(q,lit[1],a);s=mix(s,lit[2],a)}
    out[p]=0xff000000|min(255,s)<<16|min(255,q)<<8|min(255,r);
  }
  g.putImageData(img,0,0);
  return c;
}

// ---- The shadows. Soft unions of tapered limbs, y up, with the feet near 0.
const limb=(...p)=>{const out=[];for(let i=0;i+5<p.length;i+=3)out.push(p.slice(i,i+6));return out};
function bend(a,b,c,r0,r1,n=7){const o=[];for(let i=0;i<=n;i++){const u=i/n,v=1-u;o.push(v*v*a[0]+2*v*u*b[0]+u*u*c[0],v*v*a[1]+2*v*u*b[1]+u*u*c[1],mix(r0,r1,u))}return limb(...o)}
const lobes=(list,r)=>list.flatMap(([x,y,a,h=8])=>limb(x,y,r,x+cos(a)*h,y+sin(a)*h,r*1.08));
// Rock a body about its hips and lift it off its feet.
const sway=(list,turn,up,x0=0,y0=55)=>{const c=cos(turn),s=sin(turn),t=(x,y)=>[x0+(x-x0)*c-(y-y0)*s,y0+(x-x0)*s+(y-y0)*c+up];
  return list.map(([a,b,r,d,e,q])=>[...t(a,b),r,...t(d,e),q])};
// A leg from its root to where the foot is, with the joint pushed `out`.
function leg([x,y],[fx,fy],long,low,out,r,toe){
  const dx=fx-x,dy=fy-y,far=min(hypot(dx,dy),long+low-.5),a=atan2(dy,dx),b=acos(clamp((long*long+far*far-low*low)/(2*long*far),-1,1))*out;
  const kx=x+cos(a+b)*long,ky=y+sin(a+b)*long,ex=x+cos(a)*far,ey=y+sin(a)*far;
  return [...limb(x,y,r[0],kx,ky,r[1],ex,ey,r[2]),...limb(ex,ey,r[2],ex+toe[0],ey+toe[1],r[3])];
}
// Where a foot is at a point in its stride: back along the ground, then up
// and round to the front.
function path(p,stance,front,back,high){
  p-=floor(p);
  if(p<stance)return [mix(front,back,p/stance),0,0];
  const t=(p-stance)/(1-stance),u=t*t*(3-2*t);
  return [mix(back,front,u),high*sin(PI*t)**1.1*(1-.25*t),sin(PI*t)];
}
function horse(t){
  const a=t*2*PI,rock=.075*sin(a+.5),up=3+5*sin(a-1.1),wave=q=>5*sin(a*1+q),nod=2.4*sin(a+1.4);
  const body=[...limb(-24,63,15.5,-4,60,13.4,16,62,14.4),...limb(24,64,13.2,25,58,12),
    ...bend([24,70],[33,84+nod*.4],[50,98+nod],12.5,6.2),...limb(50,98+nod,6.6,59,94+nod,5.8,71,85.5+nod,3.9,77,82+nod,3.5),...limb(55,91+nod,5.4,60,88+nod,4.2)];
  const trim=[...lobes([[54,103,1.5,6],[49,102,1.9,7.5],[43,97.5,2.15,8],[37.5,92,2.3,8],[32,86.5,2.4,8],[26.5,81,2.45,7]].map(([x,y,b,h],i)=>[x,y+nod*(1-i*.15),b+.12*sin(a+i),h]),2.9),
    ...bend([-37,74],[-56,90+wave(0)*.4],[-84,75+wave(-.8)],5,1.5),...bend([-38,72],[-60,81+wave(-.3)*.4],[-90,61+wave(-1.2)],5,1.3),...bend([-38,69],[-56,71],[-80,52+wave(-1.6)],4.4,1.1)];
  const turn=q=>sway(q,rock,up),at=(x,y)=>{const [[X,Y]]=turn([[x,y,0,x,y,0]]);return [X,Y]};
  // Hind feet land first, then the fore. All four gather under her in the air.
  const legs=[];
  for(const [p,far] of [[0,0],[.13,1]]){const [x,y,f]=path(t+p,.27,20,-34,27);legs.push(...leg(at(-30+far*3,60),[-24+x,y+3],28,33,-1,[10.5,4.8,2.4,2.9],[4-f*7,-1-f*3]))}
  for(const [p,far] of [[.46,0],[.6,1]]){const [x,y,f]=path(t+p,.25,44,-24,32);legs.push(...leg(at(25-far*3,56),[20+x,y+3],25,29,1,[7.4,4.4,2.3,2.8],[4.5-f*8,-1-f*3]))}
  return {k:5,parts:[...turn(body),...legs],sharp:turn(trim)};
}
function fox(t){
  const a=t*2*PI,up=1.2*sin(a*2),nod=2.5*sin(a*2+.6),tail=4*sin(a+.4);
  const body=[...limb(-28,48,11.6,-6,45,9.6,16,47,10.8),...bend([20,50],[34,53],[45,44+nod*.5],9.4,7.4),...limb(47,43+nod*.6,8.4,57,35+nod,4.8),...limb(56,36+nod,4.6,76,22.5+nod*1.2,1.8),
    ...bend([-36,52],[-56,64+tail*.4],[-74,66+tail],4.4,10.5,7),...limb(-74,66+tail,10.8,-91,63+tail*1.3,9,-104,56+tail*1.5,4,-112,50+tail*1.6,.6)];
  const legs=[];
  for(const [p,x0] of [[0,-30],[.5,-25]]){const [x,y,f]=path(t+p,.5,20,-20,13);legs.push(...leg([x0,45+up],[x0+x-2,y+2],21,25,-1,[8,3.6,2.1,2.3],[5-f*3,-.6-f*2]))}
  for(const [p,x0] of [[.5,17],[0,22]]){const [x,y,f]=path(t+p,.5,22,-18,14);legs.push(...leg([x0,43+up],[x0+x+2,y+2],20,23,1,[6,3.1,2.1,2.2],[5-f*4,-.6-f*2]))}
  return {k:4.2,parts:[...sway(body,.02*sin(a*2),up),...legs],
    sharp:sway([...limb(38,50+nod*.5,5.8,28,75+nod*.4,.5),...limb(48,49+nod*.5,5.4,45,77+nod*.4,.5),...limb(-108,53+tail*1.6,1.6,-117,51+tail*1.7,.5)],.02*sin(a*2),up)};
}
function peacock(t){
  const a=t*2*PI,up=1.6*abs(sin(a)),bob=2.6*sin(a*2);
  const parts=sway([...limb(-9,27,12,3,33,13,10,40,10),...bend([11,43],[25,54],[18+bob,72],7.6,4.1),...limb(18+bob,75,5.8,21+bob,75.5,4.6),...limb(23+bob,76.5,2.8,35+bob,73.5,.6)],0,up);
  for(const [p,x0] of [[0,-1],[.5,7]]){const [x,y,f]=path(t+p,.55,11,-9,11);parts.push(...leg([x0,21+up],[x0+x+2,y+1.6],10,12,1,[3.2,1.9,1.7,1.5],[7-f*5,-f*3]))}
  return {k:3.4,parts,sharp:sway([-1,0,1].flatMap(q=>[...limb(17+bob+q,79,.7,15+bob+q*5.5,90,.7),...limb(15+bob+q*5.5,90,1.9,15+bob+q*5.5,91.5,1.9)]),0,up)};
}
// Light passes between the quills, so the neck and head stand clear.
function fan(t){
  const sharp=[],hole=[];
  for(let i=0;i<=22;i++){
    const a=(mix(-.03,1.03,i/22)+.011*sin(t*2*PI+i*.9))*PI,R=[104,88,72][i%2?1:i%4?2:0]+1.6*sin(t*2*PI+i*1.7),c=cos(a),n=sin(a),x=c*R,y=30+n*R;
    sharp.push(...limb(c*10,30+n*10,1,c*(R-13),30+n*(R-13),1.1,x,y,i%2?6.4:7.4,c*(R+7),30+n*(R+7),2.2));hole.push([x,y,3.7,1.5]);
  }
  return {k:1,parts:[],sharp,hole};
}
// The wings the whistle gives them, beating from a shoulder at 0,0.
function wings(t){
  const beat=sin(t*2*PI),sharp=[],wing=(x,y,turn,long,fold)=>{for(let i=0;i<8;i++){const a=turn+i*fold,l=long*(1-i*.09),q=i*(fold>0?3.4:2);
    sharp.push(...bend([x-q*.7,y+3-q*.18],[x-q+cos(a)*l*.5-5,y+sin(a)*l*.62],[x-q+cos(a)*l,y+sin(a)*l],6.4,3.2))}};
  wing(0,0,1.86+.34*beat,84,.115+.03*beat);wing(18,1,1.3+.3*beat,60,-.02);
  return {k:1,parts:[],sharp};
}
// Friends along the near fence, seen only as shadows.
function folk(t){
  const i=round(t*8),glad=i&1,kind=i>>1,sharp=[-1,0,1].flatMap(j=>limb(5+j*4,38,2.5,5+j*4.5-1.5,38+6-abs(j)*1.5,2.9)).concat(limb(14,29,3.4,23,27+glad*3,.7));
  if(glad)for(const e of [-1,1])for(let j=0;j<4;j++)sharp.push(...limb(e*8,18-j*2,4,e*(24-j*2.4),40-j*7,2));
  else if(kind===1)for(let j=0;j<6;j++)sharp.push(...limb(-24-j*3,60-j*.6,5.4-j*.95,-26-j*3,60-j*.6,5-j*.95));
  if(!glad&&kind===1)sharp.push(...limb(-20,8,1.1,-24,62,1.1));
  if(kind===2)sharp.push(...limb(-6,37,8,4,42,7),...limb(-14,37,2,18,38,2));
  return {k:3,parts:[...limb(-7,8,14,6,10,14),...limb(4,20,10,7,29,9.6)],sharp};
}
const cast={horse,fox,peacock,fan,wings,folk};
// Every silhouette sits in the same box, so any of them can swap places.
const box={left:128,right:112,top:146,foot:12};
function capsule(x,y,[ax,ay,ar,bx,by,br]){
  const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1,u=clamp(((x-ax)*dx+(y-ay)*dy)/l);
  return hypot(x-ax-dx*u,y-ay-dy*u)-mix(ar,br,u);
}
// Wings are drawn from the shoulder, which stands this far above the feet.
const lift=34;
const steps={horse:12,fox:12,peacock:10,fan:8,wings:8,folk:8};
function shade(kind,frame,k){
  const drop=kind==='wings'?-lift:0,s=cast[kind](frame/steps[kind]),w=ceil((box.left+box.right)*k),h=ceil((box.top+box.foot)*k),d=new Float32Array(w*h).fill(99);
  const lay=(p,run,soft)=>{
    const m=max(p[2],p[5],0)+soft+1/k;
    const x0=max(0,floor((min(p[0],p[3])-m+box.left)*k)),x1=min(w,ceil((max(p[0],p[3])+m+box.left)*k));
    const y0=max(0,floor((box.top-max(p[1],p[4])+drop-m)*k)),y1=min(h,ceil((box.top-min(p[1],p[4])+drop+m)*k));
    for(let y=y0;y<y1;y++)for(let x=x0,i=y*w+x0;x<x1;x++,i++)d[i]=run(d[i],capsule((x+.5)/k-box.left,box.top+drop-(y+.5)/k,p));
  };
  for(const p of s.parts)lay(p,(a,e)=>{const q=clamp(.5+.5*(a-e)/s.k);return mix(a,e,q)-s.k*q*(1-q)},s.k);
  for(const p of s.sharp)lay(p,min,0);
  for(const [a,b,r,q] of s.hole||[])lay([a,b,r,a,b,r],(v,e)=>e<0&&e+r>q?max(v,-e):v,0);
  const c=blank(w,h),g=c.getContext('2d');
  if(!g)return c;
  const img=g.createImageData(w,h);
  for(let i=0;i<d.length;i++)img.data[i*4+3]=255*clamp(.5-d[i]*k);
  g.putImageData(img,0,0);
  return c;
}

// The ground is a strip for each row, so nearer rows can slide past faster. A
// row is drawn as wide as it is near, so a paving joint stays in one piece.
const WALL=.48,speedAt=(j,u)=>mix(WALL,1.02,min(1.35,j/(118*u)));
const earthLong=u=>round(1200*u);
const lanes=[[36,2],[118,3.6]];
const grounds=[
  // Fine rose cinder, rolled flat, with a gold line beside each white one.
  (v,w,j)=>({v:.5+(v-.5)*.55-.02,line:lanes.some(([c,k])=>abs(j-c)<k)?.94:lanes.some(([c,k])=>abs(j-c-k*2.6)<k*.7)?.72:0,ink:[1.02,.8,.92]}),
  (v,w,j,X)=>({v,line:lanes.some(([c,k])=>abs(j-c)<k)&&w(X,9,j,4,8)>.22?.9:0}),
  // Flagstones, worn round at the edges.
  (v,w,j,X)=>{
    const Z=1+j*.0068,row=floor(sqrt(j+9)*1.5),t=(sqrt(j+9)*1.5)%1,s=mod(X/60+(row%2)*.5,20),n=floor(s),q=s%1,joint=q<.035||q>.985||t<.09*Z;
    return {v:joint?v-.3:v*.62+.2+(hash(n,row,12)-.5)*.2+(t<.2?.09:0)+(q<.07?.07:0),line:lanes.some(([c,k])=>abs(j-c)<k)&&w(X,9,j,4,8)>.3?.93:0,ink:[.96,.94,1]};
  },
  // A yard that is mostly trodden earth, with the grass still in the middle.
  (v,w,j,X)=>{
    const turf=w(X,3.2,j*1.6,8,41)*.6+w(X,1.4,j*2.4,4,42)*.4-.0075*abs(j-74)-(j<10?-.12:0);
    return {v,line:0,turf:turf>.36?clamp((turf-.36)*3.4+hash(floor(X/2),j,9)*.42):0};
  }
];
const mod=(a,n)=>(a%n+n)%n;
function earth(H,W,u,mood,tier=1){
  const {earth,sky,wet,grass}=lights[moodOf(mood)],long=1200,P=earthLong(u),turfs=grass.map(c=>parseInt(c.slice(1),16)),lay=grounds[clamp(tier|0,0,grounds.length-1)];
  // Stretch the grain sideways, and fade the end of the strip into its start.
  const wrap=(X,far,y,s,k)=>{const a=noise(X/far,y,s,k),q=smooth(long-150,long,X);return q?mix(a,noise((X-long)/far,y,s,k),q):a};
  const c=blank(P*2+W,H),g=c.getContext('2d');
  if(!g)return c;
  const img=g.createImageData(c.width,H),px=new Uint32Array(img.data.buffer);
  for(let y=0;y<H;y++){
    const j=y/u,Z=9000/(j+34),near=speedAt(y,u),period=round(P*near),from=y*c.width;
    for(let x=0;x<period;x++){
      const X=x/period*long;
      let v=.55+(wrap(X,5,Z*2.2,3,2)-.5)*.34+(wrap(X,3,Z*1.1,8,6)-.5)*.3+(hash(floor(X/5),y,3)-.5)*.1;
      v+=.1*smooth(0,60,j)-.24*smooth(18,0,j)-.16*smooth(90,154,j);
      const k=lay(v,wrap,j,X);
      let color;
      v=k.line||k.v;
      // Standing water holds a strip of sky.
      const pool=wet&&!k.line&&j>10?wrap(X,15,Z*1.9,5,33)-.04*abs(sin(j*.5)):0;
      if(pool>.66)color=ink(sky,.25+(j/154)*.5+(wrap(X,16,y,2,7)-.5)*.7,x,y);
      else{
        if(pool>.62)v-=.2*(pool>.64?2:1);
        color=ink(earth,v,x,y);
        if(k.turf)color=ink(turfs,k.turf,x,y);
        else if(k.ink&&!k.line)color=dye(color,k.ink);
      }
      px[from+x]=(0xff000000|(color&255)<<16|color&0xff00|color>>16)>>>0;
    }
    // Lay it out again and again, so a row never has to be drawn in two pieces.
    for(let x=period;x<c.width;x++)px[from+x]=px[from+x-period];
  }
  g.putImageData(img,0,0);
  return c;
}
// Whatever stands on the track, seen from beside it. The foot is at 48,70.
const prop=(key,yaw,mood,size,scale)=>{
  const m=moodOf(mood);
  return C.daylight.within(scenes[m]||scenes.gold,()=>C.trackArt.obstacle(key,yaw,lights[m].dark,size,{scale,elevation:.2}).draw());
};
const paints={racer,shade,earth,prop};
C.barnArt={lights,lightFor,moodOf,scenes,skies,paints,speedAt,WALL,poses:Object.keys(poses),frames:pose=>frames[pose]||8,racer,pivot,span,steps,box,shade,earth,earthLong,etch,
  draw:([kind,...args])=>paints[kind](...args),grain,hash,noise,clamp,mix,smooth,blank};
})();
