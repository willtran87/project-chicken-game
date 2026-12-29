// The Roost. A bird's family settles down for the night in the coop: its
// grandparents on the top perch, its parents below them, the bird itself by the
// lamp, and its own chicks in the straw. Whoever has retired is asleep. The name
// cards are laid out first, by story.js, and the coop is drawn to fit them.
(() => {
'use strict';
const C=CTL,U=C.ui,F=C.finaleArt,A=C.roostArt,S=C.studio,{clamp}=C.barnArt;
const {ceil,max,min,round,sin,sqrt}=Math,even=v=>max(2,round(v/2)*2);

// ---- Pictures come from the art workers, and are kept while a roost is open.
const store=new Map(),asked=new Set(),rooms=new Set();
let raf=0,rest=0,busy=false;
function picture(kind,args,needs){
  const key=kind+JSON.stringify(args),known=store.get(key);
  needs.add(key);
  if(known)return known;
  const keep=image=>{
    store.set(key,image);
    if(store.size>60)for(const [k,im] of store){if(store.size<=60)break;if(![...rooms].some(r=>r.needs.has(k))){store.delete(k);im.close?.()}}
  };
  const make=()=>{const c=(kind==='roost'?A:F).draw(args);keep(c);return c};
  if(S.strict())return make();
  if(asked.has(key))return null;
  asked.add(key);
  if(S.order('roost:'+key,kind,()=>args,image=>{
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

// ---- Where everything goes, in drawn pixels. A dialog may be scaled, and may
// still be opening, so nothing here asks where it is on the screen.
function plan(room,s){
  const canvas=room.querySelector('.rsScene'),W=room.offsetWidth,H=room.offsetHeight,holder=room.closest('dialog,#counter'),scale=(window.devicePixelRatio||1)*(parseFloat(holder&&getComputedStyle(holder).zoom)||1);
  const k=max(1,round(sqrt(innerWidth*innerHeight*(window.devicePixelRatio||1)**2/4e5))),q=k/scale,w=ceil(W/q),h=ceil(H/q);
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  canvas.style.width=w*q+'px';canvas.style.height=h*q+'px';
  const u=round(clamp(w/430,.45,3)*100)/100;
  const cells=[...room.querySelectorAll('.rsRow')].flatMap(row=>[...row.children].filter(li=>li.firstElementChild).map(li=>{
    const card=li.firstElementChild;
    return {row:row.dataset.row,id:+card.dataset.bird,x:round((li.offsetLeft+li.offsetWidth/2)/q),w:li.offsetWidth/q,top:li.offsetTop/q,line:round(card.offsetTop/q)};
  }));
  const star=cells.find(c=>c.row==='star'),kids=cells.filter(c=>c.row==='kids'),up=cells.filter(c=>c.row==='parents'||c.row==='elders'),drop=round(11*u);
  const birds=cells.map((c,i)=>{
    const b=s.birds[c.id],kid=c.row==='kids',y=c.line-(kid?round(3*u):drop),n=even(min((y-c.top)/(kid?.54:.56),c.w*(c.row==='star'?.8:1.3)));
    return {...c,b,n,y,asleep:!b||b.status!=='active'&&b.status!=='lot',side:c.x<w/2-2?1:c.x>w/2+2?-1:.7,beat:i*1.7};
  });
  const lines=row=>[...new Set(birds.filter(c=>c.row===row).map(c=>c.y))];
  const perches=['elders','parents','star'].flatMap(lines).map(y=>({y})),me=birds.find(c=>c.row==='star');
  const note=room.querySelector('.rsNote'),roof=round(note?(note.offsetTop+note.offsetHeight)/q+7*u:12*u),sill=up.length?perches[0].y-round(4*u):max(roof+30*u,star.top-6*u),tall=max(round(26*u),min(sill-roof,round(92*u))),wide=round(min(w*.62,300*u)),y=round(sill-tall);
  const r=round(tall*.31),pane=wide/max(2,round(wide/u/62)),glass={x:round((w-wide)/2),y,w:wide,h:tall,moon:{x:round(w/2+pane*(up.length?0:1)),y:round(y+tall*.48),r}};
  const beds=kids.length?lines('kids').map((y,i,all)=>({y:y-round(7*u),h:i<all.length-1?round(30*u):h-y+round(7*u)})):[{y:h-round(26*u),h:round(26*u)+2}];
  return {w,h,q,u,birds,beds,scene:{perches,posts:[round(w*.06),round(w*.94)],lamp:{x:round(min(w*.86,me.x+me.n*.4+13*u)),y:me.y+1},glass}};
}
// Who sleeps, who is awake, and which light falls on them.
const looks={
  star:u=>({shade:[.62,.4,.42],light:[1.16,1,.8],rim:[{from:[1,-.3],color:0xffd070,width:max(1,round(2*u)),power:.9,inner:.3}]}),
  parents:u=>({shade:[.42,.32,.5],light:[1,.84,.74],rim:[{from:[0,-1],color:0xa9bede,width:max(1,round(1.6*u)),power:.7,inner:.2}]}),
  elders:u=>({shade:[.3,.3,.56],light:[.68,.72,.98],rim:[{from:[0,-1],color:0xdfe8ff,width:max(1,round(1.8*u)),power:.85,inner:.25}]}),
  kids:u=>({shade:[.56,.38,.44],light:[1.08,.92,.76],rim:[{from:[0,-1],color:0xffc060,width:max(1,round(1.4*u)),power:.7,inner:.2}]})
};
// Someone whose page was lost is only a shape in the dark.
const nobody={id:1200,sex:'H',breed:0,color:2,owner:0,comb:0,tail:1},dark={shade:[.05,.05,.12],light:[.12,.13,.26],rim:[]};
function gather(L){
  const {geo,needs}=L,{w,h,u}=geo,wall=picture('roost',['room',w,h,u,geo.scene],needs),beds=geo.beds.map((b,i)=>picture('roost',['bed',w,b.h,u,geo.scene.lamp.x,3+i%3],needs));
  const who=geo.birds.map(c=>picture('finale',['bird',S.likeness(c.b||nobody),{elevation:.04,pivot:.8,action:'idle',frame:0,yaw:c.side*(c.row==='star'?.5:.42),expression:c.asleep?'asleep':undefined},c.n,c.b?looks[c.row](u):dark],needs));
  if(!wall||beds.some(b=>!b)||who.some(b=>!b))return null;
  return {wall,beds,who};
}
function paint(L,now){
  const g=L.canvas.getContext('2d',{alpha:false});
  if(!g)return true;
  L.art??=gather(L);
  if(!L.art)return false;
  const {geo,art}=L,{birds,beds,scene,w,u}=geo,still=!!U.prefs.calm||S.strict();
  g.imageSmoothingEnabled=false;
  if(!L.start){L.start=now;L.room.classList.add('set')}
  const t=(now-L.start)/1000,breath=c=>still||!c.asleep?0:sin(t*1.5+c.beat)>.35?max(1,round(u*.7)):0,key=birds.map(breath).join('');
  if(L.key===key)return still;
  L.key=key;
  g.drawImage(art.wall,0,0);
  birds.forEach((c,i)=>{
    const y=c.y+round((c.asleep?5:2)*u)+breath(c);
    g.drawImage(art.who[i],c.x-c.n/2,y-round(c.n*.8));
    // The perch runs in front of their feet.
    if(c.row!=='kids')g.drawImage(art.wall,c.x-c.n/2,c.y,c.n,round(8.5*u),c.x-c.n/2,c.y,c.n,round(8.5*u));
  });
  // The lantern stands in front of whoever is beside it.
  const {lamp}=scene,lw=round(22*u),lh=round(36*u);
  g.drawImage(art.wall,lamp.x-(lw>>1),lamp.y-lh,lw,lh,lamp.x-(lw>>1),lamp.y-lh,lw,lh);
  beds.forEach((b,i)=>g.drawImage(art.beds[i],0,b.y));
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
  for(const room of document.querySelectorAll('.rsRoom')){
    const canvas=room.querySelector('.rsScene');
    if([...rooms].some(L=>L.canvas===canvas)||!canvas?.getContext||!room.offsetWidth)continue;
    const L={room,canvas,needs:new Set()};
    L.geo=plan(room,U.s);rooms.add(L);
  }
  wake();
}
let late=0;
window.addEventListener('resize',()=>{cancelAnimationFrame(late);late=requestAnimationFrame(()=>{
  for(const L of rooms)if(L.canvas.isConnected)Object.assign(L,{needs:new Set(),art:null,start:0,key:null,geo:plan(L.room,U.s)});
  wake();
})});
C.roost={mount,describe:()=>[...rooms].filter(L=>L.canvas.isConnected).map(L=>({ready:!!L.start,dialog:!!L.room.closest('dialog'),q:L.geo.q,birds:L.geo.birds.map(({row,id,x,y,n,asleep})=>({row,id,x,y,n,asleep}))}))};
})();
