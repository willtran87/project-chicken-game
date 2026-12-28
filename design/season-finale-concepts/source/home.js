// Concept 3. The fair is behind them and the farm is ahead. The egg hatches on
// the hay wagon, and each lantern along the lane is a race they won.
(() => {
'use strict';
const {C,A,L,O,P,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,grain,ink,hex,etch,bird,stand,frame,show,text,kid,prop,ovum,relight,button}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,sqrt,exp,atan2}=Math;
const season=[1,0,1,1,1,1,1,1],HZ=236;
// ---- The country: a wide sky and level fields.
function sky(g,stops,stars=0,seed=4){
  g.drawImage(L.gradient(W,H,stops),0,0);const r=rng(seed);
  for(let i=0;i<stars;i++){const x=r()*W,y=r()*r()*HZ*1.05,b=r();box(g,b>.86?'#fff8d8':b>.5?'#a9bff0':'#6f86c4',x,y,b>.95?2:1,b>.95?2:1);if(b>.975)O.gleam(g,x,y,3)}
}
function moon(g,x,y,r){
  L.glow(g,x,y,r*3.1,0x7fa4ff,.42);L.glow(g,x,y,r*1.7,0xfff0c0,.4);
  const tones=hex('d9bd84 ecd59c f8e8b8 fff5d2 fffbe6');
  g.drawImage(etch(r*2+2,r*2+2,(i,j)=>{const u=(i-r)/r,v=(j-r)/r,d=hypot(u,v);if(d>1)return -1;
    let t=.82-.2*d**4+(noise(i/(r*.26)+9,j/(r*.24)+4,1,6)-.5)*.36;for(const [a,b,c] of [[-.38,-.2,.24],[.3,.3,.3],[.36,-.42,.15],[-.18,.52,.17],[-.62,.3,.12]]){const q=hypot(u-a,v-b)/c;if(q<1)t-=.13*(1-q**3)}
    return ink(tones,clamp(t),i,j,.8)}),round(x-r),round(y-r));
}
function trees(g,tones,seed,y=HZ,k=1){
  // A level hedge with round orchard trees standing in it. This is flat country.
  const r=rng(seed*7+1);
  for(let x=-6;x<W+8;){const c=(3.4+r()*3.4)*k;if(r()<.72){box(g,tones[0],x-1,y-c*1.4,2*k,c*1.6);oval(g,tones[0],x,y-c*1.55,c,c*.95);oval(g,tones[1],x+c*.2,y-c*1.8,c*.6,c*.42)}x+=c*(1.3+r()*2.6)}
  for(let x=0;x<W;x++){const v=(2.4+hash(x>>1,seed,5)*1.6)*k;box(g,tones[0],x,y-v,1,v+4);if(hash(x,seed,3)>.5)box(g,tones[1],x,y-v,1,1)}
}
function fields(g,tones,vx=470){
  g.drawImage(etch(W,H-HZ,(x,y)=>{
    const d=(y+3)/70,a=(x-vx)/(y+5),strip=noise(floor(a*.42+40),3,.7,8),row=.5+.5*cos(a*5.6);
    let v=.24+strip*.5+(row-.5)*.24*clamp(d*1.7)+(noise(x/3,y,2,7)-.5)*.24+y/900;
    return ink(tones,clamp(v),x,y,.9);
  }),0,HZ);
}
function lane(g,y0,y1){
  const dirt=hex('4a2a2c 6d3f34 93583c ba7a4a dba062 f2c684');
  g.drawImage(etch(W,y1-y0,(x,y)=>{const u=y/(y1-y0),n=noise(x/16,y,2,4),m=noise(x/4,y*1.4,2,8),rut=smooth(.08,.03,abs(u-.34))+smooth(.1,.04,abs(u-.78));if(u<.08+n*.08||u>.93-m*.06)return m>.5?0x5d9a48:0x3f7a40;return ink(dirt,.46+n*.3+(m-.5)*.3-rut*.26,x,y,.9)}),0,y0);
}
// Round bales left out in the stubble, so the fields read as fields.
const bale=()=>prop('roundbale',110,90,q=>{const s=q.at(55,80,.5,3.4);s.drum(P.hay,0,9,0,15,9,9,1,0,PI/2);for(const r of [7,4.6,2.2])s.drum(r>5||r<3?P.wheat:P.hay,0,9,7.7,.8,r,r,.2,0,PI/2)},{elevation:.16});
function bales(g,list,tone){const cv=RD.lit(bale(),tone);for(const [x,y,k] of list){g.globalAlpha=.3;oval(g,'#0b1020',x+4*k,y,24*k,4*k);g.globalAlpha=1;g.drawImage(cv,round(x-55*k),round(y-80*k),round(110*k),round(90*k))}}
// ---- What they ride. Built from the county's own shapes.
const wheel=(s,x,y,z,R,rim,hub,n=8)=>{s.drum(P.oak,x,y,z,3,R,R,.8,0,PI/2);s.drum(rim,x,y,z+1,3,R*.86,R*.86,.6,0,PI/2);for(let i=0;i<n;i++){const a=i/n*PI*2;s.beam(P.oak,[x,y,z+3],[x+cos(a)*R*.86,y+sin(a)*R*.86,z+3],1.5,1.4,.3)}s.ball(hub,x,y,z+3.4,R*.22,R*.22,1.6,1)};
const WW=330,WH=230,K=3.3;
const wagon=front=>prop('wagon'+front,WW,WH,q=>{const s=q.at(WW/2,WH-12,0,K);
  if(!front){
    s.box(P.oak,0,17,0,78,3,24,.5);for(const x of [-37,0,37])s.box(P.wood,x,29,-12,2.6,24,2,.4);for(const y of [24,31,38])s.box(P.wood,0,y,-12.6,79,3.4,1.4,.4,0,0,0,(y%3)-1);
    const r=rng(5);for(let i=0;i<46;i++){const x=(r()-.5)*70,k=1-(x/42)**2;s.ball(i%3?P.hay:P.wheat,x,21+k*(9+r()*7),(r()-.5)*17,7+r()*5,4.6+r()*3,6,(r()-.5)*1.2)}
    for(let i=0;i<150;i++){const x=(r()-.5)*74,k=1-(x/42)**2,y=23+k*(12+r()*8),a=(r()-.5)*2.4;s.beam(i%2?P.wheat:P.hay,[x,y,9+r()*3],[x+cos(a)*6,y+sin(a)*3,10+r()*3],.7,.7,.2,r()*2-.6)}
  }else{
    for(const x of [-37,-12.5,12.5,37])s.box(P.wood,x,23,12.6,2.6,13,2,.4,0,0,0,.6);for(const y of [20,26.4])s.box(P.wine,0,y,12.2,79,4.2,1.4,.4,0,0,0,y%2);
    s.box(P.oak,42,13,0,12,2,3,.4);wheel(s,-23,12.5,13,12.5,P.amber,P.wine);wheel(s,25,12.5,13,12.5,P.amber,P.wine);
  }},{elevation:.1});
const TW=250,TH=210;
const tractor=()=>prop('tractor',TW,TH,q=>{const s=q.at(TW/2-6,TH-12,0,K);
  wheel(s,-14,15,-9,14,P.amber,P.wine,0);
  s.box(P.wine,12,20,0,34,12,13,2);s.box(P.wine,12,26.4,0,31,2,11,1,0,0,0,1);s.box(P.iron,29.6,20,0,2,10,11,.5);for(const y of [16.5,19.5,22.5])s.box(P.slate,30.8,y,0,.8,1.2,10,.2);
  s.box(P.iron,8,14,0,38,4,9,.8);s.drum(P.iron,16,34,-2,14,1.5,1.5,.4);s.drum(P.slate,16,41.6,-2,2.4,2,1.7,.4);
  s.box(P.slate,-15,23,0,13,2.4,13,1);s.box(P.slate,-21,30,0,2.4,14,12,1);s.beam(P.iron,[-4,26,0],[-8,34,0],1.4);s.drum(P.slate,-8.4,34.5,0,1.4,5,5,.5,.5);
  s.ball(P.wine,-14,25,9,15,5.4,3.4,.4);wheel(s,-14,15,10,15,P.amber,P.wine,6);wheel(s,22,8.6,9,8.6,P.amber,P.wine,6);
  s.ball(P.cream,31.4,25,5,2.4,2.8,2.8,3);s.ball(P.cream,31.4,25,-5,2.4,2.8,2.8,3)},{elevation:.1});
function egg(g,cx,cy,rx,ry,clip){
  const skin=hex('8f5a4a b98262 d9a981 eec9a0 f9e0bd fff0d6 fffcee');
  g.drawImage(etch(ceil(rx*2.4),ceil(ry*2.2),(i,j)=>{const x=i-rx*1.2,y=j-ry*1.1,u=x/rx,v=y/ry,d=ovum(u,v);if(d>1||clip&&!clip(x,y))return -1;
    let t=.76-.4*max(0,u*-.4+v*.7)-.32*d**5+.28*exp(-(((u-.3)/.32)**2+((v+.4)/.32)**2));if(hash(floor(i/3),floor(j/3),4)>.955)t-=.18;return ink(skin,clamp(t),i,j,.8)}),round(cx-rx*1.2),round(cy-ry*1.1));
}
// An ordinary league cup. The Golden Egg is kept for whoever wins the Crown.
const cupArt=()=>prop('leaguecup',90,100,q=>{const s=q.at(45,90,-.12,2.9);
  s.drum(P.wine,0,2.4,0,4.8,8,7.4,.6);s.box(P.cream,0,2.4,7.3,7,2.4,.8,.3);s.drum(P.amber,0,6,0,2.4,5.4,3,.4);s.drum(P.amber,0,9,0,4,1.7,1.7,.4);s.ball(P.amber,0,11,0,2.6,1.6,2.6);
  s.drum(P.amber,0,18,0,12,4.4,8.6,1.4);s.drum(P.amber,0,24.6,0,1.6,9.3,9.3,.5);s.drum(P.oak,0,25.2,0,.8,7.6,7.6,.3);
  for(const e of [-1,1])for(let i=0;i<=18;i++){const a=1.35-i/18*2.9;s.ball(P.amber,e*(7.6+cos(a)*5.4),18.4+sin(a)*4.6,0,1.05,1.05,1.05,.6)}
},{elevation:.14});
// ---- A lantern on a post. Dark if that race was lost.
function lantern(g,x,y,on,k=1){
  const w=round(8*k),h=round(19*k);
  stroke(g,'#2a1a2e',x-w*.7,y-h*.5,x,y-h*.95,1);stroke(g,'#2a1a2e',x+w*.7,y-h*.5,x,y-h*.95,1);
  box(g,'#23162a',x-w*.7,y-h*.62,w*1.4+1,3);box(g,'#23162a',x-w,y+h*.36,w*2+1,4);
  box(g,on?'#ff9a2c':'#34415f',x-w*.8,y-h*.5,w*1.6+1,h*.88);box(g,on?'#ffd25c':'#45557a',x-w*.5,y-h*.42,w+1,h*.74);
  if(on){oval(g,'#fff7cf',x,y,w*.28,h*.24)}else stroke(g,'#6b7ea6',x-w*.4,y-h*.36,x-w*.4,y+h*.1,1);
  box(g,'#23162a',x-w*.8,y-h*.5,1,h*.88);box(g,'#23162a',x+w*.8,y-h*.5,1,h*.88);
}
function fence(g,y,lights){
  const xs=season.map((_,i)=>44+i*90),plank=(a,b,x,yy,w,h)=>{box(g,'#2a1a2e',x,yy-1,w,h+2);box(g,a,x,yy,w,h);box(g,b,x,yy,w,2)};
  for(const j of [16,34])plank('#b9a0a6','#f1dfd2',0,y+j,W,7);
  for(const x of xs)plank('#c9b1b2','#fff2e0',x-6,y+2,12,60);
  if(lights)xs.forEach((x,i)=>{lantern(g,x,y-10,season[i],1.05)});
  return xs;
}
// Paint in daylight, then light the whole layer from wherever the lamps are.
const lampLight=(ambient,lamps)=>(x,y)=>{let [r,q,b]=ambient;for(const [X,Y,R,cr,cq,cb] of lamps){const d=((x-X)**2+((y-Y)*1.15)**2)/(R*R),k=1/(1+d*3.2)**2;r+=cr*k;q+=cq*k;b+=cb*k}return [r,q,b]};
const moonrim={rim:[{from:[.62,-.78],color:0xffffff,width:3,power:.8,inner:.4}]};
const at=(g,who,x,y,n,p)=>stand(g,bird(who,{span:140,elevation:.05,action:'idle',frame:0,...p},n,moonrim),x,y);
function fairground(g,x,y){
  L.glow(g,x,y-10,120,0xffa040,.66);L.glow(g,x,y,46,0xffe0a0,.6);
  for(const [dx,w,h,c] of [[-46,26,20,'#8a3448'],[-14,20,15,'#2b6b7c'],[36,28,22,'#9a5a30'],[64,18,13,'#5a3c78']])for(let i=0;i<h;i++){const u=i/h;box(g,i<h*.6?c:'#ffcf7a',x+dx-w/2*u**.7,y-h+i,w*u**.7,1)}
  const X=x+8,Y=y-34,R=27;for(let a=0;a<12;a++){const t=a/12*2*PI+.2;stroke(g,'#6a4a68',X,Y,X+cos(t)*R,Y+sin(t)*R,1)}
  for(let a=0;a<44;a++){const t=a/44*2*PI;box(g,['#ffd85e','#ff7a5c','#fff4c8','#6fe0d8'][a%4],X+cos(t)*R,Y+sin(t)*R,2,2)}stroke(g,'#6a4a68',X,Y,X-11,y,1);stroke(g,'#6a4a68',X,Y,X+11,y,1);
}
const nightField=hex('0b172b 10243a 173546 20494e 2f6054 4b7c60'),night=[[0,0x0a1033],[.2,0x141d4e],[.4,0x24346f],[.53,0x4a5f97],[1,0x4a5f97]];
function road(){
  const g=frame();sky(g,night,190);moon(g,590,84,46);
  L.cumulus(g,452,150,1,['#1a2553','#26356b','#3a4c86','#7c92c8'],12);
  trees(g,['#101b40','#22356a'],3);fairground(g,36,HZ+3);
  // Home: one lit window across the fields.
  const farm=RD.lit(O.model('barn'),()=>[.26,.28,.56]);g.drawImage(farm,612,HZ-66,92,90);L.glow(g,659,HZ-14,22,0xffd070,.8);box(g,'#ffe28a',656,HZ-19,6,7);
  fields(g,nightField);
  bales(g,[[402,262,.34],[566,272,.44],[454,300,.62]],()=>[.4,.46,.66]);
  const top=surface(W,H);lane(top,352,408);
  // The wagon and everyone on it.
  const wx=214,wy=396;top.globalAlpha=.35;oval(top,'#20122a',wx+4,wy-3,140,7);oval(top,'#20122a',514,wy-3,92,6);top.globalAlpha=1;
  stroke(top,'#3a2230',338,wy-44,430,wy-46,4);
  const X=round(wx-WW/2),Y=wy+12-WH;top.drawImage(wagon(0),X,Y);
  top.drawImage(cupArt(),wx-152,wy-184,90,100);for(let i=0,r=rng(2);i<60;i++){const x=wx-107+(r()-.5)*84,y=wy-84+(r()-.5)*9;stroke(top,['#f5c64c','#d79330','#ffea85'][i%3],x,y,x+(r()-.5)*18,y+(r()-.5)*7,1)}
  at(top,'snow',wx-36,wy-86,166,{yaw:.7,expression:'asleep'});
  at(top,'mabel',wx+92,wy-84,196,{yaw:-.62});
  egg(top,wx+30,wy-112,25,32);
  top.save();const nestR=rng(8);for(let i=0;i<120;i++){const x=wx+30+(nestR()-.5)*76,y=wy-86+(nestR()-.5)*14+abs(x-wx-30)*.05;stroke(top,['#f5c64c','#d79330','#ffea85'][i%3],x,y,x+(nestR()-.5)*18,y+(nestR()-.5)*7,1)}top.restore();
  top.drawImage(wagon(1),X,Y);
  const tx=520,TX=round(tx-TW/2),TY=wy+12-TH;at(top,'barnaby',tx-54,wy-72,190,{yaw:1.05});top.drawImage(tractor(),TX,TY);
  // The lamp hangs over the egg from a crooked pole.
  stroke(top,'#4a2a30',wx-6,wy-60,wx-6,wy-206,3);stroke(top,'#4a2a30',wx-6,wy-206,wx+26,wy-212,3);
  const lamp=[wx+28,wy-190];
  relight(top,lampLight([.24,.31,.66],[[...lamp,150,1.35,.86,.3],[640,wy-34,130,.9,.66,.34],[tx-10,wy-150,110,.62,.46,.2],...season.map((on,i)=>[44+i*90,404,52,on*.85,on*.5,on*.1])]));
  lantern(top,...lamp,1,.9);
  g.drawImage(top.canvas,0,0);
  L.glow(g,...lamp,120,0xffb04a,.6);L.glow(g,...lamp,30,0xfff0b0,.8);
  // Headlamps on the lane.
  const hx=tx+97,hy=wy-81;L.glow(g,hx,hy,34,0xfff0b8,.9);g.save();g.globalCompositeOperation='screen';const f=g.createLinearGradient(hx,0,W,0);f.addColorStop(0,'#ffe9a0a0');f.addColorStop(1,'#ffe9a000');g.fillStyle=f;g.beginPath();g.moveTo(hx,hy-3);g.lineTo(W,hy-6);g.lineTo(W,wy);g.lineTo(hx,hy+7);g.fill();g.restore();
  const front=surface(W,H);fence(front,404,false);relight(front,lampLight([.2,.25,.55],season.map((on,i)=>[44+i*90,396,44,on*1.2,on*.72,on*.2])));g.drawImage(front.canvas,0,0);
  season.forEach((on,i)=>{const x=44+i*90;lantern(g,x,394,on,1.05);if(on){L.glow(g,x,394,48,0xff9a34,.62);L.glow(g,x,394,16,0xfff2b0,.7)}});
  L.vignette(g,W,H,.42);
  return show(g,q=>{text(q,'Almost home',84,132,{size:72,color:'#eaf1ff',edge:'#0b1030',drop:6});text(q,'Hold to keep the egg warm',84,186,{size:36,color:'#ffd98a',edge:'#0b1030',drop:4})});
}
function moonrise(){
  const g=frame();sky(g,[[0,0x0a1033],[.3,0x18235a],[.62,0x33478a],[.86,0x5f78b4],[1,0x5f78b4]],210,9);
  const cx=360,cy=190;moon(g,cx,cy,176);
  // Bats of feather and firefly light. Nothing else moves.
  trees(g,['#0d1638','#1c2c60'],5,352,1.5);g.drawImage(etch(W,98,(x,y)=>ink(nightField,.2+noise(x/9,y,2,4)*.3,x,y)),0,352);
  // The top of the hay, close enough to touch.
  const top=surface(W,H),r=rng(3),heap=x=>384-52*exp(-(((x-cx)/250)**2))+noise(x/13,2,2,5)*9;
  top.drawImage(etch(W,H,(x,y)=>y<heap(x)?-1:ink(hex('80412f 99512a b6732d d79330 ebaa37 f5c64c ffd963'),.62-(y-heap(x))/170+(noise(x/3,y/2,2,6)-.5)*.5,x,y)),0,0);
  for(let i=0;i<900;i++){const x=r()*W,y=heap(x)+r()**1.6*100-3,a=(r()-.5)*1.7+(r()<.5?PI:0),l=8+r()*22;stroke(top,['#80412f','#b6732d','#ebaa37','#ffd963','#ffea85','#fff6c2'][floor(r()*6)],x,y,x+cos(a)*l,y+sin(a)*l*.6-3,1)}
  const under=surface(W,H);
  at(under,'mabel',178,heap(178)+22,330,{action:'emote',frame:4,yaw:.85,expression:'happy'});at(under,'barnaby',546,heap(546)+24,340,{action:'emote',frame:3,yaw:-.85,expression:'happy'});
  const EY=300,edge=(x,f)=>{const k=(x+300)/8,n=floor(k),h=i=>(i%2?1:-1)*(3+4*hash(i,f,7));return (f?5:-8)+mix(h(n),h(n+1),k-n)};
  egg(under,cx,EY,56,70,(x,y)=>y>edge(x,0));stand(under,kid({rise:6,flap:1.72,gape:4.5,dip:-.18,yaw:0},188,moonrim),cx,EY+42);egg(under,cx,EY,56,70,(x,y)=>y>edge(x,1));
  under.drawImage(top.canvas,0,0);
  // The lantern below warms them. The moon draws their outline.
  relight(under,lampLight([.24,.3,.62],[[cx,372,330,1.25,.86,.36]]));
  g.drawImage(under.canvas,0,0);L.glow(g,cx,360,190,0xffa844,.4);
  const fly=rng(14);for(let i=0;i<38;i++){const x=fly()*W,y=120+fly()*300;if(abs(x-cx)<150&&y<250)continue;L.glow(g,x,y,7,0xd8ff70,.8);box(g,'#f6ffc0',x,y,2,2)}
  L.vignette(g,W,H,.46);
  return show(g,q=>{text(q,'Honey',720,226,{size:136,align:'center',color:'#24306e',edge:'#fff8dc',thick:0,drop:0})});
}
function gate(g,x,y){
  const post=(X)=>{for(let i=-8;i<=8;i++)box(g,['#4a2a30','#7b4329','#b26a3e','#dc9a5c','#b26a3e','#6b3a26'][min(5,floor((i+8)/2.9))],X+i,y-306,1,312);for(let k=0;k<12;k++)box(g,'#5a3029',X-6+(k*5)%9,y-288+k*24,3,9);oval(g,'#ffd35c',X,y-312,8);oval(g,'#fff2b0',X-2,y-314,3)};
  for(let j=0;j<12;j++)box(g,['#4a2a30','#e0a164','#c07a48','#b26a3e'][min(3,floor(j/2))],x-150,y-294+j,300,1);
  post(x-136);post(x+136);
  // The new board, with the old one taken down against the post.
  for(const e of [-84,84])stroke(g,'#3a2230',x+e,y-282,x+e,y-266,2);
  for(let j=0;j<54;j++){box(g,j<2||j>51?'#3a1a2c':j<5?'#ff8f6c':'#c8323a',x-112,y-266+j,224,1)}box(g,'#3a1a2c',x-112,y-266,2,54);box(g,'#3a1a2c',x+110,y-266,2,54);
  for(let i=0;i<224;i+=4)box(g,'#ffe2a0',x-111+i,y-261,2,1),box(g,'#ffe2a0',x-111+i,y-218,2,1);
}
function morning(){
  const g=frame();sky(g,[[0,0x6f86c4],[.2,0x9fa3cf],[.36,0xe3b4b8],[.47,0xffcb9a],[.53,0xffe7b0],[1,0xffe7b0]]);
  L.glow(g,400,HZ-6,260,0xffd68a,.8);L.sun(g,400,HZ+2,30,0);
  L.cumulus(g,346,76,.66,['#a77f9c','#d9a0a2','#f7c3a4','#ffe6c0'],7);
  trees(g,['#7a7468','#c9a77a'],3);g.drawImage(O.model('mill'),290,HZ-76,92,90);g.drawImage(O.model('rotor'),290,HZ-87,92,90);
  fields(g,hex('4a6a44 5f8a48 7fa850 a5c25c cfd670 f2e48e'),400);L.fog(g,W,HZ+18,34,0xffe4b8,.7);bales(g,[[256,266,.36],[350,276,.44],[298,312,.66]],()=>[1,.92,.86]);
  const top=surface(W,H);lane(top,352,408);
  const gx=552,wy=398;
  // Behind the gate post, so she really is coming through it.
  gate(top,gx,378);
  top.globalAlpha=.3;oval(top,'#3a2038',548,wy-3,150,7);top.globalAlpha=1;
  const wx=548,X=round(wx-WW/2),Y=wy+12-WH;top.drawImage(wagon(0),X,Y);
  top.drawImage(cupArt(),wx-146,wy-184,90,100);
  at(top,'barnaby',wx+96,wy-82,170,{yaw:-.4,expression:'happy'});
  at(top,'mabel',wx-28,wy-90,196,{action:'emote',frame:4,yaw:-.25,expression:'happy'});
  stand(top,kid({rise:3,flap:1.2,yaw:.3,dip:-.1},76,moonrim),wx+38,wy-88);
  top.drawImage(wagon(1),X,Y);
  // The old board leans in the grass.
  top.save();top.translate(270,392);top.rotate(-.2);for(let j=0;j<36;j++)box(top,j<2||j>33?'#3a2230':j<5?'#d8b896':(j%9<1?'#75594c':'#96796a'),0,-36+j,128,1);box(top,'#3a2230',0,-36,2,36);box(top,'#3a2230',126,-36,2,36);top.restore();
  relight(top,(x,y)=>{const k=exp(-(((x-400)/330)**2+((y-250)/190)**2));return [.84+.3*k,.74+.26*k,.78+.1*k]});
  g.drawImage(top.canvas,0,0);
  const front=surface(W,H);fence(front,406,false);relight(front,()=>[.92,.8,.82]);g.drawImage(front.canvas,0,0);
  season.forEach((on,i)=>{const x=44+i*90;lantern(g,x,396,on,1.05);if(on)L.glow(g,x,396,26,0xffb050,.5)});
  L.glow(g,400,HZ,320,0xffdf9a,.3);L.vignette(g,W,H,.24);
  return show(g,q=>{
    text(q,'Market B',gx*2,(378-228)*2,{size:64,align:'center',color:'#fff0c0',edge:'#5a1424',drop:4});
    q.save();q.translate(270*2,392*2);q.rotate(-.2);text(q,'Backyard B',128,-20,{size:40,align:'center',color:'#e6cfb8',edge:'#4a3a38',drop:2});q.restore();
    text(q,'Backyard',84,190,{size:104,color:'#fffaf0',edge:'#4a2a58',drop:7});text(q,'champions',84,284,{size:104,color:'#fffaf0',edge:'#4a2a58',drop:7});
    text(q,'Seven lanterns lit, one dark',84,352,{size:36,color:'#fffaf0',edge:'#4a2a58',thick:2,drop:2});
    button(q,'Start season 2',84,560,{w:380});
  });
}
Object.assign(RD.shots,{'3-egg':road,'3-hatch':moonrise,'3-season':morning});
})();
