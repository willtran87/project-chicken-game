// Rules tests for career growth, egg recipes and rematch isolation.
'use strict';
const assert=require('node:assert/strict');
for(const f of ['engine','birds','market','planner','storage'])require('../game/'+f+'.js');
const C=CTL,run=(s,type,params)=>C.transact(s,{type,...params});
const check=s=>C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(s))));
const s=C.create('Firefly-12'),o=s.owners[0];
const fresh=s.birds[1],b=structuredClone(fresh);
assert.equal(C.learn(b,'C'),'');assert.equal(C.learn(b,'C'),'Patient');
assert.equal(C.pepCost(b,-1),1);
C.learn(b,'W');assert.equal(C.learn(b,'W'),'Bold');
assert.equal(C.pepCost(b,1),2);assert.equal(C.pepCost(b,1,false),4);
C.learn(b,'D');assert.equal(C.learn(b,'D'),'Curious');assert.equal(C.bonus(b,1,'Dry'),1);
b.pep=3;assert.equal(C.bonus(b,1,'Dry'),0);
const extra=(breed,pep,k,g)=>C.bonus({...fresh,breed,pep},k,g);
assert.equal(extra(1,4,0,'Dry'),1);assert.equal(extra(1,4,0,'Mud'),0);
assert.equal(extra(2,4,1,'Mud'),1);assert.equal(extra(3,4,2,'Mud'),1);
assert.deepEqual([0,1,2].map(k=>extra(4,4,k,'Dry')),[1,1,0]);assert.equal(extra(4,3,1,'Dry'),0);
for(const k of [0,1,2])assert.equal(C.skill({...fresh,breed:5,pep:0},k,'Neutral'),C.total(fresh,k));
assert.deepEqual(C.eggTypes(fresh,s.birds[2]),[0]);
assert.throws(()=>run(s,'build',{bird:1,build:1}));
assert.throws(()=>run(s,'project',{project:0}));
assert.throws(()=>run(s,'eggPlan',{pair:[1,2],breed:1}));
assert.throws(()=>run(s,'runback',{rival:1,bird:1,tactic:-1}));
function race(day){
  const id=day%2?1:2,drill=day===1?{bird:2,skill:0}:day===2?{bird:1,skill:2}:null;
  run(s,'lock',{plan:{bird:id,drill}});
  if(day===1){
    assert.equal(s.birds[2].build,1);assert.equal(o.coins,300);
    assert.equal(C.bonus(s.birds[2],0,'Dry'),2);
    assert.throws(()=>run(s,'build',{bird:2,build:0}));
  }
  run(s,'compete',{tactic:-1});run(s,'next');
  if(s.phase==='sell'){run(s,'list',{list:null});run(s,'settle',{bid:null});run(s,'leave')}
}
race(1);
run(s,'project',{project:0});assert.equal(C.drillCost(o),15);
assert.throws(()=>run(s,'project',{project:0}));
const rival=+Object.keys(s.series)[0],cmd={bird:2,rival,tactic:2};
const before=structuredClone(s);
run(s,'runback',cmd);
const same=run(structuredClone(before),'runback',cmd);
assert.deepEqual(s.runback,same.runback);
assert.equal(s.birds[2].pep,3);assert.equal(C.pennants(s),1);
for(const key of ['fixtures','matches','ledger','day','phase'])assert.deepEqual(s[key],before[key]);
for(const key of ['wins','played','coins','heats'])assert.equal(o[key],before.owners[0][key]);
assert.throws(()=>run(check(s),'runback',cmd));assert.equal(o.prestige,before.owners[0].prestige+3);
run(s,'project',{project:1});
race(2);
assert.equal(s.birds[1].pep,3);assert.equal(o.coins,194);assert.equal(s.birds[1].build,3);
assert.equal(C.bonus(s.birds[1],2,'Mud'),2);
assert.equal(C.resting({...s.birds[1],build:2}),2);
assert.equal(C.resting({...s.birds[1],build:2,pep:0}),3);
run(s,'eggPlan',{pair:[1,2],breed:1});
for(let d=3;d<=8;d++){
  if(d===7)run(s,'project',{project:2});
  race(d);
}
assert.equal(C.eggCost(o),45);assert.equal(s.phase,'fair');
assert.equal(check(s).eggPlan.breed,1);assert.equal(C.mood(s.birds[1]),'C');
assert.deepEqual(C.eggTypes(s.birds[1],s.birds[2]),[0,1,3,6]);
assert.throws(()=>run(structuredClone(s),'hatch',{plan:{pair:[1,2],breed:5}}));
for(let breed=0;breed<C.breeds.length;breed++){
  const state=structuredClone(s),a=state.birds[1],b=state.birds[2];
  if([2,8,11,14].includes(breed))b.drill[1]=1;
  if(breed===7)b.drill[0]++;
  const pair={4:[0,1],5:[0,1],9:[3,0],10:[6,0],11:[2,0],12:[4,0],13:[2,4],14:[1,12],15:[5,10]}[breed];
  if(pair)[a.breed,b.breed]=pair;
  assert.ok(C.eggTypes(a,b).includes(breed));
  run(state,'eggPlan',{pair:[1,2],breed});
  assert.equal(check(state).eggPlan.breed,breed);
  run(state,'hatch',{plan:{pair:[1,2],breed}});
  const hatch=state.birds[state.seasonReport.chick];
  assert.equal(hatch.breed||0,breed);assert.deepEqual(hatch.drill,[0,0,0]);
  assert.equal(hatch.build,undefined);assert.equal(hatch.habits,undefined);
  assert.equal(state.eggPlan,undefined);
  if(breed)assert.equal(state.discoveries[breed].bird,hatch.id);
  run(state,'season');const saved=check(state);
  assert.deepEqual(saved.owners[0].projects,[0,1,2]);assert.equal(saved.birds[hatch.id].breed||0,breed);
  assert.equal(saved.series[rival].flags,1);assert.equal(saved.runback.season,1);
}
for(const bad of [{breed:C.breeds.length},{build:3,drill:[0,0,0]},{habits:'WWWWC'},{habits:'X'}]){
  const copy=structuredClone(s);Object.assign(copy.birds[2],bad);assert.throws(()=>check(copy));
}
for(const bad of [{series:{1:{}}},{runback:null},{eggPlan:{breed:1}},{discoveries:{5:{season:1,bird:1}}}]){
  assert.throws(()=>check({...s,...bad}));
}
const legacy=structuredClone(s);delete legacy.series;C.restoreSeries(legacy);C.restoreSeries(legacy);
assert.equal(Object.values(legacy.series).reduce((n,r)=>n+r.wins+r.losses,0),8);
const oldRow=C.series(legacy,rival);oldRow.last.won=false;
C.recordDuel(legacy,{a:0,b:rival,winner:0,season:2,day:1,score:2,names:['Mabel','Ada'],course:2});
assert.equal(oldRow.flags,1);
console.log('PASS sixteen hatches, recipes, egg plans, habits, builds, training, construction, rivalry, rematch, invalid saves and legacy records');
