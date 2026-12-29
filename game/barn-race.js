// Race day, seen from the rail. Eight chickens run past washing, shops, a barn or
// a stadium. Two of them are your race, and each one's shadow is what it thinks
// it is: a racehorse, a fox, a peacock. The bigger shadow is winning. The other
// six are the rest of the league. Everything here follows from the recorded
// races and the playhead, so a replay, a seek and a still all agree.
(() => {
'use strict';
const C=CTL,B=C.barnArt,V=C.venues,{hash,clamp,mix,smooth,blank,WALL}=B;
const {sin,cos,PI,abs,floor,ceil,min,max,round,sqrt,tanh}=Math;
const {intro:INTRO,heat:HEAT,launch,run,finish,travel}=C.leagueMotion;
const near={y:98,size:176},far={y:63,size:156};
// Where the rest of the field runs: four behind your race and two in front of it.
const rows=[8,20,33,46,123,146],HERO=250;
// How far a heat runs, and how far they coast after it. Distances in this file
// are for a view 450 tall, and are scaled to the one on screen.
const RUN=1400,COAST=300,TIE=80,BOOK=78;
const kinds=['horse','fox','peacock'],strides=[196,128,140],gallop=[330,250,190];
// Smallest, level and largest. Level shadows are small enough to stand apart.
const scale={horse:[1.4,1.6,2.42],fox:[1.45,1.66,2.5],peacock:[1.2,1.34,2.04]};
const shoulder={horse:[2,72],fox:[2,53]};
const mod=(a,n)=>(a%n+n)%n,ease=r=>1-(1-r)*(1-r);
const racers=C.studio.shelf('barn',260,(...args)=>B.draw(args)),others=C.studio.shelf('barn',460,(...args)=>B.draw(args));

// ---- The start line, where the race is planned. A sheet hangs over it for each
// heat, with both shadows on it. The better runner's is the bigger, and as much
// of the hem is teal as you are likely to win. `hung` is the plan on show, and
// the race that follows starts from it. `eaves` is how far down the words at
// the top of the planning screen come, for the window they were measured in.
let hung=null,eaves=null;
const INKS=['#4c7f9c','#a45468'],girth={horse:168,fox:168,peacock:236},height={horse:105,fox:77,peacock:142};
const cardKey=m=>[C.ui?.slot,m.season??C.ui?.s?.season,m.day??C.ui?.s?.day,m.a,m.b].join('-');
function cardOf(m){
  if(hung?.key===cardKey(m))return hung.card;
  // An older race hangs what its record says. Trials and duels have no sheets.
  if(!m.ratings||!m.p||m.season==null||m.circuit||m.duel)return null;
  const n=homeLane(m),orders=[0,1,2].map(k=>[0,1].map(j=>C.leagueMotion.call(m,j,k)?.value||0));
  return {lit:-1,heats:C.courses[m.course].heats.map((skill,k)=>({skill,mine:m.ratings[n][k]+orders[k][n],theirs:m.ratings[1-n][k]+orders[k][1-n],odds:n?100-m.p[k]:m.p[k]}))};
}
// Held upright, the three sheets are narrow and the shadows stand in pairs.
const narrow=(w,h)=>w<560*min(h/450,w/480);
function lineOf(v){
  const {w,h,u,base,stand,k,ratio}=v,known=eaves?.key===w+'x'+h?eaves:null,px=n=>n*ratio/k,upright=narrow(w,h);
  const wide=round(min(206*u,(w-4*mix(8,38,clamp((w/u-480)/240))*u)/3)),step=round(min(wide+64*u,wide+(w-3*wide)/4));
  const cap=known?px(known.cap):26*u,low=base-round(81*u);
  let y=max(50*u,known?px(known.roof)-4*u:0,low-262*u,base-286*stand);
  // Whatever the words need, leave enough sheet to see a horse on.
  y=round(min(y,low-cap-34*stand-52*u));
  const drop=low-y,row=drop/V.rows(drop,stand),hem=round(low-V.hem[0]*row),top=round(y+10*u);
  return {wide,step,drop,top:base-y,y,low,upright,gap:step-wide,xs:[-1,0,1].map(i=>round(w/2)+i*step),
    cap:top,hem,deep:round((V.hem[0]-V.hem[1])*row),from:round(top+cap+4*u),to:hem-round(3*u)};
}
// The numbers on show, on their way from the last plan to this one.
function shown(q,i){
  const to=q.card.heats[i],from=q.card===hung?.card&&q.v.plan&&!C.ui?.prefs?.calm&&hung.from?.heats[i],n=from?smooth(0,380,q.time-hung.at):1;
  return from&&n<1?{skill:to.skill,...Object.fromEntries(['mine','theirs','odds'].map(k=>[k,mix(from[k],to[k],n)]))}:to;
}
// Two shadows that fill a sheet between them. They face each other, or stand one
// above the other where the sheets are narrow.
function pair(L,i,{skill,mine,theirs}){
  const kind=kinds[skill],a=max(1,mine)**.72,b=max(1,theirs)**.72,W=L.wide*.97,H=L.to-L.from,x=L.xs[i],wide=girth[kind],tall=height[kind];
  if(L.upright){
    const f=min(W/(wide*max(a,b)),H/(tall*(a+b))*.97);
    return [{x,y:L.from+tall*a*f,s:a*f},{x,y:L.to,s:b*f}];
  }
  const f=min(W/(wide*(a+b)),H/(tall*max(a,b)));
  return [{x:x-L.wide/2+wide/2*a*f+2,y:L.to,s:a*f},{x:x+L.wide/2-wide/2*b*f-2,y:L.to,s:b*f}];
}
function dyed(kind,lane,k){
  const key=['dyed',kind,lane,k].join('/'),known=stock.get(key);
  if(known)return known;
  const im=take('shade',kind,-1,k),c=blank(im.width,im.height),g=c.getContext('2d');
  if(kind==='peacock')g.drawImage(take('shade','fan',2,k),0,0);
  g.drawImage(im,0,0);
  return put(key,tint(c,INKS[lane]));
}
function sheets(g,q,shift){
  const {u}=q.v,{line:L,red}=q.start,{lit}=q.card,k=fine(u);
  g.imageSmoothingEnabled=false;
  for(let i=0;i<3;i++){
    const now=shown(q,i),x=L.xs[i]-L.wide/2,cut=round(L.wide*clamp(now.odds/100,.06,.94));
    if(x-shift>q.v.w||x+L.wide-shift<0)continue;
    if(red)g.drawImage(red,x+cut,0,L.wide-cut+4,red.height,x+cut-shift,q.v.base-red.height,L.wide-cut+4,red.height);
    if(q.leave==null||q.leave>=1)continue;
    const [a,b]=pair(L,i,now),gone=i?smooth(0,.6,q.leave):q.leave;
    g.save();
    // The first two are on their way out, so nothing holds them in.
    if(i||!q.leave){g.beginPath();g.rect(x-shift+1,L.y,L.wide-2,L.hem-L.y);g.clip()}
    if(i===lit)C.openingLight.glow(g,a.x-shift,a.y-60*a.s,120*u,0xffd060,.55*(1-gone));
    g.globalCompositeOperation='multiply';g.globalAlpha=1-gone;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='medium';
    for(const [spot,lane] of a.s>b.s?[[b,1],[a,0]]:[[a,0],[b,1]]){
      const to=i?spot:flight(q,spot,lane?1-q.near:q.near),{box}=B,flip=lane&&!L.upright;
      g.save();g.translate(to.x-(i?shift:0),to.y);if(flip)g.scale(-1,1);
      g.drawImage(dyed(kinds[now.skill],lane,k),-box.left*to.s,-box.top*to.s,(box.left+box.right)*to.s,(box.top+box.foot)*to.s);g.restore();
    }
    g.restore();
  }
}
// Off the sheet and on to the wall behind its runner, where it will race.
const flight=(q,spot,j)=>q.leave?{x:mix(spot.x,q.thrown[j].X,q.leave),y:mix(spot.y,q.thrown[j].Y,q.leave)-sin(PI*q.leave)*14*q.v.u,s:mix(spot.s,q.thrown[j].s,q.leave)}:spot;

// ---- What a view of this size needs. Whole screen pixels to each drawn one.
function measure(width,height,ratio=1,foot=0){
  const pw=max(1,round(width*ratio)),ph=max(1,round(height*ratio)),k=max(1,round(sqrt(pw*ph/4e5)));
  const w=ceil(pw/k),h=ceil(ph/k),u=min(h/450,w/480);
  // A panel along the bottom lifts the track clear of it.
  const lift=max(0,round(foot*ratio/k-14*u)),low=min(round(h*.5),round(154*u)+lift);
  const tall=min(1.5,sqrt((h-low)/(296*u)));
  // What stands behind the track grows with the shadows on a tall screen.
  return {w,h,k,u,ratio,base:h-low,low,tall,trim:w<560*u?.82:1,stand:round(u*max(1,tall)*200)/200};
}
const views=new WeakMap();
// The least that the controls take up on an upright screen, and what they last did.
const film=()=>innerWidth<=720&&innerHeight>700?208:188;
let footing=0;
function view(el){
  const known=views.get(el),width=el.clientWidth,height=el.clientHeight,ratio=window.devicePixelRatio||1;
  const shell=el.closest('.arena-shell,.cup-arena,.racePlan'),panel=shell?.querySelector(width<height?'.arena-controls,.winWords .primary,.planFoot':'.gatePanel');
  let foot=panel&&width?max(0,el.getBoundingClientRect().bottom-panel.getBoundingClientRect().top):0;
  const gate=!!shell?.classList.contains('atGate'),plan=!!shell?.classList.contains('racePlan');
  // Held upright, the ground stays where it is as planning gives way to the race.
  if(foot&&plan)foot=footing=max(round(foot),film());
  else if(foot&&panel.matches('.arena-controls'))foot=max(foot,footing);
  if(known&&(!width&&known.gate===gate||known.width===width&&known.height===height&&known.device===ratio&&known.foot===foot&&known.gate===gate))return known;
  const v={...measure(width||1440,height||900,width?ratio:1,foot),width,height,device:ratio,foot,gate,plan,cup:!!shell?.classList.contains('cup-arena')};
  views.set(el,v);
  return v;
}
// Scenery and shadows are kept until the view changes size.
const stock=new Map();
const item=(kind,...args)=>({key:[kind,...args].join('/'),args:[kind,...args]});
function put(key,image){
  const prev=stock.get(key);
  if(prev===image){stock.delete(key);stock.set(key,image);return image}
  if(prev!==undefined){stock.delete(key);prev.close?.()}
  else if(stock.size>=190){
    const oldest=stock.keys().next().value,gone=stock.get(oldest);
    stock.delete(oldest);gone?.close?.();
  }
  stock.set(key,image);
  return image;
}
function take(kind,...args){
  const {key,args:all}=item(kind,...args),known=stock.get(key);
  if(known){stock.delete(key);stock.set(key,known);return known}
  return put(key,B.draw(all));
}
const fine=u=>round(u*16)/10; // shadows are drawn soft, so they can be made small
const tracks=(v,tier,mood)=>item('track',tier,v.stand,mood),earths=(v,mood,tier)=>item('earth',v.low,v.w,v.u,mood,tier);
const starts=(v,tier,mood,red)=>{const L=lineOf(v);return item('start',tier,v.stand,mood,red,v.w,L.wide,L.drop,L.top,L.step)};
const skies=(v,mood)=>item('sky',v.w,v.base,v.u,mood),fars=(v,mood)=>item('far',v.base,v.u,mood),hazes=v=>item('haze',v.u);
function needs(v,course,tier,day,cup){
  const c=C.courses[course],mood=B.lightFor(c.ground,day),list=[tracks(v,tier,mood),...cup?[]:[0,1].map(red=>starts(v,tier,mood,red)),earths(v,mood,tier),skies(v,mood),fars(v,mood),item('edge',v.w,v.h,.42)],k=fine(v.u);
  if(mood.startsWith('dawn')||mood.endsWith('wet'))list.push(hazes(v));
  for(const skill of new Set(c.heats)){
    const kind=kinds[skill];
    for(let i=-1;i<B.steps[kind];i++)list.push(item('shade',kind,i,k));
    if(kind==='peacock')for(let i=0;i<B.steps.fan;i++)list.push(item('shade','fan',i,k));
  }
  for(const kind of ['wings','folk'])for(let i=0;i<B.steps[kind];i++)list.push(item('shade',kind,i,k));
  for(const [heat,skill] of c.heats.entries()){
    const key=C.beatKeys[course][heat],all=[display(key)];
    if(skill===0)all.push(hurdle(key));
    for(const p of all)if(!list.some(known=>known.key===propAt(v.u,mood,p).key))list.push(propAt(v.u,mood,p));
  }
  return list;
}
// Each heat has its own display against the wall, and a Dash heat has a hurdle
// in either lane.
const display=name=>({name,s:1.15,yaw:-.35,scale:1.5}),hurdle=key=>({name:key==='crate'?'crate':'jump',s:1,yaw:PI/2-.62,scale:1.4});
const zoom=(u,p)=>round(p.scale*u*20)/10,propAt=(u,mood,p)=>item('prop',p.name,p.yaw,mood,p.s,zoom(u,p));
// Make the barn while the player is still planning. Returns false if it is on
// its way, and then calls back when it is there.
const oval=C.racing.prepare;
const clampTier=tier=>clamp(tier|0,0,V.seats.length-1);
// A plan only waits for `scene`: what can be seen before anybody runs.
const standing=({args:[kind,a,b]})=>kind==='shade'?a==='folk'||a==='fan'&&b===2||b===-1:kind!=='prop';
function fit(canvas,v){
  if(canvas.width===v.w&&canvas.height===v.h)return;
  canvas.width=v.w;canvas.height=v.h;
  canvas.style.width=v.w*v.k/v.ratio+'px';canvas.style.height=v.h*v.k/v.ratio+'px';
}
// A new picture has to be copied to the graphics card before it can be shown.
// Copying a whole scene at once makes the game stutter, so while the scene is
// still hidden each picture is drawn once as it arrives.
function send(el,v,image){
  const canvas=el?.isConnected&&!el.closest('.hung')&&el.querySelector('.trackAction');
  if(!canvas)return;
  fit(canvas,v);
  canvas.getContext('2d',{alpha:false})?.drawImage(image,0,0);
}
function prepare(course,tier,day,propsOnly=false,then,scene=false){
  if(propsOnly)return oval(course,tier,day,true,then);
  tier=clampTier(tier);
  const cup=document.querySelector('#popup[open] .cup-root');
  const world=cup?cup.querySelector('.raceWorld'):document.querySelector('main .raceWorld');
  let v;
  if(world)v=view(world);
  else if(cup&&cup.clientWidth){
    const cw=max(1,cup.clientWidth-4);
    const ch=innerHeight<=500?max(150,innerHeight-226):round(cw*320/544);
    v=measure(cw,ch,window.devicePixelRatio||1);
  }else v=measure(innerWidth,innerHeight,window.devicePixelRatio||1,innerWidth<innerHeight?max(footing,film()):0);
  // The birds in the stands can still be arriving when the race begins.
  const mood=B.lightFor(C.courses[course].ground,day);
  for(const size of new Set(V.seats[tier].map(p=>p.size)))for(let i=0;i<96;i++)fan(i%12,i>47,floor(i/12)%4,seated(size,v),mood);
  const missing=needs(v,course,tier,day,!!cup).filter(it=>!stock.has(it.key)&&(!scene||standing(it)));
  let left=missing.length,open=left>0;
  for(const {key,args} of missing){
    const ordered=C.studio.order('barn:'+key,'barn',()=>args,image=>{
      if(image){
        if(!stock.has(key))put(key,image);
        else if(stock.get(key)!==image)image.close?.();
        if(scene&&open&&left>1)send(world,v,stock.get(key));
        else if(!world)sendAhead(stock.get(key));
      }
      if(--left===0&&open)then?.();
    },args[0]==='shade'?then?'urgent':'ahead':then?'next':'large');
    if(!ordered&&then){open=false;return true}
  }
  return !left;
}

// Pictures made on the farm go to the card there, one in each idle moment.
const outbox=[];
let porch=null;
function sendAhead(image){
  if(outbox.push(image)>1)return;
  const next=()=>{
    porch??=blank(256,256);
    const image=outbox[0];
    // An image let go of in the meantime has no size left.
    if(image.width&&!C.ui?.playing?.())porch.getContext('2d').drawImage(image,0,0);
    outbox.shift();
    if(outbox.length)C.studio.idle(next);
  };
  C.studio.idle(next);
}

// ---- Who is where. A lead opens in a few hundredths of a second, too fast to
// follow, so what is shown is the last half second of it, coming round to the
// result over the final straight. It is worked out from the recorded race and
// never remembered, so any instant can be drawn on its own.
const recent=Array.from({length:14},(_,i)=>[.2*i/13,sin(PI*(i+.7)/14.4)]),whole=recent.reduce((n,[,k])=>n+k,0);
function lead(m,heat,lane,leader,orders,t,apart){
  const at=t=>{
    const pct=clamp((t-launch)/run),reaction=clamp((t-finish)/(1-finish));
    const part=j=>pct>0?travel(m,heat,j,leader===j,pct,reaction,orders?.[j]):0;
    return tanh((part(lane)-part(1-lane))/.03);
  };
  let level=0,gap=0;
  for(const [back,k] of recent){const T=at(t-back);level+=k*T/whole;gap+=k*apart(T)/whole}
  const won=at(launch+run),home=smooth(.68,1,(t-launch)/run);
  // Then they walk up to the next line together.
  const back=smooth(.3,1,(t-finish)/(1-finish));
  return {level:mix(level,won,home)*(1-back),gap:mix(mix(gap,apart(won),home),apart(0),back)};
}
function homeLane(m){return m.b===0&&m.a!==0?1:0}

// ---- The rest of the field. The other three races of the day run beside yours,
// each from its own record. A race with only two farms in it has the neighbours'
// birds for company, and they never get to the line first.
const fields=new WeakMap();
const visitor=(m,i)=>{
  const h=n=>hash(i*7+n,(m.course||0)*5+(m.stage||m.round||0),61);
  return {id:-70-i,owner:-1,sex:h(1)<.5?'H':'R',breed:0,plume:0,color:floor(h(2)*4),comb:floor(h(3)*3),tail:floor(h(4)*3),scarf:(i*3+floor(h(5)*8))%8};
};
function fieldOf(m){
  const s=C.ui?.s,known=fields.get(m);
  if(known&&known.lineups===s?.lineups)return known.list;
  const races=C.alongside(s,m).sort((a,b)=>a.a-b.a),list=[];
  if(races.length===3){
    // A different race takes the front two lanes each day.
    const front=mod((m.season||0)+(m.day||0),3);
    races.push(...races.splice(0,front));
    for(const o of races)for(const j of [0,1]){
      const id=j?o.y:o.x,farm=j?o.b:o.a,b=s.birds[id];
      if(!b)continue;
      list.push({m:o,j,bird:{...b,owner:farm,plume:o.plumes?.[j]??0,scarf:s.owners[farm]?.scarf??mod(farm,8)}});
    }
  }
  const whole=list.length===6;
  if(!whole){list.length=0;for(let i=0;i<6;i++)list.push({m:null,j:i%2,bird:visitor(m,i)})}
  fields.set(m,{list,lineups:s?.lineups});
  return list;
}
// How fast a race is run: the skill both birds bring to a heat.
const paceOf=(m,k,birds)=>[0,1].reduce((sum,j)=>sum+(m.ratings?.[j]?.[k]??(birds[j]?C.skill(birds[j],C.courses[m.course].heats[k],C.courses[m.course].ground):6)),0)/2;
// Everybody level stands on one slanted line across the track.
const slant=(v,y)=>(near.y-y)/(near.y-far.y)*TIE*v.u;
// How far up on level each of the six is once a heat has opened out. A faster
// race runs further up the track, and its winner leads its loser.
function strung(q){
  const {v:{u,w},field,m,birds,heat}=q,mine=paceOf(m,heat,birds),wide=min(230*u,w*.28),end=q.ahead(launch+run).gap;
  const first=q.place(q.leader??0,end)-q.place(q.leader??0);
  return field.map((r,i)=>{
    if(!r.m)return first-(36+hash(i,heat,m.course+9)*190)*min(u,w/620);
    const pair=field.filter(o=>o.m===r.m).map(o=>o.bird);
    return tanh((paceOf(r.m,heat,pair)-mine+(hash(r.m.a,heat,5)-.5)*3)/3)*wide;
  });
}
function spread(q,t,x){
  const {v:{u,w},near:n,far:f,heat,field}=q,pct=clamp((t-launch)/run),open=q.stage!=='heat'?0:smooth(.02,.34,pct)*(1-smooth(.3,1,(t-finish)/(1-finish)));
  const level=q.place(n),split=min(56*u,w*.09),k=min(1,w/(700*u)),lo=20*u,hi=w-20*u;
  if(open)q.strung??=strung(q);
  return field.map((r,i)=>{
    const Y=rows[i],from=level+slant(q.v,Y);
    if(!open)return from;
    const o=r.m,won=o?.heats[heat]!=null&&(o.heats[heat]===o.a?0:1)===r.j;
    r.calls??=[];
    if(o&&!r.calls[heat])r.calls[heat]=[0,1].map(j=>C.leagueMotion.call(o,j,heat));
    const own=o&&o.heats[heat]!=null?lead(o,heat,r.j,o.heats[heat]===o.a?0:1,r.calls[heat],t,T=>T).level*split:0;
    let X=from+q.strung[i]+own;
    if(Y>near.y){
      // The two in front stay clear of your race, on whichever side they belong.
      const gap=q.ahead(launch+run).gap,a=max(q.place(n,gap)+96*u*k,q.place(f,gap)+64*u*k),b=min(q.place(n,gap)-96*u*k,q.place(f,gap)-64*u*k);
      const ahead=!!o&&(q.strung[i]>=0?a<w-40*u||b<24*u:b<24*u&&a<w-40*u);
      const A=max(x[n]+96*u*k,x[f]+64*u*k),Z=min(x[n]-96*u*k,x[f]-64*u*k);
      X=ahead?A+(won||!o&&i%2?78*u*k:0):Z-(won||!o&&i%2?0:78*u*k);
      return mix(from,clamp(X,-14*u,w+6*u),open);
    }
    const mid=w/2,half=mid-lo;
    return mix(from,clamp(mid+half*tanh((X-mid)/half*1.12),lo,hi),open);
  });
}
// When the first of the eight gets to the line, as a part of the heat.
const firsts=new WeakMap();
function firstOver(q){
  const known=firsts.get(q.m)||{},key=[q.heat,q.v.w,q.v.u].join();
  firsts.set(q.m,known);
  if(known[key]!=null)return known[key];
  const over=launch+run;
  let at=over;
  for(let i=24;i>0;i--){
    const t=over-i*.008*run/.64,pct=(t-launch)/run,P=max(...[0,1].map(j=>travel(q.m,q.heat,j,q.leader===j,pct,0,q.orders?.[j])));
    const gap=q.ahead(t).gap,x=[0,1].map(j=>q.place(j,gap)),line=q.cross+(1-P)*RUN*q.v.u;
    if(spread(q,t,x).some((X,i)=>X+34*q.v.u>=line+slant(q.v,rows[i]))){at=t;break}
  }
  return known[key]=at;
}
const HOP=90; // one hop is eight pictures, this many milliseconds each
function state(v,m,birds,tier,day,heat,leader,pct,reaction,time,stage,orders){
  tier=clampTier(tier);
  const {u,w}=v,course=C.courses[m.course],skill=course.heats[heat],final=stage==='final',intro=stage==='intro';
  orders??=stage==='heat'?birds.map((b,j)=>C.leagueMotion.call(m,j,heat,birds)):null;
  const poses=C.racing.actors(m,heat,leader,pct,reaction,time,stage,orders);
  const n=homeLane(m),f=1-n,P=intro?0:final?1:max(poses[0].progress,poses[1].progress);
  const now=pct<1?launch+pct*run:reaction>0?finish+clamp(reaction)*(1-finish):launch+run;
  // 1 is well clear, 0 is level and -1 is well behind.
  const wide=min(300*u,w*.5),tie=TIE*u,field=fieldOf(m),cx=w*(w<480*u*1.05?.47:.445);
  // Neck and neck on a slanted line, the far runner stands a little further on.
  const apart=T=>mix(-tie,tie*1.1,smooth(.02,.3,T))+max(0,T)*(wide-tie*1.1)-max(0,-T)*(wide-tie);
  const place=(j,gap=apart(0))=>cx+(j===n?.5:-.5)*gap,ahead=t=>lead(m,heat,n,leader,orders,t,apart);
  const {level:T,gap}=intro||final||pct===0?{level:0,gap:apart(0)}:ahead(now);
  const coast=final?1:pct>=1?ease(clamp(reaction)):0;
  const world=(heat*(RUN+COAST)+RUN*P+COAST*coast)*u;
  const hold=stage==='heat'&&pct===0?clamp(mod(time-INTRO,HEAT)/110):0;
  const card=v.name||v.cup?null:cardOf(m),mine=card&&card===hung?.card;
  const calls=[0,1].map(j=>surge(orders?.[j],pct,hold));
  return {v,m,birds,field,now,tier,course,skill,mood:B.lightFor(course.ground,day),day,heat,leader,pct,reaction:clamp(reaction),time,stage,final,intro,
    orders,poses,near:n,far:f,P,T,gap,ahead,scarf:scarves(m,birds),place,world,coast,hold,calls,tie,
    // The air and the crowd carry on from planning into the race.
    card,breeze:time+(mine&&!v.plan?hung.time:0),cheer:mine&&v.plan&&card.lit>=0&&hung.at>0&&time-hung.at<HOP*8,
    // How far the first two shadows have come off their sheet.
    leave:card&&intro&&!v.gate?v.plan?0:smooth(.06,.82,reaction):null};
}
// What a call does to a runner's shadow, and how hard it hits.
const force={whistle:[1,0,.6],sprint:[1.25,0,.58],signature:[1.2,.02,.92],pace:[.45,0,.96],focus:[.9,.28,.8],counter:[1,.3,.78],parry:[1.2,.3,.84],steady:[.45,0,.42]};
function surge(order,pct,hold){
  const none={power:0,hold:0,wings:0,burst:0,awe:0,tired:order?.style==='tired'?smooth(.75,.45,pct):0};
  const f=force[order?.style];
  if(!f)return none;
  const [power,from,to]=f,t=pct-from,own=order.carry?0:1;
  return {power,tired:0,hold:own*hold,
    wings:pct>0?smooth(0,.07,t)*smooth(to,to-.16,pct)*min(1,power+.1):0,
    burst:pct>0&&t>=0?own*power*max(0,1-t/.2):0,awe:pct>0?own*smooth(.01,.05,t)*smooth(.34,.26,t):0};
}
const close=(m,k)=>abs(m.p[k]-m.rolls[k])<=2;
// Two farms can share a scarf, but two runners never do. The visitor changes.
function scarves(m,birds){
  const n=homeLane(m),worn=birds.map(b=>(C.studio.likeness(b).scarf??(b.owner||0))&7);
  const alike=s=>s===7?0:s===6?1:s;
  if(alike(worn[0])===alike(worn[1]))worn[1-n]=alike(worn[n])===1?0:1;
  return worn;
}

// ---- Which picture of each bird.
function pose(q,j){
  const {time,stage,pct,reaction,skill,calls,poses,leader,heat}=q,p=poses[j],beat=n=>floor(time/n+j*3);
  if(q.final)return j===leader?['strut',mod(beat(92),8)]:q.away<1?['slump',mod(beat(118),8)]:['sit',mod(beat(190),8)];
  if(q.cheer&&j===q.near)return ['hop',clamp(floor((time-hung.at)/HOP),0,7)];
  if(q.intro)return ['idle',mod(floor(q.breeze/150+j*3),8)];
  if(pct===0)return ['ready',mod(beat(120),8)];
  const step=floor((q.world+(p.progress-q.P)*RUN*q.v.u)/(strides[skill]*q.v.u)*8+j*3),run=name=>[name,mod(step,8)];
  if(pct>=1){
    if(j===leader&&reaction>.3)return ['hop',mod(beat(82),8)];
    if(j!==leader&&reaction>.5)return ['sit',mod(beat(150),8)];
    return run(C_GAITS[skill]);
  }
  if(p.action==='leap')return ['leap',clamp(round((p.progress-.34)/.32*7),0,7)];
  if(calls[j].tired>.1)return run('tired');
  if(calls[j].burst>.05||calls[j].wings>.6&&calls[j].power>.8)return run('boost');
  if(calls[1-j].awe>.4&&!calls[j].power)return run('awe');
  return run(C_GAITS[skill]);
}
const C_GAITS=['dash','forage','flair'];
const looks=new Map();
// Career records are long. Name a bird by the few things that change its look.
function lookOf(b,scarf){
  const like=C.studio.likeness(b);
  if(scarf!==undefined)like.scarf=scarf;
  // The yard's bird and its race record can disagree on what goes unsaid.
  like.breed??=0;like.plume??=0;
  const key=Object.values(like).join('.');
  if(looks.size>80)looks.clear();
  if(!looks.has(key))looks.set(key,like);
  return key;
}
// The winner comes up to the rail at the end, a step at a time.
function size(q,j){
  const {u,trim}=q.v;
  if(j>1)return round((near.size+(rows[j-2]-near.y)*.58)*trim*u/2)*2;
  const n=(j===q.near?near:far).size*trim;
  return round((q.final?mix(n,j===q.leader?HERO:178,floor(q.glory*4)/4):n)*u/2)*2;
}
// The field asks for its pictures after your race has all of its own.
function extra(q,i,[name,frame],turn=0,wait=true){
  const {bird}=q.field[i],id=lookOf(bird),like=looks.get(id),n=size(q,i+2),args=()=>['racer',like,name,frame,n,q.mood,turn],key=[id,name,frame,n,q.mood,turn].join('/');
  return wait?others.get(key,args,'field'+(q.v.name||'')+i,true,'ahead'):others.soon(key,args,wait===0?'large':'ahead');
}
// Which picture of the six others, by the same rules as your two.
function stance(q,i){
  const {time,pct,reaction,skill,heat,v:{u}}=q,r=q.field[i],j=i+2,four=n=>2*mod(floor(n+i*1.7),4),won=r.m&&r.m.heats[heat]===(r.j?r.m.b:r.m.a);
  if(q.intro)return ['idle',four(q.breeze/300)];
  if(pct===0)return ['ready',four(time/240)];
  if(pct>=1){
    if(won&&reaction>.3)return ['hop',mod(floor(time/82)+i*3,8)];
    if(!won&&reaction>.5)return [r.m?'sit':'idle',four(time/300)];
  }else if(q.leaps[i]!=null)return ['leap',clamp(round((q.leaps[i]+.16)/.32*7),0,7)];
  return [C_GAITS[skill],mod(floor((q.world+q.x[j])/(strides[skill]*u)*8+i*3),8)];
}
function sprite(b,[name,frame],n,mood,slot,turn=0,scarf,wait){
  const id=lookOf(b,scarf),like=looks.get(id);
  return racers.get([id,name,frame,n,mood,turn].join('/'),()=>['racer',like,name,frame,n,mood,turn],slot,wait);
}
function soon(b,[name,frame],n,mood,turn=0,scarf,rank){
  const id=lookOf(b,scarf),like=looks.get(id);
  racers.soon([id,name,frame,n,mood,turn].join('/'),()=>['racer',like,name,frame,n,mood,turn],rank);
}
function foresee(m,birds,tier,day,heat,leader,pct,reaction,time,stage,orders){
  const world=document.querySelector('main .raceWorld');
  if(!world)return;
  const q=state(view(world),m,birds,tier,day,heat,leader,pct,reaction,time,stage,orders);
  settle(q);
  for(const j of [0,1])soon(birds[j],pose(q,j),size(q,j),q.mood,0,q.scarf[j]);
  if(q.final)flock(q).forEach((p,i)=>extra(q,i,p.pose,p.turn,false));
  else for(let i=0;i<6;i++)extra(q,i,stance(q,i),0,false);
}
// The first picture of a race has nothing before it to hold on the screen, so
// have the two runners standing ready while the player picks a plan.
function warm(m,birds,tier,day){
  const v=measure(innerWidth,innerHeight,window.devicePixelRatio||1),q=state(v,m,birds,tier,day,0,0,0,0,0,'intro');
  q.away=0;
  for(const name of ['idle','ready'])for(let i=0;i<8;i++)for(const j of [0,1])soon(birds[j],[name,i],size(q,j),q.mood,0,q.scarf[j],'large');
  // Your own bird hops when you whistle, so have that ready too.
  if(!C.ui?.prefs?.calm)for(let i=0;i<8;i++)soon(birds[q.near],['hop',i],size(q,q.near),q.mood,0,q.scarf[q.near],'large');
  // The rest of the field comes last, in the order it will be needed.
  const {heats}=C.courses[m.course],four=[0,2,4,6],eight=[0,1,2,3,4,5,6,7];
  const turns=[['idle',four],['ready',four],...[...new Set(heats)].flatMap(k=>[[C_GAITS[k],eight],...k?[]:[['leap',eight]]]),['sit',four],['hop',eight]];
  for(const [name,frames] of turns)for(const n of frames)for(let i=0;i<6;i++)extra(q,i,[name,n],0,0);
  rehearse(v,m,birds,tier,day);
}
// Dust, light and glitter are each made once and kept. Make them a little at a
// time while nothing is happening, not all at once as the race begins.
let rehearsed='';
function rehearse(v,m,birds,tier,day){
  // Nothing has been run yet, so practise on a made-up dead heat.
  const even={...m,heats:[0,0,0],p:[50,50,50],rolls:[50,50,50],wa:-1,wb:-1,signal:0,rivalSignal:0};
  const L=C.openingLight,q=state(v,even,birds,tier,day,0,0,.03,0,INTRO+200,'heat',[null,null]),key=[v.w,v.h,q.mood].join();
  if(rehearsed===key)return;
  rehearsed=key;settle(q);q.lift=[0,0];
  const g=blank(1,1).getContext('2d'),turns=[()=>L.fine(),()=>verge(v.u,q.mood,q.tier),()=>{
    q.calls[0]=surge({style:'whistle'},.03,0);burst(g,q,0);
  }];
  for(let i=0;i<12;i++)for(const j of [0,1])turns.push(()=>kick(g,{...q,world:q.world+i*12.5*v.u},j,1));
  const next=()=>{turns.shift()();if(turns.length)C.studio.idle(next)};
  C.studio.idle(next);
}
// After the last line the winner takes the middle and the other walks off.
function settle(q){
  const {v:{u,w},reaction:t,time}=q;
  q.away=q.final?min(1,t*1.25):0;
  q.glory=q.final?smooth(.02,.42,t):0;
  q.x=[0,1].map(j=>q.place(j,q.gap));
  q.y=[0,1].map(j=>(j===q.near?near:far).y*u);
  q.cross=(q.final||q.intro?0:q.place(q.leader,q.ahead(launch+run).gap))+34*u-(q.leader===q.near?0:q.tie);
  const six=spread(q,q.now,q.x),beat=C.beatKeys[q.m.course][q.heat],high=beat==='plank'?3:15;
  q.x.push(...six);q.y.push(...rows.map(y=>y*u));
  // Their hurdles stand in one line with yours.
  const n=q.near,at=j=>q.x[j]+(.5-q.poses[j].progress)*RUN*u;
  q.mid=(at(n)+at(1-n)-q.tie)/2;
  q.leaps=six.map((X,i)=>{const d=(X-q.mid-slant(q.v,rows[i]))/(RUN*u);return q.stage==='heat'&&q.pct>0&&q.pct<1&&q.skill===0&&high>3&&abs(d)<.16?d:null});
  q.hops=six.map((X,i)=>{const d=q.leaps[i];return d==null?0:max(0,high*(1-(d/.112)**2))});
  if(q.final){
    const a=q.leader,b=1-a,go=smooth(0,.4,t),left=w<480*u*1.05;
    q.x[a]=mix(q.x[a],w*(left?.5:.655),go);q.y[a]=mix(q.y[a],(left?84:98)*u,go);
    q.x[b]=mix(q.x[b],w*(left?.86:.925),smooth(0,1,q.away));q.y[b]=mix(q.y[b],54*u,smooth(0,.5,t));
  }
}

// ---- Drawing. One spare canvas gathers the shadows before they fall.
const spare={};
function sheet(name,w,h){
  const c=spare[name]??=blank(w,h);
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  return c;
}
const rect=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(round(x),round(y),max(1,round(w)),max(1,round(h)))};
function line(g,c,x0,y0,x1,y1,r=1){
  const n=max(1,ceil(max(abs(x1-x0),abs(y1-y0))));
  g.fillStyle=c;
  for(let i=0;i<=n;i++)g.fillRect(round(mix(x0,x1,i/n)),round(mix(y0,y1,i/n)),r,r);
}
function shadeAt(g,kind,frame,k,x,y,s,flip){
  const {box}=B,im=take('shade',kind,frame,k);
  if(flip){g.save();g.translate(2*x,0);g.scale(-1,1)}
  g.drawImage(im,x-box.left*s,y-box.top*s,(box.left+box.right)*s,(box.top+box.foot)*s);
  if(flip)g.restore();
}
// The animal a runner takes itself for, `grown` from nothing to full size.
function animal(g,q,j,skill,x,y,s,grown){
  const {v:{u},calls,pct}=q,kind=kinds[skill],k=fine(u),call=calls[j],moving=pct>0||q.stage==='heat'&&q.heat>0&&q.reaction>0;
  const turn=mod((q.world+j*90*u)/(gallop[skill]*u),1),still=q.intro||pct===0||q.final||pct>=1&&q.reaction>.45;
  const frame=still?-1:floor(turn*B.steps[kind]);
  const wings=call.wings,size=s*u*(.3+.7*grown)*(1-.18*call.tired);
  if(kind==='peacock')shadeAt(g,'fan',floor(mod(moving?turn*2:q.time/900,1)*B.steps.fan),k,x,y,size*(.18+.82*smooth(.2,1,grown))*(1+.1*wings));
  else if(wings>.02){
    const [a,b]=shoulder[kind],r=size*(.35+.65*wings)*(kind==='fox'?.82:1);
    shadeAt(g,'wings',floor(mod(q.time/310,1)*B.steps.wings),k,x+a*size,y-(b-34)*size-34*(size-r),r);
  }
  shadeAt(g,kind,frame,k,x,y,size);
}
// The true outline of the bird, as large as the light throws it.
function own(g,im,x,y,s){
  const n=im.width*s;
  g.drawImage(im,x-n/2,y-n*B.pivot,n,n);
}
function crowd(g,q,hype){
  const {v:{u,w,base},world,breeze:time}=q,gap=38*u,shift=world*WALL,k=fine(u);
  for(let i=floor((shift-40*u)/gap);i*gap<shift+w+40*u;i++){
    const r=hash(i,3,5),glad=hash(i,floor(time/260+r*4),9)<hype*.85?1:0;
    const hop=hype*(4+hash(i,4,5)*20)*abs(sin(time/150+r*9))*u,size=(.84+.28*hash(i,5,5))*u;
    shadeAt(g,'folk',floor(hash(i,6,5)*4)*2+glad,k,i*gap+hash(i,7,5)*14*u-shift,base+9*u-hop,size,hash(i,8,5)>.5);
  }
}
function shadows(q,sprites){
  const {v:{u,w,base,tall},T,near:n,x}=q,cv=sheet('shadow',w,base),g=cv.getContext('2d');
  g.globalCompositeOperation='source-over';g.clearRect(0,0,w,base);g.imageSmoothingEnabled=true;
  crowd(g,q,q.hype);
  const show=[];
  for(const j of [0,1]){
    const lead=(j===n?1:-1)*T,rival=q.calls[1-j],skill=q.dream,[lo,even,hi]=scale[kinds[skill]],side=tanh((x[j]-x[1-j])/(46*u));
    let grown=q.grown;
    // While the other's whistle is working, a trailing runner stops pretending.
    grown*=1-clamp(rival.wings*1.4)*clamp(lead*-2.4)*(q.calls[j].power?0:1);
    const winged=q.calls[j].wings*(kinds[skill]==='horse'?.23:0);
    const s=(lead>0?mix(even,hi,lead):mix(even,lo,-lead))*(1-winged)*tall*(1+.05*q.calls[j].burst)*(1-.05*q.calls[j].hold);
    const X=x[j]+(14+side*mix(86,40,abs(T)))*u,Y=base+3*u-q.lift[j]*.8;
    show[j]={x:X,y:base,wide:mix(40,46,(1+lead)/2)*s/2,size:s*grown};
    if(q.leave!=null){
      show[j]={...show[j],X,Y,s:s*u};
      continue;
    }
    if(q.final){
      const win=j===q.leader,home=j===n&&q.m[n?'b':'a']===0;
      // The winner has nothing to pretend. A beaten hen of yours still dreams.
      const big=win?mix(1.1,min(2.35*tall,(base-6*u)/(.66*sprites[j].height)),q.glory):.8;
      own(g,sprites[j],X+(win?22*u*q.glory:0),base+5*u,big);
      if(!win&&home&&q.away>=1)animal(g,q,j,q.course.heats[2],X-64*u,base+3*u,.62,smooth(1,1.6,q.rest));
      show[j].wide=win?70:18;
      continue;
    }
    if(grown<.8)own(g,sprites[j],X,Y,mix(1.12,.3,smooth(.1,.8,grown))*tall);
    if(grown>.03)animal(g,q,j,skill,X,Y,s,grown);
  }
  q.thrown=show;
  if(q.leave){
    // They darken from ink on a sheet to the shadows of the two runners.
    const L=lineOf(q.v),spots=pair(L,0,shown(q,0));
    g.globalAlpha=q.leave;
    for(const j of [0,1]){const to=flight(q,spots[j===n?0:1],j);animal(g,q,j,q.dream,to.x,to.y,to.s/u,1)}
    g.globalAlpha=1;
  }
  return cv;
}
function tint(cv,color){
  const g=cv.getContext('2d');
  g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,cv.width,cv.height);
  g.globalCompositeOperation='source-over';
  return cv;
}
// Grass, kerbs and barley pass with the wall.
const strips=new Map();
function strip(key,w,h,draw){
  if(!strips.has(key)){
    if(strips.size>8)strips.clear();
    const c=blank(w,h);draw(c.getContext('2d'),w,h);strips.set(key,c);
  }
  return strips.get(key);
}
function repeat(g,im,shift,y,w){for(let x=-floor(mod(shift,im.width));x<w;x+=im.width)g.drawImage(im,x,y)}
const verge=(u,mood,tier)=>strip('verge'+u+mood+(tier===0||tier===2?tier:''),round(720*u),ceil(14*u),(g,w,h)=>{
  // Town tracks have a kerb instead of grass.
  if(tier===0||tier===2){
    const inks=B.lights[mood].earth.map(c=>'#'+c.toString(16).padStart(6,'0')),step=max(1,round(45*u));
    for(let x=0;x<w;x+=step){rect(g,inks[tier?5:4],x,h-7*u,step-1,5*u);rect(g,tier?inks[7]:'#ffcf5a',x,h-8*u,step-1,2*u);rect(g,inks[1],x,h-2*u,step,2*u);rect(g,inks[2],x+step-1,h-7*u,1,5*u)}
    return;
  }
  for(let x=0;x<w;x+=1.6){const n=(2+hash(round(x*10),1,6)*8*(.35+hash(floor(x/(26*u)),2,6)))*u;line(g,B.lights[mood].grass[floor(hash(round(x*10),3,6)*4)],x,h-1,x+(hash(round(x*10),4,6)-.4)*5*u,h-1-n)}
});
// Barley at the very front, too near to be sharp.
const barley=u=>strip('barley'+u,round(190*u),round(74*u),(g,w,h)=>{
  for(let i=0;i<26;i++){
    const far=hash(i,1,8)<.5,x=(18+hash(i,2,8)*140)*u,tall=(.45+.5*hash(i,3,8))*h,b=(hash(i,4,8)-.35)*34*u,c=far?'#4f2138':'#30142b',lit=far?'#8f4338':'#5e2839';
    for(let t=0;t<=1;t+=.02)rect(g,c,x+b*t*t,h-tall*t,far?1:2,2);
    for(let j=0;j<16*u;j++){const r=(far?2:3)*u*sin(PI*clamp(.18+j/(16*u)*.82));rect(g,j%4<2?c:lit,x+b+j*.3-r,h-tall-j,r*2+1,1);if(j%4===1)rect(g,'#e2894a',x+b+j*.3-r,h-tall-j,1,1)}
  }
});
const hens=[{color:3,sex:'H',comb:0},{color:1,sex:'R',comb:2,tail:1},{color:2,sex:'H',comb:1},{color:0,sex:'H',comb:1}].map((b,i)=>({id:-10-i,owner:-1,breed:0,tail:0,...b}));
// Everyone who came to watch. They sit still, or hop when something happens.
const crowds=C.studio.shelf('barn',240,(...args)=>B.draw(args));
const faces=Array.from({length:12},(_,i)=>({id:-40-i,owner:i%8,breed:0,scarf:(i*3+1)%8,sex:i%2?'H':'R',tail:i%3,comb:i%3,color:[0,3,2,1,3,0,1,2][i%8]})),gaze=i=>-.95+((i*5)%7-3)*.13;
const seated=(size,v)=>max(16,round(140*size*v.stand/2)*2);
function fan(look,glad,step,n,mood,slot){
  const b=faces[look],args=['racer',b,glad?'hop':'idle',step*2,n,mood,gaze(look)];
  return slot===undefined?crowds.soon(args.slice(2).join('/')+'/'+look,()=>args):crowds.get(args.slice(2).join('/')+'/'+look,()=>args,slot,true);
}
function stands(g,q){
  const {v,tier,mood,world,breeze:time,hype}=q,{u,w,base,stand:s}=v,held=v.name||C.ui?.prefs?.calm,long=V.long(s),shift=mod(world*WALL,long),first=q.start&&world*WALL<long;
  let seats=V.seats[clampTier(tier)];
  if(first){
    // Nobody can be seen through a sheet. In the yard two look out between them.
    const L=q.start.line;
    g.save();g.beginPath();g.rect(0,0,w,base);for(const x of L.xs)g.rect(x-L.wide/2-shift,L.y,L.wide,L.low-L.y);g.clip('evenodd');
    if(tier===3)seats=[...seats.map(p=>p.x*s>w?p:{...p,late:1}),...L.gap>=30*s?[0,1].map(i=>({x:(L.xs[i]+L.xs[i+1])/2/s,foot:60,size:.6,rail:31,look:2+i*5,once:1})):[]];
  }
  for(const [i,p] of seats.entries())for(let x=p.x*s-shift,lap=0;x<w+40*u;x+=long,lap++){
    if(x<-40*u||lap&&p.once||!lap&&p.late)continue;
    const n=seated(p.size,v),glad=hash(i,p.foot,floor(time/700+i*.37))<hype,step=held?0:mod(floor(time/(glad?150:420))+i*3,4),foot=base-p.foot*s;
    if(foot<0)continue;
    const im=fan(p.look,glad,step,n,mood,'seat'+p.look+n);
    if(!im)continue;
    const rows=round(n*B.pivot-p.rail*s);
    g.drawImage(im,0,0,n,rows,round(x-n/2),round(foot-n*B.pivot),n,rows);
  }
  if(first)g.restore();
}
function ground(g,q){
  const {v:{u,w,base,low},world,mood,tier}=q,im=take(...earths(q.v,mood,tier).args),long=B.earthLong(u);
  for(let j=0;j<low;j++){const near=B.speedAt(j,u);g.drawImage(im,round(mod(world*near,round(long*near))),j,w,1,0,base+j,w,1)}
}
// The track is one picture for a league, a size and an hour. While a new one is
// on its way, the last one made for the league stands in, at its own size.
function venue(q){
  const {v,tier,mood}=q,want=tracks(v,tier,mood),known=stock.get(want.key);
  if(known||!C.studio.staffed()||C.studio.strict?.())return take(...want.args);
  C.studio.order('barn:'+want.key,'barn',()=>want.args,image=>{
    if(image){
      if(!stock.has(want.key))put(want.key,image);
      else if(stock.get(want.key)!==image)image.close?.();
    }
  },'large');
  // Counted as in use, or a full shelf could let go of it before it is drawn.
  for(const [key,image] of stock)if(key.startsWith('track/'+tier+'/')&&key.endsWith('/'+mood))return put(key,image);
  v.late=want.key;
  return null;
}
// Both halves of the start line, or nothing until they have been made.
function startLine(q){
  const want=[0,1].map(red=>starts(q.v,q.tier,q.mood,red)),here=want.every(({key})=>stock.has(key));
  if(!here&&C.studio.staffed()&&!C.studio.strict?.()){
    for(const {key,args} of want)if(!stock.has(key))C.studio.order('barn:'+key,'barn',()=>args,image=>{if(image&&!stock.has(key))put(key,image)},'large');
    return null;
  }
  const [whole,red]=want.map(({args})=>take(...args));
  return {whole,red,line:lineOf(q.v)};
}
function wall(g,q,im){
  const {v:{w,base,stand:s},world}=q,long=V.long(s),tall=round(V.tall*s),plain=im.width===long;
  g.imageSmoothingEnabled=!plain;
  // The first length of a race is the one with the sheets over its start line.
  const first=q.start&&world*WALL<long;
  for(let x=-floor(mod(world*WALL,long)),lap=0;x<w;x+=long,lap++)
    if(first&&!lap)g.drawImage(q.start.whole,x,base-q.start.whole.height);
    else if(plain)g.drawImage(im,x,base-im.height);else g.drawImage(im,x,base-tall,long,tall);
  g.imageSmoothingEnabled=false;
}
// Their shadows run from their feet along the ground and up the wall.
function fallen(g,q){
  const {v:{u,base},x,y,thrown,lift}=q,tone=B.lights[q.mood];
  g.save();g.globalCompositeOperation='multiply';g.globalAlpha=tone.depth*.84;g.fillStyle=tone.shadow;g.beginPath();
  const lay=(X,Y,to,r,feet=15*u)=>{g.moveTo(X-feet,base+Y);g.lineTo(to-r,base);g.lineTo(to+r,base);g.lineTo(X+feet,base+Y);g.quadraticCurveTo(X,base+Y+9*u,X-feet,base+Y)};
  for(const j of [0,1])lay(x[j],y[j]-lift[j]*.12,thrown[j].x,max(16,thrown[j].wide)*u);
  for(const p of q.pals||[])lay(p.x,p.y,p.x+8*u,18*u,9*u);
  g.fill('nonzero');
  // The others only darken the ground under them, so the two that count stand out.
  if(!q.final){
    g.beginPath();
    for(let j=2;j<8;j++){const r=size(q,j)*(.2-.05*min(1,lift[j]/(30*u))),X=x[j]+r*.35,Y=base+y[j]+2*u;g.moveTo(X+r,Y);g.ellipse(X,Y,r,r*.24,0,0,2*PI)}
    g.fill();
  }
  g.restore();
}
// A chalk line across both lanes, slanted the way the runners are.
function chalk(g,q,X,checks){
  const {v:{u,base}}=q,a=6,b=160;
  for(let j=round(a*u);j<b*u;j++){
    const y=j/u,x=X+slant(q.v,y),r=(checks?16:7)*u*(.6+.4*y/108);
    if(!checks)rect(g,'#fff6dc',x,base+j,r,1);
    else for(let i=0;i<4;i++)rect(g,(i+floor((y-a)/5))%2?'#fff6dc':'#3a1a2c',x+i*r/2,base+j,ceil(r/2),1);
  }
}
function post(g,q,X,Y,tall){
  const {u,base}=q.v;
  for(let i=0;i<tall*u;i++)rect(g,floor(i/(9*u))%2?'#fff3d4':'#d8412f',X,base+Y*u-i,5*u,1);
  for(let i=0;i<tall*u;i+=1)rect(g,'#ffffff',X,base+Y*u-i,1,1);
  rect(g,'#5b2430',X+5*u,base+(Y-tall)*u,1,tall*u);
  const wave=sin(q.time/120+Y);
  for(let i=0;i<24*u;i++)rect(g,'#ffc83c',X-i,base+(Y-tall)*u+2+wave*sin(i/(6*u))*2*u+i*.2,1,(15-.55*i/u)*u);
}
// The ribbon is across the line until somebody goes through it.
const ends=[[4,64],[158,92]];
function ribbon(g,q,X){
  const {v:{u,base},now,time}=q,over=q.stage==='heat'&&q.pct>.7?firstOver(q):2,torn=now>=over?.15+(now-over)/(1-finish)*2.2:0;
  const [a,b]=ends.map(([y,tall])=>[X+slant(q.v,y),(y-tall+12)*u]);
  for(const e of torn?[0,1]:[0]){
    const from=e?b:a,to=e?a:b,part=torn?.5:1;
    for(let i=0,n=ceil(abs(b[0]-a[0])/(2.5*u));i<=n;i++){
      const t=i/n*part,fly=torn*(i/n),x=mix(from[0],to[0],t)-fly*70*u,y=mix(from[1],to[1],t)+sin(PI*t)*(torn?0:7*u)+sin(time/45+i/n*18)*fly*10*u+fly*fly*26*u;
      rect(g,'#d8412f',x,base+y,4*u,7*u);rect(g,'#ff8a5e',x,base+y,4*u,2*u);
    }
  }
}
// ---- Straw, dust, water and light.
function kick(g,q,j,power){
  const {v:{base},x,y,skill,time,world}=q,u=q.v.u*size(q,j)/215,L=C.openingLight,X=x[j],Y=base+y[j],tone=B.lights[q.mood],wet=tone.wet,n=round(5+3*power);
  if(!wet)for(let i=n;i>=0;i--){
    const t=mod(world/(150*u)+i/n+j*.3,1),r=hash(i,j,floor(world/(150*u)+i/n+j*.3));
    L.dust(g,tone.dust,X-(24+t*(90+40*power))*u,Y+(1-(4+r*20)*t*power-4*t)*u,(25+t*46+r*13)*u*(.62+.42*power),.08+t*.9,i);
  }
  for(let i=0;i<(wet?34:12);i++){
    const t=mod(world/(118*u)+i*.217+j*.4,1),r=hash(i,j,11),d=(14+t*74*(.6+r))*u*sqrt(power),h=((26+30*r)*4*t*(1-t))*u*(wet?1.15:.8);
    if(wet){const r=(i%5?1.6:3)*u;rect(g,tone.shadow,X-d,Y-h+1,r+1,r);rect(g,i%4?tone.splash[i%3]:'#b98a68',X-d,Y-h,r,r)}
    else line(g,i%3?'#ffe08a':'#b8703a',X-d,Y-h,X-d-4*u,Y-h+(r-.4)*4*u);
  }
  if(wet)for(let i=0;i<3;i++){const t=mod(world/(150*u)+i/3+j*.3,1),r=(5+t*20)*u;rect(g,tone.splash[1],X-(20+t*130)*u-r,Y+3*u,r*2,1);rect(g,tone.shadow,X-(20+t*130)*u-r*.7,Y+3*u+1,r*1.4,1)}
  // Forage leaves scratched grain behind it, and Flair leaves glitter.
  if(skill===1)for(let i=0;i<9;i++){const t=mod(world/(170*u)+i/9,1);rect(g,i%2?'#ffd23f':'#fff0a0',X-(t*120-10)*u,Y+(4-16*sin(PI*t)*hash(i,2,j))*u,2*u,2*u)}
  if(skill===2)for(let i=0;i<14;i++){
    const t=mod(time/720+i*.271,1),X2=X-(10+t*120+hash(i,1,j)*18)*u,Y2=Y-(30+hash(i,2,j)*96-24*t)*u,r=round((1-t)*4*u);
    if(r>0){rect(g,i%2?'#fff6cf':'#ffd75e',X2-r,Y2,r*2+1,1);rect(g,i%2?'#fff6cf':'#ffd75e',X2,Y2-r,1,r*2+1)}
  }
}
const heart=(q,j)=>[q.x[j]+4*q.v.u,q.v.base+q.y[j]-q.lift[j]-.224*size(q,j)];
function burst(g,q,j){
  const c=q.calls[j],{u,w}=q.v,L=C.openingLight,[x,y]=heart(q,j);
  if(c.burst<=0)return;
  const age=1-c.burst/c.power,seed=q.heat*7+j;
  L.rays(g,x-18*u,y,(300+160*age)*u,q.time/5200,0xffe08a,.62*c.burst,22,.06);
  L.glow(g,x-10*u,y,(120+90*age)*u,0xffd070,.75*min(1,c.burst));
  for(let i=0;i<30;i++){
    const Y=(q.v.base+(hash(i,1,seed)*140-6)*u),t=mod(hash(i,2,seed)+q.time/260,1);
    line(g,i%2?'#fff0b8':'#ffc65e',x-(t*w*.8),Y,x-(t*w*.8)-(30+90*hash(i,3,seed))*u*min(1,c.burst*1.4),Y,i%5?1:max(1,round(u)));
  }
  for(let i=0;i<12;i++){
    const t=age*(1+.4*hash(i,4,seed)),a=PI*(.62+.8*hash(i,5,seed));
    L.feather(g,x+cos(a)*t*170*u-t*110*u,y-sin(a)*t*90*u+t*t*70*u,round((4+4*hash(i,6,seed))*u),q.time/160+i,'#fff0c0','#f09a30');
  }
}
const number=ink=>parseInt(ink.slice(1),16);
// Every breed leaves its own steps behind, and its own power fills the air.
// Both are the ones on show in the Farm book, seen from the side.
function breed(g,q,j,draw){
  const b=q.birds[j],scale=size(q,j)/BOOK;
  if(!b.breed)return;
  g.save();g.translate(round(q.x[j]),round(q.v.base+q.y[j]));g.scale(scale,scale);
  draw(b,{x:0,y:0,yaw:PI/2,lane:j,progress:q.poses[j].progress,lift:q.lift[j]/scale,
    distance:q.poses[j].progress*RUN*q.v.u/scale,interval:C.yardFX.stepLength});
  g.restore();
}
const steps=(g,q,j,fade)=>breed(g,q,j,(b,p)=>C.yardFX.racing(g,b,p,-1,q.on[j],fade));
function power(g,q,j){
  const inks=C.raceInk(q.birds[j]),{u}=q.v,L=C.openingLight,a=C.raceFX.energy(C.raceFX.progress(q.pct)),[x,y]=heart(q,j);
  if(!inks)return;
  L.glow(g,x-26*u,y,130*u,number(inks[4]),.7*a);
  breed(g,q,j,(b,p)=>C.raceFX.draw(g,b,p,-1,q.pct));
}
// ---- The middle of each heat: something to leap, to peck at, to pose for.
function station(g,q,front){
  const {v:{u,base,w},heat,poses,near:n,skill,pct}=q,key=C.beatKeys[q.m.course][heat],at=j=>q.x[j]+(.5-poses[j].progress)*RUN*u;
  if(q.final||q.intro)return;
  const prop=(p,X,Y)=>{
    const z=zoom(u,p),im=take(...propAt(u,q.mood,p).args);
    g.drawImage(im,round(X-48*z),round(base+Y*u-70*z));
  };
  if(front===undefined){
    // The heat's own display stands against the wall, large enough to read.
    const X=(at(0)+at(1))/2+40*u+(q.P-.5)*RUN*u*(1-.62);
    if(X>-150*u&&X<w+150*u)prop(display(key),X,26);
    return;
  }
  const j=front,Y=q.y[j]/u,X=j>1?q.mid+slant(q.v,Y):at(j);
  if(X<-90*u||X>w+90*u||pct>=1)return;
  if(skill===0)prop(hurdle(key),X,Y+7);
  else if(skill===1)for(let i=0;i<(j>1?16:34);i++){
    const d=(i*7+hash(i,j,2)*8-110)*u,gone=X+d<q.x[j]+26*u;
    if(!gone)rect(g,'#5e3141',X+d,base+(Y-4+hash(i,j,3)*16)*u+1,4*u,2*u);
    if(!gone)rect(g,i%3?'#ffd23f':'#fff0a0',X+d,base+(Y-4+hash(i,j,3)*16)*u-1,3*u,3*u);
  }
}
function flash(g,q){
  if(q.skill!==2||q.stage!=='heat'||q.pct<=0||q.pct>=1)return;
  // Bulbs pop along the rail as they strike their pose.
  const near=min(...q.poses.map(p=>abs(p.progress-.5)));
  if(near>.12)return;
  const {u,w,base}=q.v,L=C.openingLight;
  for(let i=0;i<5;i++){const t=mod(q.time/210+i*.23,1);if(t<.35)L.glow(g,w*(.1+.2*i),base+(120+8*i%20)*u,(60+90*t)*u,0xfff6dc,(1-t/.35)*.9*(1-near/.12))}
}
// Everyone they ran with comes in to mob the winner.
function flock(q){
  const {v:{u,w},x,leader,time,reaction}=q;
  if(!q.final)return [];
  const X=x[leader],small=w<480*u*1.05?.66:1;
  return [[-168,56,.3,0],[-106,78,.22,0],[112,74,.28,-1.9],[178,52,.36,-1.9],[-74,130,.34,0],[84,138,.42,-1.9]].map(([dx,y,late,turn],i)=>{
    const come=smooth(late-.2,late+.16,reaction),to=X+dx*u*small,wait=come<1;
    return {i,x:mix(x[i+2],to,come),y:mix(rows[i],y,come)*u,turn:wait?to<x[i+2]?-1.9:0:turn,
      pose:wait?['dash',mod(floor(time/52)+i*2,8)]:['hop',mod(floor(time/84)+i*3,8)]};
  });
}
function straw(g,q,X,Y,power,seed){
  const {u}=q.v,L=C.openingLight;
  for(let i=0;i<54;i++){
    const t=mod(q.time/1900+hash(i,1,seed),1),x=X+(hash(i,2,seed)-.5)*420*u+sin(q.time/300+i)*8*u,y=Y-(200-280*t)*u-hash(i,3,seed)*50*u,a=q.time/140+i;
    g.globalAlpha=power*min(1,(1-t)*4);line(g,i%3?'#ffd76a':'#fff0b0',x,y,x+cos(a)*5*u,y+sin(a)*4*u);
  }
  g.globalAlpha=power;
  for(let i=0;i<12;i++){const t=mod(q.time/2600+hash(i,4,seed),1);L.feather(g,X+(hash(i,5,seed)-.5)*380*u+sin(q.time/420+i)*18*u,Y-(210-250*t)*u,round((5+4*hash(i,6,seed))*u),q.time/300+i,i%3?'#ffe9a8':'#fffaf0',i%3?'#e8912c':'#d3b3a7')}
  g.globalAlpha=1;
}
function air(g,q){
  const {v:{u,w,h,base,stand},tier,mood,breeze:time,world}=q,L=C.openingLight,tone=B.lights[mood];
  for(let i=0;i<(tone.wet?0:44);i++){
    const x=mod(hash(i,1,31)*w*1.2-world*(.3+.5*hash(i,2,31))+time*.006*u,w*1.1),y=hash(i,3,31)*h*.75+sin(time/900+i)*6*u;
    if(tone.dark&&i%3===0){const a=.5+.5*sin(time/260+i*2);L.glow(g,x,y,9*u,0xffd65a,a*.7);rect(g,tone.mote[1],x,y,2,2)}
    else rect(g,i%3?tone.mote[0]:tone.mote[1],x,y,hash(i,4,31)>.75?2:1,1);
  }
  // The Crown's own lights lean in over the track once the sun is low.
  if(tier===0&&B.scenes[mood].windows>.5){
    const long=V.long(stand);
    for(const at of [116,426,736,1046])for(let x=at*stand-mod(world*WALL,long);x<w+260*u;x+=long){
      if(x<-260*u)continue;
      const y=base-268*stand,to=mix(x,w*.5,.45);
      L.shaft(g,x,y,to,h-24*u,130*u,0xfff0cc,tone.dark?.36:.2);L.glow(g,x,y,58*u,0xfff0cc,.85);
    }
  }
  if(tone.wet){
    // Near drops fall longer and faster than far ones, and ring where they land.
    for(const [n,long,speed,ink,a] of [[70,9,520,tone.drop,.42],[46,17,360,tone.drop,.7]]){
      g.globalAlpha=a;
      for(let i=0;i<n;i++){
        const life=time/speed+hash(i,1,n),f=mod(life,1),turn=floor(life),land=base+(8+hash(i,turn,n+1)*132)*u,x=mod(hash(i,turn,n+2)*w*1.3-world*.5-f*52*u,w*1.1),y=mix(-20*u,land,f);
        line(g,ink,x,y-long*u,x-long*.28*u,y,long>12&&u>1?2:1);
        if(f>.93||f<.08){const r=(f>.5?2:5)*u;rect(g,tone.splash[1],x-r,land+2*u,r*2,1)}
      }
    }
    g.globalAlpha=1;
  }
  L.glow(g,w*.17,-30*u,420*u,tone.glow,tone.shine);
}
// Behind the runners: the sky, the far fields, and whatever they are racing past.
function behind(g,q,cast){
  const {v,mood,world}=q,{u,w,base}=v,tone=B.lights[mood],im=venue(q);
  q.start=q.card&&im?startLine(q):null;
  g.drawImage(take(...skies(v,mood).args),0,0);
  repeat(g,take(...fars(v,mood).args),world*.1+q.breeze*.0012*u,0,w);
  if(!im)return;
  // A shadow is only a hint on the open air, and solid on what stands there.
  tint(cast,tone.shadow);
  g.globalCompositeOperation='multiply';g.globalAlpha=tone.depth*.26;g.drawImage(cast,0,0);
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  wall(g,q,im);
  if(q.start&&world*WALL<w)sheets(g,q,floor(world*WALL));
  stands(g,q);
  const c=cast.getContext('2d');
  c.globalCompositeOperation='destination-in';
  // One stroke, since each one would clear whatever lies outside it.
  const mask=sheet('mask',w,base),k=mask.getContext('2d');
  k.imageSmoothingEnabled=false;k.clearRect(0,0,w,base);wall(k,q,im);
  c.drawImage(mask,0,0);c.globalCompositeOperation='source-over';
  g.globalCompositeOperation='multiply';g.globalAlpha=tone.depth;g.drawImage(cast,0,0);
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  return mask;
}
// Wet ground throws the lights and the colours above it back up.
function shine(g,q,mask){
  const {v:{u,w,base,low},mood}=q,tone=B.lights[mood];
  if(!tone.wet||!mask)return;
  const deep=min(low,round(150*u));
  g.save();g.beginPath();g.rect(0,base,w,deep);g.clip();
  g.globalCompositeOperation='screen';g.globalAlpha=tone.dark?.34:.24;
  g.translate(0,base*2);g.scale(1,-1);g.drawImage(mask,0,0);g.restore();
}

function render(g,q){
  const {v:{u,w,h,base},birds,near:n,far:f,mood,stage,pct,time,m}=q,L=C.openingLight,tone=B.lights[mood],heatOn=stage==='heat';
  q.rest=q.final?q.reaction+max(0,time-q.since)/1000:0;
  q.lift=[...q.poses.map((p,j)=>p.lift/15*30*u+q.calls[j].burst*8*u),...q.hops.map(n=>n/15*30*u)];
  const kept=k=>'barn'+(q.v.name||'')+k,sprites=[0,1].map(j=>sprite(birds[j],pose(q,j),size(q,j),mood,kept(j+'/'+birds[j].id),0,q.scarf[j],q.v.plan));
  // The dream belongs to this heat, then to the next.
  const next=q.reaction>.66&&q.heat<2&&heatOn&&pct>=1;
  q.dream=q.course.heats[q.heat+Number(next)];
  q.grown=q.v.gate?1:q.intro?smooth(.2,.85,q.reaction):q.final?0:pct<1?1:next?smooth(.7,.98,q.reaction):smooth(.52,.26,q.reaction);
  const calling=max(...q.calls.map(c=>max(c.burst,c.wings*.8)));
  q.hype=q.final?1:clamp(max(calling,pct>=1?1-.5*q.reaction:0,q.cheer?.7:heatOn?.18+.5*smooth(.72,1,pct):.12)-.9*max(...q.calls.map(c=>c.hold)));
  q.pals=flock(q);
  // The wall, then every shadow on it at once.
  g.imageSmoothingEnabled=false;g.globalAlpha=1;g.globalCompositeOperation='source-over';
  const mask=behind(g,q,shadows(q,sprites));
  for(const j of [0,1])if(q.on[j]){
    // Its shadow burns at the edges in the breed's own colour.
    const c=number(C.raceInk(birds[j])?.[5]??'#ffffff'),a=C.raceFX.energy(C.raceFX.progress(pct)),t=q.thrown[j];
    L.glow(g,t.x,base-90*u*t.size,150*u*max(1,t.size),c,.6*a);
  }
  if(calling>.02)L.glow(g,q.x[q.calls[0].wings>q.calls[1].wings?0:1],base-110*u,300*u,0xffcf70,.34*calling);
  if(q.final)L.glow(g,q.x[q.leader],base-120*u,340*u,0xffcf70,.34*q.glory);
  ground(g,q);
  shine(g,q,mask);
  // Lines come up out of the ground ahead and go by with it.
  const start=q.place(n)+34*u,{cross}=q;
  const lines=[];
  if(!q.final){lines.push([start-q.P*RUN*u-q.coast*COAST*u,0]);if(q.heat<2&&heatOn&&pct>=1)lines.push([start+COAST*u*(1-q.coast),0])}
  const finish=cross+(1-q.P)*RUN*u-q.coast*COAST*u,seen=!q.intro&&finish>-260*u&&finish<w+180*u;
  for(const [x,c] of lines)if(x>-260*u&&x<w+180*u)chalk(g,q,x,c);
  if(seen)chalk(g,q,finish,1);
  fallen(g,q);
  repeat(g,verge(u,mood,q.tier),q.world*WALL,base-9*u,w);
  if(mood.startsWith('dawn')||tone.wet){g.globalAlpha=tone.wet?.3:.6;repeat(g,take(...hazes(q.v).args),q.world*.6+q.breeze*.01*u,round(base-76*u),w);g.globalAlpha=1}
  station(g,q);
  if(seen)post(g,q,finish+slant(q.v,ends[0][0]),...ends[0]);
  const stand=(j)=>{
    // On the start line a runner may still be on its way from the workers.
    if(!sprites[j])return;
    const im=sprites[j],k=im.width,running=heatOn&&pct>0&&(pct<1||q.reaction<.5);
    if(running)kick(g,q,j,(pct>=1?1-2*q.reaction:.72+.9*q.calls[j].burst+.3*q.calls[j].wings)*(q.skill===0?1:.74));
    if(heatOn&&pct>0)steps(g,q,j,max(0,1-4*q.reaction));
    if(q.on[j])power(g,q,j);
    burst(g,q,j);
    station(g,q,j);
    g.drawImage(im,round(q.x[j]-k/2),round(base+q.y[j]-q.lift[j]-k*B.pivot));
  };
  // One of the other six. It is left out until its picture has been made.
  const other=i=>{
    const im=extra(q,i,stance(q,i)),j=i+2,k=im?.width;
    if(!im)return;
    if(heatOn&&pct>0&&(pct<1||q.reaction<.4))kick(g,q,j,(pct>=1?1-2.4*q.reaction:.6)*(q.skill===0?1:.74));
    station(g,q,j);
    g.drawImage(im,round(q.x[j]-k/2),round(base+q.y[j]-q.lift[j]-k*B.pivot));
  };
  const pal=p=>{const im=p.i==null?sprite(p.bird,p.pose,p.n,mood,kept('pal'+p.bird.id),p.turn,p.scarf,true):extra(q,p.i,p.pose,p.turn);if(im)g.drawImage(im,round(p.x-im.width/2),round(base+p.y-im.width*B.pivot))};
  if(q.final){
    stand(1-q.leader);
    for(const p of q.pals)if(p.y<q.y[q.leader])pal(p);
    stand(q.leader);
    for(const p of q.pals)if(p.y>=q.y[q.leader])pal(p);
    if(q.away>=1&&q.leader!==n)friend(g,q,pal);
    straw(g,q,q.x[q.leader],base+30*u,q.glory,5);
  }else{
    for(let i=0;i<4;i++)other(i);
    stand(f);stand(n);
    other(4);other(5);
  }
  if(seen){ribbon(g,q,finish);post(g,q,finish+slant(q.v,ends[1][0]),...ends[1])}
  if(heatOn&&pct>=1)straw(g,q,q.x[q.leader],base+30*u,smooth(0,.08,q.reaction)*smooth(1,.7,q.reaction),q.heat);
  flash(g,q);
  air(g,q);
  // Barley grows beside the grassy tracks, not on the street or in the stadium.
  if(q.tier%2&&!q.final&&!q.intro)for(let i=0,b=barley(u);i<2;i++){const x=round(mod(i*760*u-q.world*1.7,1520*u)-200*u);if(x<w)g.drawImage(b,x,h-b.height+6*u)}
  g.drawImage(take('edge',w,h,.42),0,0);
  // The whole yard holds its breath before a whistle.
  const held=max(...q.calls.map(c=>c.hold));
  if(held>0)L.veil(g,'#1c0a22',.44*held,w,h);
  const pop=max(...q.calls.map(c=>c.burst>0?c.power*clamp(1-(1-c.burst/c.power)*4.4):0));
  if(pop>0)L.veil(g,'#fff3cc',.5*pop,w,h);
  if(heatOn&&pct>=1&&close(m,q.heat)&&q.reaction<.12)L.veil(g,'#fffaf0',.5*(1-q.reaction/.12),w,h);
}
// A beaten bird is not left on its own.
function friend(g,q,pal){
  const b=q.birds[1-q.leader],{u}=q.v,j=1-q.leader,come=smooth(1,1.5,q.rest);
  pal({x:q.x[j]+mix(120,-40,come)*u,y:q.y[j]+30*u,n:round(118*u/2)*2,turn:come<1?-1.9:.2,bird:{...hens[(2+(b.color||0))%4],id:-30,owner:b.owner??-1},scarf:q.scarf[j],pose:come<1?['dash',mod(floor(q.time/60),8)]:['idle',mod(floor(q.time/170),8)]});
}
// `tags` is a name and a colour for each of the two birds the race is about, to
// find them by among the eight.
function markup(cup=false,tags){
  const id=cup?'cup-runner':'runner';
  return '<div class="raceWorld barnWorld" aria-hidden="true"><canvas class="trackAction"></canvas>'+[0,1].map(j=>'<i id="'+id+j+'"'+
    (tags?' style="--team:'+tags[j].hex+'"><b class="runnerTag">'+C.ui.esc(tags[j].name)+'</b>':' hidden>')+'</i>').join('')+'</div>';
}
function paint(el,m,birds,tier,day,heat,leader,pct,reaction,time,stage,orders,since=time){
  const canvas=el?.querySelector('.trackAction');
  if(!canvas)return [];
  const v=view(el);
  fit(canvas,v);
  const g=canvas.getContext('2d',{alpha:false});
  const q=state(v,m,birds,tier,day,heat,leader,pct,reaction,time,stage,orders);
  settle(q);
  if(v.plan&&hung)hung.time=time;
  q.since=since;
  q.on=birds.map((b,j)=>stage==='heat'&&C.raceFX.inWindow(pct)&&!!C.raceFX.active(m,b,j,heat));
  const now=q.on.map((on,j)=>on?birds[j].breed:0).join('/');
  if(canvas.dataset.signatures!==now)canvas.dataset.signatures=now;
  if(g)render(g,q);
  if(!canvas.dataset.ready)canvas.dataset.ready='1';
  // A runner fills about half the height of its own picture.
  return q.poses.map((p,j)=>{
    const x=q.x[j],y=v.base+q.y[j],tag=el.children[1+j];
    if(tag){
      tag.style.left=x/v.w*100+'%';tag.style.top=y/v.h*100+'%';
      // Its name hangs over its head, and the far one a little higher.
      if(!tag.hidden){tag.style.setProperty('--up',round(((size(q,j)*.6+(j===q.near?0:9*v.u))+(q.lift?.[j]||0))*v.k/v.ratio)+'px');tag.classList.toggle('home',q.final)}
    }
    return {...p,x,y,tall:size(q,j)*.5*v.k/v.ratio};
  });
}
// Show a plan over the start line. `card` has the skill, both scores and the odds
// of each heat, and which one is `lit`. Returns where everything hangs, in the
// page's own pixels, so the words can be put on it.
function hang(el,m,card,{roof=0,cap=0}={},time=0){
  const key=cardKey(m),v=view(el),r=v.k/v.ratio;
  eaves={key:v.w+'x'+v.h,roof,cap};
  if(hung?.key!==key)hung={key,card,from:null,at:0,time};
  else if(JSON.stringify(hung.card)!==JSON.stringify(card))hung={key,card,from:hung.card,at:max(1,time),time};
  const L=lineOf(v),q={x:v.w*(v.w<480*v.u*1.05?.47:.445),half:TIE*v.u/2};
  return {upright:L.upright,wide:L.wide*r,top:L.y*r,tall:(L.low-L.y)*r,cap:(L.cap-L.y)*r,hem:(L.hem-L.y)*r,deep:L.deep*r,xs:L.xs.map(x=>(x-L.wide/2)*r),
    runners:[[q.x-q.half,near],[q.x+q.half,far]].map(([x,p])=>({x:x*r,y:(v.base+p.y*v.u)*r})),unit:v.u*r};
}
// One heat as a picture, at the moment it is won.
let stills=0;
function still(m,birds,tier,day,heat,leader){
  const v={...measure(504,296),width:0,height:0,k:1,name:'still'+heat+m.id},c=blank(v.w=504,v.h=296),g=c.getContext('2d',{willReadFrequently:true});
  if(!g)return '';
  v.u=296/450;v.stand=round(v.u*200)/200;v.low=round(154*v.u);v.base=296-v.low;v.tall=1;
  const q=state(v,m,birds,tier,day,heat,leader,1,0,750,'heat');
  settle(q);q.since=0;q.on=[false,false];
  // The picture stands for the whole heat, so keep the wings on whoever called.
  q.calls.forEach((call,j)=>{const order=q.orders?.[j];if(order&&!order.carry)call.wings=call.power=1});
  const shoot=()=>{C.studio.exact(()=>render(g,q));return c.toDataURL()},src=shoot();
  let mark='';
  if(v.late){
    // A race that was never watched has no track yet. Fill it in when it comes.
    const id='s'+(++stills),key=v.late;mark='" data-late="'+id;
    C.studio.order('barn:'+key,'barn',()=>tracks(v,q.tier,q.mood).args,image=>{
      if(image){
        if(!stock.has(key))put(key,image);
        else if(stock.get(key)!==image)image.close?.();
      }
      const el=document.querySelector('[data-late="'+id+'"]');if(el&&stock.has(key))el.src=shoot();
    },'large');
  }
  return '<img class="trackStill'+mark+'" data-prop="'+C.beatKeys[m.course][heat]+'" src="'+src+'" alt="">';
}
// Keep a picture breathing for as long as it is on the page.
const liveLoops=new WeakMap();
function live(el,draw){
  const prev=liveLoops.get(el);
  if(prev){prev();liveLoops.delete(el)}
  // The player may have left while the barn was being made.
  if(!el.isConnected)return;
  const from=performance.now();
  if(C.ui?.prefs?.calm)return C.studio.exact(()=>draw(0));
  let id=0,stopped=false;
  const stop=()=>{
    if(stopped)return;
    stopped=true;
    if(id){cancelAnimationFrame(id);id=0}
    document.removeEventListener?.('visibilitychange',onVis);
    if(liveLoops.get(el)===stop)liveLoops.delete(el);
  };
  const frame=now=>{
    id=0;
    if(stopped||!el.isConnected||C.ui?.prefs?.calm){stop();return}
    if(document.hidden)return;
    draw(max(0,now-from));
    if(stopped||!el.isConnected||C.ui?.prefs?.calm||liveLoops.get(el)!==stop){stop();return}
    if(!document.hidden)id=requestAnimationFrame(frame);
  };
  const onVis=()=>{
    if(stopped||!el.isConnected||C.ui?.prefs?.calm){stop();return}
    if(document.hidden){if(id){cancelAnimationFrame(id);id=0}}
    else if(!id)id=requestAnimationFrame(frame);
  };
  liveLoops.set(el,stop);
  document.addEventListener?.('visibilitychange',onVis);
  draw(0);
  if(stopped||!el.isConnected||C.ui?.prefs?.calm||liveLoops.get(el)!==stop){stop();return}
  if(!document.hidden)id=requestAnimationFrame(frame);
}
Object.assign(C.racing,{markup,paint,hang,upright:narrow,still,prepare,foresee,warm,live,close,scarves});
})();
