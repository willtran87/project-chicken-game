// Usage: node tests/locations.cjs <static URL or local file>
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const reach=require('./lib/open-menu.cjs');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    p.setDefaultTimeout(12000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.url())});
    await p.goto(url.includes('#')?url:url+'#/play');await p.waitForSelector('#range');
    const idle=()=>p.waitForFunction(()=>!CTL.ui.busy);
    const saved=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
    const ready=()=>p.waitForSelector('main.painted',{timeout:30000});
    const click=async selector=>{await p.locator(selector).first().click();await idle()};
    const action=async key=>{key=await reach(p,key);return click('[data-do="'+key+'"]:visible')};
    // The open auction strip covers the signs, so its own tabs change stalls.
    const station=async i=>click((await p.locator('.strip').count()?'.strip .counterTabs':'.landmark').replace(/tabs$/i,'Tabs ')+'[data-do="station:'+i+'"]');
    const check=async()=>{
      const problems=await p.evaluate(()=>{
        const fail=[];
        const rect=el=>el.getBoundingClientRect(),dock={top:innerHeight,bottom:innerHeight},hud=rect(document.querySelector('.gameHud'));
        for(const el of document.querySelectorAll('.landmark span,.guest span,#counter,.counterBody,.counterTabs button')){
          if(!el.getClientRects().length||el.closest('[inert]'))continue;
          const r=rect(el),key=el.className||el.textContent;
          // The cabinet fills the window behind the bar, and in a narrow one its records scroll on below it.
          const tall=el.matches('.cabinetry,.cabinetry .counterBody');
          if(r.left<-1||r.right>innerWidth+1||!tall&&(r.top<hud.bottom-1||r.bottom>dock.top+1))fail.push(key+' clipped');
          if(el.matches('.counterBody')&&el.scrollWidth>el.clientWidth+1)fail.push('counter overflow');
          if(el.matches('.landmark span,.guest span')){
            const at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
            if(at?.closest('button')!==el.closest('button'))fail.push(key+' blocked');
          }
        }
        return fail.map(f=>innerWidth+' '+CTL.ui.tab+' '+CTL.ui.station+' '+f);
      });
      errors.push(...problems);
    };
    const initial=await saved();
    const panels={market:['Auction','Coop','Following'],nest:['Breeding pair','Retirement porch','Family tree'],club:['Trophy cabinet','Hall of Fame','Replays']};
    for(const [tab,titles] of Object.entries(panels)){
      await action('tab:'+tab);await ready();
      const scene=(await state()).location;
      assert.equal(scene.buildings.length,3);assert.equal(scene.station,null);
      assert.equal(scene.birds.length,2);
      await p.evaluate(()=>advanceTime(3000));
      assert.notEqual(scene.birds[0].x,(await state()).location.birds[0].x);
      await click('.guest');await p.waitForSelector('#popup[open]');await action('close');
      await action('settings');await action('pref:calm');await action('close');
      const frozen=(await state()).location.birds;
      await p.evaluate(()=>advanceTime(3500));
      assert.deepEqual((await state()).location.birds,frozen);
      for(const [width,height] of [[1440,900],[1024,720],[768,1024],[390,844],[320,640]]){
        await p.setViewportSize({width,height});await p.waitForTimeout(125);await ready();await check();
        for(let i=0;i<3;i++){
          const el=p.locator('.landmark').nth(i);
          if(width===1024){await el.focus();await p.keyboard.press('Enter');await idle()}
          else await el.click();
          await p.waitForSelector('#counter');await ready();
          assert.equal((await state()).location.station,titles[i]);
          assert.match(await p.locator('#counter .counterTabs [aria-current],#counter .counterTabs .on,#counter .counterTabs [aria-pressed="true"]').first().innerText(),new RegExp(titles[i].split(' ')[0],'i'));
          await check();
          if(width===1024){
            await p.keyboard.press('Escape');
            assert.ok(await el.evaluate(e=>document.activeElement===e));
          }else await action('station:-1');
          assert.equal(await p.locator('#counter').count(),0);
        }
      }
      await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(150);
      if(tab!=='club'){await action('settings');await action('pref:calm');await action('close')}
      assert.equal(await saved(),initial);
    }
    await action('tab:yard');
    assert.equal((await state()).location,null);
    assert.equal(await p.locator('#village').count(),0);
    await action('settings');await action('pref:instant');await action('close');
    for(let day=1;day<=8;day++){
      await action('lock');await action('compete');
      if(day===1)await action('howItHappened');
      if(day===1)await action('keep:'+await p.evaluate(()=>CTL.ui.s.last));
      await action('next');
      if(![2,5,8].includes(day))continue;
      await ready();assert.equal((await state()).location.station,'Auction');
      if(day===2){
        await action('station:-1');await station(1);
        await action('decor:0');await action('confirm');
        assert.deepEqual(await p.evaluate(()=>CTL.ui.me().decor),[0]);
        await click('.counterTabs [data-do="station:0"]');
      }
      await action('list');
      if(day===2){
        await click('[data-do^="bidId:"]:enabled');
        const draft=await p.locator('#bid').inputValue();
        await p.keyboard.press('Escape');await station(2);await station(0);
        assert.equal(await p.locator('#bid').inputValue(),draft);
        await action('cancelbid');
      }
      await action('pass');await check();await action('leave');
    }
    assert.equal((await state()).phase,'fair');await ready();
    await action('station:-1');await station(1);await station(0);await check();
    await action('fairEgg');await action('confirm');
    await p.waitForSelector('#popup .cerHatch');await action('close');
    // How the season ended follows the chick.
    await p.waitForSelector('#popup[open] .cerPodium');await action('close');
    await ready();assert.equal((await state()).phase,'recap');
    await action('station:-1');await station(2);
    assert.equal(await p.locator('[data-do^="watch:"]').count(),1);
    await station(0);await action('season');
    assert.equal((await state()).season,2);
    assert.deepEqual(errors,[]);
    console.log('PASS nine stations at five sizes, guests, motion, save isolation, keyboard, supply purchase, draft bid, Fair night, hatching, replay and recap');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
