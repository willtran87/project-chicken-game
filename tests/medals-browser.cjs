// Run real career entries in isolated browser profiles, including save and resume.
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');const rideHome=require('./lib/ride-home.cjs');
const [url,engine='chromium',w='1366',h='900',speed='motion']=process.argv.slice(2);
const width=+w,height=+h,touch=width<900;
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:speed==='calm'?'reduce':'no-preference'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  p.setDefaultTimeout(16000);
  const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
  const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
  const saved=()=>p.evaluate(()=>CTL.storage.read(1));
  const shot=async tag=>{
    if(process.env.CTL_SHOTS){
      await p.waitForTimeout(220);
      await p.screenshot({path:process.env.CTL_SHOTS+'/medal-'+tag+'-'+width+'.png'});
    }
    const issues=await p.evaluate(()=>{
      const d=document.querySelector('#carnival[open]')||document.querySelector('#popup[open]');
      return [d,...d.querySelectorAll('.olyEarnings,.olyPrizes,.olyLive,.olyCard,.olyPitch,.olyRanking,.olyChoices,.olyRibbon,.olyTraining,.olyAthlete,.olyFinish,.olyGain,.cvBody,.cvScene,.cvReadout')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.id);
    });
    assert.deepEqual(issues,[],tag+' '+JSON.stringify(issues));assert.deepEqual(errors,[]);
  };
  const act=async(k,cv=false)=>{
    await rideHome(p);
      if(!cv)k=await reach(p,k);
    const b=p.locator('['+(cv?'data-cv':'data-do')+'="'+k+'"]:visible').first();
    if(touch)await b.tap();else await b.click();
    await idle();assert.deepEqual(errors,[]);
  };
  const live=k=>act(k,true);
  const advance=ms=>p.evaluate(t=>advanceTime(t),ms);
  const finished=async()=>{
    await p.waitForSelector('#carnival',{state:'hidden'});await idle();
    const x=await state();assert.equal(x.olympics?.mode,'results');return x;
  };
  try{
    await p.goto(url+'#/play');await idle();await p.waitForSelector('.walker');
    const initial=await state();
    let coins=initial.coins,prestige=initial.prestige,xp=0;
    await act('olympics');await shot('board');
    const boardStart=(await state()).olympics;
    assert.deepEqual(boardStart.rows.map(x=>x.title),['Worm Rush','Cloud Cruise','Hay Hop','Baton Blitz','Rope Riot']);
    assert.deepEqual(boardStart.earned,{coins:0,prestige:0,xp:0});
    assert.match(await p.locator('.olyEarnings').innerText(),/Play or watch/);
    for(const [a,key,ids,mode] of [
      ['wormWars','worms','1','Play'],['flight','flight','2','Watch'],['obstacles','obstacles','1','Watch'],
      ['relayRace','relayRace',null,'Play'],['tug','tug',null,'Duo']
    ]){
      await act(a);
      if(key==='flight'||key==='obstacles')await act(a+':'+ids);
      const selector='medal'+mode+':'+key+':';
      const start=await p.locator('[data-do^="'+selector+'"]').getAttribute('data-do');
      if(ids)assert.equal(start,selector+ids);
      assert.equal(await p.locator('.olyPep .spend').count(),ids?1:2);
      await p.locator('.olyLive').scrollIntoViewIfNeeded();
      if(key==='worms'||key==='tug')await shot('enter-'+key);
      const before=await saved(),summary=p.locator('.olyPrizes summary');
      await summary.click();
      assert.deepEqual(await p.locator('.olyPrizes .olyRanking span').allTextContents(),[
        '24 coins · 5 prestige · 4 XP','14 coins · 3 prestige · 3 XP',
        '8 coins · 1 prestige · 2 XP','0 coins · 0 prestige · 1 XP'
      ]);
      if(key==='tug'||key==='worms'){
        const mabel=(await state()).flock.find(b=>b.id===1);
        assert.ok((await p.locator('.olyPrizes strong').textContent()).includes(mabel.name+' '+(mabel.podium?.xp[1]||0)+'/6 XP'));
        await p.locator('.olyPrizes').scrollIntoViewIfNeeded();await shot('prizes-'+key);
      }
      await summary.click();assert.deepEqual(await saved(),before);
      await act(start);
      const entry=await saved();
      assert.ok((await state()).official);
      assert.equal(await p.locator('.cvPilot').textContent(),mode==='Watch'?'Watch':'Play');
      if(key==='worms')await shot('count');
      if(key==='worms'){
        await advance(3100);await p.keyboard.press('Escape');
        assert.ok((await state()).paused);await live('leave');await live('setup');
        assert.equal((await state()).olympics.mode,'entered');await shot('resume');
        await p.reload();await idle();await act('olympics');await act(start);
        assert.deepEqual(await saved(),entry);
      }
      await advance(3300);
      if(key==='flight'){
        assert.match(await p.locator('.cvReadout b').first().innerText(),/^(1st|2nd|3rd|4th)/);
        await shot('watching');
      }
      if(mode==='Play'){
        // The switch is recorded at the same tick as the preceding input.
        await p.keyboard.press('Space');await advance(1100);await live('live:0');
        assert.ok((await state()).players[0].auto);
      }
      if(mode==='Duo'){
        assert.equal(await p.locator('.cvGrip').count(),4);
        await p.keyboard.down('a');await p.keyboard.down('l');await advance(500);
        assert.deepEqual((await state()).players.slice(0,2).map(x=>x.held),[true,true]);
        await shot('team');await p.keyboard.press('Escape');await p.keyboard.up('a');await p.keyboard.up('l');
        await live('resume');await advance(14000);
        await p.waitForSelector('#carnival',{state:'hidden'});await idle();
        assert.equal((await state()).olympics.heats.length,1);
        const semi=await saved();
        await p.reload();await idle();await act('olympics');
        assert.equal((await state()).olympics.heats.length,1);
        await act(start.replace('Duo','Watch'));assert.deepEqual(await saved(),semi);
      }
      await live('skip');
      const end=await finished(),r=end.olympics;
      assert.equal(r.key,key);assert.ok(r.live&&r.result.place>0&&r.result.place<=4);
      assert.equal(r.heats.length,key==='tug'?2:1);
      coins+=[24,14,8,0][r.result.place-1];prestige+=[5,3,1,0][r.result.place-1];
      assert.equal(end.coins,coins);assert.equal(end.prestige,prestige);assert.equal(end.day,initial.day);
      assert.equal(await p.locator('.olyCard .olyRibbon canvas').getAttribute('width'),'480');
      assert.equal(await p.locator('.olyCard .olyRanking svg.crest').count(),key==='tug'?2:4);
      assert.equal(await p.locator('.olyGain i').count(),r.earned.length*6);
      assert.equal(await p.locator('.olyGain i.gained').count(),r.earned.reduce((n,x)=>n+Math.min(6,x.after)-Math.min(6,x.before),0));
      if(speed==='calm')assert.equal(await p.locator('.olyCard.celebrate').count(),0);
      for(const x of r.earned){
        const bird=end.flock.find(b=>b.id===x.id);
        assert.equal(bird.podium.xp[r.prize.skill],x.after);assert.equal(x.after-x.before,5-r.result.place);
        xp+=x.after-x.before;
      }
      assert.equal((await rideHome(p)).place,r.result.place);
      await shot('result-'+key);
      const paid=await saved();
      if(key==='worms'){
        const next=p.locator('.olyNext');
        assert.equal(await next.getAttribute('data-do'),'flight');
        await next.focus();await p.keyboard.press('Enter');await idle();
        assert.equal((await state()).olympics.mode,'selection');
        assert.deepEqual(await saved(),paid);
        await act('close');await act('olympics');
      }
      else await act('olympicBoard');
      const totals={coins:coins-initial.coins,prestige:prestige-initial.prestige,xp};
      assert.deepEqual((await state()).olympics.earned,totals);
      assert.ok((await p.locator('.olyEarnings').textContent()).includes(totals.coins+' coins · '+totals.prestige+' prestige · '+xp+' flock XP'));
      await act(a);
      assert.equal(await p.locator('.olyCard.celebrate').count(),0);
      if(key==='tug')assert.equal(await p.locator('.olyNext').count(),0);
      assert.deepEqual((await state()).olympics,r);assert.deepEqual(await saved(),paid);
      await act('olympicBoard');
    }
    const board=(await state()).olympics;
    assert.equal(board.completed,5);assert.deepEqual((await state()).flock.map(x=>x.pep),[0,1]);
    await shot('complete');await act('close');await act('bird:1');await shot('profile');
    assert.ok(await p.locator('.olyTraining').count());await act('close');
    await p.reload();await idle();await act('olympics');assert.deepEqual((await state()).olympics,board);
    assert.equal((await state()).coins,coins);assert.deepEqual(errors,[]);
    console.log('PASS 5 career minigames, resume, watch, takeover, paired tug, rewards, profile and reload',engine,width,coins,prestige,board.medals);
  }catch(e){
    const x=await state().catch(()=>({}));
    console.error(x.event,x.stage,x.olympics?.mode,x.text?.slice(0,220),errors);
    if(process.env.CTL_SHOTS)await p.screenshot({path:process.env.CTL_SHOTS+'/medal-error-'+width+'.png'});
    throw e;
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
