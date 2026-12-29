// Concept 1. The Golden Egg is the sun. It comes up a little more with every
// step you finish, and a sunflower opens. Win it, and it clears the fields.
(() => {
'use strict';
const {C,A,L,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,ink,hex,etch,frame,relight,lit,prop,ovum,shape,beast,put,crown,road}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,exp,atan2}=Math;
const HY=250,CX=360,RX=88,RY=102;
const skies={
  new:hex('0e0b24 151033 211642 33204f 4b2a5b 6c355f 95445b c25c4c e8823f ffb347 ffdc7a'),
  mid:hex('2a2150 3f2f68 5c417c 81568a a86b8b cc8080 e8996f f9b766 ffd170 ffe694 fff4c4'),
  won:hex('2f7fa8 4797b8 6bb0c6 93c8cf b9dccf d8e9c8 f0efbd fdeeaa ffeb9c fff3bd fffbe2')
};
const soils={
  new:hex('0b0a1c 11122a 181b36 1f2741 28344a 3a4550 5d5650 94694a d08a43 ffbe58'),
  mid:hex('1b1734 25243f 2c3546 32494a 3d614c 577d4c 829a4c b5b250 e9ca5e ffe58c'),
  won:hex('1f3a3a 285044 2f6a48 3f844a 5a9e4c 80b850 aacb58 d3da68 f1e486 fff6bb')
};
const shellInk=hex('a83c1c c8541c e4731c f6942a ffb03a ffc64c ffd968 ffe98e fff5bb fffdec');
// How much of the egg stands above the fields, from 0 to 1, and a gap once won.
const lift=done=>done>4?1.1:.13+done*.19;
function sky(g,key,cy){
  const list=skies[key],k={new:.74,mid:.9,won:.86}[key];
  g.drawImage(etch(W,HY+4,(x,y)=>{
    const d=hypot(x-CX,(y-min(cy,HY-10))*1.2),h=y/HY;
    let v=(.02+.62*h*h)*k+.62*exp(-d/{new:120,mid:170,won:210}[key]);
    // Long banks of cloud. The underside catches the light and fades upward.
    const bank=Y=>noise(x*.2+40,Y*1.5,36,21)*.74+noise(x*.5,Y*2.2,13,22)*.26,c=bank(y),cut=.56;
    if(c>cut){let deep=0;while(deep<9&&bank(y+deep+1)>cut)deep++;const near=exp(-d/230);v+=(.2*(1-deep/9)**1.6-.05)*(.25+.9*near+.25*h)*min(1,(c-cut)*22+.35)}
    if(key==='new'&&hash(x,y,7)>.9988&&h<.62)return 0xffe9b8;
    return ink(list,clamp(v),x,y,.85);
  }),0,0);
}
function egg(g,cy){
  const w=RX*2+8,h=RY*2+8,ox=round(CX-w/2),oy=round(cy-h/2);
  g.save();g.beginPath();g.rect(0,0,W,HY+2);g.clip();
  g.drawImage(etch(w,h,(i,j)=>{
    const u=(i-w/2)/RX,v=(j-h/2)/RY,d=ovum(u,v);if(d>1)return -1;
    // A polished shell: bright from inside, one sharp window of sky, a warm belly.
    let k=.86-.5*d**3.4-.2*smooth(-.1,1,v)+.1*(noise(i,j,30,3)-.5);
    const s=hypot((u+.38)/.2,(v+.46)/.3);k+=.42*exp(-s*s*1.1);
    if(d>.965)k+=.3;
    if(hash(floor(i/2),floor(j/2),9)>.985&&d<.9)k-.2;
    const fleck=hash(floor(i/3),floor(j/3),5);if(fleck>.982&&d<.93)k-=.13;
    return ink(shellInk,clamp(k),i+ox,j+oy,.7);
  }),ox,oy);g.restore();
}
// Fields run in rows to the egg, so everything points at it. The higher it
// climbs, the nearer the light comes to you.
function land(g,key,done){
  const list=soils[key],reach={new:26,mid:104,won:330}[key];
  g.drawImage(etch(W,H-HY,(x,j)=>{
    const d=j+5,dx=x-CX,u=dx/d*4.6+400,plain=1-smooth(.15,.44,4.6*hypot(1/d,dx/d/d)),row=floor(u),p=u-row,side=dx<0?p:1-p;
    const far=clamp(1-j/reach),wide=exp(-abs(dx)/(110+j*1.3));
    let v=.16+.5*far*far*(.45+.55*wide)+(key==='won'?.24:key==='mid'?.12:0)*(.5+.5*wide);
    // Every ridge catches the light on the side that faces it.
    const crest=side>.62?1:side>.36?.35:0;v+=(crest-.45)*(.1+.3*far+.16*wide*(key==='new'?.25:1))*plain;
    const leaf=noise(x*(1+20/d),j*(1+46/d),5,11+row%5);v+=(leaf-.5)*.26*smooth(2,40,j)*(.4+.6*plain);
    if(j<3)v+=.18;
    return ink(list,clamp(v),x,j+HY,.8);
  }),0,HY);
}
// Hedges, a barn and a silo along the skyline. Nothing out here is tall.
function skyline(g,key){
  const dark=skies[key],far=key==='won'?[0x4d8f86,0x2f6d62]:key==='mid'?[0x7a5a80,0x3f345c]:[0x3a2450,0x1b1434];
  g.drawImage(etch(W,30,(x,y)=>{
    const a=22-6*noise(x,3,46,5)-5*noise(x,9,9,6)*(noise(x,1,60,8)>.46?1:.2),near=smooth(170,40,abs(x-CX));
    if(y<a||y>25)return -1;
    const edge=y-a<1.4;return edge&&near>.05?(key==='won'?0xfff0a8:0xffb75c):far[y-a<3+4*hash(floor(x/3),1,2)?0:1];
  }),0,HY-23);
  const tint={new:[.2,.14,.3],mid:[.42,.3,.5],won:[.84,.94,.9]}[key];
  const yard=lit(prop('homestead',240,190,w=>{C.farmArt.barn(w.at(96,150,.5,.62));C.farmArt.silo?.(w.at(150,146,0,.62));A.tree(w.at(28,152,0,1),2);A.tree(w.at(196,152,0,1.1),5)},{elevation:.1}),()=>tint);
  g.save();g.imageSmoothingEnabled=false;g.drawImage(yard,0,0,240,190,92,HY-86,132,104);
  // Home is on the left. The fair, where all this is decided, is on the right.
  const {tent}=C.trackArt,fair=lit(prop('fair',300,170,w=>{const {at}=w,flag=(x,z,h,m)=>{const s=at(x,z,0,1);s.drum(A.P.oak,0,h/2,0,h,1.2);s.box(m,8,h-5,0,15,9,1)};
    A.tree(at(276,132,0,1.1),4);tent(at(74,134,.2,.9),A.P.teal);tent(at(222,134,.3,.9),A.P.wine);tent(at(148,138,0,1.42),A.P.tile);flag(148,138,92,A.P.amber);flag(74,134,60,A.P.amber);flag(222,134,60,A.P.amber);
    for(const [x,z] of [[22,142],[108,144],[190,144],[262,142]]){const s=at(x,z,0,1);s.drum(A.P.oak,0,15,0,30,1.3)}A.bunting(at(22,142).sub(0,30,0),11,86,A.P.wine);A.bunting(at(190,144).sub(0,30,0),10,72,A.P.teal)},{elevation:.1}),()=>tint.map((v,i)=>key==='won'?v:v*[1.5,1.3,1.1][i]));
  g.drawImage(fair,0,0,300,170,466,HY-73,150,85);g.restore();
}
// ---- Sunflowers with the light behind them. One petal deep is bright, and two
// petals deep is darker, the way real ones glow.
const petal=hex('7a2a12 a8420f d0620f ec8415 fba41f ffc02f ffd650 ffe97f fff7bd'),green=hex('0c1b26 12302f 1c4a38 2f6b3c 4f8f3f 82b445 bcd658 e9f08a');
function bloom(g,x,y,r,power,seed,young=false){
  if(young){star(g,x,y,r*1.5,power)}
  const n=young?13:19,R=r*(young?.34:.42),S=ceil(r*2)+8,toward=atan2(HY-60-y,CX-x);
  g.drawImage(etch(S,S,(i,j)=>{
    const u=(i-S/2)/.93,v=j-S/2,d=hypot(u,v),a=atan2(v,u);
    const leaf=(off,len,s)=>{const q=(a/PI/2+.5)*n+off,m=floor(q),f=q-m-.5+.12*sin(m*7+s),L=r*(len-.13*hash((m+n)%n,seed,s)),t=(d-R*.8)/(L-R*.8);if(t<-.4||t>1)return 0;
      const w=.62*(1-max(0,t)**2.1)**.8;return abs(f)<w?1-abs(f)/w*.6+(abs(f)<.05?-.5:0):0};
    const front=leaf(0,1,1),back=leaf(.5,.95,2),facing=cos(a-toward);
    if(d<R){
      const q=d/R,seedAt=sin(d*1.9+a*8)*sin(d*1.9-a*13);
      let k=.1+.16*(q>.72)+.1*(q<.42)+(seedAt>.25?.13:0)+(q>.86?.2*max(0,facing):0);
      if(young)return ink(green,clamp(.2+.3*(1-q)+(seedAt>.1?.16:0)+.12*max(0,facing)),i,j,.7);
      return ink(hex('1c0c14 31131a 4d1f1c 74331d a4541f d8872b'),clamp(k*(.8+power*.6)),i,j,.7);
    }
    if(!front&&!back)return -1;
    const t=(d-R)/(r-R),one=front&&back?.46:.76;
    let k=one+.2*(max(front,back)-.6)+.1*t+.14*facing*power;
    if(d<R+2.5)k-=.22;
    return ink(petal,clamp(k*(.62+.4*power)),i,j,.6);
  }),round(x-S/2),round(y-S/2));
}
function star(g,x,y,r,power){
  const S=ceil(r*2)+6,n=9;
  g.drawImage(etch(S,S,(i,j)=>{const u=i-S/2,v=j-S/2,d=hypot(u,v),q=(atan2(v,u)/PI/2+.5)*n,m=floor(q),f=q-m-.5,t=d/(r*(.9+.1*hash(m,4,1)));
    if(t>1||abs(f)>.5*(1-t**2.4))return -1;return ink(green,clamp((.3+.34*t-(abs(f)<.05?.12:0)+(f>0?.08:0))*(.6+.6*power)),i,j,.6)}),round(x-S/2),round(y-S/2));
}
function leafAt(g,x,y,len,dir,lift,power){
  const n=ceil(len);
  for(let i=0;i<=n;i++){const t=i/n,X=x+dir*i,mid=y-lift*sin(t*PI*.62)+t*t*len*.36,w=len*.3*sin(PI*min(1,t**.72))**.8;
    for(let j=-ceil(w);j<=w;j++){const q=j/max(1,w),vein=abs(j)<1||abs((i*.7-abs(j)*1.1)%7)<.8;
      const v=.3+.34*power+(q<0?.16*power:-.08)-(vein?.14:0)-(abs(q)>.86?.12:0);g.fillStyle='#'+ink(green,clamp(v),X,mid+j,.7).toString(16).padStart(6,'0');g.fillRect(round(X),round(mid+j),1,1)}}
}
function stalk(g,x,y,foot,thick,power,lean){
  for(let Y=y;Y<H;Y++){const t=(Y-y)/(H-y),X=x+(foot-x)*t+lean*sin(t*PI),w=thick*(.8+.4*t),s=x<CX?1:-1;
    for(let i=0;i<w;i++){const f=i/w,k=s>0?f:1-f;box(g,'#'+ink(green,clamp(.12+(k>.7?.62*power:k*.34)),X+i,Y,.6).toString(16).padStart(6,'0'),X-w/2+i,Y,1,1)}}
}
// Not open yet: tight and green, or just showing colour if it is the next one.
function bud(g,x,y,r,open,power,tilt){
  const S=ceil(r*3.2),o=S/2;
  g.drawImage(etch(S,S,(i,j)=>{
    const p=i-o,q=j-o,c=cos(tilt),s=sin(tilt),u=(p*c+q*s)/r,v=(-p*s+q*c)/r;
    // Petals first, standing up out of the cup.
    if(open){for(let m=0;m<9;m++){const k=[4,3,5,2,6,1,7,0,8][8-m],a=(k-4)*.2,pu=u*cos(a)+(v-.35)*sin(a),pv=-u*sin(a)+(v-.35)*cos(a),L=1.42-.1*abs(k-4)+.08*sin(k*5),t=-pv/L;
      if(t>0&&t<1){const w=.27*sin(PI*min(1,t*.8+.12))**.8;if(abs(pu)<w)return ink(petal,clamp((.34+.5*t+.12*(1-abs(pu)/w)-(abs(pu)>w*.8?.2:0))*(.66+.4*power)),i,j,.6)}}}
    // Then pointed green sepals.
    for(let m=0;m<7;m++){const k=[3,2,4,1,5,0,6][6-m],a=(k-3)*(open?.4:.27),pu=u*cos(a)+(v-.62)*sin(a),pv=-u*sin(a)+(v-.62)*cos(a),L=(open?.94:1.36)-.07*abs(k-3),t=-pv/L;
      if(t>-.12&&t<1){const w=.36*sin(PI*min(1,max(0,t)*.72+.24))**1.1*(1-max(0,t)**3);if(abs(pu)<w)return ink(green,clamp((.26+.3*t+(pu<0?.02:.1)-(abs(pu)>w*.8?.13:0))*(.7+power*.9)),i,j,.6)}}
    return -1;
  }),round(x-o),round(y-o));
}
const beds=[{x:84,y:226,r:52,foot:70,lean:-8},{x:196,y:296,r:42,foot:180,lean:-6},{x:524,y:296,r:42,foot:540,lean:6},{x:636,y:226,r:52,foot:650,lean:8}];
function flowers(g,c,key){
  const power={new:.35,mid:.72,won:1}[key];
  for(const i of [1,2,0,3]){
    const f=beds[i],st=road.state(c,i),s=f.x<CX?1:-1,y=st==='later'?f.y+22:f.y,p=st==='now'?max(power,.6):st==='later'?power*.55:power;
    stalk(g,f.x,y+(st==='later'?f.r*.5:0),f.foot,7,p,f.lean);
    leafAt(g,f.x-s*3,y+f.r*1.72,f.r*.98,-s,9,p*.8);leafAt(g,f.x+s*3,y+f.r*1.4,f.r*.8,s,12,p);
    if(st==='done')bloom(g,f.x,y,f.r,power,i+3);else if(st==='now')bloom(g,f.x,y+4,f.r*.66,max(power,.7),i+3,true);else bud(g,f.x,y,f.r*.5,false,p,s*.2);
  }
}
// A bird between you and the egg: dark, edged in gold, with a long shadow
// that falls toward you.
function flock(g,list,key){
  const rim={new:0xffa04a,mid:0xffd27a,won:0xfff3bd}[key],tone={new:[[.2,.15,.34],[.42,.3,.5]],mid:[[.42,.32,.5],[.86,.66,.66]],won:[[.72,.62,.7],[1.12,1.02,.9]]}[key];
  for(const b of list){
    const dir=b.x<CX-8?.8:b.x>CX+8?-.8:0,s=beast(b.who,b.n,b.pose,{shade:tone[0],light:tone[1],rim:[{from:[dir,-.8],color:rim,width:b.n>150?4:3,power:.95,inner:.5},{from:[dir||.7,-.1],color:rim,width:2,power:.7,inner:.3}]});
    const long={new:1.5,mid:1.24,won:.86}[key],q=shape(s.cv,1,1),far=ceil(q.h*long);
    const cv=etch(q.w,far,(i,j)=>q.at(i,q.h-1-j/long)>.4?{new:0x070616,mid:0x17122e,won:0x173238}[key]:-1);
    const lean=(b.x-CX)*.0032;g.save();g.globalAlpha=.78;g.beginPath();g.rect(0,HY,W,H-HY);g.clip();g.setTransform(1,0,lean,1,round(b.x-s.n/2+s.x-q.pad),round(b.y-4));g.drawImage(cv,0,0);g.restore();
    b.draw=()=>put(g,s,b.x,b.y);
  }
  list.forEach(b=>b.draw());
}
function scene(key){
  const c=road.career[key],g=frame(),up=lift(c.done),cy=HY+RY-up*RY*2;
  sky(g,key,cy);
  L.glow(g,CX,min(cy,HY-4),key==='new'?170:key==='mid'?250:330,key==='won'?'#fff0b0':'#ffb14a',key==='won'?.62:.6);
  egg(g,cy);skyline(g,key);land(g,key,c.done);
  if(key!=='new'){g.save();g.beginPath();g.rect(0,0,W,HY+60);g.clip();L.rays(g,CX,cy,key==='won'?430:330,1.4,'#ffe9a0',key==='won'?.16:.13,14,.06,3);g.restore()}
  L.fog(g,W,HY+5,16,{new:'#ff9a50',mid:'#ffd08a',won:'#fff6c8'}[key],key==='new'?.34:.5);
  flock(g,{
    new:[{who:'mabel',n:128,x:338,y:346,pose:{yaw:2.72,elevation:.1,action:'idle',frame:1}},{who:'barnaby',n:134,x:398,y:352,pose:{yaw:-2.5,elevation:.1,action:'idle',frame:4}}],
    mid:[{who:'mabel',n:132,x:312,y:350,pose:{yaw:2.5,elevation:.1,action:'idle',frame:1}},{who:'barnaby',n:138,x:408,y:354,pose:{yaw:-2.4,elevation:.1,action:'idle',frame:4}},{who:'chicklet',n:92,x:360,y:362,pose:{yaw:.7,elevation:.1,action:'emote',frame:2,expression:'happy'}}],
    won:[{who:'mabel',n:124,x:272,y:350,pose:{yaw:.9,elevation:.1,action:'emote',frame:2,expression:'happy'}},{who:'barnaby',n:130,x:450,y:352,pose:{yaw:-.9,elevation:.1,action:'emote',frame:3,expression:'happy'}},{who:'honey',n:196,x:360,y:356,pose:{yaw:.3,elevation:.08,action:'emote',frame:4,expression:'happy',motion:{pitch:-.05,rise:3,feet:2,spread:1.5,bank:.04,dip:-.05,look:0,tuck:0,gape:3}}}]
  }[key],key);
  flowers(g,c,key);
  // Pollen and dust in the light.
  const r=rng(12);for(let i=0;i<{new:24,mid:80,won:130}[key];i++){const x=r()*W,y=60+r()*340,d=abs(x-CX)/W;if(r()>d)box(g,r()<.4?'#fff6cc':'#ffd06a',x,y,r()<.12?2:1,1)}
  L.vignette(g,W,H,{new:.5,mid:.4,won:.2}[key]);
  return g;
}
const words=(key)=>{const c=road.career[key];return road.title(c)+road.top(c)+beds.map((f,i)=>road.tag(road.steps[i],road.state(c,i),f.foot*2,[640,684,684,640][i])).join('')+road.goal(c,'left:50%;bottom:22px;transform:translateX(-50%)')};
Object.assign(RD.shots,{'1-new':()=>page('new'),'1-mid':()=>page('mid'),'1-won':()=>page('won')});
const page=key=>RD.page(scene(key),words(key),road.css);
})();
