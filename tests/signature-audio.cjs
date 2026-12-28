// node tests/signature-audio.cjs <static URL> [chromium|webkit|firefox]
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium']=process.argv.slice(2);
globalThis.CTL={};
require('../game/signature-audio.js');
const {samples,rate}=CTL.signatureAudio;
const rms=clip=>Math.sqrt(clip.reduce((s,v)=>s+v*v,0)/clip.length);
const fingerprints=new Set();
assert.equal(samples(0),null);
for(let i=1;i<=15;i++){
  const full=samples(i),step=samples(i,true);
  assert.ok(step.length<full.length&&full.length<rate);
  assert.ok(rms(step)>.007&&rms(step)<rms(full)*.42);
  for(const clip of [full,step]){
    assert.ok(clip.every(v=>Number.isFinite(v)&&Math.abs(v)<.37));
    fingerprints.add(Buffer.from(clip.buffer).toString('base64'));
  }
}
assert.equal(fingerprints.size,30);
console.log('PASS 30 distinct, non-silent effects with quieter, shorter footsteps');
(async()=>{
  const browser=await require('playwright')[engine].launch(),errors=[];
  try{
    const p=await browser.newPage({viewport:{width:1280,height:850},reducedMotion:'no-preference'});
    p.on('pageerror',err=>errors.push(err.message));
    p.setDefaultTimeout(12000);
    const idle=()=>p.waitForFunction(()=>!!CTL.ui.s&&!CTL.ui.busy);
    const hit=async key=>{key=await reach(p,key);await p.locator('[data-do="'+key+'"]:visible').first().click();await idle()};
    const take=()=>p.evaluate(()=>cueLog.splice(0));
    const save=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    const jump=t=>p.evaluate(ms=>advanceTime(ms),t);
    await p.goto(url+'#/play');await idle();
    await hit('settings');await hit('new:2');await p.fill('#seed','Plume13');
    await p.locator('#new button').click();await p.waitForFunction(()=>CTL.ui.slot===2&&!CTL.ui.busy);
    // Observe real Web Audio sources without intercepting playback. Match
    // the rendered waveform itself, not a caller's request to play a cue.
    const mediaOnly=await p.evaluate(()=>{
      const A=CTL.signatureAudio,table=[],links=new WeakMap();
      window.cueLog=[];
      if(!CTL.soundscape.context()){
        window.heard=[];
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(...args){
          const part=this.src.match(/\/(power|footstep)-(\d+)\.mp3$/);
          if(!part)return play.apply(this,args);
          const id=Number(part[2])*(part[1]==='power'?1:-1);
          cueLog.push({id,level:this.volume,speed:this.playbackRate,at:performance.now()});
          return play.apply(this,args).then(()=>heard.push(id));
        };
        return true;
      }
      for(let i=1;i<CTL.breeds.length;i++)for(const walk of [false,true]){
        table.push({id:walk?-i:i,clip:A.samples(i,walk)});
      }
      const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
      AudioNode.prototype.connect=function(node,...rest){
        links.set(this,node);return connect.call(this,node,...rest);
      };
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.buffer?.sampleRate===A.rate){
          const pcm=this.buffer.getChannelData(0);
          const entry=table.find(({clip})=>clip.length===pcm.length&&clip.every((v,j)=>v===pcm[j]));
          if(entry){
            const g=links.get(this),pan=links.get(g)?.pan?.value||0;
            cueLog.push({id:entry.id,pan,level:g.gain.value,at:args[0],speed:this.playbackRate.value});
          }
        }
        return start.apply(this,args);
      };
    });
    const before=await save();
    await hit('book:0');await hit('book:1');await hit('effects:1');
    assert.deepEqual(await take(),[]);
    const listen=()=>p.locator('.previewSound').click();
    await listen();assert.deepEqual((await take()).map(e=>e.id),[1]);
    if(mediaOnly)await p.waitForFunction(()=>heard.includes(1));
    await p.getByRole('button',{name:'Farm walk',exact:true}).click();
    await listen();assert.deepEqual((await take()).map(e=>e.id),[-1]);
    if(mediaOnly)await p.waitForFunction(()=>heard.includes(-1));
    await p.evaluate(()=>{
      const C=CTL;
      for(let i=2;i<C.breeds.length;i++){
        C.signatureAudio.preview(i,false);C.signatureAudio.preview(i,true);
      }
    });
    assert.deepEqual((await take()).map(e=>e.id),Array.from({length:14},(_,j)=>[j+2,-j-2]).flat());
    await hit('close');
    assert.equal(await save(),before);
    await p.evaluate(()=>{
      const C=CTL,s=C.ui.s,other=C.opponent(C.matchOf(s.fixtures));
      s.birds[1].breed=1;
      for(const id of s.owners[other].roster)Object.assign(s.birds[id],{breed:4,plume:1,pep:4});
      C.ui.render();
    });
    await p.waitForFunction(()=>(!CTL.soundscape.context()||CTL.soundscape.context().state==='running')&&!CTL.county.describe().travelling);
    const withDragon=await save();
    await jump(5800);
    const farm=await take();
    assert.deepEqual(farm.map(e=>e.id),[-1]);
    if(!mediaOnly)assert.ok(farm[0].pan<0);
    assert.ok(farm[0].level>0);
    assert.equal(await save(),withDragon);
    await p.evaluate(()=>{
      const C=CTL,A=C.signatureAudio,p=C.ui.prefs,actor={id:1,x:212,y:210};
      const tryWalk=()=>A.step({...actor},1,1);
      p.mute=true;C.score.sync();A.preview(8,true);A.race([2,4],1);tryWalk();
      p.mute=false;p.birds=0;C.score.sync();A.race([6,7],1);tryWalk();
      p.birds=85;p.ambience=false;C.score.sync();tryWalk();
      p.ambience=true;C.score.sync();
      if(C.county.yardPan(-8000,0)!==null)throw Error('Offscreen contact audible');
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));A.preview(3,false);tryWalk();
      delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
    });
    assert.deepEqual(await take(),[]);
    await p.clock.install({time:new Date('2026-12-27T12:00:00Z')});
    await p.clock.pauseAt(new Date('2026-12-27T12:00:01Z'));
    await hit('choose:1');await hit('lock');await hit('coach');await take();
    await hit('hold:0');await jump(200);assert.deepEqual(await take(),[]);
    await jump(650);await jump(70);
    if(mediaOnly)await p.clock.runFor(75);
    const dual=await take();
    assert.deepEqual(dual.map(e=>e.id),[1,4]);
    if(!mediaOnly)assert.ok(dual[0].pan<0&&dual[1].pan>0);
    assert.ok(dual[1].at>dual[0].at);
    await hit('skip');await hit('call:1');await jump(900);
    assert.deepEqual((await take()).map(e=>e.id),[4]);
    // Only Storm got the bonus above. Both runners still leave a quiet
    // footfall on the way back from the obstacle, once per lane.
    await jump(640);await jump(35);
    assert.deepEqual((await take()).map(e=>e.id),[-1,-4]);
    await hit('skip');await hit('howItHappened');
    const id=await p.evaluate(()=>CTL.ui.s.last),after=await save();
    await hit('watch:'+id);await hit('speed');await jump(905);await jump(30);
    if(mediaOnly)await p.clock.runFor(75);
    const replay=await take();
    assert.deepEqual(replay.map(e=>e.id),[1,4]);
    assert.ok(replay.every(e=>e.speed>1));
    await hit('skip');assert.equal(await save(),after);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'previews, walking, cooldown, mute, hidden, birds, dual lanes, coaching, replay speed, saves');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
