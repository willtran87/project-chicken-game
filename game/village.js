// The village shares the yard's model units, sun, ground projection and materials.
// Anchors are projected ground positions. The buildings, signs and walking lanes
// move together when the county road bends on a portrait screen.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{P,iso,world,makeRng,noise,hash,tree,hedge,fence,flower,
  barrel,hay,bunting,windowPane}=A,{garden,bridge}=C.farmArt;
const {sin,cos,abs,PI,hypot,floor,max,min,atan2}=Math,Q=PI/4,signs=[-1,1];
// Two birds forage in each square. `walk` is how far to each side, how far down
// and how long a stroll. They stay clear of the traffic and of each other's name.
const wide={width:840,height:500,fit:[424,232],sites:[[0,-25],[-153,34],[153,34]],walk:[48,86,14]};
// In the overview, the barn's roof reaches the near edge of the Nest's square.
const nest={...wide,walk:[46,78,12]};
const tall={width:468,height:620,fit:[272,384],sites:[[0,-90],[-64,65],[63,136]],walk:[34,-4,18]};
const layout=(portrait,id)=>id==='league'?C.leagueArt.layout(portrait):portrait?tall:id==='nest'?nest:wide;
function lamp(s){
  s.drum(P.slate,0,3,0,6,3.5,2);
  s.drum(P.night,0,15,0,26,1.3);
  for(const y of [6,24,27,36])s.drum(P.amber,0,y,0,1.4,y<27?2:4.6);
  s.box(P.amber,0,31,0,6.6,8,6.6,1,0,0,0,4);
  for(const x of signs)for(const z of signs)s.box(P.night,x*3,31,z*3,1,9,1);
  s.drum(P.night,0,38,0,5,5.4,1);
  s.ball(P.amber,0,41,0,1.5);
}
function planter(s,seed,c=P.pink,n=5){
  const r=makeRng(seed),w=n*5;
  s.box(P.oak,0,3.6,0,w,7,8,.7);
  for(const y of [1,6])s.box(P.wood,0,y,0,w+1.5,2.3,9);
  for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*5;
    s.ball(P.leaf,x,8,0,3.6,2.5,4.2,1);
    flower(s.sub(x,6,2*r()-1,r()-.5,.34+.22*r()),j%3?c:P.white);
  }
}
function crate(s,c){
  s.box(P.oak,0,4,0,18,8,14);
  for(const k of signs){
    for(const y of [2,6,10]){
      s.box(P.wood,0,y,k*7,19,3.2,1.3);
      s.box(P.wood,k*9,y,0,1.3,3.2,15);
    }
    for(const d of signs)s.box(P.cream,9*k,6,7*d,1.8,12,1.8);
  }
  for(let i=0;i<9;i++){
    const x=(i%3-1)*5,z=(floor(i/3)-1)*4.4,y=i===4?14:11;
    s.ball(c,x,y,z,2.7,3,2.5,.85);
    s.ball(P.leaf,x+.7,y+2.8,z,1.8,.8,1,1,.43);
  }
}
function deck(s,w,d,height=5){
  s.box(P.oak,0,height/2,0,w,height,d,.65);
  const n=Math.ceil(w/5);
  for(let i=0;i<n;i++)s.box(P.wood,(i+.5-n*.5)*w/n,height,0,w/n-.17,1.4,d+.8,.26,0,0,0,(i*7%5)*.33-.35);
  for(const k of signs)s.box(P.cream,0,height-1,k*d/2,w+1,1.6,1.3);
}
function steps(s,w,carpet){
  for(let i=0;i<4;i++){
    const y=(4-i)*1.55;
    s.box(P.oak,0,y/2,i*4,w,y,4.5);
    s.box(P.wood,0,y,i*4,w+1.4,1.4,4.5);
    if(carpet){
      s.box(carpet,0,y-.2,i*4,w*.61,2.4,4.8);
      for(const k of signs)s.box(P.amber,k*w*.27,y+.95,i*4,1.25,.7,4.4);
    }
  }
}
// Strips of woven canvas with a sag between the ridge and each eave.
function canopy(s,n,d,c){
  const w=n*8;
  for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*8,m=j%2?P.white:c;
    for(const side of signs){
      const points=[[0,15],[d*.43,6.5],[d,0]];
      for(let k=0;k<2;k++){
        const [z,y]=points[k],[b,a]=points[k+1];
        s.box(m,x,(y+a)/2,side*(z+b)/2,8,2.8,hypot(y-a,z-b)+.8,.68,0,side*atan2(y-a,b-z),0,.65);
      }
      s.box(m,x,-2,side*d,8,5,2.5,.54,0,0,0,.9);
      s.ball(m,x,-4.2,side*d,4,3.5,1.5,1.1);
      s.box(P.amber,x,-.3,side*(d+1.25),8,1.05,.9);
    }
  }
  s.box(P.oak,0,14,0,w+5,3.8,4);
  for(const k of signs){
    s.ball(P.amber,k*(w/2+2),14,0,3);
    for(const z of signs)s.beam(P.oak,[k*w/2,14,0],[k*w/2,-1,z*d],2.4);
  }
}
function stall(s,auction,county){
  const n=auction?11:7,w=n*8-10,d=auction?52:38,m=auction?P.wine:P.teal;
  deck(s,w+11,d+10);
  for(const k of signs){
    for(const t of signs){
      const x=k*w/2,z=t*d/2;
      s.box(P.oak,x,24,z,4,45,4);
      for(const h of [7,34,40])s.box(P.amber,x,h,z,5,2,5);
      s.beam(P.wood,[x,32,z],[x-k*12,43,z],2.5);
    }
    s.box(P.oak,0,43,k*d/2,w+4,4,4);
    s.box(P.oak,k*w/2,43,0,4,4,d+6);
    s.box(P.wood,k*w/2,14,-2,3,17,d-4);
    s.box(P.cream,k*w/2,22,-2,4,1.6,d-4);
  }
  canopy(s.sub(0,45,0),n,d/2+6,m);
  bunting(s.sub(-w/2+2,36,-d/2),n-2,w-4,P.tile);
  if(auction){
    steps(s.sub(0,0,d/2+7),32,P.wine);
    for(const x of signs){
      const t=s.sub(x*27.5,6,22);
      t.box(P.oak,0,6,0,18,13,10);
      t.box(P.cream,0,13,0,20,2,12);
      t.box(P.wine,0,7,5,13,10,1);
      t.ball(P.amber,0,7,6,3,3,1.3);
      t.ball(P.amber,0,15,0,4.8,3.6,4.8);
      t.drum(P.night,0,18,0,2,1);
    }
    const podium=s.sub(0,6,3);
    podium.box(P.wood,0,8,0,22,16,16);
    podium.box(P.oak,0,16,0,25,3,19);
    podium.drum(P.amber,0,18,0,2,6);
    // An oversized auction mallet in brass collars stands above the ridge.
    const g=s.sub(0,65,0,.28,1,.45);
    g.drum(P.oak,0,3,0,30,2.6);
    g.drum(P.amber,0,3,0,7,3);
    g.drum(P.wood,0,19,0,29,7,7,.8,PI/2);
    for(const k of signs){
      g.drum(P.amber,9*k,19,0,3,8,8,.5,PI/2);
      g.drum(P.oak,14*k,19,0,4,8,8,.6,PI/2);
    }
    for(const k of signs)planter(s.sub(k*32,0,36),7,P.tile);
    barrel(s.sub(-53,0,-10));barrel(s.sub(-55,0,6));
  }else{
    for(let i=-1;i<=1;i++)crate(s.sub(i*16,6,13,0,.86),[P.tile,P.amber,P.lime][i+1]);
    for(let i=-1;i<=1;i++)hay(s.sub(i*15,6,-9,0,.84));
    const can=p=>{if(!county)return true;const pt=p.point(0,0,0);return county.okWorld(pt[0],pt[2]*.5,7,5)};
    for(let i=0;i<3;i++)if(can(s.sub(-42+(i===1?16:i*3),0,25)))hay(s.sub(-42+(i===1?16:i*3),i===2?11:0,25,-.08));
    if(can(s.sub(37,0,3)))barrel(s.sub(37,0,3));
    if(can(s.sub(24,0,32)))crate(s.sub(24,0,32,-.13),P.pumpkin);
    for(let i=0;i<6;i++){
      const m=s.sub(-19+i*8,34,14,0,.8);
      m.drum(P.oak,0,0,0,10,.55);
      for(const k of signs)m.ball(P.amber,k,-4,0,1.7,4,2,.3,k*.35);
    }
  }
}
function ledger(s){
  deck(s,64,44);
  for(const k of signs){
    s.box(P.oak,k*26,28,-7,5,56,5);
    s.ball(P.amber,k*26,56,-7,3.9);
  }
  s.box(P.wood,0,34,-7,55,33,4);
  s.box(P.oak,0,34,-5,49,28,2);
  for(const side of signs)s.box(P.teal,0,54,-7+side*6,68,4,16,.6,0,side*.59);
  s.box(P.amber,0,59,-7,70,2,4);
  for(let i=-1;i<=1;i++){
    const t=s.sub(i*15,35,-3,0,1,i*.087);
    t.box(P.cream,0,0,0,12,20,1);
    t.ball(P.wine,0,9,1,1.25);
    for(let j=0;j<4;j++)t.box(j?P.wood:P.teal,-j*.4,5-j*3,1,8-j,1.35,.6);
  }
  s.box(P.wood,0,11,15,46,12,10);
  s.box(P.oak,0,18,15,50,3,14);
  for(let j=0;j<4;j++){
    s.box([P.wine,P.teal,P.slate,P.tile][j],-12,20+j*3,15,15,3,9,.3,0,0,j*.09);
    s.box(P.cream,-12,20+j*3,19,13,1.4,2);
    s.drum(P.amber,5+j*4,20+j*1.1,17,3+j*2.2,2.25);
  }
  for(const k of signs)planter(s.sub(36*k,0,0,Q*2),31,P.hay);
  steps(s.sub(0,0,23),24);
}
function eggBasket(s){
  s.drum(P.oak,0,4,0,8,10,17);
  s.drum(P.hay,0,8,0,3,17);
  for(let i=-1;i<=1;i++){
    s.ball(i?P.white:P.amber,i*8,15+(i?0:5),i?4:-4,6.6,9,6.8,1,-i*.38);
  }
  for(let i=0;i<22;i++){
    const a=PI*i/11;
    s.ball(i%3?P.wheat:P.hay,15*sin(a),9+i%3,15*cos(a),5,2,2,.75,0,0,a);
  }
}
function hatchery(s){
  // Timber roundhouse with an open nesting bay and fish-scale shingles.
  s.drum(P.oak,0,3,0,6,39);
  s.drum(P.cream,0,23,0,36,35);
  for(let j=-6;j<6;j++){
    const t=s.sub(0,0,0,j*PI/6);
    t.box(P.wood,8.9,24,34,3,39,3);
    if(abs(j)>1)windowPane(t.sub(0,24,35),12,16);
  }
  for(const y of [7,12,39])s.drum(P.wood,0,y,0,2.5,37);
  s.box(P.wood,0,21,34,41,37,9,3);
  s.box(P.oak,0,21,38,34,32,4,1);
  s.box(P.night,0,21,40,30,30,1);
  eggBasket(s.sub(0,7,46,0,.9));
  for(const k of signs){
    s.box(P.cream,k*17,22,41,2.6,34,3);
    planter(s.sub(k*30,0,30,k*.72),56,P.pink,4);
  }
  s.drum(P.oak,0,40,0,4,44);
  for(let j=0;j<5;j++){
    const r=45-j*6,n=40-j*5;
    s.drum(P.wine,0,43+j*5,0,6,r,r-6);
    for(let i=0;i<n;i++){
      const a=(i+j*.5)*2*PI/n;
      s.sub(0,43+j*5,0,a).box(i%7?P.tile:P.wine,0,1,r-2,7.1,3.7,10,1.7,0,.58,0,(i%5)*.29);
    }
  }
  eggBasket(s.sub(0,65,0,-.25,1.22));
  for(let k=0;k<3;k++)hay(s.sub(-45-k%2*13,k===2?10.8:0,2+k%2*12,-.57));
  flower(s.sub(-40,0,24,0,1.24));
}
function gable(s,w,d,h,m,face){
  const slope=.53,rise=w*slope/2,l=hypot(w/2,rise)+7,n=Math.ceil(l/6),count=Math.ceil((d+10)/9);
  for(let j=0;j<10;j++)s.box(face,0,h+j*rise/10,0,w*(1-j*.1),rise/10+.7,d);
  for(const k of signs){
    const t=s.sub(k*w/4,h+rise/2,0,0,1,-k*Math.atan(slope));
    t.box(P.oak,0,0,0,l,4,d+10);
    for(let i=0;i<n;i++){
      const x=k*((i+.5)/n-.5)*l;
      for(let j=0;j<count;j++)
        t.box(m,x,2.4,((j+.5)/count-.5)*(d+10),l/n+.1,2.5,(d+10)/count-.12,.4,-k*.115,0,0,(i+j*3)%4*.37-.27);
      t.box(m,x+k*l/n*.42,3.3,0,1.35,1.4,d+10,.46,0,0,0,1);
    }
    for(const side of signs)t.box(P.cream,0,1,side*(d/2+5),l+2,4.1,2.4);
  }
  s.box(m,0,h+rise+3,0,6,4,d+14,1.2);
}
function bench(s){
  for(const k of signs)s.box(P.oak,k*10,4,0,2.5,8,10);
  for(const z of [-3,0,3])s.box(P.wood,0,8,z,26,1.7,2.85);
  for(const h of [11,15])s.box(P.wood,0,h,-4,26,3,2);
}
function porch(s){
  deck(s,57,49);
  s.box(P.teal,0,22,-9,49,34,30);
  gable(s,52,52,40,P.teal,P.wood);
  for(const k of signs){
    for(const z of [-23,6,21])s.box(P.cream,k*24,22,z,3,36,3);
    windowPane(s.sub(k*25,23,-9,k*PI/2),13,14);
    for(const h of [9,17])s.box(P.white,k*24,h,14,2,2.4,16);
    s.beam(P.wood,[k*24,28,21],[k*11,40,21],2.3);
  }
  s.box(P.cream,0,39,21,52,3,4);
  windowPane(s.sub(-9,24,7),18,15);
  s.box(P.oak,13,19,7,14,26,3);
  s.box(P.wood,13,19,9,11,24,2);s.ball(P.amber,16,20,11,1.36);
  bench(s.sub(-8,6,16));
  steps(s.sub(14,0,26),19);
  planter(s.sub(-15,0,31),17,P.pink,6);
  barrel(s.sub(35,0,13));lamp(s.sub(-35,0,17));
  s.box(P.oak,-14,48,-12,9,28,10);
  s.box(P.cream,-14,61,-12,11,3,12);
}
function familyTree(s){
  const r=makeRng(725);
  s.drum(P.wood,0,17,0,34,7,4);
  for(let j=0;j<8;j++){
    const a=j*Q,x=sin(a)*22,z=cos(a)*21,y=37+11*r();
    s.beam(P.oak,[0,15,0],[x,y,z],5,5,1.6);
    s.beam(P.oak,[sin(a)*12,0,cos(a)*12],[0,10,0],3.7,3.7,1);
    for(let n=0;n<4;n++){
      const X=x+14*r()-7,Y=y+13*r()-4,Z=z+14*r()-7;
      s.ball(P.pink,X,Y,Z,12,9,11,.5+n*.48);
      for(let k=0;k<8;k++){
        const b=k*Q;
        s.ball(P.pink,X+10*sin(b),Y+9*r()-2,Z+10*cos(b),3+r()*3,4,4,1.2+2*r());
      }
    }
    s.ball(P.pink,x*.45,59+r()*6,z*.45,14,11,13,2);
    if(j%2===0)continue;
    const t=s.sub(x,21,z,-.37);
    t.drum(P.oak,0,9,0,17,.6);
    t.box(P.oak,0,0,0,9,12,1.7);
    t.box(P.cream,0,0,1,7,10,1);
    t.ball(P.amber,0,1,2,2.7,2.9,1);
    t.ball(P.wine,0,4,2,1.2);
  }
  for(const k of signs){
    planter(s.sub(k*25,0,16,k*.73),33,P.white,6);
    bench(s.sub(k*24,0,-15,k*1.4));
  }
  eggBasket(s.sub(0,0,18,0,.58));
}
function cup(s){
  s.box(P.oak,0,2,0,21,5,17);
  s.box(P.amber,0,4,0,19,2,15);
  s.drum(P.amber,0,10,0,12,6,3);
  s.drum(P.amber,0,23,0,19,5.3,12.8,.8);
  s.drum(P.amber,0,33,0,3,13.8);
  s.drum(P.wood,0,34.5,0,1,11.6);
  for(const k of signs)for(let j=0;j<14;j++){
    const a=j*PI/7;
    s.ball(P.amber,k*12+6.4*cos(a),24+6.4*sin(a),0,1.9,1.9,1.9,1);
  }
  s.ball(P.wine,0,25,10,4.2,4.4,2,1);
  s.ball(P.white,-1.4,27,11,1);
}
function standard(s,k){
  s.drum(P.night,0,24,0,48,1.15);
  s.ball(P.amber,0,49,0,2.2);
  for(let i=0;i<8;i++){
    const z=sin(i*.72)*2;
    s.box(P.wine,k*(2+i*2.6),39-i*.33,z,2.85,16,1.7);
    s.box(P.amber,k*(2+i*2.6),32-i*.33,z,2.85,1.6,2);
    if(i>1&&i<6)s.box(P.amber,k*(2+i*2.6),38,z+1,2.8,i===2||i===5?4:9,1);
  }
}
function lodge(s){
  deck(s,92,76,6);
  s.box(P.slate,0,25,-5,85,42,57);
  gable(s,85,74,46,P.slate,P.night);
  for(const k of signs){
    const x=k*31;
    for(const z of [-25,-6,13])windowPane(s.sub(k*43,26,z,k*PI/2),12,19);
    windowPane(s.sub(x,26,24),13,18);
    for(const t of [19,41]){
      const p=s.sub(k*t,0,34);
      p.drum(P.cream,0,25,0,40,2.9,2.5);
      for(const y of [8,42])p.box(P.white,0,y,0,8,5,8);
      for(const y of [12,39])p.drum(P.amber,0,y,0,2,3.6);
    }
    s.box(P.oak,k*8,23,25,16,32,4);
    for(let i=0;i<3;i++)s.box(P.wood,k*(3+i*5),23,27,4.7,31,2);
    for(const y of [14,28])s.box(P.night,k*8,y,29,16,2.5,1);
    s.ball(P.amber,k*3,22,30,1.7);
    standard(s.sub(k*53,0,8),k);
    planter(s.sub(x,0,45),59,P.wine,5);
  }
  s.box(P.cream,0,46,34,86,4,7);
  s.box(P.amber,0,49,37,83,1.8,1.5);
  s.box(P.wine,0,7,32,21,1.4,14);
  steps(s.sub(0,0,40),34,P.wine);
  cup(s.sub(0,71,-4,-.27,1.04));
  cup(s.sub(0,48,38,0,.43));
}
function monument(s,g){
  // Recast the actual articulated chicken in gold on a stepped plinth.
  for(let i=0;i<4;i++)s.box(i===2?P.slate:P.iron,0,2+i*3,0,48-6*i,4,48-6*i);
  s.box(P.slate,0,21,0,26,20,26);
  s.box(P.amber,0,22,13,17,9,1);
  for(const h of [20,23])s.box(P.oak,0,h,14,10,1,1);
  s.box(P.cream,0,32,0,33,4,33);
  const first=g.list.length;
  s.sub(0,34,0,.36,.54).chicken({id:1,sex:'R',color:0,tail:1,comb:1},{action:'idle',frame:1});
  for(let j=first;j<g.list.length;j++)g.list[j].color=P.amber;
  for(const k of signs){
    standard(s.sub(k*28,0,-21),k);
    planter(s.sub(k*29,0,10,k*1.21),11,P.wine,7);
  }
}
function cinema(s){
  deck(s,70,57);
  for(const k of signs){
    s.box(P.oak,k*28,29,-19,4,50,4);
    s.box(P.wood,k*28,52,-19,6,6,6);
  }
  s.box(P.night,0,35,-16,64,40,4);
  s.box(P.cream,0,35,-13,56,32,2);
  s.drum(P.tile,0,35,-11,2,13,13,.34,0,PI/2);
  for(let i=0;i<7;i++)s.box(P.white,i*1.6-4,35,-9,2,15-i*2,1.5);
  for(const h of [16,54])for(let j=-5;j<=5;j++)s.ball(P.amber,j*5.5,h,-13,1.4,1.4,1.4,3.8);
  for(const k of signs)for(let i=0;i<3;i++){
    const seat=s.sub(k*21,6,i*12-4);
    seat.box(P.oak,0,3,0,19,6,8);
    seat.box(P.wine,0,7,0,19,3,9,1);
    seat.box(P.wine,0,11,4,19,10,3,1.4);
  }
  const p=s.sub(0,6,22);
  p.box(P.oak,0,6,0,12,12,10);
  p.box(P.slate,0,17,0,11,10,16);
  p.drum(P.night,0,17,-10,8,4,4,.6,0,PI/2);
  for(const z of [-6,6]){
    p.drum(P.iron,0,26,z,6,5.6,5.6,.45,PI/2);
    for(let j=0;j<5;j++)p.drum(P.night,0,26+sin(j*1.26)*3,z+cos(j*1.26)*3,6.5,1.15,1.15,.23,PI/2);
  }
  for(const k of signs)lamp(s.sub(k*39,0,19));
}
function cart(s){
  // A parked produce cart with two spoked wheels, shafts and a canvas hood.
  s.box(P.oak,0,11,0,40,5,23);
  for(const k of signs){
    s.box(P.wood,-26,9,k*8,34,3,2.6);
    const wheel=s.sub(2,8,k*14);
    wheel.drum(P.oak,0,0,0,4.5,2.7,2.7,.35,0,PI/2);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      wheel.sub(0,0,0,0,1,a).box(P.iron,0,7.5,0,4.4,1.9,2.8);
      if(j%2)wheel.beam(P.wood,[0,0,0],[7*cos(a),7*sin(a),0],1.6);
    }
    s.box(P.oak,k*17,26,-9,2.5,27,2.5);
    s.box(P.wood,0,16,k*11,39,3,2);
    crate(s.sub(k*9,13,0,0,.89),k>0?P.wine:P.amber);
  }
  canopy(s.sub(0,37,0,0,.64),9,22,P.amber);
  barrel(s.sub(26,0,7));
}
function fountain(s){
  s.drum(P.slate,0,2,0,5,27);
  s.drum(P.iron,0,5,0,4,26);
  s.drum(P.lake,0,7,0,1,23);
  for(let j=0;j<16;j++){
    const t=s.sub(0,0,0,j*PI/8);
    t.box(P.cream,0,8,25,9.6,3,4,.8);
    if(j%2)for(let n=0;n<10;n++){
      const h=n/10;
      t.ball(P.lake,0,19+20*h-34*h*h,7+n*1.4,1.25,1.6,1.2,n%3+1);
    }
  }
  s.drum(P.cream,0,12,0,15,7,4);
  s.drum(P.iron,0,18,0,5,6,13);
  s.drum(P.amber,0,21,0,2,13.5);
  s.drum(P.lake,0,22,0,1,12);
  s.ball(P.amber,0,28,0,5.2,7.7,5.2,1);
}
function borderFeature(s,id,r){
  if(id==='market'){
    cart(s);
    crate(s.sub(-21,0,16),P.lime);crate(s.sub(-3,0,21),P.tile);
  }else if(id==='club'){
    fountain(s);
    for(const side of signs)planter(s.sub(side*30,0,-9,PI/2),55,P.wine,8);
  }else garden(s,13,11,0,r);
}
const cobble=A.ramp('755049 966957 b48169 c79373 dca982 e7bc91 edc9a1 f8d9b3 ffe7c4');
const stone=A.ramp('474257 655a67 85737a 998789 b39c91 cab6a3 d7c6b3 efe0ca fff3db');
function square(id,portrait,county){
  const {width,height,sites}=layout(portrait,id),village=id==='market',club=id==='club',league=id==='league';
  const seed=league?149:village?203:club?491:811,r=makeRng(seed);
  const [main,left,right]=sites;
  const center=portrait?18:49;
  const edge=portrait?213:158;
  const bank=(x,z)=>abs(z-edge*2-.22*x-13*sin(x*.027))-34+(noise(x,z,19,23)-.5)*12;
  const roads=league?(portrait?
    [[0,-105,0,155],[-98,1,111,100],[95,11,-108,111],[0,159,-180,248]]:
    [[-172,13,0,97],[172,13,0,97],[0,-34,0,100],[-161,12,162,12],
      // On the map the county's roads take over at the ring.
      ...(county?[]:[[0,97,151,173],[0,97,-83,133]])]):portrait?[[0,-74,0,20],[-62,60,92,-17],[-67,61,80,135],[55,130,-188,252],[0,-73,-196,25]]:
    [[-170,34,-34,102],[170,34,34,102],[-194,138,196,-57],[266,174,-196,-57],[0,-58,0,52]];
  function road(x,z){
    let d=league?hypot(x,z-(portrait?150:98))-(portrait?98:119):hypot(x*.93,z-2*center)-(portrait?58:91);
    for(const [u,v,p,q] of roads){
      const i=p-u,j=2*(q-v);
      const t=max(0,min(1,((x-u)*i+(z-2*v)*j)/(i*i+j*j)));
      d=min(d,hypot(x-u-i*t,z-2*v-j*t)-19);
    }
    return d;
  }
  function ground(x,z,shore,drop){
    const tex=hash(floor(x*.8),floor(z*.8),seed);
    if(drop>6.85)return P.lake[shore>-3?7:shore>-10?5:noise(x,z*4,18,42)>.69?6:tex>.99?5:4];
    if(drop>.05)return P.oak[drop>4?1:tex<.3?4:3];
    if(shore<3)return iso.grass[shore<1?5:2];
    const fine=noise(x,z,6,seed),broad=noise(x,z,32,14);
    const d=road(x,z)+(league?0:(fine-.5)*8+(broad-.5)*9);
    if(d<0){
      if(league){
        const u=(x+z)*.7071,v=(z-x)*.7071;
        const i=floor(u/12),j=floor(v/12);
        const line=Math.min(6-abs(u-i*12-6),6-abs(v-j*12-6));
        const arc=abs(hypot(x,z-(portrait?150:98))-(portrait?92:113));
        if(arc<3.5)return (x<0?P.teal:P.wine)[line<.6?2:5];
        if(arc<6||d>-2)return P.cream[7];
        return stone[line<.65?3:4+floor(hash(i,j)*2.8)+Number(tex>.94)];
      }
      if(!club&&!village)return iso.path[d>-2?2:d>-4?3:4+Number(fine>.62)+Number(tex>.96)];
      const u=(x+z)*.7071,v=(z-x)*.7071;
      const h=club?10:6,j=floor(v/h),i=floor(u/(h*1.48)+(j%2)*.5);
      const dx=u-(i+.5-(j%2)*.5)*h*1.48,dz=v-(j+.5)*h;
      const crack=abs(dx)>h*.74-.48||abs(dz)>h*.5-.5||abs(dx)+abs(dz)>h*1.24-1.6;
      return (club?stone:cobble)[d>-1.5?2:crack?3:4+floor(hash(i,j)*2.55)+Number(tex>.96)];
    }
    return iso.grass[d<2?6:floor(1.8+broad*3+fine*1.75+tex*.6)];
  }
  const g=county||world(width,height,{ground,shore:bank,scale:iso.density,elevation:iso.elevation}),at=g.at;
  const hub=at(...main,village ? .5 : club ? .46 : .34,county?.landmark),l=at(...left,Q),t=at(...right,-Q);
  if(league)C.leagueArt.build(g,portrait,{deck,steps,planter,canopy,barrel,lamp,county});
  else if(village){stall(hub,true,county);stall(l,false,county);ledger(t)}
  else if(club){lodge(hub);monument(l,g);cinema(t)}
  else{hatchery(hub);porch(l);familyTree(t)}
  // Frame the paths with a mix of cultivated fields, hedges and orchard.
  const flowers=village?P.hay:club?P.wine:P.pink;
  const canPlace=(s,ps=8,pr=5)=>{
    if(!county)return true;
    const pt=s.point(0,0,0);
    return county.okWorld(pt[0],pt[2]*.5,ps,pr);
  };
  const hidden=(s,kind)=>{
    const [x,y,z]=s.point(0,0,0);
    return !!county?.hides(x,z*.5,s.point(0,1,0)[1]-y,kind);
  };
  // The square's own paving, which the county's lanes know nothing about.
  const [ox,,oz]=at(0,0).point(0,0,0);
  const unpaved=(s,gap)=>{const [x,,z]=s.point(0,0,0);return road(x-ox,z-oz)>gap};
  const safeHedge=(s,sd,m)=>{if(canPlace(s,8,5)&&unpaved(s,11)&&!hidden(s,'hedge'))hedge(s,sd,m)};
  // Where a tree would hide a lane, a low bush takes its place.
  const safeTree=(s,sd,p,f)=>{
    if(hidden(s,p?'pine':'tree'))safeHedge(s,sd);
    else if(canPlace(s,9,6)&&unpaved(s,6))tree(s,sd,p,f);
  };
  const safeFlower=(s,c)=>{if(canPlace(s,5,4)&&unpaved(s,4))flower(s,c)};
  function border(x,y,yaw,n){
    const p=at(x,y,yaw),paint=club?P.iron:P.cream,cap=club?P.amber:P.white;
    if(!county)fence(p,n,22,paint,cap);
    else for(let j=0;j<n;j++){
      const a=p.sub(j*22,0,0),b=p.sub((j+1)*22,0,0);
      if(canPlace(a,6,4)&&canPlace(b,6,4))fence(a,1,22,paint,cap);
    }
    for(let j=0;j<n;j++){
      safeHedge(p.sub(j*22+10,0,8,0,.91),seed+j,P.leaf);
      for(let i=0;i<3;i++)safeFlower(p.sub(j*22+4+i*7,0,13,-yaw,.52+r()*.37),i===1?P.white:flowers);
    }
  }
  if(!league&&portrait){
    border(-153,77,Q,4);border(44,50,Q,6);border(-98,121,-Q,6);
    lamp(at(-80,-25));lamp(at(94,10));lamp(at(-28,111));
    garden(at(127,90,Q),6,6,club?0:1,r);
    borderFeature(at(-106,-45,Q),id,r);
    for(const k of signs)safeTree(at(k*91,-71,0,1.5),seed+(k+1),club,!club);
    for(const [x,y] of [[-110,10],[94,57],[-114,114],[-61,178],[123,172]])safeTree(at(x,y,0,1.4),seed+x,club,true);
  }else if(!league){
    for(const k of signs){
      border(k*57,-56,k===1?-Q:Q,6);
      border(k*112,86,k===1?Q:-Q,6);
      const x=k*93;
      safeTree(at(k*102,-37,0,1.55),seed+x,club,true);
      safeTree(at(k*228,13,0,1.55),seed+x+1,club,true);
      safeTree(at(k*245,80,0,1.2),seed+x+11,false,true);
      safeHedge(at(k*76,2,0,1.18),seed+x);
      lamp(at(k*79,35));
      lamp(at(k*116,88));
      const m=at(k*66,-31,k===1?-.26:.26);
      for(const j of [0,89])m.drum(P.oak,k*j,17,0,36,1);
      bunting(m.sub(k===1?0:-89,35,0),9,89,flowers,!village);
      borderFeature(at(k*187,-54,-k*Q),id,r);
      if(!county){
        garden(at(k*268,40,Q),7,6,k===1?1:2,r);
        garden(at(k*272,106,Q),6,5,k===1?2:1,r);
      }
      // These grow round the foot of a lamp post, at the corner of the paving.
      for(let j=0;j<4;j++){const s=at(k*(69+j*6),21+j*3,0,.65+j*.08);if(canPlace(s,5,4))flower(s,flowers)}
      for(let j=0;j<4;j++)safeHedge(at(k*(110+j*19),-16+j*4,0,1.2),seed+j);
    }
    border(-56,122,-Q,3);border(11,150,Q,4);
    for(const x of [-24,19])safeHedge(at(x,146,0,1.54),seed+x);
  }
  if(club){
    for(const k of signs){
      const s=at(k*(portrait?77:86),portrait?-110:-77,0,.85);
      standard(s,k);
      for(let i=0;i<3;i++)safeHedge(s.sub(21*i*k,0,-7*i),421+i,P.pine);
    }
  }
  if(county)return {road,ground};
  // Beyond the playable area the road crosses the stream.
  const bx=portrait?-56:105,by=edge+.11*bx;
  bridge(at(bx-39,by-20,-Q));
  for(let j=0;j<(portrait?92:123);j++){
    const x=(r()-.5)*width,y=(r()-.5)*height;
    if(abs(x)<(portrait?122:238)&&y>(portrait?-126:-55)&&y<edge+28)continue;
    if(bank(x,2*y)<14||road(x,2*y)<12)continue;
    if(j%4)tree(at(x,y,0,.84+r()*.77),seed+j,j%3===0||club,j%3!==0);
    else hedge(at(x,y,0,1+r()),seed+j);
  }
  for(let i=0;i<1580;i++){
    const x=(r()-.5)*width,y=(r()-.5)*height,d=road(x,2*y),dist=bank(x,2*y);
    if(dist<-11&&i%6===0){
      const s=at(x,y,0,.58+r()*.67,-6.8);
      s.drum(P.moss,0,0,0,.94,6);
      if(i%12)for(let j=0;j<5;j++)s.ball(P.pink,cos(j*1.26)*2,2,sin(j*1.26)*2,1.5,2.2,1.6,1);
    }else if(dist>3&&d>2){
      const s=at(x,y,0,.53+r()*.7);
      if(i%4===0)flower(s.sub(0,0,0,0,.22+r()*.18),i%8?flowers:P.white);
      else for(let k=-1;k<2;k++)s.ball(i%2?P.moss:P.lime,k*1.6,1,0,.64,1+r()*2,.58,1,-k*.6);
    }
  }
  return g;
}

function scene(id,portrait){
  const night=id==='fair';
  return square(night?'nest':id,portrait).draw({origin:[0,0,0],night});
}
C.village={scene,layout,square};
})();
