// Race day has the whole league on the track. The three races beside yours are
// the league's own: before the finish they show what has been run so far, and
// they end as the league table says they did.
'use strict';
const assert=require('node:assert/strict');
for(const f of ['engine','birds','market','planner','storage'])require('../game/'+f+'.js');
const C=CTL;C.ui={};
require('../game/coaching.js');
let races=0,days=0,fairs=0,called=0;
for(let n=0;n<14;n++){
  let s=C.create('League '+n);
  const play=(type,more)=>C.transact(s,{type,...more});
  for(let season=1;season<=2;season++){
    const o=s.owners[0];
    assert.deepEqual(C.alongside(s,{...C.matchOf(s.fixtures)}),[],'Nothing runs before the farms have picked.');
    for(let day=1;day<=8;day++){
      const f=C.matchOf(s.fixtures),foe=s.owners[C.opponent(f)],next=day<7?C.matchOf(s.schedule[day]).course:6;
      const plan=C.aiMorning(s,o,foe,f.course,next);
      play('lock',{plan});days++;if(day===8)fairs++;
      const seen=[],look=()=>{
        const before=JSON.stringify(s),live=C.liveRace(s),list=C.alongside(s,live);
        assert.equal(JSON.stringify(s),before,'Looking at the other races changes nothing.');
        assert.equal(list.length,3,'Four races, eight farms.');
        const farms=[live,...list].flatMap(m=>[m.a,m.b]);
        assert.equal(new Set(farms).size,8);
        if(day<8)assert.ok(farms.every(id=>s.divisions[o.div].includes(id)));
        for(const m of list)assert.equal(m.heats.length,live.heats.length,'The others are never ahead of your race.');
        seen.push(list);
      };
      look();
      const held=n%2&&s.birds[plan.bird].pep>=3;
      if(held)for(let heat=0;heat<2;heat++){play('hold',{heat});look()}
      const x=s.birds[plan.bird],y=s.birds[s.lineups[foe.id].bird];
      play('compete',{tactic:held?2:n%3?-1:C.aiWhistle(s,o,x,y,f.course,next)});
      const mine=C.recordFor(s,s.last),after=C.alongside(s,mine);
      assert.equal(after.length,3);
      for(const list of seen)for(const early of list){
        const end=after.find(m=>m.a===early.a&&m.b===early.b),k=early.heats.length;assert.ok(end);races++;
        for(const key of ['x','y','course'])assert.equal(early[key],end[key]);
        for(const key of ['p','heats','rolls'])assert.deepEqual(early[key],end[key].slice(0,k),'Heat by heat, as the league records it.');
        for(const key of ['wa','wb']){assert.equal(early[key],end[key]<k?end[key]:-1);if(early[key]>=0)called++}
      }
      play('next');
      if(s.phase==='sell'){play('list',{list:null});play('settle',{bid:null});play('leave')}
    }
    play('hatch',{plan:C.aiFair(s,o)});play('season');
  }
}
// Races outside the league have only their own two farms.
const s=C.create('Alone');
for(const m of [null,{exhibition:true,a:0,b:1},{tournament:true,a:0,b:1},{a:null}])if(m)assert.deepEqual(C.alongside(s,m),[]);
assert.deepEqual(C.alongside(null,{a:0}),[]);
assert.ok(called>20&&fairs===28);
console.log('PASS',days,'race days,',fairs,'at the fair,',races,'other races match the league heat by heat,',called,'with a call made');
