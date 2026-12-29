// Concept 3. The light has gone, so every farm has parked its tractor round
// the field with the lamps on. You have the best seat: your own. The dials in
// front of you are the calls, and the needles are your chances.
(() => {
'use strict';
const {C,A,L,W,H,hash,noise,rng,box,oval,stroke,clamp,mix,smooth,ink,hex,etch,frame,surface,lit,prop,tug,beast,put,haul,rope,page,ui}=RD,{P}=A;
const {sin,cos,PI,abs,floor,min,max,round,hypot,exp,atan2}=Math;
const HOR=112;
const sky=hex('17113a 251851 3d2468 63307a 97407a cc5668 ee7c58 ffab62 ffd690');
const sod=hex('120f2a 1a1b3a 212f48 2a464c 375f4c 4f7d49 74994a a2b254 cdc562 ecd982 fdedb0');
const night={shade:[.42,.34,.6],light:[.98,.8,.72],rim:[{from:[.75,-.35],color:0xffe6a0,width:3,power:1,inner:.55},{from:[-.7,-.5],color:0xff9a6a,width:2,power:.5,inner:.2}]};
const backlit={shade:[.34,.26,.5],light:[.82,.66,.7],rim:[{from:[.8,-.4],color:0xfff0b8,width:3,power:1.15,inner:.7},{from:[-.8,.2],color:0xffb070,width:2,power:.6,inner:.3}]};
// The field in perspective: a point on the screen, and the spot of ground it is.
const spot=(x,y)=>{const Z=210/max(.5,y-HOR);return [(x-360)*Z/300,Z]},view=([X,Z])=>[360+X*300/Z,HOR+210/Z],size=y=>(y-HOR)/210;
const lamp=(x,y,tx,ty,p=1,wide=.4)=>{const a=spot(x,y),b=spot(tx,ty),n=hypot(b[0]-a[0],b[1]-a[1]);return {a,d:[(b[0]-a[0])/n,(b[1]-a[1])/n],p,wide}};
function lightAt(lamps,X,Z){let v=0;for(const {a,d,p,wide} of lamps){const x=X-a[0],z=Z-a[1],along=x*d[0]+z*d[1];if(along<=0)continue;const off=(x*d[1]-z*d[0])/(along*wide+.05);v+=p*exp(-off*off)*min(1,along*6)/(.75+along*along*.9)}return 1-exp(-v*1.15)}
// ---- A tractor, its driver, and whoever has climbed on.
const EL=.2;
const lampsOf=(X,Y,yaw,k)=>[-1,1].map(z=>{const x=33*cos(yaw)+z*8.4*sin(yaw),q=z*8.4*cos(yaw)-33*sin(yaw);return [X+x*k,Y+(q*sin(EL)-27*cos(EL))*k]});
function tractor(s,paint,riders=1,seed=1,driver=1.4){
  for(const z of [-1,1]){
    s.drum(P.night,-16,18,z*16,9,18,18,2,0,PI/2);s.drum(P.amber,-16,18,z*19.6,3,10,10,.8,0,PI/2);s.drum(P.oak,-16,18,z*21,2,3.4,3.4,.4,0,PI/2);
    s.drum(P.night,21,10,z*13,7,10,10,1.6,0,PI/2);s.drum(P.amber,21,10,z*16,2.4,5.4,5.4,.6,0,PI/2);
    s.box(paint,-17,38,z*16,28,4,11,1.8);s.box(paint,-4,30,z*14,4,15,8,1.4);
    s.box(P.iron,30,27,z*8.4,4,7,7,2);s.ball(P.white,32,27,z*8.4,2,3,3,4);
  }
  s.box(paint,13,25,0,34,15,15,3.4);s.box(P.night,30.4,23,0,1.6,13,9,.6);for(let i=0;i<4;i++)s.box(P.iron,31.4,18.4+i*3.2,0,.8,1.2,8,.2);
  s.box(P.oak,21,12,0,6,4,22,.8);s.box(paint,-9,23,0,14,12,18,2);s.drum(P.iron,12,41,4,18,1.6,1.6,.4);s.drum(P.night,12,51,4,3,2.4,2.4,.4);
  s.beam(P.night,[-3,30,0],[-7,40,0],1.2);s.drum(P.night,-7,41,0,1.4,6,6,.5,.5);s.box(P.oak,-18,35,0,9,3,11,1);
  if(riders)A.spectator(s.sub(-17,37,0,0,driver),seed);if(riders>1)A.spectator(s.sub(-20,41,15,0,1.1),seed+3);if(riders>2)A.spectator(s.sub(-20,41,-15,0,1.1),seed+7);
}
const tint=(k=1)=>()=>[.62*k,.5*k,.78*k];
const parked=(key,paint,yaw,k,riders,seed,driver)=>prop(key,220,190,w=>tractor(w.at(110,150,yaw,k),paint,riders,seed,driver),{elevation:EL});
function flare(g,x,y,r,p=1){L.glow(g,x,y,r*2.6,0xffb050,.34*p);L.glow(g,x,y,r,0xfff0b8,.95*p);oval(g,'#fffdf0',x,y,max(1.5,r*.16),max(1.5,r*.16));
  g.save();g.globalCompositeOperation='lighter';for(const [dx,dy,l] of [[1,0,2.1],[0,1,1],[.7,.7,.8],[.7,-.7,.8]])for(const q of [-1,1])for(let i=0;i<r*l;i+=1){g.globalAlpha=.4*p*(1-i/(r*l))**2;box(g,'#ffe6a8',x+q*dx*i,y+q*dy*i,1,1)}g.restore();g.globalAlpha=1}
// Light standing in the dust.
function beam(g,x,y,tx,ty,w0,w1,p){
  const X0=floor(min(x-w0,tx-w1)),X1=max(x+w0,tx+w1),Y0=floor(min(y-w0,ty-w1)),Y1=max(y+w0,ty+w1),dx=tx-x,dy=ty-y,l=hypot(dx,dy);
  const o=surface(max(1,round(X1-X0)),max(1,round(Y1-Y0))),im=o.createImageData(o.canvas.width,o.canvas.height),d=im.data;
  for(let j=0,k=0;j<im.height;j++)for(let i=0;i<im.width;i++,k+=4){const a=((i+X0-x)*dx+(j+Y0-y)*dy)/l,off=abs((i+X0-x)*dy-(j+Y0-y)*dx)/l,u=a/l;if(u<0||u>1)continue;const w=mix(w0,w1,u),q=off/w;if(q>1)continue;
    const v=p*(1-q*q)**1.5*(1-u)**1.25*(.8+.4*noise(i+X0-a*.2,j+Y0,26,3)),dith=((i&1)*2+(j&1))/90;d[k]=255;d[k+1]=214;d[k+2]=140;d[k+3]=255*clamp(v+dith*(v>.02))}
  o.putImageData(im,0,0);g.save();g.globalCompositeOperation='lighter';g.drawImage(o.canvas,X0,Y0);g.restore();
}
function country(g,lamps,line){
  g.drawImage(etch(W,HOR+14,(x,y)=>{const v=y/HOR,s=hash(floor(x/2),floor(y/2),6);if(v<.55&&s>.9975&&x%2+y%2===0)return 0xfff3d0;
    return ink(sky,clamp(v**1.35*(.92+.12*exp(-(((x-520)/240)**2)))+(noise(x*.35,y*3,18,2)-.5)*.16*v),x,y,.7)}),0,0);
  g.drawImage(etch(W,H-HOR,(x,j)=>{
    const y=j+HOR,[X,Z]=spot(x,y+.5),k=1/Z,l=lightAt(lamps,X,Z),n=2.2+k*3.4,blade=hash(floor(x/max(1,k*1.6)),floor((y+3*hash(floor(x/max(1,k*1.6)),2,9))/max(2,k*6)),4),tuft=noise(x*.8,y*1.5,n+3,4)*.5+blade*.3+noise(x*.5+y*.4,y*1.3,34,5)*.2;
    const mown=floor((X*.9+Z*.55)*3.2+40)%2?.03:-.02;let v=.17+.1*exp(-j/16)+(tuft-.5)*.2+mown+l*.56*(.74+tuft*.5);
    return ink(sod,clamp(v),x,y,.8);
  }),0,HOR);
  const trees=prop('treeline',W,110,w=>{const r=rng(8);for(let i=0;i<34;i++)A.hedge(w.at(i*22,84,0,1.1),i,P.moss);for(const [x,k] of [[36,1.1],[78,.8],[214,1],[256,1.25],[300,.8],[470,.9],[694,1.2]])A.tree(w.at(x,82,0,k),x);
    C.farmArt.barn(w.at(146,84,.4,.6));C.farmArt.silo?.(w.at(104,82,0,.56));C.farmArt.windmill?.(w.at(404,84,0,.6))},{elevation:.12});
  g.drawImage(lit(trees,()=>[.4,.27,.52]),0,line-84);
  for(const [x,y] of [[134,line-14],[158,line-14],[146,line-32]]){box(g,'#ffcf6a',x,y,4,5);box(g,'#a5522e',x+2,y,1,5);L.glow(g,x+2,y+2,16,0xffa040,.5)}
}
// A bird's shadow runs away from the lamps behind it.
const flat=new Map();
function shade(g,b,x,y,flip,slant,long,p=.55){
  let c=flat.get(b);if(!c){const o=surface(b.cv.width,b.cv.height);o.drawImage(b.cv,0,0);o.globalCompositeOperation='source-in';o.fillStyle='#0c0822';o.fillRect(0,0,b.cv.width,b.cv.height);flat.set(b,c=o.canvas)}
  g.save();g.globalAlpha=p;g.translate(x,y-2);g.transform(1,0,slant,-long,0,0);if(flip)g.scale(-1,1);g.imageSmoothingEnabled=true;g.drawImage(c,b.x-b.n/2,b.y-b.n*b.pivot);g.restore();
}
const motes=(g,lamps,seed,n=170)=>{const r=rng(seed);for(let i=0;i<n;i++){const x=r()*W,y=HOR+8+r()*220,[X,Z]=spot(x,y+30),l=lightAt(lamps,X,Z);if(l>.3){g.globalAlpha=min(.8,l*.7)*r();box(g,'#ffeec0',x,y,r()>.8?2:1,1)}}g.globalAlpha=1};
// ---- The view from the seat: bonnet, dash and dials.
const paint=hex('06191f 0b2a33 10414a 176068 20868a 35aaa6 6bd2c4 b4f2e0');
const metal=hex('120d1c 1e1829 2d2638 403749 5a4e5e 7c6d74 a69788 d8c7a4');
const face=hex('3a1a1c 6e3420 a85f2a d9973c f3c462 ffe39a fff4cf fffdf0');
function seat(g,drop,lampy=1){
  const top=x=>336+drop-9*cos((x-360)/360*1.35)+.5,hood=y=>70+(y-294-drop)*.62,Y=294+drop;
  g.drawImage(etch(W,H,(x,y)=>{
    const t=top(x);
    if(y<t){
      // The bonnet runs away from you, with a crease down the middle.
      const h=hood(y),u=(x-360)/h;if(y<Y+u*u*u*u*7||abs(u)>1)return -1;
      let v=.62-.42*abs(u)**1.6-.18*smooth(Y,Y+46,y)+.22*exp(-(((u+.42)/.13)**2))+.2*exp(-(((u-.42)/.13)**2));if(abs(u)<.03)v-=.2;if(y<Y+u*u*u*u*7+2)v=.95;if(abs(u)>.96)v=.18;
      if(abs(abs(u)-.72)<.07&&floor((y-Y)/4)%2&&y>Y+10)v=.06;
      return ink(paint,clamp(v*lampy),x,y,.7);
    }
    const d=y-t;if(d<2)return ink(paint,.98*lampy,x,y,.4);if(d<9)return ink(paint,clamp((.72-d*.045)*lampy),x,y,.7);if(d<11)return ink(metal,.05,x,y,.2);
    let v=.36-.12*smooth(0,110,d)+(noise(x*2.2,y*.7,9,3)-.5)*.07+.05*exp(-(((x-360)/300)**2));return ink(metal,clamp(v*lampy),x,y,.7);
  }),0,0);
  for(const x of [10,240,480,710]){const y=top(x)+22;oval(g,'#120d1c',x,y+1,3.4,3.4);oval(g,'#7c6d74',x,y,2.6,2.6);box(g,'#1e1829',x-2,y,4,1)}
  // A brass hen on the cap, pointing the way.
  const hen=prop('mascot',50,50,w=>{const s=w.at(25,40,-PI/2+2.5,.62);s.drum(P.amber,0,2,0,4,5,3,.5);A.spectator(s.sub(0,4,0,0,1),2)},{elevation:.1});
  const o=surface(50,50);o.drawImage(hen,0,0);const im=o.getImageData(0,0,50,50),d=im.data,brass=hex('2c1420 5c2c24 94511f c98328 f0b548 ffe08a fff6cc');for(let i=0;i<d.length;i+=4)if(d[i+3]>99){const c=brass[min(6,floor((d[i]*.4+d[i+1]*.45+d[i+2]*.15)/255*7.4))];d[i]=c>>16;d[i+1]=c>>8&255;d[i+2]=c&255}o.putImageData(im,0,0);g.drawImage(o.canvas,335,Y-33);
}
function dial(g,x,y,r,value,{on=1,hot=[.6,1],ticks=10}={}){
  g.drawImage(etch(r*2+20,r*2+20,(i,j)=>{
    const X=i-r-9.5,Y=j-r-9.5,d=hypot(X,Y);if(d>r+7)return -1;
    if(d>r){const a=atan2(Y,X),v=.5+.42*cos(a+PI*.7)-(d>r+5?.4:0)-(d<r+1.6?.3:0);return ink(metal,clamp(v+.16),i,j,.6)}
    const a=atan2(X,-Y)/PI*180,u=(a+125)/250;let v=(.74+.2*exp(-(((Y+r*.2)/(r*.7))**2))-.34*(d/r)**4)*on;
    if(u>=0&&u<=1&&d>r*.74&&d<r*.86)return ink(u>=hot[0]&&u<=hot[1]?hex('123a2c 1d5a3c 2f8a4c 5cb85a a6dc7a'):hex('4a1420 7c2028 b03a2c d9683a f0a058'),clamp(.18+.7*on*(u<.33&&hot[0]>.5?.5:u<hot[0]?.95:.72)),i,j,.4);
    const n=u*ticks,near=abs(n-round(n))/ticks*250*PI/180*d;if(u>-.01&&u<1.01&&d>r*.7&&d<r*.9&&near<(round(n)%5===0?1.5:.7))return 0x3a1420;
    return ink(face,clamp(v),i,j,.6);
  }),round(x-r-10),round(y-r-10));
  if(value===null)return;
  const a=(-125+250*value)/180*PI,X=x+sin(a)*r*.8,Y=y-cos(a)*r*.8;stroke(g,'#3a1420',x-sin(a)*r*.2,y+cos(a)*r*.2+1,X,Y+1,4);stroke(g,on>.6?'#e8372c':'#7c2028',x-sin(a)*r*.2,y+cos(a)*r*.2,X,Y,2);
  oval(g,'#1e1829',x,y,5,5);oval(g,'#7c6d74',x-.5,y-.5,3.4,3.4);box(g,'#d8c7a4',x-2,y-2,2,1);
}
const bulb=(g,x,y,on)=>{oval(g,'#120d1c',x,y,5.4,5.4);oval(g,'#7c6d74',x,y,4.6,4.6);oval(g,on?'#3fae5a':'#1e2b2c',x,y,3.5,3.5);if(on){oval(g,'#b8f59a',x-.8,y-.8,1.8,1.8);L.glow(g,x,y,14,0x7fe070,.55)}else box(g,'#40544f',x-2,y-2,2,1)};
// ---- The tug of war, running away from you into their lamps.
const NEAR=spot(120,318),FAR=spot(592,220),along=t=>view([mix(NEAR[0],FAR[0],t),mix(NEAR[1],FAR[1],t)]);
const cells=[126,360,594];
function tugOfWar(pulled){
  const g=frame(),drop=pulled?52:0,STEP=.042,at=pulled?-1:0,mid=.5+at*STEP;
  const lamps=[lamp(300,380,400,220,1.05,.34),lamp(420,380,450,220,1.05,.34),lamp(628,208,360,262,1.5,.34),lamp(76,176,300,290,.9,.26),lamp(236,170,380,280,.7,.24),lamp(404,168,420,280,.7,.24)];
  country(g,lamps,HOR+12);
  const row=[[70,184,'ta',P.wheat,-1.0,1.02,3,4],[232,176,'tb',P.leaf,-1.35,.86,2,9],[402,174,'tc',P.pumpkin,-1.62,.82,2,14],[520,176,'td',P.violet,-1.9,.84,2,22]];for(const [x,y,key,p,yaw,k,n,seed] of row)g.drawImage(lit(parked(key,p,yaw,k,n,seed),tint(.95)),x-110,y-150);
  const theirs=lit(parked('theirs',P.wine,-2.05,1.7,1,45,1),tint(.95)),glare=lampsOf(640,222,-2.05,1.7);g.drawImage(theirs,640-110,222-150);
  for(const [x,y,,,yaw,k] of row)for(const [X,Y] of lampsOf(x,y,yaw,k))flare(g,X,Y,9,.8);
  beam(g,glare[0][0],glare[0][1]+3,330,262,7,70,.36);beam(g,90,158,300,276,4,46,.2);beam(g,398,154,410,270,4,40,.2);
  const f=pulled?[3,5,1,2]:[0,0,0,0],lean=pulled?[5,4.6,1.4,2.6]:[2,1.8,2,1.8],ts=[mid-.46,mid-.2,mid+.235,mid+.47];
  const who=[['barnaby',2.0,night],['mabel',1.95,night],['porridge',.98,backlit],['toffee',.95,backlit]];
  const all=who.map(([w,yaw,look],i)=>{const [x,y]=along(ts[i]),b=beast(w,round(size(y)*262),{...haul(lean[i],f[i],i===3&&pulled),yaw,elevation:.27},look);return {b,x,y,flip:i>1}});
  // Reflector stakes mark the rope. The ribbon hangs over the one that counts.
  const stakes=[];for(let i=-3;i<=3;i++){const [x,y]=along(.5+i*STEP),k=size(y);stakes.push([x+4,y-15*k,k,i])}
  all.forEach(({b,x,y,flip},i)=>{shade(g,b,x,y,flip,i<2?.55:.7,.52,.6);shade(g,b,x,y,flip,i<2?-.5:-.35,-.42,.3)});
  const pole=([x,y,k,i])=>{const h=round(40*k),c=i===-3?'#2fc4d6':i===3?'#ff5a48':'#ffe9b0';box(g,'#0c0822',x-3,y-h-1,6,h+2);box(g,'#c9b89a',x-1,y-h,3,h);box(g,c,x-2,y-h,4,round(h*.42));box(g,'#fffdf0',x-2,y-h,2,2);L.glow(g,x,y-h*.8,i===at?20:9,i===-3?0x40d0e0:i===3?0xff6048:0xffd880,i===at?.95:.5)};
  stakes.slice().reverse().forEach(pole);
  const tip=[];for(let i=3;i>=0;i--){const {b,x,y,flip}=all[i];tip[i]=put(g,b,x,y,flip)}
  const [mx,my]=along(mid),k=size(my),m={x:mx,y:(tip[1].y+tip[2].y)/2+(pulled?3:8)};
  rope(g,tip[2],tip[3],{sag:pulled?1:4,w:3});rope(g,m,tip[2],{sag:2,w:4});rope(g,tip[1],m,{sag:2,w:4});rope(g,tip[0],tip[1],{sag:pulled?2:8,w:5});
  const w=round(12*k);for(let i=0;i<44*k;i++){const q=i>34*k?w-(i-34*k)*.7:w;box(g,'#5c1424',m.x-q-1,m.y+i,q*2+2,1);box(g,'#f23a2a',m.x-q,m.y+i,q*2,1);box(g,'#ffa060',m.x+q-3,m.y+i,3,1)}box(g,'#5c1424',m.x-w+1,m.y-5,w*2-2,10);box(g,'#ffdf72',m.x-w+3,m.y-3,w*2-6,6);
  for(const [X,Y] of glare)flare(g,X,Y,22,1.1);
  if(pulled){const r=rng(5);for(const [i,n] of [[0,70],[1,60],[2,40],[3,24]])for(let j=0;j<n;j++){const {x,y,flip}=all[i],q=size(y);g.globalAlpha=.35+.6*r();box(g,['#fff0c0','#e0b070','#7a8a48'][j%3],x+(r()-.35)*100*q,y-r()*r()*46*q,1+r()*2,1+r()*2)}g.globalAlpha=1}
  motes(g,lamps,3);
  seat(g,drop,pulled?.8:1);
  const y=392;
  if(!pulled)tug.calls.forEach((c,i)=>{const x=cells[i]-54;L.glow(g,x,y,74,0xffb850,.3);dial(g,x,y,45,c.odds/100,{hot:[.5,1]});for(let j=0;j<3;j++)bulb(g,cells[i]+30+j*14,y+19,j<c.grip)});
  L.vignette(g,W,H,.34);return g;
}
// ---- Flight School. She crosses the lamps, and the clock on the dash counts.
const X0=112,PER=28;
function flight(){
  const g=frame(),metre=9.6,x=X0+metre*PER,line=300,drop=30,lamps=[lamp(10,262,420,300,.62,.2),lamp(710,262,300,300,.62,.2),lamp(250,172,330,300,.5,.22),lamp(470,172,430,300,.5,.22),lamp(330,420,X0+16*PER,296,.5,.22),lamp(400,420,X0+16*PER,296,.5,.22)];
  country(g,lamps,HOR+12);
  const row=[[128,178,'ta2',P.wheat,-1.2,.9,3,4],[250,176,'tb',P.leaf,-1.35,.86,2,9],[372,174,'te',P.wine,-1.57,.82,2,31],[492,176,'td',P.violet,-1.9,.84,2,22],[612,178,'tf',P.pumpkin,-2.0,.9,3,17]];for(const [X,Y,key,p,yaw,k,n,seed] of row)g.drawImage(lit(parked(key,p,yaw,k,n,seed),tint(.95)),X-110,Y-150);
  for(const [X,Y,,,yaw,k] of row)for(const [a,b] of lampsOf(X,Y,yaw,k))flare(g,a,b,9,.85);
  // Four of them have tipped their lamps up to hold her.
  beam(g,-46,262,x+30,92,12,56,.62);beam(g,766,262,x-24,92,12,56,.62);beam(g,254,156,x-4,70,4,40,.34);beam(g,482,154,x+6,70,4,40,.34);
  const ramp=prop('ramp3',230,130,w=>{const s=w.at(100,112,.2,1.5);for(let i=0;i<11;i++){const h=3+i*3.1;s.box(i%2?P.wood:P.oak,-34+i*6.4,h/2,0,6.4,h,28,.7)}for(const z of [-13,13])s.beam(P.white,[33,34,z],[33,52,z],1.4)},{elevation:.24});
  g.drawImage(lit(ramp,()=>[.86,.66,.74]),X0-152,line-110);
  for(let m=0;m<=20;m++){const X=X0+m*PER,five=m%5===0,h=five?26:12,c=m?five?'#ffe08a':'#ffb45a':'#ff5a48';box(g,'#0c0822',X-(five?3:2),line-h-1,five?6:4,h+2);box(g,'#c9b89a',X-1,line-h,2,h);box(g,c,X-(five?2:1),line-h,five?4:2,round(h*.45));L.glow(g,X,line-h*.8,five?18:9,0xffc860,five?.85:.6)}
  const ring=X0+16*PER;g.save();g.globalCompositeOperation='lighter';for(let i=0;i<220;i++){const a=i/220*2*PI;g.globalAlpha=.55;box(g,'#5fe0e0',ring+cos(a)*40,line+6+sin(a)*11,2,1);box(g,'#5fe0e0',ring+cos(a)*18,line+6+sin(a)*5,2,1)}g.restore();g.globalAlpha=1;
  const b=beast('mabel',212,{action:'crest',yaw:1.12,elevation:-.02,motion:{pitch:-.16,rise:0,feet:9,spread:2.3,bank:.12,dip:0,look:-.06,tuck:1,gape:2}},{shade:[.5,.38,.56],light:[1.16,1,.82],rim:[{from:[-.75,.55],color:0xfff0b8,width:3,power:1.1,inner:.6},{from:[.75,.55],color:0xffd890,width:3,power:1,inner:.5}]});
  shade(g,b,x+8,line+4,false,.4,-.12,.5);
  for(let i=1;i<20;i++){const u=i/20,m=metre*u,X=X0+m*PER-12,Y=line-46-(174*(1-((m-9)/9)**2));g.globalAlpha=.15+u*.7;oval(g,'#fff0c0',X,Y+18,1.2+u*1.6,1.2+u*1.6)}g.globalAlpha=1;
  put(g,b,x,186);
  motes(g,lamps,7,240);{const r=rng(12);for(let i=0;i<70;i++){g.globalAlpha=.25+r()*.6;box(g,'#fff3d0',x+(r()-.5)*190,40+r()*190,r()>.8?2:1,1)}g.globalAlpha=1}
  for(let i=0;i<5;i++){const u=i/5,X=x-60-i*17,Y=130+i*7;oval(g,['#fff4cf','#f7d890','#d8a458'][i%3],X,Y,3-u,1.4)}
  seat(g,drop,.92);
  dial(g,126,410,36,.62,{hot:[.5,1],ticks:8});dial(g,594,410,36,.42,{hot:[0,.34]});
  box(g,'#120d1c',282,390,156,46);box(g,'#7c6d74',284,392,152,42);box(g,'#1e1829',287,395,146,36);
  ['0','9','6'].forEach((_,i)=>{const X=292+i*36;for(let j=0;j<32;j++){const v=1-abs(j-16)/20;box(g,`rgb(${round(mix(70,250,v))},${round(mix(50,236,v))},${round(mix(60,200,v))})`,X,397+j,33,1)}});
  L.vignette(g,W,H,.34);return g;
}
const css=`#concept .call{color:#fff3cf;text-shadow:0 3px #120d1c}#concept .call span{font:400 30px/1 var(--display)}
#concept .odds{transform:translate(-50%,-50%);font:400 40px/1 var(--display);color:#33101a;text-shadow:none}
#concept .digit{transform:translate(-50%,-50%);font:400 58px/1 var(--display);color:#33101a}#concept .unit{transform:translateY(-50%);font:400 38px/1 var(--display);color:#ffe28a}
#concept .mark{transform:translate(-50%,0);font:400 24px/1 var(--display);color:#fff6da;paint-order:stroke;-webkit-text-stroke:7px #120d1c}
#concept .gauge{font:400 24px/1.15 var(--display);color:#fff3cf;text-shadow:0 3px #120d1c}#concept .gauge b{display:block;font:400 34px/1.1 var(--display);color:#ffe28a}`;
const side=(name,x,y,mine,small='')=>`<div class="side at cap ${mine?'':'r'}" style="--c:${mine?'#1c9db8':'#e0453c'};${mine?'left':'right'}:${x}px;top:${y}px">${name}${small?`<small>${small}</small>`:''}</div>`;
Object.assign(RD.shots,{
  '3-choose':()=>page(tugOfWar(false),ui.title('Tug of War','Pull 1 of 5')+ui.out()+side(tug.mine+' '+ui.pips(2),20,86,true,'Grip')+side(tug.theirs+' '+ui.pips(2),20,86,false,'May brace · 60%')+
    tug.calls.map((c,i)=>`<div class="odds at" style="left:${(cells[i]-54)*2}px;top:${418*2}px">${c.odds}%</div><div class="call at" style="left:${(cells[i]+4)*2}px;top:${370*2}px"><span>${c.name}</span></div><div class="call at" style="left:${(cells[i]+4)*2-0}px;top:${404*2}px;font-size:20px;color:#ffd9a0">Grip</div>`).join(''),css),
  '3-play':()=>page(tugOfWar(true),ui.title('Tug of War','Pull 1 of 5')+side('Steady pull',20,86,true)+side('Brace',20,86,false)+ui.skip+
    '<div class="big at" style="left:720px;top:764px">You gain a mark</div><div class="line at" style="left:720px;top:844px">A steady pull beats a brace</div>',css),
  '3-flight':()=>page(flight(),ui.title('Flight School','Jump 1 of 3')+side('Mabel',20,86,true,'Flap at the top')+
    [0,5,10,15,20].map(m=>`<div class="mark at" style="left:${(X0+m*PER)*2}px;top:${306*2}px">${m} m</div>`).join('')+
    ['0','9','6'].map((d,i)=>`<div class="digit at" style="left:${(292+i*36+16.5)*2}px;top:${413*2}px">${d}</div>`).join('')+`<div class="digit at" style="left:${(292+72-1.5)*2}px;top:${418*2}px">.</div><div class="unit at" style="left:${404*2}px;top:${413*2}px">m</div>`+
    `<div class="gauge at" style="left:${172*2}px;top:${394*2}px">Tailwind<b>1 m/s</b></div><div class="gauge at" style="right:${(720-548)*2}px;top:${394*2}px;text-align:right">Tumble<b>42%</b></div>`+ui.skip,css)
});
})();
