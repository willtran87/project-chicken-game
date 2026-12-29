// One long loop cut through the wheat, with a gap at every handoff. The same
// split clock drives all four teams, and a team starts the next stretch as far
// behind the leader as it finished the previous one.
(() => {
'use strict';
const C=CTL,R=C.relayRace,{posture,colours}=C.obstacleField,M=C.mown;
const {round,floor,sin,cos,asin,atan2,hypot,abs,ceil,PI,min,max}=Math;
const clamp=t=>max(0,min(1,t));
const runEnd=.91,signalAt=.12,contactAt=n=>n ? .32 : .12;

// ---- The loop. Teams run it the way the clock doesn't: up the right-hand bend,
// back along the far side, down the left and home along the near side, where
// yours has the outside. `d` is how far past the middle of a leg's gap you are.
const make=l=>{
  const side=n=>n?-1:1,trim=R=>asin(l.gap/R),mid=l.lanes.reduce((a,b)=>a+b)/4,edge=l.lanes[0]-mid+l.r;
  const size=(n,R)=>n%2?2*(l.half-l.gap):(PI-2*trim(R))*R*(1+l.q)/2;
  function along(n,i,s){
    const R=l.lanes[i],t=(PI/2-trim(R))*(1-2*s),run=(1-2*s)*(l.half-l.gap);
    if(n===1)return [l.cx+run,l.cy-l.q*R];
    if(n===3)return [l.cx-run,l.cy+l.q*R];
    const k=side(n);
    return [l.cx+k*(l.half+R*cos(t)),l.cy+k*l.q*R*sin(t)];
  }
  function place(n,i,d){
    const len=size(n,l.lanes[i]);
    if(d>=l.gap||!n)return along(n,i,min(1,(d-l.gap)/len));
    const was=size(n-1,l.lanes[i]);
    if(d<=-l.gap)return along(n-1,i,max(0,1+(d+l.gap)/was));
    const [a,b]=along(n-1,i,1),[x,y]=along(n,i,0),k=(d+l.gap)/l.gap/2;
    return [a+(x-a)*k,b+(y-b)*k];
  }
  // Where they are, and which way they are facing.
  const spot=(n,i,d)=>{
    const [x,y]=place(n,i,d),[a,b]=place(n,i,d-3),[u,v]=place(n,i,d+3);
    return {x,y:y+l.size*.12,yaw:atan2(u-a,(v-b)*1.13),dx:u-a,dy:v-b};
  };
  const cut=[],chalk=[];
  for(const k of [1,-1]){
    cut.push(['bar',l.cx-l.half+l.gap,l.cy+k*l.q*mid,l.cx+l.half-l.gap,l.cy+k*l.q*mid,edge*l.q]);
    cut.push(['bend',l.cx+k*l.half,l.cy,mid,edge,k,l.q,l.gap]);
  }
  for(let i=0;i<3;i++)chalk.push(['lap','fffbea',1.3,l.cx,l.cy,l.half,(l.lanes[i]+l.lanes[i+1])/2,l.q]);
  chalk.push(['line','fffbea',2.6,l.cx+l.half+l.gap+l.size*.42,l.cy+l.q*(mid-edge),l.cx+l.half+l.gap+l.size*.42,l.cy+l.q*(mid+edge)]);
  chalk.push(['check','33140f',4.2,l.cx+l.half-l.gap-8,l.cy+l.q*mid,l.q*edge]);
  return {...l,size,spot,cut,chalk,bird:l.size};
};
const open={cx:360,cy:196,half:158,lanes:[116,97,78,59],q:.84,r:12,gap:15,size:58,most:50,calls:[[186,366],[360,368],[534,366]],whistle:[360,196,33],
  props:[['oak',24,352,1.9],['oak',716,430,1.9],['oak',704,84,1.7]],few:[[86,372,2],[272,374,0],[448,374,3],[630,366,1]],many:M.flock(350,54,684,15),field:[['bales',288,204,1.2,0,1],['bales',428,204,1.2,0,2]]};
const upright={cx:200,cy:330,half:66,lanes:[116,97,78,59],q:.94,r:12,gap:14,size:52,most:72,calls:[[94,536],[200,648],[306,536]],whistle:[200,330,37],
  props:[['oak',398,770,1.5],['oak',2,776,1.7]],few:[],many:M.flock(478,24,376,9,{rows:2,size:44}),field:[['bales',200,338,1.2,0,2]]};
const wide=make(open),tall=make(upright);
// Wider circles hold the same words on a sideways phone, and a short one has
// more caps than field.
const near=make({...open,most:60,least:.93}),squat=make({...upright,cy:374,lanes:[102,85,68,51],r:11,size:46,most:72,least:.93,calls:[[84,540],[200,630],[316,540]],whistle:[200,374,32],field:[]});
const layout=v=>v.tall?v.small?squat:tall:v.small?near:wide;
const reach=(l,options)=>{
  const cost=options.map(p=>p.time+p.risk*R.penalty/100),best=min(...cost);
  return cost.map(c=>round(l.most*max(l.least||0,1-.014*min(13,c-best))));
};
const scenes=new Map();
function sceneOf(l,options,whistle){
  const radii=options?reach(l,options):[],key=[l.cx,l.cy,options?radii:'play',whistle].join();
  if(!scenes.has(key)){
    if(scenes.size>24)scenes.clear();
    const cut=[...l.cut],chalk=[...l.chalk],bottom=l.cy+l.q*l.lanes[0];
    radii.forEach((r,j)=>{const [x,y]=l.calls[j];cut.push(['spot',x,y,r],['strip',x,y,x+(l.cx-x)*(l.half<100?.5:.12),bottom,6])});
    if(whistle){cut.push(['spot',...l.whistle]);if(whistle===2)chalk.push(['ring','1c9db8',3,l.whistle[0],l.whistle[1]+1,l.whistle[2]-5])}
    scenes.set(key,{cut,chalk,props:[...l.props,...whistle?[]:l.field],crowd:options?l.few:l.many});
  }
  return {scene:scenes.get(key),radii};
}
// Carried crosswise in the beak, in gold with the team's bands.
function baton(f,x,y,sx,sy,dx,dy,i,size,flat=1){
  const n=hypot(dx,dy)||1,a=-dy/n*size*.17,b=(dx/n*.5+.18)*size*.17*flat;
  f.fall(i?'theirs':'mine',(t,{X,Y,u})=>{t.beginPath();t.moveTo(X(sx-a),Y(sy-b*2));t.lineTo(X(sx+a),Y(sy+b*2));t.lineWidth=max(2,size*.06*u);t.stroke()});
  f.over((g,{X,Y,u})=>{
    const m=max(6,ceil(size*.36*u)),w=max(2,round(size*.062*u));
    for(const [c,p] of [['#4c2523',2],[0,0]])for(let j=0;j<=m;j++){
      const k=j/m*2-1;
      f.box(c||(abs(abs(k)-.5)<.17?colours[i]:'#ffb91c'),X(x)+a*k*u-(w+p)/2,Y(y)+b*k*u-(w+p)/2,w+p,w+p);
      if(!c)f.box('#fff3a0',X(x)+a*k*u-w/2,Y(y)+b*k*u-w/2,w,1);
    }
  });
}
function laneFrame(f,l,v,i,t,still){
  const n=v.n,p=v.turn?.splits[i],team=v.e.field[i],active=n%2,receiver=team.runners[active],sender=team.runners[1-active];
  const idle=still?0:floor(t*2+i*1.3)%4*2,k=p?.k??0,delay=p?.fault?R.penalty:0;
  // Until this team's turn comes round, its runner is still on the way in.
  const since=v.turn?v.clock-v.turn.before[i]:min(...v.times)-v.times[i],elapsed=max(0,since);
  const clean=p?p.duration-delay:60;
  const lost=delay*clamp((elapsed-clean*contactAt(n))/R.penalty);
  const fault=lost>0&&lost<delay,move=p?clamp((elapsed-lost)/clean):0;
  const done=!!p&&elapsed>=p.duration,running=move>0&&!done&&!fault;
  // Stop and pass plants both birds. A moving handoff keeps the pair together
  // across the gap until the baton has changed beaks.
  const approach=clamp(move/.29),pass=n?clamp((move-.29)/.10):1,run=n?clamp((move-.39)/.61):move;
  const meet=l.gap+l.size*.2,back=l.size*1.7,pace=k*l.size*.13,end=l.gap+l.size_(n,i)-l.size*.12;
  const from=n?since<0||!v.turn?-meet-back+since*l.size*.1:-meet-back*(1-approach)+pace*pass:0;
  const to=n?meet+pace*pass+(end-meet-pace)*run:l.gap+l.size*.2+(end-l.gap-l.size*.2)*move;
  const turning=n&&pass>.5&&pass<1,receiving=n&&pass<.5,carrier=receiving?1-active:active;
  const stride=d=>floor(abs(d)/l.size*17)%10,A0=n?l.spot(n,i,from):null,B0=l.spot(n,i,to);
  const fetching=n&&pass<1,waiting=fetching&&(!k||!running);
  const action=done?'emote':fault?'stumble':turning?'receive':waiting||!running?'idle':'run';
  const frame=action==='run'?stride(to):turning?round((pass-.5)*16):fault?round(lost/delay*7):done&&!still?floor(t*6+i)%8:idle;
  const hop=n&&k===2&&!fault?5*sin(PI*pass):0,senderRuns=n&&v.turn&&(since<0||running&&(move<.29||k&&pass<1));
  const side=i?'theirs':'mine',faces=!n?0:turning?PI*(1-(pass-.5)*2):pass<=.5?PI:0;
  const draw=(b,at,action,frame,yaw,up,slot)=>f.bird(C.ui.s.birds[b.id],at.x,at.y,{size:l.size,side,slot:slot+i,pose:{...posture(action,frame),yaw:round(yaw*20)/20},up,away:up*2,long:.8});
  const a=n?draw(sender,A0,senderRuns?'run':fault?'stumble':'idle',senderRuns?stride(from):fault?round(lost/delay*7):idle,A0.yaw,0,'sender'):null;
  const b=draw(receiver,B0,action,frame,B0.yaw+(done?0:faces),hop,'runner');
  // The baton changes beaks over the standing wheat.
  const blend=n?clamp((pass-.12)/.4):1,at=receiving?A0:B0,e=receiving?a:b;
  let x=b.x,y=b.y,sx=b.sx,sy=b.sy,flat=1;
  if(n){x=a.x+(b.x-a.x)*blend;y=a.y+(b.y-a.y)*blend-(k===2?6:2)*sin(PI*blend);sx=a.sx+(b.sx-a.sx)*blend;sy=a.sy+(b.sy-a.sy)*blend}
  if(fault){
    const u=lost/delay,bounce=u<.28?1-(u/.28)**2:u<.75?.28*abs(sin((u-.28)/.47*PI*2))*(1-u):((u-.75)/.25)**2,ground=B0.y+l.size*.1;
    if(n)y=ground+(y-ground)*bounce;
    f.say('lost'+i,'+'+R.seconds(R.penalty),B0.x,B0.y-l.size*.9,'mwLost');
  }
  baton(f,x,y,sx,sy,fault?cos(lost):at.dx,fault?sin(lost):at.dy,i,l.size,flat);
  const signal=!!(n&&p?.whistle&&move>=signalAt&&move<contactAt(n));
  if(signal)for(let j=0;j<3;j++)f.ring('#fffbea',B0.x,B0.y-l.size*.1,l.size*(.3+j*.13)+(move-.12)*40,2);
  if(!still&&(running||since<0)&&(!fetching||senderRuns)){
    const q=receiving?A0:B0;
    f.over(()=>M.chaff(f.box,f.v,q.x,q.y+1,{time:t,n:4+k*2,dir:q.dx<0?1:-1,wide:l.size*.4,high:7,seed:i}));
  }
  // On the start line the birds stand shoulder to shoulder, so a name goes behind its bird.
  const behind=n?0:1-M.smooth(0,.12,move),off=l.size*.85*behind/(hypot(at.dx,at.dy)||1);
  // The smallest phones have no room for four of them there.
  if(!i||l!==squat||behind<.5)f.say('lane'+i,i?'#'+(i+1):'You',at.x-at.dx*off,at.y-at.dy*off+l.size*M.mix(.2,-.3,behind),i?'':'mwYou');
  if(done)f.say('time'+i,R.seconds(p.duration),...l.tag(n,B0,i),i?'':'mwYou');
  return {lane:i+1,carrier:fault&&n?null:team.runners[carrier].id,x:round(at.x),y:round(at.y),
    along:+(n?run:move).toFixed(3),baton:{x:round(x),y:round(y)},signal,call:p?.label,recovered:delay>0&&lost>=delay,
    action:fault?'fault':done?'finish':n&&pass>0&&pass<1?'pass':running?'run':'idle'};
}
for(const l of [wide,tall,near,squat]){
  const len=l.size;
  l.size_=(n,i)=>len(n,l.lanes[i]);l.size=l.bird;
  l.tag=(n,{x,y})=>n===1?[x-l.size*.7,y-4]:n===3?[x+l.size*.72,y-4]:[x+(n?-1:1)*l.size*.3,y-l.size*.72];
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
  const t=v.elapsed/1000,still=!!C.ui.prefs.calm,ids=v.e.field.map(team=>team.runners.map(b=>b.id));
  if(v.final)return M.podium(canvas,{time:t,places:v.r.places,teams:ids});
  const coach=v.options.length&&!v.locked,l=layout(M.view(canvas)),ready=coach&&v.n&&v.r.ready[0];
  if(v.select||coach)M.soon(canvas,sceneOf(l,null,0).scene);
  if(v.select)return M.waiting(canvas,{time:t,ids:ids[0]});
  const {scene,radii}=sceneOf(l,coach?v.options:null,ready?v.whistle?2:1:0),f=M.begin(canvas,scene,t),actors=[];
  if(!f)return actors;
  v.clock=v.turn?raceClock(v,clamp(phase/runEnd)):0;
  for(let i=3;i>=0;i--)actors[i]=laneFrame(f,l,v,i,t,still);
  if(coach)M.pin(canvas,[...v.options.map((p,j)=>['[data-do="relayRaceCall:'+p.k+'"]',...l.calls[j],radii[j]]),['[data-do="relaySignal"]',...l.whistle]]);
  f.show({cheer:actors[0].action==='finish',calm:still});
  return actors;
}
C.relayField={paint,colours,runEnd,raceClock,signalAt,contactAt};
})();
