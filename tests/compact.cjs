// Reproduce the short-screen coaching and auction flows with a deterministic farm.
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const {setup,valid}=require('./investments.cjs');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const p=await browser.newPage({viewport:{width:320,height:640}});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(9000);
    const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    const hit=async key=>{key=await reach(p,key);await p.locator('[data-do="'+key+'"]:visible').first().click();await idle()};
    await p.goto(url.includes('#')?url:url+'#/play');await idle();await p.evaluate(()=>document.fonts.ready);
    await p.evaluate(s=>{
      const u=CTL.ui;s.revision=u.s.revision;u.s=s;u.plan={bird:2,bank:[],drill:null};u.render();
    },setup(8));
    await hit('choose:2');await hit('lock');
    // The exact odds wait behind one press, away from the decision.
    assert.equal(await p.locator('.heatCard:visible').count(),3);
    await hit('planDetails');assert.match(await p.locator('#popup').innerText(),/%/);await hit('close');
    const inView=selector=>p.locator(selector).first().evaluate(el=>{
      const a=el.getBoundingClientRect(),b=el.closest('.counterBody,dialog,main').getBoundingClientRect();
      return a.top>=b.top-1&&a.bottom<=b.bottom+1&&a.left>=0&&a.right<=innerWidth+1;
    });
    assert.ok(await inView('[data-do="compete"]'));
    await hit('coach');await hit('signals');
    const copy=await p.locator('#popup').innerText();
    assert.match(copy,/\+9 vs whistle · 55% win/);assert.match(copy,/\+3 vs coast · 55% win/);
    assert.ok(await inView('[data-do="signal:4"]'));
    await hit('signal:4');await hit('skip');
    // The win comes first, in under forty words. One press opens the rest.
    assert.ok((await p.locator('#app').innerText()).trim().split(/\s+/).length<=40);
    assert.ok(await p.isVisible('[data-do="next"]'));await hit('howItHappened');
    assert.match(await p.locator('.raceReview').innerText(),/Counter unmatched \+3/);
    assert.ok(await inView('[data-do="next"]'));
    await p.locator('.heatSummary summary').click();
    assert.equal(await p.locator('.heatSummary tbody tr:visible').count(),3);
    await p.reload();await idle();
    const s=valid(await p.evaluate(()=>CTL.ui.s));
    assert.equal(CTL.recordFor(s,s.last).boosts[0],3);
    await hit('next');await hit('lock');await hit('compete');await hit('skip');await hit('next');await hit('list');
    assert.equal(await p.locator('.lot:visible').count(),2);
    await p.locator('[data-do^="bidId:"]:visible').first().click();
    assert.ok(await inView('[data-do="bid"]'));
    await hit('cancelbid');
    await p.locator('.pageStrip button').last().click();
    assert.match(await p.locator('.pageStrip').innerText(),/3–4/);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'320×640 lineup, Counter odds, saved replay, result controls and paged bids');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
