'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');const rideHome=require('./lib/ride-home.cjs');
const [url,engine='chromium',w='1366',h='900',speed='calm']=process.argv.slice(2);
const width=Number(w),height=Number(h),calm=speed==='calm';
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<640,reducedMotion:calm?'reduce':'no-preference'});
  const errors=[];
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  p.setDefaultTimeout(10500);
  const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
  const idle=()=>p.waitForFunction(()=>window.CTL?.ui&&!CTL.ui.busy);
  const hit=async act=>{
    await rideHome(p);
      act=await reach(p,act);
    const b=p.locator('[data-do="'+act+'"]:visible').last();
    if(width<640)await b.tap();else await b.click();
    await idle();assert.deepEqual(errors,[]);
  };
  const shot=async name=>{
    await p.evaluate(()=>document.fonts.ready);
    if(process.env.CTL_SHOTS)await p.screenshot({path:process.env.CTL_SHOTS+'/'+name+'-'+width+'.png'});
    const over=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#popup[open],.hmPage,.duBox,.duRes,.qpMenu')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.clientWidth,e.scrollWidth]));
    assert.deepEqual(over,[],name);
    const teams=await p.locator('.duBar:visible').last().locator('b').evaluateAll(els=>els.map(e=>[e.innerText,e.scrollWidth>e.clientWidth+1,getComputedStyle(e).backgroundColor]));
    if(teams.length){
      assert.deepEqual(teams.map(row=>row.slice(0,2)),[['Red Barn',false],['Blue Barn',false]]);
      assert.notEqual(teams[0][2],teams[1][2]);
    }
  };
  const saves=()=>p.evaluate(async()=>Promise.all([1,2,3].map(n=>CTL.storage.read(n))));
  const film=async name=>{
    if(!calm){
      await p.waitForSelector('.arena-shell');await p.evaluate(()=>advanceTime(1900));
      await shot(name);await hit('skip');
    }
  };
  try{
    await p.goto(url+'#/title');await p.waitForSelector('.beginGame');await idle();
    await shot('newtitle');
    const fresh=await saves();
    await hit('quick');await shot('quick');
    await hit('homecoming');await shot('auctionStory');
    await hit('hcOffer:65');await shot('salesStory');
    await hit('hcTravel');await shot('runnersStory');
    await hit('hcPick:2');await shot('whistleStory');
    await hit('hcRun:0');await film('storyFilm');await p.waitForSelector('.hmFinish');
    assert.equal((await state()).story.stamp,0);
    await shot('postcard');
    await hit('homecoming');await hit('hcOffer:100');await hit('close');
    assert.equal((await state()).story.stamp,0);
    await hit('hcBuild');assert.equal((await state()).story.slots,4);
    if(!calm){await hit('hcReplay');await hit('skip');assert.equal((await state()).story.slots,4)}
    await hit('homecoming');await hit('hcOffer:0');await hit('hcTravel');await hit('hcPick:1');await hit('hcRun:-1');
    await film('keepFilm');assert.equal((await state()).story.stamp,2);
    assert.equal((await state()).story.count,2);
    await hit('quick');await hit('playDuel');await shot('curtain');
    for(let i=0;i<3;i++){
      const prev=(await state()).duel;
      assert.equal(prev.round,i);
      for(let j=0;j<2;j++){
        await hit('duoPass');
        const pick=p.locator('.duBox [data-do^="duoPick:"]:enabled').nth(j);
        await pick.click();
        await hit('duoSignal:'+(j?3:1));await hit('duoHeat:1');
        if(i===0&&!j)await shot('duelPlan');
        await hit('duoLock');
        if(j===0){
          assert.equal((await state()).duel.locked,1);
          assert.equal(await p.locator('#popup [data-do^="duoPick:"]').count(),0);
          await shot('handoff');
        }
      }
      await film('duelFilm');await p.waitForSelector('.duRes');
      const now=(await state()).duel;
      assert.equal(now.round,i+1);
      if(!calm&&i===0){await hit('duoReplay');await hit('skip');assert.deepEqual((await state()).duel.wins,now.wins)}
      if(now.done){
        assert.equal(Math.max(...now.wins),2);await shot('duelWinner');
        await hit('duoNew');await hit('duoPass');await hit('close');
        assert.deepEqual((await state()).duel,now);
        break;
      }
      if(!i){
        await hit('duoNext');await hit('duoPass');await hit('duoLock');await hit('close');
        assert.deepEqual((await state()).duel,now);
      }
      await hit('duoNext');
    }
    await hit('continue');await p.waitForSelector('.beginGame');
    assert.deepEqual(await saves(),fresh);
    await hit('beginGame');await p.waitForSelector('.walker');
    const career=await saves();
    await hit('dates');await hit('quick');await hit('alumni');await shot('alumniEmpty');
    await hit('close');await hit('dates');await hit('quick');await hit('homecoming');
    await hit('hcOffer:160');await hit('hcTravel');await hit('hcPick:1');await hit('hcRun:1');await film('noSaleFilm');
    await hit('continue');await p.waitForSelector('.walker');
    assert.deepEqual(await saves(),career);
    await p.goto(url+'#/title');await p.waitForSelector('.beginGame');await hit('quick');
    assert.match((await state()).text,/3\s*\/\s*6/);
    await hit('toTitle');await hit('beginGame');await p.waitForSelector('.walker');
    assert.deepEqual(await saves(),career);assert.deepEqual(errors,[]);
    console.log('PASS quick play, story, secret handoffs, full series, existing and empty save isolation',engine,width,height,speed);
  }catch(e){
    console.error(await state().catch(()=>null));throw e;
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
