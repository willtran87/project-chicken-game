// node tests/nest-boxes.cjs <URL> [chromium|webkit|firefox]
// The Farm book's wall of nesting boxes shows which types you have hatched, and
// who hatched first. Its names fit every window, every box opens its type, each
// egg looks like no other, and looking changes nothing.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
const all=engine==='chromium',sizes=all?[[1440,900],[1920,1080],[1280,720],[1024,768],[844,390],[820,1180],[390,844],[320,568]]:[[1440,900],[390,844]];
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const open=async(size,prefs={},hatched=[])=>{
    const p=await browser.newPage({viewport:{width:size[0],height:size[1]}});
    p.setDefaultTimeout(25000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack||e.message));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.addInitScript(prefs=>localStorage.setItem('ctl-settings-1',JSON.stringify({openAll:true,...prefs})),prefs);
    await p.goto(url+'#/play');await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    await p.evaluate(hatched=>{
      const s=CTL.ui.s,hen=s.birds[s.owners[0].roster[0]];
      for(const i of hatched){const id=9000+i;s.birds[id]={...structuredClone(hen),id,name:'Bird '+i,breed:i};s.discoveries={...s.discoveries,[i]:{season:1,bird:id}}}
      window.before=JSON.stringify(s);
      window.press=key=>{const b=document.createElement('button');b.dataset.do=key;(document.querySelector('#popup[open]')||document.body).append(b);b.click();b.remove()};
      press('book:1');
    },hatched);
    await ready(p);
    return p;
  };
  const ready=p=>p.waitForFunction(()=>!CTL.ui.busy&&CTL.nests.describe()?.ready);
  const faults=p=>p.evaluate(()=>{
    const out=[],box=e=>e.getBoundingClientRect(),popup=document.querySelector('#popup'),wall=document.querySelector('.nbWall'),boxes=[...document.querySelectorAll('#popup .typePick')],d=CTL.nests.describe();
    if(popup.scrollWidth>popup.clientWidth+1||wall.scrollWidth>wall.clientWidth+1)out.push('scrolls sideways');
    if(boxes.length!==15||d.boxes.length!==15)out.push(boxes.length+' boxes');
    boxes.forEach((e,i)=>{
      const card=e.querySelector('.nbCard'),a=box(e),name=card.textContent.trim();
      if(card.scrollWidth>card.clientWidth+1||card.scrollHeight>card.clientHeight+2)out.push('spills: '+name);
      if(box(card).left<a.left-1||box(card).right>a.right+1||box(card).bottom>a.bottom+1)out.push('card leaves its box: '+name);
      if(a.width<44||a.height<44)out.push('too small to press: '+name);
      for(const o of boxes.slice(i+1)){const b=box(o);if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push('covers: '+name)}
      const scale=box(wall).width/wall.offsetWidth,b=d.boxes[i],over=box(wall).top+(b.y+b.h)*d.q*scale;
      if(Math.abs(over-box(card).top)>6*scale)out.push('box is not over its card: '+name);
      if(b.h*d.q<40)out.push('box too low to see into: '+name);
      e.scrollIntoView({block:'center'});const q=box(e);if(document.elementFromPoint(q.left+q.width/2,q.top+q.height/2)?.closest('.typePick')!==e)out.push('cannot be pressed: '+name);
    });
    popup.scrollTop=0;
    return out;
  });
  try{
    const fits=(list,big,hatched)=>async()=>{
      const p=await open(list[0],{calm:true,big},hatched);
      for(const [width,height] of list){
        await p.setViewportSize({width,height});await p.waitForFunction(w=>innerWidth===w,width);await p.waitForTimeout(150);await ready(p);
        assert.deepEqual(await faults(p),[],width+'x'+height+(big?' larger text':'')+' '+hatched.length+' hatched');
        // On a computer or an ordinary phone the whole wall is in view at once.
        if(!big&&hatched.length<15&&(width>=1280&&height>=800||width===390))assert.ok(await p.evaluate(()=>{const d=document.querySelector('#popup');return d.scrollHeight<=d.clientHeight+1}),width+'x'+height+' scrolls');
      }
      assert.deepEqual(p.errors,[]);await p.close();
    };
    const truth=async()=>{
      const p=await open([1440,900],{},[1,6,15]);
      const seen=await p.evaluate(()=>[...document.querySelectorAll('.typePick')].map(b=>[b.classList.contains('won'),b.querySelector('small')?.textContent||'',b.getAttribute('aria-label')]));
      assert.deepEqual(seen.map((x,i)=>x[0]?i+1:0).filter(Boolean),[1,6,15]);assert.deepEqual([0,5,14].map(i=>seen[i][1]),['Bird 1','Bird 6','Bird 15']);
      assert.ok(seen.every((x,i)=>x[2]&&/Hatched/.test(x[2])===x[0]),'The label says which are hatched.');
      assert.deepEqual(await p.evaluate(()=>CTL.nests.describe().boxes.map((b,i)=>b.on?i+1:0).filter(Boolean)),[1,6,15]);
      assert.match(await p.locator('#popup').innerText(),/Hatched · 3\/15/);
      for(const i of [1,2,9,15]){
        await p.locator('.typePick').nth(i-1).click();await p.waitForFunction(()=>!CTL.ui.busy&&!document.querySelector('.nbWall'));
        assert.ok((await p.locator('#popup').innerText()).includes(await p.evaluate(i=>CTL.breeds[i][0],i)));
        assert.equal(await p.evaluate(()=>JSON.stringify(CTL.ui.s)===before),true,'Box '+i+' changed the career');
        await p.evaluate(()=>press('book:1'));await ready(p);
      }
      // The other pages of the book are as they were, and the wall comes back.
      for(const n of [0,2,3]){await p.evaluate(n=>press('book:'+n),n);await p.waitForFunction(()=>!CTL.ui.busy&&!document.querySelector('.nbWall'))}
      await p.evaluate(()=>press('book:1'));await ready(p);
      assert.deepEqual(p.errors,[]);await p.close();
    };
    // No two eggs are alike, an egg turns over now and then, and with reduced motion none does.
    const eggs=async()=>{
      const p=await open([1280,800]),look=()=>p.evaluate(()=>document.querySelector('.nbScene').toDataURL());
      const kinds=await p.evaluate(()=>Array.from({length:15},(_,i)=>{const c=CTL.nestArt.draw(['egg',48,i+1]);return c.toDataURL()}));
      assert.equal(new Set(kinds).size,15);
      const a=await look();let moved=false;for(let i=0;i<40&&!moved;i++){await p.waitForTimeout(100);moved=await look()!==a}assert.ok(moved,'An egg moves.');
      assert.deepEqual(p.errors,[]);await p.close();
      const q=await open([1280,800],{calm:true}),still=()=>q.evaluate(()=>document.querySelector('.nbScene').toDataURL());
      const b=await still();await q.waitForTimeout(2600);assert.equal(await still()===b,true,'Nothing moves.');
      assert.deepEqual(q.errors,[]);await q.close();
    };
    const every=Array.from({length:15},(_,i)=>i+1),jobs=[truth,eggs,fits(sizes,false,[2,3,12]),fits(sizes.slice(-3),false,every),...(all?[fits(sizes,true,every)]:[])];
    await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()()}));
    console.log('PASS',engine,'nest boxes: who hatched, every box, fifteen eggs, still in reduced motion, '+sizes.length+' windows');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
