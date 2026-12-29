// The trophy cabinet: the clubhouse wall, the oak case with a lamp over every
// place, and everything that can stand in it. A trophy you have not won yet is
// an outline painted on the back board, the way a farmer marks where each tool
// hangs. Made by the art workers. `u` is how many drawn pixels make one unit.
(() => {
'use strict';
const C=CTL,F=C.finaleArt,{hash,noise}=C.countyArt,{clamp,smooth}=C.barnArt,{hex,ink,etch}=F;
const {PI,abs,atan2,ceil,cos,exp,floor,hypot,max,min,round,sin,sqrt}=Math;
const gold=hex('3a140c 6b2a10 9c4a12 cf7a1a f0a52a ffc93f ffe06a fff3ae fffdf0'),silver=hex('1d2136 353d5c 57648a 8290b0 a9b8d0 cad8e6 e4eff6 f6fcff'),
  copper=hex('2c0f12 55201a 813622 ae5530 d07a45 e79c63 f6bf8c ffdfbc'),metals=[gold,silver,copper];
const oak=hex('1c0f1e 351a26 552a2c 7d4031 a75f36 cf8a42 edb75d ffdc90'),wall=hex('150b1a 220f20 36182a 4d2430 6b3536 8c4b3c b06a44'),
  back=hex('0c0f22 131935 1d2748 2d3a5a 4a5066 7a6e68 b8986a eccb8a fff0c0'),straw=hex('4a2020 7e431f b87428 e2a43a fdce5a ffe99a');
const blue=hex('141c48 1f3372 2c52a0 3f7cc8 7ab4e6 c4e4f8'),amber=hex('5a2413 9c4a12 d8851c ffb93a ffe07a fff4c4'),violet=hex('2a1748 4a2878 7442a8 a070d0 cfa8ec f0dcfc'),
  green=hex('10261e 1c4030 2e6644 4f9458 8cc070 d0e89a'),cream=hex('6a5a74 a4949c d8c8b4 f4e8cc fffaea');

// How light falls across something round and polished, from its left edge at
// -1 to its right edge at 1.
const turned=(s,k=0)=>.34+k+.5*exp(-(((s+.42)/.2)**2))+.22*exp(-(((s-.66)/.12)**2))-.3*smooth(.55,1,abs(s));
const ball=(a,b)=>{const z=sqrt(max(0,1-a*a-b*b)),d=-.5*a-.6*b+.62*z;return .1+.62*max(0,d)+.55*max(0,d)**14+.16*smooth(.75,1,hypot(a,b))*(a>0?1:0)};
// The block a trophy stands on, `half` units wide each way.
const block=(X,Y,x,y,top,half)=>abs(X)>half+(Y>95?2:0)?-1:Y>top+5&&Y<top+12&&abs(X)<half*.62?ink(gold,clamp(.62-X/half*.2),x,y,.4):ink(oak,clamp(.46-X/half*.16+(Y<top+2?.3:0)+(noise(X*.4,Y*2,6,3)-.5)*.16),x,y,.5);
const cup=(X,Y,x,y,list,size,arms,stand)=>{
  const a=X/size,b=100-(100-Y)/size;
  if(b<20)return -1;
  if(hypot(a/30,(b-26)/4.5)<1)return ink(list,clamp(.3+.3*(b-26)/4.5+a*.004),x,y,.4);
  const deep=(b-26)/44,r=b<30?32:b<70?30*max(.17,sqrt(max(0,1-deep**2.6))):b<78?5+3.6*exp(-(((b-74)/2)**2)):6+13*((b-78)/6)**1.5;
  if(b<84&&abs(a)<=r){
    const mark=b>34&&b<60&&hypot(a/7.5,(b-46)/(b<46?11:9))<1;
    return ink(list,clamp(turned(a/r,b<30?.2:mark?.18:-.06*deep)),x,y,.5);
  }
  if(arms&&b<62){const d=hypot(abs(a)-31,(b-41)*.86);if(abs(d-11.5)<3.4&&abs(a)>24)return ink(list,clamp(.5-(d-11.5)*.13-a*.004),x,y,.5)}
  return b>=84?stand(X,Y,x,y,84,22):-1;
};
const things={
  title:(X,Y,x,y)=>cup(X,Y,x,y,gold,1,true,block),
  first:(X,Y,x,y)=>cup(X,Y,x,y,copper,.82,false,block),
  // The one everybody is here for.
  egg(X,Y,x,y){
    const b=(Y-41)/(Y<41?37:33);
    if(hypot(X/28,b)<1)return ink(gold,clamp(ball(X/28,b)+.16),x,y,.6);
    if(Y>70&&Y<82&&abs(X)<11+(Y-70)*.7)return ink(gold,clamp(turned(X/(11+(Y-70)*.7),Y<73?.2:0)),x,y,.5);
    return Y>=82?block(X,Y,x,y,82,27):-1;
  },
  // Somebody else's champion, hatched in your barn.
  raised(X,Y,x,y){
    const b=(Y-46)/(Y<46?28:24),d=hypot(X/20,b);
    if(Y<66-abs(X)*.12&&d<1)return hash(floor(X/3),floor(Y/3),9)>.9&&d<.86?0x9a7a6a:ink(cream,clamp(ball(X/20,b)+.3),x,y,.5);
    const n=hypot(X/31,(Y-72)/13);
    if(n<1+(hash(round(X*.8),round(Y*.5),4)-.5)*.2)return ink(straw,clamp(.62-(Y-66)*.026-X*.004+(noise(X*1.2+Y,Y*2.4-X*.6,4,8)-.5)*.9),x,y,.5);
    return Y>=82?block(X,Y,x,y,84,22):-1;
  },
  harvest(X,Y,x,y){
    let best=-1,top=9;
    for(let i=0;i<11;i++){
      const a=(i-5)*.135,k=(62-Y)/cos(a),q=X-(62-Y)*Math.tan(a),end=54-abs(i-5)*2.2+(i%2)*3;
      if(Y<62&&k<end){
        const on=k-end+26,wide=on>0?4.6*sin(clamp(on/26)*PI*.92+.2)+.6:1.1;
        if(abs(q)<wide&&abs(q)/wide<top){top=abs(q)/wide;best=clamp(.74-abs(q)/wide*.3-q*.03+(on>0?(floor(on/4+(q>0?.5:0))%2?.14:-.16):-.12)-abs(i-5)*.02)}
      }
    }
    if(best>=0)return ink(gold,best,x,y,.4);
    if(Y>=58&&Y<66&&abs(X)<8+abs(Y-62)*.5)return ink(copper,clamp(turned(X/10,.1)),x,y,.5);
    if(Y>=64&&Y<86&&abs(X)<7+(Y-64)*.6)return ink(gold,clamp(.5-X*.012+(floor((X+40)/(1+(Y-60)*.09))%2?.14:-.12)),x,y,.4);
    return Y>=84?block(X,Y,x,y,84,22):-1;
  },
  shield(X,Y,x,y){
    const half=Y<12?-1:Y<44?30+1.6*cos(Y*.1):30*sqrt(max(0,1-((Y-44)/44)**2)),e=min(half-abs(X),Y-12-(abs(X)<4?0:1.5));
    if(e<0||half<0)return Y>=84?block(X,Y,x,y,84,22):-1;
    if(e<4.5)return ink(silver,clamp(.56-X*.007-(Y-44)*.004+(e<1.4?-.24:e>3.4?.16:0)),x,y,.4);
    for(const s of [-1,1]){const p=(X*s+(Y-44))*.707,q=(-X*s+(Y-44))*.707;if(abs(q)<3.4&&abs(p)<24)return ink(gold,clamp(turned(q/3.4,abs(p)>19?.2:.08)),x,y,.4)}
    return ink(X*(Y-44)>0?blue:violet,clamp(.52-X*.008-(Y-44)*.006),x,y,.5);
  },
  rosette(X,Y,x,y){
    const d=hypot(X,Y-38),t=atan2(Y-38,X),pleat=abs(((t/PI*13+40)%1)-.5)*2,lit=.5-.22*(cos(t)*.6+sin(t)*.7);
    if(d<9)return ink(gold,clamp(ball(X/9,(Y-38)/9)+.2),x,y,.4);
    if(d<33+2.4*pleat){
      const list=d<17?violet:d<25.5?amber:blue,edge=d<17?17-d:d<25.5?25.5-d:9;
      return ink(list,clamp(lit+(pleat-.5)*.44-(edge<1.4?.24:0)),x,y,.4);
    }
    const s=X<0?-1:1,m=X-s*(6+(Y-60)*.16),end=97-(7-abs(m))*.9;
    return Y>60&&Y<end&&abs(m)<7?ink(s<0?blue:violet,clamp(.56-m*.03-(Y-60)*.004-(abs(m)>5.4?.2:0)),x,y,.4):-1;
  },
  // Feathers from the Legends Circuit, one more for every seven you have won.
  feathers(X,Y,x,y,count=6){
    let best=-1;
    for(let i=0;i<count;i++){
      const at=[0,-1,1,-2,2,3][i],a=at*.24,dx=X,dy=62-Y,p=dx*sin(a)+dy*cos(a),q=dx*cos(a)-dy*sin(a)-at*p*p*.0012,t=p/(56-abs(at)*4);
      if(t<.12||t>1)continue;
      const wide=8.4*sin(PI*((t-.12)/.88)**.62)**.8;
      if(abs(q)<wide)best=ink([blue,copper,green,violet,amber,silver][i],clamp(abs(q)<.8?.95:.52-q*.03+((floor(p*.55+abs(q)*.7))%2?.12:-.1)),x,y,.4);
    }
    const half=Y>54&&Y<58?17:Y>=58&&Y<63?14:Y>=63&&Y<98?21-3*smooth(92,98,Y):0;
    if(abs(X)<half){
      const s=X/half,shine=exp(-(((s+.55)/.1)**2)),rim=abs(s)>.86||Y>95||Y<56;
      if(rim||shine>.45)return ink(silver,clamp((rim?.62:.18)+shine*.6),x,y,.4);
      if(best<0)return abs(((X+Y*.18*(X<0?1:-1))/5+40)%1-.5)<.1&&Y<90?0x9a8a72:Y>80?0x2c4c6c:0x223a58;
    }
    return best;
  }
};
const shells=[['ff6a3a','ffd05a'],['f79ac0','fff0f4'],['a8dcf4','ffffff'],['5a62b8','ffe45a'],['ff9428','ff4a2a'],['d8dcf0','8f98c8'],['c88a3c','5a3a28'],['3aa8b8','c8f4ec'],['c8a4f0','ffffff'],['8a1f3c','2a1428'],
  ['d8543c','fff4e0'],['34407c','ffe89a'],['8a5a34','ffc84a'],['6a48a8','ffb84a'],['3a2048','ff8a34']].map(p=>p.map(c=>parseInt(c,16)));
// A rack with a cup for every special type. The ones you have hatched are in it.
function rack(n,found){
  const k=n/100,w=round(n*1.7);
  return etch(w,n,(x,y)=>{
    const X=x/k-85,Y=y/k;
    for(let row=2;row>=0;row--){
      const top=31+row*21,at=(X+75)/30,i=floor(at),cx=(at-i-.5)*30,id=row*5+i;
      if(at>=0&&at<5){
        const b=(Y-top-8)/(Y<top+8?15:12),on=found.includes(id+1);
        if(on&&hypot(cx/10.5,b)<1&&Y<top+15){
          const [main,mark]=shells[id],spot=hash(floor((cx+20)/4)+id*9,floor(Y/4),5)>.72,v=clamp(.2+ball(cx/10.5,b)),c=spot?mark:main;
          return tone(c,v,x,y);
        }
        if(!on&&hypot(cx/11,(Y-top-15)/4)<1)return ink(oak,.12+(Y-top-13)*.03,x,y,.4);
      }
      if(Y>=top+13&&Y<top+23&&abs(X)<80)return ink(oak,clamp(.56-X*.0012+(Y<top+16?.2:0)-(Y>top+20?.3:0)+(noise(X*.3,Y*2+row*30,7,4)-.5)*.2),x,y,.5);
    }
    return Y>=95&&Y<100&&abs(X)<84?ink(oak,.3,x,y,.5):-1;
  });
}
function tone(c,v,x,y){
  const l=[.42,.62,.82,1,1.16,1.5][clamp(floor(v*6+(hash(x,y,2)-.5)*.5),0,5)],p=s=>min(255,round((c>>s&255)*l+(l>1.2?40:0)));
  return p(16)<<16|p(8)<<8|p(0);
}
// Medals hang from a hook. Each has its own event struck into it.
const struck={
  worms:(a,b)=>abs(b-.3*sin(a*6.4))<.17&&abs(a)<.62,
  flight:(a,b)=>{const p=(a-b)*.707,q=(a+b)*.707;return abs(p)<.66&&abs(q)<.26*sin((p+.66)/1.32*PI)**.7&&abs(q)>.035},
  obstacles:(a,b)=>abs(a)<.56&&(abs(b+.22)<.09||abs(b-.08)<.09)||abs(abs(a)-.44)<.08&&b>-.42&&b<.5,
  relayRace:(a,b)=>{const p=(a+b)*.707,q=(a-b)*.707;return abs(q)<.15&&abs(p)<.62&&abs(abs(p)-.36)>.05},
  tug:(a,b)=>abs(b)<.13&&abs(a)<.68&&(floor((a+b)*9+40)%3>0)||hypot(a,b*.8)<.24
};
const bands={worms:amber,flight:blue,obstacles:green,relayRace:violet,tug:copper};
function medal(X,Y,x,y,key,metal){
  const a=X/25,b=(Y-70)/25,d=hypot(a,b),list=metals[metal];
  if(d<1){
    if(d>.84)return ink(list,clamp(.6-.36*(a*.62+b*.72)/d),x,y,.4);
    if(d>.76)return ink(list,.2,x,y,.4);
    const on=struck[key](a/.76,b/.76),lit=struck[key](a/.76-.09,b/.76-.09);
    return ink(list,clamp(on?.9-.15*(a+b):lit?.22:.52-.2*(a+b)),x,y,.4);
  }
  if(hypot(X,(Y-43)*1)<4.6)return hypot(X,Y-43)<2.2?-1:ink(list,.7,x,y,.4);
  const half=4+(43-Y)*.32,s=X<0?-1:1;
  if(Y>6&&Y<43&&abs(X)<half+7&&abs(X)>half-6)return ink(abs(abs(X)-half-.5)<2?cream:bands[key],clamp(.58-X*.014-(Y<10?.2:0)-(s>0?.1:0)),x,y,.4);
  return abs(X)<14&&Y>1&&Y<=7?ink(gold,clamp(.7-(Y-1)*.09),x,y,.4):-1;
}
// ---- What stands in one place, or the outline that is waiting for it.
function trophy(kind,n,won,extra){
  const k=n/100,wide=kind==='rack'?round(n*1.7):n;
  const full=kind==='rack'?rack(n,won?extra:[]):etch(n,n,(x,y)=>{
    const X=(x+.5)/k-50,Y=(y+.5)/k;
    return kind==='medal'?medal(X,Y,x,y,extra[0],extra[1]||0):things[kind](X,Y,x,y,won&&extra||undefined);
  });
  if(won||kind==='rack')return full;
  const g=full.getContext('2d'),px=g?.getImageData(0,0,wide,n).data,on=(x,y)=>x>=0&&y>=0&&x<wide&&y<n&&px[(y*wide+x)*4+3]>0,t=max(1,round(1.7*k));
  return etch(wide,n,(x,y)=>{
    if(!px||!on(x,y))return -1;
    const edge=!on(x-t,y)||!on(x+t,y)||!on(x,y-t)||!on(x,y+t);
    // Old paint, worn through in places.
    return edge?noise(x/k*.5,y/k*.5,4,6)>.3?0xd9c79a:0x8a8674:(x+y)%2?0x10162e:-1;
  });
}

// ---- The wall, the floor and the case. `rows` are the shelves: where the space
// starts, where its front board starts and ends, and what stands on it.
function room(w,h,u,box,rows){
  const {x:bx,y:by,w:bw,h:bh}=box,post=round(13*u),head=round(30*u),floorAt=min(h,by+bh),mid=bx+bw/2;
  return etch(w,h,(x,y)=>{
    const X=x-bx,Y=y-by,inside=X>=0&&X<bw&&Y>=0&&Y<bh;
    // A carved crest: an egg between two sprays of wheat.
    const cx=(x-mid)/u,cy=(y-by)/u;
    if(cy<4&&cy>-34){
      if(hypot(cx/11,(cy+12)/(cy<-12?16:13))<1)return ink(gold,clamp(ball(cx/11,(cy+12)/14)+.05),x,y,.6);
      const s=abs(cx),leaf=(s-12)/44;
      if(leaf>0&&leaf<1){const c=-5-13*sin(leaf*PI*.8),q=(cy-c)*(1+leaf);if(abs(q)<5.4*(1-leaf*.6)&&(abs(q)<1.2||(floor((s+abs(q)*1.1)/3.2))%2))return ink(oak,clamp(.74-q*.05-leaf*.24),x,y,.5)}
    }
    if(!inside){
      const lamp=exp(-hypot(max(0,bx-x,x-bx-bw),max(0,by-y)*1.4)/(120*u));
      if(y>=floorAt)return ink(oak,clamp(.16+.3*lamp*exp(-(y-floorAt)/(50*u))+(((x-mid)/(1+(y-floorAt)/(60*u))/(34*u)+99)%1<.04?-.14:0)),x,y,.7);
      const p=(x/(26*u))%1,rail=(y-h*.62)/u;
      if(rail>0&&rail<9)return ink(wall,clamp(.36+.5*lamp+(rail<2?.2:rail>7?-.2:0)),x,y,.7);
      return ink(wall,clamp(.1+.5*lamp-(rail>0?.06:0)+(p<.05?-.14:p<.1?.07:0)+(noise(x/u*.5,y/u*.06,5,floor(x/(26*u)))-.5)*.18),x,y,.8);
    }
    if(Y<head){
      const v=Y/u;
      if(v<6)return ink(oak,clamp(.74-v*.05),x,y,.6);
      if(v<11)return ink(oak,(floor(X/(7*u))%2)?.62:.2,x,y,.5);
      return ink(oak,clamp(.5-(v-11)*.012+(noise(X/u*.12,v*.8,7,2)-.5)*.3-(v>27?.24:0)+.12*exp(-(((x-mid)/(bw*.3))**2))),x,y,.7);
    }
    if(X<post||X>=bw-post){
      const p=min(X,bw-1-X)/post,groove=abs(((p*3)%1)-.5)<.16&&p>.16&&p<.86;
      return ink(oak,clamp((X<post?.56:.46)-(groove?.24:0)-(p>.9?.2:0)+(noise(X/u,Y/u*.12,5,1)-.5)*.2-.1*Y/bh),x,y,.6);
    }
    for(const r of rows){
      if(y<r.top||y>=r.end)continue;
      if(y>=r.board){
        const v=(y-r.board)/(r.end-r.board);
        return ink(oak,clamp(.5+(v<.07?.34:0)-(v>.93?.3:0)-v*.12+(noise(X/u*.14,v*9+r.top,7,5)-.5)*.26),x,y,.65);
      }
      // One lamp over each place, and its light running down the boards.
      const d=(y-r.top)/u,H=(r.board-r.top)/u;
      let lit=0;
      for(const at of r.lamps)lit+=exp(-(((x-at)/u/(13+d*.4))**2))*(.3+.7*exp(-d/(H*.55)));
      const plank=(X/(17*u))%1,side=min(X-post,bw-post-X)/u;
      if(d<3)return ink(oak,.12,x,y,.4);
      return ink(back,clamp(.12+.62*min(1.1,lit)-(plank<.06?.09:0)-.12*exp(-side/9)-.08*smooth(H*.8,H,d)+(noise(X/u*.5,d*.07,5,floor(X/(17*u))+40)-.5)*.1),x,y,.85);
    }
    return ink(oak,Y<bh/2?.16:clamp(.34-(Y-bh+16*u)/u*.012),x,y,.6);
  });
}
const bulb=u=>etch(max(3,round(12*u)),max(2,round(6*u)),(x,y)=>{const a=(x+.5)/u-6,b=y/u;return abs(a)>6-b*.3?-1:b<2.4?0xcf7a1a:b<4?0xffd566:0xfffbe0});
const paints={room,trophy,bulb};
C.cabinetArt={shells,tone,draw:([kind,...args])=>paints[kind](...args)};
})();
