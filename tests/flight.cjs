// node tests/flight.cjs
'use strict';
const assert=require('node:assert/strict');
for(const m of ['engine','birds','market','planner','storage'])require('../game/'+m+'.js');
const C=CTL,F=C.flight,s=C.create('Takeoff'),home=s.owners[0],original=structuredClone(s);
const reload=x=>C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(x))));
const issue=(type,data={})=>{C.transact(s,{type,...data});reload(s)};
const bad=(type,data={})=>assert.throws(()=>C.transact(structuredClone(s),{type,...data}));
const read=()=>F.replay(s,s.board.flight);
const run=(round,angle,sprint=false)=>issue('flightRun',{round,angle,sprint});
const flap=(round,cue)=>issue('flightCue',{round,cue});
assert.equal(F.records(reload(s)).best,null);
bad('flightEnter',{bird:3});bad('flightRun',{round:0,angle:32,sprint:false});
s.birds[1].pep=0;bad('flightEnter',{bird:1});s.birds[1].pep=4;

// Extremes of the saved skill range, all three ramps and gusts in both directions.
for(const dash of [0,16])for(const flair of [0,16])for(const height of [1.6,2.4,3.2])
for(const wind of [-3,0,3])for(const angle of F.angles)for(const sprint of [false,true])
for(const cue of F.cues)for(const variance of [-.4,.4]){
  const f=F.flight({dash,flair},{height,wind},{angle,sprint},cue,variance);
  assert.deepEqual(f.path[0],{x:0,y:height});
  assert.equal(f.path.at(-1).y,0);
  assert.equal(Math.round(f.path.at(-1).x*10),f.distance);
  assert.ok(f.beat>=0&&f.beat<f.path.length-1);
  assert.ok(f.path.every((p,i)=>p.y>=0&&(!i||p.x>f.path[i-1].x)));
  assert.ok(f.risk>=2&&f.risk<=80);
}
const seen=new Set();
for(let attempt=1;attempt<=160;attempt++){
  const e=F.draw(s,1,attempt);
  for(let n=0;n<3;n++){
    F.order(e,{type:'flightRun',round:n,angle:F.angles[(attempt+n)%3],sprint:n===attempt%3});
    F.order(e,{type:'flightCue',round:n,cue:F.cues[(attempt+n)%3]});
  }
  const {history,places,best}=F.replay(s,e);
  assert.deepEqual(history.map(t=>t.weather.forecast).sort(),[-2,0,2]);
  assert.deepEqual(history.map(t=>t.weather.height),[1.6,2.4,3.2]);
  for(const {weather,flights} of history){
    assert.ok(Math.abs(weather.wind-weather.forecast)<=1);
    for(const f of flights){
      seen.add(f.tumble?'tumble':'clean');
      assert.equal(f.mark,f.tumble?Math.round(f.distance*.75):f.distance);
    }
  }
  best.forEach((mark,i)=>{
    assert.equal(mark,Math.max(...history.map(t=>t.flights[i].mark)));
    assert.equal(places[i],1+best.filter(d=>d>mark).length);
    assert.equal(history.filter(t=>t.flights[i].plan.sprint).length,1);
  });
  if(new Set(places).size<4)seen.add('tie');
  seen.add(places[0]);
}
assert.deepEqual(seen,new Set(['tumble','clean','tie',1,2,3,4]));
assert.deepEqual(s,original);

issue('flightEnter',{bird:1});
assert.equal(s.birds[1].pep,3);
bad('flightEnter',{bird:2});bad('flightCue',{round:0,cue:'crest'});
bad('flightRun',{round:0,angle:99,sprint:false});
bad('flightRun',{round:0,angle:32,sprint:1});
run(0,32,true);
const paused=read(),copy=reload(s);
assert.deepEqual(F.replay(copy,copy.board.flight),paused);
assert.equal(paused.history.length,0);assert.equal(paused.sprintReady,false);
bad('flightRun',{round:1,angle:32,sprint:false});
bad('flightCue',{round:0,cue:'jump'});
issue('wormEnter',{bird:2});issue('wormCall',{call:'dig',round:0});
assert.deepEqual(read(),paused);
issue('lock',{plan:{bird:2,bank:[],drill:null}});
bad('flightCue',{round:0,cue:'early'});
issue('compete',{tactic:-1});issue('next');
assert.deepEqual(read(),paused);
flap(0,'crest');
bad('flightCue',{round:0,cue:'crest'});
bad('flightRun',{round:1,angle:32,sprint:true});
run(1,18);
for(const change of [
  e=>e.field.pop(),e=>e.field[1].id=1,e=>e.field[1].dash=17,e=>e.day=8,e=>e.practice=1,
  e=>e.attempts[0].cue='bogus',e=>delete e.attempts[0].cue,e=>e.attempts[1].sprint=true,
  e=>e.attempts[1].angle=44,e=>e.attempts.push(null)
]){
  const edited=structuredClone(s);
  change(edited.board.flight);assert.throws(()=>reload(edited));
}
flap(1,'early');run(2,46);
const before=structuredClone(home);
assert.equal(F.result(s),null);
flap(2,'flare');
const end=read(),result=F.result(s),records=F.records(s);
assert.equal(result.score,end.best[0]);
assert.deepEqual(home,{...before,prestige:before.prestige+F.awards[result.place-1]});
assert.deepEqual(records.best,result);
assert.equal(s.day,2);assert.deepEqual(s.board.worms.orders,['dig']);
bad('flightCue',{round:2,cue:'early'});bad('flightEnter',{bird:1});
for(let day=2;day<=8;day++){
  issue('lock',{plan:{bird:home.roster[day%2],bank:[],drill:null}});
  issue('compete',{tactic:-1});issue('next');
  if(s.phase==='sell'){
    issue('list',{list:null});issue('settle',{bid:null});issue('leave');
  }
  assert.deepEqual(F.result(s),result);
}
issue('hatch',{plan:{pair:null,retire:[]}});
assert.deepEqual(s.seasonReport.flight,result);
assert.deepEqual(F.records(s),records);
issue('season');
assert.deepEqual(F.records(s),records);
assert.equal(F.result(s),null);
issue('flightEnter',{bird:home.roster[0]});
assert.equal(read().sprintReady,true);
console.log('PASS Flight School trajectories, standings, simultaneous events, saves, rewards and season rollover');
