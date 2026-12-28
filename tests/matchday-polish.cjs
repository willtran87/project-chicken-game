// node tests/matchday-polish.cjs <URL> [chromium|webkit|firefox] [optional screenshot folder]
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium',shots]=process.argv.slice(2);
(async()=>{
  const b=await require('playwright')[engine].launch();
  try{
    const p=await b.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});
    p.setDefaultTimeout(13000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
    const career=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    const hit=async key=>{
      key=await reach(p,key);
      const where=await p.locator('dialog[open]').count()?'dialog[open]':'#app';
      await p.locator(where+' [data-do="'+key+'"]:visible').first().click();await idle();
    };
    const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'.png'})};
    const resize=async(width,height)=>{
      await p.setViewportSize({width,height});await p.waitForTimeout(240);
    };
    const visible=async sel=>p.locator(sel).evaluate(node=>{
      const r=node.getBoundingClientRect();
      const main=node.closest('main').getBoundingClientRect();
      return r.top>=main.top&&r.bottom<=Math.min(main.bottom,innerHeight)+1&&r.left>=0&&r.right<=innerWidth;
    });
    const seed=day=>p.evaluate(day=>{
      const u=CTL.ui,s=CTL.create('The coaching tent');
      const act=(type,args)=>CTL.transact(s,{type,...args});
      for(let i=1;i<day;i++){
        act('lock',{plan:{bird:i%2?1:2,bank:[]}});act('compete',{tactic:-1});act('next');
        if(s.phase==='sell'){act('list',{list:null});act('settle',{bid:null});act('leave')}
      }
      s.revision=u.s.revision;u.s=s;u.plan={bird:1,bank:[],drill:null};u.tab='yard';u.tactic=-1;u.render();
    },day);
    await p.goto(url+'#/play');await idle();await p.evaluate(()=>document.fonts.ready);
    await seed(1);await p.waitForTimeout(250);
    const initial=await career();
    for(const id of [2,1]){
      await hit('choose:'+id);
      const v=await state();
      assert.equal(v.decision.bird,id);
      const ratings=await p.evaluate(id=>{
        const b=CTL.ui.s.birds[id],c=CTL.courses[CTL.ui.fixture().course];
        return c.heats.map((k,i)=>CTL.skill(b,k,c.ground,i,-1,-1));
      },id);
      assert.deepEqual(v.yardHeats.map(h=>h.value),ratings);
      assert.deepEqual((await p.locator('.yardHeats b').allTextContents()).map(Number),ratings);
    }
    assert.equal(await career(),initial);
    await shot('yard-small');
    assert.ok(await visible('.playNow'),'Lock in at 320 × 568');
    await hit('lock');
    const locked=await career(),base=(await state()).racePlan;
    assert.equal(base.tactic,-1);assert.deepEqual(base.coast,base.chance);
    await hit('planHeat:1');
    const plan=(await state()).racePlan;
    assert.deepEqual(plan.coast,base.coast);
    assert.equal(plan.tactic,1);
    const expected=await p.evaluate(()=>{
      const u=CTL.ui,s=u.s,m=u.fixture();
      const a=s.birds[s.lineups[0].bird],b=s.birds[s.lineups[CTL.opponent(m)].bird];
      return CTL.forecast(a,b,m.course,1);
    });
    assert.deepEqual(plan.chance,expected);
    assert.equal(await career(),locked);
    await shot('call-small');
    assert.ok(await visible('[data-do="compete"]'),'Start race at 320 × 568');
    // Whistling the same heat again takes the whistle back.
    await hit('planHeat:1');assert.equal((await state()).racePlan.tactic,-1);
    await hit('planDetails');assert.match(await p.locator('#popup').innerText(),/%/);await hit('close');
    await hit('planHeat:1');assert.deepEqual((await state()).racePlan,plan);
    for(const [w,h] of [[390,844],[1024,620],[1366,768]]){
      await resize(w,h);await shot('call-'+w);
      assert.ok(await visible('[data-do="compete"]'),'Start race at '+w);
    }
    assert.equal(await career(),locked);
    await hit('compete');
    const result=await p.evaluate(()=>{
      const s=CTL.ui.s,m=CTL.recordFor(s,s.last);
      return {won:m.heats[1]===0,pep:s.birds[1].pep};
    });
    assert.equal(result.pep,result.won?plan.pepWin:plan.pepMiss);

    await seed(1);await resize(390,844);
    await hit('olympics');await hit('wormWars');await hit('wormEnter:1');await hit('wormCall:dig');
    await hit('flight');await hit('flight:1');await shot('risk');
    assert.match(await p.locator('.olyRisk').innerText(),/Coast/);
    await hit('flightEnter:1');await hit('close');
    await hit('menu');assert.equal(await p.locator('#popup .pendingCount').innerText(),'2');await hit('close');
    assert.match(await p.locator('.playNow').innerText(),/Coast only/);
    await hit('lock');assert.equal((await state()).phase,'lineup');
    assert.equal(await p.locator('.heatCard').count(),3);
    assert.equal(await p.locator('[data-do^="planHeat:"]').count(),0);

    await seed(8);await hit('olympics');await hit('wormWars');await hit('olympics:2');await hit('wormEnter:2');await hit('wormCall:dig');
    await hit('close');await shot('resume');
    const before=await career();
    await hit('lock');await shot('last-day');
    assert.equal(await p.locator('.olyDeadline>button').count(),1);
    await hit('close');assert.equal(await career(),before);
    await hit('lock');await hit('wormWars');
    assert.equal((await state()).olympics.round,2);
    await hit('close');assert.equal(await career(),before);
    await hit('lock');await hit('lockAnyway');
    assert.equal((await state()).phase,'lineup');
    assert.equal(await p.locator('dialog[open]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'yard skills, projected Pep, forecasts, small screens, medal warning and resume');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
