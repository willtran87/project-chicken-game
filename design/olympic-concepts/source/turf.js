// Concept 2. The ground is cut open like a slice of cake. The match is played
// on top, and the moles have the best seats in the county, underneath it. Each
// call is a burrow, and the roomier the burrow, the better your chance.
(() => {
'use strict';
const {C,A,L,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,ink,hex,etch,frame,relight,lit,prop,tug,jump,beast,put,haul,rope,page,ui}=RD,{P}=A;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,exp}=Math;
const TOP=214;
const soil=hex('150a12 22101a 341a1c 4a2722 623628 7d4a30 9a623c b8804e d6a266'),den=hex('2a1016 451c18 6b3018 954a1e bd6a28 de9036 f3b850 ffdb80 fff2b8');
const sky=hex('4f8fc0 63a4cd 7db9d8 9accdf b9dee2 d6ebdc eef0cf fbeabb');
const daylight={shade:[.74,.66,.86],light:[1.12,1.04,.92],rim:[{from:[-.6,-.75],color:0xfff0b8,width:3,power:.75,inner:.4}]};
const lampshade=(k=1)=>({shade:[.62*k,.38*k,.34*k],light:[1.3*k,.98*k,.66*k]});
// ---- The country above: farmland and hedges, and nothing taller than a barn.
function above(g){
  g.drawImage(etch(W,TOP+8,(x,y)=>ink(sky,clamp(y/150+(noise(x,y*2.4,70,3)-.5)*.1),x,y,.8)),0,0);
  L.cumulus(g,120,64,.62,['#fffbea','#f3ecdc','#dbe2e2','#c2d8e2'],4);L.cumulus(g,520,44,.5,['#fffbea','#f3ecdc','#dbe2e2','#c2d8e2'],9);L.cumulus(g,676,86,.42,['#fffbea','#f3ecdc','#dbe2e2','#c2d8e2'],12);
  const rows=[[132,'a9cba2 bcd59c d8dc8e e8d485',.9,1],[150,'7fb486 9ac47c c8cc6c dcb75c',1,2],[172,'5a9c66 77b35c 9fbd54 c9a64a',1.1,3]];
  for(const [y0,cols,k,n] of rows){
    const c=hex(cols),line=x=>y0+5*sin(x/90*k+n*2)+4*sin(x/37+n);
    g.drawImage(etch(W,TOP+8,(x,y)=>{const e=line(x);if(y<e)return -1;const f=floor((x+(y-e)*2.4*(n%2?1:-1))/(74+n*22)+n*3.3),d=y-e;
      if(d<2.2+2*hash(floor(x/4),n,2))return [0x5f9a78,0x3f7f56,0x2a6440][n-1];
      const m=((x+(y-e)*2.4*(n%2?1:-1))/(74+n*22)+n*3.3)%1;if(m<.03*(4-n))return [0x5f9a78,0x3f7f56,0x2a6440][n-1];
      return ink(c,clamp(.15+.8*hash(f,n,5)+.1*sin((x*.6+y)*1.3)),x,y,.6)}),0,0);
  }
  const far=lit(prop('farmstead',260,200,w=>{C.farmArt.barn(w.at(96,150,.5,.62));C.farmArt.silo?.(w.at(150,146,0,.62));A.tree(w.at(30,152,0,1),2);A.tree(w.at(190,152,0,1.1),5)},{elevation:.14}),()=>[.94,.95,1]);
  g.drawImage(far,410,28);
  // The rope-side fence, and the birds who bought ordinary tickets.
  const stand=prop('stand',W,130,w=>{const {at}=w;for(let i=0;i<30;i++)A.hedge(at(i*25,76,0,1.2),i+3,i%2?P.leaf:P.moss);for(let i=0;i<23;i++)if(abs(i-11)>1)A.spectator(at(18+i*31,98,0,1.12),i*5+2);A.fence(at(0,108),30,24);
    for(let i=0;i<=6;i++){const pole=at(i*120,106);pole.drum(P.oak,0,30,0,60,1.8);if(i<6)A.bunting(pole.sub(0,58,0),10,120,i<3?P.teal:P.wine)}},{elevation:.2});
  g.drawImage(stand,0,TOP-112);
}
const edge=x=>TOP+2.4*sin(x/61)+1.6*sin(x/23+2);
// ---- Rooms in the earth. Each has a lamp, and light only reaches so far.
const inside=(r,x,y)=>{const n=(noise(x,y,9,4)-.5)*7+(noise(x,y,3,5)-.5)*3;return r.run?min(r.h-abs(y-r.y-3*sin(x/47)),x-r.x0,r.x1-x)+n:(1-hypot((x-r.x)/r.rx,(y-r.y)/r.ry))*min(r.rx,r.ry)+n};
function earth(rooms,lamps){
  return etch(W,H-TOP+6,(x,j)=>{
    const y=j+TOP-4,e=edge(x),d=y-e;if(d<0)return -1;
    // Turf, then a root mat, then soil that turns to clay.
    if(d<5+3*hash(x,1,3))return ink(hex('1f5a34 2f7a3c 4d9c42 78bd4c a9d85c'),clamp(.9-d*.12+(hash(x,floor(y/2),2)-.5)*.5),x,y,.6);
    let best=-99,room;for(const r of rooms){const v=inside(r,x,y);if(v>best){best=v;room=r}}
    let glow=0;for(const [X,Y,p] of lamps)glow+=p*exp(-hypot(x-X,(y-Y)*1.15)/54);
    if(best>0){
      const deep=clamp(best/16),back=noise(x,y,12,7),floorish=inside(room,x,y+9)<=0;
      let v=.1+glow*.74*(room.dim||1)*(.78+back*.4)-(1-deep)*.12;if(floorish)v+=.1;
      if((x*3+y*5+floor(noise(x,y,20,8)*40))%47<2)v-=.12;
      return ink(den,clamp(v),x,y,.8);
    }
    const layer=y+7*noise(x,y,60,11)+2*sin(x/19),band=layer>TOP+150?.13:layer>TOP+84?.06:0;
    let v=.24+band+(noise(x,y*1.4,14,12)-.5)*.26+(noise(x,y,4,13)-.5)*.2+(hash(floor(x/2),floor(y/2),14)-.5)*.1;
    v+=.3*exp(-d/20);if(best>-5)v+=.12+glow*.3;v+=glow*.16*exp(best/18);
    return ink(soil,clamp(v),x,y,.8);
  });
}
// Stones, roots and things that people have lost.
function buried(g,rooms,seed=3){
  const r=rng(seed),clear=(x,y,m)=>rooms.every(q=>inside(q,x,y)<-m);
  for(let i=0;i<74;i++){const x=r()*W,y=TOP+26+r()*204,s=2+r()*6;if(!clear(x,y,s+5))continue;oval(g,'#1a0d14',x,y+1,s+1,s*.7+1);oval(g,'#5a4a50',x,y,s,s*.7);oval(g,'#8b7672',x-s*.2,y-s*.2,s*.62,s*.36);if(s>5)oval(g,'#bca596',x-s*.3,y-s*.3,s*.26,s*.14)}
  for(let i=0;i<64;i++){let x=r()*W,y=edge(x)+6,a=PI/2+(r()-.5);const n=9+r()*34;for(let j=0;j<n&&clear(x,y,2);j++){box(g,j<n*.5?'#c99b63':'#9b6c45',x,y,j<n*.3?2:1,1);a+=(r()-.5)*.5;x+=cos(a);y+=max(.4,sin(a))}}
}
const veg=(kind,big=1)=>prop('veg'+kind+big,80,120,w=>{const s=w.at(40,40,0,big);
  if(kind==='carrot'){for(let i=0;i<10;i++)s.drum(P.pumpkin,0,-3-i*4,0,4.4,7.4-i*.68,7.4-i*.68,1);for(let i=0;i<7;i++){const a=(i-3)*.24;s.beam(P.leaf,[0,0,0],[sin(a)*18,cos(a)*22,(i%2)*3],1.8);s.ball(P.lime,sin(a)*18,cos(a)*22,(i%2)*3,3.4,4.6,2.4,.8)}}
  else{s.ball(kind==='beet'?P.wine:P.white,0,-10,0,12,11,11,1);s.ball(kind==='beet'?P.wine:P.violet,0,-4,0,10,6,9,1);s.beam(kind==='beet'?P.wine:P.white,[0,-18,0],[1,-32,0],2);for(let i=0;i<5;i++){const a=(i-2)*.34;s.beam(P.wine,[0,0,0],[sin(a)*13,cos(a)*15,0],1.6);s.ball(P.leaf,sin(a)*17,cos(a)*21,0,5.4,8.4,2.4,.9,0,0,-a)}}},{elevation:.05});
// ---- A mole: velvet, a pink nose, spades for hands, and a scarf for best.
const velvet=A.ramp('17121f 211a2c 2d2439 3a3047 4a3d58 5f506c 7b6a84 a08da3 cbbac6');
const moles=new Map();
function mole(pose='sit',{yaw=.3,k=1,scarf=P.wine,look=1,flag=false}={}){
  const id=[pose,yaw,k,look,flag,P.wine===scarf?1:P.teal===scarf?2:3].join();if(moles.has(id))return moles.get(id);
  const w=A.world(120,130,{scale:1,elevation:.1}),s=w.at(60,112,yaw,1.42*k),fur=velvet,skin=P.pink,lean={brace:-.34,pull:-.3}[pose]||0;
  const b=s.sub(0,0,0,0,1,0,0),at=(x,y)=>[x*cos(lean)+(y-6)*sin(lean),6+(y-6)*cos(lean)-x*sin(lean)],ball=(m,x,y,z,...r)=>{const [X,Y]=at(x,y);b.ball(m,X,Y,z,...r)};
  ball(fur,0,13,0,13.4,14.4,12,1.6);ball(fur,2,27,0,11,10.4,10.4,2);
  // A long snout with a star of whiskers, and eyes no bigger than seeds.
  ball(fur,10,26.4,0,8.4,5.6,6,1.6);ball(fur,16.4,27.4,0,6,3.8,4.2,1.6);ball(skin,22.6,28.6,0,3,2.8,3.2,2.4);
  for(const z of [-1,1]){ball(P.white,9.6,32.2,z*6,1.9,2,1.5,2);ball(P.iron,10.6,32.2,z*6.8,1.1,1.3,1,3)}
  {const [X,Y]=at(1,20);b.drum(scarf,X,Y,0,4,11.6,11.2,1.2,0,0,-lean)}
  const hands={sit:[[13,15,7],[13,15,-7]],cheer:[[7,41,13],[7,41,-13]],brace:[[14,22,8],[14,22,-8]],pull:[[20,19,3],[23,20,-3]],heave:[[4,44,9],[4,44,-9]],lamp:[[15,17,8],[10,44,-9]]}[pose];
  hands.forEach(([x,y,z],i)=>{const [X,Y]=pose==='pull'||pose==='brace'?at(x,y):[x,y],[sx,sy]=at(3,20);b.beam(fur,[sx,sy,z>0?9:-9],[X,Y,z],4.4);b.ball(skin,X+1,Y,z,3.4,5,4.4,1.4);for(const q of [-1,0,1])b.ball(P.white,X+3,Y+3.4,z+q*2.4,1,1.8,.9,1.4)});
  for(const z of [-6,6])b.ball(skin,4+(pose==='brace'?7:0),1.8,z,6.4,2.2,3.6,1);
  if(pose==='heave'&&flag){b.beam(P.white,[4,34,0],[4,96,0],1.5);for(let i=0;i<8;i++)b.box(i>>1&1?P.white:P.teal,8+i*4,84+sin(i*.9)*1.8,0,4.2,20,1.4,.3)}
  else if(pose==='heave'){b.ball(P.white,4,59,0,15,13,14,1);b.ball(P.violet,4,66,0,12.6,7,12,1);for(const q of [-1,0,1]){b.beam(P.leaf,[4,72,0],[4+q*9,85,0],1.8);b.ball(P.lime,4+q*10,87,0,4,6,2.4,.8)}}
  if(pose==='brace')b.beam(P.oak,[-24,2,0],[-10,28,0],4);
  if(pose==='lamp'){b.beam(P.iron,[10,44,-9],[17,52,-9],1.1);b.drum(P.iron,17,50,-9,1.6,3.6,3.6,.5);b.ball(P.amber,17,45,-9,3.8,4.4,3.8,4);b.drum(P.iron,17,40,-9,1.8,4,4,.5)}
  const o=w.draw({sun:C.daylight.sunAt(-2.1,.8,.1)});moles.set(id,o);return o;
}
function sit(g,x,y,pose,o={},v=1){const cv=lit(mole(pose,o),()=>[1.2*v,.98*v,.82*v]);g.save();if(o.flip){g.translate(round(x)*2,0);g.scale(-1,1)}g.drawImage(cv,round(x-60),round(y-112));g.restore()}
function lantern(g,x,y,p=1){L.glow(g,x,y,60*p,0xff9a34,.5);L.glow(g,x,y,20*p,0xffe9a0,.9);box(g,'#2a1016',x-4,y-7,8,13);box(g,'#ffd878',x-3,y-5,6,9);box(g,'#fff7d0',x-1,y-4,2,6);box(g,'#2a1016',x-1,y-12,2,5)}
// ---- The tug of war.
const MID=360,STEP=26,HALL={run:true,x0:26,x1:694,y:286,h:27};
const calls=[{x:122,y:386,rx:88,ry:45},{x:360,y:386,rx:114,ry:58},{x:598,y:386,rx:96,ry:50}];
const shafts=[{x:122,y:334,rx:13,ry:34},{x:360,y:326,rx:14,ry:30},{x:598,y:332,rx:13,ry:32}];
function marks(g,at,n){
  for(let i=-n;i<=n;i++){const x=MID+i*STEP,on=i===at,c=i===-n?'#1c9db8':i===n?'#e0453c':'#f3dfb0',y=edge(x);box(g,'#2a1016',x-3,y+3,6,34);box(g,c,x-2,y+4,4,32);box(g,'#fffbe6',x-2,y+4,1,32);box(g,'#2a1016',x-1,y+37,3,4);if(on)L.glow(g,x,y+24,26,0xffd060,.7)}
}
function sod(g,seed,x0,x1,n){const r=rng(seed);for(let i=0;i<n;i++){const x=x0+r()*(x1-x0),y=TOP-1-r()*17;box(g,['#4a2722','#7d4a30','#b8804e','#78bd4c'][i%4],x,y,1+floor(r()*3),1+floor(r()*2))}}
function tugOfWar(pulled){
  const g=frame(),at=pulled?-1:0,knot=MID+at*STEP,rooms=pulled?[HALL]:[HALL,...calls,...shafts];
  const spots=pulled?[[knot,282,1.5],[90,276,1],[630,276,1],[200,280,.8],[520,280,.8]]:[[knot,282,1.15],[96,274,.95],[624,274,.95],[230,280,.7],[490,280,.7],[60,372,.95],[272,366,1.25],[528,368,1]];
  above(g);
  // Feet dig in below the turf, so the birds are drawn before the ground.
  const lean=pulled?[5,4.6,1.4,2.6]:[2,1.7,2,1.7],f=pulled?[3,5,1,2]:[0,0,0,0],n=196,feet=TOP+7;
  L.glow(g,360,130,300,0xfff0c0,.25);
  const b=[['barnaby',knot-214,lean[0],f[0],0],['mabel',knot-108,lean[1],f[1],0],['porridge',knot+108,lean[2],f[2],1],['toffee',knot+214,lean[3],f[3],1]].map(([who,x,l,fr,r],i)=>put(g,beast(who,n,haul(l,fr,who==='toffee'&&pulled),daylight),x,feet,!!r));
  const m={x:knot,y:(b[1].y+b[2].y)/2+(pulled?3:9)};
  rope(g,b[0],b[1],{sag:pulled?2:8,w:5});rope(g,b[1],m,{sag:3,w:5});rope(g,m,b[2],{sag:3,w:5});rope(g,b[2],b[3],{sag:pulled?2:8,w:5});
  for(let i=0;i<44;i++){const w=i>34?11-(i-34)*.7:11;box(g,'#762433',m.x-w-1,m.y+i,w*2+2,1);box(g,'#ef3027',m.x-w,m.y+i,w*2,1);box(g,'#ff8252',m.x-w,m.y+i,3,1)}box(g,'#762433',m.x-9,m.y-7,18,13);box(g,'#ffd35a',m.x-7,m.y-5,14,9);
  g.drawImage(earth(rooms,spots),0,TOP-4);buried(g,rooms);
  for(const [k,x,s] of [['carrot',18,.9],['beet',42,.9],['carrot',704,1],['turnip',680,.9]])g.drawImage(veg(k,s),round(x-40),round(edge(x)-38));
  for(let x=0;x<W;x+=3){const h=2+hash(x,3,8)*6;stroke(g,['#2f7a3c','#5fae45','#9fd05a'][floor(hash(x,4,8)*3)],x,edge(x)+2,x+(hash(x,5,8)-.5)*5,edge(x)-h,1)}
  if(pulled){sod(g,4,knot-250,knot-60,60);sod(g,5,knot+80,knot+190,30)}
  marks(g,at,3);
  const mood=pulled?'cheer':'sit';
  [[70,1.0],[142,.9],[196,.98],[262,.88]].forEach(([x,k],i)=>sit(g,x,310,pulled||i===2?mood:'sit',{yaw:.35,k:k*.68,scarf:i%2?P.teal:P.wine},.96));
  [[650,1],[578,.9],[524,.98],[458,.88]].forEach(([x,k],i)=>sit(g,x,310,'sit',{yaw:.35,k:k*.68,flip:true,scarf:i%2?P.wine:P.teal},pulled?.72:.96));
  sit(g,knot-13,311,'lamp',{yaw:.1,k:.78,scarf:P.amber},1.06);
  for(const [x,y,p] of spots.slice(1,pulled?5:3))lantern(g,x,y-(pulled&&p<1?8:4),.8*p);
  if(!pulled){calls.forEach((c,i)=>{const [x,y]=spots[5+i];lantern(g,x-6,y-22,.9);sit(g,c.x-c.rx*.52,c.y+c.ry*.74,['brace','pull','heave'][i],{yaw:.25,k:[.84,.98,.74][i],scarf:P.teal},1.08)})}
  L.vignette(g,W,H,.32);return g;
}
const css=`#concept .call{text-align:center;color:#fff3cf;text-shadow:0 3px #2a1016;transform:translate(-50%,-50%)}
#concept .call b{display:block;font:400 var(--n)/1 var(--display);color:#ffe28a}#concept .call span{font:400 26px/1.15 var(--display)}#concept .call small{display:block;font:400 20px/1.3 var(--display);color:#ffd9a0}
#concept .mark{transform:translate(-50%,0);font:400 24px/1 var(--display);color:#fff6da;text-shadow:0 3px #2a1016}`;
const side=(name,x,y,mine,small='')=>`<div class="side at cap ${mine?'':'r'}" style="--c:${mine?'#1c9db8':'#e0453c'};${mine?'left':'right'}:${x}px;top:${y}px">${name}${small?`<small>${small}</small>`:''}</div>`;
// ---- Flight School. The best seat is wherever she comes down.
const X0=132,PER=27,RISE=58;
function flight(){
  const g=frame(),metre=9.6,x=X0+metre*PER,land=X0+16*PER,run={run:true,x0:-20,x1:W+20,y:296,h:29},hole={x:land,y:246,rx:15,ry:42},rooms=[run,hole];
  const spots=[[x-26,292,1.5],[60,284,.9],[land,280,1.05],[676,284,.9]];
  above(g);
  const ramp=prop('ramp',230,130,w=>{const s=w.at(100,118,.16,1.5);for(let i=0;i<11;i++){const h=3+i*3.1;s.box(i%2?P.wood:P.oak,-34+i*6.4,h/2,0,6.4,h,26,.7)}s.beam(P.white,[33,34,13],[33,54,13],1.4);s.box(P.wine,38,50,13,9,7,1,.3)},{elevation:.1});
  g.drawImage(ramp,X0-154,TOP-112);
  // Her line through the air, and where it should end.
  const arc=m=>{const u=m/16;return TOP-54-124*4*(u*.92+.08)*(1-u)*.92};
  for(let m=.6;m<16;m+=.34){const past=m<metre;if(!past&&floor(m/.34)%3===0)continue;oval(g,past?'#fffbe6':'#1c5b8c',X0+m*PER,arc(m)+(past?16:12),past?1.4+m*.12:1.6,past?1.4+m*.12:1.6)}
  const b=beast('mabel',180,{action:'crest',yaw:1.17,elevation:.1,motion:{pitch:-.16,rise:0,feet:9,spread:2.3,bank:.12,dip:0,look:-.06,tuck:1,gape:2}},daylight);
  g.drawImage(earth(rooms,spots),0,TOP-4);buried(g,rooms,5);
  for(let m=0;m<=20;m++){const X=X0+m*PER,five=m%5===0,y=edge(X);if(abs(X-land)<13)continue;box(g,'#2a1016',X-(five?3:2),y+3,five?6:4,five?34:15);box(g,m?'#f3dfb0':'#e0453c',X-(five?2:1),y+4,five?4:2,five?32:13)}
  for(let X=0;X<W;X+=3){const h=2+hash(X,3,8)*6;if(abs(X-land)>13)stroke(g,['#2f7a3c','#5fae45','#9fd05a'][floor(hash(X,4,8)*3)],X,edge(X)+2,X+(hash(X,5,8)-.5)*5,edge(X)-h,1)}
  // Everyone below runs to keep up with her, except the one with the flag.
  [[60,.74],[124,.68],[182,.76],[236,.7]].forEach(([X,k],i)=>sit(g,X,322+(i%2?-3:0),i%2?'sit':'cheer',{yaw:.3,k,scarf:i%2?P.teal:P.wine},.98));
  sit(g,x-36,323,'lamp',{yaw:.1,k:.8,scarf:P.amber},1.06);
  [[x+40,.72],[x+96,.68]].forEach(([X,k],i)=>sit(g,X,322-(i?0:4),'cheer',{yaw:.3,k,scarf:i?P.wine:P.teal},1));
  sit(g,land,TOP+34,'heave',{yaw:.25,k:.74,scarf:P.teal,flag:true},1);
  sod(g,9,land-28,land+28,34);
  for(const q of [-1,1])for(let i=0;i<26;i++){const u=i/26,X=land+q*(12+u*15),h=(1-u)*9+hash(i,q,4)*3;box(g,['#3b2020','#623628','#8a5434'][floor(hash(i,q,5)*3)],X,edge(X)+3-h,2,h)}
  [[618,.7],[676,.74]].forEach(([X,k],i)=>sit(g,X,322,'sit',{yaw:.3,k,flip:true,scarf:i?P.teal:P.wine},.95));
  for(const [X,Y,p] of spots.slice(1))lantern(g,X+(X===land?34:0),Y-10,.8*p);
  // The camera tips up to follow her, so there is more sky and less clay.
  const o=frame(),UP=RISE;o.drawImage(etch(W,UP,(x,y)=>ink(sky,clamp((y-UP)/150*.0+(noise(x,(y-UP)*2.4,70,3)-.5)*.1),x,y,.8)),0,0);o.drawImage(g.canvas,0,UP);put(o,b,x-8,arc(metre)+52+UP);L.vignette(o,W,H,.3);return o;
}
Object.assign(RD.shots,{
  '2-choose':()=>page(tugOfWar(false),ui.title('Tug of War','Pull 1 of 5')+ui.out()+side(tug.mine+' '+ui.pips(2),20,86,true,'Grip')+side(tug.theirs+' '+ui.pips(2),20,86,false,'May brace · 60%')+
    tug.calls.map((c,i)=>{const q=calls[i];return `<div class="call at" style="left:${(q.x+q.rx*.3)*2}px;top:${q.y*2}px;--n:${round(q.ry*.98)}px"><span>${c.name}</span><b>${c.odds}%</b><small>Grip ${c.grip} left</small></div>`}).join(''),css),
  '2-play':()=>page(tugOfWar(true),ui.title('Tug of War','Pull 1 of 5')+side('Steady pull',20,86,true)+side('Brace',20,86,false)+ui.skip+
    '<div class="big at" style="left:720px;top:712px">You gain a mark</div><div class="line at" style="left:720px;top:792px">A steady pull beats a brace</div>',css),
  '2-flight':()=>page(flight(),ui.title('Flight School','Jump 1 of 3')+side('Mabel',20,86,true,'Flap at the top')+side('Tailwind',20,20,false,'1 m/s')+ui.skip+
    [0,5,10,15,20].map(m=>`<div class="mark at" style="left:${(X0+m*PER)*2}px;top:${(edge(X0+m*PER)+38+RISE)*2}px">${m} m</div>`).join('')+'<div class="big at" style="left:720px;top:800px">9.6 m</div>',css)
});
})();
