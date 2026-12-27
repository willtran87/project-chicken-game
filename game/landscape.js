// County fairgrounds. The course camera and the birds use the same elevation.
// Every building, spectator, rail and finish post is a solid in world space.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{world,noise,hash,makeRng,tiers,P,ramp,tree,hedge,hay,barrel,fence,bunting,flower}=A;
const {sin,cos,PI,floor,abs,min,max}=Math;
// Stadium coordinates run along a 45-degree straight (u) and across it (v).
// The distance around the centre rail parameterizes both lanes, so adjoining
// heats meet at the same radial line even when the two bend radii differ.
const {density,elevation,grass,path}=A.iso;
const W=544,H=320,cx=W/2,cy=168,Q=PI/4,D=Math.SQRT1_2;
const length=116,R=104,half=46,inner=R-half,outer=R+half;
const lap=4*length+2*PI*R,leg=lap/3,start=leg/2;
const lanes=[R-23,R+23];
const border={width:800,height:464,left:128,top:72};
const project=(u,v)=>({x:cx+(u-v)*D,y:cy+(u+v)*D*sin(elevation)});
function point(distance,r=R){
  let s=((distance%lap)+lap)%lap;
  const back=s>=lap/2,k=back?-1:1;
  if(back)s-=lap/2;
  const a=max(0,s-2*length)/R;
  const u=k*(s<2*length?s-length:length+r*sin(a)),v=k*r*cos(a);
  return {...project(u,v),yaw:Q+(back?PI:0)+a};
}
function position(heat,progress,lane){
  return point(start+(heat+progress)*leg,lanes[lane]);
}
const clay=ramp('663b34 834834 9d5e3e b87548 c98750 d99d5e e6b573 f0cb88 fce1a0');
function ground(mode){
  const earth=mode==='Mud'?clay:mode==='Dry'?path:P.dirt;
  return (x,z,bank,drop)=>{
    const u=(x-cx+z-2*cy)*D,v=(z-2*cy-x+cx)*D;
    const a=max(abs(u)-length,0),r=Math.sqrt(a*a+v*v),edge=abs(r-R)-half;
    const grain=hash(floor(x*.78),floor(z*.75),64),broad=noise(x,z,33,11),fine=noise(x,z,6.5,47);
    if(drop>6.85){
      const ripple=noise(x,z*4,17,5);
      return P.lake[bank>-3?7:bank>-11?5:ripple>.84?7:ripple>.63?5:ripple<.24?3:4];
    }
    if(drop>.05)return P.oak[drop>4?1:grain<.3?4:3];
    if(bank<3)return grass[6];
    if(edge>0){
      if(edge<2+fine*2)return grass[6];
      if(r>outer){
        const trail=abs(r-196)+(fine-.5)*6+(broad-.5)*5;
        if(trail<11)return path[trail>9?3:4+(grain>.93?2:fine>.55?1:0)];
      }
      const stripe=r<inner&&floor((u+18)/17)%2===0;
      return grass[floor(1.9+broad*2.9+fine*1.75+grain*.54)+Number(stripe)-Number(r>230)];
    }
    // Analytic paint on the dirt. One chequered finish and two timing gates.
    const s=a===0?(v>0?u+length:lap/2+length-u):
      (u>0?2*length:lap/2+2*length)+R*Math.atan2(a,u>0?v:-v);
    const ribbon=abs(s-start);
    if(ribbon<=10)return (floor((s-start+10)/5)+floor((r-inner)/5.75))%2?P.night[1]:P.white[7];
    if(ribbon<12||edge>-2.4)return P.cream[grain>.24?7:5];
    for(let gate=1;gate<=2;gate++){
      const l=abs(s-start-leg*gate);
      if(l<5)return l>2.4?P.white[7]:P.amber[5];
    }
    if(abs(r-R)<1.25&&s%22<15)return P.white[grain>.2?7:5];
    if(abs(r-R)>half-7&&floor(s/12)%2===0)return P.tile[5];
    if(abs(r-R)>half-7)return P.white[6];
    const wear=abs(abs(r-R)-23);
    const streak=noise(s,r*6,24,24);
    let shade=2.23+streak*.95+broad*1.48+fine*1.24+grain*.67+max(0,1-wear/12)*.65;
    if(mode==='Mud'&&fine<.3&&broad>.56)shade-=.84;
    return earth[floor(shade)];
  };
}
function shore(x,z){
  return min(Math.hypot(x+26,z-600)-106,Math.hypot(x-576,z-116)-109)+(noise(x,z,18,89)-.5)*13;
}
const daySky=ramp('48a7dd 55b1e3 66bce6 74c7e9 82d0ec 96d9eb a9e4f0 c5edf2 d6f1ee f1f8dd');
const duskSky=ramp('25275b 392e70 563987 78478f a85586 d1637e ef7b74 ff9d6e ffc073 ffd486');
const turf=ramp('284842 315e41 488048 5b9842 75ae49 91c24c b2d656 d6e779 f9f9b0');
function sky(fair){
  const pal=fair?duskSky:daySky;
  return (x,y)=>fair&&hash(floor(x*2),floor(y*2),17)>.999?P.white[7]:
    pal[min(9,floor(y/7+hash(floor(x),floor(y))*.45))];
}
function skyline(g,tier,fair){
  const r=makeRng(228+tier);
  for(let i=0;i<7;i++){
    const sky=g.at(24+i*99,12+r()*22);
    for(let j=-3;j<=3;j++)sky.ball(fair?P.violet:P.sky,j*7,2,0,8+r()*6,4+(3-abs(j))*r()*4,6,fair?-1:2.8);
    sky.ball(fair?P.violet:P.sky,5,-1,0,38,3.3,4,fair?-1:3.8);
  }
  for(let i=0;i<2;i++)for(let j=0;j<10;j++){
    const h=g.at(j*73+r()*27,55+i*10);
    h.ball(i?P.moss:P.hill,0,-2,0,63+r()*47,10+r()*15-i*5,14,-.1);
  }
}
function spectator(s,seed){
  const {ball}=s;
  const mat=[P.white,P.amber,P.cream,P.wine,P.slate,P.cream,P.white][seed%7];
  ball(mat,0,2,0,4.5,5,4.7,.7);
  ball(mat,0,5,1,4.2,4.2,4.2,.85);
  ball(P.wine,0,9,1,1.55,1.95,2.35,1);
  ball(P.wine,0,9,-1.1,1.05,1.46,1.3,1);
  ball(P.amber,0,4.5,5,1.9,1.2,1.95,1);
  for(const side of [-1,1])ball(P.night,side*2,6.4,4.4,.7,.95,.7);
}
function grandstand(s,n,tier,r){
  const {box,beam,sub}=s,w=n*12+6,m=tiers[tier],trim=tier===0?P.amber:P.cream;
  const rows=tier<2?3:2;
  const top=26+rows*11;
  for(let j=0;j<rows;j++){
    const h=6+j*6,z=3-j*11;
    box(P.oak,0,h*.5,z,w,h,12);
    box(P.wood,0,h,z,w,2,12);
    for(let k=0;k<n;k++){
      if(r()<tier*.045)continue;
      spectator(sub((k-(n-1)*.5)*12,h+r()*2,z,r()-.5,.9+r()*.22),floor(r()*99));
    }
  }
  box(P.oak,0,5,10,w,10,2.7);
  box(m,0,6,11.7,w-1,9,1);
  for(let i=-1;i<=1;i++){
    const x=i*(w/2-1.5);
    box(P.oak,x,top*.48,9,3,top,3);
    box(trim,x,top-3,9,4.5,3,4.5);
    beam(P.wood,[x,top-11,9],[x-(i||1)*11,top,9],2.5);
  }
  for(let k=0;k<=n;k++)box(trim,(k-n*.5)*12,6,12,1.7,9,1.8);
  box(trim,0,10,12,w+2,1.7,2);
  // Sunshade with canvas stripes and rolled scallops over the front rail.
  box(P.oak,0,top,0,w+10,3,36,.55,0,.23);
  for(let j=0;j<n+1;j++){
    const x=(j-n/2)*12,col=j%2?P.cream:m;
    box(col,x,top+2,0,12.2,3,36,.6,0,.23);
    box(col,x-5,top+3.6,0,1,1,36,.45,0,.23,0,-1.2);
    s.ball(col,x,top-4,17,6.3,4.7,2,1);
  }
  box(trim,0,top+6.5,-17,w+14,2.5,3.2);
  box(trim,0,top-1.8,17,w+14,2.3,3.2);
  for(const k of [-1,1]){
    const post=sub(k*w*.5,top+6,-14);
    post.drum(P.oak,0,7,0,16,.9);
    post.ball(P.amber,0,15,0,1.8);
    post.box(m,k*7,10.2,0,14,7,1);
    post.box(trim,k*4,10,1,2,7,1);
  }
}
function tower(s,mat,tier){
  const {box,drum,ball,sub}=s,trim=tier===0?P.amber:P.cream;
  box(P.cream,0,21,0,31,42,26,.84);
  for(const i of [-1,1])box(P.oak,i*14,21,13,3,43,3);
  A.windowPane(sub(0,30,14),16,14);
  for(let j=0;j<7;j++)box(mat,0,44+j*3,0,44-j*6,4,39-j*5,1);
  box(trim,0,42,0,44,2,40);
  drum(P.oak,0,69,0,17,1);
  ball(P.amber,0,78,0,2);
  box(mat,9,71,0,17,8,1);
  box(P.amber,6,71,1,3,8,1);
  if(tier===0){
    drum(P.amber,0,45,15,3,9,9,.5,0,PI/2);
    drum(P.night,0,45,17,2,7,7,.3,0,PI/2);
    ball(P.amber,0,45,19,4,5.2,2,1.4);
  }
}
function tent(s,mat){
  const {drum,ball,box}=s;
  drum(P.cream,0,13,0,26,22,22);
  box(P.oak,0,9,21,14,19,3);
  for(let i=0;i<12;i++){
    const a=i*PI/6,t=s.sub(0,0,0,a);
    t.box(i%2?mat:P.white,0,33,12,10,3,34,1,0,.73);
    t.ball(i%2?mat:P.white,0,21,23,6,4,3);
  }
  drum(mat,0,33,0,23,26,1);
  drum(P.wood,0,48,0,11,1);
  ball(P.amber,0,54,0,2);
}
// Low paired rails follow both straights and both curves. The inner turf
// stays clear of the racing lines, including at the tightest point of a bend.
function rail(g,r,trim){
  const count=r>R?60:40;
  const base=g.at(0,0);
  let prev;
  for(let i=0;i<=count;i++){
    const p=point(lap*i/count,r);
    if(i<count){
      const s=g.at(p.x,p.y,p.yaw);
      s.box(P.white,0,5,0,3.1,10,3.1,.45);
      s.box(trim,0,10,0,4,1.8,4,.58);
      s.ball(P.white,0,11,0,1.6,.8,1.6);
    }
    if(prev)for(const h of [3,7.7]){
      base.beam(P.cream,[prev.x,h,prev.y*2],[p.x,h,p.y*2],1.7,1.8);
    }
    prev=p;
  }
}
function finish(s,mat,primary){
  const {box,ball,drum}=s;
  box(P.oak,0,2,0,7,4,7,.7);
  box(P.amber,0,4.5,0,6,1,6);
  drum(P.cream,0,20,0,35,1.5);
  for(let j=0;j<4;j++)drum(mat,0,8+8*j,0,4,1.65);
  ball(P.amber,0,39,0,2.7,3.4,2.7,1);
  // The rippled silk is a grid of small, individually shaded solid panels.
  for(let x=0;x<5;x++)for(let y=0;y<3;y++)
    box((x+y)%2?P.white:primary?P.night:mat,3.5+x*4,35-y*4+sin(x*1.3),sin(x*1.5)*1.35,4.15,4.25,1.3,.18);
}
function eggCup(s,m){
  const {drum,box,ball,beam}=s;
  drum(P.oak,0,1,0,3,20);
  drum(P.cream,0,3.5,0,3,19,18);
  drum(m,0,6.5,0,4,16.7);
  drum(P.amber,0,9,0,2,17);
  box(P.oak,0,12,0,20,6,18,1);
  box(P.amber,0,12,9,12,4,1.5);
  drum(P.amber,0,16,0,3,12,7);
  drum(P.amber,0,19,0,6,4,3);
  drum(P.amber,0,24,0,7,5,14);
  drum(P.amber,0,28,0,3,15,15,.6,0,0,1);
  ball(P.hay,0,35,0,10.7,14,10.7,.55);
  ball(P.cream,-4,40,7,2,3,1.5,2,.3);
  for(const a of [-1,1]){
    beam(P.amber,[a*12,27,0],[a*19,32,0],3);
    beam(P.amber,[a*19,32,0],[a*16,23,0],3);
    beam(P.amber,[a*16,23,0],[a*9,22,0],3);
  }
}
function venue(tier=3,day=1,mode='Neutral',scale=density,county){
  const fair=day===8,r=makeRng(1123+tier),m=tiers[tier];
  const g=county||world(W,H,{elevation,ground:ground(mode),shore,night:fair,scale}),{at}=g;
  const local=(u,v,yaw=-Q,size=1,h=0)=>{
    const p=project(u,v);
    return at(p.x,p.y,yaw,size,h);
  };
  // The county fair overlooks the back straight and the scoring pylon.
  const stands=tier<2?[-105,0,105]:[-63,63];
  for(const u of stands)grandstand(local(u,-180,-Q,.96),tier<2?8:9,tier,r);
  for(const sign of [-1,1]){
    if(tier<2)tower(local(168*sign,-162,-Q+.29*sign),m,tier);
    else tent(local(153*sign,-166,-Q+.2*sign,1.05),sign===1?m:P.amber);
  }
  if(tier>=2)tower(local(0,-188,-Q,.83),m,tier);
  for(const k of [-1,0]){
    const poles=local(k*132,-158);
    poles.drum(P.oak,0,18,0,36,1.1);
    poles.ball(P.amber,0,37,0,2.2);
    bunting(poles.sub(0,35,0),13,132,m,fair);
  }
  local(132,-158).drum(P.oak,0,18,0,36,1.1);
  rail(g,outer+5,tier===0?P.amber:P.white);
  rail(g,inner-5,P.cream);
  for(let gate=0;gate<3;gate++)for(const sign of [-1,1]){
    const p=point(start+leg*gate,R+sign*56);
    finish(at(p.x,p.y,-.32,gate===0?1.12:.65),gate===1?P.teal:P.tile,!gate);
  }
  // The Golden Egg and two small flower gardens fill the infield.
  eggCup(local(0,0,-Q),m);
  for(const sign of [-1,1]){
    for(let i=0;i<11;i++){
      const u=sign*(35+i*10);
      for(const v of [-37,37]){
        if(i%2===0)hedge(local(u,v,-Q,.6),i+7);
        flower(local(u,v+Math.sign(v)*7,-Q,.48),i%2?P.white:P.pink);
      }
    }
    for(let j=0;j<7;j++){
      const a=(j-3)*.46;
      hedge(local(sign*(135+20*cos(a)),27*sin(a),-Q,.62),11+j);
    }
    for(let k=0;k<6;k++)flower(local(sign*(16+k*4),sin(k*1.5)*9,-Q,.62),k%2?P.white:m);
  }
  // Picnic tents, a judges' box, straw bales and spectators line the near side.
  for(const [x,y,yaw,scale] of [[76,264,.74,1.08],[473,302,-.58,1],[421,330,.61,.96],[44,29,.46,.94]]){
    if(x===76)tower(at(x,y,yaw,scale),m,tier);
    else tent(at(x,y,yaw,scale),x===473?P.teal:m);
  }
  for(const [x,y,n] of [[99,240,4],[161,271,5],[193,315,4],[356,300,5],[465,260,3],[47,196,3]]){
    for(let j=0;j<n;j++){
      const s=at(x+11*j,y+sin(j)*4,r()-.5,1+r()*.24);
      spectator(s,floor(r()*91));
    }
    fence(at(x-7,y+9),2,6*n);
    if(!county||county.ok(x-14,y+12,7,5))barrel(at(x-14,y+12,Q));
  }
  for(const [x,y] of [[101,258],[130,281],[215,305],[409,292],[450,269],[33,177],[94,54],[523,244]]){
    if(county&&!county.ok(x,y,7,5))continue;
    for(let j=0;j<3;j++)hay(at(x+(j%2)*13,y+j%2*5,-Q,1,j===2?11:0));
    if(!county||county.ok(x-11,y+6,7,5))barrel(at(x-11,y+6,Q));
  }
  for(const [u,v] of [[-117,179],[0,179]]){
    const s=local(u,v);
    for(const x of [0,117]){
      s.drum(P.oak,x,12,0,24,1.25);
      s.ball(P.amber,x,24,0,2.1);
    }
    bunting(s.sub(0,23,0),11,117,m,fair);
  }
  if(county)return g;
  const edge=makeRng(629);
  for(let j=0;j<330;j++){
    const x=edge()*border.width-border.left,y=edge()*border.height-border.top;
    if(shore(x,y*2)<12)continue;
    const u=(x-cx+2*(y-cy))*D,v=(2*(y-cy)-x+cx)*D;
    const rad=Math.hypot(max(0,abs(u)-length),v);
    if(rad<168)continue;
    if(rad>215&&!(abs(u)<186&&v<0&&v>-235)){
      const size=.85+edge()*.83;
      // A near-side tree can hide the bend even when its trunk is outside.
      const height=2*size*(j%3===0?52:43)*D;
      if(Math.hypot(max(0,abs(u-height)-length),v-height)<outer+24)continue;
      if([[76,264],[473,302],[421,330]].some(([a,b])=>Math.hypot(x-a,y-b-15)<43))continue;
      tree(at(x,y,0,size),j+17,j%3===0,true);
    }else if(rad<182)hedge(at(x,y,0,.63+edge()*.58),j+9);
  }
  for(let j=0;j<1700;j++){
    const x=r()*640-48,y=r()*390-30;
    const u=(x-cx+2*(y-cy))*D,v=(2*(y-cy)-x+cx)*D;
    const rad=Math.hypot(max(0,abs(u)-length),v);
    if(shore(x,y*2)<4)continue;
    const s=at(x,y,0,.45+r()*.55);
    if(abs(rad-R)<half){
      if(abs(rad-R)<3||abs(rad-R)>half-8||v>0&&abs(u-start+length)<13)continue;
      s.ball(P.dirt,0,0,0,1.3+r()*.98,.7,1.16,-.45);
    }else if(abs(rad-196)>11){
      if(j%4===0)flower(at(x,y,0,.22+r()*.24),j%3?P.white:P.pink);
      else for(let i=-1;i<=1;i++)s.ball(j%4?P.moss:P.lime,1.5*i,1,0,.63,1+r()*1.65,.47,.82,-i*.63);
    }
  }
  return g;
}
// A repeatable section of the home straight for the Farm book. The camera
// moves one exact 2:1 tile per cycle. The stakes and turf share the period.
const strips=new Map(),scroll=94,period=scroll/D;
function practice(mode){
  if(strips.has(mode))return strips.get(mode);
  const x0=134,y0=91,offset=12,paint=ground(mode);
  function soil(x,z){
    const u=(x-x0+z-2*y0)*D,v=(z-2*y0-x+x0)*D;
    // Sample six dash intervals in a straight, gate-free part of the oval.
    const p=project(22-length+132*(u/period-floor(u/period)),R+offset+v);
    return paint(p.x,p.y*2,99,0);
  }
  const g=world(2*x0+scroll,2*y0+scroll/2,{scale:density,elevation,ground:soil});
  const post=(u,v,size=1)=>g.at(x0+(u-v)*D,y0+(u+v)*D*.5,-Q,size);
  for(let tile=-2;tile<=2;tile++){
    const start=tile*period;
    for(const sign of [-1,1]){
      const v=sign*51-offset;
      for(let j=0;j<6;j++){
        const s=post(start+j*period/6,v);
        s.box(P.white,0,5,0,3.1,10,3.1,.45);
        s.box(P.cream,0,10,0,4,1.8,4,.58);
        s.ball(P.white,0,11,0,1.6,.8,1.6);
        if(j%2===0)hedge(post(start+j*period/6,v+sign*21,.71),j+4);
        flower(post(start+(j+.25)*period/6,v+sign*11,.46),j%2?P.white:P.pink);
      }
      for(const h of [3,7.7])post(start,v).box(P.cream,period*.5,h,0,period+.4,1.8,1.7,.28);
      for(let j=0;j<12;j++){
        post(start+period*hash(j,sign,1),sign*(6+32*hash(j,sign,2))-offset).ball(P.dirt,0,0,0,1.2,.65,.8,-.55);
      }
    }
  }
  // Repeat the fine light and shadow dithering too. Copy one nonoverlapping
  // column at a time so even the two ends of a wide viewport match.
  const canvas=g.draw(),ctx=canvas.getContext('2d');
  const w=scroll*density,h=w/2;
  for(let x=12;x+w<canvas.width;x+=w){
    ctx.drawImage(canvas,x,12,w,canvas.height-h-12,x+w,h+12,w,canvas.height-h-12);
  }
  const field={canvas,x0,y0,scroll,period};
  strips.set(mode,field);
  return field;
}
const fields=new Map();
function scene(tier,day,mode){
  const key=[tier,day===8,mode].join('/');
  if(!fields.has(key)){
    if(fields.size>=3)fields.delete(fields.keys().next().value);
    fields.set(key,venue(tier,day,mode).draw({width:border.width,height:border.height}));
  }
  return fields.get(key);
}
const cache=new Map();
function remember(key,create){
  if(!cache.has(key)){
    if(cache.size>=24)cache.delete(cache.keys().next().value);
    cache.set(key,create().toDataURL());
  }
  return cache.get(key);
}
function landscape(kind,tier=3,day=1,decor=[],mode='Neutral'){
  if(kind!=='track')return C.farmArt.scene(tier,day,decor).toDataURL();
  return remember(['track',tier,day===8,mode].join('|'),()=>scene(tier,day,mode));
}
function paddock(tone){
  return remember('pen'+tone,()=>{
    const g=world(208,136,{ground:()=>turf[5],horizon:91/sin(elevation),elevation,sky:sky(false)});
    skyline(g,tone,false);
    for(const i of [0,1]){
      tree(g.at(14+i*180,85,0,.75),tone+i,false,true);
      fence(g.at(-4+i*147,97,.18),3,22);
      for(let j=0;j<6;j++)flower(g.at(8+i*162+j*6,111+(j%3)*6,0,.52),P[['hay','pink','white','tile','violet'][tone]]);
    }
    g.at(105,115).ball(P.hay,0,-1,0,74,2,32);
    return g.draw();
  });
}
Object.assign(C,{landscape,paddock});
C.trackArt={eggCup,tent,ground,venue,scene,practice,W,H,border,lanes,point,position,lap,leg,start};
})();
