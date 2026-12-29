// Usage: node tests/league.cjs <static URL or local index.html>
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const reach=require('./lib/open-menu.cjs');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:1440,height:900}});
    p.setDefaultTimeout(15000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
    const save=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    const idle=()=>p.waitForFunction(()=>!CTL.ui.busy);
    const ready=()=>p.waitForSelector('main.league.painted',{timeout:30000});
    const click=async selector=>{await p.locator(selector).first().click();await idle()};
    const hit=async k=>{k=await reach(p,k);return click('[data-do="'+k+'"]:visible')};
    const landmark=k=>click('.landmark[data-do="league:'+k+'"]');
    const tab=k=>click('#counter [data-do="league:'+k+'"]');
    const check=async()=>{
      await ready();
      const issues=await p.evaluate(()=>{
        const r=el=>el.getBoundingClientRect(),fail=[],hud=r(document.querySelector('.gameHud')),dock={top:innerHeight};
        for(const el of document.querySelectorAll('.landmark span,.guest span,.savedShelf,#counter:not(.supper),.counterTabs button,.scroller,.counterBody:not(.spRoom)')){
          if(el.closest('[inert]'))continue;
          const box=r(el),name=el.className||el.innerText;
          if(box.left<0||box.right>innerWidth+1)fail.push(name+' horizontally clipped');
          if(!el.matches('.scroller')&&(box.top<hud.bottom-1||box.bottom>dock.top+1))fail.push(name+' vertically clipped');
          if(el.matches('.counterBody,.scroller')&&el.scrollWidth>el.clientWidth+1)fail.push(name+' overflow '+(el.scrollWidth-el.clientWidth));
          if(el.closest('button')&&document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)?.closest('button')!==el.closest('button'))fail.push(name+' blocked');
        }
        // A 64-farm table is taller than the viewport. Its final row must
        // be reachable by scrolling the drawer without moving the HUD.
        const body=document.querySelector('.counterBody'),end=body?.querySelector('tbody tr:last-child');
        if(end){
          body.scrollTop=body.scrollHeight;
          if(r(end).bottom>r(body).bottom+1)fail.push('last rank inaccessible');
          body.scrollTop=0;
        }
        return fail.map(f=>[innerWidth,CTL.ui.history,f]);
      });
      errors.push(...issues);
    };
    await p.goto(url+'#/league');await ready();
    const before=await save(),entry=(await state()).location;
    assert.equal(entry.buildings.length,4);
    assert.equal(entry.station,null);
    assert.deepEqual(entry.record,[0,0]);
    assert.equal(entry.birds.length,2);
    await p.evaluate(()=>advanceTime(3000));
    assert.notEqual((await state()).location.birds[0].x,entry.birds[0].x);
    await click('.guest');await p.waitForSelector('#popup[open]');await hit('close');
    await hit('settings');await hit('pref:calm');await hit('pref:instant');await hit('close');
    const frozen=(await state()).location.birds;
    await p.evaluate(()=>advanceTime(4900));
    assert.deepEqual((await state()).location.birds,frozen);
    const contents={division:'.spSeats',rivals:'[data-do^="pin:"]',paper:'.paper',schedule:'.schedule'};
    for(const [width,height] of [[1440,900],[1024,720],[768,1024],[390,844],[320,640],[844,390],[680,350]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(160);await check();
      for(const [key,selector] of Object.entries(contents)){
        const door=p.locator('.landmark[data-do="league:'+key+'"]');
        if(width===1024){await door.focus();await p.keyboard.press('Enter');await idle()}
        else await landmark(key);
        await p.waitForSelector('#counter '+selector);
        assert.equal((await state()).location.page,key);
        await check();
        if(key==='division'){
          assert.equal(await p.locator('.spSeats>li').count(),8);
          await p.selectOption('#div','0');await idle();
          assert.equal(await p.inputValue('#div'),'0');
          for(const link of ['wealth','prestige']){
            await p.selectOption('#div',link);await idle();await check();
            assert.equal(await p.locator('.standings tbody tr').count(),64);
          }
        }
        await p.keyboard.press('Escape');
        assert.equal((await state()).location.station,null);
        assert.ok(await door.evaluate(el=>el===document.activeElement));
      }
    }
    assert.equal(await save(),before);
    await p.setViewportSize({width:320,height:640});await p.waitForTimeout(160);await ready();
    await landmark('paper');await click('#counter [data-do^="story:"]');await hit('station:-1');
    await check();await click('.savedShelf');
    assert.equal(await p.locator('#counter .story').count(),1);
    await tab('rivals');await click('#counter [data-do="pin:3"]');
    assert.ok(await p.evaluate(()=>CTL.ui.s.pins.includes(3)));
    await hit('tab:yard');await hit('dates');await hit('league:schedule');await ready();
    assert.equal((await state()).location.page,'schedule');
    await hit('tab:yard');await hit('lock');
    const lineup=await p.evaluate(()=>[0,CTL.ui.rival().id].map(id=>CTL.ui.s.lineups[id].bird));
    await hit('tab:league');await ready();
    assert.deepEqual((await state()).location.birds.map(b=>b.id),lineup);
    await hit('continue');await hit('compete');await hit('howItHappened');await hit('tab:league');await ready();
    const [wins,losses]=(await state()).location.record;
    assert.equal(wins+losses,1);
    assert.equal(wins,await p.evaluate(()=>CTL.ui.me().wins));
    await landmark('schedule');await tab('results');await check();
    assert.equal(await p.locator('.fixture').count(),32);
    await click('.fixture [data-do^="watch:"]');
    assert.equal((await state()).screen,'match');
    assert.equal((await state()).location,null);
    assert.equal(await p.locator('#village').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS League Square at seven sizes, four landmarks, eight views, profiles, keyboard, saved stories, pins, calendar, lineup, record, results and replay');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
