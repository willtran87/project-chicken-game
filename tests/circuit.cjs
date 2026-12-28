'use strict';
const assert=require('node:assert/strict');
for(const name of ['engine','birds','market','planner','storage'])require('../game/'+name+'.js');
const C=CTL,D=C.circuit;
const s=C.create('legends'),original=structuredClone(s);
const equip={type:'rename',name:s.owners[0].farm,crest:64};
assert.throws(()=>C.transact(s,equip),/42 feathers/);
const forgery=structuredClone(s);
forgery.owners[0].crest=64;
assert.throws(()=>C.storage.validate(forgery));
const invalid=cmd=>assert.throws(()=>C.transact(s,{type:'circuit',stage:0,runner:-1,signal:0,call:1,...cmd}),/Invalid Legends/);
for(const cmd of [{runner:-2},{runner:3},{stage:1},{stage:-1},{call:3},{signal:3,call:2},{signal:2},{runner:'-1'}])invalid(cmd);
for(const v of [null,[2],[1,0,3],['1'],[8],Array(15).fill(1)])assert.throws(()=>C.storage.validate({...s,circuit:v}));
assert.deepEqual(s,original);
let count=0;
for(const [stage,{ghost}] of D.stages.entries()){
  assert.equal(D.runners(s).length,stage+3);
  const snapshot=structuredClone(s),solutions=[];
  for(const b of D.runners(s))for(const signal of D.calls)for(let call=0;call<(signal===3?2:3);call++){
    const cmd={type:'circuit',stage,runner:b.id,signal,call};
    const m=D.race(s,cmd);
    count++;
    assert.deepEqual(m,D.race(s,cmd));
    assert.equal(m.score,m.heats.filter(w=>w===0).length);
    assert.equal(Boolean(m.badges),!m.winner);
    if(m.winner)invalid({...cmd,badges:7});
    if(b.id<0)solutions.push([cmd,m]);
  }
  assert.deepEqual(snapshot,s);
  assert.ok(solutions.some(([,m])=>m.winner),'Must have a losing plan at '+stage);
  // Solve every optional objective using only previously earned guests.
  for(const flag of [1,2,4,1]){
    const solution=solutions.find(([,m])=>m.badges&flag);
    assert.ok(solution,'Impossible objective '+flag+' on stage '+stage);
    C.transact(s,solution[0]);
    C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(s))));
  }
  assert.equal(s.circuit[stage],7);
  assert.equal(D.runners(s).at(-1).name,ghost.name);
}
assert.equal(D.feathers(s.circuit),42);
const decorated=structuredClone(s);
C.transact(decorated,equip);
assert.equal(C.storage.validate(decorated).owners[0].crest,64);
const {circuit,revision,...rest}=s;
assert.deepEqual({...rest,revision:0},original);
const plan={bird:1,bank:[],drill:null};
for(const state of [s,original]){
  C.transact(state,{type:'lock',plan});
  C.transact(state,{type:'compete',tactic:1});
}
assert.deepEqual(s.matches,original.matches);
console.log(count+' Circuit plans, all 42 feathers, 14 unlocks and identical league outcomes.');
