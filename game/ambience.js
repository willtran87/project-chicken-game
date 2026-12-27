// Living county layer rendered over the cached terrain and beneath interactive
// landmarks. Purely cosmetic: never mutates career state or blocks pointers.
(() => {
'use strict';
const C=CTL,U=C.ui,M=C.countyModel,{towns,villages,width,height,left,top,shore,riverX,plots}=M;
const {hash,makeRng}=C.countyArt;
const {sin,cos,PI,abs,min,max,floor,round,hypot}=Math;
const snap=n=>round(n*2)/2;
const el=document.getElementById('living'),ctx=el.getContext('2d');

let time=0,raf=0,last=0,getView=null,worldData=null;

// Exact projected coordinates computed from the 3D building models.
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
const FLAGS=[
  [257.4,-317.4,'#ef4541'],[360.7,-345.9,'#20aaa7'], // League hall
  [98.9,-353.9,'#ffc62c'],[493.1,-353.9,'#ffc62c'], // League plaza
  [237.5,178.3,'#ef4541'],[426.5,178.3,'#ef4541'], // Club standards
  [279.1,242.8,'#ef4541'],[392,214.8,'#ef4541'] // Club lodge standards
];
const FOUNTAINS=[[145,205.8,223.9],[519,205.8,223.9]];
const CHIMNEY=[-419.4,-285];
const NEST_TREE=[-95,-277];
const CINEMA_SCREEN=[494.2,283.1];
const CINEMA_PROJ=[476.5,307.5];
const CLOCK=[310.5,-350.7];
const SPIRE=[301.3,-396.7];
const VANE=[-141.4,-149.6];
const EGG_CUP=[608,-24.9];
const MARKET_SPOTS=[[-433,196.4],[-59,196.4],[-246,290],[-195,280],[-297,280]];

// Precompute shoreline foam, river current, ocean crests, wheat shimmer and leaf spots once.
function init(){
  if(worldData)return worldData;
  const rng=makeRng(40991);
  const foam=[],waves=[],river=[],wheat=[],leaves=[];

  // Coast and lake shoreline foam points.
  for(let y=top+8;y<top+height-8;y+=24){
    for(let x=left+8;x<left+width-8;x+=24){
      const d=shore(x,y*2);
      if(d>-4.5&&d<1.2){
        const nx=shore(x+4,y*2)-shore(x-4,y*2);
        const ny=shore(x,y*2+8)-shore(x,y*2-8);
        const l=hypot(nx,ny)||1;
        foam.push([x,y,-nx/l,-ny/l,rng()*PI*2]);
      }else if(d<-26&&rng()<.048){
        waves.push([x,y,rng()*PI*2,6+round(rng()*8)]);
      }
    }
  }
  // Thin out foam slightly for clean rhythm and cheap draws.
  const sparseFoam=foam.filter((_,i)=>i%2===0);

  // River current centerline from north to south.
  for(let y=-490;y<=485;y+=22){
    const x=riverX(y);
    if(shore(x,y*2)<-6)river.push([x,y,rng()*PI*2,rng()-.5]);
  }

  // Wheat fields from countyModel.plots plus the farm's own wheat beds.
  for(const [x,y,n,m,kind] of plots){
    if(kind===0)wheat.push([x,y,n*3,m*3,rng()*PI*2]);
  }
  wheat.push([-148,-166,54,63,0.4],[28,-159,63,51,1.9],[-193,155,69,60,3.2]);

  // Grove tree leaf emitters outside clearing zones.
  const inTown=(x,y)=>abs(x)<250&&abs(y)<160||hypot(x-608,y)<185||
    villages.some(id=>{const t=towns[id];return hypot(x-t.x,y-t.y)<170});
  for(let i=0;i<360&&leaves.length<38;i++){
    const x=left+width*rng(),y=top+height*rng();
    if(shore(x,y*2)>24&&!inTown(x,y))leaves.push([x,y,rng()*PI*2,i%3]);
  }

  // Soaring songbirds/seabirds following wide ellipses across the island.
  const birds=[
    {cx:-120,cy:-40,rx:310,ry:165,spd:.085,ph:0,col:'#fff5d2',edge:'#3b2a26'},
    {cx:260,cy:20,rx:360,ry:190,spd:-.072,ph:2.1,col:'#e8f4ff',edge:'#284359'},
    {cx:90,cy:-210,rx:280,ry:120,spd:.095,ph:4.0,col:'#fff5d2',edge:'#4a3228'},
    {cx:-310,cy:170,rx:240,ry:145,spd:-.08,ph:1.2,col:'#f4e9d8',edge:'#3b2a26'},
    {cx:520,cy:-140,rx:260,ry:140,spd:.09,ph:3.4,col:'#e8f4ff',edge:'#284359'},
    {cx:190,cy:240,rx:300,ry:155,spd:-.068,ph:5.1,col:'#fff5d2',edge:'#3b2a26'},
    {cx:-40,cy:90,rx:410,ry:210,spd:.058,ph:2.8,col:'#fff5d2',edge:'#4a3228'}
  ];

  // Peaceful sea sailboats outside the island coastlines.
  const boats=[
    {cx:890,cy:390,rx:95,ry:42,spd:.09,ph:0.5,sail:'#fffbea'},
    {cx:-520,cy:-360,rx:65,ry:38,spd:-.08,ph:2.6,sail:'#ffdf8e'}
  ];

  // Two gentle lake ducks paddling near the island pond (213, 148).
  const ducks=[
    {cx:210,cy:148,rx:26,ry:11,spd:.22,ph:0,col:'#fffbea'},
    {cx:220,cy:152,rx:18,ry:8,spd:-.19,ph:2.4,col:'#f4d590'}
  ];

  // Drifting daytime cloud shadows.
  const clouds=[
    {ox:0,oy:120,rx:160,ry:58,spd:14},
    {ox:540,oy:340,rx:200,ry:70,spd:11},
    {ox:1120,oy:210,rx:145,ry:50,spd:16},
    {ox:320,oy:740,rx:180,ry:62,spd:12.5},
    {ox:980,oy:690,rx:170,ry:56,spd:13.5}
  ];

  worldData={foam:sparseFoam,waves,river,wheat,leaves,birds,boats,ducks,clouds};
  return worldData;
}

function drawOval(x,y,rx,ry,color){
  ctx.fillStyle=color;
  const cx=snap(x),cy=snap(y),steps=max(2,min(6,floor(ry/6)||2));
  for(let i=-steps;i<=steps;i++){
    const f=i/(steps+.5),w=round(rx*Math.sqrt(max(0,1-f*f)));
    ctx.fillRect(cx-w,cy+round(i*ry/steps),w*2,max(1,round(ry/steps)));
  }
}

function drawRing(x,y,rx,color){
  const ry=max(1,rx*.5);
  ctx.fillStyle=color;
  const cx=snap(x),cy=snap(y),r=round(rx);
  ctx.fillRect(cx-r+1,cy-ry,max(1,r*2-2),1);
  ctx.fillRect(cx-r+1,cy+ry,max(1,r*2-2),1);
  ctx.fillRect(cx-r,cy-ry+1,1,max(1,ry*2-1));
  ctx.fillRect(cx+r-1,cy-ry+1,1,max(1,ry*2-1));
}

function drawStar(x,y,s,col){
  const u=snap(x),v=snap(y);
  ctx.fillStyle=col;
  ctx.fillRect(u-s,v,s*2+1,1);
  ctx.fillRect(u,v-s,1,s*2+1);
}

function weather(){
  if(!U.s)return 'Dry';
  const f=U.fixture?.();
  if(!f)return 'Dry';
  return C.courses[f.course]?.ground||'Dry';
}

function paint(cam,w,h,scale){
  if(!cam||!el)return;
  if(el.width!==round(w*scale)||el.height!==round(h*scale)){
    el.width=round(w*scale);el.height=round(h*scale);
  }
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,el.width,el.height);
  if(U.prefs.calm||!U.s)return;

  const D=init(),t=time,fair=U.s.phase==='fair',mode=weather();
  const k=cam.k;
  const pad=60;
  const vx0=cam.x-w/(2*k)-pad,vx1=cam.x+w/(2*k)+pad;
  const vy0=cam.y-h/(2*k)-pad,vy1=cam.y+h/(2*k)+pad;
  const inView=(x,y,m=0)=>x>=vx0-m&&x<=vx1+m&&y>=vy0-m&&y<=vy1+m;

  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.translate(w/2-cam.x*k,h/2-cam.y*k);
  ctx.scale(k,k);
  ctx.imageSmoothingEnabled=false;

  // 1. Ocean wave crests & lapping shoreline foam.
  ctx.fillStyle=fair?'rgba(142,216,228,.28)':'rgba(232,255,250,.48)';
  for(const [x,y,ph,len] of D.waves){
    if(!inView(x,y,16))continue;
    const p=t*.8+ph,drift=sin(p)*3;
    const a=.45+.55*sin(p*1.4);
    if(a<.25)continue;
    ctx.fillRect(snap(x+drift),snap(y),max(2,round(len*a)),1);
  }
  // Gentle wrapping glints in open sea beyond the island edges.
  ctx.fillStyle=fair?'rgba(160,224,236,.2)':'rgba(220,255,248,.34)';
  for(let i=0;i<22;i++){
    const sx=((floor(vx0/90)*90+i*137+t*6)%max(200,vx1-vx0))+vx0;
    const sy=((hash(i,3,9)*1040+top+t*2)%height)+top;
    if(sx<left+140&&sx>left-40||shore(sx,sy*2)<-45){
      const l=4+round(sin(t*1.2+i)*3);
      if(l>1)ctx.fillRect(snap(sx),snap(sy),l,1);
    }
  }
  // Shoreline foam pulses.
  ctx.fillStyle=fair?'rgba(195,232,240,.32)':'rgba(244,255,252,.58)';
  for(const [x,y,nx,ny,ph] of D.foam){
    if(!inView(x,y,10))continue;
    const wave=sin(t*1.6+ph);
    const ox=nx*(1+wave*1.5),oy=ny*(1+wave*1.5);
    const len=3+round((wave+1)*1.5);
    ctx.fillRect(snap(x+ox-len/2),snap(y+oy),len,1);
  }

  // 2. Flowing river current & lake ducks + ripples + sea sailboats.
  ctx.fillStyle=fair?'rgba(168,228,242,.36)':'rgba(236,255,252,.6)';
  for(const [x,y,ph,off] of D.river){
    if(!inView(x,y,16))continue;
    const f=(t*.55+ph/(2*PI))%1;
    const ry=y-11+f*22,rx=riverX(ry)+off*10;
    if(shore(rx,ry*2)<-6)ctx.fillRect(snap(rx-1),snap(ry),2,1);
  }
  // Lake center ripples near (213, 148).
  if(inView(213,148,55)){
    for(let i=0;i<3;i++){
      const f=(t*.35+i/3)%1;
      ctx.globalAlpha=(1-f)*.45;
      drawRing(202+i*14,142+i*8,2+f*11,fair?'#a8dce8':'#f2fffc');
    }
    ctx.globalAlpha=1;
    for(const dk of D.ducks){
      const a=t*dk.spd+dk.ph,x=dk.cx+cos(a)*dk.rx,y=dk.cy+sin(a)*dk.ry;
      const vx=-sin(a)*dk.spd,vy=cos(a)*dk.spd;
      const dir=vx>=0?1:-1;
      // Trailing V-wake.
      ctx.fillStyle='rgba(240,255,252,.42)';
      ctx.fillRect(snap(x-dir*4),snap(y+1),3,1);
      ctx.fillRect(snap(x-dir*7),snap(y+(vy>0?-1:2)),2,1);
      // Tiny pixel duck.
      ctx.fillStyle='#1f4a5c';ctx.fillRect(snap(x-2),snap(y),5,2);
      ctx.fillStyle=dk.col;ctx.fillRect(snap(x-2),snap(y-1),4,2);
      ctx.fillStyle='#2a7c45';ctx.fillRect(snap(x+dir*1),snap(y-2),2,1.5);
      ctx.fillStyle='#ffb929';ctx.fillRect(snap(x+dir*3),snap(y-1.5),1,1);
    }
  }
  // Tiny distant sailboats.
  for(const bt of D.boats){
    const a=t*bt.spd+bt.ph,x=bt.cx+cos(a)*bt.rx,y=bt.cy+sin(a)*bt.ry;
    if(!inView(x,y,24))continue;
    const bob=sin(t*2.4+bt.ph)*.8;
    const dir=-sin(a)*bt.spd>=0?1:-1;
    ctx.fillStyle='rgba(240,255,252,.45)';
    ctx.fillRect(snap(x-dir*9),snap(y+2),7,1);
    ctx.fillStyle='#6d382d';
    ctx.fillRect(snap(x-5),snap(y+bob),10,2);
    ctx.fillRect(snap(x-4),snap(y+bob+1),8,1);
    ctx.fillStyle='#3d221c';
    ctx.fillRect(snap(x),snap(y+bob-9),1,9);
    ctx.fillStyle=bt.sail;
    ctx.fillRect(snap(x+dir),snap(y+bob-8),dir*4,3);
    ctx.fillRect(snap(x+dir),snap(y+bob-5),dir*6,4);
    ctx.fillStyle='#d6322d';
    ctx.fillRect(snap(x+dir),snap(y+bob-9),dir*3,1);
  }

  // 3. Drifting daytime cloud shadows (very subtle depth & life).
  if(!fair){
    for(const cl of D.clouds){
      const x=left+((cl.ox+t*cl.spd)%(width+360))-180;
      const y=top+((cl.oy+t*cl.spd*.28)%(height+220))-110;
      if(!inView(x,y,cl.rx+10))continue;
      drawOval(x,y,cl.rx,cl.ry,'rgba(16,42,60,.055)');
    }
  }

  // 4. Wind waves shimmering across wheat fields.
  ctx.fillStyle=fair?'rgba(255,232,140,.14)':'rgba(255,248,176,.34)';
  for(const [x,y,fw,fh,ph] of D.wheat){
    if(!inView(x,y,max(fw,fh)))continue;
    for(let i=0;i<3;i++){
      const f=((t*.26+ph+i*.33)%1);
      const wx=x-fw*.38+f*fw*.76;
      const wy=y-fh*.18+(f-.5)*fh*.28+sin(f*PI*2+ph)*3;
      const len=round(6+sin(f*PI)*8);
      ctx.fillRect(snap(wx-len/2),snap(wy),len,1);
      ctx.fillRect(snap(wx-len/3),snap(wy+2),max(2,len-4),1);
    }
  }
  // Subtle daytime breeze curls sweeping across the island.
  if(!fair){
    ctx.fillStyle='rgba(255,255,244,.32)';
    for(let i=0;i<9;i++){
      const f=(t*.16+i*.117)%1;
      const x=left+((hash(i,1,71)*width+f*320)%width);
      const y=top+hash(i,2,71)*height+sin(f*PI*2+i)*5;
      if(!inView(x,y,24))continue;
      const alpha=sin(f*PI);
      if(alpha<.15)continue;
      ctx.globalAlpha=alpha*.6;
      const l=round(6+alpha*10);
      ctx.fillRect(snap(x),snap(y),l,1);
      ctx.fillRect(snap(x+l-2),snap(y-1),2,1);
    }
    ctx.globalAlpha=1;
  }

  // 5. Landmark-specific animated details.
  // 5a. Nest porch chimney smoke.
  if(inView(CHIMNEY[0],CHIMNEY[1],60)){
    for(let i=0;i<6;i++){
      const f=(t*.38+i/6)%1;
      const x=CHIMNEY[0]+f*14+sin(t*1.2+i*1.9)*2.5;
      const y=CHIMNEY[1]-f*28;
      const s=round(2+f*4.5);
      ctx.globalAlpha=(1-f)*.68;
      ctx.fillStyle=i%2?'#f1eee6':'#dcd6cf';
      ctx.fillRect(snap(x-s/2),snap(y-s/2),s,max(2,round(s*.75)));
    }
    ctx.globalAlpha=1;
  }
  // 5b. Nest flowering tree drifting cherry petals.
  if(inView(NEST_TREE[0],NEST_TREE[1],75)){
    for(let i=0;i<14;i++){
      const f=(t*.23+i*.073)%1;
      const x=NEST_TREE[0]-22+hash(i,1,42)*48+sin(t*1.8+i)*10+f*12;
      const y=NEST_TREE[1]-8+f*56;
      ctx.globalAlpha=min(1,f*5,(1-f)*3)*.9;
      ctx.fillStyle=i%3?'#ffb39a':'#fff5ea';
      ctx.fillRect(snap(x),snap(y),1.5,1);
    }
    ctx.globalAlpha=1;
  }
  // 5c. Clubhouse fountains: arcing water jets & basin splash rings.
  for(const [fx,fy,by] of FOUNTAINS){
    if(!inView(fx,by,40))continue;
    for(let i=0;i<2;i++){
      const f=(t*.85+i*.5)%1;
      ctx.globalAlpha=(1-f)*.65;
      drawRing(fx,by,3+f*9,'#d4fff8');
    }
    ctx.globalAlpha=.9;
    for(let i=0;i<10;i++){
      const f=(t*1.45+i*.1)%1;
      const dir=i%2?1:-1;
      const x=fx+dir*(1+f*11);
      const y=fy+4-sin(f*PI)*9+f*(by-fy-4);
      ctx.fillStyle=i%3?'#e8fffd':'#7adac7';
      ctx.fillRect(snap(x),snap(y),1,1.5);
    }
    ctx.globalAlpha=1;
  }
  // 5d. Clubhouse outdoor cinema: chasing marquee lights & projector beam.
  if(inView(CINEMA_SCREEN[0],CINEMA_SCREEN[1],65)){
    const beamA=fair?.19:.065;
    const flick=.82+.18*sin(t*19.3)*sin(t*7.1);
    ctx.fillStyle='rgba(255,232,160,'+(beamA*flick)+')';
    for(let i=0;i<7;i++){
      const f=i/6;
      const bx=CINEMA_PROJ[0]+(CINEMA_SCREEN[0]-CINEMA_PROJ[0])*f;
      const by=CINEMA_PROJ[1]+(CINEMA_SCREEN[1]-CINEMA_PROJ[1])*f;
      const w=2+f*20,hh=2+f*10;
      ctx.fillRect(snap(bx-w/2),snap(by-hh/2),w,hh);
    }
    for(let i=-4;i<=4;i++){
      const lit=(floor(t*4)+i+4)%3===0;
      ctx.fillStyle=lit?'#fff6b0':'#d88028';
      ctx.fillRect(snap(CINEMA_SCREEN[0]+i*4-4),snap(CINEMA_SCREEN[1]-14+i*1.6),1.5,1.5);
      ctx.fillRect(snap(CINEMA_SCREEN[0]+i*4-4),snap(CINEMA_SCREEN[1]+10+i*1.6),1.5,1.5);
    }
  }
  // 5e. League Square clock tower ticking hand & spire gleam.
  if(inView(CLOCK[0],CLOCK[1],65)){
    const angle=t*.55;
    const hx=CLOCK[0]+sin(angle)*4.5,hy=CLOCK[1]-cos(angle)*4.5;
    ctx.fillStyle='#201b34';
    ctx.fillRect(snap(hx),snap(hy),1.5,1.5);
    ctx.fillRect(snap((CLOCK[0]+hx)/2),snap((CLOCK[1]+hy)/2),1,1);
    if(sin(t*1.1)>.92)drawStar(SPIRE[0],SPIRE[1],3,'#fffad2');
  }
  // 5f. Waving flags across League Square and Clubhouse.
  for(const [fx,fy,col] of FLAGS){
    if(!inView(fx,fy,20))continue;
    const ripple=sin(t*4.5+fx*.1);
    const ox=ripple>0?1:0;
    ctx.fillStyle=col;
    ctx.fillRect(snap(fx+ox),snap(fy+round(ripple)),4,1.5);
    ctx.fillStyle='rgba(255,248,200,.55)';
    ctx.fillRect(snap(fx+2+ox),snap(fy+round(ripple)),2,1);
  }
  // 5g. Barn weathervane & Racetrack Golden Egg sparkles.
  if(inView(VANE[0],VANE[1],30)&&sin(t*1.35+1.2)>.88)drawStar(VANE[0],VANE[1],2.5,'#fff9b8');
  if(inView(EGG_CUP[0],EGG_CUP[1],35)){
    if(sin(t*1.6)>.8)drawStar(EGG_CUP[0]-3,EGG_CUP[1]-4,3,'#fffad2');
    if(sin(t*1.6+2.1)>.86)drawStar(EGG_CUP[0]+4,EGG_CUP[1]+1,2,'#ffe46b');
  }
  // 5h. Market buzzing bees & fluttering butterfly.
  for(let i=0;i<MARKET_SPOTS.length;i++){
    const [mx,my]=MARKET_SPOTS[i];
    if(!inView(mx,my,30))continue;
    const a=t*(2.2+i*.3)+i*1.7;
    const bx=mx+cos(a)*8,by=my+sin(a*2)*4;
    if(i%2===0){
      ctx.fillStyle='#ffcf24';ctx.fillRect(snap(bx),snap(by),1.5,1);
      ctx.fillStyle='#2b1c17';ctx.fillRect(snap(bx+1),snap(by),1,1);
      if(sin(t*28+i)>0){ctx.fillStyle='#ffffff';ctx.fillRect(snap(bx),snap(by-1),1.5,1)}
    }else{
      const open=sin(t*14+i)>0?2:1;
      ctx.fillStyle='#ffb946';ctx.fillRect(snap(bx-open),snap(by),open*2,1.5);
    }
  }

  // 6. Soaring sky birds with ground shadows.
  for(const bd of D.birds){
    const a=t*bd.spd+bd.ph;
    const x=bd.cx+cos(a)*bd.rx,y=bd.cy+sin(a)*bd.ry;
    if(!inView(x,y,28))continue;
    const glide=sin(t*.7+bd.ph)>.35;
    const flap=glide?0:round(sin(t*9.5+bd.ph)*2);
    // Ground shadow beneath the bird.
    ctx.fillStyle='rgba(20,38,34,.22)';
    ctx.fillRect(snap(x+10),snap(y+22),4,1.5);
    ctx.fillRect(snap(x+11),snap(y+22-flap*.5),2,1);
    // Bird wings + silhouette.
    ctx.fillStyle=bd.edge;
    ctx.fillRect(snap(x-3),snap(y+flap),2,1);
    ctx.fillRect(snap(x+2),snap(y+flap),2,1);
    ctx.fillStyle=bd.col;
    ctx.fillRect(snap(x-2),snap(y+flap*.5),5,1.5);
    ctx.fillRect(snap(x-1),snap(y-0.5),2,1.5);
  }

  // 7. Drifting grove leaves / dry-day sunlit pollen.
  const leafCount=mode==='Dry'?D.leaves.length:min(24,D.leaves.length);
  for(let i=0;i<leafCount;i++){
    const [lx,ly,ph,kind]=D.leaves[i];
    const f=(t*.19+ph/(2*PI))%1;
    const x=lx+sin(t*1.4+ph)*14+f*22;
    const y=ly-12+f*34;
    if(!inView(x,y,8))continue;
    ctx.globalAlpha=min(1,f*4,(1-f)*3)*.82;
    ctx.fillStyle=mode==='Dry'&&kind===0?'#fff7ad':kind===1?'#a3d34b':kind===2?'#e6b573':'#7db943';
    ctx.fillRect(snap(x),snap(y),1.5,1);
  }
  ctx.globalAlpha=1;

  // 8. Weather & Fair Night Atmosphere.
  if(mode==='Mud'&&!fair){
    // Light crisp rain streaks inside the visible viewport.
    const count=min(60,max(22,round((vx1-vx0)/14)));
    ctx.fillStyle='rgba(218,242,255,.46)';
    for(let i=0;i<count;i++){
      const f=(t*2.15+hash(i,1,303))%1;
      const rx=vx0+((hash(i,2,303)*(vx1-vx0)-f*38+(vx1-vx0))%(vx1-vx0));
      const ry=vy0+f*(vy1-vy0);
      ctx.fillRect(snap(rx),snap(ry),1,4);
      ctx.fillRect(snap(rx-1),snap(ry+3),1,2);
      if(f>.9){
        ctx.globalAlpha=(1-f)*4;
        drawRing(rx-1,ry+5,2+(f-.9)*16,'rgba(225,246,255,.55)');
        ctx.globalAlpha=1;
      }
    }
  }
  if(fair){
    // Warm glowing windows & streetlamp halos on Fair night.
    for(const [wx,wy,ww,wh] of WINDOWS){
      if(!inView(wx,wy,ww+8))continue;
      const glow=.72+.12*sin(t*3.1+wx);
      ctx.fillStyle='rgba(255,210,110,'+(.38*glow)+')';
      ctx.fillRect(snap(wx-ww/2-2),snap(wy-wh/2-2),ww+4,wh+4);
      ctx.fillStyle='rgba(255,244,180,'+(.72*glow)+')';
      ctx.fillRect(snap(wx-ww/2),snap(wy-wh/2),ww,wh);
    }
    for(const [lx,ly] of LAMPS){
      if(!inView(lx,ly,26))continue;
      const pulse=.85+.15*sin(t*4.2+lx*.3);
      drawOval(lx,ly,12*pulse,9*pulse,'rgba(255,196,72,.16)');
      drawOval(lx,ly,6*pulse,4.5*pulse,'rgba(255,226,120,.3)');
      ctx.fillStyle='#fffad2';
      ctx.fillRect(snap(lx-1),snap(ly-1),2,2);
    }
    // Gently pulsing golden fireflies drifting over the island.
    for(let i=0;i<28;i++){
      const ph=t*1.65+i*2.39;
      const glow=sin(ph);
      if(glow<0)continue;
      const fx=left+hash(i,1,808)*width+sin(t*.45+i)*22;
      const fy=top+hash(i,2,808)*height+cos(t*.38+i*1.3)*14;
      if(!inView(fx,fy,12))continue;
      ctx.globalAlpha=glow*.4;
      ctx.fillStyle='#ffda46';
      ctx.fillRect(snap(fx-2),snap(fy-2),5,5);
      ctx.globalAlpha=glow*.95;
      ctx.fillStyle='#fff8a6';
      ctx.fillRect(snap(fx),snap(fy),1.5,1.5);
    }
    ctx.globalAlpha=1;
  }
}

function render(){
  if(!getView)return;
  const v=getView();
  if(v)paint(v.cam,v.w,v.h,v.scale);
}

function advance(dt){
  if(U.prefs.calm||document.getElementById('popup')?.open)return;
  time+=dt;
  render();
}

function stop(){
  if(raf){cancelAnimationFrame(raf);raf=0}
  getView=null;
  if(el){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,el.width,el.height)}
}

function sync(viewFn){
  if(raf){cancelAnimationFrame(raf);raf=0}
  getView=viewFn;
  render();
  if(!viewFn||U.prefs.calm)return;
  last=performance.now();
  function tick(now){
    if(getView!==viewFn||!el.isConnected)return;
    if(document.hidden||document.getElementById('popup')?.open||U.playing())last=now;
    else if(now-last>=1000/24){
      time+=min(.1,(now-last)/1000);
      last=now;
      render();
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

C.ambience={sync,paint,stop,advance};
})();
