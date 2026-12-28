// node tests/pull-browser.cjs <game URL> [chromium|webkit|firefox]
// A first season as a new player meets it: places open one at a time, every
// race names one near goal, a full coop is fixed in one press, the rival waits
// at the fence, and the season ends on a celebration even without an egg.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const words=text=>text.trim().split(/\s+/).filter(Boolean).length;
    const start=async()=>{
      const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
      page.setDefaultTimeout(15000);
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      const idle=()=>page.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
      const button=key=>page.locator('[data-do="'+key+'"]:visible').first();
      const hit=async key=>{await button(key).click();await idle()};
      const press=async key=>{await button(key).focus();await page.keyboard.press('Enter');await idle()};
      await page.goto(url.includes('#')?url:url+'#/play');await idle();
      return {page,errors,idle,button,hit,press};
    };
    // Plays a real season on the engine, then saves it the way the game does.
    const career=(page,want)=>page.evaluate(async want=>{
      const C=CTL,u=C.ui;
      for(let i=0;i<60;i++){
        const s=C.create('Fence '+i),o=s.owners[0],play=(type,x={})=>C.transact(s,{type,...x});
        for(let d=1;d<=want.days;d++){
          const m=C.matchOf(s.fixtures),r=s.owners[C.opponent(m)],tom=d<7?C.matchOf(s.schedule[d]).course:6;
          const plan=C.aiMorning(s,o,r,m.course,tom);plan.drill=null;play('lock',{plan});
          play('compete',{tactic:C.aiWhistle(s,o,s.birds[plan.bird],s.birds[s.lineups[r.id].bird],m.course,tom)});play('next');
          if(s.phase==='sell'){
            play('list',{list:null});
            const cap=C.maxBid(s,o),lot=want.buy&&s.lots.filter(l=>l.seller!==0&&l.reserve<=cap).sort((a,b)=>a.reserve-b.reserve)[0];
            play('settle',{bid:lot?{bird:lot.bird,max:Math.floor(cap/5)*5}:null});play('leave');
          }
        }
        const ok=want.full?C.pull.eggWarning(s)?.kind==='full':want.rival?C.pull.visitor(s)&&C.pull.canRematch(s,C.pull.visitor(s).farm):true;
        if(!ok)continue;
        s.revision=u.s.revision+1;await C.storage.write(u.slot,s,u.s.revision);
        return i;
      }
      return -1;
    },want);

    const newcomer=async()=>{
      const {page,errors,idle,button,hit,press}=await start();
      assert.equal(await page.evaluate(()=>CTL.ui.s.welcome),true);
      const shows=key=>page.locator('[data-do="'+key+'"]:visible').count();
      await hit('menu');
      for(const key of ['desk:0','olympics'])assert.equal(await shows(key),0,key+' waits its turn');
      assert.equal(await shows('openAll'),1);await hit('close');
      const before=await page.evaluate(()=>JSON.stringify(CTL.ui.s));
      await hit('more');await page.waitForFunction(()=>!CTL.county.describe().travelling);
      assert.match(await button('fly:market').innerText(),/Day 2/);await hit('fly:market');
      assert.equal(await page.evaluate(()=>JSON.stringify(CTL.ui.s)),before,'A closed place changes nothing');
      await page.goto(url+'#/nest');await idle();
      assert.equal(await page.locator('main.nest,main.market').count(),0,'An address is no way round it');
      await page.goto(url+'#/play');await idle();await button('lock').waitFor();
      assert.ok(words(await page.locator('#app').innerText())<=60);
      const order=[null,'market','club','grounds','nest'];
      for(let day=1;day<=5;day++){
        if(day===2)assert.match(await page.locator('.eggNote').innerText(),/first auction is tonight/);
        if(day>2)await button('newPlace:'+order[day-1]).waitFor();
        await press('lock');await press('compete');
        // The win or loss, then one thing within reach, in under forty words.
        const near=page.locator('.winNear');await near.waitFor();
        assert.equal(await near.count(),1);assert.ok((await near.innerText()).trim().length>8);
        assert.ok(words(await page.locator('#app').innerText())<=40);
        await press('next');
        if(await shows('list')){await hit('list');await hit('pass');await hit('leave')}
        if(day===2){
          await page.reload();await idle();
          assert.equal(await page.evaluate(()=>CTL.ui.isOpen('grounds')),false);
          assert.equal(await page.evaluate(()=>CTL.ui.isOpen('club')),true);
        }
      }
      await hit('menu');assert.equal(await shows('openAll'),0);assert.equal(await shows('olympics'),1);
      assert.deepEqual(errors,[]);await page.close();
    };

    const impatient=async()=>{
      const {page,errors,idle,hit}=await start();
      await hit('menu');await hit('openAll');
      for(const key of ['desk:0','olympics'])await page.locator('#popup [data-do="'+key+'"]:visible').first().waitFor();
      await page.reload();await idle();
      assert.ok(await page.evaluate(()=>['market','club','grounds','nest'].every(k=>CTL.ui.isOpen(k))));
      assert.deepEqual(errors,[]);await page.close();
    };

    const fullCoop=async()=>{
      const {page,errors,idle,button,press,hit}=await start();
      assert.ok(await career(page,{days:5,buy:true,full:true})>=0);
      await page.reload();await idle();
      const state=()=>page.evaluate(()=>({why:CTL.pull.eggWarning(CTL.ui.s)?.kind||null,birds:CTL.ui.s.owners[0].roster.length}));
      const before=await state();assert.equal(before.why,'full');
      assert.match(await button('eggFix').innerText(),/pasture/);
      await press('eggFix');
      assert.equal((await state()).why,null);assert.equal((await state()).birds,before.birds-1);
      await page.reload();await idle();
      assert.equal((await state()).why,null,'The fix is saved');
      assert.equal(await page.locator('[data-do="eggFix"]:visible').count(),0);
      assert.deepEqual(errors,[]);await page.close();
    };

    const fairNight=async()=>{
      const {page,errors,idle,button,hit}=await start();
      assert.ok(await career(page,{days:8})>=0);
      await page.reload();await idle();await page.goto(url+'#/nest');await idle();
      await hit('fairPass');await hit('confirm');
      await page.waitForSelector('#popup[open] .cerPodium');
      assert.equal(await page.evaluate(()=>CTL.ui.s.seasonReport.chick||null),null);
      await hit('close');await button('season').waitFor();
      assert.deepEqual(errors,[]);await page.close();
    };

    const rival=async()=>{
      const {page,errors,idle,hit}=await start();
      assert.ok(await career(page,{days:3,rival:true})>=0);
      await page.reload();await idle();
      const foe=await page.evaluate(()=>CTL.pull.visitor(CTL.ui.s));
      const key='bird:'+foe.id;
      await page.locator('[data-do="'+key+'"]').first().waitFor({state:'attached'});
      await page.locator('[data-do="'+key+'"]').first().focus();await page.keyboard.press('Enter');
      assert.match(await page.locator('#popup .birdTale').innerText(),/Your rival\./);
      await page.locator('#popup [data-do^="challenge:"]').first().click();await idle();
      assert.ok(await page.locator('#popup[open]').count());
      await hit('close');assert.deepEqual(errors,[]);await page.close();
    };

    await Promise.all([newcomer(),impatient(),fullCoop(),fairNight(),rival()]);
    console.log('PASS',engine,'one new place a day, show it all now, near goals, one-press egg fix, rival at the fence and a season that ends on a podium');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
