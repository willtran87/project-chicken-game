// Concept 1. Old country sales were run by candlelight: you were in for as long
// as your light burned. Every farm that wants the bird brings a lantern. The
// price climbs, and each one blows theirs out when it passes what they would pay.
(() => {
'use strict';
const {C,A,L,P,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,grain,ink,hex,etch,bird,stand,frame,show,text,prop,straw,sparks,button,relight,bale,lot,price}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,sqrt,exp}=Math;
// ---- A simple camera: x across, y up, z away, in rough bird-heights.
const F=500,EYE=1.62,Y0=142,at=(x,y,z)=>({x:360+F*x/z,y:Y0+F*(EYE-y)/z,k:F/z});
const RING=[3.05,2.55,5.05];
const seat=a=>({x:RING[0]*sin(a),z:RING[2]+RING[1]*cos(a)});
const seats=[-1.12,-.86,-.6,-.35,.33,.55,.78,1.02,1.27,1.53].map(seat);
// Who sits where. The last two bidders face each other across the ring.
const order=[6,8,2,0,9,3,7,1,5,4];
const rivals=order.map((n,i)=>({...lot.rivals[n],...seats[i],side:i<4?1:-1}));
const warm=[1.2,.68,.27];
// ---- The tent: striped canvas, sawdust and whatever light reaches them.
const cloth=(red,v,x,y)=>ink(red?hex('09040c 12060f 200a13 380f18 58161d 7e2322 a93a28 d15f34 ee8f4c'):hex('0c0812 170f1b 261925 432b30 684538 966843 c4934f e8bf6c fde59c'),clamp(v),x,y,.9);
const dust=hex('07040b 0f0911 1c1018 301b1e 4c2b24 70422c 976037 bf8445 e0ab58 f5cf7a ffebab');
function tent(lights,ambient=.05){
  const far=9.4;
  return etch(W,H,(i,j)=>{
    const u=(i-360)/F,v=(j-Y0)/F;
    let z=v>0?EYE/v:1e9,wall=z>far;
    if(wall){
      const x=u*far,y=EYE-v*far,n=floor(x/.62+40),w=x/.62+40-n;let e=ambient*1.1;
      for(const l of lights){const d=(l.x-x)**2+(l.y-y)**2*.8+(l.z-far)**2;e+=l.p*1.5/(1+d*.62)}
      // The canvas hangs in soft folds between its seams.
      let t=e*(.82+.2*sin(w*PI))+(noise(x*3+50,y*1.4+9,2,5)-.5)*e*.3;if(w<.05)t*=.55;
      if(y>3.05){t*=.55}else if(y>2.98)t*=.35;
      return cloth(n%2,t,i,j);
    }
    const x=u*z;let e=ambient;
    for(const l of lights){const d=(l.x-x)**2+(l.z-z)**2+l.y*l.y;e+=l.p*.44/(.3+d*.95)}
    const r=hypot(x/RING[0],(z-RING[2])/RING[1]),n=noise(x*9+90,z*7,2,3),m=noise(x*42+300,z*19,2,8);
    let t=e*(.8+(n-.5)*.34+(m-.5)*.26);
    t*=r<.86?1.1:r<.9?.5:.74;
    if(hash(floor(x*46),floor(z*17),6)>.985)t*=1.6;
    return ink(dust,clamp(t),i,j,.9);
  });
}
// ---- A stable lantern, on or out.
const frameOf=(s,k)=>{const M=P.iron;s.drum(M,0,1.6,0,3.2,7,7,.8);s.drum(M,0,4,0,1.8,5.6,5.6,.5);s.drum(M,0,21.4,0,2.2,5.8,5.8,.6);s.drum(M,0,23.6,0,2.6,4.2,4.2,1);s.drum(M,0,26,0,2.2,2.2,2.2,.6);
  for(let i=0;i<=40;i++){const a=PI*i/40;s.ball(M,cos(a)*6.2,23+sin(a)*10,0,.7,.7,.7,.3)}
  for(const x of [-6.1,6.1])s.box(M,x,12.6,0,.9,18,.9,.2)};
const body=()=>prop('stablelamp',120,170,q=>frameOf(q.at(60,156,0,4.2)),{elevation:.12});
function lamp(g,x,y,k,on,seed=1){
  // x, y is the middle of its base. k is its height in pixels.
  const s=k/150,cv=body(),X=x-60*s,Y=y-156*s;
  const cx=x,cy=y-55*s,rx=23*s,ry=36*s;
  g.drawImage(etch(ceil(rx*2)+2,ceil(ry*2)+2,(i,j)=>{
    const u=(i-rx)/rx,v=(j-ry)/ry;if(abs(u)>1-.16*v*v*v*v-.08*abs(v))return -1;if(abs(v)>1)return -1;
    if(!on){let t=.24+.22*(1-abs(u))*(1-v)*.6;if(abs(u+.45)<.09&&v<.4)t+=.42;return ink(hex('0b0b18 121324 1b1e36 2a3050 434d74 6f7ca6'),clamp(t+(noise(i/3,j/3,2,seed)-.5)*.14),i,j,.7)}
    const f=hypot(u/.42,(v-.25)/(v<.25?.85:.42)),t=1.05-.34*f-.22*u*u;return ink(hex('8c2f10 bd4b17 e2741f f79a30 ffbf4b ffdc72 fff0a6 fffde4'),clamp(t),i,j,.8);
  }),round(cx-rx),round(cy-ry));
  g.imageSmoothingEnabled=false;
  const f=surface(cv.width,cv.height);f.drawImage(cv,0,0);relight(f,(a,b)=>on?[.6,.38,.28]:[.26,.27,.5]);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(f.canvas,round(X),round(Y),round(120*s),round(170*s));g.imageSmoothingEnabled=false;
}
function flare(g,x,y,k,p=1){L.glow(g,x,y-k*.37,k*1.5,0xff9a34,.62*p);L.glow(g,x,y-k*.37,k*.46,0xfff0b0,.75*p)}
// A thread of smoke from a wick that has just gone out.
function smoke(g,x,y,k,seed,a=.6){
  const r=rng(seed);let X=x,p=r()*6;g.save();
  for(let i=0;i<k;i++){const u=i/k,w=1+u*k*.035;X=x+sin(i/(k*.12)+p)*u*k*.11+u*k*.1;g.globalAlpha=a*(1-u)**1.1*.8;box(g,'#aab4dc',X-w/2,y-i,max(1,w),1);g.globalAlpha*=.7;box(g,'#e3e8ff',X-w/2,y-i,max(1,w*.4),1)}g.restore();
}
// ---- Birds, lit by their own lantern or by nobody's.
const mood=(on,side,k=1)=>on?{shade:[.5*k,.27*k,.25*k],light:[1.24*k,.92*k,.62*k],rim:[{from:[side*.96,.28],color:0xffc862,width:3,power:.9,inner:.45},{from:[side*.4,.92],color:0xff9238,width:2,power:.5,inner:.3}]}
  :{shade:[.1*k,.08*k,.19*k],light:[.27*k,.23*k,.4*k],rim:[{from:[side*.95,-.3],color:0x8a7ac8,width:2,power:.6,inner:.3}]};
const put=(g,who,x,y,n,pose,look)=>stand(g,bird(who,{span:140,elevation:.1,action:'idle',frame:0,...pose},n,look),x,y);
const shadow=(g,x,y,w,a=.5)=>{g.globalAlpha=a;oval(g,'#05020a',x,y,w,w*.2);g.globalAlpha=1};
const lampAt=r=>({x:r.x+r.side*.5,z:r.z-.42});
// The rest of the county came to watch. They are only shapes back there.
function watchers(g,list,k=1){
  const r=rng(12);
  for(let i=0;i<17;i++){const x=(i-8)*.72+(r()-.5)*.3,q=at(x,0,8.75+r()*.3);const who={color:[0,1,3,2][i%4],scarf:i%8,sex:i%3?'H':'R',comb:i%3,tail:i%2};
    let e=0;for(const l of list)e+=l.p/(1+(l.x-x)**2+(l.z-8.7)**2);
    const v=.1+min(.4,e*.46);put(g,who,q.x,q.y+3,96+(i%3)*8,{yaw:-x*.16,elevation:.12},{shade:[v*.5*k,v*.3*k,v*.42*k],light:[v*1.25*k,v*.86*k,v*.78*k]})}
}
function ring(g,bids,{blown,look=0}={}){
  [...rivals].sort((a,b)=>b.z-a.z).forEach((r,i)=>{
    const on=bids(r),p=at(r.x,0,r.z),q=lampAt(r),l=at(q.x,0,q.z),n=round(p.k*1.62),puff=blown&&blown(r),lamps=l.k*.56;
    shadow(g,p.x,p.y,n*.2);
    const yaw=clamp(-r.x*.34,-1.02,1.02);
    put(g,r.who,p.x,p.y,n,{yaw:puff?r.side*.9:yaw,frame:i%3,expression:puff?'surprised':undefined},mood(on,r.side,on?1:.92));
    shadow(g,l.x,l.y,lamps*.3);lamp(g,l.x,l.y,lamps,on,i);
    if(puff)smoke(g,l.x,l.y-lamps*.62,lamps*2.1,i+3,.95);
  });
}
const lightsOf=(on,extra=[])=>[...rivals.filter(on).map(r=>({...lampAt(r),y:.3,p:.8})),...extra];
const mine={x:-.86,z:2.55};
function names(q,list){for(const [i,r] of [...list].sort((a,b)=>a.x-b.x).entries()){const l=at(r.x,0,r.z);const left=r.side>0;text(q,r.name,left?min(l.x*2+70,650):max(l.x*2-60,796),(l.y-l.k*1.16)*2-(i%2?36:0),{size:28,align:left?'right':'left',color:'#ffe2a0',edge:'#14060e',thick:4,drop:0})}}
// Baxter, on a bale in the middle.
function block(g,who,pose,look,v=1,n=194){
  const p=at(0,0,RING[2]),cv=RD.lit(prop('bale',150,120,q=>bale(q.at(75,92,.12,4.5)),{elevation:.2}),()=>[v,v*.74,v*.5]);
  shadow(g,p.x,p.y+4,74,.6);g.drawImage(cv,round(p.x-75),round(p.y-86));if(who)put(g,who,p.x+1,p.y-46,n,pose,look);
}
function bidding(){
  const call=140,on=r=>r.max>=call,g=frame(),M=at(mine.x,0,mine.z),me=[{...mine,y:.45,p:1.15}],lights=lightsOf(on,me);
  g.drawImage(tent(lights),0,0);watchers(g,lights);
  ring(g,on,{blown:r=>r.max===135});
  for(const r of rivals.filter(on)){const q=lampAt(r),l=at(q.x,0,q.z);flare(g,l.x,l.y,l.k*.56,.85)}
  block(g,'baxter',{yaw:.22,scarf:false},{shade:[.56,.36,.36],light:[1.2,.98,.74],rim:[{from:[-.9,.4],color:0xffc862,width:3,power:.85,inner:.4},{from:[.9,.4],color:0xff9a3c,width:3,power:.75,inner:.4}]},.92);
  put(g,'mabel',92,480,446,{yaw:.98,elevation:.03},mood(1,1));
  lamp(g,250,440,160,1);flare(g,250,440,160,1);
  L.vignette(g,W,H,.4);
  return show(g,q=>{price(q,call,720,120,{size:120,thick:5});names(q,rivals.filter(on));text(q,'You',500,566,{size:32,align:'center',color:'#7ff0ea',edge:'#14060e',thick:4,drop:0})});
}
// Everyone else is dark. His new scarf is yours.
function won(){
  const g=frame(),lights=[{x:0,z:3.3,y:.5,p:1.7}],none=()=>false;
  g.drawImage(tent(lights,.035),0,0);watchers(g,lights,1.1);ring(g,none,{});
  for(const r of rivals){const q=lampAt(r),l=at(q.x,0,q.z);smoke(g,l.x,l.y-l.k*.36,l.k*1.5,round(r.x*9)+40,.62)}
  const near=(side,k=1)=>({shade:[.46*k,.24*k,.24*k],light:[1.24*k,.96*k,.64*k],rim:[{from:[side*.97,.2],color:0xffc862,width:4,power:.9,inner:.42}]});
  L.glow(g,360,350,250,0xff9430,.5);
  put(g,'barnaby',214,396,262,{yaw:.7,expression:'happy'},near(1,.86));
  put(g,'mabel',96,478,452,{yaw:.98,elevation:.03,action:'emote',frame:4,expression:'happy'},near(1));
  put(g,'baxter',606,474,470,{yaw:-.8,elevation:.03,expression:'happy'},near(-1));
  shadow(g,360,440,46,.6);lamp(g,360,440,190,1);flare(g,360,440,190,1.15);
  sparks(g,360,300,230,110,40,9);L.vignette(g,W,H,.46);
  return show(g,q=>{text(q,'Baxter is yours',720,128,{size:112,align:'center',color:'#ffe6a0',edge:'#14060e',thick:5,drop:6});price(q,lot.won,720,208,{size:64,thick:4});line(q,'Two farms stopped at 150',720,256);sales(q)});
}
const sales=q=>button(q,'See all sales',550,292,{w:340}),line=(q,s,x,y)=>text(q,s,x,y,{size:32,align:'center',color:'#f3dcc0',edge:'#14060e',thick:4,drop:0});
// Yours is the one that went out. Theirs is across the ring, and so is he.
function lost(){
  const g=frame(),lights=[{x:1.12,z:5,y:.5,p:1.5}],none=()=>false;
  g.drawImage(tent(lights,.035),0,0);watchers(g,lights,1.05);ring(g,none,{});block(g,null,null,null,.42);
  L.glow(g,508,290,150,0xff9430,.55);
  put(g,'cobble',430,352,236,{yaw:.62,elevation:.07,expression:'happy'},mood(1,1));
  put(g,'taken',592,356,244,{yaw:-.62,elevation:.07},mood(1,-1));
  shadow(g,512,360,28,.6);lamp(g,512,360,112,1);flare(g,512,360,112,1.1);
  put(g,'mabel',92,480,446,{yaw:.98,elevation:.03,expression:'sad'},{shade:[.13,.1,.24],light:[.44,.38,.6],rim:[{from:[.95,-.2],color:0xffa850,width:3,power:.8,inner:.4}]});
  lamp(g,250,440,160,0,3);smoke(g,250,372,250,6,1);smoke(g,252,372,190,9,.6);
  L.vignette(g,W,H,.44);
  return show(g,q=>{text(q,'Tin Horn Flyers took Baxter',720,122,{size:76,align:'center',color:'#ffe6a0',edge:'#14060e',thick:5,drop:5});price(q,lot.lost,720,208,{size:64,thick:4});line(q,'You stopped at 135',720,256);sales(q)});
}
Object.assign(RD.shots,{'1-bid':bidding,'1-won':won,'1-lost':lost});
RD.ring={tent,watchers,ring,rivals,at,lamp,flare,smoke,put,mood,shadow,lampAt,lightsOf,block,names};
})();
