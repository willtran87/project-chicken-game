// Concept 1. Golden hour. Each hen's shadow on the long barn is what she thinks she is.
(() => {
'use strict';
const {C,L,O,P,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,grain,ink,hex,etch,run,bird,stand,frame,show,text,abgr}=RD;
const {sin,cos,PI,abs,floor,min,max,round,hypot,sqrt}=Math;
const BASE=296; // where the wall meets the ground
// ---- Silhouettes: soft unions of tapered limbs, y up, feet near 0.
const limb=(...p)=>{const out=[];for(let i=0;i+3<p.length;i+=3)out.push(p.slice(i,i+6));return out.filter(q=>q.length===6)};
function bend(a,b,c,r0,r1,n=7){const o=[];for(let i=0;i<=n;i++){const u=i/n,v=1-u;o.push(v*v*a[0]+2*v*u*b[0]+u*u*c[0],v*v*a[1]+2*v*u*b[1]+u*u*c[1],mix(r0,r1,u))}return limb(...o)}
const comb=(x,y,k=1,a=0)=>[-1,0,1].flatMap(i=>limb(x+i*4.2*k,y+i*a,2.6*k,x+i*4.7*k-1.5*k,y+i*a+(6.5-abs(i)*1.6)*k,3*k));
const ribbon=(x,y,k=1)=>[...bend([x,y],[x-15*k,y+13*k],[x-33*k,y+5*k],2.6*k,1.5*k),...bend([x,y],[x-13*k,y+3*k],[x-29*k,y-6*k],2.4*k,1.2*k)];
const lobes=(list,r=3.4)=>list.flatMap(([x,y,a,h=8])=>limb(x,y,r,x+cos(a)*h,y+sin(a)*h,r*1.08));
const horseBody=()=>[
  ...limb(-24,63,15.5,-4,60,13.4,16,62,14.4),...limb(24,64,13.2,25,58,12),
  ...bend([24,70],[33,84],[50,98],12.5,6.2),...limb(50,98,6.6,59,94,5.8,71,85.5,3.9,77,82,3.5),...limb(55,91,5.4,60,88,4.2),
  ...limb(27,55,7.4,46,49,4.7,65,46,2.8,74,41,2.3,79,39,2.7),
  ...limb(21,53,7,37,38,4.3,31,24,2.7,23,20,2.3,19,17,2.8),
  ...limb(-31,60,12,-45,43,6,-64,38,3.3,-80,27,2.4,-86,24,2.7),
  ...limb(-24,56,11,-33,36,5.6,-52,27,3.1,-62,12,2.4,-66,7,2.8)];
// Her comb becomes the mane and her tail feathers become the tail.
const horseTrim=()=>[...lobes([[54,103,1.5,6],[49,102,1.9,7.5],[43,97.5,2.15,8],[37.5,92,2.3,8],[32,86.5,2.4,8],[26.5,81,2.45,7]],2.9),
  ...bend([-37,74],[-56,90],[-84,75],5,1.5),...bend([-38,72],[-60,81],[-90,61],5,1.3),...bend([-38,69],[-56,71],[-80,52],4.4,1.1)];
const horse=()=>({k:5,parts:horseBody(),sharp:horseTrim()});
// On the whistle the horse grows the hen's own wings.
const pegasus=()=>{
  const s=horse(),wing=(x,y,turn,long,fold)=>{for(let i=0;i<8;i++){const a=turn+i*fold,l=long*(1-i*.09),q=i*(fold>0?3.4:2);s.sharp.push(...bend([x-q*.7,y+3-q*.18],[x-q+cos(a)*l*.5-5,y+sin(a)*l*.62],[x-q+cos(a)*l,y+sin(a)*l],6.4,3.2))}};
  wing(2,72,1.98,84,.125);wing(20,73,1.32,60,-.02);
  return s;
};
const fox=()=>({k:4.2,parts:[
  ...limb(-28,48,11.6,-6,45,9.6,16,47,10.8),...bend([20,50],[34,53],[45,44],9.4,7.4),...limb(47,43,8.4,57,35,4.8),...limb(56,36,4.6,76,22.5,1.8),
  ...limb(17,41,6,25,24,3.3,17,9,2.5,16,3,2.5,23,2.4,2.2),...limb(23,42,6,42,32,3.2,52,17,2.4,59,14,2.3),
  ...limb(-29,46,10,-18,29,5,-33,14,2.9,-31,3,2.4,-24,2.4,2.2),...limb(-32,47,9.6,-46,30,4.8,-62,22,2.8,-69,9,2.4,-63,7,2.1),
  ...bend([-36,52],[-56,64],[-74,66],4.4,10.5,7),...limb(-74,66,10.8,-91,63,9,-104,56,4,-112,50,.6)],
  sharp:[...limb(38,50,5.8,28,75,.5),...limb(48,49,5.4,45,77,.5),...limb(-108,53,1.6,-117,51,.5)]});
const peacock=()=>{
  const parts=[...limb(-9,27,12,3,33,13,10,40,10),...bend([11,43],[25,54],[18,72],7.6,4.1),...limb(18,75,5.8,21,75.5,4.6),...limb(23,76.5,2.8,35,73.5,.6),
    ...limb(-1,18,3,-5,9,1.8,2,1.8,1.7,9,1.8,1.5),...limb(7,20,3,13,11,1.8,11,1.8,1.7,18,1.8,1.5)],sharp=[],hole=[];
  // Light passes between the quills, so her neck and head stand clear.
  for(let i=0;i<=22;i++){
    const a=mix(-.03,1.03,i/22)*PI,R=[104,88,72][i%2?1:i%4?2:0],c=cos(a),n=sin(a),x=c*R,y=30+n*R;
    sharp.push(...limb(c*10,30+n*10,1,c*(R-13),30+n*(R-13),1.1,x,y,i%2?6.4:7.4,c*(R+7),30+n*(R+7),2.2));hole.push([x,y,3.7,1.5]);
  }
  for(const q of [-1,0,1])sharp.push(...limb(17+q,79,.7,15+q*5.5,90,.7),...limb(15+q*5.5,90,1.9,15+q*5.5,91.5,1.9));
  return {k:3.4,parts,sharp,hole};
};
// Plain hen, standing tall. What is left when the pretending stops.
const hen=()=>({k:5,parts:[...limb(-14,34,19,4,34,20,10,42,17),...bend([10,46],[20,60],[17,70],15,12),...limb(17,72,13.4,19,73,13),...limb(29,72,3.6,40,69,.8),
  ...limb(27,63,2.6,28,57,3.4),...limb(-6,16,3.6,-7,2,2,2,1.8,1.8),...limb(6,16,3.6,7,2,2,17,1.8,1.8)],
  sharp:[...bend([-26,40],[-42,52],[-46,68],8,5.2),...bend([-26,36],[-46,44],[-55,57],7,4.4),...bend([-24,32],[-46,36],[-59,45],6,3.6),...lobes([[7,84,1.9,7],[14,87,1.65,8.5],[21.5,86,1.35,8.5],[27,82,1.1,6]],3.6)]});
// The same hen with both wings thrown up.
const cheer=()=>{const s=hen();for(const [x,t,f] of [[-14,2.35,-.13],[14,.72,.13]])for(let i=0;i<7;i++){const a=t+i*f,l=46-i*3.6;s.sharp.push(...limb(x,46-i*2,5,x+cos(a)*l,46-i*2+sin(a)*l,3))}return s};
// Signed distance of a tapered limb.
function capsule(x,y,[ax,ay,ar,bx,by,br]){
  const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1,u=clamp(((x-ax)*dx+(y-ay)*dy)/l);
  return hypot(x-ax-dx*u,y-ay-dy*u)-mix(ar,br,u);
}
// Lay a silhouette into the shadow mask. x, y are the middle of its feet.
function cast(mask,s,x,y,k,lean=0){
  const xs=[...s.parts,...s.sharp].flatMap(q=>[q[0]-q[2],q[0]+q[2],q[3]-q[5],q[3]+q[5]]),x0=min(...xs),x1=max(...xs);
  for(let j=0;j<BASE;j++)for(let i=max(0,floor(x+x0*k-60));i<min(W,x+x1*k+60);i++){
    const Y=(y-j)/k,X=(i-x)/k-Y*lean;
    if(Y<-4||X<x0-6||X>x1+6)continue;
    let d=1e3;
    for(const p of s.parts){const e=capsule(X,Y,p),h=clamp(.5+.5*(d-e)/s.k);d=mix(d,e,h)-s.k*h*(1-h)}
    for(const p of s.sharp)d=min(d,capsule(X,Y,p));
    for(const [a,b,r,q] of s.hole||[]){const e=hypot(X-a,Y-b);if(e<r&&e>q)d=max(d,r-e)}
    const a=clamp(.5-d*k*.8);
    if(a>mask[j*W+i])mask[j*W+i]=a;
  }
}
// The true outline of a sculpted bird, as large as the light throws it.
function castBird(mask,who,pose,size,x,y){
  const b=bird(who,pose,size),d=b.cv.getContext('2d').getImageData(0,0,b.cv.width,b.cv.height).data,X=round(x-b.n/2)+b.x,Y=round(y-b.n*b.pivot)+b.y;
  for(let j=0;j<b.cv.height;j++)for(let i=0;i<b.cv.width;i++)if(d[(j*b.cv.width+i)*4+3]&&X+i>=0&&X+i<W&&Y+j>=0&&Y+j<BASE)mask[(Y+j)*W+X+i]=1;
}
// A row of friends along the near fence, seen only as shadows.
function crowdShadows(mask,seed,hop,{tall=1,gap=[-99,-99],y=BASE}={}){
  const r=rng(seed);
  for(let x=-14;x<W+30;x+=30+r()*17){
    const k=(.86+r()*.26)*tall,up=hop*(5+r()*24)+r()*5,wing=r(),b={k:3,parts:[...limb(-7,8,14,6,10,14),...limb(4,20,10,7,29,9.6)],sharp:[...comb(5,38,.95),...limb(14,29,3.4,23,27,.7)]};
    if(wing<.3+hop*.6)for(const e of [-1,1])for(let i=0;i<4;i++)b.sharp.push(...limb(e*8,18-i*2,4,e*(24-i*2.4),40-i*7+hop*8,2));
    if(wing>.84&&hop<1)b.sharp.push(...limb(-20,8,1.1,-24,62,1.1),...[0,1,2,3,4,5].flatMap(i=>limb(-24+-i*3,60-i*.6,5.4-i*.95,-26-i*3,60-i*.6,5-i*.95)));
    if(x<gap[0]||x>gap[1])cast(mask,b,x,y+7-up,k);
  }
}
// ---- The barn, in low sun and in shade.
const sunlit=hex('5d1a20 7e2523 a13325 bf4527 d75c2c e9793a f69a4b ffbc64 ffd98a'),shaded=hex('1c0e22 26122a 321731 3f1c37 4d233d 5b2b43 6b364c 7c4456 905763');
const cream=hex('8a5340 b17a51 d29f66 ebc27c fadb97 ffedb8 fff8d8'),creamShade=hex('3c2239 4c2c44 5d3950 70475d 82576b 96697a a97e8b');
const board=x=>{const n=floor(x/15.5+.18*sin(floor(x/62)));return n};
function wall(mask,{shift=0,power=1}={}){
  const doors=[-92,560].map(x=>x-shift%652),light=(x,y)=>power*(1.02-.42*hypot((x-430)/560,(y-168)/300)**1.6);
  return etch(W,BASE,(x,y)=>{
    const X=x+shift,n=board(X),q=(X/15.5+.18*sin(floor(X/62)))%1,s=mask[y*W+x],lit=light(x,y);
    let v=.54+(hash(n,3,7)-.5)*.17+(noise(X*1.0,y/9+n*31,3,4)-.5)*.2+(noise(X/3+n*9,y/60,2,9)-.5)*.16,trim=0;
    // Boards, their gaps and their nails.
    if(q<.075)v-=.42;else if(q<.16)v+=.13;else if(q>.93)v-=.12;
    if((y===70||y===71||y===206||y===207)&&(q>.3&&q<.4||q>.7&&q<.8))v-=.35;
    // Bare timber where the paint has worn away near the ground.
    const wear=noise(X,y/2.4,9,12)*.6+noise(X,y,3,5)*.4;
    if(wear>.72-.16*smooth(BASE-70,BASE,y))v+=.16;
    // A dark sill, two rails and a painted skirting board.
    if(y>BASE-9){trim=1;v=.6+(noise(X,y,5,3)-.5)*.3-(y===BASE-9?-.25:0)-(y>BASE-3?.3:0)}
    // Sliding doors with their white cross.
    for(const d of doors){
      const a=x-d,b=y-92;
      if(a>=0&&a<188&&b>=0){
        const edge=min(a,188-a,b);
        const slope=(BASE-92)/94,c=abs(b-abs((a<94?a:188-a)*slope)),e=abs(b-(BASE-92)+abs((a<94?a:188-a)*slope));
        if(edge<9||abs(a-94)<6||c<11||e<11||abs(b-104)<0){trim=1;v=.66+(noise(X,y,6,8)-.5)*.24;if(edge<1||edge>=8&&edge<9||abs(abs(a-94)-5.5)<.6)v-=.32;else if((c>10||e>10)&&edge>9)v-=.24}
        else v-=.1;
      }
    }
    // Shade under the eaves, slanting with the sun.
    const eave=smooth(27,20,y-3*sin(X/90));
    let shade=max(s,eave);
    // Leaves of the yard's big tree break up the corners.
    const leaf=noise(X,y,26,20)*.55+noise(X,y,9,21)*.45,near=smooth(230,0,x+y*1.1);
    shade=max(shade,smooth(.62,.67,leaf*.7+near*.5-.13));
    v=v*lit+(lit-1)*.24+.06;
    const dark=shade>.5+(grain(x,y)-.5)*.75;
    return ink(trim?(dark?creamShade:cream):(dark?shaded:sunlit),dark?v*.9+.03:v+.05,x,y,.8);
  });
}
// ---- The track in front of it.
const earth=hex('74402f 935433 b26c38 cd8742 e2a552 f2c26c fcdc92 fff0bb'),earthShade=hex('2b1530 3a1c36 4b253b 5e3141 724048 88524f');
function ground(mask,{shift=0,speed=1}={}){
  return etch(W,H-BASE,(x,j)=>{
    const y=j+BASE,z=150/(j+34),X=(x-W/2)*z*.62+shift*.6,Z=z*60;
    let v=.56+(noise(X/(1+speed*7)+90,Z*2.2,3,2)-.5)*.34+(noise(X/(1+speed*3)+30,Z*1.1,8,6)-.5)*.3+(hash(floor(x/(2+speed*5)),y,3)-.5)*.1;
    v+=.1*smooth(0,60,j)-.24*smooth(18,0,j)-.16*smooth(90,154,j);
    const lane=[[36,2],[118,3.6]].find(([c,w])=>abs(j-c)<w);
    if(lane&&noise(X/6,Z,4,8)>.22)v=.9+.1*hash(x>>3,y,1);
    const s=mask[j*W+x],dark=s>.5+(grain(x,y)-.5)*.8;
    return dark?ink(earthShade,v*.86,x,y):ink(earth,v,x,y);
  });
}
// The shadow runs from her feet along the ground and up the wall.
function trail(mask,x,y,X,wide,top){
  const h=y-BASE;
  for(let j=0;j<=h+2;j++){
    const u=j/h,c=mix(X,x,u),r=mix(wide,16,u);
    for(let i=floor(c-r-1);i<=c+r+1;i++)if(i>=0&&i<W&&j<H-BASE){
      const q=abs(i-c)/r,legs=abs(abs(i-c)-r*.42)<r*.24?1:0,a=j<h*.45?clamp((1-q)*4):legs?1:q<.3&&j<h*.7?1:0;
      if(a>mask[j*W+i])mask[j*W+i]=a;
    }
  }
}
// Straw, dust and feathers off the track.
const dusty=[0x8a5238,0xb57443,0xd99a55,0xf3c274,0xffe3a3,0xfff3cc];
function kick(g,x,y,k,seed,n=7){
  const r=rng(seed);
  for(let i=n;i>=0;i--)L.dust(g,dusty,x-i*(13+r()*7)*k,y-3-r()*8*k-i*1.3*k,(20+i*4.6+r()*9)*k,.1+i/n*.62,i);
  for(let i=0;i<16;i++){const a=r()*2.4+.3,d=(18+r()*62)*k;stroke(g,i%3?'#ffe08a':'#b8703a',x-cos(a)*d-9,y-sin(a)*d*.62,x-cos(a)*d-9-3*k,y-sin(a)*d*.62+(r()-.3)*3,1)}
}
function bunting(g,y,phase,cols=['#e8472f','#ffc83c','#fff3cf','#1fa596'],shade='#2a1230'){
  let px,py;
  for(let x=-20;x<=W+20;x++){
    const u=((x+phase)%180+180)%180/180,Y=y+22*(4*u*(1-u));
    if(px!==undefined)stroke(g,shade,px,py,x,Y,1);px=x;py=Y;
    if(((x+phase)%18+18)%18===0){const c=cols[floor((x+phase)/18+400)%4];for(let i=0;i<13;i++)box(g,i<2?'#fff6d8':c,x-6+i*.5+sin(i*.4+x)*.6,Y+1+i,13-i,1)}
  }
}
// Hens lean out of the hayloft to watch.
function loft(g,x,y,n,seed,pose){
  box(g,'#5b2430',x-3,y-3,n*31+6,45);box(g,'#ffe6ab',x-3,y-3,n*31+6,3);box(g,'#d9a469',x-3,y,3,42);box(g,'#d9a469',x+n*31,y,3,42);box(g,'#1c0e22',x,y,n*31,39);
  for(let i=0;i<n;i++){
    const who=['white','red','dark','mabel'][(i+seed)%4],b=bird({...RD.cast[who],owner:-1},{...pose(i),yaw:(i-(n-1)/2)*-.3,elevation:.02},56,{shade:[.72,.5,.55],light:[1.12,.98,.78],rim:[{from:[-.8,-.5],color:0xffe9a8,width:2,power:.8}]});
    g.save();g.beginPath();g.rect(x,y-14,n*31,53);g.clip();stand(g,b,x+16+i*31,y+52);g.restore();
  }
  box(g,'#ffedb8',x-5,y+37,n*31+10,5);box(g,'#a8663f',x-5,y+42,n*31+10,2);
  for(let i=0;i<n*11;i++){const X=x+i*2.8+hash(i,seed)*3;box(g,hash(i,seed,3)>.5?'#ffd76a':'#e9ab3e',X,y+36,1,3+hash(i,seed,5)*7)}
}
const gold={shade:[.92,.74,.78],light:[1.12,1.03,.84],rim:[{from:[-.85,-.5],color:0xfff2b8,width:3,power:.85}]};
const shapes={dash:horse,forage:fox,flair:peacock};
const scenes={
  dash:{kM:2.42,kA:1.46,mabelX:478,admiralX:142},
  forage:{kM:2.5,kA:1.5,mabelX:500,admiralX:150,crowd:{tall:.62}},
  flair:{kM:2.06,kA:1.32,mabelX:486,admiralX:140}
};
function race({skill='dash',whistle=0,shape=shapes[skill],other=shapes[skill],sizeM=250,sizeA=232,yM=404,yA=366,offM=14,offA=16,shadowY=3,after,...o}){
  const {kM,kA,mabelX,admiralX}={...scenes[skill],...o};
  const g=frame(),onWall=new Float32Array(W*BASE),onGround=new Float32Array(W*(H-BASE));
  crowdShadows(onWall,17,whistle,o.crowd);
  if(other)cast(onWall,other(),admiralX+offA,BASE+3,kA);else castBird(onWall,'admiral',{...o.poseA,yaw:1.12,elevation:.02},o.plain,admiralX+offA,BASE+4);
  cast(onWall,shape(),mabelX+offM,BASE+shadowY,kM);
  trail(onGround,admiralX,yA,admiralX+offA,40*kA/1.7);trail(onGround,mabelX,yM,mabelX+offM,46*kM/2);
  g.drawImage(wall(onWall,{power:whistle?1.12:1}),0,0);
  loft(g,42,36,3,1,i=>whistle?{action:'emote',frame:[3,4,3][i],motion:{rise:7,feet:0,pitch:0,spread:1.2,bank:0,dip:-.2,look:0,tilt:0,tuck:0,gape:3}}:{action:'idle',frame:[1,3,2][i]});
  bunting(g,3,40);
  g.drawImage(ground(onGround,{speed:whistle?1.8:1}),0,BASE);
  tufts(g);
  const poses={
    dash:[run(2,{lean:.3,open:.62,soar:.12}),run(5,{lean:.22,open:0,wing:.3})],
    forage:[run(1,{lean:.44,open:0,wing:.12,duck:9,thrust:5}),run(5,{lean:.36,open:0,wing:.14,duck:6})],
    flair:[run(4,{open:.95,soar:.95,beat:.1,lean:-.06}),run(1,{open:.8,soar:.75,beat:.1,lean:-.02})]
  }[skill];
  const m=o.poseM||poses[0],a=o.poseA||poses[1];
  kick(g,admiralX-22,yA+1,.86,5,6);
  stand(g,bird('admiral',{yaw:1.12,elevation:.08,...a},sizeA,gold),admiralX,yA);
  kick(g,mabelX-30,yM+2,whistle?1.7:1.12,9,whistle?11:8);
  after?.(g);
  stand(g,bird('mabel',{yaw:1.12,elevation:.08,...m},sizeM,gold),mabelX,yM-(o.up||0));
  if(skill==='forage'){const r=rng(4);for(let i=0;i<34;i++){const x=mabelX+30+i*7+r()*8,y=yM-4+r()*22;box(g,'#5e3141',x,y+1,4,2);box(g,i%3?'#ffd23f':'#fff0a0',x,y-1,3,3)}}
  corner(g);
  L.glow(g,120,-30,420,0xffc860,.3);motes(g);
  L.vignette(g,W,H,.42);
  return g;
}
// The whistle: the horse takes wing, and his shadow is only a rooster again.
function whistle(){
return race({whistle:1,shape:pegasus,other:null,plain:200,crowd:{gap:[112,250]},kM:1.86,mabelX:470,admiralX:104,offM:-14,offA:84,shadowY:-16,sizeM:290,sizeA:214,yM:412,yA:358,up:9,
    poseM:run(2,{lean:.42,open:1.02,soar:.52,beat:.1,thrust:7,gape:5,air:14}),poseA:{...run(5,{lean:-.04,open:0,wing:.5,awe:1,gape:4,look:.2}),expression:'surprised'},
    after(g){L.rays(g,452,330,430,0,0xffe08a,.42,22,.06);for(let i=0;i<26;i++){const r=rng(i+3),y=300+r()*140,x=r()*420;stroke(g,r()<.5?'#fff0b8':'#ffc65e',x,y,x+30+r()*90,y,1+(r()<.2))}
      const r=rng(77);for(let i=0;i<12;i++)L.feather(g,410-r()*250,250+r()*130,5+r()*4,r()*6,'#fff0c0','#f09a30')}});
}
// The win: the pretending stops, and she is as big as the barn on her own.
const glory={action:'emote',frame:4,expression:'happy',motion:{rise:7,feet:3,pitch:-.08,spread:1.2,bank:.06,dip:-.16,look:0,tilt:.06,tuck:0,gape:3,soar:.72,reach:.62}};
function win(){
  const g=frame(),onWall=new Float32Array(W*BASE),onGround=new Float32Array(W*(H-BASE));
  crowdShadows(onWall,23,.8);
  castBird(onWall,'mabel',{...glory,yaw:.62,elevation:.02,scarf:false},418,512,BASE+6);castBird(onWall,'admiral',{action:'walk',frame:2,yaw:1.75,elevation:.02,scarf:false},120,684,BASE+3);
  trail(onGround,472,398,500,70);trail(onGround,668,352,684,18);
  for(const [x,y] of [[376,384],[410,414],[540,420],[576,386]])trail(onGround,x,y,x+8,20);
  g.drawImage(wall(onWall,{power:1.06}),0,0);
  bunting(g,3,40);
  g.drawImage(ground(onGround,{speed:.1}),0,BASE);tufts(g);
  const r=rng(8);
  stand(g,bird('admiral',{action:'walk',frame:2,expression:'sad',yaw:1.75,elevation:.08,accent:{rise:-2,pitch:.05,nod:.42,spread:0,tilt:0}},158,gold),668,352);
  const pal2=(who,x,y,yaw,f,s=168)=>stand(g,bird({...RD.cast[who]},{action:'emote',frame:f,yaw,elevation:.08,expression:'happy'},s,gold),x,y);
  pal2('white',376,384,.9,3);pal2('red',576,386,-.9,4,176);
  stand(g,bird('mabel',{...glory,yaw:.34,elevation:.05},268,gold),474,402);
  pal2('dark',410,414,1.1,2,150);pal2('mabel',540,420,-1,5,104);
for(let i=0;i<70;i++){const x=300+r()*420,y=30+r()*330,q=r()*2-1;stroke(g,i%3?'#ffd76a':'#fff0b0',x,y,x+q*5,y+(1-abs(q))*4,1)}
  for(let i=0;i<13;i++)L.feather(g,330+r()*380,50+r()*230,5+floor(r()*4),r()*6,i%3?'#ffe9a8':'#fffaf0',i%3?'#e8912c':'#d3b3a7');
  corner(g,[-1]);L.glow(g,120,-30,420,0xffc860,.3);motes(g);L.vignette(g,W,H,.42);
  return show(g,q=>RD.verdict(q));
}
function tufts(g){const r=rng(6);for(let x=0;x<W;x+=1.6){const n=2+r()*8*(.4+noise(x,1,22,3));stroke(g,['#4d5a2c','#7d8a35','#b9b045','#e8d062'][floor(r()*4)],x,BASE+3,x+(r()-.4)*5,BASE+3-n,1)}}
function motes(g){const r=rng(31);for(let i=0;i<46;i++){const x=r()*W,y=r()*330;box(g,i%3?'#ffe9a0':'#fff9dc',x,y,1+(r()>.75),1)}}
// Barley leans into the frame, too near to be sharp.
function corner(g,sides=[-1,1]){
  const r=rng(12);
  for(let i=0;i<72;i++){
    const right=i%2,q=r()**1.5*(right?128:200);
    const x=right?W+8-q:q-8,h=(118-q*.42)*(.55+r()*.5),b=(right?-1:1)*(6+r()*24),y=H+8,far=r()<.55;
    if(!sides.includes(right?1:-1))continue;
    const c=far?'#4f2138':'#30142b',lit=far?'#8f4338':'#5e2839';
    for(let u=0;u<=1;u+=.012)box(g,c,x+b*u*u,y-h*u,far?1:2,2);
    // The ear carries on along the bend of the stalk.
    const a=Math.atan2(h,2*b),n=far?17:23;
    for(let j=0;j<n;j++){
      const X=x+b+cos(a-(right?-1:1)*j*.018)*j,Y=y-h-sin(a)*j,w=(far?2.2:3.2)*sin(PI*clamp(.18+j/n*.82));
      box(g,j%4<2?c:lit,X-w,Y,w*2+1,1);if(j%4===1)box(g,'#e2894a',X-w,Y,1,1);
      if(j%4===2)for(const e of [-1,1])stroke(g,lit,X+e*w,Y,X+e*(w+4)+cos(a)*9,Y-11,1);
    }
  }
}
// ---- The words. Two names, the score and one way out.
const {hud}=RD;
Object.assign(RD.shots,{
  's1-race':()=>show(race({}),q=>hud(q)),
  's1-forage':()=>show(race({skill:'forage'}),q=>hud(q,1,1)),
  's1-flair':()=>show(race({skill:'flair'}),q=>hud(q,1,0)),
  's1-whistle':()=>show(whistle(),q=>hud(q,1,1,1)),
  's1-win':win
});
RD.shadows={race,cast,wall,ground,crowdShadows,horse,fox,peacock,limb,bend,comb,ribbon,bunting,loft,trail,kick,tufts,motes,corner,gold,BASE,hud,sunlit,shaded,earth,earthShade,cream,creamShade};
})();
