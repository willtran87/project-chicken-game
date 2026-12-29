// Living county world layer rendered over the cached terrain and beneath
// interactive landmarks. Uses the county depth mask for surface ripples,
// reflections, travelling surf and creek currents, real county.png
// wind displacement for wheat diamonds, tree canopies, and waving flags, smooth
// cumulus cloud shadows, feathered lantern halos, and cached 3D-shaded SDF
// wildlife sprites. Purely cosmetic: never mutates career state.
(() => {
'use strict';
const C=globalThis.CTL,U=C.ui,M=C.countyModel,L=C.countyLife,D=C.daylight,{towns,villages,width,height,left,top,shore,riverX,plots}=M;
const {P,world,hash,noise,makeRng}=C.countyArt;
const {sin,cos,PI,abs,min,max,floor,round,sqrt,hypot}=Math;
const TAU=PI*2,snap=n=>round(n*2)/2,mod=(a,b)=>((a%b)+b)%b;
const isCalm=()=>Boolean(U.prefs?.calm||(typeof document!=='undefined'&&document.body?.classList?.contains('calm')));
const isFast=()=>Boolean(U.prefs?.fastGfx);
const el=typeof document!=='undefined'?document.getElementById('living'):null,ctx=el?.getContext?.('2d')||null;
if(!el||!ctx){
  C.ambience={sync(){},paint(){},stop(){},advance(){},burst(){}};
  return;
}

// One frame of the crowd, dipped in the hour's colour.
const scratch=document.createElement('canvas');
scratch.width=max(1,M.crowd.w*C.countyArt.iso.density);
scratch.height=max(1,M.crowd.h*C.countyArt.iso.density);
const sctx=scratch.getContext('2d');
let dipped='';
const seabuf=document.createElement('canvas'),octx=seabuf.getContext('2d');
let spectators=null,landmarks=null,roofed='',cheered=false;
const mapTiles=Object.values(M.landmarks),hourNow=()=>C.county?.hour||'noon';
// The overview's own roofs, and the crowd. Both are fetched once the farm has
// settled, so that opening the map does not have to wait for them. The roofs
// are drawn for each hour, like the farm under them.
function roofs(fallback=false){
  const hour=fallback?'noon':hourNow();
  if(!fallback&&roofed===hour)return;
  if(!fallback){roofed=hour;landmarks=null}
  const want=roofed;
  C.studio.sheet(D.sheet('landmarks',hour),()=>false,source=>{
    if(roofed!==want)return;
    if(!source&&hour!=='noon')return roofs(true);
    landmarks=source;render();
  });
}
function crowds(){
  if(cheered)return;
  cheered=true;
  C.studio.sheet('./assets/spectators.png',()=>false,source=>{spectators=source;render()});
}

let time=0,raf=0,last=0,getView=null,worldData=null,cache=null,waterAssets=null,softAssets=null;

// Exact projected world coordinates derived from the 3D building models.
const LAMPS=[
  [-327,-257.8],[-169,-257.8],[-364,-204.8],[-132,-204.8],[-413.7,-240.5], // Nest
  [-325,274.2],[-167,274.2],[-362,327.2],[-130,327.2], // Market
  [253,292.2],[411,292.2],[216,345.2],[448,345.2],[444,284.1],[499.1,311.7], // Club
  [194,-251.8],[398,-251.8],[218,-317.8],[374,-317.8] // League
];
// Project details from the original model around its fixed ground pivot.
function onModel(level,id,x,y,...size){
  const m=M.landmarks[id],s=m[level];
  return [m.x+(x-m.x)*s,m.y+(y-m.y)*s,...size.map(v=>v*s)];
}
const closeModel=(...args)=>onModel('focus',...args);
// Cloth bounding rects [cx, cy, w, h] over actual flags for subtle county.png flutter.
const FLAGS=[
  closeModel('league',257.4,-317.4,18,13),closeModel('league',360.7,-345.9,18,13),
  [98.9,-353.9,16,13],[493.1,-353.9,16,13],
  [237.5,178.3,16,13],[426.5,178.3,16,13],
  closeModel('club',279.1,242.8,16,13),closeModel('club',392,214.8,16,13)
];
const FOUNTAINS=[[145,205.8,223.9],[519,205.8,223.9]];
// The Nest porch has a real stone chimney; Clubhouse lodge has none.
// The keeper's cottage beside the lighthouse has a smaller hearth.
const CHIMNEYS=[[-419.4,-285,1.05],[M.beacon.x-25,M.beacon.y-34,.72]];
const NEST_TREE=[-95,-277];
const CINEMA_SCREEN=[494.2,283.1];
const CINEMA_PROJ=[476.5,307.5];
function roofDetails(level){
  return {CLOCK:onModel(level,'league',310.5,-350.7),SPIRE:onModel(level,'league',301.3,-396.7),
    VANE:onModel(level,'yard',-141.4,-149.6),EGG_CUP:onModel(level,'match',608,-24.9)};
}
const details=roofDetails('focus'),mapDetails=roofDetails('scale');
const MARKET_SPOTS=[[-433,196.4],[-59,196.4],[-246,290],[-195,280],[-297,280]];
// Where the creek comes out from under each bridge.
const BRIDGES=M.bridges.map(([x,y,yaw,planks])=>{
  let best=[1e9];
  for(let l=0;l<=planks*8;l+=2){
    const u=x+l*Math.cos(yaw),v=y-l*Math.sin(yaw)/2,d=Math.abs(u-riverX(v));
    if(d<best[0])best=[d,u,v+11];
  }
  return best.slice(1);
});
// Project the pier's posts onto the lower water plane.
const posts=[];
for(let i=1;i<=9;i++)for(const z of [-8,8]){
  const {x,y,yaw}=M.harbour,u=12*i;
  posts.push([x+u*cos(yaw)+z*sin(yaw),y+(z*cos(yaw)-u*sin(yaw))/2+6]);
}

const LILY_PADS=[[107,130],[95,142],[120,136],[192,102],[210,102],[240,142]];

// Exact farm trees from pasture.js ([x, y, scale, isPine]).
const FARM_TREES=[
  [-272,-77,1.4,1],[-192,-110,1.5,1],[-27,-113,1.24,1],[90,-108,1.5,1],
  [168,-96,1.36,1],[265,-61,1.25,1],[-241,-106,1.28,0],[-82,-126,1.37,0],
  [-56,-115,.94,0],[106,-106,1.24,0],[159,-119,1.23,0],[262,-99,1.5,0],
  [-2,-94,.85,0],[39,-87,1,0],[-232,-47,1.35,0],[-265,-13,1.17,0],
  [271,-30,.8,0],[-261,99,1.6,0],[-221,86,1,0],[268,61,1.07,0],
  [-38,190,1.23,0],[-259,173,1.4,0],[-136,198,1.1,0]
];
const FARM_PERCHES=[
  closeModel('yard',-154.6,-132.8),closeModel('yard',-119.4,-115.1),
  [-222,21],[-186.6,3.3],[-151.3,-14.3],[-115.9,-32],
  [9.7,-77.2],[45,-59.5],[80.4,-41.8],
  [-105.3,77.8],[-70,95.5],[-34.6,113.2],[0.7,130.9],[18.7,122.2]
];
const VILLAGE_PERCHES={
  nest:[[-305,-238],[-190,-242],[-125,-265],[-380,-218]],
  market:[[-318,295],[-174,295],[-295,212],[-198,212]],
  club:[[260,312],[405,312],[258,238],[406,238]],
  league:[[205,-230],[385,-230],[225,-302],[365,-302]]
};

// Unified rolling diagonal wind field driving foliage, wheat, grass & leaves.
function gustAt(x,y,t){
  const w1=sin(t*.82+x*.009+y*.013);
  const w2=sin(t*1.65-x*.015+y*.007)*.45;
  const surge=max(0,sin(t*.29+x*.004+y*.003))**3*.9;
  return (w1+w2)*(.75+surge);
}

// Smooth pre-rendered radial & cumulus sprites (no blocky staircase ovals).
function getSoftAssets(){
  if(softAssets)return softAssets;
  // 1. Multi-lobe cumulus cloud shadow (192x96).
  const cl=document.createElement('canvas');cl.width=192;cl.height=96;
  const cc=cl.getContext('2d');
  const lobes=[[96,50,58,26,.075],[64,54,36,18,.065],[128,54,38,19,.065],[86,38,34,18,.06],[114,42,32,16,.055]];
  for(const [x,y,rx,ry,a] of lobes){
    const g=cc.createRadialGradient(x,y,2,x,y,rx);
    g.addColorStop(0,`rgba(14,36,58,${a})`);
    g.addColorStop(.55,`rgba(14,36,58,${a*.65})`);
    g.addColorStop(1,'rgba(14,36,58,0)');
    cc.save();cc.translate(x,y);cc.scale(1,ry/rx);cc.translate(-x,-y);
    cc.fillStyle=g;cc.beginPath();cc.arc(x,y,rx,0,TAU);cc.fill();cc.restore();
  }
  // 2. Feathered warm amber Fair-night lantern halo (64x48).
  const hl=document.createElement('canvas');hl.width=64;hl.height=48;
  const hc=hl.getContext('2d');
  const hg=hc.createRadialGradient(32,24,1,32,24,28);
  hg.addColorStop(0,'rgba(255,244,180,.55)');
  hg.addColorStop(.32,'rgba(255,204,84,.28)');
  hg.addColorStop(.7,'rgba(255,176,48,.09)');
  hg.addColorStop(1,'rgba(255,176,48,0)');
  hc.save();hc.translate(32,24);hc.scale(1,.75);hc.translate(-32,-24);
  hc.fillStyle=hg;hc.beginPath();hc.arc(32,24,28,0,TAU);hc.fill();hc.restore();
  // 3. Soft smoke puff (24x20).
  const sm=document.createElement('canvas');sm.width=24;sm.height=20;
  const sc=sm.getContext('2d');
  const sg=sc.createRadialGradient(12,9,1,12,10,10);
  sg.addColorStop(0,'rgba(252,249,242,.72)');
  sg.addColorStop(.5,'rgba(222,216,208,.42)');
  sg.addColorStop(1,'rgba(210,204,196,0)');
  sc.fillStyle=sg;sc.beginPath();sc.arc(12,10,10,0,TAU);sc.fill();
  // 4. A bank of dawn mist in four dithered steps, as fine as the farm (320x96).
  const mi=document.createElement('canvas');mi.width=320;mi.height=96;
  const mc=mi.getContext('2d'),bank=mc.createImageData(320,96),grain=[0,.5,.125,.625,.75,.25,.875,.375,.1875,.6875,.0625,.5625,.9375,.4375,.8125,.3125];
  for(let y=0;y<96;y++)for(let x=0;x<320;x++){
    const edge=max(0,1-hypot((x-160)/160,(y-48)/48)),n=noise(x,y*2.6,46,9)*.6+noise(x,y*2.6,19,10)*.4;
    bank.data.set([255,232,226,floor(min(1,edge*1.7)*max(0,n-.3)*7+grain[(y&3)*4+(x&3)])*34],(y*320+x)*4);
  }
  mc.putImageData(bank,0,0);
  softAssets={cloud:cl,halo:hl,smoke:sm,mist:mi};
  return softAssets;
}

// A pair of crossing ripples. The field repeats at its edges, so a moving
// crest can leave one tile and re-form in the next without a visible cut.
function getWaterAssets(){
  if(waterAssets)return waterAssets;
  const w=256,h=128,field=new Float32Array(w*h);
  const octave=(x,y,sx,sy,seed)=>{
    const i=floor(x/sx),j=floor(y/sy),u=x/sx-i,v=y/sy-j;
    const at=(a,b)=>hash(a%(w/sx),b%(h/sy),seed)-.5;
    return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v;
  };
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)
    field[y*w+x]=octave(x,y,32,4,92)*.48+octave(x,y,16,2,99)*.38+octave(x,y,8,1,19)*.24;
  const tile=document.createElement('canvas');tile.width=w;tile.height=h;
  const g=tile.getContext('2d'),frame=g.createImageData(w,h),px=new Uint32Array(frame.data.buffer);
  const [deep,blue,green,aqua,pearl]=C.countyArt.ramp('062d61 005584 23b8bc 81edde f2fff2');
  // Interpolate the drift before quantizing to the pixel palette. This keeps
  // slow movement smooth without softening the edges of the reflections.
  function surface(t){
    const a=t*2.25,b=t*1.4,fa=a%1,fb=b%1;
    for(let y=0;y<h;y++){
      const r=(y-floor(a))&127,s=(y+floor(b))&127;
      const u=round(4*sin(y*TAU*6/h-t*.8)-t*4),v=round(3*cos(y*TAU*5/h+t)+t*3);
      for(let x=0;x<w;x++){
        const i=(x+u)&255,j=(x+v)&255;
        const p=field[r*w+i]*(1-fa)+field[((r-1)&127)*w+i]*fa;
        const q=field[s*w+j]*(1-fb)+field[((s+1)&127)*w+j]*fb;
        const n=p+.78*q;
        const color=n>.37?pearl:n>.28?aqua:n>.14?green:n<-.28?deep:blue;
        const alpha=n>.37?170:n>.28?91:n>.14?43:n<-.28?55:n<-.14?27:0;
        px[y*w+x]=(color&0xffffff)|(alpha<<24);
      }
    }
    g.putImageData(frame,0,0);
    return tile;
  }
  // A ribbon of twisting streamlines. Each row is positioned
  // relative to the creek centre, including when only a bend is in view.
  const stream=document.createElement('canvas');stream.width=64;stream.height=256;
  const r=stream.getContext('2d'),data=r.createImageData(64,256),flow=new Uint32Array(data.data.buffer);
  for(let y=0;y<256;y++)for(let x=0;x<64;x++){
    const u=x+sin(y*TAU/64)*2.4+sin(y*TAU/32+x*.35)*1.65;
    const n=sin(u*.67+y*TAU/128)+.5*sin(u*1.1-y*TAU/32)+.7*cos(u*.39+y*TAU/64);
    const ink=n>1.78?pearl:n>1.26?aqua:n<-.6?blue:green;
    const alpha=n>1.78?177:n>1.26?96:n<-.6?78:36;
    flow[y*64+x]=(ink&0xffffff)|(alpha<<24);
  }
  r.putImageData(data,0,0);
  return waterAssets={surface,stream};
}
// Pre-render crisp 3D-shaded SDF wildlife & meadow sprites once.
function sprites(){
  if(cache)return cache;
  const make=(w,h,yaw,fn)=>{
    const g=world(w,h,{scale:2,elevation:PI/6,ground:()=>0,shadowPlane:true,fineShadow:true});
    fn(g.at(w/2,h*.72,yaw,1,0));
    return g.draw();
  };
  const duck=(s,bob,baby)=>{
    const k=baby?.66:1;
    const body=baby?P.hay:P.white,head=baby?P.amber:P.leaf,bill=P.pumpkin;
    s.ball(body,0,2.2*k+bob,0,4.2*k,2.5*k,2.6*k,.6);
    s.ball(body,-3.2*k,3.2*k+bob,0,1.6*k,1.4*k,1.3*k,.7,0,0,.35);
    s.ball(head,2.7*k,4.6*k+bob,0,2*k,1.9*k,1.9*k,.8);
    s.ball(bill,4.6*k,4.4*k+bob,0,1.2*k,.65*k,.95*k,1.1);
    s.ball(P.night,3.4*k,5.1*k+bob,1.3*k,.45*k,.45*k,.4*k);
    if(!baby){
      s.ball(P.slate,-.3*k,2.9*k+bob,2*k,2.3*k,1.1*k,.8*k,.4);
      s.ball(P.slate,-.3*k,2.9*k+bob,-2*k,2.3*k,1.1*k,.8*k,.4);
    }
  };
  const koi=(s,c1,c2,bend)=>{
    s.ball(c1,1.6,1.2,bend*.5,2.9,1.2,1.5,.7);
    s.ball(c2,-.6,1.1,-bend*.3,2.2,1.1,1.35,.9);
    s.ball(c1,-2.8,1.1,bend*.7,1.6,.9,.9,.5);
    s.ball(c2,-4.4,1.1,bend*1.3,1.5,.4,1.3,.8,0,0,bend*.45);
    s.ball(c1,1.2,1.1,1.8,1,.35,1.2,.4,0,.4,.3);
    s.ball(c1,1.2,1.1,-1.8,1,.35,1.2,.4,0,-.4,-.3);
  };
  const frog=(s,leap)=>{
    const y=leap?2.8:0;
    s.ball(P.moss,0,1.7+y,0,2.4,1.4,2.1,.7);
    s.ball(P.lime,1.3,2.5+y,.85,.85,.9,.85,1);
    s.ball(P.lime,1.3,2.5+y,-.85,.85,.9,.85,1);
    s.ball(P.night,1.9,2.8+y,.9,.38,.38,.38);
    s.ball(P.night,1.9,2.8+y,-.9,.38,.38,.38);
    s.ball(P.leaf,-1.6,1+y*.6,1.8,1.4,.7,.9,.4,0,0,leap?.6:0);
    s.ball(P.leaf,-1.6,1+y*.6,-1.8,1.4,.7,.9,.4,0,0,leap?.6:0);
  };
  const dragonfly=(s,up)=>{
    s.ball(P.teal,-2.1,2.2,0,3,.5,.5,.8);
    s.ball(P.teal,1.2,2.4,0,1.1,.85,.85,1);
    s.ball(P.lake,2.2,2.6,0,.75,.75,.85,1.2);
    const tilt=up?.2:-.25;
    for(const side of [-1,1]){
      s.ball(P.white,.6,2.8+up*.3,side*2.6,.75,.2,2.5,1.4,side*tilt);
      s.ball(P.lake,-.6,2.7+up*.2,side*2.2,.6,.18,2,1.2,side*tilt);
    }
  };
  const gull=(s,up)=>{
    s.ball(P.white,0,3.2,0,2.8,1.1,1.3,.9);
    s.ball(P.amber,3.1,3.3,0,.9,.4,.4,1);
    const wy=up?4.7:2.1,roll=up?-.45:.35;
    for(const side of [-1,1]){
      s.ball(P.white,-.2,wy,side*3.2,1.6,.45,3.2,1,side*roll);
      s.ball(P.slate,-.6,wy+(up?.6:-.4),side*5.5,1.1,.35,1.6,.2,side*roll);
    }
  };
  const grassTuft=(s,lean)=>{
    s.ball(P.moss,-1.4+lean*.6,1.8,0,.75,2,.7,-.1,lean*.3);
    s.ball(P.leaf,0+lean,2.6,.4,.85,2.7,.75,.5,lean*.4);
    s.ball(P.lime,1.3+lean*.8,2,-.3,.7,2.2,.65,.8,lean*.35);
    s.ball(P.moss,.4+lean*.5,1.4,1.2,.65,1.5,.6,.2,lean*.25);
  };
  const rabbit=(s,hop)=>{
    const y=hop?2.8:0;
    s.ball(P.cream,-1,3.2+y,0,3.6,2.8,2.7,.7);
    s.ball(P.white,-4.3,2.9+y,0,1.45,1.4,1.45,1.2);
    s.ball(P.cream,2.5,5.1+y,0,2.2,2,2.1,.8);
    s.ball(P.cream,2.1-hop*.8,8.5+y,.8,.75,2.7,.6,.9,hop*.35);
    s.ball(P.cream,2.1-hop*.8,8.5+y,-.8,.75,2.7,.6,.9,hop*.35);
    s.ball(P.pink,2.3-hop*.8,8.4+y,.95,.35,1.6,.25,1.2,hop*.35);
    s.ball(P.night,3.7,5.5+y,1.3,.45,.45,.4);
    s.ball(P.pink,4.5,4.8+y,0,.5,.45,.5,1.1);
    for(const z of [-1.4,1.4]){
      s.ball(P.white,hop?-2.6:-.8,1+y*.6,z,1.7,.95,1,.5);
      s.ball(P.white,hop?3:1.8,1+y*.8,z,1.1,.85,.85,.5);
    }
  };
  const cat=(s,pose)=>{
    const fur=P.pumpkin,belly=P.cream,stripe=P.tile;
    if(pose==='nap'){
      s.ball(fur,0,2.2,0,5.2,2.4,4.2,.5);
      s.ball(stripe,-.5,3.5,0,4.2,1.2,2.4,.2);
      s.ball(fur,3.6,3.2,1.2,2.5,2.2,2.3,.7);
      s.ball(fur,3.1,5.2,2.2,.8,1.1,.6,.9);
      s.ball(fur,4.3,5.2,.2,.8,1.1,.6,.9);
      s.ball(fur,-4.2,1.9,2.8,2.4,1.1,1.1,.5);
      return;
    }
    const stride=pose==='walk0'?1.3:pose==='walk1'?-1.3:0;
    if(pose==='sit'){
      s.ball(fur,-.8,3.6,0,2.9,3.4,2.8,.4);
      s.ball(belly,1,3.2,0,1.7,2.4,1.8,1);
      s.ball(fur,1.1,7.3,0,2.6,2.3,2.5,.7);
      for(const z of [-1.3,1.3]){
        s.ball(fur,.8,9.6,z,.85,1.3,.65,.8);
        s.ball(P.pink,1.2,9.4,z,.4,.7,.3,1.1);
      }
      s.ball(P.night,2.8,7.6,1.2,.45,.5,.4);
      s.ball(P.pink,3.5,6.8,0,.45,.38,.45,1.1);
      s.ball(P.white,1.8,1.1,1.1,1.1,1,1,.6);
      s.ball(P.white,1.8,1.1,-1.1,1.1,1,1,.6);
    }else{
      s.ball(fur,0,4.2,0,4.8,2.5,2.5,.5);
      s.ball(stripe,-1.2,5.6,0,1.1,1.2,2.6,-.1);
      s.ball(stripe,1.1,5.6,0,1.1,1.2,2.6,-.1);
      s.ball(fur,4.2,5.8,0,2.5,2.3,2.4,.7);
      for(const z of [-1.2,1.2]){
        s.ball(fur,3.9,8.1,z,.8,1.25,.6,.8);
        s.ball(P.night,5.8,6.1,z*.9,.45,.45,.4);
        s.ball(fur,2.4+stride,1.9,z,.95,2,.95,.4);
        s.ball(fur,-2.6-stride,1.9,z,.95,2,.95,.4);
        s.ball(P.white,2.4+stride,.6,z,1,.65,1,.9);
        s.ball(P.white,-2.6-stride,.6,z,1,.65,1,.9);
      }
      s.ball(P.pink,6.4,5.4,0,.45,.38,.45,1.1);
      s.ball(fur,-5.2,6.2,0,.85,3,.85,.7,0,0,-.4);
    }
  };
  const bird=(s,pal,belly,mode)=>{
    const lift=mode==='flyUp'||mode==='flyDown'?3:mode==='hop'?2:0;
    s.ball(pal,0,2.4+lift,0,2.4,1.9,1.8,.6);
    s.ball(belly,1.1,1.9+lift,0,1.7,1.3,1.5,.9);
    s.ball(pal,2,3.8+lift,0,1.45,1.4,1.4,.8);
    s.ball(P.amber,3.6,3.7+lift,0,1,.45,.6,1);
    s.ball(P.night,2.5,4.2+lift,1,.32,.32,.3);
    s.ball(pal,-2.6,3+lift,0,1.9,.65,1,.3,0,0,.3);
    if(mode==='flyUp'){
      s.ball(pal,-.2,4.8+lift,2.2,2.6,.7,2.4,.9,-.5);
      s.ball(pal,-.2,4.8+lift,-2.2,2.6,.7,2.4,.9,.5);
    }else if(mode==='flyDown'){
      s.ball(pal,-.2,1.6+lift,2.2,2.6,.7,2.4,.6,.5);
      s.ball(pal,-.2,1.6+lift,-2.2,2.6,.7,2.4,.6,-.5);
    }else{
      s.ball(pal,-.3,2.5+lift,1.5,1.8,.8,.7,.3);
      s.ball(pal,-.3,2.5+lift,-1.5,1.8,.8,.7,.3);
    }
  };
  const butterfly=(s,c1,c2,open)=>{
    const tilt=open?.15:1.15;
    s.ball(P.night,0,2.5,0,.6,.6,2.2);
    for(const side of [-1,1]){
      s.ball(c1,side*(open?2.2:.9),2.7+(open?0:1.6),-.6,open?2.2:1.2,.4,2.1,1,side*tilt);
      s.ball(c2,side*(open?1.7:.7),2.6+(open?0:1.3),1.4,open?1.5:.9,.35,1.4,1.2,side*tilt);
    }
  };
  cache={
    duckR:[make(22,18,0,s=>duck(s,0,false)),make(22,18,0,s=>duck(s,.45,false))],
    duckL:[make(22,18,PI,s=>duck(s,0,false)),make(22,18,PI,s=>duck(s,.45,false))],
    ducklingR:[make(16,14,0,s=>duck(s,0,true)),make(16,14,0,s=>duck(s,.35,true))],
    ducklingL:[make(16,14,PI,s=>duck(s,0,true)),make(16,14,PI,s=>duck(s,.35,true))],
    koiCalicoR:[make(20,14,0,s=>koi(s,P.white,P.tile,.8)),make(20,14,0,s=>koi(s,P.white,P.tile,-.8))],
    koiCalicoL:[make(20,14,PI,s=>koi(s,P.white,P.tile,.8)),make(20,14,PI,s=>koi(s,P.white,P.tile,-.8))],
    koiGoldR:[make(20,14,0,s=>koi(s,P.pumpkin,P.hay,.8)),make(20,14,0,s=>koi(s,P.pumpkin,P.hay,-.8))],
    koiGoldL:[make(20,14,PI,s=>koi(s,P.pumpkin,P.hay,.8)),make(20,14,PI,s=>koi(s,P.pumpkin,P.hay,-.8))],
    frogSit:make(16,14,.3,s=>frog(s,false)),
    frogLeap:make(16,16,.2,s=>frog(s,true)),
    dflyR:[make(16,14,0,s=>dragonfly(s,1)),make(16,14,0,s=>dragonfly(s,0))],
    dflyL:[make(16,14,PI,s=>dragonfly(s,1)),make(16,14,PI,s=>dragonfly(s,0))],
    gullR:[make(22,18,0,s=>gull(s,true)),make(22,18,0,s=>gull(s,false))],
    gullL:[make(22,18,PI,s=>gull(s,true)),make(22,18,PI,s=>gull(s,false))],
    tuft:[make(14,14,0,s=>grassTuft(s,-.35)),make(14,14,0,s=>grassTuft(s,.35))],
    rabbitR:[make(22,22,0,s=>rabbit(s,0)),make(22,22,0,s=>rabbit(s,1))],
    rabbitL:[make(22,22,PI,s=>rabbit(s,0)),make(22,22,PI,s=>rabbit(s,1))],
    catNap:make(26,20,.2,s=>cat(s,'nap')),
    catSitR:make(24,24,0,s=>cat(s,'sit')),
    catSitL:make(24,24,PI,s=>cat(s,'sit')),
    catWalkR:[make(28,24,0,s=>cat(s,'walk0')),make(28,24,0,s=>cat(s,'walk1'))],
    catWalkL:[make(28,24,PI,s=>cat(s,'walk0')),make(28,24,PI,s=>cat(s,'walk1'))],
    robinR:{perch:make(18,18,0,s=>bird(s,P.slate,P.tile,'perch')),hop:make(18,18,0,s=>bird(s,P.slate,P.tile,'hop')),flyUp:make(20,20,0,s=>bird(s,P.slate,P.tile,'flyUp')),flyDown:make(20,20,0,s=>bird(s,P.slate,P.tile,'flyDown'))},
    robinL:{perch:make(18,18,PI,s=>bird(s,P.slate,P.tile,'perch')),hop:make(18,18,PI,s=>bird(s,P.slate,P.tile,'hop')),flyUp:make(20,20,PI,s=>bird(s,P.slate,P.tile,'flyUp')),flyDown:make(20,20,PI,s=>bird(s,P.slate,P.tile,'flyDown'))},
    blueR:{perch:make(18,18,0,s=>bird(s,P.teal,P.cream,'perch')),hop:make(18,18,0,s=>bird(s,P.teal,P.cream,'hop')),flyUp:make(20,20,0,s=>bird(s,P.teal,P.cream,'flyUp')),flyDown:make(20,20,0,s=>bird(s,P.teal,P.cream,'flyDown'))},
    blueL:{perch:make(18,18,PI,s=>bird(s,P.teal,P.cream,'perch')),hop:make(18,18,PI,s=>bird(s,P.teal,P.cream,'hop')),flyUp:make(20,20,PI,s=>bird(s,P.teal,P.cream,'flyUp')),flyDown:make(20,20,PI,s=>bird(s,P.teal,P.cream,'flyDown'))},
    bfly:[
      [make(18,16,.3,s=>butterfly(s,P.pumpkin,P.amber,true)),make(18,16,.3,s=>butterfly(s,P.pumpkin,P.amber,false))],
      [make(18,16,-.25,s=>butterfly(s,P.teal,P.lake,true)),make(18,16,-.25,s=>butterfly(s,P.teal,P.lake,false))],
      [make(18,16,.15,s=>butterfly(s,P.hay,P.white,true)),make(18,16,.15,s=>butterfly(s,P.hay,P.white,false))]
    ]
  };
  return cache;
}

function drawSprite(img,x,y,anchorY=.72){
  img=D.dip(img,hourNow());
  const w=img.width/2,h=img.height/2;
  ctx.drawImage(img,snap(x-w/2),snap(y-h*anchorY),w,h);
}

// Exact integer-scanline 1px hollow isometric ellipse (zero polka dots!).
function drawRing(x,y,rx,color,g=ctx){
  const ry=max(1.5,rx*.46),cx=snap(x),cy=snap(y);
  g.fillStyle=color;
  const iRx=round(rx*2),iRy=round(ry*2);
  for(let i=-iRy;i<=iRy;i++){
    const f=i/(iRy||1),e=round(iRx*sqrt(max(0,1-f*f)));
    const py=cy+i*.5;
    if(abs(i)===iRy){g.fillRect(cx-e*.5,py,max(.5,e),0.5)}
    else{
      const nf=min(1,(abs(i)+1)/(iRy||1)),ne=round(iRx*sqrt(max(0,1-nf*nf)));
      const w=max(.5,(e-ne)*.5+.5);
      g.fillRect(cx-e*.5,py,w,.5);
      g.fillRect(cx+e*.5-w,py,w,.5);
    }
  }
}

function drawStar(x,y,s,col,g=ctx){
  const u=snap(x),v=snap(y);
  g.fillStyle=col;
  g.fillRect(u-s,v,s*2+1,1);
  g.fillRect(u,v-s,1,s*2+1);
}

// Precompute exact 4-vertex isometric wheat diamond clipped inside the oak frame.
function makeWheatPlot(x,y,n,m,yaw,ph){
  const hw=max(2,n*3-3.5),hd=max(2,m*3-3.5),h=6.5*0.8660254;
  const c=cos(yaw),s=sin(yaw);
  const pts=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([lx,lz])=>[
    x+lx*c+lz*s,
    y+(lz*c-lx*s)*.5-h
  ]);
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const x0=floor(min(...xs))-3,x1=Math.ceil(max(...xs))+3;
  const y0=floor(min(...ys))-2,y1=Math.ceil(max(...ys))+2;
  return {x,y,pts,x0,y0,w:x1-x0,h:y1-y0,ph};
}

function villageTrees(){
  const out=[];
  for(const id of ['nest','market','club']){
    const t=towns[id],pine=id==='club'?1:0;
    for(const k of [-1,1]){
      out.push([t.x+k*102,t.y-37,1.55,pine]);
      out.push([t.x+k*228,t.y+13,1.55,pine]);
      out.push([t.x+k*245,t.y+80,1.2,0]);
    }
  }
  const l=towns.league;
  for(const k of [-1,1]){
    out.push([l.x+k*122,l.y-48,1.6,1]);
    out.push([l.x+k*220,l.y+36,1.46,1]);
    out.push([l.x+k*249,l.y+71,1.3,0]);
    out.push([l.x+k*203,l.y+93,1.18,0]);
  }
  return out;
}

function sampleStrip(src,wx,wy,ww,wh,dx,dy,ix,iy){
  const sx=(wx-left)*ix,sy=(wy-top)*iy,sw=ww*ix,sh=wh*iy;
  if(sx<0||sy<0||sx+sw>src.width||sy+sh>src.height)return;
  ctx.drawImage(src,sx,sy,sw,sh,snap(wx+dx),snap(wy+dy),ww,wh);
}

// The crowd is one sheet for every hour. Multiply a frame of it, then restore
// the gaps between the birds so the stand shows through. It changes ten times
// a second, so the same frame serves several pictures.
function dipCrowd(src,sx,sy,ink){
  if(!sctx)return false;
  const key=[sx,sy,ink].join(),{width:sw,height:sh}=scratch;
  if(dipped===key)return true;
  dipped=key;
  sctx.globalCompositeOperation='source-over';
  sctx.clearRect(0,0,sw,sh);
  sctx.drawImage(src,sx,sy,sw,sh,0,0,sw,sh);
  sctx.globalCompositeOperation='multiply';
  sctx.fillStyle=ink;
  sctx.fillRect(0,0,sw,sh);
  sctx.globalCompositeOperation='destination-in';
  sctx.drawImage(src,sx,sy,sw,sh,0,0,sw,sh);
  sctx.globalCompositeOperation='source-over';
  return true;
}

function init(){
  if(worldData)return worldData;
  const rng=makeRng(40991);
  const wheat=[],trees=[...FARM_TREES];

  for(const [x,y,n,m,kind] of plots){
    if(kind===0)wheat.push(makeWheatPlot(x,y,n,m,PI/4,rng()*TAU));
  }
  wheat.push(makeWheatPlot(-435,-320,13,11,PI/4,1.1));
  wheat.push(makeWheatPlot(-61,-320,13,11,-PI/4,2.8));
  trees.push(...villageTrees());
  // Never rustle trees that were removed for overlapping water or roads.
  const validTrees=trees.filter(([tx,ty])=>M.ok(tx,ty,9,6));

  // Tasteful 3D-shaded meadow grass tufts strictly on clear dry grass (zero paths or water).
  const tufts=[
    [-205,30],[-195,55],[-125,92],[-85,120],[-20,138],[45,125],
    [95,95],[155,-18],[-60,-88],[40,-68],[-15,-92],
    [-95,-88],[-140,-58],[-310,-195],[-190,-200],[270,328],[395,328]
  ].filter(([x,y])=>M.ok(x,y,10,7)).map(([x,y],i)=>[x,y,i*1.3]);

  const songbirds=[];
  for(let i=0;i<4;i++){
    const idx=i*3%FARM_PERCHES.length,[x,y]=FARM_PERCHES[idx];
    songbirds.push({
      species:i%2?'robin':'blue',perches:FARM_PERCHES,fromIdx:idx,toIdx:idx,
      x,y,tx:x,ty:y,flying:false,flightT:0,flightDur:1,wait:1.2+i*1.6,facing:i%2?1:-1,phase:rng()*TAU
    });
  }
  for(const [id,perches] of Object.entries(VILLAGE_PERCHES)){
    for(let i=0;i<2;i++){
      const idx=i*2%perches.length,[x,y]=perches[idx];
      songbirds.push({
        species:(id.length+i)%2?'robin':'blue',perches,fromIdx:idx,toIdx:idx,
        x,y,tx:x,ty:y,flying:false,flightT:0,flightDur:1,wait:2+i*2.1,facing:i?1:-1,phase:rng()*TAU
      });
    }
  }

  const rabbits=[
    {x:-222,y:16,hx:-222,hy:16,tx:-222,ty:16,moving:false,t:0,dur:.55,wait:1.8,facing:1},
    {x:162,y:-6,hx:162,hy:-6,tx:162,ty:-6,moving:false,t:0,dur:.55,wait:3.2,facing:-1},
    {x:-108,y:-172,hx:-108,hy:-172,tx:-108,ty:-172,moving:false,t:0,dur:.55,wait:2.5,facing:1}
  ];
  const cat={x:-152,y:-14,tx:-132,ty:-8,state:'nap',timer:5.5,facing:1,walkPhase:0};
  const butterflies=[
    [-190,-10],[-172,-6],[-48,-32],[180,-6],[122,86],[28,139],[-108,113],[225,64],
    [-25,-12],[72,18],[-246,285],[-433,196],[-59,196],[-95,-255],[296,-240],[332,290]
  ].map(([hx,hy],i)=>({
    kind:i%3,hx,hy,x:hx,y:hy,tx:hx,ty:hy,resting:i%3===0,timer:1.4+rng()*2.8,phase:rng()*TAU,startle:0
  }));
  const koi=[
    {cx:198,cy:134,rx:36,ry:15,spd:.32,ph:0,gold:true},
    {cx:214,cy:142,rx:28,ry:12,spd:-.26,ph:2.1,gold:false},
    {cx:204,cy:124,rx:25,ry:10,spd:.36,ph:4.2,gold:true}
  ];
  const dragonflies=[
    {cx:118,cy:132,rx:24,ry:10,spd:1.5,ph:0},
    {cx:210,cy:108,rx:28,ry:12,spd:-1.3,ph:2.6}
  ];
  const flocks=[
    {cx:-90,cy:-30,rx:320,ry:160,spd:.11,ph:0,n:3},
    {cx:240,cy:15,rx:350,ry:180,spd:-.09,ph:2.1,n:2},
    {cx:70,cy:-210,rx:270,ry:125,spd:.12,ph:4.0,n:2},
    {cx:-290,cy:180,rx:240,ry:140,spd:-.1,ph:1.3,n:2}
  ];

  worldData={wheat,trees:validTrees,tufts,songbirds,rabbits,cat,butterflies,koi,dragonflies,flocks};
  return worldData;
}

function startBirdFlight(b,rng){
  let next=b.fromIdx;
  for(let k=0;k<6&&next===b.fromIdx;k++)next=floor(rng()*b.perches.length);
  b.toIdx=next;[b.tx,b.ty]=b.perches[next];
  b.flying=true;b.flightT=0;
  b.flightDur=max(.65,min(1.6,hypot(b.tx-b.x,b.ty-b.y)/85));
  b.facing=b.tx>=b.x?1:-1;
}

function updateActors(dt){
  if(!worldData)return;
  const rng=makeRng(floor(time*1000)+17);
  for(const b of worldData.songbirds){
    if(b.flying){
      b.flightT+=dt/b.flightDur;
      if(b.flightT>=1){b.flying=false;b.fromIdx=b.toIdx;b.x=b.tx;b.y=b.ty;b.wait=2.4+rng()*4.5}
      else{
        const u=b.flightT,s=u*u*(3-2*u),[fx,fy]=b.perches[b.fromIdx];
        b.x=fx+(b.tx-fx)*s;b.y=fy+(b.ty-fy)*s;
      }
    }else if((b.wait-=dt)<=0){
      if(rng()<.58)startBirdFlight(b,rng);
      else{b.facing*=-1;b.wait=1.2+rng()*2.6}
    }
  }
  for(const rb of worldData.rabbits){
    if(rb.moving){
      rb.t+=dt/rb.dur;
      if(rb.t>=1){rb.moving=false;rb.x=rb.tx;rb.y=rb.ty;rb.wait=1.8+rng()*3.6}
    }else if((rb.wait-=dt)<=0){
      rb.moving=true;rb.t=0;
      const ang=rng()*TAU,rad=8+rng()*16;
      rb.tx=rb.hx+cos(ang)*rad;rb.ty=rb.hy+sin(ang)*rad*.6;
      rb.facing=rb.tx>=rb.x?1:-1;
    }
  }
  const c=worldData.cat;
  c.timer-=dt;
  if(c.state==='walk'){
    const dx=c.tx-c.x,dy=c.ty-c.y,dist=hypot(dx,dy),step=dt*16;
    if(dist<=step){c.x=c.tx;c.y=c.ty;c.state=rng()<.5?'sit':'nap';c.timer=3.5+rng()*4.5}
    else{c.x+=dx/dist*step;c.y+=dy/dist*step;c.facing=dx>=0?1:-1;c.walkPhase+=dt*7}
  }else if(c.timer<=0){
    const pick=[[-168,-18],[-148,-12],[-132,-8],[-158,-6]][floor(rng()*4)];
    c.tx=pick[0];c.ty=pick[1];
    if(hypot(c.tx-c.x,c.ty-c.y)>6){c.state='walk';c.timer=6}
    else{c.state=c.state==='nap'?'sit':'nap';c.timer=3.2+rng()*4}
  }
  for(const bf of worldData.butterflies){
    if(bf.startle>0)bf.startle=max(0,bf.startle-dt);
    bf.timer-=dt;
    if(bf.resting&&bf.startle<=0){
      if(bf.timer<=0){bf.resting=false;bf.tx=bf.hx+(rng()-.5)*46;bf.ty=bf.hy+(rng()-.5)*24;bf.timer=1.8+rng()*2.6}
    }else{
      const speed=bf.startle>0?46:19,dx=bf.tx-bf.x,dy=bf.ty-bf.y,dist=hypot(dx,dy);
      if(dist>2){
        bf.x+=dx/dist*min(dist,speed*dt)+sin(time*5+bf.phase)*dt*8;
        bf.y+=dy/dist*min(dist,speed*dt)+cos(time*4.5+bf.phase)*dt*5;
      }
      if(bf.timer<=0||dist<=2){
        if(bf.startle<=0&&rng()<.52){bf.resting=true;bf.timer=1.6+rng()*2.4}
        else{bf.tx=bf.hx+(rng()-.5)*48;bf.ty=bf.hy+(rng()-.5)*24;bf.timer=1.6+rng()*2.4}
      }
    }
  }
}

function burst(wx,wy){
  if(isCalm()||!worldData)return;
  const rng=makeRng(floor(time*1000)+round(wx+wy)+91);
  for(const b of worldData.songbirds){
    if(!b.flying&&hypot(b.x-wx,b.y-wy)<135)startBirdFlight(b,rng);
  }
  for(const bf of worldData.butterflies){
    if(hypot(bf.x-wx,bf.y-wy)<120){
      bf.resting=false;bf.startle=1.5;
      const a=Math.atan2(bf.y-wy,bf.x-wx);
      bf.tx=bf.x+cos(a)*34;bf.ty=bf.y+sin(a)*18;bf.timer=1.8;
    }
  }
}

// Composite the surface once at map scale. All effects, including the sun
// glints and bridge eddies, share the same depth cutout. Keep it still when
// the image is loading, and cap the cost of the whole-county view.
let seaView='',seaTime=-1;
function paintWater(vx0,vx1,vy0,vy1,k,inView,hour,fast){
  const fair=hour==='night';
  if(!L.masked()||!(vx1>vx0&&vy1>vy0&&k>0))return;
  const open=L.openSea(vx0,vx1,vy0,vy1);
  if(!open){
    vx0=max(vx0,-60);vx1=min(vx1,328);
    if(vx0>=vx1)return;
  }
  const unit=max(k>3?.5:1,1/k,(vx1-vx0)/1024,(vy1-vy0)/720);
  const bw=Math.ceil((vx1-vx0)/unit)+1,bh=Math.ceil((vy1-vy0)/unit)+1;
  if(!(bw>0&&bh>0))return;
  vx0=floor(vx0/unit)*unit;vy0=floor(vy0/unit)*unit;
  const view=[vx0,vy0,bw,bh,unit,k,hour,!!C.county.islands].join();
  if(view===seaView&&time>=seaTime&&time-seaTime<(fast?.14:.064)){
    ctx.drawImage(seabuf,vx0,vy0,bw*unit,bh*unit);
    return;
  }
  seaView=view;seaTime=time;
  if(seabuf.width!==bw||seabuf.height!==bh){seabuf.width=bw;seabuf.height=bh}
  octx.setTransform(1,0,0,1,0,0);octx.clearRect(0,0,bw,bh);
  octx.imageSmoothingEnabled=false;
  octx.setTransform(1/unit,0,0,1/unit,-vx0/unit,-vy0/unit);
  const {surface,stream}=getWaterAssets(),t=time;
  L.reflections(octx,t,k,vx0,vx1,vy0,vy1);

  // A smaller, quieter pattern in the pond. Both scales stay fixed to the
  // world when zooming out to reveal the ocean.
  const pond=inView(213,148,110);
  if(open||pond){
    octx.fillStyle=octx.createPattern(surface(t),'repeat');
    const repeat=(cell,alpha)=>{
      octx.save();
      octx.globalAlpha=alpha*(fair?.58:1);
      octx.scale(cell,cell);
      octx.fillRect(vx0/cell,vy0/cell,(vx1-vx0)/cell,(vy1-vy0)/cell);
      octx.restore();
    };
    repeat(.875,.78);
    if(open){
      octx.save();octx.beginPath();octx.rect(vx0,vy0,vx1-vx0,vy1-vy0);
      octx.rect(-68,-358,410,732);octx.clip('evenodd');
      repeat(1.8,.37);
      octx.restore();
    }
    octx.globalAlpha=1;
  }
  // Streamlines follow the actual projected river, not viewport rows.
  const step=k<1.3?4:k<3?2:1;
  for(let y=max(-462,floor(vy0/step)*step);y<min(vy1,466);y+=step){
    const x=riverX(y-6);
    if(x<vx0-32||x>vx1+32)continue;
    const strength=min(1,(abs(y-153)-39)/15,(460-abs(y))/30);
    if(strength<=0)continue;
    octx.globalAlpha=strength*(fair?.55:.82);
    const row=(y-round(t*13))&255;
    octx.drawImage(stream,0,row,64,min(step,256-row),snap(x)-32,y,64,step);
  }
  octx.globalAlpha=1;
  if(open)L.surf(octx,t,k,inView,fair);
  if(open||pond)L.glints(octx,t,[vx0,vx1,vy0,vy1],drawStar,fair);
  for(const [x,y] of posts){
    if(!inView(x,y,10))continue;
    const f=(t*.54+x*.09+y*.17)%1;
    octx.globalAlpha=(1-f)*(fair?.35:.68);
    drawRing(x,y,2.2+f*6,'#dbfff3',octx);
  }
  for(const [bx,by] of BRIDGES){
    if(!inView(bx,by,30))continue;
    for(let i=0;i<2;i++){
      const f=(t*.75+i*.5)%1;
      octx.globalAlpha=(1-f)*.45;
      drawRing(bx+(i-.5)*6,by+f*11,2.5+f*6.5,'#e2fbf7',octx);
    }
  }
  octx.globalAlpha=1;
  // Foam and ripples catch the colour of the sky.
  if(hour!=='noon'){
    const [,,,sky,a]=D.hours[hour].water;
    octx.globalCompositeOperation='source-atop';octx.globalAlpha=a*.9;
    octx.fillStyle='#'+sky.toString(16).padStart(6,'0');octx.fillRect(vx0,vy0,bw*unit,bh*unit);
    octx.globalCompositeOperation='source-over';octx.globalAlpha=1;
  }
  L.waterOnly(octx);
  if(open&&C.county.islands){
    octx.globalCompositeOperation='destination-out';
    octx.setTransform(1/unit,0,0,1/unit,0,0);
    C.seaside.drawIsles(octx,C.county.islands,(x,y)=>({x:x-vx0,y:y-vy0}),1,bw*unit,bh*unit);
    octx.globalCompositeOperation='source-over';
  }
  ctx.drawImage(seabuf,vx0,vy0,bw*unit,bh*unit);
}
// Only changed pixels are in the sheet. The terrain holds a complete still
// crowd for reduced motion, initial loading and offline image fallback.
function paintSpectators(inView,ink,pixelScale){
  const {tiles,frames,columns,w,h}=M.crowd,d=C.countyArt.iso.density;
  const f=floor(time*10)%frames,ox=f%columns*w,oy=floor(f/columns)*h;
  for(const [x,y,sw,sh,u,v] of tiles){
    if(!inView(x+sw/2,y+sh/2,max(sw,sh)/2))continue;
    crowds();
    if(!spectators)return;
    const pw=sw*d,ph=sh*d;
    ctx.imageSmoothingEnabled=pixelScale<1.65;
    if(ink&&dipCrowd(spectators,ox*d,oy*d,ink)){
      ctx.drawImage(scratch,u*d,v*d,pw,ph,x,y,sw,sh);
    }else ctx.drawImage(spectators,(ox+u)*d,(oy+v)*d,pw,ph,x,y,sw,sh);
    ctx.imageSmoothingEnabled=false;
  }
}

// Cover the close-up roof pixels and their foliage animation, keeping the
// streets, sky and weather live. Reduced motion uses this same still layer.
function paintLandmarks(pixelScale){
  const {columns,w,h,ox,oy}=M.mapSheet,d=C.countyArt.iso.density;
  ctx.save();
  ctx.imageSmoothingEnabled=pixelScale<1.65;
  for(const [i,{x,y}] of mapTiles.entries()){
    const sx=i%columns*w*d,sy=floor(i/columns)*h*d;
    ctx.drawImage(landmarks,sx,sy,w*d,h*d,x-ox,y-oy,w,h);
  }
  ctx.restore();
}

function paint(cam,w,h,scale,srcImage){
  const cw=round(w*scale),ch=round(h*scale);
  if(!cam||!el||!ctx||!(cw>0&&ch>0)||!(cam.k>0))return;
  if(el.width!==cw||el.height!==ch){
    el.width=cw;el.height=ch;
  }
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,el.width,el.height);
  if(!U.s)return;
  if(cam.landmarks)roofs();
  const hour=hourNow(),map=cam.landmarks&&!!landmarks&&roofed===hour,fair=hour==='night',wet=hour==='rain',fast=isFast();
  const k=cam.k,pad=48;
  ctx.setTransform(k*scale,0,0,k*scale,(w/2-cam.x*k)*scale,(h/2-cam.y*k)*scale);
  ctx.imageSmoothingEnabled=false;
  if(isCalm()){
    if(map)paintLandmarks(k*scale);
    const near=(x,y,m)=>abs(x-cam.x)<w/2/k+m&&abs(y-cam.y)<h/2/k+m;
    C.studio.exact(()=>L.beachgoers(ctx,null,k,near,null,map));
    return;
  }
  const live=init(),S=sprites(),SA=getSoftAssets(),t=time;
  const hasSrc=Boolean(srcImage&&srcImage.width>0&&srcImage.height>0);
  const ix=hasSrc?srcImage.width/width:0,iy=hasSrc?srcImage.height/height:0;
  const vx0=cam.x-w/(2*k)-pad,vx1=cam.x+w/(2*k)+pad;
  const vy0=cam.y-h/(2*k)-pad,vy1=cam.y+h/(2*k)+pad;
  const inView=(x,y,m=0)=>x>=vx0-m&&x<=vx1+m&&y>=vy0-m&&y<=vy1+m;

  paintWater(vx0,vx1,vy0,vy1,k,inView,hour,fast);
  L.wildlife(ctx,t,inView,drawRing);
  L.boats(ctx,t,inView,fair,SA);
  // 2. Farm pond 3D-shaded wildlife: Koi fish, lily-pad rings, frog, duck family, dragonflies.
  if(inView(213,142,120)){
    for(const fk of live.koi){
      const a=t*fk.spd+fk.ph,x=fk.cx+cos(a)*fk.rx,y=fk.cy+sin(a)*fk.ry;
      if(shore(x,y*2)>-8)continue;
      const right=-sin(a)*fk.spd>=0,fr=floor(t*4+fk.ph)%2;
      const img=(fk.gold?(right?S.koiGoldR:S.koiGoldL):(right?S.koiCalicoR:S.koiCalicoL))[fr];
      ctx.globalAlpha=.82;
      drawSprite(img,x,y,.6);
      ctx.globalAlpha=1;
      if(sin(t*.55+fk.ph*2)>.94){
        ctx.globalAlpha=.55;drawRing(x,y,4+((t*9)%7),'#f2fffb');ctx.globalAlpha=1;
      }
    }
    for(let i=0;i<LILY_PADS.length;i++){
      const [lx,ly]=LILY_PADS[i];
      if(!inView(lx,ly,20))continue;
      const f=(t*.4+i*.29)%1;
      ctx.globalAlpha=(1-f)*.32;drawRing(lx,ly,3+f*6,'#e2fbf7');ctx.globalAlpha=1;
    }
    const frogHop=t%6.5;
    if(frogHop<.65){
      const f2=frogHop/.65,fx=107+f2*13,fy=130+f2*6-sin(f2*PI)*8;
      drawSprite(S.frogLeap,fx,fy,.7);
      if(f2>.82){ctx.globalAlpha=.5;drawRing(120,136,2+(f2-.82)*20,'#e8fff9');ctx.globalAlpha=1}
    }else if(inView(107,130,18)){
      drawSprite(S.frogSit,107,130,.7);
    }
    // A ring stays where each paddle stroke touched the pond. The family
    // follows the same curve through the turns, even when swimming away.
    const da=t*.24;
    const trail=[da,da-.38,da-.7].map((a,i)=>{
      const right=sin(a)<0,frames=i?(right?S.ducklingR:S.ducklingL):(right?S.duckR:S.duckL);
      for(let j=0;j<2;j++){
        const age=(t*.64+i*.19+j*.5)%1,back=a-.24*(age/.64+.18);
        ctx.globalAlpha=(1-age)*.56;
        drawRing(210+cos(back)*31,148+sin(back)*13,(i?2.1:3.2)+age*6,'#e2fbf7');
      }
      return {img:frames[floor(t*3+i*.5)%2],x:210+cos(a)*31,y:147+sin(a)*13};
    });
    ctx.globalAlpha=1;
    for(const unit of trail.sort((a,b)=>a.y-b.y))drawSprite(unit.img,unit.x,unit.y,.68);
    for(const df of live.dragonflies){
      const a=t*df.spd+df.ph,x=df.cx+cos(a)*df.rx,y=df.cy+sin(a*1.7)*df.ry-8;
      const right=-sin(a)*df.spd>=0,fr=sin(t*28+df.ph)>0?0:1;
      drawSprite((right?S.dflyR:S.dflyL)[fr],x,y,.65);
    }
  }

  paintSpectators(inView,D.css(hour),k*scale);

  // 3. Smooth shade beneath each passing cumulus cloud.
  if(!fair&&!wet)L.shade(ctx,t,k,inView,SA);

  // 4. Real county.png wind-displaced wheat diamonds, tree canopies & subtle 3D grass tufts.
  if(hasSrc){
    const stripStep=fast?5:2.5;
    for(const wp of live.wheat){
      if(!inView(wp.x,wp.y,max(wp.w,wp.h)))continue;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(wp.pts[0][0],wp.pts[0][1]);
      for(let j=1;j<4;j++)ctx.lineTo(wp.pts[j][0],wp.pts[j][1]);
      ctx.closePath();
      ctx.clip();
      const stripH=stripStep;
      for(let rowY=wp.y0;rowY<wp.y0+wp.h;rowY+=stripH){
        const wave=sin(rowY*.095+wp.x*.045-t*2.6)*(.65+.35*sin(t*.5+wp.ph));
        const dx=snap(wave*1.3),dy=snap(max(0,wave)*.4);
        sampleStrip(srcImage,wp.x0,rowY,wp.w,stripH,dx,dy,ix,iy);
      }
      const span=wp.w+wp.h;
      for(let i=0;i<2;i++){
        const f=(t*.26+wp.ph/TAU+i*.5)%1,off=f*span;
        ctx.fillStyle=fair?'rgba(15,24,48,.1)':'rgba(116,62,18,.12)';
        ctx.beginPath();ctx.moveTo(wp.x0+off-wp.h*.55-12,wp.y0-4);ctx.lineTo(wp.x0+off-wp.h*.55-2,wp.y0-4);ctx.lineTo(wp.x0+off+wp.h*.45-2,wp.y0+wp.h+4);ctx.lineTo(wp.x0+off+wp.h*.45-12,wp.y0+wp.h+4);ctx.closePath();ctx.fill();
        ctx.fillStyle=fair?'rgba(220,235,255,.08)':'rgba(255,250,198,.16)';
        ctx.beginPath();ctx.moveTo(wp.x0+off-wp.h*.55,wp.y0-4);ctx.lineTo(wp.x0+off-wp.h*.55+11,wp.y0-4);ctx.lineTo(wp.x0+off+wp.h*.45+11,wp.y0+wp.h+4);ctx.lineTo(wp.x0+off+wp.h*.45,wp.y0+wp.h+4);ctx.closePath();ctx.fill();
      }
      ctx.restore();
    }
    for(const [tx,ty,size,pine] of live.trees){
      if(!inView(tx,ty,34*size))continue;
      ctx.save();ctx.beginPath();
      let yTop,yBot,xLeft,wBox;
      if(pine){
        yTop=ty-43*size;yBot=ty-16*size;const hw=9*size;xLeft=tx-hw;wBox=hw*2;
        ctx.moveTo(tx,yTop);ctx.lineTo(tx+hw,yBot);ctx.lineTo(tx-hw,yBot);
      }else{
        const cy=ty-25.5*size,rx=10.5*size,ry=11*size;
        yTop=cy-ry;yBot=cy+ry;xLeft=tx-rx;wBox=rx*2;
        ctx.ellipse(tx,cy,rx,ry,0,0,TAU);
      }
      ctx.closePath();ctx.clip();
      const hBox=yBot-yTop,stripH=stripStep;
      for(let rowY=yTop;rowY<yBot;rowY+=stripH){
        const hw2=.22+.78*(1-(rowY-yTop)/hBox);
        const dx=snap(gustAt(tx,rowY,t)*hw2*1.1);
        sampleStrip(srcImage,xLeft,rowY,wBox,stripH,dx,0,ix,iy);
      }
      ctx.restore();
      const gust=gustAt(tx,ty,t);
      if(!fair&&gust>.82){
        ctx.fillStyle='rgba(228,244,148,.65)';
        const gx=snap(tx-(pine?2.5:6)*size+gust*1.1),gy=snap(ty-(pine?36:31)*size);
        ctx.fillRect(gx,gy,1,1);
        ctx.fillRect(snap(gx+4*size),snap(gy+3*size),1,1);
      }
    }
    // Subtle real county.png flag cloth flutter (replaces flat colored rectangles).
    const flagCol=fast?4:2;
    for(const [fx,fy,fw,fh] of FLAGS){
      if(!inView(fx,fy,22))continue;
      const x0=fx-fw/2,y0=fy-fh/2;
      for(let col=0;col<fw;col+=flagCol){
        const dy=snap(sin(t*5.4-col*.55+fx*.1)*.75);
        sampleStrip(srcImage,x0+col,y0,flagCol,fh,0,dy,ix,iy);
      }
    }
  }
  for(const [tx,ty,ph] of live.tufts){
    if(!inView(tx,ty,16))continue;
    const frame=gustAt(tx,ty,t)+sin(t*1.8+ph)*.3>0?1:0;
    drawSprite(S.tuft[frame],tx,ty,.74);
  }

  // 5. Refined landmarks: Nest-only chimney smoke, blossoms, fountain rings, cinema trapezoid, clock.
  ctx.imageSmoothingEnabled=true;
  for(const [cx,cy,cs] of CHIMNEYS){
    if(!inView(cx,cy,65))continue;
    for(let i=0;i<6;i++){
      const f=(t*.38+i/6)%1;
      const x=cx+f*16*cs+sin(t*1.3+i*1.9)*2.5,y=cy-f*32*cs;
      const sz=(5+f*11)*cs;
      ctx.globalAlpha=(1-f)*.85;
      ctx.drawImage(SA.smoke,x-sz/2,y-sz/2,sz,sz*.84);
    }
    ctx.globalAlpha=1;
  }
  ctx.imageSmoothingEnabled=false;
  if(inView(NEST_TREE[0],NEST_TREE[1],85)){
    for(let i=0;i<20;i++){
      const f=(t*.23+i*.051)%1;
      const x=NEST_TREE[0]-26+hash(i,1,42)*58+sin(t*1.8+i)*12+f*16;
      const y=NEST_TREE[1]-10+f*64;
      ctx.globalAlpha=min(1,f*5,(1-f)*3)*.9;
      ctx.fillStyle=i%3?'#ff9eb0':'#fff5ea';
      ctx.fillRect(snap(x),snap(y),2,1);
    }
    ctx.globalAlpha=1;
  }
  for(const [fx,fy,by] of FOUNTAINS){
    if(!inView(fx,by,44))continue;
    for(let i=0;i<3;i++){
      const f=(t*.85+i*.33)%1;
      ctx.globalAlpha=(1-f)*.58;drawRing(fx,by,3+f*11,'#e8fffc');
    }
    ctx.globalAlpha=.85;
    for(let i=0;i<4;i++){
      const ph=t*3.2+i*1.57;
      if(sin(ph)>0){
        ctx.fillStyle='#f4fffd';
        ctx.fillRect(snap(fx+cos(i*1.57)*3),snap(fy+6+sin(ph)*1.5),1,1);
      }
    }
    ctx.globalAlpha=1;
  }
  // Clean tapered cinema projector cone (replaces staircase box beam).
  if(inView(CINEMA_SCREEN[0],CINEMA_SCREEN[1],68)){
    const beamA=fair?.26:.085;
    const flick=.84+.16*sin(t*19.3)*sin(t*7.1);
    const grad=ctx.createLinearGradient(CINEMA_PROJ[0],CINEMA_PROJ[1],CINEMA_SCREEN[0],CINEMA_SCREEN[1]);
    grad.addColorStop(0,`rgba(255,238,176,${beamA*flick})`);
    grad.addColorStop(1,`rgba(255,238,176,${beamA*flick*.25})`);
    ctx.fillStyle=grad;
    ctx.beginPath();
    ctx.moveTo(CINEMA_PROJ[0]-1,CINEMA_PROJ[1]-1);
    ctx.lineTo(CINEMA_PROJ[0]+1,CINEMA_PROJ[1]+1);
    ctx.lineTo(CINEMA_SCREEN[0]+16,CINEMA_SCREEN[1]+8);
    ctx.lineTo(CINEMA_SCREEN[0]-16,CINEMA_SCREEN[1]-12);
    ctx.closePath();
    ctx.fill();
    for(let i=-4;i<=4;i++){
      const lit=(floor(t*4)+i+4)%3===0;
      ctx.fillStyle=lit?'#fffad0':'#d88028';
      ctx.fillRect(snap(CINEMA_SCREEN[0]+i*4-4),snap(CINEMA_SCREEN[1]-14+i*1.6),1.5,1.5);
      ctx.fillRect(snap(CINEMA_SCREEN[0]+i*4-4),snap(CINEMA_SCREEN[1]+10+i*1.6),1.5,1.5);
    }
  }
  if(map)paintLandmarks(k*scale);
  const {CLOCK,SPIRE,VANE,EGG_CUP}=map?mapDetails:details;
  if(inView(CLOCK[0],CLOCK[1],65)){
    const hand=4.5*M.landmarks.league[map?'scale':'focus'];
    const angle=t*.65,hx=CLOCK[0]+sin(angle)*hand,hy=CLOCK[1]-cos(angle)*hand;
    ctx.fillStyle='#201b34';
    ctx.fillRect(snap(hx),snap(hy),1.5,1.5);
    ctx.fillRect(snap((CLOCK[0]+hx)/2),snap((CLOCK[1]+hy)/2),1,1);
    if(sin(t*1.2)>.88)drawStar(SPIRE[0],SPIRE[1],3,'#fffad2');
  }
  if(inView(VANE[0],VANE[1],30)&&sin(t*1.35+1.2)>.84)drawStar(VANE[0],VANE[1],2.5,'#fff9b8');
  if(inView(EGG_CUP[0],EGG_CUP[1],38)){
    if(sin(t*1.8)>.76)drawStar(EGG_CUP[0]-3,EGG_CUP[1]-4,3,'#fffad2');
    if(sin(t*1.8+2.1)>.84)drawStar(EGG_CUP[0]+4,EGG_CUP[1]+1,2,'#ffe46b');
  }
  for(let i=0;i<MARKET_SPOTS.length;i++){
    const [mx,my]=MARKET_SPOTS[i];
    if(!inView(mx,my,30))continue;
    const a=t*(2.4+i*.3)+i*1.7,bx=mx+cos(a)*10,by=my+sin(a*2)*5;
    ctx.fillStyle='#ffcf24';ctx.fillRect(snap(bx),snap(by),2,1);
    ctx.fillStyle='#2b1c17';ctx.fillRect(snap(bx+1),snap(by),1,1);
    if(sin(t*29+i)>0){ctx.fillStyle='#ffffff';ctx.fillRect(snap(bx),snap(by-1),2,1)}
  }

  L.roads(ctx,t,k,inView,map);
  L.beachgoers(ctx,t,k,inView,drawRing,map);

  // 6. 3D-shaded wildlife: Barn cat, garden rabbits, songbirds, butterflies & soaring gulls.
  const cat=live.cat;
  if(inView(cat.x,cat.y,26)){
    const img=cat.state==='nap'?S.catNap:cat.state==='sit'?(cat.facing>0?S.catSitR:S.catSitL):(cat.facing>0?S.catWalkR:S.catWalkL)[floor(cat.walkPhase)%2];
    drawSprite(img,cat.x,cat.y,.74);
    if(cat.state==='nap'){
      const zf=(t*.55)%1;
      ctx.globalAlpha=sin(zf*PI)*.8;ctx.fillStyle='#fffad8';
      ctx.fillRect(snap(cat.x+3+zf*3),snap(cat.y-8-zf*6),2,1);ctx.globalAlpha=1;
    }else if(cat.state==='sit'){
      const tw=sin(t*3.2)*2;
      ctx.fillStyle='#dd5921';ctx.fillRect(snap(cat.x-cat.facing*4+tw),snap(cat.y-2),1.5,3);
    }
  }
  for(const rb of live.rabbits){
    let x=rb.x,y=rb.y,hop=0;
    if(rb.moving){x=rb.x+(rb.tx-rb.x)*rb.t;y=rb.y+(rb.ty-rb.y)*rb.t-sin(rb.t*PI)*6;hop=1}
    if(inView(x,y,24))drawSprite((rb.facing>0?S.rabbitR:S.rabbitL)[hop],x,y,.76);
  }
  for(const b of live.songbirds){
    const arc=b.flying?sin(b.flightT*PI)*24:0,x=b.x,y=b.y-arc;
    if(!inView(x,y,28))continue;
    const set=b.species==='robin'?(b.facing>0?S.robinR:S.robinL):(b.facing>0?S.blueR:S.blueL);
    let img;
    if(b.flying){
      ctx.fillStyle='rgba(20,38,34,.22)';ctx.fillRect(snap(b.x+4),snap(b.y+2),4,1.5);
      img=sin(t*14+b.phase)>0?set.flyUp:set.flyDown;
    }else img=sin(t*3.2+b.phase)>.86?set.hop:set.perch;
    drawSprite(img,x,y,.72);
  }
  for(const bf of live.butterflies){
    if(!inView(bf.x,bf.y,22))continue;
    const flapSpeed=bf.resting?2.8:16,frame=sin(t*flapSpeed+bf.phase)>0?0:1;
    const lift=bf.resting?0:sin(t*9+bf.phase)*2.2;
    drawSprite(S.bfly[bf.kind][frame],bf.x,bf.y-lift,.7);
  }
  for(const fl of live.flocks){
    const a0=t*fl.spd+fl.ph;
    for(let j=0;j<fl.n;j++){
      const off=j*.09,x=fl.cx+cos(a0-off)*fl.rx+(j===1?-8:0),y=fl.cy+sin(a0-off)*fl.ry+(j>0?7:0);
      if(!inView(x,y,30))continue;
      const right=-sin(a0-off)*fl.spd>=0;
      const glide=sin(t*.75+fl.ph+j)>.35;
      const img=(right?S.gullR:S.gullL)[glide?1:(sin(t*9+fl.ph+j)>0?0:1)];
      drawSprite(img,x,y,.65);
    }
  }

  L.balloons(ctx,t,k,inView,fair,SA);
  L.clouds(ctx,t,k,inView,fair);

  // 7. Seasonal cosmetic weather layer (0 Spring blossoms, 1 Summer fireflies/motes, 2 Autumn leaves, 3 Winter snow).
  const seasonIdx=((U.s?.season||1)-1)%4,vw=vx1-vx0,vh=vy1-vy0,densityScale=fast?.5:1;
  if(!isCalm()&&vw>0&&vh>0){
    if(seasonIdx===0){
      const count=max(6,round(min(34,max(14,round(vw/26)))*densityScale));
      for(let i=0;i<count;i++){
        const f=(t*.16+hash(i,4,401))%1;
        const x=vx0+mod(hash(i,5,401)*vw+sin(t*1.1+i)*22+f*48,vw);
        const y=vy0+f*vh;
        ctx.globalAlpha=min(1,f*4,(1-f)*3)*.78;
        ctx.fillStyle=i%3===0?'#fff4e8':i%2?'#ffc4d1':'#ffa8be';
        ctx.fillRect(snap(x),snap(y),2,1.5);
        if(i%3===0)ctx.fillRect(snap(x+1),snap(y-1),1,1);
      }
      ctx.globalAlpha=1;
    }else if(seasonIdx===1){
      const count=max(6,round(min(28,max(12,round(vw/32)))*densityScale));
      for(let i=0;i<count;i++){
        const ph=t*1.3+i*2.07,g=.5+.5*sin(ph);
        const x=vx0+mod(hash(i,1,402)*vw+sin(t*.42+i)*20,vw);
        const y=vy0+mod(hash(i,2,402)*vh+cos(t*.36+i)*14,vh);
        ctx.globalAlpha=g*.45;ctx.fillStyle='#ffe89a';
        ctx.fillRect(snap(x-1),snap(y-1),3,3);
        ctx.globalAlpha=g*.85;ctx.fillStyle='#fffbe0';
        ctx.fillRect(snap(x),snap(y),1.5,1.5);
      }
      ctx.globalAlpha=1;
    }else if(seasonIdx===3){
      const count=max(10,round(min(54,max(20,round(vw/18)))*densityScale));
      for(let i=0;i<count;i++){
        const f=(t*(.22+hash(i,6,404)*.14)+hash(i,7,404))%1;
        const x=vx0+mod(hash(i,8,404)*vw+sin(t*.9+i*1.3)*14-f*20,vw);
        const y=vy0+f*vh;
        ctx.globalAlpha=min(1,f*5,(1-f)*4)*.82;
        ctx.fillStyle=i%4===0?'#e6f4ff':'#ffffff';
        ctx.fillRect(snap(x),snap(y),i%5===0?2:1.5,i%5===0?2:1.5);
      }
      ctx.globalAlpha=1;
    }
  }
  const leafCount=min(live.trees.length,round((seasonIdx===2?42:wet?18:36)*densityScale));
  for(let i=0;i<leafCount;i++){
    const [lx,ly]=live.trees[i],ph=i*1.91,f=(t*.2+ph/TAU)%1;
    const x=lx+sin(t*1.5+ph)*15+f*26,y=ly-24+f*44;
    if(!inView(x,y,10))continue;
    ctx.globalAlpha=min(1,f*4,(1-f)*3)*.86;
    ctx.fillStyle=seasonIdx===2?(i%3===0?'#c94b29':i%2?'#e08e2c':'#b85d19'):(i%3===1?'#7db943':i%3===2?'#d79330':'#59a53e');
    ctx.fillRect(snap(x),snap(y),2,1);
    ctx.fillStyle=seasonIdx===2?(i%2?'#ffd278':'#ffad66'):(i%3===2?'#ffe98e':'#b5e15e');
    ctx.fillRect(snap(x),snap(y),1,1);
  }
  ctx.globalAlpha=1;

  // 8. Drifting mist at dawn, rain on Mud days, and the lights of Fair night.
  if(hour==='dawn'){
    const first=U.s.day===1;
    for(let i=0;i<(first?9:4);i++){
      const w=(230+hash(i,3,606)*150),h=w*.3,x=left+mod(hash(i,1,606)*width+t*(5+hash(i,4,606)*5),width+w)-w/2;
      const y=top+90+hash(i,2,606)*(height-190)+sin(t*.13+i)*7;
      if(!inView(x,y,w/2))continue;
      ctx.globalAlpha=(first?.62:.4)*min(1,(x+w/2-left)/w,(left+width+w/2-x)/w)*(.8+.2*sin(t*.21+i*2));
      if(ctx.globalAlpha>0)ctx.drawImage(SA.mist,snap(x-w/2),snap(y-h/2),w,h);
    }
    ctx.globalAlpha=1;
  }
  if(wet&&vw>0&&vh>0){
    // Two depths of rain, and rings where it lands.
    const count=round(min(260,max(110,vw/3.4))*densityScale);
    for(let i=0;i<count;i++){
      const near=i%3===0,f=(t*(near?2.6:1.9)+hash(i,1,303))%1,n=floor(t*(near?2.6:1.9)+hash(i,1,303));
      const x=vx0+hash(i,n,303)*(vw+40),y=vy0+hash(i,n,304)*vh,fall=(1-f)*(near?120:90);
      if(f<.86){
        ctx.fillStyle=near?'rgba(236,247,255,.78)':'rgba(220,238,252,.5)';
        for(let j=0;j<(near?4:3);j++)ctx.fillRect(snap(x+fall*.24+j*.6),snap(y-fall-j*2.5),.5,2.5);
      }else{ctx.globalAlpha=(1-f)*5;drawRing(x,y,1.5+(f-.86)*22,'#e8faff');ctx.globalAlpha=1}
    }
  }
  if(fair){
    L.beam(ctx,t,inView,SA);
    L.fireworks(ctx,t,inView);
    // The lamps are already lit in the picture. Let their glow breathe.
    ctx.imageSmoothingEnabled=true;
    for(const [lx,ly] of LAMPS){
      if(!inView(lx,ly,32))continue;
      ctx.globalAlpha=.22+.16*sin(t*2.3+lx*.3);
      ctx.drawImage(SA.halo,lx-32,ly-24,64,48);
    }
    ctx.imageSmoothingEnabled=false;ctx.globalAlpha=1;
  }
  if(fair||hour==='dusk'){
    const fireflyCount=fast||!fair?16:32;
    for(let i=0;i<fireflyCount;i++){
      const ph=t*1.75+i*2.19,glow=sin(ph);
      if(glow<0)continue;
      const fx=left+hash(i,1,808)*width+sin(t*.48+i)*24;
      const fy=top+hash(i,2,808)*height+cos(t*.4+i*1.3)*15;
      if(!inView(fx,fy,14))continue;
      ctx.globalAlpha=glow*.4;ctx.fillStyle='#ffda46';ctx.fillRect(snap(fx-2),snap(fy-2),5,5);
      ctx.globalAlpha=glow*.95;ctx.fillStyle='#fff8a6';ctx.fillRect(snap(fx),snap(fy),1.5,1.5);
    }
    ctx.globalAlpha=1;
  }
}

function render(){
  if(!getView)return;
  const v=getView();
  if(v)paint(v.cam,v.w,v.h,v.scale,v.image);
}

function advance(dt){
  if(!el||!getView||isCalm()||document.getElementById('popup')?.open)return;
  time+=dt;updateActors(dt);render();
}

let primeSwatch=null,swatchTimer=0,sheetTimer=0;
function stop(){
  if(raf){cancelAnimationFrame(raf);raf=0}
  clearTimeout(swatchTimer);clearTimeout(sheetTimer);swatchTimer=sheetTimer=0;
  if(primeSwatch){primeSwatch.remove();primeSwatch=null}
  getView=null;seaView='';seaTime=-1;
  if(el&&ctx){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,el.width,el.height)}
}

// A graphics card prepares a small program the first time it meets each kind of
// drawing, and stops everything while it does. Meet them all during the first
// load, when there is nothing moving yet to interrupt.
function prime(){
  const page=document.createElement('canvas'),dab=document.createElement('canvas');
  page.width=page.height=dab.width=dab.height=256;
  const g=page.getContext('2d'),d=dab.getContext('2d');
  d.fillStyle='#fff';d.fillRect(0,0,99,99);
  const shape=path=>{g.save();g.beginPath();path();g.clip();g.drawImage(dab,0,0,90,90);g.restore()};
  const fade=(blend,make)=>{
    const c=make();c.addColorStop(0,'#fff');c.addColorStop(.4,'#fff8');c.addColorStop(1,'#fff0');
    g.globalCompositeOperation=blend;g.fillStyle=c;g.fillRect(0,0,99,99);
    g.beginPath();g.moveTo(3,3);g.lineTo(90,30);g.lineTo(30,90);g.closePath();g.fill();
    g.globalCompositeOperation='source-over';
  };
  for(const smooth of [false,true]){
    g.imageSmoothingEnabled=smooth;
    g.globalAlpha=1;g.drawImage(dab,0,0,90,70);
    g.globalAlpha=.5;g.drawImage(dab,0,0,300,300);
    g.globalAlpha=1;
    shape(()=>g.ellipse(50,50,30,40,0,0,TAU));
    shape(()=>{g.moveTo(9,9);g.lineTo(90,30);g.lineTo(40,80);g.closePath()});
  }
  g.save();g.beginPath();g.rect(0,0,99,99);g.rect(20,20,30,30);g.clip('evenodd');
  g.fillStyle=g.createPattern(dab,'repeat');g.fillRect(0,0,99,99);g.restore();
  g.fillStyle=g.createPattern(dab,'repeat');g.fillRect(0,0,99,99);
  g.beginPath();g.moveTo(3,3);g.lineTo(90,30);g.lineTo(30,90);g.closePath();g.fillStyle='#1238';g.fill();
  fade('source-over',()=>g.createLinearGradient(0,0,90,40));
  fade('source-over',()=>g.createRadialGradient(50,50,3,50,50,90));
  fade('lighter',()=>g.createRadialGradient(50,50,3,50,50,90));
  // The lights and shadows of a race.
  fade('screen',()=>g.createLinearGradient(0,0,90,40));
  for(const blend of ['multiply','destination-out','destination-in','screen']){
    g.globalCompositeOperation=blend;
    g.fillStyle='#adb8ed';g.fillRect(0,0,50,50);g.drawImage(dab,0,0,60,60);
  }
  // Shadows are drawn large, softly scaled, and cut to the wall they fall on.
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='medium';g.fillStyle='#1c2440';
  for(const blend of ['multiply','screen','source-in','source-over'])for(const alpha of [1,.5]){
    g.globalCompositeOperation=blend;g.globalAlpha=alpha;
    g.drawImage(dab,0,0,90,70);g.fillRect(0,0,50,50);
    g.save();g.scale(-1,1);g.beginPath();g.rect(-80.5,3.5,60,60);g.clip();g.drawImage(dab,-90,0,90,70);g.restore();
    g.beginPath();g.moveTo(3,3);g.lineTo(90,30);g.lineTo(40,40);g.lineTo(30,90);g.closePath();g.fill();
  }
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  ctx.drawImage(page,0,0,1,1);
  // The panels and boards of the other screens use fades the farm does not.
  // Show one of each for a moment, a few pixels wide and behind the scenery.
  // Square and rounded boxes count as different drawings, so show both.
  const swatch=document.createElement('div');
  swatch.setAttribute('aria-hidden','true');
  swatch.style.cssText='position:fixed;left:0;top:0;display:flex;z-index:-1;pointer-events:none';
  for(const fill of ['linear-gradient(#18291677,#221812b5)','linear-gradient(#ffe78a,#eda935)',
    'linear-gradient(90deg,#fff3a8 50%,#482215 50%)','linear-gradient(90deg,#fff3a8 40%,#0000 40% 60%,#482215 60%)',
    'repeating-linear-gradient(90deg,#fff3a8 0 2px,#482215 2px 4px)','repeating-conic-gradient(#ffd67a 0 15deg,#ffe7a6 15deg 30deg)'
  ])for(const round of [0,4]){
    const chip=document.createElement('i');
    chip.style.cssText='width:12px;height:16px;border-radius:'+round+'px;background:'+fill;
    swatch.append(chip);
  }
  // The map's icons have a hard shadow, and those of closed places are gray.
  for(const filter of ['drop-shadow(0 2px 0 #231c2ed4)','grayscale(1)']){
    const icon=document.createElement('i');
    icon.style.cssText='width:12px;height:12px;border-radius:4px;background:#eda935;filter:'+filter;
    swatch.append(icon);
  }
  primeSwatch=swatch;
  document.body.append(swatch);
  swatchTimer=setTimeout(()=>{swatchTimer=0;if(primeSwatch===swatch){swatch.remove();primeSwatch=null}},2500);
}
let settled=false;
function startLoop(viewFn){
  if(raf||!viewFn||isCalm()||document.hidden||!el.isConnected)return;
  last=performance.now();
  function tick(now){
    if(getView!==viewFn||!el.isConnected||isCalm()||document.hidden){
      raf=0;
      if(getView===viewFn&&el.isConnected&&isCalm())render();
      return;
    }
    const interval=isFast()?1000/12:1000/24;
    if(document.getElementById('popup')?.open||U.playing?.())last=now;
    else if(now-last>=interval){
      const dt=min(.1,(now-last)/1000);
      time+=dt;updateActors(dt);last=now;
      // A moving camera already paints every frame, and a race's start line hides
      // the whole map, so there is nothing to paint here in either case.
      if(!getView()?.resting)render();
    }
    raf=requestAnimationFrame(tick);
  }
  raf=requestAnimationFrame(tick);
}
function sync(viewFn){
  if(raf){cancelAnimationFrame(raf);raf=0}
  getView=viewFn;
  if(!isCalm()){
    if(!settled){
      settled=true;prime();
      sheetTimer=setTimeout(()=>{sheetTimer=0;if(getView&&!isCalm())C.studio.idle(()=>{roofs();crowds()})},1500);
    }
    init();getWaterAssets();L.prepare(getSoftAssets());
  }
  render();
  if(!viewFn||isCalm())return;
  startLoop(viewFn);
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(raf){cancelAnimationFrame(raf);raf=0}}
  else if(getView&&!isCalm())startLoop(getView);
});

if(typeof window!=='undefined'){
  const prevAdvance=window.advanceTime;
  window.advanceTime=ms=>{
    if(prevAdvance)prevAdvance(ms);
    if(Number.isFinite(ms))advance(max(0,min(30000,ms))/1000);
  };
}

C.ambience={sync,paint,stop,advance,burst};
})();
