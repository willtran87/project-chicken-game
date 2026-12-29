// node tests/olympics.cjs <URL> [chromium|webkit|firefox] [width]
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');const rideHome=require('./lib/ride-home.cjs');
const [url,engine='chromium',width='1366']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const p=await browser.newPage({viewport:{width:+width,height:+width<=320?568:+width<600?844:768},reducedMotion:'reduce'});
    p.setDefaultTimeout(20000);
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
    const board=async()=>{
      const r=await event();
      assert.equal(r.mode,'board');assert.equal(r.rows.length,5);
      assert.equal(await p.locator('.olyEvent').count(),5);
      assert.equal(r.completed,r.rows.filter(x=>x.state==='finished').length);
      assert.deepEqual(r.medals,[1,2,3].map(n=>r.rows.filter(x=>x.place===n).length));
      await fits();
      return r;
    };
    await p.goto(url+'#/play');await idle();
    const before=await save(),original=await state();
    await hit('olympics');
    const empty=await board();
    assert.deepEqual(empty.rows.map(x=>x.cost),[1,1,1,2,2]);
    assert.ok(empty.rows.every(x=>x.state==='open'));
    // Each local exhibition starts with the Olympic selection and returns
    // to the same screen. Neither the party nor its result enters the league.
    for(const [act,key] of [['wormWars','worms'],['flight','flight'],['obstacles','obstacles'],['relayRace','relayRace'],['tug','tug']]){
      await hit(act);
      if(act==='flight')await hit('flight:2');
      const originalEvent=await event();
      const local=await p.locator('[data-do^="carnival:'+key+':"]').getAttribute('data-do');
      const ids=local.split(':')[2].split(',').map(Number);
      if(act==='flight')assert.deepEqual(ids,[2]);
      await hit(local);
      assert.deepEqual((await state()).seats.slice(0,ids.length).map(p=>p.id),ids);
      const press=async k=>{await rideHome(p);await p.locator('[data-cv="'+k+'"]').first().click()};
      if(act==='wormWars')await press('everyone');
      await press('free:'+key);await press('ready');await press('skip');
      const done=await state();
      assert.equal(done.stage,'final');assert.equal(done.event,key);
      await press('setup');await press('back');
      assert.deepEqual(await event(),originalEvent);assert.equal(await save(),before);
      await hit('olympicBoard');await fits();
    }
    await hit('tug');
    const pep=await p.locator('.olyPep>span').allTextContents();
    assert.equal(pep.length,2);
    for(const bird of pep)assert.match(bird,/3\/4$/);
    assert.equal(await p.locator('.olyPep .lit').count(),6);
    assert.equal(await p.locator('.olyPep .spend').count(),2);
    await hit('tugPractice');await hit('tugCall:1');
    await hit('olympicBoard');
    assert.deepEqual(await board(),empty);assert.equal(await save(),before);
    // Start all five at once. Leave Flight School waiting for a flap cue.
    await hit('wormWars');await hit('wormEnter:1');await hit('wormCall:dig');
    await hit('olympicBoard');await hit('flight');await hit('flight:2');await hit('flightEnter:2');
    await hit('flightPace:sprint');await hit('flightRun');
    const wind=(await event()).weather;
    await hit('olympicBoard');await hit('obstacles');await hit('obstacles:2');await hit('obstacleEnter:2');
    await hit('obstacleCall:push');await hit('obstacleCall:push');
    await hit('obstacleScout:4');assert.deepEqual((await event()).arrivalStamina,[0,2]);
    await hit('olympicBoard');await hit('relayRace');await hit('relayRaceEnter');await hit('relayRaceCall:1');
    await hit('olympicBoard');await hit('tug');
    assert.match(await p.locator('.olyPep').innerText(),/0\/4/);
    await hit('tugEnter');await hit('tugCall:2');
    await hit('olympicBoard');
    const pending=await board();
    assert.ok(pending.rows.every(x=>x.state==='active'));
    assert.match(pending.rows[1].sub,/At ramp/);
    assert.equal(pending.rows[2].sub,'Mud flats');
    assert.equal(pending.rows[3].sub,'Back straight');
    assert.deepEqual((await state()).flock.map(b=>b.pep),[1,0]);
    await p.reload();await idle();await hit('olympics');
    assert.deepEqual(await board(),pending);
    await hit('flight');assert.deepEqual((await event()).weather,wind);
    await hit('flightCue:crest');
    for(const cue of ['early','flare']){await hit('flightRun');await hit('flightCue:'+cue)}
    assert.equal((await event()).mode,'results');
    await hit('olympicBoard');assert.equal((await board()).completed,1);
    await hit('wormWars');assert.deepEqual((await event()).calls,['dig']);
    for(let i=0;i<5;i++)await hit('wormCall:'+(await event()).plan.legal[0]);
    await hit('olympicBoard');await hit('obstacles');
    for(const k of ['steady','focus','push'])await hit('obstacleCall:'+k);
    await hit('olympicBoard');await hit('tug');assert.equal((await event()).grip[0],0);
    for(let i=0;i<11&&(await event()).mode==='coach';i++)await hit('tugCall:1');
    await hit('olympicBoard');assert.equal((await board()).completed,4);
    // A single unfinished event should resume without an extra click.
    await hit('close');await hit('olympics');assert.equal((await event()).event,'Relay Race');
    await hit('relaySignal');await hit('relayRaceCall:2');await hit('relayRaceCall:1');await hit('relayRaceCall:0');
    await hit('olympicBoard');
    const end=await board(),settled=await state(),saved=await save();
    assert.equal(end.completed,5);
    assert.equal(settled.prestige,original.prestige+end.medals.reduce((sum,count,i)=>sum+count*[5,3,1][i],0));
    assert.deepEqual(end.earned,{coins:0,prestige:settled.prestige-original.prestige,xp:0});
    assert.equal(settled.day,original.day);assert.equal(settled.coins,original.coins);
    for(const [i,key] of ['wormWars','flight','obstacles','relayRace','tug'].entries()){
      await hit(key);
      const result=await event();
      assert.equal(result.mode,'results');assert.equal(result.places[0],end.rows[i].place);
      await hit('olympicBoard');
    }
    assert.equal(await save(),saved);
    await p.reload();await idle();await hit('olympics');
    assert.deepEqual(await board(),end);assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'season board, five concurrent entries, practice, resume, medal counts and results');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
