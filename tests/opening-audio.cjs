// node tests/opening-audio.cjs <base URL> [chromium|firefox|webkit] [width]
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium',size='390']=process.argv.slice(2);
(async()=>{
  const b=await require('playwright')[engine].launch({headless:true});
  try{
    const p=await b.newPage({viewport:{width:+size,height:740},reducedMotion:'no-preference'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    p.setDefaultTimeout(6500);
    const hit=async key=>{
      key=await reach(p,key);
      await p.locator('button:visible[data-do="'+key+'"]').first().click();
      await p.waitForFunction(()=>!CTL.ui.busy);
    };
    const read=()=>p.evaluate(()=>{
      const m=document.getElementById('openingTrack'),s=CTL.opening.describe();
      return {audio:s.audio,screen:s.screen,seconds:s.seconds,time:m.currentTime,duration:m.duration,paused:m.paused,volume:m.volume};
    });
    const inSync=async()=>{
      await p.waitForFunction(()=>{
        const a=document.getElementById('openingTrack'),s=CTL.opening.describe();
        return !a.paused&&a.readyState>=2&&!a.seeking&&a.currentTime>.25&&Math.abs(a.currentTime-s.seconds)<.2;
      });
      const s=await read();
      assert.equal(s.audio,'playing');
      assert.ok(Math.abs(s.duration-54.6)<.08);
    };
    await p.goto(url);
    await p.waitForSelector('.filmTools');
    await p.waitForFunction(()=>CTL.opening.describe().audio==='needs tap'||document.getElementById('openingTrack').currentTime>.1);
    const blocked=(await read()).audio==='needs tap';
    if(blocked){
      assert.equal((await p.innerText('.filmEnable')).trim(),'Play with sound');
      await p.waitForTimeout(600);
      await hit('frontSound');
      assert.ok((await read()).seconds<.6);
    }
    await inSync();
    await hit('pauseFilm');
    const held=await read();
    assert.ok(held.paused);
    await p.waitForTimeout(250);
    assert.equal((await read()).seconds,held.seconds);
    assert.ok(Math.abs((await read()).time-held.time)<.06);
    await hit('pauseFilm');await inSync();
    await hit('frontSound');
    assert.equal((await read()).audio,'muted');
    await p.waitForTimeout(500);
    await hit('frontSound');await inSync();
    assert.ok((await read()).time>held.time+.35);
    await hit('skipFilm');
    assert.ok((await read()).paused);
    await hit('frontSettings');
    await p.locator('[data-volume="introVolume"]').evaluate(el=>{
      el.value='43';el.dispatchEvent(new Event('change',{bubbles:true}));
    });
    await hit('close');await hit('watchIntro');await inSync();
    assert.ok((await read()).time<1.8);
    assert.ok(Math.abs((await read()).volume-.43)<.01);
    await p.evaluate(()=>window.advanceTime(46000));
    await inSync();
    assert.ok((await read()).time>=46.2);
    // The last chord rings on under the title until it is muted.
    await p.waitForSelector('.beginGame');
    const tail=await read();
    assert.ok(!tail.paused&&tail.time>51.3,JSON.stringify(tail));
    await hit('frontSound');
    assert.ok((await read()).paused);
    await hit('watchIntro');await p.waitForTimeout(300);
    const muted=await read();
    assert.equal(muted.audio,'muted');assert.ok(muted.paused);
    await hit('skipFilm');await hit('beginGame');await p.waitForSelector('.hero');
    assert.ok(await p.evaluate(()=>document.getElementById('openingTrack').paused));
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,size,blocked?'sound prompt':'autoplay','sync, pause, mute, skip, replay, volume, finish and yard');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
