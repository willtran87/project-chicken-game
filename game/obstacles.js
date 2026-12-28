// Separate SDF pass for the objects that change between heats. The same
// cached models are used by live races, instant results and the Daily Cup.
(() => {
'use strict';
const C=CTL,{world,P,barrel,hay}=C.countyArt,{sin,cos,PI}=Math;
const BEAT_KEYS = [
  ['cart', 'beans', 'paperbag'],
  ['worm', 'plank', 'decoys'],
  ['pose', 'puddle', 'bow'],
  ['crate', 'apple', 'barrel'],
  ['seed', 'scarecrow', 'feeder'],
  ['curtain', 'switch', 'haybale'],
  ['sprint', 'kernel', 'photo']
];
const {density,elevation}=C.countyArt.iso;
function crate(s){
  const {box,beam}=s;
  box(P.wood,0,11,0,25,22,24,1);
  for(let i=0;i<4;i++){
    const face=s.sub(0,0,0,i*PI/2);
    for(const x of [-11,11])face.box(P.oak,x,11,13,2,22,2);
    for(const y of [2,20])face.box(P.cream,0,y,13,25,2.8,2);
    face.beam(P.cream,[-11,2,13],[11,20,13],2.8);
  }
}
// Bake the detailed marker and each lane's challenge separately. The foot
// pivot is shared by all models so shadows and landings stay on the dirt.
function obstacle(key,yaw=-PI/4,night=false,size=.7,side){
  const g=side?world(108,82,{scale:side.scale,elevation:side.elevation,night}):
    world(108,82,{scale:density,elevation,night,ground:()=>0,shadowPlane:true});
  const s=g.at(48,side?70:50,yaw,size),{sub,box,beam,ball,drum}=s;
  switch(key){
    case 'curtain':
      box(P.oak,0,2,0,50,4,20,1);
      box(P.violet,0,21,0,46,36,2);
      box(P.amber,0,41,0,54,4,5);
      for(const side of [-1,1]){
        for(let i=0;i<5;i++){
          const x=side*(6+i*4),p=[side*19,14,4+i*.55];
          const m=i===0?P.amber:i%2?P.tile:P.wine;
          beam(m,[x,39,3+i%2],p,5,4,1);
          beam(m,p,[side*(15+i*2),4,5],4,5,1);
        }
        ball(P.amber,side*19,14,8,5,1.7,2,1);
      }
      for(let j=-2;j<=2;j++)ball(P.wine,j*9,38,6,6,5,3);
      ball(P.amber,0,20,4,6.3,8,4,1);
      break;
    case 'trail':
      for(let i=-2;i<=2;i++)ball(P.hay,2*sin(i*17),1,i*6,1.8,1.8,2.4,1.3);
      break;
    case 'jump':
      for(const i of [-1,1])box(P.oak,14*i,4,0,2,8,3);
      for(let i=-3;i<=3;i++)box(i%2?P.white:P.tile,4*i,7,0,4,4,2);
      break;
    case 'cart':
      box(P.oak,0,10,0,42,3,24);
      box(P.wood,0,15,0,38,9,22);
      beam(P.oak,[16,10,0],[39,7,0],2.6);
      for(const f of [-1,1]){
        drum(P.oak,0,8,13*f,4,9,9,.6,0,PI/2);
        drum(P.amber,0,8,15*f,2,6,6,.5,0,PI/2);
        ball(P.night,0,8,17*f,2.4);
        box(P.wood,f*17,28,0,2.3,24,2.3);
      }
      for(let x=-3;x<=3;x++){
        box(x%2?P.tile:P.white,x*6,38,0,6.1,3,27,.8,0,.26);
        ball(x%2?P.tile:P.cream,x*6,34,13,3.1,3.6,2.2);
        ball(x%2?P.moss:P.wine,5*x,21,5,3.9);
      }
      break;
    case 'beans':case 'seed':
      for(let i=-2;i<=2;i++){
        const mark=i===0&&key!=='beans',m=mark?P.amber:key==='beans'?P.leaf:P.hay;
        const x=i*13,z=sin(i*4)*7;
        ball(m,x,5,z,mark?8:5,mark?10:5.6,4,1.6+i*.4,i*.7);
        if(mark)ball(P.cream,x-2,8,z+3.6,1.8,3,1,1.8);
      }
      break;
    case 'kernel':
      // A single golden maize kernel with the husk peeling away.
      ball(P.amber,0,13,0,12,15,9,1.15);
      ball(P.hay,0,20,0,12.4,8.8,9,1.1);
      ball(P.cream,-4,23,7,2.7,3.6,1.2,1);
      for(const f of [-1,1]){
        ball(P.leaf,f*9,7,4,14,4.7,6.1,1,f*.62);
        ball(P.lime,f*5,5,7,8,2.8,4,1,f*.55);
      }
      break;
    case 'paperbag':
      box(P.dirt,0,13,0,22,26,14,1.3);
      box(P.cream,0,26,0,25,4,15);
      box(P.oak,0,28,0,21,1,12);
      for(let i=0;i<4;i++)ball(P.hay,i*5-8,28,0,3.5,3+(i%2)*2,4);
      ball(P.tile,0,15,7,6.3,6.3,.9);
      ball(P.cream,0,15,8,3.2,4,1);
      break;
    case 'worm':case 'decoys':
      for(let j=key==='worm'?0:-1;j<=(key==='worm'?0:1);j++){
        const w=sub(j*23,0,j*5,0,j? .65:1);
        for(let i=0;i<12;i++)w.ball(j?P.violet:P.pink,i*1.7-10,4+sin(i*.7)*2+Math.max(0,i-7)*3,0,3.1);
        w.ball(j?P.violet:P.pink,10,19,0,5);
        for(const a of [-1,1])w.ball(P.night,10+2*a,21,4,1.12);
      }
      break;
    case 'plank':case 'puddle':
      // A soaked bank, then water that brightens toward the open sky.
      ball(P.oak,1,-.3,1,40,1.3,19,-.4);
      ball(P.oak,-19,-.3,-9,23,1.4,14,-.4);
      ball(P.lake,0,0,0,36,1.6,16,-3.7);
      ball(P.lake,-17,0,-9,18,1.8,11,-3.3);
      ball(P.lake,5,.55,3,25,1.5,9.5,-2.7);
      ball(P.lake,-19,.6,-9,11,1.7,6.5,-2.4);
      for(const [x,z,w] of [[-22,-11,6],[2,4,9],[16,0,5],[-5,10,4]])ball(P.white,x,1.75,z,w,.4,.8,-.6);
      // The set piece on the infield gets reeds and pebbles. The two in the
      // running lanes stay clear.
      if(key==='puddle'&&size>.6){
        for(const [x,z,r] of [[33,9,2.6],[28,14,1.8],[-37,-3,2.2]])ball(P.slate,x,.8,z,r,r*.7,r);
        for(const [x,z] of [[-33,-17],[35,-6]])for(let i=-1;i<=1;i++)
          beam(i?P.moss:P.lime,[x+i*2,0,z],[x+i*4.5,10-Math.abs(i)*3,z-1],1.5);
      }
      if(key==='plank')for(let j=-1;j<=1;j++){
        box(P.wood,0,3,j*7,74,2.8,6.7,.42,0,0,0,j*.67);
        for(const i of [-1,1])ball(P.iron,i*29,4.5,j*7,.8);
      }
      break;
    case 'bow':case 'pose':
      drum(P.oak,0,2,0,4,22);
      drum(P.wine,0,6,0,6,21);
      drum(P.amber,0,10,0,2,21);
      drum(P.violet,0,11,0,1,19,19,.4,0,0,-2.4);
      drum(P.amber,0,11.4,0,1,14.5,14.5,.4,0,0,-1);
      drum(P.violet,0,11.8,0,1,12.8,12.8,.4,0,0,-1.6);
      // A chalk star marks the spot for the pose.
      for(let i=0;i<5;i++){
        const a=i*PI*.4;
        beam(P.cream,[0,12.2,0],[sin(a)*8.5,12.2,cos(a)*8.5],2.5);
      }
      ball(P.cream,0,12.2,0,4,.7,4);
      for(const k of [-1,1]){
        drum(P.amber,k*18,16,-10,26,1.25);
        ball(P.amber,k*18,30,-10,3.1);
        box(key==='bow'?P.pink:P.teal,k*18,23,-8,8,10,1.75);
      }
      break;
    case 'crate':crate(s);break;
    case 'apple':
      for(const d of [-1,1])ball(P.wine,d*4,12,0,10,12,11,1);
      beam(P.oak,[0,19,0],[3,29,0],2.4);
      ball(P.leaf,7,26,0,7,2.9,4,2,.42);
      ball(P.cream,-7,19,8,2.4,2.9,1.1);
      break;
    case 'barrel':barrel(sub(0,0,0,0,2.1));break;
    case 'scarecrow':
      drum(P.wood,0,19,0,39,2);
      box(P.teal,0,21,0,16,20,8,3);
      box(P.teal,0,27,0,41,8,7,2);
      box(P.hay,0,27,0,49,5,5);
      ball(P.hay,0,37,0,9);
      drum(P.wood,0,45,0,2,14);
      drum(P.wood,0,49,0,7,8,6);
      drum(P.tile,0,47,0,2.2,8);
      for(const k of [-1,1])ball(P.night,k*3.5,39,8,1.4);
      ball(P.pumpkin,0,35,9,2.7);
      break;
    case 'feeder':
      drum(P.tile,0,3,0,6,16);
      drum(P.hay,0,6,0,2,14);
      drum(P.iron,0,16,0,22,11,9);
      drum(P.tile,0,30,0,9,15,3);
      ball(P.amber,0,36,0,3);
      break;
    case 'switch':
      box(P.slate,0,8,0,24,16,17,1.7);
      drum(P.iron,0,17,0,3,8);
      beam(P.night,[0,18,0],[7,31,0],3.6);
      ball(P.tile,7,32,0,5,5,5,1.5);
      for(let i=-1;i<=1;i++)ball(i?P.amber:P.lime,6*i,9,9,2,2,2,3);
      break;
    case 'haybale':
      for(let i=-1;i<=1;i++)hay(sub(14*i,i?0:16,0,0,1.6));
      break;
    case 'photo':
      for(const p of [[-13,0,5],[13,0,5],[0,0,-10]])beam(P.oak,p,[0,26,0],2.8);
      box(P.night,0,30,0,28,18,12,2.2);
      box(P.amber,0,30,5,29,19,2,1);
      box(P.night,0,30,6,26,16,2,1);
      drum(P.iron,0,30,8,6,7.5,7.5,.55,0,PI/2);
      ball(P.teal,0,30,11,5.5,5.5,2.5,1);
      ball(P.white,-2,32,13,1.7);
      box(P.cream,8,42,0,9,6,7,1);
      break;
    case 'sprint':
      for(const i of [-1,1]){
        box(P.oak,23*i,9,0,4,18,4);
        box(P.white,23*i,1,0,7,2,18);
      }
      for(let i=-4;i<=4;i++)box(i%2?P.white:P.tile,i*6,18,0,6.1,7,3,.27);
  }
  return g;
}
C.beatKeys=BEAT_KEYS;
C.trackArt.obstacle=obstacle;
})();
