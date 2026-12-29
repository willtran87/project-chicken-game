// node tests/obstacle-coach.cjs <URL> [chromium|webkit|firefox] [width] [calm|instant]
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');const rideHome=require('./lib/ride-home.cjs');
const [url,engine='chromium',width='1366',mode]=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const p=await browser.newPage({viewport:{width:+width,height:+width<600?844:768},
      reducedMotion:mode==='calm'?'reduce':'no-preference'});
    p.setDefaultTimeout(20000);
    if(mode==='instant')await p.addInitScript(()=>localStorage.setItem('ctl-settings-1','{"instant":true,"openAll":true}'));
    const errors=[];
    p.on('pageerror',e=>errors.push(e.stack||e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
    const event=async()=>(await state()).olympics;
    const save=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    const hit=async key=>{
      await rideHome(p);
      key=await reach(p,key);
      const scope=await p.locator('dialog[open]').count()?'dialog[open]':'#app';
      await p.locator(scope+' [data-do="'+key+'"]:visible').first().click();
      await idle();
    };
    const fits=async()=>assert.ok(await p.evaluate(()=>{
      const d=document.querySelector('#popup');
      return d.open&&d.scrollWidth<=d.clientWidth+1&&d.getBoundingClientRect().right<=innerWidth+1;
    }));
    const call=async key=>{
      const before=await event();
      assert.equal(before.mode,'coach');
      const plan=before.options.find(p=>p.call===key);
      assert.ok(plan.legal);
      await hit('obstacleCall:'+key);
      if(!mode){
        assert.equal((await event()).mode,'playing');
        if(before.round===1)await hit('obstacleSkip');
        else{
          await p.evaluate(()=>advanceTime(840));
          const moving=await event();
          assert.equal(moving.actors.length,4);
          assert.ok(moving.actors.every(a=>a.along>0&&a.along<=1));
          await p.evaluate(()=>advanceTime(4000));
        }
      }
      const after=await event();
      assert.equal(after.mode,before.round===5?'results':'coach');
      assert.deepEqual(after.calls,[...before.calls,key]);
      assert.equal(after.stamina[0],plan.after);
      assert.deepEqual(after.times,before.times.map((t,i)=>t+after.splits.at(-1)[i].duration));
      await fits();
    };
    await p.goto(url+'#/play');await idle();
    const before=await save(),original=await state();
    await hit('olympics');await hit('obstacles');await fits();
    assert.equal((await event()).event,'Obstacle Course');
    await hit('obstacles:2');await hit('obstaclePractice:2');
    assert.equal((await event()).field[0].id,2);
    assert.ok((await event()).practice);
    await call('push');await call('push');
    assert.ok(await p.locator('[data-do="obstacleCall:push"]').isDisabled());
    await call('steady');await call('focus');await call('push');
    assert.equal(await save(),before);
    await hit('obstacles:2');await hit('obstacles:1');await hit('obstacleEnter:1');
    const entered=await save();
    assert.equal((await state()).flock[0].pep,original.flock[0].pep-1);
    await hit('obstacleScout:4');await fits();
    const scout=await event();
    assert.equal(scout.mode,'scout');assert.equal(scout.scouting,'Hoop sprint');
    assert.deepEqual(scout.arrivalStamina,[0,3]);
    assert.equal(await p.locator('[data-do^="obstacleCall:"]').count(),0);
    await hit('obstacleScout:0');assert.equal(await save(),entered);
    await call('focus');await call('steady');
    const paused=await event();
    await hit('flight');assert.equal((await event()).event,'Flight School');
    await hit('wormWars');assert.equal((await event()).event,'Worm Wars');
    await hit('obstacles');assert.deepEqual(await event(),paused);
    await p.keyboard.press('Escape');
    await p.waitForSelector('dialog[open]',{state:'hidden'});
    assert.equal(await event(),undefined);
    await p.reload();await idle();await hit('desk:0');await hit('olympics');
    assert.deepEqual(await event(),paused);
    await call('push');await call('focus');await call('push');
    const end=await event(),settled=await state(),saved=await save();
    assert.equal(settled.prestige,original.prestige+[5,3,1,0][end.places[0]-1]);
    assert.equal(settled.day,original.day);assert.equal(settled.coins,original.coins);
    assert.equal(settled.flock[0].pep,original.flock[0].pep-1);
    assert.equal((await rideHome(p)).place,end.places[0]);
    await p.locator('.ocLog summary').click();
    assert.equal(await p.locator('.ocLine').count(),20);
    await hit('obstacleReplay:2');
    const replay=await event();
    assert.equal(replay.mode,'replay');assert.equal(replay.stage,'Mud flats');
    if(mode==='calm')assert.ok(replay.actors.every(a=>a.along===1));
    await hit('obstacleSkip');assert.equal(await save(),saved);
    await p.reload();await idle();await hit('olympics');
    assert.deepEqual(await event(),end);
    assert.equal((await state()).prestige,settled.prestige);
    assert.equal(await p.locator('[data-do^="obstacleEnter"]').count(),0);
    await hit('close');await hit('lock');
    assert.equal((await state()).phase,'lineup');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,mode||'animated','Obstacle Course calls, scouting, practice, save, replays, medals and league return');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
