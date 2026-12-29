// node tests/side-modes.cjs <URL> [chromium|webkit|firefox]
// What happens around a career: challenge links, settings from the keyboard, the
// Daily Cup, codes to share, notes from the coach and news you have read.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const open=async(prefs={},hash='#/play')=>{
    const p=await browser.newPage({viewport:{width:1280,height:800}});
    p.setDefaultTimeout(20000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack||e.message));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.addInitScript(prefs=>{if(!localStorage.getItem('ctl-settings-1'))localStorage.setItem('ctl-settings-1',JSON.stringify({calm:true,...prefs}))},prefs);
    await p.goto(url+hash);await p.waitForFunction(hash=>window.CTL?.ui&&!CTL.ui.busy&&(hash!=='#/play'||CTL.ui.s),hash);
    await p.evaluate(()=>{window.press=key=>{const b=document.createElement('button');b.dataset.do=key;(document.querySelector('#popup[open]')||document.body).append(b);b.click();b.remove()}});
    return p;
  };
  const idle=p=>p.waitForFunction(()=>!CTL.ui.busy);
  const press=async(p,key)=>{await p.evaluate(key=>press(key),key);await idle(p)};
  const focused=p=>p.evaluate(()=>document.activeElement?.dataset?.do||document.activeElement?.id||document.activeElement?.tagName);
  const popup=p=>p.locator('#popup');
  const farms=(p,list)=>p.evaluate(async list=>{for(const [slot,seed,mode] of list){const s=mode?CTL.modes.create?.(mode,seed)||CTL.create(seed):CTL.create(seed);s.owners[0].farm='Farm '+slot;const old=await CTL.storage.read(slot);await CTL.storage.write(slot,s,old?.revision||0)}},list);
  const done=async p=>{assert.deepEqual(p.errors,[]);await p.close()};
  try{
    // A challenge link works in a game that is already open.
    const link=async()=>{
      const p=await open();
      await p.evaluate(()=>{location.hash='#/?seed=Willow-13&mode=ironman'});
      await p.waitForSelector('#popup[open] #new');await idle(p);
      assert.equal(await p.locator('#seed').inputValue(),'Willow-13');assert.equal(await p.locator('[name=mode]:checked').inputValue(),'ironman');
      assert.match(await popup(p).innerText(),/Start in slot 2/);assert.doesNotMatch(await popup(p).innerText(),/replac/i);
      assert.ok(!/seed=/.test(await p.evaluate(()=>location.hash)),'The address goes back to where you were.');
      // With every slot in use, you say which farm makes room.
      await press(p,'close');await farms(p,[[2,'Two'],[3,'Three']]);
      await p.evaluate(()=>{location.hash='#/?seed=Willow-13&mode=crown'});
      await p.waitForSelector('#popup[open] [data-do="challengeSlot:3"]');await idle(p);
      assert.equal(await p.locator('#popup [data-do^="challengeSlot:"]').count(),3);
      await p.locator('[data-do="challengeSlot:3"]').click();await p.waitForSelector('#popup[open] #new');await idle(p);
      assert.match(await popup(p).innerText(),/Starting over replaces Farm 3 in slot 3/);assert.equal(await p.locator('#seed').inputValue(),'Willow-13');
      await done(p);
      // From the title screen too.
      const q=await open({opened:true},'#/title');await q.waitForSelector('.beginGame');
      await q.evaluate(()=>{location.hash='#/?seed=Willow-13'});await q.waitForSelector('#popup[open] #new');await done(q);
    };
    // A switch pressed with the keyboard keeps the focus, so Enter twice is on and off.
    const keyboard=async()=>{
      const p=await open();await press(p,'settings');
      for(const key of ['pref:mute','pref:big','coachNotes']){
        await p.locator('#popup [data-do="'+key+'"]').focus();
        for(let i=0;i<2;i++){await p.keyboard.press('Enter');await p.waitForTimeout(60);await idle(p);assert.equal(await focused(p),key);assert.equal(await popup(p).evaluate(d=>d.open),true)}
      }
      // The coach can come back once it was hidden.
      await p.evaluate(()=>{CTL.ui.prefs.guideOff=true});assert.equal(await p.evaluate(()=>CTL.guide.banner(CTL.ui.s)),'');
      await press(p,'settings');await p.locator('#popup [data-do="coachNotes"]').click();await idle(p);
      assert.match(await p.evaluate(()=>CTL.guide.banner(CTL.ui.s)),/Hide coach/);
      await done(p);
    };
    // The cup counts when its third race ends, once, whatever happens next.
    const cup=async()=>{
      const p=await open({openAll:true});await press(p,'daily');
      const best=()=>p.evaluate(()=>CTL.cup.getBest(CTL.cup.utcDate()));
      for(let i=0;i<3;i++){
        assert.equal(await best(),null);
        await p.locator('#popup [data-do="cup:run"]').focus();await p.keyboard.press('Enter');await p.waitForSelector('#popup [data-do="cup:next"]');await idle(p);
        assert.equal(await focused(p),'cup:next','Focus moves on to the next button.');
        if(i<2){await p.keyboard.press('Enter');await p.waitForSelector('#popup [data-do="cup:run"]');await idle(p);assert.equal(await focused(p),'cup:run')}
      }
      const first=await best();assert.equal(first?.attempts,1,'The third result counts at once.');
      await p.locator('#popup [data-do="cup:next"]').click();await p.waitForFunction(()=>!CTL.ui.busy&&document.querySelector('.cup-summary'));
      assert.deepEqual(await best(),first,'The summary does not count it again.');
      await done(p);
    };
    // Each farm has its own news and its own notes.
    const farmsApart=async()=>{
      const p=await open();
      await p.evaluate(async()=>{const old=Date.now()-5*3600e3;for(const slot of [1,2]){const s=CTL.create('News'+slot);s.savedAt=old;const was=await CTL.storage.read(slot);await CTL.storage.write(slot,s,was?.revision||0)}});
      const read=[];
      for(const slot of [1,2]){
        await p.evaluate(slot=>localStorage.setItem('ctl-slot-check',slot),slot);
        const shown=await p.evaluate(async slot=>{const s=await CTL.storage.read(slot);return s.news.map(n=>n.id)},slot);
        await press(p,'load:'+slot);await press(p,'league:paper');
        read.push(await p.evaluate(()=>CTL.ui.prefs.read));assert.ok(shown.length);
      }
      assert.ok(read[1].some(k=>k.startsWith('1/News1/'))&&read[1].some(k=>k.startsWith('2/News2/')),JSON.stringify(read[1]));
      const notes=await p.evaluate(()=>{
        const out=[],s=CTL.ui.s,at=s.season;s.season=3;
        out.push(/Got it/.test(CTL.guide.milestoneBanner(s)));CTL.guide.dismissMilestone('season3-desk');out.push(/season3-desk/.test(CTL.guide.milestoneBanner(s)));
        const seed=s.seed;s.seed='Another';out.push(/season3-desk/.test(CTL.guide.milestoneBanner(s)));
        s.season=9;out.push(/season3-desk/.test(CTL.guide.milestoneBanner(s)));s.seed=seed;s.season=at;return out;
      });
      assert.deepEqual(notes,[true,false,true,false],'A note shows once on every farm, and not years later.');
      await done(p);
    };
    // Nothing is offered that would only refuse.
    const offers=async()=>{
      const p=await open();
      assert.equal(await p.evaluate(()=>/data-do="(daily|circuit)"/.test(CTL.ui.quick.menu())),false);
      await p.evaluate(()=>{CTL.ui.prefs.openAll=true});
      assert.equal(await p.evaluate(()=>/data-do="daily"/.test(CTL.ui.quick.menu())),true);
      // Breeder's Ironman has no Hatchery, so the Coop page does not send you there.
      const coop=async()=>{for(const key of ['tab:yard','tab:market','station:1']){await press(p,key);await p.waitForFunction(()=>!CTL.ui.busy&&!CTL.county.describe()?.travelling)}return p.locator('#counter').innerText()};
      assert.match(await coop(),/Hatchery/);await p.evaluate(()=>{CTL.ui.s.mode='ironman'});
      const closed=await coop();assert.doesNotMatch(closed,/Hatchery/);assert.match(closed,/Pasture/);
      await p.reload();await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
      await p.locator('#importer').setInputFiles({name:'notes.txt',mimeType:'text/plain',buffer:Buffer.from('not json')});
      await p.waitForFunction(()=>/not a Chicken League save/.test(document.querySelector('#toast').textContent));
      await done(p);
    };
    // A code is as strong as the bird, and a replay names the call that was made.
    const codes=async()=>{
      const p=await open();
      const r=await p.evaluate(()=>{
        const C=CTL,N=C.social,s=C.ui.s,all=b=>[0,1,2].map(i=>C.total(b,i)),out={birds:[],sides:[]};
        for(const id of s.owners[0].roster){
          const b=s.birds[id];out.birds.push([all(b),all(N.importBird(N.exportBird(b,'Farm')))]);
          const medal={...structuredClone(b),podium:{xp:[6,2,0],medals:[1,0,0]}},code=N.exportBird(medal,'Farm'),back=N.importBird(code);out.birds.push([all(medal),all(back)]);
          const m=N.spar(b,N.importBird(N.exportBird(b,'Farm')),0,-1,'x');out.even=(out.even||[]).concat(m.p);
        }
        // A bird with nothing extra makes the same code as before.
        const plain={...structuredClone(s.birds[1]),podium:undefined,knack:undefined};out.length=JSON.parse(atob(N.exportBird(plain,'Farm').split('-')[1].replace(/-/g,'+').replace(/_/g,'/'))).length;
        const base={course:0,season:1,day:2,p:[50,50,50],rolls:[10,90,10],names:['Ann','Bob'],farms:['A','B'],rules:2,birds:[s.birds[1],s.birds[2]]};
        for(const m of [{a:0,b:1,wa:1,wb:0,signal:1,rivalSignal:3},{a:4,b:0,wa:1,wb:0,signal:1,rivalSignal:3},{a:0,b:1,wa:0,wb:-1}]){
          const back=N.importReplay(N.exportReplay({...base,...m}));out.sides.push([back.signal||0,back.rivalSignal||0,...[...N.renderReplaySummary(back).matchAll(/<b>([A-Z]\w+)( \w+ · Heat \d| *)<\/b>/g)].map(x=>x[1])]);
        }
        return out;
      });
      for(const [a,b] of r.birds)assert.deepEqual(b,a);
      assert.ok(r.even.every(v=>v===50),'A bird against its own code is even: '+r.even);
      assert.equal(r.length,12);
      const names=await p.evaluate(()=>CTL.signals.map(x=>x[0]));
      assert.deepEqual(r.sides,[[1,3,names[1],names[3]],[3,1,names[3],names[1]],[0,0,names[0],'Coast']]);
      // Every tip is true of its own day.
      const wrong=await p.evaluate(()=>{const out=[];for(let d=0;d<730;d++){
        const date=new Date(Date.UTC(2026,11,1)+d*864e5).toISOString().slice(0,10),courses=CTL.cup.buildTrial(date).fixtures.map(f=>f.course),t=CTL.modes.cupTheme(courses),n=t.skillCounts,top=n.filter(v=>v===Math.max(...n)).length===1?n.indexOf(Math.max(...n)):-1;
        if(/Flair/.test(t.tip)&&top!==2||/Dash/.test(t.tip)&&top!==0||/Forage/.test(t.tip)&&top!==1||/decides most/.test(t.tip)&&Math.max(...n)<5||/Nobody loses/.test(t.tip))out.push(date+' '+n+' '+t.tip);
      }return out});
      assert.deepEqual(wrong,[]);
      await done(p);
    };
    await Promise.all([link,keyboard,cup,farmsApart,offers,codes].map(f=>f()));
    console.log('Links, settings, cup, codes, notes and news passed in '+engine+'.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
