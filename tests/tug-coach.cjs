// node tests/tug-coach.cjs <URL> [chromium|webkit|firefox] [width] [calm|instant]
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
    const stable=({actors,...state})=>state;
    const call=async k=>{
      const before=await event(),n=before.calls.length;
      assert.equal(before.mode,'coach');assert.ok(before.options[k].legal);
      assert.equal(before.marker,before.centre-before.position*before.step);
      await hit('tugCall:'+k);
      if(!mode){
        assert.equal((await event()).mode,'playing');
        if(!n)await hit('tugSkip');
        else{
          await p.evaluate(()=>advanceTime(800));
          const moving=await event();
          assert.equal(moving.actors.length,4);
          assert.ok(moving.actors.some(a=>a.lean!==0));
          await p.evaluate(()=>advanceTime(3000));
        }
      }
      const after=await event(),last=after.history.at(-1);
      assert.deepEqual(after.calls,[...before.calls,k]);assert.equal(last.a,k);
      assert.ok(before.odds[last.b]>0);
      if(last.end&&last.title!=='Semifinal'){
        assert.equal(after.mode,'results');
      }else{
        assert.equal(after.mode,'coach');
        assert.equal(after.grip[0],last.end?2:before.options[k].after);
        assert.equal(after.position,last.end?0:last.after);
        assert.equal(await p.locator('[data-do="tugCall:2"]').isDisabled(),after.grip[0]<2);
      }
      if(after.mode==='coach')assert.equal(after.marker,after.centre-after.position*after.step);
      await fits();
    };
    const finish=async()=>{
      for(let i=0;i<12;i++){
        const e=await event();
        if(e.mode==='results')return;
        await call(e.options.filter(o=>o.legal).sort((a,b)=>b.chance-a.chance)[0].k);
      }
      assert.fail('Match did not finish');
    };
    await p.goto(url+'#/play');await idle();
    const before=await save(),original=await state();
    await hit('olympics');await hit('tug');await fits();
    assert.equal(await p.locator('.wwTitle h3').innerText(),'Tug of War');
    assert.equal(await p.locator('#popup [data-do="olympicBoard"]').count(),1);
    assert.equal((await event()).event,'Tug of War');
    assert.equal((await event()).mode,'selection');
    assert.deepEqual(await order(),[1,2]);
    await hit('tugSwap');assert.deepEqual(await order(),[2,1]);
    await hit('tugPick:0');await hit('tugChoose:1');assert.deepEqual(await order(),[1,2]);
    await hit('tugPractice');assert.ok((await event()).practice);
    await call(2);assert.equal((await event()).grip[0],0);
    await call(0);await finish();
    assert.equal(await save(),before);
    await hit('tugLineup');await hit('tugEnter');
    const paid=original.flock.map(b=>b.pep-1);
    assert.deepEqual((await state()).flock.map(b=>b.pep),paid);
    await call(1);const paused=stable(await event());
    for(const [action,title] of [['relayRace','Relay Race'],['wormWars','Worm Wars'],['flight','Flight School'],['obstacles','Obstacle Course']]){
      await hit(action);assert.equal((await event()).event,title);
    }
    await hit('tug');assert.deepEqual(stable(await event()),paused);
    await p.keyboard.press('Escape');await p.waitForSelector('dialog[open]',{state:'hidden'});
    assert.equal(await event(),undefined);
    await p.reload();await idle();await hit('desk:0');await hit('olympics');
    assert.deepEqual(stable(await event()),paused);
    await finish();
    const end=stable(await event()),settled=await state(),saved=await save();
    assert.equal(end.matches.length,4);
    assert.equal(settled.prestige,original.prestige+[5,3,1,0][end.places[0]-1]);
    assert.equal(settled.day,original.day);assert.equal(settled.coins,original.coins);
    assert.deepEqual(settled.flock.map(b=>b.pep),paid);
    assert.equal((await rideHome(p)).place,end.places[0]);
    await p.locator('.twLog summary').click();
    assert.equal(await p.locator('.twSplit').count(),end.calls.length);
    const n=end.history.findIndex(t=>t.end);
    await hit('tugReplay:'+n);
    const replay=await event();
    assert.equal(replay.mode,'replay');assert.equal(replay.match,'Semifinal');
    assert.equal(replay.pull,end.history[n].pull);
    if(mode==='calm')assert.equal(replay.marker,replay.centre-replay.step*end.history[n].after);
    await hit('tugSkip');assert.equal(await save(),saved);
    await p.reload();await idle();await hit('olympics');
    assert.deepEqual(stable(await event()),end);
    assert.equal((await state()).prestige,settled.prestige);
    await hit('tugLineup');assert.equal(await p.locator('[data-do="tugEnter"]').count(),0);
    await hit('close');await hit('lock');
    assert.equal((await state()).phase,'lineup');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,mode||'animated','Tug of War roles, practice, grip, five events, saves, bracket, replay, medals and league return');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
