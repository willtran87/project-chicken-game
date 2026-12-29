// The winning photograph: the front of the barn with the farm's name over the
// doors, steps of hay for the family to stand on, and the print it all ends up
// as. Made by the art workers. `u` is how many drawn pixels make one unit.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{hash,noise,P}=A,{clamp,smooth}=C.barnArt,{hex,ink,etch}=C.finaleArt;
const {abs,exp,floor,hypot,max,min,round}=Math;
const red=hex('2b0f18 4c151b 74211f 9c3322 c24f2b dc7140 f09a64'),white=hex('5a4652 8c7674 bca596 dcc9ad f2e6c8 fff8e2'),
  hay=hex('3c1a1e 6b3420 9c5f26 c98c34 e8b84c fbd976 ffefae'),twine=hex('4a1622 8c2f2c c45a38'),
  earth=hex('3a1f2a 5e3430 875037 ae7444 cf9a58 e8bd78 f8dca0'),card=hex('b99c78 dcc6a0 efe0c0 f8efd8 fffaec');

// `doors` is the space between the door posts, `sign` the board above them and
// `steps` the rows of hay, highest first. `flags` are the farm's colors.
function barn(w,h,u,{cx,floor:F,doors,sign,steps,flags}){
  const cloth=flags.map(c=>[c,(c>>1&0x7f7f7f)+0x100810]),eave=round(17*u);
  const lit=(x,y)=>.3+.5*exp(-(((x-cx)/(w*.5))**2)-(((y-h*.52)/(h*.62))**2));
  return etch(w,h,(x,y)=>{
    const X=(x-cx)/u,v=lit(x,y);
    // The hay, nearest first.
    for(let i=steps.length-1;i>=0;i--){
      const s=steps[i],d=(y-s.y)/u,a=(x-s.x0)/u,end=(s.x1-s.x0)/u;
      if(y>=s.end||a<0||a>=end)continue;
      const fray=hash(floor(a/1.7),i,4);
      if(d<0){if(-d<fray**3*6&&a>1&&end-a>1)return hay[fray>.8?5:4];continue}
      // Bales laid like bricks. Whoever stands in front keeps the light off the lower ones.
      const long=end/max(1,round(end/92)),course=floor(d/40),D=d-course*40,A=a+(course%2)*long/2,n=floor(A/long),p=A-n*long,e=min(p,long-p,D+1.4,40-D);
      if(e<1.1)return hay[e<.7?0:1];
      const deep=v-.04-.08*min(course,3)-.04*(steps.length-1-i);
      if(abs(p-long*.25)<1.6||abs(p-long*.75)<1.6)return ink(twine,clamp(deep+.1),x,y,.6);
      return ink(hay,clamp(deep+.06+(noise(A*.5+i*40+n*17,D*2.6+course*90,4,8)-.5)*.6+(D<4?.26:0)-D/150-.16*smooth(7,0,e)),x,y,.8);
    }
    if(y>=F){
      const d=(y-F)/u;
      return hash(floor(x/u/5),floor(d/1.6),6)>.93?ink(hay,v+.1,x,y,.6):ink(earth,clamp(v+(d<4?-.22:0)+(noise(X*.5+300,d*2.4,6,5)-.5)*.34),x,y,.8);
    }
    // The farm's name goes on this board.
    if(sign&&y>=sign.y&&y<sign.y+sign.h&&x>=sign.x&&x<sign.x+sign.w){
      const e=min(x-sign.x,sign.x+sign.w-1-x,y-sign.y,sign.y+sign.h-1-y)/u;
      return e<2.2?ink(hay,clamp(v+.05),x,y,.5):ink(red,clamp(.12+.1*v+(noise(X*.3,y/u*2.5,5,7)-.5)*.12),x,y,.6);
    }
    // Bunting from post to post, over everything on the wall.
    const span=132,s=((X+span*40.5)/span)%1,sag=eave/u+5+15*4*s*(1-s),Y=y/u-sag,k=floor((X+4e3)/13),p=X+4e3-k*13-6.5;
    if(y>eave&&abs(Y)<.8)return white[1];
    if(y>eave&&Y>=.8&&Y<14.5*(1-abs(p)/6.2)){const [a,b]=cloth[k%cloth.length];return p>1.5||Y<2?b:a}
    if(y<eave)return y>eave-4*u?ink(white,clamp(v+.05),x,y,.5):ink(red,.06+.1*(y/eave),x,y,.6);
    let shade=(y-eave)/u<16?-.2*(1-(y-eave)/u/16):0;
    if(sign&&y>=sign.y+sign.h&&y<sign.y+sign.h+4*u&&x>=sign.x+3*u&&x<sign.x+sign.w+3*u)shade-=.2;
    const top=doors.y,half=doors.half,ax=abs(X),dy=(y-top)/u;
    if(dy>=0&&ax<half+8){
      if(ax>half||dy<8)return ink(white,clamp(v+.12+shade+(ax<half+1.2&&ax>half||dy>6.6&&dy<8?-.3:0)),x,y,.6);
      // Two doors, each with a frame and a cross.
      const tall=(F-top)/u-8,qx=ax/half,qy=(dy-8)/tall,wide=5.5;
      const frame=min(ax-1,half-ax,dy-8),slope=tall/half,cross=min(abs(qy-qx),abs(1-qy-qx))*half/hypot(1,1/slope);
      if(ax<1)return red[0];
      if(frame<wide||cross<wide*.62)return ink(white,clamp(v+.04+shade-(frame<wide&&frame>wide-1.2||cross<wide*.62&&cross>wide*.44?.22:0)),x,y,.6);
      const n=floor(ax/14),q=ax-n*14;
      return ink(red,clamp(v*.8-.02+shade+(q<1.1?-.3:0)+(noise(ax*1.4+n*50,dy/12,2,4)-.5)*.2),x,y,.8);
    }
    const n=floor((X+4e3)/21),q=X+4e3-n*21,Yb=(y-eave)/u;
    return ink(red,clamp(v+shade+(q<1.2?-.34:q<2.6?.1:0)+(noise(X*2+n*50,Yb/12,2,4)-.5)*.2+(hash(n,3,5)-.5)*.14),x,y,.85);
  });
}
// The paper it is printed on, with the picture left out of the middle, held in
// the album by a corner of black card at each end.
function print(w,h,b,corner){
  return etch(w,h,(x,y)=>{
    const e=min(x,y,w-1-x,h-1-y),i=min(x-b,y-b,w-1-b-x,h-1-b-y),near=min(x,w-1-x)+min(y,h-1-y);
    if(near<corner)return near>corner-2?0x4a3850:hash(x>>1,y>>1,3)>.8?0x2f2136:0x281b2e;
    if(near<corner+2)return i>=0?0x2a1a2c:card[0];
    if(i>=0)return -1;
    if(e<1&&hash(floor((x+y)/2),2,9)>.55)return -1;
    return i===-1?card[0]:ink(card,clamp(.72+(noise(x*.7,y*.7,7,3)-.5)*.3-(e<2?.14:0)),x,y,.5);
  });
}
// The prize itself, with the flash full on it.
function prize(n){
  const g=A.world(n,round(n*1.1),{elevation:.12});
  C.trackArt.eggCup(g.at(n/2,n,-.12,n/47),P.wine);
  return g.draw();
}
const paints={barn,print,prize};
C.photoArt={draw:([kind,...args])=>paints[kind](...args)};
})();
