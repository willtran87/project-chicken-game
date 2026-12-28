// A checkpoint is a timed section. Each lane advances on its own split
// clock and stops for the exact penalty interval on a missed obstacle.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{P}=A,O=C.obstacles;
const {PI,round,floor,sin,cos,min,max}=Math;
const width=480,height=224,start=52,finish=432,lane=i=>190-i*41;
const colours=['#165b9d','#ac3222','#77419b','#136545'];
const clamp=t=>max(0,min(1,t));
const hurdles=[148,242,336],barrels=[135,205,275,345],stones=[158,214,270,326];
const poses=new Map(),props=new Map();
const F=C.venues.field;
function box(g,c,x,y,w,h){
  g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h));
}
function oval(g,c,x,y,w,h){
  for(let j=-floor(h);j<=floor(h);j++){
    const r=round(w*Math.sqrt(1-(j/h)**2));
    box(g,c,x-r,y+j,r*2+1,1);
  }
}
function badge(g,text,x,y,bg){
  g.font='13px Coop, sans-serif';g.textAlign='center';
  const half=Math.ceil(g.measureText(text).width/2)+4;
  box(g,'#4c2426',x-half-1,y-13,2*half+2,19);
  box(g,bg,x-half,y-12,2*half,16);
  g.fillStyle='#fff7d7';g.fillText(text,x,y);
}
function track(hour){
  const cv=document.createElement('canvas');cv.width=width*2;cv.height=height*2;
  const g=cv.getContext('2d'),rand=A.makeRng(118);
  if(!g)return cv;
  g.scale(2,2);F.turf(g,width,0,height,(x,y)=>F.lawn(x,y,1.6));
  for(let i=0;i<4;i++){
    const y=lane(i);
    box(g,i?'#d69651':'#f1b755',0,y-30,width,41);
    box(g,i?'#e7a959':'#ffca65',0,y-27,width,32);
    for(let j=0;j<575;j++)box(g,rand()<.6?'#ffef995a':'#822d1c35',rand()*width,y-28+rand()*37,1+rand()*4,1);
    box(g,i?'#fff4c8':'#216197',0,y-30,width,i?2:3);
    if(!i)box(g,'#216197',0,y+8,width,3);
    for(let x=92;x<=396;x+=21)box(g,'#fff3aaab',x,y-8,8,2);
    box(g,'#fff5d8',start+23,y-29,3,39);
    for(let j=0;j<8;j++)for(let a=0;a<2;a++){
      box(g,(j+a)%2?'#432337':'#fffae6',finish-5+5*a,y-29+j*5,5,5);
    }
    for(let k=0;k<3;k++){
      box(g,'#fff8d5',454+k*3,y-15+k*3,5,3);
      box(g,'#fff8d5',454+k*3,y-3-k*3,5,3);
    }
  }
  F.tone(g,hour,0,0,width,height);
  for(let i=0;i<4;i++)badge(g,String(i+1),15,lane(i)-6,colours[i]);
  const scene=A.world(width,height,F.plane),{at}=scene;
  for(let i=0;i<24;i++){
    A.hedge(at(i*21,16,0,1.52),i+5,i%2?P.leaf:P.moss);
    A.hedge(at(i*21,233,0,1.2),i+36);
    A.flower(at(i*21+5,224,0,.6+rand()*.42),[P.pink,P.hay,P.cream][i%3]);
    if(i%5!==0)A.spectator(at(i*21,32,.15,.92),i*3);
  }
  A.fence(at(0,37,0,.91),24,22);
  for(let i=0;i<6;i++){
    const post=at(i*94+5,32);
    post.drum(P.wood,0,16,0,32,1.7);
    post.ball(P.amber,0,32,0,2.8);
    if(i<5)A.bunting(post.sub(0,31,0),10,94,P.violet);
  }
  for(let i=0;i<8;i++)A.hay(at(18+i*63,225,.19,.86));
  g.drawImage(scene.draw(),0,0,width,height);
  return cv;
}
const scenery=F.daylit(track);
function prop(g,id,x,y){
  const hour=C.county?.hour||'noon',key=id+'/'+hour;
  if(!props.has(key)){
    if(props.size>=12)props.delete(props.keys().next().value);
    const build=()=>{
      const scene=A.world(48,48,{scale:2});
      if(id==='hay')A.hay(scene.at(24,36,.18,1.65));
      else A.barrel(scene.at(24,36,.25,1.32));
      return scene.draw();
    };
    props.set(key,C.daylight?C.daylight.within(hour,build):build());
  }
  oval(g,'#743b1f61',x+3,y,14,4);
  g.drawImage(props.get(key),x-24,y-36,48,48);
}
function pool(g,y,water,left=121,right=363){
  const center=(left+right)/2,w=(right-left)/2;
  oval(g,'#a36431',center,y,w+2,13);
  oval(g,water?'#2a88b6':'#64342a',center,y,w,12);
  oval(g,water?'#5ad0d2':'#934a2b',center,y+1,w-4,9);
  for(let j=0;j<30;j++){
    const t=j*2.4,r=.15+.8*(j%9)/9;
    box(g,water?'#afefda':'#ce8052',center+cos(t)*r*w,y+7*sin(t)*r,j%3+3,1);
  }
}
function stone(g,x,y){
  oval(g,'#512f2a',x,y,12,5);
  oval(g,'#927658',x,y-2,11,5);
  oval(g,'#ecd496',x,y-4,10,4);
}
function beam(g,y){
  pool(g,y-3,true);
  for(const x of [145,218,292,350]){
    box(g,'#582526',x-4,y-7,8,11);box(g,'#ac5a22',x-3,y-6,3,9);
  }
  for(let j=0;j<28;j++){
    const x=104+j*10,h=min(9,j*2,(27-j)*2);
    box(g,'#633129',x,y-h-6,11,12);box(g,'#ad5c28',x,y-h-4,10,8);
    box(g,j%2?'#ed9939':'#ffc264',x,y-h-6,9,7);
    box(g,'#ffe695',x+3,y-h-5,2,2);
  }
}
function hoop(g,x,y,front){
  if(!front){
    oval(g,'#63342766',x,y,16,4);box(g,'#693520',x-9,y-6,19,7);
    box(g,'#ffe19a',x-8,y-6,17,2);
  }
  // Separate the near and far arcs so the bird can pass between them.
  for(const edge of [true,false])for(let i=0;i<=54;i++){
    const t=(i/54+(front?-.5:.5))*PI,u=x+cos(t)*12,v=y-19+sin(t)*16;
    if(edge)box(g,'#84262b',u-3,v-3,6,6);
    else box(g,i%18<9?'#ffea89':'#ee4329',u-2,v-2,4,4);
  }
}
function obstacle(g,id,y,front){
  if(id==='preview'){
    if(!front){
      prop(g,'hay',122,y);prop(g,'barrels',184,y);
      pool(g,y-2,false,211,276);stone(g,240,y);
      box(g,'#76341c',292,y-8,57,11);box(g,'#ef9a39',292,y-8,57,7);
      for(let j=0;j<6;j++)box(g,'#ffe696',293+j*9,y-7,7,3);
    }
    hoop(g,389,y,front);
  }
  if(id==='hay'&&!front)for(const x of hurdles)prop(g,id,x,y);
  if(id==='barrels')barrels.forEach((x,k)=>{
    if(front===!!(k%2))prop(g,id,x,y+(front?5:-9));
  });
  if(id==='mud'&&!front){
    pool(g,y-2,false);
    stones.forEach((x,k)=>stone(g,x,y+(k%2?2:-5)));
  }
  if(id==='beam'&&!front)beam(g,y);
  if(id==='hoops')for(const x of hurdles)hoop(g,x,y,front);
}
function sprite(b,action,frame,anchor){
  const key=[b.id,b.owner,b.sex,b.breed,b.plume,b.mist,b.color,b.comb,b.tail,b.stripe,
    b.scarf??C.ui.s?.owners?.[b.owner]?.scarf,action,frame].join('/');
  if(!poses.has(key)){
    if(poses.size>=220)poses.delete(poses.keys().next().value);
    const opt={yaw:1.26,elevation:.24,action,frame,resolution:96,span:133,pivot:.8,shadow:false};
    if(['balance','vault','dash','tuck','turn'].includes(action)){
      const wave=sin(frame*PI/5),sweep=sin(frame*PI/10);
      const wing=action==='vault'||action==='balance',tuck=action==='tuck';
      opt.action=action==='vault'||tuck?'idle':action==='balance'?'walk':'run';
      opt.frames=10;
      opt.motion={pitch:wing?-.06:tuck?.32:.24,bank:action==='turn'?.55*wave:.23*wave,
        rise:tuck?-3:1,feet:action==='vault'||tuck?8*sweep:0,look:.04,dip:tuck?.32:0,
        spread:wing?1.65+(action==='vault'?.92:.35)*wave:.2,tuck:tuck?5:1,gape:1};
      if(action==='turn')opt.yaw+=wave*.55;
    }
    if(action==='stumble'){
      const r=sin(PI*frame/7);
      opt.motion={pitch:.51*r,rise:-6*r,spread:1.25*r,feet:0,bank:.3*r,dip:.17,look:.07,tuck:3*r,gape:3*r};
      opt.expression='surprised';
    }
    if(action==='receive'){
      opt.yaw=-1.26+frame*2.52/8;
      opt.action='walk';opt.frames=8;opt.expression='determined';
    }
    opt.anchors={};
    const pic=C.sprite(b,opt),beak=C.sdf.camera(opt.yaw,opt.elevation)(opt.anchors.beak);
    poses.set(key,{pic,beak});
  }
  const {pic,beak}=poses.get(key);
  if(anchor){anchor.x=beak[0]/133;anchor.y=beak[1]/133}
  return pic;
}
// Use the same clock for both the foot positions and the surface sounds.
const runEnd=.91;
function splitMotion(id,split){
  const pause=split.stumble?O.penalty:0,moving=split.duration-pause;
  const stopX=id==='hay'?185:id==='barrels'?205:id==='hoops'?263:242;
  return {pause,moving,stopX,stop:moving*(stopX-start)/(finish-start)};
}
function runner(id,i,split,elapsed,time){
  const y=lane(i);
  if(!split)return {x:start,y,ground:y,action:'idle',frame:floor(time*4+i)%8};
  const {pause,moving,stop}=splitMotion(id,split);
  const lost=max(0,min(pause,elapsed-stop));
  const runningTime=min(moving,elapsed-lost);
  const x=start+(finish-start)*runningTime/moving;
  const done=elapsed>=split.duration,stumble=lost>0&&lost<pause;
  const slow=split.call==='steady',fast=split.call==='push';
  let ground=y,lift=0,action='run',frame=floor((x-start)/32*10)%10;
  function jump(center,reach,h,pose='leap'){
    const u=.5+(x-center)/(reach*2);
    if(u<0||u>1)return;
    action=pose;frame=round(pose==='leap'?3+14*u:10*u);lift=4*h*u*(1-u);
  }
  const stride=step=>floor((x-start)/step*10)%10;
  if(id==='hay')for(const centre of hurdles){
    jump(centre,slow?29:fast?45:39,slow?22:fast?30:25,!slow&&!fast?'vault':'leap');
  }
  if(id==='barrels'&&x>100&&x<380){
    const bend=(x-100)*PI/70;
    ground+=(slow?10:fast?4:7)*sin(bend);
    action='turn';frame=round((x-65)/14)%10;
  }
  if(id==='mud'&&x>99&&x<385){
    if(slow)ground+=10*sin(PI*clamp((x-99)/286));
    else if(!fast){
      ground-=(5+3.5*sin((x-130)*PI/56))*clamp((x-106)/49)*clamp((376-x)/49);
      for(const centre of [130,186,242,298,354])jump(centre,28,12);
    }else{
      ground-=2;action='dash';frame=stride(25);
    }
  }
  if(id==='beam'&&x>105&&x<380){
    ground-=min(9,max(0,min(x-105,380-x)*.2));
    action=slow?'walk':fast?'dash':'balance';
    frame=stride(slow?14:fast?33:22);
    if(!fast&&!slow)ground+=sin((x-start)*PI/28)*2;
  }
  if(id==='hoops'){
    if(fast)action='dash';
    for(const centre of hurdles)jump(centre,slow?29:fast?22:37,slow?7:fast?3:5,slow?'leap':'tuck');
  }
  if(stumble){
    action='stumble';frame=round(lost/pause*7);lift*=1-sin(PI*lost/pause);
  }
  if(done){action='emote';frame=floor(time*6+i)%8}
  return {x:round(x),y:round(ground-lift),ground:round(ground),action,frame,done};
}
// Repaint the same pose in a tracking view beneath the four-lane race.
// Sample the scenery separately so other lanes never cover our runner.
const lens=156;
function follow(g,base,x,y,draw){
  const w=base.width/2,h=base.height/2,left=max(0,min(w/2,round(x-w*.21)));
  g.save();
  g.beginPath();g.rect(0,h,w,lens);g.clip();
  g.translate(-2*left,h);g.scale(2,2);
  g.drawImage(base,0,0,w,h);
  g.translate(0,65-y);
  g.drawImage(base,0,(y-30)*2,w*2,90,0,y-30,w,45);
  draw();
  g.restore();
  box(g,'#482821',0,h,w,4);box(g,'#54cfff',0,h+1,w,2);
  badge(g,'YOU',26,h+21,colours[0]);
}
function paint(canvas,{field,stage,turn,phase,time,places}){
  if(places){
    C.flightField.paint(canvas,{field,places,time});
    return [];
  }
  const g=canvas.getContext('2d');
  if(!g)return [];
  g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=false;
  const base=scenery();g.drawImage(base,0,0,width,height);
  const elapsed=turn?clamp(phase/runEnd)*max(...turn.splits.map(s=>s.duration)):0;
  const actors=[];
  for(let i=3;i>=0;i--){
    const split=turn?.splits[i],a=runner(stage,i,split,elapsed,time);
    const {x,y,ground,action,frame}=a;
    const draw=()=>{
      obstacle(g,stage,lane(i),false);
      oval(g,'#62302b66',x,ground+1,15,4);
      if(!i)A.ring(g,x,ground,17,'#1465a9');
      const mud=stage==='mud'&&x>120&&x<360&&split?.call==='push';
      if(action==='run'||action==='dash'||action==='stumble'){
        for(let j=0;j<(mud?16:7);j++){
          const t=(time*3+j*.23)%1;
          box(g,mud?(j%2?'#642919':'#c06d36'):j%2?'#eb8834':'#ffefae',
            x-6-22*t,ground-sin(t*PI)*(j+4),mud?4:2,mud?3:2);
        }
      }
      g.drawImage(sprite(C.ui.s.birds[field[i].id],action,frame),x-26,y-42,52,52);
      if(action==='balance'||action==='vault'){
        for(let k=0;k<3;k++)box(g,'#fffadd',x-25+k*2,y-14-k*4,6-k,1);
      }
      obstacle(g,stage,lane(i),true);
      if(action==='stumble')badge(g,'+2 s',x-41,ground-11,'#9d2c1e');
      if(a.done)badge(g,O.seconds(split.duration),x-53,ground-10,colours[i]);
    };
    draw();
    if(turn&&!i)follow(g,base,x,lane(i),draw);
    actors[i]={lane:i+1,x,y,action,call:split?.call,ground};
  }
  return actors;
}
C.obstacleField={width,height,colours,paint,sprite,prop,lens,follow,splitMotion,runEnd,start,finish,hurdles,barrels,stones,backdrop:scenery};
})();
