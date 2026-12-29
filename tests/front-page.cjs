// node tests/front-page.cjs <URL> [chromium|webkit|firefox]
// The Daily Cluck in print: the photograph shows the birds in the story, the
// results are the league's own, every race can be watched, and it fits.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
const all=engine==='chromium',sizes=all?[[1440,900],[1920,1080],[1024,768],[844,390],[390,844],[320,568]]:[[1440,900],[390,844]];
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const open=async(size,prefs={})=>{
    const p=await browser.newPage({viewport:{width:size[0],height:size[1]}});
    p.setDefaultTimeout(25000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack||e.message));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.addInitScript(prefs=>localStorage.setItem('ctl-settings-1',JSON.stringify({openAll:true,...prefs})),prefs);
    await p.goto(url+'#/play');await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    await p.evaluate(()=>{
      const C=CTL,s=C.create('Print3'),o=s.owners[0],run=(type,f={})=>C.transact(s,{type,...f}),days=[JSON.stringify(s)];
      for(let d=1;d<=8;d++){
        const f=C.matchOf(s.fixtures),foe=s.owners[C.opponent(f)],next=d<7?C.matchOf(s.schedule[d]).course:6,plan=C.aiMorning(s,o,foe,f.course,next);
        run('lock',{plan});run('compete',{tactic:C.aiWhistle(s,o,s.birds[plan.bird],s.birds[s.lineups[foe.id].bird],f.course,next)});run('next');
        if(s.phase==='sell'){run('list',{list:null});run('settle',{bid:null});run('leave')}
        days.push(JSON.stringify(s));
      }
      window.press=key=>{const b=document.createElement('button');b.dataset.do=key;document.querySelector('#popup').open?document.querySelector('#popup').append(b):document.body.append(b);b.click();b.remove()};
      window.read=(day,key='news')=>{document.querySelector('#popup').close();C.ui.s=JSON.parse(days[day-1]);press(key)};
      window.unread=day=>JSON.stringify(C.ui.s)===days[day-1];
    });
    return p;
  };
  const printed=p=>p.waitForFunction(()=>{const c=document.querySelector('.prPhoto canvas');if(!c||c.width<60)return false;
    const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,inks=new Set();for(let i=0;i<d.length;i+=4)inks.add(d[i]<<16|d[i+1]<<8|d[i+2]);return inks.size>=3});
  const faults=p=>p.evaluate(()=>{
    const out=[],box=e=>e.getBoundingClientRect(),page=document.querySelector('.press'),r=box(page);
    if(page.scrollWidth>page.clientWidth+1)out.push('scrolls sideways');
    const parts=[...page.querySelectorAll('h3,h4,p,figcaption,button,strong,.prMast small,.prResults span,.prResults b')].filter(e=>e.getClientRects().length);
    for(const e of parts){const a=box(e),name=e.textContent.trim().slice(0,24);
      if(a.left<r.left-2||a.right>r.right+2)out.push('leaves the page: '+name);
      if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')out.push('spills: '+name)}
    for(const b of page.querySelectorAll('.prResults button'))if(box(b).height<44)out.push('too small to press: '+b.textContent.trim());
    for(const m of page.querySelectorAll('.prScore'))if(m.getClientRects().length>1)out.push('a score breaks: '+m.textContent);
    const shut=document.querySelector('#popup[open] .dialogHead .ib'),head=page.querySelector('.prMast strong');
    if(shut&&head){const a=box(shut),range=document.createRange();range.selectNodeContents(head);const b=range.getBoundingClientRect();if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)out.push('the close button covers the name')}
    return out;
  });
  // The side of the page, beside what the career says.
  const column=p=>p.evaluate(()=>{
    const C=CTL,s=C.ui.s,mine=s.owners[0],same=id=>s.owners[id].div===mine.div,day=Math.max(0,...s.matches.map(m=>m.day));
    const said=[...document.querySelectorAll('.prResults button')].map(b=>[b.dataset.do,...[...b.children].map(e=>e.textContent)]);
    const rule=s.matches.filter(m=>m.day===day&&(same(m.a)||same(m.b))).map(m=>{const flip=!m.b;return ['watch:'+m.id,s.owners[flip?m.b:m.a].farm,String(flip?3-m.score:m.score),s.owners[flip?m.a:m.b].farm,String(flip?m.score:3-m.score)]});
    const f=C.matchOf(s.day<=7?s.schedule[s.day-1]:s.fixtures);
    return {said,rule,next:document.querySelector('.prNext')?.innerText.replace(/\s+/g,' ')||'',foe:f&&s.owners[C.opponent(f)].farm,course:f&&C.courseNames[f.course],farm:mine.farm};
  });
  try{
    const fits=(list,big)=>async()=>{
      const p=await open(list[0],{calm:true,big});
      for(const [width,height] of list)for(const [day,key] of [[1,'news'],[5,'news'],[8,'league:paper']]){
        await p.setViewportSize({width,height});await p.waitForFunction(w=>innerWidth===w,width);
        await p.evaluate(([d,k])=>read(d,k),[day,key]);await printed(p);
        assert.deepEqual(await faults(p),[],width+'x'+height+(big?' larger text':'')+' day '+day+' '+key);
      }
      assert.deepEqual(p.errors,[]);await p.close();
    };
    const truth=async()=>{
      const p=await open([1440,900]);
      for(const day of [1,2,6,8,9]){
        await p.evaluate(d=>read(d),day);await printed(p);
        const c=await column(p);
        assert.deepEqual(c.said.slice().sort(),c.rule.slice().sort(),'day '+day);
        if(day>1)assert.ok(c.said[0].includes(c.farm),'Your own race comes first.');
        if(day<9){assert.match(c.next,/^Racing today/);assert.ok(c.next.includes(c.farm+' v '+c.foe)&&c.next.includes(c.course),c.next)}else assert.equal(c.next,'');
        assert.equal(await p.evaluate(d=>unread(d),day),true,'Reading changes nothing.');
        assert.doesNotMatch(await p.locator('.press').innerText(),/undefined|NaN|\[object/);
        assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.press .storyRow small,.press .ctlLeadBody p')].filter(e=>/\d–\d/.test(e.textContent)&&!e.querySelector('.prScore')).length),0,'Every score stays on one line.');
      }
      // A race in the results plays, and the lead story still has its own buttons.
      await p.evaluate(()=>read(5));const first=p.locator('.prResults button').first();assert.match(await first.getAttribute('aria-label'),/^Watch /);
      await first.click();await p.waitForFunction(()=>CTL.ui.playing()||CTL.ui.tab==='match');
      assert.deepEqual(p.errors,[]);await p.close();
    };
    const jobs=[truth,fits(sizes,false),...(all?[fits(sizes,true)]:[])];
    await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()()}));
    console.log('PASS',engine,'front page: photograph, results, fixtures, replays, '+sizes.length+' windows');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
