// Exercise the same lane geometry and compositing path used in a live replay.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1366,height:850},reducedMotion:'no-preference'});
    page.setDefaultTimeout(6500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.install({time:new Date('2026-12-27T12:00:00Z')});
    await page.clock.pauseAt(new Date('2026-12-27T12:00:01Z'));
    await page.goto(url.includes('#')?url:url+'#/play');
    await page.waitForSelector('#range');
    const hit=async a=>{await page.locator('[data-do="'+a+'"]:visible').first().click();await page.waitForFunction(()=>!CTL.ui.busy)};
    const width=await page.locator('.pastureWorld').evaluate(el=>el.getBoundingClientRect().width);
    await hit('lock');await hit('tactic:1');await hit('compete');
    // The track is laid in the background, and the race waits for it.
    await page.waitForFunction(()=>document.querySelector('.trackSurface').width===1600);
    const before=await page.evaluate(()=>JSON.stringify(CTL.ui.s));
    const check=await page.evaluate(()=>{
      const {position}=CTL.trackArt;
      const c=document.querySelector('.trackAction'),surface=document.querySelector('.trackSurface');
      const dirs=new Set();
      for(let course=0;course<CTL.courses.length;course++)for(const leader of [0,1])for(const gap of [1,20,71]){
        const m={course,rolls:Array(3).fill(12+gap),p:[12,12,12]};
        for(let h=0;h<3;h++){
          const start=position(h,0,0);
          const end=position((h+2)%3,1,0);
          if(Math.hypot(start.x-end.x,start.y-end.y)>.001)throw Error('Disconnected lap');
          let last=[0,0];
          for(let n=0;n<=100;n++){
            const frames=CTL.racing.actors(m,h,leader,n/100,0,n*15,'heat');
            for(const p of frames){
              dirs.add(Math.round(p.yaw*24/Math.PI)%48);
              if(p.progress<last[p.lane]-.0001)throw Error('Reversed');
              if(n<100&&p.progress>=1)throw Error('Crossed too early');
              last[p.lane]=p.progress;
            }
            if(n===100&&(last[leader]!==1||last[1-leader]>=1))throw Error('Wrong heat winner');
          }
        }
      }
      return {dirs:dirs.size,action:[c.width,c.height],surface:[surface.width,surface.height],width:c.getBoundingClientRect().width};
    });
    assert.deepEqual(check.action,[1088,640]);
    assert.deepEqual(check.surface,[1600,928]);
    assert.equal(check.dirs,48);
    assert.ok(Math.abs(check.width-width)<1,'Desktop zoom drift');
    for(const [w,h] of [[320,640],[390,844],[768,1024],[844,390],[1024,720],[1280,720],[1366,850],[1920,1080]]){
      await page.setViewportSize({width:w,height:h});
      const covered=await page.evaluate(()=>{
        const rect=sel=>document.querySelector(sel).getBoundingClientRect();
        const r=rect('.trackAction'),bad=new Set();
        if(Math.abs(r.width/r.height-1.7)>.002)bad.add('projection');
        for(const sel of ['.arena-shell .livebar','.arena-controls','.heatlabel','#prize']){
          const o=rect(sel);
          for(let j=0;j<2;j++)for(let i=0;i<=300;i++){
            const p=CTL.trackArt.point(CTL.trackArt.lap*i/300,CTL.trackArt.lanes[j]);
            const x=r.x+p.x*r.width/544,y=r.y+(p.y-14)*r.height/320;
            if(x<0||x>innerWidth||y<0||y>innerHeight)bad.add('frame');
            if(x>o.left&&x<o.right&&y>o.top&&y<o.bottom)bad.add(sel);
          }
        }
        return [...bad];
      });
      if(covered.length)errors.push([w,h,covered]);
    }
    for(const ms of [1600,2600,2600,2400]){
      const snap=await page.evaluate(ms=>{advanceTime(ms);return JSON.parse(render_game_to_text()).replay},ms);
      assert.ok(snap.y[0]!==snap.y[1]);
    }
    await hit('skip');
    assert.equal(await page.evaluate(()=>JSON.stringify(CTL.ui.s)),before);
    await hit('tab:yard');await hit('daily');await hit('cup:pick:0');await hit('cup:run');
    await page.waitForSelector('.cup-arena .trackSurface[data-ready]');
    await hit('cup:skip');
    assert.equal(await page.evaluate(()=>JSON.stringify(CTL.ui.s)),before);
    assert.deepEqual(errors,[]);
    console.log('PASS all 48 headings, 7 courses, gate order, desktop zoom, 8 viewport sizes, career and Daily Cup state isolation');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
