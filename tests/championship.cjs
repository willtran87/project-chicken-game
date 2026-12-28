// Walk from a brand-new Backyard farm to a homebred Crown title using
// legal commands only. Keep playing through retirement and compaction.
'use strict';
const assert=require('node:assert/strict');
for(const f of ['engine','birds','planner','market','storage','modes','ceremony','journey','social'])require('../game/'+f+'.js');
const C=CTL;
C.ui={};
require('../game/coaching.js');
const roundTrip=s=>C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(s))));
let s=C.create('Ascend-116');
const play=(type,opts)=>C.transact(s,{type,...opts});
for(let year=1;year<=12;year++){
  const o=s.owners[0];
  for(let d=1;d<=8;d++){
    const m=C.matchOf(s.fixtures),r=s.owners[C.opponent(m)],tom=d<7?C.matchOf(s.schedule[d]).course:6;
    const plan=C.aiMorning(s,o,r,m.course,tom);
    if(d===8&&m.rank===1&&o.div<2){
      const star=o.roster.map(id=>s.birds[id]).filter(b=>b.breeder===0).sort((a,b)=>b.pep-a.pep)[0];
      if(star){plan.bird=star.id;plan.drill=null}
    }
    play('lock',{plan});
    const x=s.birds[plan.bird],y=s.birds[s.lineups[r.id].bird];
    const tactic=C.aiWhistle(s,o,x,y,m.course,tom);
    play('compete',{tactic,signal:tactic>=0&&x.pep===4?1:0});
    play('next');
    if(s.phase==='sell'){play('list',{list:null});play('settle',{bid:null});play('leave')}
  }
  play('hatch',{plan:C.aiFair(s,o)});
  if(year===5){
    assert.ok(o.golden);
    assert.equal(s.goldenMatch.rank,1);
    assert.equal(s.goldenMatch.winner,0);
    assert.ok(s.goldenMatch.div<2);
    assert.equal(s.birds[o.goldenBird].breeder,0);
    assert.deepEqual(s.birds[o.goldenBird].parents,[1,2]);
    assert.ok(C.journey.analyze(s).stats.hasGoldenEgg);
  }
  play('season');
  s=roundTrip(s);
}
const champ=s.birds[s.owners[0].goldenBird];
assert.equal(champ.status,'retired');
assert.ok(champ.parents.every(k=>s.birds[k]));
assert.ok(C.recordFor(s,s.goldenMatch.id));
const extra=C.ceremony.dynastyHeadlines(s)[0];
assert.ok(extra);
play('story',{id:extra.id});
assert.equal(roundTrip(s).savedNews[0].title,extra.title);
play('story',{id:extra.id});assert.equal(s.savedNews.length,0);

// CrownAudit-102 used to show the wrong winner after holding the first heat.
// Compare the entire revealed prefix, including the next heat's carry odds.
let advanced=0;
for(let i=1;i<=250;i++){
  s=C.create('CrownAudit-'+i,'Crown Farm','crown');
  play('lock',{plan:{bird:1,drill:null,bank:[]}});
  const settled=C.transact(structuredClone(s),{type:'compete',tactic:-1});
  const fin=C.recordFor(settled,settled.last);
  for(let k=0;k<3;k++){
    if(k)play('hold',{heat:k-1});
    C.ui.s=s;
    const m=C.liveRace(s),gate=C.ui.callState(m),theirCall=fin.a?fin.wa:fin.wb;
    const seen=theirCall>=0&&theirCall<k;
    assert.equal(m.rivalSignal||0,seen?fin.rivalSignal||0:0);
    for(const key of ['p','rolls','heats'])assert.deepEqual(m[key],fin[key].slice(0,k));
    const settledHold=fin.a?100-fin.p[k]:fin.p[k];
    assert.ok(gate.hold[0]<=settledHold&&settledHold<=gate.hold[1]);
    if(seen){
      if(fin.rivalSignal)advanced++;
      assert.deepEqual(gate.hold,[settledHold,settledHold]);
    }
    if(i===102&&k===1)assert.equal(m.heats[0],0);
  }
}
assert.ok(advanced>0);
const spar=C.social.spar(s.birds[1],s.birds[3],1,0,'SparSeed');
assert.match(C.social.renderSparSummary(spar),/Whistle Forage · Heat 1/);
assert.match(C.social.renderReplaySummary(C.social.importReplay(C.social.exportReplay(spar))),/Whistle Forage · Heat 1/);
console.log('Golden Egg in season 5, retired champion and parents in season 13, dynasty star, 750 coaching gates and replay labels passed.');
