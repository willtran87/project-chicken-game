// node tests/obstacles.cjs
'use strict';
const assert=require('node:assert/strict');
for(const m of ['engine','birds','market','planner','storage'])require('../game/'+m+'.js');
const C=CTL,O=C.obstacles,s=C.create('Steeplechase'),home=s.owners[0],initial=structuredClone(s);
const reload=x=>C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(x))));
const issue=(type,data={})=>{C.transact(s,{type,...data});reload(s)};
const bad=(type,data={})=>assert.throws(()=>C.transact(structuredClone(s),{type,...data}));
const read=()=>O.replay(s,s.board.obstacles);
const call=call=>issue('obstacleCall',{round:s.board.obstacles.orders.length,call});
assert.equal(O.records(reload(s)).best,null);
bad('obstacleEnter',{bird:3});bad('obstacleCall',{round:0,call:'steady'});
s.birds[1].pep=0;bad('obstacleEnter',{bird:1});s.birds[1].pep=4;

// Try every reachable sequence. The sum of the five splits must match the
// clock and each individual split must honour its energy and time estimate.
const seen=new Set();
let runs=0;
function race(orders){
  const e={...O.draw(s,1,1+runs),orders};
  const r=O.replay(s,e);
  if(!r.done){
    for(const plan of r.options){
      if(plan.legal)race([...orders,plan.call]);
      else assert.throws(()=>O.next(s,e,{call:plan.call,round:r.round}));
    }
    return;
  }
  runs++;
  assert.equal(r.history.length,5);
  const stamina=[2,2,2,2],times=[0,0,0,0];
  r.history.forEach(({splits,before,totals},n)=>{
    assert.deepEqual(before,times);
    assert.equal(splits[0].call,orders[n]);
    splits.forEach((p,i)=>{
      const change={steady:1,focus:0,push:-1}[p.call];
      stamina[i]=Math.min(O.capacity,stamina[i]+change);
      assert.equal(stamina[i],p.after);
      assert.ok(stamina[i]>=0);
      if(p.call==='steady'){assert.equal(p.risk,0);assert.equal(p.stumble,false)}
      assert.ok(Math.abs(p.duration-p.time-(p.stumble?20:0))<=2);
      times[i]+=p.duration;
      seen.add(p.stumble?'stumble':'clean');
    });
    assert.deepEqual(totals,times);
  });
  assert.deepEqual(r.times,times);assert.deepEqual(r.stamina,stamina);
  assert.deepEqual(r.places,times.map(t=>1+times.filter(x=>x<t).length));
  if(new Set(r.places).size<4)seen.add('tie');
  seen.add(r.places[0]);
}
race([]);
assert.deepEqual(seen,new Set(['stumble','clean','tie',1,2,3,4]));
assert.deepEqual(s,initial);

issue('obstacleEnter',{bird:1});
assert.equal(s.birds[1].pep,3);
bad('obstacleEnter',{bird:2});bad('obstacleCall',{round:1,call:'push'});
bad('obstacleCall',{round:0,call:'sprint'});
call('push');call('push');
assert.equal(read().stamina[0],0);
bad('obstacleCall',{round:2,call:'push'});
bad('obstacleCall',{round:1,call:'steady'});
const paused=read(),copy=reload(s);
assert.deepEqual(O.replay(copy,copy.board.obstacles),paused);
issue('wormEnter',{bird:2});issue('wormCall',{round:0,call:'dig'});
issue('flightEnter',{bird:2});issue('flightRun',{round:0,angle:32,sprint:true});
const flight=C.flight.replay(s,s.board.flight);
issue('lock',{plan:{bird:2,bank:[],drill:null}});
bad('obstacleCall',{round:2,call:'steady'});
issue('compete',{tactic:-1});issue('next');
assert.deepEqual(read(),paused);
call('steady');assert.equal(read().stamina[0],1);
for(const change of [
  e=>e.field.pop(),e=>e.field[2].id=1,e=>e.field[1].skills[0]=20,e=>e.day=8,
  e=>e.practice=1,e=>e.orders[2]='push',e=>e.orders.push('bogus'),e=>e.orders=null,
  e=>e.orders=Array(6).fill('steady')
]){
  const changed=structuredClone(s);
  change(changed.board.obstacles);assert.throws(()=>reload(changed));
}
call('focus');
assert.equal(O.result(s),null);
const before=structuredClone(home);
call('push');
const result=O.result(s),records=O.records(s);
assert.equal(result.score,read().times[0]);
assert.deepEqual(home,{...before,prestige:before.prestige+O.awards[result.place-1]});
assert.deepEqual(records.best,result);
assert.equal(s.day,2);
assert.deepEqual(s.board.worms.orders,['dig']);assert.deepEqual(C.flight.replay(s,s.board.flight),flight);
bad('obstacleEnter',{bird:1});bad('obstacleCall',{round:5,call:'focus'});
for(let day=2;day<=8;day++){
  issue('lock',{plan:{bird:home.roster[day%2],bank:[],drill:null}});
  issue('compete',{tactic:-1});issue('next');
  if(s.phase==='sell'){
    issue('list',{list:null});issue('settle',{bid:null});issue('leave');
  }
  assert.deepEqual(O.result(s),result);
}
issue('hatch',{plan:{pair:null,retire:[]}});
assert.deepEqual(s.seasonReport.obstacles,result);
assert.deepEqual(O.records(s),records);
issue('season');
assert.deepEqual(O.records(s),records);assert.equal(O.result(s),null);
const altered=structuredClone(s);altered.archive[0].obstacles.score=0;
assert.throws(()=>reload(altered));
issue('obstacleEnter',{bird:home.roster[0]});
assert.equal(read().stamina[0],2);
for(const c of ['focus','steady','push','focus','push'])call(c);
assert.equal(O.records(s).best.score,Math.min(result.score,O.result(s).score));
console.log('PASS',runs,'obstacle strategies, splits, stamina, ties, saved calls, simultaneous Olympics, awards and rollover');
