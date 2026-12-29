// The Golden Egg as the sun over the farm. Six skies, from night to full day,
// one for each step of the road that is done, and a sunflower for every step.
// Made by the art workers. Sizes are drawn pixels, and `u` is how many of them
// make one unit of the 720 by 450 picture this was designed as.
(() => {
'use strict';
const C=CTL,F=C.finaleArt,A=C.countyArt,{hash,noise}=A,{blank,grain,clamp,mix,smooth}=C.barnArt,{hex,ink,etch}=F;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,exp,atan2}=Math;
const blend=(a,b,n)=>[16,8,0].reduce((c,s)=>c|round(mix(a>>s&255,b>>s&255,n))<<s,0);
const between=(a,b,n)=>a.map((c,i)=>blend(c,b[i],n));
const night=hex('0e0b24 151033 211642 33204f 4b2a5b 6c355f 95445b c25c4c e8823f ffb347 ffdc7a'),
  dawn=hex('2a2150 3f2f68 5c417c 81568a a86b8b cc8080 e8996f f9b766 ffd170 ffe694 fff4c4'),
  early=hex('4a6da6 6a86b8 8da0c6 b0b6cc d0c3c4 e8cdb4 f6d5a2 fee09a ffeaa2 fff3bd fffbe2'),
  day=hex('2f7fa8 4797b8 6bb0c6 93c8cf b9dccf d8e9c8 f0efbd fdeeaa ffeb9c fff3bd fffbe2');
const skies=[night,between(night,dawn,.5),dawn,between(dawn,early,.5),early,day];
const dark=hex('0b0a1c 11122a 181b36 1f2741 28344a 3a4550 5d5650 94694a d08a43 ffbe58'),
  dim=hex('1b1734 25243f 2c3546 32494a 3d614c 577d4c 829a4c b5b250 e9ca5e ffe58c'),
  green=hex('1f3a3a 285044 2f6a48 3f844a 5a9e4c 80b850 aacb58 d3da68 f1e486 fff6bb');
const soils=[dark,between(dark,dim,.5),dim,between(dim,green,.36),between(dim,green,.7),green];
const shell=hex('a83c1c c8541c e4731c f6942a ffb03a ffc64c ffd968 ffe98e fff5bb fffdec'),
  petal=hex('7a2a12 a8420f d0620f ec8415 fba41f ffc02f ffd650 ffe97f fff7bd'),
  leaf=hex('0c1b26 12302f 1c4a38 2f6b3c 4f8f3f 82b445 bcd658 e9f08a'),
  seeds=hex('1c0c14 31131a 4d1f1c 74331d a4541f d8872b');
// How the light changes with each step: how far it reaches over the field, how
// wide the glow is, how dark the corners are, and what it does to buildings.
const light=[
  {reach:26,sky:.74,glow:120,flood:0,edge:.5,tint:[.3,.2,.4]},{reach:62,sky:.82,glow:145,flood:.06,edge:.45,tint:[.4,.27,.45]},
  {reach:104,sky:.9,glow:170,flood:.12,edge:.4,tint:[.55,.38,.55]},{reach:170,sky:.89,glow:184,flood:.16,edge:.34,tint:[.68,.56,.66]},
  {reach:250,sky:.88,glow:198,flood:.2,edge:.27,tint:[.8,.76,.8]},{reach:330,sky:.86,glow:210,flood:.24,edge:.2,tint:[.92,.98,.94]}];
const flowers=[.42,.58,.72,.82,.92,1];
const ovum=(u,v)=>hypot(u/(1+.17*v),v);
const corner=(x,y,w,h,power)=>1-power*smooth(.52,1.12,hypot((x/w-.5)*1.5,(y/h-.5)*1.42));
const times=(c,k)=>[16,8,0].reduce((o,s)=>o|min(255,round((c>>s&255)*k))<<s,0);

// ---- The sky, down to the horizon. Clouds are lit from underneath.
function sky(w,h,u,{cx,hy,cy},step){
  const list=skies[step],{sky:k,glow,edge}=light[step],tall=hy+3,bank=new Float32Array(w),deep=new Uint8Array(w),px=[];
  const top=min(cy,hy-10*u),warm=step>4?0xfff0b0:0xffb14a;
  for(let y=tall-1;y>=0;y--){
    const Y=(y-hy)/u+250,row=px[y]=new Int32Array(w);
    for(let x=0;x<w;x++){
      const X=(x-cx)/u+360,d=hypot(X-360,(y-top)/u*1.2),e=max(0,Y/250);
      let v=(.02+.62*e*e)*k+.62*exp(-d/glow);
      const c=bank[x]=noise(X*.2+40,Y*1.5,36,21)*.74+noise(X*.5,Y*2.2,13,22)*.26;
      deep[x]=c>.56?min(9,deep[x]+1):0;
      if(c>.56)v+=(.2*(1-(deep[x]-1)/9)**1.6-.05)*(.25+.9*exp(-d/230)+.25*e)*min(1,(c-.56)*22+.35);
      let o=ink(list,clamp(v),x,y,.85);
      // Beams fan out once the egg is properly up.
      const a=atan2(y-top,x-cx),beam=step>1?max(0,sin(a*13+1.4)*.6+sin(a*7+4)*.4)*exp(-d/260)*.3:0;
      const n=floor((.46*exp(-((d/(glow*.9))**1.3))+beam)*9+grain(x,y))/9;
      if(n>0)o=blend(o,warm,min(.7,n));
      if(step<2&&Y<160&&hash(x,y,7)>(step?.9996:.9989))o=0xffe9b8;
      row[x]=times(o,corner(x,y,w,h,edge));
    }
  }
  return etch(w,tall,(x,y)=>px[y][x]);
}
function egg(rx,ry){
  const w=rx*2+4,h=ry*2+4;
  return etch(w,h,(i,j)=>{
    const u=(i-w/2+.5)/rx,v=(j-h/2+.5)/ry,d=ovum(u,v);if(d>1)return -1;
    let k=.86-.5*d**3.4-.2*smooth(-.1,1,v)+.1*(noise(i*88/rx,j*88/rx,30,3)-.5);
    const s=hypot((u+.38)/.2,(v+.46)/.3);k+=.42*exp(-s*s*1.1);
    if(d>1-3.2/rx)k+=.3;
    if(hash(floor(i/3),floor(j/3),5)>.982&&d<.93)k-=.13;
    return ink(shell,clamp(k),i,j,.7);
  });
}
// ---- Along the skyline: home on the left, and on the right the fair, where
// all of this is decided. Nothing out here is taller than a barn.
function model(w,h,make){const g=A.world(w,h,{elevation:.1});make(g);return g.draw()}
function dye(c,[r,q,b]){
  const o=blank(c.width,c.height),g=o.getContext('2d');if(!g)return o;
  g.drawImage(c,0,0);g.globalCompositeOperation='multiply';g.fillStyle='rgb('+[r,q,b].map(v=>round(v*255))+')';g.fillRect(0,0,o.width,o.height);
  g.globalCompositeOperation='destination-in';g.drawImage(c,0,0);return o;
}
const home=()=>model(240,190,w=>{const {barn,silo}=C.farmArt;barn(w.at(96,150,.5,.62));silo(w.at(150,146,0,.62));A.tree(w.at(196,152,0,1.1),5)});
const fair=()=>model(300,170,({at})=>{
  const {tent}=C.trackArt,{P}=A,flag=(x,z,h)=>{const s=at(x,z,0,1);s.drum(P.oak,0,h/2,0,h,1.2);s.box(P.amber,8,h-5,0,15,9,1)};
  A.tree(at(276,132,0,1.1),4);tent(at(74,134,.2,.9),P.teal);tent(at(222,134,.3,.9),P.wine);tent(at(148,138,0,1.42),P.tile);
  flag(148,138,92);flag(74,134,60);flag(222,134,60);
  for(const x of [22,108,190,262])at(x,143,0,1).drum(P.oak,0,15,0,30,1.3);
  A.bunting(at(22,142).sub(0,30,0),11,86,P.wine);A.bunting(at(190,144).sub(0,30,0),10,72,P.teal);
});
// ---- The field, with a stalk standing in it for every flower. Its rows all
// run to the egg, and the higher the egg is, the nearer to you its light gets.
function land(w,h,u,geo,step,states){
  const {cx,hy,beds,wide}=geo,room=round(92*u),list=soils[step],{reach,flood,edge,tint}=light[step],c=blank(w,h-hy+room),g=c.getContext('2d');
  if(!g)return c;
  g.imageSmoothingEnabled=false;
  const at=X=>cx+(X-360)*u,far=[[0x3a2450,0x1b1434],[0x5a3f68,0x2d2448],[0x7a5a80,0x3f345c],[0x7d7690,0x40506a],[0x678a90,0x36607a],[0x4d8f86,0x2f6d62]][step],rim=step>3?0xfff0a8:0xffb75c;
  const rise=ceil(24*u);
  g.drawImage(etch(w,rise,(x,y)=>{
    const X=(x-cx)/u+360,Y=(y-rise)/u+25,a=22-6*noise(X,3,46,5)-5*noise(X,9,9,6)*(noise(X,1,60,8)>.46?1:.2);
    if(Y<a)return -1;
    return times(Y-a<1.4/min(1,u)&&smooth(170,40,abs(X-360))>.05?rim:far[Y-a<3+4*hash(floor(X/3),1,2)?0:1],corner(x,hy-rise+y,w,h,edge));
  }),0,room-rise+1);
  const put=(cv,X,Y,W,H)=>g.drawImage(cv,0,0,cv.width,cv.height,round(X),round(room+Y*u),round(W*u),round(H*u));
  put(dye(home(),tint),at(wide?92:22),-86,132,104);
  put(dye(fair(),tint),wide?at(466):at(604)-52*u,-73,150,85);
  g.drawImage(etch(w,h-hy,(x,y)=>{
    const j=y/u,d=j+5,X=(x-cx)/u,q=X/d*4.6+400,row=floor(q),p=q-row,side=X<0?p:1-p,plain=1-smooth(.15,.44,4.6*hypot(1/d,X/d/d)/u);
    const deep=clamp(1-j/reach),mid=exp(-abs(X)/(110+j*1.3));
    let v=.16+.5*deep*deep*(.45+.55*mid)+flood*(.5+.5*mid);
    // Every row catches the light on the side that faces it.
    v+=((side>.62?1:side>.36?.35:0)-.45)*(.1+.3*deep+.16*mid*(step?1:.25))*plain;
    v+=(noise(X*(1+20/d),j*(1+46/d),5,11+row%5)-.5)*.26*smooth(2,40,j)*(.4+.6*plain);
    v+=.3*exp(-j/5)*(step?1:.6);
    return times(ink(list,clamp(v),x,y,.8),corner(x,hy+y,w,h,edge));
  }),0,room);
  const dot=(v,x,y)=>{const o=ink(leaf,clamp(v),x,y,.7);g.fillStyle='#'+o.toString(16).padStart(6,'0');g.fillRect(round(x),round(y),1,1)};
  const frond=(x,y,len,dir,lift,power)=>{
    const n=ceil(len);
    for(let i=0;i<=n;i++){
      const t=i/n,mid=y-lift*sin(t*PI*.62)+t*t*len*.36,wide=len*.3*sin(PI*min(1,t**.72))**.8;
      for(let j=-ceil(wide);j<=wide;j++){const q=j/max(1,wide),vein=abs(j)<1||abs((i*.7-abs(j)*1.1)%7)<.8;dot(.3+.34*power+(q<0?.16*power:-.08)-(vein?.14:0)-(abs(q)>.86?.12:0),x+dir*i,mid+j)}
    }
  };
  beds.forEach((b,i)=>{
    const st=states[i],s=b.x<cx?1:-1,y=b.y+room-hy+(st==='later'?b.r*.86:0),power=flowers[step]*(st==='later'?.6:1),thick=max(3,round(b.r*.14)),end=h-hy+room;
    for(let Y=round(y);Y<end;Y++){
      const t=(Y-y)/(end-y),X=b.x+(b.foot-b.x)*t+b.lean*sin(t*PI),fat=thick*(.8+.4*t);
      for(let j=0;j<fat;j++){const k=s>0?j/fat:1-j/fat;dot(.12+(k>.7?.62*power:k*.34),X-fat/2+j,Y)}
    }
    frond(b.x-s*3*u,y+b.r*1.72,b.r*.98,-s,9*u,power*.8);frond(b.x+s*3*u,y+b.r*1.4,b.r*.8,s,12*u,power);
  });
  return c;
}
// ---- Sunflowers with the light behind them. Light that has come through one
// petal is bright, and through two it is darker, the way real ones glow.
// `toward` is the way to the egg.
function flower(state,r,step,seed,toward){
  const S=ceil(r*2.3)+6,o=S/2,power=flowers[step]*(state==='later'?.6:1);
  if(state==='later')return etch(S,S,(i,j)=>{
    // Shut tight: pointed green leaves folded over each other.
    const lean=cos(toward)>0?.2:-.2,k=r*.5,p=i-o,q=j-o,u=(p*cos(lean)+q*sin(lean))/k,v=(q*cos(lean)-p*sin(lean))/k;
    for(const m of [3,4,2,5,1,6,0]){
      const a=(m-3)*.27,x=u*cos(a)+(v-.62)*sin(a),y=(v-.62)*cos(a)-u*sin(a),t=-y/(1.36-.07*abs(m-3));
      if(t<-.12||t>1)continue;
      const wide=.36*sin(PI*min(1,max(0,t)*.72+.24))**1.1*(1-max(0,t)**3);
      if(abs(x)<wide)return ink(leaf,clamp((.26+.3*t+(x<0?.02:.1)-(abs(x)>wide*.8?.13:0))*(.7+power*.9)),i,j,.6);
    }
    return -1;
  });
  const young=state==='now',R=young?r*.66:r,n=young?13:19,D=R*(young?.34:.42),glow=young?max(power,.7):power;
  return etch(S,S,(i,j)=>{
    const u=(i-o)/.93,v=j-o,d=hypot(u,v),a=atan2(v,u),facing=cos(a-toward);
    const ray=(shift,len,s)=>{
      const q=(a/PI/2+.5)*n+shift,m=floor(q),f=q-m-.5+.12*sin(m*7+s),L=R*(len-.13*hash((m+n)%n,seed,s)),t=(d-D*.8)/(L-D*.8);
      if(t<-.4||t>1)return 0;
      return abs(f)<.62*(1-max(0,t)**2.1)**.8?1-abs(f)/(.62*(1-max(0,t)**2.1)**.8)*.6-(abs(f)<.05?.5:0):0;
    };
    if(d<D){
      const q=d/D,k=6.6/D*3.2,spot=sin(d*k+a*8)*sin(d*k-a*13);
      if(young)return ink(leaf,clamp(.2+.3*(1-q)+(spot>.1?.16:0)+.12*max(0,facing)),i,j,.7);
      return ink(seeds,clamp((.1+.16*(q>.72)+.1*(q<.42)+(spot>.25?.13:0)+(q>.86?.2*max(0,facing):0))*(.8+glow*.6)),i,j,.7);
    }
    const front=ray(0,1,1),back=ray(.5,.95,2);
    if(front||back)return ink(petal,clamp(((front&&back?.46:.76)+.2*(max(front,back)-.6)+.1*(d-D)/(R-D)+.14*facing*glow-(d<D+2.5?.22:0))*(.62+.4*glow)),i,j,.6);
    if(!young)return -1;
    // Still in its green star.
    const x=i-o,y=j-o,q=(atan2(y,x)/PI/2+.5)*9,m=floor(q),f=q-m-.5,t=hypot(x,y)/(r*.99*(.9+.1*hash(m%9,4,1)));
    return t>1||abs(f)>.5*(1-t**2.4)?-1:ink(leaf,clamp((.3+.34*t-(abs(f)<.05?.12:0)+(f>0?.08:0))*(.6+.6*glow)),i,j,.6);
  });
}
const paints={sky,egg,land,flower};
C.riseArt={skies,light,blend,between,times,corner,dye,home,fair,draw:([kind,...args])=>paints[kind](...args)};
})();
