// Run against a fresh browser profile. The named fixture is a last-heat comeback.
'use strict';
const assert=require('node:assert/strict');
const [url='http://127.0.0.1:8563/project-chicken-game/',engine='chromium',width='1366']=process.argv.slice(2);
(async()=>{
  const b=await require('playwright')[engine].launch();
  try{
    const p=await b.newPage({viewport:{width:+width,height:+width<380?568:+width<600?844:900},reducedMotion:'no-preference'});
    const errors=[];
    p.on('pageerror',err=>errors.push(err.message));
    p.setDefaultTimeout(12000);
    const state=()=>p.evaluate(()=>JSON.parse(window.render_game_to_text()));
    const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    const hit=async key=>{
      await p.locator('[data-do="'+key+'"]:visible').first().click();
      await idle();
    };
    const gate=async heat=>{
      await p.waitForSelector('.gatePanel');
      const s=await state();
      assert.equal(s.phase,'lineup');
      assert.equal(s.gate.heat,heat);
      assert.equal(s.gate.pep,4);
      assert.equal(s.coins,320);
      assert.ok(await p.locator('.gateActions button').evaluateAll(btns=>btns.length===3&&btns.every(b=>{
        const r=b.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&b.scrollWidth<=b.clientWidth+1;
      })),JSON.stringify(s.gate));
      return s.gate;
    };
    const money=()=>p.evaluate(()=>[CTL.ui.s.matches.length,CTL.ui.s.ledger.length,CTL.ui.s.owners[0].coins]);
    await p.goto(url.includes('#')?url:url+'#/play');await idle();
    await hit('settings');await hit('new:2');
    await p.fill('#seed','Willow-13');await p.locator('#new button').click();
    await p.waitForFunction(()=>CTL.ui.slot===2&&!CTL.ui.busy);
    await hit('lock');await hit('coach');await gate(1);
    await hit('exitGate');await hit('coach');
    const first=await gate(1);
    assert.deepEqual(first.hold,[25,40]);assert.deepEqual(first.whistle,[40,55]);
    const before=await money();
    await hit('hold:0');await hit('skip');
    const second=await gate(2);assert.deepEqual(second.score,[0,1]);
    await p.reload();await idle();assert.deepEqual(await gate(2),second);
    await hit('exitGate');assert.equal((await state()).screen,'yard');
    await hit('continue');assert.deepEqual(await gate(2),second);
    await hit('hold:1');
    const third=await gate(3);assert.deepEqual(third.score,[1,1]);assert.equal(third.rivalWhistle,'available');
    assert.deepEqual(await money(),before);
    await hit('call:2');await p.waitForSelector('.raceReview');
    const result=await state(),paid=await money();
    assert.equal(result.phase,'results');assert.equal(result.coins,344);
    assert.equal(result.flock[0].pep,1);assert.equal(paid[0],32);
    assert.deepEqual(result.review.impact,{heat:2,coast:25,boost:40,roll:40,flipped:true,decisive:true});
    assert.deepEqual(result.review.marks[1].days,[0,1,1]);
    assert.equal(result.review.tomorrow.bird,2);
    await p.reload();await idle();assert.deepEqual(await money(),paid);
    assert.deepEqual((await state()).review,result.review);
    await hit('prepare:2');assert.equal((await state()).decision.bird,2);
    await hit('choose:1');assert.equal((await state()).decision.bird,1);
    await hit('choose:2');await hit('settings');await hit('pref:calm');await hit('close');
    await hit('lock');await hit('coach');await hit('hold:0');await p.waitForSelector('.gatePanel');
    assert.equal((await state()).gate.heat,2);assert.equal((await state()).replay,null);
    await hit('hold:1');await hit('call:-1');
    assert.equal((await state()).review.impact,null);assert.equal((await state()).review.tomorrow.market,true);
    assert.equal((await money())[0],64);
    await hit('next');await hit('list');await hit('pass');await hit('leave');
    await hit('choose:1');await hit('lock');await hit('coach');
    assert.match(await p.locator('.gateRead h3').innerText(),/Win Dash/);
    await hit('hold:0');await hit('hold:1');await hit('call:-1');
    assert.match(await p.locator('.raceReview .badgeTrack').innerText(),/earned the All-Rounder rosette/);
    await p.reload();await idle();
    const saved=await p.evaluate(()=>CTL.ui.s.birds[1].rosettes);
    assert.deepEqual(saved,[{day:3,season:1,owner:0}]);
    await hit('bird:1');assert.match(await p.locator('#popup .badgeTrack').innerText(),/S1 D3/);await hit('close');
    await hit('tab:club');await hit('station:0');assert.match(await p.locator('.cabinet summary').innerText(),/rosettes · 1/);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'live gates, skip, resume, payout, last-heat win, marks, editable next pick, reduced motion, coast, market and trophy cabinet');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
