// Run node tests/season.cjs [seasons] [seed] to test the live rules without a browser.
const assert=require('node:assert/strict');
for(const f of ['engine','birds','planner','market','storage'])require('../game/'+f+'.js');
const C=CTL,s=C.create(process.argv[3]||'Honeycomb'), n=+(process.argv[2]||10);
let matches=0,sold=0,born=0,listed=0,loans=0,highest=0;
let slow=0;
function run(type,values={}){
  const start=performance.now();
  try{
    C.transact(s,{type,...values});
    if(type==='compete')slow=Math.max(slow,performance.now()-start);
    if(n<=10||s.phase==='recap'||s.phase==='receipt'&&s.season%10===0)C.checkImport(C.storage.validate(s));
    for(const o of s.owners){
      assert.ok(o.coins>=0&&o.roster.length>=2&&o.roster.length<=o.slots);
      for(let id of o.roster)assert.equal(s.birds[id].owner,o.id);
    }
  } catch(e){console.error(s.season,s.day,s.phase,type,values);throw e}
}
console.time('Campaign');
for(let z=0;z<n;z++){
  const human=s.owners[0], old=s.season;
  for(let d=1;d<=8;d++){
    assert.equal(s.day,d);
    assert.equal(s.phase,'yard');
    assert.equal(new Set(s.fixtures.flatMap(m=>[m.a,m.b])).size,64);
    const f=C.matchOf(s.fixtures),opp=s.owners[C.opponent(f)],tom=d<7?C.matchOf(s.schedule[d]).course:6;
    const plan=C.aiMorning(s,human,opp,f.course,tom);
    run('lock',{plan});
    const tactic=C.aiWhistle(s,human,s.birds[plan.bird],s.birds[s.lineups[opp.id].bird],f.course,tom);
    run('compete',{tactic});matches+=32;
    assert.equal(s.matches.filter(x=>x.season===old).length,32*d);
    run('next');
    if(s.phase==='sell'){
      let list=null;
      const b=human.roster.map(k=>s.birds[k]).find(x=>!x.loan&&x.age<5&&x.bought!==s.season);
      if(b&&human.roster.length>=3&&d===5&&C.spendable(human)>=5)list={bird:b.id,reserve:C.reserves(b)[0]};
      run('list',{list});
      let pick=s.lots.find(l=>l.seller!==0&&l.reserve<=C.maxBid(s,human));
      let bid=pick&&d===2?{bird:pick.bird,max:C.maxBid(s,human)}:null;
      run('settle',{bid});
      listed+=s.sales.length;sold+=s.sales.filter(x=>x.winner!==-1).length;
      run('leave');
    }
  }
  assert.equal(s.phase,'fair');
  const plan=C.aiFair(s,human);
  run('hatch',{plan});assert.equal(s.phase,'recap');
  born+=s.owners.flatMap(o=>o.roster).filter(k=>s.birds[k].parents.length===2&&s.birds[k].age===1).length;
  loans=s.owners.filter(o=>o.roster.every(k=>s.birds[k].loan)).length;
  run('season');assert.equal(s.season,old+1);
  highest=Math.max(highest,JSON.stringify(s).length);
}
console.timeEnd('Campaign');
console.log({n,matches,listed,sold,born,loans,highest,slow,coins:s.owners.map(o=>o.coins).reduce((a,b)=>a+b,0)});

