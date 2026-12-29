// The map's roads, bridges and beach, checked without a browser. Every deck has
// to rest on dry ground and on a road at both ends, no lane may stop short of
// another, nobody may walk across the grass, and the birds on the beach move.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const canvas=()=>({width:0,height:0,getContext:()=>null});
const game={console,Math,document:{createElement:canvas},performance:{now:()=>0}};
game.globalThis=game.window=game;
game.CTL={studio:{shelf:()=>({get(){},soon(){}}),feed:()=>({next(){}}),birds:()=>({}),sheet(){},staffed:()=>false}};
vm.createContext(game);
const trees=[],plants=[];
for(const name of ['sdf','world','daylight','models','pixels','seaside','pasture','landscape','league-art','village','grounds-art','county-model','county-life']){
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../game/'+name+'.js'),'utf8'),game,{filename:name});
  // Note where every tree goes, before anything takes its own copy of `tree`.
  const A=game.CTL.countyArt,plant=A?.tree;
  if(plant&&!plant.noted){
    // Keep what each plant is made of as well, as it is seen on the map.
    const note=(kind,draw)=>(s,...args)=>{
      const [x,,z]=s.point(0,0,0),leaves=[],{ball,drum}=s,seen=(X,Y,Z,r)=>{const [u,h,v]=s.point(X,Y,Z);leaves.push([u,v/2-h*Math.cos(Math.PI/6),r*(s.point(0,1,0)[1]-s.point(0,0,0)[1])])};
      s={...s,ball(c,X,Y,Z,r,...more){seen(X,Y,Z,r);return ball(c,X,Y,Z,r,...more)},drum(c,X,Y,Z,h,r,...more){if(Y>16)seen(X,Y,Z,r*.8);return drum(c,X,Y,Z,h,r,...more)}};
      plants.push({kind,x,y:z/2,leaves});
      return draw(s,...args);
    };
    const wood=note('tree',plant);
    A.tree=(s,...args)=>{const [x,,z]=s.point(0,0,0);trees.push([x,z/2]);return wood(s,...args)};
    A.hedge=note('bush',A.hedge);
    A.tree.noted=true;
  }
}
const {countyModel:M,countyLife:L}=game.CTL;

assert.equal(M.bridges.length,3);
for(const [x,y,yaw,planks] of M.bridges){
  const n=planks*8,name='bridge at '+[x,y],on=l=>[x+l*Math.cos(yaw),2*y-l*Math.sin(yaw)];
  for(const l of [0,n]){
    assert.ok(M.shore(...on(l))>=2,name+' ends over water');
    assert.ok(M.road(...on(l))<0,name+' misses its road');
  }
  assert.ok(M.shore(...on(n/2))<0||M.shore(...on(n*.4))<0||M.shore(...on(n*.6))<0,name+' crosses nothing');
}
// No crown hides a deck or a towel. The farm plants around its own bridge.
const open=M.towels().map(b=>[b.x,b.y]);
for(const [x,y,yaw,planks] of M.bridges.slice(0,2))for(const l of [0,planks*4,planks*8])open.push([x+l*Math.cos(yaw),y-l*Math.sin(yaw)/2]);
// Lanes are joined where one ends inside another, a square or the racetrack.
// The squares are measured from the paving itself.
const paving=[],{square:pave}=game.CTL.village;
game.CTL.village.square=(id,tall,county)=>{const made=pave(id,tall,county);if(county)paving.push({...M.towns[id],...made});return made};
trees.length=plants.length=0;M.build();
game.CTL.village.square=pave;
assert.equal(paving.length,4);
assert.ok(trees.length>100,'Only '+trees.length+' trees');
for(const [x,y] of trees)for(const [u,v] of open)
  assert.ok(Math.abs(u-x)>=30||y<=v||y-v>=75,'The tree at '+[Math.round(x),Math.round(y)]+' hides '+[Math.round(u),Math.round(v)]);
const square=(x,y)=>paving.some(t=>Math.abs(x-t.x)<219&&Math.abs(y-t.y)<115&&t.road(x-t.x,2*(y-t.y))<3);
// Paths stay clear. No bush or tree grows on one, and none that stands below a
// lane hides the middle of it. The map is seen from above at 30 degrees.
assert.ok(plants.length>trees.length+80,'Only '+(plants.length-trees.length)+' bushes');
for(const {kind,x,y} of plants){
  const spot='The '+kind+' at '+[Math.round(x),Math.round(y)];
  assert.ok(M.road(x,2*y)>0,spot+' grows on a lane');
  for(const t of paving)if(Math.abs(x-t.x)<217&&Math.abs(y-t.y)<100)assert.ok(t.road(x-t.x,2*(y-t.y))>0,spot+' grows on the paving');
}
for(const tour of M.tours)for(let i=1;i<tour.length;i++){
  const [a,b]=tour[i-1],[c,d]=tour[i],steps=Math.ceil(Math.hypot(c-a,2*(d-b))/4);
  for(let k=0;k<=steps;k++){
    const u=a+(c-a)*k/steps,v=b+(d-b)*k/steps;
    // Inside the squares the walks weave between lamps, so the lanes are what counts.
    if(M.road(u,2*v)>-9)continue;
    const over=plants.find(p=>p.y>v&&p.leaves.some(([x,y,r])=>Math.hypot(x-u,y-v)<r));
    assert.ok(!over,over&&'The '+over.kind+' at '+[Math.round(over.x),Math.round(over.y)]+' hides the lane at '+[Math.round(u),Math.round(v)]);
  }
}
const paved=(x,y)=>M.road(x,2*y)<4||Math.abs(x)<222&&y>-162&&y<138&&game.CTL.farmArt.trail(x+272,2*y+320)<4
  ||square(x,y)||x>292&&Math.abs(y)<215;
for(const tour of M.tours)for(let i=1;i<tour.length;i++)for(let k=0;k<=20;k++){
  const [a,b]=tour[i-1],[c,d]=tour[i],x=a+(c-a)*k/20,y=b+(d-b)*k/20;
  assert.ok(paved(x,y),'Travellers leave the road at '+[Math.round(x),Math.round(y)]);
}
// Nobody walks through the two birds that forage in each square.
for(const id of M.villages){
  const town=M.towns[id],[a,b,range]=game.CTL.village.layout(false,id).walk;
  for(const dir of [1,-1])for(let d=-range;d<=range;d+=range/4){
    const u=town.x-dir*a+dir*d,v=town.y+b+d*.5+(dir<0?4:-3);
    for(const tour of M.tours)for(let i=1;i<tour.length;i++)for(let k=0;k<=20;k++){
      const [p,q]=tour[i-1],[r,s]=tour[i],x=p+(r-p)*k/20,y=q+(s-q)*k/20;
      assert.ok(Math.hypot(x-u,2*(y-v))>23,'Travellers walk through a visitor to the '+id+' at '+[Math.round(x),Math.round(y)]);
    }
  }
}
// The western lane runs from the Nest road to the Market road.
for(const [x,y] of [[-205,-91],[-255,133.5]])assert.ok(M.road(x,2*y)<-10,'The western lane stops at '+[x,y]);

const birds=L.bathers(),shoreBirds=birds.filter(b=>!b.islet);
assert.ok(shoreBirds.length>=3,'Towels without a bird: '+shoreBirds.length);
for(const b of birds){
  const seen=new Set(),places=new Set();
  for(let t=0;t<b.cycle;t+=.25){
    const p=L.basking(b,t);
    seen.add(p.action);places.add(Math.round(p.x)+','+Math.round(p.y));
    assert.ok(p.drop>=-1&&p.drop<=7&&Number.isInteger(p.yaw),'Off the sand at '+t);
    if(!b.islet)assert.ok(M.shore(p.x,2*p.y)>0,'In the sea at '+t);
  }
  assert.ok(seen.size>=5,'Too still: '+[...seen]);
  if(b.walk)assert.ok(places.size>3,'Never leaves the towel');
}
assert.ok(shoreBirds.some(b=>b.walk),'Nobody goes for a paddle');
console.log('PASS three bridges on both banks and their roads, in plain view, no plant on or over a path, eight tours that stay on the road and clear of visitors, the western lane, and '+birds.length+' beach birds that move');
