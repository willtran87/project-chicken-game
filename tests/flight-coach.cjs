// node tests/flight-coach.cjs <URL> [chromium|webkit|firefox] [width] [calm|instant]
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
    const run=async(angle,sprint=false)=>{
      const original=await event();
      assert.equal(original.mode,'setup');
      await hit('flightAngle:'+angle);
      if(sprint)await hit('flightPace:sprint');
      const plan=await event();
      assert.deepEqual(plan.plan,{angle,sprint});
      assert.equal(plan.weather.wind,plan.weather.forecast);
      await fits();
      await hit('flightRun');
      if(!mode){
        assert.equal((await event()).mode,'run');
        await p.evaluate(()=>advanceTime(1300));
      }
      const ramp=await event();
      assert.equal(ramp.mode,'cue');
      assert.equal(ramp.actor.x,ramp.actor.line);
      assert.equal(ramp.round,original.round);
      assert.deepEqual(ramp.plan,plan.plan);
      assert.equal(ramp.weather.forecast,plan.weather.forecast);
      assert.ok(Math.abs(ramp.weather.wind-plan.weather.forecast)<=1);
      assert.ok(ramp.cues.flare.risk<=ramp.cues.early.risk);
      await fits();
    };
    const cue=async call=>{
      const n=(await event()).round;
      await hit('flightCue:'+call);
      if(!mode){
        assert.equal((await event()).mode,'air');
        if(n===1)await hit('flightSkip');
        else await p.evaluate(()=>advanceTime(4000));
      }
      const after=await event();
      assert.equal(after.mode,n===3?'results':'setup');
      assert.equal(after.marks.length,n);
      assert.deepEqual(after.bestMetres,after.field.map((_,i)=>Math.max(...after.marks.map(m=>m[i]))));
      await fits();
    };
    await p.goto(url+'#/play');await idle();
    const before=await save(),original=await state();
    await hit('olympics');await hit('flight');await fits();
    assert.equal((await event()).event,'Flight School');
    await hit('flight:2');await hit('flightPractice:2');
    assert.equal((await event()).field[0].id,2);assert.ok((await event()).practice);
    await run(46,true);await cue('early');
    assert.ok(await p.locator('[data-do="flightPace:sprint"]').isDisabled());
    await run(18);await cue('flare');await run(32);await cue('crest');
    assert.equal(await save(),before);
    await hit('flight:2');await hit('flight:1');await hit('flightEnter:1');
    assert.equal((await state()).flock[0].pep,original.flock[0].pep-1);
    assert.equal((await event()).practice,false);
    await run(32,true);
    const paused=await event();
    await hit('wormWars');assert.equal((await event()).event,'Worm Wars');
    await hit('flight');assert.deepEqual((await event()).plan,paused.plan);
    await p.keyboard.press('Escape');
    await p.waitForSelector('dialog[open]',{state:'hidden'});
    assert.equal(await event(),undefined);
    await p.reload();await idle();await hit('desk:0');await hit('olympics');
    const resumed=await event();
    assert.deepEqual(resumed.weather,paused.weather);assert.deepEqual(resumed.cues,paused.cues);
    await cue('crest');await run(46);await cue('early');await run(18);await cue('flare');
    const end=await event(),settled=await state(),saved=await save();
    assert.equal(settled.prestige,original.prestige+[5,3,1,0][end.places[0]-1]);
    assert.equal(settled.day,original.day);assert.equal(settled.coins,original.coins);
    assert.equal(settled.flock[0].pep,original.flock[0].pep-1);
    assert.equal((await rideHome(p)).place,end.places[0]);
    await p.locator('.fsLog summary').click();
    assert.equal(await p.locator('.fsEntry').count(),12);
    await hit('flightReplay:0-1');
    assert.equal((await event()).index,1);
    if(mode==='calm')assert.ok(['land','stumble'].includes((await event()).actor.action));
    else{
      await p.evaluate(()=>advanceTime(1100));
      assert.ok((await event()).actor.metres>0);
    }
    await hit('flightSkip');assert.equal(await save(),saved);
    await p.reload();await idle();await hit('olympics');
    assert.deepEqual((await event()).marks,end.marks);
    assert.equal((await state()).prestige,settled.prestige);
    assert.equal(await p.locator('[data-do^="flightEnter"]').count(),0);
    await hit('close');await hit('lock');
    assert.equal((await state()).phase,'lineup');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,mode||'animated','Flight School decisions, practice, save, replay, awards and league return');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
