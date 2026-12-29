// County League Square. All elevations, poses and surfaces are expressed in
// the same physical units as the yard. The public record board has a separate
// small depth pass so a fixture never invalidates the entire background.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{P,iso,world,windowPane,bunting}=A;
const {sin,cos,PI}=Math,sides=[-1,1],Q=PI/4;
const panorama={width:928,height:684,fit:[428,260],sites:[[0,-32],[-151,13],[151,13],[0,97]],walk:[58,86,11]};
const portrait={width:550,height:750,fit:[276,412],sites:[[0,-106],[-66,20],[66,32],[0,163]],walk:[62,111,11]};
const layout=vertical=>vertical?portrait:panorama;
function flag(s,color,dir){
  s.drum(P.night,0,21,0,42,1);
  s.drum(P.iron,0,3,0,6,3,2);
  s.ball(P.amber,0,43,0,2.1);
  for(let j=0;j<8;j++){
    const z=2*sin(j*.83),x=dir*(1.7+j*2.65),y=34-j*.4;
    s.box(color,x,y,z,2.95,14,1.6,.4,0,0,0,.8);
    s.box(P.amber,x,y-5,z,3,1.4,2);
    if(j>1&&j<6)s.box(P.white,x,y+1,z+1,3,j===2||j===5?3:6,1);
  }
}
function clockFace(s){
  for(const [z,r,m] of [[0,13,P.oak],[1,12,P.amber],[2,10.7,P.cream]]){
    s.drum(m,0,0,z,2.5,r,r,.4,0,PI/2,1);
  }
  for(let j=0;j<12;j++){
    const a=j*PI/6;
    s.box(P.night,8.7*sin(a),8.7*cos(a),3.6,1.1,j%3?1.5:2.7,1,.12,-a);
  }
  s.beam(P.night,[0,0,4],[-4,3,4],1.9);
  s.beam(P.night,[0,0,4],[3,6.4,4],1.5);
  s.ball(P.wine,0,0,4.7,1.5);
}
function copperRoof(s,w,d,n,m){
  s.box(P.night,0,0,0,w+1,3,d+1);
  for(let j=0;j<n;j++){
    const a=w-j*5,b=d-j*5;
    s.box(m,0,2+j*3.1,0,a,4,b,.65,0,0,0,j%3*.35);
    s.box(m,0,1+j*3.1,0,a+.8,1.2,b+.8,.45,0,0,0,1.7);
    for(let k=-1;k<=1;k+=2){
      for(let i=-a/2+6;i<a/2;i+=8)s.box(m,i,2.5+j*3.1,k*b/2,.86,3,1,.25,0,0,0,.9);
      for(let i=-b/2+6;i<b/2;i+=8)s.box(m,k*a/2,2.5+j*3.1,i,1,3,.86,.25,0,0,0,1);
    }
  }
}
function hall(s,{planter,steps}){
  // Two brick galleries and a limestone portico around the league clock.
  s.box(P.slate,0,3,0,103,6,55);
  s.box(P.cream,0,22,-3,98,34,45);
  for(let y=0;y<5;y++)s.box(P.cream,0,8+6*y,-3,98.9,1,45.9);
  for(const side of sides){
    windowPane(s.sub(side*49.5,22,-3,side*PI/2),16,20);
    for(const x of [25,40]){
      const w=s.sub(x*side,22,20);
      windowPane(w,10,17);
      w.box(P.slate,0,11,2,13,2,3);
      w.box(P.wood,0,-11,2,14,2,3);
    }
    for(const x of [17,48]){
      s.box(P.white,side*x,22,21,3,34,3);
      s.box(P.amber,side*x,36,21,4,3,4);
    }
    planter(s.sub(side*32,0,29),91,side===1?P.wine:P.teal,6);
    flag(s.sub(side*49,0,27),side===1?P.wine:P.teal,side);
  }
  copperRoof(s.sub(0,39,-3),107,55,6,P.teal);
  s.box(P.wood,0,39,11,34,71,36);
  for(let j=0;j<9;j++)s.box(P.wood,0,31+j*4.7,11,35,4.2,37,.3,0,0,0,j%2*.5);
  for(const k of sides){
    s.box(P.cream,15.5*k,53,28,3,38,3);
    s.box(P.cream,15.5*k,53,-6,3,38,3);
    s.box(P.white,15*k,21,34,4,34,4);
    for(const y of [7,35])s.box(P.amber,15*k,y,34,6,3,6);
    s.box(P.oak,5.8*k,20,30,11.5,27,2.8);
    for(let i=0;i<3;i++)s.box(P.teal,k*(2+i*3.6),20,32,3.5,26,2);
    for(const y of [12,27])s.box(P.night,k*5.5,y,33,11,1.7,1.5);
    s.ball(P.amber,k*2.2,20,34,1.3);
  }
  for(const y of [38,44,71])s.box(P.cream,0,y,12,38,3,40);
  s.box(P.slate,0,38,32,41,3,14);
  s.box(P.amber,0,40,33,40,1.6,14);
  clockFace(s.sub(0,57.5,30));
  clockFace(s.sub(-17,57,10,-PI/2,.84));
  copperRoof(s.sub(0,73,11),41,40,7,P.teal);
  s.drum(P.amber,0,97,11,6,4.7,1.2);
  s.ball(P.amber,0,101,11,2.8,3.8,2.8,1);
  s.box(P.iron,0,3,32,37,6,12);
  steps(s.sub(0,0,38),34,P.wine);
}
function terraces(s,{deck,county}){
  // Leave the two inspectable entrants to the foreground pass.
  deck(s,83,56,4);
  for(let i=0;i<2;i++){
    const z=i*23-12,y=25-i*17;
    s.box(P.oak,0,y/2,z,80,y,22);
    s.box(P.wood,0,y,z,81,2,23);
    for(const h of [y-1,y-5])s.box(P.cream,0,h,z+11,80,1.5,2);
    for(let j=0;j<3;j++){
      const n=i*3+j;
      A.spectator(s.sub((j-1)*26,y+1,z,.05+sin(n*1.9)*.36),n,county?.crowdFrame);
    }
  }
  for(const k of sides){
    s.box(P.wine,k*41,21,-13,3.2,39,22);
    s.box(P.cream,k*41,41,-13,4.6,2.5,23);
    for(const z of [-25,22])s.box(P.oak,k*41,z<0?20:9,z,4,z<0?40:18,4);
    s.beam(P.amber,[41*k,41,-24],[41*k,17,24],2.6,2.8);
    flag(s.sub(k*35,25,-21),k===1?P.teal:P.wine,k);
  }
  s.box(P.oak,0,14,26,84,3,3);
  bunting(s.sub(-38,14,28),9,76,P.wine);
}
function papers(s){
  for(let j=0;j<6;j++){
    const t=s.sub(0,j*1.45,0,sin(j)*.085);
    t.box(P.white,0,0,0,14,1.4,11);
    t.box(P.slate,0,.8,-3.4,11,.4,1.5);
    t.box(P.teal,-3,.8,1,5,.4,5);
    for(let i=0;i<3;i++)t.box(P.iron,3,.8,i*2-1,5,.4,1);
  }
}
function news(s,{deck,canopy,planter,barrel}){
  deck(s,62,48,4);
  s.box(P.wine,0,22,-6,52,36,34);
  for(const k of sides){
    s.box(P.cream,26*k,23,11,3,39,3);
    s.box(P.cream,26*k,23,-23,3,39,3);
    windowPane(s.sub(k*27,23,-6,k*PI/2),14,18);
    s.box(P.wood,k*24,21,21,2.6,38,2.6);
  }
  s.box(P.night,0,24,11,44,24,2);
  for(let j=0;j<8;j++){
    const x=j*5.3-18.5;
    s.box([P.white,P.tile,P.amber,P.slate][j%4],x,22,13,4.1,12+j%3*1.8,2);
  }
  s.box(P.wood,0,10,22,52,13,8);
  s.box(P.cream,0,17,22,55,2,11);
  for(const x of [-16,0,16])papers(s.sub(x,19,23,0,.83));
  copperRoof(s.sub(0,41,-6),59,42,5,P.slate);
  canopy(s.sub(0,36,20,0,.82),9,13,P.teal);
  // A giant folded broadsheet is the rooftop sign.
  const p=s.sub(0,66,-3,0,1,-.09);
  p.box(P.oak,0,0,0,35,24,4);
  p.box(P.cream,0,0,2,33,22,2);
  p.drum(P.white,-16,0,3,24,2.3);
  p.box(P.wine,0,7,3,27,3.2,1);
  p.box(P.teal,-7,-2,3,11,11,1);
  for(let j=0;j<4;j++)p.box(P.slate,7,2-j*3,3,13-j,1.2,1);
  planter(s.sub(-35,0,6,PI/2),36,P.hay,5);
  barrel(s.sub(35,0,-3));papers(s.sub(35,16,-3,0,.8));
  const box=s.sub(32,0,18,-.2);
  box.box(P.oak,0,8,0,3,16,4);
  box.box(P.tile,0,18,0,11,10,13,2);
  box.box(P.night,0,20,6.8,8,2,1);
  box.box(P.amber,-6,24,0,1,10,1);
  box.box(P.wine,-6,28,2,1,3,6);
}

// Seven regular fixtures count towards this record. The fair has a separate title.
function record(s,o){
  const played=Math.min(7,Math.max(0,s.day-1+Number(s.matches.some(m=>m.day===s.day&&m.season===s.season))));
  const wins=Math.max(0,Number(o.wins)||0);
  return [wins,Math.max(0,played-wins)];
}
const marks={
  W:['10101','10101','10101','10101','01010'],L:['100','100','100','100','111'],
  0:['111','101','101','101','111'],1:['010','110','010','010','111'],
  2:['111','001','111','100','111'],3:['111','001','111','001','111'],
  4:['101','101','111','001','001'],5:['111','100','111','001','111'],
  6:['111','100','111','101','111'],7:['111','001','010','010','010'],
  8:['111','101','111','101','111'],9:['111','101','111','001','111']
};
function digit(s,v,x,y,unit,m){
  const grid=marks[v]??marks[Math.max(0,Math.min(9,Math.trunc(Number(v)||0)))];
  if(!grid)return;
  grid.forEach((row,j)=>{
    for(let i=0;i<row.length;i++)if(row[i]==='1'){
      s.box(m,x+(i-(row.length-1)/2)*unit,y+(2-j)*unit,4,
        unit+.05,unit+.05,1.3,.1,0,0,0,3);
    }
  });
}
function scoreboard(s){
  s.box(P.slate,0,2,0,65,4,14,.9);
  for(const k of sides){
    s.box(P.oak,k*23,20,0,4,40,5);
    s.box(P.iron,k*23,6,0,6,5,7);
    s.ball(P.amber,k*23,42,0,2.6);
  }
  s.box(P.oak,0,25,0,65,30,5);
  s.box(P.night,0,25,2,61,27,2);
  for(const y of [11,39])s.box(P.amber,0,y,0,67,2,7);
  for(const k of sides){
    s.box(k===1?P.wine:P.teal,16*k,25,3,28,23,1);
    s.box(P.night,11*k,25,3.5,12,19,1);
  }
  digit(s,'W',-23,25,1.95,P.white);digit(s,'L',23,25,2.1,P.white);
  for(const y of [22,28])s.ball(P.amber,0,y,3,1.6,1.6,1.6,1.6);
}
let last;
function scoreOverlay(wins,losses){
  if(!last||last.wins!==wins||last.losses!==losses){
    const g=world(48,42,{scale:iso.density,elevation:iso.elevation}),s=g.at(24,41,-.17);
    digit(s,wins,-11,25,3.1,P.amber);
    digit(s,losses,11,25,3.1,P.amber);
    last={image:g.draw(),wins,losses};
  }
  return last.image;
}
function build(g,vertical,props){
  const {at}=g,[main,left,right,front]=layout(vertical).sites;
  const canPlace=(s,ps=8,pr=5)=>{
    if(!props.county)return true;
    const pt=s.point(0,0,0);
    return props.county.okWorld(pt[0],pt[2]*.5,ps,pr);
  };
  hall(at(...main,.505,props.county?.landmark),props);
  terraces(at(...left,.54),props);
  news(at(...right,-.57),props);
  scoreboard(at(...front,-.17));
  for(const k of sides){
    const c=k<0?P.teal:P.wine;
    const x=k*(vertical?104:190),y=vertical?-49:-46;
    const s=at(x,y,k<0?Q:-Q);
    for(let j=0;j<3;j++){
      const p=s.sub((j-1)*22,0,0);
      p.drum(P.slate,0,2,0,4,7.5);
      p.drum(P.cream,0,6,0,6,5.5,5);
      flag(p.sub(0,9,0,0,j===1?1.2:.84),j===1?P.amber:c,k);
      if(canPlace(p.sub(0,0,10),8,5))A.hedge(p.sub(0,0,10,0,.82),402+j,P.pine);
    }
    props.planter(at(k*32,front[1]+3,k*.36),91,c,3);
    if(!vertical){
      props.lamp(at(k*102,57));
      props.lamp(at(k*78,-9));
      for(const [tx,ty,sz,sd,pine,fr] of [
        [k*122,-48,1.6,600+k,true,false],
        [k*220,36,1.46,718+k,true,false],
        [k*249,71,1.3,823+k,false,true],
        [k*203,93,1.18,763+k,false,true]
      ]){
        const ts=at(tx,ty,0,sz);
        const pt=ts.point(0,0,0);
        if(canPlace(ts,9,6)&&!props.county?.hides(pt[0],pt[2]*.5,sz,pine?'pine':'tree'))A.tree(ts,sd,pine,fr);
      }
      for(let j=0;j<4;j++){const hs=at(k*(141+j*17),88+j*3,0,1.12),pt=hs.point(0,0,0);if(canPlace(hs,8,5)&&!props.county?.hides(pt[0],pt[2]*.5,1.12,'hedge'))A.hedge(hs,409+j)}
      for(let i=0;i<5;i++){const fs=at(k*(145+i*9),97+i*2,0,.83);if(canPlace(fs,5,4))A.flower(fs,c)}
      const rail=at(k*94,100,k<0?-3*Q:-Q);
      const count=k<0?3:6;
      if(!props.county)A.fence(rail,count,22,P.white,c);
      else for(let j=0;j<count;j++){
        const a=rail.sub(j*22,0,0),b=rail.sub((j+1)*22,0,0);
        if(canPlace(a,6,4)&&canPlace(b,6,4))A.fence(a,1,22,P.white,c);
      }
      for(let j=0;j<count;j++){
        if(canPlace(rail.sub(j*22+11,0,9),8,5))A.hedge(rail.sub(j*22+11,0,9),834+j);
        if(canPlace(rail.sub(j*22+11,0,16),6,4))props.planter(rail.sub(j*22+11,0,16),j,c,4);
      }
      const arch=at(k*60,-44,-k*.23);
      for(const j of [0,104])arch.drum(P.oak,k*j,16,0,33,1);
      bunting(arch.sub(k>0?0:-104,32,0),12,104,c);
      if(!props.county)C.farmArt.garden(at(k*268,14,Q),12,14,0,A.makeRng(948));
    }else{
      props.lamp(at(k*107,73));
      A.tree(at(k*119,122,0,1.24),524+k,false,true);
      A.tree(at(k*99,-104,0,1.44),591+k,true);
      const rail=at(k*53,166,k<0?3*Q:Q);
      A.fence(rail,5,23,P.white,c);
      for(let j=0;j<5;j++)A.hedge(rail.sub(11+j*23,0,9),481+j);
    }
  }
}
C.leagueArt={layout,build,record,scoreOverlay};
})();
