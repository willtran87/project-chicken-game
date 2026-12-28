// Exercise the actual saved career from a clean browser profile, including a reload mid-race.
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium',width='1280']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const p=await browser.newPage({viewport:{width:+width,height:+width<600?844:900},reducedMotion:'no-preference'});
    p.setDefaultTimeout(15000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.stack||e.message));
    const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
    const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    const hit=async key=>{
      key=await reach(p,key);
      const target=p.locator('[data-do="'+key+'"]:visible').first();
      await target.click();await idle();
    };
    const reload=async()=>{await p.reload();await idle()};
    const fits=async()=>assert.ok(await p.evaluate(()=>{
      const d=document.querySelector('dialog[open]');
      return d&&d.scrollWidth<=d.clientWidth+2&&d.getBoundingClientRect().right<=innerWidth+1;
    }));
    await p.goto(url.includes('#')?url:url+'#/play');await idle();
    await hit('desk:0');await fits();await hit('job:1');await hit('desk:6');await hit('signOrder:0');await hit('confirm');
    await hit('desk:2');await fits();await hit('recruit:2');await hit('confirm');
    const id=(await state()).flock[2].id;
    assert.equal((await state()).coins,165);
    await hit('desk:0');await hit('desk:1');await hit('move:'+id);await fits();
    assert.equal(await p.locator('canvas[data-preview]').count(),1);
    await hit('desk:3');await fits();await hit('close');await reload();
    const farm=(await state()).farmBook;
    assert.deepEqual(farm.pasture,[id]);assert.equal(farm.board.job,1);assert.equal(farm.board.contract,0);
    await hit('desk:0');await hit('desk:1');await hit('move:'+id);await hit('desk:4');await fits();
    await hit('desk:4:1');await hit('cupRound:1:0');await hit('skip');await hit('tab:yard');
    assert.equal((await state()).farmBook.board.rounds.length,1);
    assert.equal((await state()).flock[0].pep,3);
    await hit('choose:'+id);await hit('lock');await hit('coach');await hit('hold:0');await hit('skip');
    await reload();assert.equal((await state()).gate.heat,2);
    await hit('signals');await fits();await hit('signal:5');await hit('skip');
    const after=await state();
    assert.equal(after.phase,'results');assert.equal(after.farmBook.board.work,1);
    assert.equal(after.flock.find(b=>b.id===id).pep,0);
    await p.evaluate(()=>{
      const s=CTL.ui.s,m=CTL.recordFor(s,s.last);
      if(m.signal!==5||!(m.triggers[Number(!!m.a)]&2))throw Error('No signature');
      CTL.checkImport(CTL.storage.validate(JSON.parse(JSON.stringify(s))));
    });
    await reload();assert.equal((await state()).coins,after.coins);
    assert.equal((await state()).farmBook.board.rounds.length,1);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'contracts, hatchery, pasture, Cup playback, live signature, reload, one payout');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
