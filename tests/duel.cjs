'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
for(const name of ['engine','birds','market','planner','storage'])require('../game/'+name+'.js');
require('../game/duel.js');
const C=CTL,D=C.duel;

// Runtime budget check (< 5 KB).
const runtimeBytes=fs.statSync(path.join(__dirname,'../game/duel.js')).size;
assert.ok(runtimeBytes<5120,'game/duel.js exceeds 5 KB: '+runtimeBytes);

// Snapshot stable guests and a live career state to guarantee zero side effects.
const stableBefore=structuredClone(C.circuit.stable);
const career=C.create('duel-career-guard'),careerBefore=structuredClone(career);

assert.equal(typeof D.create,'function');
assert.equal(typeof D.choices,'function');
assert.equal(typeof D.lock,'function');

function assertMatch(m,expectedCourse,p0,p1){
  assert.equal(m.duel,true);
  assert.equal(m.exhibition,true);
  assert.equal(m.a,0);
  assert.equal(m.b,1);
  assert.equal(m.course,expectedCourse);
  assert.deepEqual(m.farms,['Red Barn','Blue Barn']);
  assert.equal(Array.isArray(m.guestBirds),true);
  assert.equal(m.guestBirds.length,2);
  const [x,y]=m.guestBirds;
  assert.equal(x.id,p0.runner);
  assert.equal(y.id,p1.runner);
  assert.equal(x.owner,0);
  assert.equal(y.owner,1);
  assert.equal(x.farm,'Red Barn');
  assert.equal(y.farm,'Blue Barn');
  assert.deepEqual(m.names,[x.name,y.name]);
  assert.equal(m.x,p0.runner);
  assert.equal(m.y,p1.runner);
  assert.equal(m.wa,p0.call);
  assert.equal(m.wb,p1.call);
  assert.equal(m.signal,p0.signal);
  assert.equal(m.rivalSignal,p1.signal);
  assert.equal(m.p.length,3);
  assert.equal(m.rolls.length,3);
  assert.equal(m.heats.length,3);
  assert.deepEqual(m.energy,[4,4]);
  assert.equal(Array.isArray(m.triggers),true);
  assert.equal(m.triggers.length,2);
  assert.equal(m.ratings.length,2);
  assert.equal(m.ratings[0].length,3);
  assert.equal(m.ratings[1].length,3);
  const c=C.courses[expectedCourse];
  const expectedP=C.chances(x,y,expectedCourse,p0.call,p1.call,p0.signal,p1.signal);
  assert.deepEqual(m.p,expectedP);
  for(let h=0;h<3;h++){
    assert.ok(Number.isInteger(m.p[h])&&m.p[h]>=C.callRules[2].low&&m.p[h]<=C.callRules[2].high);
    assert.ok(Number.isInteger(m.rolls[h])&&m.rolls[h]>=1&&m.rolls[h]<=100);
    assert.equal(m.heats[h],m.rolls[h]<=m.p[h]?0:1);
    const b0=C.boost(m.signal,h,m.wa,m.wb,x,c.heats[h],c.ground,y);
    const b1=C.boost(m.rivalSignal,h,m.wb,m.wa,y,c.heats[h],c.ground,x);
    assert.equal(C.heatChance(m.ratings[0][h]+b0,m.ratings[1][h]+b1,0,0),m.p[h]);
  }
  const expectedScore=m.heats.filter(w=>w===0).length;
  assert.equal(m.score,expectedScore);
  assert.equal(m.winner,expectedScore>=2?0:1);
}

// 1. Initial state shape and determinism.
const d0=D.create('red-vs-blue');
assert.deepEqual(d0,D.create('red-vs-blue'));
assert.equal(d0.seed,'red-vs-blue');
assert.equal(d0.round,0);
assert.equal(d0.turn,0);
assert.deepEqual(d0.wins,[0,0]);
assert.deepEqual(d0.used,[[],[]]);
assert.ok(Number.isInteger(d0.course)&&d0.course>=0&&d0.course<C.courses.length);
assert.equal(d0.done,false);
assert.deepEqual(d0.history,[]);

// 2. Guest choices pool: 6 distinct negative-ID guests from C.circuit.stable, immutable clones.
const initialPool=D.choices(d0);
assert.equal(initialPool.length,6);
const poolIds=initialPool.map(b=>b.id);
assert.equal(new Set(poolIds).size,6);
for(const b of initialPool){
  assert.ok(Number.isInteger(b.id)&&b.id<0);
  assert.equal(typeof b.name,'string');
  assert.ok(b.name.length>0);
  assert.ok(Number.isInteger(b.breed)&&b.breed>=1);
  assert.ok(Array.isArray(b.base)&&b.base.length===3);
  assert.equal(b.base[0]+b.base[1]+b.base[2],15);
  const src=C.circuit.stable.find(s=>s.id===b.id);
  assert.ok(src,'Guest must come from C.circuit.stable');
  assert.deepEqual(b,src);
}
// Mutating returned choice objects must not mutate guests or future choices.
initialPool[0].name='Tampered';
initialPool[0].base[0]=99;
assert.deepEqual(C.circuit.stable,stableBefore);
assert.equal(D.choices(d0)[0].name,stableBefore.find(s=>s.id===poolIds[0]).name);

// 3. Invalid lock inputs must throw without mutating state.
const excludedId=C.circuit.stable.find(b=>!poolIds.includes(b.id)).id;
const validId=poolIds[0];
const snap0=structuredClone(d0);
for(const bad of [
  null,
  undefined,
  {},
  {runner:1,call:0,signal:0},
  {runner:0,call:0,signal:0},
  {runner:excludedId,call:0,signal:0},
  {runner:-99,call:0,signal:0},
  {runner:String(validId),call:0,signal:0},
  {runner:validId,call:-1,signal:0},
  {runner:validId,call:3,signal:0},
  {runner:validId,call:'0',signal:0},
  {runner:validId,call:0,signal:2},
  {runner:validId,call:0,signal:4},
  {runner:validId,call:0,signal:5},
  {runner:validId,call:0,signal:-1},
  {runner:validId,call:0,signal:'0'},
  {runner:validId,call:2,signal:3}
]){
  assert.throws(()=>D.lock(d0,bad));
}
assert.deepEqual(d0,snap0);

// All 8 valid (call, signal) pairs are accepted.
const legalPlans=[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,3],[1,3]];
for(const [call,signal] of legalPlans){
  const dt=D.create('plan-'+call+'-'+signal);
  assert.equal(D.lock(dt,{runner:validId,call,signal}),null);
  const m=D.lock(dt,{runner:validId,call,signal});
  assert.ok(m&&m.duel);
  assert.deepEqual(m.p,[50,50,50]);
}

// 4. Mirrored pick, turn alternation, lane consistency (a=0 Red, b=1 Blue), and no guest reuse.
const dm=D.create('mirror-test');
const c0=dm.course;
const p0r0={runner:poolIds[0],call:0,signal:3};
const p1r0={runner:poolIds[0],call:0,signal:3};
assert.equal(D.lock(dm,p0r0),null);
assert.equal(dm.round,0);
assert.equal(dm.turn,1);
assert.deepEqual(dm.used,[[],[]]);
assert.equal(dm.history.length,0);
// Blue Barn sees the exact same 6 guests (mirrored opponent pick allowed).
assert.deepEqual(D.choices(dm).map(b=>b.id),poolIds);
const m0=D.lock(dm,p1r0);
assertMatch(m0,c0,p0r0,p1r0);
assert.deepEqual(m0.p,[50,50,50]);
assert.equal(dm.round,1);
assert.equal(dm.turn,1); // Round 1 alternates starter to Blue Barn (1).
assert.equal(dm.done,false);
assert.notEqual(dm.course,c0);
assert.deepEqual(dm.used,[[poolIds[0]],[poolIds[0]]]);
assert.equal(dm.wins[m0.winner],1);
assert.equal(dm.wins[1-m0.winner],0);
assert.equal(dm.history.length,1);

// Blue Barn cannot reuse round-0 guest.
const c1=dm.course;
assert.equal(D.choices(dm).length,5);
assert.ok(!D.choices(dm).some(b=>b.id===poolIds[0]));
const snapR1=structuredClone(dm);
assert.throws(()=>D.lock(dm,{runner:poolIds[0],call:1,signal:0}));
assert.deepEqual(dm,snapR1);

// Blue Barn picks first in round 1; Red Barn picks second; match must STILL have a=0 Red, b=1 Blue.
const p1r1={runner:poolIds[2],call:2,signal:1};
const p0r1={runner:poolIds[4],call:1,signal:0};
assert.equal(D.lock(dm,p1r1),null);
assert.equal(dm.turn,0);
assert.equal(dm.round,1);
// Red Barn cannot reuse round-0 guest either.
assert.equal(D.choices(dm).length,5);
assert.ok(!D.choices(dm).some(b=>b.id===poolIds[0]));
assert.ok(D.choices(dm).some(b=>b.id===poolIds[2]));
assert.throws(()=>D.lock(dm,{runner:poolIds[0],call:1,signal:0}));
const m1=D.lock(dm,p0r1);
assertMatch(m1,c1,p0r1,p1r1);
assert.equal(dm.round,2);
assert.equal(dm.turn,0); // Round 2 alternates starter back to Red Barn (0).
assert.deepEqual(dm.used,[[poolIds[0],poolIds[4]],[poolIds[0],poolIds[2]]]);
assert.equal(dm.history.length,2);

// 5. Full multi-seed series verification (sweeps, 3-round series, distinct courses, determinism, completion locks).
let redSeriesWins=0,blueSeriesWins=0,sweeps=0,threeRounders=0;
const seenCourses=new Set();
for(let i=0;i<60;i++){
  const seed='duel-seed-'+i;
  const d=D.create(seed);
  const trace=[];
  while(!d.done){
    const r=d.round,course=d.course,starter=r%2;
    assert.equal(d.turn,starter);
    assert.equal(D.choices(d).length,6-r);
    const pickA={
      runner:D.choices(d)[(i+r)%D.choices(d).length].id,
      call:legalPlans[(i+r*2)%legalPlans.length][0],
      signal:legalPlans[(i+r*2)%legalPlans.length][1]
    };
    assert.equal(D.lock(d,pickA),null);
    assert.equal(d.turn,1-starter);
    assert.equal(D.choices(d).length,6-r);
    const pickB={
      runner:D.choices(d)[(i*3+r+1)%D.choices(d).length].id,
      call:legalPlans[(i*3+r+5)%legalPlans.length][0],
      signal:legalPlans[(i*3+r+5)%legalPlans.length][1]
    };
    const m=D.lock(d,pickB);
    const p0=starter===0?pickA:pickB;
    const p1=starter===1?pickA:pickB;
    assertMatch(m,course,p0,p1);
    seenCourses.add(course);
    trace.push([pickA,pickB]);
  }
  assert.ok(d.round===2||d.round===3);
  assert.equal(d.history.length,d.round);
  assert.equal(d.wins[0]+d.wins[1],d.round);
  assert.equal(Math.max(d.wins[0],d.wins[1]),2);
  assert.equal(new Set(d.history.map(m=>m.course)).size,d.round,'Courses must be distinct each round');
  assert.equal(new Set(d.used[0]).size,d.round,'Red Barn reused a guest');
  assert.equal(new Set(d.used[1]).size,d.round,'Blue Barn reused a guest');
  assert.deepEqual(D.choices(d),[]);
  assert.throws(()=>D.lock(d,{runner:poolIds[5],call:0,signal:0}));

  if(d.wins[0]===2)redSeriesWins++;
  else blueSeriesWins++;
  if(d.round===2)sweeps++;
  else threeRounders++;

  // Replay with identical seed and picks must produce identical state and history.
  const replay=D.create(seed);
  for(const [pickA,pickB] of trace){
    assert.equal(D.lock(replay,pickA),null);
    D.lock(replay,pickB);
  }
  assert.deepEqual(replay,d);
}
assert.ok(redSeriesWins>0&&blueSeriesWins>0,'Both teams should win series across seeds');
assert.ok(sweeps>0&&threeRounders>0,'Should cover both 2-0 sweeps and 2-1 series');
assert.equal(seenCourses.size,C.courses.length,'All courses should be reachable');

// 6. Zero career-state mutation or shared RNG leakage.
assert.deepEqual(C.circuit.stable,stableBefore);
assert.deepEqual(career,careerBefore);
const isoA=C.create('duel-iso'),isoB=C.create('duel-iso');
const side=D.create('duel-iso');
D.lock(side,{runner:poolIds[0],call:0,signal:1});
D.lock(side,{runner:poolIds[1],call:1,signal:3});
for(const st of [isoA,isoB]){
  C.transact(st,{type:'lock',plan:{bird:1,bank:[],drill:null}});
  C.transact(st,{type:'compete',tactic:1});
}
assert.deepEqual(isoA,isoB);

console.log('Duel rules verified: 60 series, '+runtimeBytes+' bytes runtime, 0 career side effects.');
