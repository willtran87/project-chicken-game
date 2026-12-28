// Four places to race, one for each league, seen from beside the track: washing
// in a village yard, a street of shops, the county's long barn, and a stadium
// for the Crown. Each is one length that repeats, modelled like the farm and
// lit by the hour. All of them give the big shadows something to fall on.
(() => {
'use strict';
const C=CTL,A=C.countyArt,B=C.barnArt,{P,world}=A,{hash,noise,clamp,mix,smooth,grain,blank,etch}=B;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot}=Math;
const LONG=1240,TALL=300,ROOM=110,EL=.14;
const mod=(a,n)=>(a%n+n)%n;
const split=c=>[c>>16&255,c>>8&255,c&255];
const pack=(r,g,b)=>round(clamp(r,0,255))<<16|round(clamp(g,0,255))<<8|round(clamp(b,0,255));

// ---- Where the birds sit: how far along, how high their feet are, how large
// they are and how much of them the rail in front hides. One in twelve looks.
const bench=(n,from,step,foot,size,rail,jog=0)=>Array.from({length:n},(_,i)=>({x:from+i*step+jog*(hash(i,foot,6)-.5),foot,size,rail,look:floor(hash(i,foot,4)*12)}));
const seats=[
  [0,1,2].flatMap(t=>bench([31,31,31][t],20+(t%2)*20,40,132+t*26,.44,9,5)),
  [150,206].flatMap((h,t)=>bench(38,18+t*9,LONG/38,h,.48,13,4)).filter(s=>abs(mod(s.x+55,110)-55)>13),
  [0,1,2,3,4,5,6,7].flatMap(k=>[-17,17].map((d,j)=>({x:77.5+k*155+d,foot:158,size:.56,rail:4,look:floor(hash(k,j,8)*12)}))),
  [36,478,512,806,838,1136,1172].map((x,i)=>({x,foot:58,size:.66,rail:31,look:(i*5+2)%12}))
];

// ---- Building. Every part is laid down again at each end of the length, so
// whatever crosses the join, or throws a shadow over it, carries on.
function along(at){
  const many=sites=>({
    ...Object.fromEntries(['box','ball','drum','beam','chicken'].map(k=>[k,(...a)=>{for(const s of sites)s[k](...a)}])),
    sub:(...a)=>many(sites.map(s=>s.sub(...a))),each:run=>sites.forEach(run)
  });
  return (x,h=0,yaw=0,size=1,wide=170)=>many([-LONG,0,LONG].map(d=>x+d).filter(X=>X>-ROOM-wide&&X<LONG+ROOM+wide).map(X=>at(X+ROOM,TALL,yaw,size,h)));
}
function planks(put,x0,x1,mats,high,wide=13,seed=1,uneven=0){
  const n=round((x1-x0)/wide),w=(x1-x0)/n;
  for(let i=0;i<n;i++){
    const t=high(x0+(i+.5)*w,i);
    put(x0+(i+.5)*w).box(mats[floor(hash(i,seed,5)*mats.length)],0,t/2,0,w-.9,t,4,.8,uneven?(hash(i,seed,7)-.5)*.03:0,0,0,(hash(i,seed,9)-.5)*1.1);
  }
}
// Washing, in folds that hang from the line.
function cloth(s,w,h,dye,seed=1,cell=7,fold=1.6){
  const n=round(w/cell),m=round(h/cell);
  for(let i=0;i<n;i++){
    const sway=fold*sin(i*.31+seed)+fold*.5*sin(i*.12+seed*2),turn=.12*cos(i*.31+seed);
    // A run of one colour is one piece, so the cloth has no seams across it.
    for(let j=0,from=0;j<m;j++)if(j===m-1||dye(i,j,n,m)!==dye(i,j+1,n,m)){
      s.box(dye(i,j,n,m),(i+.5)*cell-w/2,-(from+j+1)/2*cell-1,sway,cell+2.4,(j+1-from)*cell+.2,2.2,.1,0,0,turn,.3);from=j+1;
    }
  }
  for(let x=-w/2+5;x<w/2;x+=24)s.box(P.wood,x,1.5,2.6,2,7,3,.4);
}
// A sagging line of paper lanterns, or of little flags.
function strung(put,x0,x1,h,sag,z,{lit=false,step=24,k=1}={}){
  const n=max(2,round((x1-x0)/step)),y=t=>h-sin(t*PI)*sag;
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n,X=mix(x0,x1,(a+b)/2),Y=y((a+b)/2),s=put(X);
    s.beam(P.oak,[mix(x0,x1,a)-X,y(a),z],[mix(x0,x1,b)-X,y(b),z],1.1);
    if(lit){const m=i%2?P.amber:P.tile;s.drum(P.oak,0,Y-1.6*k,z,2.6*k,2*k);s.ball(m,0,Y-6*k,z,3.9*k,4.7*k,3.9*k,3.6);s.ball(P.cream,0,Y-6*k,z+2.6*k,2.4*k,3*k,1.6*k,6)}
    else for(let q=0;q<5;q++)s.box([P.wine,P.amber,P.teal,P.white][i%4],0,Y-1.7*q-1,z,(5-q)*2.3,1.9,1,.2,0,0,0,1);
  }
}
const builds=[
  // The Crown: panels of violet and gold under three rows of seats, with the
  // stadium's own lights above.
  (put,{lit})=>{
    const half=LONG/2;
    for(const x of [half/2,half*1.5]){
      const s=put(x,0,0,1,320);
      s.box(P.night,0,60,0,half,120,6);s.box(P.amber,0,3,8,half,6,6);s.box(P.amber,0,120,7,half,6,9);
      for(let t=0;t<3;t++){
        const h=122+t*26,z=-6-t*16;
        s.box(t%2?P.wine:P.violet,0,h+4,z,half,20,8,1);s.box(P.amber,0,h+14,z+4,half,2.6,4);
        s.box(P.night,0,h+24,z-12,half,30,3);
      }
      // A canopy closes the top of the stand.
      s.box(P.amber,0,229,-18,half,5,3,.6);
    }
    for(let i=0;i<LONG/77.5;i++){
      const s=put(i*77.5);
      s.box(P.violet,38.75,58,4,68,104,4,1);s.box(P.night,38.75,58,6,56,92,2,1);s.box(P.violet,38.75,58,7,52,88,2,1);
      s.box(P.amber,0,60,8,7,122,7,1);s.ball(P.amber,0,126,9,6.4,6.4,6.4,1);
      for(let t=0;t<3;t++)s.ball(P.amber,38.75,122+t*26+4,-1-t*16,2.4,2.4,2,3.4);
      if(i%2===0)s.box(P.amber,0,204,-30,4,60,4,1);
      s.box(P.violet,38.75,236,-46,76,6,64,1.6,0,.16);s.box(P.amber,0,238,-44,2.6,7,64,1,0,.16);
      for(let j=0;j<11;j++)s.box(j%2?P.amber:P.wine,3.5+j*7.05,225-(j%2)*1.4,-15,6.6,9,2,.4);
    }
    // Light towers, each a frame of lamps.
    for(const x of [116,426,736,1046]){
      const s=put(x,0);
      s.beam(P.slate,[-9,120,-40],[-5,268,-40],4);s.beam(P.slate,[9,120,-40],[5,268,-40],4);
      for(let i=0;i<5;i++)s.beam(P.slate,[-9+i*.8,130+i*26,-40],[9-i*.8,156+i*26,-40],2);
      s.box(P.night,0,268,-34,66,34,8,2);
      for(let i=0;i<4;i++)for(let j=0;j<2;j++)s.ball(P.cream,-24+i*16,260+j*16,-28,5.6,5.6,4,lit?6:1);
    }
    // A crown over the winner's gate, twice in the length.
    for(const x of [271.25,891.25]){
      const c=put(x,124,0,1.15);
      for(let i=0;i<5;i++){const X=(i-2)*15,h=[24,16,31,16,24][i];c.drum(P.amber,X,h/2+2,14,h,9,1.2,.6,0,0,1);c.ball([P.wine,P.teal,P.pink,P.teal,P.wine][i],X,h+3,16,4.6,4.6,4.6,2)}
      c.box(P.amber,0,0,14,84,12,12,2,0,0,0,1);for(let i=0;i<7;i++)c.ball(i%2?P.teal:P.wine,-33+i*11,0,21,3,3,2,2);
    }
  },
  // The county's long barn, with two galleries full of birds.
  (put,{lit})=>{
    planks(put,0,LONG,[P.tile,P.tile,P.wine],()=>250,LONG/104);
    for(const x of [LONG/4,LONG*.75]){
      const s=put(x,0,0,1,320);s.box(P.white,0,4,4,LONG/2,8,5);
      for(const h of [150,206]){
        s.box(P.night,0,h+24,2,LONG/2,42,3);s.box(P.cream,0,h-2,22,LONG/2,6,44);s.box(P.white,0,h+18,43,LONG/2,4,5);
      }
      s.box(P.white,0,254,24,LONG/2,7,52,1);
    }
    for(let i=0;i<62;i++)put(i*20+10).box(i%3?P.tile:P.wine,0,266,14,19,15,50,1.4,0,.16,0,(hash(i,2,2)-.5)*.8);
    for(let i=0;i<78;i++)for(const h of [150,206])put(i*LONG/78).box(P.white,0,h+8,43,3,18,3,.5);
    for(let i=0;i<11;i++)for(const h of [150,206])put((i+.5)*LONG/11).box(P.white,0,h+24,40,6,52,6);
    for(const x of [120,430,740,1050]){
      const s=put(x);
      for(const e of [-1,1]){s.box(P.white,e*46,62,5,7,124,4);s.beam(P.white,[e*3,4,6],[e*43,60,6],7,3);s.beam(P.white,[e*43,64,6],[e*3,120,6],7,3)}
      s.box(P.white,0,122,5,99,7,4);s.box(P.white,0,62,5,99,6,4);s.box(P.white,0,62,5,6,124,4);
    }
    for(let k=0;k<8;k++)strung(put,k*155,k*155+155,147,11,50,{lit,step:lit?31:15,k:1.1});
    A.hay&&put(276).each(s=>A.hay(s.sub(0,0,12,.2,1.8)));put(892).each(s=>{A.barrel(s.sub(-14,0,14,0,1.6));A.barrel(s.sub(10,0,18,.5,1.6))});
  },
  // A street of shops, with the keepers at their upstairs windows.
  (put,{lit})=>{
    const shops=[[P.teal,P.white,P.wine],[P.hay,P.wine,P.teal],[P.tile,P.cream,P.pumpkin],[P.slate,P.amber,P.violet]],roofs=[P.tile,P.teal,P.slate,P.wine];
    for(let k=0;k<8;k++){
      const x=77.5+k*155,[m,trim,dye]=shops[k%4],s=put(x),up=[0,16,6,24,10,0,20,8][k],top=210+up;
      s.box(P.oak,0,top/2,-14,156,top,20);
      planks((X,...a)=>put(x+X,...a),-76,76,[m],()=>top-4,12.7,k);
      for(const e of [-1,1])s.box(trim,e*74.5,top/2,3,6,top,5);
      // Each roof has its own pitch, and a chimney on every other one.
      s.box(P.cream,0,top+1,2,160,8,14);
      for(let j=0;j<4;j++)s.box(roofs[k%4],0,top+8+j*6,-6-j*9,158-j*(k%2?3:22),8,16,1,0,.4);
      if(k%2)s.box(P.tile,44,top+34,-22,15,34,12,1);
      s.box(P.cream,0,177,4,78,42,4);s.box(lit?P.amber:P.night,0,177,6,70,35,2,.4,0,0,0,lit?1.5:0);s.box(P.white,0,157,15,86,5,13);
      // A shop window below, and a door beside it.
      const d=k%2?1:-1;
      s.box(P.cream,-d*20,56,5,88,62,4);for(const e of [-1,0,1])s.box(P.teal,-d*20+e*27.5,57,8,25,53,2,.3,0,0,0,.35);
      s.box(P.wood,-d*20,24,7,92,6,12);
      s.box(P.cream,d*51,47,5,36,94,4);s.box([P.wine,P.teal,P.moss,P.violet][k%4],d*51,45,8,29,87,3);s.box(P.teal,d*51,66,10,19,25,2,.3,0,0,0,.35);s.ball(P.amber,d*51-d*9,43,11,2,2,2,3.2);
      // The awning, with scalloped stripes.
      for(let j=0;j<12;j++){const q=j%2?P.white:dye;s.box(q,-66+j*12,128,17,12,3,36,.6,0,.5);s.ball(q,-66+j*12,118,32,6,5.5,2.6)}
      // What each shop has out in front.
      const c=put(x-d*20);
      c.box(P.wood,0,9,18,56,18,18,1);for(let i=0;i<10;i++)c.ball([P.pumpkin,P.moss,P.wine,P.hay][k%4],-22+(i%5)*11,20+floor(i/5)*7,15+floor(i/5)*3,6.2);
    }
    for(let k=0;k<4;k++)strung(put,k*310,k*310+310,232,24,40,{lit,step:lit?31:17,k:1.3});
  },
  // A neighbour's yard on washing day. Whatever would hang in front of `clear`
  // is left in the basket, to make room on the line for something else.
  (put,{lit,clear=0,gaps=[]})=>{
    const tree=(x,k,seed,fruit)=>put(x).each(s=>A.tree(s.sub(0,0,-96,0,k),seed,false,fruit));
    put(812,0,0,1,240).each(s=>C.farmArt.barn(s.sub(0,0,-70,-.62,1.95)));
    tree(24,3.3,4);tree(486,3.1,5);tree(1188,3.5,7);tree(1096,2.6,3,true);
    const seat=x=>seats[3].some(s=>s.x>=clear&&abs(mod(s.x-x+LONG/2,LONG)-LONG/2)<24)||gaps.some(g=>abs(g-x)<24);
    planks(put,0,LONG,[P.wood,P.wood,P.oak,P.wheat],(x,i)=>seat(x)?90:104-22*hash(i,1,3),LONG/83,1,1);
    for(const x of [LONG/4,LONG*.75])for(const y of [28,70])put(x,0,0,1,320).box(P.oak,0,y,3,LONG/2,6,3,.6);
    // Sheets on the line, wide enough for a horse and a fox at once.
    const line=(a,b)=>{
      for(const x of [a,b]){const s=put(x);s.drum(P.oak,0,103,22,206,3.4);s.box(P.wood,0,200,22,30,4.4,4.4);s.beam(P.oak,[-10,186,22],[0,199,22],2.4);s.beam(P.oak,[10,186,22],[0,199,22],2.4)}
      const s=put((a+b)/2,0,0,1,(b-a)/2);s.beam(P.cream,[(a-b)/2,197,22],[(b-a)/2,197,22],1.1);
      if(lit)strung(put,a,b,212,16,30,{lit,step:44,k:1.4});
    };
    const hang=(x,w,h,dye,seed,cell)=>put(x,196,0,1,w/2).each(s=>cloth(s.sub(0,0,22),w,h,dye,seed,cell));
    const plain=()=>P.white,edge=c=>(i,j,n,m)=>j>m-4&&j<m-1?c:P.white,stripe=(a,b)=>i=>floor(i/3)%2?a:b;
    if(!clear){line(96,450);hang(200,161,146,edge(P.teal),1);hang(368,140,140,plain,3);hang(66,28,58,()=>P.pumpkin,5)}
    if(clear<536){line(536,786);hang(654,175,148,edge(P.wine),6)}
    if(clear<866){
      line(866,1110);hang(946,126,142,stripe(P.teal,P.cream),8);
      // Three socks and a very small pair of dungarees.
      for(const [x,m] of [[1034,P.amber],[1050,P.wine],[1066,P.amber]])hang(x,12,26,()=>m,2,4);
    }
    A.barrel&&put(470).each(s=>A.barrel(s.sub(0,0,18,0,1.8)));put(92).each(s=>A.hay(s.sub(0,0,16,.3,1.9)));put(1186).each(s=>{A.hay(s.sub(0,0,16,-.2,1.8));A.hay(s.sub(4,18,14,.1,1.5))});
    for(let i=0;i<14;i++)put(20+i*88+hash(i,2,2)*40).each(s=>A.flower(s.sub(0,0,20,0,1.5+hash(i,3,2)*.8),[P.hay,P.pink,P.white,P.pumpkin][i%4]));
  }
];
// The sun stands behind whoever is watching, so it lights every wall.
const long=k=>round(LONG*k);
function piece(tier,k,mood,build){
  const t=clamp(tier|0,0,builds.length-1),m=B.moodOf(mood),n=long(k),scale=n/LONG,light=B.scenes[m]||B.scenes.gold,dark=light.windows>.5;
  const model=world(LONG+ROOM*2,TALL,{scale,elevation:EL});
  build(model,t,dark);
  const flood=t===0&&dark?{base:light.base+.15,key:2.5,lit:[1.02,.94,1.04],shade:[.5,.42,.76]}:null;
  const whole=model.draw({light,sun:C.daylight.sunAt(-2.25,light.high,EL),adjust:flood});
  const c=blank(n,whole.height);
  c.getContext('2d')?.drawImage(whole,-round(ROOM*scale),0);
  return c;
}
const track=(tier,k,mood)=>piece(tier,k,mood,(model,t,lit)=>builds[t](along(model.at),{lit}));

// ---- The start line. Three sheets hang over it, one for each heat, and stay
// up for the first stretch of the race. Every place hangs its own cloth: silk
// in the stadium, quilts at the county barn, awning canvas in the street and
// washing in the yard. The middles are pale, so a shadow reads on all of them,
// and the hems are dyed. One runs from end to end in teal, and a second piece
// has only the red ones, to lay over as much of it as the odds ask for.
const HEM=[5,1],CELL=7; // how many rows up from the bottom the hem starts and ends
const OUT=[36,62,52,22]; // how far in front of the wall, to clear rails, flags and awnings
const dyes=[
  (i,j,n,m)=>i===0||i===n-1?P.violet:i===1||i===n-2||j===m-1?P.amber:P.white,
  (i,j,n,m)=>{const e=min(i,n-1-i);return e<2||j<2?[P.hay,P.moss,P.pumpkin,P.white][(floor(j/2)*3+floor(i/2))%4]:e===2?P.white:P.cream},
  (i,j)=>j<3?(floor(i/3)%2?P.white:P.pumpkin):floor(i/3)%2?P.white:P.cream,
  ()=>P.white
];
// `w` and the rest are in the picture's own pixels: the width of the view, then
// how wide the sheets are, how far they hang, how high up and how far apart.
const rows=(drop,k)=>max(12,round(drop/k/CELL));
// The dyes stay teal and red in any light, since they say who is ahead. The
// cloth keeps its folds and shade and takes only its colour from the dye. After
// dark the dye glows a little. Blending these while painting made the browser
// stop to compile the blend, so it is done here, ahead of time.
const DYES=[[0x1c86a4,0x0f4a5e],[0xd8362c,0x7a1f1a]];
function dyeHem(c,x,y,w,h,[dye,glow],dark){
  const left=max(0,round(x)),wide=min(c.width-left,round(w)),g=c.getContext('2d');
  if(!g||wide<1||h<1)return;
  const im=g.getImageData(left,y,wide,h),d=im.data,tone=split(dye).map(v=>v/255),lift=split(glow).map(v=>v/510);
  const bright=v=>.3*v[0]+.59*v[1]+.11*v[2],own=bright(tone);
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    const l=bright([d[i],d[i+1],d[i+2]])/255,v=tone.map(n=>n+l-own),low=min(...v),high=max(...v);
    for(let j=0;j<3;j++){
      let n=v[j];
      if(low<0)n=l+(n-l)*l/(l-low);
      if(high>1)n=l+(n-l)*(1-l)/(high-l);
      n=d[i+j]/255*.4+n*.6;
      d[i+j]=round(255*(dark?n+lift[j]*(1-n):n));
    }
  }
  g.putImageData(im,left,y);
}
function start(tier,k,mood,red,w,wide,drop,top,step){
  const Z=OUT[clamp(tier|0,0,OUT.length-1)],span=w/k,W=wide/k,D=drop/k/cos(EL),H=(top/k+Z*sin(EL))/cos(EL),xs=[-1,0,1].map(i=>span/2+i*step/k),gap=(step-wide)/k;
  const n=max(12,round(W/CELL)),m=rows(drop,k),cw=W/n,ch=D/m,end=max(4,(span-W-2*step/k)/4);
  const hung=piece(tier,k,mood,(model,t,lit)=>{
    const put=(x,h=0)=>model.at(x+ROOM,TALL,0,1,h),gaps=t===3&&gap>=30?[(xs[0]+xs[1])/2,(xs[1]+xs[2])/2]:[];
    const hem=j=>j>=m-HEM[0]&&j<m-HEM[1],dye=(i,j)=>hem(j)?(red?P.wine:P.teal):dyes[t](i,j,n,m);
    if(!red)builds[t](along(model.at),{lit,clear:span,gaps});
    xs.forEach((x,q)=>{
      const s=put(x,H),seed=[1,3,6][q];
      for(let i=0;i<n;i++){
        const sway=1.2*sin(i*.31+seed)+.6*sin(i*.12+seed*2),turn=.09*cos(i*.31+seed),X=(i+.5)*cw-W/2;
        for(let j=0,from=0;j<m;j++)if(j===m-1||dye(i,j)!==dye(i,j+1)){
          if(!red||hem(j))s.box(dye(i,j),X,-(from+j+1)/2*ch,Z+sway,cw+2.4,(j+1-from)*ch+.2,2.2,.1,0,0,turn,.3);
          from=j+1;
        }
      }
      if(red)return;
      // How each is held up, and how it is finished along the bottom.
      for(let X=5-W/2;X<W/2;X+=24)t===3?s.box(P.wood,X,2.5,Z+2.6,2,7,3,.4):s.ball(t===1?P.slate:P.amber,X,2,Z+2,2.4,3,2.4,1.4);
      if(t===0)for(let X=4-W/2;X<W/2;X+=8)s.drum(P.amber,X,-D-3.4,Z,6,1.9,.6,1.4);
      if(t===2)for(let i=0;i<n;i+=3)s.ball(floor(i/3)%2?P.white:P.pumpkin,(min(n,i+3)+i)/2*cw-W/2,-D+.5,Z,1.5*cw,5,2.4);
    });
    if(red)return;
    const from=end,to=span-end,mid=put(span/2);
    if(t===0||t===1)mid.box(t?P.oak:P.amber,0,H+5,Z-2,to-from+(t?22:10),t?7:5,t?7:5,1.4,0,0,0,t?0:1);
    else mid.beam(P.cream,[from-span/2,H+1,Z],[to-span/2,H+1,Z],1.1);
    for(const x of [from,to]){
      const s=put(x);
      if(t===3){s.drum(P.oak,0,(H+9)/2,Z,H+9,3.6);s.box(P.wood,0,H+3,Z,32,4.6,4.6);for(const e of [-10,10])s.beam(P.oak,[e,H-11,Z],[0,H+2,Z],2.4)}
      else if(t===2){for(let i=0;i*14<H+10;i++)s.drum(i%2?P.white:P.wine,0,i*14+7,Z,14.4,3.4);s.ball(P.amber,0,H+17,Z,5.4,5.4,5.4,2)}
      else if(t===1){s.box(P.white,0,(H+8)/2,Z-2,8,H+8,7,1);s.beam(P.white,[x===from?26:-26,H,Z-2],[0,H-26,Z-2],3)}
      else{s.drum(P.violet,0,(H+8)/2,Z-2,H+8,4);s.ball(P.amber,0,H+13,Z-2,6.4,6.4,6.4,2.4);s.drum(P.amber,0,H-4,Z-2,3,5.4,1)}
    }
    // After dark there is a lantern at each end, and between the sheets.
    if(lit)for(const x of [from,to,...gap>=16?[(xs[0]+xs[1])/2,(xs[1]+xs[2])/2]:[]]){
      const s=put(x),y=H-15;s.beam(P.oak,[0,H+2,Z+7],[0,y+6,Z+7],1);s.drum(P.oak,0,y+6.4,Z+7,3.4,3);s.ball(P.amber,0,y,Z+7,5.6,6.6,5.6,3.6);s.ball(P.cream,0,y,Z+11,3.2,4,2.2,6);
    }
  });
  // The race measures its sheets from the ground up, in whole pixels.
  const row=drop/m,y=hung.height-top+round(drop-HEM[0]*row),deep=round((HEM[0]-HEM[1])*row);
  for(const i of [-1,0,1])dyeHem(hung,round(w/2)+i*step-wide/2,y,wide,deep,DYES[red],B.lights[B.moodOf(mood)].dark);
  return hung;
}
// The corners of the picture darken along an ellipse, as in the opening film.
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
function edge(w,h,power){
  const c=blank(w,h),g=c.getContext('2d');
  if(!g)return c;
  const im=g.createImageData(w,h),px=new Uint32Array(im.data.buffer);
  for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++){
    const u=clamp((hypot(x/w-.5,y/h-.5)*1.99-.6)/.82);
    px[p++]=(255*power*u*(.55+.45*u)+BAYER[(y&3)*4+(x&3)]|0)<<24|0x160309;
  }
  g.putImageData(im,0,0);
  return c;
}

// ---- The sky, and the farmland far behind the track. No hills in this county.
function sky(w,h,u,mood){
  const m=B.moodOf(mood),{stops,dark}=B.skies[m]||B.skies.gold,wet=m.endsWith('wet'),tones=stops.map(([t,c])=>[t,...split(c)]),low=h-96*u;
  const at=t=>{const i=max(1,tones.findIndex(([v])=>v>=t)),a=tones[i-1],b=tones[i],n=clamp((t-a[0])/(b[0]-a[0]));return pack(mix(a[1],b[1],n),mix(a[2],b[2],n),mix(a[3],b[3],n))};
  const list=Array.from({length:49},(_,i)=>at(i/48));
  // The moon hangs where the light comes from, like the sun.
  const X=w*.17,Y=26*u,r=17*u;
  return etch(w,h,(x,y)=>{
    if(dark&&!wet){
      if(hypot(x-X,y-Y)<r&&hypot(x-X-7*u,y-Y+4*u)>r*.86)return (x+y)%5?0xfff6d6:0xffe9b4;
      const n=hash(x>>1,y>>1,5),fade=1-y/low;
      if(n>.9965&&fade>.1&&hash(x,y,8)>.4)return n>.9985?0xffffff:0x9fb2ea;
    }
    return list[clamp(floor(y/low*48+grain(x,y)),0,48)];
  });
}
const FAR=900,farLong=u=>round(FAR*u);
function far(h,u,mood){
  const m=B.moodOf(mood),{cloud,fields}=B.skies[m]||B.skies.gold,W=max(1,farLong(u)),wet=m.endsWith('wet'),night=m.startsWith('night'),c=blank(W,h),g=c.getContext('2d');
  if(!g)return c;
  const css=n=>'#'+n.toString(16).padStart(6,'0');
  const oval=(ink,x,y,a,b)=>{
    g.fillStyle=ink;
    for(let j=-ceil(b);j<=b;j++){const q=sqrt1(j/b)*a;if(q>0)for(const d of [-W,0,W])g.fillRect(round(x+d-q),round(y+j),round(q*2),1)}
  };
  const sqrt1=v=>abs(v)>1?0:Math.sqrt(1-v*v);
  // Flat-bottomed clouds, lit from the upper left. At night they stay below
  // the moon.
  const sheet=max(1,round((h-150*u)/(170*u))),n=(wet?9:night?3:5)*sheet;
  for(let i=0;i<n;i++){
    const r=A.makeRng(300+i),x=(i+r()*.7)*W/n*sheet%W,y=(wet?14:night?80:26)*u+r()*max(40*u,h-(wet?210:night?250:190)*u),k=u*(.62+r()*(wet?.9:.6)),lumps=[];
    for(let j=0;j<13;j++){const a=r()*2-1,d=(1-abs(a)**1.6)*(9+10*r())+3.5;lumps.push([a*56,-d*(.4+.25*r()),d*(1.2+r()*.6),d])}
    cloud.forEach((ink,j)=>{
      const up=[0,1.6,4,8.5][j],trim=[0,.4,1.4,3.4][j];
      for(const [dx,dy,rx,ry] of lumps)if(ry>trim+1)oval(css(ink),x+(dx-j*.7)*k,y+(dy-up)*k,max(1,(rx-trim*1.5)*k),max(1,(ry-trim)*k));
    });
  }
  // Three depths of fields and hedges, and the roofs of the next farm along.
  const wrap=(x,y,s,seed)=>{const a=noise(x,y,s,seed),q=smooth(W-120*u,W,x);return q?mix(a,noise(x-W,y,s,seed),q):a};
  fields.forEach((ink,i)=>{
    const [r,q,b]=split(ink),back=css(pack(r*.8,q*.84,b*.84)),line=x=>h-(132-i*15+7*wrap(x,40*i,90*u,i))*u;
    const things=[[130,'mill'],[420,'silo'],[690,'poplar'],[770,'poplar'],[800,'poplar']];
    if(i===1)for(const [X,kind] of things){
      const x=X*u,y=line(x)+2*u,box=(a,b,w,t,c=back)=>{g.fillStyle=c;g.fillRect(round(x+a*u),round(y-(b+t)*u),max(1,round(w*u)),round(t*u))},dim=css(pack(r*.66,q*.66,b*.74)),lamp=(B.scenes[m]||B.scenes.gold).windows>.5?'#ffcf6a':dim;
      if(kind==='mill'){for(let j=0;j<26;j++)box(-8+j*.16,j,16-j*.32,1.2,dim);for(let j=0;j<6;j++)box(-5+j*.8,26+j,10-j*1.6,1.2,dim);for(let a=0;a<4;a++)for(let j=2;j<21;j++)box(cos(a*PI/2+.5)*j-1,25+sin(a*PI/2+.5)*j,2.4,1.8,dim);box(-1.4,12,3,4,lamp)}
      else if(kind==='silo'){box(-22,0,34,17,dim);for(let j=0;j<11;j++)box(-24+j*1.5,17+j,38-j*3,1.2,dim);box(15,0,11,29,dim);box(17,29,7,3,dim);box(-14,7,4,5,lamp);box(-3,7,4,5,lamp)}
      else for(let j=0;j<34;j++)box(-5*sin(PI*(j+3)/40)-.5,j,10*sin(PI*(j+3)/40)+1,1.2,dim);
    }
    for(let x=0;x<W;x++){
      const y=round(line(x));
      g.fillStyle=css(ink);g.fillRect(x,y,1,h-y);
      if(wrap(x*1.2,i*9,9*u,20+i)>.54){g.fillStyle=back;const t=round((3+7*wrap(x,i,7*u,30+i))*u);g.fillRect(x,y-t,1,t+2)}
    }
    g.fillStyle=css(pack(r*1.1,q*1.08,b));
    for(let x=0;x<W;x+=max(1,round(7*u)))for(let j=0;j<4;j++)g.fillRect(x+(j%2)*3,round(line(x)+(9+j*3)*u),round(4*u),1);
  });
  return c;
}
// Low mist, in the same dithered steps as the farm's.
function haze(u){
  const W=max(1,farLong(u)),H=max(1,round(92*u)),c=blank(W,H),g=c.getContext('2d');
  if(!g)return c;
  const img=g.createImageData(W,H),n=(x,y)=>noise(x/3.2,y,19*u,61)*.65+noise(x/2.2,y*1.5,9*u,62)*.35;
  for(let y=0,p=0;y<H;y++){
    const thick=smooth(0,.8,y/H)*smooth(1,.86,y/H);
    for(let x=0;x<W;x++,p+=4){
      const q=smooth(W-160*u,W,x),a=floor(clamp((mix(n(x,y),n(x-W,y),q)-.22)*1.7)*thick*7+grain(x,y))/7;
      img.data[p]=255;img.data[p+1]=246;img.data[p+2]=250;img.data[p+3]=a*235;
    }
  }
  g.putImageData(img,0,0);
  return c;
}
// ---- The minigames are played on the same farm, at the same hour. Their flat
// colours are toned to match, and their models are lit like everything else.
const moodOf=hour=>hour==='rain'?'noon-wet':B.scenes[hour]?hour:'noon';
function daylit(build){
  let made,at;
  return ()=>{
    const hour=C.county?.hour||'noon';
    if(!made||at!==hour){at=hour;made=C.daylight.within(hour,()=>build(hour))}
    return made;
  };
}
function tone(g,hour,x,y,w,h){
  const k=C.daylight.hours[hour]?.dip;
  if(!k)return;
  g.save();g.globalCompositeOperation='multiply';g.fillStyle='rgb('+k.map(v=>round(255*mix(v,1,.24))).join()+')';g.fillRect(x,y,w,h);g.restore();
}
// Fields and sky down to a horizon, in the field's own pixels.
function horizon(g,w,h,u,hour,sun){
  const mood=moodOf(hour);
  g.save();g.setTransform(1,0,0,1,0,0);
  g.drawImage(sky(w,h,u,mood),0,0);
  if(sun&&(mood==='noon'||mood==='gold')){
    const [x,y,r]=sun;
    for(const [k,ink] of [[1.8,'#fff9b326'],[1.42,'#fff9b34a'],[1.12,'#ffe893'],[1,'#fffbcd']]){g.fillStyle=ink;for(let j=-floor(r*k);j<=r*k;j+=2){const q=round(Math.sqrt(r*r*k*k-j*j)/2)*2;g.fillRect(x-q,y+j,q*2,2)}}
  }
  const back=far(h,u,mood);
  for(let x=0;x<w;x+=back.width)g.drawImage(back,x,0);
  g.restore();
}
// The county's own grass and paths, seen at a field's slant.
const lawn=(x,y,k=2.2)=>A.iso.grass[floor(2+2*noise(x,y*k,27)+1.7*noise(x,y*k,6)+hash(floor(x),floor(y),33)*.61)];
const trodden=(x,y,k=2.2)=>A.iso.path[floor(3+noise(x*.6,y*k,27)+noise(x*.6,y*k,6)+hash(floor(x),floor(y),33)*.84)];
function turf(g,w,y0,y1,pick){
  const c=blank(w*2,(y1-y0)*2),q=c.getContext('2d');
  if(!q)return;
  const img=q.createImageData(c.width,c.height),px=new Uint32Array(img.data.buffer);
  for(let y=0,p=0;y<c.height;y++)for(let x=0;x<c.width;x++,p++)px[p]=pick(x/2,y0+y/2);
  q.putImageData(img,0,0);g.drawImage(c,0,y0,w,y1-y0);
}
const field={daylit,tone,horizon,lawn,trodden,turf,plane:{scale:2,hero:true,ground:()=>0,shadowPlane:true,fineShadow:true}};
Object.assign(B.paints,{track,start,sky,far,haze,edge});
C.venues={field,seats,long,rows,hem:HEM,farLong,tall:TALL,length:LONG,names:['Crown','County','Market','Backyard']};
})();
