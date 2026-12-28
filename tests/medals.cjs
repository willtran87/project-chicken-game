// Career exhibition inputs are replayed on entry-day snapshots by the farm.
'use strict';
const assert=require('node:assert/strict');
for(const file of ['engine','birds','planner','market','storage'])require('../game/'+file+'.js');
const C=CTL,D=C.carnival,M=C.medals;
const reload=s=>C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(s))));
const issue=(s,type,fields={})=>C.transact(s,{type,season:s.season,...fields});
const bad=(s,type,fields)=>assert.throws(()=>issue(structuredClone(s),type,fields));
const seeded=(key,n=0)=>{
  const s=C.create('County games '+n),ids=['tug','relayRace'].includes(key)?[1,2]:[1];
  issue(s,'medalEnter',{key,ids});return s;
};
function run(s,key,auto=[true],play){
  const g=M.game(s,key,auto),money=s.owners[0].coins,points=s.owners[0].prestige,ledger=s.ledger.length;
  D.start(g);
  while(g.phase==='play'){
    if(play)play(g,D.cue(g));
    D.advance(g,1);
  }
  const fields={key,round:g.roundIndex,tape:g.tape};
  bad(s,'medalFinish',{...fields,season:s.season+1});
  bad(s,'medalFinish',{...fields,round:g.roundIndex+1});
  issue(s,'medalFinish',fields);
  bad(s,'medalFinish',fields);
  const heat=s.board[key].live.heats.at(-1),r=C[key].result(s);
  assert.deepEqual(heat.scores,g.history[0].rows.map(row=>row.score));
  const n=r?r.place-1:3;
  assert.equal(s.owners[0].coins,money+[24,14,8,0][n]);
  if(r)assert.equal(s.openCoins,s.owners[0].coins,'Olympic income must not be counted in the league payout');
  assert.equal(s.owners[0].prestige,points+[5,3,1,0][n]);
  assert.equal(s.ledger.length,ledger+Number(n<3));
  if(r){
    assert.ok(r.live);assert.equal(r.score,heat.scores[0]);
    for(const x of s.board[key].live.earned){
      const b=s.birds[x.id];
      assert.equal(x.after-x.before,4-n);
      assert.equal(b.podium.xp[M.event(key).primary],x.after);
      if(n<3)assert.ok(b.podium.medals[n]>0);
    }
  }
  assert.deepEqual(C[key].result(reload(s)),r);
  return r;
}
const manual=(g,c)=>{
  const tap=()=>{D.input(g,0,true);D.input(g,0,false)};
  if(g.key==='worms'&&!c.trap&&g.tick===c.show)tap();
  if(g.key==='obstacles'&&g.tick===c.hit-21)tap();
  if(g.key==='relayRace'&&g.tick===c.center)tap();
  if(g.key==='flight'&&g.players[0].vy>=0&&g.players[0].y>D.band(g.tick+10)+10)tap();
  if(g.key==='tug'){
    for(const i of [0,1]){
      if(g.tick%120===0)D.input(g,i,true);
      if(g.tick%120===78)D.input(g,i,false);
    }
  }
};
const medals=new Set(),brackets=new Set();
for(const {key} of D.events){
  for(let n=0;n<16;n++){
    let s=seeded(key,n);
    const ids=M.members(s.board[key].field[0]).map(x=>x.id);
    assert.ok(ids.every(id=>s.birds[id].pep===3));
    bad(s,'medalEnter',{key,ids});
    bad(s,'medalFinish',{key,round:0,tape:{auto:[true],moves:[16,8]}});
    bad(s,'medalFinish',{key,round:0,tape:{auto:[true],moves:[5760]}});
    const play=n%3===0,controls=play?(key==='tug'?[false,false]:[false]):[true];
    let r=run(s,key,controls,play?manual:null);
    if(key==='tug'){
      assert.equal(r,null);assert.equal(s.birds[1].podium,undefined);
      s=reload(s);
      brackets.add(s.board.tug.live.heats[0].won);
      r=run(s,key,[true]);
    }
    medals.add(r.place);
    assert.equal(s.day,1);assert.equal(s.matches.length,0);
    assert.ok(ids.every(id=>s.birds[id].pep===3));
    assert.throws(()=>M.game(s,key,[true]));
    assert.throws(()=>C[key].action(s,{type:'wormCall',round:0,call:'dig'}));
    for(const corrupt of [
      d=>d.board[key].live.heats[0].scores[0]++,
      d=>d.board[key].live.heats[0].place=8,
      d=>d.birds[1].podium.xp=[-1,0,0],
      d=>d.board[key].live.earned[0].id=87
    ]){
      const d=structuredClone(s);corrupt(d);assert.throws(()=>reload(d));
    }
  }
}
assert.equal(brackets.size,2);assert.equal(medals.size,4);
const s=C.create('Rollover'),home=s.owners[0];
bad(s,'medalEnter',{key:'worms',ids:[30]});bad(s,'medalEnter',{key:'tug',ids:[1,1]});
const classic=structuredClone(s);
issue(classic,'wormEnter',{bird:1});bad(classic,'medalEnter',{key:'worms',ids:[1]});
const tired=structuredClone(s);tired.birds[1].pep=0;bad(tired,'medalEnter',{key:'worms',ids:[1]});
const before=C.total(s.birds[1],1),initial=structuredClone(s.birds[1].drill);
const results={},records={};
for(const [key,ids] of [['worms',[1]],['flight',[2]],['obstacles',[1]],['relayRace',[2,1]],['tug',[1,2]]]){
  issue(s,'medalEnter',{key,ids});
  let r=run(s,key,[false],manual);
  if(!r)r=run(s,key,[false],manual);
  results[key]=r;records[key]=C[key].records(s);
}
assert.deepEqual(s.birds[1].drill,initial);
assert.equal(C.total(s.birds[1],1),before+Number(s.birds[1].podium.xp[1]>=6));
const profile=structuredClone(s.birds[1].podium);
for(let d=1;d<=8;d++){
  issue(s,'lock',{plan:{bird:home.roster[d%2],bank:[],drill:null}});
  bad(s,'medalEnter',{key:'worms',ids:[1]});
  issue(s,'compete',{tactic:-1});issue(s,'next');
  if(s.phase==='sell'){issue(s,'list',{list:null});issue(s,'settle',{bid:null});issue(s,'leave')}
  reload(s);
}
issue(s,'hatch',{plan:{pair:null,retire:[]}});reload(s);
for(const {key} of D.events){
  assert.deepEqual(s.seasonReport[key],results[key]);
  assert.deepEqual(C[key].records(s),records[key]);
}
issue(s,'season');reload(s);assert.equal(s.board,undefined);
assert.deepEqual(s.birds[1].podium,profile);
for(const {key} of D.events)assert.deepEqual(C[key].records(s),records[key]);
issue(s,'medalEnter',{key:'worms',ids:[1]});run(s,'worms',[false],manual);
assert.ok(s.birds[1].podium.xp[1]>=6);
assert.equal(C.total(s.birds[1],1),before+1);
console.log('PASS 80 medal competitions, both brackets, all places, replay validation, payouts, progression and season rollover');
