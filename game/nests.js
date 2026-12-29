// The nesting boxes. Every special type has a box on this wall. Its egg lies in
// the straw until you hatch one, and then your own first chick of that type
// looks out of it by lamplight. The name cards are laid out first, and the wall
// is drawn to fit them.
(() => {
'use strict';
const C=CTL,U=C.ui,F=C.finaleArt,A=C.nestArt,S=C.studio,{clamp}=C.barnArt,{esc,btn}=U;
const {ceil,floor,max,min,round,sin,sqrt,PI}=Math;
const even=v=>max(2,round(v/2)*2);

// The first one you hatched, or one like it if its page is gone from the book.
const like=i=>{
  const s=U.s,first=s.discoveries?.[i],b=first&&s.birds[first.bird];
  return b?.breed===i?b:{name:C.breeds[i][0],id:1200+i,sex:'H',breed:i,color:0,owner:0,comb:0,tail:1};
};
function page(){
  const found=U.s.discoveries||{},pinned=C.guide?.tracked?.();
  return `<div class="nbWall"><canvas class="nbScene" aria-hidden="true"></canvas><div class="typeGrid">${C.breeds.slice(1).map(([name,,recipe],j)=>{
    const i=j+1,first=found[i],b=first&&U.s.birds[first.bird],note=first?b?.breed===i?esc(b.name):'Hatched':pinned===i?'Pinned':'';
    return btn('effects:'+i,`<span class="nbCard"><b>${name}</b>${note?'<small>'+note+'</small>':''}</span>`,'typePick'+(first?' won':pinned===i?' pinned':''),false,name+(first?' · Hatched':'')+' · '+recipe);
  }).join('')}</div></div>`;
}

// ---- Pictures come from the art workers, and are kept until the size changes.
const store=new Map(),asked=new Set();
let live=null,raf=0,rest=0,busy=false;
function picture(kind,args){
  const key=kind+JSON.stringify(args),known=store.get(key);
  live.needs.add(key);
  if(known)return known;
  const keep=image=>{
    store.set(key,image);
    if(store.size>40)for(const [k,im] of store){if(store.size<=40)break;if(!live?.needs.has(k)){store.delete(k);im.close?.()}}
  };
  const make=()=>{const c=(kind==='nest'?A:F).draw(args);keep(c);return c};
  if(S.strict())return make();
  if(asked.has(key))return null;
  asked.add(key);
  if(S.order('nest:'+key,kind,()=>args,image=>{asked.delete(key);if(image)keep(image);else if(image===null&&live)make();wake()},'urgent'))return null;
  asked.delete(key);
  // Nobody to ask, so the page makes one itself each frame.
  if(busy)return null;
  busy=true;
  return make();
}

// ---- Where everything goes, in drawn pixels. The dialog may be scaled, and may
// still be opening, so nothing here asks where it is on the screen.
function plan(room){
  const canvas=room.querySelector('.nbScene'),W=room.offsetWidth,H=room.offsetHeight,scale=(window.devicePixelRatio||1)*(parseFloat(getComputedStyle(room.closest('dialog')).zoom)||1);
  const k=max(1,round(sqrt(W*H*scale*scale/1.35e5))),q=k/scale,w=ceil(W/q),h=ceil(H/q);
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  canvas.style.width=w*q+'px';canvas.style.height=h*q+'px';
  const cells=[...room.querySelectorAll('.typePick')].map((el,j)=>{
    const card=el.querySelector('.nbCard'),x=el.offsetLeft/q,y=el.offsetTop/q,cw=el.offsetWidth/q,floorY=card.offsetTop/q;
    return {i:j+1,on:el.classList.contains('won'),x:round(x),y:round(y),w:round(cw),floor:round(floorY)};
  });
  const u=round(clamp(cells[0].w/84,.45,4)*100)/100,pad=round(4*u);
  for(const c of cells)c.box={x:c.x+pad,y:c.y+pad,w:c.w-2*pad,h:c.floor-c.y-pad-round(u),on:c.on};
  return {w,h,q,u,cells};
}
const warm=u=>({shade:[.66,.42,.42],light:[1.14,.99,.8],rim:[{from:[0,-1],color:0xffd070,width:max(1,round(2*u)),power:.9,inner:.3}]});
function gather(){
  const {geo}=live,{w,h,u,cells}=geo,wall=picture('nest',['wall',w,h,u,cells.map(c=>c.box)]);
  const parts=cells.map(c=>{
    const {box:b}=c,tall=round(b.h*.3),seed=c.i%4,straw=picture('nest',['heap',b.w-round(4*u),tall,u,c.on,seed]);
    const n=c.on?even(min(b.h*1.16,b.w*1.12)):even(min(b.h*.74,b.w*.66));
    const who=c.on?picture('finale',['bird',S.likeness(like(c.i)),{elevation:.04,pivot:.8,action:'idle',frame:0,yaw:c.i%2?.42:-.42},n,warm(u)]):picture('nest',['egg',n,c.i]);
    return {c,n,straw,who,x:b.x+round(b.w/2),base:b.y+b.h-round(tall*(c.on?.3:.5))};
  });
  if(!wall||parts.some(p=>!p.straw||!p.who))return null;
  return {wall,parts};
}
// Lean something a row at a time, so its pixels stay square.
function lean(g,im,x,y,a){
  const {width:w,height:h}=im;
  for(let j=0,from=0;j<h;){
    const shift=round((h-j)*a);
    while(j<h&&round((h-j)*a)===shift)j++;
    g.drawImage(im,0,from,w,j-from,x+shift,y+from,w,j-from);from=j;
  }
}
function box(g,art,p,tilt=0){
  const {c,n,straw,who,x,base}=p,{x:bx,y:by,w:bw,h:bh}=c.box,u=live.geo.u;
  g.save();g.beginPath();g.rect(bx,by,bw,bh);g.clip();
  g.drawImage(art.wall,bx,by,bw,bh,bx,by,bw,bh);
  if(c.on)g.drawImage(who,x-n/2,base-round(n*.8));
  else{
    g.fillStyle='rgba(8,5,18,.45)';g.fillRect(x-round(n*.3),base-round(2*u),round(n*.6),round(4*u));
    lean(g,who,x-n/2,base-round(n*.93),tilt);
  }
  g.drawImage(straw,x-round(straw.width/2),by+bh-straw.height);
  g.restore();
}
function paint(now){
  busy=false;
  const L=live,g=L.canvas.getContext('2d',{alpha:false}),still=!!U.prefs.calm||S.strict();
  if(!g)return true;
  L.art??=gather();
  if(!L.art)return false;
  g.imageSmoothingEnabled=false;
  if(!L.start){
    L.start=now;L.room.classList.add('set');
    g.drawImage(L.art.wall,0,0);
    for(const p of L.art.parts)box(g,L.art,p);
  }
  if(still)return true;
  // Every so often somebody in there turns over.
  const eggs=L.art.parts.filter(p=>!p.c.on);
  if(!eggs.length)return true;
  const time=(now-L.start)/1000-1.2,beat=floor(time/2.3),t=time-beat*2.3,p=eggs[(beat*7+3)%eggs.length];
  if(time<0||t>.72){if(L.last){box(g,L.art,L.last);L.last=null}return false}
  L.last=p;box(g,L.art,p,.085*sin(t/.72*4*PI)*(1-t/.72));
  return false;
}
function wake(){if(live&&!raf){clearTimeout(rest);raf=requestAnimationFrame(tick)}}
function tick(now){
  raf=0;
  if(!live)return;
  if(!live.canvas.isConnected||!live.room.closest('dialog')?.open){live=null;for(const im of store.values())im.close?.();store.clear();return}
  if(paint(now)||document.hidden)return;
  if(live.last||!live.start)return wake();
  clearTimeout(rest);rest=setTimeout(wake,90);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
function mount(){
  const room=document.querySelector('#popup .nbWall'),canvas=room?.querySelector('.nbScene');
  if(!canvas?.getContext){live=null;return}
  live={room,canvas,needs:new Set()};
  live.geo=plan(room);
  if(!paint(performance.now()))wake();
}
let late=0;
function fit(){
  if(!live?.canvas.isConnected)return;
  Object.assign(live,{needs:new Set(),art:null,start:0,last:null,geo:plan(live.room)});
  wake();
}
window.addEventListener('resize',()=>{cancelAnimationFrame(late);late=requestAnimationFrame(fit)});
C.nests={page,mount,describe:()=>live?.canvas.isConnected?{ready:!!live.start,boxes:live.geo.cells.map(({i,on,box})=>({name:C.breeds[i][0],on,...box})),q:live.geo.q}:null};
})();
