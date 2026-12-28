// Run with node tests/worms.cjs. Includes a full fair-night rollover.
'use strict';
const assert=require('node:assert/strict');
for(const m of ['engine','birds','market','planner','storage'])require('../game/'+m+'.js');
const C=CTL,W=C.worms,s=C.create('Worms'),home=s.owners[0];
const reload=x=>C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(x))));
const issue=(type,data={})=>{C.transact(s,{type,...data});reload(s)};
const bad=(type,data={})=>assert.throws(()=>C.transact(structuredClone(s),{type,...data}));
const read=()=>W.replay(s,s.board.worms);
const call=call=>issue('wormCall',{round:s.board.worms.orders.length,call});
const original=structuredClone(s);
assert.equal(W.records(reload(s)).best,null);
bad('wormEnter',{bird:3});
bad('wormCall',{round:0,call:'dig'});
s.birds[1].pep=0;
bad('wormEnter',{bird:1});
s.birds[1].pep=4;
const seen=new Set();
for(let attempt=1;attempt<=150;attempt++){
  const practice=W.draw(s,1,attempt);
  for(let n=0;n<W.rounds;n++){
    const {plan}=W.replay(s,practice);
    assert.ok(plan.legal.length);
    const choice=plan.legal[C.int(s,plan.legal.length,'test',attempt,n)];
    practice.orders.push(choice);
    const {history,table,places,done}=W.replay(s,practice);
    const {plays,before,tug}=history.at(-1);
    assert.equal(plays.filter(p=>p.action==='tug'&&p.gain).length,Number(tug.length>0));
    assert.equal(plays.reduce((v,p)=>v+p.lost-(p.action==='steal'?p.gain:0),0),0);
    assert.deepEqual(plays.map(p=>p.action),[choice,...plan.orders.slice(1)]);
    plays.forEach((p,i)=>{
      seen.add(p.action);
      if(p.blocked)seen.add('blocked');
      if(p.gain&&p.action==='steal')seen.add('robbed');
      if(p.action==='bank'){assert.equal(p.lost,0);assert.equal(p.deposit,before[i].load)}
      assert.ok(table[i].load>=0&&table[i].load<=W.capacity);
      assert.ok(table[i].bank>=before[i].bank);
      assert.equal(table[i].load+table[i].bank,before[i].load+before[i].bank+p.gain-p.lost);
      if(done)assert.equal(table[i].load,0);
    });
    if(done){
      seen.add(places[0]);
      if(new Set(places).size<4)seen.add('tie');
    }
  }
}
assert.deepEqual(seen,new Set(['blocked','robbed','tie',1,2,3,4,'dig','tug','steal','bank']));
assert.deepEqual(s,original);
issue('wormEnter',{bird:1});
assert.equal(s.birds[1].pep,3);
assert.deepEqual(read().plan.legal,['dig','tug']);
bad('wormEnter',{bird:2});
bad('wormCall',{round:0,call:'steal'});
bad('wormCall',{round:0,call:'bank'});
call('tug');
bad('wormCall',{round:0,call:'dig'});
const first=read(),copy=reload(s);
assert.deepEqual(W.replay(copy,copy.board.worms),first);
assert.equal(first.table[0].load,5);
assert.equal(first.plan.targets[1],0);
call('bank');
assert.equal(read().table[0].bank,5);
assert.ok(read().history[1].plays[1].blocked);
for(const mutate of [
  w=>w.orders[0]='steal',w=>w.orders.push('bogus'),w=>w.field.pop(),
  w=>w.field[1].id=1,w=>w.field[2].skills[1]=Infinity,w=>w.practice=1,w=>w.day=9
]){
  const changed=structuredClone(s);
  mutate(changed.board.worms);assert.throws(()=>reload(changed));
}
while(!read().done)call(read().plan.legal[0]);
const result=W.result(s),records=W.records(s);
assert.equal(home.prestige,W.awards[result.place-1]);
assert.deepEqual(records.best,result);
bad('wormCall',{round:6,call:'dig'});bad('wormEnter',{bird:1});
assert.equal(s.birds[1].pep,3);
assert.equal(home.coins,original.owners[0].coins);
assert.equal(s.day,1);assert.deepEqual(s.matches,[]);assert.equal(s.birds[1].run,0);
for(let day=1;day<=8;day++){
  issue('lock',{plan:{bird:home.roster[day%2],bank:[],drill:null}});
  if(day===1)bad('wormEnter',{bird:1});
  issue('compete',{tactic:-1});issue('next');
  if(s.phase==='sell'){
    issue('list',{list:null});issue('settle',{bid:null});issue('leave');
  }
  assert.deepEqual(W.result(s),result);
}
issue('hatch',{plan:{pair:null,retire:[]}});
assert.deepEqual(s.seasonReport.worms,result);
assert.deepEqual(W.records(s),records);
issue('season');
assert.deepEqual(W.records(s),records);
assert.equal(W.result(s),null);
issue('wormEnter',{bird:home.roster[0]});call('dig');
const paused=read();
issue('lock',{plan:{bird:home.roster[1],bank:[],drill:null}});
bad('wormCall',{round:1,call:'dig'});
issue('compete',{tactic:-1});issue('next');
assert.deepEqual(read(),paused);
call('bank');
console.log('PASS Worm Wars tactics, medals, ties, practice isolation, replay, save guards and season rollover');
