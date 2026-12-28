'use strict';
const assert=require('node:assert/strict');
const {setup,valid}=require('./investments.cjs');
const [url,engine='chromium',w='390']=process.argv.slice(2);
(async()=>{
  const b=await require('playwright')[engine].launch();
  try{
    const p=await b.newPage({viewport:{width:+w,height:+w<=340?640:+w<650?844:768}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.stack));
    p.setDefaultTimeout(15000);
    const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    const hit=async k=>{await p.locator('[data-do="'+k+'"]:visible').first().click();await idle()};
    const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
    const snapshot=()=>p.evaluate(()=>CTL.ui.s);
    const reload=async()=>{await p.reload();await idle()};
    const shot=async name=>{if(process.env.CTL_PAIR_SCREEN)await p.screenshot({path:require('node:path').join(process.env.TEMP,'ctl-2026-'+name+w+'.png')})};
    const play=async(id,whistle)=>{
      await hit('choose:'+id);await hit('lock');if(whistle)await hit('tactic:0');
      await hit('compete');await hit('skip');await hit('next');
    };
    await p.goto(url.includes('#')?url:url+'#/play');await idle();
    await p.evaluate(s=>{
      const u=CTL.ui;s.revision=u.s.revision;u.s=s;u.plan={bird:2,bank:[],drill:null};u.render();
    },setup(8));
    await play(2,true);await play(157,false);await hit('list');await hit('sort:pairs');
    assert.equal((await state()).auction.hasPair,false);
    assert.equal(await p.inputValue('#pairBreed'),'');
    await p.selectOption('#pairBreed','3');await idle();
    assert.ok((await state()).auction.pairs.every(t=>t.breed===3));
    assert.equal((await state()).auction.target,3);
    await p.selectOption('#pairBreed','13');await idle();
    const top=(await state()).auction.pairs[0];assert.equal(top.bird,182);assert.equal(top.mate,196);
    assert.ok(await p.locator('.counterBody').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await shot('target');await hit('bidId:182');
    assert.match(await p.locator('#hold').innerText(),/Jasper.*Mimic.*perch/);
    await p.fill('#bid','175');await hit('bid');
    await p.waitForSelector('#popup .cerHammer');await hit('close');
    assert.equal(await p.inputValue('#pairBreed'),'13');await shot('paired');
    await hit('marketEgg:182');await reload();
    assert.deepEqual((await state()).farmBook.eggPlan,{hen:182,roo:196,breed:13});
    await hit('leave');
    for(let day=3;day<=8;day++){
      const pep=(await snapshot()).birds[182].pep;
      await play(182,pep>=3);
      if(day===5||day===8){await hit('list');await hit('pass');await hit('leave')}
    }
    await reload();
    assert.ok((await state()).farmBook.marketStars.find(t=>t.id===182&&t.won===3));
    await hit('desk:1');await hit('move:2');await hit('close');
    const hatch=p.locator('[data-do="fairEgg"]:visible').first();
    assert.match(await hatch.innerText(),/Mimic.*40/);await shot('star-egg');
    await hit('fairEgg');await hit('confirm');await reload();
    const s=valid(await snapshot());assert.equal(s.seasonReport.star,182);
    assert.equal(s.birds[s.seasonReport.chick].breed,13);
    assert.equal(s.ledger.filter(t=>t.reason==='Egg · Market Star').length,1);
    await hit('season');await reload();assert.ok(!(await state()).farmBook.marketStars.some(t=>t.id===182));
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,w,'live auction, recipe switch, winning bid, pair save, six league races, pasture, discounted egg and one award across reloads');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
