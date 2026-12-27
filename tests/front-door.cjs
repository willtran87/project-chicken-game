// Usage: node tests/front-door.cjs <base URL> [chromium|webkit|firefox] [width]
const assert=require('node:assert/strict');
const [url,engine='chromium',size='1366']=process.argv.slice(2);
(async()=>{
  const b=await require('playwright')[engine].launch({headless:true});
  const width=+size,viewport={width,height:width<640?844:768};
  const errors=[];
  // Sample away from the rooster and windmill. A few passing motes
  // alone shouldn't count as movement in the clouds or grass.
  async function titleMotion(page){
    return page.locator('#opening .reel').evaluate(canvas=>{
      const g=canvas.getContext('2d'),{width:w,height:h}=canvas;
      const capture=()=>new Uint32Array(g.getImageData(0,0,w,h).data.buffer);
      const before=capture();
      window.advanceTime(1800);
      const after=capture();
      function changes(top,bottom){
        let count=0;
        for(let y=Math.floor(top*h);y<bottom*h;y++)for(let x=0;x<w*.34;x++)
          if(before[y*w+x]!==after[y*w+x])count++;
        return count;
      }
      return {sky:changes(.05,.32),grass:changes(.79,.98)};
    });
  }
  async function visit(reducedMotion='no-preference',address=url){
    const p=await b.newPage({viewport,reducedMotion});
    p.setDefaultTimeout(9000);
    p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await p.goto(address);
    await p.waitForSelector('#opening .reel');
    await p.evaluate(()=>document.fonts.ready);
    return p;
  }
  try{
    const p=await visit();
    const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
    const idle=()=>p.waitForFunction(()=>!CTL.ui.busy);
    const hit=async action=>{
      await p.locator('button[data-do="'+action+'"]:visible').first().click();
      await idle();
      assert.deepEqual(errors,[]);
    };
    const advance=ms=>p.evaluate(t=>window.advanceTime(t),ms);
    const title=()=>p.waitForSelector('#opening .beginGame');
    const save=()=>p.evaluate(async()=>JSON.stringify(await CTL.storage.read(1)));
    async function layout(w,h){
      await p.setViewportSize({width:w,height:h});
      await p.waitForFunction(()=>Math.abs(document.querySelector('.reel').width/document.querySelector('.reel').height-innerWidth/innerHeight)<.01);
      const outside=await p.evaluate(()=>[...document.querySelectorAll('#opening button')].filter(el=>{
        const r=el.getBoundingClientRect(),at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!el.contains(at);
      }).map(el=>el.dataset.do));
      assert.deepEqual(outside,[],w+' by '+h+' controls');
    }
    assert.equal((await state()).screen,'intro');
    await hit('pauseFilm');
    const paused=await state();
    assert.ok(paused.paused);
    await hit('frontSound');
    await advance(14000);
    assert.equal((await state()).seconds,paused.seconds);
    await hit('pauseFilm');
    await p.evaluate(()=>{
      const views=[];
      for(const time of [3.6,5.8,8.1,10.7,12]){
        const t=CTL.opening.describe().seconds;
        advanceTime(1000*(time-t));
        views.push(CTL.opening.describe().shot);
      }
      return views;
    }).then(views=>assert.deepEqual(views,['The Golden Egg','On your marks','Crown sprint','Photo finish',null]));
    await title();
    const motion=await titleMotion(p);
    assert.ok(motion.sky>100&&motion.grass>100,JSON.stringify(motion));
    assert.equal((await state()).saved,false);
    assert.ok(await p.evaluate(async()=>!CTL.ui.s&&!(await CTL.storage.read(1))));
    for(const pair of [[320,568],[390,844],[768,1024],[568,320],[844,390],[1366,768],[viewport.width,viewport.height]])await layout(...pair);
    await hit('careers');await hit('new:2');await hit('close');
    await hit('frontSettings');await hit('frontPref:calm');await hit('close');
    await hit('watchIntro');
    await p.keyboard.press('Escape');await title();
    await hit('frontSettings');await hit('frontPref:calm');await hit('close');
    await hit('beginGame');await p.waitForSelector('.hero');
    assert.equal((await state()).phase,'yard');
    await hit('lock');
    assert.equal((await state()).phase,'lineup');
    const first=await save();
    const back=async()=>{await hit('settings');await hit('toTitle');await title()};
    await back();
    assert.ok((await state()).saved);
    assert.ok(await p.evaluate(()=>!CTL.ui.s&&CTL.county.describe()===null));
    if(await p.evaluate(()=>!!navigator.locks?.query)){
      await p.waitForFunction(async()=>!(await navigator.locks.query()).held.some(l=>l.name==='ctl:playing:1'));
    }
    await hit('watchIntro');await hit('skipFilm');
    await p.goto(url);await title();
    assert.ok((await state()).saved);
    assert.equal(await save(),first);
    await p.keyboard.press('Enter');
    await p.waitForFunction(()=>!CTL.ui.busy&&CTL.ui.s?.phase==='lineup');
    assert.equal(await save(),first);
    await back();await hit('careers');await hit('new:2');
    await p.fill('#name','Copper Creek');
    await p.fill('#seed','cold-opening');
    await p.locator('#new button').click();await idle();
    await p.waitForSelector('.hero');
    assert.equal((await state()).farm,'Copper Creek');
    await back();
    assert.match(await p.innerText('.beginGame'),/Copper Creek/);
    await hit('careers');await hit('load:1');
    assert.equal((await state()).phase,'lineup');
    assert.equal(await save(),first);
    await p.goto(url+'#/league');await p.waitForSelector('main.league');
    assert.equal((await state()).screen,'league');
    await p.close();
    const calm=await visit('reduce');
    assert.equal(await calm.evaluate(()=>CTL.opening.describe().screen),'title');
    assert.deepEqual(await titleMotion(calm),{sky:0,grass:0});
    await calm.click('[data-do="watchIntro"]');
    await calm.waitForSelector('.filmTools');
    await calm.keyboard.press('Space');
    await calm.waitForSelector('.beginGame');
    await calm.close();
    assert.deepEqual(errors,[]);
    console.log('Opening, controls, saved lineup, careers, reduced motion and deep link passed',engine,width);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
