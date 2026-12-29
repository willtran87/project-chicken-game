// node tests/record-keeping.cjs
// What the farm's books say agrees with what happened: birds that won for you
// stay on record, every screen counts the same way, and the words fit the facts.
'use strict';
const assert=require('node:assert/strict');
globalThis.window=globalThis;
for(const f of ['engine','dynasty','homestead','circuit','worms','flight','obstacle-course','olympic-pairs','relay-race','tug-of-war','birds','market','planner','pull','storage','scorecard','planner-ui','guide','modes','journey','ceremony','story','chronicle','alumni'])require('../game/'+f+'.js');
const C=globalThis.CTL,U=C.ui??={};
const run=(s,type,f={})=>C.transact(s,{type,...f});
const stars=s=>Object.values(s.birds).reduce((n,b)=>n+(b.rosettes||[]).filter(r=>r.owner===0).length,0);

// Plays a season with whoever `pick` chooses, stopping to look after each race.
function season(s,{pick,look,sale}={}){
  for(const now=s.season;s.season===now;){
    const me=s.owners[0];
    if(s.phase==='yard'){
      const ready=me.roster.slice().sort((a,b)=>s.birds[b].pep-s.birds[a].pep);
      run(s,'lock',{plan:{bird:pick?.(s)??ready[0],bank:[],drill:null}});
    }else if(s.phase==='lineup'){
      const b=s.birds[s.lineups[0].bird],tactic=b.pep>=3?s.day%3:-1;
      run(s,'compete',{tactic,signal:tactic<0?0:[0,1,2,3,4,5].find(n=>C.canSignal(b,tactic,n))||0});
    }else if(s.phase==='results'){look?.(s);run(s,'next')}
    else if(s.phase==='sell')run(s,'list',{list:null});
    else if(s.phase==='bid'){sale?.(s);run(s,'settle',{bid:null})}
    else if(s.phase==='receipt')run(s,'leave');
    else if(s.phase==='fair')run(s,'hatch',{plan:{pair:null,retire:[]}});
    else run(s,'season');
  }
}

// ---- A bird on loan wins for you and goes home. What it won stays won.
let lent=0;
for(let n=0;n<12;n++){
  const s=C.create('loan'+n,'Willow Farm','struggling'),loan=s.owners[0].roster.find(id=>s.birds[id].loan);
  season(s,{pick:s=>s.owners[0].roster.includes(loan)&&s.birds[loan].pep>=1?loan:null});
  if(!s.birds[loan].wins)continue;
  lent++;
  const was=structuredClone(s),before=[stars(s),C.plannerUI.computeRecords(s)];
  while(s.season<4)season(s);
  assert.ok(s.birds[loan],'The loan bird’s page is kept.');
  assert.ok(s.birds[loan].wins>=was.birds[loan].wins&&s.birds[loan].best>=was.birds[loan].best);
  assert.ok(stars(s)>=before[0],'Rosettes are never lost.');
  const now=C.plannerUI.computeRecords(s);
  assert.ok(now.longestStreak.wins>=before[1].longestStreak.wins,'The longest streak never shrinks.');
  if(before[1].biggestUpset)assert.ok(now.biggestUpset.odds<=before[1].biggestUpset.odds,'The biggest upset never shrinks.');
  assert.match(C.pull.tale(s,s.birds[loan])[0],/^(Was on|On) loan from the co-op\.$/);
  C.storage.validate?.(structuredClone(s));
}
assert.ok(lent>=6,'Only '+lent+' loan birds won.');

// ---- Six careers: pennants, news, rosettes and upsets against the matches.
let sweeps=0,titles=0,lots=0;
// Every bird has something true to say, even one that belongs to nobody.
const told=s=>{
  for(const b of Object.values(s.birds)){
    lots+=b.status==='lot';
    for(const line of C.pull.tale(s,b))assert.doesNotMatch(line,/ \.|undefined|NaN/,b.status+': '+line);
  }
};
const breedNames=C.breeds.slice(1).map(b=>b[0]);
for(let n=0;n<6;n++){
  const s=C.create('books'+n),known=new Map();
  while(s.season<5){
    season(s,{sale:told,look:s=>{
      const m=s.matches.find(m=>m.id===s.last)||s.matches.find(m=>m.season===s.season&&m.day===s.day&&(m.a===0||m.b===0));
      if(m.winner===0){
        // The pennant is for the heat that settled it, the second one won.
        let won=0;const settled=m.heats.findIndex(w=>w===0&&++won===2);
        assert.equal(C.pull.raceLine(s)[m.day-1],C.courses[m.course].heats[settled]);sweeps+=m.heats.every(w=>w===0);
      }
      const r=C.plannerUI.computeRecords(s).biggestUpset;
      if(r){assert.ok(r.odds<50,'A favorite is not an upset.');const b=s.birds[r.birdId];assert.ok(b.owner===0||b.playerOwned||b.breeder===0||b.loan)}
    }});
    // Titles are news for the season after they are won, and no longer.
    for(const h of C.ceremony.dynastyHeadlines(s)){
      if(h.kind==='title-milestone'){titles++;assert.ok(s.matches.some(m=>m.rank===1&&m.winner===h.owner&&m.season===s.season-1),h.title)}
      if(h.kind==='legendary-hatch')assert.equal(s.birds[h.bird].breeder,h.owner);
      assert.doesNotMatch(h.title,/\ba [AEIOU]/);
    }
    told(s);
  }
  U.s=s;
  const html=C.chronicle.buildHtml(s);
  assert.equal(Number(html.match(/<small>Rosettes<\/small><b>(\d+)/)[1]),stars(s),'The Chronicle counts what the cabinet counts.');
  // Your first two birds are yours from the start, wherever they are now.
  for(const id of [1,2]){
    const b=s.birds[id];assert.ok(C.story.pedigree(id,s).includes(s.owners[0].farm),b.name);
    if(b.status==='retired'&&!b.transfers.length)assert.equal(C.story.cardData(id,s).farm,s.owners[0].farm);
  }
}
assert.ok(sweeps>=5&&titles>=5&&lots>=20,JSON.stringify({sweeps,titles,lots}));

// ---- A chick never takes the name of a bird you still have, wherever it is kept.
{
  let hatched=0,kept=0;
  for(let n=0;n<20;n++){
    const s=C.create('chick'+n,'Willow Farm'),me=s.owners[0];
    season(s);
    while(s.phase!=='fair')if(s.phase==='yard')run(s,'lock',{plan:{bird:me.roster.slice().sort((a,b)=>s.birds[b].pep-s.birds[a].pep)[0],bank:[],drill:null}});
      else if(s.phase==='lineup')run(s,'compete',{tactic:-1,signal:0});else if(s.phase==='results')run(s,'next');
      else if(s.phase==='sell')run(s,'list',{list:null});else if(s.phase==='bid')run(s,'settle',{bid:null});else if(s.phase==='receipt')run(s,'leave');
    const birds=me.roster.map(id=>s.birds[id]),hen=birds.find(b=>b.sex==='H'),rooster=birds.find(b=>b.sex==='R');
    if(!hen||!rooster)continue;
    const plan={pair:[hen.id,rooster.id],retire:[]},try1=structuredClone(s);
    let chick;try{const had=new Set(Object.keys(try1.birds));run(try1,'hatch',{plan});chick=Object.values(try1.birds).find(b=>!had.has(String(b.id))&&b.breeder===0)}catch{continue}
    if(!chick)continue;
    hatched++;
    const resting={...structuredClone(hen),id:90000+n,name:chick.name,status:'pasture',owner:0};
    s.birds[resting.id]=resting;me.pasture=[...me.pasture||[],resting.id];
    run(s,'hatch',{plan});
    const again=Object.values(s.birds).find(b=>b.id===chick.id);
    assert.ok(again&&again.id!==resting.id);assert.notEqual(again.name,resting.name,'Two of your birds are called '+resting.name+'.');kept++;
  }
  assert.ok(hatched>=5&&kept===hatched,JSON.stringify({hatched,kept}));
}
// ---- Between seasons, nothing asks for work that has to wait for the next one.
{
  const s=C.create('recap','Willow Farm');
  for(let n=0;n<200&&s.phase!=='recap';n++){
    const me=s.owners[0];
    if(s.phase==='yard')run(s,'lock',{plan:{bird:me.roster.slice().sort((a,b)=>s.birds[b].pep-s.birds[a].pep)[0],bank:[],drill:null}});
    else if(s.phase==='lineup')run(s,'compete',{tactic:-1,signal:0});else if(s.phase==='results')run(s,'next');
    else if(s.phase==='sell')run(s,'list',{list:null});else if(s.phase==='bid')run(s,'settle',{bid:null});else if(s.phase==='receipt')run(s,'leave');
    else if(s.phase==='fair')run(s,'hatch',{plan:{pair:null,retire:[]}});
  }
  assert.equal(s.phase,'recap');
  const steps=C.journey.analyze(s).nextSteps;assert.ok(steps.length);
  for(const x of steps)assert.doesNotMatch(x.title+x.detail,/Fair Night|Free a perch|Recruit an unrelated/,x.title);
}

// ---- Money spent on a building is not feed, whatever it is called.
{
  const s=C.create('mill');s.ledger=[{delta:-85,reason:'Feed mill'},{delta:-12,reason:'Coop & feed'},{delta:-20,reason:'County dues'},{delta:-30,reason:'Sports clinic · Feedbag'}];
  const {upkeep,spend}=C.plannerUI.computeRecords(s).finances;assert.deepEqual([upkeep,spend],[32,115]);
}
// ---- A pinned type stays with the farm it was pinned on.
{
  U.prefs={};U.savePrefs=()=>{};U.slot=1;U.s=C.create('one');C.guide.setTracked(5);assert.equal(C.guide.tracked(),5);
  U.slot=2;U.s=C.create('two');assert.equal(C.guide.tracked(),null);
  U.slot=1;U.s=C.create('one');assert.equal(C.guide.tracked(),5);C.guide.setTracked(null);assert.equal(C.guide.tracked(),null);
  U.prefs={trackedBreed:3};assert.equal(C.guide.tracked(),3,'A pin from an older version still counts.');
}
// ---- Daily Cup tips never ask for a bird the cup cannot give you.
{
  const cannot=[...breedNames,...C.builds.slice(1).map(b=>b[0]),'Curious','Splash Queen','Mudlark','Roadrunner','Rooter','Showbird'];
  const all=C.courses.map((_,i)=>i);
  for(const a of all)for(const b of all)for(const c of all){const {tip}=C.modes.cupTheme([a,b,c]);for(const word of cannot)assert.ok(!tip.includes(word),tip)}
}
console.log('PASS record keeping: '+lent+' loan birds, '+sweeps+' sweeps, '+titles+' title stories, '+lots+' lots');
