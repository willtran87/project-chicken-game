// Living county world layer rendered over the cached terrain and beneath
// interactive landmarks. Uses precomputed pixel-accurate water masks, seamless
// periodic pixel-art water tiles (ocean swell, braided downstream creek, and
// lapping shoreline foam), pixel-continuous isometric ripples, real county.png
// wind displacement for wheat diamonds, tree canopies, and waving flags, smooth
// cumulus cloud shadows, feathered lantern halos, and cached 3D-shaded SDF
// wildlife sprites. Purely cosmetic: never mutates career state.
(() => {
'use strict';
const C=CTL,U=C.ui,M=C.countyModel,{towns,villages,width,height,left,top,shore,riverX,plots}=M;
const {P,world,hash,makeRng}=C.countyArt;
const {sin,cos,PI,abs,min,max,floor,round,sqrt,hypot}=Math;
const TAU=PI*2,snap=n=>round(n*2)/2;
const el=document.getElementById('living'),ctx=el.getContext('2d');

// Reusable scratch buffers for Fair-night tinting and viewport-masked water compositing.
const scratch=document.createElement('canvas');
scratch.width=max(420,...M.crowd.tiles.map(r=>r[2]*C.countyArt.iso.density));
scratch.height=max(260,...M.crowd.tiles.map(r=>r[3]*C.countyArt.iso.density));
const sctx=scratch.getContext('2d');
const wbuf=document.createElement('canvas');wbuf.width=720;wbuf.height=480;
const wctx=wbuf.getContext('2d');
const spectators=new Image();

let time=0,raf=0,last=0,getView=null,worldData=null,cache=null,waterAssets=null,softAssets=null;

// Exact projected world coordinates derived from the 3D building models.
const LAMPS=[
  [-327,-257.8],[-169,-257.8],[-364,-204.8],[-132,-204.8],[-413.7,-240.5], // Nest
  [-325,274.2],[-167,274.2],[-362,327.2],[-130,327.2], // Market
  [253,292.2],[411,292.2],[216,345.2],[448,345.2],[444,284.1],[499.1,311.7], // Club
  [194,-251.8],[398,-251.8],[218,-317.8],[374,-317.8] // League
];
const WINDOWS=[
  [-123.8,-55.5,6,8],[-88.5,-73.2,6,8],[-106.1,-91.8,7,7], // Barn
  [128,-74.4,5,6], // Windmill
  [-402.4,-247.1,9,7],[-281,-305.9,6,8],[-215,-317.6,6,8], // Nest
  [314.9,254.1,7,10],[370.4,240.4,7,10], // Club lodge
  [270.7,-314.6,6,9],[283.8,-318.3,6,9],[327.6,-330.3,6,9],[340.7,-334,6,9],[440,-282.6,7,9] // League
];
// Cloth bounding rects [cx, cy, w, h] over actual flags for subtle county.png flutter.
const FLAGS=[
  [257.4,-317.4,18,13],[360.7,-345.9,18,13],
  [98.9,-353.9,16,13],[493.1,-353.9,16,13],
  [237.5,178.3,16,13],[426.5,178.3,16,13],
  [279.1,242.8,16,13],[392,214.8,16,13]
];
const FOUNTAINS=[[145,205.8,223.9],[519,205.8,223.9]];
// Only the Nest porch has a real stone chimney; Clubhouse lodge has none.
const CHIMNEYS=[[-419.4,-285,1.05]];
const NEST_TREE=[-95,-277];
const CINEMA_SCREEN=[494.2,283.1];
const CINEMA_PROJ=[476.5,307.5];
const CLOCK=[310.5,-350.7];
const SPIRE=[301.3,-396.7];
const VANE=[-141.4,-149.6];
const EGG_CUP=[608,-24.9];
const MARKET_SPOTS=[[-433,196.4],[-59,196.4],[-246,290],[-195,280],[-297,280]];
const BRIDGES=[[249.8,22.3],[34.6,-249.5],[155.6,-123.5],[6.6,371.9]];
const BRIDGE_MASKS=[
  [237.6,13.2,PI/4],[34.6,-251.2,-PI/4],[155.6,-125.2,-PI/4],[6.6,370.2,PI/4]
];
const underBridge=(x,y)=>BRIDGE_MASKS.some(([cx,cy,yaw])=>{
  const wx=x-cx,wz=(y-cy)*2,c=cos(yaw),s=sin(yaw);
  const lx=wx*c-wz*s,lz=wx*s+wz*c;
  return abs(lx)<58&&abs(lz)<21;
});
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
  [-154.6,-132.8],[-119.4,-115.1],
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
  softAssets={cloud:cl,halo:hl,smoke:sm};
  return softAssets;
}

// Precompute coarse-to-fine pixel-accurate water masks (840x520 = 0.5 px per world unit)
// and seamless 8-frame periodic pixel-art water tiles matching P.lake.
function getWaterAssets(){
  if(waterAssets)return waterAssets;
  const MW=840,MH=520,step=2; // 1 mask px = 2x2 world units
  const mk=()=>document.createElement('canvas');
  const cOcean=mk(),cCreek=mk(),cFoam=mk();
  cOcean.width=cCreek.width=cFoam.width=MW;
  cOcean.height=cCreek.height=cFoam.height=MH;
  const oCtx=cOcean.getContext('2d'),rCtx=cCreek.getContext('2d'),fCtx=cFoam.getContext('2d');
  const oImg=oCtx.createImageData(MW,MH),rImg=rCtx.createImageData(MW,MH),fImg=fCtx.createImageData(MW,MH);
  const oBuf=new Uint32Array(oImg.data.buffer),rBuf=new Uint32Array(rImg.data.buffer),fBuf=new Uint32Array(fImg.data.buffer);
  const WHITE=0xffffffff;

  // Coarse 8x8 block culling keeps exact mask generation under ~15ms.
  // cOcean = cutout mask (LAND + BRIDGES + CREEK) used with destination-out so ocean
  // tiles seamlessly past the atlas edges with zero rectangular border cutoff!
  const B=8;
  for(let by=0;by<MH;by+=B){
    const wyCenter=top+(by+B*.5)*step;
    for(let bx=0;bx<MW;bx+=B){
      const wxCenter=left+(bx+B*.5)*step;
      const dC=shore(wxCenter,wyCenter*2);
      if(dC>26){
        for(let y=by;y<min(MH,by+B);y++)oBuf.fill(WHITE,y*MW+bx,y*MW+min(MW,bx+B));
        continue;
      }
      const inPondC=hypot(wxCenter-213,(wyCenter-148)*2)<78;
      const nearRiverC=abs(wxCenter-riverX(wyCenter))<34;
      const nearBridgeC=BRIDGE_MASKS.some(([cx,cy])=>abs(wxCenter-cx)<74&&abs(wyCenter-cy)<46);
      if(dC<-26&&!nearRiverC&&!nearBridgeC)continue;
      for(let y=by;y<min(MH,by+B);y++){
        const wy=top+(y+.5)*step;
        const rx=riverX(wy);
        const rowOff=y*MW;
        for(let x=bx;x<min(MW,bx+B);x++){
          const wx=left+(x+.5)*step;
          const d=shore(wx,wy*2);
          const idx=rowOff+x;
          if(d>=-2.5||(nearBridgeC&&underBridge(wx,wy))){
            oBuf[idx]=WHITE;
            continue;
          }
          const inPond=inPondC||hypot(wx-213,(wy-148)*2)<78;
          const isCreek=!inPond&&abs(wx-rx)<26&&d>-28;
          if(isCreek){
            rBuf[idx]=WHITE;
            oBuf[idx]=WHITE;
          }
          if(d>-4.8&&d<-2.2)fBuf[idx]=WHITE;
        }
      }
    }
  }
  oCtx.putImageData(oImg,0,0);rCtx.putImageData(rImg,0,0);fCtx.putImageData(fImg,0,0);

  // Subtle horizontal P.lake pixel-art wave colors matching county-model.js sea().
  const rgba=(r,g,b,a)=>((a&255)<<24)|((b&255)<<16)|((g&255)<<8)|(r&255);
  const TROUGH=rgba(19,54,91,42);     // #13365b subtle swell band
  const MID=rgba(21,117,146,56);      // #157592 gentle eddy shade
  const AQUA=rgba(70,195,193,64);     // #46c3c1 mid-aqua wavelet
  const CREST=rgba(122,218,199,78);   // #7adac7 delicate wave ridge
  const FOAM=rgba(247,255,241,118);   // #f7fff1 delicate surf tip

  const FRAMES=8;
  // 1. Ocean & Pond crisp, wide horizontal 16-bit pixel-art wavelets (128x64, zero blotches!).
  const oceanFrames=[];
  for(let f=0;f<FRAMES;f++){
    const c=mk();c.width=128;c.height=64;
    const cx=c.getContext('2d'),im=cx.createImageData(128,64),px=new Uint32Array(im.data.buffer);
    const phi=f*TAU/FRAMES;
    for(let y=0;y<64;y+=2){
      const rowHash=hash(y,7,91);
      const waveLen=8+floor(rowHash*14);
      const period=32+floor(hash(y,11,91)*3)*32;
      const offset=floor(hash(y,3,91)*128);
      const rowPhase=rowHash*TAU;
      const pulse=.5+.5*sin(phi+rowPhase);
      if(pulse<.2)continue;
      const activeLen=max(3,round(waveLen*pulse));
      const rowColor=pulse>.84?CREST:pulse>.55?AQUA:TROUGH;
      for(let x=0;x<128;x++){
        const local=((x+offset)%period+period)%period;
        if(local<activeLen){
          px[y*128+x]=rowColor;
          // Crisp 1px top highlight on brightest calm swells.
          if(pulse>.88&&local>1&&local<activeLen-2&&y>0)px[(y-1)*128+x]=rgba(177,238,218,74);
        }
      }
    }
    cx.putImageData(im,0,0);
    oceanFrames.push(c);
  }

  // 2. Creek braided downstream current ripples (64x96, scrolls vertically in Y).
  const streamFrames=[];
  for(let f=0;f<FRAMES;f++){
    const c=mk();c.width=64;c.height=96;
    const cx=c.getContext('2d'),im=cx.createImageData(64,96),px=new Uint32Array(im.data.buffer);
    const phi=f*TAU/FRAMES;
    for(let y=0;y<96;y++){
      const v=y*TAU/96;
      for(let x=0;x<64;x++){
        const u=x*TAU/64;
        // Organic braided flow ridges that curve naturally along the stream.
        const braid=sin(u*2+sin(v*2-phi)*1.4)*.45
                   +sin(u*3-v*1+phi)*.25
                   +cos(u*1+v*3-phi*2+.8)*.25;
        const eddy=sin(v*2+u*1-phi)*.5+.5;
        const val=braid*eddy;
        const idx=y*64+x;
        if(val>.52)px[idx]=FOAM;
        else if(val>.34)px[idx]=CREST;
        else if(val>.18)px[idx]=AQUA;
        else if(val<-.28)px[idx]=MID;
      }
    }
    cx.putImageData(im,0,0);
    streamFrames.push(c);
  }

  // 3. Shoreline organic pulsing surf froth (64x64).
  const foamFrames=[];
  for(let f=0;f<FRAMES;f++){
    const c=mk();c.width=64;c.height=64;
    const cx=c.getContext('2d'),im=cx.createImageData(64,64),px=new Uint32Array(im.data.buffer);
    const phi=f*TAU/FRAMES;
    for(let y=0;y<64;y++){
      const v=y*TAU/64;
      for(let x=0;x<64;x++){
        const u=x*TAU/64;
        const s=sin(u*3+v*2-phi)*.4+sin(u*2-v*3+phi*2)*.35+cos(u*5+v*4+phi)*.25;
        const idx=y*64+x;
        if(s>.38)px[idx]=FOAM;
        else if(s>.12)px[idx]=CREST;
        else if(s>-.08)px[idx]=AQUA;
      }
    }
    cx.putImageData(im,0,0);
    foamFrames.push(c);
  }

  waterAssets={MW,MH,step,oceanPond:cOcean,creek:cCreek,shoreFoam:cFoam,oceanFrames,streamFrames,foamFrames};
  return waterAssets;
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
  const w=img.width/2,h=img.height/2;
  ctx.drawImage(img,snap(x-w/2),snap(y-h*anchorY),w,h);
}

// Exact integer-scanline 1px hollow isometric ellipse (zero polka dots!).
function drawRing(x,y,rx,color){
  const ry=max(1.5,rx*.46),cx=snap(x),cy=snap(y);
  const segs=max(12,round(rx*3));
  ctx.fillStyle=color;
  const iRx=round(rx*2),iRy=round(ry*2);
  for(let i=-iRy;i<=iRy;i++){
    const f=i/(iRy||1),e=round(iRx*sqrt(max(0,1-f*f)));
    const py=cy+i*.5;
    if(abs(i)===iRy){ctx.fillRect(cx-e*.5,py,max(.5,e),0.5)}
    else{
      const nf=min(1,(abs(i)+1)/(iRy||1)),ne=round(iRx*sqrt(max(0,1-nf*nf)));
      const w=max(.5,(e-ne)*.5+.5);
      ctx.fillRect(cx-e*.5,py,w,.5);
      ctx.fillRect(cx+e*.5-w,py,w,.5);
    }
  }
  void segs;
}

function drawStar(x,y,s,col){
  const u=snap(x),v=snap(y);
  ctx.fillStyle=col;
  ctx.fillRect(u-s,v,s*2+1,1);
  ctx.fillRect(u,v-s,1,s*2+1);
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

function prepareTinted(src,x0,y0,w,h,ix,iy){
  const sx=max(0,(x0-left)*ix),sy=max(0,(y0-top)*iy);
  const sw=min(src.width-sx,w*ix),sh=min(src.height-sy,h*iy);
  if(sw<=0||sh<=0||sw>scratch.width||sh>scratch.height)return false;
  tintCrop(src,sx,sy,sw,sh);
  return true;
}
function tintCrop(src,sx,sy,sw,sh,masked=false){
  sctx.globalCompositeOperation='source-over';
  sctx.clearRect(0,0,sw,sh);
  sctx.drawImage(src,sx,sy,sw,sh,0,0,sw,sh);
  sctx.globalCompositeOperation='multiply';
  sctx.fillStyle='#adb8ed';
  sctx.fillRect(0,0,sw,sh);
  // Restore the transparent gaps in the crowd so the track shows through.
  if(masked){
    sctx.globalCompositeOperation='destination-in';
    sctx.drawImage(src,sx,sy,sw,sh,0,0,sw,sh);
  }
  sctx.globalCompositeOperation='source-over';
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
  const clouds=[
    {ox:0,oy:120,w:240,h:112,spd:14},
    {ox:540,oy:340,w:290,h:132,spd:11.5},
    {ox:1120,oy:210,w:220,h:104,spd:16},
    {ox:320,oy:740,w:270,h:124,spd:13}
  ];

  worldData={wheat,trees:validTrees,tufts,songbirds,rabbits,cat,butterflies,koi,dragonflies,flocks,clouds};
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
  if(U.prefs.calm||!worldData)return;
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

function weather(){
  if(!U.s)return 'Dry';
  const f=U.fixture?.();
  if(!f)return 'Dry';
  return C.courses[f.course]?.ground||'Dry';
}

// Fast pixel-masked periodic water compositing using one reusable offscreen buffer.
function paintWater(vx0,vx1,vy0,vy1,fair){
  const WA=getWaterAssets();
  const fullW=vx1-vx0,fullH=vy1-vy0;
  const bw=max(1,min(720,round(fullW))),bh=max(1,min(480,round(fullH)));
  if(wbuf.width!==bw||wbuf.height!==bh){wbuf.width=bw;wbuf.height=bh}
  const fIdx=floor(time*4.8)%8;
  const fSlow=floor(time*2.6)%8;
  wctx.imageSmoothingEnabled=false;

  // Map atlas mask coordinates into the full viewport buffer (zero edge cutoff!).
  const mX0=max(0,(vx0-left)/WA.step),mY0=max(0,(vy0-top)/WA.step);
  const mX1=min(WA.MW,(vx1-left)/WA.step),mY1=min(WA.MH,(vy1-top)/WA.step);
  const mW=mX1-mX0,mH=mY1-mY0;
  const toBufX=wx=>(wx-vx0)/fullW*bw,toBufY=wy=>(wy-vy0)/fullH*bh;

  // Pass A: Seamless horizontal pixel-art ocean & pond wavelets extending past atlas borders.
  const oTile=WA.oceanFrames[fSlow],ow=oTile.width,oh=oTile.height;
  wctx.globalCompositeOperation='source-over';
  wctx.clearRect(0,0,bw,bh);
  const oxA=(((-vx0+time*8)%ow)+ow)%ow-ow;
  const oyA=(((-vy0+sin(time*.4)*3)%oh)+oh)%oh-oh;
  for(let y=oyA;y<bh;y+=oh)for(let x=oxA;x<bw;x+=ow)wctx.drawImage(oTile,x,y);
  if(mW>1&&mH>1){
    const dX=toBufX(left+mX0*WA.step),dY=toBufY(top+mY0*WA.step);
    const dW=mW*WA.step/fullW*bw,dH=mH*WA.step/fullH*bh;
    wctx.globalCompositeOperation='destination-out';
    wctx.drawImage(WA.oceanPond,mX0,mY0,mW,mH,dX,dY,dW,dH);
  }
  ctx.globalAlpha=fair?.48:.78;
  ctx.drawImage(wbuf,0,0,bw,bh,vx0,vy0,fullW,fullH);
  ctx.globalAlpha=1;

  if(mW<=1||mH<=1)return;
  const dstX=left+mX0*WA.step,dstY=top+mY0*WA.step,dstW=mW*WA.step,dstH=mH*WA.step;

  // Pass B: Braided downstream creek current following the bend of riverX(y).
  const sTile=WA.streamFrames[fIdx],tw=sTile.width,th=sTile.height;
  wctx.globalCompositeOperation='source-over';
  wctx.clearRect(0,0,bw,bh);
  const flowY=(time*26)%th;
  const strip=6;
  for(let y=0;y<bh;y+=strip){
    const wy=dstY+y/bh*dstH;
    const ox=round(riverX(wy)-dstX);
    const tx0=((ox%tw)+tw)%tw-tw;
    const srcY=((round(y-flowY)%th)+th)%th;
    const hTake=min(strip,th-srcY);
    for(let x=tx0;x<bw;x+=tw){
      wctx.drawImage(sTile,0,srcY,tw,hTake,x,y,tw,strip);
    }
  }
  wctx.globalCompositeOperation='destination-in';
  wctx.drawImage(WA.creek,mX0,mY0,mW,mH,0,0,bw,bh);
  ctx.globalAlpha=fair?.55:.86;
  ctx.drawImage(wbuf,0,0,bw,bh,dstX,dstY,dstW,dstH);
  ctx.globalAlpha=1;

  // Pass C: Subtle organic pulsing shoreline surf froth hugging every cove, pond rim, and creek bank.
  wctx.globalCompositeOperation='source-over';
  wctx.clearRect(0,0,bw,bh);
  const fTile=WA.foamFrames[fIdx],fw=fTile.width,fh=fTile.height;
  const fx0=(((sin(time*1.1)*2.5)%fw)+fw)%fw-fw;
  const fy0=(((cos(time*.95)*1.5)%fh)+fh)%fh-fh;
  for(let y=fy0;y<bh;y+=fh)for(let x=fx0;x<bw;x+=fw)wctx.drawImage(fTile,x,y);
  wctx.globalCompositeOperation='destination-in';
  wctx.drawImage(WA.shoreFoam,mX0,mY0,mW,mH,0,0,bw,bh);
  ctx.globalAlpha=fair?.42:.62;
  ctx.drawImage(wbuf,0,0,bw,bh,dstX,dstY,dstW,dstH);
  ctx.globalAlpha=1;
}

// Only changed pixels are in the sheet. The terrain holds a complete still
// crowd for reduced motion, initial loading and offline image fallback.
function paintSpectators(inView,fair,pixelScale){
  const {tiles,frames,columns,w,h}=M.crowd,d=C.countyArt.iso.density;
  const f=floor(time*10)%frames,ox=f%columns*w,oy=floor(f/columns)*h;
  for(const [x,y,sw,sh,u,v] of tiles){
    if(!inView(x+sw/2,y+sh/2,max(sw,sh)/2))continue;
    if(!spectators.src)spectators.src='./assets/spectators.png';
    if(!spectators.naturalWidth)return;
    const sx=(ox+u)*d,sy=(oy+v)*d,pw=sw*d,ph=sh*d;
    ctx.imageSmoothingEnabled=pixelScale<1.65;
    if(fair){
      tintCrop(spectators,sx,sy,pw,ph,true);
      ctx.drawImage(scratch,0,0,pw,ph,x,y,sw,sh);
    }else ctx.drawImage(spectators,sx,sy,pw,ph,x,y,sw,sh);
    ctx.imageSmoothingEnabled=false;
  }
}

function paint(cam,w,h,scale,srcImage){
  if(!cam||!el)return;
  if(el.width!==round(w*scale)||el.height!==round(h*scale)){
    el.width=round(w*scale);el.height=round(h*scale);
  }
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,el.width,el.height);
  if(U.prefs.calm||!U.s)return;

  const D=init(),S=sprites(),SA=getSoftAssets(),t=time,fair=U.s.phase==='fair',mode=weather();
  const ix=srcImage?srcImage.width/width:0,iy=srcImage?srcImage.height/height:0;
  const k=cam.k,pad=48;
  const vx0=cam.x-w/(2*k)-pad,vx1=cam.x+w/(2*k)+pad;
  const vy0=cam.y-h/(2*k)-pad,vy1=cam.y+h/(2*k)+pad;
  const inView=(x,y,m=0)=>x>=vx0-m&&x<=vx1+m&&y>=vy0-m&&y<=vy1+m;

  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.translate(w/2-cam.x*k,h/2-cam.y*k);
  ctx.scale(k,k);
  ctx.imageSmoothingEnabled=false;

  // 1. Masked seamless periodic water (ocean/pond swell, braided creek, lapping shore foam).
  paintWater(vx0,vx1,vy0,vy1,fair);

  // Crisp pixel-continuous eddy ripples just downstream of bridges.
  for(const [bx,by] of BRIDGES){
    if(!inView(bx,by,30))continue;
    for(let i=0;i<2;i++){
      const f=(t*.75+i*.5)%1;
      ctx.globalAlpha=(1-f)*.42;
      drawRing(bx+(i-.5)*6,by+f*11,2.5+f*6.5,'#e2fbf7');
    }
    ctx.globalAlpha=1;
  }

  // 2. Farm pond 3D-shaded wildlife: Koi fish, lily-pad rings, frog, duck family, dragonflies.
  if(inView(213,142,120)){
    for(const fk of D.koi){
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
    const da=t*.24,dx=210+cos(da)*31,dy=147+sin(da)*13;
    const dir=-sin(da)>=0?1:-1,bob=floor(t*3)%2;
    const trail=[
      {img:(dir>0?S.duckR:S.duckL)[bob],x:dx,y:dy},
      {img:(dir>0?S.ducklingR:S.ducklingL)[bob],x:210+cos(da-.28)*31,y:147+sin(da-.28)*13},
      {img:(dir>0?S.ducklingR:S.ducklingL)[1-bob],x:210+cos(da-.5)*31,y:147+sin(da-.5)*13}
    ];
    for(let idx=0;idx<trail.length;idx++){
      const unit=trail[idx],wf=(t*1.05+idx*.33)%1;
      ctx.globalAlpha=(1-wf)*.38;
      drawRing(unit.x-dir*(3+wf*5),unit.y+1.5,2.5+wf*4.5,'#e2fbf7');
      ctx.globalAlpha=1;
      drawSprite(unit.img,unit.x,unit.y,.68);
    }
    for(const df of D.dragonflies){
      const a=t*df.spd+df.ph,x=df.cx+cos(a)*df.rx,y=df.cy+sin(a*1.7)*df.ry-8;
      const right=-sin(a)*df.spd>=0,fr=sin(t*28+df.ph)>0?0:1;
      drawSprite((right?S.dflyR:S.dflyL)[fr],x,y,.65);
    }
  }

  paintSpectators(inView,fair,k*scale);

  // 3. Smooth multi-lobe cumulus cloud shadows (no blocky staircase ovals).
  if(!fair){
    ctx.imageSmoothingEnabled=true;
    for(const cl of D.clouds){
      const x=left+((cl.ox+t*cl.spd)%(width+380))-190;
      const y=top+((cl.oy+t*cl.spd*.28)%(height+240))-120;
      if(!inView(x,y,cl.w*.6))continue;
      ctx.drawImage(SA.cloud,x-cl.w/2,y-cl.h/2,cl.w,cl.h);
    }
    ctx.imageSmoothingEnabled=false;
  }

  // 4. Real county.png wind-displaced wheat diamonds, tree canopies & subtle 3D grass tufts.
  if(srcImage){
    for(const wp of D.wheat){
      if(!inView(wp.x,wp.y,max(wp.w,wp.h)))continue;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(wp.pts[0][0],wp.pts[0][1]);
      for(let j=1;j<4;j++)ctx.lineTo(wp.pts[j][0],wp.pts[j][1]);
      ctx.closePath();
      ctx.clip();
      const useTint=fair&&prepareTinted(srcImage,wp.x0,wp.y0,wp.w,wp.h,ix,iy);
      const src=useTint?scratch:srcImage,stripH=2.5;
      for(let rowY=wp.y0;rowY<wp.y0+wp.h;rowY+=stripH){
        const wave=sin(rowY*.095+wp.x*.045-t*2.6)*(.65+.35*sin(t*.5+wp.ph));
        const dx=snap(wave*1.3),dy=snap(max(0,wave)*.4);
        if(useTint)ctx.drawImage(src,0,(rowY-wp.y0)*iy,wp.w*ix,stripH*iy,snap(wp.x0+dx),snap(rowY+dy),wp.w,stripH);
        else sampleStrip(srcImage,wp.x0,rowY,wp.w,stripH,dx,dy,ix,iy);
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
    for(const [tx,ty,size,pine] of D.trees){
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
      const hBox=yBot-yTop,stripH=2.5;
      const useTint=fair&&prepareTinted(srcImage,xLeft,yTop,wBox,hBox,ix,iy);
      for(let rowY=yTop;rowY<yBot;rowY+=stripH){
        const hw2=.22+.78*(1-(rowY-yTop)/hBox);
        const dx=snap(gustAt(tx,rowY,t)*hw2*1.1);
        if(useTint)ctx.drawImage(scratch,0,(rowY-yTop)*iy,wBox*ix,stripH*iy,snap(xLeft+dx),snap(rowY),wBox,stripH);
        else sampleStrip(srcImage,xLeft,rowY,wBox,stripH,dx,0,ix,iy);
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
    for(const [fx,fy,fw,fh] of FLAGS){
      if(!inView(fx,fy,22))continue;
      const x0=fx-fw/2,y0=fy-fh/2;
      const useTint=fair&&prepareTinted(srcImage,x0,y0,fw,fh,ix,iy);
      for(let col=0;col<fw;col+=2){
        const dy=snap(sin(t*5.4-col*.55+fx*.1)*.75);
        if(useTint)ctx.drawImage(scratch,col*ix,0,2*ix,fh*iy,snap(x0+col),snap(y0+dy),2,fh);
        else sampleStrip(srcImage,x0+col,y0,2,fh,0,dy,ix,iy);
      }
    }
  }
  for(const [tx,ty,ph] of D.tufts){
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
  if(inView(CLOCK[0],CLOCK[1],65)){
    const angle=t*.65,hx=CLOCK[0]+sin(angle)*4.5,hy=CLOCK[1]-cos(angle)*4.5;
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

  // 6. 3D-shaded wildlife: Barn cat, garden rabbits, songbirds, butterflies & soaring gulls.
  const cat=D.cat;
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
  for(const rb of D.rabbits){
    let x=rb.x,y=rb.y,hop=0;
    if(rb.moving){x=rb.x+(rb.tx-rb.x)*rb.t;y=rb.y+(rb.ty-rb.y)*rb.t-sin(rb.t*PI)*6;hop=1}
    if(inView(x,y,24))drawSprite((rb.facing>0?S.rabbitR:S.rabbitL)[hop],x,y,.76);
  }
  for(const b of D.songbirds){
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
  for(const bf of D.butterflies){
    if(!inView(bf.x,bf.y,22))continue;
    const flapSpeed=bf.resting?2.8:16,frame=sin(t*flapSpeed+bf.phase)>0?0:1;
    const lift=bf.resting?0:sin(t*9+bf.phase)*2.2;
    drawSprite(S.bfly[bf.kind][frame],bf.x,bf.y-lift,.7);
  }
  for(const fl of D.flocks){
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

  // 7. Seasonal cosmetic weather layer (0 Spring blossoms, 1 Summer fireflies/motes, 2 Autumn leaves, 3 Winter snow).
  const seasonIdx=((U.s?.season||1)-1)%4;
  if(!U.prefs.calm){
    if(seasonIdx===0){
      const count=min(34,max(14,round((vx1-vx0)/26)));
      for(let i=0;i<count;i++){
        const f=(t*.16+hash(i,4,401))%1;
        const x=vx0+((hash(i,5,401)*(vx1-vx0)+sin(t*1.1+i)*22+f*48)%(vx1-vx0));
        const y=vy0+f*(vy1-vy0);
        ctx.globalAlpha=min(1,f*4,(1-f)*3)*.78;
        ctx.fillStyle=i%3===0?'#fff4e8':i%2?'#ffc4d1':'#ffa8be';
        ctx.fillRect(snap(x),snap(y),2,1.5);
        if(i%3===0)ctx.fillRect(snap(x+1),snap(y-1),1,1);
      }
      ctx.globalAlpha=1;
    }else if(seasonIdx===1){
      const count=min(28,max(12,round((vx1-vx0)/32)));
      for(let i=0;i<count;i++){
        const ph=t*1.3+i*2.07,g=.5+.5*sin(ph);
        const x=vx0+((hash(i,1,402)*(vx1-vx0)+sin(t*.42+i)*20)%(vx1-vx0));
        const y=vy0+((hash(i,2,402)*(vy1-vy0)+cos(t*.36+i)*14)%(vy1-vy0));
        ctx.globalAlpha=g*.45;ctx.fillStyle='#ffe89a';
        ctx.fillRect(snap(x-1),snap(y-1),3,3);
        ctx.globalAlpha=g*.85;ctx.fillStyle='#fffbe0';
        ctx.fillRect(snap(x),snap(y),1.5,1.5);
      }
      ctx.globalAlpha=1;
    }else if(seasonIdx===3){
      const count=min(54,max(20,round((vx1-vx0)/18)));
      for(let i=0;i<count;i++){
        const f=(t*(.22+hash(i,6,404)*.14)+hash(i,7,404))%1;
        const x=vx0+((hash(i,8,404)*(vx1-vx0)+sin(t*.9+i*1.3)*14-f*20+(vx1-vx0))%(vx1-vx0));
        const y=vy0+f*(vy1-vy0);
        ctx.globalAlpha=min(1,f*5,(1-f)*4)*.82;
        ctx.fillStyle=i%4===0?'#e6f4ff':'#ffffff';
        ctx.fillRect(snap(x),snap(y),i%5===0?2:1.5,i%5===0?2:1.5);
      }
      ctx.globalAlpha=1;
    }
  }
  const leafCount=min(D.trees.length,seasonIdx===2?42:mode==='Dry'?36:26);
  for(let i=0;i<leafCount;i++){
    const [lx,ly]=D.trees[i],ph=i*1.91,f=(t*.2+ph/TAU)%1;
    const x=lx+sin(t*1.5+ph)*15+f*26,y=ly-24+f*44;
    if(!inView(x,y,10))continue;
    ctx.globalAlpha=min(1,f*4,(1-f)*3)*.86;
    ctx.fillStyle=seasonIdx===2?(i%3===0?'#c94b29':i%2?'#e08e2c':'#b85d19'):(i%3===1?'#7db943':i%3===2?'#d79330':'#59a53e');
    ctx.fillRect(snap(x),snap(y),2,1);
    ctx.fillStyle=seasonIdx===2?(i%2?'#ffd278':'#ffad66'):(i%3===2?'#ffe98e':'#b5e15e');
    ctx.fillRect(snap(x),snap(y),1,1);
  }
  ctx.globalAlpha=1;

  // 8. Subtle warm late-afternoon light kiss on Days 6–7, rain on Mud days, glow on Fair night.
  if(!fair&&U.s.day>=6){
    ctx.fillStyle='rgba(255,196,102,.045)';
    ctx.fillRect(vx0,vy0,vx1-vx0,vy1-vy0);
  }
  if(mode==='Mud'&&!fair){
    const count=min(68,max(26,round((vx1-vx0)/12)));
    ctx.fillStyle='rgba(222,245,255,.52)';
    for(let i=0;i<count;i++){
      const f=(t*2.4+hash(i,1,303))%1;
      const rx=vx0+((hash(i,2,303)*(vx1-vx0)-f*44+(vx1-vx0))%(vx1-vx0));
      const ry=vy0+f*(vy1-vy0);
      ctx.fillRect(snap(rx),snap(ry),1,5);
      ctx.fillRect(snap(rx-1),snap(ry+4),1,2.5);
      if(f>.88){ctx.globalAlpha=(1-f)*4;drawRing(rx-1,ry+6,2+(f-.88)*16,'#e8faff');ctx.globalAlpha=1}
    }
  }
  if(fair){
    for(const [wx,wy,ww,wh] of WINDOWS){
      if(!inView(wx,wy,ww+10))continue;
      const glow=.78+.12*sin(t*3.1+wx);
      ctx.fillStyle=`rgba(255,208,104,${.42*glow})`;ctx.fillRect(snap(wx-ww/2-2.5),snap(wy-wh/2-2.5),ww+5,wh+5);
      ctx.fillStyle=`rgba(255,246,190,${.8*glow})`;ctx.fillRect(snap(wx-ww/2),snap(wy-wh/2),ww,wh);
    }
    ctx.imageSmoothingEnabled=true;
    for(const [lx,ly] of LAMPS){
      if(!inView(lx,ly,32))continue;
      const pulse=.92+.08*sin(t*4.2+lx*.3);
      ctx.drawImage(SA.halo,lx-32*pulse,ly-24*pulse,64*pulse,48*pulse);
    }
    ctx.imageSmoothingEnabled=false;
    for(let i=0;i<32;i++){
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
  if(U.prefs.calm||document.getElementById('popup')?.open)return;
  time+=dt;updateActors(dt);render();
}

function stop(){
  if(raf){cancelAnimationFrame(raf);raf=0}
  getView=null;
  if(el){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,el.width,el.height)}
}

function sync(viewFn){
  if(raf){cancelAnimationFrame(raf);raf=0}
  getView=viewFn;
  if(!U.prefs.calm){init();getWaterAssets();getSoftAssets()}
  render();
  if(!viewFn||U.prefs.calm)return;
  last=performance.now();
  function tick(now){
    if(getView!==viewFn||!el.isConnected)return;
    if(document.hidden||document.getElementById('popup')?.open||U.playing())last=now;
    else if(now-last>=1000/24){
      const dt=min(.1,(now-last)/1000);
      time+=dt;updateActors(dt);last=now;render();
    }
    raf=requestAnimationFrame(tick);
  }
  raf=requestAnimationFrame(tick);
}

const prevAdvance=window.advanceTime;
window.advanceTime=ms=>{
  if(prevAdvance)prevAdvance(ms);
  if(Number.isFinite(ms))advance(max(0,min(30000,ms))/1000);
};

C.ambience={sync,paint,stop,advance,burst};
})();
