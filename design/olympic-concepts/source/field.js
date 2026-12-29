// Concept 1. Every event is mown into one field of standing wheat, and you
// watch from the air. The sun is low, so the birds are small and their shadows
// are enormous. The shadows do the pulling. A bigger circle is a better chance.
(() => {
'use strict';
const {C,A,L,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,ink,hex,etch,frame,relight,shape,tug,jump,beast,put,haul,rope,page,ui}=RD,{P}=A;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,exp}=Math;
const ABOVE=1.08; // how steeply the camera looks down
// ---- The field. `cut(x,y)` is how far a point is inside something mown.
const crop=hex('5b3222 7f4a22 a56a24 c98a2c e0a436 f0ba46 fbcf5c ffe07c fff0a6'),stub=hex('8a5c3c b08356 cfa873 e3c48e f0d8a6 f8e7be fdf2d4 fffbe8');
const CROP=11;
function land(cut,{stripe=0,seed=1}={}){
  return etch(W,H,(x,y)=>{
    const d=cut(x,y),wob=2.2*(noise(x,y,5,seed)-.5)+1.4*(noise(x,y,2,seed+3)-.5);
    if(d+wob>0){
      // The far edge shows the standing crop side on. The near edge shades it.
      const wall=cut(x,y-CROP)+wob<=0,up=cut(x,y+8)+wob<=0,up2=cut(x,y+17)+wob<=0;
      if(wall){let k=0;while(k<CROP&&cut(x,y-k)+wob>0)k++;return ink(crop,.62-.5*(k/CROP)+(hash(x,floor(y/3),8)-.5)*.42,x,y,.9)}
      const u=x*cos(stripe)+y*sin(stripe),band=floor(u/22+100)%2;
      let v=.6+(band?.11:-.07)+(noise(x,y,9,5)-.5)*.2+(hash(floor(x+y*.2),floor(y/2),6)-.5)*.26;
      if(up)v-=.34;else if(up2)v-=.13;
      return ink(stub,clamp(v),x,y,.9);
    }
    // Ears lean with the wind, which rolls across the field in long swells.
    const r=x*.94+y*.34,swell=noise(x*.6+y*.8,y*1.5-x*.5,70,2)*.64+noise(x*.8+y*.3,y*1.3,31,4)*.36;
    const ear=noise(x*.55-y*.2,y*1.9+x*.35,5,7),tip=hash(floor((x+y*.4)/2),floor(y/3),7);
    let v=.34+.46*smooth(.15,.88,swell)+(ear-.5)*.26+.07*sin(r*.9)+(tip>.86?.16:tip<.1?-.13:0);
    // Wheel tracks, and poppies where the drill missed.
    const t=((r-46)%236+236)%236;if(t<4||t>17&&t<21)v-=.3;else if(t<7||t>14&&t<17)v+=.05;
    const poppy=hash(floor(x/3)*37+floor(y/3)*101,floor(x/3)^floor(y/3)*5,23);if(noise(x,y,24,21)>.85&&poppy>.82)return (x%3+y%3)%4===3?0x9c1f28:poppy>.9?0xf0452e:0xd8342c;
    return ink(crop,clamp(v),x,y,.55);
  });
}
const capsule=(x0,y0,x1,y1,r)=>(x,y)=>{const dx=x1-x0,dy=y1-y0,u=clamp(((x-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy||1));return r-hypot(x-x0-u*dx,y-y0-u*dy)};
const ring=(cx,cy,r)=>(x,y)=>r-hypot(x-cx,(y-cy)/.9);
const any=(...f)=>(x,y)=>max(...f.map(q=>q(x,y)));
// ---- Shadows. Each is the bird from the side, laid out flat and drawn long.
const LONG=2.35;
function layer(){return surface(W,H)}
function shade(g,b,x,y,k=1,flip=false,long=LONG,slant=0){
  g.save();g.translate(x,y);g.scale(flip?-k:k,k*long);g.transform(1,0,slant,1,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(b.cv,-b.n/2+b.x,-b.n*b.pivot+b.y);g.restore();
}
const inks={mine:[.27,.34,.58],theirs:[.5,.2,.36],plain:[.42,.3,.44]};
function dusk(g,cut,layers,soft=1){
  const maps=layers.map(([l,c,b=soft])=>[shape(l.canvas,1,b),inks[c]]);
  relight(g,(x,y)=>{
    const q=cut(x,y)>0?0:7; // standing wheat catches a shadow sooner
    let r=[1,1,1];
    for(const [s,c] of maps){const v=s.at(x+s.pad,y+s.pad-q);if(v>0)r=r.map((n,i)=>n*mix(1,c[i],v))}
    return r;
  });
}
// ---- Things that stand in the field, with the shadow each one throws.
const props=new Map();
function thing(key,k,make){
  const id=key+k;if(props.has(id))return props.get(id);
  const draw=(elevation,light)=>{const w=A.world(220,220,{scale:1,elevation});make(w.at(110,150,0,k));return w.draw(light)};
  const o={top:draw(ABOVE),side:draw(.06)};props.set(id,o);return o;
}
function set(list,g,l){for(const [t,x,y] of list){l.save();l.translate(x,y);l.scale(1,LONG*1.05);l.drawImage(t.side,-110,-150);l.restore()}
  return ()=>{for(const [t,x,y] of [...list].sort((a,b)=>a[2]-b[2]))g.drawImage(t.top,round(x-110),round(y-150))}}
const bales=(n=0)=>thing('bales'+n,1.5,s=>{RD.bale(s.at?s:s);if(n){RD.bale(s.sub(19,0,2,.12));if(n>1)RD.bale(s.sub(8,11,0,-.1))}});
const oak=(n=1)=>thing('oak'+n,2.1*n,s=>A.tree(s,3,false,true));
const day={shade:[.74,.62,.82],light:[1.14,1.04,.86],rim:[{from:[0,.95],color:0xffe6a0,width:2,power:.8,inner:.3}]};
// Birds in the field, and the flock along its near edge.
function bird(g,l,who,x,y,n,pose,flip,k=1,slant=0){
  const top=beast(who,n,{...pose,elevation:ABOVE},day),side=beast(who,n*1.5,{...pose,elevation:.06},{});
  shade(l,side,x,y,k/1.5,flip,LONG,slant);
  const s={x:x+(flip?-1:1)*(side.beak[0]+slant*side.beak[1])*k/1.5,y:y+side.beak[1]*k/1.5*LONG};
  return {draw:()=>put(g,top,x,y,flip),shadow:s};
}
const looks=[{color:1,scarf:3,sex:'H',comb:1,tail:0},{color:3,scarf:4,sex:'H',comb:0,tail:1},{color:0,scarf:6,sex:'R',comb:2,tail:1},{color:2,scarf:2,sex:'H',comb:1,tail:1},{color:1,scarf:7,sex:'R',comb:0,tail:1}];
function flock(g,l,spots){
  return spots.map(([x,y,i])=>bird(g,l,{owner:1,...looks[i%5]},x,y,50,{yaw:PI+(i%3-1)*.4,frame:i%4},false,1));
}
// ---- The tug of war.
const MID=360,STEP=25,ROW=276;
const calls=[[150,388,46],[360,388,60],[570,388,51]];
const arena=any(capsule(70,240,650,240,54),...calls.map(([x,y,r])=>ring(x,y,r)),capsule(150,388,190,280,6),capsule(360,388,360,280,6),capsule(570,388,530,280,6));
function tugOfWar(pulled){
  const g=frame(),mark=pulled?-1:0,cut=pulled?capsule(70,268,650,268,62):arena,knot=MID+mark*STEP+(pulled?-3:0),row=pulled?308:ROW;
  g.drawImage(land(cut,{stripe:0}),0,0);
  // Chalk: the middle, and a line each side to be dragged over.
  const chalk=(x,c,w=3)=>{for(let j=row-100;j<row+22;j++)if(cut(x,j-CROP)>2&&cut(x,j)>3&&(w>2||hash(x,j,3)>.12))box(g,c,x-floor(w/2)+(hash(x,j,4)>.85),j,w,1)};
  for(let i=-3;i<=3;i++)i%3?chalk(MID+i*STEP,'#fff3cf',1):chalk(MID+i*STEP,i<0?'#1389b0':i>0?'#d8362c':'#fffbea',i?4:2);
  const mine=layer(),theirs=layer(),plain=layer();
  const lean=pulled?[5,4.4,1.2,2.4]:[1.6,1.4,1.6,1.4],f=pulled?[3,5,1,2]:[0,0,0,0],n=128;
  const team=[['barnaby',knot-190,row-8,lean[0],f[0],0],['mabel',knot-96,row,lean[1],f[1],0],['porridge',knot+96,row,lean[2],f[2],1],['toffee',knot+190,row-8,lean[3],f[3],1]]
    .map(([who,x,y,l,fr,r])=>bird(g,r?theirs:mine,who,x,y,n,{...haul(l,fr,who==='toffee'),yaw:1.5},!!r,1,l*.075));
  // The rope's own shadow runs from beak to beak.
  const at=k=>team[k].shadow,sag=pulled?2:10,line=(l,a,b)=>rope(l,a,b,{sag,w:5}),tie={x:knot,y:(at(1).y+at(2).y)/2+sag*.8};
  line(mine,at(0),at(1));line(mine,at(1),tie);line(theirs,tie,at(2));line(theirs,at(2),at(3));
  plain.fillStyle='#000';plain.fillRect(knot-8,tie.y-6,16,12);plain.beginPath();plain.moveTo(knot-9,tie.y+4);plain.lineTo(knot+9,tie.y+4);plain.lineTo(knot+9,tie.y+44);plain.lineTo(knot,tie.y+34);plain.lineTo(knot-9,tie.y+44);plain.fill();
  const show=set([[bales(2),38,104],[bales(1),676,404],[oak(1.2),700,140],[oak(.9),14,446],[oak(1),722,232]],g,plain);
  const crowd=flock(g,plain,pulled?[[54,354,0],[98,358,1],[142,361,2],[232,363,3],[276,364,4],[322,364,0],[406,364,1],[448,364,2],[492,363,3],[586,360,4],[630,357,1],[670,352,2]]
    :[[44,322,0],[82,328,1],[232,330,2],[266,334,3],[454,334,4],[488,330,1],[640,328,0],[676,322,3]]);
  dusk(g,cut,[[mine,'mine'],[theirs,'theirs'],[plain,'plain']]);
  show();
  const b=team.map(t=>t.draw()),m={x:knot,y:(b[1].y+b[2].y)/2+3};
  rope(g,b[0],b[1],{sag:3});rope(g,b[1],m,{sag:2});rope(g,m,b[2],{sag:2});rope(g,b[2],b[3],{sag:3});
  box(g,'#762433',knot-6,m.y-5,12,20);box(g,'#ef3027',knot-5,m.y-4,10,18);box(g,'#ff8252',knot-5,m.y-4,2,18);box(g,'#ffd35a',knot-6,m.y-5,12,5);
  if(pulled){const r=rng(5);for(let i=0;i<150;i++){const t=[knot-190,knot-96,knot+96,knot+190][i%4],a=r(),x=t+(r()-.2)*64*(i%4<2?1:-.7),y=row-2-r()*12;box(g,['#fff0c4','#f0cf90','#d9ae6c'][i%3],x,y,1+(r()<.35),1+(r()<.35))}}
  crowd.forEach(c=>c.draw());
  relight(g,(x,y)=>{const v=smooth(0,450,y);return [mix(.9,1.06,v),mix(.86,1,v),mix(.94,.9,v)]});
  L.vignette(g,W,H,.34);
  return g;
}
const css=`#concept .mark{transform:translate(-50%,0);font:400 24px/1 var(--display);color:#fff6da;paint-order:stroke;-webkit-text-stroke:7px #33140f}
#concept .call{transform:translate(-50%,-50%);text-align:center;color:#33140f}
#concept .call b{display:block;font:400 var(--n)/1 var(--display)}#concept .call span{font:400 26px/1.15 var(--display)}#concept .call small{display:block;font:400 20px/1.3 var(--display);color:#5c2616}`;
const side=(name,x,y,mine,small='')=>`<div class="side at cap ${mine?'':'r'}" style="--c:${mine?'#1c9db8':'#e0453c'};${mine?'left':'right'}:${x}px;top:${y}px">${name}${small?`<small>${small}</small>`:''}</div>`;
// ---- Flight School. The gap between a bird and her shadow is her height.
const X0=134,PER=27;
function flight(){
  const strip=any(capsule(60,356,690,356,40),ring(X0+16*PER,356,46)),g=frame(),metre=9.6,x=X0+metre*PER,ground=362;
  g.drawImage(land(strip,{stripe:0,seed:4}),0,0);
  for(let m=0;m<=20;m++){const X=X0+m*PER,five=m%5===0;for(let j=five?318:380;j<395;j++)if(strip(X,j)>3&&strip(X,j-CROP)>2)box(g,m?'#fffbea':'#d8362c',X-(five?1:0),j,five?3:1,1)}
  // Where a clean landing would come down.
  g.drawImage(etch(76,68,(i,j)=>{const d=hypot(i-38,(j-34)/.9);return d>31&&d<34||d>13&&d<16?0x1389b0:-1}),X0+16*PER-38,322);
  const mine=layer(),plain=layer(),wings={action:'crest',motion:{pitch:-.02,rise:0,feet:10,spread:2.42,bank:.1,dip:0,look:-.08,tuck:1,gape:2}};
  const sock=thing('sock',1.8,s=>{s.drum(P.white,0,24,0,48,1.5);for(let i=0;i<6;i++)s.drum(i%2?P.white:P.tile,5+i*6,46-i*.5,0,6.2,5-i*.5,5-i*.5,.6,0,0,PI/2)});
  const ramp=thing('ramp',1.6,s=>{for(let i=0;i<9;i++){const h=3+i*2.3;s.box(i%2?P.wood:P.oak,-28+i*6.4,h/2,0,6.4,h,27,.7)}});
  const show=set([[ramp,82,372],[bales(2),40,206],[bales(1),672,176],[sock,622,306],[oak(1.1),706,112],[oak(1),4,120],[oak(1.1),716,450]],g,plain);
  const crowd=flock(g,plain,[[96,424,0],[140,428,1],[196,430,2],[262,430,3],[304,432,4],[372,430,0],[418,430,2],[482,430,3],[526,428,1],[592,426,4],[636,424,0]]);
  const above=beast('mabel',196,{...wings,yaw:1.4,elevation:ABOVE},day),side=beast('mabel',240,{...wings,motion:{...wings.motion,spread:.2},yaw:1.36,elevation:.06},{});
  // Low sun gives her the wings the whistle does in a race.
  const sx=x+34,sy=ground-116,k=1.42,quill=C.barnArt.draw(['shade','wings',1,3]);
  shade(mine,side,sx,sy,1,false,1.24);
  mine.save();mine.translate(sx-20,sy-86);mine.scale(k,k*1.02);mine.imageSmoothingEnabled=true;mine.imageSmoothingQuality='high';mine.drawImage(quill,-128,-112,240,158);mine.restore();
  dusk(g,strip,[[mine,'mine',1],[plain,'plain']]);show();crowd.forEach(c=>c.draw());
  // The air she has just been through.
  for(let i=0;i<9;i++){const u=i/9,w=16+u*22,X=x-74-i*24,Y=ground-52+u*u*66+(i%3-1)*8;g.globalAlpha=.75*(1-u);box(g,'#fffbe6',X-w,Y,w,2)}g.globalAlpha=1;
  put(g,above,x,ground-34);
  relight(g,(X,y)=>{const v=smooth(0,450,y);return [mix(.9,1.06,v),mix(.86,1,v),mix(.94,.9,v)]});L.vignette(g,W,H,.34);
  return g;
}
Object.assign(RD.shots,{
  '1-choose':()=>page(tugOfWar(false),ui.title('Tug of War','Pull 1 of 5')+ui.out()+side(tug.mine+' '+ui.pips(tug.grip),20,86,true,'Grip')+side(tug.theirs+' '+ui.pips(tug.grip),20,86,false,'May brace · 60%')+
    tug.calls.map((c,i)=>{const [x,y,r]=calls[i];return `<div class="call at" style="left:${x*2}px;top:${y*2+7}px;--n:${round(r*.94)}px"><span>${c.name}</span><b>${c.odds}%</b><small>Grip ${c.grip} left</small></div>`}).join(''),css),
  '1-play':()=>page(tugOfWar(true),ui.title('Tug of War','Pull 1 of 5')+side('Steady pull',20,86,true)+side('Brace',20,86,false)+ui.skip+
    `<div class="big at" style="left:720px;top:762px">You gain a mark</div><div class="line at" style="left:720px;top:842px">A steady pull beats a brace</div>`,css),
  '1-flight':()=>page(flight(),ui.title('Flight School','Jump 1 of 3')+side('Mabel',20,86,true,'Flap at the top')+side('Tailwind',20,20,false,'1 m/s')+ui.skip+
    [0,5,10,15,20].map(m=>`<div class="mark at" style="left:${(X0+m*PER)*2}px;top:792px">${m} m</div>`).join('')+
    `<div class="big at" style="left:${(X0+9.6*PER)*2-210}px;top:606px">9.6 m</div>`,css)
});
Object.assign(RD,{field:{land,capsule,ring,any,layer,shade,dusk,bird,flock,set,bales,oak,day,side,css,ABOVE,LONG}});
})();
