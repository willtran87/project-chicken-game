// node tests/league-motion.cjs [game URL] [chromium|webkit|firefox]
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
for(const f of ['engine','birds','market','planner','storage','league-motion'])require('../game/'+f+'.js');
const C=CTL,{call,travel,carryImpact}=C.leagueMotion;
function fixture(seed,signal,tactic){
  const s=C.create(seed);
  C.transact(s,{type:'lock',plan:{bird:1,bank:[]}});
  C.transact(s,{type:'compete',signal,tactic});
  return C.recordFor(s,s.last);
}
const examples=[['Hazel-31',1,0],['Hazel-34',3,0],['Hazel-50118',4,2],['Hazel-4',0,2],['Hazel-28',2,0]];
for(const args of examples){
  const m=fixture(...args),j=Number(m.a!==0);
  const orders=m.heats.map((_,k)=>[call(m,0,k),call(m,1,k)]);
  const change=carryImpact(m,orders,C.callImpact(m));
  if(change){
    const coast=fixture(args[0],0,-1);
    assert.equal(change.coast,j?100-coast.p[1]:coast.p[1]);
    assert.equal(change.flipped,!!coast.heats[1]&&!m.heats[1]);
    assert.equal(change.lost,!coast.heats[1]&&!!m.heats[1]);
  }
  assert.equal(orders[args[2]][j].name,C.signals[args[1]][0]);
}
const rival={a:5,b:0,wa:0,wb:0,course:1,rivalSignal:4,signal:3,boosts:[2,1,0]};
assert.equal(call(rival,0,0).value,6);assert.equal(call(rival,1,1).style,'steady');
assert.equal(call({...rival,signal:5,boosts:[4,0,0]},1,0).value,4);
assert.equal(call({...rival,wb:1},0,0).value,2);
assert.equal(call({...rival,rivalSignal:1},0,1).value,-1);
const paths=new Set();
for(const style of ['whistle','sprint','pace','focus','counter','parry','signature','tired','steady']){
  for(let course=0;course<C.courses.length;course++)for(let k=0;k<3;k++)for(const won of [true,false]){
    const m={course,rolls:[18,50,94],p:[65,51,15]};
    const sample=Array.from({length:301},(_,i)=>travel(m,k,0,won,i/300,0,{style}));
    assert.ok(sample.every((p,i)=>i===0?p===0:p>sample[i-1]&&(i===300||p<1)),style);
    assert.equal(sample.at(-1)===1,won);
    if(!course&&!k&&won)paths.add(sample.join());
  }
}
assert.equal(paths.size,9);
console.log('PASS all calls, rival bonus, carry odds in both lanes and monotone motion on seven courses');

const [url,engine='chromium']=process.argv.slice(2);
if(url)(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.install({time:new Date('2026-12-27T12:00:00Z')});
    await page.clock.pauseAt(new Date('2026-12-27T12:00:01Z'));
    await page.goto(url+'#/play');await page.waitForSelector('#range');
    const hit=async key=>{
      key=await reach(page,key);
      await page.locator('[data-do="'+key+'"]:visible').first().click();
      await page.waitForFunction(()=>!CTL.ui.busy);
    };
    const seek=t=>page.locator('.raceRail input').evaluate((el,t)=>{
      el.value=t;el.dispatchEvent(new Event('input'));
    },t);
    const tick=t=>page.evaluate(t=>advanceTime(t),t);
    const read=()=>page.evaluate(()=>JSON.parse(render_game_to_text()).replay);
    const save=()=>page.evaluate(()=>JSON.stringify(CTL.ui.s));
    const pixels=()=>page.locator('.trackAction').evaluate(c=>c.toDataURL());
    const headline=()=>page.locator('#comment').innerText();
    await page.evaluate(()=>{
      const original=CTL.olympicAudio.timeline;
      window.log=[];
      CTL.olympicAudio.timeline=(c,w,d)=>{
        const track=original(c,w,d);
        window.cues=c;
        return {sync(t,v){log.push([t,v]);track.sync(t,v)},stop(){log.push('stop');track.stop()}};
      };
    });
    await hit('lock');await hit('coach');await hit('hold:0');
    const held=await save();
    assert.equal((await read()).playback.duration,2600);
    await seek(99999);
    assert.equal((await read()).playback.elapsed,2599);
    assert.equal(await save(),held);
    await hit('skip');await page.waitForSelector('.gatePanel');
    assert.equal(await save(),held);
    await page.evaluate(([seed,signal,tactic])=>{
      const C=CTL,s=C.create(seed);
      C.transact(s,{type:'lock',plan:{bird:1,bank:[]}});
      C.transact(s,{type:'compete',signal,tactic});
      C.ui.s=s;C.ui.play(C.recordFor(s,s.last),true);
    },['Hazel-50118',4,2]);
    const settled=await save();
    // The race slows for a call and for a close line. The sound track runs on
    // the clock a listener hears, so both must agree at every moment.
    const heard=await page.evaluate(()=>{
      const C=CTL,m=C.recordFor(C.ui.s,C.ui.s.last),birds=[m.x,m.y].map(id=>C.ui.s.birds[id]);
      const {intro,heat,final,call,clock}=C.leagueMotion,end=intro+3*heat+final;
      const c=clock(m,[0,1,2].map(k=>birds.map((b,j)=>call(m,j,k,birds))),0,end);
      if(!(c.length>end&&c.length<=15000))throw Error('Race lasts '+c.length);
      return Array.from({length:end+1},(_,t)=>c.shown(t));
    });
    const whole=heard.at(-1),raceTime=at=>heard.findIndex(t=>t>=at*whole-.01);
    await tick(6500);
    assert.match(await headline(),/matches the rival/);
    assert.equal((await read()).score,'1 – 1');
    await hit('racePause');const frame=await pixels();
    await tick(1400);assert.equal(await pixels(),frame);
    await hit('raceSlow');await seek(9050);
    assert.match(await headline(),/turned the race/);assert.equal((await read()).score,'2 – 1');
    await seek(6500);assert.equal(await pixels(),frame);
    assert.equal((await read()).score,'1 – 1');
    assert.equal(await page.evaluate(()=>log.at(-1)),'stop');
    await hit('racePause');await tick(600);
    assert.deepEqual(await page.evaluate(()=>log.at(-1)),[heard[6800],.5]);
    await hit('speed');await tick(100);assert.equal((await read()).playback.elapsed,6900);
    await hit('speed');await tick(100);assert.equal((await read()).playback.elapsed,7100);
    await seek(7900);assert.match(await headline(),/matches the rival/);
    await seek(8130);assert.match(await headline(),/Counter turned Heat 3/);
    const sounds=await page.evaluate(()=>cues.map(c=>c.name));
    const splashes=await page.evaluate(()=>cues.filter(c=>c.name==='splash').map(c=>[c.at,Number(c.pan>0)]));
    assert.equal(splashes.length,2);
    for(const [time,lane] of splashes){
      await seek(raceTime(time));
      const pose=(await read()).playback.lanes[lane];
      assert.ok(Math.abs(pose.progress-.612)<.001&&pose.lift===0,'Splash at the landing');
    }
    await seek(8130);
    for(const name of ['whistle','twang','splash','cheer'])assert.ok(sounds.includes(name),name);
    for(const [width,height] of [[320,568],[768,350],[1366,768]]){
      await page.setViewportSize({width,height});
      assert.ok(await page.locator('.raceFilm button,.raceRail input').evaluateAll(els=>els.every(el=>{
        const r=el.getBoundingClientRect();
        return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;
      })));
    }
    await hit('skip');assert.equal(await save(),settled);
    // A forced power can already be included in the recorded +8.
    await page.evaluate(()=>{
      const C=CTL,s=C.create('Hazel-31');
      s.birds[1].breed=2;
      C.transact(s,{type:'lock',plan:{bird:1,bank:[]}});
      C.transact(s,{type:'compete',signal:5,tactic:0});
      C.ui.s=s;C.ui.play(C.recordFor(s,s.last),true);
    });
    await seek(1590);
    assert.match(await page.locator('#cue0').innerText(),/Signature \+8/);
    assert.match(await page.locator('#beat-sub').innerText(),/included/);
    await hit('skip');await hit('howItHappened');await page.waitForSelector('.raceReview');
    assert.match(await page.locator('.heatSummary').textContent(),/Signature \+8/);
    assert.match(await page.locator('.heatSummary').textContent(),/included/);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'held boundary, pause, silent seeks, sound offsets, camera, controls, score and unchanged save');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
