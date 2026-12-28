// Concept 1. A farmer holds an egg to a lamp to see who is inside. The barn is
// dark, so the egg is the only light, and hatching it is what lights the room.
(() => {
'use strict';
const {C,L,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,grain,ink,hex,etch,bird,stand,frame,show,text,kid,outline,under,ovum,straw,sparks,crown,button,skills}=RD;
const {sin,cos,PI,abs,floor,min,max,round,hypot,sqrt,exp}=Math;
const wood=hex('07040c 0e0712 190c18 28121c 3d1c1f 582a21 7a3f25 9f5a2a c37c36 e2a24c f7c76c');
const yolk=hex('24080c 43100f 6b1c11 952f13 bd4b17 df701f f5982f ffbd49 ffdc72 fff0a6 fffbdc');
// ---- Boards, lit from one place. `shade(x,y)` is 1 where a shadow falls.
function wall(cx,cy,reach,power,shade,floorY=372){
  return etch(W,H,(x,y)=>{
    const n=floor(x/27),u=x-n*27,d=hypot((x-cx)/1.18,y-cy)/reach;
    let v=power*exp(-d*d*1.15)+.02;
    if(y<floorY){
      const t=(noise(x*2.2+n*50,y/13,2,4)-.5)*.3+(noise(x*1.1+n*31,y/40,3,9)-.5)*.26+(hash(n,3,5)-.5)*.2;
      v*=1+t;if(u<1.2)v*=.35;else if(u<2.4)v*=1.18;
      if(abs(y-118)<7||abs(y-300)<6)v*=abs(y-118)===6||abs(y-300)===5?.5:1.16; // cross rails
    }else{const k=(y-floorY)/(H-floorY);v*=(.72+.5*k)*(1+(noise(x/7,y*1.6,2,5)-.5)*.6)}
    const s=shade?shade(x,y):0;
    v*=1-.86*s;
    return ink(wood,clamp(v),x,y,.95);
  });
}
// ---- The egg with a lamp behind it.
const veins=(()=>{let cv;return ()=>{
  if(cv)return cv;
  const g=surface(240,320),r=rng(41);
  function grow(x,y,a,l,k,deep){
    for(let i=0;i<l;i++){const X=x+cos(a)*3,Y=y+sin(a)*3;stroke(g,'#fff',x,y,X,Y,max(1,round(k)));x=X;y=Y;a+=(r()-.5)*.52;k*=.975;
      if(deep<4&&r()<.105)grow(x,y,a+(r()<.5?-1:1)*(.5+r()*.6),l*.62-i*.3,k*.72,deep+1)}
  }
  for(let i=0;i<9;i++)grow(120,176,i/9*2*PI+r()*.4,34,2.9,0);
  return cv=RD.shape(g.canvas,1,1);
}})();
function candle(g,cx,cy,rx,ry,{chick,warm=1,crack=0}={}){
  const body=chick&&outline(chick,1,3),vein=veins();
  const cv=etch(round(rx*2.4),round(ry*2.4),(i,j)=>{
    const x=i-rx*1.2,y=j-ry*1.2,u=x/rx,v=y/ry,d=ovum(u,v);
    if(d>1)return -1;
    // Brightest low down, where the lamp is, and it dims where the shell turns away.
    let t=.34+.66*exp(-(u*u*1.1+(v-.5)**2*.95))*warm;
    t*=1-.62*d**7;t+=(noise(x+300,y+300,3,6)-.5)*.075+(hash(round(x),round(y),8)>.986?.12:0);
    const cell=-.6+.1*cos(u*3.2)+.02*sin(u*9);
    if(v<cell)t+=.13;else if(v<cell+.022)t-=.12;
    else{const q=vein.at(x*1.12+120+vein.pad,y*1.1+160+vein.pad);t-=q*.2*clamp((v-cell)*4)}
    if(body){const s=under(body,x,y,2,ry*.63);t*=1-.8*s;if(s>.04&&s<.5)t+=.05}
    return ink(yolk,clamp(t*1.02),i,j,.9);
  });
  g.drawImage(cv,round(cx-cv.width/2),round(cy-cv.height/2));
  if(crack){const r=rng(5);let x=cx-rx*.5,y=cy-ry*.44;const pts=[[x,y]];for(let i=0;i<9;i++){x+=rx*.115;y+=(i%2?1:-1)*(7+r()*9);pts.push([x,y])}
    for(let i=1;i<pts.length;i++){stroke(g,'#ffffff',...pts[i-1],...pts[i],3);stroke(g,'#fff7c8',pts[i-1][0],pts[i-1][1]+2,pts[i][0],pts[i][1]+2,1)}}
}
// ---- A punched tin lamp. The egg sits in its collar.
function lamp(g,cx,y,w,h,power=1){
  const tin=hex('0c0710 1a0d17 2c161f 452525 65392a 8c5530 b87c3c e3ae57 fff0b0');
  const holes=[];for(let r=0;r<3;r++)for(let i=-4;i<=4;i++)holes.push([(i+(r%2)*.5)/4.6,(r+1)/4.2]);
  g.drawImage(etch(w,h,(i,j)=>{
    const u=(i+.5)/w*2-1,v=j/h,lip=v<.13,k=lip?1:.93;if(abs(u)>k)return -1;
    let t=.2+.3*sqrt(1-(u/k)**2)*(1-v*.55)+(noise(i*2,j,3,7)-.5)*.1;if(lip)t+=.36*(1-v/.13)+.1;
    let glowing=0;for(const [a,b] of holes){const X=sin(clamp(a,-1.05,1.05)*1.35)*.93,q=hypot((u-X)*w/2/max(.3,cos(a*1.35)),(v-b-.06)*h);if(q<3.4)glowing=1;else if(q<5)t+=.16}
    if(glowing)return 0xffe9a0;
    return ink(tin,clamp(t*power),i,j,.9);
  }),round(cx-w/2),y);
}
// Warm on the side that faces the egg, and nearly lost in the dark on the other.
const facing=(side,k=1,pale)=>({shade:pale?[.44*k,.27*k,.17*k]:[.2*k,.09*k,.2*k],light:pale?[1.2*k,.95*k,.6*k]:[1.22*k,.72*k,.44*k],rim:[{from:[side*.97,.24],color:0xffc862,width:4,power:.9*k,inner:.42},{from:[side*.6,-.8],color:0xff8a32,width:3,power:.55*k,inner:.3}],fade:null});
const near=(g,who,pose,size,x,y,side,k=1,deep=.2,pale)=>{
  const b=bird(who,{span:140,elevation:.03,...pose},size,facing(side,k,pale)),q=surface(W,H);stand(q,b,x,y);
  // The far side of each bird falls away into the dark.
  RD.relight(q,(X)=>{const a=clamp((side>0?X-(x-b.n*.27):(x+b.n*.27)-X)/(b.n*.5)),v=mix(deep,1.08,a*a*(3-2*a));return [v,v*.98,v*(.9+.1*a)]});
  g.drawImage(q.canvas,0,0);
};
const heat=(cx,cy,r)=>(x,y)=>clamp(1.12-hypot((x-cx)/1.5,y-cy)/r);
// ---- Three moments.
function dark(){
  const g=frame(),cx=360,cy=196,rx=92,ry=124;
  g.drawImage(wall(cx,cy+20,250,.44),0,0);
  // The rest of the flock has crept in to look.
  [['king',222,372,236,1,.5],['rust',500,374,214,-1,.5]].forEach(([w,x,y,n,s,k])=>near(g,w,{action:'idle',frame:0,yaw:s*.8,look:0},n,x,y,s,k,.3,1));
  L.glow(g,cx,cy+34,250,0xff8a2c,.42);
  lamp(g,cx,cy+ry-16,128,112,1);
  const chick=kid({dip:.16,look:0,squash:1,flap:.02,yaw:1.5},182);
  candle(g,cx,cy,rx,ry,{chick});
  // Light spilling over the collar.
  L.glow(g,cx,cy+ry-14,120,0xffc060,.7);L.glow(g,cx,cy+30,210,0xffa040,.34);
  near(g,'mabel',{action:'idle',frame:0,yaw:1.02,expression:'surprised'},520,112,470,1,1);
  near(g,'barnaby',{action:'idle',frame:0,yaw:-1.02,expression:'surprised'},540,612,474,-1,1);
  straw(g,cx,434,430,58,900,7,heat(cx,360,190),26);
  sparks(g,cx,170,250,150,34,8);
  L.vignette(g,W,H,.62);
  return show(g,q=>{text(q,'Hold to look inside',720,868,{size:36,align:'center',color:'#ffe2a0',edge:'#14060e',thick:4,drop:0})});
}
// Half a shell, seen from the front, with the light still in it.
function cup(g,cx,cy,rx,ry,back){
  const r=rng(12),edge=Array.from({length:40},(_,i)=>(i%2?1:-1)*(3+r()*7));
  g.drawImage(etch(round(rx*2.3),round(ry*2.3),(i,j)=>{
    const x=i-rx*1.15,y=j-ry*1.15,u=x/rx,v=y/ry;if(ovum(u,v)>1)return -1;
    const k=clamp((u+1)*13,0,38),n=floor(k),e=mix(edge[n],edge[n+1],k-n);
    const lip=(back?-6-sqrt(max(0,1-u*u))*13:4+sqrt(max(0,1-u*u))*9)+e*(back?.7:1);
    if(y<lip)return -1;
    if(back)return ink(yolk,.72+.25*(1-abs(u))+(noise(x+50,y+50,3,3)-.5)*.1,i,j);
    if(y<lip+2)return 0xfffbe0;
    return ink(yolk,clamp(.44+.42*exp(-(u*u*1.4+(v-.2)**2*2))-.3*ovum(u,v)**6+(noise(x+90,y+9,3,6)-.5)*.07),i,j,.9);
  }),round(cx-rx*1.15),round(cy-ry*1.15));
}
function shell(g,x,y,k,a,seed){
  const r=rng(seed),pts=Array.from({length:7},(_,i)=>{const t=i/7*2*PI+a;return [x+cos(t)*k*(.7+r()*.5),y+sin(t)*k*(.45+r()*.4)]});
  const fill=(c,dx,dy,s)=>{g.fillStyle=c;g.beginPath();for(const [X,Y] of pts)g.lineTo(round(x+(X-x)*s+dx),round(y+(Y-y)*s+dy));g.fill()};
  fill('#4a180f',0,2,1.12);fill('#d3772a',0,1,1);fill('#ffe39a',0,-1,.86);fill('#fffbe0',-1,-2,.5);
}
function burst(){
  const g=frame(),cx=360,cy=272,rx=78,ry=98,pose={rise:12,flap:1.72,gape:4.5,dip:-.24,yaw:0,step:0};
  const chick=kid(pose,182,{shade:[.86,.6,.5],light:[1.14,1.02,.9],rim:[{from:[0,1],color:0xfff6c4,width:5,power:.9,inner:.5}]});
  // Lit from below, a chick throws a shadow as big as the barn.
  const big=outline(chick,1.86,3);
  g.drawImage(wall(cx,cy-40,390,1.06,(x,y)=>under(big,x,y,cx,296)),0,0);
  L.rays(g,cx,cy-10,430,2,0xffc65a,.2,16,.05,3);
  [['king',204,376,250,1],['snow',520,376,238,-1]].forEach(([w,x,y,n,s],i)=>near(g,w,{action:'emote',frame:3+i%2,yaw:s*.72,expression:'happy'},n,x,y,s,.94,.62,1));
  L.glow(g,cx,cy,230,0xffb040,.55);
  lamp(g,cx,cy+ry-14,118,100,1.2);
  cup(g,cx,cy,rx,ry,true);stand(g,chick,cx,cy+52);cup(g,cx,cy,rx,ry,false);
  L.glow(g,cx,cy+8,120,0xfff0a8,.5);
  near(g,'mabel',{action:'emote',frame:4,yaw:.95,expression:'happy'},480,92,482,1,1.06,.34);
  near(g,'barnaby',{action:'emote',frame:3,yaw:-.95,expression:'happy'},500,634,486,-1,1.06,.34);
  [[232,142,17,.4],[272,66,12,1.9],[452,58,14,2.8],[500,150,19,4.1],[182,100,10,5],[548,92,11,.9],[270,210,8,2.2]].forEach(([x,y,k,a],i)=>shell(g,x,y,k,a,i+3));
  straw(g,cx,440,430,46,760,7,heat(cx,350,260),26);
  sparks(g,cx,210,330,190,90,4);L.vignette(g,W,H,.42);
  return show(g,q=>{text(q,'Honey',720,812,{size:144,align:'center',color:'#fff1b8',edge:'#1a0710',thick:7,drop:8});text(q,'She’s best at Flair',720,868,{size:36,align:'center',color:'#ffd878',edge:'#1a0710',thick:5,drop:0})});
}
function glory(){
  const g=frame(),lx=506,ly=330;
  const pose={action:'emote',frame:4,yaw:-.5,expression:'happy',span:140,elevation:.03},mabel=bird('mabel',pose,250,{});
  const side=bird('mabel',{action:'idle',frame:0,yaw:-1.5,span:140,elevation:.03},250,{}),up=surface(side.cv.width+40,side.cv.height+40);up.drawImage(side.cv,20,40);crown(up,20+side.cv.width*.32,49,1.9,'#fff');
  const big=outline({...side,cv:up.canvas,x:side.x-20,y:side.y-40},1.72,2);
  // Her shadow alone wears the crown.
  g.drawImage(wall(lx-10,ly-70,400,.92,(x,y)=>under(big,x,y,470,372),366),0,0);
  L.glow(g,lx,ly-30,260,0xffa23c,.36);
  const beam=(k=1)=>side=>({shade:[.52*k,.34*k,.26*k],light:[1.16*k,.92*k,.62*k],rim:[{from:[side,.1],color:0xffd070,width:4,power:.85,inner:.5}]}),lookOf=beam();
  const put=(w,x,y,n,p,side)=>stand(g,bird(w,{span:140,elevation:.03,...p},n,lookOf(side)),x,y);
  put('king',628,372,190,{action:'emote',frame:3,yaw:-.75,expression:'happy'},-1);
  put('snow',690,398,200,{action:'emote',frame:4,yaw:-.8,expression:'happy'},-1);
  // A bale holds the shell, which is the lamp now, and the cup.
  g.drawImage(RD.lit(RD.prop('bale',150,120,q=>RD.bale(q.at(75,92,.12,5.2)),{elevation:.2}),(x,y)=>{const v=clamp(1.15-y/210);return [v,v*.8,v*.62]}),lx-75,300);
  const chick=kid({rise:2,flap:.7,dip:-.12,yaw:-.35},96,{shade:[.9,.66,.5],light:[1.12,1,.9]});
  cup(g,lx,ly-14,38,48,true);stand(g,chick,lx,ly+10);cup(g,lx,ly-14,38,48,false);
  L.glow(g,lx,ly-10,130,0xffd070,.62);
  put('mabel',406,406,250,{...pose},1);put('barnaby',596,424,236,{action:'idle',frame:0,yaw:-.7,expression:'happy'},-1);
  straw(g,500,436,330,40,560,9,heat(lx,370,210),24);
  sparks(g,lx,240,260,150,50,14);L.vignette(g,W,H,.5);
  return show(g,q=>{
    const f=q.createLinearGradient(0,0,760,0);f.addColorStop(0,'#0c0510f2');f.addColorStop(.6,'#0c0510b0');f.addColorStop(1,'#0c051000');q.fillStyle=f;q.fillRect(0,0,760,900);
    text(q,'Backyard',84,206,{size:104,color:'#ffe6a0',drop:7});text(q,'champions',84,302,{size:104,color:'#ffe6a0',drop:7});
    text(q,'6 wins, 1 loss',84,392,{size:48,color:'#ffcf5c',drop:4});
    text(q,'Mabel never lost a race.',84,486,{size:34});text(q,'Next season, you race in Market B.',84,532,{size:34});
    button(q,'Start season 2',84,612,{w:380});
  });
}
Object.assign(RD.shots,{'1-egg':dark,'1-hatch':burst,'1-season':glory});
})();
