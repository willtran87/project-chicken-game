'use strict';
// Temporary Playwright profile, populated with a real in-game auction and fixture history.
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs'),rideHome=require('./lib/ride-home.cjs');
const [url,engine='chromium',size='390',height='844']=process.argv.slice(2),width=+size;
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const p=await browser.newPage({viewport:{width,height:+height},reducedMotion:'reduce',hasTouch:width<650});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(11000);
  const hit=async key=>{
      key=await reach(p,key);
    const btn=p.locator('[data-do="'+key+'"]:visible').last();
    if(width<650)await btn.tap();else await btn.click();
    await p.waitForFunction(()=>!CTL.ui.busy);assert.deepEqual(errors,[]);
    // The winner is carried home on top of the story's last page.
    await rideHome(p);
  };
  const shot=async name=>{
    if(process.env.CTL_SHOTS)await p.screenshot({path:process.env.CTL_SHOTS+'/'+name+'-'+width+'.png'});
    assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#popup[open],.alWrap,.hmStamps,.hmPage,.alCard')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.clientWidth,e.scrollWidth])),[]);
  };
  try{
    await p.goto(url+'#/title');await p.waitForSelector('.beginGame');await hit('quick');
    for(const [i,[offer,pick,call]] of [[65,2,0],[65,129,-1],[0,1,1],[0,129,-1],[100,2,1],[160,1,2]].entries()){
      await hit('homecoming');await hit('hcOffer:'+offer);await hit('hcTravel');await hit('hcPick:'+pick);await hit('hcRun:'+call);
      const state=await p.evaluate(()=>JSON.parse(render_game_to_text()).story);
      assert.equal(state.stamp,i);assert.equal(state.count,i+1);
    }
    await p.reload();await p.waitForSelector('.beginGame');await hit('quick');await hit('homecoming');
    const album=p.locator('#popup .hmAlbum');
    await album.locator('summary').click();
    await album.evaluate(el=>el.scrollIntoView({block:'end'}));
    assert.equal(await album.locator('.collected').count(),6);
    await shot('postcards');
    await hit('close');await hit('toTitle');
    for(const played of [false,true]){
      const watch=await p.evaluate(async played=>{
        const C=CTL,H=C.homecoming,d=H.open();H.list(d,65);
        if(played){H.travel(d);H.lock(d,2);H.race(d,0)}
        const prev=await C.storage.read(1);
        await C.storage.write(1,d.s,prev?.revision||0);
        return C.alumni.list(d.s)[0].featuredReplay?.id;
      },played);
      await p.reload();await p.waitForSelector('.beginGame');await hit('beginGame');
      await p.waitForSelector('[data-do="dates"]');
      const save=()=>p.evaluate(()=>CTL.storage.read(1));
      const before=await save();
      await hit('dates');await hit('quick');await hit('alumni');await hit('alumPick:1');
      const card=p.locator('#popup .alCard');
      const text=await card.innerText();
      assert.match(text,/Mabel/);assert.match(text,/Velvet Spur/);assert.match(text,/Cider Cup/);
      assert.match(text,/160/);
      await shot(played?'alumniReunion':'alumniSale');
      if(played){
        assert.match(text,/Reunion replay/);
        assert.ok(watch);
        if(width>=640)await p.evaluate(()=>{CTL.ui.prefs.calm=false});
        await p.locator('#popup .alRep').click();
        await p.waitForFunction(()=>!CTL.ui.busy);
        if(width>=640){
          await p.waitForSelector('.arena-shell');
          await p.evaluate(()=>advanceTime(1400));
          await hit('skip');
        }else assert.equal(await p.locator('.arena-shell').count(),0);
        assert.equal(await p.evaluate(()=>CTL.ui.watch.id),watch);
      }else{
        await hit('owner:5');assert.match(await p.locator('#popup').innerText(),/Nell/);
        await hit('close');
      }
      assert.deepEqual(await save(),before);
      await p.goto(url+'#/title');await p.waitForSelector('.beginGame');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS 6 distinct postcards, reload, alumni sale, buyer, reunion and replay',engine,width);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
