'use strict';
const assert=require('node:assert/strict');
for(const f of ['engine','birds','planner','market','storage','circuit'])require('../game/'+f+'.js');
require('../game/carnival.js');
const C=CTL,D=C.carnival,league=C.create('Party control'),snapshot=structuredClone(league);
const tap=(g,id)=>{D.input(g,id,true);D.input(g,id,false)};
let races=0,rounds=0;
for(let humans=1;humans<=4;humans++)for(const n of [3,5,10])for(let level=0;level<3;level++)for(let seed=1;seed<=10;seed++){
  const g=D.create(humans,n,level,seed),copy=D.create(humans,n,level,seed);
  races++;
  assert.equal(g.players.filter(p=>p.key).length,humans);
  assert.equal(new Set(g.order.slice(0,5)).size,Math.min(5,n));
  assert.deepEqual(g.order,copy.order);
  if(n===10){
    assert.equal(new Set(g.order.slice(5)).size,5);
    assert.notEqual(g.order[4],g.order[5]);
  }
  for(let r=0;r<n;r++){
    assert.equal(g.phase,'brief');
    if(g.key==='tug'&&humans===2)assert.notEqual(g.players[0].team,g.players[1].team);
    const before=g.players.map(p=>p.total);
    const old=g.players[0].feathers;
    for(const s of [g,copy]){
      if(r%3===0)D.toggle(s,0);
      D.start(s);D.start(s);
      assert.equal(s.players[0].feathers,Math.max(0,old-(r%3===0?1:0)));
    }
    D.advance(g,D.limit+99);
    for(let a=0;a<D.limit;a+=13)D.advance(copy,13);
    assert.deepEqual(g.history.at(-1),copy.history.at(-1));
    assert.equal(g.tick,D.limit);
    for(const row of g.history.at(-1).rows){
      assert.ok(row.rank>=1&&row.rank<=4);
      assert.equal(row.from,before[row.id]);
      assert.equal(row.total,row.from+row.steps+row.bounce);
      assert.equal(row.bounce,D.spring(row.from+row.steps)?2:0);
      assert.equal(row.pickup,r<n-1&&D.feather(row.from+row.steps));
      assert.ok(row.score>=0&&row.boost<=2);
    }
    if(r!==n-1){D.next(g);D.next(copy)}
    rounds++;
  }
  assert.equal(g.phase,'final');
  assert.equal(g.history.length,n);
  assert.ok(g.players.every(p=>p.feathers>=0));
}
function free(key,humans=4,level=1){
  const s=D.create(humans,5,level,928,key);D.start(s);return s;
}
const test=(key,decide)=>{
  const s=free(key,key==='tug'?2:4);
  while(s.phase==='play'){decide(s,D.cue(s));D.advance(s,1)}
  const r=s.history[0].rows;
  assert.equal(r[0].rank,1);
  assert.ok(r[0].score>r[1].score);
  assert.equal(s.players[0].total,r[0].score);
  return s;
};
test('worms',(s,c)=>{
  if(!c.trap&&s.tick===c.show){tap(s,0);const score=s.players[0].score;tap(s,0);assert.equal(s.players[0].score,score)}
  if(s.tick===c.start)tap(s,1);
});
test('obstacles',(s,c)=>{if(s.tick===c.hit-21)tap(s,0)});
test('relayRace',(s,c)=>{if(s.tick===c.center)tap(s,0)});
test('flight',s=>{const p=s.players[0];if(p.y>D.band(s.tick+10)+10&&p.vy>=0)tap(s,0)});
const tug=test('tug',s=>{
  if(s.tick===0)D.input(s,1,true);
  if(s.tick===100)assert.equal(s.players[1].locked,true);
  if(s.tick%120===0)D.input(s,0,true);
  if(s.tick%120===67)D.input(s,0,false);
});
assert.equal(tug.players.filter(p=>p.team===0).length,2);
const tied=free('relayRace');D.advance(tied,800);
assert.ok(tied.history[0].rows.every(row=>row.rank===1));
const trail=D.create(4,3,1,1);
D.start(trail);
trail.players[0].total=18;trail.players[1].total=1;
D.advance(trail,D.limit);
assert.equal(trail.players[0].feathers,2);
assert.equal(trail.players[1].total,7);
assert.equal(trail.players[1].feathers,1);
D.next(trail);D.toggle(trail,0);D.start(trail);assert.equal(trail.players[0].feathers,1);
for(const {key} of D.events){
  const scores=C.circuit.stable.map(bird=>{
    const means=[0,1,2].map(level=>{
      let sum=0;
      for(let seed=0;seed<35;seed++){
        const g=D.create(1,5,level,seed,key,[{auto:true},{bird}]);
        D.start(g);D.advance(g,D.limit);
        sum+=g.players[1].score;
      }
      return sum/35;
    });
    assert.ok(means[0]<means[1]&&means[1]<means[2],key+' '+bird.name+' '+means.join('/'));
    return {bird:bird.name,score:means[1]};
  });
  const top=scores.sort((a,b)=>b.score-a.score)[0];
  console.log(key,'highest guest average on Regular',top.bird,Math.round(top.score));
}
assert.throws(()=>D.create(5));assert.throws(()=>D.create(2,2));
// Hold the cues and seat constant, trading an irrelevant stat for the one
// being measured. Every stated benefit must also work for passive spectators.
const guest=base=>({base,drill:[0,0,0]});
for(const e of D.events){
  const other=3-e.primary-e.secondary;
  for(const k of [e.primary,e.secondary]){
    const means=[3,7].map(level=>{
      const spread=[5,5,5];spread[k]=level;spread[other]=10-level;
      let total=0;
      for(let i=1;i<=80;i++){
        const s=D.create(1,5,1,i,e.key,[{bird:guest(spread),auto:true}]);
        D.start(s);D.advance(s,D.limit);
        total+=s.players[0].score;
      }
      return Math.round(total/80);
    });
    console.log(e.title,C.skills[k],means.join(' -> '));
    assert.ok(means[1]>means[0],e.title+' '+C.skills[k]);
  }
  const local=level=>{
    const s=D.create(2,5,level,75,e.key,[{auto:true},{auto:true}]);
    D.start(s);tap(s,0);assert.equal(s.players[0].last,-100);
    D.advance(s,D.limit);return s.players.slice(0,2).map(p=>p.score);
  };
  assert.deepEqual(local(0),local(2));
}
const trained={...league.birds[1],drill:[0,2,1],pep:0};
const trainedRace=D.create(4,3,1,25,'worms',[{bird:trained}]);
assert.deepEqual(trainedRace.players[0].skills,trained.base.map((x,i)=>x+[0,2,1][i]+Number(trained.knack===i)));
trained.drill[1]=0;
assert.equal(trainedRace.players[0].skills[1],trained.base[1]+2);
// Interactive, identical inputs in each venue. A clean play still beats
// an unplayed specialist, and autoplay can hand off without carrying a hold.
for(const key of D.events.map(e=>e.key)){
  const stats={worms:[4,7,4],obstacles:[7,4,4],flight:[4,4,7],relayRace:[4,4,7],tug:[4,7,4]}[key];
  const weak=stats.map(x=>10-x);
  const g=D.create(4,5,1,282,key,[stats,weak,stats,stats].map(base=>({bird:guest(base)})));
  D.start(g);
  while(g.phase==='play'){
    const c=D.cue(g),t=g.tick;
    for(const i of [0,1]){
      if(key==='worms'&&t===c.show&&!c.trap)tap(g,i);
      if(key==='obstacles'&&t===c.hit-21)tap(g,i);
      if(key==='flight'&&g.players[0].y>D.band(t+10)+10&&g.players[0].vy>=0)tap(g,i);
      if(key==='relayRace'&&t===c.center+5)tap(g,i);
      if(key==='tug'&&t===0)D.input(g,i,true);
    }
    D.advance(g,1);
  }
  const [a,b,c]=g.players;
  assert.ok(a.score>b.score&&a.score>c.score,key+' '+[a.score,b.score,c.score]);
}
for(let n=1;n<=4;n++){
  const race=D.create(n,10,1,876,null,Array.from({length:n},()=>({auto:true})));
  for(let r=0;r<10;r++){
    D.start(race);D.advance(race,D.limit);
    const report=race.history[r];
    assert.ok(report.rows.every(x=>x.auto&&x.detail&&x.score>0));
    D.next(race);
  }
  assert.equal(race.phase,'final');
  assert.ok(race.players.every(p=>p.feathers===0));
}
const mixed=free('tug');
D.input(mixed,0,true);D.input(mixed,1,true);D.control(mixed,0,true);
assert.ok(!mixed.players[0].held&&mixed.players[1].held);
D.advance(mixed,40);assert.ok(mixed.players[0].held);
D.control(mixed,0,false);assert.ok(!mixed.players[0].held);
const score=mixed.players[0].score;
D.advance(mixed,65);assert.equal(mixed.players[0].score,score);
assert.deepEqual(league,snapshot);
console.log('PASS Coop Carnival · '+races+' seeded tours, '+rounds+' rounds, 5 skill games, 3 CPU levels, ties, boosts and held inputs');
