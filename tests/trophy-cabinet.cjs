// node tests/trophy-cabinet.cjs <URL> [chromium|webkit|firefox]
// The cabinet shows what you have won and nothing else, its words fit every
// window, every place leads somewhere, and looking changes nothing.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
const all=engine==='chromium',sizes=all?[[1440,900],[1920,1080],[1280,720],[1024,768],[844,390],[820,1180],[390,844],[320,568]]:[[1440,900],[390,844]];
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const open=async(size,prefs={},won=false)=>{
    const p=await browser.newPage({viewport:{width:size[0],height:size[1]}});
    p.setDefaultTimeout(25000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack||e.message));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.addInitScript(prefs=>localStorage.setItem('ctl-settings-1',JSON.stringify({openAll:true,...prefs})),prefs);
    await p.goto(url+'#/play');await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    await p.evaluate(won=>{
      const s=CTL.ui.s,o=s.owners[0],[hen]=o.roster;
      if(won){
        Object.assign(o,{titles:2,cups:1,shields:1,raised:1,career:17,golden:true,goldenBird:hen});
        s.birds[hen].rosettes=[{season:1,day:4,owner:0}];s.discoveries={1:1,2:1,5:1};
      }
      window.before=JSON.stringify(s);
      window.press=key=>{const b=document.createElement('button');b.dataset.do=key;document.body.append(b);b.click();b.remove()};
      press('tab:club');
    },won);
    await p.waitForFunction(()=>!CTL.ui.busy&&CTL.ui.tab==='club');
    await p.evaluate(()=>press('station:0'));
    await p.waitForFunction(()=>CTL.cabinet.describe()?.lit);
    return p;
  };
  const faults=p=>p.evaluate(()=>{
    const out=[],box=e=>e.getBoundingClientRect(),room=document.querySelector('.cbRoom'),plates=[...document.querySelectorAll('.cbPlate')];
    if(document.documentElement.scrollWidth>innerWidth+1||room.scrollWidth>room.clientWidth+1)out.push('scrolls sideways');
    plates.forEach((e,i)=>{
      const a=box(e),name=e.textContent.trim().slice(0,24);
      if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)out.push('spills: '+name);
      for(const t of e.children)if(box(t).left<a.left-1||box(t).right>a.right+1)out.push('leaves its plate: '+name);
      if(parseFloat(getComputedStyle(e.querySelector('small')).fontSize)<11)out.push('too small: '+name);
      for(const o of plates.slice(i+1)){const b=box(o);if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push('covers: '+name)}
      // Scrolled to, it can be pressed.
      e.scrollIntoView({block:'center'});const q=box(e),hit=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);
      if(hit?.closest('.cbPlace')!==e.closest('.cbPlace'))out.push('cannot be pressed: '+name);
    });
    // Each trophy stands over its own plate.
    const seen=CTL.cabinet.describe().places;if(seen.length!==plates.length)out.push(seen.length+' trophies for '+plates.length+' plates');
    return out;
  });
  try{
    const fits=(list,big,won)=>async()=>{
      const p=await open(list[0],{calm:true,big},won);
      for(const [width,height] of list){
        // The cabinet is drawn again to fit each window.
        await p.setViewportSize({width,height});await p.waitForFunction(w=>innerWidth===w,width);await p.waitForTimeout(120);await p.waitForFunction(()=>CTL.cabinet.describe()?.lit);
        assert.deepEqual(await faults(p),[],width+'x'+height+(big?' larger text':'')+(won?' full':' empty'));
      }
      assert.deepEqual(p.errors,[]);await p.close();
    };
    const truth=async()=>{
      const p=await open([1440,900],{},true);
      const won=await p.evaluate(()=>CTL.cabinet.describe().won);
      assert.deepEqual(won,['Tier title','Golden Egg','Raised Here','First win','Harvest Cup','Relay Shield','All-Rounder','Chicken types']);
      const words=await p.locator('.cbRoom').innerText();
      for(const line of ['2 titles','17 wins','1 cup','1 shield','1 rosette','1 champion','No medal yet'])assert.ok(words.includes(line),line);
      assert.doesNotMatch(words,/undefined|NaN|1 (titles|wins|cups|shields|rosettes|champions)\b/);
      // The other pages of the Clubhouse are a press away, and the way back is too.
      await p.locator('.counterTabs [data-do="station:1"]').click();await p.waitForFunction(()=>!CTL.cabinet.describe());
      assert.match(await p.locator('#counter').innerText(),/Hall of Fame/);
      await p.locator('.counterTabs [data-do="station:0"]').click();await p.waitForFunction(()=>CTL.cabinet.describe()?.lit);
      // Every place leads somewhere.
      for(const key of await p.evaluate(()=>[...new Set([...document.querySelectorAll('.cbPlace')].map(b=>b.dataset.do))])){
        await p.evaluate(key=>document.querySelector('.cbPlace[data-do="'+key+'"]').click(),key);
        await p.waitForFunction(()=>!CTL.ui.busy&&(document.querySelector('#popup').open||CTL.ui.tab!=='club'||CTL.carnival?.open));
        assert.equal(await p.evaluate(()=>JSON.stringify(CTL.ui.s)===before),true,key+' changed the career');
        await p.evaluate(()=>{document.querySelector('#popup').close?.();press('tab:club')});await p.waitForFunction(()=>!CTL.ui.busy&&CTL.ui.tab==='club');
        await p.evaluate(()=>press('station:0'));await p.waitForFunction(()=>CTL.cabinet.describe()?.lit);
      }
      assert.deepEqual(p.errors,[]);await p.close();
    };
    // A new farm has an empty cabinet that says how to fill it, and with reduced motion it is a picture.
    const bare=async()=>{
      const p=await open([1440,900],{calm:true});
      assert.deepEqual(await p.evaluate(()=>CTL.cabinet.describe().won),[]);
      assert.match(await p.locator('.cbRoom').innerText(),/Win any league race/);
      const look=()=>p.evaluate(()=>document.querySelector('.cbScene').toDataURL());
      await p.waitForTimeout(500);const a=await look();await p.waitForTimeout(900);assert.equal(await look()===a,true,'Nothing moves.');
      await p.setViewportSize({width:390,height:844});await p.waitForFunction(()=>CTL.cabinet.describe()?.lit);assert.deepEqual(await faults(p),[]);
      assert.deepEqual(p.errors,[]);await p.close();
    };
    const jobs=[truth,bare,fits(sizes,false,true),fits(sizes.slice(-3),false,false),...(all?[fits(sizes,true,true)]:[])];
    await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()()}));
    console.log('PASS',engine,'trophy cabinet: what is won, every place, an empty one, still in reduced motion, '+sizes.length+' windows');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
