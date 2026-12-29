// Additional browser checks for restore safety, offline turns, navigation and concurrent writers.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
(async()=>{
  const b=await chromium.launch(),url=process.argv[2];
  try{
    const ctx=await b.newContext({reducedMotion:'reduce'}),page=await ctx.newPage();
    const start=async p=>{p.setDefaultTimeout(20000);await p.goto(url.includes('#')?url:url+'#/play');await p.waitForSelector('.hero')};
    await start(page);
    const initial=await page.evaluate(()=>CTL.ui.s);
    const check=await page.evaluate(()=>{
      const s=CTL.ui.s, bad=[];
      for(const change of [r=>r.schema=999,r=>r.birds[1].owner=3,r=>r.owners[1].coins=-20,r=>r.news[0].owner='bad',r=>r.schedule[3]=[],r=>r.matches=[{}],r=>r.replays=[{}],r=>r.phase='recap',r=>r.phase='lineup']){
        const copy=structuredClone(s);change(copy);
        try{CTL.checkImport(CTL.storage.validate(copy));bad.push(String(change))}catch{}
      }
      return bad;
    });
    assert.deepEqual(check,[]);
    for(const tab of ['market','nest','club','match','league','yard']){
      const way=await reach(page,'tab:'+tab);await page.locator('[data-do="'+way+'"]:visible').first().click();await page.waitForSelector('main.'+tab,{state:'attached'});
      await page.reload();
      await page.waitForSelector('main.'+tab);
    }
    await page.goBack();await page.waitForSelector('main.league');
    await page.goForward();await page.waitForSelector('.hero');
    const other=await ctx.newPage();await start(other);
    await page.locator('[data-do=lock]').click();await page.waitForSelector('.heatCard');
    await other.locator('[data-do=lock]').click();await other.waitForSelector('.alert');
    assert.equal(await other.evaluate(()=>CTL.ui.stale),true);
    await other.locator('[data-do=reload]').click();await other.waitForSelector('.heatCard');
    await ctx.setOffline(true);
    await page.locator('[data-do=compete]').click();await page.waitForSelector('.winFirst');
    assert.equal(await page.locator('.raceRail').count(),0);
    const saved=await page.evaluate(()=>CTL.ui.s);
    assert.equal(saved.matches.length,32);assert.equal(saved.revision,initial.revision+2);
    await ctx.setOffline(false);
    await page.addInitScript(()=>{const now=Date.now();Date.now=()=>now+30*86400000});
    await page.reload();await page.waitForSelector('.winFirst');
    // A month later the farm says welcome back before anything else.
    await page.locator('#popup [data-do=close]:visible').first().click();
    await page.locator('[data-do=howItHappened]').click();await page.waitForSelector('.report');
    assert.deepEqual(await page.evaluate(()=>CTL.ui.s),saved);
    const noStorage=await b.newPage();
    await noStorage.addInitScript(()=>{
      Object.defineProperty(window,'indexedDB',{value:undefined});
      Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled')}});
    });
    await start(noStorage);
    assert.match(await noStorage.locator('.alert').innerText(),/Session only/);
    await noStorage.locator('[data-do=lock]').click();await noStorage.waitForSelector('.heatCard');
    console.log('PASS damaged saves, hash routes, concurrent tabs, offline play, reduced motion, clock change, blocked storage');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
