// node tests/scorecard.cjs
'use strict';
const assert=require('node:assert/strict');
for(const f of ['engine','birds','market','planner','storage','scorecard'])require('../game/'+f+'.js');
const C=CTL,lanes=new Set(),signals=new Set();
let count=0;
for(let i=0;i<48;i++){
  const s=C.create('Review-'+i);
  C.transact(s,{type:'lock',plan:{bird:1,bank:[]}});
  const match=C.matchOf(s.fixtures),id=C.opponent(match);
  const a=s.birds[1],b=s.birds[s.lineups[id].bird];
  a.breed=i%16;a.pep=i===0?2:i%7===0?3:4;a.habits=['WW','CC','DD',''][i%4];
  b.breed=i%3===0?9:(2*i)%16;
  // Exercise high-tier responses in both lanes with a fixed rival order.
  const rival=i%3,mode=[0,1,3,4,5][i%5];
  s.owners[0].div=s.owners[id].div=0;
  if(mode===5)b.breed=9;
  C.aiWhistle=(_,o)=>o.id===id?rival:-1;
  C.aiSignal=(_,o)=>o.id===id?mode:0;
  const choice=i>16&&i<32?5:i%5;
  const signal=C.canSignal(a,i%2,choice)?choice:0;
  const tactic=a.pep<3?-1:i%2;
  const locked=structuredClone([a,b]);
  C.transact(s,{type:'compete',signal,tactic});
  const m=C.recordFor(s,s.last),birds=[s.birds[m.x],s.birds[m.y]];
  const frozen=JSON.stringify(s);
  const r=C.analyseRace(m,birds);
  assert.ok(r,'missing review '+i);
  assert.equal(JSON.stringify(s),frozen);
  assert.equal(r.actual.wins,m.heats.filter(x=>x===0).length);
  lanes.add(r.me);
  for(const p of r.plans){
    count++;signals.add(p.signal);
    const odds=C.chances(...locked,m.course,p.call,rival,p.signal,mode);
    assert.deepEqual(p.heats.map(h=>h.odds),odds,'race '+i+' '+p.name+' '+p.call);
    assert.equal(p.chance,C.majority(odds));
    const won=p.heats.map((h,k)=>odds[k]>=(r.me?101-m.rolls[k]:m.rolls[k]));
    assert.deepEqual(p.heats.map(h=>h.won),won);
    assert.equal(p.spent,Math.min(r.pep,C.signalCost(locked[0],p.call,won[p.call],p.signal)));
    assert.ok(C.canSignal(locked[0],p.call,p.signal));
    if(p.signal===4)assert.ok(p.call<=rival);
  }
  if(i===0)assert.equal(r.reason,'rest');
  for(const bird of birds)Object.assign(bird,{pep:0,best:8,run:4,habits:'WW',drill:[2,0,0]});
  assert.deepEqual(C.analyseRace(m,birds),r);
  assert.equal(C.analyseRace({...m,ratings:null},birds),null);
  assert.equal(C.analyseRace({...m,a:4,b:3},birds),null);
}
assert.equal(lanes.size,2);assert.equal(signals.size,6);
console.log('PASS',count,'alternative plans, both lanes, race-time skills, Pep, all breeds and six calls');
