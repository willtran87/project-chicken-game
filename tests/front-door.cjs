// Usage: node tests/front-door.cjs <base URL> [chromium|webkit|firefox] [width]
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium',size='1366']=process.argv.slice(2);
(async()=>{
  const b=await require('playwright')[engine].launch({headless:true});
  const width=+size,viewport={width,height:width<640?844:768};
  const errors=[];
  // Dust drifts through the beams across the doors. Below, everyone fidgets.
  async function titleMotion(page){
    await page.waitForSelector('#opening.lit');
    return page.locator('#opening .reel').evaluate(canvas=>{
      const g=canvas.getContext('2d'),{width:w,height:h}=canvas;
      const capture=()=>new Uint32Array(g.getImageData(0,0,w,h).data.buffer);
      const before=capture();
      window.advanceTime(1800);
      const after=capture();
      function changes(left,right,top,bottom){
        let count=0;
        for(let y=Math.floor(top*h);y<bottom*h;y++)for(let x=Math.floor(left*w);x<Math.floor(right*w);x++)
          if(before[y*w+x]!==after[y*w+x])count++;
        return count;
      }
      return {air:changes(0,1,.1,.5),birds:changes(0,1,.62,.82)};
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
      action=await reach(p,action);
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
      await p.waitForFunction(()=>document.getElementById('opening').getAnimations({subtree:true}).every(a=>a.playState==='finished'));
      const outside=await p.evaluate(()=>[...document.querySelectorAll('#opening button')].filter(el=>{
        const r=el.getBoundingClientRect(),at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!el.contains(at);
      }).map(el=>el.dataset.do));
      assert.deepEqual(outside,[],w+' by '+h+' controls');
      // The menu is written on the rail, clear of the barn and the birds.
      assert.ok(await p.evaluate(()=>{
        const style=getComputedStyle(document.getElementById('opening')),rail=parseFloat(style.getPropertyValue('--px'))*style.getPropertyValue('--rail');
        return rail>innerHeight*.55&&[...document.querySelectorAll('.frontMenu button')].every(el=>el.getBoundingClientRect().top>=rail-1);
      }),w+' by '+h+' menu on the rail');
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
      for(const time of [3.6,5.6,7.2,9.4,12.8,16,19,21,23,26.5,28.6,30.5,32.8,33.7,35.4,37.7,38.7,40.4,42.3,43.5,45,46,49.6,52]){
        const t=CTL.opening.describe().seconds;
        advanceTime(1000*(time-t));
        views.push(CTL.opening.describe().shot);
      }
      return views;
    }).then(views=>assert.deepEqual(views,['First light','Rain or shine','The fence run','Fire practice','The road in','The Golden Egg','The tunnel','Three abreast',
      'The rivals','On your marks','Breakaway','Shoulder to shoulder','The water jump','The bend','Down','One small voice','One claw',
      'The chase','The wall of fire','Crown sprint','The lunge','Photo finish','Morning',null]));
    await title();
    // A full viewing earns the title reveal. A skip cuts straight to the menu.
    const revealed=()=>p.evaluate(()=>!!document.querySelector('#opening.reveal .frontMenu'));
    assert.ok(await revealed());
    const motion=await titleMotion(p);
    assert.ok(motion.air>40&&motion.birds>400,JSON.stringify(motion));
    assert.equal((await state()).saved,false);
    assert.ok(await p.evaluate(async()=>!CTL.ui.s&&!(await CTL.storage.read(1))));
    for(const pair of [[320,568],[390,844],[768,1024],[568,320],[844,390],[1366,768],[viewport.width,viewport.height]])await layout(...pair);
    // A slow device draws larger pixels. The menu still has to fit.
    await p.evaluate(()=>{window.pace=CTL.openingLight.speed;CTL.openingLight.speed=()=>9});
    for(const pair of [[320,568],[390,844],[568,320],[844,390]])await layout(...pair);
    await p.evaluate(()=>{CTL.openingLight.speed=window.pace});
    await layout(viewport.width,viewport.height);
    await hit('careers');await hit('new:2');await hit('close');
    await hit('frontSettings');await hit('frontPref:calm');await hit('close');
    await hit('watchIntro');
    await p.keyboard.press('Escape');await title();
    await hit('frontSettings');await hit('frontPref:calm');await hit('close');
    // Start swings the doors open before the farm appears. The rail is out of use.
    await p.waitForFunction(()=>CTL.opening.describe().ready);
    await p.locator('.beginGame').click();
    await p.waitForSelector('#opening.leaving');
    assert.equal((await state()).screen,'title');
    await idle();await p.waitForSelector('.hero');
    assert.ok(await p.evaluate(()=>document.getElementById('opening').hidden&&!document.querySelector('#opening.leaving')));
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
    assert.equal(await revealed(),false);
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
    assert.deepEqual(await titleMotion(calm),{air:0,birds:0});
    await calm.click('[data-do="watchIntro"]');
    await calm.waitForSelector('.filmTools');
    await calm.keyboard.press('Space');
    await calm.waitForSelector('.beginGame');
    // Without motion the doors stay shut and Start goes straight in.
    await calm.waitForFunction(()=>!CTL.ui.busy);
    assert.equal(await calm.evaluate(()=>CTL.opening.depart()),undefined);
    await calm.click('.beginGame');await calm.waitForSelector('.hero');
    await calm.close();
    assert.deepEqual(errors,[]);
    console.log('Opening, controls, saved lineup, careers, reduced motion and deep link passed',engine,width);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
