// A wall of nesting boxes with a box for every special type. Until you hatch one
// its egg lies in the straw, with a shell of its own. Made by the art workers.
// `u` is how many drawn pixels make one unit.
(() => {
'use strict';
const C=CTL,{hash,noise}=C.countyArt,{clamp,smooth}=C.barnArt,{hex,ink,etch}=C.finaleArt,{shells,tone}=C.cabinetArt;
const {PI,abs,asin,atan2,cos,exp,floor,hypot,max,min,round,sin,sqrt}=Math;
const oak=hex('1c0f1e 351a26 552a2c 7d4031 a75f36 cf8a42 edb75d ffdc90'),night=hex('0e0a1c 18122c 261c3e 3a2c50 54405e'),
  glow=hex('2a1018 542012 8a3c18 c06a26 e89c3c ffca62 ffeca6'),straw=hex('4a2020 7e431f b87428 e2a43a fdce5a ffe99a');

// ---- Shells. `s` runs round the egg and `t` down it, both from -1 to 1. Each
// says how much of the second color shows, from 0 to 1.
const frac=v=>v-floor(v),tri=v=>abs(frac(v)-.5)*2;
const near=(s,t,wide,tall,shift=.5)=>{const j=floor(t*tall),q=s*wide+(j&1?shift:0),i=floor(q);return [(q-i-.5)/wide,(t*tall-j-.5)/tall,i,j]};
const marks={
  1:(s,t)=>{const j=floor(t*4.5),a=frac(s*2.6+(j&1)*.5)-.5,b=frac(t*4.5);return hypot(a*1.7,b)>.82||hypot(a*1.7,b)<.2?1:.25*b},
  2:(s,t)=>{const [a,b,i,j]=near(s,t,1.7,2.2),d=hypot(a,b*1.1),r=.19*(.68+.32*cos(5*atan2(b,a)+i+j));return d<.05?0:d<r?1:0},
  3:(s,t)=>{const [a,b]=near(s,t,1.5,1.9),d=hypot(a,b),c=min(...[0,1,2].map(k=>abs(a*sin(k*PI/3)+b*cos(k*PI/3))));return d<.26&&(c<.032||abs(d-.15)<.025)?1:0},
  4:s=>s,
  5:(s,t)=>t>.42-.62*tri(s*1.7+.25)**1.4?1:t>.2-.7*tri(s*1.7+.25)**1.4?.45:0,
  6:(s,t)=>t<-.12+.2*sin(s*7)+.1*sin(s*13+1)?1:0,
  7:(s,t)=>{const teeth=frac(s*3)<.52?.25:.15,b=abs(t-.05);return b<teeth?(hypot(frac(s*3+.24)-.5,(t-.05)*2)<.17?0:1):b>.62&&b<.68?1:0},
  8:(s,t)=>frac(t*2.4+.16*sin(s*6.5))<.36?1:frac(t*2.4+.16*sin(s*6.5))<.46?.4:0,
  9:(s,t)=>{const a=s*1.5+t*1.3,b=s*1.5-t*1.3;return abs(frac(a)-.5)<.07||abs(frac(b)-.5)<.07?1:((floor(a+.5)+floor(b+.5))&1)*.3},
  10:(s,t)=>{const i=floor(s*4.5);return t<-.34+.62*hash(i,2,7)-.5*abs(frac(s*4.5)-.5)**2?1:0},
  11:(s,t)=>{const [a,b,i,j]=near(s,t+.1,1.5,1.7);return hypot(a,b)<.13+.09*hash(i,j,3)?1:0},
  12:(s,t)=>{const [a,b,i,j]=near(s,t,2.3,2.7);return hypot(s,t+.02)<.36&&hypot(s-.15,t+.08)>.3?1:hypot(s,t)>.5&&hash(i,j,5)>.35&&(abs(a)+abs(b)<.05||(abs(a)<.018||abs(b)<.018)&&hypot(a,b)<.12)?1:0},
  13:(s,t)=>(floor(s*2.4+.2)+floor(t*2.7+.3))&1,
  14:(s,t)=>t<.05?marks[12](s*1.1,t+.35):marks[1](s,t),
  15:(s,t)=>{const d=hypot(s,t+.18);return d>.27&&d<.4?1:d<.27?.12:marks[5](s,t-.18)}
};
marks[4]=(s,t)=>{const q=t+.04-.34*(tri(s*1.55)-.5);return abs(q)<.085||abs(q-.52)<.05||abs(q+.5)<.05?1:0};
function egg(n,type){
  const [main,mark]=shells[type-1],rx=n*.37,part=(c,k)=>c>>k&255;
  return etch(n,n,(x,y)=>{
    const a=(x+.5-n/2)/rx,v=(y+.5-n*.52)/(n*(y<n*.52?.5:.45)),b=hypot(a,v);
    if(b>1)return -1;
    const s=asin(clamp(a/sqrt(max(.02,1-v*v)),-1,1))/PI*2,m=clamp(marks[type](s,v)),z=sqrt(max(0,1-b*b));
    const c=m<.02?main:m>.98?mark:[16,8,0].reduce((q,k)=>q|round(part(main,k)+(part(mark,k)-part(main,k))*m)<<k,0);
    return tone(c,clamp(.12+.74*max(0,-.42*a-.55*v+.66*z)+.5*max(0,-.42*a-.55*v+.66*z)**16-(b>.93?.12:0)),x,y);
  });
}

// ---- The wall. Each box is an arch cut in the boards, with a name card below.
// A box somebody has hatched from has its lamp lit.
const TOP=9,SIDE=8;
function wall(w,h,u,boxes){
  const plank=(x,y,v,seed=0)=>ink(oak,clamp(v+(noise(x/u*.32+seed*30,y/u*2.1,6,5)-.5)*.26),x,y,.7);
  const c=etch(w,h,(x,y)=>{
    const e=min(x,y,w-1-x,h-1-y)/u;
    if(e<6)return plank(y>h-7*u||y<6*u?x:y*.3,y>h-7*u||y<6*u?y:x*2,e<1.1?.12:.62-(y>h/2?.16:0)-(e>4.8?.3:0),9);
    // Boards run along the wall, and the light comes from above.
    const board=floor(y/u/26),q=y/u-board*26;
    return plank(x,y,.36-.08*y/h+(q<1.1?-.26:q<2.4?.1:0)+(hash(board,2,4)-.5)*.07,board);
  }),g=c.getContext('2d');
  if(!g)return c;
  for(const [i,b] of boxes.entries()){
    const W=b.w,H=b.h,half=W/u/2,bowl=H/u;
    g.drawImage(etch(W,H,(x,y)=>{
      const X=(x+.5)/u-half,Y=(y+.5)/u,arch=min(half,bowl*.62),dy=arch-Y,d=dy>0?hypot(X*arch/half,dy)/arch:abs(X)/half,rim=(1-d)*(dy>0?arch:half);
      if(d>=1)return -1;
      // The cut edge of the boards, bright below and dark above.
      if(rim<3.4)return plank(x,y,rim<1?.2:Y<bowl*.4?.3:X>0?.8:.56,i);
      const lit=b.on?.24+.72*exp(-(((X)/(half*.72))**2)-(((Y-bowl*.44)/(bowl*.6))**2)):.2+.62*exp(-((X/(half*.7))**2)-(((Y-bowl*.75)/(bowl*.36))**2));
      const back=(noise(X*.5+i*40,Y*2,6,4)-.5)*.14+(frac((X+200)/11)<.1?-.12:0)-(rim<6?.16:0);
      return ink(b.on?glow:night,clamp(lit*(b.on?.82:.9)+back),x,y,.8);
    }),b.x,b.y);
  }
  return c;
}
// Loose straw, heaped in the middle, with stalks that stick out of it.
function heap(w,h,u,on,seed){
  const c=etch(w,h,(x,y)=>{
    const a=(x+.5)/w*2-1,top=h*(.34+.3*a*a+(noise(x/u*.8,3,5,seed)-.5)*.24+(hash(round(x/u*.9),seed,2)-.5)*.2);
    if(y<top)return -1;
    const k=(y-top)/h;
    return ink(straw,clamp((on?.78:.5)-k*.62-abs(a)*.14+(noise(x/u*1.1+y/u*.7,y/u*2-x/u*.5,4,seed)-.5)*.75),x,y,.6);
  }),g=c.getContext('2d');
  if(!g)return c;
  for(let i=0;i<w/u/3;i++){
    const x=hash(i,1,seed)*w,y=h*(.42+.4*hash(i,2,seed)),l=(5+hash(i,3,seed)*9)*u,t=(hash(i,4,seed)-.5)*2.4,n=max(2,round(l));
    g.fillStyle='#'+straw[clamp((on?3:2)+floor(hash(i,5,seed)*2.6),0,5)].toString(16).padStart(6,'0');
    for(let k=0;k<n;k++)g.fillRect(round(x+sin(t)*k),round(y-cos(t)*k*.7),max(1,round(u*.8)),max(1,round(u*.8)));
  }
  return c;
}
const paints={wall,egg,heap};
C.nestArt={TOP,SIDE,draw:([kind,...args])=>paints[kind](...args)};
})();
