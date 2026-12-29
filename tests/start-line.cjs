// Planning at the start line: the sheets say what the plan says, the race
// carries on from the same picture, and every screen shape can be read.
// node tests/start-line.cjs <project URL> [chromium|webkit|firefox]
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const plan=async(width,height,{calm=false,big=false}={})=>{
    const p=await browser.newPage({viewport:{width,height},reducedMotion:calm?'reduce':'no-preference'}),errors=[];
    p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url+'#/play');
    await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy&&CTL.county.describe()?.ready);
    if(big)await p.evaluate(()=>{CTL.ui.prefs.big=true;document.documentElement.classList.add('bigText')});
    await p.locator('[data-do=lock]:visible').first().click();
    await p.waitForSelector('.racePlan.hung .trackAction[data-ready]');
    return {p,errors};
  };
  // Words that spill, controls that overlap, and anything too small to press.
  const faults=p=>p.evaluate(()=>{
    const box=el=>el.getBoundingClientRect(),name=el=>el.className+' "'+el.innerText.replace(/\s+/g,' ').slice(0,24)+'"',out=[];
    const parts=[...document.querySelectorAll('.planTitle,.heatCap,.racer,.planBar,.placeCap,.hudKeys')].filter(el=>box(el).width);
    parts.forEach((el,i)=>{
      const a=box(el);
      if(a.left<-1||a.right>innerWidth+1||a.top<-1||a.bottom>innerHeight+1)out.push('off the screen: '+name(el));
      if(el.scrollWidth>el.clientWidth+1&&el.closest('.racePlan'))out.push('spills: '+name(el));
      for(const other of parts.slice(i+1)){
        const b=box(other);
        if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)out.push('overlap: '+name(el)+' and '+name(other));
      }
    });
    for(const el of document.querySelectorAll('.racePlan button')){const a=box(el);if(a.width<43.5||a.height<43.5)out.push('too small: '+name(el))}
    return out;
  });
  // A busy browser can take a few seconds to lay the page out for a new size.
  const settled=async p=>{let found;for(let i=0;i<40;i++){found=await faults(p);if(!found.length)break;await p.waitForTimeout(200)}return found};
  try{
    // What is on the sheets, and the join between the plan and the race.
    const join=async()=>{
      const {p,errors}=await plan(1280,720);
      const read=()=>p.evaluate(()=>[...document.querySelectorAll('.heatCard')].map(el=>({
        on:el.getAttribute('aria-pressed')==='true',score:[...el.querySelectorAll('.heatScore b')].map(b=>+b.textContent),odds:parseFloat(el.querySelector('.heatScore').style.getPropertyValue('--odds'))})));
      const before=await read();
      assert.equal(before.length,3);assert.ok(before.every(h=>!h.on));
      await p.keyboard.press('2');await p.waitForFunction(()=>CTL.ui.tactic===1);
      const after=await read();
      assert.deepEqual(after.map(h=>h.on),[false,true,false]);
      assert.ok(after[1].score[0]>before[1].score[0]&&after[1].odds>before[1].odds,'A whistle lifts her score and the hem');
      assert.deepEqual([after[0],after[2]],[before[0],before[2]]);
      // Tapping the same sheet takes the whistle back.
      await p.locator('[data-do="planHeat:1"]').click();assert.equal(await p.evaluate(()=>CTL.ui.tactic),-1);
      // The page is built again on every whistle. The scene must not blink.
      const lowest=await p.evaluate(async()=>{
        document.querySelector('[data-do="planHeat:1"]').click();let low=1;
        for(let i=0;i<12;i++){await new Promise(requestAnimationFrame);low=Math.min(low,+getComputedStyle(document.querySelector('.planScene')).opacity)}
        return low;
      });
      assert.equal(lowest,1,'The scene stays up through a whistle');await p.waitForTimeout(1500);
      const changed=await p.evaluate(async()=>{
        const copy=c=>{const k=document.createElement('canvas');k.width=c.width;k.height=c.height;const g=k.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0);return g.getImageData(0,0,k.width,k.height)};
        const last=copy(document.querySelector('.racePlan .trackAction')),paint=CTL.racing.paint;let first;
        CTL.racing.paint=(el,...rest)=>{const out=paint(el,...rest);if(!first&&el.closest('.arena-shell'))first=copy(el.querySelector('.trackAction'));return out};
        document.querySelector('[data-do=compete]').click();
        const from=performance.now();while(!first&&performance.now()-from<8000)await new Promise(requestAnimationFrame);
        CTL.racing.paint=paint;
        if(!first||first.width!==last.width||first.height!==last.height)return null;
        let far=0;for(let i=0;i<last.data.length;i+=4)far+=Math.max(...[0,1,2].map(k=>Math.abs(last.data[i+k]-first.data[i+k])))>40;
        return far/(last.data.length/4);
      });
      assert.ok(changed!==null,'The race starts on the same size of picture');
      assert.ok(changed<.05,'The race starts on the picture the plan ended on: '+(changed*100).toFixed(1)+'% changed');
      assert.deepEqual(errors,[]);await p.close();
    };
    // Turning a phone or dragging a window lays the plan out again, so one page
    // can visit every shape, with normal and then with larger text.
    const sizes=[[320,568],[390,844],[768,1024],[667,375],[844,390],[1024,768],[1440,900]];
    const shapes=async big=>{
      const {p,errors}=await plan(1280,720,{big});
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height});await p.waitForTimeout(260);
        await p.waitForSelector('.racePlan.hung .trackAction[data-ready]');
        for(const step of [0,1]){
          assert.deepEqual(await settled(p),[],width+' × '+height+(big?', larger text':'')+(step?', whistling':', coasting'));
          await p.keyboard.press('1');await p.waitForTimeout(80);
        }
      }
      assert.deepEqual(errors,[]);await p.close();
    };
    // Reduced motion: one still picture, which a whistle changes at once.
    const still=async()=>{
      const {p,errors}=await plan(390,844,{calm:true});
      const sum=()=>p.evaluate(()=>{const c=document.querySelector('.racePlan .trackAction'),k=document.createElement('canvas');k.width=c.width;k.height=c.height;const g=k.getContext('2d');g.drawImage(c,0,0);let h=0;for(const v of g.getImageData(0,0,k.width,k.height).data)h=h*31+v|0;return h});
      const one=await sum();await p.waitForTimeout(500);assert.equal(await sum(),one);
      await p.locator('[data-do="planHeat:1"]').click();await p.waitForTimeout(150);const two=await sum();assert.notEqual(two,one);
      await p.waitForTimeout(500);assert.equal(await sum(),two);
      assert.deepEqual(errors,[]);await p.close();
    };
    await Promise.all([join(),shapes(false),shapes(true),still()]);
    console.log('PASS '+engine+' sheets match the plan, the race starts on the same picture, '+sizes.length+' screen shapes and reduced motion');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
