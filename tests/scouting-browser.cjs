'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium',w='1366',h='900']=process.argv.slice(2);
const width=Number(w),height=Number(h);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<640,reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
    page.setDefaultTimeout(12000);
    const hit=async a=>{
      a=await reach(page,a);
      const b=page.locator('[data-do="'+a+'"]:visible').first();
      if(width<640)await b.tap();else await b.click();
      await page.waitForFunction(()=>!CTL.ui.busy);
    };
    const capture=async label=>{
      await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,i=>i.decode().catch(()=>{})))});
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('#popup[open],.scoutReport,.scPanel,.scoutTabs')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.clientWidth,el.scrollWidth]));
      if(process.env.CTL_SHOTS)await page.screenshot({path:process.env.CTL_SHOTS+'/'+label+'-'+width+'.png'});
      assert.deepEqual(overflow,[],label);
      assert.deepEqual(errors,[]);
    };
    await page.goto(url+'#/play');await page.waitForSelector('.walker');
    const state=()=>page.evaluate(()=>JSON.stringify(CTL.ui.s));
    const original=await state();
    await hit('scout');await capture('scout');
    const pick=page.locator('.scoutReport [data-scout-pick="2"]');
    await pick.click();
    assert.equal(await pick.getAttribute('aria-pressed'),'true');
    assert.equal(await page.evaluate(()=>CTL.ui.plan.bird),2);
    await page.locator('#sc-tab-matchup').focus();
    await page.keyboard.press('ArrowRight');
    await capture('form');
    assert.equal(await page.locator('#sc-tab-patterns').getAttribute('aria-selected'),'true');
    await page.keyboard.press('End');
    await capture('rival');
    assert.equal(await page.locator('#sc-tab-courses').getAttribute('aria-selected'),'true');
    await page.keyboard.press('Home');
    assert.equal(await pick.getAttribute('aria-pressed'),'true');
    await hit('close');
    assert.equal(await state(),original);
    await hit('lock');await page.waitForSelector('.heatCard');
    assert.equal(await page.evaluate(()=>CTL.ui.s.lineups[0].bird),2);
    await hit('scout');
    assert.equal(await page.locator('[data-scout-pick]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS scout report layout, tabs, pick and lock',engine,width,height);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
