// Everything that travels across the county map: neighbours and hay carts on
// the roads, boats round the coast, whales, surf, balloons, clouds and the
// lighthouse beam. Positions depend only on the ambience clock, so a pause or
// a test can stop at any instant. Purely cosmetic. Never reads or writes a save.
(() => {
'use strict';
const C=CTL,M=C.countyModel,S=C.seaside,{P,makeRng,hash,noise}=C.countyArt;
const {left,top,width,height,tours,bridges,coast,riverX,beach,harbour,beacon,shore,sink}=M;
const {birdView,footX,footY,density}=C.farmArt;
const {sin,cos,PI,abs,min,max,floor,round,hypot,atan2}=Math,TAU=PI*2;
const snap=n=>round(n*density)/density,cap=(x,a,b)=>max(a,min(b,x));
const wrap=(n,m)=>((n%m)+m)%m;

// Everything here is modelled in the background by the studio, from a name and
// plain values. Whoever has a `slot` keeps their last picture until the next
// is ready. Where there is no studio, a first picture is made on the spot.
const shelf=C.studio.shelf('life',900,(name,...args)=>models[name](...args),true);
let made=0;
function sprite(slot,...args){
  return shelf.get(args.join(),()=>{made++;return args},slot,true);
}
const grounded={ground:()=>0,shadowPlane:true,fineShadow:true};
const afoot=(w,h,foot,yaw,build)=>S.model(w,h,foot,yaw,build,{...grounded,room:30});
// Water swallows all but the start of a shadow.
const afloat=(w,h,foot,yaw,build)=>S.model(w,h,foot,yaw,build,{...grounded,reach:w*.24});

// Every model on the map. Each picture depends only on the values given here.
const models={
  bird:(look,yaw,action,frame)=>birdView(looks[look],yaw*TAU/angles,action,frame),
  cart:(load,yaw,turn)=>afoot(66,56,34,yaw*TAU/angles-PI/2,s=>wagon(s,loads[load],-turn*PI/9)),
  chick:(yaw,step)=>afoot(22,20,13,yaw*TAU/angles,s=>chick(s,step?1:-1)),
  boat(i,yaw,lean){
    const v=fleet[i],sloop=v.kind==='sloop',[w,h,foot]=hulls[v.kind];
    return afloat(w,h,foot,yaw*TAU/turns,s=>{
      const b=s.sub(0,-1.4,0,0,.88);
      if(sloop)S.sloop(b,v.mat,v.stripe,lean?.036:-.022,v.crew);else S.trawler(b,v.mat,v.crew);
    });
  },
  whale:(way,rise)=>afloat(86,52,34,way>0?0:PI,s=>whale(s,rise)),
  fluke:(way,rise)=>afloat(46,44,32,(way>0?0:PI)+.5*way,s=>fluke(s,rise)),
  dolphin:(way,q)=>afloat(34,40,31,way>0?0:PI,s=>dolphin(s,q)),
  balloon:(style,turn)=>S.model(56,98,88,0,s=>balloon(s,style,turn*PI/18))
};

// ---- Roads ---------------------------------------------------------------
// Distances are measured on the ground, where one screen unit down is two.
const measured=tours.map(points=>{
  const at=[0];
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[c,d]=points[i];
    at.push(at[i-1]+hypot(c-a,2*(d-b)));
  }
  return {points,at,length:at[at.length-1]};
});
function along(road,s){
  const {points,at}=road;
  let i=1;
  while(i<at.length-1&&at[i]<s)i++;
  const f=cap((s-at[i-1])/(at[i]-at[i-1]),0,1),[a,b]=points[i-1],[c,d]=points[i];
  return [a+(c-a)*f,b+(d-b)*f];
}
// The bridge decks rise between their two banks.
function lift(x,y){
  for(const [u,v,yaw,planks] of bridges){
    const a=x-u,b=(y-v)*2,l=a*cos(yaw)-b*sin(yaw),side=a*sin(yaw)+b*cos(yaw),end=planks*8+5;
    if(l>-5&&l<end&&abs(side)<26)return (2.6+6*max(0,sin(l/8*PI/planks)))*.866*min(1,(l+5)/9,(end-l)/9);
  }
  return 0;
}
const looks=[
  {sex:'H',color:0,comb:0,tail:1,scarf:3},{sex:'R',color:1,comb:1,tail:2,scarf:5},
  {sex:'H',color:3,comb:2,tail:0,scarf:0},{sex:'R',color:2,comb:0,tail:1,scarf:2},
  {sex:'H',color:1,comb:1,tail:2,scarf:7},{sex:'H',color:0,comb:2,tail:0,stripe:1,scarf:1}
].map(b=>({stripe:0,owner:0,...b}));
// [tour, start offset, speed, look, kind]. Oncoming traffic keeps to its side.
const traffic=[
  [0,.04,17,0,'family'],[0,.46,24,3,'walk'],[0,.78,15,1,'cart',P.hay],
  [1,.12,16,1,'cart',P.hay],[1,.38,26,4,'walk'],[1,.66,21,5,'pair'],[1,.9,23,2,'walk'],
  [2,.08,16,3,'cart',P.pumpkin],[2,.55,18,2,'family'],[2,.83,24,4,'walk'],
  [3,.2,21,5,'walk'],[3,.7,16,3,'cart',P.moss],
  [4,.1,16,1,'cart',P.wheat],[4,.42,18,4,'family'],[4,.72,24,0,'walk'],
  [5,.25,22,2,'pair'],[6,.05,20,5,'walk'],[6,.55,17,3,'cart',P.pumpkin],[7,.5,18,0,'family']
];
const loads=[P.hay,P.wheat,P.pumpkin,P.moss];
function wagon(s,load,turn){
  s.box(P.oak,0,5.4,0,23,1.8,11,.4);
  for(let i=0;i<5;i++)s.box(P.wood,0,6.6,(i-2)*2.3,24,1.2,2.1,.2);
  for(const z of [-6,6]){
    s.box(P.wood,0,9.4,z,24.5,2,1,.25);s.box(P.wood,0,12,z,24.5,1.6,1,.25);
    for(const x of [-11,0,11])s.box(P.oak,x,9.6,z,1.4,7.4,1.5,.3);
    for(const x of [-7.4,7.4]){
      const w=s.sub(x,4.3,z*1.2);
      w.drum(P.oak,0,0,0,1.5,4.4,4.4,.4,0,PI/2);
      w.drum(P.dirt,0,0,z*.1,1,3.3,3.3,.2,0,PI/2);
      for(let i=0;i<3;i++)w.box(P.wood,0,0,z*.2,.9,7,.7,.2,turn+i*PI/3);
      w.ball(P.amber,0,0,z*.25,1);
    }
  }
  if(load===P.hay||load===P.wheat){
    for(const [x,y,z] of [[-5.5,10,0],[5.5,10,0],[0,16,0]]){
      s.box(load,x,y,z,10,6.4,9.6,1.3);s.box(P.oak,x,y,z,1,6.9,10,.3);
    }
  }else for(let i=0;i<13;i++){
    s.ball(load,-8+i%5*4,9.6+(i>9?3.4:0)+hash(i,2)*1.2,(i%3-1)*3.1,2.6,2.3,2.6,hash(i,1)-.3);
    if(i%3===0)s.ball(P.leaf,-8+i%5*4,12.6+(i>9?3:0),(i%3-1)*3.1,.8,1.2,.8);
  }
  for(const z of [-3.4,3.4])s.beam(P.wood,[11,6,z],[27,7.4,z*.9],1.1);
  s.beam(P.oak,[26,7.4,-3.4],[26,7.4,3.4],1.1);
}
function chick(s,step){
  s.ball(P.hay,0,3.6,0,2.7,2.6,3.1,.6);s.ball(P.hay,0,6.8,1.9,2.1,2,2,.9);
  s.ball(P.pumpkin,0,6.5,4,.7,.6,1,.8);
  for(const d of [-1,1]){
    s.ball(P.night,d*1.2,7.4,3.3,.42,.5,.42);s.ball(P.wheat,d*2.5,3.9,-.2,.8,1.6,2,.6);
    s.ball(P.pumpkin,d*1.1,.7,step*d*1.3+.5,.7,.7,1.2,.6);
  }
}
let cover=null,covered=false,called=false;
function prepare(SA){
  if(called)return;
  called=true;
  C.studio.sheet('./assets/cover.png',()=>false,source=>{cover=source;covered=!!source});
  // Model a first picture of everything while the page is idle, one at a
  // time, by drawing the whole county somewhere nobody can see.
  const blank=document.createElement('canvas').getContext('2d'),all=()=>true;
  if(!blank)return;
  const later=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:400}):setTimeout(f,60);
  // Sound the depths for the overview while the farm is open: all at once in
  // the background, or in short batches where the page has to do it.
  const queue=[...coastTiles().values()];
  if(C.studio.staffed())tide.next([true,0,queue.splice(0).map((_,i)=>i)]);
  const prepareShore=()=>{
    const start=performance.now();
    while(queue.length&&performance.now()-start<3){
      const tile=queue.pop();
      tile.small??=soundings(tile,2);
    }
    if(queue.length)later(prepareShore);
  };
  if(queue.length)later(prepareShore);
  let cloud=0;
  const next=()=>{
    if(cloud<3)puff(cloud++);
    else{
      made=0;
      balloons(blank,0,.5,all,false,SA);boats(blank,0,all,false);roads(blank,0,.5,all);beachgoers(blank,0,.5,all,()=>{});
      if(!made)return;
    }
    later(next);
  };
  later(next);
}
// Clear everything but open water from a buffer drawn in map units.
function waterOnly(ctx){
  if(!covered)return;
  ctx.globalCompositeOperation='destination-out';
  ctx.drawImage(cover,0,height,width,height,left,top,width,height);
  ctx.globalCompositeOperation='source-over';
}
// Everyone on the roads is drawn on a layer of their own. Then whatever stands
// in front is erased from all of them at once: tree crowns, stalls, lamp posts
// and the near rail of each bridge. One pass keeps the graphics card from
// having to finish each traveller before it can start on the next.
const lane=document.createElement('canvas'),lctx=lane.getContext('2d');
// Buildings stand taller in the overview, so it has a mask of its own.
function onRoads(ctx,list,map){
  if(!list.length)return;
  if(!covered||!lctx){
    for(const [img,x,y,w,h] of list)ctx.drawImage(img,x,y,w,h);
    return;
  }
  const {width:W,height:H}=ctx.canvas,m=ctx.getTransform();
  if(!W||!H)return;
  if(lane.width!==W||lane.height!==H){lane.width=W;lane.height=H}
  // Only touch the parts of the view that have somebody in them. Neighbours
  // share a patch, so that no shadow is laid down twice.
  let patches=[];
  for(const [,x,y,w,h] of list){
    let p=[max(0,floor(x*m.a+m.e)-1),max(0,floor(y*m.d+m.f)-1),min(W,Math.ceil((x+w)*m.a+m.e)+1),min(H,Math.ceil((y+h)*m.d+m.f)+1)];
    if(p[2]<=p[0]||p[3]<=p[1])continue;
    for(let q;q=patches.find(q=>q[0]<p[2]&&p[0]<q[2]&&q[1]<p[3]&&p[1]<q[3]);){
      patches=patches.filter(r=>r!==q);
      p=[min(p[0],q[0]),min(p[1],q[1]),max(p[2],q[2]),max(p[3],q[3])];
    }
    patches.push(p);
  }
  if(!patches.length)return;
  lctx.setTransform(1,0,0,1,0,0);
  lctx.globalCompositeOperation='source-over';
  for(const [x0,y0,x1,y1] of patches)lctx.clearRect(x0,y0,x1-x0,y1-y0);
  lctx.setTransform(m);lctx.imageSmoothingEnabled=false;
  for(const [img,x,y,w,h] of list)lctx.drawImage(img,x,y,w,h);
  for(const [x0,y0,x1,y1] of patches){
    lctx.save();
    lctx.setTransform(1,0,0,1,0,0);
    lctx.beginPath();lctx.rect(x0,y0,x1-x0,y1-y0);lctx.clip();
    lctx.setTransform(m);lctx.globalCompositeOperation='destination-out';
    lctx.drawImage(cover,0,map?height*3:0,width,height,left,top,width,height);
    lctx.restore();
  }
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  for(const [x0,y0,x1,y1] of patches)ctx.drawImage(lane,x0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);
  ctx.restore();
}
const angles=16,yawIndex=(dx,dy)=>wrap(round(atan2(dx,2*dy)*angles/TAU),angles);
function pose(road,s,dir){
  const [x,y]=along(road,s),a=along(road,max(0,s-6)),b=along(road,min(road.length,s+6));
  const dx=(b[0]-a[0])*dir,dy=(b[1]-a[1])*dir,n=hypot(dx,2*dy)||1;
  // Offset to the traveller's right, measured on the ground plane.
  return {x:x-2*dy/n*4.2,y:y+dx/n*2.1,yaw:yawIndex(dx,dy)};
}
function travellers(t,inView){
  const out=[];
  for(let i=0;i<traffic.length;i++){
    const [tour,offset,speed,look,kind,load]=traffic[i],road=measured[tour];
    const trip=road.length/speed,rest=3+i%4,cycle=2*(trip+rest);
    const clock=(t+offset*cycle)%cycle,out1=clock<trip+rest;
    const leg=out1?clock:clock-trip-rest,walking=leg<trip,s=min(leg,trip)*speed;
    const dir=out1?1:-1,here=out1?s:road.length-s;
    const p=pose(road,here,dir);
    if(!inView(p.x,p.y,60))continue;
    const add=(q,part,extra)=>out.push({look,...q,...extra,walking,s,part,t:t+i,id:part+i+(extra?.j??'')+(extra?.look??'')});
    if(kind==='cart'){
      add(pose(road,cap(here+dir*13,0,road.length),dir),'bird');
      add(pose(road,cap(here-dir*13,0,road.length),dir),'cart',{load,tour:i});
    }else{
      add(p,'bird');
      if(kind==='pair')add(pose(road,cap(here-dir*17,0,road.length),dir),'bird',{look:(look+2)%6});
      if(kind==='family')for(let j=0;j<3;j++){
        add(pose(road,cap(here-dir*(16+j*8),0,road.length),dir),'chick',{j});
      }
    }
  }
  return out.sort((a,b)=>a.y-b.y);
}
// Ten frames cover the same stride as the birds in the farmyard. Seen from
// far off, every other one will do.
function portrait(v,skip){
  const every=n=>n-n%skip;
  if(v.part==='bird'){
    const frame=every(v.walking?floor(v.s*10/11.52)%10:floor(v.t*4)%8),action=v.walking?'walk':'idle';
    return sprite(v.id,'bird',v.look,v.yaw,action,frame);
  }
  if(v.part==='cart'){
    const turn=v.walking?floor(v.s/1.6)%3:0;
    return sprite(v.id,'cart',loads.indexOf(v.load),v.yaw,turn);
  }
  const step=v.walking?floor(v.t*7+v.j)%2:0;
  return sprite(v.id,'chick',v.yaw,step);
}
function roads(ctx,t,k,inView,map){
  const list=[];
  for(const v of travellers(t,inView)){
    const img=portrait(v,k<1?2:1),y=v.y-lift(v.x,v.y);
    if(!img)continue;
    const hop=v.part==='chick'&&v.walking&&floor(v.t*7+v.j)%2?1:0;
    const [x0,y0]=v.part==='bird'?[footX,footY]:v.part==='cart'?[33,34]:[11,13+hop];
    // Keep passersby smaller than the flock and its buildings, with their
    // feet on the same road and bridge deck.
    const size=.76;
    list.push([img,snap(v.x-x0*size),snap(y-y0*size),img.width*size/density,img.height*size/density]);
  }
  onRoads(ctx,list,map);
}

// ---- On the beach ----------------------------------------------------------
// Whoever has a towel dozes on it, and now and then goes down for a paddle.
// Out on the islets there is less room, so they stay where they are.
let lounging=null;
function bathers(){
  if(lounging)return lounging;
  lounging=M.towels().map((b,i)=>({...b,look:i*2%6}));
  for(const [kind,x,y] of S.isles){
    if(kind==='palms')lounging.push({x:x+8,y:y+11,drop:0,look:4,islet:true});
    if(kind==='pines')lounging.push({x:x+7,y:y+14,drop:0,look:1,islet:true});
  }
  lounging.forEach((b,i)=>{
    b.at=i*8.3;
    const trip=b.walk?b.walk.length/13:0;
    const go=trip?[['walk',trip,0,1],['interact',2.1,1,1],['cheer',1,1,1],['shake',.95,1,1],['walk',trip,1,0]]:[['interact',1.4,0,0],['cheer',1,0,0]];
    b.day=[['idle',2.4,0,0],...go,['shake',.95,0,0],['nap',4+i%3,0,0],['emote',2,0,0]];
    b.cycle=b.day.reduce((n,a)=>n+a[1],0);
  });
  return lounging;
}
function basking(b,t){
  let s=wrap(t+b.at,b.cycle),i=0;
  while(s>=b.day[i][1]&&i<b.day.length-1)s-=b.day[i++][1];
  const [action,time,from,to]=b.day[i],d=b.walk?(from+(to-from)*s/time)*b.walk.length:0;
  const x=b.x+(b.walk?b.walk.u*d:0),y=b.y+(b.walk?b.walk.v*d:0);
  const out=b.walk&&(to>from||from===1&&to===1),way=out?1:-1;
  return {x,y,action,s,wet:from===1&&to===1,drop:d?sink(x,y):b.drop,
    yaw:b.walk&&(d||action==='walk')?yawIndex(b.walk.u*way,b.walk.v*way):1,
    travel:from===to?0:out?d:b.walk.length-d};
}
// With no time given, everyone is asleep on their towel.
function beachgoers(ctx,t,k,inView,ring,map){
  const list=[],asleep=[];
  for(const [i,b] of bathers().entries()){
    if(b.islet&&!C.county.islands||!inView(b.x,b.y,60))continue;
    const p=t===null?{...b,action:'nap',yaw:1}:basking(b,t),every=k<1?2:1;
    let frame=p.action==='walk'?floor(p.travel*10/11.52)%10:p.action==='interact'?floor(p.s*8.6)%6:p.action==='shake'?floor(p.s*8)%2:p.action==='nap'?0:floor(p.s*4)%8;
    if(p.action!=='shake')frame-=frame%every;
    const img=sprite('towel'+i,'bird',b.look,p.yaw,p.action,frame);
    if(!img)continue;
    const size=.76,y=p.y+p.drop*.866;
    if(p.wet)for(let j=0;j<2;j++){
      const f=(t*.8+j*.5)%1;
      ctx.globalAlpha=(1-f)*.6;ring(p.x,y+1,3+f*8,'#e2fbf7');
    }
    ctx.globalAlpha=1;
    list.push([img,snap(p.x-footX*size),snap(y-footY*size),img.width*size/density,img.height*size/density]);
    if(p.action==='nap'&&t!==null&&k>=1.2)asleep.push([p.x,y]);
  }
  onRoads(ctx,list,map);
  for(const [x,y] of asleep){
    for(let j=0;j<3;j++){
      const f=(t*.34+j*.33)%1,zx=snap(x+11+f*6+sin(f*7)*1.5),zy=snap(y-13-f*20),u=(1+(f>.5))/density;
      ctx.globalAlpha=min(1,(1-f)*2.2);
      for(const [ink,rim] of [['#3b2a4a',u],['#fffbe6',0]]){
        ctx.fillStyle=ink;
        for(const [cx,cy,w] of [[0,0,5],[3,1,1],[2,2,1],[1,3,1],[0,4,5]])ctx.fillRect(zx+cx*u-rim,zy+cy*u-rim,w*u+2*rim,u+2*rim);
      }
    }
    ctx.globalAlpha=1;
  }
}

// ---- Coast and open water --------------------------------------------------
const middle=[190,0];
let sea=null;
function shape(){
  if(sea)return sea;
  // Follow the outside shoreline, without turning into the creek. The water
  // is seven units below the grass, or six on screen.
  const bank=(x,z)=>coast(x,z)+(noise(x,z,18,73)-.5)*10,surf=[];
  let x=middle[0],z=0;
  while(bank(x,z)>0)x+=4;
  const sx=x,sz=z;
  for(let i=0;i<2600;i++){
    let nx=bank(x+2,z)-bank(x-2,z),nz=bank(x,z+2)-bank(x,z-2),n=hypot(nx,nz)||1;
    nx/=n;nz/=n;
    const mouth=abs(x-riverX(z/2))<34;
    if(!mouth)surf.push({x,y:z/2+6});
    x-=nz*4;z+=nx*4;
    for(let k=0;k<2;k++){
      const e=1.5,b=bank(x,z),gx=(bank(x+e,z)-bank(x-e,z))/(2*e),gz=(bank(x,z+e)-bank(x,z-e))/(2*e),g=max(.16,gx*gx+gz*gz);
      x-=cap(b*gx/g,-3,3);z-=cap(b*gz/g,-3,3);
    }
    if(i>60&&hypot(x-sx,z-sz)<5)break;
  }
  // A shipping lane clears the banks, treetops and pier, then is smoothed.
  const N=180,edge=[];
  for(let i=0;i<N;i++){
    const a=i*TAU/N,u=cos(a),v=sin(a)*.62;
    let r=1250;
    while(r>300){
      const px=middle[0]+u*r,py=v*r;
      if(coast(px,py*2)>-4||hypot(px-harbour.x+62,(py-harbour.y-26)*1.6)<84)break;
      r-=8;
    }
    edge.push(r+52+max(0,-sin(a))*26);
  }
  const wide=edge.map((_,i)=>max(...[-6,-4,-2,0,2,4,6].map(d=>edge[(i+d+N)%N])));
  const smooth=wide.map((_,i)=>{let n=0,w=0;for(let d=-9;d<=9;d++){const k=10-abs(d);n+=wide[(i+d+N)%N]*k;w+=k}return n/w});
  const lane=extra=>{
    const points=smooth.map((r,i)=>[middle[0]+cos(i*TAU/N)*(r+extra),sin(i*TAU/N)*.62*(r+extra)]);
    points.push(points[0]);
    const at=[0];
    for(let i=1;i<points.length;i++)at.push(at[i-1]+hypot(points[i][0]-points[i-1][0],2*(points[i][1]-points[i-1][1])));
    return {points,at,length:at[N]};
  };
  return sea={surf,lanes:[lane(0),lane(46)]};
}
// The shore follows Cozywater's wave sequence (github.com/LeanEntropy/cozywater):
// shoaling, broken foam, a sheet running up the sand and a slower return.
// Work in map pixels. Only cells crossed by the coastline need a depth field.
const side=64,tiles=new Map();
let tileList=null;
function coastTiles(){
  if(!tiles.size){
    for(const p of shape().surf){
      for(let y=floor((p.y-38)/side);y<=floor((p.y+38)/side);y++)
        for(let x=floor((p.x-68)/side);x<=floor((p.x+68)/side);x++)
          tiles.set(x+','+y,{x:x*side,y:y*side});
    }
    tileList=[...tiles.values()];
  }
  return tiles;
}
function coastTileList(){
  coastTiles();
  return tileList;
}
function openSea(x0,x1,y0,y1){
  return rim((x0+x1)/2,(y0+y1)/2)>1||shape().surf.some(p=>p.x>x0-68&&p.x<x1+68&&p.y>y0-38&&p.y<y1+38);
}
function soundings(tile,step){
  const cells=[];
  for(let j=0;j<side;j+=step){
    const z=(tile.y+j+step*.5)*2-12,rx=riverX(z/2);
    for(let i=0;i<side;i+=step){
      const x=tile.x+i+step*.5,bank=coast(x,z),mouth=abs(x-rx);
      if(bank>18||bank< -64||mouth<32)continue;
      const d=-bank-(noise(x,z,18,73)-.5)*10;
      if(d< -11||d>56)continue;
      const sand=cap((beach(x,z)-8)/24,0,1);
      if(d<0&&!sand)continue;
      // Longer offshore wavelengths compress as the shelf gets shallower.
      const delay=1.26*Math.log1p(max(0,d)/19);
      const phase=noise(x,z,112,32)*1.25+noise(x,z,29,34)*.17;
      const lace=noise(x,z,5,42)*.72+hash(i,j,43)*.28;
      const strength=cap((mouth-32)/35,0,1)*cap((56-d)/26,0,1);
      cells.push((j*side/step+i)/step,d,delay,phase,sand,lace,strength);
    }
  }
  return new Float32Array(cells);
}
const [wet,film,shallows,shadow,lip,froth]=C.countyArt.ramp('895235 87dacb 60cec0 086e8b 93efda fcfff4');
// One moment of the tide, for any number of tiles side by side on one sheet.
const across=8;
function swash(far,t,ids){
  if(!ids||!ids.length)return null;
  const n=far?side/2:side,sheet=document.createElement('canvas'),all=coastTileList();
  const W=sheet.width=across*n;
  sheet.height=Math.ceil(ids.length/across)*n;
  const sctx=sheet.getContext('2d');
  if(!sctx)return sheet;
  const wash=sctx.createImageData(W,sheet.height),pixels=new Uint32Array(wash.data.buffer);
  for(const [at,id] of ids.entries()){
    const tile=all[id],field=far?(tile.small??=soundings(tile,2)):(tile.large??=soundings(tile,1));
    if(field.length)foam(pixels,at%across*n+floor(at/across)*n*W,W,n,field,t);
  }
  sctx.putImageData(wash,0,0);
  return sheet;
}
function foam(pixels,origin,W,n,field,t){
  for(let i=0;i<field.length;i+=7){
    const d=field[i+1],delay=field[i+2],phase=field[i+3],sand=field[i+4],lace=field[i+5];
    const clock=t/3.6+phase+.08*sin(t*.68+phase*5);
    const age=clock-floor(clock),swell=.76+.24*sin(t*.46+phase*8);
    let ink,alpha;
    if(d<3&&sand){
      // The white lip turns on the beach. A darker tide mark behind it
      // fades with the backwash. Only bare low sand passes the depth mask.
      const run=age<.3?1-((.3-age)/.3)**2:1-((age-.3)/.7)**1.45;
      const edge=d+sand*run*(6+4*swell)+(lace-.5)*2;
      if(edge<0){
        if(age<.3||d< -10*sand)continue;
        ink=wet;alpha=(1-age)*.65;
      }else if(edge<1.2+lace*2.8){
        ink=froth;alpha=.97-.52*age;
      }else{
        ink=d<0?film:shallows;alpha=.46+lace*.28;
        if(lace>.68&&age<.65){ink=froth;alpha=.74}
      }
    }else{
      // The front face darkens just ahead of the crest. Thin strands of
      // foam stay behind it as patches of blue open between them.
      const wave=clock+delay+(lace-.5)*.11;
      const f=wave-floor(wave);
      const energy=swell+.22*sin(phase*13+t*.87+delay*2)-.45;
      if(f>.84){ink=shadow;alpha=(f-.84)*1.15}
      else if(f<.12){
        ink=energy+lace>.69?froth:lip;
        alpha=.32+energy*.72+lace*.28;
      }else if(f<.4&&lace>f+.23){
        ink=lace>f+.49?froth:lip;alpha=(.4-f)*1.96;
      }else continue;
      alpha*=cap(1.35-d/59,.35,1)*cap(energy*2+.45,.08,1);
    }
    const cell=field[i];
    pixels[origin+floor(cell/n)*W+cell%n]=(ink&0xffffff)|(round(255*min(1,alpha)*field[i+6])<<24);
  }
}
const tide=C.studio.feed('surf',(...args)=>swash(...args));
function surf(ctx,t,k,inView,fair){
  // Take in a little more shore than is showing, ready for the next pan.
  const all=coastTileList(),ids=[];
  for(let i=0;i<all.length;i++){
    const tile=all[i];
    if(inView(tile.x+side/2,tile.y+side/2,side*1.5))ids.push(i);
  }
  if(!ids.length)return;
  const now=tide.next([k<1.45,t,ids]);
  if(!now||!now.image)return;
  const [far,,drawn]=now.args,n=far?side/2:side;
  ctx.globalAlpha=fair?.56:1;
  for(const [at,id] of drawn.entries()){
    const {x,y}=all[id];
    if(inView(x+side/2,y+side/2,side/2))ctx.drawImage(now.image,at%across*n,floor(at/across)*n,n,n,x,y,side,side);
  }
  ctx.globalAlpha=1;
}
// Pull uneven horizontal strips from the reflected view. The disturbance
// stays in the water's coordinate system during a pan or a zoom.
let reflected=null;
function mirrored(){
  const hour=C.county?.hour||'noon';
  if(reflected?.hour===hour)return reflected.canvas;
  const canvas=reflected?.canvas||document.createElement('canvas'),g=canvas.getContext('2d'),ink=C.daylight.css(hour);
  canvas.width=width;canvas.height=height;
  if(!g)return canvas;
  g.drawImage(cover,0,-height*2);
  if(ink){
    g.globalCompositeOperation='multiply';g.fillStyle=ink;g.fillRect(0,0,width,height);
    g.globalCompositeOperation='destination-in';g.drawImage(cover,0,-height*2);
  }
  reflected={hour,canvas};
  return canvas;
}
function reflections(ctx,t,k,x0,x1,y0,y1){
  if(!covered||cover.height<height*3)return;
  const mirror=mirrored();
  const lo=max(left,floor(x0)),hi=min(left+width,Math.ceil(x1));
  const step=k<3?3:1;
  if(lo>=hi)return;
  if(k<1.5){
    ctx.globalAlpha=.48;
    ctx.drawImage(mirror,left,top);
    ctx.globalAlpha=1;
    return;
  }
  for(let y=max(top,floor(y0/step)*step);y<min(y1,top+height);y+=step){
    const a=sin(y*.81-t*2.4),b=sin(y*.34+t*1.7);
    const row=cap(y-top+round(a+b),0,height-step);
    ctx.globalAlpha=.65*(.75+.25*a);
    ctx.drawImage(mirror,lo-left,row,hi-lo,step,lo+snap(1.6*b+1.2*a),y,hi-lo,step);
  }
  ctx.globalAlpha=1;
}
const fleet=[
  {lane:0,at:.02,speed:15,way:1,kind:'sloop',mat:P.wine,stripe:P.tile,crew:1},
  {lane:0,at:.36,speed:15,way:1,kind:'trawler',mat:P.teal,crew:2},
  {lane:0,at:.7,speed:15,way:1,kind:'sloop',mat:P.night,stripe:P.amber,crew:4},
  {lane:1,at:.16,speed:20,way:-1,kind:'sloop',mat:P.teal,stripe:P.teal,crew:3},
  {lane:1,at:.52,speed:20,way:-1,kind:'sloop',mat:P.pumpkin,stripe:P.pink,crew:6},
  {lane:1,at:.86,speed:20,way:-1,kind:'trawler',mat:P.wine,crew:5}
];
// Crossings above and below the county keep tall phone screens busy.
const ferries=[[-660,1,17,0],[690,-1,15,3],[-960,-1,19,4],[990,1,18,1],[-1290,1,15,2],[1330,-1,17,5]];
const turns=32,hulls={sloop:[76,84,64],trawler:[68,66,47]};
function boat(ctx,v,x,y,dx,dy,t,night,SA,id){
  const yaw=wrap(round((atan2(dx,2*dy)-PI/2)*turns/TAU),turns);
  const bob=sin(t*1.7+v.at*40),[w,h,foot]=hulls[v.kind];
  const lean=bob>.35?1:0;
  const img=sprite(id,'boat',fleet.indexOf(v),yaw,v.kind==='sloop'?lean:0);
  if(!img)return;
  // Broken, shortened reflections of the sails and cabin below the hull.
  for(let j=1;j<foot-3;j+=3){
    const wave=sin(j*.7-t*2.5)+cos(j*.43+t);
    ctx.globalAlpha=(1-j/foot)*(.25+wave*.055);
    ctx.drawImage(img,0,(foot-j-3)*density,w*density,3*density,
      snap(x-w/2+wave*1.6),snap(y+3+j*.61),w,1.5);
  }
  ctx.globalAlpha=1;
  ctx.drawImage(img,snap(x-w/2),snap(y-foot+bob*.6),w,h);
  if(night&&SA){
    ctx.imageSmoothingEnabled=true;ctx.drawImage(SA.halo,x-20,y-34,40,30);ctx.imageSmoothingEnabled=false;
  }
}
// Keep the wake on the path the hull travelled, even around a headland.
// The narrow bow ripple splits, and the stern churn disperses between it.
function wake(ctx,point,t,speed,night){
  const wash=night?'#85c9de':'#9be7dc',white=night?'#c7e5fa':'#f6fff1';
  for(let i=-7;i<42;i++){
    const back=i*2,[x,y,dx,dy]=point(back),n=hypot(dx,2*dy)||1;
    const age=max(0,back/speed),phase=back-speed*t,fade=1-max(0,i)/42;
    const width=i<0?3.6+Math.sqrt(i+7)*1.43:7.4+age*3.1;
    const w=1+abs(dx)/n*1.7,h=1+abs(dy)*1.4/n;
    for(const sign of [-1,1]){
      const crest=sin(phase*.41+sign)+.7*cos(phase*.77);
      const out=sign*(width+crest*(.38+age*.17));
      const u=snap(x-2*dy/n*out-w/2),v=snap(y+dx/n*out/2);
      ctx.globalAlpha=fade*.4;ctx.fillStyle=wash;
      ctx.fillRect(u-1,v-.5,w+2,h+1);
      if(crest*fade>-.55+age*.21){
        ctx.globalAlpha=fade*.86;ctx.fillStyle=white;
        ctx.fillRect(u,v,w,h);
      }
    }
    if(back>12&&back<64){
      const u=snap(x+sin(phase*.42)*3),v=snap(y+cos(phase*.28));
      ctx.globalAlpha=fade*.53;ctx.fillStyle=wash;ctx.fillRect(u-3,v,6,1.5);
      ctx.fillStyle=white;ctx.fillRect(u,v,2,.5);
    }
  }
  ctx.globalAlpha=1;
}
function boats(ctx,t,inView,night,SA){
  const {lanes}=shape(),list=[];
  for(const v of fleet){
    const lane=lanes[v.lane],s=wrap(v.at*lane.length+t*v.speed*v.way,lane.length);
    const [x,y]=along(lane,s);
    if(!inView(x,y,90))continue;
    const point=back=>{
      const q=wrap(s-back*v.way,lane.length),a=along(lane,q),b=along(lane,wrap(q+5*v.way,lane.length));
      return [...a,b[0]-a[0],b[1]-a[1]];
    };
    // Aim down the lane so a hull never snaps round at a vertex.
    const a=along(lane,wrap(s-26*v.way,lane.length)),b=along(lane,wrap(s+26*v.way,lane.length));
    list.push({v,x,y,dx:b[0]-a[0],dy:b[1]-a[1],point,id:'boat'+fleet.indexOf(v)});
  }
  for(const [y,way,speed,i] of ferries){
    if(!inView(middle[0],y,1100)||!inView(inView.x??middle[0],y,80))continue;
    const span=2300,x=middle[0]-span/2+wrap(t*speed*way+i*383,span),wave=u=>y+sin(u*.006+i)*26;
    if(!inView(x,wave(x),90))continue;
    list.push({v:fleet[i],id:'ferry'+y,speed,x,y:wave(x),dx:way,dy:(wave(x+4)-wave(x-4))/8*way,
      point:back=>[x-back*way,wave(x-back*way),way,0]});
  }
  list.sort((a,b)=>a.y-b.y);
  for(const b of list)if(shelf.held(b.id))wake(ctx,b.point,t,b.speed??b.v.speed,night);
  for(const b of list)boat(ctx,b.v,b.x,b.y,b.dx,b.dy,t,night,SA,b.id);
}
// Somewhere different each time: a whale takes a breath, or dolphins pass.
const waters=[[-688,150],[1118,-190],[1108,250],[-676,-210],[330,-572],[60,585],[-450,890],[300,-1060],[330,1120],[-430,-1050]];
const pods=[[1112,30],[-690,-40],[-640,455],[900,515],[640,-560],[-250,-570],[80,790],[400,-880],[300,1090],[250,-1130]];
function whale(s,rise){
  const b=s.sub(0,rise,0,0,1,rise<0?-.05*rise:0);
  b.ball(P.slate,0,-1,0,24,11,11,-.7);b.ball(P.slate,-20,-1,0,13,6,6,-.7);
  b.ball(P.white,3,-7,0,21,7.5,9.6,.4);
  b.ball(P.night,15,1.6,8.2,1.2,1.2,.9);b.ball(P.white,15.3,2.1,8.9,.5,.5,.4,2);
  b.ball(P.pink,12.6,-.6,8.8,1.7,.9,.8,.6);
  for(const d of [-1,1])b.ball(P.slate,4,-3,d*11,6,1.6,4,-.5,0,d*.4,d*.5);
}
function fluke(s,rise){
  s.drum(P.slate,0,rise,0,16,4.6,2.5,.6,.16,0,-.7);
  for(const d of [-1,1]){
    s.ball(P.slate,.4,rise+9,d*6,3.4,2.1,7,-.5,0,-d*.3,d*.38);s.ball(P.white,1.7,rise+8.6,d*5.4,2,1.2,5,.2,0,-d*.3,d*.38);
  }
}
function dolphin(s,f){
  const arc=sin(f*PI),b=s.sub(0,-8+arc*19,0,0,1,(.5-f)*1.9);
  b.ball(P.slate,0,0,0,9.5,3.1,3,-.2);b.ball(P.white,1,-1.3,0,7.6,2.2,2.6,.5);
  b.ball(P.slate,9.4,-.5,0,3.2,1.1,1.2,.1);b.ball(P.slate,-1,3.4,0,2.2,2.6,.6,-.4,0,0,0);
  b.ball(P.slate,-9.6,.2,0,2.4,.8,4,-.3);b.ball(P.night,6.6,.7,2.5,.5,.5,.4);
}
function splash(ctx,x,y,f,size,ring){
  ctx.globalAlpha=(1-f)*.8;ring(x,y,size*(.5+f),'#f2fffb');
  ctx.fillStyle='#f7fff1';
  for(let i=0;i<9;i++){
    const a=i*.7+x,r=size*f*(.5+hash(i,3)*.8);
    ctx.fillRect(snap(x+cos(a)*r),snap(y+sin(a)*r*.4-sin(f*PI)*(4+hash(i,4)*9)),1.5,1.5);
  }
  ctx.globalAlpha=1;
}
function wildlife(ctx,t,inView,ring){
  for(let lane=0;lane<2;lane++){
    const cycle=19,n=floor(t/cycle+lane*.5),f=(t/cycle+lane*.5-n)*cycle;
    // Cycle within the group that fits this screen, landscape or portrait.
    const shown=waters.filter(([x,y])=>inView(x,y,-30));
    if(f>10.5||!shown.length||lane&&shown.length<2)continue;
    const [x0,y]=shown[(n*3+lane*2)%shown.length],way=n%2?-1:1,x=x0+way*(f*3.4-14);
    const yaw=way>0?0:PI;
    if(f<7.8){
      const rise=round(cap(min(f/1.4,(7.8-f)/1.2),0,1)*4)*3.3-10;
      if(rise>-9.9){
        ctx.globalAlpha=.5;ring(x,y,25+sin(t*2)*2,'#d9f8e8');ctx.globalAlpha=.3;ring(x-way*8,y+1,33+sin(t*2)*2,'#a8e8d5');ctx.globalAlpha=1;
      }
      const img=sprite('whale'+lane+way,'whale',way,rise);
      if(img)ctx.drawImage(img,snap(x-43),snap(y-34),86,52);
      if(f>1.7&&f<4.1){
        const q=(f-1.7)/2.4,bx=x+way*9,by=y-10;
        for(let i=0;i<48;i++){
          const u=(q*2.4+hash(i,1,81))%1,side=hash(i,2,81)*2-1;
          if(u>q*4)continue;
          ctx.globalAlpha=(1-u*u)*min(1,(1-q)*3)*.92;ctx.fillStyle=i%3?'#ffffff':'#a8e8d5';
          ctx.fillRect(snap(bx+side*(2+u*11)),snap(by-sin(min(1,u*1.25)*PI*.62)*25+u*u*13),2,2);
        }
        ctx.globalAlpha=1;
      }
    }else{
      const u=(f-7.8)/2.7,rise=round(sin(u*PI)*5)*3-13,tx=x-way*17;
      const img=sprite('fluke'+lane+way,'fluke',way,rise);
      if(img)ctx.drawImage(img,snap(tx-23),snap(y-32),46,44);
      if(u>.62)splash(ctx,tx,y,(u-.62)/.38,13,ring);
    }
  }
  const cycle=13,n=floor(t/cycle),f=t-n*cycle,shown=pods.filter(([x,y])=>inView(x,y,-20));
  if(!shown.length)return;
  const [px,py]=shown[(n*3+1)%shown.length],way=n%2?1:-1;
  for(let i=0;i<9;i++){
    const u=(f-1-i*.62-(i%3)*.17)/1.05,x=px+way*(i*17-70),y=py+(i%3)*8;
    if(u<0||u>1.5)continue;
    if(u<=1){
      const q=round(u*9)/9;
      const img=sprite('dolphin'+i,'dolphin',way,q);
      if(img)ctx.drawImage(img,snap(x+way*(u*24-12)-17),snap(y-31),34,40);
    }
    if(u<.3)splash(ctx,x-way*13,y,u/.3,6,ring);
    if(u>.86)splash(ctx,x+way*13,y,min(1,(u-.86)/.6),8,ring);
  }
}
// The flash belongs to a patch of water, so it stays put as the camera moves.
function glints(ctx,t,view,star,fair){
  const [x0,x1,y0,y1]=view;
  for(let j=floor(y0/61);j<=floor(y1/61);j++)for(let i=floor(x0/94);i<=floor(x1/94);i++){
    const p=t*.43+hash(i,j,51),n=floor(p),f=p-n;
    if(f>.28)continue;
    const x=i*94+94*hash(i,j,52+n),y=j*61+61*hash(i,j,73+n);
    const pond=hypot(x-213,(y-153)*2)<88;
    if(!pond&&coast(x,y*2)>-18)continue;
    const a=sin(f*PI/.28),size=pond?1.5:2.5;
    ctx.globalAlpha=a*(fair?.72:.89);
    star(x,y,snap(size*a),fair?'#fff2b8':'#ffffff',ctx);
  }
  ctx.globalAlpha=1;
}
// ---- Sky -------------------------------------------------------------------
function balloon(s,style,turn){
  const colors=[[P.tile,P.cream],[P.teal,P.hay],[P.violet,P.pink]][style];
  s.ball(colors[0],0,62,0,20,23,20);
  for(let i=0;i<12;i++){
    const a=i*PI/6+turn;
    s.ball(colors[i%2],sin(a)*7.8,62.5,cos(a)*7.8,14,21.6,14,i%2?.35:0);
  }
  s.drum(colors[1],0,41,0,8,7.6,12.4,.6);s.drum(P.amber,0,37,0,2,7.6);
  s.drum(P.amber,0,85.4,0,2,5,3);
  for(const [x,z] of [[-5,-5],[5,-5],[-5,5],[5,5]])s.beam(P.oak,[x,16,z],[x*1.3,37,z*1.3],.7);
  s.box(P.wood,0,9,0,13.6,11,13.6,1.6);
  for(const y of [5.4,9,12.6])s.box(P.oak,0,y,0,14.3,1.1,14.3,1);
  s.box(P.dirt,0,15,0,15,2,15,.8);
  S.skipper(s.sub(0,12,1,.5,.24),style*2+1);
  for(const x of [-7.6,7.6])s.ball(P.dirt,x,8,4,2,3.3,2);
}
const flights=[
  {x:120,y:-120,rx:620,ry:250,a:.0205,b:.031,ph:.4,style:0},
  {x:420,y:110,rx:560,ry:300,a:-.0172,b:.026,ph:3.3,style:1},
  {x:200,y:-820,rx:420,ry:200,a:.021,b:.03,ph:1.2,style:2},
  {x:200,y:860,rx:400,ry:220,a:-.02,b:.027,ph:5,style:0}
];
const cumulus=[
  [[0,0,30,17],[-25,-2,21,12],[25,-3,23,13],[-8,9,19,12],[13,10,17,11],[-44,-5,13,7],[45,-6,14,7]],
  [[0,0,25,15],[24,-2,19,11],[-22,-3,17,10],[6,9,16,10],[42,-5,12,6]],
  [[-6,0,33,16],[24,2,26,15],[-36,-3,19,10],[3,11,21,12],[50,-4,17,8],[-58,-6,12,6],[24,13,14,9]]
];
models.cloud=i=>S.model(164,74,48,0,s=>{
  const rng=makeRng(60+i);
  for(const [x,y,r,h] of cumulus[i]){
    s.ball(P.sky,x,y,0,r,h,r*.62,2);
    for(let j=0;j<9;j++){
      const a=rng()*PI,q=r*(.3+rng()*.18);
      s.ball(P.sky,x+cos(a)*r*.72,y+sin(a)*h*.72,rng()*8,q,q*.8,q,2.2);
    }
  }
});
const puff=i=>sprite('cloud'+i,'cloud',i);
const sky=[];
for(let i=0;i<16;i++){
  const far=i>8,n=far?i-9:i;
  sky.push({x:hash(i,1,77)*2700,y:far?(n%2?1:-1)*(700+n*175):-590+n*147,speed:7+hash(i,2,77)*7,size:1.05+hash(i,3,77)*.75,kind:i%3});
}
const rim=(x,y)=>(abs((x-174)/783)**3.4+abs(y/442)**3.4)**(1/3.4);
const spot=(c,t)=>[wrap(c.x+t*c.speed,2700)-1190,c.y+sin(t*.05+c.x)*9];
// Shade crosses the whole county. The clouds themselves thin out over it.
function shade(ctx,t,k,inView,SA){
  ctx.imageSmoothingEnabled=true;
  for(const c of sky){
    const [x,y]=spot(c,t),w=250*c.size,h=112*c.size,u=x+84,v=y+116;
    if(!inView(u,v,w*.6))continue;
    ctx.globalAlpha=1;ctx.drawImage(SA.cloud,u-w/2,v-h/2,w,h);
    if(k<1.6)ctx.drawImage(SA.cloud,u-w*.36,v-h*.36,w*.72,h*.72);
  }
  ctx.imageSmoothingEnabled=false;
}
function clouds(ctx,t,k,inView,fair){
  const near=cap((1.5-k)/.5,0,1);
  if(!near)return;
  for(const c of sky){
    const [x,y]=spot(c,t),w=164*c.size,h=74*c.size;
    if(!inView(x,y,w*.6))continue;
    const clear=cap((rim(x,y)-.8)/.34,0,1);
    if(!clear)continue;
    ctx.globalAlpha=near*.92*clear*clear*(3-2*clear)*(fair?.34:1);
    const img=puff(c.kind);
    if(img)ctx.drawImage(img,snap(x-w/2),snap(y-h/2),w,h);
  }
  ctx.globalAlpha=1;
}
function balloons(ctx,t,k,inView,night,SA){
  const near=cap((2-k)/.6,0,1);
  if(!near)return;
  for(const b of flights){
    const x=b.x+cos(t*b.a+b.ph)*b.rx,y=b.y+sin(t*b.b+b.ph*2)*b.ry+sin(t*.8+b.ph)*3;
    if(inView(x+58,y+92,40)){
      ctx.imageSmoothingEnabled=true;ctx.globalAlpha=near;
      for(let i=0;i<3;i++)ctx.drawImage(SA.cloud,x+58-34,y+92-15,68,30);
      ctx.imageSmoothingEnabled=false;
    }
    if(!inView(x,y,70))continue;
    const turn=floor(wrap(t*2+b.style,6));
    const img=sprite('balloon'+b.style,'balloon',b.style,turn);
    if(!img)continue;
    ctx.globalAlpha=near;ctx.drawImage(img,snap(x-28),snap(y-60),56,98);
    // The burner flares now and then to hold its height.
    if(sin(t*.9+b.ph*3)>.62){
      ctx.fillStyle='#ffb42e';ctx.fillRect(snap(x-1.5),snap(y-2-hash(floor(t*12),1)*2),3,5);
      ctx.fillStyle='#fff6b8';ctx.fillRect(snap(x-.5),snap(y),1.5,3);
      if(night){ctx.imageSmoothingEnabled=true;ctx.drawImage(SA.halo,x-34,y-46,68,62);ctx.imageSmoothingEnabled=false}
    }
    ctx.globalAlpha=1;
  }
}
// Fair night: the lighthouse sweeps the water and rockets burst over the track.
const lamp=[beacon.x,beacon.y-87*.866];
function beam(ctx,t,inView,SA){
  const [x,y]=lamp;
  if(!inView(x,y,430))return;
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<2;i++){
    const a=t*.62+i*PI,reach=390,dx=cos(a),dy=sin(a)*.5,n=.1;
    const g=ctx.createRadialGradient(x,y,2,x,y,reach);
    g.addColorStop(0,'rgba(255,238,170,.5)');g.addColorStop(.35,'rgba(255,226,140,.2)');g.addColorStop(1,'rgba(255,226,140,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x,y);
    ctx.lineTo(x+cos(a-n)*reach,y+sin(a-n)*reach*.5);ctx.lineTo(x+dx*reach,y+dy*reach);ctx.lineTo(x+cos(a+n)*reach,y+sin(a+n)*reach*.5);
    ctx.closePath();ctx.fill();
  }
  ctx.restore();
  ctx.imageSmoothingEnabled=true;ctx.drawImage(SA.halo,x-40,y-30,80,60);ctx.imageSmoothingEnabled=false;
}
function fireworks(ctx,t,inView){
  const tones=['#ffd858','#ff8b72','#8ff0dc','#e4c5fa','#fff3c4'];
  for(let j=0;j<3;j++){
    const p=t*.31+j/3,n=floor(p),f=p-n,x=470+hash(n,j,61)*300,y=-238+hash(n,j,62)*80;
    if(!inView(x,y,110))continue;
    if(f<.24){
      const u=f/.24;
      ctx.globalAlpha=.9;ctx.fillStyle='#fff3c4';
      for(let i=0;i<4;i++)ctx.fillRect(snap(x),snap(y+(1-u)*150+i*4),1.5,2.5);
    }else{
      const u=(f-.24)/.76,r=54*(1-(1-min(1,u*1.5))**3);
      for(let i=0;i<46;i++){
        const a=i*2.399,q=r*(i%3?1:.62),fade=(1-u)**1.4;
        if(fade<.3&&hash(i,floor(t*14))>.6)continue;
        ctx.globalAlpha=min(1,fade*1.5);ctx.fillStyle=tones[(n+j+(i%3?0:2))%5];
        ctx.fillRect(snap(x+cos(a)*q),snap(y+sin(a)*q*.86+u*u*34),2,2);
      }
    }
  }
  ctx.globalAlpha=1;
}
C.countyLife={model:(name,args)=>models[name](...args),prepare,masked:()=>covered,waterOnly,openSea,shape,surf,reflections,boats,wildlife,glints,roads,travellers,beachgoers,bathers,basking,swash,shade,clouds,balloons,beam,fireworks};
})();
