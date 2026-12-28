// Integration checks for saved decisions and one-time settlement.
'use strict';
const assert=require('node:assert/strict');
for(const name of ['engine','birds','market','planner','storage'])require('../game/'+name+'.js');
const C=CTL;
const save=s=>C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(s))));
function doIt(s,type,opts={}){
  C.transact(s,{type,...opts});save(s);
}
function reject(s,type,opts={}){
  assert.throws(()=>C.transact(structuredClone(s),{type,...opts}));
}
function race(s,bird=1,drill=null){
  doIt(s,'lock',{plan:{bird,bank:[],drill}});
  doIt(s,'compete',{tactic:-1});
}
function advance(s){
  if(s.phase==='results')doIt(s,'next');
  if(s.phase==='sell'){
    doIt(s,'list',{list:null});doIt(s,'settle',{bid:null});doIt(s,'leave');
  }
}
const s=C.create('Back forty'),o=s.owners[0];
assert.equal(s.board,undefined);save(s);
assert.deepEqual([2,3,4,5].map(n=>C.bill(n,o)),[30,34,38,42]);
assert.equal(C.bill(3,{pasture:[1,2,3,4],projects:[4]}),34);
reject(s,'move',{bird:1});reject(s,'genes',{sex:'H',focus:-1});
reject(s,'genes',{sex:'',focus:1});
const stock=C.shopBird(s,2),id=stock.b.id;
assert.equal(s.nextBand,id);
doIt(s,'recruit',{index:2});assert.equal(o.coins,165);assert.equal(s.birds[id].breed,1);
assert.equal(s.birds[id].name,stock.b.name);
reject(s,'recruit',{index:0});reject(s,'trade',{bird:id});
doIt(s,'move',{bird:id});assert.equal(C.bill(o.roster.length,o),31);
doIt(s,'move',{bird:id,swap:1});assert.deepEqual(o.pasture,[1]);
doIt(s,'move',{bird:1,swap:id});
const bad=structuredClone(s);bad.owners[0].pasture.push(id);assert.throws(()=>save(bad));
doIt(s,'job',{job:1});doIt(s,'contract',{index:0});reject(s,'contract',{index:1});
const before=o.coins;
doIt(s,'lock',{plan:{bird:1,bank:[],drill:{bird:2,skill:1}}});
assert.equal(C.shift(s,1,2).worker,id);reject(s,'move',{bird:id});reject(s,'job',{job:2});
reject(s,'cup',{bird:1,tactic:0});
doIt(s,'compete',{tactic:0,signal:2});
const first=C.recordFor(s,s.last);
assert.equal(first.after[Number(!!first.a)],2);
assert.equal(o.coins,before-20+(first.winner===0?54:30)-31+C.shift(s,1,2).coins);
reject(s,'compete',{tactic:0,signal:2});
advance(s);doIt(s,'move',{bird:id});
doIt(s,'job',{job:3});race(s,2);assert.equal(s.birds[2].pep,3);
doIt(s,'next');reject(s,'trade',{bird:id});
const pay=C.tradePrice(s,1),cash=o.coins;
assert.ok(pay>0);doIt(s,'trade',{bird:1});assert.equal(o.coins,cash+pay);reject(s,'trade',{bird:2});
advance(s);
console.log('PASS reserves, pasture, co-op sale, recruitment, shifts, spending and save guards');

// Every call on either lane, including a live hold. The AI never changes its
// hidden order in response and no signal affects an already run heat.
const lanes=new Set();
for(let i=0;i<8;i++){
  const t=C.create('Coaching-'+i);
  t.birds[1].breed=1;
  doIt(t,'lock',{plan:{bird:1,bank:[]}});
  const m=C.matchOf(t.fixtures),other=C.opponent(m),a=t.birds[1],b=t.birds[t.lineups[other].bird];
  const lane=Number(!!m.a);lanes.add(lane);
  const compare=structuredClone(t);C.transact(compare,{type:'compete',tactic:-1});
  const baseline=C.recordFor(compare,compare.last);
  doIt(t,'hold',{heat:0});const live=C.liveRace(t);
  for(let signal=0;signal<=5;signal++){
    const u=structuredClone(t);C.transact(u,{type:'compete',tactic:1,signal});
    const r=C.recordFor(u,u.last),opp=lane?r.wa:r.wb;
    assert.equal(opp,lane?baseline.wa:baseline.wb);
    assert.equal(r.p[0],live.p[0]);assert.equal(r.heats[0],live.heats[0]);assert.deepEqual(r.rolls,baseline.rolls);
    assert.deepEqual(r.p.map(x=>lane?100-x:x),C.chances(a,b,m.course,1,opp,signal));
    assert.equal(r.after[lane],4-C.signalCost(a,1,r.heats[1]===0,signal));
    if(signal===1)assert.deepEqual(r.boosts,[0,8,-2]);
    if(signal===3)assert.deepEqual(r.boosts,[0,4,2]);
    if(signal===4)assert.equal(r.boosts[1],opp===1?9:3);
    if(signal===5)assert.ok(r.triggers[lane]&2);
    if(i===0)save(u);
  }
  reject(t,'compete',{tactic:2,signal:3});reject(t,'compete',{tactic:0,signal:4});
  reject(t,'compete',{tactic:-1,signal:1});reject(t,'compete',{tactic:1,signal:99});
}
assert.equal(lanes.size,2);
console.log('PASS six coaching calls, both lanes, prefix, Pep, odds, rival orders and signature effects');

// Reach a complete Cup and contract through actual fixtures, then breed a
// directed chick, advance the calendar and check the old pasture bird retires.
let won=false;
for(let i=0;i<150&&!won;i++){
  const t=C.create('Orchard-'+i),o=t.owners[0];
  const act=(type,data={})=>C.transact(t,{type,...data});
  act('recruit',{index:2});const id=o.roster.at(-1);act('move',{bird:id});t.birds[id].age=5;
  act('job',{job:2});act('contract',{index:1});
  for(let d=1;d<=8;d++){
    const bird=d%2?1:2;
    if(d<=3){
      const count=t.matches.length,prep=t.birds[bird].pep;
      act('cup',{bird,tactic:prep>=3?0:-1});
      const cup=t.board.rounds.at(-1);
      assert.equal(cup.field.length,8>>d);assert.equal(t.matches.length,count);
      assert.equal(t.birds[bird].pep,prep-1);
      if(cup.winner)break;
      reject(t,'cup',{bird,tactic:-1});
    }
    act('lock',{plan:{bird,bank:[],drill:d===1?{bird:2,skill:0}:null}});
    act('compete',{tactic:-1});act('next');
    if(t.phase==='sell'){act('list',{list:null});act('settle',{bid:null});act('leave')}
  }
  if(!o.cups||!t.board.paid||!o.stamps||o.career<6)continue;
  save(t);assert.equal(t.phase,'fair');assert.equal(o.orders,1);
  assert.equal(o.cupWins,3);assert.equal(o.cups,1);
  assert.equal(t.ledger.filter(x=>x.reason==='Breakfast order').length,1);
  assert.equal(t.ledger.filter(x=>x.reason.startsWith('Harvest Cup')).length,3);
  assert.ok(t.board.heats===3&&t.board.progress===3);
  doIt(t,'genes',{sex:'R',focus:-1});
  const skip=structuredClone(t);doIt(skip,'hatch',{plan:{}});assert.equal(skip.owners[0].stamps,1);
  doIt(t,'hatch',{plan:{pair:[1,2],breed:1}});
  assert.equal(o.stamps,0);assert.equal(t.birds[t.seasonReport.chick].sex,'R');
  assert.equal(t.birds[id].status,'retired');assert.ok(t.seasonReport.retired.includes(id));
  assert.equal(t.seasonReport.harvest.rounds,3);doIt(t,'season');
  assert.equal(t.board,undefined);assert.ok(t.birds[id]);assert.equal(o.cups,1);
  C.money(t,o,1600,'Test project budget');
  for(let j=0;j<9;j++){
    doIt(t,'project',{project:j});reject(t,'project',{project:j});
  }
  assert.equal(C.bill(3,o),32);assert.equal(C.drillCost(o),12);assert.equal(C.eggCost(o),45);
  assert.equal(C.shift(t,1,null,3).care,2);
  doIt(t,'genes',{sex:'',focus:0});
  const a=t.birds[1],b=t.birds[2];
  const best=Math.max(...C.offspringOptions(a,b).map(p=>p.base[0]));
  assert.ok(C.breedOptions(t,a,b).every(p=>p.base[0]===best));
  doIt(t,'move',{bird:o.roster.at(-1)});
  for(let d=1;d<=8;d++){race(t,d%2?2:1);advance(t)}
  doIt(t,'hatch',{plan:{pair:[1,2],breed:1}});
  const chick=t.birds[t.seasonReport.chick];
  assert.equal(chick.base[0],best);assert.equal(chick.base.reduce((v,n)=>v+n),15);
  assert.deepEqual(chick.parents,[1,2]);
  won=true;
}
assert.ok(won);
console.log('PASS knockout bracket, contract, stamps, all projects, retirement, genetic focus and fair reset');
