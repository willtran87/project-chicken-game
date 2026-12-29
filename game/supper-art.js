// The league sits down to supper. The sky, the field, the lamps and everything
// on the table, for four times of evening: the later in the season, the darker
// it is and the brighter the lamps. Made by the art workers. Sizes are drawn
// pixels, and `u` is how many of them make one unit of the 720 by 450 picture
// this was designed as.
(() => {
'use strict';
const C=CTL,F=C.finaleArt,A=C.countyArt,{hash,noise,makeRng}=A,{blank,grain,clamp,mix,smooth}=C.barnArt,{hex,ink,etch}=F,{blend,between,times,corner,dye,home,fair}=C.riseArt;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,sqrt,exp,atan2}=Math;
const gold=hex('3d4f8e 5a66a6 8279b4 ac8bb8 d09db0 eab0a0 f8c795 ffdb98 ffe9b0 fff4cc'),dusk=hex('1d1840 2c2256 46306e 6d417e 9a527f c5687c e58768 f7ac5e ffcf7a ffe7a8'),late=hex('0e0d28 171439 231d4e 352762 513273 78417c a85678 d37a68 eda05f f9c67c');
const lawn=hex('24344a 2c4650 38604f 4a7a52 6a954f 92ae55 bcc460 e0d676 f7e9a0'),dim=hex('121530 1a2140 223049 2c4650 3b5f50 5a7a4e 8f8f4c cfa850 f2ca66'),dark=hex('0a0c20 11152e 182239 203440 2c4a44 45633f 7c7a42 c0973f ecc058');
// `lamp` is how much light the lamps give, and `shade` and `light` are what the
// evening does to a bird.
const looks=[
  {sky:gold,soil:lawn,power:.9,stars:0,lamp:.34,edge:.16,hedge:[0x7d7690,0x40506a],rim:0xfff0b8,tint:[.86,.78,.82],shade:[.72,.62,.8],light:[1.1,1,.9]},
  {sky:between(gold,dusk,.55),soil:between(lawn,dim,.55),power:.92,stars:0,lamp:.54,edge:.22,hedge:[0x6b5a80,0x363a58],rim:0xffd693,tint:[.72,.56,.66],shade:[.67,.54,.76],light:[1.09,.98,.86]},
  {sky:dusk,soil:dim,power:.95,stars:.0004,lamp:.74,edge:.3,hedge:[0x5a4270,0x2d2550],rim:0xffbd68,tint:[.6,.4,.54],shade:[.62,.46,.72],light:[1.08,.96,.84]},
  {sky:late,soil:dark,power:.7,stars:.0016,lamp:1,edge:.36,hedge:[0x3d2f5c,0x1c1840],rim:0xd98a5c,tint:[.46,.3,.46],shade:[.5,.38,.68],light:[1.12,.97,.8]}];
const wood=hex('1c0f1e 351a26 552a2c 7d4031 a75f36 cf8a42 edb75d ffdc90'),gilt=hex('5a2413 8f3f17 c56a1c eb9927 ffc03e ffd862 fff0a4'),
  linen=hex('3d2c50 66496c 93707f bf9a8f dfbf9f f1dab2 fbecca fff8e2'),runner=hex('7a3114 ae561b dc8526 f7ae36 ffc84c ffda70 ffeb9e'),
  wine=hex('5a1526 8a2030 b53440 d85a54'),plum=hex('241a4a 3b2a68 57408a 7a5fa8'),
  crust=hex('6a2c18 96501f c47a30 e6a850 f7cd80 ffe9b0'),fruit=hex('6b1c1c 9d3325 d98a3a f3b95a ffe08c'),
  plateInk=hex('5c4a78 a493ad ded0cf fff6e2'),glass=hex('24405a 3d6f86 6ba4ae a9d6cf f0fff0'),petal=hex('c05a14 ec9420 ffc438 ffe67e'),tin=hex('241c34 463c5a 77708a b0aab4 e6dfd6');

// ---- The sky, with the lamps already shining into it.
function sky(w,u,{cx,hy,h,bulbs},m){
  const k=looks[m],tall=hy+3,list=k.sky,bank=new Float32Array(w),deep=new Uint8Array(w),px=[],reach=48*u;
  for(let y=tall-1;y>=0;y--){
    const Y=(y-hy)/u+226,row=px[y]=new Int32Array(w),near=bulbs.filter(b=>abs(b[1]-y)<reach);
    for(let x=0;x<w;x++){
      const X=(x-cx)/u+360,e=max(0,Y/226),d=hypot(X-360,(Y-218)*1.25);
      let v=(.03+.62*e*e)*k.power+.52*exp(-d/210);
      const c=bank[x]=noise(X*.2+40,Y*1.5,36,21)*.74+noise(X*.5,Y*2.2,13,22)*.26;
      deep[x]=c>.56?min(9,deep[x]+1):0;
      if(c>.56)v+=(.2*(1-(deep[x]-1)/9)**1.6-.05)*(.3+.8*exp(-d/260)+.3*e)*min(1,(c-.56)*22+.35);
      let o=ink(list,clamp(v),x,y,.85);
      if(k.stars&&e<.6&&hash(x,y,7)>1-k.stars)o=0xffe9b8;
      let lit=0;
      for(const [bx,by] of near){const q=hypot(x-bx,y-by)/reach;if(q<1)lit+=(1-q)**2}
      const n=floor(lit*k.lamp*.62*8+grain(x,y))/8;
      if(n>0)o=blend(o,0xffc56a,min(.7,n));
      row[x]=times(o,corner(x,y,w,h,k.edge));
    }
  }
  return etch(w,tall,(x,y)=>px[y][x]);
}
// ---- Low hedges, home and the fair, and a mown field that runs to the sun.
function land(w,h,u,{cx,hy,wide},m){
  const k=looks[m],room=round(92*u),c=blank(w,h-hy+room),g=c.getContext('2d'),rise=ceil(24*u);
  if(!g)return c;
  g.imageSmoothingEnabled=false;
  g.drawImage(etch(w,rise,(x,y)=>{
    const X=(x-cx)/u+360,Y=(y-rise)/u+25,a=22-6*noise(X,3,46,5)-5*noise(X,9,9,6)*(noise(X,1,60,8)>.46?1:.2);
    if(Y<a)return -1;
    return times(Y-a<1.4/min(1,u)&&smooth(230,40,abs(X-360))>.05?k.rim:k.hedge[Y-a<3+4*hash(floor(X/3),1,2)?0:1],corner(x,hy-rise+y,w,h,k.edge));
  }),0,room-rise+1);
  const put=(cv,x,Y,W,H)=>g.drawImage(cv,0,0,cv.width,cv.height,round(x),round(room+Y*u),round(W*u),round(H*u));
  put(dye(home(),k.tint),wide?cx-366*u:-30*u,-86,132,104);
  put(dye(fair(),k.tint.map((v,i)=>min(1,v*[1.42,1.24,1][i]))),wide?cx+224*u:w-138*u,-73,150,85);
  g.drawImage(etch(w,h-hy,(x,y)=>{
    const j=y/u,d=j+5,X=(x-cx)/u,q=X/d*4.6+400,row=floor(q),p=q-row,side=X<0?p:1-p,plain=1-smooth(.15,.44,4.6*hypot(1/d,X/d/d)/u);
    let v=.2+.36*exp(-j/26)+((side>.62?1:side>.36?.35:0)-.45)*.2*plain+(noise(X*(1+20/d),j*(1+46/d),5,11+row%5)-.5)*.26*smooth(2,40,j)*(.4+.6*plain);
    // The lamps reach the grass in front of the table.
    v+=k.lamp*.17*smooth(60,170,j)*(.7+.3*sin(X/57+1.2));
    return times(ink(k.soil,clamp(v),x,y,.8),corner(x,hy+y,w,h,k.edge));
  }),0,room);
  return c;
}
// ---- Lamps, and the poles they hang from.
function bulb(u){
  const r=6*u,s=ceil(r*2+4),o=s/2;
  return etch(s,ceil(s+5*u),(i,j)=>{
    if(j<5*u)return abs(i+.5-o)<2.6*u&&j>u*.6?0x2a1426:-1;
    const d=hypot(i+.5-o,(j+.5-o-4*u)*.86)/r;
    return d>1?-1:d>.74?0xff9d36:d>.42?0xffd566:0xfffbe0;
  });
}
const pole=(h,u,m)=>etch(round(9*u),h,(i,j)=>ink(wood,clamp(.4-abs(i/u-3)*.06+.36*looks[m].lamp*exp(-(((j/u-34)/60)**2))+(noise(i/u,j/u*.3,5,3)-.5)*.12),i,j,.7));
// ---- The better your place, the better your chair: 0 is the best, then 1, and
// 2 is what everyone else sits on. `legs` stands it on the grass.
function chair(kind,u,m,legs){
  const good=kind<2,W=good?64:50,tall=[125,105,67][kind],top=good?14:3,foot=legs?(good?22:18):0,k=looks[m].lamp*.16+.04,frame=kind===0?gilt:wood;
  return etch(ceil((W+8)*u),ceil((tall+top+foot)*u),(i,j)=>{
    const a=i/u,b=j/u-top,x=a-4-W/2,e=x/(W/2),lit=e<0?.1:-.12;
    if(b>tall-8&&legs){
      // The seat, and two legs under it.
      if(b<tall)return abs(x)<W/2+3?ink(good?(kind?plum:wine):wood,clamp(.8-abs(e)*.2-(b-tall+8)*.05),i,j,.6):-1;
      return abs(abs(x)-W/2+5)<3?ink(frame,clamp(.44+lit-(b-tall)*.012),i,j,.6):-1;
    }
    if(good){
      if(min(hypot(a-8,b-2),hypot(a-W,b-2))<5)return ink(frame,clamp(.62+lit+k),i,j,.6);
      if(hypot(x/11,(b+7)/6)<1)return ink(gilt,clamp(.95-abs(x)/18-(b+7)*.03),i,j,.6);
      const arch=8*e*e;
      if(abs(e)>1||b<arch-1)return -1;
      if(abs(e)<.8&&b>arch+7){
        const stud=hypot((a%14)-7,(b%14)-7)<1.6;
        return ink(kind?plum:wine,clamp(.62-.35*abs(e)-.002*b+(stud?-.3:0)+.2*k),i,j,.7);
      }
      return ink(frame,clamp((abs(e)>=.8?.5+lit:.65)-b/tall*.18+k+(noise(a*.6,b*2.4,6,kind)-.5)*.16),i,j,.7);
    }
    if(abs(e)>1||b<3*e*e-1)return -1;
    const post=abs(e)>.8;
    if(!post&&(b+6)%15>=8)return -1;
    return ink(wood,clamp((post?.5+lit:.6)-b/tall*.18+k+(noise(a*.6,b*2.4,6,3)-.5)*.16),i,j,.7);
  });
}
// The bottom two get a bucket.
const bucket=(u,m)=>etch(ceil(40*u),ceil(24*u),(i,j)=>{
  const x=i/u-20,y=j/u,half=15+y*.17;
  if(abs(x)>half||y>23)return -1;
  const band=y<3||y>8&&y<10.5||y>19;
  return ink(tin,clamp(.62-x/half*.34-(band?.16:0)+looks[m].lamp*.06-(y>21?.2:0)),i,j,.6);
});
// ---- The table. `cuts` are where one place ends and the next begins, and `you`
// is the place with the gold cloth.
function front(w,h,u,lip,cuts,you,m){
  const lamp=looks[m].lamp,under=round(22*u);
  return etch(w,h+under,(x,y)=>{
    // Below the hem is the shade under the table.
    if(y>=h)return x>6*u&&x<w-6*u&&grain(x,y)<(1-(y-h)/under)*.62?0x0c0a1e:-1;
    let n=0;while(n<cuts.length-2&&x>=cuts[n+1])n++;
    const wide=cuts[n+1]-cuts[n],p=(x-cuts[n])/wide,mine=n===you,list=mine?runner:linen,X=x/u,Y=y/u,L=lip/u;
    const glow=lamp*(.82+.18*sin(X/14));
    if(y<lip)return ink(list,clamp(.62+.2*glow+(y<1?.2:0)-(p<.015?.2:0)-.2*exp(-abs((p-.46)*wide/u)/22)*(1-Y/16)),x,y,.7);
    if(y>h-(1+6*(1-abs(sin(p*PI))**.6))*u)return -1;
    const fold=sin(p*PI*6+noise(n,Y*.2,9,3)*2)*.05*smooth(L,h/u,Y)+(noise(X*1.4,Y*.12,8,5)-.5)*.1,seam=p<.018||p>.985;
    return ink(list,clamp((mine?.74:.79)+.1*glow-.15*smooth(L,h/u+16,Y)+fold-(Y<L+3?.12:Y<L+5?.22:0)-(seam?.24:0)),x,y,.75);
  });
}
// The same table from above, running away from you up a phone.
function along(w,h,u,cuts,you,m){
  const lamp=looks[m].lamp,under=round(9*u);
  return etch(w+under,h+under,(x,y)=>{
    if(x>=w||y>=h||x<0)return x>under&&y>under&&grain(x,y)<.6?0x0c0a1e:-1;
    let n=0;while(n<cuts.length-2&&y>=cuts[n+1])n++;
    const tall=cuts[n+1]-cuts[n],p=(y-cuts[n])/tall,mine=n===you,X=x/u,Y=y/u,rim=x<2*u||x>w-2*u||y>h-3*u;
    const fold=(noise(X*.14,Y*1.5,8,5)-.5)*.1+(noise(X*1.2,Y*.16,9,8)-.5)*.07;
    return ink(mine?runner:linen,clamp((mine?.74:.8)+.1*lamp*exp(-Y/200)+fold-(y-cuts[n]<1?.26:0)-(p>.97?.07:0)-(rim?.2:0)),x,y,.75);
  });
}
// ---- One pie for every win. The top one shows its lattice.
function pie(w,h,top){
  const lid=round(h*.55),crimp=max(2,round(h*.38)),base=h>6?2:1;
  return etch(w,h+lid,(i,j)=>{
    const e=(i-w/2+.5)/(w/2),v=j-lid;
    if(v<0||top&&v<1){
      if(!top||v<-lid*sqrt(max(0,1-e*e)))return -1;
      const cross=(i+j*2)%7<2||(i-j*2+70)%7<2;
      return ink(fruit,clamp(cross?.85-.25*abs(e+.2):.26),i,j,.5);
    }
    if(v>=h-base)return abs(e)>.84?-1:0x3f1620;
    if(v>=crimp&&abs(e)>.88)return -1;
    return ink(crust,clamp(v<crimp?.74+(i%3?.08:-.2)-.2*max(0,e):.44-.24*e),i,j,.5);
  });
}
const plate=(w,h)=>etch(w,h,(i,j)=>{const d=hypot((i-w/2+.5)/(w/2),(j-h/2+.5)/(h/2));return d>1?-1:ink(plateInk,clamp(d>.72?.95-.3*j/h:.55+.2*i/w),i,j,.5)});
// A jar of sunflowers marks where the places that move begin.
function jar(u){
  const s=round(46*u),t=round(44*u),r=makeRng(7),heads=[-1,0,1].map(i=>{const a=-PI/2+i*.42,l=15+r()*7;return [23+cos(a)*l*.8,26+sin(a)*l]});
  return etch(s,t,(i,j)=>{
    const x=i/u,y=j/u;
    for(const [n,[X,Y]] of heads.entries()){const d=hypot(x-X,y-Y),e=5.4+1.7*cos(atan2(y-Y,x-X)*8+n);if(d<2.8)return 0x4a1f1a;if(d<e)return ink(petal,clamp(.9-d/12-(y-Y)*.03),i,j,.5)}
    const e=abs(x-23)/7;
    if(y>25&&y<44&&e<1-(y<29?.18:0))return ink(glass,clamp((x>19&&x<20.5?1:.42)-e*.24-(y>41?.2:0)+(y<27?.3:0)),i,j,.6);
    for(const [X,Y] of heads){const q=clamp((y-Y)/(28-Y));if(y>Y&&y<28&&abs(x-mix(X,23,q))<1.1)return 0x6f9a48}
    return -1;
  });
}
const paints={sky,land,bulb,pole,chair,bucket,front,along,pie,plate,jar};
C.supperArt={looks,draw:([kind,...args])=>paints[kind](...args)};
})();
