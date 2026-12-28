// The race as the picture that sells the game, and the win before the numbers.
// node tests/barn-race.cjs <project URL> [chromium|webkit|firefox]
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const open=async(width,height,reducedMotion='no-preference')=>{
    const p=await browser.newPage({viewport:{width,height},reducedMotion}),errors=[];
    p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url+'#/play');
    const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    await idle();
    const hit=async key=>{key=await reach(p,key);await p.locator('[data-do="'+key+'"]:visible').first().click();await idle()};
    return {p,errors,hit,idle};
  };
  const shown=p=>p.evaluate(()=>({
    words:document.getElementById('app').innerText.trim().split(/\s+/).length,
    text:document.getElementById('app').innerText.replace(/\s+/g,' '),
    clipped:[...document.querySelectorAll('.winWords>*')].filter(el=>{
      const r=el.getBoundingClientRect();
      return r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1;
    }).map(el=>el.className||el.tagName),
    ready:!!document.querySelector('.winFirst .trackAction')?.dataset.ready
  }));
  try{
    const story=async(width,height)=>{
      const {p,errors,hit,idle}=await open(width,height);
      await hit('choose:1');await hit('lock');await hit('planHeat:1');
      // From here to the scorecard with no mouse at all.
      const press=async key=>{
        await p.locator('[data-do="'+key+'"]:visible').first().focus();
        await p.keyboard.press('Enter');await idle();
      };
      await press('compete');
      await p.waitForFunction(()=>document.querySelector('.trackAction')?.dataset.ready&&CTL.ui.playing());
      assert.ok(await p.isVisible('.raceSkip'),'Skip is always on the screen');
      const race=await p.evaluate(()=>{
        const C=CTL,m=C.recordFor(C.ui.s,C.ui.s.last),birds=[m.x,m.y].map(id=>C.ui.s.birds[id]);
        const box=document.querySelector('.trackAction').getBoundingClientRect(),scarf=C.racing.scarves(m,birds);
        return {fills:box.width>=innerWidth-1&&box.height>=innerHeight-1,scarf,
          plates:[...document.querySelectorAll('.livebar-side')].map(el=>getComputedStyle(el).getPropertyValue('--team').trim()),
          want:scarf.map(i=>C.modes.scarfColors[i].hex)};
      });
      assert.ok(race.fills,'The barn fills the window');
      assert.notEqual(race.scarf[0],race.scarf[1]);
      assert.deepEqual(race.plates,race.want);
      const save=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s)),before=await save();
      await press('skip');
      await p.waitForFunction(()=>document.querySelector('.winFirst .trackAction')?.dataset.ready);
      const win=await shown(p),m=await p.evaluate(()=>{
        const s=CTL.ui.s,m=CTL.recordFor(s,s.last),w=m.winner===m.a?m.x:m.y;
        return {name:s.birds[w].name,score:Math.max(...[m.a,m.b].map(o=>m.heats.filter(h=>h===o).length))};
      });
      assert.ok(win.words<=40,win.words+' words: '+win.text);
      assert.ok(win.text.startsWith(m.name+' wins '+m.score+' – '+(3-m.score)),win.text);
      assert.match(win.text,/\+\d+/);assert.doesNotMatch(win.text,/%|odds|roll/i);
      assert.deepEqual(win.clipped,[]);
      // Closing the window here loses nothing: the win is still first.
      await p.reload();await idle();await p.waitForSelector('.winFirst');
      await press('howItHappened');
      assert.ok(await p.isVisible('.raceReview'));assert.equal(await p.locator('.winFirst').count(),0);
      assert.match(await p.locator('#app').innerText(),/%/);
      // The old race can be watched again, and goes straight back to the sheet.
      const id=await p.evaluate(()=>CTL.ui.s.last);
      await p.evaluate(id=>CTL.ui.play(CTL.recordFor(CTL.ui.s,id),true),id);
      await hit('skip');assert.equal(await p.locator('.winFirst').count(),0);
      assert.equal(await save(),before);
      assert.deepEqual(errors,[]);await p.close();
      return win.words;
    };
    const quiet=async()=>{
      const {p,errors,hit}=await open(1280,800,'reduce');
      await hit('choose:1');await hit('lock');await hit('planHeat:1');await hit('compete');
      await p.waitForFunction(()=>document.querySelector('.winFirst .trackAction')?.dataset.ready);
      assert.equal(await p.evaluate(()=>CTL.ui.playing()),false);
      const strip=p.locator('.winStills');
      assert.equal(await strip.locator('.trackStill').count(),3);
      assert.match(await strip.getAttribute('aria-label'),/^(\w+ won Heat [123](, \w+ whistled)*\.? ?){3}$/);
      const at=()=>p.locator('.winFirst .trackAction').evaluate(c=>c.toDataURL()),still=await at();
      await p.waitForTimeout(400);assert.equal(await at(),still,'Nothing moves');
      assert.deepEqual((await shown(p)).clipped,[]);
      assert.deepEqual(errors,[]);await p.close();
    };
    // Leave the starting gate for the title while the barn is still being made,
    // and only then let it arrive.
    const leave=async()=>{
      const {p,errors,hit}=await open(1280,800);
      await p.evaluate(()=>{
        const order=CTL.studio.order;window.held=[];
        CTL.studio.order=(...job)=>job[1]==='barn'?(held.push(()=>order(...job)),true):order(...job);
      });
      await p.setViewportSize({width:1100,height:700});
      await hit('choose:1');await hit('lock');await p.evaluate(()=>{held.length=0});
      await hit('coach');await p.waitForSelector('.gatePanel');
      assert.ok(await p.evaluate(()=>held.length)>0,'The gate is waiting for its barn');
      await p.evaluate(()=>{
        const b=document.createElement('button');b.dataset.do='toTitle';
        document.querySelector('#app').append(b);b.click();b.remove();
      });
      await p.waitForFunction(()=>!CTL.ui.s);
      const late=await p.evaluate(()=>{
        // Every picture the gate asked for, answered at once.
        const n=held.length;held.splice(0).forEach(run=>run());return n;
      });
      assert.ok(late>0);
      await p.waitForFunction(()=>CTL.studio.describe().waiting===0);
      await p.waitForTimeout(600);
      assert.deepEqual(errors,[]);await p.close();
    };
    const [words]=await Promise.all([story(1280,800),story(1920,1080),story(390,844),quiet(),leave()]);
    console.log('PASS',engine,'full-window race, scarves, keyboard only, win first in',words,'words, reload, scorecard, replay and reduced motion at three sizes');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
