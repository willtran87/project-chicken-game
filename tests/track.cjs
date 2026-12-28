// Exercise the same recorded race and compositing path used in a live replay.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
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
    const hit=async a=>{a=await reach(page,a);await page.locator('[data-do="'+a+'"]:visible').first().click();await page.waitForFunction(()=>!CTL.ui.busy)};
    await hit('lock');await hit('planHeat:1');await hit('compete');
    // The barn is drawn in the background, and the race waits for it.
    await page.waitForFunction(()=>document.querySelector('.trackAction')?.dataset.ready);
    const before=await page.evaluate(()=>JSON.stringify(CTL.ui.s));
    const check=await page.evaluate(()=>{
      const {position}=CTL.trackArt;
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
      return dirs.size;
    });
    assert.equal(check,48);
    // Whoever the record says won is in front at the line, at every size.
    const line=await page.evaluate(()=>{
      const C=CTL,birds=Object.values(C.ui.s.birds),mine=birds.find(b=>b.owner===0),rival=birds.find(b=>b.owner);
      const el=document.createElement('div');el.innerHTML=C.racing.markup();document.querySelector('.arena').append(el);
      const world=el.firstChild,out=[];
      C.studio.exact(()=>{
        for(let course=0;course<C.courses.length;course++)for(const winner of [0,1])for(const by of [1,40]){
          const m={id:'t',course,day:course===6?8:1,a:0,b:rival.owner,x:mine.id,y:rival.id,heats:Array(3).fill(winner?rival.owner:0),
            p:[50,50,50],rolls:Array(3).fill(winner?50+by:51-by),wa:-1,wb:-1,signal:0,rivalSignal:0};
          for(let h=0;h<3;h++){
            const p=C.racing.paint(world,m,[mine,rival],0,m.day,h,winner,1,0,2800,'heat',[null,null]);
            out.push([p[winner].x-p[1-winner].x,Math.min(p[0].tall,p[1].tall)]);
          }
        }
      });
      el.remove();
      return {ahead:Math.min(...out.map(o=>o[0])),tall:Math.min(...out.map(o=>o[1]))};
    });
    assert.ok(line.ahead>20,'Winner is not clearly ahead: '+line.ahead);
    assert.ok(line.tall>=120,'Runners are too small: '+line.tall);
    for(const [w,h] of [[320,640],[390,844],[768,1024],[844,390],[1024,720],[1280,720],[1366,850],[1920,1080]]){
      await page.setViewportSize({width:w,height:h});
      const covered=await page.evaluate(()=>{
        const rect=sel=>document.querySelector(sel).getBoundingClientRect();
        const bad=new Set();
        for(const at of [300,1400,2200,3100,5000,7600,9900]){
          const i=document.querySelector('.raceRail input');i.value=at;i.dispatchEvent(new Event('input'));
          const r=rect('.trackAction');
          if(r.left>.5||r.top>.5||r.right<innerWidth-.5||r.bottom<innerHeight-.5)bad.add('uncovered window');
          // The names, the score and Skip never sit on a runner's face or feet.
          for(const id of ['runner0','runner1']){
            const t=document.getElementById(id).style,x=r.x+parseFloat(t.left)/100*r.width,y=r.y+parseFloat(t.top)/100*r.height;
            if(at<9000&&(x<0||x>innerWidth))bad.add('runner out of view at '+at);
            if(y>innerHeight)bad.add('feet out of view');
            for(const sel of ['.arena-shell .livebar','.raceSkip']){
              const o=rect(sel);
              if(o.left<0||o.right>innerWidth||o.top<0||o.bottom>innerHeight)bad.add(sel+' out of view');
              if(x>o.left&&x<o.right&&y-20>o.top&&y-20<o.bottom)bad.add(sel+' covers a runner');
            }
          }
        }
        return [...bad];
      });
      if(covered.length)errors.push([w,h,covered]);
    }
    await page.locator('.raceRail input').evaluate(i=>{i.value=0;i.dispatchEvent(new Event('input'))});
    for(const ms of [1600,2600,2600,2400]){
      const snap=await page.evaluate(ms=>{advanceTime(ms);return JSON.parse(render_game_to_text()).replay},ms);
      assert.ok(snap.y[0]!==snap.y[1]);
    }
    await hit('skip');
    assert.equal(await page.evaluate(()=>JSON.stringify(CTL.ui.s)),before);
    await hit('howItHappened');await hit('tab:yard');await hit('daily');await hit('cup:pick:0');await hit('cup:run');
    await page.waitForSelector('.cup-arena .trackAction[data-ready]');
    const cup=await page.evaluate(()=>['.cup-arena','.cup-arena .trackAction'].map(sel=>document.querySelector(sel).getBoundingClientRect().height));
    assert.ok(cup[0]>100&&Math.abs(cup[1]-cup[0])<4,'The Cup race fills its window: '+cup);
    await hit('cup:skip');
    assert.equal(await page.evaluate(()=>JSON.stringify(CTL.ui.s)),before);
    assert.deepEqual(errors,[]);
    console.log('PASS all 48 headings, 7 courses, gate order, winner ahead at the line, runner size, 8 viewport sizes, career and Daily Cup state isolation');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
