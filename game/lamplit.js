// Rooms drawn by lamplight behind ordinary cards and buttons. The page lays the
// cards out first and the room is drawn to fit them. The family tree in roost.js
// and two rooms here use it: the doorpost a bird is measured against, and the
// canvas a rival's racers wait behind.
(() => {
'use strict';
const C=CTL,U=C.ui,S=C.studio,{clamp}=C.barnArt;
const {ceil,max,min,round,sin,sqrt}=Math,even=v=>max(2,round(v/2)*2);

// ---- Pictures come from the art workers, and are kept while a room is open.
const store=new Map(),asked=new Set(),rooms=new Set(),kinds=[];
let raf=0,rest=0,busy=false;
function picture(kind,args,needs){
  const key=kind+JSON.stringify(args),known=store.get(key);
  needs.add(key);
  if(known)return known;
  const keep=image=>{
    store.set(key,image);
    if(store.size>60)for(const [k,im] of store){if(store.size<=60)break;if(![...rooms].some(r=>r.needs.has(k))){store.delete(k);im.close?.()}}
  };
  const make=()=>{const c=C[kind+'Art'].draw(args);keep(c);return c};
  if(S.strict())return make();
  if(asked.has(key))return null;
  asked.add(key);
  if(S.order('room:'+key,kind,()=>args,image=>{
    asked.delete(key);
    if(!rooms.size)return image?.close?.();
    if(image)keep(image);else if(image===null)make();
    wake();
  },'urgent'))return null;
  asked.delete(key);
  // Nobody to ask, so the page makes one itself each frame.
  if(busy)return null;
  busy=true;
  return make();
}
// A dialog may be scaled, and may still be opening, so nothing here asks where
// the room is on the screen. `q` is how many page pixels one drawn pixel covers.
function fit(room,canvas){
  const W=room.offsetWidth,H=room.offsetHeight,holder=room.closest('dialog,#counter'),scale=(window.devicePixelRatio||1)*(parseFloat(holder&&getComputedStyle(holder).zoom)||1);
  const k=max(1,round(sqrt(innerWidth*innerHeight*(window.devicePixelRatio||1)**2/4e5))),q=k/scale,w=ceil(W/q),h=ceil(H/q);
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  canvas.style.width=w*q+'px';canvas.style.height=h*q+'px';
  return {w,h,q};
}
function paint(L,now){
  const g=L.canvas.getContext('2d',{alpha:false});
  if(!g)return true;
  L.art??=L.kind.gather(L.geo,(kind,args)=>picture(kind,args,L.needs));
  if(!L.art)return false;
  g.imageSmoothingEnabled=false;
  if(!L.start){L.start=now;L.room.classList.add('set')}
  const still=!!U.prefs.calm||S.strict();
  L.kind.paint(g,L,(now-L.start)/1000,still);
  return still;
}
function wake(){if(rooms.size&&!raf){clearTimeout(rest);raf=requestAnimationFrame(tick)}}
function tick(now){
  raf=0;busy=false;
  let more=false,wait=false;
  for(const L of rooms){
    const dialog=L.room.closest('dialog');
    if(!L.canvas.isConnected||dialog&&!dialog.open){rooms.delete(L);continue}
    if(!paint(L,now))L.start?wait=true:more=true;
  }
  if(!rooms.size){for(const im of store.values())im.close?.();store.clear();return}
  if(document.hidden)return;
  // Pictures on their way wake the page themselves.
  if(more&&!asked.size)return wake();
  if(wait){clearTimeout(rest);rest=setTimeout(wake,160)}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
function mount(){
  for(const kind of kinds)for(const room of document.querySelectorAll(kind.room)){
    const canvas=room.querySelector(kind.scene);
    if([...rooms].some(L=>L.canvas===canvas)||!canvas?.getContext||!room.offsetWidth)continue;
    rooms.add({kind,room,canvas,needs:new Set(),geo:kind.plan(room,canvas,U.s)});
  }
  wake();
}
let late=0;
window.addEventListener('resize',()=>{cancelAnimationFrame(late);late=requestAnimationFrame(()=>{
  for(const L of rooms)if(L.canvas.isConnected)Object.assign(L,{needs:new Set(),art:null,start:0,key:null,geo:L.kind.plan(L.room,L.canvas,U.s)});
  wake();
})});
const open=room=>[...rooms].filter(L=>L.kind.room===room&&L.canvas.isConnected);
const spot=(el,q)=>({x:el.offsetLeft/q,y:el.offsetTop/q,w:el.offsetWidth/q,h:el.offsetHeight/q});

// ---- The doorpost. One post for each skill, with a notch for every point the
// bird has. The ones it trained for are painted, and the next is only chalked.
const birdLook=(u,from)=>({shade:[.62,.4,.42],light:[1.16,1,.8],rim:[{from:[from,-.3],color:0xffd070,width:max(1,round(2*u)),power:.9,inner:.3}]});
kinds.push({room:'.tpRoom',scene:'.tpScene',
  plan(room,canvas,s){
    const {w,h,q}=fit(room,canvas),u=round(clamp(w/430,.6,3)*100)/100,you=spot(room.querySelector('.tpYou'),q),b=s.birds[+room.dataset.bird];
    const cells=[...room.querySelectorAll('.tpPost')].map(el=>{const card=el.querySelector('.tpCard'),{now,drilled,next}=card.dataset;return {...spot(el,q),now:+now,drilled:+drilled,next,card:card.offsetTop/q}});
    const most=max(10,...cells.map(c=>c.now+1)),foot=round(cells[0].card-5*u),step=(foot-cells[0].y-13*u)/most;
    const posts=cells.map(c=>({x:round(c.x),y:round(c.y),w:round(c.w),h:round(c.h),foot,step,now:c.now,drilled:c.drilled,next:c.next}));
    const n=even(min(you.h*1.2,you.w*1.42)),base=round(you.y+you.h-3*u),x=round(you.x+you.w*.46);
    return {w,h,q,u,b,n,x,base,posts,lamp:{x:round(you.x+you.w-9*u),y:base+round(2*u)}};
  },
  gather({w,h,u,b,n,posts,lamp,base},get){
    const pose={elevation:.04,pivot:.8,action:'idle',frame:0,yaw:.5};
    const wall=get('lamplit',['door',w,h,u,{posts,lamp,floor:base}]),who=get('finale',['bird',S.likeness(b),pose,n,birdLook(u,1)]),cast=get('finale',['shade',S.likeness(b),pose,even(n*.8),1.5,2]);
    return wall&&who&&cast?{wall,who,cast}:null;
  },
  paint(g,L,t,still){
    const {n,x,base,u}=L.geo,{wall,who,cast}=L.art,lift=still||sin(t*1.5)<=.35?0:max(1,round(u*.6));
    if(L.key===lift)return;
    L.key=lift;
    g.drawImage(wall,0,0);
    g.globalAlpha=.55;g.drawImage(cast,x-round(cast.width/2)-round(n*.2),base-round(cast.height*.76));g.globalAlpha=1;
    g.drawImage(who,x-n/2,base-round(n*.8)+lift);
  }
});

// ---- Behind the canvas. Your bird waits in front of a sheet with a lamp behind
// it. Whoever the other club may send is only a shadow, since nobody knows yet.
kinds.push({room:'.tnRoom',scene:'.tnScene',
  plan(room,canvas,s){
    const {w,h,q}=fit(room,canvas),u=round(clamp(w/520,.6,3)*100)/100,mine=spot(room.querySelector('.tnYou'),q),box=spot(room.querySelector('.tnSheet'),q),b=s.birds[+room.dataset.bird];
    const names=[...room.querySelectorAll('.tnSheet li')].map(li=>({b:s.birds[+li.dataset.bird],x:(li.offsetLeft+li.offsetWidth/2)/q,w:li.offsetWidth/q,line:li.offsetTop/q}));
    const floor=round(names.length?names[0].line-2*u:box.y+box.h-24*u),sheet={x:round(box.x),y:round(box.y),w:round(box.w),h:floor-round(box.y)};
    const n=even(min(mine.h*1.2,mine.w*1.16));
    // At the start line a bigger shadow is a better score. Nothing is scored
    // here, so these are all one size.
    const size=even(min(sheet.h*1.1,...names.map(r=>r.w*1.5))),rivals=names.map((r,i)=>({...r,x:round(r.x),n:size,beat:i*2.1,yaw:-1.42+(i%3)*.14}));
    return {w,h,q,u,b,n,x:round(mine.x+mine.w/2),base:round(mine.y+mine.h-4*u),sheet,rivals,floor,hem:s.owners[+room.dataset.rival]?.scarf??null};
  },
  gather({w,h,u,b,n,sheet,rivals,floor},get){
    const wall=get('lamplit',['tent',w,h,u,{sheet,floor,lamps:rivals.map(r=>r.x)}]),who=b?get('finale',['bird',S.likeness(b),{elevation:.04,pivot:.8,action:'idle',frame:0,yaw:.62},n,birdLook(u,1)]):true;
    const casts=rivals.map(r=>get('finale',['shade',S.likeness(r.b),{elevation:.02,pivot:.8,action:'idle',frame:0,yaw:r.yaw},even(r.n*.86),1.16,1]));
    return wall&&who&&casts.every(Boolean)?{wall,who,casts}:null;
  },
  paint(g,L,t,still){
    const {n,x,base,u,b,sheet,rivals}=L.geo,{wall,who,casts}=L.art;
    // They shift their weight behind there, one at a time.
    const move=rivals.map(r=>still?0:round(sin(t*.9+r.beat)*1.6*u)),lift=still||sin(t*1.5)<=.35?0:max(1,round(u*.6)),key=[lift,...move].join();
    if(L.key===key)return;
    L.key=key;
    g.drawImage(wall,0,0);
    g.save();g.beginPath();g.rect(sheet.x,sheet.y+round(7*u),sheet.w,sheet.h-round(10*u));g.clip();g.globalAlpha=.8;
    rivals.forEach((r,i)=>{const c=casts[i];g.drawImage(c,r.x-round(c.width/2)+move[i],sheet.y+sheet.h-round(c.height*.755))});
    g.restore();
    if(b)g.drawImage(who,x-n/2,base-round(n*.8)+lift);
  }
});
// ---- Nobody has left yet, so there is a shadow by the lantern and no bird.
kinds.push({room:'.alRoom',scene:'.alScene',
  plan(room,canvas,s){
    const {w,h,q}=fit(room,canvas),u=round(clamp(w/300,.6,3)*100)/100,floor=round(h-15*u);
    return {w,h,q,u,floor,b:s.birds[+room.dataset.bird],n:even(h*.98),lamp:{x:round(w*.7),y:floor+round(2*u)}};
  },
  gather({w,h,u,floor,b,n,lamp},get){
    const wall=get('lamplit',['door',w,h,u,{posts:[],lamp,floor}]),cast=b?get('finale',['shade',S.likeness(b),{elevation:.03,pivot:.8,action:'idle',frame:0,yaw:-1.2},n,1.1,1]):true;
    return wall&&cast?{wall,cast}:null;
  },
  paint(g,L){
    const {w,floor,b}=L.geo,{wall,cast}=L.art;
    if(L.key)return;
    L.key=true;g.drawImage(wall,0,0);
    if(b){g.globalAlpha=.62;g.drawImage(cast,round(w*.36-cast.width/2),floor-round(cast.height*.755));g.globalAlpha=1}
  }
});
C.lamplit={fit,mount,open,add:kind=>kinds.push(kind),describe:()=>[...rooms].filter(L=>L.canvas.isConnected).map(L=>({room:L.kind.room,ready:!!L.start,dialog:!!L.room.closest('dialog'),posts:L.geo.posts,rivals:L.geo.rivals?.map(r=>r.b?.id),bird:L.geo.b?.id}))};
})();
