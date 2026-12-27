// Verify the same simulated season sequence in three independent browser engines.
const pw=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2];
(async()=>{
  let reference;
  for(const engine of ['chromium','firefox','webkit']){
    const browser=await pw[engine].launch();
    try{
      const page=await browser.newPage();
      await page.goto(url.includes('#')?url:url+'#/play');
      await page.waitForSelector('.hero');
      const result=await page.evaluate(()=>{
        const C=CTL,s=C.create('Reproducible county'),log=[];
        function play(type,entry={}){C.transact(s,{type,...entry})}
        for(let season=1;season<=20;season++){
          const o=s.owners[0];
          for(let d=1;d<=8;d++){
            const f=C.matchOf(s.fixtures),opp=s.owners[C.opponent(f)],tom=d===8?null:d===7?6:C.matchOf(s.schedule[d]).course;
            const plan=C.aiMorning(s,o,opp,f.course,tom);
            play('lock',{plan});
            const tactic=C.aiWhistle(s,o,s.birds[plan.bird],s.birds[s.lineups[opp.id].bird],f.course,tom);
            play('compete',{tactic});
            log.push({plan,tactic,games:s.matches.slice(-32).map(m=>[m.x,m.y,m.wa,m.wb,m.p,m.rolls,m.winner])});
            play('next');
            if(s.phase==='sell'){
              play('list',{list:null});play('settle',{bid:null});
              log.push(s.sales.map(l=>[l.bird,l.winner,l.price]));
              play('leave');
            }
          }
          const plan=C.aiFair(s,o);play('hatch',{plan});log.push({plan,table:s.owners.map(o=>[o.wins,o.heats,o.coins,o.titles,o.prestige,o.roster])});
          play('season');
        }
        return log;
      });
      if(reference)assert.deepEqual(result,reference);else reference=result;
      console.log(engine, result.length,'records match');
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e.message.slice(0,1200));process.exit(1)});
