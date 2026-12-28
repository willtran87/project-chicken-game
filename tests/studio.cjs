// Usage: node tests/studio.cjs <local URL> [chromium|firefox|webkit]
// Pictures made in the background must match the ones the page would make, a
// race must wait for its track, and the game must still play without workers.
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
if(!/^http/.test(url||''))throw Error('Pass a local web address. Background modelling needs one.');
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const open=async blocked=>{
      const p=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'}),errors=[];
      p.setDefaultTimeout(30000);
      p.on('pageerror',e=>errors.push(e.message));
      if(blocked)await p.addInitScript(()=>{delete window.Worker});
      await p.goto(url+'#/play');
      await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy&&CTL.county.describe()?.ready);
      return {p,errors,hit:k=>p.locator('[data-do="'+k+'"]:visible').first().click()};
    };
    const race=async({p,hit})=>{
      await hit('choose:1');await hit('lock');
      await p.waitForSelector('.heatCard');await hit('compete');
    };
    const laid=p=>p.waitForFunction(()=>document.querySelector('.trackAction')?.dataset.ready&&
      document.querySelector('.raceWorld').style.visibility==='');

    const background=async page=>{
      const {p}=page;
      await p.waitForFunction(()=>CTL.studio.describe().workers===2);
      const drift=await p.evaluate(async()=>{
        const S=CTL.studio,most={};
        const pixels=image=>{
          const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
          const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0);
          return g.getImageData(0,0,c.width,c.height).data;
        };
        const picture=async src=>{const i=new Image();i.src=src;await i.decode();return i};
        let n=0;
        // A busy queue drops its oldest requests with no answer. Ask again.
        const ask=(kind,args)=>new Promise(done=>{
          const again=()=>S.order('test'+n++,kind,()=>args,image=>image===undefined?setTimeout(again,50):done(image),kind==='course'?'large':'urgent');
          again();
        });
        const compare=(kind,a,b)=>{
          if(!a)throw Error('No background '+kind);
          const x=pixels(a),y=pixels(b);
          if(x.length!==y.length)throw Error(kind+' changed size');
          most[kind]=x.reduce((worst,v,i)=>Math.max(worst,Math.abs(v-y[i])),most[kind]||0);
        };
        const birds=Object.values(CTL.ui.s.birds).slice(0,4);
        for(const b of birds){
          compare('portrait',await picture(await ask('portrait',[S.likeness(b),{flip:true},false])),
            await picture(CTL.sprite(b,{flip:true,readable:true}).toDataURL()));
          compare('bird',await ask('bird',[S.likeness(b),0,'idle',0]),CTL.farmArt.birdView(S.likeness(b),0,'idle',0));
        }
        compare('sails',await ask('sails',[9]),CTL.farmArt.sweep(9));
        compare('surf',await ask('surf',[true,3.7,[0,1,2,3]]),CTL.countyLife.swash(true,3.7,[0,1,2,3]));
        compare('course',await ask('course',[0,2,3,false]),CTL.racing.course(0,2,3,false));
        for(const job of [['racer',S.likeness(birds[0]),'dash',3,250,'gold',0],['shade','horse',2,1],['track',3,.5,'dusk'],['earth',90,200,.6,'night-wet',2],['prop','cart',-.35,'night',1.15,2]])
          compare('barn',await ask('barn',job),CTL.barnArt.draw(job));
        return most;
      });
      // Layers with soft edges may round one or two levels apart.
      for(const [kind,most] of Object.entries(drift))assert.ok(most<=({surf:1,course:2}[kind]||0),kind+' drifted by '+most);

      // Hold the barn back, start the race, then let it through.
      await p.evaluate(()=>{
        const order=CTL.studio.order;window.held=[];
        CTL.studio.order=(...job)=>job[1]==='barn'?(held.push(()=>order(...job)),true):order(...job);
      });
      await p.evaluate(()=>{const f=CTL.matchOf(CTL.ui.s.fixtures);f.course=(f.course+2)%CTL.courses.length;CTL.ui.render()});
      await race(page);
      assert.equal(await p.locator('#comment').textContent(),'Opening the gates…');
      assert.equal(await p.locator('.raceWorld').evaluate(el=>getComputedStyle(el).visibility),'hidden');
      await p.evaluate(()=>held.splice(0).forEach(run=>run()));
      await laid(p);
      await p.waitForFunction(()=>document.getElementById('comment').textContent!=='Opening the gates…');
      assert.deepEqual(page.errors,[]);
      return drift;
    };

    const page=await open(false),{p}=page;
    let drift='none here';
    // Some engines cannot draw in a worker. They model on the page instead.
    if(await p.evaluate(()=>!window.OffscreenCanvas))assert.equal(await p.evaluate(()=>CTL.studio.staffed()),false);
    else drift=await background(page);
    await p.close();

    const alone=await open(true);
    assert.equal(await alone.p.evaluate(()=>CTL.studio.staffed()),false);
    await alone.p.keyboard.press('m');await alone.p.waitForTimeout(600);await alone.p.keyboard.press('m');
    await alone.p.waitForFunction(()=>!CTL.ui.busy&&!CTL.county.describe().travelling);
    await race(alone);await laid(alone.p);
    assert.deepEqual(alone.errors,[]);
    console.log('PASS',engine,'background pictures',JSON.stringify(drift),'held race, no workers');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
