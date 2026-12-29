// node tests/later-seasons.cjs
// What a farm is told in its later seasons fits what can still happen: going
// down, an egg that is nearly paid for, contracts, breeding and old records.
'use strict';
const assert=require('node:assert/strict');
globalThis.window=globalThis;
for(const f of ['engine','dynasty','homestead','circuit','worms','flight','obstacle-course','olympic-pairs','relay-race','tug-of-war','birds','market','planner','pull','storage','scorecard','planner-ui','guide','modes','journey','ceremony','story','chronicle','alumni'])require('../game/'+f+'.js');
const C=globalThis.CTL,run=(s,type,f={})=>C.transact(s,{type,...f});
const step=(s,f={})=>{
  const me=s.owners[0];
  if(s.phase==='yard')run(s,'lock',{plan:{bird:me.roster.slice().sort((a,b)=>s.birds[b].pep-s.birds[a].pep)[0],bank:[],drill:null}});
  else if(s.phase==='lineup')run(s,'compete',{tactic:-1});
  else if(s.phase==='results')run(s,'next');
  else if(s.phase==='sell')run(s,'list',{list:null});
  else if(s.phase==='bid')run(s,'settle',{bid:null});
  else if(s.phase==='receipt')run(s,'leave');
  else if(s.phase==='fair')run(s,'hatch',{plan:f.plan?.(s)||{pair:null,retire:[]}});
  else run(s,'season');
};
const until=(s,want,f)=>{for(let n=0;n<900&&!want(s);n++)step(s,f);assert.ok(want(s));return s};
const egg=s=>{const o=s.owners[0],of=x=>o.roster.filter(id=>s.birds[id].sex===x);for(const h of of('H'))for(const r of of('R'))if(!C.pairError(s,o,h,r))return {pair:[h,r],retire:[]};return null};

// ---- A farm about to go down is not told to stay up, on any page.
let falls=0;
for(const seed of ['drop1','drop2','drop3','drop4','drop5','drop6']){
  const s=C.create(seed,'Willow Farm','crown');
  for(let year=0;year<2;year++){
    const div=s.owners[0].div;
    until(s,s=>s.day===8&&s.phase==='results');
    const last=C.standings(s,div).findIndex(o=>(o.id??o)===0)+1;
    const words=C.journey.summary(s),said=JSON.stringify(words.nextSteps||words);
    until(s,s=>s.phase==='recap',{plan:egg});
    const down=s.seasonReport.to>s.seasonReport.div;
    assert.equal(last>=7&&div<6,down,seed+' placed '+last);
    const after=JSON.stringify(C.journey.summary(s).nextSteps||C.journey.summary(s));
    if(down){falls++;if(!/homebred|breeding pair/i.test(words.title))assert.match(said,/goes down to (County|Market|Backyard)/,seed);assert.doesNotMatch(said,/Stay in Crown/);assert.match(after,/goes down this time/);assert.doesNotMatch(after,/return to Crown/)}
    else{assert.doesNotMatch(said,/goes down/,seed);assert.doesNotMatch(after,/goes down/)}
    step(s);
  }
}
assert.ok(falls>=4,'Only '+falls+' farms went down.');

// ---- If one press would pay for the egg, that button is there, and it works.
let rescued=0;
for(const seed of ['egg1','egg2','egg3','egg4']){
  const base=until(C.create(seed,'Willow Farm',seed==='egg4'?'crown':'standard'),s=>s.phase==='fair'),me=base.owners[0];
  // One more racer, from the county's own birds, so that somebody can rest.
  if(me.roster.length<3){
    const extra=Object.values(base.birds).find(b=>b.status==='active'&&b.owner>0&&!b.loan&&b.age<4&&base.owners[b.owner].roster.length>3)||Object.values(base.birds).find(b=>b.status==='active'&&b.owner>0&&!b.loan&&b.age<4);
    const from=base.owners[extra.owner];from.roster=from.roster.filter(id=>id!==extra.id);extra.owner=0;me.roster.push(extra.id);
  }
  me.slots=5;
  for(let coins=20;coins<150;coins++){
    const s=structuredClone(base),o=s.owners[0];o.coins=coins;
    const why=C.pull.eggCheck(s);
    if(why?.kind!=='coins')continue;
    const helps=o.roster.some(id=>{const t=structuredClone(s);if(t.owners[0].roster.length<3)return false;try{run(t,'move',{bird:id})}catch{return false}return !C.pull.eggCheck(t)});
    if(!why.fix){assert.equal(helps,false,seed+' '+coins+' coins: resting a bird would do');continue}
    rescued++;assert.match(why.text,/short of an egg\. A bird at pasture needs no feed/);
    run(s,'move',{bird:why.fix.bird});assert.equal(C.pull.eggCheck(s),null,'The button promised an egg.');
  }
}
assert.ok(rescued>=4,'Only '+rescued+' eggs were rescued.');

// ---- Your records keep a bird you let go for free, and count a co-op sale as a sale.
{
  const s=C.create('let14'),o=s.owners[0],gone=o.roster[0];
  until(s,s=>s.day===5&&s.phase==='sell');
  if(o.roster.length<3){const extra=Object.values(s.birds).find(b=>b.status==='active'&&b.owner>0&&!b.loan),from=s.owners[extra.owner];from.roster=from.roster.filter(id=>id!==extra.id);extra.owner=0;o.roster.push(extra.id);o.slots=Math.max(3,o.slots)}
  run(s,'rehome',{bird:gone});const wins=s.birds[gone].wins;
  until(s,s=>s.season===4);
  assert.equal(s.birds[gone]?.wins,wins,'A bird you let go left your records.');
  C.storage.validate(s);
  const t=C.create('coop2'),me=t.owners[0];
  until(t,t=>t.day===2&&t.phase==='sell');
  for(const id of Object.values(t.birds).filter(b=>b.status==='active'&&b.owner>0&&!b.loan).slice(0,2).map(b=>b.id)){const b=t.birds[id],from=t.owners[b.owner];from.roster=from.roster.filter(x=>x!==id);b.owner=0;b.bought=0;me.roster.push(id)}
  me.slots=5;
  const sold=me.roster.find(id=>{try{const u=structuredClone(t);run(u,'trade',{bird:id});return true}catch{return false}});
  assert.ok(sold,'Nobody could be sold to the co-op.');
  run(t,'trade',{bird:sold});assert.equal(t.milestones.sale?.bird,sold);
}

// ---- A Market Star's last chance is before the bird is too old, and contracts and drills end when they end.
{
  const s=C.create('Star4'),o=s.owners[0];
  until(s,s=>s.season===3&&s.phase==='yard');
  const b=s.birds[o.roster[0]];let noted=0;
  for(const [age,want] of [[4,/by this fair/],[2,/by season 4/]]){
    const t=structuredClone(s),x=t.birds[b.id];x.age=age;x.pep=4;x.transfers=[{from:5,to:0,price:60,season:3,day:2,auction:true}];
    let note='';for(let n=0;n<40&&!note&&t.season===3;n++){
      if(t.phase==='yard')run(t,'lock',{plan:{bird:x.id,bank:[],drill:null}});else step(t);
      note=t.matches.map(m=>(m.notes||[]).concat(m.farmNotes||[]).join(' ')).concat(JSON.stringify(t.matches)).find(v=>/Market Star · Use/.test(v))||'';
    }
    if(note){noted++;assert.match(note,want,'Age '+age)}
  }
  assert.equal(noted,2,'The Market Star note was never seen.');
  const t=structuredClone(s),dots=[];
  for(let day=1;day<=8;day++){until(t,t=>t.day===day&&t.phase==='yard');dots.push(!!C.plannerUI.pips(t).hints.find(h=>h.key==='contract'))}
  assert.deepEqual(dots,[true,true,true,true,true,true,false,false]);
  const hen=o.roster.map(id=>s.birds[id]).find(x=>x.sex==='H'),roo=o.roster.map(id=>s.birds[id]).find(x=>x.sex==='R');
  if(hen&&roo){
    const drills=()=>[...C.plannerUI.breedSim(s,hen.id,roo.id,{}).matchAll(/simDrill:hen:\d" aria-pressed="\w+" (disabled)?/g)].map(m=>!m[1]);
    hen.drill=[0,0,0];assert.deepEqual(drills(),[true,true,true]);hen.status='retired';assert.deepEqual(drills(),[false,false,false]);hen.status='active';
  }
  // The badge for a bird you bred is not for one that others bred.
  b.raised=true;b.breeder=5;assert.doesNotMatch(C.story.pedigree(b.id,s),/Raised Here/);b.breeder=0;assert.match(C.story.pedigree(b.id,s),/Raised Here/);
}
// ---- One of a thing is one thing.
{
  const s=until(C.create('almanac1'),s=>s.day===1&&s.phase==='results');
  assert.doesNotMatch(C.story.almanac(s),/\b1 (starts|heats|titles)\b/);
}
console.log('Later seasons: '+falls+' farms going down, '+rescued+' eggs rescued, records, contracts, drills and badges passed.');
