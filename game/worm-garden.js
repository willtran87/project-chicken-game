// Four small clearings round one big worm. Every plan is a trail across the
// field, so you can see who is coming for you before you call.
(() => {
'use strict';
const C=CTL;
const {sin,cos,PI,floor,round,max,hypot}=Math;
const shirts=['#1468ac','#a93432','#6d429e','#08704d'];
const M=C.mown,{clamp,smooth}=M,{abs,atan2,sign}=Math;
const make=(l,dig,bank)=>({...l,patch:l.home.map(([x,y])=>[x+(x<l.cx?dig:-dig),y-2]),store:l.home.map(([x,y])=>[x-(x<l.cx?bank:-bank),y-4])});
const wide=make({cx:360,cy:214,hub:50,home:[[178,286],[264,160],[456,160],[542,286]],lawn:27,size:88,worm:4.2,raid:[62,104,30],tug:[38,56,25],most:46,
  calls:{bank:[122,370],dig:[284,370],tug:[438,370],steal:[596,370]},paths:{bank:[122,292],dig:[232,292],tug:[374,250]},
  props:[['bales',360,82,1.4,0,2],['oak',716,300,2.1],['oak',2,336,2],['oak',712,452,1.8]],few:[[336,326,1],[510,334,3],[44,322,0],[668,330,4]],many:M.flock(346,54,684,15)},54,58);
const upright={cx:200,cy:342,hub:40,home:[[86,410],[100,282],[300,282],[314,410]],lawn:22,size:70,worm:3.3,raid:[50,84,24],tug:[30,44,20],most:58,
  calls:{bank:[100,512],dig:[300,512],tug:[100,634],steal:[300,634]},paths:{},
  props:[['oak',398,770,1.5],['oak',2,776,1.7]],few:[],many:M.flock(470,24,376,9,{rows:2,size:44})};
const tall=make(upright,46,46);
const squat=make({...upright,cy:396,hub:33,home:[[86,452],[100,344],[300,344],[314,452]],lawn:19,size:62,most:58,least:.9,calls:{bank:[100,540],dig:[300,540],tug:[100,646],steal:[300,646]}},46,46);
const order=['bank','dig','tug','steal'];
// More to gain is a wider circle.
const reach=(l,options)=>order.map(k=>options[k].legal?round(l.most*Math.max(l.least||0,.74+.26*clamp(options[k].worth/5))):0);
const scenes=new Map();
function sceneOf(l,options){
  const radii=options?reach(l,options):[],key=[l.size,options?radii:'play'].join();
  if(!scenes.has(key)){
    if(scenes.size>24)scenes.clear();
    const cut=[['spot',l.cx,l.cy,l.hub]];
    l.home.forEach((_,i)=>{
      const [x,y]=l.patch[i],[u,v]=l.store[i];
      cut.push(['strip',u,v,x,y,l.lawn],['strip',x,y,l.cx+(x-l.cx)*.3,l.cy+(y-l.cy)*.3,7]);
    });
    radii.forEach((r,i)=>{
      const k=order[i],[x,y]=l.calls[k];
      if(r)cut.push(['spot',x,y,r]);
      if(r&&l.paths[k])cut.push(['strip',x,y,...l.paths[k],6]);
    });
    scenes.set(key,{cut,chalk:[['ring','fffbea',2.2,l.cx,l.cy+3,l.hub-8]],crowd:options?l.few:l.many,
      pools:l.patch.map(([x,y])=>['mud',x,y,l.lawn*.72,l.lawn*.44]),props:[...l.store.map(([x,y],i)=>['basket',x,y+6,l.size/76,0,i]),...l.props]});
  }
  return {scene:scenes.get(key),radii};
}
// Reserve separate approaches for thieves converging on the same bird. A
// blocked raid stops short of the basket, leaving the depositing bird visible.
function stop(l,i,turn){
  const p=turn.plays[i],[x,y]=l.home[i],side=sign(x-l.cx);
  if(p.action==='dig')return [l.patch[i][0]+side*l.size*.2,y];
  if(p.action==='bank')return [l.store[i][0]-side*l.size*.27,y];
  if(p.action==='tug')return [l.cx+side*(y<l.cy?l.tug[0]:l.tug[1]),l.cy+sign(y-l.cy)*l.tug[2]+6];
  const j=p.target,mark=turn.plays[j];
  const [mx,my]=mark.action==='steal'?l.home[j]:stop(l,j,turn);
  const group=turn.plays.flatMap((q,k)=>q.target===j&&q.action==='steal'?[k]:[]);
  const lane=group.indexOf(i),inward=sign(l.cx-mx)||1;
  const offset=group.length===1?0:[-l.raid[2],l.raid[2],0][lane];
  return [mx+inward*l.raid[lane===2?1:0],my+offset];
}
// How far through the trip out, the work and the trip home everybody is.
function position(l,i,turn,phase){
  const [x,y]=l.home[i],p=turn?.plays[i],at={x,y,yaw:x<l.cx?1.04:-1.04,action:'idle',travel:0,work:0};
  if(!p||phase>=1)return at;
  const [tx,ty]=stop(l,i,turn),tug=p.action==='tug';
  const outgoing=phase<.72,dir=outgoing?1:-1,u=smooth(0,1,outgoing?phase/.31:(1-phase)/.28);
  at.x=x+u*(tx-x);at.y=y+u*(ty-y);
  if(u<1){
    at.yaw=atan2((tx-x)*dir,(ty-y)*dir*1.13);
    at.travel=hypot(tx-x,ty-y)*(outgoing?u:2-u);
    at.action='walk';
  }else{
    const t=clamp((phase-.31)/.41),lean=sin(PI*t);
    at.work=t;at.lean=lean;
    at.action=tug?'pull':phase>.6?'idle':'interact';
    at.yaw=tug?atan2(l.cx-tx,(l.cy-ty)*1.13):(p.action==='steal'?sign(l.home[p.target][0]-l.cx)||1:sign(tx-x)||1)*1.44;
    const pull=tug?sin(t*PI*5)*3-9*lean:p.action==='steal'?(p.blocked?-10:11)*lean:2*lean;
    at.x+=sin(at.yaw)*pull;at.y+=cos(at.yaw)*pull*.88;
  }
  return at;
}
const beats={dig:12,bank:6,steal:6};
function poseOf(a,i,time,still,call){
  if(a.action==='walk')return {action:'walk',frame:floor(a.travel/3.6)%10,frames:10,yaw:a.yaw};
  if(a.action==='interact')return {action:'interact',frame:floor(a.work*beats[call])%6,frames:6,yaw:a.yaw};
  if(a.action==='pull'){
    const n=still?4:round(5*a.lean+sin(a.work*PI*10)*.8);
    return {action:'idle',frame:n%2*2,yaw:a.yaw,motion:{pitch:-n*.075,rise:-n*1.1,tuck:n*.8,spread:.16+n*.24,bank:.04,feet:0,dip:n*.05,look:0,gape:2}};
  }
  return {action:'idle',frame:still?0:floor(time*1.6+i*1.3)%4*2,yaw:a.yaw};
}
// A worm on the ground, built from round beads. Its head is off the ground,
// so the low sun gives it a long neck.
const skins={pink:['#791e3c','#ff6e86','#ffc3ac'],gold:['#8c4114','#fabc19','#fff48b']};
function crawl(f,x,y,t,{gold=false,size=1,lift=0,order=y,stretch=1}={}){
  const {box,X,Y,u}=f,skin=skins[gold?'gold':'pink'],beads=[];
  for(let j=0;j<=12;j++){
    const k=j/12,z=(k**2.2*7+max(0,sin(t*4+k*6))*.9)*size;
    beads.push([x+(-8+14*k+1.2*sin(t*3+5*k))*size*stretch,y+(sin(t*3.2+k*5.2)*1.7)*size,z,(j===12?3.1:2.2-.5*abs(k-.5))*size]);
  }
  f.fall('plain',(g,{X,Y,u})=>{for(const [a,b,z,r] of beads){g.beginPath();g.ellipse(X(a),Y(b-(z+lift*.8)*2),r*u,r*u*1.4,0,0,2*PI);g.fill()}});
  const disc=(c,a,b,r)=>{const n=max(1,round(r*u));for(let j=-n;j<=n;j++){const w=round(Math.sqrt(max(0,n*n+n*.6-j*j)));box(c,X(a)-w,Y(b)+j,2*w+1,1)}};
  f.put(order,()=>{
    for(const [a,b,z,r] of beads)disc(skin[0],a,b-z*.47-lift,r+1.1);
    for(const [a,b,z,r] of beads)disc(skin[1],a,b-z*.47-lift,r);
    for(const [a,b,z,r] of beads)disc(skin[2],a-r*.12,b-z*.47-lift-r*.42,r*.38);
    const [a,b,z,r]=beads.at(-1);
    for(const d of [-.42,.5])box('#401831',X(a+r*d),Y(b-z*.47-lift-r*.1),max(1,r*.3*u),max(1,r*.45*u));
    if(gold)for(let j=0;j<4;j++){
      const w=j*1.58+.21+t*.37,h=1+1.3*abs(sin(t*3+j*2)),p=X(x+cos(w)*13*size),q=Y(y-lift+sin(w)*8*size);
      box('#fffca4',p-h*u,q,2*h*u+1,max(1,u));box('#fffca4',p,q-h*u,max(1,u),2*h*u+1);
    }
  });
}
const travel=(f,from,to,k,time,o)=>crawl(f,from[0]+(to[0]-from[0])*k,from[1]+(to[1]-from[1])*k,time,{...o,lift:30*sin(PI*k),order:1e4});
// Little squares from one place to the next, with a head on the last one.
function trail(f,from,to,colour,time){
  const d=hypot(to[0]-from[0],to[1]-from[1]),n=floor(d/9),march=time*8%9;
  f.put(-9e3,(g,{X,Y,u})=>{
    const w=max(2,round(3*u));
    for(let j=0;j<n;j++){
      const k=(j*9+march)/d;if(k<.16||k>.96)continue;
      const x=X(from[0]+(to[0]-from[0])*k),y=Y(from[1]+(to[1]-from[1])*k);
      f.box('#4a2319',x-1,y-1,w+2,w+2);f.box(colour,x,y,w,w);
    }
    const a=atan2(to[1]-from[1],to[0]-from[0]);
    for(const [c,s] of [['#4a2319',7.4],[colour,5]]){
      g.fillStyle=c;g.beginPath();
      for(const [r,b] of [[1,0],[1,2.5],[1,-2.5]])g.lineTo(X(to[0]+s*r*cos(a+b)),Y(to[1]+s*r*sin(a+b)));
      g.fill();
    }
  });
}
function paint(canvas,{field,value,turn,phase=0,time,places,table,plan,peek,options,select}){
  const still=!!C.ui.prefs.calm;
  if(places)return M.podium(canvas,{time,places,teams:field.map(b=>[b.id])});
  const at=M.view(canvas),l=at.tall?at.small?squat:tall:wide;
  if(select||options)M.soon(canvas,sceneOf(l).scene);
  if(select)return M.waiting(canvas,{time,ids:[field[0].id]});
  const {scene,radii}=sceneOf(l,options),f=M.begin(canvas,scene,time);
  if(!f)return [];
  const gold=value===5,small=l.size/50,actors=field.map((b,i)=>({i,...position(l,i,turn,phase)}));
  for(const [i,[x,y]] of l.store.entries()){
    const bank=turn&&phase<.94?turn.before[i].bank+(phase>=.65?turn.plays[i].deposit:0):table[i].bank;
    if(bank)crawl(f,x,y-l.size*.13,time+i,{size:small*.72,order:y+20});
    if(bank>=5)crawl(f,x-4,y-l.size*.18,time+i+1,{size:small*.6,order:y+21});
  }
  l.patch.forEach(([x,y],i)=>{
    crawl(f,x+5,y+2,time+i,{size:small*.8,order:y-8});
    crawl(f,x-7,y+l.lawn*.2,time+i+3,{size:small*.55,order:y-7});
  });
  // What the others have planned, and what you are thinking of.
  if(plan){
    const plays=plan.orders.map((action,i)=>({action:i?action:peek||'dig',target:plan.targets[i]}));
    for(const i of [1,2,3,0]){
      const p=plays[i];
      if(!i&&!peek||i&&(p.action==='dig'||p.action==='bank')||p.action==='steal'&&p.target==null)continue;
      trail(f,l.home[i],stop(l,i,{plays}),!i?'#ffe24a':p.action==='steal'&&p.target===0?'#ff4b36':'#fff0c4',still?0:time);
    }
  }
  const mouths=[];
  for(const a of [...actors].sort((p,q)=>p.y-q.y)){
    const {i,x,y}=a,p=turn?.plays[i];
    mouths[i]=f.bird(C.ui.s.birds[field[i].id],x,y,{size:l.size,side:i?'theirs':'mine',slot:'worms'+i,pose:poseOf(a,i,time,still,p?.action)});
    if(p?.action==='dig'&&phase>.35&&phase<.63)f.over(()=>M.chaff(f.box,f.v,x+sin(a.yaw)*l.size*.3,y,{time,n:11,dir:0,wide:l.size*.3,high:l.size*.24,seed:i,mud:true}));
    if(a.action==='walk'&&!still)f.over(()=>M.chaff(f.box,f.v,x,y,{time,n:4,dir:sin(a.yaw)<0?1:-1,wide:l.size*.24,high:7,seed:i}));
  }
  const beak=i=>[mouths[i].x,mouths[i].y];
  const pulling=turn?.tug.length&&phase>.31&&phase<.555;
  if(pulling)for(const i of turn.tug){
    // Everybody has hold of it, and it stretches.
    const [x,y]=beak(i),n=26;
    f.put(1e4,(g,{X,Y,u})=>{for(const [c,w] of [[gold?'#8c4114':'#791e3c',8],[gold?'#fabc19':'#ff6e86',5.5],[gold?'#fff48b':'#ffc3ac',1.6]])for(let j=0;j<=n;j++){
      const k=j/n,r=w*u*small*.55,q=4*k*(1-k)*sin(phase*50+i)*3;
      f.box(c,X(l.cx+(x-l.cx)*k)-r/2,Y(l.cy+(y-l.cy)*k+q)-r/2,r,r);
    }});
  }
  if(!turn?.tug.length||phase<=.55)crawl(f,l.cx,l.cy+4,time,{gold,size:l.worm,order:l.cy,stretch:pulling?1.25+.1*sin(phase*50):1});
  for(const a of actors){
    const {i,x,y}=a,p=turn?.plays[i],mouth=beak(i),held={size:small*.75,order:1e4};
    if(!turn&&table[i].load)crawl(f,...mouth,time+i,held);
    if(p){
      if(turn.before[i].load&&phase<.37)crawl(f,...mouth,time,held);
      if(phase>=.37&&phase<.65){
        const k=clamp((phase-.37)/.28);
        if(p.deposit){
          travel(f,mouth,l.store[i],k,time,{size:small*.85});
          if(turn.plays.some(q=>q.target===i))f.ring('#fffbea',x,y-l.size*.14,l.size*(.42+.05*sin(phase*40)),4);
        }
        if(p.action==='dig')travel(f,l.patch[i],mouth,k,time,{size:small*(.6+k*.4)});
        if(p.action==='tug'&&p.gain&&phase>.55)travel(f,[l.cx,l.cy+4],mouth,clamp((phase-.55)/.1),time,{gold,size:l.worm*.8});
        if(p.action==='steal'&&p.gain)travel(f,beak(p.target),mouth,k,time,{size:small*.85});
      }
      const auto=table[i].bank-turn.before[i].bank-p.deposit;
      if(phase>=.65&&(auto||table[i].load)){
        const o={gold:p.action==='tug'&&gold&&!!p.gain,size:small*.85,order:1e4};
        if(!auto||phase<.75)crawl(f,...mouth,time,o);
        else if(phase<.94)travel(f,mouth,l.store[i],(phase-.75)/.19,time,o);
      }
    }
    const net=p&&p.gain-p.lost,text=!p||phase<.65?i?'#'+(i+1):'You':p.deposit?'Bank +'+p.deposit:p.blocked?'Blocked':
      net?(net>0?'+':'')+net:p.gain?'Even':p.action==='steal'?'Miss':p.action==='tug'?'Lost':'0';
    f.say('seat'+i,text,x,y+l.size*.24,i?'':'mwYou');
  }
  if(options)M.pin(canvas,order.map((k,i)=>['[data-do="wormCall:'+k+'"]',...l.calls[k],radii[i]||l.most*.8]));
  f.show({cheer:turn&&phase>.65&&turn.plays[0].gain>0,calm:still});
  return actors.map(({i,x,y,action})=>({seat:i+1,x:round(x),y:round(y),action,call:turn?.plays[i].action}));
}
C.wormGarden={paint,shirts,crawl,order};
})();
