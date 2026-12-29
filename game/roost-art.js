// The coop at night, for the family tree: boards, a long window with the moon
// in it, one perch for each generation and straw below. Made by the art
// workers. `u` is how many drawn pixels make one unit.
(() => {
'use strict';
const C=CTL,{hash,noise}=C.countyArt,{clamp,smooth}=C.barnArt,{hex,ink,etch}=C.finaleArt;
const {abs,exp,floor,hypot,max,min,round,sin}=Math;
const oak=hex('120a16 24121e 3f1d22 632f27 8d4a2c b96f34 e09c44 f8c866 ffe7a0'),blue=hex('0a0a1c 121430 1d2347 2c3560 415080 6a80ac a4bbd6'),
  sky=hex('0d1238 16204f 223168 324682 4b64a0'),moon=hex('b9c6d8 dfe6e6 fbf7de fffdf0'),straw=hex('241424 4a2424 7e431f b87428 e2a43a fdce5a ffe99a'),
  iron=hex('120c16 2b1c22 57382c 9a6a3c dcab5c');

// Lantern: a cap, a glass with a flame, and a foot. It stands on Y = 0.
function lantern(X,Y,x,y){
  const a=abs(X);
  if(Y>=0||Y<=-34||a>=10)return -1;
  if(Y<-28)return abs(hypot(X,(Y+28)*1.1)-5)<1.1?iron[3]:-1;
  if(Y<-23)return a<4.5+(Y+28)*.9?ink(iron,.75-X*.05,x,y,.4):-1;
  if(Y>=-5)return a<9?ink(iron,.62-X*.04-(Y>-1.4?.3:0),x,y,.4):-1;
  if(a<8&&a>6.6)return ink(iron,X<0?.8:.35,x,y,.3);
  if(a>6.6)return -1;
  const f=hypot(X*1.7,(Y+12)*.8);
  return f<3.4?0xfffbe0:f<5.4?0xffe48a:f<8?0xffbf4c:0xe08a34;
}

// `perches` go from the highest down, `lamp` stands on the last of them, and
// `glass` is the window. Moonlight comes from there, and the rest is the lamp's.
function room(w,h,u,{perches,posts,lamp,glass}){
  const warm=(x,y)=>exp(-(((x-lamp.x)/(150*u))**2)-(((y-lamp.y+14*u)/(118*u))**2)),cold=(x,y)=>glass?exp(-(((x-w/2)/(w*.42))**2)-(((y-glass.y-glass.h)/(150*u))**2)):.3;
  // Two lights on the same wood: whichever is stronger here picks the colors.
  const lit=(x,y,v,flat=.75)=>{const a=warm(x,y),b=cold(x,y)*.5+.1;return hash(x&3,y&3,1)*.3+a>b+.2?ink(oak,clamp(v*(.16+.94*a)+.04),x,y,flat):ink(blue,clamp(v*(.2+.62*b)+.04),x,y,flat)};
  return etch(w,h,(x,y)=>{
    const flame=lantern((x-lamp.x)/u,(y-lamp.y)/u,x,y);
    if(flame>=0)return flame;
    // Perches, round and a little worn, with posts to carry them.
    for(const p of perches){
      const d=(y-p.y)/u;
      if(d>=0&&d<8.5&&x>posts[0]-9*u&&x<posts[1]+9*u){
        const q=d/8.5,worn=(noise(x/u*.16,p.y,5,5)-.5)*.3+(noise(x/u*.9,d*3+p.y,3,4)-.5)*.24;
        return lit(x,y,clamp(1.12-abs(q-.26)*1.25+worn));
      }
      if(d>=8.5&&d<13&&x>posts[0]-9*u&&x<posts[1]+9*u)return lit(x,y,.2);
    }
    for(const x0 of posts){const d=(x-x0)/u;if(abs(d)<6)return lit(x,y,clamp(.86-abs(d+2)*.09+(noise(d*2+x0,y/u*.12,2,4)-.5)*.3))}
    if(glass&&x>=glass.x&&x<glass.x+glass.w&&y>=glass.y&&y<glass.y+glass.h){
      const gx=(x-glass.x)/u,gy=(y-glass.y)/u,W=glass.w/u,H=glass.h/u,pane=W/max(2,round(W/62)),e=min(gx,W-gx,gy,H-gy),bar=abs((gx+4*pane-W/2)%pane-pane/2);
      if(e<4.4||bar<1.5)return ink(blue,clamp((e<4.4&&e>3.4||bar>.9&&bar<1.5?.25:.6)+(noise(gx*.6,gy*.6,4,7)-.5)*.16),x,y,.6);
      const m=glass.moon,r=hypot(x-m.x,y-m.y)/(m.r);
      if(r<1)return ink(moon,clamp(1-.62*smooth(.5,1,r)-(noise(x/u*.32,y/u*.32,5,3)>.62?.3:0)),x,y,.5);
      if(hash(floor(x/u/3),floor(y/u/3),8)>.985)return 0xdfe8ff;
      return ink(sky,clamp(.16+.5*gy/H+.5*exp(-((r-1)*.8))),x,y,.8);
    }
    const n=floor(x/u/25),q=x/u-n*25,near=glass?max(0,1-abs(y-glass.y-glass.h)/(20*u)):0;
    return lit(x,y,clamp(.5+(q<1.2?-.34:q<2.3?.12:0)+(noise(x/u*1.6+n*50,y/u/13,2,4)-.5)*.34+(hash(n,3,5)-.5)*.16-(y<14*u?.2:0)+.08*near));
  });
}
// A bed of straw as wide as the room, with a ragged top and loose stalks.
function bed(w,h,u,lampX,seed){
  const c=etch(w,h,(x,y)=>{
    const top=h*(.24+(noise(x/u*.12,2,6,seed)-.5)*.3)+(hash(round(x/u*.8),seed,2)-.5)*5*u;
    if(y<top)return -1;
    const a=exp(-(((x-lampX)/(230*u))**2)),k=(y-top)/h;
    return ink(straw,clamp(.2+.6*a-k*.3+(noise(x/u*1.1+y/u*.7,y/u*2-x/u*.5,4,seed)-.5)*.66),x,y,.6);
  }),g=c.getContext('2d');
  if(!g)return c;
  for(let i=0;i<w/u/4;i++){
    const x=hash(i,1,seed)*w,y=h*(.3+.5*hash(i,2,seed)),l=round((5+hash(i,3,seed)*10)*u),t=(hash(i,4,seed)-.5)*2.4,a=exp(-(((x-lampX)/(230*u))**2)),s=max(1,round(u*.8));
    g.fillStyle='#'+straw[clamp(floor(1+a*4+hash(i,5,seed)*1.6),1,6)].toString(16).padStart(6,'0');
    for(let k=0;k<l;k++)g.fillRect(round(x+sin(t)*k),round(y-k*.55),s,s);
  }
  return c;
}
const paints={room,bed};
C.roostArt={oak,blue,straw,lantern,draw:([kind,...args])=>paints[kind](...args)};
})();
