// One continuous height field, with all six sets of models in its depth pass.
// Coordinates are projected ground units. One unit covers two raster pixels.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{world,iso,P,hash,noise,makeRng,tree,hedge,flower,fence}=A;
const {min,max,abs,floor,hypot,sin,cos,PI}=Math,Q=PI/4;
const width=1680,height=1040,left=-630,top=-520;
const towns={
  yard:{x:0,y:0,name:'Farm'},
  match:{x:608,y:0,name:'Racetrack'},
  league:{x:296,y:-282,name:'League Square'},
  market:{x:-246,y:266,name:'Market'},
  nest:{x:-248,y:-266,name:'Nest'},
  club:{x:332,y:284,name:'Clubhouse'}
};
const villages=['market','nest','club','league'];
// Each frame packs the Rivals terrace, both grandstands and four trackside
// groups. Rectangles are [world x, y, width, height, sheet x, y] in map units.
const crowd={frames:A.crowdFrames,columns:5,w:348,h:186,tiles:[
  [96,-338,120,92,0,0],[640,-152,228,138,120,0],
  [356,-2,68,48,120,138],[424,43,100,90,0,92],[800,69,68,48,188,138]
]};
const routes=[
  [-246,-228,-137,-173,16],[-137,-173,-92,-198,15],[-92,-198,143,-81,16],
  [-90,-198,27,-257,14],[27,-257,178,-181,14],[178,-181,298,-241,15],
  [-248,-228,-364,-171,14],[-364,-171,-192,-85,14],[-192,-85,-74,-26,16],
  [-74,-26,120,73,19],[120,73,335,-34,18],[336,-34,416,6,14],
  [493,-189,415,-228,14],[493,-189,530,-139,14],[415,-228,296,-244,14],
  [-400,305,-498,255,13],[-498,255,-98,55,19],[-98,55,132,-60,17],
  [-310,161,-160,236,18],[-160,236,-246,309,17],
  [-247,310,-72,394,15],[-72,394,42,337,15],[42,337,166,399,15],
  [166,399,328,322,15],[42,337,248,234,17],[248,234,374,171,16],
  [374,171,516,242,17],[516,242,690,155,16],[516,242,336,332,17],
  [373,171,476,119,18],[-262,-62,-455,34,13],[-455,34,-360,81,13]
].map(([x,y,b,c,r])=>({x,y:y*2,u:b-x,v:2*(c-y),d:(b-x)**2+4*(c-y)**2,r}));
function road(x,z){
  let d=80;
  for(const p of routes){
    const dx=x-p.x,dz=z-p.y;
    const k=max(0,min(1,(dx*p.u+dz*p.v)/p.d));
    d=min(d,Math.sqrt((dx-k*p.u)**2+(dz-k*p.v)**2)-p.r);
  }
  return d;
}
const stream=[[-520,24],[-310,36],[-205,88],[-160,188],[-103,241],[2,234],[156,208],[222,89],[305,38],[378,19],[530,-21]];
function riverX(y){
  for(let j=1;j<stream.length;j++){
    const [v,a]=stream[j-1],[w,b]=stream[j];
    if(y<=w)return a+(b-a)*(y-v)/(w-v)+8*sin(y*.046);
  }
  return -21;
}
function coast(x,z){
  const u=abs((x-174)/783),v=abs(z/884);
  const west=max(0,(-x-485)/145);
  return (1-u**3.4-v**3.4)*234+(noise(x,z,105,63)-.5)*128+sin(z*.014+x*.022)*11-west**3*148;
}
function shore(x,z){
  const lake=Math.sqrt((x-213)**2+(z-296)**2)-100;
  const creek=abs(x-riverX(z/2))-19-4*cos(z*.018);
  return min(coast(x,z),creek,lake)+(noise(x,z,18,73)-.5)*10;
}
const plots=[[-434,-123,7,7,1],[-396,-55,20,18,0],
  [-494,110,6,6,2],[-450,96,10,9,0],[111,-368,10,9,0],[-105,-376,7,6,1],
  [175,226,5,4,2],[640,-234,8,8,1],[735,-203,18,19,0],[656,265,19,15,0],
  [811,217,5,6,2],[862,-174,6,6,2],[115,-132,4,4,2],[-166,148,16,15,0]];
const track=C.trackArt.ground('Neutral');
function rail(x,z){
  const u=(x-608+z-16)*Math.SQRT1_2,v=(z-16-x+608)*Math.SQRT1_2;
  return Math.sqrt(max(0,abs(u)-116)**2+v*v);
}
// Unified physical-clearance check used by county-model, pasture, village, league-art, landscape & ambience.
function ok(x,y,padShore=8,padRoad=5){
  if(shore(x,y*2)<padShore)return false;
  if(road(x,y*2)<padRoad)return false;
  if(abs(x)<222&&y>-154&&y<138&&C.farmArt.trail(x+272,(y+160)*2)<padRoad)return false;
  if(x>292&&abs(y)<179&&abs(rail(x,y*2)-104)<48+padRoad)return false;
  return true;
}
function sea(x,z){
  // Match the repeating deep water beyond the atlas, including at its edges.
  const v=floor(z*.5)&255,u=floor((x+hash(0,v,27)*14)*.125)&31;
  const grain=hash(u,v,571);
  return P.lake[grain>.984?4:grain>.886?3:2];
}
function build(crowdFrame){
  const rng=makeRng(10581),grounds=[];
  function ground(x,z,bank,drop){
    const speck=hash(floor(x*.78),floor(z*.75),64);
    if(drop>6.85){
      if(bank<-95)return sea(x,z);
      const wave=noise(x,z*4,17,8),deep=noise(x,z,65,18);
      const ripple=wave>.88?2:wave>.69?1:0;
      return P.lake[bank>-3?7:bank>-9?6:bank>-19?5:bank>-44?4+ripple:min(5,(deep>.63?3:2)+ripple)];
    }
    if(drop>.05)return P.oak[drop>4?1:speck<.3?4:3];
    if(bank<2)return iso.grass[6];
    if(bank<4)return iso.grass[2];
    const y=z/2,nearTrack=x>292&&abs(y)<179;
    if(nearTrack&&rail(x,z)<181)return track(x-336,z+320,bank,drop);
    for(const town of grounds){
      const u=x-town.x,v=z-town.y*2;
      if(abs(u)>219||abs(v)>229||abs(u)+abs(v)*.45>251)continue;
      if(town.road(u,v)<-1)return town.ground(u,v,100,0);
    }
    const broad=noise(x,z,34,11),fine=noise(x,z,7,47);
    let dist=road(x,z);
    if(nearTrack)dist=min(dist,abs(rail(x,z)-196)-10);
    if(abs(x)<222&&y>-154&&y<138)dist=min(dist,C.farmArt.trail(x+272,z+320));
    dist+=(fine-.5)*8+(broad-.5)*9;
    if(dist<0)return iso.path[dist>-2?2:dist>-3.5?3:4+(speck>.93?2:fine>.6?1:0)];
    if(dist<1.5)return iso.grass[6];
    return iso.grass[floor(1.45+broad*3.3+fine*1.9+speck*.57)];
  }
  const g=world(width,height,{ground,shore,scale:iso.density,elevation:iso.elevation});
  const {at}=g;
  function region(x,y){
    return {
      at:(u,v,...args)=>at(x+u,y+v,...args),
      list:g.list,crowdFrame,
      ok:(lx,ly,ps,pr)=>ok(x+lx,y+ly,ps,pr),
      okWorld:(wx,wy,ps,pr)=>ok(wx,wy,ps,pr),
      shore:(lx,ly)=>shore(x+lx,(y+ly)*2)
    };
  }
  C.farmArt.build(3,1,[],iso.density,false,region(-272,-160));
  C.trackArt.venue(3,1,'Neutral',iso.density,region(336,-160));
  for(const id of villages){
    const {x,y}=towns[id];
    grounds.push({x,y,...C.village.square(id,false,region(x,y))});
  }
  for(const [x,y,dir] of [[35,-251,-1],[156,-125,-1],[7,370,1]]){
    C.farmArt.bridge(at(x-40,y+20*dir,dir*Q));
  }
  for(const [x,y,n,m,kind] of plots){
    C.farmArt.garden(at(x,y,Q),n,m,kind,rng);
  }
  // Rotate back into the planting rows before testing the orchard margin.
  function planted(x,y){
    return plots.some(([u,v,n,m,kind])=>{
      const d=kind?7:3;
      return abs(x-u+2*(y-v))*Math.SQRT1_2<n*d+16&&abs(x-u-2*(y-v))*Math.SQRT1_2<m*d+16;
    });
  }
  function clearing(x,y){
    if(abs(x)<264&&abs(y)<164||rail(x,2*y)<228)return true;
    return villages.some(id=>{
      const {x:u,y:v}=towns[id];
      return abs(x-u)<234&&y-v>-85&&y-v<171;
    });
  }
  const grove=[];
  for(let i=0;i<1200;i++){
    const x=left+width*rng(),y=top+height*rng();
    if(clearing(x,y)||!ok(x,y,14,10)||planted(x,y))continue;
    if(grove.some(([u,v])=>abs(u-x)+abs(v-y)*1.6<30))continue;
    grove.push([x,y]);
    if(i%4===1)hedge(at(x,y,0,.8+rng()*.8),129+i);
    else tree(at(x,y,0,.9+rng()*.64),i+7,i%3===0||y<-346,i%5===0);
  }
  for(let j=0;j<4240;j++){
    const x=left+width*rng(),y=top+height*rng(),bank=shore(x,2*y);
    if(abs(x)<255&&abs(y)<148||rail(x,y*2)<171)continue;
    if(bank<-10&&bank>-48&&j%4===0){
      const s=at(x,y,0,.7+rng()*.4,-6.6);
      s.drum(P.moss,0,0,0,1,5);
      if(j%8)for(let i=0;i<6;i++)s.ball(P.pink,2*cos(i),2,2*sin(i),1.8,1.7,1.5,1);
    }
    if(!ok(x,y,5,4)||planted(x,y)||grounds.some(t=>abs(x-t.x)<217&&abs(y-t.y)<100&&t.road(x-t.x,(y-t.y)*2)<3))continue;
    const s=at(x,y,0,.58+rng()*.61);
    if(j%4===0)flower(s.sub(0,0,0,0,.25+rng()*.15),j%8?P.pink:P.white);
    else for(let k=-1;k<2;k++)s.ball(j%2?P.moss:P.lime,k*1.45,1,0,.64,1.4+rng()*1.5,.61,.87,-k*.53);
  }
  return g;
}
function draw(){return build().draw({origin:[left+width/2,0,top*2+height]})}
let extras;
// Persistent buildings occupy the margins outside the flock's walking diamond.
// Painted with the same camera, materials and contact shadows as the base pasture.
function improvements(at,owner,flags){
  if(C.installed(owner,0)){
    const p=at(103,216,-Q);
    p.box(P.oak,0,1,0,63,2,25,.7);
    for(let z=-9;z<=9;z+=3)p.box(P.wheat,0,2,z,61,1.6,3,.23);
    for(const x of [-21,0,21]){
      for(const z of [-9,9]){
        p.box(P.oak,x,3.5,z,8,2,3);
        p.box(P.cream,x,8,z,2,12,2);
        p.ball(P.amber,x,14,z,1.8);
      }
      for(let j=-3;j<=3;j++)p.box(j%2?P.tile:P.cream,x,11,j*2.6,2.4,3.1,2.6);
    }
  }
  if(C.installed(owner,1)){
    const p=at(374,251,Q);
    p.box(P.oak,0,2,0,52,4,38,1);
    for(let i=-3;i<=3;i++)p.box(P.wood,0,4,i*5,52,1.3,4.8,.25);
    for(const x of [-21,21])for(const z of [-14,14]){
      p.box(P.cream,x,16,z,3.3,29,3.3);
      p.box(P.oak,x,8,z,4.7,10,4.7);
      p.box(P.amber,x,12,z,5,2,5);
    }
    p.box(P.oak,0,28,0,55,3,41);
    for(let j=0;j<7;j++)p.box(j===6?P.hay:P.teal,0,30+j*2,0,56-j*5,3.5,43-j*6,.75);
    for(let j=0;j<3;j++){
      p.ball(P.hay,14*(j-1),7,0,8,4,11,.9);
      p.ball(P.wheat,14*(j-1),9,-3,6,2,6);
    }
    A.bunting(p.sub(-21,27,14),6,42,P.tile);
  }
  if(C.installed(owner,2)){
    const p=at(304,120,.49);
    p.drum(P.oak,4,4,0,8,21,20);
    for(const y of [4,8,25])p.drum(P.amber,4,y,0,2.5,21,21);
    p.drum(P.teal,4,16,0,16,19);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      p.drum(P.cream,4+cos(a)*18.8,17,sin(a)*18.8,17,1.15);
      p.ball(P.lake,4+cos(a+.26)*17.7,17,sin(a+.26)*17.7,3.1,6.5,3.1,1.35);
    }
    p.drum(P.tile,4,29,0,7,23,15);
    p.drum(P.amber,4,33,0,3,15.5,13);
    p.ball(P.cream,4,39,0,9,12,9,2.25);
    for(const side of [-1,1])for(let j=0;j<3;j++)
      p.ball(P.amber,4+side*(9+j*3),36+j*3,0,6-j,3.5-j*.4,3,1,side*.47);
    p.box(P.oak,4,15,19,10,14,3);
    p.box(P.wheat,4,15,21,6,9,1);
    p.box(P.wood,4,4,23,15,5,8);
  }
  // Expansion pieces sit outside the walking lanes and share the farm's
  // projection, scale, material ramps and terrain shadows.
  if(C.installed(owner,3)){
    const p=at(38,183,Q);
    p.box(P.oak,0,4,0,49,8,35,1);
    p.box(P.lake,0,13,0,46,14,33);
    for(let j=0;j<6;j++)p.box(P.lake,0,20+j*2,0,47,2.5,35-j*5,.7);
    for(let j=-2;j<=2;j++){
      p.box(P.cream,j*11.6,14,0,1.5,15,35);
      for(let k=0;k<6;k++)p.box(P.cream,j*11.6,20+2*k,0,1.7,2.5,36-k*5);
    }
    for(const y of [7,19,31])p.box(P.cream,0,y,0,49,2,y===31?5:36);
  }
  if(C.installed(owner,4)){
    const p=at(361,119,-Q);
    p.drum(P.wood,0,14,0,27,13,14);
    for(const h of [5,20,26])p.drum(P.cream,0,h,0,2,14.6);
    p.drum(P.teal,0,32,0,12,16,2);p.ball(P.amber,0,39,0,2.8);
    p.box(P.oak,0,9,14,9,14,4);
    for(const x of [-10,9])p.ball(P.wheat,x,5,14,5,7,5,1.4);
  }
  if(C.installed(owner,5)){
    const p=at(423,220,-Q);
    p.box(P.cream,0,11,0,32,22,26,1);
    for(let i=0;i<6;i++)p.box(P.tile,0,22+i*2,0,36,3,31-i*5,.7);
    p.box(P.teal,-8,9,13,9,17,2);
    p.box(P.tile,6,13,13,4,12,2);p.box(P.tile,6,13,13,11,4,2);
  }
  if(C.installed(owner,6)){
    const p=at(103,216,-Q);
    for(const x of [-29,29]){
      for(const z of [-13,13])p.drum(P.oak,x,14,z,28,1.5);
      p.box(P.wine,x,27,0,4,6,30);
      for(let j=-2;j<=2;j++)p.box(P.cream,x,27,j*6,4.2,4.5,3);
    }
  }
  if(C.installed(owner,7)){
    const p=at(276,96,Q);
    p.drum(P.cream,0,9,0,18,13);
    p.ball(P.lake,0,19,0,13,14,13);
    for(const h of [3,17,22])p.drum(P.amber,0,h,0,2,13.5);
    p.drum(P.teal,0,32,0,5,6);p.ball(P.amber,0,36,0,3.5);
  }
  if(C.installed(owner,8)){
    const p=at(285,291,Q);
    p.box(P.oak,0,6,0,31,12,23,1);p.box(P.cream,0,13,0,33,3,24,.6);
    p.drum(P.amber,0,19,0,10,7,3);p.drum(P.wheat,0,28,0,12,5,12);
    p.drum(P.amber,0,35,0,3,12);
    for(const x of [-1,1]){
      p.box(P.amber,x*14,31,0,9,2,3);
      p.box(P.amber,x*17,27,0,2,9,3);
      p.box(P.amber,x*12,23,0,11,2,3);
    }
  }
  // The shield plaque gains one brass star per victory, then a gilded rim.
  if(owner.shields){
    const p=at(249,290,-Q);
    p.box(P.oak,0,13,0,4,26,4);
    for(let i=0;i<6;i++){
      const w=24-Math.max(0,i-2)*5;
      p.box(owner.shields>=5?P.amber:P.oak,0,32-i*4,0,w,4.4,4,.65);
      p.box(P.teal,0,32-i*4,2.3,w-3,4,1);
    }
    for(let i=0;i<Math.min(3,owner.shields);i++){
      const x=(i-(Math.min(3,owner.shields)-1)/2)*6;
      p.ball(P.wheat,x,27,3,2.5,3,1.5);
      p.box(P.amber,x,27,4,5.6,1.6,1);
    }
    p.box(P.cream,0,19,3,3,6,1.4);
  }
  for(let i=0;i<Math.min(4,flags);i++){
    const p=at(179+i*16,261+i*8,-Q);
    p.drum(P.oak,0,19,0,38,1.3);
    p.ball(P.amber,0,39,0,2.4);
    for(let j=0;j<6;j++)p.box(j===1?P.amber:[P.wine,P.teal,P.tile,P.night][i],6,34-j*2,0,11-Math.max(0,j-2)*3,2.2,1);
  }
}
function decor(owner,tier,day,flags=0){
  const key=[tier,day===8,...owner.decor,'built',...(owner.projects||[]),'flags',flags,'shields',owner.shields||0].join('/');
  if(extras?.key!==key){
    const {border}=C.farmArt;
    const g=world(border.width,border.height,{scale:iso.density,elevation:iso.elevation,ground:()=>0,shadowPlane:true});
    const at=(x,y,...args)=>g.at(x+border.left,y+border.top,...args);
    C.farmArt.ornaments(at,owner.decor,A.tiers[tier]);
    improvements(at,owner,flags);
    if(day===8||tier<3){
      const s=at(215,80,-.09);
      for(const x of [0,140])s.drum(P.oak,x,15,0,30,1.2);
      A.bunting(s.sub(0,29,0),13,140,A.tiers[tier],day===8);
    }
    extras={key,image:g.list.length?g.draw():null};
  }
  return extras.image;
}
C.countyModel={sea,decor,towns,villages,width,height,left,top,build,draw,crowd,shore,riverX,plots,road,ok};
})();
