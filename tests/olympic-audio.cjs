// node tests/olympic-audio.cjs <game URL> [chromium|webkit|firefox]
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');const rideHome=require('./lib/ride-home.cjs');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const b=await require('playwright')[engine].launch();
  try{
    const p=await b.newPage({reducedMotion:'no-preference',viewport:{width:engine==='webkit'?390:1280,height:800}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await p.addInitScript(()=>{
      // Observe real calls through the shared context. Ignore recordings,
      // mono menu cues and the background music.
      window.tracks=[];
      if(!window.AudioBufferSourceNode){
        const proto=HTMLMediaElement.prototype,{play,pause}=proto;
        proto.play=function(){
          const res=play.call(this);
          if(this.src.includes('/assets/olympics/')){
            const item=this.record={name:this.src.split('/').pop(),stopped:false};
            tracks.push(item);
            res.then(()=>{item.played=true},()=>{if(!item.stopped)item.failed=true});
          }
          return res;
        };
        proto.pause=function(){
          if(this.record)this.record.stopped=true;
          return pause.call(this);
        };
        return;
      }
      const proto=AudioBufferSourceNode.prototype;
      const {start,stop}=proto;
      proto.start=function(...args){
        start.apply(this,args);
        if(this.buffer?.sampleRate===22050&&this.buffer.numberOfChannels===2){
          const pcm=this.buffer.getChannelData(0);
          this.record={seconds:this.buffer.duration,offset:args[1],stopped:false,
            peak:pcm.reduce((n,x)=>Math.max(n,Math.abs(x)),0)};
          tracks.push(this.record);
        }
      };
      proto.stop=function(...args){
        if(this.record)this.record.stopped=true;
        return stop.apply(this,args);
      };
    });
    const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    const hit=async key=>{
      await rideHome(p);
      key=await reach(p,key);
      await p.locator('dialog[open] [data-do="'+key+'"]:visible').first().click();
      await idle();
    };
    const prefs=changes=>p.evaluate(changes=>Object.assign(CTL.ui.prefs,changes),changes);
    const audio=()=>p.evaluate(()=>tracks);
    const sheet=()=>p.evaluate(()=>CTL.ui.olympics.soundCues());
    const names=async()=>(await sheet()).map(c=>c.name);
    const playing=async()=>{
      const sources=await audio(),last=sources.at(-1);
      assert.ok(last&&!last.stopped&&last.peak>.01&&last.peak<1,JSON.stringify({last,errors}));
      assert.ok(sources.slice(0,-1).every(a=>a.stopped));
      return last;
    };
    const stopped=async()=>assert.ok((await audio()).every(a=>a.stopped));
    const seek=async percent=>p.locator('.olySeek').evaluate((r,n)=>{
      r.value=n;r.dispatchEvent(new Event('input',{bubbles:true}));
      return JSON.parse(render_game_to_text()).olympics;
    },percent);
    await p.goto(url+'#/play');await idle();
    await hit('olympics');await hit('wormWars');await hit('wormPractice:1');
    await hit('wormCall:dig');
    assert.ok((await names()).includes('scratch'));
    if(!await p.evaluate(()=>!!window.AudioBufferSourceNode)){
      const heard=async name=>p.waitForFunction(file=>tracks.some(t=>t.name===file&&t.played),name+'.mp3',{timeout:7000});
      await heard('scratch');
      await hit('olyPause');await stopped();
      const n=(await audio()).length;
      await seek(26);await hit('olySlow');assert.equal((await audio()).length,n);
      await hit('olyPause');await heard('pop');
      await hit('wormSkip');await stopped();
      await hit('flight');await hit('flightPractice:1');await hit('flightRun');await heard('knock');
      await hit('flightSkip');await hit('flightCue:crest');await heard('flap');
      await hit('obstacles');await hit('obstaclePractice:1');await hit('obstacleCall:focus');await heard('hay');
      await hit('relayRace');await hit('relayPractice');await hit('relayRaceCall:1');await hit('relaySkip');
      await hit('relaySignal');await hit('relayRaceCall:1');await heard('stick');
      await hit('tug');await hit('tugPractice');await hit('tugCall:2');await heard('strain');
      await hit('olympicBoard');await stopped();
      const count=(await audio()).length;
      await prefs({mute:true});await hit('wormWars');await hit('wormPractice:1');await hit('wormCall:dig');
      await hit('wormSkip');assert.equal((await audio()).length,count);
      assert.deepEqual((await audio()).filter(t=>t.failed),[]);
      assert.deepEqual(errors,[]);
      console.log('PASS',engine,'media fallback playback in five sports, pause, seek, speed, skip, switch and mute');
      return;
    }
    const original=await sheet(),normal=await playing();
    assert.equal(normal.seconds,2.9);
    await hit('olyPause');await stopped();
    const paused=(await audio()).length;
    await seek(77);await seek(26);await hit('olySlow');
    assert.equal((await audio()).length,paused);
    await hit('olyPause');
    const slow=await playing();
    assert.equal(slow.seconds,normal.seconds*2);
    assert.ok(Math.abs(slow.offset/slow.seconds-.26)<.001);
    await hit('olySlow');assert.equal((await playing()).seconds,normal.seconds);
    await hit('wormSkip');await stopped();
    await rideHome(p);await p.locator('.wwLog summary').click();await hit('wormReplay:0');
    assert.deepEqual(await sheet(),original);await playing();
    await hit('olympicBoard');await stopped();

    await hit('flight');await hit('flightPractice:1');await hit('flightRun');await playing();
    await hit('flightSkip');await hit('flightCue:crest');await playing();
    const flap=(await sheet()).find(c=>c.name==='flap');
    assert.ok((await seek(Math.ceil(flap.at*100)+1)).actor.wingbeat);
    await stopped();await hit('flightSkip');
    await hit('obstacles');await hit('obstaclePractice:1');
    for(const [call,material] of [['focus','flutter'],['steady','scuff'],['push','splash'],['focus','tap'],['focus','brush']]){
      await hit('obstacleCall:'+call);await playing();
      assert.ok((await names()).includes(material),material);
      await hit('obstacleSkip');await stopped();
    }
    await hit('relayRace');await hit('relayPractice');await hit('relayRaceCall:1');await hit('relaySkip');
    await hit('relaySignal');await hit('relayRaceCall:1');await playing();
    const pass=await sheet(),signal=pass.find(c=>c.name==='whistle'),catchCue=pass.findLast(c=>c.name==='stick');
    assert.ok(signal.at<catchCue.at);
    assert.ok((await seek(Math.ceil(signal.at*100)+1)).actors[0].signal);
    assert.equal((await seek(Math.ceil(catchCue.at*100))).actors[0].action,'pass');
    await hit('relaySkip');await hit('relayRaceCall:0');
    assert.ok(!(await names()).includes('whistle'));
    await hit('tug');await stopped();await hit('tugPractice');
    for(const [k,sound] of [[2,'flap'],[0,'scratch'],[1,'creak']]){
      await hit('tugCall:'+k);await playing();
      assert.ok((await names()).includes(sound));
      if(k!==1)await hit('tugSkip');
    }
    await p.keyboard.press('Escape');await p.waitForTimeout(80);await stopped();
    const count=(await audio()).length;
    await prefs({mute:true});await hit('olympics');await hit('wormWars');await hit('wormPractice:1');await hit('wormCall:dig');
    await hit('wormSkip');assert.equal((await audio()).length,count);
    await prefs({mute:false,calm:true});await hit('wormCall:bank');
    await rideHome(p);await p.locator('.wwLog summary').click();await hit('wormReplay:0');
    assert.equal((await audio()).length,count);
    assert.deepEqual(await sheet(),[]);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'five sports, cue timing, speed, mute, seek, close, switch, replay, still');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
