// A live call changes when the player decides, never the dice or the AI.
'use strict';
const assert=require('node:assert/strict');
for(const f of ['engine','birds','market','planner','storage'])require('../game/'+f+'.js');
const C=CTL;
const run=(s,type,data)=>C.transact(structuredClone(s),{type,...data});
const done=s=>C.recordFor(s,s.last);
const finish=(s,tactic)=>run(s,'compete',{tactic});
let wins=0,away=0,reveals=0,decisive=0,heldGames=0;
for(let n=0;n<36;n++){
  const start=C.create('Coaching '+n);
  const lock=run(start,'lock',{plan:{bird:1+n%2,bank:[]}});
  assert.throws(()=>run(start,'hold',{heat:0}));
  assert.throws(()=>run(lock,'hold',{heat:1}));
  const preview=C.liveRace(lock);
  assert.deepEqual(preview.heats,[]);assert.equal(preview.wa,-1);assert.equal(preview.wb,-1);
  const source=JSON.stringify(lock);
  const coast=finish(lock,-1),reference=done(coast);
  const side=Number(reference.a!==0);
  away+=side;
  if(!reference.winner)wins++;
  let s=lock;
  for(let heat=0;heat<3;heat++){
    assert.equal(JSON.stringify(lock),source);
    const live=C.liveRace(s);
    for(const k of ['p','heats','rolls'])assert.deepEqual(live[k],reference[k].slice(0,heat));
    for(const k of ['wa','wb'])assert.equal(live[k],reference[k]<heat?reference[k]:-1);
    if(live.wa>=0||live.wb>=0)reveals++;
    for(const tactic of [-1,heat]){
      const result=finish(s,tactic),m=done(result);
      assert.equal(result.held,undefined);
      assert.throws(()=>finish(result,tactic));
      assert.deepEqual(m.rolls,reference.rolls);
      assert.deepEqual(m.heats.slice(0,heat),live.heats);
      assert.deepEqual(result.matches,finish(lock,tactic).matches);
      const impact=C.callImpact(m);
      if(tactic===-1)assert.equal(impact,null);
      else{
        assert.equal(impact.coast,side?100-reference.p[heat]:reference.p[heat]);
        assert.equal(impact.flipped,m.heats[heat]!==reference.heats[heat]);
        assert.equal(impact.decisive,m.winner!==reference.winner);
        if(impact.decisive)decisive++;
      }
      heldGames++;
    }
    if(heat===2){assert.throws(()=>run(s,'hold',{heat:2}));break}
    const held=run(s,'hold',{heat});
    assert.throws(()=>run(held,'hold',{heat}));
    assert.throws(()=>finish(held,heat));
    assert.deepEqual(held.owners,lock.owners);
    assert.deepEqual(held.birds,lock.birds);
    assert.deepEqual(held.matches,lock.matches);
    assert.deepEqual(held.ledger,lock.ledger);
    s=C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(held))));
  }
  assert.throws(()=>C.storage.validate({...lock,held:3}));
  assert.throws(()=>C.storage.validate({...coast,held:1}));
  const tired=structuredClone(lock);tired.birds[tired.lineups[0].bird].pep=2;
  assert.throws(()=>run(tired,'hold',{heat:0}));
  assert.throws(()=>C.storage.validate({...tired,held:1}));
}
assert.ok(wins>0&&wins<36&&away>0&&away<36&&reveals>0&&decisive>0);
console.log('PASS',heldGames,'live/quick comparisons, both lanes, reloads, hidden orders, no retroactive calls, payouts and',decisive,'decisive whistles');

// An individual earns each skill once per season, even on a loss. The bird
// changes farms mid-season. The finishing owner keeps the credit after a sale.
{
  const s=C.create('Band test'),bird=s.birds[1];
  const race=(day,a,course,heats)=>({season:s.season,day,course,a,b:1,x:1,y:3,heats});
  s.matches=[race(1,0,0,[0,1,0]),race(2,0,1,[0,1,1])];
  C.awardRosettes(s);
  assert.deepEqual(C.seasonMarks(s).get(1).days,[1,2,0]);
  assert.equal(bird.rosettes,undefined);
  bird.owner=2;
  s.matches.unshift(race(3,2,2,[2,1,1]));
  C.awardRosettes(s);C.awardRosettes(s);
  assert.deepEqual(bird.rosettes,[{season:1,day:3,owner:2}]);
  bird.owner=0;
  s.matches.push(race(8,0,6,[0,0,0]));
  C.awardRosettes(s);
  assert.equal(bird.rosettes[0].owner,2);
  s.season++;
  assert.equal(C.seasonMarks(s).size,0);
  s.matches.push(race(8,0,6,[0,0,0]));
  C.awardRosettes(s);
  assert.deepEqual(bird.rosettes,[{season:1,day:3,owner:2},{season:2,day:8,owner:0}]);
  const store=finish(run(C.create('Willow-13'),'lock',{plan:{bird:1,bank:[]}}),2);
  const award={season:1,day:1,owner:0};
  store.birds[1].rosettes=[award];
  const saved=C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(store))));
  assert.deepEqual(saved.birds[1].rosettes,[award]);
  for(const invalid of [false,[null],[award,award],[{...award,owner:64}],[{...award,day:-1}],[{...award,season:2}]]){
    store.birds[1].rosettes=invalid;
    assert.throws(()=>C.storage.validate(store),/rosette/);
  }
}
console.log('PASS skill credit on losses, repeated skills, transfers, annual reset, rosette history, save and validation');
