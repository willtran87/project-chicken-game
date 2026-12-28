// Unaccelerated three-player round and an unattended board race with a trained hen.
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
(async()=>{
  const browser=await require('playwright').chromium.launch();
  const p=await browser.newPage({viewport:{width:1366,height:900}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  try{
    await p.goto(process.argv[2]+'#/title');
    const hit=key=>p.locator('[data-cv="'+key+'"]').click();
    await p.locator('[data-do="quick"]:visible').click();
    await p.locator('[data-do="carnival"]:visible').click();
    await hit('humans:3');await hit('single');await hit('free:worms');
    const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
    assert.deepEqual((await state()).players.map(p=>p.key),['A','G','L',null]);
    await hit('ready');
    await p.waitForSelector('[data-screen=play]');
    const start=Date.now();
    let last=-1,photo=false;
    while(Date.now()-start<24000){
      const s=await state();
      if(s.stage==='final')break;
      if(s.tick>=s.cue.show&&s.cue.start!==last){
        last=s.cue.start;
        if(!s.cue.trap){
          await p.keyboard.press('a');await p.keyboard.press('g');await p.keyboard.press('l');
        }
      }
      if(process.env.CTL_SHOTS&&!photo&&s.tick>250&&s.tick%80===3){
        photo=true;await p.screenshot({path:process.env.CTL_SHOTS+'/carnival-live.png'});
      }
      await p.waitForTimeout(30);
    }
    const final=await state();
    assert.equal(final.stage,'final');
    assert.ok(final.players.every(p=>p.score>0));
    assert.deepEqual(errors,[]);
    console.log('PASS three local players + CPU · unaccelerated garden round',Date.now()-start,'ms',final.players.map(p=>p.score));
    const career=async key=>{
      key=await reach(p,key);
      await p.locator('[data-do="'+key+'"]:visible').first().click();
      await p.waitForFunction(()=>CTL.ui.s&&!CTL.ui.busy);
    };
    await p.goto('about:blank');await p.goto(process.argv[2]+'#/play');await p.waitForSelector('.walker');
    const original=await p.evaluate(()=>CTL.total(CTL.ui.s.birds[1],2));
    await career('train:1');await career('drill:1:2');await career('lock');
    const trained=await p.evaluate(()=>CTL.total(CTL.ui.s.birds[1],2));
    assert.equal(trained,original+1);
    const saves=()=>p.evaluate(()=>CTL.storage.read(1));
    const save=await saves();
    await p.goto(process.argv[2]+'#/title');await p.waitForSelector('.beginGame');
    await career('quick');await career('carnival');
    const birds=await state();
    assert.equal(birds.seats[0].id,1);assert.equal(birds.seats[0].skills[2],trained);
    await hit('humans:2');await hit('length:3');await hit('everyone');await hit('start');
    assert.equal((await state()).players[0].skills[2],trained);
    await hit('ready');
    const watchStart=Date.now();
    await p.waitForSelector('#carnival[data-screen=final]',{timeout:90000});
    const tour=await state();
    assert.equal(tour.history.length,3);
    assert.ok(tour.history.every(r=>r.rows.every(x=>x.auto&&x.score>0)));
    assert.deepEqual(await saves(),save);assert.deepEqual(errors,[]);
    console.log('PASS real drill carried through title, unattended 2-player tour and unchanged save',Date.now()-watchStart,'ms',tour.order);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
