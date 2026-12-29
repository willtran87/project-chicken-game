// Carried home: the sun going down on the hedges, the stubble, the bale the
// winner rides on, and the medals. Made by the art workers. Sizes are drawn
// pixels, and `u` is how many of them make one unit of the 720 by 450 picture
// this was designed as.
(() => {
'use strict';
const C=CTL,F=C.finaleArt,{hash,noise}=C.countyArt,{blank,clamp,smooth}=C.barnArt,{hex,ink,etch}=F,{dye,home,fair}=C.riseArt;
const {abs,atan2,ceil,cos,exp,floor,hypot,max,min,round,sin}=Math;
const air=hex('241a4c 3a2560 633474 984176 cf5768 f07a4c ffa548 ffcf62 ffe88e fffbd6'),fire=hex('ffb84c ffd76a fff0a4 fffbe2'),
  soil=hex('1f1026 35182c 57283a 7f3f35 aa6133 d08b3a eeb54c ffd97a'),wood=hex('2a1018 5a2a1c 9a5a2c e0a050 ffe09a'),
  hay=hex('4a2020 7e431f b87428 e2a43a fdce5a ffe99a'),twine=hex('3a1420 7a2a28 b8502e');
const metals=[hex('3a140c 6b2a10 9c4a12 cf7a1a f0a52a ffc93f ffe06a fff3ae fffdf0'),hex('1d2136 353d5c 57648a 8290b0 a9b8d0 cad8e6 e4eff6 f6fcff ffffff'),
  hex('2c0f12 55201a 813622 ae5530 d07a45 e79c63 f6bf8c ffdfbc fff4e4')];

// The sky, brightest round a sun that is resting on the hedges at `cx`.
function sky(w,u,{cx,hy}){
  const tall=hy+3,deep=new Uint8Array(w),px=[];
  for(let y=tall-1;y>=0;y--){
    const Y=(y-hy)/u+286,row=px[y]=new Int32Array(w),e=max(0,Y/286);
    for(let x=0;x<w;x++){
      const X=(x-cx)/u,d=hypot(X,(Y-278)*1.25),s=hypot(X,Y-268);
      if(s<112){row[x]=ink(fire,clamp(1.1-s/150),x,y,.5);continue}
      let v=(.03+.62*e*e)*.78+.66*exp(-d/230);
      const c=noise(X*.2+140,Y*1.5,36,33)*.74+noise(X*.5+90,Y*2.2,13,34)*.26;
      deep[x]=c>.55?min(9,deep[x]+1):0;
      if(c>.55)v+=(.2*(1-(deep[x]-1)/9)**1.6-.05)*(.3+.8*exp(-d/260)+.3*e)*min(1,(c-.55)*22+.35);
      row[x]=ink(air,clamp(v),x,y,.85);
    }
  }
  return etch(w,tall,(x,y)=>px[y][x]);
}
// Low hedges with the fair behind you and home ahead, and the cut rows of a
// field that all run to the sun.
function land(w,h,u,{cx,hy,wide}){
  const room=round(92*u),c=blank(w,h-hy+room),g=c.getContext('2d'),rise=ceil(24*u);
  if(!g)return c;
  g.imageSmoothingEnabled=false;
  g.drawImage(etch(w,rise,(x,y)=>{
    const X=(x-cx)/u+360,Y=(y-rise)/u+25,a=22-6*noise(X,3,46,5)-5*noise(X,9,9,6)*(noise(X,1,60,8)>.46?1:.2);
    if(Y<a)return -1;
    return Y-a<1.4/min(1,u)&&smooth(230,40,abs(X-360))>.05?0xffd27a:Y-a<3+4*hash(floor(X/3),1,2)?0x4a2348:0x2a1434;
  }),0,room-rise+1);
  const put=(cv,x,Y,W,H)=>g.drawImage(cv,0,0,cv.width,cv.height,round(x),round(room+Y*u),round(W*u),round(H*u));
  put(dye(fair(),[.9,.5,.5]),wide?cx-348*u:-66*u,-73,150,85);
  put(dye(home(),[.78,.46,.52]),wide?cx+116*u:w-100*u,-86,132,104);
  g.drawImage(etch(w,h-hy,(x,y)=>{
    const j=y/u,d=j+5,X=(x-cx)/u,q=X/d*4.6+400,row=floor(q),p=q-row,side=X<0?p:1-p,plain=1-smooth(.15,.44,4.6*hypot(1/d,X/d/d)/u);
    const v=.2+.5*exp(-abs(X)/190)*(.5+.5*exp(-j/90))+.1*exp(-j/20)+((side>.62?1:side>.36?.35:0)-.45)*.2*plain+
      (noise((X+360)*(1+20/d),j*(1+46/d),5,11+row%5)-.5)*.26*smooth(2,40,j)*(.4+.6*plain);
    return ink(soil,clamp(v),x,y,.8);
  }),0,room);
  return c;
}
// The bale, with loose ends sticking up along its top edge.
const bale=(u,W,H)=>etch(round(W*u),round((H+7)*u),(i,j)=>{
  const x=i/u,y=j/u-7,e=min(x,W-1-x,H-1-y);
  if(y<0){const s=floor(x/1.6);return -y<hash(s,3,4)**2*7&&e>0?hay[hash(s,5,1)>.5?5:4]:-1}
  if(e<1&&hash(i,j,1)>.5)return -1;
  const tie=abs(x-W*.27)<3||abs(x-W*.73)<3,s=noise(x*.5,y*2.6,4,8);
  return tie?ink(twine,clamp(.7-y/80),i,j,.6):ink(hay,clamp((s-.5)*.9+.62-y/85+(y<5?.3:0)-.16*abs(x-W/2)/(W/2)),i,j,.8);
});
const pole=(u,W,seed)=>etch(round(W*u),max(3,round(9*u)),(x,y)=>ink(wood,clamp(.75-y/u/11+(noise(x/u,y/u*3,6,seed)-.5)*.3),x,y,.6));
// A struck medal with the winner's own head and shoulders on it.
function medal(r,who,place){
  const n=r*2+2,B=ceil(r*1.9)*2,list=metals[place];
  const head=F.draw(['bird',who,{elevation:.06,yaw:.95,action:'idle',frame:0,pivot:.8},B,{}]).getContext('2d').getImageData(0,0,B,B).data;
  const lum=(x,y)=>{const X=round(x-r-1+B*.47),Y=round(y-r-1+B*.42),p=(Y*B+X)*4;return X<0||Y<0||X>=B||Y>=B||!head[p+3]?-1:(head[p]*.32+head[p+1]*.56+head[p+2]*.12)/255};
  return etch(n,n,(x,y)=>{
    const a=(x-r-1)/r,b=(y-r-1)/r,d=hypot(a,b),t=atan2(b,a),lit=-(cos(t)*.62+sin(t)*.72);
    if(d>1)return -1;
    if(d>.86)return ink(list,clamp(.55+lit*.4),x,y,.5);
    if(d>.76)return ink(list,clamp(.4-lit*.25),x,y,.5);
    const l=lum(x,y);
    return ink(list,clamp(l<0?.4-.12*(a+b)-(lum(x-1,y-1)>=0?.2:0):.34+l*.46+(lum(x-1,y-1)<0?.24:0)),x,y,.5);
  });
}
const paints={sky,land,bale,pole,medal};
C.carriedArt={draw:([kind,...args])=>paints[kind](...args)};
})();
