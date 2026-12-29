'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');const rideHome=require('./lib/ride-home.cjs');
const [url,engine='chromium',w='1366',h='900',mode='motion']=process.argv.slice(2);
const width=Number(w),height=Number(h),calm=mode==='calm';
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<640,reducedMotion:calm?'reduce':'no-preference'});
    page.setDefaultTimeout(12000);
    const errors=[];
    page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    const state=()=>page.evaluate(()=>JSON.parse(render_game_to_text()));
    const hit=async a=>{
      await rideHome(page);
      a=await reach(page,a);
      const loc=page.locator('[data-do="'+a+'"]:visible').first();
      if(width<640)await loc.tap();else await loc.click();
      await page.waitForFunction(()=>!CTL.ui.busy);
    };
    const capture=async label=>{
      await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,i=>i.decode().catch(()=>{})))});
      const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('#popup[open],.lcResult,.lcPlan,.lcScene,.lcAwards')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.clientWidth,el.scrollWidth]));
      if(process.env.CTL_SHOTS)await page.screenshot({path:process.env.CTL_SHOTS+'/'+label+'-'+width+'.png'});
      assert.deepEqual(overflow,[],label);
      assert.deepEqual(errors,[]);
    };
    await page.goto(url+'#/play');
    await page.waitForSelector('.walker');
    const before=await state();
    await hit('dates');await capture('calendar');
    await hit('circuit');await capture('circuit');
    assert.equal((await state()).circuit.plan.score,1);
    await hit('lcRun');
    if(!calm){
      await page.waitForSelector('.arena-shell');
      await page.evaluate(()=>advanceTime(1700));
      await capture('film');
      await hit('skip');
    }
    await page.waitForSelector('.lcResult');
    assert.equal((await state()).revision,before.revision);
    await hit('lcRetry');
    await hit('lcStep:1');
    assert.equal((await state()).circuit.plan.runner,1);
    await page.selectOption('.lcRacer select','-1');
    await hit('lcHeat:1');await hit('lcSignal:3');
    const planned=(await state()).circuit.plan;
    assert.equal(planned.score,3);
    await capture('sweep');
    await hit('lcRun');
    if(!calm)await page.evaluate(()=>advanceTime(12000));
    await page.waitForSelector('.lcResult');
    await capture('result');
    const after=await state();
    assert.equal(after.circuit.feathers,2);
    assert.equal(after.revision,before.revision+1);
    assert.deepEqual(after.flock,before.flock);
    assert.equal(after.coins,before.coins);
    if(!calm){
      await hit('lcReplay');await hit('skip');
      assert.equal((await state()).revision,after.revision);
    }
    await hit('circuit:1');assert.equal((await state()).circuit.plan.stage,1);
    await hit('close');await hit('continue');await page.waitForSelector('.walker');
    await page.reload();await page.waitForSelector('.walker');
    await hit('dates');await hit('circuit');
    assert.equal((await state()).circuit.plan.stage,1);
    await hit('circuit:0');await hit('lcHeat:1');await hit('lcRun');
    if(!calm)await hit('skip');
    assert.equal((await state()).circuit.feathers,3);
    if(process.argv.includes('full')){
      // Plan against the published targets, then drive only the visible controls.
      for(let stage=1;stage<14;stage++){
        await hit('circuit:'+stage);
        for(const goal of [2,4]){
          const mask=await page.evaluate(i=>CTL.ui.s.circuit?.[i]||0,stage);
          if(mask&goal)continue;
          if(mask)await hit('lcRetry');
          const choice=await page.evaluate(({stage,goal})=>{
            const D=CTL.circuit,s=CTL.ui.s;
            for(const {id:runner} of D.runners(s).filter(b=>b.id<0)){
              for(const signal of D.calls)for(let call=0;call<(signal===3?2:3);call++){
                const cmd={stage,runner,signal,call};
                if(D.race(s,cmd).badges&goal)return cmd;
              }
            }
          },{stage,goal});
          assert.ok(choice,'Missing guest plan for stage '+stage);
          await page.selectOption('.lcRacer select',String(choice.runner));
          await hit('lcSignal:'+choice.signal);
          await hit('lcHeat:'+choice.call);
          await hit('lcRun');if(!calm)await hit('skip');
          await page.waitForSelector('.lcResult');
          assert.ok((await state()).circuit.result.badges&goal);
        }
        assert.equal((await state()).circuit.feathers,3*(stage+1));
      }
      await capture('champion');
      assert.match(await page.innerText('.lcWin'),/42 feathers/i);
      assert.ok((await page.locator('.lcPrizeBtn').boundingBox()).height>=44);
      await hit('rename:0');
      await page.locator('#rename [name="crest"][value="64"]').check();
      await capture('moonwing');
      await page.locator('#rename button.primary').click();
      await page.waitForFunction(()=>!CTL.ui.busy&&CTL.ui.s.owners[0].crest===64);
      await hit('continue');
      await page.reload();await page.waitForSelector('.walker');
      assert.equal(await page.evaluate(()=>CTL.ui.s.owners[0].crest),64);
      const finish=await state();
      assert.equal(finish.circuit.feathers,42);
      assert.equal(finish.circuit.wins,14);
      assert.deepEqual(finish.flock,before.flock);
      assert.equal(finish.coins,before.coins);
      console.log('Both tours complete with 42 feathers');
    }else{
      await hit('continue');
    }
    await hit('dates');await hit('journey');
    await capture('journey');assert.ok((await state()).journey.total>0);
    await page.locator('[data-journey-tab="badges"]').click();
    await capture('badges');
    await page.keyboard.press('ArrowRight');
    await capture('beyond');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#popup',{state:'hidden'});
    await hit('lock');
    assert.equal((await state()).phase,'lineup');assert.deepEqual(errors,[]);
    console.log('Passed Circuit, journal, reload and league return',engine,width,height,mode);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
