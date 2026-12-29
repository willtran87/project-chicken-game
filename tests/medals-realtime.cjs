// Two normal-speed medal entries. Never call the clock hook or skip a round.
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');const rideHome=require('./lib/ride-home.cjs');
(async()=>{
  const browser=await require('playwright').chromium.launch();
  const p=await browser.newPage({viewport:{width:1366,height:900}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
  const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
  const hit=async key=>{
    await rideHome(p);
      key=await reach(p,key);
    await p.locator('[data-do="'+key+'"]:visible').first().click();
    await idle();
  };
  const shot=async name=>{
    if(!process.env.CTL_SHOTS)return;
    await p.waitForTimeout(1050);
    await p.screenshot({path:process.env.CTL_SHOTS+'/medal-time-'+name+'.png'});
  };
  try{
    await p.goto(process.argv[2]+'#/play');await idle();await p.waitForSelector('.walker');
    const initial=await state();
    await hit('olympics');await hit('wormWars');await hit('medalPlay:worms:1');
    await p.waitForSelector('#carnival[data-screen="play"]');
    const start=Date.now();
    let previous=-1;
    while(Date.now()-start<30000){
      const x=await state();
      if(x.olympics?.mode==='results')break;
      if(x.stage==='play'&&x.tick>=x.cue.show&&previous!==x.cue.start){
        previous=x.cue.start;
        if(!x.cue.trap)await p.keyboard.press('Space');
      }
      await p.waitForTimeout(18);
    }
    const live=await state(),heat=live.olympics.heats[0];
    assert.equal(live.olympics.mode,'results');assert.deepEqual(heat.auto,[false]);
    assert.ok(heat.moves.length>=10&&heat.moves.every(n=>(n&3)<2));
    assert.equal(live.coins,initial.coins+live.olympics.prize.coins);
    await shot('live');
    console.log('Interactive',heat.detail,live.olympics.result,live.olympics.prize);
    await hit('olympicBoard');await hit('tug');
    const before=Date.now();
    await p.locator('[data-do^="medalWatch:tug:"]').click();
    await p.waitForFunction(()=>JSON.parse(render_game_to_text()).olympics?.mode==='results',null,{timeout:65000});
    const watched=await state();
    assert.equal(watched.olympics.key,'tug');
    assert.equal(watched.olympics.heats.length,2);
    assert.ok(watched.olympics.heats.every(h=>h.moves.length===0&&h.auto[0]));
    assert.equal(watched.coins,live.coins+watched.olympics.prize.coins);
    assert.equal(watched.prestige,live.prestige+watched.olympics.prize.prestige);
    assert.equal(watched.day,initial.day);await shot('watch');
    console.log('Unattended tug',Date.now()-before,'ms',watched.olympics.result,watched.olympics.prize);
    await hit('close');await hit('bird:1');await shot('bird');
    await p.reload();await idle();
    const after=await state();
    assert.deepEqual(after.flock,watched.flock);
    assert.equal(after.coins,watched.coins);assert.equal(after.prestige,watched.prestige);
    assert.deepEqual(errors,[]);console.log('PASS real-time manual and watched medal rounds and saved farm');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
