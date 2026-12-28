// Coastal models for the county map: the lighthouse, harbour, beaches, islets
// and everything that sails or floats past them. They share the farm's solids,
// palette, camera and sun. Local x points along a hull or pier.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{P,world,iso,hash,noise,makeRng,ramp,tree,hedge,flower,barrel,hay,windowPane}=A;
const {sin,cos,PI,floor,max,min,abs,hypot}=Math,Q=PI/4;
// Shallow to deep. The last three tones carry the open water pattern.
const water=ramp('126187 146c8d 157592 187f99 1a8fa7 1ba2b1 2fb4b9 48c4c1 74d4c5 a8e8d5 d9f8e8 f7fff1');
const sand=ramp('8a5a3c b8875a d3a970 e6c386 f1d59c f8e3b2 fdefcb fff8e2');
const deep=2;

// The open sea repeats every 256 × 256 map units. Low arched crests replace
// straight dashes, so the pattern reads as water at every zoom.
const span=512;
let swell;
function openSea(){
  const px=new Uint32Array(span*span);
  const wrap=(x,y,a,b,k)=>{
    const u=x/a,v=y/b,i=floor(u),j=floor(v),f=u-i,g=v-j,n=span/a,m=span/b;
    const h=(p,q)=>hash(p%n,q%m,k);
    return (h(i,j)*(1-f)+h(i+1,j)*f)*(1-g)+(h(i,j+1)*(1-f)+h(i+1,j+1)*f)*g;
  };
  for(let y=0;y<span;y++)for(let x=0;x<span;x++){
    const n=wrap(x,y,128,64,71)*.62+wrap(x,y,32,16,72)*.38+(hash(x>>1,y,73)-.5)*.1;
    px[y*span+x]=water[n>.63?deep+1:n<.33?deep-1:deep];
  }
  const rng=makeRng(8821);
  for(let i=0;i<118;i++){
    const x=floor(rng()*span),y=floor(rng()*span),r=6+floor(rng()*12),bright=i%5===0;
    for(let d=-r;d<=r;d++){
      const row=y+Math.round((d/r)**2*(r>11?3:2)),at=(v)=>((v+span)%span)*span+(x+d+span)%span;
      if(abs(d)>r*.86&&i%2)continue;
      px[at(row)]=water[bright?6:4];
      if(bright&&abs(d)<r*.5)px[at(row-1)]=water[7];
      if(abs(d)<r*.8)px[at(row+1)]=water[1];
    }
  }
  return px;
}
function sea(x,z){
  swell=swell||openSea();
  return swell[(floor(z)&(span-1))*span+(floor(x*2)&(span-1))];
}
// Colour by depth, broken into short horizontal ripples. Beaches shelve
// gently; earth banks drop straight into deeper water.
function shallows(x,z,depth,beach=0,reach=96){
  const run=1.2-.55*min(1,beach/26),d=depth*run;
  if(d>=reach)return null;
  const ripple=noise(x+4*sin(z*.06),z*3.1,17,8),grain=hash(floor(x*2),floor(z),19);
  if(d<1.7+ripple*2.2)return water[11];
  if(d>6.5&&d<9.2&&ripple>.57||d>16&&d<18.4&&ripple>.7)return water[10];
  const level=deep+8*(1-d/reach)**1.65+(ripple-.5)*2.1+(grain-.5)*.6;
  const tone=max(deep,min(9,Math.round(level)));
  return tone===deep?null:water[tone];
}

function rock(s,seed,size=1){
  const r=makeRng(seed),k=s.sub(0,0,0,r()*3,size);
  k.ball(P.slate,0,2,0,8,7.5,7,-.6);
  for(let i=0;i<6;i++){
    const a=r()*6.283;
    k.box(P.slate,cos(a)*6,1+r()*3,sin(a)*5,6+r()*5,6+r()*7,6+r()*4,1.4,r()*.8-.4,r()*.6-.3,r()*3,r()*1.2-.9);
  }
  k.ball(P.moss,-1,8.2,-1,4.6,1.4,4);
}
function parasol(s,mat=P.tile){
  s.drum(P.cream,0,9,0,19,.8);
  for(let i=0;i<8;i++){
    const a=i*Q;
    s.ball(i%2?P.white:mat,cos(a)*5.6,16.4,sin(a)*5.6,5,2.4,4.4,.5,0,0,-a);
  }
  s.ball(P.amber,0,19.4,0,1.5);
}
function towel(s,mat=P.teal){
  s.box(P.white,0,.7,0,18,1,8,.3);
  for(const x of [-6,0,6])s.box(mat,x,.9,0,3,1.1,8.2,.3);
}
function castle(s){
  s.box(P.hay,0,2,0,11,4,9,.8,0,0,0,.8);
  for(const [x,z] of [[-5,-4],[5,-4],[-5,4],[5,4]]){
    s.drum(P.hay,x,3.4,z,7,2.6,2,.5,0,0,.8);s.drum(P.wheat,x,7.6,z,2,2.2,1.6);
  }
  s.drum(P.oak,0,7,0,8,.5);s.box(P.tile,2.2,9.6,0,4,2.4,.7);
}
function rowboat(s,mat=P.wine,oars=true){
  s.ball(mat,0,2.6,0,13,4.2,5.6);
  s.ball(P.white,0,4.6,0,13.3,1.2,5.9);
  s.ball(P.oak,0,5.4,0,11.2,1.5,4.2,-.4);
  for(const x of [-4.5,3])s.box(P.wood,x,6,0,2.6,1.1,9);
  if(oars)for(const d of [-1,1])s.beam(P.wood,[-1,6.6,d*3.6],[4,1.2,d*13],.9);
}
function skipper(s,seed,action='idle',frame=0){
  s.chicken({sex:seed%2?'R':'H',color:seed%4,comb:seed%3,tail:seed%3,stripe:0,owner:seed%8,scarf:(seed*3)%8},{action,frame});
}
// A clinker hull with a striped gaff sail. The lean follows the breeze.
function sloop(s,mat=P.wine,stripe=P.tile,heel=0,crew=1){
  const b=s.sub(0,0,0,0,1,0,heel);
  b.ball(mat,0,3,0,19,6.6,7.4);
  b.ball(P.white,.4,6.2,0,19.6,1.4,7.8);
  b.ball(P.wood,0,7.2,0,17,1.5,6);
  b.beam(P.oak,[15,8,0],[27,12,0],1.5);
  b.drum(P.oak,2,31,0,49,1.2,.8);
  b.beam(P.oak,[1,12,0],[-17,13.5,0],1.4);
  for(let i=0;i<10;i++){
    const w=17.5-i*1.55;
    b.box(i%3===1?stripe:P.white,.4-w/2,15+i*3.5,.8*sin(i*.33),w,3.7,1.1,.3,0,0,0,.35);
  }
  for(let i=0;i<8;i++){
    const w=13-i*1.6;
    b.box(P.cream,3.4+w/2,14+i*3.7,.5,w,3.9,.9,.3,0,0,0,.5);
  }
  for(let i=0;i<3;i++)b.box(stripe,-1.6-i*2.2,55-i*.3,0,2.5,3.6-i*.9,.8);
  if(crew)skipper(b.sub(-11,7,0,Q*2,.21),crew);
}
// Working boat with a wheelhouse, nets and a lamp on its short mast.
function trawler(s,mat=P.teal,crew=2){
  s.ball(mat,0,3.4,0,21,7.4,8.4);
  s.ball(P.white,.4,7,0,21.6,1.5,8.8);
  s.ball(P.wood,0,8,0,19,1.5,7);
  s.box(P.white,-5,15,0,12,14,9.6,.9);
  s.box(P.tile,-5,23,0,15,2.8,12,.8);
  s.box(P.night,1.2,16.5,0,.9,5,7);
  s.box(P.night,-5,16.5,5,7,5,.8);
  s.box(P.lake,-5,17.2,5.4,5.4,3,.5,.2,0,0,0,1.4);
  s.drum(P.oak,-9,31,0,16,.8);s.ball(P.amber,-9,39,0,1.7);
  s.drum(P.slate,-2.6,27,0,7,1.7,2);
  s.beam(P.oak,[8,9,0],[17,29,0],1.1);s.beam(P.cream,[17,29,0],[19,8,0],.5);
  for(let i=0;i<4;i++)s.ball(P.hay,9+i%2*4,9.6,(i-1.5)*2.3,2.8,2.1,2.3,-.7);
  for(const x of [-13,-1,11])s.ball(P.pumpkin,x,5.6,8.3,1.8,1.8,1);
  if(crew)skipper(s.sub(6,8,0,Q*2,.2),crew);
}
function pier(s,n=9){
  const deck=(x,z,w,d)=>{
    for(let j=0;j<w/4;j++)s.box(P.wood,x+2+j*4,3,z,3.7,2,d,.3,0,0,0,(j%3)*.5-.4);
  };
  deck(0,0,n*12,17);deck(n*12-14,0,28,43);
  for(let i=0;i<=n;i++)for(const z of [-8,8]){
    s.drum(P.oak,i*12,-3,z,17,1.7);
    if(i%2===0){s.drum(P.wood,i*12,8,z,8,1.5);s.drum(P.cream,i*12,12.4,z,1.4,2)}
  }
  for(const [x,z] of [[-12,-20],[12,-20],[-12,20],[12,20]]){
    s.drum(P.oak,n*12+x,-1,z,23,1.9);s.drum(P.cream,n*12+x,11,z,1.4,2.3);
  }
  const end=s.sub(n*12,4,0);
  barrel(end.sub(-7,0,-13,0,.72));barrel(end.sub(2,0,-15,0,.62));
  end.box(P.wood,6,4,12,10,8,8);end.box(P.oak,6,4,16.2,10.6,1.6,.8);
  for(let i=0;i<5;i++)end.ball(i%2?P.pumpkin:P.hay,3+i*1.6,9,12+i%2*2-1,2);
  end.drum(P.oak,10,16,-2,32,1.4);end.box(P.oak,10,32,-2,6,1.6,1.6);
  end.box(P.amber,10,28,-2,4.4,5.6,4.4,.7,0,0,0,3.4);end.box(P.oak,10,31,-2,5.6,1.4,5.6);
}
function lighthouse(s){
  s.drum(P.slate,0,2,0,8,20,18);
  for(let i=0;i<9;i++){
    const a=i*PI/4.5;
    s.box(P.slate,cos(a)*18,2,sin(a)*18,9,7,7,1.6,0,0,-a,hash(i,2,9)-.6);
  }
  for(let i=0;i<6;i++){
    const lo=14.5-i*1.05;
    s.drum(i%2?P.tile:P.white,0,12+i*12,0,12.4,lo,lo-1.05,.2);
  }
  s.box(P.oak,0,12,14.4,9,14,2);s.box(P.teal,0,11,15,6.6,11,1.4);s.ball(P.amber,2,11,16,.9);
  for(const [h,z] of [[36,12.4],[58,10.4]])windowPane(s.sub(0,h,z,0,.62),7,10);
  s.drum(P.oak,0,78,0,3,13,14);
  s.drum(P.white,0,82,0,5,13.4,13.8);s.drum(P.iron,0,85,0,1.4,14.3);
  s.drum(P.hay,0,87,0,14,6.4,6.4,.4,0,0,2.4);
  for(let i=0;i<8;i++)s.drum(P.oak,cos(i*Q)*6.6,87,sin(i*Q)*6.6,14,.7);
  s.drum(P.tile,0,97,0,9,9.4,2.2,.5);s.ball(P.amber,0,103,0,2.6);
  // Keeper's cottage, with a stack of driftwood by the door.
  const h=s.sub(-34,0,3,.2);
  h.box(P.slate,0,1.5,0,31,4,24);h.box(P.white,0,11,0,28,19,21);
  for(let i=0;i<6;i++)h.box(P.teal,0,21+i*2,0,33,2.8,25-i*4.4,.7);
  h.box(P.wine,9,31,-3,5,13,5);h.box(P.cream,9,38,-3,6.4,2,6.4);
  h.box(P.tile,-6,8,10.8,7,13,1.2);windowPane(h.sub(6,12,10.8,0,.7),9,9);
  for(let i=0;i<4;i++)h.drum(P.wood,17+i%2*2,2+i*1.6,8-i,15,1.5,1.5,.4,0,PI/2);
}
function buoy(s,mat=P.tile){
  s.ball(mat,0,1,0,4.6,3.2,4.6);s.drum(P.white,0,3.4,0,2,4.2,3.6);
  s.drum(mat,0,8,0,9,2.8,1.2);s.ball(P.amber,0,13.6,0,1.7,1.7,1.7,2);
}
function palm(s,seed){
  const r=makeRng(seed),lean=.2+r()*.2;
  let x=0;
  for(let i=0;i<8;i++){s.drum(P.wood,x,3+i*4.6,0,5.4,2.4-i*.12,2-i*.1,.4,-lean*.5,0,i%2*.6-.6);x+=lean*2.4+i*.12}
  for(let i=0;i<9;i++){
    const f=s.sub(x,39,0,i*PI/4.5);
    for(let j=0;j<5;j++)f.ball(j%2?P.leaf:P.moss,2+j*3.5,2.6-(j-1.1)**2*.8,0,2.9,1,2.7-j*.32,.5-j*.12);
  }
  for(let i=0;i<3;i++)s.ball(P.oak,x+cos(i*2.1)*2.6,37.4,sin(i*2.1)*2.6,1.9);
}

// Small islands beyond the atlas fill the water on wide and tall screens.
const sizes={egg:[196,146],pines:[216,160],shoal:[160,112],palms:[204,150]};
const scenes={
  egg(at){
    for(let i=0;i<9;i++)rock(at(cos(i*.7)*(15+i%3*5),4+sin(i*.7)*9,0,1+i%3*.28),400+i,1);
    const s=at(0,4);
    for(let i=0;i<26;i++)s.beam(P.oak,[cos(i*.9)*13,15+i%4,sin(i*.9)*11],[cos(i*.9+1.4)*13,16+i%3,sin(i*.9+1.4)*11],2.2);
    for(const [x,z,m] of [[-5,1,P.cream],[5,2,P.white],[0,-6,P.cream]])s.ball(m,x,24,z,6.4,8.6,6.4,.6);
  },
  pines(at){
    for(const [x,y,k,pine] of [[-27,-5,.95,1],[-8,-13,1.2,1],[14,-9,1.02,0],[30,1,.86,1],[4,3,.74,0]])tree(at(x,y,0,k),x+91,!!pine);
    hedge(at(-14,7,0,.8),17);rock(at(-39,6),18,.9);rock(at(36,9),31,.7);
    const t=at(-31,10,.3,.7);
    for(let i=0;i<7;i++)t.box(i%2?P.wine:P.tile,0,3+i*2.7,0,18-i*2.5,3,17,.5);
    t.box(P.night,0,5,8.8,6,9,1);
    skipper(at(7,14,.7,.27),5);
    for(let i=0;i<14;i++)flower(at(-34+i*5.2,8+hash(i,1)*8,0,.3),i%3?P.white:P.pink);
  },
  shoal(at){
    for(const [x,y,k] of [[-22,1,1.2],[-8,-6,1.7],[8,2,1.1],[21,-2,.8],[2,8,.6]])rock(at(x,y,0,k,-3),50+x,1);
    buoy(at(33,9,0,1,-6));
  },
  palms(at){
    palm(at(-12,-3,.4,1.05),3);palm(at(13,-6,2.6,.92),8);
    parasol(at(17,7),P.teal);towel(at(8,11,Q*.9,.9),P.pink);skipper(at(8,11,.6,.26,1),6);
    castle(at(-14,12,.5,.8));rock(at(34,3),71,.8);hedge(at(-29,-2,0,.62),33,P.leaf);
    rowboat(at(-34,16,2.7,.86,-4.6),P.pumpkin,false);
  }
};
// Centres, in map units. The first six frame a landscape view. The others
// wait above and below the county for a tall screen, clear of the ferries.
const isles=[
  ['egg',-672,-418],['shoal',1062,-398],['palms',1052,428],['pines',1204,64],['shoal',-838,110],['egg',-860,-170],
  ['egg',-330,-830],['pines',130,-800],['shoal',640,-770],['pines',-120,-1120],['palms',700,-1070],['egg',430,-1420],
  ['palms',-170,830],['shoal',360,800],['pines',640,880],['egg',60,1110],['shoal',-330,1160],['palms',560,1200],['pines',10,1500]
];
// One row of the sheet, in map units: [x, width, height].
const slots={};
let sheetWidth=0,sheetHeight=0;
for(const [kind,[w,h]] of Object.entries(sizes)){
  slots[kind]=[sheetWidth,w,h];sheetWidth+=w;sheetHeight=max(sheetHeight,h);
}
function drawIsles(ctx,sheet,at,k,w,h,requestSheet){
  const d=iso.density;
  for(const [kind,x,y] of isles){
    const [u,W,H]=slots[kind],p=at(x-W/2,y-H*.6);
    if(p.x>w||p.y>h||p.x+W*k<0||p.y+H*k<0)continue;
    if(!sheet)return requestSheet?.();
    ctx.drawImage(sheet,u*d,0,W*d,H*d,p.x,p.y,W*k,H*k);
  }
}
function islet(kind){
  const [w,h]=sizes[kind],seed=kind.length*37;
  const shape=(x,z)=>{
    const u=(x-w/2)/(w*.27),v=(z-h*.6*2)/(h*.34);
    return (1-hypot(u,v))*38+(noise(x,z,22,seed)-.5)*15;
  };
  const beach=()=>kind==='palms'?15:kind==='pines'?7:0;
  const g=world(w,h,{scale:iso.density,elevation:iso.elevation,shore:shape,beach,
    ground(x,z,bank,drop){
      const speck=hash(floor(x*2),floor(z),5),fine=noise(x,z,7,47);
      if(drop>6.85){
        // Fade to clear in a dithered ring, wholly inside the tile.
        if(-bank>16+speck*10)return 0;
        return shallows(x,z,-bank,beach(),40)??0;
      }
      if(kind==='palms'||beach()&&bank<beach()+(fine-.5)*5){
        return sand[max(1,min(6,floor(bank<3?2:3.6+fine*1.7+speck*.7)))];
      }
      if(drop>.05)return P.slate[drop>4?2:speck<.3?5:4];
      return kind==='shoal'||kind==='egg'?P.slate[4+floor(fine*2)]:iso.grass[floor(2.2+fine*2.4+speck)];
    }});
  scenes[kind]((x,y,yaw=0,k=1,up=0)=>g.at(w/2+x,h*.6+y,yaw,k,up));
  return g.draw();
}
// One still, two-pixel-per-unit model with a clear background.
// A low sun needs `room` to the right of whatever stands on the ground.
function model(w,h,foot,yaw,build,{room=0,...opt}={}){
  const g=world(w+(Boolean(C.daylight?.hours?.[C.daylight.now])?room:0),h,{scale:iso.density,elevation:iso.elevation,...opt});
  build(g.at(w/2,foot,yaw));
  return g.draw();
}
C.seaside={water,sand,sea,span,shallows,rock,parasol,towel,castle,rowboat,skipper,sloop,trawler,pier,
  lighthouse,buoy,palm,islet,isles,slots,sheet:[sheetWidth,sheetHeight],drawIsles,model};
})();
