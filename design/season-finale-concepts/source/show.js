// Concept 2. The judging table at the county fair, in a sunlit marquee. The
// season is pinned along the cloth, and the judges score the chick.
(() => {
'use strict';
const {C,A,L,P,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,grain,ink,hex,etch,bird,stand,frame,show,text,kid,prop,ovum,rosette,button}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,sqrt,exp,atan2}=Math;
const TOP=292,NAVY='#1d2f63',CREAM='#fffaf0',BLUE=['#16306b','#2b62c4','#69a5f2'],RED=['#7a1630','#d2323f','#ff7a62'],GOLD=['#8a4a12','#eda22a','#ffdf72'];
const day={shade:[.84,.76,.9],light:[1.08,1.05,1],rim:[{from:[.45,-.86],color:0xfffbe6,width:3,power:.7}]};
// ---- Canvas with the sun behind it.
function marquee(g){
  const cream=hex('b99f86 d0bb9b e4d3b2 f3e6c8 fcf4dc fffcec ffffff'),sea=hex('3f8794 5aa3a6 7cbdb6 a0d5c6 c3e8d6 dcf5e4 f1fdf0');
  g.drawImage(etch(W,H,(x,y)=>{
    const roof=y<96,a=roof?atan2(x-360,y+250)*17:(x-360)/44,n=floor(a+.5),u=abs(a-n);
    let v=.5+.3*exp(-(((x-500)/260)**2+((y-40)/150)**2))-(y/H)*.1;
    v+=roof?.05:.05*cos(x/14+sin(y/60)*.7);v+=(noise(x/34+5,y/26,2,6)-.5)*.16;
    // Leaves outside throw soft shade on the canvas.
    const leaf=noise(x/30+90,y/22+3,2,31);v-=.15*smooth(.5,.68,leaf);
    if(u>.475)v-=.14;
    if(roof&&y>90)v-=.2;
    return ink(abs(n)%2?sea:cream,clamp(v),x,y,.8);
  }),0,0);
  // The valance: a scalloped hem with a red edge.
  for(let x=0;x<W;x++){const u=((x+20)%40)/40*2-1,d=15+round(sqrt(max(0,1-u*u))*13),odd=floor((x+20)/40)%2;box(g,odd?'#f6ead0':'#e2513f',x,96,1,d);box(g,odd?'#fffaea':'#f7735a',x,96,1,4);box(g,'#8d2a35',x,96+d,1,2);box(g,'#c9a98a',x,98+d,1,2)}
  // Poles, and the grass at the foot of the cloth.
  for(const x of [26,694]){for(let i=-6;i<=6;i++)box(g,['#6d3a26','#a8623a','#d79055','#f3bd7b','#c07a48','#7b4329'][min(5,floor((i+6)/2.2))],x+i,0,1,H);for(let y=4;y<H;y+=26)box(g,'#fff4d8',x-6,y,13,5)}
}
const shade=(g,x,y,w,h=5,a=.28)=>{g.globalAlpha=a;oval(g,'#5b3a5e',x,y,w,h);g.globalAlpha=1};
function table(g){
  const white=hex('8e84a6 aea4bf cdc4d3 e6dfe3 f6f1ec fffdf6 ffffff');
  g.drawImage(etch(W,60,(x,y)=>ink(hex('2c6b3c 3f8a40 5aa746 80c251 abd866'),.34+noise(x/3,y,2,9)*.5+y/200,x,y)),0,398);
  g.drawImage(etch(W,140,(x,y)=>{
    const hem=126+3*sin(x/19)+2*sin(x/7);if(y>hem)return -1;
    if(y<16)return ink(white,.86+(noise(x/20,y,2,3)-.5)*.12-(y<1?.2:0),x,y,.7);
    if(y===16||y===17)return 0xb3a8c2;
    const f=cos(x/17+.8*sin(x/61)+y/130);return ink(white,.66+.22*f-(y-16)/500+(noise(x/9,y/20,2,5)-.5)*.1,x,y,.8);
  }),0,TOP-8);
}
// ---- What the neighbours brought.
const ledge=(w,h,make,e=.2)=>prop(make.name+w,w,h,make,{elevation:e});
function pumpkin(g){const s=g.at(60,92,0,3.1);for(let i=0;i<9;i++){const a=i/9*2*PI;s.ball(P.pumpkin,cos(a)*6.4,9,sin(a)*6.4,6.2,8.6,6.2,(i%3)*.4-.2)}s.ball(P.pumpkin,0,9,0,9,8,9);s.beam(P.leaf||P.moss,[0,16,0],[2.5,22,1],2.6,2.6,.8)}
function pie(g){const s=g.at(56,62,.2,3);s.drum(P.slate,0,2,0,4,8.5,12,.6);s.drum(P.wheat,0,4.6,0,2.4,12.6,12.2,1);s.ball(P.wine,0,5,0,10.6,3,10.6);for(const k of [-6,-2,2,6]){s.box(P.wheat,k,8-abs(k)*.18,0,2,1.4,sqrt(110-k*k)*1.9,.5);s.box(P.wheat,0,8.6-abs(k)*.18,k,sqrt(110-k*k)*1.9,1.4,2,.5)}}
function jam(g){const s=g.at(40,72,0,3);[[-5.4,0,P.wine],[5.4,1,P.amber],[0,7,P.violet||P.wine]].forEach(([x,z,m])=>{s.drum(m,x,5.4,z,10.4,4.5,4.5,1.4);s.drum(P.cream,x,11.6,z,2.6,4.7,4.4,.7);s.box(P.white,x,5,z+4.3,5,4.4,.8,.3)})}
function corn(g){const s=g.at(60,70,0,3);for(const [x,a] of [[-7,.32],[0,-.06],[7,-.36]]){s.ball(P.hay,x+sin(-a)*8,11,2,3.1,9.4,3.1,.3,a);for(const e of [-1,1])s.ball(P.leaf||P.moss,x+e*2.6,5.4,1,2.3,6.6,1.6,0,a+e*.3)}}
function loaf(g){const s=g.at(56,58,.15,3);s.box(P.oak,0,1.2,0,26,2.4,14,.6);s.ball(P.wood,0,7,0,11,6,6.4,.6);for(const x of [-5,0,5])s.box(P.cream,x,11.7-abs(x)*.16,0,1.3,1.4,8,.4,0,0,.5)}
function flowers(g){const s=g.at(60,132,0,3.1);s.drum(P.teal,0,6,0,12,5,4,1.2);s.drum(P.teal,0,12.4,0,1.8,4.6,5,.6);for(const [x,y,z] of [[-7,24,0],[6,27,0],[0,33,-2],[-1,21,5],[11,19,3],[-12,17,3]]){s.beam(P.leaf||P.moss,[x*.2,11,0],[x,y,z],1,1,.3);for(let i=0;i<9;i++){const a=i/9*2*PI;s.ball(P.amber,x+cos(a)*4.1,y+sin(a)*4.1,z+1,1.9,1.9,1,.8)}s.ball(P.oak,x,y,z+1.6,2.7,2.7,1.5)}}
function stool(g){const s=g.at(110,96,0,3);s.drum(P.white,0,1.4,0,2.8,13,11,.8);s.drum(P.white,0,8,0,12,3,3.4,.6);s.drum(P.white,0,15,0,3,19,20,1);s.drum(P.teal,0,17.2,0,1.4,17,17,.5)}
const put=(g,cv,x,foot,k=1)=>{shade(g,x,TOP+4,cv.width*.27*k,4);g.drawImage(cv,round(x-cv.width*k/2),round(TOP+6-foot*k),round(cv.width*k),round(cv.height*k))};
function cushion(g,x,y,w){
  const velvet=hex('3a1040 5e1a55 8a2764 b93b70 e0607f ff9a9a');
  g.drawImage(etch(w,34,(i,j)=>{const u=i/w*2-1,v=j/34*2-1;if(abs(u)**3.2+abs(v)**2.4>1)return -1;return ink(velvet,.56-v*.3-u*.12+.12*cos(u*9)*(v<0?1:0)-exp(-((u/.42)**2))*(v<-.2?.22:0),i,j)}),round(x-w/2),y);
  for(const e of [-1,1]){oval(g,'#ffce54',x+e*w*.485,y+18,4);for(let k=-2;k<=2;k++)stroke(g,'#e79a2c',x+e*w*.485,y+21,x+e*w*.485+k*2,y+33,1)}
}
const spots=(()=>{const r=rng(6);return Array.from({length:26},()=>[r()*1.7-.85,r()*1.7-.85,.02+r()*.045])})();
function egg(g,cx,cy,rx,ry,clip){
  const skin=hex('8f5a4a b98262 d9a981 eec9a0 f9e0bd fff0d6 fffcee');
  g.drawImage(etch(ceil(rx*2.4),ceil(ry*2.2),(i,j)=>{
    const x=i-rx*1.2,y=j-ry*1.1,u=x/rx,v=y/ry,d=ovum(u,v);if(d>1||clip&&!clip(cx+x,cy+y))return -1;
    let t=.74-.4*max(0,(u*-.5+v*.72))-.34*d**5+.3*exp(-(((u-.3)/.3)**2+((v+.42)/.3)**2));
    if(v>.72)t-=.05;for(const [a,b,r] of spots)if(hypot(u-a,v-b)<r)t-=.2;
    return ink(skin,clamp(t),i,j,.8);
  }),round(cx-rx*1.2),round(cy-ry*1.1));
}
function crack(g,pts,k=1){for(let i=1;i<pts.length;i++){stroke(g,'#5a2a2a',...pts[i-1],...pts[i],k+1);stroke(g,'#fff6dc',pts[i-1][0]+1,pts[i-1][1]+k+1,pts[i][0]+1,pts[i][1]+k+1,1)}}
// ---- Judges dress for it.
function boater(g,x,y,k=1,tilt=0){
  const cv=prop('boater',84,54,q=>{const s=q.at(42,38,0,2.6);s.drum(P.wheat,0,1,0,1.8,14,14,.7);s.drum(P.wheat,0,5,0,7.4,8.2,8,1);s.drum(P.wine,0,3.4,0,3,8.5,8.4,.4)},{elevation:.24});
  g.save();g.translate(round(x),round(y));g.rotate(tilt);g.drawImage(cv,round(-42*k),round(-38*k),84*k,54*k);g.restore();
}
function bow(g,x,y,k,c){for(const e of [-1,1])for(let i=0;i<11*k;i++){const h=(3+i*.62);box(g,'#3a1026',x+e*i,y-h-1,1,h*2+2);box(g,i<3?c[0]:e<0?c[2]:c[1],x+e*i,y-h,1,h*2)}oval(g,'#3a1026',x,y,4*k);oval(g,c[1],x,y,3*k)}
function paddle(g,x,y,r,c){
  for(let j=0;j<TOP-y-r;j++){box(g,'#6b3a26',x-4,y+r-3+j,8,1);box(g,'#d79055',x-3,y+r-3+j,3,1);box(g,'#b26a3e',x,y+r-3+j,3,1)}
  oval(g,'#5e4157',x,y+2,r+1);oval(g,c[1],x,y,r);oval(g,c[2],x-1,y-1,r-2);oval(g,c[1],x,y,r-3);oval(g,'#fffdf4',x,y,r-7);
}
function lens(g,x,y,r,draw){
  stroke(g,'#4a2438',x+r*.7,y+r*.7,x+r*1.75,y+r*1.75,10);stroke(g,'#c4803f',x+r*.74,y+r*.7,x+r*1.72,y+r*1.68,6);
  const q=surface(W,H);draw(q);g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();g.fillStyle='#fff4de';g.fillRect(x-r,y-r,2*r,2*r);g.drawImage(q.canvas,0,0);g.restore();
  for(let a=0;a<700;a++){const t=a/700*2*PI;for(const [d,c] of [[r+3,'#4a2438'],[r+2,'#ffe28a'],[r+1,'#eab044'],[r,'#a8642a']])box(g,c,x+cos(t)*d,y+sin(t)*d)}
  g.globalAlpha=.65;for(let i=0;i<16;i++)box(g,'#ffffff',x-r*.66+i*.5,y-r*.42-i,3,2);g.globalAlpha=1;
}
// The season, pinned along the cloth. A bare pin is the race that got away.
const season=[1,0,1,1,1,1,1,1];
function pins(g,x0,x1,y,r=17){season.forEach((won,i)=>{const x=mix(x0,x1,i/7);if(won){g.globalAlpha=.2;oval(g,'#5b3a5e',x+3,y+4,r+1);g.globalAlpha=1;rosette(g,x,y,r,BLUE)}else{for(let a=0;a<18;a++){const t=a/18*2*PI;oval(g,'#a99cbd',x+cos(t)*r,y+sin(t)*r,1)}oval(g,'#8a7c96',x+1,y+3,3);oval(g,'#c98a26',x,y,3);oval(g,'#ffe08a',x-1,y-1,1)}})}
const J=(g,who,x,y,n,p)=>stand(g,bird(who,{span:140,elevation:.04,action:'idle',frame:0,...p},n,day),x,y);
const STAND=214;
function judging(){
  const g=frame();marquee(g);
  // Three judges crowd in. Mum and dad can hardly look.
  J(g,'buff',628,366,300,{yaw:-.72});boater(g,624,196,.92,-.06);
  J(g,'snow',514,366,300,{yaw:-.8,look:0});boater(g,506,204,.92,.05);
  J(g,'king',388,372,330,{yaw:-.92,expression:'surprised'});boater(g,382,182,1,-.08);bow(g,344,266,1,RED);
  J(g,'barnaby',30,388,310,{yaw:.8,expression:'surprised'});J(g,'mabel',104,392,290,{yaw:.85,expression:'surprised'});
  table(g);
  put(g,ledge(120,110,pumpkin),672,92,1.02);put(g,ledge(112,76,pie),584,62);put(g,ledge(80,80,jam),500,72);put(g,ledge(112,72,loaf),410,58,.92);put(g,ledge(120,80,corn),40,70,.95);
  put(g,ledge(220,110,stool),STAND,96,1);cushion(g,STAND,TOP-72,112);
  egg(g,STAND,TOP-124,50,65);crack(g,[[232,150],[240,156],[237,164],[247,170],[244,178]],1);
  lens(g,268,172,33,q=>{egg(q,214,186,92,120);crack(q,[[246,142],[262,156],[252,170],[274,182],[262,198],[280,208]],2)});
  pins(g,64,656,TOP+62);
  L.glow(g,470,30,300,0xfff3c0,.28);
  return show(g,q=>{text(q,'Tap to judge the egg',720,870,{size:36,align:'center',color:CREAM,edge:'#1f4a34',thick:5,drop:0})});
}
function shards(g,list){for(const [x,y,k,a] of list){const pts=[];for(let i=0;i<6;i++){const t=i/6*2*PI+a;pts.push([x+cos(t)*k*(.75+.35*hash(i,round(x),2)),y+sin(t)*k*.7])}
  for(const [c,s,dy] of [['#7a4a3e',1.16,1],['#e8c199',1,0],['#fff3dc',.72,-1]]){g.fillStyle=c;g.beginPath();for(const [X,Y] of pts)g.lineTo(round(x+(X-x)*s),round(y+(Y-y)*s+dy));g.fill()}}}
function scored(){
  const g=frame();marquee(g);
  paddle(g,440,126,38,RED);paddle(g,560,126,38,GOLD);paddle(g,672,126,38,BLUE);
  J(g,'buff',632,366,290,{action:'emote',frame:4,yaw:-.5,expression:'happy'});boater(g,620,206,.88,-.08);
  J(g,'snow',508,366,290,{action:'emote',frame:4,yaw:-.55,expression:'happy'});boater(g,498,210,.88,.06);
  J(g,'king',384,372,310,{yaw:-.8,expression:'surprised'});bow(g,348,274,1,RED);
  J(g,'barnaby',14,382,300,{action:'emote',frame:4,yaw:.8,expression:'happy'});J(g,'mabel',84,392,290,{action:'emote',frame:3,yaw:.8,expression:'happy'});
  boater(g,374,92,1,-.5);
  table(g);
  put(g,ledge(120,110,pumpkin),672,92,1.02);put(g,ledge(112,76,pie),584,62);put(g,ledge(80,80,jam),500,72);put(g,ledge(112,72,loaf),410,58,.92);put(g,ledge(120,80,corn),40,70,.95);
  put(g,ledge(220,110,stool),STAND,96,1);cushion(g,STAND,TOP-72,112);
  // The bottom of the shell, and Honey well clear of it.
  const teeth=(x,front)=>{const k=(x+400)/9,n=floor(k),h=i=>(i%2?1:-1)*(3+4*hash(i,front,7));return TOP-104+(front?6:-8)+mix(h(n),h(n+1),k-n)};
  egg(g,STAND,TOP-124,50,65,(x,y)=>y>teeth(x,0));
  g.globalAlpha=.34;egg(g,STAND,TOP-124,50,65,(x,y)=>false);g.globalAlpha=1;
  stand(g,kid({rise:7,flap:1.72,gape:4.5,dip:-.1,yaw:.12},158,day),STAND,TOP-76);
  egg(g,STAND,TOP-124,50,65,(x,y)=>y>teeth(x,1));
  shards(g,[[136,120,13,.4],[290,132,12,2],[160,62,9,1.1],[258,58,10,3],[118,176,7,2.2],[306,196,8,.6]]);
  pins(g,64,656,TOP+62);L.glow(g,STAND,130,170,0xfff6c8,.36);
  return show(g,q=>{
    text(q,'Honey',STAND*2,136,{size:120,align:'center',color:NAVY,edge:CREAM,thick:8,drop:0});
    [['2','Dash',440,'#a8202f'],['6','Forage',560,'#93530c'],['7','Flair',672,'#1d489c']].forEach(([n,s,x,c])=>{text(q,n,x*2,268,{size:68,align:'center',color:c,drop:0});text(q,s,x*2,294,{size:24,align:'center',color:'#3a2440',drop:0})});
  });
}
function prize(){
  const g=frame();marquee(g);
  J(g,'king',668,376,280,{action:'emote',frame:4,yaw:-.7,expression:'happy'});boater(g,662,218,.86,-.08);
  // A rosette the size of the stand is the only throne she needs.
  {const q=surface(W,H);rosette(q,500,150,118,BLUE,{disc:'#fff2c4'});table(q);q.clearRect(0,TOP-8,W,H);g.drawImage(q.canvas,0,0)}table(g);
  put(g,ledge(220,110,stool),500,96,1.1);
  J(g,'mabel',500,TOP-54,236,{action:'emote',frame:4,yaw:-.3,expression:'happy'});
  stand(g,kid({rise:3,flap:1.3,yaw:.4,dip:-.1},86,day),408,TOP+4);
  J(g,'barnaby',604,TOP+6,196,{yaw:-.7,expression:'happy'});
  put(g,ledge(112,76,pie),344,62,.9);put(g,ledge(120,110,pumpkin),690,92,.94);
  pins(g,64,656,TOP+62);L.glow(g,500,90,260,0xfff3c0,.26);
  // Confetti, cut from ribbon.
  const r=rng(12);for(let i=0;i<70;i++){const x=300+r()*420,y=r()*280;box(g,['#2b62c4','#d2323f','#eda22a','#ffffff'][i%4],x,y,r()<.5?4:2,r()<.5?2:4)}
  return show(g,q=>{
    const f=q.createLinearGradient(0,0,660,0);f.addColorStop(0,'#fff9e8f0');f.addColorStop(.72,'#fff9e8c0');f.addColorStop(1,'#fff9e800');q.fillStyle=f;q.fillRect(52,262-20,640,318);
    text(q,'Backyard',84,336,{size:96,color:NAVY,edge:'#fff9e8',drop:0});text(q,'champions',84,424,{size:96,color:NAVY,edge:'#fff9e8',drop:0});
    text(q,'Seven ribbons, one bare pin',84,486,{size:32,color:'#4a2a48',edge:'#fff9e8',drop:0});text(q,'Next season: Market B',84,530,{size:32,color:'#4a2a48',edge:'#fff9e8',drop:0});
    button(q,'Start season 2',1010,798,{w:380});
  });
}
Object.assign(RD.shots,{'2-egg':judging,'2-hatch':scored,'2-season':prize});
})();
