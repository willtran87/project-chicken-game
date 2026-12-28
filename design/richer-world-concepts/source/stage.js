// A race seen from beside the track, in four leagues. The Big Shadows stay:
// every league has something behind the track for them to fall on.
(() => {
'use strict';
const {C,A,B,P,L,hours,sunAt,capture,relight,rain,surface,clamp,mix,smooth,grain,hash,noise,number}=RW;
const {sin,cos,PI,abs,floor,min,max,round}=Math;
const W=640,H=400,BASE=262,EL=.14;
const pack=(r,g,b)=>round(clamp(r,0,255))<<16|round(clamp(g,0,255))<<8|round(clamp(b,0,255));
const css=h=>'#'+h.toString(16).padStart(6,'0');
// ---- Skies. No mountains: far fields, hedges and roofs only.
const skies={
  dawn:{stops:[[0,0x7f86c4],[.3,0xb79ccc],[.58,0xf2b0b4],[.8,0xffd2ae],[1,0xffeccb]],cloud:[0xe79aa8,0xffc4ae,0xffe3c4,0xfff4de]},
  noon:{stops:[[0,0x3f9fe0],[.5,0x7ccbf0],[1,0xd6f3f6]],cloud:[0xa9d3ea,0xd4ecf4,0xf3fbfb,0xffffff]},
  gold:{stops:[[0,0x5f9fcb],[.45,0xb7cfc0],[.8,0xffe0a0],[1,0xffcf80]],cloud:[0xe0a070,0xffcb8c,0xffe9b8,0xfff8dc]},
  dusk:{stops:[[0,0x2c2258],[.35,0x6e3a78],[.62,0xc7566a],[.82,0xf58a54],[1,0xffc872]],cloud:[0x6b2f5e,0xb84a62,0xf07f58,0xffc07a]},
  night:{stops:[[0,0x0b1030],[.55,0x1a2458],[1,0x3a4486]],cloud:[0x161d48,0x1f2958,0x2c3870,0x42508e]},
  rain:{stops:[[0,0x5d7088],[.5,0x8497aa],[1,0xc3ced2]],cloud:[0x56677e,0x6f8197,0x8c9db0,0xaab8c5]},
  rainNight:{stops:[[0,0x0a0f2a],[.6,0x18224c],[1,0x34406e]],cloud:[0x10173a,0x18214a,0x222d5c,0x324072]}
};
function sky(g,name,w=W,h=BASE+6,{sun=true,moon=[500,58]}={}){
  const s=skies[name],dark=/ight/.test(name),r=A.makeRng(41);
  g.drawImage(L.gradient(w,h,s.stops),0,0);
  if(dark&&name==='night')for(let i=0;i<w*h/900;i++){const x=floor(r()*w),y=floor(r()*r()*h);g.fillStyle=['#ffffff','#b9c8ff','#ffe9b0'][i%3];g.globalAlpha=.35+.65*r();g.fillRect(x,y,1,1);if(i%17===0){g.globalAlpha=.5;g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3)}}
  g.globalAlpha=1;
  if(name==='night'){const [x,y]=moon;L.glow(g,x,y,90,0xbfd0ff,.5);for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++)if(i*i+j*j<220&&(i-6)**2+(j+4)**2>150){g.fillStyle=(i+j)%5?'#fff6d6':'#ffe9b4';g.fillRect(x+i,y+j,1,1)}}
  const n=/rain/.test(name)?13:name==='night'?4:6;
  for(let i=0;i<n;i++)L.cumulus(g,(i+.3+r()*.5)*w/n,/rain/.test(name)?14+r()*58:h*(.2+.42*r()),.55+r()*(/rain/.test(name)?1:.7),s.cloud.map(css),300+i);
  if(sun&&(name==='dawn'||name==='dusk'||name==='gold'))L.glow(g,40,h-40,260,name==='dusk'?0xff9a50:0xffd9a0,.75);
}
const fields={dawn:[0x9aa5a6,0x86a08c,0x6f9474],noon:[0x9fd28a,0x7fc46a,0x5fae52],gold:[0xc9b46a,0xa8ac58,0x7d9a4c],dusk:[0x7c4a62,0x5c3c56,0x40304a],night:[0x28356a,0x1f2b58,0x182246],rain:[0x8fa49a,0x7a9484,0x64826e],rainNight:[0x222c56,0x1a2348,0x141b3a]};
// Rows of crops and hedges far behind.
function farmland(g,name,y0,w=W){
  fields[name].forEach((c,i)=>{
    const [r,q,b]=number(c);
    for(let x=0;x<w;x++){
      const y=round(y0-34+i*13-7*noise(x+i*300,0,90,i)-3*noise(x,9,14,i));
      g.fillStyle=css(c);g.fillRect(x,y,1,BASE-y+8);
      if(noise(x*1.2,i*9,9,20+i)>.54){g.fillStyle=css(pack(r*.8,q*.84,b*.84));const t=round(3+7*noise(x,i,7,30+i));g.fillRect(x,y-t,1,t+2)}
    }
    for(let x=0;x<w;x+=7)for(let j=0;j<4;j++){g.fillStyle=css(pack(r*1.1,q*1.08,b));g.fillRect(x+(j%2)*3,round(y0-24+i*13+j*3),4,1)}
  });
}
// ---- Parts.
const pose=n=>({action:['idle','emote','talk','idle','quest-give'][n%5],frame:n%8,frames:8});
const fan=(n,over={})=>({owner:n%8,scarf:(n*3+1)%8,sex:n%2?'H':'R',tail:n%3,comb:n%3,color:[0,3,2,1,3,0,1,2][n%8],...over});
const seat=(at,x,foot,h,k,n,turn=0)=>at(x,foot,0,1,h).sub(0,0,0,turn,k).chicken(fan(n),pose(n));
function planks(at,x0,x1,h,mats,{foot=BASE,z=0,wide=13,uneven=0,seed=1}={}){
  for(let x=x0,i=0;x<x1;x+=wide,i++){
    const t=h-uneven*hash(i,seed,3);
    at(x+wide/2,foot).box(mats[floor(hash(i,seed,5)*mats.length)],0,t/2,z,wide-.9,t,4,.8,uneven?(hash(i,seed,7)-.5)*.03:0,0,0,(hash(i,seed,9)-.5)*1.1);
  }
}
// Cloth hung from a rope. `dye(i,j)` picks the material of each patch.
function cloth(s,w,h,dye,{cell=6,fold=2.6,seed=1}={}){
  const n=round(w/cell),m=round(h/cell);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const x=(i+.5)*cell-w/2,sway=fold*sin(i*.62+seed)+fold*.5*sin(i*.27+j*.12+seed*2),turn=.42*cos(i*.62+seed);
    s.box(dye(i,j),x,-(j+.5)*cell,sway,cell+.7,cell+.6,2.4,.4,0,0,turn,.5);
  }
  for(let x=-w/2+4;x<w/2;x+=22)s.box(P.wood,x,1.5,2.5,2,6,3,.4);
}
// A pieced quilt: blocks of eight by eight, each with a pattern of its own.
const dyes=[[P.wine,P.cream,P.amber],[P.teal,P.white,P.hay],[P.violet,P.cream,P.pink],[P.moss,P.wheat,P.tile],[P.slate,P.white,P.amber],[P.pumpkin,P.cream,P.teal]];
function pieced(i,j,seed=0,plain=dyes){
  const N=8,bi=floor(i/N),bj=floor(j/N),u=i%N,v=j%N,[a,b,c]=plain[floor(hash(bi,bj,seed+2)*plain.length)],k=floor(hash(bi,bj,seed+8)*4),x=min(u,N-1-u),y=min(v,N-1-v);
  if(u===0||v===0)return P.cream;
  return k===0?(x+y<4?a:x+y<6?b:c):k===1?((u+v)%4<2?a:b):k===2?(x<2||y<2?a:x<3||y<3?b:c):(x===y||x+y===3?c:(x>y?a:b));
}
const rope=(at,x0,h0,x1,h1,sag,{lit=0,flag,foot=BASE,z=16,step=22,k=1,inks}={})=>{
  const n=max(2,round(abs(x1-x0)/step)),y=t=>mix(h0,h1,t)-sin(t*PI)*sag,s=at(0,foot);
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n,X=mix(x0,x1,(a+b)/2),Y=y((a+b)/2);
    s.beam(P.oak,[mix(x0,x1,a),y(a),z],[mix(x0,x1,b),y(b),z],1.1);
    if(lit){
      const m=inks?inks[i%inks.length]:i%2?P.amber:P.tile;
      s.drum(P.oak,X,Y-1.6*k,z,2.6*k,2*k);s.ball(m,X,Y-6*k,z,3.9*k,4.7*k,3.9*k,3.6);s.ball(P.cream,X,Y-6*k,z+2.6*k,2.4*k,3*k,1.6*k,6);
    }else if(flag)for(let q=0;q<5;q++)s.box([P.wine,P.amber,P.teal,P.white][i%4],X,Y-1.7*q-1,z,(5-q)*2.3,1.9,1,.2,0,0,0,1);
  }
};
// ---- The four leagues.
const venues={
  // A neighbour's yard: an old fence, washing on the line and a few friends.
  backyard(at,{quilt,lit}={}){
    C.farmArt.barn(at(548,BASE-22,-.62,1.95));
    A.tree(at(70,BASE-20,0,3.3),4);A.tree(at(330,BASE-24,0,2.5),8,true);A.tree(at(402,BASE-26,0,2.8),5);
    for(const [x,n] of [[40,1],[252,2],[292,7],[575,4],[612,9]])seat(at,x,BASE-5,64,.62,n,(n%3-1)*.35);
    planks(at,-6,650,100,[P.wood,P.wood,P.oak,P.wheat],{wide:15,uneven:20});
    for(const y of [30,78])at(320,BASE).box(P.oak,0,y,3,660,6,3,.6);
    // Washing line, and the sheet that catches the shadows.
    for(const x of [128,486]){at(x,BASE).drum(P.oak,0,92,20,184,3.2);at(x,BASE).box(P.wood,0,178,20,26,4,4)}
    at(0,BASE).beam(P.cream,[128,178,20],[486,178,20],1);
    cloth(at(362,BASE,0,1,176).sub(0,0,20),216,quilt?132:122,quilt?(i,j)=>pieced(floor(i*1),j,3):()=>P.white,{cell:quilt?5:6});
    if(!quilt){cloth(at(196,BASE,0,1,176).sub(0,0,20),90,84,(i,j)=>floor(i/2)%2?P.teal:P.cream,{seed:4});cloth(at(455,BASE,0,1,176).sub(0,0,20),24,30,()=>P.wine,{cell:4,fold:1.2})}
    A.barrel(at(526,BASE+3,0,1.7));A.hay(at(84,BASE+3,.3,1.9));
    if(lit)rope(at,128,186,486,186,20,{lit,z:26,step:60,k:1.5});
  },
  // A street of stalls with shuttered fronts and faces at the windows.
  market(at,{quilt,lit}={}){
    const fronts=[[P.teal,P.white],[P.hay,P.wine],[P.tile,P.cream],[P.slate,P.amber]];
    for(let k=0;k<4;k++){
      const x=80+k*160,[m,trim]=fronts[k],s=at(x,BASE);
      s.box(P.oak,0,104,-14,161,208,20);planks(at,x-79,x+79,206,[m],{wide:13,seed:k});
      for(const e of [-1,1])s.box(trim,e*77,104,3,6,208,5);
      s.box(P.cream,0,209,2,164,8,12);
      // An upstairs window with the shopkeepers in it.
      s.box(P.cream,0,176,4,70,40,4);s.box(P.night,0,176,6,62,33,3);
      for(let j=0;j<2;j++)seat(at,x-16+j*32,BASE,158,.56,k*5+j,(j?-.3:.3));
      s.box(P.white,0,157,15,78,5,12);
      // The awning, with scalloped stripes.
      for(let j=0;j<12;j++){const q=j%2?P.white:[P.wine,P.teal,P.pumpkin,P.violet][k];s.box(q,-66+j*12,134,16,12,3,34,.6,0,.5);s.ball(q,-66+j*12,124.5,31,6,5.5,2.6)}
    }
    for(const [x,m] of [[36,P.pumpkin],[196,P.moss],[442,P.wine],[610,P.hay]]){const s=at(x,BASE+2);s.box(P.wood,0,10,14,50,20,20,1);for(let i=0;i<9;i++)s.ball(m,-18+(i%5)*9,22+floor(i/5)*6,12+floor(i/5)*3,5.4)}
    if(quilt)for(const [x,q] of [[80,11],[240,12],[400,13],[560,14]])cloth(at(x,BASE,0,1,116).sub(0,0,7),128,96,(i,j)=>pieced(i,j,q),{cell:4,fold:.8});
    if(lit)for(let k=0;k<4;k++)rope(at,k*160,216,k*160+160,216,16,{lit,z:36,step:27,k:1.25});
  },
  // The county's long barn, with two galleries full of birds.
  county(at,{quilt,lit}={}){
    planks(at,-4,648,250,[P.tile,P.tile,P.wine],{wide:12});
    at(320,BASE).box(P.white,0,4,4,660,8,5);
    for(const x of [170,490]){
      const s=at(x,BASE);
      if(quilt)continue;
      for(const e of [-1,1]){s.box(P.white,e*46,62,5,7,124,4);s.beam(P.white,[e*3,4,6],[e*43,60,6],7,3);s.beam(P.white,[e*43,64,6],[e*3,120,6],7,3)}
      s.box(P.white,0,122,5,99,7,4);s.box(P.white,0,62,5,99,6,4);s.box(P.white,0,62,5,6,124,4);
    }
    for(const [h,k] of [[150,.5],[206,.48]]){
      const s=at(320,BASE);
      s.box(P.night,0,h+24,2,660,42,3);
      s.box(P.cream,0,h-2,22,660,6,44);
      for(let i=0;i<20;i++)seat(at,18+i*32+(h>160?9:0),BASE+2,h+1,k,i*3+(h>160?1:0),((i%5)-2)*.12);
      for(let x=0;x<660;x+=16)s.box(P.white,x-320,h+8,43,3,18,3,.5);
      s.box(P.white,0,h+18,43,660,4,5);
      for(let x=0;x<=660;x+=110)s.box(P.white,x-320,h+24,40,6,52,6);
    }
    for(let k=0;k<4;k++)rope(at,k*160,150,k*160+160,150,12,{lit,flag:!lit,z:50,step:lit?32:15,k:1.1});
    if(quilt)for(const [x,q] of [[112,21],[320,22],[528,23]])cloth(at(x,BASE,0,1,136).sub(0,0,8),190,122,(i,j)=>pieced(i,j,q),{cell:5,fold:1.6,seed:q});
  },
  // The Crown: a stadium at night, tier over tier, under its own lights.
  crown(at,{quilt,lanterns}={}){
    const s=at(320,BASE);
    s.box(P.night,0,60,0,664,120,6);
    for(let i=0;i<9;i++){
      const x=-320+i*80;
      s.box(P.violet,x+40,58,4,70,104,4,1);s.box(P.night,x+40,58,6,58,92,2,1);s.box(P.violet,x+40,58,7,54,88,2,1);
      s.box(P.amber,x,60,8,7,122,7,1);s.ball(P.amber,x,126,9,6.4,6.4,6.4,1);
      s.box(P.amber,x+40,109,6,70,3,4);
    }
    s.box(P.amber,0,3,8,664,6,6);s.box(P.amber,0,120,7,664,6,9);
    // Four tiers of seats, each set back and higher than the last.
    for(let t=0;t<3;t++){
      const foot=BASE-3-t*4,h=122+t*25,n=25+t;
      at(320,foot).box(t%2?P.wine:P.violet,0,h+4,0,680,16,8,1);at(320,foot).box(P.amber,0,h+12,4,680,2.4,4);
      for(let i=0;i<n;i++)seat(at,(i+.5+(t%2)*.35)*640/n,foot-1,h+9,.43,i*7+t*5,((i*3+t)%5-2)*.14);
      for(let i=0;i<10;i++)at(32+i*64,foot).ball(P.amber,0,h+3,6,2,2,1.8,3.4);
    }
    // Light towers, each a frame of lamps.
    for(const x of [44,596]){
      const g=at(x,BASE-18);
      g.beam(P.slate,[-9,120,0],[-4,250,0],4);g.beam(P.slate,[9,120,0],[4,250,0],4);
      for(let i=0;i<4;i++)g.beam(P.slate,[-9+i*.8,130+i*26,0],[9-i*.8,156+i*26,0],2);
      g.box(P.night,0,214,6,58,30,8,2);
      for(let i=0;i<4;i++)for(let j=0;j<2;j++)g.ball(P.cream,-21+i*14,207+j*14,12,5,5,4,6);
    }
    // The crown itself, over the winner's gate.
    const c=at(320,BASE,0,1.05,126);
    for(let i=0;i<5;i++){const x=(i-2)*15,h=[22,15,28,15,22][i];c.drum(P.amber,x,h/2+2,18,h,9,1.2,.6);c.ball([P.wine,P.teal,P.pink,P.teal,P.wine][i],x,h+3,20,4.4,4.4,4.4,2)}
    c.box(P.amber,0,0,18,82,11,12,2);for(let i=0;i<7;i++)c.ball(i%2?P.teal:P.wine,-33+i*11,0,25,3,3,2,2);
    if(quilt)for(const [x,q] of [[120,31],[320,32],[520,33]])cloth(at(x,BASE,0,1,116).sub(0,0,12),184,106,(i,j)=>pieced(i,j,q,[[P.violet,P.amber,P.cream],[P.wine,P.amber,P.white],[P.teal,P.cream,P.amber],[P.night,P.amber,P.violet]]),{cell:5,fold:1.6,seed:q});
    if(lanterns)for(let k=0;k<5;k++)rope(at,-20+k*136,232-(k%2)*10,-20+(k+1)*136,232-((k+1)%2)*10,34,{lit:1,z:60,step:23,k:1.3});
    else for(let k=0;k<4;k++)rope(at,k*160,252,k*160+160,252,20,{flag:1,z:30,step:16});
  }
};
// ---- Racers and their ground, in the light of the hour.
const birds={mabel:{color:0,owner:0,sex:'H',comb:1,tail:1},admiral:{color:3,owner:1,sex:'R',comb:2,tail:1},rumba:{color:1,owner:4,sex:'R',comb:2,tail:2},barnaby:{color:2,owner:0,sex:'H',comb:1,tail:0}};
function mood(name){
  const key='rw-'+name;
  if(B.lights[key])return key;
  const m=hours[name],soft=m.dark?.5:.3,tone=(c,t)=>{const q=number(c);return pack(...q.map((v,i)=>v*t[i]))},wet=/rain/.test(name);
  const lit=m.lit.map(v=>mix(v,m.dark?1:v,.34)),shade=m.shade.map(v=>mix(v,1,soft*.5));
  B.lights[key]={...B.lights.sun,shade,light:lit.map(v=>v*(m.dark?1.16:1.04)),rim:{dawn:0xffe6d2,noon:0xfffce4,gold:0xfff2b8,dusk:0xffc27a,night:0xffdc96,rain:0xeaf4ff,rainNight:0xffd28a}[name],
    earth:B.lights.sun.earth.map((c,i)=>tone(wet?B.lights.wet.earth[i]:c,m.dark?[.52,.48,.72]:m.shade.map((v,j)=>mix(v,m.lit[j],i/7)))),
    sky:[m.sky[2],m.sky[2],m.sky[1],m.sky[1],m.sky[0],m.sky[0]]};
  return key;
}
function ground(name){
  const key=mood(name);
  if(!/rain/.test(name))return B.earth(H-BASE,W,.9,key);
  const kept=B.lights.wet;B.lights.wet=B.lights[key];
  try{return B.earth(H-BASE,W,.9,'wet')}finally{B.lights.wet=kept}
}
function blackout(cv,color){const g=surface(cv.width,cv.height);g.drawImage(cv,0,0);g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,cv.width,cv.height);return g.canvas}
const kept=new Map();
// One still. `cast` lists the animals on the wall, `run` the birds on the track.
function race(name,league,{parts={},cast=[],run=[],shift=0,extra={},depth=.8,front,sky:look={},hud=['Mabel',1,0,'Admiral'],over}={}){
  const model=A.world(W,H,{scale:1,elevation:EL});
  venues[league](model.at,parts);
  const G=capture(model,{width:W,height:H,elevation:EL}),high={dawn:.42,noon:.8,gold:.5,dusk:.3,night:.7,rain:.9,rainNight:.7}[name];
  const flood=league==='crown'?{base:3.35,key:2.4,lit:[.98,.86,1],shade:[.42,.34,.68]}:{};
  const lit=relight(G,name,{extra:{sun:sunAt(-2.25,high,EL),mist:0,wet:0,...flood,...extra}}),g=surface(W,H),dark=/ight/.test(name);
  sky(g,name,W,BASE+6,look);
  if(league==='backyard'||league==='market')farmland(g,name,BASE-96);
  if(name==='dawn')L.fog(g,W,BASE-110,60,0xffe4d6,.6);
  g.drawImage(lit.ctx.canvas,0,0);
  // Every shadow falls on whatever stands behind the track, and not on the sky.
  const all=surface(W,H),shade={dawn:'#6a4a86',noon:'#3c3a72',gold:'#4a2450',dusk:'#2a1036',night:'#120a30',rain:'#3e4a68',rainNight:'#0c0826'}[name];
  for(const [kind,frame,x,k,lift=0] of cast){const im=B.shade(kind,frame,k);all.drawImage(blackout(im,'#000'),round(x-B.box.left*k),round(BASE+6-lift-B.box.top*k))}
  all.globalCompositeOperation='destination-in';all.drawImage(lit.ctx.canvas,0,0);
  g.globalCompositeOperation='multiply';g.globalAlpha=depth;g.drawImage(blackout(all.canvas,shade),0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  // The track.
  g.drawImage(ground(name),-shift,BASE);
  const f=hours[name];
  for(let x=0;x<W;x++){const h=2+floor(hash(x,league.length,3)*7);g.fillStyle=css(pack(...number([0x4d7a35,0x7d9a3a,0xb9b045][floor(hash(x,2,9)*3)]).map((v,i)=>v*mix(f.shade[i],f.lit[i],.6))));g.fillRect(x,BASE+2-h,1,h)}
  if(/rain/.test(name)){
    // Wet ground throws the lights and the wall back up.
    g.save();g.globalAlpha=dark?.4:.3;g.globalCompositeOperation='screen';g.translate(0,BASE*2);g.scale(1,-1);g.beginPath();g.rect(0,BASE-138,W,138);g.clip();g.drawImage(lit.ctx.canvas,0,0);g.restore();
  }
  if(dark)for(const l of lit.lights)if(l.Y<BASE&&l.power>1)L.glow(g,l.X,BASE+34,74,l.color[0]<<16|l.color[1]<<8|l.color[2],.13);
  const key=mood(name);
  for(const r of run){
    const {who='mabel',pose='dash',frame=2,n=190,x,y,lift=0}=r,im=B.racer(typeof who==='string'?birds[who]:who,pose,frame,n,key,r.turn||0),Y=BASE+y;
    g.save();g.globalAlpha=dark?.55:.5;g.globalCompositeOperation='multiply';g.fillStyle=shade;
    g.beginPath();g.ellipse(x+n*.06,Y+2,n*.2,n*.035,0,0,7);g.fill();
    // Her shadow runs along the ground until it meets the wall.
    g.transform(1,0,-1.25,.3,x,Y);g.globalAlpha*=.8;g.drawImage(blackout(im,shade),-n/2,-n*B.pivot);g.restore();
    if(!/rain/.test(name))for(let i=5;i>=0;i--)L.dust(g,B.lights.sun.dust.map((c,j)=>pack(...number(c).map((v,q)=>v*mix(f.shade[q],f.lit[q],j/5)*(dark?1.35:1)))),x-n*(.26+i*.1),Y-2-i*2,n*(.17+i*.035),.1+i*.15,i);
    else for(let i=0;i<34;i++){const t=hash(i,n,4),X=x-n*(.1+.5*t),q=Y-4-n*.22*hash(i,n,6)*sin(PI*t);g.fillStyle=i%3?'#e8f4fa':css(f.sky[1]);g.fillRect(round(X),round(q),i%5?1:2,i%5?2:2)}
    g.drawImage(im,round(x-n/2),round(Y-lift-n*B.pivot));
  }
  if(league==='crown')for(const [x,to] of [[44,190],[596,440]]){L.shaft(g,x,BASE-228,to,H-30,150,0xfff0cc,.42);L.glow(g,x,BASE-228,64,0xfff0cc,.95)}
  front?.(g);
  if(/rain/.test(name))rain(g,{power:.9,dim:dark?.34:.5,ink:dark?'#a9bff0':'#eef8ff'});
  L.vignette(g,W,H,dark?.4:.3);
  over?.(g,lit);
  return plate(g.canvas,hud);
}
// Shown at twice the size, with the score the game already has.
function plate(cv,hud,k=hud?2:1){
  const g=surface(cv.width*k,cv.height*k);g.imageSmoothingEnabled=false;g.drawImage(cv,0,0,cv.width*k,cv.height*k);
  if(!hud)return g.canvas;
  const x=g.canvas.width/2,w=460;
  g.fillStyle='#2a1230ea';g.fillRect(x-w/2,20,w,54);g.fillStyle='#ffdf9a';g.fillRect(x-w/2,74,w,3);g.fillStyle='#13c5eb';g.fillRect(x-w/2,20,7,54);g.fillStyle='#ff584a';g.fillRect(x+w/2-7,20,7,54);
  g.textBaseline='alphabetic';g.fillStyle='#fff6da';g.font='28px Coop';g.textAlign='left';g.fillText(hud[0],x-w/2+20,57);g.textAlign='right';g.fillText(hud[3],x+w/2-20,57);g.textAlign='center';g.fillStyle='#ffd75e';g.font='36px Coop';g.fillText(hud[1]+' – '+hud[2],x,59);
  return g.canvas;
}
Object.assign(RW,{W,H,BASE,EL,sky,skies,farmland,fields,venues,race,plate,birds,mood,rope,cloth,pieced,dyes,seat,planks,blackout,css,pack,fan});
})();
