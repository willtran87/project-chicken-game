// One continuous height field, with all county landmarks in its depth pass.
// Coordinates are projected ground units. One unit covers two raster pixels.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{world,iso,P,hash,noise,makeRng,tree,hedge,flower,fence}=A;
const S=C.seaside,{sea,sand}=S;
const {min,max,abs,floor,hypot,sin,cos,PI}=Math,Q=PI/4;
const width=1680,height=1040,left=-630,top=-520;
const towns={
  yard:{x:0,y:0,name:'Farm'},
  match:{x:608,y:0,name:'Racetrack'},
  league:{x:296,y:-282,name:'League Square'},
  market:{x:-246,y:266,name:'Market'},
  nest:{x:-248,y:-266,name:'Nest'},
  club:{x:332,y:284,name:'Clubhouse'},
  grounds:C.groundsArt.town
};
const villages=['market','nest','club','league'];
// Both levels use the same foot pivots. The close-up scale is baked into
// the terrain. The overview gets an extra enlargement for distant viewing.
const landmarks={
  yard:{x:-137,y:-60,rise:94,focus:1.28,scale:1.62,hit:[180,180]},
  nest:{x:-248,y:-291,rise:91,focus:1.46,scale:1.8,hit:[164,204]},
  market:{x:-246,y:241,rise:87,focus:1.44,scale:1.72,hit:[178,180]},
  club:{x:332,y:259,rise:102,focus:1.34,scale:1.56,hit:[174,198]},
  league:{x:296,y:-314,rise:88,focus:1.34,scale:1.56,hit:[185,170]},
  match:{x:608,y:8,rise:43,focus:1.62,scale:2.25,hit:[96,112]},
  grounds:{x:722,y:263,rise:76,focus:1.3,scale:1.5,hit:[138,146]}
};
const mapSheet={w:296,h:252,columns:4,ox:128,oy:186};
// Each frame packs the Rivals terrace, both grandstands and four trackside
// groups. Rectangles are [world x, y, width, height, sheet x, y] in map units.
const crowd={frames:A.crowdFrames,columns:5,w:348,h:186,tiles:[
  [96,-338,120,92,0,0],[640,-152,228,138,120,0],
  [356,-2,68,48,120,138],[424,43,116,90,0,92],[800,69,88,48,188,138]
]};
const survey=[
  [-246,-228,-137,-173,16],[-137,-173,-92,-198,15],[-92,-198,143,-81,16],
  [-90,-198,27,-257,14],[27,-257,178,-181,14],[178,-181,298,-241,15],
  [-248,-228,-364,-171,14],[-364,-171,-192,-85,14],[-192,-85,-74,-26,16],
  [-74,-26,120,73,19],[120,73,335,-34,18],[336,-34,416,6,14],
  [493,-189,415,-228,14],[493,-189,530,-139,14],[415,-228,296,-244,14],
  [-400,305,-498,255,13],[-498,255,-98,55,19],[-98,55,132,-60,17],
  [-310,161,-160,236,18],[-160,236,-246,309,17],
  [-247,310,-72,394,15],[-72,394,42,337,15],[42,337,166,399,15],
  [166,399,328,322,15],[42,337,248,234,17],[248,234,374,171,16],
  [374,171,516,242,17],[516,242,561,180,16],[561,180,610,161,16],[610,161,690,155,16],[516,242,336,332,17],
  [516,242,541,267,13],
  [373,171,476,119,18],[-262,-62,-455,34,13],[-455,34,-360,81,13]
];
// The fork below the southern bridge has moved to the end of its deck, and the
// lane through the western fields meets a road at both ends. The woods were
// planted round the first survey. They keep their places, and only give way
// where a new lane runs.
const relaid=[[42,337,166,399]],added=[[80,318,110,352,15],[110,352,166,399,15],[-205,-91,-262,-62,13],[-360,81,-255,133.5,13]];
const lay=list=>list.map(([x,y,b,c,r])=>({x,y:y*2,u:b-x,v:2*(c-y),d:(b-x)**2+4*(c-y)**2,r}));
const surveyed=lay(survey),routes=lay([...survey.filter(a=>!relaid.some(b=>b.every((n,i)=>n===a[i]))),...added]);
function road(x,z,lanes=routes){
  let d=80;
  for(const p of lanes){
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
  const bank= (1-u**3.4-v**3.4)*234+(noise(x,z,105,63)-.5)*128+sin(z*.014+x*.022)*11-west**3*148;
  // The southeast headland shelves into the sea beyond the arena fence.
  if(x<500||z<354)return bank;
  const cape=134-hypot(max(0,abs(x-723)-83),max(0,abs(z-574)-81));
  return max(bank,cape+sin(x*.075+z*.032)*6);
}
function shore(x,z){
  const lake=Math.sqrt((x-213)**2+(z-296)**2)-100;
  const creek=abs(x-riverX(z/2))-19-4*cos(z*.018);
  return min(coast(x,z),creek,lake)+(noise(x,z,18,73)-.5)*10;
}
// Sandy coves alternate with the earth banks. The width is measured from the
// waterline to the grass and closes before the mouths of the creek.
function beach(x,z){
  const n=noise(x,z,128,211)*.72+noise(x,z,47,212)*.28;
  const t=max(0,min(1,(n-.47)/.14)),m=max(0,min(1,(abs(x-riverX(z/2))-66)/38));
  return coast(x,z)>80?0:36*t*t*(3-2*t)*m;
}
// Dawn mist thins out over the open sea.
const mist=(x,z)=>max(0,min(1,(coast(x,z)+70)/90));
const onSand=(x,y,pad=0)=>shore(x,y*2)<beach(x,y*2)+pad;
// Roads used by travellers, end to end, and the start, heading and number of
// planks of each bridge. Both ends of a deck rest on a bank and on a road.
const tours=[
  // In a square, keep clear of the two visitors who forage there.
  [[-246,-228],[-212,-222],[-172,-201],[-154,-191],[-150,-180],[-137,-173],[-91,-198],[27,-257],[36,-252.5],[126.5,-207.2],[181,-184],[193,-193],[198,-203],[196,-214],[209,-224],[269,-226],[290,-236]],
  [[120,73],[198,33],[277,-6],[335,-34],[330,-82],[372,-112],[440,-130],[526,-141],[493,-189],[415,-228],[312,-238]],
  [[-246,310],[-196,316],[-166,332],[-153,345],[-150,355],[-72,394],[-24,370],[72,322],[80,318],[110,352],[166,399],[236,362],[244,351],[256,340],[296,338],[320,326]],
  [[374,171],[516,242],[561,180],[610,161],[690,155]],
  [[-98,55],[-310,161],[-498,255],[-400,305],[-372,321],[-342,332],[-318,323],[-246,312]],
  [[-248,-228],[-298,-222],[-329,-206],[-340,-190],[-344,-180],[-364,-171],[-192,-85],[-84,-31]],
  [[-205,-91],[-262,-62],[-455,34],[-360,81],[-255,133.5],[-310,161],[-160,236]],
  [[-92,-198],[95,-105]]
];
const bridges=[[36,-252.5,-Q,16],[-24,370,Q,17],[198,33,Q,14]];
const harbour={x:-478,y:372,yaw:-3*Q},beacon={x:880,y:-262};
const plots=[[-434,-123,7,7,1],[-396,-55,20,18,0],
  [-494,110,6,6,2],[-450,96,10,9,0],[111,-368,10,9,0],[-105,-376,7,6,1],
  [175,226,5,4,2],[640,-234,8,8,1],[735,-203,18,19,0],
  [862,-174,6,6,2],[115,-132,4,4,2],[-166,148,16,15,0]];
const track=C.trackArt.ground('Neutral');
function rail(x,z){
  const u=(x-608+z-16)*Math.SQRT1_2,v=(z-16-x+608)*Math.SQRT1_2;
  return Math.sqrt(max(0,abs(u)-116)**2+v*v);
}
// Unified physical-clearance check used by county-model, pasture, village, league-art, landscape & ambience.
// The farmyard's own trails taper into the county road on their way out west.
// Where two lanes run side by side they become one, with no thread of grass
// left in between.
function lane(x,z){
  const y=z/2,d=road(x,z);
  if(abs(x)>222||y<-162||y>138)return d;
  const trail=C.farmArt.trail(x+272,z+320)+max(0,-x-190)**2*.05,near=max(0,1-abs(d-trail)/36);
  return min(d,trail)-near*near*11;
}
function free(x,y,padShore,padRoad,lanes){
  if(C.groundsArt.inside(x,y))return false;
  if(shore(x,y*2)<padShore)return false;
  if(road(x,y*2,lanes)<padRoad)return false;
  if(abs(x)<222&&y>-154&&y<138&&C.farmArt.trail(x+272,(y+160)*2)<padRoad)return false;
  if(x>292&&abs(y)<179&&abs(rail(x,y*2)-104)<48+padRoad)return false;
  return true;
}
// How wide a plant is at its foot and at its top, and how far up the picture
// its leaves begin and end, all for a plant of size 1.
const crowns={tree:[23,17,7,45],pine:[21,5,7,45],hedge:[11,9,-1,14]};
// A plant below a lane can stand on grass and still hide the lane behind it.
// Its leaves may touch the edge, but the middle has to stay in sight.
function overhangs(x,y,size,kind){
  const [foot,head,low,high]=crowns[kind];
  let hidden=0;
  for(let v=low*size;v<high*size;v+=3){
    const half=(foot+(head-foot)*(v-low*size)/(high-low)/size)*size;
    for(let u=-half;u<half;u+=3)if(lane(x+u,2*(y-v))<-7&&++hidden>2)return true;
  }
  return false;
}
// Nothing grows up where a lane used to be, either.
const ok=(x,y,padShore=8,padRoad=5)=>free(x,y,padShore,padRoad,surveyed)&&free(x,y,padShore,padRoad,routes)&&lane(x,y*2)>1;
function build(crowdFrame,overview,fair){
  // Keep woodland placement independent of the crops it surrounds.
  const crops=makeRng(10581),rng=makeRng(3988525705),grounds=[];
  function ground(x,z,bank,drop){
    const speck=hash(floor(x*.78),floor(z*.75),64);
    if(drop>6.85){
      // Shelve into open water before the edge of the atlas on every side.
      const rim=max(0,1-min(x-left,left+width-x,z/2-top,top+height-z/2)/58);
      return S.shallows(x,z,-bank+rim*rim*110,beach(x,z))??sea(x,z);
    }
    const lip=bank<50?beach(x,z):0;
    if(lip>7&&bank<lip+2.5){
      const fine=noise(x,z,7,47),t=bank/lip+(noise(x,z,15,215)-.5)*.34;
      if(t>.93&&fine>.4||t>1.08)return iso.grass[fine>.66?5:3];
      if(bank<2.2)return sand[2];
      return sand[t<.2?3:speck>.965?2:speck<.03?7:4+Math.round(t*.9+(fine-.5)*1.5)];
    }
    if(drop>.05)return P.oak[drop>4?1:speck<.3?4:3];
    if(bank<2)return iso.grass[6];
    if(bank<4)return iso.grass[2];
    const y=z/2,nearTrack=x>292&&abs(y)<179;
    if(nearTrack&&rail(x,z)<181)return track(x-336,z+320,bank,drop);
    if(C.groundsArt.inside(x,y)){
      const tile=C.groundsArt.surface(x-towns.grounds.x,z-2*towns.grounds.y,speck);
      if(tile!=null)return tile;
    }
    for(const town of grounds){
      const u=x-town.x,v=z-town.y*2;
      if(abs(u)>219||abs(v)>229||abs(u)+abs(v)*.45>251)continue;
      if(town.road(u,v)<-1)return town.ground(u,v,100,0);
    }
    const broad=noise(x,z,34,11),fine=noise(x,z,7,47);
    let dist=lane(x,z);
    if(nearTrack)dist=min(dist,abs(rail(x,z)-196)-10);
    dist+=(fine-.5)*8+(broad-.5)*9;
    // Sunny hay meadows and cooler hollows vary the green over long distances.
    const meadow=(noise(x,z,190,301)-.5)*2.5+(noise(x,z,71,302)-.5)*1.3;
    if(dist<0)return iso.path[dist>-2?2:dist>-3.5?3:4+(speck>.93?2:fine>.6?1:0)];
    if(dist<1.5)return iso.grass[6];
    return iso.grass[max(1,min(7,floor(1.55+broad*3+fine*1.9+speck*.57+meadow)))];
  }
  const g=world(width,height,{ground,shore,beach,scale:iso.density,elevation:iso.elevation});
  const {at}=g;
  const size=id=>overview===id||overview===true?landmarks[id].scale:landmarks[id].focus;
  // Leave out a tree whose crown would hide a bridge or somebody's towel.
  const shown=towels().map(b=>[b.x,b.y]);
  for(const [x,y,yaw,planks] of bridges)for(let l=0;l<=planks*8;l+=8)shown.push([x+l*cos(yaw),y-l*sin(yaw)/2]);
  const covers=(x,y)=>shown.some(([u,v])=>abs(u-x)<42&&y>v&&y-v<88);
  const hides=(x,y,size=1,kind='tree')=>covers(x,y)||overhangs(x,y,size,kind);
  function region(x,y,id){
    return {
      at:(u,v,...args)=>at(x+u,y+v,...args),
      list:g.list,crowdFrame,landmark:size(id),
      ok:(lx,ly,ps,pr)=>ok(x+lx,y+ly,ps,pr),
      okWorld:(wx,wy,ps,pr)=>ok(wx,wy,ps,pr),hides,
      shore:(lx,ly)=>shore(x+lx,(y+ly)*2)
    };
  }
  C.farmArt.build(3,1,[],iso.density,false,region(-272,-160,'yard'));
  C.trackArt.venue(3,1,'Neutral',iso.density,region(336,-160,'match'));
  for(const id of villages){
    const {x,y}=towns[id];
    grounds.push({x,y,...C.village.square(id,false,region(x,y,id))});
  }
  // The farm draws its own bridge.
  for(const [x,y,yaw,planks] of bridges.slice(0,2))C.farmArt.bridge(at(x,y,yaw),planks);
  C.groundsArt.build(at,size('grounds'),(x,y)=>road(x,y*2)>9);
  for(const [x,y,n,m,kind] of plots){
    C.farmArt.garden(at(x,y,Q),n,m,kind,crops);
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
  const grove=[],moved=[];
  for(let i=0;i<1200;i++){
    const x=left+width*rng(),y=top+height*rng();
    if(clearing(x,y)||!free(x,y,14,10,surveyed)||planted(x,y))continue;
    if(grove.some(([u,v])=>abs(u-x)+abs(v-y)*1.6<30))continue;
    grove.push([x,y]);
    const size=rng();
    if(!ok(x,y,14,10)||x>524&&x<941&&y>140&&y<416)continue;
    if(onSand(x,y,9)||abs(x-beacon.x+16)<58&&abs(y-beacon.y)<30||abs(x-harbour.x)<40&&abs(y-harbour.y)<26)continue;
    if(i%4===1)hedge(at(x,y,0,.8+size*.8),129+i);
    else{
      const k=.9+size*.64,pine=i%3===0||y<-346;
      if(covers(x,y))continue;
      if(overhangs(x,y,k,pine?'pine':'tree'))moved.push([x,y,k,i,pine]);
      else tree(at(x,y,0,k),i+7,pine,i%5===0);
    }
  }
  // A tree that would hide a lane steps back to the nearest open grass where
  // nothing stands behind it. These go in last, so the rest of the wood stays.
  const behind=(x,y,k)=>g.list.some(({center:[u,h,v]})=>h>3&&abs(u-x)<25*k&&v/2<y&&v/2-h*.87>y-49*k);
  for(const [x,y,k,i,pine] of moved)for(let j=0;j<120;j++){
    const r=16+floor(j/12)*8,u=x+cos(j*PI/6)*r,v=y+sin(j*PI/6)*r*.7;
    if(!ok(u,v,14,10)||clearing(u,v)||planted(u,v)||onSand(u,v,9)||hides(u,v,k,pine?'pine':'tree'))continue;
    if(grove.some(([a,b])=>(a!==x||b!==y)&&abs(a-u)+abs(b-v)*1.6<34)||behind(u,v,k))continue;
    grove.push([u,v]);tree(at(u,v,0,k),i+7,pine,i%5===0);
    break;
  }
  for(let j=0;j<4240;j++){
    const x=left+width*rng(),y=top+height*rng(),bank=shore(x,2*y);
    if(abs(x)<255&&abs(y)<148||rail(x,y*2)<171)continue;
    if(bank<-10&&bank>-48&&j%4===0){
      const s=at(x,y,0,.7+rng()*.4,-6.6);
      if(coast(x,2*y)<30)continue;
      s.drum(P.moss,0,0,0,1,5);
      if(j%8)for(let i=0;i<6;i++)s.ball(P.pink,2*cos(i),2,2*sin(i),1.8,1.7,1.5,1);
    }
    if(!free(x,y,5,4,surveyed)||planted(x,y)||grounds.some(t=>abs(x-t.x)<217&&abs(y-t.y)<100&&t.road(x-t.x,(y-t.y)*2)<3))continue;
    const s=at(x,y,0,.58+rng()*.61);
    if(onSand(x,y,1))continue;
    const before=g.list.length;
    if(j%4===0)flower(s.sub(0,0,0,0,.25+rng()*.15),j%8?P.pink:P.white);
    else for(let k=-1;k<2;k++)s.ball(j%2?P.moss:P.lime,k*1.45,1,0,.64,1.4+rng()*1.5,.61,.87,-k*.53);
    if(!ok(x,y,5,4))g.list.length=before;
  }
  if(fair)lanterns(at);
  coastline(at,planted,(x,y)=>grounds.some(t=>abs(x-t.x)<217&&abs(y-t.y)<100&&t.road(x-t.x,(y-t.y)*2)<3));
  return g;
}
// Paper lanterns go up on Fair night: along the yard fence, round the outer
// rail of the racetrack and across the market, where no street lamps stand.
function lanterns(at){
  const posts=[[-10,-83],[88,-35],[-225,23],[-112,-28],[-122,78],[-32,120],[38,120],[115,80],[193,39],[134,-14],
    [-330,216],[-164,216],[-350,262],[-140,262],[-292,300],[-200,300],
    [440,262],[560,300],[640,268],[700,306],[610,330],[500,330],[-34,-196],[110,-168]];
  for(let i=0;i<14;i++){
    // A post every so often on a ring just outside the rail.
    const a=i/14*PI*2,u=cos(a)*176+Math.sign(cos(a))*116*(abs(cos(a))>.2?1:0),v=sin(a)*176;
    posts.push([608+(u-v)*Math.SQRT1_2,8+(u+v)*Math.SQRT1_2/2]);
  }
  posts.forEach(([x,y],i)=>{
    if(crowd.tiles.some(([a,b,w,h])=>x>a&&x<a+w&&y>b&&y<b+h))return;
    const s=at(x,y);
    s.drum(P.oak,0,13,0,26,1.1);s.beam(P.oak,[-.4,25,0],[6.5,25.6,0],1.1);
    s.drum(P.oak,6,23.4,0,1.4,1.7);
    s.ball([P.amber,P.tile,P.amber,P.violet][i%4],6,19.4,0,3.5,4.1,3.5,3.9);
    s.ball(P.cream,6,19.6,2.9,1.9,2.3,1.1,6);
  });
}
// Drifts of one wildflower at a time, driftwood coves, rocks in the surf and
// two landmarks. A separate sequence leaves the established groves in place.
function coastline(at,planted,paved){
  const rng=makeRng(77120);
  for(let i=0;i<46;i++){
    const x=left+width*rng(),y=top+height*rng(),mat=[P.pink,P.white,P.violet,P.hay,P.tile][i%5];
    for(let j=0;j<26;j++){
      const a=rng()*PI*2,r=Math.sqrt(rng())*34,u=x+cos(a)*r*1.5,v=y+sin(a)*r*.6,k=.2+rng()*.15;
      if(!ok(u,v,6,5)||onSand(u,v,3)||planted(u,v)||paved(u,v)||rail(u,v*2)<176||abs(u)<255&&abs(v)<148)continue;
      flower(at(u,v,0,k),mat);
    }
  }
  strand(rng,(x,y,size,i)=>S.rock(at(x,y,0,.3+size*.62,-6.5),i),(x,y,sink,turn,n)=>{
    const s=at(x,y,0,1,-sink);
    if(n%4===1){
      // The bird that lies here is alive. See `towels`.
      S.parasol(s,[P.tile,P.teal,P.pink][n%3]);
      S.towel(s.sub(-13,0,7,.5,.9),n%3?P.wine:P.teal);
    }else if(n%4===2)S.rowboat(s.sub(0,1,0,turn,.86),n%8===2?P.teal:P.wine,false);
    else if(n%4===3){S.castle(s.sub(0,0,0,.4,.8));S.towel(s.sub(16,0,3,.9,.8),P.pumpkin)}
    else{
      s.beam(P.wood,[-9,1.4,2],[10,2,-3],2.6,2.6,1.1);s.beam(P.wood,[1,2,-1],[5,6,3],1.6,1.6,.7);
      S.rock(s.sub(14,0,4,0,.4),n);
    }
  });
  S.lighthouse(at(beacon.x,beacon.y));
  const quay=at(harbour.x,harbour.y,harbour.yaw);
  S.pier(quay,9);
  S.trawler(quay.sub(58,-6.6,-25,.05),P.teal,0);
  S.rowboat(quay.sub(62,-6.6,20,.1,.9),P.pumpkin);
}
// Rocks in the surf, and every cove with room to sit down.
function strand(rng,rock,cove){
  const coves=[];
  for(let i=0;i<2600;i++){
    const x=left+width*rng(),y=top+height*rng(),z=y*2,bank=shore(x,z),turn=rng()*6.28,size=rng();
    if(coast(x,z)>60||abs(x-harbour.x)<150&&y>harbour.y-34)continue;
    const lip=beach(x,z);
    if(bank<-7&&bank>-30&&lip<9&&i%3===0)rock(x,y,size,i);
    if(lip<26||bank<11||bank>lip-7||coves.some(([u,v])=>hypot(u-x,(v-y)*2)<74))continue;
    coves.push([x,y]);
    // The Nest's wheat grows over the first one, so use the sand to the north.
    const [u,v]=coves.length>1?[x,y]:[-467,-372];
    cove(u,v,7*(1-shore(u,v*2)/beach(u,v*2)),turn,coves.length);
  }
}
// How far the sand has dropped below the grass.
const sink=(x,y)=>{const lip=beach(x,y*2);return lip>7?7*max(0,min(1,1-shore(x,y*2)/lip)):0};
// Where somebody lies on a towel beside a parasol, for the live birds.
// A straight way over the sand to where it is wet, about a dozen steps off. It
// does not pass behind the parasol, which stands to the right of the towel.
function paddle(x,y){
  let best=null;
  for(let i=0;i<24;i++){
    const a=i*PI/12,u=cos(a),v=sin(a)/2;
    for(let d=4;d<=52;d+=2){
      const px=x+u*d,py=y+v*d,bank=shore(px,py*2);
      if(abs(px-x-13)<20&&py<y-2.5||bank<2||bank>beach(px,py*2)+4)break;
      if(d<14||bank>6)continue;
      const cost=abs(d-28)+bank;
      if(!best||cost<best.cost)best={u,v,length:d,cost};
    }
  }
  return best;
}
let laid=null;
function towels(){
  if(laid)return laid;
  const rng=makeRng(77120);laid=[];
  // The wildflowers in `coastline` come first in this sequence.
  for(let i=0;i<46*80;i++)rng();
  strand(rng,()=>{},(x,y,drop,turn,n)=>{if(n%4===1)laid.push({x:x-13,y:y+3.5,drop:drop-1,walk:paddle(x-13,y+3.5)})});
  return laid;
}
function draw(view){return build().draw({origin:[left+width/2,0,top*2+height],...view})}
let extras;
// Persistent buildings occupy the margins outside the flock's walking diamond.
// Painted with the same camera, materials and contact shadows as the base pasture.
const built=(o,i)=>!!o.projects?.includes(i);
function improvements(at,owner,flags){
  if(built(owner,0)){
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
  if(built(owner,1)){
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
  if(built(owner,2)){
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
  if(built(owner,3)){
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
  if(built(owner,4)){
    const p=at(361,119,-Q);
    p.drum(P.wood,0,14,0,27,13,14);
    for(const h of [5,20,26])p.drum(P.cream,0,h,0,2,14.6);
    p.drum(P.teal,0,32,0,12,16,2);p.ball(P.amber,0,39,0,2.8);
    p.box(P.oak,0,9,14,9,14,4);
    for(const x of [-10,9])p.ball(P.wheat,x,5,14,5,7,5,1.4);
  }
  if(built(owner,5)){
    const p=at(423,220,-Q);
    p.box(P.cream,0,11,0,32,22,26,1);
    for(let i=0;i<6;i++)p.box(P.tile,0,22+i*2,0,36,3,31-i*5,.7);
    p.box(P.teal,-8,9,13,9,17,2);
    p.box(P.tile,6,13,13,4,12,2);p.box(P.tile,6,13,13,11,4,2);
  }
  if(built(owner,6)){
    const p=at(103,216,-Q);
    for(const x of [-29,29]){
      for(const z of [-13,13])p.drum(P.oak,x,14,z,28,1.5);
      p.box(P.wine,x,27,0,4,6,30);
      for(let j=-2;j<=2;j++)p.box(P.cream,x,27,j*6,4.2,4.5,3);
    }
  }
  if(built(owner,7)){
    const p=at(276,96,Q);
    p.drum(P.cream,0,9,0,18,13);
    p.ball(P.lake,0,19,0,13,14,13);
    for(const h of [3,17,22])p.drum(P.amber,0,h,0,2,13.5);
    p.drum(P.teal,0,32,0,5,6);p.ball(P.amber,0,36,0,3.5);
  }
  if(built(owner,8)){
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
// Champions who have retired stand on the roofs in copper, as large as life.
// The barn, the mill and the silo are already in the picture underneath. Here
// they only hide what is behind them and catch what falls on them.
const roost=1.279,ghost=list=>{for(const o of list)o.ghost=true};
function statues(at,list,hall,glow){
  const barn=at(135,100,Q,1.04*roost),mill=at(407,114,-.38),silo=at(195+54*(roost-1),96,-.42,.94);
  C.farmArt.barn(barn);C.farmArt.windmill(mill);C.farmArt.silo(silo);
  ghost(list);
  const perches=[[barn.sub(0,67,31),1.1,.36],[mill.sub(0,95,0),1.25,.44],[barn.sub(0,67,-37),1.1,.36],[silo.sub(0,78,0),1.2,.46]];
  for(const [i,b] of hall.entries()){
    const [s,yaw,k]=perches[i];
    s.drum(P.slate,0,7,0,14,1);s.ball(P.slate,0,1,0,2.6,1.6,2.6);
    for(const [x,z] of [[9,0],[0,9]])s.beam(P.slate,[-x,10,-z],[x,10,z],1.1);
    const from=list.length;
    s.sub(0,14,0,yaw,k).chicken(b,{action:'leap',frame:i%2?5:4,frames:8});
    for(const o of list.slice(from)){o.color=P.amber;o.value=(o.value||0)*.3+glow}
  }
}
// One cup by the barn door for every title.
function cups(at,n){
  for(let i=0;i<min(5,n);i++){
    const s=at(177+i*11,147+i*5.5,Q,1);
    s.drum(P.oak,0,1.4,0,2.8,4.8);s.drum(P.amber,0,4.8,0,5,1.2);s.drum(P.amber,0,10.4,0,7,3,5.2);
    for(const e of [-1,1])s.beam(P.amber,[e*5,12.4,0],[e*7,9.4,0],1.2);
    s.ball(P.amber,0,13.4,0,4.8,1.2,4.8,1.4);
  }
}
const noonSun=[-.65,-.71,.29];
function dress(owner,tier,day,flags,line,titles,hall){
  const {border}=C.farmArt,layer=(high=border.height)=>{
    const g=world(border.width,high,{scale:iso.density,elevation:iso.elevation,ground:()=>0,shadowPlane:true,fineShadow:true});
    return {g,at:(x,y,...args)=>g.at(x+border.left,y+border.top,...args)};
  };
  const {g,at}=layer();
  C.farmArt.ornaments(at,owner.decor,A.tiers[tier]);
  improvements(at,owner,flags);cups(at,titles);
  // Strung clear of the silo and the sails, and high enough to read.
  const s=at(231,79,-.09);
  for(const x of [0,121])s.drum(P.oak,x,19,0,38,1.4);
  // Too thin to shade the grass. Only the posts cast a shadow.
  const strung=g.list.length;
  A.seasonRope(s.sub(0,37,0),line,121,day===8);
  for(const part of g.list.slice(strung))part.noCast=true;
  const image=g.draw(),ctx=image.getContext('2d');
  if(hall.length&&ctx){
    const top=layer(384),now=C.daylight.now;
    statues(top.at,top.g.list,hall,now==='night'?.75:now==='dusk'?.45:.2);
    ctx.drawImage(top.g.draw(C.daylight.hours[now]?{reach:330,thin:30}:{light:C.barnArt.scenes.noon,sun:noonSun,reach:330,thin:30}),0,0);
  }
  return image;
}
// What a farm has earned, drawn away from the page. The last picture stays up
// until `then` says that the next one has come.
let decorNotify=null,decorWant='';
function decor(owner,tier,day,flags=0,line=[],hour=null,hall=[],then){
  const farm={decor:owner?.decor||[],projects:owner?.projects||[],shields:owner?.shields||0},faces=hall.slice(0,4).map(C.studio.likeness);
  const args=[farm,tier,day,flags,line,owner?.titles||0,faces],key=hour+JSON.stringify(args);
  decorWant=key;
  if(then)decorNotify=then;
  if(extras?.key===key)return extras.image;
  const farmId=[C.ui?.slot,C.ui?.s?.seed].join(),keep=image=>{
    const prev=extras?.image;
    extras={key,image,farmId};
    if(decorNotify&&decorNotify!==then)decorNotify();
    if(prev&&prev!==image)prev.close?.();
  };
  if(!then||!C.studio.order('decor'+key,'decor',()=>args,image=>{
    if(!image)return;
    if(key!==decorWant){image.close?.();return}
    if(extras?.key!==key){
      const prev=extras?.image;
      extras={key,image,farmId};
      then();
      if(decorNotify&&decorNotify!==then)decorNotify();
      if(prev&&prev!==image)prev.close?.();
    }else if(extras.image!==image){
      image.close?.();
    }
  },'next',hour))keep(C.daylight.within(hour,()=>dress(...args)));
  return extras?.farmId===farmId?extras.image:null;
}
C.countyModel={sea,beach,coast,mist,harbour,beacon,tours,bridges,sink,towels,decor,dress,towns,villages,landmarks,mapSheet,width,height,left,top,build,draw,crowd,shore,riverX,plots,road,ok};
})();
