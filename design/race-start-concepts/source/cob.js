// Concept 3. The two of them settle it on top of a hay bale first. Somebody has
// built the course out of kitchen odds and ends, with corncobs for racers.
(() => {
'use strict';
const {C,A,L,O,P,W,H,B,race,real,page,ui,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,grain,ink,hex,etch,bird,kid,stand,frame,straw,sparks}=RD,{world}=A;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,exp}=Math;
const light=B.scenes.dawn,BACK=258,EYE=96,xs=[150,360,570];
// ---- A racer: a cob on twig legs, a felt comb and the farm's scarf.
const made=new Map();
function cob(mine,{scale=1,yaw=.75,tip=0}={}){
  const id=[mine,scale,yaw,tip].join();if(made.has(id))return made.get(id);
  const w=world(110,110,{scale,elevation:.16}),s=w.at(55,100,-yaw,1),lean=y=>tip*y*.5;
  const kernels=mine?[P.amber,P.hay,P.hay,P.amber]:[P.slate,P.slate,P.violet,P.night],core=mine?P.pumpkin:P.night,scarf=mine?P.teal:P.wine;
  for(const z of [-4.6,4.6]){s.beam(P.oak,[lean(8)+1,17,z],[tip*z*1.2,1,z],2);s.beam(P.oak,[tip*z*1.2,1,z],[tip*z*1.2+5.4,.8,z],1.7)}
  // Fat kernels in straight columns, with the cob showing between them.
  for(let r=0;r<11;r++){
    const y=18+r*5.1,R=10.2*(1-(r/12.2)**3)*(r<2?.84+r*.08:1),n=10;
    s.drum(core,lean(y),y,0,5.4,max(1,R-1.5),max(1,R-1.5),.6);
    for(let i=0;i<n;i++){const a=(i+.5)/n*2*PI;s.box(kernels[floor(hash(r,i,mine?3:4)*4)],lean(y)+cos(a)*R,y,sin(a)*R,3.4,4.5,R*.56,1.5,0,0,-a)}
  }
  // The husk is peeled back for a tail and two wings.
  const leaf=(x,y,z,dx,dy,dz,m,n=7)=>{for(let i=0;i<n;i++){const u=i/(n-1);s.ball(m,lean(y)+x+dx*u,y+dy*u-5*u*u,z+dz*u,4.6*(1-u*.66),3.2*(1-u*.5),4.2*(1-u*.62),.9-u*.8)}};
  leaf(-8,22,0,-21,17,0,P.lime);leaf(-8,19,4,-20,8,7,P.leaf);leaf(-8,19,-4,-20,8,-7,P.leaf);leaf(-1,32,10,-15,-7,8,P.lime);leaf(-1,32,-10,-15,-7,-8,P.leaf);
  leaf(3,17,8,-7,-6,5,P.leaf,5);leaf(3,17,-8,-7,-6,-5,P.leaf,5);
  const T=72;for(const [x,y,r] of [[-5.4,T,4],[0,T+3.4,5],[5.4,T+.4,4]])s.ball(P.wine,lean(T)+x,y,0,r,r*1.2,3,1.8);
  for(const z of [-5,5]){s.ball(P.white,lean(60)+8.4,60,z,3.4,4.4,3.2,2.4);s.ball(P.night,lean(60)+11,60,z*1.1,2.1,3,2.1,1);s.ball(P.white,lean(60)+12.6,61.4,z*1.1,.9,.9,.9,4)}
  s.beam(P.pumpkin,[lean(54)+9,54,0],[lean(54)+18,52,0],5,3.4,1);
  s.drum(scarf,lean(47),47,0,5.6,11.6,11.6,1.6);s.beam(scarf,[lean(47)-10,47,5],[lean(47)-25,52,11],5,3,1);s.beam(scarf,[lean(47)-10,46,5],[lean(47)-22,41,12],4.4,2.8,1);
  const cv=w.draw({light,sun:C.daylight.sunAt(-2.25,light.high,.2)});made.set(id,cv);return cv;
}
const toy=(g,cv,x,y,k)=>g.drawImage(cv,round(x-55*k),round(y-100*k));
// ---- The top of the bale: straw, with a track of sawdust raked across it.
const hay=hex('2a1420 4a2228 74382a a35a2e cb8338 e9ab46 f9ca62 ffe48e fff5c0'),dust=hex('4c2830 74402f a0603a c98748 e5ab60 f5ca80 ffe2a4 fff2cc');
const lane=[292,372];
function top(g){
  g.drawImage(etch(W,H,(i,j)=>{
    const lip=BACK+3*noise(i/9,3,2,4);if(j<lip)return -1;
    const z=90/(j-EYE),x=(i-360)*z,on=smooth(lane[0]-3,lane[0]+3,j+4*(noise(i/14,j/9,2,7)-.5))*(1-smooth(lane[1]-3,lane[1]+3,j+5*(noise(i/11,j/9,2,9)-.5)));
    const fall=1-.3*smooth(BACK+16,BACK,j)-.22*smooth(385,450,j);
    if(on>.5){
      let v=.62+(noise(x*.35+20,z*30,2,3)-.5)*.3+(noise(i*.9,j*1.1,2,8)-.5)*.3;
      const mid=abs(j-329)<1.2&&(i+j)%26<15;if(mid)v+=.32;
      for(const e of lane)v-=.22*exp(-abs(j-e)*.22);
      return ink(dust,clamp(v*fall),i,j,.8);
    }
    const a=noise(i*.21,j*.75,2,5),b=noise(i*.07+40,j*1.6,2,6);
    return ink(hay,clamp((.56+(a-.5)*.62+(b-.5)*.5+(hash(floor(i/7+j*.6),j,4)-.5)*.22)*fall),i,j,.8);
  }),0,0);
  straw(g,360,BACK+4,380,7,300,4,()=>.72,17);straw(g,120,402,190,24,120,6,()=>.68,24);straw(g,610,404,190,22,120,7,()=>.66,24);
  // Matchstick rails along the far side, and a finish made of string.
  for(let x=22;x<W;x+=29){box(g,'#5a2c2a',x+1,276,3,18);box(g,'#f0c688',x,275,3,17);box(g,'#d8432e',x,273,3,4)}
  stroke(g,'#5a2c2a',0,284,W,284,1);stroke(g,'#f7d9a4',0,282,W,282,1);
}
const shadow=(g,x,y,w)=>{g.globalAlpha=.4;oval(g,'#3a1420',x+w*.5,y+1,w,w*.24);g.globalAlpha=1};
function course(g,plan){
  race.heats.forEach((h,i)=>{
    const d=(race[plan].odds[i]-50)*1.15,lit=plan==='whistle'&&i===1,X=xs[i]-6,k=.98;
    const cv=C.daylight.within(light,()=>C.trackArt.obstacle(h.prop,-.35,false,.92,{scale:1.35,elevation:.24}).draw()),q=cv.width/108;
    shadow(g,X+58,332,20);g.drawImage(cv,round(X+60-48*q),round(334-70*q));
    const him=X-d-8,her=X+d-8,hop=lit?13:0;
    shadow(g,him,324,15);toy(g,cob(false,{scale:k,tip:lit?-.16:.1}),him,324,k);
    shadow(g,her,362,17);if(lit)L.glow(g,her,330,74,0xffe08a,.75);toy(g,cob(true,{scale:1.12,tip:lit?.42:.14}),her,362-hop,1.12);
    if(lit)for(let n=0;n<5;n++)stroke(g,'#fff6d0',her-26-n%2*5,334-n*8,her-44-n%3*8,335-n*8,1);
  });
}
const face=(k=1,side=1)=>({shade:[.62*k,.5*k,.66*k],light:[1.1*k,1.02*k,.92*k],rim:[{from:[-.85,-.5],color:0xffe2b0,width:4,power:.85,inner:.4},{from:[side*.4,.9],color:0xffc466,width:3,power:.45,inner:.3}]});
const lean=(pitch,extra={})=>({accent:{rise:0,pitch,spread:0,tilt:0,nod:.16,...extra}});
function table(plan){
  const lit=plan==='whistle',keep=B.paints.racer;
  B.paints.racer=()=>surface(4,4).canvas;const shade=B.paints.shade;B.paints.shade=(kind,...a)=>kind==='folk'?shade(kind,...a):surface(4,4).canvas;
  C.venues.seats[3].splice(0,99);
  const g=real({time:1200});B.paints.racer=keep;L.veil(g,'#f7b48c',.2,W,H);
  // The flock wants to see too.
  const small=face(.94);
  stand(g,bird('barnaby',{span:140,elevation:.1,yaw:.12,action:'idle',frame:2,...lean(.12)},206,small),322,322);
  stand(g,bird({color:3,owner:1,scarf:1,sex:'H',comb:2,tail:0},{span:140,elevation:.1,yaw:-.2,action:'idle',frame:4,...lean(.12)},198,small),414,320);
  stand(g,bird('mabel',{span:140,elevation:.06,yaw:.86,action:'idle',frame:0,expression:lit?'happy':undefined,...lean(lit?.02:.13)},452,face(1)),112,394);
  stand(g,bird('kipper',{span:140,elevation:.06,yaw:-.86,action:'idle',frame:2,expression:lit?'surprised':undefined,...lean(lit?-.06:.13)},462,face(1,-1)),606,396);
  top(g);course(g,plan);L.vignette(g,W,H,.34);
  const words=xs.map((x,i)=>ui.tag(plan,i,`left:${x*2-202}px;top:748px;width:404px`,true)).join('');
  page(g,ui.top()+words+ui.who('Mabel',208,200,true)+ui.who('Kipper',1020,142,false)+ui.bar(plan,'heat'));
}
// Down past the bale to the real thing. The toys stay where they were left.
function drop(){
  const g=real({time:1200});
  g.save();g.beginPath();g.moveTo(0,336);g.lineTo(150,346);g.lineTo(206,H);g.lineTo(0,H);g.clip();
  g.drawImage(etch(230,130,(i,j)=>{const front=j>34+i*.04,a=noise(i*.12,j*.9,2,5),b=noise(i*.8,j*.12,2,6);return ink(hay,clamp((front?.3+(b-.5)*.5:.62+(a-.5)*.6)-(abs(j-34-i*.04)<1.5?.2:0)-(front&&abs(i-j*.16-92)<4?.18:0)),i,j,.8)}),0,332);g.restore();
  straw(g,80,344,84,8,90,3,()=>.75,18);straw(g,176,398,8,60,30,5,()=>.6,14);
  shadow(g,44,366,24);toy(g,cob(false,{scale:1.5,tip:-.1}),44,366,1.5);shadow(g,108,376,26);toy(g,cob(true,{scale:1.6,tip:.1}),108,376,1.6);
  L.vignette(g,W,H,.16);page(g,ui.plaque(),false);
}
Object.assign(RD.shots,{'3-plan':()=>table('coast'),'3-whistle':()=>table('whistle'),'3-start':drop});
})();
