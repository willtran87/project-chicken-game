// Country sales were once run by candlelight: you were in for as long as your
// light burned. Every farm that wants the bird brings a lantern. The price
// climbs, each one goes out when it passes their limit, and the last one wins.
// Pictures and their clock only: ceremony.js keeps the words and the sound.
(() => {
'use strict';
const C=CTL,K=C.finale.kit,{clamp,mix,smooth,hash}=C.barnArt,L=C.openingLight;
const {stage,pic,at,put,stand,even,motes,flicker,likeness,tone}=K;
const {sin,cos,PI,abs,ceil,min,max,round}=Math;
const OPEN=1.15,STEP=5,DARK='#07040c';

// ---- When each lantern goes out. `lot.bids` is best first, as the engine
// leaves it, so the first is the winner and nobody else outlasts the price.
function score(lot){
  const last=lot.winner<0?lot.reserve:lot.price,prices=[];
  for(let p=lot.reserve;p<last;p+=STEP)prices.push(p);
  prices.push(last);
  const drops=lot.bids.map((b,i)=>i?b.max<last?prices.findIndex(p=>p>b.max):prices.length:-1);
  // Linger where somebody drops out, and keep a long climb from dragging.
  const waits=prices.map((_,i)=>i?drops.includes(i-1)?2:1:0),sum=waits.reduce((a,b)=>a+b,0);
  const beat=min(.34,5/max(1,sum));
  let t=OPEN;
  const times=waits.map(w=>t+=w*beat),top=times[times.length-1];
  // A tie burns on after the price stops, until the draw puts one out.
  const tied=drops.includes(prices.length),draw=top+.95;
  return {prices,times,outs:drops.map(i=>i<0?Infinity:i<prices.length?times[i]:draw),
    end:lot.winner<0?OPEN+1.5:tied?draw+1.15:lot.bids.length>1?top+1.2:top+1};
}

// ---- Where everyone stands. The camera looks across a ring of sawdust. On a
// phone held upright the ring is deeper and fewer farms fit around it.
const wide={f:500,y0:142,eye:1.62,cz:5.05,rx:3.05,rz:2.55,seats:[-.35,1.02,-.6,.55,1.53,1.27,-1.12,.33,-.86,.78]};
const tall={f:500,y0:214,eye:2.5,cz:5.5,rx:2.05,rz:2.5,seats:[-.72,.72,-1.2,1.2,-1.68,1.68]};
function camera({w,h,u,tall:up}){
  const t=up?tall:wide,slack=h-(up?820:450)*u,half=w/2/u;
  return {up,slack,half,seats:t.seats,cam:{cx:round(w/2),y0:round(t.y0*u+slack*.5),f:t.f*u,eye:t.eye,rz:t.rz,cz:t.cz,rx:min(t.rx,(half-18)*t.cz/t.f)}};
}
const spot=(c,x,y,z)=>({x:c.cx+c.f*x/z,y:c.y0+c.f*(c.eye-y)/z,k:c.f/z});
// Where on the sawdust a point on the screen is.
const floorAt=(c,x,y)=>{const z=c.f*c.eye/(y-c.y0);return {x:(x-c.cx)*z/c.f,z}};

// ---- Lit by a lantern on one side, or by nobody's.
const lit=(side,s,k=1)=>({shade:[.5*k,.27*k,.25*k],light:[1.24*k,.92*k,.62*k],
  rim:[{from:[side*.96,.28],color:0xffc862,width:max(1,round(3*s)),power:.9,inner:.45},{from:[side*.4,.92],color:0xff9238,width:max(1,round(2*s)),power:.5,inner:.3}]});
const unlit=(side,s)=>({shade:[.09,.07,.17],light:[.25,.21,.37],rim:[{from:[side*.95,-.3],color:0x8a7ac8,width:max(1,round(2*s)),power:.6,inner:.3}]});
const near=(side,s,k=1)=>({shade:[.46*k,.24*k,.24*k],light:[1.24*k,.96*k,.64*k],rim:[{from:[side*.97,.2],color:0xffc862,width:max(2,round(4*s)),power:.9*k,inner:.42}]});
const looking=s=>({shade:[.2,.14,.24],light:[.68,.52,.56],rim:[{from:[.95,-.1],color:0xffb858,width:max(2,round(3*s)),power:.85,inner:.4}]});
const gone=s=>({shade:[.13,.1,.24],light:[.44,.38,.6],rim:[{from:[.95,-.2],color:0xffa850,width:max(2,round(3*s)),power:.8,inner:.4}]});
const raised=s=>({shade:[.56,.36,.36],light:[1.2,.98,.74],rim:[{from:[-.9,.4],color:0xffc862,width:max(1,round(3*s)),power:.85,inner:.4},{from:[.9,.4],color:0xff9a3c,width:max(1,round(3*s)),power:.75,inner:.4}]});
const breath=[0,2,4,6],cheer=[1,2,4];
const idles=(src,yaw,n,look,more={})=>breath.map(frame=>pic('bird',src,{action:'idle',frame,yaw,...more},n,look));
const cheers=(src,yaw,n,look)=>cheer.map(frame=>pic('bird',src,{action:'emote',frame,yaw,expression:'happy'},n,look));
const single=(src,yaw,n,look,more={})=>[pic('bird',src,{action:'idle',frame:0,yaw,...more},n,look)];

// Who came. Each farm sends one of the birds it already had.
function company(s,lot,myId=0){
  const birds=o=>(o?.roster||[]).map(id=>s.birds[id]).filter(b=>b&&b.id!==lot.bird),pick=o=>{const all=birds(o);return all[(o.id>>1)%max(1,all.length)]};
  const mine=birds(s.owners[myId]),bidders=lot.bids.map((b,i)=>({...b,i,bird:b.owner!==myId?pick(s.owners[b.owner]):null}));
  const busy=new Set(lot.bids.map(b=>b.owner)),others=s.owners.filter(o=>o.id!==myId&&!busy.has(o.id));
  const crowd=Array.from({length:min(29,others.length)},(_,i)=>pick(others[i*7%others.length])).filter(Boolean);
  return {mine,crowd,rivals:bidders.filter(b=>b.owner!==myId&&b.bird),me:bidders.find(b=>b.owner===myId)};
}
function plan(v,s,lot,cue,cast,myId=0){
  const {w,h,u}=v,{up,slack,half,seats,cam}=camera(v),cx=cam.cx,b=s.birds[lot.bird],mine=lot.winner===myId,sold=lot.winner>=0,selling=lot.seller===myId;
  const p={cam,cue,mine,sold,selling,rivals:[],names:[]};
  // The bird is not wearing its buyer's scarf yet.
  const was={...likeness(b),owner:selling?myId:-1,scarf:selling?s.owners[myId]?.scarf:undefined},now=likeness(b);
  const X=x=>round(cx+(x<0?-min(-x,half-(up?70:85)):min(x,half-(up?66:100)))*u),Y=y=>round(y*u+slack);
  const me={x:X(up?-112:-268),y:Y(up?838:480),n:even((up?450:446)*u)},myLamp={x:me.x+round((up?186:158)*u),y:Y(up?728:440),k:round((up?176:160)*u)};
  const partner=cast.mine[0],second=cast.mine[1];

  // The ring, furthest first.
  const shadows=[],flames=[];
  p.rivals=cast.rivals.slice(0,seats.length).map((r,rank)=>{
    const a=seats[rank],side=a<0?1:-1,x=cam.rx*sin(a),z=cam.cz+cam.rz*cos(a),f=spot(cam,x,0,z),lx=x+side*.5,lz=z-.42,l=spot(cam,lx,0,lz),n=even(f.k*1.62),k=round(l.k*.56),src=likeness(r.bird);
    const turn=clamp(-x*.34,-1.02,1.02),S=u*(up?.8:1);
    shadows.push([f.x,f.y,n*.2,.5],[l.x,l.y,k*.3,.5]);
    flames.push({at:cue.outs[r.i],x:lx,y:.3,z:lz,p:up?.6:.8});
    return {i:r.i,owner:r.owner,side,z,n,k,x:f.x,y:f.y,lx:l.x,ly:l.y,out:cue.outs[r.i],
      calm:idles(src,turn,n,lit(side,S),{elevation:.1}),puff:single(src,side*.9,n,unlit(side,S),{elevation:.1,expression:'surprised'}),dark:single(src,turn,n,unlit(side,S),{elevation:.1}),
      on:pic('lantern',k,true),off:pic('lantern',k,false)};
  }).sort((a,b)=>b.z-a.z);
  const stood=spot(cam,0,0,cam.cz),m=stood.k/(99*u),bn=even(130*m*u),ln=even(194*m*u);
  shadows.push([stood.x,stood.y+4*u,74*m*u,.6]);
  p.bale={n:bn,x:stood.x-bn/2,y:stood.y+6*m*u-bn*.613,on:pic('saleBale',bn,.98),dim:pic('saleBale',bn,.44)};
  p.lot={n:ln,x:stood.x+u,y:stood.y-46*m*u,calm:idles(was,.22,ln,raised(u),{elevation:.1,...(selling?{}:{scarf:false})}),
    turn:[-.55,.7].map(yaw=>single(was,yaw,ln,raised(u),{elevation:.1,...(selling?{}:{scarf:false})})[0])};
  // Yours is the lantern in front, if you are bidding.
  const bid=cast.me,out=bid?cue.outs[bid.i]:0;
  if(bid)flames.push({at:out,...floorAt(cam,myLamp.x,myLamp.y),y:.45,p:up?.8:1.15});
  p.me=partner&&{...me,src:partner,out:bid?out:Infinity,calm:idles(likeness(partner),.98,me.n,bid?near(1,u):looking(u)),
    dark:bid?single(likeness(partner),.98,me.n,gone(u),{expression:'sad'}):[]};
  p.lamp=bid&&{...myLamp,out,on:pic('lantern',myLamp.k,true),off:pic('lantern',myLamp.k,false)};

  // One picture of the tent for each set of lanterns still burning.
  const reach=ceil((half/(cam.f/u/C.saleArt.BACK))/.72)+1,crowd=[];
  for(let i=-reach;i<=reach;i++){
    const bird=cast.crowd[(i+reach)%max(1,cast.crowd.length)];
    if(!bird)break;
    const x=i*.72+(hash(i+40,1,5)-.5)*.3,q=spot(cam,x,0,C.saleArt.BACK+.05+hash(i+40,2,5)*.3);
    crowd.push({src:likeness(bird),x:round(q.x),y:round(q.y+3*u),n:even((96+(i+30)%3*8)*q.k/57.5),yaw:clamp(-x*.16,-.8,.8),at:x});
  }
  const cuts=[...new Set(flames.map(f=>f.at).filter(Number.isFinite))].sort((a,b)=>a-b),view={...cam},rounded=l=>({x:+l.x.toFixed(2),y:l.y,z:+l.z.toFixed(2),p:l.p});
  const tent=(lights,ambient)=>pic('tent',w,h,view,lights.map(rounded),ambient,crowd,shadows.map(q=>q.map(n=>+n.toFixed(2))));
  p.tents=[-1,...cuts].map(t=>({at:t,art:tent(flames.filter(f=>f.at>t),flames.length?.05:.13)}));

  // ---- How it ended.
  const home=mine||!sold;
  p.home=home;
  p.close=home?{lamp:{x:cx,y:Y(up?712:440),k:round((up?176:190)*u)},cast:[]}:{lamp:{x:X(up?56:152),y:Y(up?548:360),k:round((up?104:112)*u)},cast:[]};
  const end=p.close,floor=floorAt(cam,end.lamp.x,end.lamp.y);
  end.lamp.on=pic('lantern',end.lamp.k,true);
  end.tent=tent([{...floor,y:.5,p:home?up?1.2:1.7:up?1.1:1.5}],.035);
  const add=(bird,src,x,y,size,yaw,look,glad,front)=>bird&&end.cast.push({x:X(x),y:Y(y),n:even(size*u),front,
    calm:idles(src,yaw,even(size*u),look,front?{}:{elevation:.07}),glad:glad?cheers(src,yaw,even(size*u),look):[]});
  if(home){
    add(second,second&&likeness(second),up?-24:-146,up?566:396,up?236:262,up?.3:.7,near(1,u,.86),mine);
    add(partner,partner&&likeness(partner),up?-124:-264,up?800:478,up?430:452,.98,near(1,u),mine,true);
    add(b,now,up?126:246,up?796:474,up?436:470,-.8,near(-1,u),true,true);
  }else{
    const buyer=cast.rivals.find(r=>r.owner===lot.winner)?.bird;
    add(buyer,buyer&&likeness(buyer),up?-24:70,up?540:352,up?222:236,.62,lit(1,u),true);
    add(b,now,up?130:232,up?544:356,up?228:244,-.62,lit(-1,u),false);
  }
  p.off=home?null:p.lamp;
  p.first=[p.tents[0].art,p.bale.on,p.lot.calm[0],...p.rivals.flatMap(r=>[r.calm[0],r.on]),p.me?.calm[0],p.lamp?.on].filter(Boolean);
  p.half=half;p.up=up;
  return p;
}
function list(p){
  const end=p.close;
  return [...p.first,...p.rivals.flatMap(r=>[r.off,r.dark[0],r.puff[0]]),...p.tents.slice(1).map(t=>t.art),p.lamp?.off,p.me?.dark[0],
    end.tent,p.bale.dim,end.lamp.on,...end.cast.map(c=>c.glad[2]||c.calm[0]),...p.lot.turn,...p.lot.calm.slice(1),...(p.me?p.me.calm.slice(1):[]),
    ...end.cast.flatMap(c=>[...c.glad,...c.calm]),...p.rivals.flatMap(r=>r.calm.slice(1))].filter(Boolean);
}

// Only what the last picture shows.
const final=p=>[p.close.tent,p.close.lamp.on,p.bale.dim,p.off?.off,...p.rivals.flatMap(r=>[r.off,r.dark[0]]),
  ...p.close.cast.map(c=>c.glad[1]||c.calm[0]),...(!p.home&&p.me?[p.off?p.me.dark[0]:p.me.calm[0]]:[])].filter(Boolean);

// ---- Drawing.
const pose=(set,time,wait)=>{const now=tone(set,time,wait);return at(now)?now:set[0]};
function flare(g,x,y,k,power){
  L.glow(g,x,y-k*.37,k*1.5,0xff9a34,.62*power);
  L.glow(g,x,y-k*.37,k*.46,0xfff0b0,.75*power);
}
// A thread of smoke from a wick that has just gone out.
function smoke(g,x,y,k,seed,alpha,time){
  if(alpha<=.02||k<2)return;
  const turn=hash(seed,1,3)*6;
  for(let i=0;i<k;i++){
    const f=i/k,wide=1+f*k*.035,X=x+sin(i/(k*.12)+turn-time*1.5)*f*k*.11+f*k*.1,a=alpha*(1-f)**1.1*.8;
    g.globalAlpha=a;g.fillStyle='#aab4dc';g.fillRect(round(X-wide/2),round(y-i),max(1,round(wide)),1);
    if(wide>2){g.globalAlpha=a*.7;g.fillStyle='#e3e8ff';g.fillRect(round(X-wide*.2),round(y-i),max(1,round(wide*.4)),1)}
  }
  g.globalAlpha=1;
}
const hang=(g,l,on,power=1)=>{
  put(g,on?l.on:l.off,l.x-l.k*.4,l.y-l.k*1.04);
  if(on)flare(g,l.x,l.y,l.k,power);
};
const wick=(g,l,t,seed,time,rest=0,tall=1.9)=>{const age=t-l.out;smoke(g,l.x,l.y-l.k*.62,l.k*tall*smooth(0,.9,age),seed,max(rest,.95*(1-smooth(1.1,3.2,age))),time)};
function seats(g,p,t,time,end){
  p.rivals.forEach(r=>{
    const l={x:r.lx,y:r.ly,k:r.k,on:r.on,off:r.off,out:r.out},on=!end&&t<r.out,age=t-r.out;
    // Whoever won has walked into the middle.
    if(end&&r.out===Infinity)return;
    stand(g,on?pose(r.calm,time+r.i*.37,.5+r.i*.03):at(r.puff[0])&&age<.55&&!end?r.puff[0]:at(r.dark[0])?r.dark[0]:r.calm[0],r.n,r.x,r.y);
    hang(g,l,on,.85+.06*flicker(time+r.i));
    if(!on)wick(g,l,t,r.i+3,time,end?.5:0);
  });
}
function bidding(g,v,p,st,time){
  const {u}=v,t=st.t,now=p.tents.filter(q=>q.at<=t).length-1,fade=now?smooth(0,.3,t-p.tents[now].at):1;
  if(now){
    const before=p.tents.slice(0,now).reverse().find(q=>at(q.art));
    if(before)put(g,before.art,0,0);
  }
  put(g,p.tents[now].art,0,0,fade);
  seats(g,p,t,time);
  const {bale,lot,me,lamp}=p;
  put(g,bale.on,bale.x,bale.y);
  // The bird looks round at whoever has just dropped out.
  const quiet=p.rivals.find(r=>t>r.out&&t-r.out<.6),glance=quiet&&lot.turn[quiet.side>0?0:1];
  stand(g,at(glance)?glance:pose(lot.calm,time,.52),lot.n,lot.x,lot.y);
  if(me)stand(g,t>=me.out&&at(me.dark[0])?me.dark[0]:pose(me.calm,time+.3,.55),me.n,me.x,me.y);
  if(lamp){
    hang(g,lamp,t<lamp.out,1+.05*flicker(time));
    if(t>=lamp.out)wick(g,lamp,t,5,time,.7);
  }
  if(p.rivals.length||lamp)motes(g,p.cam.cx,p.bale.y,250*u,120*u,24,time,.8,9);
}
function ending(g,v,p,st,time){
  const {u}=v,{lamp,tent,cast}=p.close,t=st.t,wave=st.still?0:flicker(time);
  put(g,tent,0,0);
  seats(g,p,t,time,true);
  if(p.sold&&!p.mine)put(g,p.bale.dim,p.bale.x,p.bale.y);
  L.glow(g,lamp.x,lamp.y-90*u,250*u,0xff9430,.5+.03*wave);
  const draw=(c,i)=>{
    const beat=(time*1.1+i*.31)%1,up=c.glad.length&&!st.still?abs(sin(PI*beat))**2:0;
    const now=c.glad.length?[c.glad[up>.6?2:up>.2?1:0],...c.glad,c.calm[0]].find(at):pose(c.calm,time+i*.4,.5);
    stand(g,now||c.calm[0],c.n,c.x,c.y-up*5*u);
  };
  cast.forEach((c,i)=>{if(!c.front)draw(c,i)});
  // Upright, the lantern stands behind the two who are closest to it.
  cast.forEach((c,i)=>{if(c.front)draw(c,i)});
  hang(g,lamp,true,1.1+.06*wave);
  if(!p.home&&p.me)stand(g,p.off?at(p.me.dark[0])?p.me.dark[0]:p.me.calm[0]:pose(p.me.calm,time,.6),p.me.n,p.me.x,p.me.y);
  if(p.off){hang(g,p.off,false);wick(g,p.off,t,5,time,.75,p.up?.95:1.9)}
  if(!st.still)motes(g,lamp.x,lamp.y-70*u,230*u,110*u,40,time,1,9);
}
function draw(g,v,p,st,time){
  const {w,h,u}=v,end=p.cue.end,t=st.t,start=smooth(0,.55,st.age),done=t>=end;
  g.globalCompositeOperation='source-over';g.fillStyle=DARK;g.fillRect(0,0,w,h);
  (done?ending:bidding)(g,v,p,st,time);
  // The last light swells to cover the change of scene. With none, it is dark.
  const turn=done?1-smooth(0,.55,t-end):smooth(-.32,0,t-end);
  if(turn>0){
    const r=p.rivals.find(r=>r.out===Infinity),l=done?p.close.lamp:p.mine&&p.lamp?p.lamp:r?{x:r.lx,y:r.ly,k:r.k}:null;
    if(l&&p.sold){L.glow(g,l.x,l.y-l.k*.37,mix(l.k,w*1.1,turn),0xffd890,turn);g.globalAlpha=turn**3;g.fillStyle='#ffe9b8'}
    else{g.globalAlpha=turn;g.fillStyle=DARK}
    g.fillRect(0,0,w,h);g.globalAlpha=1;
  }
  L.vignette(g,w,h,done?.46:.4);
  if(start<1){g.globalAlpha=1-start;g.fillStyle=DARK;g.fillRect(0,0,w,h);g.globalAlpha=1}
}

// Run one lot. `price(n)` is called as the price climbs, `out(bids)` as farms
// drop out, with whether anyone saw it, `place(spots)` when the names over the lights have to move, and
// `end()` once the last picture is up. `still` is that last picture alone.
function open(canvas,{state,lot,myId=0,still=false,price,out,place,end}){
  const cue=score(lot),cast=company(state,lot,myId),st={still,t:still?cue.end+9:0,age:still?9:0};
  let step=-1,left=0;
  st.step=(dt,p)=>{
    if(!st.open)return;
    st.age+=dt;
    // Wait at the last light until there is somewhere to go.
    const ready=st.t<cue.end-.4||(st.late=(st.late||0)+dt)>4||[p.close.tent,p.close.lamp.on,...p.close.cast.map(c=>c.glad[2]||c.calm[0])].every(at);
    st.t=ready||st.t>=cue.end?st.t+dt:min(st.t+dt,cue.end-.33);
    tell();
  };
  function tell(){
    while(step+1<cue.times.length&&st.t>=(step<0?0:cue.times[step+1])){step++;price?.(cue.prices[step],step)}
    const n=cue.outs.filter(at=>at<=st.t).length;
    if(n>left){
      const gone=lot.bids.filter((_,i)=>cue.outs[i]<=st.t).map(b=>b.owner);
      out?.(gone,gone.some(o=>st.seated.has(o)));
      gone.forEach(o=>st.seated.delete(o));left=n;
    }
    if(st.t>=cue.end&&end){const go=end;end=null;go()}
  }
  return stage(canvas,still,v=>{
    const p=plan(v,state,lot,cue,cast,myId),k=v.css[0]/v.w;
    const clear=p.lot.n*.3;
    st.seated=new Set([...(p.lamp&&p.lamp.out>st.t?[myId]:[]),...p.rivals.filter(r=>r.out>st.t).map(r=>r.owner)]);
    place?.(p.rivals.map(r=>({owner:r.owner,x:r.x*k,y:(r.y-r.n*.62)*k,...(r.side>0?{to:(p.lot.x-clear)*k}:{from:(p.lot.x+clear)*k})})),p.lamp&&{x:p.lamp.x*k,y:(p.lamp.y-p.lamp.k*1.06)*k});
    return p;
  },still?final:list,draw,st);
}
C.sale={score,open};
})();
