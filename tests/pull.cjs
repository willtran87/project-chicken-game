// The pull: call strengths, old records, places that open one at a time, one
// near goal after every race, a rival, and an egg that is never lost unwarned.
'use strict';
const assert=require('node:assert/strict');
for(const f of ['engine','birds','market','planner','storage','pull','modes','social'])require('../game/'+f+'.js');
const C=CTL,P=C.pull,clean=x=>!/undefined|NaN|null|\[object/.test(String(x));
const save=s=>C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(s))));

// --- Two rule sets, side by side ---
{
  const [,old,now]=C.callRules;
  assert.deepEqual([old.whistle,old.sprint,old.tired,old.pace,old.focus,old.carry,...old.counter,old.signature,old.low,old.high],[3,4,-1,1,2,1,6,2,3,15,85]);
  assert.deepEqual([now.whistle,now.sprint,now.tired,now.pace,now.focus,now.carry,...now.counter,now.signature,now.low,now.high],[6,8,-2,3,4,2,9,3,7,10,90]);
  assert.equal(C.rulesOf({}),old);assert.equal(C.rulesOf({rules:2}),now);
}
// A replay code made before the change still opens, with its own odds.
{
  const m=C.social.importReplay('CLR1-WzAsMSwxLFsyLDFdLFs0NSwzMCw2MF0sWzgyLDcyLDUwXSxbMSwxLDBdLDEsMSxbIlByZXR6ZWwiLCJNYWJlbCJdLFsiQ2FsaWNvIFJ1biIsIlBlbm55cm95YWwgRmFybSJdLFtbMSwwLDAsMCwxLDAsMCwwXSxbMCwwLDAsMCwxLDEsMCwwXV1d-6d72623b');
  assert.deepEqual(m.p,[45,30,60]);assert.equal(C.rulesOf(m),C.callRules[1]);
}
// The same three Daily Cup moves, under the code each one was shared with.
{
  C.ui={esc:String,btn:()=>'',icon:()=>'',skillIcon:()=>'',prefs:{}};
  require('../game/cup.js');
  const odds=code=>{
    const {ok,date,moves,codeVersion}=C.cup.parseCode(code);assert.equal(ok,true);
    const run=C.cup.simulateRun(date,moves,codeVersion);assert.equal(run.code,code);
    return run.matches.map(m=>m.p);
  };
  assert.deepEqual(odds('CTL1|2026-07-10|1W1-2W2-3W3'),[[65,35,50],[45,80,30],[30,35,75]]);
  assert.deepEqual(odds('CTL2|2026-07-10|1W1-2W2-3W3'),[[80,20,50],[45,90,15],[15,35,90]]);
}
// The best four of a farm's retired birds stand in copper, sign bird first.
{
  const s=C.create('Copper'),retire=(id,more)=>Object.assign(s.birds[id],{status:'retired',owner:-1,playerOwned:true,parents:null,...more});
  retire(1,{wins:3,starts:9});retire(2,{titles:1,wins:1,starts:4});retire(3,{wins:7,starts:9});retire(4,{wins:0,starts:2});retire(5,{wins:1,starts:1});
  assert.deepEqual(P.hall(s).map(b=>b.id),[2,3,1,5]);
  s.owners[0].sign=1;assert.deepEqual(P.hall(s).map(b=>b.id),[1,2,3,5]);
  const said=id=>P.tale(s,s.birds[id]).join(' ');
  assert.equal(said(1),'Raced for your farm. Three wins from 9 races. Stands in copper on the barn roof.');
  assert.match(said(2),/^Raced for your farm\. .* Stands in copper on the windmill roof\.$/);
  assert.equal(said(4),'Raced for your farm.');
  s.birds[6].status='retired';s.birds[6].owner=-1;s.birds[6].playerOwned=false;s.birds[6].breeder=3;s.birds[6].parents=null;
  assert.doesNotMatch(said(6),/copper|your farm/);
}
// A founder's talent is theirs alone.
{
  const s=C.create('Knack'),[mabel,barnaby]=[1,2].map(id=>s.birds[id]);
  assert.deepEqual([0,1,2].map(k=>C.total(mabel,k)),[8,5,3]);
  assert.deepEqual([0,1,2].map(k=>C.total(barnaby,k)),[3,5,8]);
  for(const b of Object.values(s.birds)){
    assert.equal(b.base.reduce((a,n)=>a+n,0),15);
    if(b.owner)assert.equal(b.knack,undefined);
  }
  const bad=structuredClone(s);bad.birds[1].knack=5;assert.throws(()=>save(bad));
  for(const id of [1,2])assert.equal(C.create('Knack','Crown Farm','crown').birds[id].knack,undefined);
}

// --- Places open one at a time ---
{
  const s=C.create('Places'),keys=Object.keys(P.places);
  assert.ok(keys.every(k=>P.isOpen(s,k)),'An older career has every place');
  s.welcome=true;save(s);
  const open=[];
  for(s.day=1;s.day<=8;s.day++){
    open.push(keys.filter(k=>P.isOpen(s,k)).length);
    assert.equal(P.opensToday(s),keys.find(k=>P.places[k][0]===s.day)||null);
  }
  assert.deepEqual(open,[0,1,2,3,4,4,4,4]);
  assert.deepEqual(P.raceLine(C.create('Places')),[]);
}

// --- Whole careers: overbuying, rematches and cups, saved every day ---
const seen=new Set();
let races=0,high=0,rivals=0,blocked=0,fixed=0,noEgg=0,seasons=0,rematches=0,cups=0,firstDays=0;
const kept=['runback','cup','compete','hatch','season','move'];
for(let i=0;i<12;i++){
  const s=C.create('Pull '+i),o=s.owners[0],play=(type,x={})=>{C.transact(s,{type,...x});if(kept.includes(type))save(s)};
  if(i%2)s.welcome=true;
  const first=C.matchOf(s.fixtures),count=[0,0,0];
  C.courses[first.course].heats.forEach(k=>count[k]++);
  assert.ok(count[0]>=2||count[2]>=2,'Day 1 suits one of the two starters');firstDays++;
  for(let year=1;year<=3;year++){
    let warned=false;
    const look=()=>{if(P.eggWarning(s))warned=true};
    for(let d=1;d<=8;d++){
      look();
      const m=C.matchOf(s.fixtures),r=s.owners[C.opponent(m)],tom=d<7?C.matchOf(s.schedule[d]).course:6;
      if(d===4&&P.rivalBird(s)){
        const foe=P.rivalBird(s),bird=o.roster.find(id=>s.birds[id].pep>=1);
        if(bird&&P.canRematch(s,foe.farm)){
          play('runback',{rival:foe.farm,bird,tactic:s.birds[bird].pep>=3?0:-1});rematches++;
          high+=s.runback.p.some(p=>p>85||p<15);
          assert.equal(P.canRematch(s,foe.farm),false);
        }
      }
      if(d>=5&&i%3===0){
        const bird=o.roster.find(id=>s.birds[id].pep>=3);
        if(bird)try{play('cup',{bird,tactic:0});cups++}catch(e){assert.match(e.message,/cup|round|day|prep|pep|rest|enter|bird|heat/i)}
      }
      play('lock',{plan:C.aiMorning(s,o,r,m.course,tom)});
      const x=s.birds[s.lineups[0].bird],y=s.birds[s.lineups[r.id].bird];
      play('compete',{tactic:C.aiWhistle(s,o,x,y,m.course,tom)});
      const rec=C.recordFor(s,s.last),near=P.nearly(s,rec);races++;seen.add(near.key);
      assert.equal(rec.rules,C.RULES);assert.ok(rec.p.every(p=>p>=10&&p<=90));high+=rec.p.some(p=>p>85||p<15);
      assert.ok(clean(near.text)&&near.text.length<=62,'Near goal: '+near.text);
      const line=P.raceLine(s);assert.equal(line.length,d);assert.equal(line[d-1]>=0,rec.winner===0);
      for(const id of o.roster){const t=P.tale(s,s.birds[id]);assert.ok(t.length>=2&&t.length<=4&&t.every(clean),t.join(' '))}
      const foe=P.rivalBird(s);
      if(foe){
        rivals++;const b=s.birds[foe.id];
        assert.ok(b.owner!==0&&foe.lost>0&&b.status==='active');
        assert.ok(P.tale(s,b).some(t=>t.startsWith('Your rival.')));assert.ok(P.tale(s,b).every(clean));
      }
      look();play('next');
      if(s.phase==='sell'){
        look();play('list',{list:null});look();
        const cap=Math.floor(C.maxBid(s,o)/5)*5,lot=s.lots.filter(l=>l.seller!==0&&l.reserve<=cap).sort((a,b)=>a.reserve-b.reserve)[0];
        play('settle',{bid:lot&&(i+d+year)%2?{bird:lot.bird,max:cap}:null});look();play('leave');
      }
    }
    seasons++;
    const why=P.eggCheck(s);
    if(why){
      blocked++;assert.ok(warned,'Blocked egg without a warning');assert.ok(clean(why.text));
      if(why.fix){
        assert.equal(why.fix.ready,true);
        play('move',{bird:why.fix.bird,...(why.fix.swap?{swap:why.fix.swap}:{})});
        // A full coop can take a second press. After that nothing is in the way.
        const then=P.eggCheck(s);
        if(then?.fix)play('move',{bird:then.fix.bird,...(then.fix.swap?{swap:then.fix.swap}:{})});
        assert.equal(P.eggCheck(s),null,'The button promised an egg');
        if(!then)fixed++;
      }
    }
    play('hatch',{plan:(i+year)%4?C.aiFair(s,o):{}});
    if(!s.seasonReport.chick){
      noEgg++;const best=P.birdOfSeason(s);
      assert.ok(best&&s.birds[best.id]&&best.wins<=best.starts,'Somebody closes the season');
    }
    play('season');assert.equal(s.welcome,undefined);
  }
}
for(const key of ['first','rosette','streak','rematch','fair'])assert.ok(seen.has(key),'Never saw a '+key+' goal');
assert.ok(high>0&&rivals>0&&rematches>0&&cups>0&&blocked>0&&fixed>0&&noEgg>0);

// --- The button on Fair night never leads nowhere ---
{
  // A hen in the coop, the only rooster out in the pasture, and coins for one but not both.
  const s=C.create('Pull egg'),o=s.owners[0],[hen,roo]=o.roster;
  s.day=8;s.phase='fair';C.spawn(s,0,'hen','extra');o.pasture=[roo];s.birds[roo].status='pasture';o.roster=o.roster.filter(id=>id!==roo);
  const price=C.eggPrice(s,o,hen,roo),feed=2*C.bill(4,{pasture:[]});
  o.slots=4;o.coins=price+feed-1;
  let why=P.eggCheck(s);assert.deepEqual([why.kind,why.fix,why.text],['coins',null,'You are 1 coin short of an egg.']);
  o.coins++;why=P.eggCheck(s);assert.equal(why.kind,'pair');assert.equal(why.fix.bird,roo);
  C.transact(s,why.fix);assert.equal(P.eggCheck(s),null);
}
// A bird from the Hatchery says so, with its price.
{
  const s=C.create('Pull hatchery'),o=s.owners[0];o.coins=600;C.transact(s,{type:'recruit',index:0});
  const b=s.birds[o.roster.at(-1)],t=P.tale(s,b).join(' ');assert.match(t,/^Came from the Hatchery for \d+ coins\./);assert.doesNotMatch(t,/from {2}|from for/);
}

// --- The first season is worth playing ---
// The same farms, once with the best bird each day and once with only Mabel.
const wins=only=>{
  let won=0,n=0,opening=0;
  for(let i=0;i<240;i++){
    const s=C.create('Pull '+i),o=s.owners[0],act=(type,x={})=>C.transact(s,{type,...x});
    for(let d=1;d<=8;d++){
      const c=C.courses[C.matchOf(s.fixtures).course],bank=o.roster.filter(id=>s.birds[id].run>=2);
      const worth=id=>{const b=bank.includes(id)?{...s.birds[id],run:0}:s.birds[id];return c.heats.reduce((v,k,h)=>v+C.skill(b,k,c.ground,h),0)+.6*Math.min(b.run,3)+.01*b.pep};
      act('lock',{plan:{bank,bird:only||o.roster.slice().sort((a,b)=>worth(b)-worth(a))[0]}});act('compete',{tactic:-1});
      const w=C.recordFor(s,s.last).winner===0;won+=w;n++;if(d===1)opening+=w;
      act('next');if(s.phase==='sell'){act('list',{list:null});act('settle',{bid:null});act('leave')}
    }
  }
  return [100*won/n,100*opening/240];
};
const [best,opening]=wins(),[lazy]=wins(1);
assert.ok(best>=45&&best<=52,'Best bird, no calls: '+best);
assert.ok(lazy<40,'Same bird every day: '+lazy);
assert.ok(best-lazy>=7&&opening>=48,'First race: '+opening);
console.log('PASS '+races+' races and '+seasons+' seasons · best bird '+best.toFixed(1)+'%, one bird '+lazy.toFixed(1)+'%, first race '+opening.toFixed(0)+'% · '+
  blocked+' blocked eggs, all warned, '+fixed+' fixed in one press · '+rematches+' rematches, '+cups+' cup races, '+noEgg+' seasons closed without an egg');
