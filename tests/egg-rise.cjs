// node tests/egg-rise.cjs <URL> [chromium|webkit|firefox]
// The Road to the Golden Egg at every step and window size: the egg comes up,
// the flowers open, every caption has room, and nothing in the save changes.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
// Every window in the first browser, and the two that differ most in the others.
const all=engine==='chromium',sizes=all?[[1440,900],[1920,1080],[1024,768],[390,844],[320,568],[844,390]]:[[1440,900],[390,844]],steps=all?[0,1,2,3,4,5]:[0,3,5];
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const visit=async options=>{
    const p=await browser.newPage(options);
    p.setDefaultTimeout(25000);p.errors=[];
    p.on('pageerror',e=>p.errors.push(e.stack||e.message));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.goto(url+'#/play');
    await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    // A career that has got as far as `step`, or was sent back down from Crown.
    await p.evaluate(()=>{
      const C=CTL,s=C.ui.s,o=s.owners[0],start=JSON.stringify(s);
      window.reach=(step,{back,hatchLast}={})=>{
        const n=C.ui.s=JSON.parse(start),me=n.owners[0];
        // Nobody gets this far in the first week, while places are still opening.
        delete n.welcome;
        me.div=[6,4,4,2,0,0][hatchLast?step+1:step];
        if(step>=2&&!hatchLast)n.birds[me.roster.at(-1)].breeder=0;
        if(step===5){me.goldenEgg=me.golden=true;me.goldenBird=me.roster[0];n.milestones={...n.milestones,golden:{season:n.season,day:8,bird:me.roster[0]}}}
        if(back){me.div=2;n.seasonReport={season:n.season,div:0,to:2,wins:1,rank:8}}
        const before=JSON.stringify(n);
        const data=C.journey.open();
        return {same:before===JSON.stringify(n),done:data.stages.map(x=>x.status)};
      };
    });
    p.risen=()=>p.waitForFunction(()=>CTL.rise.describe()?.ready);
    return p;
  };
  // Captions stay on screen, clear of each other, and a flower can be clicked.
  const layout=p=>p.evaluate(()=>{
    const box=el=>el.getBoundingClientRect(),name=el=>el.className+' '+el.textContent.trim().slice(0,18),wrong=[];
    const shown=el=>getComputedStyle(el).opacity!=='0';
    const caps=[...document.querySelectorAll('.egTitle,.jrnNav button,.egTag,.egGoal,.egNext,.dialogHead .ib')].filter(shown);
    caps.forEach((a,i)=>{
      const r=box(a);
      if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)wrong.push(name(a)+' leaves the window');
      if(a.scrollWidth>a.clientWidth+1)wrong.push(name(a)+' is cut off');
      for(const b of caps.slice(i+1)){const q=box(b);if(r.left<q.right-1&&q.left<r.right-1&&r.top<q.bottom-1&&q.top<r.bottom-1)wrong.push(name(a)+' covers '+name(b))}
    });
    for(const el of document.querySelectorAll('.egStep')){
      const r=box(el),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height*.4);
      if(hit?.closest('.egStep')!==el)wrong.push(el.textContent.trim()+' cannot be clicked');
    }
    return wrong;
  });
  try{
    const todo=[...sizes];
    const lane=async()=>{for(let size;size=todo.shift();){
      const [width,height]=size,p=await visit({viewport:{width,height}}),tops=[];
      for(const step of steps){
        const {same,done}=await p.evaluate(step=>reach(step),step);
        assert.ok(same,'Looking changes nothing');
        assert.equal(done.filter(x=>x==='done').length,step,width+' step '+step+': '+done);
        await p.risen();
        assert.deepEqual(await layout(p),[],width+'×'+height+', '+step+' done');
        const {geo,...scene}=await p.evaluate(()=>CTL.rise.describe());
        assert.equal(scene.step,step);
        tops.push(await p.evaluate(()=>parseFloat(document.querySelector('.egSun').style.top)-CTL.rise.describe().geo.hy*CTL.rise.describe().geo.q));
      }
      assert.ok(tops.every((y,i)=>!i||y<tops[i-1]),'Each step lifts the egg: '+tops.map(Math.round));
      assert.deepEqual(p.errors,[]);
      await p.close();
    }};
    const talk=async()=>{
      const p=await visit({viewport:{width:1280,height:800}});
      // The egg really is drawn, and comes up while you watch.
      await p.evaluate(()=>reach(2));await p.risen();
      await p.waitForTimeout(1900);
      const lit=await p.evaluate(()=>{const g=CTL.rise.describe().geo,c=document.querySelector('.egScene').getContext('2d').getImageData(g.cx+Math.round(g.rx*.55),g.hy-Math.round(g.ry*.4),1,1).data;return [...c]});
      assert.ok(lit[0]>220&&lit[1]>150&&lit[2]<215,'Yolk yellow over the hedge: '+lit);
      // Another flower says what it takes. Yours says what to do next.
      const goal=()=>p.locator('.egGoal').innerText();
      const mine=await goal();
      await p.locator('[data-journey-step="3"]').click();
      assert.match(await goal(),/^Crown\n/);
      assert.equal(await p.evaluate(()=>document.activeElement.dataset.journeyStep),'3');
      await p.keyboard.press('ArrowRight');
      assert.match(await goal(),/^Golden Egg\n/);
      await p.locator('.egStep.is-current').click();
      assert.equal(await goal(),mine);
      // Badges and Beyond are read from the sheet, with the egg still in view.
      await p.locator('[data-journey-tab="badges"]').click();
      assert.equal(await p.locator('#jrn-panel-badges .jrnBadgeCard').count(),12);
      await p.keyboard.press('ArrowRight');
      assert.equal(await p.locator('#jrn-panel-beyond .jrnBadgeCard').count(),6);
      assert.ok(await p.evaluate(()=>{const g=CTL.rise.describe().geo,s=document.querySelector('.egSheet').getBoundingClientRect(),c=document.querySelector('.egScene').getBoundingClientRect();return c.left+(g.cx+g.rx*.8)*g.q<s.left}));
      await p.keyboard.press('ArrowRight');
      // Steps can be done out of order, and a farm can be sent back down.
      const odd=await p.evaluate(()=>{const {done}=reach(1,{hatchLast:true});return done});
      await p.risen();
      assert.deepEqual([odd,await p.evaluate(()=>CTL.rise.describe().states)],[['done','current','upcoming','upcoming','upcoming'],['done','now','later','later']]);
      await p.evaluate(()=>reach(3,{back:true}));await p.risen();
      assert.match(await p.locator('.egStep.is-current').innerText(),/^Crown\s+Climb back$/);
      // A resized window lays it all out again.
      await p.setViewportSize({width:390,height:844});
      await p.waitForFunction(()=>CTL.rise.describe().geo.w<400&&!CTL.rise.describe().geo.wide);
      assert.deepEqual(await layout(p),[]);
      await p.keyboard.press('Escape');
      await p.waitForFunction(()=>!document.getElementById('popup').open&&!CTL.rise.describe());
      assert.deepEqual(p.errors,[]);await p.close();
      // With less motion it is simply up, and stays still.
      const c=await visit({viewport:{width:1280,height:800},reducedMotion:'reduce'});
      await c.evaluate(()=>reach(3));await c.risen();
      const still=()=>c.evaluate(()=>document.querySelector('.egScene').toDataURL());
      await c.waitForTimeout(700);
      const one=await still();await c.waitForTimeout(400);
      assert.equal(await still(),one,'Nothing moves');
      assert.deepEqual(c.errors,[]);await c.close();
    };
    await Promise.all(all?[lane(),lane(),talk()]:[lane().then(talk)]);
    console.log('Egg Rise: '+steps.length+' heights in '+sizes.length+' windows, steps out of order, relegation, badges, keyboard, resizing and less motion in '+engine);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
