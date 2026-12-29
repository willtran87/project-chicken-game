// Everything on the farm is built in model space. Site anchors use the same
// 2:1 ground coordinates as the roaming birds and accessible building buttons.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{P,world,makeRng,noise,hash,ramp,tree,hedge,fence,hay,barrel,flower,bunting,windowPane}=A;
const {sin,cos,PI,floor,max,min,abs,sqrt}=Math,W=544,H=320,Q=PI/4;
// One world unit covers two raster pixels in every pasture pass. The
// rooster's comb clears the 32-unit barn doors at its full standing height.
const {density,elevation,birdScale,grass,path}=A.iso;
// The extra perimeter sits under the HUD. Walking and hit testing keep
// their original coordinates, independent of the window aspect ratio.
const border={left:80,top:112,width:800,height:504};
const road=[[148,113,389,234,20],[388,234,740,58,18],[291,185,405,128,17],
  [241,160,-96,329,18],[404,124,216,30,14],[219,35,338,-97,14]];
function trail(x,z){
  let d=90;
  for(let i=0;i<road.length;i++){
    const p=road[i],u=x-p[0],v=z-2*p[1],a=p[2]-p[0],b=(p[3]-p[1])*2;
    const k=min(1,max(0,(a*u+b*v)/(a*a+b*b)));
    d=min(d,sqrt((u-a*k)**2+(v-b*k)**2)-p[4]);
  }
  return d;
}
function shore(x,z){
  if(x<321)return 99;
  const creek=abs(x-504-13*sin(z*.018)-z*.018)-18;
  const pond=sqrt((x-485)**2+((z-604)*.96)**2)-131;
  return min(pond,creek)+(noise(x,z,18,89)-.5)*11;
}
function field(x,z,bank,drop){
  const tiny=hash(floor(x*.78),floor(z*.75),64);
  if(drop>6.85){
    const ripple=noise(x,z*4,17,5);
    return P.lake[bank>-3?7:bank>-11?5:ripple>.84?7:ripple>.63?5:ripple<.24?3:4];
  }
  if(drop>.05)return P.oak[drop>4?1:tiny<.3?4:3];
  if(bank<2)return grass[6];
  if(bank<4)return grass[2];
  const broad=noise(x,z,33,11),fine=noise(x,z,6.5,47);
  const d=trail(x,z)+(fine-.5)*10+(broad-.5)*12;
  if(d<0)return path[d>-1.8?2:d>-3.3?3:4+(tiny>.93?2:fine>.59?1:0)];
  if(d<2)return grass[6];
  const v=floor(1.9+broad*2.9+fine*1.75+tiny*.54);
  return grass[v-Number(x<50||z<117||z>585)];
}
function barn(s){
  const {box,ball,drum,beam,sub}=s;
  // White oak framing, batten siding and a recessed pair of crossbuck doors.
  box(P.oak,0,3,0,69,6,85,1);
  box(P.wine,0,23,0,66,41,82);
  for(const side of [-1,1]){
    for(let j=0;j<17;j++){
      const z=j*4.8-38.4;
      box(j%3?P.tile:P.wine,side*33,23,z,1.6,38,4.45,.22,0,0,0,j%2-.35);
    }
    for(const z of [-40,40])box(P.white,side*33,23,z,3.7,43,3.7);
    for(const y of [5,41])box(P.cream,side*33,y,0,3.6,2.3,82);
    for(const z of [-22,0,22])windowPane(sub(side*34,24,z,side*PI/2),11,14);
    box(P.white,side*16,19,42.4,3.6,37,3.2);
    for(let j=0;j<7;j++)box(P.tile,side*(2.2+j*4.4),21.5,41,4.1,38,1.8);
    box(P.oak,side*7.7,17,42.1,15.5,32,2);
    for(let j=0;j<4;j++)box(j%2?P.wine:P.tile,side*(2+j*3.75),16,43,3.6,30,2);
    for(const d of [-1,1])beam(P.white,[side,16+13*d,44.6],[side*14,16-13*d,44.6],2.3,2);
    for(const y of [2,31])box(P.white,side*7.7,y,44.5,15.5,2,1.8);
    box(P.white,side*.7,16,44.5,1.6,31,2.2);
    ball(P.amber,side*2.9,16,46,1.1);
    windowPane(sub(side*24,22,42),8,12);
  }
  box(P.cream,0,34,44,37,3,4);
  box(P.white,0,42,0,71,3,86);
  // Two pitches on each side of the gambrel. Stepped courses of fired tile.
  for(let j=0;j<24;j++){
    const w=j<14?66-j*1.42:46-(j-14)*4.25;
    box(P.tile,0,43+j,0,w,1.45,82,.16);
  }
  const profile=[[0,67],[23,56],[35,39]];
  for(const side of [-1,1])for(let j=0;j<2;j++){
    const [x,y]=profile[j],[X,Y]=profile[j+1],l=Math.hypot(X-x,Y-y);
    const angle=side*Math.atan2(Y-y,X-x),k=j?4:5;
    const roof=sub((x+X)*.5*side,(y+Y)*.5,0,0,1,angle);
    roof.box(P.oak,0,0,0,l+2,4,92);
    for(let q=0;q<k;q++){
      const u=side*((q+.5)/k-.5)*l;
      for(let r=0;r<10;r++){
        const z=r*9.1-41;
        roof.box((r+q*3)%5===0?P.wine:P.tile,u,2,z,l/k+.16,2.4,8.95,.46,-side*.11,0,0,((r*7+q)%4)*.38-.65);
      }
      roof.box(P.tile,u+side*l/k*.41,2.85,0,1,1,91,.3,0,0,0,.8);
    }
    for(const z of [-46,46])roof.box(P.white,0,1,z,l+3.4,3.5,2.5,.4);
  }
  box(P.wine,0,69,0,6,4,95,1.35);
  windowPane(sub(0,52.4,42),12,12);
  for(let j=0;j<5;j++)box(P.wood,0,1,47+j*3.1,31,1.8,3,.14,0,0,0,j%2);
  // Louvred cupola and a gilded rooster weathervane.
  const b=sub(0,69,-6);
  b.box(P.white,0,6,0,15,15,15);
  for(let j=0;j<3;j++){
    b.box(P.night,0,3+j*3,7.5,10,1.6,1);
    b.box(P.night,-7.5,3+j*3,0,1,1.6,10);
    b.box(P.slate,0,14+j*2,0,20-j*6,2.8,20-j*6,.5);
  }
  b.drum(P.oak,0,23,0,9,.7);
  b.ball(P.amber,0,28,0,3.5,2.6,1.3,1);
  b.ball(P.amber,2.9,30.5,0,1.9);
  b.ball(P.amber,-3.1,30,0,2,3,1,1,.75);
}
function silo(s){
  s.drum(P.iron,0,31,0,62,16,16,1.2);
  for(let j=0;j<15;j++){
    const a=j*.419;
    s.drum(P.slate,sin(a)*16,30,cos(a)*16,60,.52);
  }
  for(let i=0;i<5;i++)s.drum(P.slate,0,3+14*i,0,1.6,16.8);
  s.ball(P.slate,0,61,0,17,13,17,.35);
  s.drum(P.night,0,62,0,2,18);
  s.drum(P.iron,0,74,0,4,4);
  s.drum(P.slate,0,77,0,3,6,1);
  for(const u of [-3,3])s.drum(P.night,u,33,16,61,.75);
  for(let j=0;j<15;j++)s.box(P.white,0,5+j*4,16.5,7,1,1);
}

function windmill(s){
  const {box,ball,drum,sub}=s;
  drum(P.oak,0,6,0,12,25,24);
  drum(P.cream,0,38,0,59,24,16);
  for(let i=0;i<8;i++){
    const wall=sub(0,0,0,i*PI/4);
    if(i!==0)wall.box(P.wood,0,38,20,1.8,62,1.8,.3,0,-.136);
    if(i%2===0)windowPane(wall.sub(0,43,19),7,9);
    if(i%2===1)windowPane(wall.sub(0,18,22.5),7,11);
  }
  for(const y of [10,54,63])drum(P.wood,0,y,0,2.4,26-y*.13);
  drum(P.oak,0,28,0,3.2,28);
  drum(P.wood,0,30,0,1.8,28.7);
  for(let j=0;j<24;j++){
    const a=j*PI/12,b=a+PI/12;
    drum(P.oak,sin(a)*27,34,cos(a)*27,9,.74);
    for(const h of [33,38])s.beam(P.wood,[sin(a)*27,h,cos(a)*27],[sin(b)*27,h,cos(b)*27],1.5);
  }
  box(P.oak,0,9,24,14,19,3,.9);
  ball(P.oak,0,18,24,7,6,2);
  ball(P.teal,0,17,25,5.5,5,2);
  box(P.teal,0,9,25.8,11,18,1.5);
  for(let y of [5,14])box(P.night,0,y,26.8,12,1.5,1.5);
  ball(P.amber,3.5,9,27,1.3);
  drum(P.oak,0,66,0,3.8,23);
  for(let j=0;j<5;j++)drum(j%2?P.wine:P.tile,0,69+j*4,0,5.4,23-4*j,18-4*j,1);
  drum(P.amber,0,89,0,7,1.2);
  ball(P.amber,0,93,0,2.6);
  drum(P.oak,0,69,13,29,2.8,2.8,.5,0,PI/2);
}
function rotor(s,angle){
  for(let j=0;j<4;j++){
    const blade=s.sub(0,0,0,0,1,angle+j*PI/2);
    blade.box(P.oak,0,24,0,2.6,51,2,.48);
    blade.box(P.wood,-.3,25,1,1.7,47,1,.3);
    blade.box(P.cream,5,30.5,0,9.1,34,1.6,.38);
    blade.box(P.oak,9.5,30,0,.94,36,1.3);
    for(let i=0;i<6;i++)blade.box(i>=4?P.tile:P.wood,5,15+i*6,1,9,i===5?4:1.1,1);
  }
  s.drum(P.oak,0,0,1,6,6,6,.5,0,PI/2);
  s.drum(P.amber,0,0,4,3,4.5,4.5,.6,0,PI/2);
  s.ball(P.wood,0,0,6,2.2);
}
const mill={x:407,y:114,angle:-.38};
const hubX=mill.x+sin(mill.angle)*28,hubY=mill.y-69*cos(elevation)+28*sin(elevation)*cos(mill.angle);
function sweep(i){
  const g=world(110,102,{scale:density,elevation});
  rotor(g.at(55,51,mill.angle),i*PI/64);
  return g.draw();
}
const turns=C.studio.shelf('sails',32,sweep,true);
function sails(ctx,angle){
  const i=((Math.round(angle*64/PI)%32)+32)%32,at=i=>[String(i),()=>[i]];
  const blades=turns.get(...at(i),'mill');
  turns.soon(...at((i+1)%32));
  if(blades)ctx.drawImage(blades,Math.round(hubX)-55,Math.round(hubY)-51,110,102);
}
function bridge(s,planks=14){
  const height=i=>1+6*sin(i*PI/planks);
  for(let j=0;j<planks;j++){
    const h=height(j),v=height(j+1),x=j*8;
    s.box(P.wood,x+4,(h+v)/2,0,7.9,3.1,36,.45,Math.atan2(v-h,8),0,0,(j%3)*.53-.4);
    for(const side of [-1,1]){
      const z=side*16;
      s.beam(P.oak,[x,h-2,z],[x+8,v-2,z],3,5);
      s.beam(P.wood,[x,h+12,z],[x+8,v+12,z],3,2.6);
      if(!(j%3)){
        s.box(P.oak,x,h+5,z,3.5,19,3.5);
        s.box(P.amber,x,h+15,z,4.4,1.8,4.4);
      }
    }
  }
}
function garden(s,n,m,kind,r){
  const d=kind===0?6:14;
  s.box(P.oak,0,.4,0,d*n+3,1.6,d*m+3,1);
  for(let i=0;i<n;i++){
    const x=d*(i-(n-1)*.5);
    s.box(P.wood,x,1.4,0,d*.79,2,d*m,1);
    for(let j=0;j<m;j++){
      const z=d*(j-(m-1)*.5);
      if(kind===0){
        const h=8+r()*5;
        s.box(P.wheat,x,h*.5,z,5.7,h,5.5,1.5,0,0,0,-1+r());
        for(let t=0;t<3;t++)s.ball(P.wheat,x-2+t*2,h+r()*2,z+2-r()*4,1.1,3.2,1.2,r(),-.19);
      }else{
        for(let k=0;k<4;k++){
          const a=PI*.5*k;
          s.ball(P.leaf,x+cos(a)*4,4,z+sin(a)*4,3.6,2.5,3.6,.5);
        }
        for(let t=-1;t<2;t++)s.ball(kind===1?P.pumpkin:P.lime,x+t*2.4,6,z,2.9,4.2-abs(t)*.65,4.3-abs(t),r()*.7);
        s.drum(P.leaf,x,10,z,2.7,1);
      }
    }
  }
}
function ornaments(at,decor,flag){
  if(decor.includes(0)){
    const s=at(114,170,.44);
    s.box(P.oak,0,10,0,3,20,3);
    s.box(P.wood,0,19,0,26,14,3,1);
    s.box(flag,0,19,1.7,23,11,1,.45);
    s.ball(P.cream,-.7,19,2.9,4.8,3.5,2);
    s.ball(P.white,3,21,3,2.6);
    s.ball(P.tile,3,23,3,1.5);
    s.ball(P.amber,6,20.5,3,1.6,.95,1);
    s.ball(P.night,3.7,21,5,.62);
  }
  if(decor.includes(1)){
    const s=at(342,122);
    s.drum(P.oak,0,20,0,40,1.3);
    s.ball(P.amber,0,41,0,2);
    for(let j=0;j<6;j++)s.drum(j%2?P.cream:flag,4+j*4,37-j*.7,0,4.5,6-.6*j,5.4-.6*j,.22,-1.74);
  }
  if(decor.includes(2)){
    const s=at(262,117,.43);
    s.box(P.oak,0,4,0,24,8,14);
    s.box(P.amber,0,4,7,10,4,1);
    s.box(P.wood,0,9,0,27,2,16);
    s.drum(P.amber,0,13,0,6,5,1.4);
    s.drum(P.amber,0,20,0,10,3,8);
    s.drum(P.amber,0,25,0,2,8.7);
    s.drum(P.wood,0,26,0,.5,6.8);
    for(const i of [-1,1])s.ball(P.amber,i*7,22,0,3.4,3.8,1.7);
  }
}
function build(tier=3,day=1,decor=[],scale=density,withRotor=true,county){
  const fair=day===8,flag=A.tiers[tier],g=county||world(W,H,{scale,elevation,ground:field,shore});
  const {at}=g,rng=makeRng(832);
  const barnScale=county?.landmark||1;
  barn(at(135,100,Q,1.04*barnScale));
  silo(at(195+54*(barnScale-1),96,-.42,.94));
  windmill(at(mill.x,mill.y,mill.angle));
  if(withRotor)rotor(at(mill.x,mill.y,mill.angle).sub(0,69,28),.61);
  bridge(at(470,193,Q,.99,0));
  for(const [x,y,n,m,k] of [[124,-6,18,21,0],[300,1,21,17,0],[27,152,5,6,2],
      [35,197,5,5,1],[442,142,5,4,2],[442,168,5,3,1],[79,315,23,20,0],[191,311,7,6,1]]){
    if(!county||y>10&&y<300)garden(at(x,y,Q),n,m,k,rng);
  }
  for(const [x,y,dir,n] of [[50,194,1,6],[191.4,123.3,1,2],[264,87,-1,5],[70,203,-1,3],[149,242,-1,7],
    [273,304,1,6],[391,245,1,4],[410,159,-1,3]])fence(at(x,y,dir*Q),n,25);
  for(const v of [[91,128],[107,136],[99,130,11],[223,110],[237,116],[230,113,11]])
    if(!county||county.ok(v[0],v[1],7,5))hay(at(v[0],v[1],Q,1.13,v[2]||0));
  for(const [x,y] of [[125,142],[135,148],[389,130]])
    if(!county||county.ok(x,y,7,5))barrel(at(x,y,Q));
  for(const [x,y,r] of [[0,83,1.4],[80,50,1.5],[245,47,1.24],[362,52,1.5],[440,64,1.36],[537,99,1.25],
    [31,54,1.28],[78,41,1],[190,34,1.37],[216,45,.94],[378,54,1.24],[431,41,1.23],[534,61,1.5],
    [270,66,.85],[311,73,1],[40,113,1.35],[7,147,1.17],[543,130,.8],[11,259,1.6],[51,246,1],
    [540,221,1.07],[234,350,1.23],[13,333,1.4],[136,358,1.1]]){
    if(county&&!county.ok(x,y,9,6))continue;
    const s=at(x,y,0,r),pine=[0,80,245,362,440,537].includes(x),[u,,v]=s.point(0,0,0);
    if(!county?.hides(u,v/2,r,pine?'pine':'tree'))tree(s,x+y,pine,true);
  }
  for(const [x,y,r] of [[235,88,1],[256,84,.78],[286,91,1.08],[343,97,1.2],[361,93,.9],[73,123,1.3],
    [54,130,.86],[475,108,1],[477,127,.8],[41,206,1.15],[420,130,.85],[143,265,.88],
    [519,221,1.4],[490,227,1.2],[458,230,.8],[345,288,1.6],[313,309,1.93],[240,320,1.5],[68,258,1.29],[91,266,.85]]){
    if(county&&!county.ok(x,y,8,5))continue;
    hedge(at(x,y,0,r),x*y);
  }
  for(const [x,y] of [[73,148],[87,151],[98,154],[217,126],[230,130],[448,151],[457,156],
    [382,251],[398,246],[410,241],[280,304],[301,297],[318,293],[159,271],[169,276],[497,224]]){
    if(county&&!county.ok(x,y,5,4))continue;
    flower(at(x,y,rng()*.9-.45,.82+rng()*.5));
  }
  if(fair||tier<3){
    const s=at(215,80,-.09);
    for(const x of [0,140])s.drum(P.oak,x,15,0,30,1.2);
    bunting(s.sub(0,29,0),13,140,flag,fair);
  }
  // Raised turf, loose gravel, meadow flowers, reed beds and water lilies.
  for(let j=0;j<1560;j++){
    const x=rng()*W,y=rng()*H,d=trail(x,y*2);
    if(county?!county.ok(x,y,5,3):shore(x,y*2)<5)continue;
    const spot=at(x,y,0,.55+rng()*.64);
    if(d<0){
      spot.ball(P.dirt,0,0,0,1+rng()*1.6,.7,1.2,-.5);
    }else if(j%3===0&&d>3&&abs(x-260)+abs(y-190)*2>160){
      flower(at(x,y,0,.19+rng()*.21),j%4?P.white:P.pink);
    }else{
      for(let i=-1;i<=1;i++)
        spot.ball(j%4?P.moss:P.lime,i*1.6,1,0,.6,1+rng()*1.8,.53,.8,-i*.63);
    }
  }
  for(const [x,y] of [[379,290],[367,302],[392,296],[464,262],[482,262],[512,302],[509,84],[526,145],[502,129]]){
    if((county?county.shore(x,y):shore(x,y*2))>-7)continue;
    const s=at(x,y,0,1,-6.7);
    s.drum(P.moss,0,0,0,.95,6.6);
    if(x%2===0){
      for(let j=0;j<5;j++)s.ball(P.pink,cos(1.26*j)*2,1.95,sin(1.26*j)*2,1.55,1.75,1.6,1);
      s.ball(P.cream,0,3,0,1.55,1.7,1.65);
    }
  }
  for(const [x,y] of [[380,263],[402,251],[451,237],[504,234],[353,298],[493,65]]){
    for(let j=0;j<7;j++){
      const s=at(x+rng()*10,y+rng()*6,0,.6+rng()*.62,-1);
      s.drum(P.moss,0,6,0,16,.55);
      s.ball(P.leaf,1,6,0,.92,6,1,1,-.4);
      s.ball(P.oak,0,15,0,1.12,3.3,1.12,.85);
    }
  }
  if(county)return g;
  // A belt of orchard and fields continues past the playable paddock.
  const edge=makeRng(731);
  for(const [x,y,n,m,k] of [[615,43,12,9,1],[657,219,13,12,0],[-41,70,9,8,2],
      [62,-52,12,8,0],[375,-55,10,9,1],[319,371,11,7,2],[666,363,16,20,0]])
    garden(at(x,y,Q),n,m,k,edge);
  for(let j=0;j<145;j++){
    let x=-80+edge()*800,y=-72+edge()*464;
    if(x<556&&x>-10&&y>-6&&y<343)continue;
    if(shore(x,y*2)<9||trail(x,y*2)<7)continue;
    if(j%4===0)hedge(at(x,y,0,.86+edge()),341+j);
    else tree(at(x,y,0,.85+edge()*.78),147+j,j%3===0,true);
  }
  ornaments(at,decor,flag);
  return g;
}
// Static surfaces are baked once per combination of venue and decorations.
// Only the small rotor and creature models need new views while playing.
const cache=new Map();
function scene(tier,day,decor){
  const key=[tier,day===8,...decor].join('/');
  if(!cache.has(key)){
    if(cache.size>=4)cache.delete(cache.keys().next().value);
    const {width,height,left,top}=border;
    cache.set(key,build(tier,day,decor,density,false).draw({
      width,height,origin:[width/2-left,0,(height/2-top)/sin(elevation)]
    }));
  }
  return cache.get(key);
}
const small=new Map();
function detail(id,open=0){
  const key=id+':'+open;
  if(!small.has(key)){
    const g=world(15,15,{scale:density,elevation}),s=g.at(7.5,7.5);
    if(id===2)s.ball(P.amber,0,0,0,1.8,1.4,1.3,1.25);
    else{
      s.ball(P.oak,0,0,0,.77,1.1,3);
      for(const k of [-1,1])s.ball(id?P.white:P.amber,k*(2.4-open),open,0,2.4,1,3.2,1,k*open*.91);
    }
    small.set(key,g.draw());
  }
  return small.get(key);
}
// The foot pivot stays on a whole raster pixel. Reserve extra space to
// the right of the bird for the cast shadow from the farm's upper-left sun.
const footX=22,footY=37;
// How a bird holds itself when it is asleep, beaten, pleased, cross or soaked.
const moods={
  nap:()=>({action:'idle',frame:2,expression:'asleep',accent:{rise:-7,pitch:.03,nod:.16,spread:0,tilt:.03}}),
  mope:f=>({action:'idle',frame:f,expression:'sad',accent:{rise:-5,pitch:.06,nod:.3,spread:0,tilt:.04}}),
  cheer:f=>({action:'emote',frame:f,expression:'happy'}),
  huff:f=>({action:'talk',frame:f,expression:'angry',accent:{rise:f%4<2?2:0,pitch:.12,nod:.1,spread:.5,tilt:.03}}),
  shake:f=>({action:'idle',frame:0,expression:'happy',accent:{rise:-1,pitch:0,nod:-.05,spread:.42,tilt:f%2?.24:-.24}})
};
function birdView(b,yaw,action,frame,night=false,lift=0,accent,gait){
  const mood=moods[action]?.(frame);
  if(!accent&&action==='walk'&&b.breed)accent=C.effectArt.accent(b,frame/10,true);
  // A low sun stretches the shadow out past the usual frame.
  const room=Boolean(C.daylight?.hours?.[C.daylight.now])?34:0;
  const g=world(64+lift+room,52+lift,{scale:density,elevation,ground:()=>0,shadowPlane:true,fineShadow:true,night,hero:true});
  g.at(footX,footY+lift,yaw,birdScale,lift).chicken(b,mood||{action,frame,accent,gait});
  return g.draw({accent:mood?.accent||accent});
}
C.farmArt={barn,silo,windmill,rotor,build,ornaments,trail,garden,bridge,scene,sails,sweep,detail,birdView,footX,footY,birdScale,density,W,H,border};
})();
