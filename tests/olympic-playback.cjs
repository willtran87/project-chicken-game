// node tests/olympic-playback.cjs <URL> [chromium|webkit|firefox] [width]
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');const rideHome=require('./lib/ride-home.cjs');
const [url,engine='chromium',width='1280']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const p=await browser.newPage({viewport:{width:+width,height:+width<=320?568:+width<600?844:820},reducedMotion:'no-preference'});
    p.setDefaultTimeout(12000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.stack||e.message));
    const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()).olympics);
    const save=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    const hit=async key=>{
      await rideHome(p);
      key=await reach(p,key);
      await p.locator('dialog[open] [data-do="'+key+'"]:visible').first().click();
      await idle();
    };
    const seek=async n=>{
      await p.locator('.olySeek').evaluate((el,n)=>{
        el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}));
      },n);
      const s=await state();
      assert.ok(s.playback.paused);
      assert.equal(Math.round(s.playback.progress*100),n);
      return s;
    };
    const snap=async key=>{
      if(process.env.SHOTS)await p.locator('#popup').screenshot({path:process.env.SHOTS+'/'+width+key+'.png'});
    };
    // A run-up lasts about a second, so a busy computer can miss it with the mouse.
    const press=async key=>{
      await p.locator('dialog[open] [data-do="'+key+'"]:visible').first().evaluate(b=>b.click());
      await idle();
    };
    async function play(key,skip,frames){
      await press('olyPause');
      const a=await state(),career=await save();
      assert.ok(a.playback.paused);
      await p.evaluate(()=>advanceTime(8000));
      assert.deepEqual(await state(),a);
      await hit('olySlow');
      assert.equal((await state()).playback.rate,.5);
      const box=await p.locator('#popup').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight]);
      assert.ok(box[0]<=1, key+' overflow '+box);
      const result=[];
      // A dragged clock settles on the exact poses a moment after it stops.
      const frame=async()=>{await p.waitForFunction(()=>!CTL.studio.describe().waiting);await p.waitForTimeout(300);return p.locator('#popup canvas').first().evaluate(c=>c.toDataURL())};
      const first=await seek(frames[0]),pixels=await frame();
      for(const n of frames){
        result.push(await seek(n));await snap(key+n);
      }
      const end=await seek(100);
      assert.ok(await frame()!==pixels,'Playback must move the field');
      if(key.startsWith('pull')){
        const t=end.history.at(-1);
        assert.equal(end.marker,end.centre-end.step*t.after);
        assert.equal(end.grip[0],Math.min(3,first.grip[0]-[-1,0,2][t.a]));
      }else if(key.startsWith('leg')){
        assert.equal(end.actors[0].carrier,end.field[0].runners[(end.round-1)%2].id);
        assert.equal(end.actors[0].action,'finish');
        // The back straight runs the other way, so the baton leads to the left.
        if(end.round===2)assert.ok(end.actors[0].baton.x<end.actors[0].x);
      }else if(key.startsWith('course')){
        assert.equal(end.actors[0].call,end.calls.at(-1));
        assert.ok(end.actors.every(a=>a.along===1));
      }else if(key==='dig')assert.ok(end.table[0].load>first.table[0].load);
      else if(key==='bank')assert.equal(end.table[0].bank,first.table[0].load);
      else if(['early','crest','flare'].includes(key)){
        assert.ok(end.actor.mark>0);
        assert.ok(['land','stumble'].includes(end.actor.action));
        if(key==='early')assert.ok(first.actor.wingbeat);
      }
      await seek(0);
      assert.deepEqual(await seek(frames[0]),first);
      assert.ok(await frame()===pixels,'Seeking must redraw the same frame');
      await p.locator('.olySeek').press('ArrowRight');
      assert.equal(Math.round((await state()).playback.progress*100),frames[0]+1);
      await press('olyPause');
      assert.ok(!(await state()).playback.paused);
      await press(skip);
      assert.equal(await save(),career);
      console.log('PASS',engine,width,key,box);
      return result;
    }
    await p.goto(url+'#/play');await idle();
    const before=await save();
    await hit('olympics');await hit('wormWars');await hit('wormPractice:1');
    for(const call of ['dig','bank','tug']){
      await hit('wormCall:'+call);await play(call,'wormSkip',[46,62,82]);
    }
    if((await state()).plan.legal.includes('steal')){
      await hit('wormCall:steal');await play('steal','wormSkip',[52,67]);
    }
    await hit('flight');await hit('flightPractice:1');await hit('flightPace:sprint');
    for(const cue of ['early','crest','flare']){
      await hit('flightRun');await play('run'+cue,'flightSkip',[56]);
      await hit('flightCue:'+cue);await play(cue,'flightSkip',[12,37,68,94]);
    }
    await hit('obstacles');await hit('obstaclePractice:1');
    for(const [i,call] of ['push','steady','focus','focus','push'].entries()){
      await hit('obstacleCall:'+call);await play('course'+i,'obstacleSkip',[22,47,70]);
    }
    await hit('relayRace');await hit('relayPractice');
    for(const k of [2,1,0,2]){
      const n=(await state()).round;
      if(n===2)await hit('relaySignal');
      await hit('relayRaceCall:'+k);await play('leg'+n,'relaySkip',[22,32,41,62]);
    }
    await hit('tug');await hit('tugPractice');
    for(const k of [2,0,1]){
      await hit('tugCall:'+k);await play('pull'+k,'tugSkip',[26,49,85]);
    }
    assert.equal(await save(),before);
    // Pause a real medal call, drag on the rail, leave mid-clip and reopen.
    await hit('wormWars');await hit('wormEnter:1');await hit('wormCall:dig');
    const locked=await save();
    const rail=await p.locator('.olySeek').boundingBox();
    await p.mouse.click(rail.x+rail.width*.36,rail.y+rail.height/2);
    assert.ok((await state()).playback.paused);
    await hit('olympicBoard');await hit('wormWars');
    assert.deepEqual((await state()).calls,['dig']);
    assert.equal(await save(),locked);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
