// Carried home. A mini game ends with the crowd running on, and the birds who
// were beaten carry the winner home on a bale with the sun behind them. Come
// second and you do the carrying. It opens over the results, which are there
// underneath when it closes.
(() => {
'use strict';
const C=CTL,U=C.ui,F=C.finaleArt,A=C.carriedArt,S=C.studio,{clamp}=C.barnArt;
const {abs,ceil,cos,exp,floor,max,min,round,sin,sqrt,PI}=Math;
const hash=C.countyArt.hash,ease=v=>{v=clamp(v);return v*v*(3-2*v)},even=v=>2*round(v/2);
// The bell, the bale coming on, the jump up to it, and the landing.
const BALE=.7,PAN=1.05,JUMP=2.05,LAND=2.5,WORDS=2.62,DONE=99;
const colors=['#ffd34f','#e8f1f8','#f3a869','#f2ddbd'];
let live=null,box=null,raf=0,rest=0,busy=false;

// ---- Pictures come from the art workers. One that is not here yet is null.
const store=new Map(),asked=new Set();
function picture(key,kind,args,rank='urgent'){
  const known=store.get(key);
  if(known)return known;
  const make=()=>{const c=(kind==='carried'?A:F).draw(args());store.set(key,c);return c};
  if(S.strict())return make();
  if(asked.has(key))return null;
  asked.add(key);
  if(S.order('carried:'+key,kind,args,image=>{
    asked.delete(key);
    if(image)store.set(key,image);else if(image===null)make();
    wake();
  },rank))return null;
  asked.delete(key);
  // Nobody to ask, so the page makes one itself each frame.
  if(busy)return null;
  busy=true;
  return make();
}
function forget(){for(const im of store.values())im.close?.();store.clear()}

// ---- Where everything goes. Everybody's place is in units from the sun, which
// sits at `cx` on the line of the hedges, `hy`.
function plan(){
  const W=innerWidth,H=innerHeight,ratio=window.devicePixelRatio||1,k=max(1,round(sqrt(W*H*ratio*ratio/4e5))),q=k/ratio,w=ceil(W/q),h=ceil(H/q),wide=w/h>1.05;
  const u=round(clamp(wide?min(h/450,w/640):min(w/378,h/640),.3,5)*200)/200,cx=round(w*(wide?.675:.5));
  // The view starts on the sun and swings round to leave room for the words.
  return {w,h,q,u,wide,cx,pan:cx-round(w/2),hy:round(h*(wide?.635:.585)),id:[w,h].join()};
}
const back=dark=>({shade:[.46*dark,.32*dark,.5*dark],light:[.98*dark,.72*dark,.66*dark]});
const rim=(side,n)=>[{from:[side,-.5],color:0xffe39a,width:n>130?4:n>90?3:2,power:1,inner:.4},{from:[0,-1],color:0xffc46a,width:n>90?2:1,power:.9,inner:.2}];
const gait={bob:6,lean:.2,lift:12,air:6,reach:19,wing:.42,beat:.55,thrust:4,duck:2.4,soar:.3,open:.74};
const poses={
  run:v=>({yaw:1.1,action:'run',frame:v*2,frames:8,gait}),
  walk:v=>({yaw:1.2,action:'walk',frame:v*2,frames:8,expression:'sad'}),
  strain:v=>({yaw:1.2,action:'idle',frame:0,expression:v?'asleep':'sad'}),
  cheer:v=>({yaw:.75,action:v?'emote':'idle',frame:v?2:0,expression:'happy'}),
  win:v=>({yaw:v===2?-.42:.42,action:'emote',frame:v===1?3:2,expression:'happy'})
};
function sprite(a,pose,v,rank){
  const n=a.px;
  return picture([a.id,pose,v,n,a.side,a.dark].join(),'finale',()=>['bird',a.who,{elevation:.02,pivot:.8,...poses[pose](v)},n,{...back(a.dark),rim:rim(a.side,n)}],rank);
}
// Who is out there. `x` and `y` are feet, `n` is the size, and `late` is when
// they set off. Birds on the far side of the sun are the same pictures turned
// round.
function people({win,beaten,crowd,help=0},geo){
  const at=(b,x,y,n,more)=>{const flip=!!more.flip;return {b,id:b.id??b.name,who:S.likeness(b),x,y,n,px:even(n*geo.u),flip,side:x<0||flip?1:-1,dark:1,late:0,...more}};
  const out=[],many=win.length,n=[0,220,184,158,138][many],gap=[0,0,80,62,50][many];
  const stars=win.map((b,i)=>at(b,(i-(many-1)/2)*gap,106,n,{side:1,star:true}));
  // The best of the beaten has the front corner, nearest to you.
  const spots=[[106,112,158],[-114,118,156],[-62,106,150],[58,104,148]].slice(0,max(2,beaten.length));
  const bearers=beaten.slice(0,4).map((b,i)=>at(b,...spots[i],{lift:i,glad:i>=beaten.length-help}));
  const far=crowd.slice(0,6),near=crowd.slice(6).concat(crowd).slice(0,geo.wide?4:2);
  for(let i=0;far.length&&i<18;i++){
    const right=i%2,k=i>>1;
    out.push(at(far[(i*5+k)%far.length],(right?1:-1)*(56+27*k),32+k*7%3*5,62,{flip:!!right,dark:.72,late:.05+k*.03,k:i}));
  }
  near.forEach((b,i)=>{const [x,y,m]=[[-206,160,162],[202,154,166],[262,124,146],[-286,136,150]][i];
    out.push(at(b,geo.wide?x:x*.76,geo.wide?y:y+18,m,{flip:x>0,dark:.74,late:.2+i*.12,k:i+3,near:true}))});
  return {stars,bearers,out};
}

// ---- Movement, in units. The bale has weight: it sinks when somebody lands on
// it, and the bearers dip before they throw.
const beats=t=>{
  const s=t-LAND-.8;
  if(s<0)return null;
  // Three cheers, a second apart like the music, then one every other bar.
  const i=s<3?floor(s):3+floor((s-3)/4),from=i<3?i:3+(i-3)*4;
  return {i,s:s-from};
};
function heave(t){
  if(t<LAND||t>=DONE)return {bale:0,star:0,push:0};
  const s=t-LAND,sink=-9*exp(-7*s)*cos(17*s),b=beats(t);
  if(!b||b.s>.78)return {bale:sink,star:sink,push:sink*.4};
  const x=b.s,dip=x<.16?-4*sin(x/.16*PI):0,rise=x>.16&&x<.5?sin((x-.16)/.34*PI):0,fly=x>.2&&x<.74?sin((x-.2)/.54*PI):0,thud=x>.74?-3*sin((x-.74)/.04*PI):0;
  return {bale:dip+rise*8+thud+sink,star:max(dip+rise*8+sink,fly*(b.i<3?30:18))+thud,push:dip+rise*4};
}
const come=(t,late,long)=>1-(1-clamp((t-late)/long))**1.6;

// ---- Painting.
const shadows=new WeakMap();
function shadow(im){
  let c=shadows.get(im);
  if(!c){
    c=document.createElement('canvas');c.width=im.width;c.height=im.height;
    const g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#1c0a20';g.fillRect(0,0,c.width,c.height);
    shadows.set(im,c);
  }
  return c;
}
function stage(L){
  const {geo}=L,{w,h,u,cx,hy,pan,wide}=geo,W=w+pan,P=(name,...args)=>picture(geo.id+name+args.join(),'carried',()=>[name,...args]);
  const art={sky:picture(geo.id+'sky','carried',()=>['sky',W,u,{cx,hy}]),land:picture(geo.id+'land','carried',()=>['land',W,h,u,{cx,hy,wide}]),
    bale:P('bale',u,L.spec.win.length>1?204:168,54),far:P('pole',u,330,4),near:P('pole',u,330,2)};
  if(!Object.values(art).every(Boolean))return null;
  const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false});
  c.width=W;c.height=h;
  if(!g)return null;
  // The hedges stand in front of the sky.
  g.drawImage(art.sky,0,0);g.drawImage(art.land,0,h-art.land.height);
  return {...art,back:c};
}
function draw(L,t,still){
  const {geo,art,cast,g}=L,{u,w,h,hy,pan}=geo,turn=t<DONE?pan*(1-ease((t-PAN)/1.25)):0,cx=geo.cx-round(turn),X=x=>cx+round(x*u),Y=y=>hy+round(y*u);
  const list=[],lift=heave(t),party=t<LAND?come(t,BALE,LAND-BALE-.35):1,far=-(1-party)*(geo.cx/u+260);
  g.imageSmoothingEnabled=false;
  g.drawImage(art.back,-round(turn),0);
  const lay=(im,a,x,y,up=0,ground=true)=>{
    const n=im.width,px=X(x),py=Y(y);
    if(ground){
      g.save();g.globalAlpha=up>3?.34:.5;g.transform(a.flip?-1:1,0,clamp(x/-260,-1,1)*(a.flip?-1:1)*-1,-.42,px,py-round(3*u));
      g.drawImage(shadow(im),-n/2,-round(n*.8));g.restore();
    }
    list.push(()=>{
      const top=py-round(n*.8)-round(up*u);
      if(!a.flip)return g.drawImage(im,px-n/2,top);
      g.save();g.translate(px,0);g.scale(-1,1);g.drawImage(im,-n/2,top);g.restore();
    });
  };
  // Everybody else, from the hedges forward.
  const others=a=>{
    // Each one sets off as soon as there is a picture of them.
    if(a.since===undefined&&sprite(a,'run',0))a.since=t;
    if(a.since===undefined&&t<DONE)return;
    const f=t<DONE?come(t,max(a.late,a.since),a.near?1.5:1.25):1,running=f<.97,side=a.x<0?-1:1,x=a.x+(running?side*(1-f)*(a.near?330:geo.w/u*.62):0);
    let im,up=0;
    if(running)im=sprite(a,'run',floor(t*13+a.k)%4,'ahead')||sprite(a,'run',0);
    else{
      // They hop in their own time, and all together on a throw.
      const b=beats(t),own=(t*1.5+a.k*.37)%1,go=still?0:b&&b.s<.6?sin(b.s/.6*PI):t<LAND+3.6||a.k%3===0?max(0,sin(own*2*PI)):0;
      up=go*(a.near?13:8);
      im=sprite(a,'cheer',go>.12||still&&a.k%2?1:0,'ahead')||sprite(a,'cheer',0);
    }
    if(im)lay(im,a,x,a.y,up);
  };
  cast.out.filter(a=>!a.near).forEach(others);list.splice(0).forEach(run=>run());
  // The two flags are the winner's colour and gold.
  kite(g,X(-186),Y(30),1.1*u,L.flags[1],t);kite(g,X(176),Y(44),1.2*u,L.flags[0],t+.7);
  const carry=(a,up)=>{
    const f=party<.985,rest=a.glad?'cheer':'strain',im=f?sprite(a,'walk',floor(t*9+a.lift*1.5)%4)||sprite(a,'walk',0):sprite(a,rest,0);
    if(im)lay(im,a,a.x+far,a.y,up);
    if(a.medal&&im&&t>LAND+.3)list.push(()=>hang(a.medal,X(a.x+far+a.n*.1),Y(a.y-a.n*.36-up),hangs(a),t,1));
  };
  const rail=(im,dy)=>g.drawImage(im,X(far)-round(im.width/2),Y(28+dy-lift.bale));
  rail(art.far,-8);
  g.drawImage(art.bale,X(far)-round(art.bale.width/2),Y(-41-lift.bale));
  rail(art.near,2);
  const stars=()=>cast.stars.forEach((a,i)=>{
    const f=clamp((t-JUMP)/(LAND-JUMP)),on=-27,y=a.y+(on-a.y)*f,arc=f>0&&f<1?sin(f*PI)*66:0,grounded=f<1;
    const hop=t<JUMP&&!still?abs(sin(t*6.4+i))*10:0,wave=still?0:t>LAND+4?(t*.7+i*.4)%5>4.2?2:0:f>0&&f<1||lift.star>9||hop>6?1:0;
    const im=sprite(a,'win',wave,'ahead')||sprite(a,'win',0);
    if(!im)return;
    const y0=f<1?y:on-lift.star,x=a.x;
    if(grounded)lay(im,a,x,y,arc+hop);else list.push(()=>g.drawImage(im,X(x)-im.width/2,Y(y0)-round(im.width*.8)));
    if(t>LAND+.25&&a.medal)list.push(()=>hang(a.medal,X(x+(wave===2?-1:1)*a.n*.035),Y(y0-a.n*.4),a.n,t,0));
    list.splice(0).forEach(run=>run());
  });
  // Until the jump, whoever won is in front of the bale.
  if(t>=LAND)stars();
  cast.bearers.slice().sort((a,b)=>a.y-b.y).forEach(a=>carry(a,lift.push));list.splice(0).forEach(run=>run());
  if(t<LAND)stars();
  cast.out.filter(a=>a.near).forEach(others);list.splice(0).forEach(run=>run());
  if(L.won)straw(L,g,t,X,Y,still);
}
// A flag on a cane.
function kite(g,x,y,k,[dark,lit],t){
  g.fillStyle='#1c0a20';g.fillRect(x,y-round(34*k),max(1,round(2*k)),round(34*k));
  for(let i=0;i<26*k;i++){
    const v=round(sin(i/5/k-t*5)*2*k*min(1,i/8/k));
    g.fillStyle=dark;g.fillRect(x+1+i,y-round(34*k)+v,1,round(14*k));g.fillStyle=lit;g.fillRect(x+1+i,y-round(34*k)+v,1,round(4*k));
  }
}
// The medal swings to a stop on its ribbon.
const medalSize=n=>max(5,round(n*.073*live.geo.u));
const medal=(place,r)=>picture('medal'+[place,r],'carried',()=>['medal',r,S.likeness(live.spec.win[0]),place]);
const hangs=a=>a.star?a.n:a.n*.92;
function hang(place,x,y,n,t,side){
  const {g,geo}=live,s=t-LAND-.25,r=medalSize(n),im=medal(place,r);
  const long=n*.13*geo.u,half=n*.086*geo.u*(side?.5:1),sway=t<DONE?sin(s*11)*exp(-s*2.6)*5*geo.u:0;
  for(const k of [-1,1]){g.fillStyle=k<0?'#e5434a':'#ad2538';for(let j=0;j<long;j++)g.fillRect(round(x+k*half*(1-j/long*.8)+sway*j/long-1.5*geo.u),round(y+j),max(2,round(5*geo.u*n/220)),1)}
  if(im)g.drawImage(im,round(x+sway)-r-1,round(y+long-r*.3));
}
// Straw goes up when they land, and again with every throw.
function straw({geo},g,t,X,Y,still){
  const {u,w,h}=geo,ink=['#fff0c0','#ffd45c','#ffb043'],bit=(x,y,a,c)=>{g.strokeStyle=ink[c%3];g.lineWidth=max(1,round(u));g.beginPath();g.moveTo(round(x)+.5,round(y)+.5);g.lineTo(round(x+cos(a)*6*u)+.5,round(y+sin(a)*4*u)+.5);g.stroke()};
  const life=still?6:t,b=beats(t),burst=(s,n,seed,power)=>{
    if(s<0||s>2.6)return;
    for(let i=0;i<n;i++){
      const r=hash(i,seed,1),q=hash(i,seed,2),vx=(r-.5)*330,vy=(150+190*q)*power,x=(r-.5)*150+vx*s*(1-s*.16),y=-20-vy*s+165*s*s;
      if(y<150)bit(X(x),Y(y),r*9+s*(q-.5)*14,i);
    }
  };
  burst(life-LAND,90,3,1);
  if(b&&!still)burst(b.s-.2,b.i<3?36:20,5+b.i%4,.72);
  // The last of it is still coming down.
  if(life>LAND)for(let i=0,n=round(min(1,(life-LAND)/1.5)*70*w/720/u);i<n;i++){
    const r=hash(i,2,8),q=hash(i,7,8),y=(q+life*(.035+.03*r))%1;
    bit(r*w+sin(life*.9+i)*10*u,y*h*.82,r*9+life*(r-.5)*2,i);
  }
}
function paint(now){
  busy=false;
  const L=live,calm=!!U.prefs?.calm||S.strict(),still=calm;
  L.art??=stage(L);
  if(!L.art)return false;
  // The winner has to be there from the first moment. Everybody else can be a
  // moment late to a scene that is already moving.
  const wanted=L.cast.stars.map(a=>[a,'win',0]);
  if(L.settled||calm)wanted.push(...L.cast.bearers.map(a=>[a,a.glad?'cheer':'strain',0]));
  if(calm)wanted.push(...L.cast.out.map(a=>[a,'cheer',a.k%2]));
  // The medals are asked for now, to be ready when they are hung.
  const bare=[...L.cast.stars,...L.cast.bearers].filter(a=>a.medal&&!medal(a.medal,medalSize(hangs(a)))).length;
  const waiting=wanted.filter(a=>!sprite(...a)).length+(L.settled||calm?bare:0);
  if(waiting&&(!L.start||calm))return false;
  if(!L.start){L.start=now;box.classList.add('lit')}
  const t=calm?DONE:(now-L.start)/1000+(L.settled?LAND+3.6:0);
  // The tune is written to this: down on the bale at LAND, up again with each cheer.
  if(!L.settled&&t<LAND+4)C.score.stage(tune(L),t);
  draw(L,t,still);
  if(!L.told&&t>LAND){L.told=true;if(!L.settled){U.sfx?.('thud');if(L.won)U.sfx?.('cheer');C.bout.shake(box.querySelector('canvas'),L.won?11:4)}}
  const cheer=L.settled||still?null:beats(t);
  if(cheer&&cheer.i<3&&cheer.s>.18&&L.cheered!==cheer.i){L.cheered=cheer.i;if(L.won)U.sfx?.('cheer')}
  if(t>WORDS)speak();
  return calm;
}
function wake(){if(live&&!raf){clearTimeout(rest);raf=requestAnimationFrame(tick)}}
function tick(now){
  raf=0;
  if(!live||document.hidden)return;
  if(paint(now)||!(live.start||asked.size||busy))return;
  // Smooth until the cheers are over. After that a few looks a second will do.
  if(!live.start||now-live.start<(LAND+4)*1000)return wake();
  clearTimeout(rest);rest=setTimeout(wake,55);
}

// ---- The words, which wait for the landing.
const tune=L=>L.won?'win':'carry';
function speak(){
  if(!live||live.spoken)return;
  live.spoken=performance.now();
  box.classList.add('said');
  const skip=box.querySelector('.chSkip'),main=box.querySelector('.primary');
  if(!box.contains(document.activeElement)||document.activeElement===skip||document.activeElement===box)main.focus({preventScroll:true});
  skip.hidden=true;
}
function skip(){
  if(!live||live.spoken)return;
  live.settled=true;live.start=0;live.told=true;C.score.stage(tune(live),LAND);speak();wake();
}
function close(run){
  if(!live)return;
  live=null;cancelAnimationFrame(raf);clearTimeout(rest);clearTimeout(box.late);raf=0;
  if(box.open)box.close();
  box.remove();box=null;forget();C.score.stage();
  if(typeof run==='function')run();
  if(U.adrift())document.querySelector('main :is(button.primary,button.gold)')?.focus({preventScroll:true});
}
function fit(){
  if(!live)return;
  const geo=plan(),c=box.querySelector('canvas');
  if(geo.id===live.geo?.id)return;
  Object.assign(live,{geo,art:null,cast:people(live.spec,geo)});
  medals(live);
  c.width=geo.w;c.height=geo.h;c.style.width=geo.w*geo.q+'px';c.style.height=geo.h*geo.q+'px';
  live.g=c.getContext('2d',{alpha:false});
  if(live.g&&live.start)paint(performance.now());
  wake();
}
// Gold for the winner, and yours if you came second or third.
function medals({cast,spec}){
  if(spec.medals===false)return;
  cast.stars.forEach(a=>a.medal=String(spec.metal||0));
  if(!spec.metal&&spec.place>1&&spec.place<4)cast.bearers.slice(0,spec.team||1).forEach(a=>a.medal=String(spec.place-1));
}
const esc=v=>U.esc(v);
// win: the birds on the bale. beaten: the birds under it, best first, and yours
// first of all if you were beaten. team: how many of them are yours. place: where
// you came, from 1. Next is the
// button that moves on, and more is the one that shows the results. away: birds
// who cannot be here.
function show(spec){
  if(live)close();
  const s=spec.from||U.s,seen=new Set([...spec.win,...spec.beaten,...spec.away||[]].map(b=>b.id)),me=s?.owners?.[0];
  if(!spec.crowd){
    const mine=me?.roster||[],theirs=(s?.owners||[]).filter(o=>o.id&&o.div===me?.div).flatMap(o=>o.roster.slice(0,2));
    const pick=ids=>ids.map(id=>s.birds[id]).filter(b=>b&&!seen.has(b.id));
    // Your own flock comes right up to the front.
    spec={...spec,crowd:pick(theirs).slice(0,6).concat(pick(mine))};
  }
  if(spec.beaten.length<3){
    const help=3-spec.beaten.length,hands=spec.crowd.slice(-help);
    spec={...spec,help:hands.length,beaten:spec.beaten.concat(hands),crowd:spec.crowd.slice(0,-help)};
  }
  if(spec.crowd.length<4)spec={...spec,crowd:spec.crowd.concat(spec.beaten,spec.win)};
  const place=spec.place||1,won=place===1||!!spec.metal&&spec.metal===place-1,rider=S.likeness(spec.win[0]),scarf=(rider.scarf??(rider.owner||0))&7,hex=C.modes?.scarfColors?.[scarf]?.hex||'#c22a3c';
  box=document.createElement('dialog');box.id='carried';
  // Whoever won has just run into the light, and this is what is in it.
  const lit=C.bout.lit();
  C.bout.dim();
  box.className=(won?'won':'lost')+(lit?' dawn':'');box.style.setProperty('--metal',colors[spec.plain?0:min(3,place-1)]);
  box.setAttribute('aria-label',spec.title+'. '+spec.line);
  box.innerHTML='<canvas class="chScene" aria-hidden="true"></canvas>'+(lit?'':'<p class="chBell">The bell goes, and everyone runs on.</p>')+
    '<div class="chWords"><h1 class="'+(spec.title.length>9?'long':'')+'">'+esc(spec.title)+'</h1><h2>'+esc(spec.line)+'</h2>'+
    (spec.got?'<p class="chGot">'+spec.got+'</p>':'')+(spec.note?'<p class="chNote">'+esc(spec.note)+'</p>':'')+
    '<div class="chDo"><button type="button" class="gold primary">'+esc(spec.next[0])+'</button>'+
    (spec.more?'<button type="button" class="chMore">'+esc(spec.more[0])+'</button>':'')+'</div></div><button type="button" class="chSkip">Skip</button>';
  document.body.append(box);
  const still=!!(U.prefs?.calm||U.prefs?.instant);
  let from=Infinity;
  live={spec,won,geo:null,start:0,settled:still,flags:[[hex,hex],['#d9962a','#ffd766']]};
  live.flags[0]=[C.riseArt?'#'+C.riseArt.times(parseInt(hex.slice(1),16),.78).toString(16).padStart(6,'0'):hex,hex];
  C.a11y?.bind?.(box);
  // Whoever was still tapping when the game ended does not skip this by mistake.
  // It goes by when they pressed: on a slow computer the press can arrive later.
  // Each press that is ignored has to be followed by a pause, but never for long.
  let tapped=0;
  const calmly=run=>e=>{
    const at=e.timeStamp||performance.now(),since=live?.spoken;
    if(since?at-max(since,tapped)<350&&at-since<1500:at-from<600){tapped=at;return}
    e.stopPropagation();run();
  };
  box.querySelector('.primary').onclick=calmly(()=>close(spec.next[1]));
  box.querySelector('.chSkip').onclick=calmly(skip);
  if(spec.more)box.querySelector('.chMore').onclick=calmly(()=>close(spec.more[1]));
  const leave=()=>live.spoken?close(spec.more?.[1]):skip();
  box.addEventListener('cancel',e=>{e.preventDefault();calmly(leave)(e)});
  // Firefox presses a button when Space comes up, wherever it went down.
  let began='';
  box.addEventListener('keyup',e=>{if(e.code!==began)e.preventDefault();began=''});
  box.addEventListener('keydown',e=>{
    if(e.key!=='Tab')e.stopPropagation();
    // A key held since the game was played has not been pressed here.
    if(e.repeat&&e.key!=='Tab')e.preventDefault();
    if(!e.repeat)began=e.code;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!e.repeat)calmly(leave)(e)}
  });
  box.showModal();fit();
  if(still){box.classList.add('quiet');C.score.stage(tune(live),LAND);speak()}else{if(!lit)U.sfx?.('bell');box.querySelector('.chSkip').focus({preventScroll:true})}
  from=performance.now();
  C.a11y?.announce?.(spec.title+'. '+spec.line+'. '+(spec.said||'')+(spec.note?' '+spec.note:''));
  // Slow pictures never hold up the result.
  box.late=setTimeout(()=>{if(live&&!live.start)skip()},2200);
}
// Make the slow parts while the game is still being played.
function warm(){
  if(live||S.strict()||!S.staffed())return;
  const geo=plan(),{w,h,u,cx,hy,pan,wide}=geo;
  for(const [name,args] of [['sky',['sky',w+pan,u,{cx,hy}]],['land',['land',w+pan,h,u,{cx,hy,wide}]]])picture(geo.id+name,'carried',()=>args,'ahead');
}
window.addEventListener('resize',()=>{if(live)requestAnimationFrame(fit)});
window.addEventListener('hashchange',()=>close());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
C.carried={show,warm,close,skip,open:()=>!!live,describe:()=>live?{ready:!!live.start,said:!!live.spoken,wide:live.geo.wide,place:live.spec.place||1,
  riding:live.spec.win.map(b=>b.name),carrying:live.cast.bearers.map(a=>a.b.name),crowd:live.cast.out.length,
  // How far down the screen the winners' heads come.
  head:Math.round((live.geo.hy-(27+.64*live.cast.stars[0].n)*live.geo.u)*live.geo.q)}:null};
})();
