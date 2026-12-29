// Real keyboard and touch input, plus a simulated standard gamepad on Chromium.
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');const rideHome=require('./lib/ride-home.cjs');
const [url,engine='chromium',w='1366',h='900',speed='motion']=process.argv.slice(2);
const width=+w,height=+h,touch=width<900;
(async()=>{
  const b=await require('playwright')[engine].launch();
  const p=await b.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:speed==='calm'?'reduce':'no-preference'});
  p.setDefaultTimeout(13000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
  const saved=()=>p.evaluate(async()=>Promise.all([1,2,3].map(i=>CTL.storage.read(i))));
  const action=async(s,attr='data-cv')=>{
    await rideHome(p);
      if(attr==='data-do')s=await reach(p,s);
    const el=p.locator('['+attr+'="'+s+'"]:visible').last();
    if(touch)await el.tap();else await el.click();
    await p.waitForFunction(()=>!CTL.ui.busy);assert.deepEqual(errors,[]);
  };
  const doGame=s=>action(s,'data-do');
  const advance=ms=>p.evaluate(t=>advanceTime(t),ms);
  const shot=async name=>{
    if(process.env.CTL_SHOTS)await p.screenshot({path:process.env.CTL_SHOTS+'/carnival-'+name+'-'+width+'.png'});
    const over=await p.evaluate(()=>{
      const d=document.getElementById('carnival');
      const out=[d,...d.querySelectorAll('.cvBody,.cvChoice,.cvGrid,.cvScene,.cvPad,.cvRow,.cvMap,.cvTop,.cvRoster,.cvCandidate,.cvRatings,.cvSkills,.cvMode')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.clientWidth,e.scrollWidth]);
      const pads=d.querySelector('.cvPads:not([hidden]),.cvWatch:not([hidden])');
      if(pads&&pads.getBoundingClientRect().bottom>innerHeight+1)out.push('controls off screen');
      return out;
    });
    assert.deepEqual(over,[],name+' '+JSON.stringify(over));
    assert.deepEqual(errors,[]);
  };
  try{
    await p.goto(url+'#/title');await p.waitForSelector('.beginGame');
    const empty=await saved();
    await doGame('quick');await doGame('carnival');
    assert.equal((await state()).humans,1);await shot('lobby');
    await action('humans:4');await action('pick:2');await shot('pick');await action('bird:-5');
    await p.locator('[data-seat="0"]').fill('Puddle');
    await p.locator('[data-seat="1"]').fill('Rusty');
    await action('length:5');await shot('players');await action('start');await action('boost:0');
    await shot('trail');
    const initial=await state();
    assert.equal(initial.players[0].boost,true);assert.equal(initial.players[0].name,'Puddle');
    assert.equal(new Set(initial.order).size,5);
    for(let round=0;round<5;round++){
      const key=initial.order[round];
      await action('ready');
      await advance(3100);
      assert.equal((await state()).stage,'play');
      await p.keyboard.down('a');await p.keyboard.down('f');
      assert.deepEqual((await state()).players.map(x=>x.held),[true,true,false,false]);
      if(!round){
        await p.keyboard.press('Escape');
        const pause=await state();assert.ok(pause.paused);assert.ok(pause.players.every(p=>!p.held));
        await advance(5400);assert.equal((await state()).tick,pause.tick);
        await p.keyboard.up('f');await p.keyboard.up('a');
        await action('leave');await action('stay');await action('resume');
        if(engine==='chromium'&&touch){
          const client=await p.context().newCDPSession(p);
          const touchPoints=await p.locator('[data-pad]').evaluateAll(els=>els.map((el,id)=>{
            const r=el.getBoundingClientRect();return {id,x:r.x+r.width/2,y:r.y+r.height/2};
          }));
          await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
          assert.ok((await state()).players.every(p=>p.held));
          await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
          assert.ok((await state()).players.every(p=>!p.held));
          await client.detach();
        }
      }
      await p.keyboard.up('a');await p.keyboard.up('f');
      if(touch)await p.locator('[data-pad="3"]').tap();
      else await p.keyboard.press('l');
      await advance(250);
      await shot(key);
      // Exercise all four lanes on multiple cues using the public controls.
      for(const code of ['a','f','j','l']){await p.keyboard.press(code);await advance(530)}
      await advance(14000);await advance(2400);
      const after=await state();
      assert.equal(after.history.length,round+1);assert.equal(after.players[0].feathers,after.history.filter(h=>h.rows[0].pickup).length);
      assert.ok(after.players.every(p=>p.total>0));
      if(round===4)break;
      await action('next');
    }
    assert.equal((await state()).stage,'final');
    await shot('winner');await action('again');
    assert.equal((await state()).history.length,0);
    await action('leave');await action('humans:2');await action('level:2');await action('single');await shot('arcade');
    await action('free:tug');await action('ready');await advance(3000);
    await p.keyboard.down('a');await p.keyboard.down('l');await advance(500);
    const pair=await state();
    assert.ok(pair.players[0].score&&pair.players[1].score);
    assert.notEqual(pair.players[0].team,pair.players[1].team);
    await p.keyboard.up('a');await p.keyboard.up('l');await advance(13000);await shot('duo');
    await action('setup');await action('tour');await action('humans:4');await action('everyone');
    await shot('watch-lobby');
    await action('start');await action('ready');
    await action('speed');assert.equal((await state()).rate,2);
    for(let i=0;i<5;i++){
      await advance(4200);
      const watching=await state();
      assert.equal(watching.stage,'play');assert.equal(watching.round,i+1);
      assert.ok(watching.players.every(x=>x.auto));
      assert.equal(await p.locator('[data-pad]:visible').count(),0);
      await shot('watch-'+watching.event);
      await advance(13500);
      const finished=await state();
      assert.ok(finished.history[i].rows.every(r=>r.auto&&r.detail&&r.score>0));
      if(i===4)break;
      assert.equal(finished.stage,'result');assert.ok(finished.autoNext);
      if(!i)await shot('autoplay');
      await advance(7100);assert.equal((await state()).stage,'count');
    }
    assert.equal((await state()).stage,'final');await shot('watched');
    await action('again');await action('ready');await action('skip');
    assert.equal((await state()).stage,'result');await action('hold');await advance(15000);
    assert.equal((await state()).stage,'result');
    await action('next');await action('auto:3');await action('ready');await advance(3200);
    assert.equal(await p.locator('[data-pad]:visible').count(),1);
    assert.equal((await state()).rate,1);await advance(14000);
    assert.equal((await state()).autoNext,false);
    await action('leave');await action('setup');await action('single');
    await action('humans:2');await action('everyone');
    await action('auto:1');await action('free:tug');await action('ready');await advance(3550);
    assert.deepEqual((await state()).players.map(x=>x.auto),[false,true,true,true]);
    await p.keyboard.down('a');await action('live:1');
    assert.equal((await state()).players[0].held,true);
    await p.keyboard.down('l');await advance(100);assert.equal((await state()).players[1].held,true);
    await action('live:1');await p.keyboard.up('l');
    assert.equal((await state()).players[0].held,true);
    await shot('mixed');await p.keyboard.up('a');await action('live:0');
    // On a slow computer the round can end by itself before a click lands on Finish round.
    await p.evaluate(()=>document.querySelector('[data-cv=skip]')?.click());
    await p.waitForFunction(()=>JSON.parse(render_game_to_text()).stage==='final');
    await action('setup');await action('everyone');await action('back');await doGame('toTitle');
    assert.deepEqual(await saved(),empty);
    await doGame('beginGame');await p.waitForSelector('.walker');
    const career=await saved();
    await doGame('olympics');await doGame('carnival');
    const home=await p.evaluate(()=>CTL.ui.me().roster.map(id=>{
      const b=CTL.ui.s.birds[id];
      return {id,skills:b.base.map((v,i)=>v+b.drill[i]+Number(b.knack===i))};
    }));
    assert.equal((await state()).seats[0].id,home[0].id);
    await action('pick:0');await shot('flock');await action('bird:'+home[1].id);
    assert.deepEqual((await state()).seats[0].skills,home[1].skills);
    await action('humans:1');await action('free:flight');await action('ready');await advance(3200);
    assert.deepEqual((await state()).players[0].skills,home[1].skills);
    await p.keyboard.down('Space');assert.ok((await state()).players[0].held);await p.keyboard.up('Space');
    if(engine==='chromium'){
      await p.evaluate(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[{buttons:[{pressed:true}]}],configurable:true}));
      await advance(70);assert.ok((await state()).players[0].held);
      await p.evaluate(()=>{delete navigator.getGamepads});await advance(70);assert.equal((await state()).players[0].held,false);
    }
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
    assert.ok((await state()).paused);await action('resume');await advance(14000);
    await action('setup');await action('back');
    assert.equal((await state()).olympics.mode,'board');await doGame('close');
    assert.deepEqual(await saved(),career);assert.deepEqual(errors,[]);
    console.log('PASS five live and five watched events, autoplay, handoff, skip, flock ratings and save isolation',engine,width,height,speed);
  }catch(e){
    const s=await state().catch(()=>null);
    console.error(s?.stage,s?.event,s?.text?.slice(0,550));
    if(process.env.CTL_SHOTS)await p.screenshot({path:process.env.CTL_SHOTS+'/carnival-error-'+width+'.png'});
    throw e;
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
