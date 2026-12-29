// Ground coordinates shared by the county bake, venue buttons and practice birds.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{P,bunting,fence,flower,hay}=A;
const {PI,cos,sin,abs,min,max,hypot,floor}=Math;
const town={x:722,y:267,name:'Olympic Grounds'};
const sites={
  pavilion:{name:'Olympic Pavilion',x:0,y:-4,sign:36},
  worms:{name:'Digging Pits',x:-118,y:-51,sign:30},
  flight:{name:'Feather Heights',x:118,y:-51,sign:30},
  obstacles:{name:'Training Grounds',x:118,y:48,sign:30},
  relayRace:{name:'Relay Stadium',x:-118,y:48,sign:30},
  tug:{name:'Rope Arena',x:0,y:86,sign:27}
};
const inside=(x,y)=>abs(x-town.x)<184&&y>town.y-87&&y<town.y+125;
// The oval and the paving are part of the terrain so they take cast shadows.
function surface(x,z,speck){
  const dx=x-sites.relayRace.x,dz=z-2*sites.relayRace.y;
  if(abs(dx)<56&&abs(dz)<34){
    const d=hypot(max(0,abs(dx)-22),dz);
    if(d<32){
      if(d>30.5||abs(d-23)<.68||abs(d-15)<.8||d>=15&&abs(dx-12)<1.2&&dz>0)return P.white[7];
      if(d>=15)return P.tile[(d>23?5:4)+(speck>.84?1:0)];
      return P.moss[5+(floor((dx+60)/7)%2)];
    }
  }
  const radius=hypot(x,z-2*sites.pavilion.y);
  if(radius<66){
    if(radius>62||abs(radius-54)<1.4)return P.hay[6];
    if(radius>56)return P.teal[4];
    const t=(floor((x+z)/9)+floor((x-z)/9))&1;
    return P.cream[4+t+(speck>.92?1:0)];
  }
  // A ring walk links the five pitches, with paths to the central podium.
  const side=abs(x),v=abs(z);
  const lane=min(abs(v-105)+max(0,side-118),abs(side-118)+max(0,v-105),
    abs(side-v*1.13)*.65+max(0,side-120),hypot(x,max(0,-z-100,z-174)),abs(z)+max(0,x+115));
  const edge=lane+sin(x*.12+z*.14)+sin(x*.21-z*.07)*1.6;
  if(edge<11+speck*2)return A.iso.path[edge>9?3:speck<.12?6:edge>7?4:5];
}
function pole(s,mat,h=29){
  s.drum(P.oak,0,h/2,0,h,1.2);
  s.drum(P.amber,0,2,0,4,2.6);
  s.ball(P.amber,0,h,0,2);
  if(!mat)return;
  for(let i=0;i<7;i++){
    const w=15-i*1.7;
    s.box(i===1?P.cream:mat,w/2,h-3-1.5*i,0,w,1.65,1);
  }
}
function garland(s,w,n,h){
  for(const x of [0,w])pole(s.sub(x,0,0),null,h);
  bunting(s.sub(0,h-1,0),n,w,P.pink);
}
function pavilion(s){
  const {drum,ball,box,sub}=s;
  drum(P.oak,0,2,-5,5,40);
  drum(P.amber,0,4,-5,2,40);
  drum(P.wood,0,5,-5,2,38);
  drum(P.teal,0,18,-8,24,27);
  for(let i=0;i<12;i++){
    const a=i*PI/6,p=sub(sin(a)*33,0,cos(a)*33-5,a);
    p.drum(P.cream,0,20,0,30,2.1);
    for(const y of [8,31])p.drum(P.amber,0,y,0,5,3.3);
    if(i%6!==0){
      p.box(P.night,0,19,-8,10,18,2);
      p.box(P.lake,0,20,-7,8,15,1);
      p.box(P.hay,0,20,-6,1,15,1);
    }
  }
  for(const d of [-1,1]){
    box(P.wine,d*6,17,20,11,23,3);
    ball(P.amber,d*2,17,22,1.2);
    pole(sub(d*46,0,4),d<0?P.wine:P.teal,45);
    for(let i=0;i<4;i++)flower(sub(d*(31+4*i),0,30-i*4,0,.68),i%2?P.pink:P.hay);
  }
  // A scalloped copper-trimmed roof and a winged golden egg.
  drum(P.oak,0,34,-5,4,44);
  drum(P.amber,0,36,-5,2,45);
  for(let i=0;i<24;i++){
    const a=i*PI/12,p=sub(0,0,-5,a);
    p.ball(i%2?P.cream:P.wine,0,34,43,5.9,4.8,2.1);
  }
  for(let i=0;i<7;i++)drum(i===5?P.amber:P.teal,0,38+i*2.4,-5,3.2,46-i*5,41-i*5);
  for(let i=0;i<12;i++){
    const p=sub(0,0,-5,i*PI/6);
    p.beam(P.hay,[0,54,12],[0,38,45],1.6,1.8);
    p.ball(P.amber,0,37,44,2.4);
  }
  for(const d of [-1,1]){
    const p=sub(d*22,0,20,d*.67);
    p.box(P.wine,0,23,0,10,19,2);
    p.box(P.hay,0,14,0,11,2.5,2.5);
    p.ball(P.cream,0,24,2,2.7,4,1);
  }
  drum(P.oak,0,55,-5,4,13);
  drum(P.amber,0,58,-5,3,15);
  ball(P.amber,0,69,-5,10,13,10,1);
  for(const d of [-1,1])for(let i=0;i<3;i++)
    ball(P.wheat,d*(10+i*4),64+i*3,-5,4.4,7-1.2*i,3,1.5,d*.65);
  // Gold, silver and bronze podium blocks on the front steps.
  box(P.oak,0,2,37,54,5,17);
  for(const [x,h,mat] of [[-16,10,P.iron],[0,15,P.hay],[16,7,P.wood]]){
    box(P.night,x,h/2+3,37,16,h,14);
    box(mat,x,h+3,37,16,3,15);
    const n=x===0?1:x<0?2:3;
    const digit=['','010110010010111','111001111100111','111001111001111'][n];
    for(let j=0;j<15;j++)if(+digit[j])box(mat,x+j%3-1,h/2+5-floor(j/3),44,1.2,1.2,1);
  }
}
function pits(s){
  const {box,ball,sub}=s;
  garland(sub(-43,0,-28),86,10,26);
  box(P.oak,0,1,0,93,3,53,2);
  for(let i=-1;i<=1;i++){
    box(P.wood,30*i,2,0,29,3,49);
    box(P.oak,30*i,3,0,25,2,45);
    for(let j=-2;j<=2;j++){
      ball(P.dirt,30*i,4,j*8.3,11,2.5,3.6,-.6);
      if(j===i)continue;
      const p=sub(30*i+sin(j*7+i)*6,5,j*8.3);
      for(let n=-2;n<=2;n++)p.ball(P.pink,n*1.6,1+cos(n*1.5)*1.7,0,1.4,1.9,1.3,1.5);
    }
  }
  for(const x of [-41,41]){
    const b=sub(x,0,-19);
    b.drum(P.teal,0,8,0,15,6,9);
    for(const h of [3,15])b.drum(P.cream,0,h,0,2,h===3?7.3:9.6);
    b.drum(P.oak,0,16,0,1.5,8);
    for(let j=0;j<7;j++)b.ball(P.pink,cos(j*2)*4,17+j%3,sin(j*2)*4,2,2,2,1);
  }
  pole(sub(-50,0,19),P.pink,24);
}
function heights(s){
  const {box,beam,drum,sub}=s;
  for(const z of [-11,11]){
    for(const x of [-36,-13])box(P.oak,x,x===-13?14:7,z,3,x===-13?28:14,3);
    beam(P.wood,[-36,2,z],[-13,25,z],3);
    beam(P.wine,[-49,10,z],[-8,31,z],3);
  }
  for(let i=0;i<10;i++)box(i===9?P.amber:P.wood,-47+i*4.2,12+i*2.1,0,4.7,2,24,.4,.46);
  for(let i=0;i<5;i++)drum([P.cream,P.tile,P.white,P.tile,P.amber][i],26,1+i*.32,3,1,25-i*5);
  const sock=sub(-36,0,-19);
  sock.drum(P.iron,0,25,0,51,1.3);
  for(let i=0;i<6;i++)sock.drum(i%2?P.cream:P.wine,2+i*4,48-i*.85,0,4.3,5-i*.42,4.58-i*.42,.25,-1.78);
  for(const x of [4,43])pole(sub(x,0,-24),P.lake,21);
  fence(sub(-43,0,27),2,17);
}
function course(s){
  const {box,sub}=s;
  box(P.dirt,0,.3,0,99,1,50,4);
  for(const z of [-23,23])for(let i=0;i<12;i++)box(i%2?P.white:P.tile,-44+i*8,1,z,8,1.6,3);
  for(const x of [-32,0,32]){
    for(const z of [3,19])box(P.wine,x,6,z,3,11,3);
    box(P.cream,x,11,11,3,3,21);
    box(P.tile,x,11,11,3.5,3.5,8);
  }
  for(const x of [-39,-23])hay(sub(x,1,-11,.14,.89));
  const tunnel=sub(31,0,-10,-.42);
  for(let i=0;i<5;i++)tunnel.drum(i%2?P.cream:P.teal,i*4-8,6,0,4.2,12,12,.4,PI/2);
  tunnel.drum(P.night,-10,6,0,1,9,9,.2,PI/2);
  for(const x of [-6,11])box(P.oak,x,5,-11,3,10,8);
  box(P.hay,2,10,-11,32,3,9,.3,-.17);
  for(const x of [-46,43])pole(sub(x,0,-24),P.tile);
}
function stadium(s){
  const {sub,box}=s;
  for(const d of [-1,1]){
    const p=sub(d*37,0,-29,-d*.45);
    for(let j=0;j<3;j++){
      p.box(P.wood,0,2+j*3,-j*5,26,5,6);
      p.box(j===1?P.cream:P.teal,0,5+j*3,-j*5,26,1.5,6);
    }
    for(const x of [-12,12])p.box(P.oak,x,14,-9,2,27,2);
    for(let j=-2;j<=2;j++)p.box(j%2?P.cream:P.tile,j*6,26,-4,6,2.5,19,.3,0,.25);
  }
  garland(sub(-23,0,-36),46,6,22);
  for(const x of [-8,8]){
    box(P.oak,x,3,0,10,6,9);
    const p=sub(x,6,0,0,1,x<0?-.45:.45);
    p.drum(x<0?P.amber:P.lake,0,8,0,18,2.7);
    for(const h of [2,14])p.drum(P.cream,0,h,0,2.6,2.8);
  }
}
function rope(s){
  s.box(P.wood,0,.8,0,98,2,41,3);
  for(const d of [-1,1]){
    for(let j=0;j<8;j++)s.box(P.hay,d*(15+j*4.4),2,0,4.1,2,38,.4);
    pole(s.sub(d*46,0,-18),d<0?P.teal:P.wine,28);
    fence(s.sub(d*31-15,0,-20),2,15,d<0?P.teal:P.wine);
  }
  for(let i=0;i<7;i++)s.ball(P.oak,sin(i),2,-16+i*5.3,11,1.4,5,i%2);
  for(const z of [-19,19])s.box(P.cream,0,4,z,2.5,8,3);
  s.box(P.cream,0,17,-19,2,34,2);
  s.ball(P.amber,0,34,-19,2.2);
}
function build(at,pavilionScale=1,clear=()=>true){
  for(const [key,draw] of Object.entries({pavilion,worms:pits,flight:heights,relayRace:stadium,obstacles:course,tug:rope})){
    const {x,y}=sites[key];
    draw(at(town.x+x,town.y+y,0,key==='pavilion'?pavilionScale:1));
  }
  for(const d of [-1,1]){
    garland(at(town.x+d*73-23,town.y-76),46,6,31);
    for(const x of [65,165])for(const y of [-66,32,69]){
      if(!clear(town.x+x*d,town.y+y))continue;
      const s=at(town.x+x*d,town.y+y);
      A.hedge(s.sub(0,0,0,0,.75),x+199+y);
      for(let j=-1;j<2;j++)flower(s.sub(j*4,0,5,0,.62),j?P.hay:P.pink);
    }
    for(const y of [-25,25]){
      const p=at(town.x+d*97,town.y+y);
      for(let j=0;j<3;j++)A.hedge(p.sub(-j*d*9,0,0,0,.64),441+j);
      for(let j=0;j<6;j++)flower(p.sub(-j*d*4,0,6,0,.51),j%2?P.white:P.pink);
    }
    fence(at(town.x+d*112-44,town.y+92),4,22,P.cream,P.tile);
    pole(at(town.x+d*67,town.y+94),P.amber);
  }
}
C.groundsArt={town,sites,inside,surface,build};
})();
