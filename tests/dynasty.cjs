// Full career through a directed hatch, entirely via the visible controls.
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium',size='1440',capture]=process.argv.slice(2);
(async()=>{
  const b=await require('playwright')[engine].launch();
  const w=+size,errors=[];
  try{
    const p=await b.newPage({viewport:{width:w,height:w<600?844:900},reducedMotion:'no-preference'});
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(14000);
    const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    const hit=async key=>{key=await reach(p,key);await p.locator('[data-do="'+key+'"]:visible').first().click();await idle()};
    const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
    const shot=async key=>{
      if(capture){await p.waitForTimeout(620);await p.screenshot({path:capture+'/'+key+'.png'})}
      const issues=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#popup[open], .farmBook,.counterBody')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
      assert.deepEqual(issues,[],key+' overflow '+JSON.stringify(issues));
    };
    const book=async n=>{await hit('book:0');if(n)await hit('book:'+n)};
    const buy=async n=>{await book(3);await hit('project:'+n);await hit('confirm');assert.ok((await state()).farmBook.projects.includes(n))};
    const drill=async(id,k)=>{await hit('train:'+id);await hit('drill:'+id+':'+k)};
    await p.goto(url.includes('#')?url:url+'#/play');await idle();
    await hit('settings');await hit('pref:instant');await hit('new:2');
    await p.fill('#seed','Firefly-12');await p.locator('#new button').click();
    await p.waitForFunction(()=>CTL.ui.slot===2&&!CTL.ui.busy);
    await book(1);await shot('type-book');await hit('visit:nest:0');await p.waitForSelector('.eggChoice');
    assert.equal(await p.locator('[data-do="egg:1"]').count(),0);
    await hit('tab:yard');await drill(2,0);
    for(let d=1;d<=8;d++){
      if(d===2){
        await buy(0);await book(2);
        const rival=await p.locator('#popup [data-do^="challenge:"]').first().getAttribute('data-do');
        await hit(rival);await hit(rival+':2');await shot('rival-preview');
        await hit('runback:'+rival.split(':')[1]+':2:2');await shot('rival-result');
        assert.equal((await state()).farmBook.pennants,1);
        await p.reload();await idle();assert.equal((await state()).farmBook.rematch,false);
        assert.equal((await state()).flock[1].pep,3);
        await buy(1);await drill(1,2);
      }
      if(d===3){
        await book(0);await hit('book:0:2');await hit('build:2:0');
        assert.equal((await state()).flock[1].build,'Natural');
        await hit('build:2:1');assert.equal((await state()).flock[1].build,'Sprinter');await shot('racing-builds');await hit('book:1');await hit('visit:nest:0');
        await hit('egg:1');await p.reload();await idle();
        assert.deepEqual((await state()).farmBook.eggPlan,{hen:1,roo:2,breed:1});
        await hit('tab:yard');
      }
      if(d===7){await buy(2);await shot('upgraded-farm')}
      await hit('choose:'+(d%2?1:2));await hit('lock');await hit('compete');
      assert.equal((await state()).phase,'results');
      if(d===3)assert.equal((await state()).flock[0].mood,'Patient');
      await hit('next');
      if([2,5,8].includes(d)){await hit('list');await hit('pass');await hit('leave')}
    }
    assert.equal((await state()).phase,'fair');
    await shot('dragon-egg');assert.equal((await state()).farmBook.egg,'Dragon');
    assert.match(await p.locator('[data-do="fairEgg"]:visible').first().innerText(),/45/);
    await hit('fairEgg');await hit('confirm');
    await p.waitForSelector('#popup .cerHatch');await hit('close');
    await p.waitForSelector('#popup[open] .cerPodium');await hit('close');await p.waitForSelector('.hatchCard');await shot('dragon-hatch');
    const first=await state();assert.equal(first.phase,'recap');assert.equal(first.flock[2].breed,'Dragon');
    assert.equal(first.coins,132);
    const chick=first.flock[2].id;assert.equal(first.farmBook.discoveries[1].bird,chick);
    await hit('season');await p.reload();await idle();
    assert.equal((await state()).season,2);assert.equal((await state()).flock[2].breed,'Dragon');
    assert.equal((await state()).farmBook.rematch,true);
    assert.deepEqual((await state()).farmBook.projects,[0,1,2]);
    await hit('choose:'+chick);await shot('dragon-yard');await hit('lock');await hit('coach');await shot('dragon-race');
    await hit('hold:0');await hit('call:1');assert.equal((await state()).phase,'results');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,w,'build switching, personality, rematch, pennant, projects, directed Dragon hatch, season two and live race');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
