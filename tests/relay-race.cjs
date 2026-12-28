// node tests/relay-race.cjs
'use strict';
const assert=require('node:assert/strict');
for(const m of ['engine','birds','market','planner','storage'])require('../game/'+m+'.js');
const C=CTL,R=C.relayRace,s=C.create('Farm baton'),home=s.owners[0];
const initial=structuredClone(s);
const reload=x=>C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(x))));
const issue=(type,data={})=>{C.transact(s,{type,...data});reload(s)};
const bad=(type,data={})=>assert.throws(()=>C.transact(structuredClone(s),{type,...data}));
const read=()=>R.replay(s,s.board.relayRace);
const call=(k,whistle=false)=>issue('relayRaceCall',{k,whistle,round:s.board.relayRace.calls.length});
assert.equal(R.records(reload(s)).best,null);
assert.deepEqual(R.pairFor(s,0).map(b=>b.id),[2,1]);
for(const pair of [[1],[2,2],[3,1],[1,2,3],null])bad('relayRaceEnter',{pair});
bad('relayRaceCall',{round:0,k:0,whistle:false});
s.birds[1].pep=0;bad('relayRaceEnter',{pair:[2,1]});s.birds[1].pep=4;

// Both runner orders, every pace and pass, with every valid whistle timing.
const seen=new Set();
let runs=0;
function visit(e){
  const r=R.replay(s,e);
  if(!r.done){
    for(const k of [0,1,2])for(const whistle of [false,true]){
      const cmd={k,whistle,round:r.round};
      if(whistle&&(!k||!r.round||!r.ready[0])){
        assert.throws(()=>R.next(s,e,cmd));continue;
      }
      visit({...R.next(s,e,cmd).updated,practice:1+runs});
    }
    return;
  }
  runs++;
  const times=[0,0,0,0],pressure=[0,0,0,0],whistles=[0,0,0,0];
  r.history.forEach(({splits,before,totals},n)=>{
    assert.deepEqual(before,times);
    assert.equal(splits[0].k,e.calls[n].k);
    assert.equal(splits[0].whistle,e.calls[n].whistle);
    for(const [i,p] of splits.entries()){
      const team=e.field[i],base=R.options(team,n,pressure[i])[p.k];
      assert.equal(p.skill,n%2?0:2);
      if(p.whistle){assert.ok(p.k&&n);whistles[i]++}
      assert.equal(p.risk,Math.max(0,base.risk-(p.whistle?24:0)));
      if(!p.k){assert.equal(p.risk,0);assert.equal(p.fault,false)}
      if(p.fault)seen.add(n?'drop':'slip');
      assert.ok(Math.abs(p.duration-base.time-(p.fault?18:0))<=2);
      times[i]+=p.duration;
      pressure[i]=p.fault?0:p.pressure;
    }
    assert.deepEqual(totals,times);
  });
  assert.ok(whistles.every(w=>w<=1));
  assert.deepEqual(r.times,times);
  assert.deepEqual(r.places,times.map(t=>1+times.filter(x=>x<t).length));
  if(new Set(r.places).size<4)seen.add('tie');
  seen.add(r.places[0]);
}
for(const pair of [[1,2],[2,1]])visit(R.draw(s,pair,1));
assert.equal(runs,486);
assert.deepEqual(seen,new Set(['slip','drop','tie',1,2,3,4]));
assert.deepEqual(s,initial);

// Enter with a reserve and preserve its ratings across a move to pasture.
issue('recruit',{index:0});
const reserve=home.roster[2],pair=[reserve,1],pep=pair.map(id=>s.birds[id].pep);
issue('relayRaceEnter',{pair});
assert.deepEqual(pair.map(id=>s.birds[id].pep),pep.map(x=>x-1));
assert.equal(s.birds[2].pep,4);
assert.equal(s.board.relayDay,undefined);
bad('relayRaceEnter',{pair:[1,2]});
bad('relayRaceCall',{round:0,k:2,whistle:true});
bad('relayRaceCall',{round:1,k:0,whistle:false});
call(1);call(2,true);
assert.equal(read().ready[0],false);
bad('relayRaceCall',{round:2,k:1,whistle:true});
const paused=read(),copy=reload(s);
assert.deepEqual(R.replay(copy,copy.board.relayRace),paused);
issue('move',{bird:reserve});
issue('wormEnter',{bird:2});
issue('flightEnter',{bird:1});
issue('obstacleEnter',{bird:2});
issue('lock',{plan:{bird:2,bank:[],drill:null}});
bad('relayRaceCall',{round:2,k:0,whistle:false});
issue('compete',{tactic:-1});issue('next');
assert.deepEqual(read(),paused);
for(const change of [
  e=>e.field.pop(),e=>e.field[1].runners.pop(),e=>e.field[2].owner=0,
  e=>e.field[1].runners[0].id=1,e=>e.field[1].runners[1].skills[1]=17,
  e=>e.practice=1,e=>e.day=8,e=>e.calls.push({k:2,whistle:true}),e=>e.calls[0].k=3,
  e=>e.calls[1].whistle=0,e=>e.calls=Array(5).fill({k:1,whistle:false})
]){
  const changed=structuredClone(s);change(changed.board.relayRace);assert.throws(()=>reload(changed));
}
call(0);assert.equal(R.result(s),null);
const pre=structuredClone(home),shield=C.relay(s);
call(1);
const result=R.result(s),records=R.records(s);
assert.equal(result.score,read().times[0]);
assert.deepEqual(result.names,pair.map(id=>s.birds[id].name));
assert.deepEqual(home,{...pre,prestige:pre.prestige+R.awards[result.place-1]});
assert.deepEqual(C.relay(s),shield);
assert.deepEqual(records.best,result);
assert.equal(s.day,2);
bad('relayRaceCall',{round:4,k:2,whistle:false});
for(let day=2;day<=8;day++){
  issue('lock',{plan:{bird:home.roster[day%2],bank:[],drill:null}});
  issue('compete',{tactic:-1});issue('next');
  if(s.phase==='sell'){issue('list',{list:null});issue('settle',{bid:null});issue('leave')}
  assert.deepEqual(R.result(s),result);
}
issue('hatch',{plan:{pair:null,retire:[]}});
assert.deepEqual(s.seasonReport.relayRace,result);
assert.deepEqual(R.records(s),records);
issue('season');assert.deepEqual(R.records(s),records);
assert.equal(R.result(s),null);
const malformed=structuredClone(s);malformed.archive[0].relayRace.names=[];
assert.throws(()=>reload(malformed));
issue('relayRaceEnter',{pair:home.roster.slice(0,2)});
for(const k of [0,1,1,2])call(k);
assert.equal(R.records(s).best.score,Math.min(result.score,R.result(s).score));
console.log('PASS',runs,'relay strategies, order, whistle, faults, reserves, four events, saves and season rollover');
