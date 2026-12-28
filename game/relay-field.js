// The same split clock drives all four lanes. A team starts the next
// stretch as far behind the leader as it finished the previous one.
(() => {
'use strict';
const C=CTL,R=C.relayRace,A=C.countyArt,{P}=A,{sprite,colours}=C.obstacleField;
const {round,floor,sin,cos,PI,min,max}=Math;
const width=500,height=218,goal=446,lane=i=>187-40*i;
const clamp=t=>max(0,min(1,t));
const F=C.venues.field;
function box(g,c,x,y,w,h){
  g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h));
}
function oval(g,c,x,y,w,h){
  for(let j=-h;j<=h;j++){
    const r=round(w*Math.sqrt(1-j*j/h/h));
    box(g,c,x-r,y+j,2*r+1,1);
  }
}
function badge(g,text,x,y,bg){
  g.font='13px Coop, sans-serif';g.textAlign='center';
  const w=Math.ceil(g.measureText(text).width/2)+5;
  box(g,'#40222c',x-w-1,y-13,2*w+2,19);box(g,bg,x-w,y-12,2*w,16);
  g.fillStyle='#fff8cf';g.fillText(text,x,y);
}
function stadium(hour){
  const cv=document.createElement('canvas');cv.width=width*2;cv.height=height*2;
  const g=cv.getContext('2d'),rng=A.makeRng(593);
  if(!g)return cv;
  g.scale(2,2);
  F.horizon(g,width*2,60,.4,hour);F.turf(g,width,15,height,(x,y)=>F.lawn(x,y,1.6));
  for(let i=0;i<4;i++){
    const y=lane(i);
    box(g,'#893c28',0,y-31,width,40);
    box(g,i?'#c46b40':'#d88836',0,y-29,width,37);
    box(g,i?'#d97e4e':'#f7a846',0,y-26,width,31);
    for(let j=0;j<800;j++)box(g,rng()<.55?'#ffe3a93d':'#58251827',rng()*width,y-27+rng()*34,rng()*4+1,1);
    box(g,'#ffefc3',0,y-31,width,2);
    for(let x=32;x<width;x+=27)box(g,'#ffe6ba60',x,y-9,10,1);
    for(let a=0;a<2;a++)for(let j=-3;j<=3;j++)box(g,'#fff2bb',275+a*12-Math.abs(j)*2,y-10+j*2,5,2);
  }
  box(g,'#fff1a3',0,196,width,3);
  F.tone(g,hour,0,15,width,height-15);
  for(let i=0;i<4;i++)badge(g,String(i+1),15,lane(i)-6,colours[i]);
  const scene=A.world(width,height,F.plane),{at}=scene;
  for(let i=0;i<25;i++){
    A.hedge(at(i*21,16,0,1.25),i+73,i%3?P.leaf:P.moss);
    A.hedge(at(i*21,231,0,1.38),i+17);
    A.flower(at(i*21,221,0,.86),[P.pink,P.cream,P.hay][i%3]);
    if(i%4)A.spectator(at(i*21,30,0,.88),i*5);
  }
  A.fence(at(0,36,0,.92),25,22);
  for(let i=0;i<=6;i++){
    const post=at(i*82+4,34);
    post.drum(P.oak,0,16,0,32,1.8);post.ball(P.amber,0,32,0,2.8);
    if(i<6)A.bunting(post.sub(0,32,0),8,82,P.tile);
  }
  g.drawImage(scene.draw(),0,0,width,height);
  return cv;
}
const scenery=F.daylit(stadium);
function markings(g,n,close=false){
  const x=n?110:316,top=close?lane(0)-29:37;
  box(g,'#ffe9755c',x,top,108,196-top);
  for(const edge of [x,x+106])box(g,'#ffeaa5',edge,top,2,196-top);
  for(let i=0;i<(close?1:4);i++){
    const y=lane(i);
    for(let j=0;j<11;j++)box(g,'#ffeb83',x+2+j*9,y+4,5,2);
    if(n===3){
      for(let k=0;k<3;k++)for(let a=0;a<8;a++)box(g,(k+a)%2?'#492939':'#fffcdb',goal-6+k*5,y-31+a*5,5,5);
    }else{
      box(g,'#ffeab7',goal,y-30,3,38);
      for(let a=-4;a<=4;a++)box(g,'#ffedaa',475-Math.abs(a)*2,y-11+2*a,4,2);
    }
  }
  if(close)return;
  badge(g,n?'EXCHANGE':'FIRST PASS',x+53,211,'#854022');
  if(n===3)badge(g,'FINISH',goal,211,'#285638');
}
function bird(g,b,x,y,action,frame,size=50,flip=false){
  oval(g,'#48212970',x,y,size*.3,4);
  const anchor={},pic=sprite(C.ui.s.birds[b.id],action,frame,anchor);
  g.save();g.translate(round(x),round(y));if(flip)g.scale(-1,1);
  g.drawImage(pic,-size/2,-round(size*.8),size,size);g.restore();
  return {x:x+size*anchor.x*(flip?-1:1),y:y+size*anchor.y};
}
function baton(g,x,y,angle,colour){
  g.save();g.translate(round(x),round(y));g.rotate(angle);
  box(g,'#4c2523',-2,-4,23,8);box(g,'#ffb305',-1,-3,21,6);
  box(g,'#fff495',0,-3,19,2);
  for(const dx of [1,14]){box(g,colour,dx,-3,4,6);box(g,'#ffffff85',dx,-3,4,2)}
  g.restore();
}
function podium(g,field,places,t){
  box(g,'#42762d',0,36,width,162);
  for(let j=0;j<18;j++)box(g,j%2?'#639838':'#71aa40',0,37+j*9,width,9);
  F.tone?.(g,C.county?.hour||'noon',0,36,width,162);
  const order=[0,1,2,3].sort((a,b)=>places[a]-places[b]);
  order.forEach((i,j)=>{
    const x=[189,67,311,433][j],place=places[i],h=[0,59,39,24,6][place],y=182-h;
    box(g,'#583122',x-60,y-2,120,h+10);
    box(g,['','#ffc537','#cbd9dd','#df8e49','#ab673a'][place],x-58,y,116,h+6);
    box(g,'#fff5b1',x-57,y,114,4);
    if(place!==4)badge(g,String(place),x,y+15+h/3,'#67361e');
    for(const a of [0,1])bird(g,field[i].runners[a],x-27+a*54,y,place===1?'emote':'idle',floor(t*5+i+a)%8,72,!!a);
    badge(g,i?'Lane '+(i+1):'YOU',x,y-52,colours[i]);
  });
  for(let j=0;j<66;j++)box(g,['#fb4243','#fff7bb','#77d8fe','#ffda22'][j%4],(j*93+sin(t+j)*11)%width,(j*67+t*32)%height,3,2);
}
const runEnd=.91,signalAt=.12,contactAt=n=>n ? .32 : .12;
function laneFrame(g,team,i,n,p,elapsed,t){
  const y=lane(i),active=n%2,receiver=team.runners[active],sender=team.runners[1-active];
  const idle=floor(t*5+i)%8,k=p?.k??0,delay=p?.fault?R.penalty:0;
  const clean=p?p.duration-delay:60;
  const lost=delay*clamp((elapsed-clean*contactAt(n))/R.penalty);
  const fault=lost>0&&lost<delay,move=clamp((elapsed-lost)/clean);
  const done=!!p&&elapsed>=p.duration,running=move>0&&!done&&!fault;
  // Stop and pass plants both birds. A moving handoff gives the receiver
  // a run-up, then keeps the pair together until the baton changes beaks.
  const approach=clamp(move/.29),pass=clamp((move-.29)/.10),run=clamp((move-.39)/.61);
  const meet=136+k*7,pace=k*11;
  const from=n?52+(meet-52)*approach+pace*pass+run*(k?26:7):412;
  const separation=47;
  const x=n?meet+separation-23*k*(1-approach*approach)+pace*pass+
    (goal-meet-separation-pace)*run:51+315*move;
  const turning=n&&pass>.5&&pass<1,receiving=n&&pass<.5;
  const carrier=receiving?1-active:active,stride=a=>floor(a*10/32)%10;
  const fetching=n&&pass<1,waiting=fetching&&(!k||!running);
  const action=done?'emote':fault?'stumble':turning?'receive':waiting||!running?'idle':'run';
  const frame=action==='run'?stride(x):turning?round((pass-.5)*16):fault?round(lost/delay*7):idle;
  const hop=n&&k===2&&!fault?5*sin(PI*pass):0;
  const runnerY=n?y-4+min(1,run*3)*5-hop:y+1;
  const senderRunning=n&&running&&(move<.29||k&&pass<1);
  const a=bird(g,sender,from,n?y+1:y-4,senderRunning?'run':'idle',senderRunning?stride(from):idle,50,!n);
  const b=bird(g,receiver,x,runnerY,action,frame,50,!!(fetching&&!turning));
  if(!i)A.ring(g,receiving?from:x,receiving?y+1:runnerY+hop,17,'#fff4a5');
  const signal=!!(n&&p?.whistle&&move>=signalAt&&move<contactAt(n));
  if(signal){
    for(let j=0;j<3;j++){
      const r=8+j*4+(move-.12)*26;
      g.beginPath();g.arc(x-9,runnerY-20,r,PI*1.11,PI*1.5);
      g.strokeStyle='#135a86';g.lineWidth=3;g.stroke();
      g.strokeStyle='#fcffc7';g.lineWidth=1.5;g.stroke();
    }
  }
  // The stick is held at its left tip by the incoming runner. Catch it
  // at the right tip, pivot around the beak and carry it down the straight.
  const blend=n?clamp((pass-.12)/.36):1,turn=clamp((pass-.5)*2);
  const angle=n?-.43*(1-clamp(move/.28))-.46*turn:-.46*(1-clamp((move-.89)/.11));
  let bx=a.x+(b.x-19*(1-turn)-a.x)*blend;
  let by=a.y+(b.y-a.y)*blend-(k===2?5:1)*sin(PI*blend);
  if(!n){bx=b.x;by=b.y}
  if(fault){
    const u=lost/delay;
    if(n){
      const floorY=y-3,bounce=u<.28?1-(u/.28)**2:u<.75?.28*Math.abs(sin((u-.28)/.47*PI*2))*(1-u):((u-.75)/.25)**2;
      by=floorY+(by-floorY)*bounce;
      bx+=5*sin(u*PI);
    }
    badge(g,'+'+R.seconds(R.penalty),bx+(n?-53:49),y-9,'#9e3021');
  }
  baton(g,bx,by,fault&&n?-.34*sin(PI*lost/delay*4):angle,colours[i]);
  if(n&&pass>.5&&pass<1){
    for(let j=0;j<6;j++){
      const rad=j*PI/3,d=8+turn*13;
      box(g,'#fff7a3',b.x+cos(rad)*d,b.y+sin(rad)*d,3,3);
    }
  }
  if(running&&(!fetching||move<.29||k)){
    for(let j=0;j<4+k*2;j++){
      const u=(t*3+j*.18)%1;
      box(g,j%2?'#ffde98':'#c0602d',(receiving?from:x)-7-u*(13+k*7),y-8*sin(u*PI),3,2);
    }
  }
  if(done)badge(g,R.seconds(p.duration),x-56,y-9,colours[i]);
  return {lane:i+1,carrier:fault&&n?null:team.runners[carrier].id,x:round(receiving?from:x),y,
    baton:{x:round(bx),y:round(by)},signal,call:p?.label,recovered:delay>0&&lost>=delay,
    action:fault?'fault':done?'finish':n&&pass>0&&pass<1?'pass':running?'run':'idle'};
}
// Retiming the whole field together preserves every gap in the standings.
function raceClock(v,t){
  const p=v.turn.splits[0],clean=p.duration-(p.fault?R.penalty:0);
  const contact=v.turn.before[0]+clean*contactAt(v.n);
  const a=(contact-v.first)/v.span,focus=v.n?.19:.09;
  const lo=max(0,a-.06),hi=min(1,a+.06);
  const start=lo*(1-focus),end=hi*(1-focus)+focus;
  const f=t<start?t/(1-focus):t>end?(t-focus)/(1-focus):lo+(hi-lo)*(t-start)/(end-start);
  return v.first+(t===1?1:clamp(f))*v.span;
}
function paint(canvas,v,phase){
  const g=canvas.getContext('2d'),t=v.elapsed/1000;
  if(!g)return [];
  g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=false;
  const background=scenery();g.drawImage(background,0,0,width,height);
  if(v.final){podium(g,v.e.field,v.r.places,t);return []}
  markings(g,v.n);
  const actors=[];
  v.clock=v.turn?raceClock(v,clamp(phase/runEnd)):0;
  for(let i=3;i>=0;i--){
    const elapsed=v.turn?max(0,v.clock-v.turn.before[i]):0;
    const draw=()=>laneFrame(g,v.e.field[i],i,v.n,v.turn?.splits[i],elapsed,t);
    actors[i]=draw();
    if(!i&&v.turn)C.obstacleField.follow(g,background,actors[i].baton.x,lane(i),()=>{
      markings(g,v.n,true);draw();
    });
  }
  return actors;
}
C.relayField={width,height,paint,colours,runEnd,raceClock,signalAt,contactAt,backdrop:scenery};
})();
