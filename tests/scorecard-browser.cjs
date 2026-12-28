// node tests/scorecard-browser.cjs <game URL> [chromium|webkit|firefox]
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference'});
    page.setDefaultTimeout(12000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const idle=()=>page.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    const hit=async key=>{
      key=await reach(page,key);
      await page.locator('[data-do="'+key+'"]:visible').first().click();await idle();
    };
    const read=()=>page.evaluate(()=>JSON.parse(render_game_to_text()).scorecard);
    const save=()=>page.evaluate(()=>JSON.stringify(CTL.ui.s));
    await page.goto(url+'#/play');await idle();
    await hit('settings');await hit('new:2');
    await page.fill('#seed','Hazel-34');await page.locator('#new button').click();
    await page.waitForFunction(()=>CTL.ui.slot===2&&!CTL.ui.busy);
    await hit('choose:1');await hit('lock');await hit('coach');await hit('signals');await hit('signal:3');
    assert.equal(await read(),null);
    await hit('skip');await hit('howItHappened');
    const text=await page.locator('.coachSheet').innerText();
    assert.match(text,/Focus/);assert.match(text,/Heat 2/);
    const state=await read(),before=await save();
    assert.equal(state.actual.wins,2);
    assert.equal(state.coast.wins,1);
    assert.deepEqual(state.changes,[0,1,0]);
    assert.deepEqual(state.actual.heats.map(h=>[h.odds,h.roll]),[[70,3],[65,56],[50,54]]);
    assert.equal(state.suggested.name,'Pace');assert.equal(state.suggested.spent,2);
    const fit=selector=>page.locator(selector).evaluate(el=>el.scrollWidth<=el.clientWidth+2);
    for(const [width,height] of [[1366,768],[320,568],[390,844],[820,640]]){
      await page.setViewportSize({width,height});
      assert.ok(await fit('.coachSheet'),'review overflow at '+width);
      await hit('compareCalls');
      assert.ok(await fit('#popup'),'dialog overflow at '+width);
      assert.deepEqual((await read()).comparison,state.suggested);
      const select=page.locator('#alternateCall');
      await select.selectOption('0');
      assert.deepEqual((await read()).comparison,state.coast);
      assert.equal(await page.locator('.callLab tr.swing').count(),1);
      if(width===390){
        for(const value of await select.locator('option').evaluateAll(opts=>opts.map(o=>o.value))){
          await select.selectOption(value);
          assert.ok(await fit('#popup'),'plan overflow '+value);
          const p=(await read()).comparison;
          assert.ok(p&&p.heats.every(h=>h.won===(h.roll<=h.odds)));
        }
      }
      await hit('close');assert.deepEqual(await read(),state);
    }
    assert.equal(await save(),before);
    await page.locator('.heatSummary summary').click();
    assert.match(await page.locator('.heatSummary tbody tr').nth(1).innerText(),/65%\s+56/);
    await page.reload();await idle();await hit('howItHappened');
    assert.deepEqual(await read(),state);
    const id=await page.evaluate(()=>CTL.ui.s.last);
    await hit('keep:'+id);await hit('next');
    await page.evaluate(id=>CTL.ui.play(CTL.recordFor(CTL.ui.s,id),true),id);
    await hit('skip');
    assert.deepEqual(await read(),state);
    assert.equal(await page.locator('.nextCard').count(),0);
    await hit('compareCalls');await hit('close');
    await page.evaluate(()=>{
      const C=CTL,U=C.ui,m=U.watch;
      U.prefs.calm=true;U.play(m,true);
    });
    assert.deepEqual(await read(),state);
    assert.equal(await page.locator('.still-card').count(),3);
    await page.evaluate(()=>CTL.ui.play(CTL.ui.s.matches.find(m=>m.a&&m.b),true));
    assert.equal(await read(),null);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'live Focus in lane 2, scorecard, alternative calls, responsive layout, reload, saved replay, reduced motion, AI replay');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
