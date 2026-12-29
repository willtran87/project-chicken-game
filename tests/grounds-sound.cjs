// node tests/grounds-sound.cjs <static URL or index.html file URL> [chromium|webkit]
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const p=await browser.newPage({viewport:{width:1120,height:768}});
    p.setDefaultTimeout(15000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await p.goto(url+'#/play');
    await p.waitForFunction(()=>window.CTL?.county?.describe()?.ready);
    const hit=async id=>{
      id=await reach(p,id);
      await p.locator('[data-do="'+id+'"]:visible').first().click();
      await p.waitForFunction(()=>!CTL.ui.busy);
    };
    const stats=()=>p.evaluate(()=>CTL.score.describe());
    const save=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    const before=await save();
    await p.evaluate(()=>{
      // Record the live mixer after each scheduled sound, including blocked cues.
      const play=CTL.score.venueCue;
      window.heard=[];
      CTL.score.venueCue=async(...args)=>{
        await play(...args);
        window.heard.push(CTL.score.describe().venue||null);
      };
    });
    await hit('tab:grounds');
    await p.waitForFunction(()=>{
      const s=CTL.score.describe();
      return !CTL.county.describe().travelling&&s.music?.playing&&s.music.key!=='music-yard'&&s.ambience?.playing&&s.ambience.key!=='ambience-yard';
    });
    assert.equal((await stats()).music.key,'music-grounds');
    assert.equal((await stats()).ambience.key,'ambience-grounds');
    const keys=['worms','flight','obstacles','relayRace','tug'];
    // Wait for each complete practice action. The next pitch gets a turn.
    await p.waitForFunction(()=>window.heard.length>=5,null,{timeout:55000});
    const routine=await p.evaluate(()=>window.heard.slice(0,5));
    assert.deepEqual(routine.map(r=>r.id),keys);
    assert.ok(routine.every(r=>r.practice&&r.volume>0));
    for(const id of keys){
      await hit('venue:'+id);
      await p.waitForFunction(k=>heard.at(-1)?.id===k&&!heard.at(-1).practice,id);
      const opening=await p.evaluate(()=>heard.at(-1));
      assert.ok(opening.volume>routine[0].volume);
      await hit('close');
      await p.waitForFunction(()=>!CTL.score.describe().venue);
    }
    await hit('settings');await hit('pref:ambience');await hit('close');
    assert.ok(!(await stats()).ambience);
    assert.ok((await stats()).music.playing);
    await hit('venue:pavilion');await hit('flight');
    await p.waitForFunction(()=>heard.at(-1)?.id==='flight');
    await hit('close');
    await hit('sound');await hit('close');await hit('venue:worms');
    assert.ok(!(await stats()).music&&!(await stats()).venue);
    assert.equal(await p.evaluate(()=>heard.at(-1)),null);
    await hit('close');await hit('sound');await hit('close');await hit('tab:yard');
    await p.waitForFunction(()=>CTL.score.describe().music?.key==='music-yard');
    assert.equal(await save(),before);assert.deepEqual(errors,[]);
    console.log('PASS',engine,'Grounds loops, practice timing, five venue sounds, Pavilion, mute, exit and save isolation');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
