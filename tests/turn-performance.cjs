// Usage: node tests/turn-performance.cjs <base URL> [--budget]
// Time 1,000 real county rounds and sample browser commits at five career ages.
// This disposable profile starts at the title so no app save can race our writes.
'use strict';
const assert=require('node:assert/strict');
(async()=>{
  const browser=await require('playwright').chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(process.argv[2]+'#/title');
    await page.waitForSelector('.beginGame');
    const results=await page.evaluate(async()=>{
      const C=CTL,rounds=[],commits=[],samples=[],ticks=()=>performance.now();
      const metrics=arr=>{
        const sorted=arr.slice().sort((a,b)=>a-b);
        const q=p=>Math.round(sorted[Math.ceil(arr.length*p)-1]*10)/10;
        return {n:arr.length,median:q(.5),p95:q(.95),max:q(1)};
      };
      let s=C.create('Honeycomb'),rev=0;
      const transact=(type,fields={})=>C.transact(s,{type,...fields});
      const sample=new Set([1,25,50,75,100]);
      for(let season=1;season<=125;season++){
        const storage=[],copies=[];
        for(let day=1;day<=8;day++){
          const me=s.owners[0],f=C.matchOf(s.fixtures),opp=s.owners[C.opponent(f)],next=day<7?C.matchOf(s.schedule[day]).course:6;
          const plan=C.aiMorning(s,me,opp,f.course,next);
          transact('lock',{plan});
          const tactic=C.aiWhistle(s,me,s.birds[plan.bird],s.birds[s.lineups[opp.id].bird],f.course,next);
          const start=ticks();
          if(sample.has(season))s=structuredClone(s);
          const resolving=ticks();
          transact('compete',{tactic});
          const resolved=ticks();
          rounds.push(resolved-resolving);
          if(sample.has(season)){
            s.savedAt=Date.now();s.slotId=1;
            await C.storage.write(1,s,rev++);
            const end=ticks();
            commits.push(end-start);
            copies.push(resolving-start);
            storage.push(end-resolved);
            if(s.revision!==rev)throw Error('Revision did not advance');
          }
          transact('next');
          if(s.phase==='sell'){
            const o=s.owners[0],bird=o.roster.map(id=>s.birds[id]).find(b=>!b.loan&&b.age<5&&b.bought!==season);
            const list=bird&&day===5&&o.roster.length>=3&&C.spendable(o)>=5?{bird:bird.id,reserve:C.reserves(bird)[0]}:null;
            transact('list',{list});
            const max=C.maxBid(s,o),lot=s.lots.find(l=>l.seller!==0&&l.reserve<=max);
            transact('settle',{bid:lot&&day===2?{bird:lot.bird,max}:null});
            transact('leave');
          }
        }
        transact('hatch',{plan:C.aiFair(s,s.owners[0])});
        transact('season');
        if(sample.has(season))samples.push({season,bytes:new Blob([JSON.stringify(s)]).size,
          copyMedianMs:metrics(copies).median,writeMedianMs:metrics(storage).median});
      }
      const saved=await C.storage.read(1);
      if(saved.revision!==rev||saved.season!==100||saved.day!==8||saved.phase!=='results')throw Error('Wrong saved fixture');
      C.checkImport(C.storage.validate(saved));
      return {roundMs:metrics(rounds),commitMs:metrics(commits),samples};
    });
    console.log(JSON.stringify(results));
    assert.deepEqual(errors,[]);
    assert.equal(results.roundMs.n,1000);
    assert.equal(results.commitMs.n,40);
    if(process.argv.includes('--budget')){
      assert.ok(results.roundMs.p95<100,'County resolution at or above 100 ms');
      assert.ok(results.commitMs.p95<250,'Commit at or above 250 ms');
      assert.ok(results.samples.at(-1).bytes<4*1024*1024,'100-season save at or above 4 MiB');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
