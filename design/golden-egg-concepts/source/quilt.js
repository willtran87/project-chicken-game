// Concept 3. Your whole career is one quilt. Every step, badge and extra goal
// has its own patch. The ones you've done are sewn in bright cloth, and the
// rest are plain, with the picture chalked on. Win the egg and it goes to bed.
(() => {
'use strict';
const {C,A,L,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,ink,hex,etch,frame,ovum,shape,straw,beast,put,road}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,exp}=Math;
const cloth={
  red:hex('3c0d1c 641526 8f1f2d ba2f36 d94a47 ee7563 faa48f ffd8c6'),teal:hex('0a2230 103c4d 175866 217a80 389c98 66bfb1 9fdecb dcf8e8'),
  gold:hex('5c2812 874617 b36e1f d79529 f2ba3c ffd662 ffea98 fff8d6'),cream:hex('5e473f 876a5c b09078 d2b696 e9d4b2 f6e8ca fff6e2 fffdf4'),
  green:hex('102a1c 1a4529 296335 3f8342 64a452 90c369 bedd91 eaf5c8'),navy:hex('0e1128 191f42 263161 384a87 556dac 8099cb b2c6e6 e4eefb'),
  plum:hex('260f2c 401c46 5f2d60 82457d a4669d c491bb dfbdd8 f6e6f2'),orange:hex('501810 7a2813 a94019 d26024 ec8539 fbab5f ffcf95 ffefd4'),
  muslin:hex('54403a 7a6050 a3866a c4a884 dcc39d ecd9b6 f7ead0 fffaec'),dark:hex('0a0812 15101f 22192d 32263e 463750 62506b 84728b ae9fb2')
};
const names=Object.keys(cloth);
// Appliqué pictures on a 100 by 100 square: [cloth, path] from back to front.
const ring=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${r*2} 0a${r} ${r} 0 1 0 ${-r*2} 0z`,egg=(x,y,a,b)=>`M${x} ${y-b}C${x+a*.72} ${y-b} ${x+a} ${y-b*.1} ${x+a} ${y+b*.22}C${x+a} ${y+b*.74} ${x+a*.56} ${y+b} ${x} ${y+b}C${x-a*.56} ${y+b} ${x-a} ${y+b*.74} ${x-a} ${y+b*.22}C${x-a} ${y-b*.1} ${x-a*.72} ${y-b} ${x} ${y-b}z`;
const star=(x,y,r,k,n,turn=0)=>'M'+Array.from({length:n*2},(_,i)=>{const a=PI*i/n-PI/2+turn,q=i%2?r*k:r;return `${x+cos(a)*q} ${y+sin(a)*q}`}).join('L')+'z';
const art={
  Market:[['orange','M14 40h7v48h-7zM79 40h7v48h-7z'],['gold','M6 62h88v12h-88z'],['red',ring(28,55,9)+ring(46,55,9)],['green',ring(64,55,9)],['orange',ring(79,56,7)],...[0,1,2,3,4,5].map(i=>[i%2?'cream':'red',`M${5+i*15} 12h15v26a7.5 8 0 0 1 -15 0z`])],
  Hatch:[['gold',ring(50,42,25)],['gold','M22 50h56v20h-56z'],['orange','M43 45h14l-7 11z'],['dark',ring(39,38,4.4)+ring(61,38,4.4)],['cream','M16 58l11 -9 11 10 12 -10 12 10 11 -10 11 9c0 22 -13 32 -34 32s-34 -10 -34 -32z'],['cream','M30 24c4 -14 34 -16 40 0l-9 5 -8 -6 -8 7 -7 -6z']],
  County:[['orange','M48 4h4v22h-4z'],['red','M52 5l18 6 -18 7z'],['cream','M50 20L92 52l-6 38h-72l-6 -38z'],['navy','M50 20L30 52l2 38h-18l-6 -38zM50 20L70 52l-2 38h18l6 -38z'],['gold','M6 50h88l-4 9 -9 -4 -9 6 -10 -6 -12 6 -12 -6 -10 6 -9 -6 -9 4z'],['dark','M50 60l12 30h-24z']],
  Crown:[['gold','M10 30l20 22 20 -38 20 38 20 -22 -8 52h-64z'],['orange','M16 72h68l-2 12h-64z'],['red',ring(50,62,6)],['teal',ring(30,65,4.5)+ring(70,65,4.5)],['cream',ring(10,27,6)+ring(50,11,7)+ring(90,27,6)]],
  Egg:[['orange',star(50,50,49,.76,8)],['red',star(50,50,43,.72,8,PI/8)],['cream',star(50,50,37,.8,8)],['gold',egg(50,50,21,27)]],
  ribbon:[['navy','M36 50l-12 42 14 -7 8 9 6 -34zM64 50l12 42 -14 -7 -8 9 -6 -34z'],['teal',star(50,38,34,.84,11)],['cream',ring(50,38,17)]],
  up:[['green','M50 10l36 40h-20v38h-32v-38h-20z']],shell:[['cream',egg(50,50,30,38)],['orange','M22 52l12 -10 10 12 12 -13 10 12 14 -9v8l-13 9 -11 -11 -12 13 -10 -12 -11 9z']],
  coin:[['gold',ring(50,50,37)],['orange',ring(50,50,24)],['gold','M44 34h12v32h-12z']],triple:[['red',ring(50,28,20)],['gold',ring(27,68,20)],['teal',ring(73,68,20)]],
  five:[0,1,2,3,4].map(i=>[['red','orange','gold','green','teal'][i],`M${8+i*18} ${70-i*13}h13v${20+i*13}h-13z`]),bolt:[['gold','M58 6l-38 50h24l-10 38 44 -54h-26z']],
  feather:[['plum','M82 10c-46 2 -64 34 -58 62l-10 18 8 4 10 -18c32 2 52 -20 50 -66z'],['cream','M70 24l-40 46 4 3 40 -46z']],cup:[['orange','M12 20h76v14c0 14 -14 22 -24 22h-28c-10 0 -24 -8 -24 -22z'],['gold','M26 12h48v26c0 18 -12 28 -18 30v12h16v10h-44v-10h16v-12c-6 -2 -18 -12 -18 -30z']],
  heart:[['red','M50 88C10 60 8 40 12 28c6 -18 30 -16 38 2 8 -18 32 -20 38 -2 4 12 2 32 -38 60z']],house:[['red','M18 44h64v46h-64z'],['navy','M8 46l42 -36 42 36z'],['cream','M40 60h20v30h-20z']],goldegg:[['gold',egg(50,50,31,39)]],
  cross:[['plum',star(50,50,44,.42,6)],['gold',ring(50,50,13)]],book:[['navy','M10 20h80v62h-80z'],['cream','M16 26h32v50h-32zM52 26h32v50h-32z'],['red','M60 26h10v24l-5 -5 -5 5z']],sack:[['orange','M34 12h32l-8 16h-16z'],['gold','M40 28h20c30 22 34 62 0 62h-20c-34 0 -30 -40 0 -62z'],['cream',ring(50,62,12)]],
  barred:[['plum','M20 82c-8 -40 20 -68 62 -70 0 44 -22 70 -62 70z'],['cream','M30 74l8 -30 7 -8 -6 40zM52 72l4 -44 8 -6 -4 44z']],rings:[['red','M20 8h20l16 34h-18zM80 8h-20l-16 34h18z'],['gold',ring(50,64,27)],['cream',ring(50,64,15)]],hall:[['cream','M14 34h72v10h-72zM20 46h12v34h-12zM44 46h12v34h-12zM68 46h12v34h-12zM12 82h76v9h-76z'],['gold','M8 34l42 -26 42 26z']]
};
const badge=['ribbon','up','shell','coin','triple','five','bolt','feather','cup','heart','house','goldegg'],extra=['cross','book','sack','barred','rings','hall'];
const ground=['navy','cream','teal','plum','gold','navy','plum','cream','green','teal','gold','red'],far=['gold','red','teal','cream','navy','plum'];
// ---- The quilt, as cloth, brightness and height at every pixel.
const QW=640,QH=280,big={Market:[78,10,130,97],Hatch:[78,113,130,97],Egg:[214,10,212,200],County:[432,10,130,97],Crown:[432,113,130,97]};
const field={Market:'teal',Hatch:'green',County:'red',Crown:'plum',Egg:'navy'},prints={Market:'gingham',Hatch:'dots',County:'stripe',Crown:'sprig',Egg:'dots'};
const print=(kind,x,y)=>kind==='gingham'?((floor(x/7)&1)+(floor(y/7)&1)-1)*.12:kind==='stripe'?(x%10<3?.16:-.03):kind==='dots'?(hypot((x+(floor(y/9)&1)*5)%10-4.5,y%9-4)<1.5?.3:-.03):(hypot(x%14-4,y%14-5)<1.7||hypot(x%14-11,y%14-12)<1.7?.28:hypot(x%14-6,y%14-7)<1?.16:-.03);
function sew(c){
  const n=QW*QH,kind=new Uint8Array(n).fill(names.indexOf('cream')),tone=new Float32Array(n),high=new Float32Array(n),chalk=new Uint8Array(n);
  const patch=(x,y,w,h,st,color,pattern,motif,size,mx,my)=>{
    const done=st==='done',now=st==='now',base=names.indexOf(done||now?color:'muslin');
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const p=(y+j)*QW+x+i,e=min(i,j,w-1-i,h-1-j),puff=smooth(0,done?11:7,e);kind[p]=base;
      tone[p]=(done||now?print(pattern,x+i,y+j):0)-(e<1?.3:0);high[p]=puff*(done?5:now?3.6:2.2);
      // A line of running stitches just inside the seam. Tacking is longer and red.
      if(e===4&&(i+j)%(now?9:5)<(now?6:3)){chalk[p]=now?3:done?1:0;high[p]-=1}
    }
    const paint=art[motif],S=round(size),gx=round(mx-S/2),gy=round(my-S/2),mask=(d,grow=0)=>{const g=surface(S+8,S+8);g.translate(4,4);g.scale(S/100,S/100);g.fill(new Path2D(d));if(grow){g.lineWidth=grow;g.stroke(new Path2D(d))}return g.canvas};
    if(done||now)paint.forEach(([color,d])=>{
      const m=shape(mask(d),1,0),soft=shape(mask(d),1,S>60?2:1),id=names.indexOf(color);
      for(let j=0;j<m.h;j++)for(let i=0;i<m.w;i++){
        const X=gx-4+i-m.pad,Y=gy-4+j-m.pad;if(X<x+1||Y<y+1||X>x+w-2||Y>y+h-2)continue;const p=Y*QW+X,on=m.a[j*m.w+i],s=soft.at(i-m.pad+soft.pad,j-m.pad+soft.pad);
        if(!on){if(m.at(i-1,j-1)||m.at(i,j-1))tone[p]-=.2;continue}
        kind[p]=id;tone[p]=(noise(X,Y,9,id)-.5)*.07;high[p]=5+smooth(.45,1,s)*(S>60?4:2.4);
        const rim=!m.at(i-1,j)||!m.at(i+1,j)||!m.at(i,j-1)||!m.at(i,j+1);chalk[p]=0;if(rim&&S>60&&(X+Y)%4<2)tone[p]+=.16;
      }
    });
    else{const m=shape(mask(paint.map(l=>l[1]).join(''),0),1,0),each=S>60?(motif==='Egg'?[paint[0],paint[3]]:paint).map(l=>shape(mask(l[1]),1,0)):[m];
      for(const q of each)for(let j=0;j<q.h;j++)for(let i=0;i<q.w;i++){if(!q.a[j*q.w+i]||q.at(i-1,j)&&q.at(i+1,j)&&q.at(i,j-1)&&q.at(i,j+1))continue;const X=gx-4+i-q.pad,Y=gy-4+j-q.pad;if(X<=x||Y<=y||X>=x+w-1||Y>=y+h-1)continue;if((X*2+Y*3)%11<8)chalk[Y*QW+X]=2}}
  };
  const st=i=>road.state(c,i),won=c.done>4;
  // Sashing between the patches, and a binding round the edge.
  for(let y=0,p=0;y<QH;y++)for(let x=0;x<QW;x++,p++){const e=min(x,y,QW-1-x,QH-1-y);kind[p]=names.indexOf(e<6?'red':'cream');tone[p]=(e<6?(x+y)%12<6?.06:-.05:hypot(x%12-6,y%12-6)<1.3?-.2:.02);high[p]=e<6?3.4*sin(PI*min(1,(e+.5)/6)):2.2}
  road.steps.forEach((s,i)=>{const [x,y,w,h]=big[s];patch(x,y,w,h,st(i),field[s],prints[s],s,64,x+w/2,y+36)});
  {const [x,y,w,h]=big.Egg;patch(x,y,w,h,won?'done':'later',field.Egg,'dots','Egg',186,x+w/2,y+h/2-1)}
  const got=won?[0,1,2,3,4,5,8,9,11]:c.done?[0,1,2,4,8]:[],past=won?[2,4,1]:[2];
  badge.forEach((b,i)=>{const w=46,x=round(10+i*52.18);patch(x,218,w,50,got.includes(i)?'done':'later',ground[i],['sprig','gingham','dots'][i%3],b,36,x+w/2,243)});
  extra.forEach((b,i)=>{const x=i<3?10:568,y=10+(i%3)*68;patch(x,y,62,64,past.includes(i)?'done':'later',far[i],['dots','sprig','gingham'][i%3],b,46,x+31,y+32)});
  // Soft creases across the whole thing.
  for(let y=0,p=0;y<QH;y++)for(let x=0;x<QW;x++,p++)high[p]+=noise(x*.7+y*.3,y*.8,46,31)*9+noise(x+y*.4,y,15,32)*2;
  return {kind,tone,high,chalk};
}
// Light falls across it from the upper left, so every seam and patch stands up.
function hue(q,x,y,light,X=x,Y=y){
  if(x<0||y<0||x>=QW||y>=QH)return -1;
  const p=y*QW+x,h=q.high,dx=(x<QW-1?h[p+1]:h[p])-(x?h[p-1]:h[p]),dy=(y<QH-1?h[p+QW]:h[p])-(y?h[p-QW]:h[p]);
  let v=.58+q.tone[p]-clamp(-(dx*.5+dy*.72)*.085,-.24,.24)*-1+((x+y)&1?.012:-.012);v=.58+(v-.58)*.95;v=v*light;
  const c=q.chalk[p];if(c===1)v+=.2*light;if(c===2)return ink(cloth.navy,clamp(.3+.3*light),X,Y,.4);if(c===3)return ink(cloth.red,clamp(.52*light),X,Y,.4);
  return ink(cloth[names[q.kind[p]]],clamp(v),X,Y,.8);
}
const boards=hex('0b0814 150e1e 23152a 371e2f 52303a 74453f 9a6244 c38a50 e6b468');
function room(lx,ly,power,floorY=352){
  return etch(W,H,(x,y)=>{
    const l=power*exp(-hypot((x-lx)/1.5,y-ly)/170);
    if(y>floorY){const d=(y-floorY)/(H-floorY),row=floor(sqrt01(d)*5),s=noise(x*.3+row*40,y*2,9,row);return ink(boards,clamp(.12+l*.62+.05*d+(s-.5)*.14-(abs(sqrt01(d)*5-row)<.07?.1:0)-((x+row*57)%170<1.5?.1:0)),x,y,.8)}
    const e=(x+9)%38,b=floor((x+9)/38);return ink(boards,clamp(.09+l*.5+(noise(x*2,y*.2,8,b)-.5)*.09-(e<1.5?.09:0)-(y>floorY-6?-.07:0)),x,y,.8)});
}
const sqrt01=d=>Math.sqrt(clamp(d));
const QX=40,QY=50;
function rail(g,x,y,w,h,l){g.drawImage(etch(w,h,(i,j)=>{const long=w>h,a=long?j/h:i/w;return ink(boards,clamp((.38+.42*sin(PI*min(1,a*.8+.2)))*l(x+i,y+j)+(noise((long?i*.2:i*3)+x,(long?j*3:j*.2)+y,6,3)-.5)*.12),x+i,y+j,.7)}),x,y)}
function thread(g,a,b,sag){for(let i=0,n=ceil(hypot(b.x-a.x,b.y-a.y)*1.4);i<=n;i++){const t=i/n,x=mix(a.x,b.x,t)+sag*sin(PI*t),y=mix(a.y,b.y,t);box(g,'#2a1020',x+1,y+1,1,1);box(g,i%4<2?'#ffd75e':'#fff3b8',x,y,1,1)}}
const tones={shade:[.56,.38,.44],light:[1.06,.92,.8],rim:[{from:[.2,-.9],color:0xffd58a,width:3,power:.75,inner:.4}]};
function basket(g,x,y){
  // Leftover cloth, waiting its turn.
  [['teal',-16,-19,11],['gold',-3,-24,12],['plum',11,-20,11],['red',2,-15,10]].forEach(([c,dx,dy,r],n)=>g.drawImage(etch(r*2+2,r*2+2,(i,j)=>{const u=(i-r-1)/r,v=(j-r-1)/r,d=hypot(u,v);return d>1?-1:ink(cloth[c],clamp(.62-.34*(u*.5+v*.7)-.2*d*d+print(['gingham','dots','stripe','sprig'][n],i+20,j+20)*.7),i,j,.6)}),round(x+dx-r),round(y+dy-r)));
  g.drawImage(etch(62,30,(i,j)=>{const u=(i-31)/(27-j*.16);if(abs(u)>1)return -1;const weave=((floor(i/5)+floor(j/4))&1)*.18;return ink(cloth.gold,clamp(.24+weave+.26*(1-u*u)-(j<4?-.14:0)-j*.006),i,j,.6)}),round(x-31),round(y-20));
}
function sewing(key){
  const c=road.career[key],now=big[c.now],q=sew(c),right=now[0]>QW/2,cx=QX+now[0]+now[2]/2,cy=QY+now[1]+now[3]/2,g=frame();
  const light=(x,y)=>{const d=hypot((x-cx)/1.35,y-cy);return .62+.52*exp(-((d/150)**2))+.1*exp(-hypot(x-W/2,y-160)/300)};
  g.drawImage(room(cx,cy+40,.95),0,0);
  g.globalAlpha=.5;box(g,'#05030a',QX+10,QY+10,QW+4,QH+8);g.globalAlpha=1;
  g.drawImage(etch(QW,QH,(x,y)=>hue(q,x,y,light(x+QX,y+QY)*(key==='new'?.9:1),x+QX,y+QY)),QX,QY);
  // It is laced into a wooden frame.
  const l=(x,y)=>light(x,y)*.92;rail(g,24,QY+QH+2,W-48,9,l);rail(g,24,QY-12,W-48,10,l);rail(g,24,QY-16,11,330,l);rail(g,W-35,QY-16,11,330,l);
  for(let x=QX+12;x<QX+QW;x+=24){stroke(g,'#e9d4b2',x,QY+2,x+5,QY-7,1);stroke(g,'#e9d4b2',x,QY+QH-3,x+5,QY+QH+7,1)}
  for(const [px,py] of [[8,8],[now[2]-9,8],[8,now[3]-9],[now[2]-9,now[3]-9]]){const X=QX+now[0]+px,Y=QY+now[1]+py;stroke(g,'#dfe8ef',X,Y,X+6,Y+5,1);oval(g,'#ff5a4a',X,Y,2,2)}
  // The needle is in your bird's beak, and the thread runs up to the patch.
  const foot=(x,y,r)=>{g.globalAlpha=.6;oval(g,'#07050c',x,y,r,r*.24);g.globalAlpha=1};
  const mx=right?598:112,my=434,b=beast('mabel',136,{yaw:.95,elevation:.1,frame:1,motion:{pitch:-.12,rise:0,feet:0,spread:.14,bank:0,dip:-.2,look:0,tuck:0,gape:2}},tones);
  foot(mx,my,34);const beak=put(g,b,mx,my,!right);
  const tip={x:beak.x+(right?1:-1)*11,y:beak.y-5},from={x:QX+(right?now[0]+now[2]-2:now[0]+2),y:QY+now[1]+now[3]-26};
  thread(g,from,{x:tip.x,y:tip.y},right?26:-26);stroke(g,'#4b5a72',beak.x-(right?3:-3),beak.y+2,tip.x,tip.y+1,2);stroke(g,'#f4fbff',beak.x-(right?3:-3),beak.y+1,tip.x,tip.y,1);
  const ox=right?118:602;foot(ox,436,32);put(g,beast('barnaby',130,{yaw:key==='mid'?.8:.7,elevation:.1,frame:4},tones),ox,436,!right);
  if(key==='mid'){foot(66,440,20);put(g,beast('chicklet',90,{yaw:.5,elevation:.1,action:'emote',frame:2,expression:'happy'},tones),66,440)}else basket(g,672,428);
  if(key==='mid')basket(g,672,428);
  L.glow(g,cx,cy,150,'#ffbe5a',.16);
  const r=rng(6);for(let i=0;i<70;i++){const x=r()*W,y=r()*400;if(r()<light(x,y)-.55)box(g,'#ffe7a8',x,y,1,1)}
  L.vignette(g,W,H,.42);return g;
}
// ---- Bedtime. The finished quilt covers everyone, and the egg keeps them warm.
function bed(){
  const c=road.career.won,q=sew(c),g=frame(),EX=360,EY=196;
  g.drawImage(room(EX,EY-10,1.35,330),0,0);
  L.glow(g,EX,EY-20,250,'#ffb040',.6);L.rays(g,EX,EY-10,290,1.3,'#ffe09a',.12,14,.07,4);
  const tone=(x,y)=>clamp(.34+.62*exp(-hypot((x-EX)/1.6,y-EY)/110));
  straw(g,EX,212,330,60,1500,5,tone,26);
  const look=dir=>({shade:[.66,.46,.46],light:[1.14,.98,.82],rim:[{from:[dir,-.25],color:0xffdf8a,width:4,power:.9,inner:.5},{from:[dir*.4,.9],color:0xffb84a,width:3,power:.5,inner:.4}]});
  const nap=(who,n,x,y,yaw,dir,expression='asleep',roll=0)=>put(g,beast(who,n,{yaw,elevation:.08,action:'idle',frame:2,expression,roll,motion:{pitch:.03,rise:-14,feet:0,spread:.1,bank:.03,dip:.14,look:0,tuck:8,gape:0}},look(dir)),x,y);
  nap('barnaby',250,146,270,.72,1);nap('chicklet',160,258,262,.6,1);nap('mabel',250,584,272,-.72,-1);nap('honey',214,474,264,-.55,-1,'happy');
  // The Golden Egg, tucked in to its middle.
  const RX=62,RY=74,gold=hex('8a2f16 b94c18 dd7320 f39a2b ffb93d ffd052 ffe272 fff0a0 fffad6');
  g.drawImage(etch(RX*2+4,RY*2+4,(i,j)=>{const u=(i-RX-2)/RX,v=(j-RY-2)/RY,d=ovum(u,v);return d>1?-1:ink(gold,clamp(.88-.5*d**3+.5*exp(-(((u+.36)/.2)**2+((v+.42)/.27)**2))-.14*smooth(0,1,v)+(d>.95?.2:0)-(hash(floor(i/3),floor(j/3),6)>.98?.12:0)),i,j,.6)}),EX-RX-2,EY-RY-2);
  // Straw down both sides, under the edges of the quilt.
  for(const s of [-1,1]){g.fillStyle='#2a141a';g.beginPath();g.ellipse(EX+s*330,350,130,130,0,0,7);g.fill();straw(g,EX+s*320,330,110,230,900,20+s,(x,y)=>clamp(.5+.2*exp(-abs(y-240)/60)-abs(x-EX)/1500),26)}
  // The cloth rises over whoever is under it and falls toward you.
  const lumps=[[146,40,66],[262,20,40],[360,30,62],[478,26,50],[582,40,66]],hem=x=>262-lumps.reduce((s,[X,h,w])=>s+h*exp(-(((x-X)/w)**2))*.72,0)+3*sin(x/17);
  const rise=(x,t)=>lumps.reduce((s,[X,h,w])=>s+h*exp(-(((x-X)/w)**2)),0)*(1-smooth(0,.8,t));
  const top=Float32Array.from({length:W+1},(_,x)=>hem(x));
  g.drawImage(etch(W,H-190,(x,j)=>{
    const y=j+190,t=(y-top[x])/(H+26-top[x]);if(t<0)return -1;
    const near=mix(.86,1.22,t),u=(x-W/2)/near/1.02+QW/2,v=(t**.86)*(QH+4)-1+2*sin(x/23)*t;
    const bump=(rise(x+3,t)-rise(x-3,t))*.022*(x<EX?-1:1)*-1,fall=exp(-hypot((x-EX)/1.7,(y-EY-30))/150);
    const fold=.07*sin(x/19+5*t)*t;
    const X=round(u),Y=round(v);if(X<-5||X>=QW+5)return -1;if(X<0||X>=QW)return 0x1a0c14;
    if(y-top[x]<7){const s=sin(PI*(y-top[x])/7);return ink(cloth.red,clamp((.3+.4*s)*(.62+.6*fall)),x,y,.7)}
    return hue(q,X,clamp(Y,7,QH-1),.62+.62*fall+fold-bump*(x<EX?1:1),x,y);
  }),0,190);
  const r=rng(8);for(let i=0;i<120;i++){const x=r()*W,y=r()*260,d=hypot(x-EX,y-EY)/300;if(r()>d)box(g,r()<.4?'#fff6cc':'#ffd06a',x,y,1,1)}
  L.vignette(g,W,H,.4);return g;
}
const words=key=>{const c=road.career[key];return road.title(c)+road.top(c)+(key==='won'?road.goal(c,'left:50%;bottom:22px;transform:translateX(-50%)'):
  road.steps.map((s,i)=>{const [x,y,w,h]=big[s];return road.tag(s,road.state(c,i),(QX+x+w/2)*2,(QY+y+h-29)*2+(road.state(c,i)==='later'?12:0))}).join('')+road.tag('The Golden Egg','later',(QX+320)*2,(QY+182)*2)+road.goal(c,'left:50%;bottom:18px;transform:translateX(-50%)'))};
const css=road.css+'#concept .tag{font-size:22px;padding:5px 12px 7px}#concept .tag small{font-size:16px;margin-top:3px}#concept .tag.later{opacity:1}';
Object.assign(RD.shots,{'3-new':()=>RD.page(sewing('new'),words('new'),css),'3-mid':()=>RD.page(sewing('mid'),words('mid'),css),'3-won':()=>RD.page(bed(),words('won'),css)});
})();
