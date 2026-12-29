// node tests/relay-coach.cjs <URL> [chromium|webkit|firefox] [width] [calm|instant]
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');const rideHome=require('./lib/ride-home.cjs');
const [url,engine='chromium',width='1366',mode]=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const p=await browser.newPage({viewport:{width:+width,height:+width<=320?568:+width<600?844:768},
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
    const order=async()=>(await event()).field[0].runners.map(b=>b.id);
    // The birds breathe while they wait, so compare everything but the poses.
    const stable=({actors,...state})=>state;
    const call=async k=>{
      const before=await event();
      assert.equal(before.mode,'coach');
      const whistle=before.whistle&&k!==0;
      await hit('relayRaceCall:'+k);
      if(!mode){
        assert.equal((await event()).mode,'playing');
        if(before.round===1)await hit('relaySkip');
        else{
          await p.evaluate(()=>advanceTime(1300));
          const {actors}=await event();
          assert.equal(actors.length,4);
          assert.ok(actors.some((a,i)=>a.x!==before.actors[i].x||a.y!==before.actors[i].y));
          await p.evaluate(()=>advanceTime(4500));
        }
      }
      const after=await event(),splits=after.splits.at(-1);
      assert.equal(after.mode,before.round===4?'results':'coach');
      assert.deepEqual(after.calls,[...before.calls,{k,whistle}]);
      assert.equal(splits[0].risk,before.options[k].risk);
      assert.equal(splits[0].whistle,whistle);
      assert.equal(after.whistleReady,before.whistleReady&&!whistle);
      assert.deepEqual(after.times,before.times.map((t,i)=>t+splits[i].duration));
      await fits();
    };
    await p.goto(url+'#/play');await idle();
    const before=await save(),original=await state();
    await hit('olympics');await hit('relayRace');await fits();
    assert.equal((await event()).event,'Relay Race');
    assert.equal((await event()).mode,'selection');
    assert.deepEqual(await order(),[2,1]);
    await hit('relaySwap');assert.deepEqual(await order(),[1,2]);
    await hit('relayPick:0');await hit('relayChoose:2');assert.deepEqual(await order(),[2,1]);
    await hit('relayPractice');assert.ok((await event()).practice);
    await call(2);
    const risks=(await event()).options.map(o=>o.risk);
    await hit('relaySignal');
    assert.deepEqual((await event()).options.map(o=>o.risk),risks.map(x=>Math.max(0,x-24)));
    await call(0);assert.ok((await event()).whistleReady);
    await hit('relaySignal');await call(2);
    assert.ok(await p.locator('[data-do="relaySignal"]').isDisabled());
    await call(1);assert.equal(await save(),before);
    await hit('relayLineup');await hit('relayRaceEnter');
    const paid=original.flock.map(b=>b.pep-1);
    assert.deepEqual((await state()).flock.map(b=>b.pep),paid);
    await call(1);
    const paused=await event();
    await hit('wormWars');assert.equal((await event()).event,'Worm Wars');
    await hit('flight');assert.equal((await event()).event,'Flight School');
    await hit('obstacles');assert.equal((await event()).event,'Obstacle Course');
    await hit('relayRace');assert.deepEqual(stable(await event()),stable(paused));
    await p.keyboard.press('Escape');await p.waitForSelector('dialog[open]',{state:'hidden'});
    assert.equal(await event(),undefined);
    await p.reload();await idle();await hit('desk:0');await hit('olympics');
    assert.deepEqual(stable(await event()),stable(paused));
    await call(1);await hit('relaySignal');await call(2);await call(1);
    const end=await event(),settled=await state(),saved=await save();
    assert.equal(settled.prestige,original.prestige+[5,3,1,0][end.places[0]-1]);
    assert.equal(settled.day,original.day);assert.equal(settled.coins,original.coins);
    assert.deepEqual(settled.flock.map(b=>b.pep),paid);
    assert.equal((await rideHome(p)).place,end.places[0]);
    await p.locator('.rrLog summary').click();
    assert.equal(await p.locator('.rrLog .ocLine').count(),16);
    await hit('relayReplay:1');
    const replay=await event();
    assert.equal(replay.mode,'replay');assert.equal(replay.round,2);
    if(mode==='calm')assert.ok(replay.actors.every(a=>a.along===1&&a.action==='finish'));
    await hit('relaySkip');assert.equal(await save(),saved);
    await p.reload();await idle();await hit('olympics');
    assert.deepEqual(stable(await event()),stable(end));
    assert.equal((await state()).prestige,settled.prestige);
    await hit('relayLineup');assert.equal(await p.locator('[data-do="relayRaceEnter"]').count(),0);
    await hit('close');await hit('lock');
    assert.equal((await state()).phase,'lineup');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,mode||'animated','Relay Race order, practice, whistle, exchanges, saves, replays, medals and league return');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
