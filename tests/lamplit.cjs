// node tests/lamplit.cjs <URL> [chromium|webkit|firefox]
// The training doorpost, the starters' tent, the Harvest Cup draw and the empty
// alumni wall. The notches are the bird's real points, a drill you cannot buy
// says why, nobody learns who the rival will send, everything fits, and looking
// changes nothing.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
const sizes=engine==='chromium'?[[1280,800],[1920,1080],[844,390],[820,1180],[390,844],[320,568]]:[[1280,800],[390,844]];
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const open=async(size,prefs={})=>{
    const p=await browser.newPage({viewport:{width:size[0],height:size[1]}});
    p.setDefaultTimeout(25000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack||e.message));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.addInitScript(prefs=>localStorage.setItem('ctl-settings-1',JSON.stringify({openAll:true,...prefs})),prefs);
    await p.goto(url+'#/play');await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    await p.evaluate(()=>{
      const s=CTL.ui.s,b=s.birds,[a,c]=s.owners[0].roster;
      Object.assign(b[a],{name:'Marmaduke Pecks',drill:[2,0,0]});Object.assign(b[c],{drill:[1,0,0]});s.owners[0].coins=400;
      window.before=JSON.stringify(s);
      window.press=key=>{const b=document.createElement('button');b.dataset.do=key;(document.querySelector('#popup[open]')||document.body).append(b);b.click();b.remove()};
    });
    return p;
  };
  const ready=(p,room)=>p.waitForFunction(room=>!CTL.ui.busy&&CTL.lamplit.describe().find(r=>r.room===room)?.ready,room);
  const train=async(p,n=0)=>{await p.evaluate(n=>press('train:'+CTL.ui.s.owners[0].roster[n]),n);await ready(p,'.tpRoom')};
  // Text that spills, leaves its room or covers other text, and buttons too small to press.
  const faults=(p,room,parts)=>p.evaluate(([room,parts])=>{
    const out=[],box=e=>e.getBoundingClientRect(),el=[...document.querySelectorAll(room)].find(e=>e.offsetWidth),r=box(el),all=[...el.querySelectorAll(parts)];
    if(document.documentElement.scrollWidth>innerWidth+1)out.push('the page scrolls sideways');
    all.forEach((e,i)=>{
      const a=box(e),name=e.textContent.trim().slice(0,30);
      if(e.scrollWidth>e.clientWidth+1&&e.clientWidth)out.push('spills: '+name);
      if(a.left<r.left-1||a.right>r.right+1||a.bottom>r.bottom+1||a.top<r.top-1)out.push('leaves the room: '+name);
      for(const o of all.slice(i+1)){if(e.contains(o)||o.contains(e))continue;const z=box(o);if(a.left<z.right-1&&z.left<a.right-1&&a.top<z.bottom-1&&z.top<a.bottom-1)out.push('covers: '+name+' and '+o.textContent.trim().slice(0,30))}
    });
    // No name is squeezed until its words break in the middle.
    for(const e of el.querySelectorAll('.tnClub b,.tnClub small,.tpName b')){const words=e.textContent.trim().split(/\s+/).length,line=parseFloat(getComputedStyle(e).lineHeight),scale=box(e).height/(e.offsetHeight||1);if(box(e).height/scale>words*line*1.3)out.push('breaks inside a word: '+e.textContent.trim())}
    for(const e of el.querySelectorAll('button')){const a=box(e);if(a.width<43.5||a.height<43.5)out.push('too small to press: '+e.textContent.trim())}
    return out;
  },[room,parts]);
  const same=p=>p.evaluate(()=>JSON.stringify(CTL.ui.s)===before);
  try{
    const fits=big=>async()=>{
      const p=await open(sizes[0],{calm:true,big});
      for(const [width,height] of big?sizes.slice(-3):sizes){
        const where=width+'x'+height+(big?' larger text':'');
        await p.setViewportSize({width,height});await p.waitForFunction(w=>innerWidth===w,width);await p.waitForTimeout(150);
        // A pinned recipe marks the skills it still needs.
        await p.evaluate(()=>CTL.guide.tracked()===14||press('trackBreed:14'));await p.waitForFunction(()=>CTL.guide.tracked()===14&&!CTL.ui.busy);
        await train(p);assert.deepEqual(await faults(p,'.tpRoom','.tpCard,.tpName'),[],'Training at '+where);assert.ok(await p.locator('.tpPin').count());
        await p.evaluate(()=>{press('desk:4');document.querySelector('.cupMore').open=true});
        assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.cupTree')].filter(e=>e.offsetWidth).length),1,'One draw at '+where);assert.deepEqual(await faults(p,'.cupTree','.cupNode,.cupTop'),[],'Cup at '+where);
        await p.evaluate(()=>press('alumni'));await ready(p,'.alRoom');
        await p.evaluate(()=>{document.querySelector('#popup').close();press('tab:match')});await ready(p,'.tnRoom');
        assert.deepEqual(await faults(p,'.tnRoom','li span,.tnClub'),[],'Tent at '+where);
        await p.evaluate(()=>press('tab:yard'));await p.waitForFunction(()=>!CTL.ui.busy);
      }
      assert.equal(await same(p),true,'Looking changed the career.');assert.deepEqual(p.errors,[]);await p.close();
    };
    const drills=async()=>{
      const p=await open([1280,800],{calm:true}),posts=()=>p.evaluate(()=>CTL.lamplit.describe().find(r=>r.room==='.tpRoom').posts.map(({now,drilled,next})=>({now,drilled,next})));
      const truth=n=>p.evaluate(n=>{const b=CTL.ui.s.birds[CTL.ui.s.owners[0].roster[n]];return [0,1,2].map(k=>({now:CTL.total(b,k),drilled:b.drill[k]}))},n);
      await train(p);
      assert.deepEqual((await posts()).map(({now,drilled})=>({now,drilled})),await truth(0));
      assert.deepEqual((await posts()).map(x=>x.next),['','open','open']);
      const first=p.locator('.tpPost').first();
      assert.equal(await first.isDisabled(),true);assert.match(await first.innerText(),/Both drills done/);assert.doesNotMatch(await first.innerText(),/→/);
      // The racer you picked can train: somebody else steps in, and the post shows the plan.
      const [a,b]=await p.evaluate(()=>CTL.ui.s.owners[0].roster);
      await p.locator('.tpPost').nth(2).click();await p.waitForFunction(()=>!document.querySelector('#popup[open]'));
      assert.deepEqual(await p.evaluate(()=>CTL.ui.plan.drill),{bird:a,skill:2});assert.notEqual(await p.evaluate(()=>CTL.ui.plan.bird),a);
      await train(p);assert.deepEqual((await posts()).map(x=>x.next),['','open','planned']);assert.match(await p.locator('.tpPost.planned').innerText(),/Planned today/);
      // Another bird's page names whose drill it would cancel.
      await train(p,1);assert.deepEqual((await posts()).map(x=>x.next),['open','open','open']);
      assert.match(await p.locator('#popup [data-do=undrill]').innerText(),/Cancel Marmaduke Pecks’s planned drill/);
      await p.locator('#popup [data-do=undrill]').click();await p.waitForFunction(()=>!document.querySelector('#popup[open]'));assert.equal(await p.evaluate(()=>CTL.ui.plan.drill),null);
      // A drill you cannot have says why.
      await p.evaluate(()=>{const s=CTL.ui.s;s.owners[0].coins=0;s.birds[s.owners[0].roster[1]].drill=[1,1,1]});
      await train(p);assert.match(await p.locator('.tpPost').nth(1).innerText(),/Needs \d+ more coins/);
      await train(p,1);assert.equal(await p.locator('.tpPost:disabled').count(),3);assert.match(await p.locator('.tpPosts').innerText(),/All 3 drills done/);
      assert.equal(b>0,true);assert.deepEqual(p.errors,[]);await p.close();
    };
    const tent=async()=>{
      const p=await open([1280,800]);await p.evaluate(()=>press('tab:match'));await ready(p,'.tnRoom');
      const seen=await p.evaluate(()=>{const s=CTL.ui.s,d=CTL.lamplit.describe().find(r=>r.room==='.tnRoom'),them=+document.querySelector('.tnRoom').dataset.rival;return {d,plan:CTL.ui.plan.bird,theirs:s.owners[them].roster,names:[...document.querySelectorAll('.tnRoom li')].map(e=>e.innerText),truth:s.owners[them].roster.map(id=>s.birds[id].name)}});
      assert.equal(seen.d.bird,seen.plan);assert.deepEqual(seen.d.rivals,seen.theirs);assert.deepEqual(seen.names,seen.truth,'Everybody they might send is on the sheet.');
      assert.match(await p.locator('.tnRoom').innerText(),/Racer hidden until lock/);
      // Compare with another bird and that one stands in the light.
      const other=p.locator('.scout-pick:not(.active)').first(),id=+(await other.getAttribute('data-do')).split(':')[1];
      await other.click();await p.waitForFunction(id=>CTL.lamplit.describe().find(r=>r.room==='.tnRoom')?.bird===id,id);
      assert.equal(await same(p),true);assert.deepEqual(p.errors,[]);await p.close();
    };
    // The cup draw before, during and after a run, played by the game's own rules.
    const cup=async()=>{
      const p=await open([1280,800],{calm:true}),look=()=>p.evaluate(()=>{
        press('desk:4');const t=document.querySelector('.cupTree');
        return {label:t.getAttribute('aria-label'),known:t.querySelectorAll('.cupNode>.crest').length,blank:t.querySelectorAll('.cupBlank').length,mine:t.querySelectorAll('.cupNode.mine').length,through:t.querySelectorAll('.cupNode.mine.through').length,top:!!t.querySelector('.cupTop>.crest'),next:document.querySelectorAll('#popup .cupPicks button').length};
      });
      const first=await look();
      assert.deepEqual([first.known,first.blank,first.mine,first.through,first.top],[8,6,1,0,false]);assert.match(first.label,/You are in the Quarterfinal against /);
      const runs=await p.evaluate(()=>{
        const s=CTL.ui.s,out=[],C=CTL,id=s.owners[0].roster[0];
        for(let i=0;i<60&&!(out.won&&out.lost);i++){
          const t=structuredClone(s);t.seed=(Number(t.seed)||1)+i*977;t.day=1;t.birds[id].base=i%2?[9,9,9]:[1,1,1];
          let r;for(let k=0;k<3&&!r?.winner;k++){t.birds[id].pep=4;C.homeAction(t,{type:'cup',bird:id,tactic:-1});r=C.board(t).rounds.at(-1);t.day++}
          out[r.winner?'lost':'won']??=JSON.stringify(t);
        }
        return {won:out.won,lost:out.lost};
      });
      assert.ok(runs.won&&runs.lost,'No cup was both won and lost.');
      for(const [end,save] of Object.entries(runs)){
        await p.evaluate(x=>{CTL.ui.s=JSON.parse(x)},save);const n=await p.evaluate(()=>CTL.board(CTL.ui.s).rounds.length),d=await look();
        assert.equal(d.next,0);assert.equal(d.top,end==='won'||n===3);assert.equal(d.mine,end==='won'?3:n);assert.equal(d.through,end==='won'?3:n-1);
        assert.match(d.label,end==='won'?/You won the cup/:/You went out in the /);assert.equal(d.known,[0,12,14,14][n]);
      }
      assert.deepEqual(p.errors,[]);await p.close();
    };
    await Promise.all([fits(false),fits(true),drills,tent,...engine==='chromium'?[cup]:[]].map(f=>f()));
    console.log('The lamplit rooms passed in '+engine+'.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
