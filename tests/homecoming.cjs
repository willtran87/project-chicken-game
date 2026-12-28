'use strict';
const assert=require('node:assert/strict');
for(const f of ['engine','birds','market','planner','storage','homecoming','alumni'])require('../game/'+f+'.js');
const C=CTL,H=C.homecoming,earned=new Set(),career=C.create('existing');
const before=structuredClone(career);
const valid=d=>C.checkImport(C.storage.validate(structuredClone(d.s)));
const opening=H.open();
assert.deepEqual(opening.reserves,[0,65,100,160]);
assert.equal(opening.s.birds[1].run,2);
assert.equal(C.spendable(opening.s.owners[0]),52);
assert.throws(()=>H.list(opening,70));
assert.throws(()=>H.build(opening));
assert.throws(()=>H.lock(opening,1));
valid(opening);
let paths=0;
for(const [reserve,wallet,winner,price,fee,bids] of [
  [0,120,null],[65,277,5,160,16,7],[100,268,20,150,15,4],[160,133,-1,0,0,0]
]){
  const d=H.open();
  H.list(d,reserve);valid(d);
  assert.throws(()=>H.list(d,reserve));
  assert.equal(d.s.owners[0].coins,wallet);
  assert.deepEqual(d.sale,reserve?{winner,price,fee,bids}:null);
  assert.equal(d.s.birds[1].run,reserve?0:2);
  const sold=winner>0;
  const alumni=C.alumni.list(d.s);
  assert.equal(alumni.length,sold?1:0);
  if(winner===5)assert.equal(alumni[0].nextRematch.day,5);
  H.travel(d);valid(d);
  assert.equal(d.s.day,5);
  assert.throws(()=>H.lock(d,0));
  if(sold)assert.throws(()=>H.lock(d,1));
  for(const bird of d.s.owners[0].roster){
    const ready=structuredClone(d);
    H.lock(ready,bird);valid(ready);
    assert.throws(()=>H.race(ready,4));
    if(bird===129)assert.throws(()=>H.race(ready,1));
    for(const call of C.tactics(ready.s.birds[bird])){
      paths++;
      const a=structuredClone(ready),m=H.race(a,call);
      valid(a);
      assert.equal(m.exhibition&&m.storyRace,true);
      assert.equal(m.guestBirds[m.a===0?0:1].id,bird);
      assert.equal(m.heats.filter(id=>id===m.winner).length>=2,true);
      if(winner===5){
        assert.equal(a.other,1);
        assert.equal(m.winner,call===0||call===2?0:5);
        assert.equal(C.alumni.list(a.s)[0].reunions.length,1);
      }
      if(!reserve&&bird===1)assert.equal(a.s.birds[1].run,3);
      assert.throws(()=>H.race(a,call));
      const coins=a.s.owners[0].coins;
      if(sold){
        H.build(a);valid(a);
        assert.equal(a.s.owners[0].coins,coins-105);
        assert.equal(a.s.owners[0].slots,4);
      }
      assert.throws(()=>H.build(a));
      assert.equal(a.s.owners[0].coins,coins-(sold?105:0));
      earned.add(a.stamp);
    }
  }
}
assert.equal(paths,28);
assert.deepEqual([...earned].sort(),[0,1,2,3,4,5]);
assert.deepEqual(H.open(),opening);
assert.deepEqual(career,before);
console.log('PASS Mabel’s Return · 4 market outcomes, 28 legal paths, 6 postcards, alumni rematch, valid saves and construction budgets');
