// A checkpoint is a timed section. Four paths wind through the wheat side by
// side. Each bird advances on its own split clock and stops for the exact
// penalty interval on a missed obstacle.
(() => {
'use strict';
const C=CTL,O=C.obstacles;
const {PI,abs,round,floor,sin,min,max}=Math;
// The course is measured in the same steps as its sounds.
const start=52,finish=432;
const colours=['#165b9d','#ac3222','#77419b','#136545'];
const clamp=t=>max(0,min(1,t));
const hurdles=[148,242,336],barrels=[135,205,275,345],stones=[158,214,270,326];
function posture(action,frame){
  const opt={yaw:1.26,action,frame,frames:{walk:10,run:10,leap:21}[action]||8};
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
    opt.action='walk';opt.expression='determined';
  }
  return opt;
}
// Use the same clock for both the foot positions and the surface sounds.
const runEnd=.91;
function splitMotion(id,split){
  const pause=split.stumble?O.penalty:0,moving=split.duration-pause;
  const stopX=id==='hay'?185:id==='barrels'?205:id==='hoops'?263:242;
  return {pause,moving,stopX,stop:moving*(stopX-start)/(finish-start)};
}
// Where a bird is: x along the course, `off` across its path, `lift` above it.
function runner(id,i,split,elapsed,time){
  if(!split)return {x:start,off:0,lift:0,action:'idle',frame:floor(time*4+i)%8};
  const {pause,moving,stop}=splitMotion(id,split);
  const lost=max(0,min(pause,elapsed-stop));
  const runningTime=min(moving,elapsed-lost);
  const x=start+(finish-start)*runningTime/moving;
  const done=elapsed>=split.duration,stumble=lost>0&&lost<pause;
  const slow=split.call==='steady',fast=split.call==='push';
  let off=0,lift=0,action=elapsed?'run':'idle',frame=floor((x-start)/32*10)%10;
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
    off=(slow?13:fast?8:10)*-sin((x-100)*PI/70);
    action='turn';frame=round((x-65)/14)%10;
  }
  if(id==='mud'&&x>99&&x<385){
    if(slow)off=11*sin(PI*clamp((x-99)/286));
    else if(!fast)for(const centre of [130,186,242,298,354])jump(centre,28,12);
    else{action='dash';frame=stride(25)}
  }
  if(id==='beam'&&x>105&&x<380){
    action=slow?'walk':fast?'dash':'balance';
    lift=7*clamp(min(x-105,380-x)/12);
    frame=stride(slow?14:fast?33:22);
  }
  if(id==='hoops'){
    if(fast)action='dash';
    for(const centre of hurdles)jump(centre,slow?29:fast?22:37,slow?7:fast?3:5,slow?'leap':'tuck');
  }
  if(stumble){
    action='stumble';frame=round(lost/pause*7);lift*=1-sin(PI*lost/pause);
  }
  if(done){action='emote';frame=floor(time*6+i)%8}
  return {x,off,lift,action,frame,done,stumble};
}

// ---- The course, cut through the wheat. `lanes` start with yours, nearest.
const M=C.mown;
const wide={x0:92,x1:632,lanes:[290,245,200,155],turns:1.62,r:16.5,amp:12,size:72,most:52,calls:[[186,366],[360,366],[534,366]],
  props:[['oak',712,96,2.1],['oak',2,150,1.9],['oak',718,430,1.8]],few:[[84,366,1],[272,372,3],[448,372,0],[640,362,4]],many:M.flock(344,54,684,15)};
const tall={x0:40,x1:346,lanes:[404,360,316,272],turns:1.62,r:15,amp:9,size:58,most:74,calls:[[94,520],[200,634],[306,520]],
  props:[['oak',398,770,1.5],['oak',2,776,1.7]],few:[],many:M.flock(462,24,376,9,{rows:2,size:44})};
// Wider circles hold the same words on a sideways phone, and a short one has
// more caps than field.
const near={...wide,most:64,least:.93},squat={...tall,lanes:[410,372,334,296],r:14,amp:7,size:54,most:78,least:.93,calls:[[84,518],[200,618],[316,518]]};
const layout=v=>v.tall?v.small?squat:tall:v.small?near:wide;
for(const l of [wide,tall,near,squat]){
  l.k=(l.x1-l.x0)/(finish-start);l.len=2*PI*l.turns/(l.x1-l.x0);
  l.X=x=>l.x0+(x-start)*l.k;
  // The path runs straight over anything wet.
  l.ampAt=stage=>stage==='mud'||stage==='beam'?0:l.amp;
  l.Y=(i,X,stage)=>l.lanes[i]+l.ampAt(stage)*sin(X*l.len);
}
// Sooner, or safer, is a wider circle.
const reach=(l,options)=>{
  const cost=options.map(p=>p.time+p.risk*O.penalty/100),best=min(...cost);
  return options.map((p,k)=>p.legal===false?0:round(l.most*max(l.least||0,1-.014*min(13,cost[k]-best))));
};
const scenes=new Map();
function sceneOf(l,stage,options){
  const radii=options?reach(l,options):[],key=[l.size,l.most,stage,options?radii:'play'].join();
  if(!scenes.has(key)){
    if(scenes.size>24)scenes.clear();
    const {X,Y,r,k}=l,cut=[],chalk=[],pools=[],props=[...l.props],s=l.size/70;
    for(let i=0;i<4;i++){
      const at=(x,dy=0)=>[X(x),Y(i,X(x),stage)+dy],across=(x,c,w)=>{const [a,b]=at(x);chalk.push(['line',c,w,a,b-r,a,b+r])};
      cut.push(['wave',l.x0-18*s,l.x1+16*s,l.lanes[i],l.ampAt(stage),l.len,0,r]);
      across(start+19,'fffbea',2.6);
      const [ex,ey]=at(finish+5);chalk.push(['check','33140f',4.4,ex,ey,r]);
      if(stage==='hay')for(const x of hurdles)props.push(['hay',...at(x,9*s),1.75*s,1.57]);
      if(stage==='barrels')barrels.forEach((x,j)=>props.push(['barrels',...at(x,j%2?11*s:0),1.6*s,.25]));
      if(stage==='mud'){
        const [a,b]=at(242);pools.push(['mud',a,b+1,118*k,r*.86]);
        for(const x of stones)props.push(['stone',...at(x,3*s),.92*s,0]);
      }
      if(stage==='beam'){
        const [a,b]=at(242);pools.push(['water',a,b+1,126*k,r*.92]);
        for(const x of [174,310])props.push(['beam',...at(x,8*s),.76*k,0]);
      }
      if(stage==='hoops')for(const x of hurdles)props.push(['hoop',...at(x,9*s),1.3*s,.62]);
    }
    radii.forEach((R,j)=>{
      const [x,y]=l.calls[j];
      if(R)cut.push(['spot',x,y,R],['strip',x,y,x+(x-(l.x0+l.x1)/2)*.12,Y(0,x,stage),6]);
    });
    scenes.set(key,{cut,chalk,pools,props,crowd:options?l.few:l.many});
  }
  return {scene:scenes.get(key),radii};
}
function paint(canvas,{field,stage,turn,phase=0,time,places,select,options}){
  const still=!!C.ui.prefs.calm;
  if(places)return M.podium(canvas,{time,places,teams:field.map(b=>[b.id])});
  const l=layout(M.view(canvas));
  // What comes next is painted while you decide.
  if(select||options)M.soon(canvas,sceneOf(l,stage||O.stages[0].id).scene);
  if(select)return M.waiting(canvas,{time,ids:[field[0].id]});
  const {scene,radii}=sceneOf(l,stage,options),f=M.begin(canvas,scene,time),actors=[];
  if(!f)return actors;
  const s=l.size/70,elapsed=turn?clamp(phase/runEnd)*max(...turn.splits.map(p=>p.duration)):0;
  for(let i=3;i>=0;i--){
    const split=turn?.splits[i],a=runner(stage,i,split,elapsed,still?0:time),x=l.X(a.x),y=l.Y(i,x,stage)+a.off*s+5*s,up=a.lift*s;
    f.bird(C.ui.s.birds[field[i].id],x,y,{size:l.size,side:i?'theirs':'mine',slot:'course'+i,pose:posture(a.action,a.frame),up:up*.8,away:up*1.9,long:.8});
    // Whatever she goes behind or through has to be drawn over her again.
    if(stage==='barrels')barrels.forEach((q,j)=>{const X=l.X(q),Y=l.Y(i,X,stage)+(j%2?11:0)*s;if(Y>y&&abs(X-x)<l.size)f.stand('barrels',X,Y,1.6*s,.25)});
    if(stage==='hoops')for(const q of hurdles){const X=l.X(q);if(abs(X-x)<l.size)f.stand('hoop',X,l.Y(i,X,stage)+9*s,1.3*s,.62,1,y+.5)}
    const mud=stage==='mud'&&a.x>124&&a.x<360&&split?.call==='push',fast=['run','dash','turn','stumble'].includes(a.action);
    if(!still&&fast&&!up)f.over(()=>M.chaff(f.box,f.v,x-l.size*.12,y+2,{time,n:mud?15:7,wide:l.size*.42,high:mud?20*s:9*s,seed:i,mud}));
    f.say('lane'+i,i?'#'+(i+1):'You',x,y+l.size*.21,i?'':'mwYou');
    if(a.stumble)f.say('lost'+i,'+2 s',x,y-l.size*.86,'mwLost');
    if(a.done)f.say('time'+i,O.seconds(split.duration),x-l.size*.86,y-l.size*.3,i?'':'mwYou');
    actors[i]={lane:i+1,x:round(x),y:round(y-up*.8),ground:round(y),along:+((a.x-start)/(finish-start)).toFixed(3),action:a.action,call:split?.call};
  }
  if(options)M.pin(canvas,options.map((p,j)=>['[data-call="'+p.call+'"]',...l.calls[j],radii[j]||l.most*.8]));
  f.show({cheer:turn&&elapsed>=turn.splits[0].duration,calm:still});
  return actors;
}
C.obstacleField={paint,colours,posture,splitMotion,runEnd,start,finish,hurdles,barrels,stones};
})();
