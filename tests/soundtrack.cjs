// node tests/soundtrack.cjs <base URL> [chromium|firefox|webkit]
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
    const errors=[];
    p.on('pageerror',err=>errors.push(err.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    p.setDefaultTimeout(8500);
    const hit=async k=>{
      k=await reach(p,k);
      await p.locator('[data-do="'+k+'"]:visible').first().click();
      await p.waitForFunction(()=>!CTL.ui.busy);
    };
    const read=()=>p.evaluate(()=>CTL.score.describe());
    const seen=new Map();
    async function hear(scene){
      try{
        await p.waitForFunction(id=>{
          const s=CTL.score.describe();
          return s.scene===id&&['music','ambience'].every(k=>s[k]?.playing&&s[k].volume>0&&s[k].seconds>.05&&s[k].key===k+'-'+id);
        },scene);
      }catch(e){console.error('Expected',scene,await read());throw e}
      const s=await read();
      seen.set(scene,s.title);assert.deepEqual(errors,[]);
      return s;
    }
    const quiet=async()=>{const s=await read();assert.ok(!s.music&&!s.ambience)};
    await p.goto(url);
    await p.waitForSelector('.filmTools');await quiet();
    await hit('skipFilm');await hear('title');
    await hit('watchIntro');await quiet();
    await hit('skipFilm');await hear('title');
    await hit('frontSettings');
    await hit('frontPref:music');assert.equal((await read()).music,null);assert.ok((await read()).ambience.playing);
    await hit('frontPref:music');await hear('title');
    await hit('frontPref:ambience');assert.equal((await read()).ambience,null);assert.ok((await read()).music.playing);
    await hit('frontPref:ambience');await hear('title');
    await p.locator('[data-volume="musicVolume"]').evaluate(el=>{
      el.value='21';for(const t of ['input','change'])el.dispatchEvent(new Event(t,{bubbles:true}));
    });
    assert.equal((await read()).music.volume,.21);
    await hit('close');await hit('frontSound');await quiet();
    await hit('frontSound');await hear('title');await hit('beginGame');await hear('yard');
    const save=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    const start=await save();
    const setHidden=hidden=>p.evaluate(hidden=>{
      if(hidden)Object.defineProperty(document,'hidden',{configurable:true,value:true});
      else delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    },hidden);
    const beforeHide=(await read()).music.seconds;
    await setHidden(true);await quiet();
    await setHidden(false);
    assert.ok((await hear('yard')).music.seconds>=beforeHide);
    await hit('daily');await hit('cup:run');await hear('race');
    await hit('cup:skip');await hear('yard');await hit('close');
    for(const key of ['market','nest','club','league','grounds','match','yard']){
      await hit('tab:'+key);await hear(key);
    }
    assert.equal(seen.size,9);assert.equal(new Set(seen.values()).size,9);
    await p.waitForFunction(()=>!CTL.county.describe().travelling);
    // Pan to the racetrack using the actual keyboard controls, leaving the
    // yard decision and the career untouched. Home restores the farm theme.
    await p.evaluate(()=>{
      const {center,zoom,towns}=CTL.county.describe(),target=towns.match;
      const move=(key,n)=>{for(let i=0;i<Math.round(n);i++)document.body.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))};
      move('ArrowRight',(target.x-center[0])*zoom/65);
      move(center[1]>target.y?'ArrowUp':'ArrowDown',Math.abs(target.y-center[1])*zoom/65);
    });
    await hear('match');
    assert.equal(await p.evaluate(()=>CTL.ui.tab),'yard');
    await p.keyboard.press('Home');await hear('yard');
    assert.equal(await save(),start);
    await p.reload();await p.waitForSelector('.hero');await hit('choose:1');
    assert.equal((await hear('yard')).music.volume,.21);
    await hit('lock');await hear('match');
    await hit('coach');await hit('hold:0');await hear('race');await hit('skip');
    const at=(await hear('race')).music.seconds;
    await hit('call:1');await hear('race');assert.ok((await read()).music.seconds>=at);
    await hit('skip');await hear('match');
    await hit('howItHappened');await hit('settings');await hit('toTitle');await hear('title');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'nine themes and beds, controls, Daily Cup, camera transitions, saves, held heat and title');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
