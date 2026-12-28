// Concept 2. Dusk, head-on. The crowd's lanterns take the colour of whoever leads.
(() => {
'use strict';
const {C,L,O,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,rgb,grain,etch,run,bird,stand,frame,show,text}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,sqrt}=Math,{lens,plume}=C.openingLens;
const TEAL=0x35e8dc,CORAL=0xff5f45,WARM=0xffc46a;
const quant=(r,q,b,x,y,n=15)=>{const d=(grain(x,y)-.5)*.95,f=v=>clamp(floor(clamp(v)*n+.5+d),0,n)/n*255|0;return f(r)<<16|f(q)<<8|f(b)};
const RAIL=1.78,TOP=.4,GOLD=0xffb545;
const tone=l=>l.gold?GOLD:l.own?TEAL:CORAL;
// ---- Everything that holds light: where it is, its colour and its strength.
function lanterns({edge=3.4,skill='dash',all=0,seed=5,gold=0}={}){
  const r=rng(seed),list=[];
  for(const side of [-1,1])for(let j=0;j<18;j++){
    const z=.55+j*.8+(side>0?.34:0)+r()*.16,own=all||z<edge+(side>0?-.1:.2),l={z,own,gold,k:1,side};
    if(skill==='flair'){const x=side*(.08+((j*.618+(side>0?.4:0))%1)*1.6),Z=1.15+j*.62;list.push({...l,x,y:hang(x)-.2,z:Z,own:all||Z<edge+.3,k:1.05,hung:1});continue}
    if(skill==='forage'){list.push({...l,x:side*[1.32,.98,1.5][j%3],y:.1,k:.95,ground:1});continue}
    list.push({...l,x:side*(1.6+r()*.1),y:.86+r()*.26,pole:1});
  }
  return list;
}
const hang=x=>{const u=(x+2.4)/4.8;return 2.06-.4*4*u*(1-u)};
// The lane, its chalk and the straw-bale walls, lit by every lantern at once.
function lane(cam,lights,{ambient=[.16,.17,.4],blur=1,power=1,warm=.72}={}){
  const lit=lights.map(l=>{const [r,q,b]=rgb(tone(l)).map(v=>mix(v,235,l.gold?.12:l.own?.26:.1));return [l.x,l.y,l.z,r/255*l.k*power,q/255*l.k*power,b/255*l.k*power]}),dir=[0,0,0];
  // Whoever is filming carries a plain lamp, so the lane in front stays earth.
  lit.push([.1,.95,.95,1*warm,.66*warm,.36*warm],[.1,1.2,2.2,.62*warm,.42*warm,.26*warm]);
  return etch(W,H,(i,j)=>{
    cam.ray(i+.5,j+.5,dir);
    const [X,Y,Z]=dir;let t=1e9,kind=0,nx=0,ny=1;
    if(Y<0){t=-cam.y/Y;kind=1}
    if(X){for(const s of [-1,1]){const u=(s*RAIL-cam.x)/X;if(u>0&&u<t){const y=cam.y+Y*u;if(y>=0&&y<=TOP){t=u;kind=2;nx=-s;ny=0}}}}
    if(Y<0){const u=(TOP-cam.y)/Y;if(u>0&&u<t){const x=abs(cam.x+X*u);if(x>=RAIL&&x<RAIL+.62){t=u;kind=3}}}
    if(!kind)return -1;
    const x=cam.x+X*t,y=cam.y+Y*t,z=cam.z+Z*t;
    if(z>32)return -1;
    let a,q,b;
    if(kind===1&&abs(x)<=RAIL+.02){
      // A cart lane: two worn ruts, a strip of grass between them, stones and straw.
      const n=noise(x*34+300,z*(6-blur*3)+50,3,2),m=noise(x*9+90,z*2.4+20,2.4,8),rut=smooth(.3,.1,abs(abs(x)-.78)),c=smooth(.2,.1,abs(x)+(noise(x*20+50,z*9,2,3)-.5)*.16),e=smooth(1.36,1.62,abs(x)+(m-.5)*.3);
      const f=noise(x*95+700,z*(5-blur*2)+9,2.2,13),v=.56+(n-.5)*.32+(m-.5)*.24+(f-.5)*.24-rut*.2,green=max(c*.9,e),h=.5+(noise(x*90+99,z*11,2,6)-.5)*1.1+(f-.5)*.4;
      a=mix(.92*v,.4*h,green);q=mix(.58*v,.44*h,green);b=mix(.4*v,.24*h,green);
      // Straw blown off the bales, small enough to stay straw.
      if(hash(floor(x*120),floor(z*26),3)>.992&&z>1.4){a+=.4;q+=.32;b+=.1}
    }else if(kind===1){const v=.4+noise(x*20+200,z*16,2,6)*.6;a=.2*v;q=.34*v;b=.17*v}
    else{
      // Straw bales, end to end, tied with twine.
      const s=z/1.3+(x>0?.4:0),u=s-floor(s),w=kind===3?(abs(x)-RAIL)/.62:y/TOP,v=.52+(noise(z*17+floor(s)*7,w*46+z*3,1.7,5)-.5)*.62+(noise(z*30,w*90,1.3,7)-.5)*.5+(kind===3?.16:0);
      const seam=smooth(0,.05,min(u,1-u))*.75+.25,cord=abs(u-.28)<.012||abs(u-.72)<.012?.5:1,foot=mix(.6,1,smooth(0,.3,w));
      a=1.24*v*seam*cord*foot;q=.8*v*seam*cord*foot;b=.34*v*seam*cord*foot;
    }
    let R=ambient[0],Q=ambient[1],B=ambient[2];
    for(const [lx,ly,lz,lr,lq,lb] of lit){
      const dx=lx-x,dy=ly-y,dz=lz-z,d2=dx*dx+dy*dy+dz*dz,d=sqrt(d2),face=max(.12,(dx*nx+dy*ny)/d),f=1.05*face/(.28+d2*1.15);
      R+=lr*f;Q+=lq*f;B+=lb*f;
    }
    const fog=clamp(z/26)**1.2;
    return quant(mix(a*R*1.25,.42,fog*.7),mix(q*Q*1.25,.25,fog*.7),mix(b*B*1.45,.42,fog*.7),i,j);
  });
}
// Last light over the farm. No hills: barns, a windmill, hedges and a wide sky.
function sky(cam,{late=0,home=1}={}){
  const g=surface(W,H),h=cam.at(0,cam.y,900),y0=h?h.y:230;
  g.drawImage(L.gradient(W,H,[[0,late?0x050a24:0x0b1238],[.2,late?0x0a1236:0x1a2158],[.36,late?0x141a4a:0x3b2f74],[max(.4,y0/H-.05),late?0x2b2a63:0x9a4f7c],[y0/H+.015,late?0x4c3a70:0xf39a68],[1,0x2a1a3a]]),0,0);
  const r=rng(9);
  for(let i=0;i<130;i++){const x=r()*W,y=r()**1.4*y0*.82,b=r();if(b>.95)O.gleam(g,x,y,2);else box(g,b>.6?'#dfe4ff':'#8d8ec9',x,y)}
  for(let i=0;i<9;i++){const x=r()*W,y=y0-14-r()*52,w=50+r()*130;for(let k=0;k<3;k++)box(g,late?['#38366f','#2e2d63','#272858'][k]:['#ffbd7c','#d9707a','#7c4583'][k],x+k*9-r()*6,y+k*2,w-k*20,k?2:1)}
  // Silhouettes sit on one flat line.
  const ink=late?'#12123a':'#2a1a48',edge=late?'#3a3a78':'#e98a70';
  for(let x=0;x<W;x++){const v=5+noise(x+40,3,34,4)*13+noise(x,1,7,2)*7+(hash(x,1,2)>.8?2:0);box(g,ink,x,y0-v,1,v+26)}
  const barn=(x,s)=>{const w=46*s,hh=24*s;box(g,ink,x,y0-hh,w,hh+4);for(let i=0;i<w/2+4*s;i++){const u=i/(w/2),q=u<.5?u*2*.45*26*s+0:(.45+(u-.5)*1.1)*26*s*.72+3*s;box(g,ink,x-4*s+i,y0-hh-q,w+8*s-2*i,q+1);box(g,edge,x-4*s+i,y0-hh-q-1,1,1)}box(g,'#ffcf7a',x+w*.42,y0-hh*.62,7*s,8*s)};
  const v=h?h.x:360;
  if(home){
    const w=150,hh=50,x=round(v-w/2)+2,wall=late?'#1a1848':'#3a1d4c',lit=late?'#4a4890':'#ffa77c';
    for(let i=0;i<w/2+9;i++){const u=i/(w/2+9),q=u<.42?u*66:27.7+(u-.42)*34;box(g,wall,x-9+i,y0-hh-q,w+18-2*i,q+2);if(i<w/2+9){box(g,lit,x-9+i,y0-hh-q-1,1,2);box(g,late?'#30306c':'#8a3f5c',x+w+8-i,y0-hh-q-1,1,2)}}
    box(g,wall,x,y0-hh,w,hh+6);for(let i=0;i<w;i+=6)box(g,late?'#141238':'#2d163f',x+i,y0-hh+2,1,hh);
    box(g,'#ffdf8c',v-9,y0-hh-28,20,17);box(g,'#c9723e',v-1,y0-hh-28,2,17);box(g,'#c9723e',v-9,y0-hh-20,20,1);
    box(g,'#ffc866',v-27,y0-36,56,42);box(g,'#fff0b4',v-18,y0-28,38,34);for(const e of [-1,1]){box(g,'#7a2f3c',v+1+e*41-13,y0-37,26,43);stroke(g,'#c9876a',v+1+e*41-12,y0-36,v+1+e*41+12,y0+4,2);stroke(g,'#c9876a',v+1+e*41+12,y0-36,v+1+e*41-12,y0+4,2)}
    L.glow(g,v,y0-14,120,0xffb050,.8);
  }
  barn(96,1.2);barn(590,1);
  box(g,ink,186,y0-58,15,62);oval(g,ink,193,y0-58,7,7);box(g,edge,186,y0-56,1,34);
  return g.canvas;
}
// A stable lantern: cap, cage and a coloured glass with the flame inside.
function lamp(g,p,own,k=1,dim=1,shape='lamp',gold=0){
  if(!p)return;
  const s=p.k*.088*k,x=p.x,y=p.y,c=gold?GOLD:own?TEAL:CORAL,pale=gold?'#fff6c8':own?'#d8fff6':'#ffe3c4',mid=gold?'#ffc653':own?'#3fe9dc':'#ff7a52',deep=gold?'#c96a1e':own?'#0f8f9b':'#b92f36',iron='#1a1230';
  L.glow(g,x,y,s*6.5,c,.5*dim);L.glow(g,x,y,s*2.6,c,.62*dim);
  if(s<1.6){box(g,mid,x-1,y-1,3,3);box(g,pale,x,y,1,1);return}
  if(s<3.2){oval(g,mid,x,y,s,s*1.15);oval(g,pale,x,y,s*.5,s*.6);box(g,iron,x-s*.6,y-s*1.6,s*1.2,max(1,s*.4));return}
  if(shape==='egg'){oval(g,deep,x,y,s*1.02,s*1.32);oval(g,mid,x,y+s*.1,s*.86,s*1.08);oval(g,pale,x,y+s*.42,s*.5,s*.56);box(g,iron,x-s*.42,y+s*1.22,s*.84,max(1,s*.18));return}
  oval(g,deep,x,y,s,s*1.16);oval(g,mid,x,y,s*.84,s);oval(g,pale,x,y+s*.12,s*.46,s*.6);box(g,'#ffffff',x-s*.12,y-s*.1,max(1,s*.26),max(1,s*.5));
  box(g,iron,x-s*.8,y-s*1.36,s*1.6,s*.34);box(g,iron,x-s*.45,y-s*1.8,s*.9,s*.5);box(g,iron,x-s*.86,y+s*.98,s*1.72,s*.3);
  for(const e of [-1,1])stroke(g,iron,x+e*s*.72,y-s*1.1,x+e*s*.86,y+s*1.1,max(1,round(s*.13)));
  stroke(g,iron,x-s*.6,y-s*1.5,x,y-s*2.6,max(1,round(s*.12)));stroke(g,iron,x+s*.6,y-s*1.5,x,y-s*2.6,max(1,round(s*.12)));
}
// Friends stand on the bales behind the wall, each lit by the lamp they hold.
const who=['white','red','dark','mabel','red','white','dark'];
function crowd(cam,lights,{hop=0,seed=3,edge=3.4,all=0,gold=0}={}){
  const r=rng(seed),list=[];
  for(const side of [-1,1])for(let row=0;row<2;row++)for(let j=0;j<32;j++){
    const z=2.05+j*.43+row*.26+r()*.2,x=side*(RAIL+.32+row*.5+r()*.1),y=TOP-.05+row*.24,p=cam.at(x,y,z);
    if(!p||p.x<-90||p.x>W+90)continue;
    list.push({p,z,side,row,x,y,i:floor(r()*7),own:all||z<edge,up:r(),n:r()});
  }
  return list.sort((a,b)=>b.z-a.z).map(f=>()=>f).map(f=>f()).map(f=>({z:f.z+.02,draw(g){
    const size=max(14,round(f.p.k*.64/4)*4),pose=f.up<.34+hop*.5?2:f.up<.7?1:0,c=tone({own:f.own,gold}),fade=.3;
    const b=bird({...RD.cast[who[f.i]],owner:-1},{motion:{rise:[0,2,8][pose],feet:0,pitch:0,spread:[.05,.7,1.25][pose],bank:0,dip:[.05,-.1,-.24][pose],look:0,tilt:(f.i%2-.5)*.16,tuck:0,gape:[0,1,3][pose]},yaw:-f.side*.62,elevation:.03,fluff:0},size,
      {shade:[.13,.12,.3],light:gold?[.86,.6,.42]:f.own?[.28,.5,.62]:[.62,.33,.4],rim:[{from:[-f.side*.95,-.25],color:c,width:max(1,round(size/60)),power:.62}]});
    stand(g,b,f.p.x,f.p.y+2);
  }}));
}
function hold(cam,l){return {z:l.z,draw(g){
  const p=cam.at(l.x,l.y,l.z);if(!p)return;
  if(l.pole){const a=cam.at(l.side*(RAIL+.42),TOP+.2,l.z+.05),b=cam.at(l.x+l.side*.02,l.y+.28,l.z),m=cam.at(l.side*(RAIL+.3),l.y+.36,l.z);if(a&&b&&m){const w=max(1,round(p.k*.016));stroke(g,'#1c1030',a.x,a.y,m.x,m.y,w);stroke(g,'#1c1030',m.x,m.y,b.x,b.y,w)}}
  lamp(g,p,l.own,l.k,1,'lamp',l.gold);
}}}
// Lanterns on lines from one side to the other.
function lines(g,cam,list){
  for(const z of [...new Set(list.map(l=>l.z))].sort((a,b)=>b-a)){
    let px,py;for(let i=0;i<=48;i++){const x=mix(-2.4,2.4,i/48),p=cam.at(x,hang(x),z);if(!p)continue;if(px!==undefined)stroke(g,z<2.4?'#3a2a5c':'#2a1c48',px,py,p.x,p.y,1);px=p.x;py=p.y}
  }
}
const duskLook=(own,h,power=1,gold=0)=>{const c=gold?GOLD:own?TEAL:CORAL,w=n=>max(1,round(h/n));return {shade:gold?[.62,.42,.5]:own?[.26,.4,.7]:[.46,.3,.56],light:gold?[1.14,1,.8]:[1.08,1,.92],
  rim:[{from:[-.9,-.42],color:c,width:w(92),power:.74*power},{from:[.9,-.42],color:c,width:w(120),power:.6*power}]}};
const dustTones=own=>own?[0x4a3650,0x6d5160,0x96756c,0xbd9c80,0xdccca6,0xd4f6e2]:[0x44284a,0x6a3a4e,0x96545a,0xc27a64,0xe6a67c,0xffd2a2];
function shadow(g,p,own,wide=.4){if(!p)return;g.save();g.globalAlpha=.62;g.fillStyle='#0d0824';g.beginPath();g.ellipse(p.x,p.y,wide*p.k,wide*p.k*.2+1,0,0,7);g.fill();g.restore()}
function puffs(g,p,own,seed,n=9,big=1){
  const r=rng(seed);
  for(let i=n-1;i>=0;i--)for(const e of [-1,1]){const u=i/n;L.dust(g,dustTones(own),p.x+e*(.12+u*.5+r()*.05)*p.k*big,p.y-(.02+u*.05+r()*.035)*p.k*big,(.1+sin(u*PI)*.055+r()*.035)*p.k*big,.22+u*.68,i+seed+(e>0?1:0))}
  for(let i=0;i<20;i++){const a=(.06+r()*.88)*PI,d=(.2+r()*.62)*p.k*big,x=p.x+cos(a)*d*1.2,y=p.y-sin(a)*d*.42;box(g,'#1c1030',x,y+1,2,2);box(g,own?'#d3c9a0':'#ffb98a',x,y,2,1)}
}
function racer(g,cam,name,at,pose,own,up=0,k=1,look){
  const p=cam.at(...at);p.k*=k;const size=p.k*(pose.span||140)/100,b=bird(name,{span:140,...pose,roll:-cam.roll},size,look||duskLook(own,size));
  shadow(g,p,own);puffs(g,p,own,own?3:8,own?10:8);
  stand(g,b,p.x,p.y-up*p.k);return p;
}
function streaks(g,cam,list){
  g.save();g.globalCompositeOperation='screen';
  for(const l of list){const a=cam.at(l.x,l.y,l.z),b=cam.at(l.x,l.y,l.z+.95);if(!a||!b)continue;const f=g.createLinearGradient(a.x,a.y,b.x,b.y),c=rgb(tone(l));f.addColorStop(0,`rgba(${c},.85)`);f.addColorStop(1,`rgba(${c},0)`);g.strokeStyle=f;for(const [w,e] of [[.075,.4],[.035,.75]]){g.globalAlpha=e;g.lineWidth=max(1,a.k*w);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}}
  g.restore();
}
const speed=(g,cam,n,seed,c)=>{const v=cam.at(0,cam.y,400),r=rng(seed);g.save();g.globalCompositeOperation='screen';for(let i=0;i<n;i++){const a=r()*2*PI,d=.45+r()*.75;g.globalAlpha=.16+r()*.3;stroke(g,c[i%c.length],v.x+cos(a)*d*430,v.y+sin(a)*d*430,v.x+cos(a)*d*(470+r()*90),v.y+sin(a)*d*(470+r()*90),r()<.25?2:1)}g.restore()};
function race({skill='dash',edge=3.4,all=0,poseM,poseA,atM=[.34,0,1.7],atA=[-.74,0,3.35],hop=0,power=1,ambient,up=.02,after,lookA,camera={}}={}){
  const cam=lens(W,H,{x:-.1,y:.5,yaw:-.02,pitch:-.03,roll:.04,zoom:.98,...camera}),lights=lanterns({edge,skill,all}),g=frame();
  g.drawImage(sky(cam),0,0);
  g.drawImage(lane(cam,lights,{power,ambient}),0,0);
  const items=[...crowd(cam,lights,{hop,edge,all}),...lights.filter(l=>!l.hung).map(l=>hold(cam,l))];
  items.push({z:atA[2],draw(q){racer(q,cam,'admiral',atA,poseA,0,.02,1,lookA)}});
  items.sort((a,b)=>b.z-a.z);
  if(skill==='flair')lines(g,cam,lights);
  const back=items.filter(i=>i.z>=atM[2]+.05);
  for(const i of back.filter(i=>i.z>atA[2]))i.draw(g);
  if(skill==='flair')for(const l of [...lights].sort((a,b)=>b.z-a.z))hold(cam,l).draw(g);
  if(skill==='dash')streaks(g,cam,lights);
  for(const i of back.filter(i=>i.z<=atA[2]))i.draw(g);
  after?.(g,cam);
  if(skill==='forage')grains(g,cam);
  racer(g,cam,'mabel',atM,poseM,1,up);
  for(const i of items.filter(i=>i.z<atM[2]+.05))i.draw(g);
  const r=rng(41);for(let i=0;i<46;i++){const x=r()*W,y=80+r()*330;box(g,r()<.6?'#b9fff1':'#ffd2a0',x,y,1+(r()>.8),1)}
  L.vignette(g,W,H,.5);
  return g;
}
// A trail of corn from one lamp on the ground to the next.
function grains(g,cam){const r=rng(12);for(let i=0;i<110;i++){const z=1.02+r()*4.5,q=cam.at(.34+sin((z-1.6)*2.2)*.62+r()*.16,0,z);if(q){const s=max(1,round(q.k*.011));box(g,'#2a1838',q.x,q.y,s*2,s);box(g,i%3?'#ffd95e':'#fff4b8',q.x,q.y-s,s*2,s)}}}
const front={lean:.3,open:.78,soar:.12,beat:.2};
const poses={
  dash:[{...run(2,front),yaw:.12,elevation:.03},{...run(5,{lean:.24,open:.62,soar:.16}),yaw:-.18,elevation:.05}],
  forage:[{...run(1,{lean:.46,open:0,wing:.2,duck:12,thrust:7}),yaw:.3,elevation:.03},{...run(5,{lean:.4,open:0,wing:.2,duck:9}),yaw:-.3,elevation:.05}],
  flair:[{...run(4,{lean:0,open:.98,soar:.86,beat:.05,duck:-2}),yaw:.14,elevation:.03},{...run(1,{lean:0,open:.9,soar:.7,beat:.05}),yaw:-.2,elevation:.05}]
};
// The whistle: a held breath in the dark, then every lantern in the county is hers.
function whistle(){
  return race({all:1,edge:99,hop:1,power:1.5,ambient:[.06,.08,.26],atM:[.26,0,1.3],atA:[-1.02,0,3.3],up:.1,camera:{pitch:-.075,y:.5,roll:.075,zoom:.95},
    poseM:{...run(2,{lean:.34,open:1.06,soar:.34,beat:.05,thrust:6,gape:6,air:13}),yaw:.08,elevation:.01,span:200},
    poseA:{...run(5,{lean:-.02,open:0,wing:.6,awe:1,gape:4,look:.5}),expression:'surprised',yaw:.1,elevation:.05},
    lookA:{shade:[.12,.13,.34],light:[.34,.36,.62],rim:[{from:[.95,-.2],color:TEAL,width:2,power:.75}]},
    after(g,cam){const p=cam.at(.26,.6,1.6);L.glow(g,p.x,p.y,330,TEAL,.5);L.rays(g,p.x,p.y,460,0,0xc8fff2,.5,20,.05);speed(g,cam,46,4,['#d8fff6','#7ff2e6','#fff1c4'])}});
}
// The win: they let the lanterns go.
function win(){
  const cam=lens(W,H,{x:-.32,y:.62,yaw:-.02,pitch:-.17,roll:0,zoom:.9}),g=frame(),lights=lanterns({all:1,gold:1}).filter((l,i)=>i%3===0),r=rng(19);
  g.drawImage(sky(cam,{late:1,home:0}),0,0);
  const glowing=[{x:.5,y:.9,z:1.1,k:1.5,gold:1},{x:-1,y:1.4,z:2.6,k:1.2,gold:1},...lights];
  g.drawImage(lane(cam,glowing,{power:1.15,ambient:[.15,.14,.36]}),0,0);
  const up=[];for(let i=0;i<64;i++){const z=1.7+r()**.7*13,x=(r()*2-1)*(1.1+z*.72)+.3,y=1.55+r()**.8*z*.62+(z<3?.35:0);up.push({x,y,z,own:0,k:1.15,gold:1})}
  for(const l of up.sort((a,b)=>b.z-a.z)){const p=cam.at(l.x,l.y,l.z);if(p&&p.y>-20&&p.x>-20&&p.x<W+20)lamp(g,p,1,1.2,clamp(1.2-l.z/18,.45,1),'egg',1)}
  const items=[...crowd(cam,lights,{hop:.7,all:1,gold:1,seed:6}),...lights.map(l=>hold(cam,l))].sort((a,b)=>b.z-a.z);
  for(const i of items.filter(i=>i.z>2.4))i.draw(g);
  const cheer={rise:7,feet:3,pitch:-.08,spread:1.2,bank:.06,dip:-.22,look:0,tilt:.06,tuck:0,gape:3,soar:.72,reach:.62};
  const put=(name,at,pose,k=1)=>{const p=cam.at(...at),n=p.k*1.4*k;shadow(g,p,1,.34*k);stand(g,bird(name,{span:140,elevation:.04,...pose},n,duskLook(1,n,1,1)),p.x,p.y)};
  put('admiral',[1.9,0,2.95],{action:'interact',frame:1,yaw:-.7,expression:'focused'},.95);
  put('white',[-.16,0,2.44],{action:'emote',frame:3,yaw:.7,expression:'happy'});put('red',[.9,0,2.4],{action:'emote',frame:4,yaw:-.8,expression:'happy'});
  put('mabel',[.37,0,2.06],{action:'emote',frame:4,yaw:.16,expression:'happy',motion:cheer},1.12);
  put('dark',[.02,0,1.86],{action:'emote',frame:2,yaw:.8,expression:'happy'},.72);put('mabel',[.72,0,1.84],{action:'emote',frame:5,yaw:-.8,expression:'happy'},.46);
  for(const [x,y,k] of [[668,70,120],[596,168,74],[318,54,86]])lamp(g,{x,y,k},1,1.9,1,'egg',1);
  for(let i=0;i<60;i++)box(g,'#ffd98a',r()*W,r()*H*.9,1,1);
  L.vignette(g,W,H,.45);
  return show(g,q=>RD.verdict(q,{fade:'#080824',wide:720,name:'#ffe3a0',strong:.8}));
}
Object.assign(RD.shots,{
  's2-race':()=>show(race({poseM:poses.dash[0],poseA:poses.dash[1]}),q=>RD.hud(q)),
  's2-forage':()=>show(race({skill:'forage',poseM:poses.forage[0],poseA:poses.forage[1],ambient:[.12,.13,.34]}),q=>RD.hud(q,1,1)),
  's2-flair':()=>show(race({skill:'flair',poseM:poses.flair[0],poseA:poses.flair[1],atM:[.34,0,1.8],power:.5}),q=>RD.hud(q,1,0)),
  's2-whistle':()=>show(whistle(),q=>RD.hud(q,1,1,1)),
  's2-win':win
});
RD.lanterns={race,lanterns,lane,sky,lamp,crowd,hold,lens,poses,racer,duskLook,TEAL,CORAL,speed,puffs,shadow,quant};
})();
