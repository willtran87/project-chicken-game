// Concept 2. The reigning champion is asleep on the Golden Egg, at the top of
// the henhouse ladder. Every step you climb worries her a little more, and the
// more she fidgets, the more of the egg you see.
(() => {
'use strict';
const {C,A,L,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,ink,hex,etch,frame,relight,ovum,shape,straw,beast,put,road}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,exp,atan2}=Math;
const css6=n=>'#'+n.toString(16).padStart(6,'0');
const wood=hex('0c0916 170f22 291729 43212e 652f2f 8c452d b7652f dc9040 f6bf5c ffe59a'),cool=hex('0a0a1a 12122a 1b1d3c 262b50 343d66 47547c 60719a 86a0be b4cfdc e4f3f0');
const gold=hex('8a2f16 b94c18 dd7320 f39a2b ffb93d ffd052 ffe272 fff0a0 fffad6');
const SHELF=214,EX=536,A0={x:34,y:402},A1={x:392,y:222};
const at=t=>({x:mix(A0.x,A1.x,t),y:mix(A0.y,A1.y,t)}),rungs=[.14,.37,.6,.83];
// What each moment needs: how far she is off the egg, and how much light gets out.
const moods={
  new:{lift:0,egg:.34,moon:1,warm:0},
  mid:{lift:57,egg:.92,moon:0,warm:.5},
  won:{lift:0,egg:.98,moon:0,warm:1}
};
const lamp=(m,x,y)=>m.egg*exp(-hypot((x-EX)/1.25,y-SHELF+18)/({.34:70,.92:150,.98:235}[m.egg]));
function room(m,shade){
  const g=frame();
  g.drawImage(etch(W,H,(x,y)=>{
    const floorY=398+4*sin(x/70),bw=31,b=floor((x+4)/bw),e=(x+4)%bw;
    let l=lamp(m,x,y);if(shade&&y<SHELF)l*=1-.72*shade(x,y);
    let mo=0;
    if(m.moon){const u=x-92-(y-90)*.62,v=y;mo=v>86?m.moon*smooth(56,40,abs(u-30))*exp(-(v-86)/330)*.42:0;mo+=m.moon*.1}
    let k;
    if(y>floorY){
      const d=(y-floorY)/(H-floorY),s=noise(x*.8,y*2.6,6,31);
      k=.13+.12*d+(s-.5)*.22+l*.85+(hash(floor(x/3),floor(y/2),4)>.9?.12:0);
    }else{
      // Upright boards, each a little different, with gaps, knots and nails.
      const gapped=e<1.4,edge=e<3||e>bw-2;
      k=.12+.05*hash(b,1,3)+l*.92+(noise(x*2.4,y*.22,7,b+3)-.5)*(.1+l*.34);
      const kx=(b+.3+.4*hash(b,7,1))*bw,ky=60+hash(b,3,9)*300,kd=hypot((x-kx)/3.2,(y-ky)/6.5);if(kd<1)k-=.12*(1-kd*.6);
      if(gapped)k=.03+l*.18;else if(edge)k-=.06;
      if(e>5&&e<8&&(y%132>60&&y%132<62))k+=.18*l+.03;
      if(y>floorY-5)k-=.12;
    }
    k+=m.warm*.05;
    return mo/(mo+l+.001)>.3+.4*RD.grain(x*3+1,y*2)?ink(cool,clamp(k*.9+mo),x,y,.8):ink(wood,clamp(k),x,y,.85);
  }),0,0);
  // Beams across the top, and one post for the shelf.
  for(const [y,h] of [[40,13]])g.drawImage(etch(W,h+3,(x,j)=>{const l=lamp(m,x,y+j);return ink(m.moon>.8&&l<.08?cool:wood,clamp(j>h?.02:.13+l*.7+(j<2?.12:0)+(j>h-3?.18*l+.02:0)+(noise(x*.3,j*3,8,2)-.5)*.12),x,j,.7)}),0,y);
  return g;
}
function pane(g,m){
  const x0=54,y0=58,w=78,h=60,night=hex('16204a 24346a 3a5490 6a8bbd a9cbe0'),dawn=hex('4d3a78 8a5a90 d0808a f5ac7c ffd890'),noon=hex('5fb0d0 87c8d8 b2dedc dff0d4 fff6c8'),list=m.warm>.8?noon:m.warm?dawn:night;
  box(g,'#120b18',x0-7,y0-7,w+14,h+14);box(g,css6(wood[m.warm>.8?6:4]),x0-6,y0-6,w+12,h+12);
  g.drawImage(etch(w,h,(x,y)=>{const mo=hypot(x-56,y-20);if(m.moon>.8&&mo<11)return mo<9.5?0xfff4cf:0xd8dfe0;const hill=h-11-(x>14&&x<34?5*sin((x-14)/20*PI):0)-(hash(floor(x/3),2,2)>.6?1:0);
    if(y>hill)return m.warm>.8?0x4f9c55:m.warm?0x3a3458:0x101a38;return ink(list,clamp(y/h*.9+(m.moon>.8?.42*exp(-mo/20):0)),x,y,.8)}),x0,y0);
  box(g,css6(wood[m.warm>.8?5:3]),x0+w/2-2,y0,4,h);box(g,css6(wood[m.warm>.8?5:3]),x0,y0+h/2-2,w,4);
}
// Twelve nest boxes. A badge you have earned is an egg in the straw.
const boxes={x:410,y:236,w:50,h:61};
function nests(g,m,n){
  for(let i=0;i<12;i++){
    const x=boxes.x+i%6*boxes.w,y=boxes.y+floor(i/6)*boxes.h,got=i<n,l=got?.62:.08+lamp(m,x+25,y+20)*.5;
    g.drawImage(etch(boxes.w,boxes.h,(u,v)=>{
      const rim=u<4||u>boxes.w-4||v<4||v>boxes.h-15;
      if(rim){const lip=v>boxes.h-15;return ink(wood,clamp(.2+lamp(m,x+u,y+v-30)*.62+(lip?.09:0)+(v===boxes.h-14||u===3?.12:0)-(v>boxes.h-3?.14:0)+(got&&lip?.12:0)+m.warm*.05+(noise((x+u)*.5,(y+v)*3,7,i)-.5)*.12),x+u,y+v,.7)}
      const d=hypot((u-boxes.w/2)/1.2,v-boxes.h+22),arch=v<15-9*sin(PI*(u-4)/(boxes.w-8));if(arch)return ink(wood,clamp(.16+lamp(m,x+u,y+v-20)*.5),x+u,y+v,.6);
      return ink(wood,clamp((got?.62*exp(-d/22)+.1:.05)+.02*(v/boxes.h)),x+u,y+v,.8);
    }),x,y);
    g.save();g.beginPath();g.rect(x+4,y+4,boxes.w-8,boxes.h-19);g.clip();
    straw(g,x+25,y+43,20,9,got?46:26,i+7,()=>l*(got?.95:.8),11);
    if(got){const tones=[hex('6d3a30 a5664a d89a6c f2c794 ffe7bf fff8e4'),hex('6b5560 a28c8a d2c0ae efe3cb fff7e2 ffffff'),hex('5a2a22 8a4630 b96a40 dc935a f6bd80 ffe3b2')][i%3];
      g.drawImage(etch(26,30,(u,v)=>{const p=(u-13)/10.5,q=(v-15)/13,d=ovum(p,q);return d>1?-1:ink(tones,clamp(.86-.5*d*d-.3*p*.6-.22*q+.3*exp(-((p+.35)**2+(q+.4)**2)*9)),u,v,.6)}),x+12,y+16);
      straw(g,x+25,y+47,20,5,20,i+27,()=>l,9)}
    g.restore();
  }
  box(g,'#0a0712',boxes.x-3,boxes.y+boxes.h*2,boxes.w*6+6,3);
}
function shelf(g,m){
  g.drawImage(etch(W-A1.x+18,22,(x,j)=>{const X=x+A1.x-18,l=lamp(m,X,SHELF);return ink(wood,clamp(j<9?.26+l*.8+(noise(X*.4,j*3,6,4)-.5)*.16:j<18?.12+l*.34:.02),X,j,.7)}),A1.x-18,SHELF);
}
// The ladder: a plank with four cleats nailed across it.
function ladder(g,m,c){
  const dx=A1.x-A0.x,dy=A1.y-A0.y,len=hypot(dx,dy),ux=dx/len,uy=dy/len,wide=30,pad=50,w=dx+pad*2,h=-dy+pad*2,ox=A0.x-pad,oy=A1.y-pad;
  g.drawImage(etch(ceil(w),ceil(h),(i,j)=>{
    const x=i+ox-A0.x,y=j+oy-A0.y,s=x*ux+y*uy,t=-x*uy+y*ux;if(s<-34||s>len+4)return -1;
    const X=i+ox,Y=j+oy,l=lamp(m,X,Y)*1.1+(m.moon>.8?.05:.1+m.warm*.16),grainy=(noise(s*.35,t*2.6,7,8)-.5)*.14;
    for(let r=0;r<4;r++){const d=s-rungs[r]*len;if(d>-4&&d<5&&t>-wide/2-4&&t<wide/2+6){
      const st=road.state(c,r),k=(d>1?.62:.4)+l*.5+(t>wide/2+2?-.26:0);if(st==='done'||st==='now')return ink(gold,clamp(k*(st==='now'?1.05:.82)),X,Y,.6);return ink(wood,clamp(k*.62),X,Y,.6)}
      if(d<=-4&&d>-9&&t>-wide/2&&t<wide/2)return ink(wood,clamp(.06+l*.2),X,Y,.6)}
    if(abs(t)<=wide/2)return ink(wood,clamp(.3+l*.62+grainy-(abs(t)<.7?.14:0)+(t<-wide/2+2?.14:0)),X,Y,.7);
    if(t>0&&t<wide/2+8)return ink(wood,clamp(.08+l*.16),X,Y,.6);
    return -1;
  }),round(ox),round(oy));
}
function prize(g,cx,cy,rx,ry,k=1){
  g.drawImage(etch(rx*2+4,ry*2+4,(i,j)=>{const u=(i-rx-2)/rx,v=(j-ry-2)/ry,d=ovum(u,v);if(d>1)return -1;
    const s=exp(-(((u+.36)/.2)**2+((v+.42)/.27)**2));return ink(gold,clamp((.88-.52*d**3+.5*s-.14*smooth(0,1,v)+(d>.94?.2:0)-(hash(floor(i/2),floor(j/2),6)>.975?.12:0))*k),i,j,.6)}),round(cx-rx-2),round(cy-ry-2));
}
function tiara(g,x,y,k=1){
  const w=ceil(34*k),h=ceil(25*k);
  g.drawImage(etch(w,h,(i,j)=>{const u=i/w,v=j/h,p=u*4,q=p-floor(p),up=abs(q-.5)*2,peak=[.3,.02,.02,.3][floor(p)]||0,top=mix(.66,peak,1-up);
    const bow=.08*sin(PI*u);if(v+0<top-bow||v>.94+bow*.6-.06)return -1;const band=v>.72;
    if(band&&v>.78&&v<.88&&floor(u*9)%2)return floor(u*9)%4===1?0xe0453c:0x1c9db8;
    return ink(gold,clamp(.34+.5*(1-abs(u-.36)*1.5)+(band?.1:0)-(v<top-bow+.07?-.25:0)-(v>.88?.25:0)),i,j,.5)}),round(x-w/2),round(y-h));
}
const crownAt=(b,x,y)=>{const q=b.cv.getContext('2d').getImageData(0,0,b.cv.width,b.cv.height).data,w=b.cv.width;for(let j=0;j<b.cv.height;j++){let a=-1,e=-1;for(let i=0;i<w;i++)if(q[(j*w+i)*4+3]>120){if(a<0)a=i;e=i}if(e-a>b.n*.09)return {x:x-b.n/2+b.x+(a+e)/2,y:y-b.n*b.pivot+b.y+j}}};
function scene(key){
  const c=road.career[key],m=moods[key],under=key==='won'?[]:[{from:[0,1],color:0xffb53c,width:key==='mid'?9:5,power:.95,inner:.55}];
  const queen=beast('queen',{new:278,mid:232,won:214}[key],{
    new:{yaw:-.62,elevation:.03,action:'idle',frame:2,expression:'asleep',motion:{pitch:.05,rise:-16,feet:0,spread:.12,bank:.03,dip:.2,look:0,tuck:9,gape:0}},
    mid:{yaw:-1.02,elevation:.03,action:'idle',frame:0,expression:'focused',motion:{pitch:.2,rise:-4,feet:0,spread:.7,bank:0,dip:.16,look:0,tuck:9,gape:0}},
    won:{yaw:-1.1,elevation:.06,action:'emote',frame:3,expression:'surprised',motion:{pitch:-.14,rise:10,feet:9,spread:2.1,bank:.12,dip:-.1,look:0,tuck:2,gape:9}}
  }[key],{
    new:{shade:[.34,.3,.56],light:[.62,.6,.86],fade:(u,v)=>.75+.5*smooth(.45,1,v),rim:[...under,{from:[-.8,-.6],color:0x9fc4e6,width:2,power:.6,inner:.3}]},
    mid:{shade:[.72,.4,.42],light:[1.08,.82,.74],fade:(u,v)=>.72+.5*smooth(.25,1,v),rim:[...under,{from:[-.9,.3],color:0xffc65a,width:3,power:.7,inner:.4}]},
    won:{shade:[.86,.58,.5],light:[1.2,1.04,.86],rim:[{from:[-.9,.1],color:0xffe08a,width:4,power:.9,inner:.4}]}
  }[key]);
  const qx=key==='won'?652:EX+4,qy=key==='won'?SHELF-26:SHELF+10-m.lift,q=shape(queen.cv,1,2),grow=key==='won'?1.3:1.62;
  // She is lit from below, so her shadow climbs the wall behind her.
  const dark=(x,y)=>{const X=(x-EX+(key==='won'?16:44))/grow+EX,Y=(y-SHELF)/grow+SHELF;return q.at(X-(qx-queen.n/2+queen.x)+q.pad,Y-(qy-queen.n*queen.pivot+queen.y)+q.pad)};
  const g=room(m,key==='new'?null:dark);pane(g,m);
  if(m.moon>.8)L.shaft(g,96,92,214,420,30,'#8fb8e8',.12);
  nests(g,m,c.badges);shelf(g,m);
  L.glow(g,EX,SHELF-22,{new:66,mid:150,won:240}[key],'#ffb040',{new:.5,mid:.5,won:.42}[key]);
  // The nest, the egg and the one who won't get up.
  const heap=(n,tall,y,s)=>straw(g,EX,y,key==='won'?86:88,tall,n,s,(x,Y)=>clamp({new:.24,mid:.42,won:.62}[key]+m.egg*.5*exp(-abs(x-EX)/46)),24);
  heap(190,22,SHELF-8,3);
  if(key==='new'){g.save();g.beginPath();g.rect(0,0,W,SHELF-6);g.clip();put(g,queen,qx,qy);g.restore();heap(250,24,SHELF-11,8);
    // One gleam is all she lets out.
    L.glow(g,EX-26,SHELF-16,40,'#ffc040',.85);g.save();g.beginPath();g.rect(0,0,W,SHELF-8);g.clip();prize(g,EX-22,SHELF+14,30,36,1.05);g.restore();heap(90,12,SHELF-5,18)}
  if(key==='mid'){prize(g,EX,SHELF-46,43,51);put(g,queen,qx,qy);heap(230,17,SHELF-6,8)}
  if(key==='won'){L.rays(g,EX,SHELF-58,260,1.2,'#ffe08a',.2,14,.07,5);prize(g,EX,SHELF-54,50,60);heap(230,17,SHELF-6,8);put(g,queen,qx,qy);
    const r=rng(4);for(let i=0;i<9;i++)L.feather(g,qx-60+r()*110,qy-150+r()*150,.7+r()*.4,r()*6,'#fff6e2','#c99a86')}
  if(key!=='won'){const p=crownAt(queen,qx,qy);tiara(g,p.x+(key==='mid'?-2:0),p.y+7,key==='mid'?1.1:1.25)}
  ladder(g,m,c);
  // You, on the step you have reached.
  const tone={new:{shade:[.36,.3,.52],light:[.74,.66,.82],rim:[{from:[.8,-.5],color:0xffb04a,width:3,power:.8,inner:.4},{from:[-.7,-.7],color:0x9fc4e6,width:2,power:.6,inner:.3}]},
    mid:{shade:[.62,.38,.42],light:[1.06,.86,.74],rim:[{from:[.8,-.5],color:0xffcc62,width:4,power:.95,inner:.5}]},won:{shade:[.84,.6,.5],light:[1.16,1.04,.88],rim:[{from:[.8,-.4],color:0xffe79a,width:4,power:.9,inner:.45}]}}[key];
  const foot=(x,y,r,a=.55)=>{g.globalAlpha=a;oval(g,'#0a0612',x,y,r,r*.24);g.globalAlpha=1};
  const mate=(who,n,x,y,pose)=>{foot(x-4,y,n*.24);put(g,beast(who,n,{elevation:.1,...pose},tone),x,y)};
  const step=i=>{const p=at(rungs[i]);return [p.x+4,p.y-1]};
  if(key==='new'){mate('mabel',134,...step(0),{yaw:1.15,frame:1,motion:{pitch:-.16,rise:0,feet:0,spread:.14,bank:0,dip:-.24,look:0,tuck:0,gape:0}});mate('barnaby',124,318,438,{yaw:1,frame:4})}
  if(key==='mid'){mate('mabel',134,...step(2),{yaw:1.2,action:'walk',frame:2,expression:'focused'});mate('barnaby',124,320,438,{yaw:1.15,frame:4});mate('chicklet',88,252,440,{yaw:1.1,action:'emote',frame:2,expression:'happy'})}
  if(key==='won'){const h=beast('honey',214,{yaw:.5,elevation:.06,action:'emote',frame:4,expression:'happy',motion:{pitch:-.08,rise:3,feet:2,spread:1.7,bank:.05,dip:-.06,look:0,tuck:0,gape:4}},tone);foot(436,SHELF+3,44,.5);put(g,h,438,SHELF+4);const p=crownAt(h,438,SHELF+4);tiara(g,p.x,p.y+10,1);
    mate('mabel',128,...step(2),{yaw:1.1,action:'emote',frame:2,expression:'happy'});mate('barnaby',130,...step(0),{yaw:1.15,action:'emote',frame:3,expression:'happy'})}
  // Dust in whatever light there is.
  const r=rng(9);for(let i=0;i<150;i++){const x=r()*W,y=r()*400,l=lamp(m,x,y);if(r()<l*1.1)box(g,r()<.4?'#fff2b8':'#ffc85a',x,y,1,1)}
  L.vignette(g,W,H,{new:.5,mid:.42,won:.26}[key]);
  return g;
}
const words=key=>{const c=road.career[key];return road.title(c)+road.top(c)+rungs.map((t,i)=>{const p=at(t);return road.tag(road.steps[i],road.state(c,i),(p.x+18)*2,(p.y+21)*2)}).join('')+road.goal(c,'right:20px;bottom:18px')+
  (key==='new'?[[36,-34,34],[54,-62,46],[78,-98,60]].map(([x,y,s])=>`<div class="at zed" style="left:${(EX-92-x*.7)*2}px;top:${(SHELF-104+y*.7)*2}px;font-size:${s}px">z</div>`).join(''):'')};
const page=key=>RD.page(scene(key),words(key),road.css+'#concept .zed{font-family:var(--display);line-height:1;color:#cfe0f4;paint-order:stroke;-webkit-text-stroke:8px #14102a}');
Object.assign(RD.shots,{'2-new':()=>page('new'),'2-mid':()=>page('mid'),'2-won':()=>page('won')});
})();
