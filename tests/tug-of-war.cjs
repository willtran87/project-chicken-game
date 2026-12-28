// node tests/tug-of-war.cjs
'use strict';
const assert=require('node:assert/strict');
for(const m of ['engine','birds','market','planner','storage'])require('../game/'+m+'.js');
const C=CTL,T=C.tug,s=C.create('Tug of War'),home=s.owners[0];
const initial=structuredClone(s);
const reload=x=>C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(x))));
const issue=(type,data={})=>{C.transact(s,{type,...data});reload(s)};
const bad=(type,data={})=>assert.throws(()=>C.transact(structuredClone(s),{type,...data}));
const read=()=>T.replay(s,s.board.tug);
const call=k=>issue('tugCall',{round:s.board.tug.calls.length,k});
assert.deepEqual(T.pairFor(s,0).map(b=>b.id),[1,2]);
assert.equal(T.records(reload(s)).best,null);
for(const pair of [[1],[1,1],[2,3],[1,2,3],null])bad('tugEnter',{pair});
bad('tugCall',{round:0,k:0});
s.birds[2].pep=0;bad('tugEnter',{pair:[1,2]});s.birds[2].pep=4;
const test=T.draw(s,[1,2]).field[0],swapped=T.draw(s,[2,1]).field[0];
assert.deepEqual(T.calls.map((_,k)=>T.strength(test,k)),[5,5.5,8]);
assert.equal(T.strength(swapped,2),3);
const equal={runners:[{skills:[5,5,5]},{skills:[5,5,5]}]};
for(let k=0;k<3;k++){
  assert.equal(T.chance(test,test,k,k),50);
  assert.equal(T.chance(equal,equal,k,(k+2)%3),74);
  assert.equal(T.chance(equal,equal,k,(k+1)%3),26);
}
assert.equal(T.chance(test,test,0,2),62);
// Exercise all legal calls at each observed grip level across different fields.
// The rival cannot react to the player's hidden choice on the same pull.
const seen=new Set(),calls=new Set();
const runs=500;
for(let i=1;i<=runs;i++){
  let e=T.draw(s,i%2?[1,2]:[2,1],i),r=T.replay(s,e);
  while(!r.done){
    const p=r.current,n=e.calls.length,cmd={round:n};
    assert.ok(n<12);
    assert.equal(p.odds.reduce((x,y)=>x+y),100);
    assert.equal(p.odds[2]===0,p.grip[1]<2);
    const moves=[];
    for(const o of p.options){
      const k=o.k;
      assert.equal(o.legal,k!==2||p.grip[0]>=2);
      if(!o.legal){assert.throws(()=>T.next(s,e,{...cmd,k}));continue}
      const next=T.next(s,e,{...cmd,k}),t=next.race.history[n];
      assert.equal(t.a,k);assert.ok(p.odds[t.b]>0);
      assert.ok(t.pct>=10&&t.pct<=90);
      assert.equal(t.position,p.position);
      assert.equal(o.chance,Math.round(p.odds.reduce((sum,w,b)=>sum+w*T.chance(e.field[0],e.field[p.right],k,b),0)/100));
      const win=t.after>p.position,w=win?k:t.b,l=win?t.b:k;
      const step=w===2||w===0&&l===2?2:1;
      assert.equal(t.after,Math.max(-3,Math.min(3,t.position+(win?step:-step))));
      assert.equal(t.end,Math.abs(t.after)===3||t.pull>=5&&t.after!==0);
      if(!t.end){
        const after=next.race.current;
        assert.equal(after.pull,t.pull+1);
        assert.equal(after.position,t.after);
        assert.deepEqual(after.grip,t.grip.map((g,j)=>Math.min(3,g+[1,0,-2][j?t.b:k])));
        assert.equal(after.grip[0],o.after);
      }else if(t.title==='Semifinal'){
        const after=next.race.current,wonMatch=t.after>0;
        assert.equal(after.title,wonMatch?'Gold match':'Bronze match');
        assert.equal(after.position,0);assert.equal(after.pull,1);
        assert.deepEqual(after.grip,[2,2]);
        assert.equal(after.right,next.race.matches[1][wonMatch?'winner':'loser']);
      }
      calls.add(k+':'+t.b);
      if(t.pull===6){assert.equal(t.position,0);assert.ok(t.end);seen.add('decider')}
      if(t.pull<5&&t.end)seen.add('early');
      moves.push(next);
    }
    assert.equal(new Set(moves.map(x=>x.race.history[n].b)).size,1);
    const chosen=moves[C.int(s,moves.length,'coach',i,n)];
    r=chosen.race;e=chosen.updated;
  }
  assert.equal(r.matches.length,4);
  assert.deepEqual(r.places.slice().sort(),[1,2,3,4]);
  for(const m of r.matches.slice(2)){
    assert.equal(r.places[m.winner],m.title==='Gold match'?1:3);
    assert.equal(r.places[m.loser],r.places[m.winner]+1);
  }
  assert.equal(r.score,r.matches[0].position+r.matches[2].position);
  assert.deepEqual(T.replay(s,e),r);
  seen.add(r.places[0]);
}
assert.deepEqual(seen,new Set([1,2,3,4,'decider','early']));
assert.equal(calls.size,9);assert.deepEqual(s,initial);

issue('recruit',{index:0});
const reserve=home.roster[2],pair=[1,reserve],pep=pair.map(id=>s.birds[id].pep);
issue('tugEnter',{pair});
assert.deepEqual(pair.map(id=>s.birds[id].pep),pep.map(x=>x-1));
assert.equal(s.birds[2].pep,4);
bad('tugEnter',{pair});bad('tugCall',{round:1,k:1});bad('tugCall',{round:0,k:3});
call(2);bad('tugCall',{round:1,k:2});bad('tugCall',{round:0,k:0});
const paused=read();
issue('move',{bird:reserve});
issue('relayRaceEnter',{pair:[1,2]});
issue('wormEnter',{bird:2});issue('flightEnter',{bird:1});issue('obstacleEnter',{bird:2});
issue('lock',{plan:{bird:2,bank:[],drill:null}});
bad('tugCall',{round:1,k:1});
issue('compete',{tactic:-1});issue('next');
const copy=reload(s);
assert.deepEqual(T.replay(copy,copy.board.tug),paused);
for(const corrupt of [
  e=>e.field.pop(),e=>e.field[0].runners.pop(),e=>e.field[1].owner=0,e=>e.field[0].runners[1].id=1,
  e=>e.field[1].runners[0].skills[0]=17,e=>e.practice=1,e=>e.day=8,e=>e.calls.push(2),
  e=>e.calls[0]=null,e=>e.calls=[1.5],e=>e.calls=Array(13).fill(0)
]){
  const x=structuredClone(s);corrupt(x.board.tug);assert.throws(()=>reload(x));
}
const pre=structuredClone(home),shield=C.relay(s),relay=structuredClone(s.board.relayRace);
while(!read().done)call(1);
const result=T.result(s),records=T.records(s);
assert.deepEqual(result.names,pair.map(id=>s.birds[id].name));
assert.equal(result.score,read().score);
assert.deepEqual(home,{...pre,prestige:pre.prestige+T.awards[result.place-1]});
assert.deepEqual(C.relay(s),shield);assert.deepEqual(s.board.relayRace,relay);
assert.deepEqual(records.best,result);
bad('tugCall',{round:s.board.tug.calls.length,k:0});
for(let day=2;day<=8;day++){
  issue('lock',{plan:{bird:home.roster[day%2],bank:[],drill:null}});
  issue('compete',{tactic:-1});issue('next');
  if(s.phase==='sell'){issue('list',{list:null});issue('settle',{bid:null});issue('leave')}
  assert.deepEqual(T.result(s),result);
}
issue('hatch',{plan:{pair:null,retire:[]}});
assert.deepEqual(s.seasonReport.tug,result);assert.deepEqual(T.records(s),records);
issue('season');assert.equal(T.result(s),null);assert.deepEqual(T.records(s),records);
const malformed=structuredClone(s);malformed.archive[0].tug.score=7;
assert.throws(()=>reload(malformed));
issue('tugEnter',{pair:home.roster.slice(0,2)});
while(!read().done)call(0);
assert.deepEqual(T.records(s).best,[result,T.result(s)].sort((a,b)=>a.place-b.place||b.score-a.score)[0]);
console.log('PASS',runs,'tournaments, counters, deciders, grip, five events, imports, records and season rollover');
