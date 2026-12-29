// The Roost. A bird's family settles down for the night in the coop: its
// grandparents on the top perch, its parents below them, the bird itself by the
// lamp, and its own chicks in the straw. Whoever has retired is asleep. The name
// cards are laid out first, by story.js, and the coop is drawn to fit them.
(() => {
'use strict';
const C=CTL,S=C.studio,{clamp}=C.barnArt;
const {max,min,round,sin}=Math,even=v=>max(2,round(v/2)*2);

// ---- Where everything goes, in drawn pixels. A dialog may be scaled, and may
// still be opening, so nothing here asks where it is on the screen.
function plan(room,canvas,s){
  const {w,h,q}=C.lamplit.fit(room,canvas);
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
function gather(geo,get){
  const {w,h,u}=geo,wall=get('roost',['room',w,h,u,geo.scene]),beds=geo.beds.map((b,i)=>get('roost',['bed',w,b.h,u,geo.scene.lamp.x,3+i%3]));
  const who=geo.birds.map(c=>get('finale',['bird',S.likeness(c.b||nobody),{elevation:.04,pivot:.8,action:'idle',frame:0,yaw:c.side*(c.row==='star'?.5:.42),expression:c.asleep?'asleep':undefined},c.n,c.b?looks[c.row](u):dark]));
  if(!wall||beds.some(b=>!b)||who.some(b=>!b))return null;
  return {wall,beds,who};
}
function paint(g,L,t,still){
  const {geo,art}=L,{birds,beds,scene,w,u}=geo;
  const breath=c=>still||!c.asleep?0:sin(t*1.5+c.beat)>.35?max(1,round(u*.7)):0,key=birds.map(breath).join('');
  if(L.key===key)return;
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
}
C.lamplit.add({room:'.rsRoom',scene:'.rsScene',plan,gather,paint});
// One call from app.js looks for every lamplit room on the page.
C.roost={mount:C.lamplit.mount,describe:()=>C.lamplit.open('.rsRoom').map(L=>({ready:!!L.start,dialog:!!L.room.closest('dialog'),q:L.geo.q,birds:L.geo.birds.map(({row,id,x,y,n,asleep})=>({row,id,x,y,n,asleep}))}))};
})();
