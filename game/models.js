// Reusable SDF models for the pasture, fairground and course obstacles.
(() => {
'use strict';
const A=CTL.countyArt,{P,makeRng}=A,{cos,sin,PI,abs,sqrt}=Math;
function tree(s,seed,pine=false,fruit=false){
  const {drum,ball,beam}=s,r=makeRng(seed);
  drum(P.oak,0,10,0,23,3.9,2.2);
  for(const sign of [-1,1])beam(P.oak,[0,10,0],[9*sign,20,0],3.7,3.7,1);
  if(pine){
    for(let i=0;i<4;i++){
      const radius=14-i*2;
      drum(P.pine,20*r()*.06,20+8*i,0,20-i, radius,.55,1.8,0,0,i*.36);
      for(let j=0;j<7;j++){
        const x=cos(j*.897)*radius*.56,z=sin(j*.897)*radius*.56;
        drum(P.pine,x,17+8*i+r()*2,z,14,radius*.54,.3,1.5,0,0,i*.35);
      }
    }
    return;
  }
  // Interlocking main boughs carry clumps of leaves at three scales.
  const leaf=seed%3?P.leaf:P.moss;
  for(const [x,y,z,a] of [[0,27,0,16],[-10,21,1,11],[11,22,1,10],[1,23,9,11],[-2,34,-3,12]]){
    ball(leaf,x,y,z,a,a*.91,a,-.4);
    for(let i=0;i<20;i++){
      const angle=r()*PI*2,h=r()*1.65-.65,span=sqrt(1-h*h)*a*.88;
      const X=x+cos(angle)*span,Y=y+a*h*.88,Z=z+sin(angle)*span;
      const d=(.24+r()*.25)*a;
      ball(leaf,X,Y,Z,d,d*.8,d,r()*1.25-.5);
      if(i%3===0)ball(leaf,X-1,Y+d*.54,Z+1,d*.61,d*.49,d*.61,r());
      if(fruit&&h<.35&&i%4===0){
        ball(P.wine,X+cos(angle)*d,Y-1,Z+sin(angle)*d,1.8,1.9,1.8,1);
        ball(P.lime,X+cos(angle)*d+.5,Y+.7,Z+sin(angle)*d,1,.5,1);
      }
    }
  }
}
function hedge(s,seed,mat=P.moss){
  const r=makeRng(seed);
  s.ball(mat,0,5,0,10,7,9,-.2);
  for(let j=0;j<34;j++){
    const t=r()*6.283,h=r(),a=(1-h*.57)*9;
    s.ball(mat,cos(t)*a,3+h*9,sin(t)*a,2+r()*2,2.7,3.3,r()*1.5-.5);
  }
}
function fence(s,n,len=25,paint=P.white,cap=P.cream){
  for(let j=0;j<=n;j++){
    const x=j*len;
    s.box(paint,x,7,0,3.7,14,3.7,.55);
    s.box(cap,x,14,0,4.8,1.9,4.8,.36);
    s.box(paint,x,15.1,0,3.6,1,3.6);
    for(const y of [5,10]){
      if(j<n)s.box(paint,x+len/2,y,0,len,2.6,2,.27);
      s.ball(P.slate,x,y,1.8,.54,.54,.44);
    }
  }
}
function hay(s){
  s.box(P.hay,0,5.4,0,17.5,10.8,12,1.9);
  for(const x of [-5.3,5.3])s.box(P.oak,x,5.4,0,1.3,11.5,12.5,.45);
  for(let j=0;j<5;j++)s.box(P.wheat,1-j%4,2+j*1.73,6.04,8-j,.55,.4,.18,0,0,0,j%3-1);
}
function barrel(s){
  s.drum(P.wood,0,4,0,8,5.2,6);
  s.drum(P.wood,0,11,0,7,6,5.2);
  for(const y of [2.7,11.7,14.2])s.drum(y>13?P.oak:P.slate,0,y,0,1.25,y>13?5.5:6.1);
  s.drum(P.wood,0,14.7,0,.8,4.4);
  s.drum(P.oak,-1.4,15.1,1,.6,1.1);
}
function flower(s,c=P.hay){
  const {ball,drum}=s;
  drum(P.leaf,0,7,0,15,.7);
  for(const f of [-1,1])ball(P.leaf,f*2,7+f*2,0,3.2,1.35,1.2,.8,f*.58);
  for(let i=0;i<8;i++)ball(c,cos(i*PI/4)*3.45,15+sin(i*PI/4)*3.45,0,2,2,1.5,2.1);
  ball(c===P.hay?P.oak:P.amber,0,15,1.2,2.4,2.4,1.6,1);
}
function bunting(s,n,length,m,lantern=false){
  const h=t=>-sin(t*PI)*length*.065;
  for(let i=0;i<n;i++){
    const x=length*i/n,d=length/n,y=h((i+.5)/n);
    s.beam(P.oak,[x,h(i/n),0],[x+d,h((i+1)/n),0],.88);
    const mat=[m,P.amber,P.teal,P.wine,P.white][i%5];
    if(lantern){
      s.drum(P.oak,x+d/2,y-1,0,2.5,1.9);
      s.ball(i%2?P.amber:P.tile,x+d/2,y-4,0,3,3.6,3,3.9);
      s.ball(P.cream,x+d/2,y-3.8,2.4,1.8,2.1,1,6);
      s.drum(P.oak,x+d/2,y-7.2,0,1.6,1.6);
    }else{
      for(let k=0;k<5;k++)s.box(mat,x+d/2,y-1.3*k-.45,0,(5-k)*1.38,1.5,.8,.22,0,0,0,1.1);
    }
  }
}
// The season on a rope: a pennant in the color of the skill that won each
// race, a bare peg for a loss and an empty stretch for a day still to come.
// On Fair night the gaps are filled with lanterns.
function seasonRope(s,line,length,fair=false){
  const n=8,h=t=>-sin(t*PI)*length*.065;
  for(let i=0;i<n;i++){
    const x=length*i/n,d=length/n,y=h((i+.5)/n),won=line[i]>=0;
    s.beam(P.oak,[x,h(i/n),0],[x+d,h((i+1)/n),0],1);
    if(won){
      const mat=[P.teal,P.amber,P.violet][line[i]];
      for(let k=0;k<8;k++)s.box(k===1?P.white:mat,x+d/2,y-1.55*k-.6,0,(8-k)*1.72,1.75,1,.2,0,0,0,1.2);
    }else if(fair){
      s.drum(P.oak,x+d/2,y-1,0,2.5,1.9);
      s.ball(i%2?P.amber:P.tile,x+d/2,y-4.4,0,3.4,4,3.4,3.9);
      s.ball(P.cream,x+d/2,y-4.2,2.8,2,2.3,1.1,6);
    }else if(line[i]===-1)s.box(P.wood,x+d/2,y-1.6,0,1.7,4,1.6,.4);
  }
}
// The same rig and planted feet as the flock. Seat numbers, not career
// owners or the simulation RNG, determine team colours and reactions.
const crowdFrames=40;
function spectator(seat,n,tick){
  const bird={owner:n%8,scarf:(n*3+1)%8,sex:n%2?'H':'R',tail:n%3,comb:n%3,
    color:[0,3,2,1,3,0,1,2,3,2,0,3,1,3,2,0][n%16],stripe:n%3===2?1:0};
  let turn=0,action='idle',frame=n%5;
  if(tick!=null){
    const beat=(tick+n*17)%crowdFrames,t=beat/crowdFrames;
    // Glance down the straight, then call, nod or lift the wings. Stagger
    // both the gesture and the quieter idle cycle across neighbouring seats.
    turn=.28*sin(t*2*PI)+.1*sin(4*PI*t);
    if(beat<8){
      action=['emote','quest-give','talk','emote','talk','quest-give'][n%6];
      frame=beat;
    }else frame=((beat-8)/2)%8;
  }
  seat.sub(0,0,0,turn,A.iso.birdScale).chicken(bird,{action,frame,frames:8});
}
function windowPane(s,w=10,h=12){
  s.box(P.oak,0,0,0,w+2,h+2,2);
  s.box(P.night,0,0,1,w,h,1.5);
  s.box(P.teal,0,1,1.6,w-2,h-4,1,0,0,0,0,.35);
  for(const x of [-1,0,1])s.box(P.cream,x*w*.5,0,2,w*.095,h+1,1.3);
  for(const y of [-1,0,1])s.box(P.cream,0,y*h*.5,2,w+1.4,h*.09,1.3);
  s.box(P.white,0,-h/2-1,1.6,w+4,1.6,4);
}
Object.assign(A,{tree,hedge,fence,hay,barrel,flower,bunting,seasonRope,spectator,crowdFrames,windowPane});
})();
