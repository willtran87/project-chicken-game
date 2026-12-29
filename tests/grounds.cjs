// node tests/grounds.cjs <static URL> [chromium|webkit]
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs'),rideHome=require('./lib/ride-home.cjs');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const mobile=engine==='webkit';
    const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},
      hasTouch:mobile,reducedMotion:'reduce'});
    p.setDefaultTimeout(12000);
    const errors=[],islands=[];
    p.on('request',r=>{if(/\/assets\/isles(?:-(?:dawn|gold|dusk|rain|night))?\.(?:png|webp)(?:\?|$)/.test(r.url()))islands.push(r.url())});
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    const ready=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy&&CTL.county.describe()?.ready&&!CTL.county.describe().travelling);
    const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
    const save=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    const click=async selector=>{
      const el=p.locator(selector+':visible').first();
      if(mobile)await el.tap();else await el.click();
      await ready();
      // The winner is carried home on top of the results, once an event is over.
      if(await rideHome(p))await ready();
    };
    const hit=async key=>{key=await reach(p,key);return click('[data-do="'+key+'"]')};
    const venue=key=>click('[data-do="venue:'+key+'"] .venueSign');
    const close=()=>click('dialog[open] [data-do="close"]');
    await p.goto(url+'#/play');await ready();
    await hit('choose:2');
    const initial=await save();
    if(mobile)assert.equal(islands.length,0,'Offscreen islands loaded in the portrait yard');
    await hit('more');
    if(mobile){
      await p.waitForFunction(()=>CTL.county.islands?.width>0);
      assert.equal(islands.length,1);
      if(process.env.CTL_SHOTS)await p.screenshot({path:process.env.CTL_SHOTS+'/olympic-map.png'});
    }
    await hit('fly:grounds');
    const arrival=await state();
    assert.equal(arrival.screen,'grounds');
    assert.equal(arrival.location.motion,false);
    assert.equal(arrival.soundtrack.scene,'grounds');
    await p.waitForFunction(()=>{
      const s=CTL.score.describe();
      return s.music?.key==='music-grounds'&&s.ambience?.key==='ambience-grounds';
    });
    assert.deepEqual(arrival.location.buildings.map(b=>b.name),['Olympic Pavilion','Digging Pits',
      'Feather Heights','Training Grounds','Relay Stadium','Rope Arena']);
    await venue('pavilion');
    assert.equal((await state()).olympics.rows.length,5);
    await close();
    for(const [key,title] of Object.entries({worms:'Worm Wars',flight:'Flight School',obstacles:'Obstacle Course',
      relayRace:'Relay Race',tug:'Tug of War'})){
      await venue(key);
      assert.equal((await state()).olympics.event,title);
      await click('dialog [data-do*="Practice"]');
      assert.equal((await state()).olympics.practice,true);
      await close();
      assert.equal((await state()).screen,'grounds');
      assert.equal(await save(),initial);
    }
    await click('.grounds [data-do="continue"]');
    assert.equal((await state()).decision.bird,2);
    await hit('tab:grounds');
    await venue('worms');await hit('wormEnter:1');await hit('wormCall:dig');
    await close();
    await p.waitForSelector('.venue.worms[data-state=active][title*="Round 2"]');
    const pending=await save();
    await p.reload();await ready();
    assert.equal((await state()).screen,'grounds');
    await venue('worms');
    assert.deepEqual((await state()).olympics.calls,['dig']);
    assert.equal(await save(),pending);
    for(let i=0;i<5;i++)await hit('wormCall:'+(await state()).olympics.plan.legal[0]);
    assert.equal((await state()).olympics.mode,'results');
    await close();
    await venue('pavilion');
    const board=(await state()).olympics;
    assert.equal(board.completed,1);
    assert.deepEqual(board.medals,(await state()).location.medals);
    await close();
    assert.equal(await p.locator('.venue.worms small').textContent(),board.rows[0].label);
    const end=await save();
    await venue('worms');assert.equal((await state()).olympics.mode,'results');await close();
    await p.evaluate(()=>document.fonts.ready);
    for(const [width,height] of [[320,568],[390,844],[568,320],[667,375],[844,390],[768,1024],[1366,768],[1920,1080]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(150);
      const blocked=await p.locator('.venueSign').evaluateAll(signs=>signs.filter(el=>{
        const r=el.getBoundingClientRect();
        if(r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight)return true;
        // No part of a plaque should trigger the venue on the next row.
        return [.1,.5,.9].some(x=>[.12,.5,.88].some(y=>
          document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)?.closest('button')!==el.closest('button')));
      }).map(el=>el.textContent));
      assert.deepEqual(blocked,[],width+'px');
    }
    await hit('more');await hit('fly:yard');await hit('olympics');
    assert.equal((await state()).olympics.mode,'results');
    assert.equal(await save(),end);
    await close();
    await hit('settings');await hit('pref:calm');await close();
    await hit('tab:grounds');
    const frame=()=>p.locator('.groundsField canvas').evaluate(c=>c.toDataURL());
    const before=await frame();await p.evaluate(()=>window.advanceTime(480));
    assert.notEqual(await frame(),before);
    assert.equal(await save(),end);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'Olympic Grounds, Pavilion, all five free practices, saved calls, awards, travel and yard shortcut');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
