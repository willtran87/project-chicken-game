// Two rooms seen by lamplight: the doorpost a bird is measured against, and the
// canvas sheet a rival's racers wait behind. Made by the art workers. `u` is how
// many drawn pixels make one unit.
(() => {
'use strict';
const C=CTL,{hash,noise}=C.countyArt,{clamp,smooth}=C.barnArt,{hex,ink,etch}=C.finaleArt,{oak,blue,straw,lantern}=C.roostArt;
const {PI,abs,exp,floor,hypot,max,min,round,sin}=Math;
const pine=hex('2a1420 4a2628 74412f 9c6338 c08a4a dcae66 f0cf8c ffeab8'),chalk=[0xf6ecd2,0xd8c8a8],gold=hex('7a3d12 c8781c ffcb47 fff0a0'),
  cloth=hex('3a1a24 6a3028 9c5230 cc7f3a eaa94c fccb68 ffe292 fff4c4'),earth=hex('150c18 28161f 43242a 633530 8a4d36 b06c40');
const digits=['757','262','717','717','551','747','747','711','757','757'],lower=['557','227','247','317','711','717','757','122','757','717'];

// Numbers are carved, three squares wide and five high.
const rowsOf=n=>{const a=digits[n],b=lower[n];return [a[0],a[1],b[0],b[1],b[2]].map(Number)};
function carved(n,X,Y){
  const text=String(n),i=floor(X/4),x=floor(X)-i*4,y=floor(Y);
  return i>=0&&i<text.length&&x<3&&y>=0&&y<5&&X>=0&&!!(rowsOf(+text[i])[y]>>(2-x)&1);
}
// The barn wall, three doorposts and a lantern on the sill. Each post is
// notched from the bottom up, and every fifth notch is long and numbered.
function door(w,h,u,{posts,lamp,floor:sill}){
  const warm=(x,y)=>exp(-(((x-lamp.x)/(250*u))**2)-(((y-lamp.y+26*u)/(150*u))**2));
  return etch(w,h,(x,y)=>{
    const flame=lantern((x-lamp.x)/u,(y-lamp.y)/u,x,y);
    if(flame>=0)return flame;
    const a=warm(x,y);
    for(const [i,p] of posts.entries()){
      const X=(x-p.x)/u,W=p.w/u;
      if(X<-3||X>=W+3||y<p.y)continue;
      if(X<0||X>=W)return ink(oak,.06+.1*a,x,y,.7);
      const Y=y/u,edge=min(X,W-X),grainy=(noise(X*1.1+i*40,Y*.07,2,4)-.5)*.24+(noise(X*.4+i*17,Y*.03,3,9)-.5)*.2,knot=hypot((X-W*(.7-.2*i))/3.2,(Y-h/u*(.2+.13*i))/6);
      let v=.2+.62*a+grainy-(edge<1.4?.3:edge<3?-.1:0)-(knot<1?.24:knot<1.5?.1:0)+(p.y>0&&y<p.y+2.4*u?.2:0);
      // How far up the post this row is, counted in notches.
      const at=(p.foot-y)/p.step,n=round(at),off=(y-(p.foot-n*p.step))/u,long=n%5===0;
      if(n>=1&&n<=p.now+1&&at<p.now+1.6){
        const from=W*.12,to=W*(long?.6:.42)+hash(n,i,3)*W*.06,next=n===p.now+1;
        if(X>from&&X<to){
          if(next){
            if(p.next==='planned'){if(off>=-1.6&&off<1.8)return gold[off<-.4?3:off<.8?2:1]}
            else if(p.next==='open'&&off>=-.9&&off<.9&&hash(floor(X*1.4),n,i)>.16&&(X-from)%7<5)return chalk[off<0?0:1];
          }else if(n>p.now-p.drilled){if(off>=-1.6&&off<1.8)return gold[off<-.7?1:off<.8?2:3]}
          else if(off>=-1.4&&off<.7)v-=.46;
          else if(off>=.7&&off<1.9)v+=.24;
        }
        const cut=min(1.5,p.step/u/5.4);
        if(long&&!next&&cut>.9&&carved(n,(X-W*.72)/cut,off/cut+2.5))v-=.42;
      }
      return ink(pine,clamp(v),x,y,.75);
    }
    const Y=(y-sill)/u;
    // The sill the bird stands on, and the dark under it.
    if(Y>=0&&Y<9)return ink(oak,clamp(.3+.8*a-(Y<1.4?-.16:Y>7?.3:0)+(noise(x/u*.14,Y,5,6)-.5)*.34),x,y,.7);
    if(Y>=9)return ink(oak,clamp(.04+.22*a+(noise(x/u*.2,y/u*.6,4,6)-.5)*.1),x,y,.7);
    const n=floor(x/u/27),q=x/u-n*27;
    return ink(oak,clamp(.05+.56*a+(q<1.2?-.2:q<2.3?.08:0)+(noise(x/u*1.6+n*50,y/u/13,2,4)-.5)*.26+(hash(n,3,5)-.5)*.12),x,y,.75);
  });
}
// Inside the starters' tent. The sheet hangs from a rope and glows where the
// lamps stand behind it; the ground catches a little of that light.
function tent(w,h,u,{sheet,floor:line,lamps}){
  const L=sheet.x/u,T=sheet.y/u,W=sheet.w/u,H=sheet.h/u,spots=lamps.length?lamps.map(x=>x/u):[L+W/2];
  const behind=(X,Y)=>{let v=0;for(const x of spots)v=max(v,exp(-(((X-x)/(W*.34/min(2,spots.length)+26))**2)-(((Y-T-H*.62)/(H*.74))**2)));return v};
  return etch(w,h,(x,y)=>{
    const X=(x+.5)/u,Y=(y+.5)/u,inX=X-L,top=T+5+2.6*sin(inX/W*PI*4)**2,ragged=(noise(X*.2,2,4,8)-.5)*3;
    for(const e of [L-3,L+W+3]){const d=X-e;if(abs(d)<3.4&&Y<T+H+3)return ink(oak,clamp(.5-abs(d+1)*.1+(noise(d*2+e,Y*.12,2,4)-.5)*.3+(e<L?0:.1)),x,y,.6)}
    if(inX>0&&inX<W&&Y>=T&&Y<T+H+ragged){
      if(Y<top){
        // Loops that hold the sheet to its rope.
        const k=((inX/W*8+.5)%1-.5)*W/8;
        if(abs(k)<1.8)return ink(cloth,.42,x,y,.5);
        if(abs(Y-T-1.4)<1)return ink(straw,.6,x,y,.5);
      }else{
        const fold=.5+.5*sin(inX*.17+2.2*noise(inX*.05,Y*.02,4,3)*PI),weave=(hash(floor(X*1.3),floor(Y*1.3),2)-.5)*.06,seam=abs((inX%(W/3))-W/6)<.7?-.12:0;
        const drop=(Y-top)/H,hem=Y>T+H-6+ragged?-.2:Y<top+4?-.18:0,edge=min(inX,W-inX);
        return ink(cloth,clamp(.2+.72*behind(X,Y)+(fold-.5)*(.12+.12*drop)+weave+seam+hem-(edge<5?.1:0)),x,y,.6);
      }
    }
    if(y>=line){
      // Trodden straw and earth, brightest under the sheet.
      const d=(Y-line/u),a=exp(-((d/16)**2))*(inX>-20&&inX<W+20?1:.25)*(.5+.5*behind(X,T+H*.62)),stalk=noise(X*.9+Y*.6,Y*2.2-X*.4,4,5);
      return stalk>.7?ink(straw,clamp(.08+.7*a+(stalk-.7)),x,y,.7):ink(earth,clamp(.2+.62*a+(noise(X*.25,Y*.9,4,7)-.5)*.3),x,y,.8);
    }
    // The tent wall behind everything, in broad dark stripes.
    const s=floor(X/30),q=X/30-s,a=exp(-((max(0,L-X,X-L-W)/60)**2));
    return ink(s&1?blue:oak,clamp(.1+.16*a+(q<.05?-.1:0)+(noise(X*.3,Y*.06,3,4)-.5)*.1-.05*Y/(h/u)),x,y,.8);
  });
}
const paints={door,tent};
C.lamplitArt={draw:([kind,...args])=>paints[kind](...args)};
})();
