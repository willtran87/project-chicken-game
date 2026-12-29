// Usage: node tests/browser.cjs <static site URL> [chromium|firefox|webkit] [width]
const assert=require('node:assert/strict'),path=require('node:path');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium',size='1366']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch({headless:true,executablePath:process.env.CTL_BROWSER});
  try{
    const width=Number(size),height=width<640?844:900;
    const page=await browser.newPage({viewport:{width,height},acceptDownloads:true});
    page.setDefaultTimeout(4500);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    const shot=async name=>{if(process.env.CTL_SHOTS)await page.screenshot({path:path.join(process.env.CTL_SHOTS,'chicken-design-'+name+width+'.png')})};
    const idle=async()=>page.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    const phase=async p=>{await idle();assert.equal(await page.evaluate(()=>CTL.ui.s.phase),p)};
    const check=async label=>{
      const dims=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
      assert.ok(dims[1]<=dims[0]+1,label+' page overflow '+dims);
      assert.equal(errors.length,0);
    };
    const hit=async key=>{
      key=await reach(page,key);
      if(width<480&&['tab:nest','tab:club'].includes(key))await page.locator('nav [data-do=more]').click();
      await page.locator('[data-do="'+key+'"]:visible').first().click();
      await idle();
      await check(key);
    };
    const reload=async p=>{await page.reload();await phase(p)};
    const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
    await page.goto(url.includes('#')?url:url+'#/play');await phase('yard');await shot('first');
    await hit('settings');await shot('settings');await hit('close');
    await hit('bird:1');await shot('profile');await hit('close');
    await hit('rename:0');await page.locator('#name').fill('Maple Ridge');await page.locator('#name').press('Enter');
    await idle();assert.equal((await state()).farm,'Maple Ridge');
    await hit('train:1');await hit('drill:1:2');assert.equal((await state()).decision.bird,2);
    await hit('tab:league');await hit('league:rivals');await hit('pin:3');
    await hit('owner:3');await shot('owner');await hit('close');
    for(const tab of ['schedule','results','paper','division'])await hit('league:'+tab);
    for(const list of ['prestige','wealth'])await page.locator('#div').selectOption(list);
    await shot('stand');await hit('tab:nest');await hit('tab:club');await hit('tab:match');await hit('tab:market');
    await hit('tab:yard');
    for(let day=1;day<=8;day++){
      await phase('yard');
      if(day===1||day===2)await hit('choose:'+day);
      await hit('lock');await phase('lineup');
      if(day===1){
        await reload('lineup');await hit('planHeat:1');await shot('whistle');
      }
      await hit('compete');await phase('results');
      if(day===1){
        await hit('speed');await page.waitForTimeout(550);await shot('race');await hit('skip');await shot('win');
        await hit('howItHappened');await shot('results');
        const m=await page.evaluate(()=>CTL.ui.s.last);
        await hit('keep:'+m);await hit('watch:'+m);
        await page.evaluate(()=>window.advanceTime(12000));
        await reload('results');await hit('howItHappened');await hit('settings');await hit('pref:instant');await hit('close');
      }
      await hit('next');
      if([2,5,8].includes(day)){
        await phase('sell');
        if(day===2){await reload('sell');await shot('sell')}
        if(day===5){
          const eligible=page.locator('[data-do^="listId:"]:enabled');
          if(await eligible.count())await eligible.first().click();
        }
        await hit('list');await phase('bid');
        if(day===2){
          await reload('bid');await page.locator('#lotSort').selectOption('2');await idle();await shot('catalogue');
          await page.locator('[data-do^="bidId:"]:enabled').first().click();
          await page.locator('#bid').fill('150');await shot('bid');await hit('bid');
        }else await hit('pass');
        await phase('receipt');if(day===2){await reload('receipt');await shot('receipt')}
        await hit('leave');
      }
      if(day===3)await shot('third');
    }
    await reload('fair');await shot('fair');
    // The birds are random. With a full coop or no pair there is no egg to hold, only a way past it.
    const egg=page.locator('[data-do=fairEgg]:enabled');if(await egg.count())await hit('fairEgg');else await hit('fairPass');
    await hit('confirm');await reload('recap');await shot('recap');
    await hit('season');await phase('yard');assert.equal((await state()).season,2);
    await hit('settings');
    const dl=page.waitForEvent('download');await hit('export');const file=await (await dl).path();
    await hit('new:2');await page.locator('form button').click();await idle();
    assert.equal((await state()).season,1);await hit('settings');
    await page.locator('#importer').setInputFiles(file);await hit('importSlot:2');await page.waitForSelector('[data-do=confirm]');
    await hit('confirm');assert.equal((await state()).season,2);
    await hit('settings');await page.locator('#popup details').last().locator('summary').click();await hit('restore:0');await hit('confirm');assert.equal((await state()).season,1);
    await hit('settings');await hit('load:1');assert.equal((await state()).season,2);
    await reload('yard');
    assert.equal(errors.length,0);console.log('PASS',engine,width,(await state()).farm,(await state()).season,'flock',(await state()).flock.length);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
