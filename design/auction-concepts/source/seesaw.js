// Concept 2. The sale is a seesaw. Two farms pile grain on either end of a
// plank, the bird tries to stand in the middle, and the last sack tips it.
(() => {
'use strict';
const {C,A,L,O,P,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,grain,ink,hex,etch,bird,stand,frame,show,text,prop,button,relight,bale,lot,price}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,sqrt,exp}=Math;
const HZ=262,GROUND=414,PIVOT=[360,322],HALF=322,THICK=13;
const noon={shade:[.86,.76,.94],light:[1.08,1.04,.97],rim:[{from:[.4,-.92],color:0xfffbe4,width:3,power:.75}]};
// ---- The market on a bright afternoon. Level fields and a wide sky.
const cloud=['#8fc6dc','#c3e4ea','#eef8ee','#fffef4'];
function square(g){
  g.drawImage(L.gradient(W,H,[[0,0x1c7fc0],[.3,0x49b0dc],[.56,0xa9e2ea],[HZ/H,0xe9f6dc],[1,0xe9f6dc]]),0,0);
  L.cumulus(g,96,196,1.5,cloud,5);L.cumulus(g,330,150,1,cloud,8);L.cumulus(g,560,206,1.7,cloud,12);L.cumulus(g,668,104,.8,cloud,15);
  for(let x=0;x<W;x++){const v=9+noise(x+9,2,30,4)*14+noise(x,1,8,2)*7;box(g,'#4f9a72',x,HZ-v,1,v+4);if(hash(x,3,2)>.4)box(g,'#7cc083',x,HZ-v,1,2)}
  g.globalAlpha=.94;g.drawImage(O.model('barn'),40,HZ-82,100,98);g.drawImage(O.model('mill'),590,HZ-84,92,90);g.drawImage(O.model('rotor'),590,HZ-95,92,90);g.globalAlpha=1;
  // Trodden earth and straw, worn pale where everyone stands.
  g.drawImage(etch(W,H-HZ,(x,y)=>{const Y=y+HZ,d=hypot((x-360)/400,(Y-404)/86),n=noise(x/20+9,Y/5,2,4),m=noise(x/3,Y,2,8),edge=d+(n-.5)*.34;
    if(edge>1)return ink(hex('2f7f46 47984a 68b04e 93c95a bfe070'),.32+n*.4+(m-.5)*.4,x,Y,.9);
    let t=.62-(edge>.9?.16:0)+(n-.5)*.34+(m-.5)*.2;if(hash(floor(x/4),Y,3)>.982)t+=.3;return ink(hex('7a4a34 9c6440 bd8450 d8a566 ecc383 f8dda6 fff0c8'),clamp(t),x,Y,.9)}),0,HZ);
}
function pennants(g){
  const inks=[['#d23a34','#ff7a5c'],['#fff0d0','#ffffff'],['#138a98','#46cfc8'],['#f0a526','#ffdc6a']],rope=x=>5+30*(1-((x-360)/360)**2);
  for(let x=0;x<W;x++)box(g,'#5a3044',x,rope(x),1,2);
  for(let i=0;i<20;i++){const x=i*37+4,y=rope(x+13)+2;for(let j=0;j<25;j++){const w=26*(1-j/25);box(g,'#4a2438',x+13-w/2-1,y+j,w+2,1);box(g,inks[i%4][0],x+13-w/2,y+j,w,1);box(g,inks[i%4][1],x+13-w/2,y+j,w*.45,1)}}
}
function crowd(g){
  const r=rng(9),look={shade:[.78,.8,.95],light:[1,1.02,1]};
  for(let row=0;row<2;row++)for(let i=0;i<15;i++){const x=(i+(row?.5:0))*51+(r()-.5)*12-6,who={color:floor(r()*4),owner:1,scarf:floor(r()*8),sex:r()<.5?'H':'R',comb:floor(r()*3),tail:1};
    stand(g,bird(who,{span:140,elevation:.08,action:'idle',frame:i%4,yaw:clamp((360-x)/420,-.8,.8),expression:i%4?undefined:'surprised'},128,look),x,row?HZ+76:HZ+52)}
  // A rope on short posts keeps them back.
  for(let x=0;x<W;x++){const u=(x%90)/90*2-1;box(g,'#7a3148',x,HZ+58+(1-u*u)*7,1,4);box(g,'#e8626a',x,HZ+58+(1-u*u)*7,1,2)}
  for(let x=0;x<=W;x+=90){box(g,'#5a3029',x-4,HZ+50,8,36);box(g,'#c98a52',x-3,HZ+50,4,35);box(g,'#f0bd7c',x-3,HZ+50,1,35);oval(g,'#ffd35c',x,HZ+48,5);}
}
// ---- What it is made of.
const point=(a,t,up=0)=>[PIVOT[0]+t*cos(a)+up*sin(a),PIVOT[1]+t*sin(a)-up*cos(a)];
function plank(g,a){
  const wood=hex('4a2222 6f3626 95502f bd713c dc9750 f3bd74 ffdfa4'),c=cos(a),s=sin(a);
  g.drawImage(etch(W,H,(x,y)=>{const dx=x-PIVOT[0],dy=y-PIVOT[1],t=dx*c+dy*s,v=dy*c-dx*s;if(abs(t)>HALF||abs(v)>THICK/2+1)return -1;
    if(abs(v)>THICK/2||abs(t)>HALF-1)return 0x35161e;let k=.6+(noise(t/26+40,v*1.1+9,2,5)-.5)*.5;if(v<-THICK/2+3)k+=.26;if(v>THICK/2-3)k-=.24;
    for(const p of [-HALF+10,HALF-10])if(abs(t-p)<5)return ink(hex('2c2436 4b4258 7a718a b3abb8'),.7-v/THICK*.8,x,y);return ink(wood,clamp(k),x,y,.9)}),0,0);
}
const barrel=()=>prop('fulcrum',130,130,q=>{const s=q.at(65,104,0,3.2);s.drum(P.iron,0,14,0,20,14,14,1.4,0,PI/2);s.drum(P.wood,0,14,10.6,1.6,12.2,12.2,.3,0,PI/2);for(let i=-3;i<=3;i++)s.box(P.oak,i*3.3+1.6,14,11.5,.5,sqrt(max(4,140-(abs(i*3.3+1.6)+.6)**2))*2-1,.4,.1);s.drum(P.amber,0,14,11.8,1,2.2,2.2,.4,0,PI/2);for(const e of [-1,1])s.box(P.wood,e*15,2.4,3,8,5,22,.8,0,0,e*.5)},{elevation:.12});
const sack=()=>prop('sack',90,100,q=>{const s=q.at(45,88,.14,3);
  s.box(P.cream,0,8.6,0,19,17,13,5.4);for(const e of [-1,1]){s.ball(P.cream,e*7.6,3.4,3,3.8,3.4,4,-.3);s.ball(P.cream,e*6.4,14.6,1,4,3.2,4.4,.3)}
  s.drum(P.cream,0,18.4,0,4,4.4,3.8,1.2);s.drum(P.wine,0,20.2,0,1.8,3.6,3.2,.6);s.drum(P.cream,0,23.2,0,3.4,5.6,4.2,1.4,0,0,0,.5);
  s.beam(P.wine,[0,4.6,7],[0,12.6,7],1,.8,.2);for(const e of [-1,1])for(let i=0;i<3;i++)s.ball(P.wine,e*2.2,7.4+i*2.6,7,1.8,.9,.6,.2,e*.7)},{elevation:.14});
const burlap=()=>burlap.cv||=RD.lit(sack(),(x,y)=>[.98,.8,.6]);
function drop(g,x,y,k=.62,turn=0){const cv=burlap(),w=cv.width*k,h=cv.height*k;g.save();g.translate(round(x),round(y));g.rotate(turn);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(cv,-w/2,-h*.875,w,h);g.restore();g.imageSmoothingEnabled=false}
const heap=(g,a,side,list)=>{for(const [t,up,turn=0] of list){const [x,y]=point(a,side*t,THICK/2+up);drop(g,x,y,.62,a+turn)}};
const on=(g,a,who,t,n,pose,up=0)=>{const [x,y]=point(a,t,THICK/2+up);stand(g,bird(who,{span:140,elevation:.05,action:'idle',frame:0,roll:-a*.8,...pose},n,noon),x,y+2)};
const fly=(g,who,x,y,n,pose)=>stand(g,bird(who,{span:150,pivot:.72,elevation:.02,...pose},n,noon),x,y);
const flap=(spread,tilt=0,rise=0)=>({accent:{rise,pitch:0,spread,tilt,call:3}});
function puff(g,x,y,k,seed){for(const [dx,dy,m] of [[-.62,2,.26],[.7,3,.3],[1.25,4,.18],[.1,1,.4]])L.cumulus(g,x+dx*k,y+dy,m*k/64,['#a57850','#c4965f','#dcb27c','#efd19c'],seed+dx*10|0)}
function spill(g,x,y,dx,dy,n,seed){const r=rng(seed);for(let i=0;i<n;i++){const u=r(),X=x+dx*u+(r()-.5)*34*u,Y=y+dy*u+u*u*30+(r()-.5)*26*u;box(g,['#8a4a16','#f0a526','#ffd35c','#fff0a8'][i%4],X,Y,r()<.4?2:1,2)}}
const swish=(g,x,y,dx,dy,k=1)=>{g.globalAlpha=.8;for(let i=-1;i<=1;i++)stroke(g,'#ffffff',x+i*13*k,y+abs(i)*7,x+i*13*k+dx,y+dy+abs(i)*7,2);g.globalAlpha=1};
const stageOf=a=>{const g=frame();square(g);crowd(g);pennants(g);g.globalAlpha=.34;oval(g,'#5a2c34',360,GROUND,250,12);g.globalAlpha=1;g.drawImage(barrel(),295,GROUND-100);plank(g,a);return g};
const sky='#fffdf2',deep='#16406e';
// ---- Three moments.
function bidding(){
  const a=.055,g=stageOf(a);
  heap(g,a,-1,[[298,0],[258,0]]);heap(g,a,1,[[298,0],[258,0],[278,33]]);
  on(g,a,'barnaby',-186,222,{yaw:.85});on(g,a,'mabel',-116,236,{yaw:.95,action:'emote',frame:3});
  on(g,a,'rosie',196,214,{yaw:-.85});on(g,a,'cobble',130,236,{yaw:-.9,expression:'happy'});
  on(g,a,'baxter',6,222,{yaw:.12,scarf:false,expression:'surprised',roll:.2,...flap(1.15,.3)});
  // Your next sack is already on its way down.
  const [x,y]=point(a,-280,0);swish(g,x,y-148,0,-46);drop(g,x,y-72,.68,.16);
  return show(g,q=>{price(q,145,720,240,{size:120,thick:5,color:'#ffe070',edge:'#3a1430'});text(q,'You',150,856,{size:40,color:sky,edge:deep,thick:4,drop:0});text(q,'Tin Horn Flyers',1290,856,{size:40,align:'right',color:sky,edge:deep,thick:4,drop:0})});
}
function won(){
  const a=-.268,g=stageOf(a);
  heap(g,a,-1,[[302,0],[262,0],[282,33]]);
  const [x,y]=point(a,-HALF,0);
  on(g,a,'barnaby',-196,222,{yaw:.8,expression:'happy',action:'emote',frame:3});on(g,a,'mabel',-126,240,{yaw:.95,action:'emote',frame:4,expression:'happy'});
  on(g,a,'baxter',18,226,{yaw:-.85,expression:'happy',...flap(1.2,-.2),roll:.32});
  const [sx,sy]=point(a,96,16);g.globalAlpha=.85;for(let i=0;i<3;i++){const [X,Y]=point(a,66+i*4,20+i*24);stroke(g,'#ffffff',X,Y,X+40,Y-10.5,2)}g.globalAlpha=1;
  puff(g,x+8,GROUND+4,64,3);
  fly(g,'rosie',520,150,190,{yaw:-.5,expression:'surprised',...flap(1.2,-.3),roll:.4,action:'idle'});fly(g,'cobble',622,188,214,{yaw:-.7,expression:'surprised',...flap(1.25,.25),roll:-.42,action:'idle'});
  drop(g,446,128,.62,-.7);spill(g,436,112,-60,34,60,4);drop(g,694,236,.6,.9);spill(g,690,224,20,60,40,6);swish(g,612,212,8,36,1.5);
  return show(g,q=>{text(q,'Baxter',84,226,{size:112,color:sky,edge:deep,thick:5,drop:6});text(q,'is yours',84,322,{size:112,color:sky,edge:deep,thick:5,drop:6});price(q,lot.won,84,424,{size:72,thick:5,color:'#ffe070',edge:'#3a1430',align:'left'});button(q,'See all sales',1040,784,{w:340})});
}
function lost(){
  const a=.268,g=stageOf(a);
  heap(g,a,1,[[302,0],[262,0],[282,33]]);
  const [x]=point(a,HALF,0);
  on(g,a,'rosie',192,220,{yaw:-.8,expression:'happy',action:'emote',frame:3});on(g,a,'cobble',122,238,{yaw:-.95,action:'emote',frame:4,expression:'happy'});
  on(g,a,'taken',-20,226,{yaw:.85,expression:'surprised',...flap(1.2,.2),roll:-.32});
  puff(g,x-8,GROUND+4,64,3);
  fly(g,'mabel',86,208,214,{yaw:.7,expression:'surprised',...flap(1.25,-.25),roll:.36,action:'idle'});fly(g,'barnaby',196,150,196,{yaw:.5,expression:'surprised',...flap(1.2,.3),roll:-.4,action:'idle'});
  drop(g,34,262,.6,-.7);spill(g,40,252,-30,60,40,6);swish(g,92,236,-6,34,1.4);
  return show(g,q=>{text(q,'Tin Horn Flyers',1372,214,{size:92,align:'right',color:sky,edge:deep,thick:5,drop:5});text(q,'took Baxter',1372,296,{size:92,align:'right',color:sky,edge:deep,thick:5,drop:5});price(q,lot.lost,1186,372,{size:72,thick:5,color:'#ffe070',edge:'#3a1430',align:'left'});button(q,'See all sales',60,784,{w:340})});
}
Object.assign(RD.shots,{'2-bid':bidding,'2-won':won,'2-lost':lost});
})();
