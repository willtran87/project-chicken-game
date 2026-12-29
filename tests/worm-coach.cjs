// node tests/worm-coach.cjs <URL> [chromium|webkit|firefox] [width] [calm|instant]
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
      const root=await p.locator('dialog[open]').count()?'dialog[open]':'#app';
      await p.locator(root+' [data-do="'+key+'"]:visible').first().click();
      await idle();
    };
    const fits=async()=>assert.ok(await p.evaluate(()=>{
      const d=document.querySelector('#popup');
      return d.open&&d.scrollWidth<=d.clientWidth+1&&d.getBoundingClientRect().right<=innerWidth+1;
    }));
    const call=async key=>{
      const prev=await event();
      assert.ok(prev.plan.legal.includes(key));
      await hit('wormCall:'+key);
      if(!mode){
        assert.equal((await event()).mode,'playing');
        if(prev.round%2)await hit('wormSkip');
        else await p.evaluate(()=>advanceTime(3000));
      }
      assert.deepEqual((await event()).calls,[...prev.calls,key]);
      await fits();
    };
    await p.goto(url+'#/play');await idle();
    const before=await save(),original=await state();
    await hit('olympics');await fits();
    assert.equal((await event()).mode,'board');
    await hit('wormWars');
    await hit('olympics:2');await hit('wormPractice:2');
    assert.ok((await event()).practice);
    assert.equal((await event()).field[0].id,2);
    await call('dig');await call('bank');await call('tug');
    for(let i=0;i<3;i++){
      const {legal}=(await event()).plan;
      await call(legal.includes('steal')?'steal':legal[0]);
    }
    assert.equal((await event()).mode,'results');
    assert.equal(await save(),before);
    await hit('olympics:2');await hit('olympics:1');await hit('wormEnter:1');
    assert.equal((await state()).flock[0].pep,original.flock[0].pep-1);
    assert.equal((await event()).practice,false);
    await call('dig');
    const paused=await event();
    await p.locator('.wwLog summary').click();await hit('wormReplay:0');
    assert.equal((await event()).mode,'replay');
    if(mode==='calm')await hit('wormSkip');
    else await p.evaluate(()=>advanceTime(3000));
    assert.deepEqual((await event()).calls,paused.calls);
    assert.deepEqual((await event()).table,paused.table);
    await p.keyboard.press('Escape');
    await p.waitForSelector('dialog[open]',{state:'hidden'});
    assert.equal(await event(),undefined);
    await p.reload();await idle();await hit('desk:0');await hit('olympics');
    assert.deepEqual(await event(),paused);
    await call('bank');await call('tug');
    for(let i=0;i<3;i++){
      const {legal}=(await event()).plan;
      await call(legal.includes('steal')?'steal':legal[0]);
    }
    const end=await event(),settled=await state();
    assert.equal(end.mode,'results');
    assert.ok(end.table.every(t=>!t.load));
    assert.equal(settled.prestige,original.prestige+[5,3,1,0][end.places[0]-1]);
    assert.equal(settled.day,original.day);assert.equal(settled.coins,original.coins);
    assert.equal(settled.flock[0].pep,original.flock[0].pep-1);
    assert.equal((await rideHome(p)).place,end.places[0]);
    await p.locator('.wwRules summary').first().click();
    assert.equal(await p.locator('.wwTeam').count(),4);
    assert.equal(await p.locator('[data-do^="wormReplay:"]').count(),6);
    const saved=await save();
    await hit('wormReplay:1');
    const replay=await event();
    assert.equal(replay.mode,'replay');assert.equal(replay.round,2);
    assert.deepEqual(replay.calls,['dig','bank']);
    await hit('wormSkip');
    assert.deepEqual((await event()).table,end.table);
    assert.equal(await save(),saved);
    await p.reload();await idle();await hit('olympics');
    assert.deepEqual((await event()).table,end.table);
    assert.equal((await state()).prestige,settled.prestige);
    assert.equal(await p.locator('[data-do^="wormEnter"]').count(),0);
    await hit('close');await hit('lock');
    assert.equal((await state()).phase,'lineup');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,mode||'animated','practice, calls, save, reload, medals and league return');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
