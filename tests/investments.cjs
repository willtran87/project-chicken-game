// A complete three-season career with a lifetime Hall pairing.
'use strict';
const assert=require('node:assert/strict');
for(const f of ['engine','birds','market','planner','storage'])require('../game/'+f+'.js');
const C=CTL;
const act=(s,type,x={})=>C.transact(s,{type,...x});
const valid=s=>C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(s))));
function next(s){
  act(s,'next');
  if(s.phase==='sell'){
    if(s.season===2&&s.day===2)act(s,'expand');
    act(s,'list',{list:null});act(s,'settle',{bid:null});act(s,'leave');
  }
}
function fixture(s,bird,drill){
  act(s,'lock',{plan:{bird,bank:[],drill}});
  act(s,'compete',{tactic:s.birds[bird].pep>=3?0:-1});
  next(s);
}
function setup(i){
  const s=C.create('Relay-'+i),o=s.owners[0];
  C.money(s,o,800,'Test investment budget');
  for(let y=1;y<=2;y++){
    act(s,'job',{job:2});act(s,'contract',{index:1});
    for(let d=1;d<=8;d++)fixture(s,d%2?1:2,d===1&&y===1?{bird:2,skill:0}:null);
    act(s,'hatch',{plan:{pair:[1,2],breed:1,retire:y===2?[1]:[]}});
    act(s,'season');
  }
  if(!o.orders||s.birds[1].wins<2)return null;
  act(s,'project',{project:5});act(s,'project',{project:7});
  return s;
}
function run(){
  const fresh=C.create('Low budget');
  for(const type of ['relay','vet','legacy'])assert.throws(()=>act(fresh,type,{bird:1}));
  const i=8,s=setup(i);
  assert.ok(s,'Expected a qualifying Hall parent in this fixture');
  const o=s.owners[0],cash=o.coins,stamps=o.stamps||0;
  valid(s);
  const poor=structuredClone(s);poor.owners[0].coins=90;
  assert.throws(()=>act(poor,'relay'));
  assert.throws(()=>act(s,'legacy',{bird:2}));
  act(s,'relay');assert.equal(cash-o.coins,55);
  assert.throws(()=>act(s,'relay'));
  assert.throws(()=>act(s,'vet',{bird:2}));
  for(let d=1;d<=8;d++){
    const id=o.roster[(d-1)%3];fixture(s,id);
    if(d===1){
      const pep=s.birds[id].pep,before=o.coins;act(s,'vet',{bird:id});
      assert.equal(s.birds[id].pep,pep+2);assert.equal(before-o.coins,30);
      assert.throws(()=>act(s,'vet',{bird:id}));
    }
  }
  assert.equal(o.shields,1);assert.equal(C.relay(s).entrants.length,3);
  assert.equal(s.matches.filter(m=>m.rewards?.some(t=>t.startsWith('Relay Shield'))).length,1);
  assert.equal(o.stamps,stamps+1+Number(s.board.stamp));
  const fair=valid(s),pre=o.coins;
  act(s,'legacy',{bird:1});assert.equal(pre,o.coins);
  act(s,'eggPlan',{pair:[1,2],breed:1});
  assert.equal(C.eggPrice(s,o,1,2),130);assert.equal(C.eggPrice(s,o,o.roster[1],2),60);
  const limited=structuredClone(s);limited.owners[0].coins=180;
  assert.ok(C.pairError(limited,limited.owners[0],1,2,[]));
  const pass=valid(s);act(pass,'hatch',{plan:{}});
  assert.ok(!pass.birds[1].legacyChick);assert.equal(pass.seasonReport.harvest.invested,85);
  assert.ok(!pass.ledger.some(t=>t.reason.includes('Heritage egg')));
  act(s,'hatch',{plan:{pair:[1,2],breed:1}});
  const chick=s.birds[s.seasonReport.chick];
  assert.equal(s.seasonReport.harvest.invested,155);assert.equal(s.seasonReport.harvest.relay,'won');
  assert.equal(pre-o.coins-s.seasonReport.dues,130);assert.deepEqual(chick.parents,[1,2]);
  assert.equal(s.birds[1].legacyChick,chick.id);assert.equal(s.birds[1].status,'retired');
  valid(s);act(s,'season');valid(s);
  assert.equal(s.board,undefined);assert.equal(o.shields,1);
  assert.throws(()=>act(s,'legacy',{bird:1}));
  const bad=structuredClone(s);bad.birds[1].legacyChick=2;assert.throws(()=>valid(bad));
  console.log('PASS three-season career, shield, clinic, heritage, reserve, annual reset, one-time awards, cash ledger',i);
  return {seed:i,fair};
}
module.exports={setup,act,fixture,valid};
if(require.main===module)run();
