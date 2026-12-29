// node tests/presses.cjs <URL> [chromium|webkit|firefox]
// A press does what the player meant by it. The key that skips an opening is not
// also the first call, whoever was still tapping at the end sees the result, and
// Escape on the farm leaves the day's plan alone.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const faults=[];
  const opener=mine=>async(prefs={},context={})=>{
    const p=await(await browser.newContext({viewport:{width:1280,height:800},...context})).newPage();mine.push(p);
    p.setDefaultTimeout(25000);p.on('pageerror',e=>faults.push(e.stack||e.message));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.addInitScript(prefs=>localStorage.setItem('ctl-settings-1',JSON.stringify({openAll:true,opened:true,mute:true,...prefs})),prefs);
    await p.goto(url+'#/play');await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    await p.evaluate(()=>{window.press=key=>{const b=document.createElement('button');b.dataset.do=key;(document.querySelector('#popup[open]')||document.body).append(b);b.click();b.remove()}});
    return p;
  };
  const idle=p=>p.waitForFunction(()=>!CTL.ui.busy);
  const opening=p=>p.waitForFunction(()=>CTL.bout.describe()?.part==='opening'&&CTL.bout.describe().seconds>.15);
  const jobs={
    async 'skipping the name is not a call'(open){
      const p=await open();
      for(const [event,enter,key] of [['wormWars','wormEnter','Space'],['tug','tugEnter','Enter'],['relayRace','relayRaceEnter','Space'],['obstacles','obstacleEnter','Enter']]){
        await p.evaluate(event=>press(event),event);await idle(p);
        const go=p.locator('#popup [data-do^="'+enter+'"]').first();
        await go.focus();await p.keyboard.press('Enter');await opening(p);
        const before=JSON.stringify(await p.evaluate(()=>CTL.ui.s.board));
        await p.keyboard.down(key);await p.keyboard.down(key);await p.keyboard.up(key);await idle(p);await p.waitForTimeout(120);
        assert.equal(await p.evaluate(()=>CTL.bout.describe()),null,event+': '+key+' skips the opening');
        assert.equal(JSON.stringify(await p.evaluate(()=>CTL.ui.s.board)),before,event+': and makes no call');
        assert.ok(await p.evaluate(()=>document.querySelector('#popup').open));
        await p.evaluate(()=>press('close'));await idle(p);
      }
    },
    async 'a tap that skips lands on nothing'(open){
      const p=await open({},{viewport:{width:390,height:844},hasTouch:true});
      await p.evaluate(()=>press('wormWars'));await idle(p);
      await p.locator('#popup [data-do^="wormEnter"]').first().tap();await opening(p);
      const at=await p.evaluate(()=>{const r=document.querySelector('#popup [data-do^="wormCall:"]:not([disabled])').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]});
      await p.touchscreen.tap(...at);await idle(p);await p.waitForTimeout(120);
      assert.deepEqual(await p.evaluate(()=>[CTL.bout.describe(),CTL.ui.s.board.worms.orders.length]),[null,0]);
      await p.touchscreen.tap(...at);await p.waitForFunction(()=>CTL.ui.s.board.worms.orders.length===1);
      await p.evaluate(()=>press('close'));await idle(p);
      // The score card is a button too, and hands the bird over.
      await p.evaluate(()=>press('carnival:tug'));await p.locator('[data-cv="free:tug"]').click();await p.locator('[data-cv="ready"]').click();await opening(p);
      const auto=()=>p.evaluate(()=>CTL.ui.carnival.describe().players[0].auto),was=await auto();
      const card=await p.evaluate(()=>{const r=document.querySelector('[data-cv="live:0"]').getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return [x,y,!document.elementFromPoint(x,y).closest('[data-cv]')]});
      // Only while the wheat is over it. Where it can be seen, it is a button.
      if(card[2]){await p.touchscreen.tap(card[0],card[1]);await p.waitForTimeout(120);assert.equal(await auto(),was)}
    },
    async 'taking your bird back keeps it'(open){
      const p=await open();
      await p.evaluate(()=>press('carnival:flight'));await p.locator('[data-cv="auto:0"]').click();await p.locator('[data-cv="free:flight"]').click();await p.locator('[data-cv="ready"]').click();
      await p.waitForFunction(()=>CTL.ui.carnival.describe().stage==='play');await p.locator('[data-cv="live:0"]').click();
      const auto=()=>p.evaluate(()=>CTL.ui.carnival.describe().players[0].auto);
      assert.equal(await auto(),false);
      for(let i=0;i<3;i++){await p.keyboard.press('Space');await p.waitForTimeout(50);assert.equal(await auto(),false,'Space plays, and presses nothing else')}
    },
    async 'whoever is still tapping sees the result'(open){
      await Promise.all([true,false].map(async free=>{
        const p=await open({calm:true});
        await p.evaluate(free=>press(free?'carnival:tug':'carnival'),free);
        await p.locator(free?'[data-cv="free:tug"]':'[data-cv="start"]').first().click();await p.locator('[data-cv="ready"]').click();
        await p.waitForFunction(()=>CTL.ui.carnival.describe().stage==='play');
        // The clock is not wound by hand here: that is for tests, and shows results at once.
        const round=await p.evaluate(()=>{
          const look=()=>CTL.carried.open()||['result','final'].includes(CTL.ui.carnival.describe()?.stage)?window.landed=performance.now():requestAnimationFrame(look);look();
          return CTL.ui.carnival.describe().round;
        });
        await p.keyboard.down('Space');
        for(let i=0;i<400&&await p.evaluate(()=>CTL.ui.carnival.describe().stage==='play');i++){await p.keyboard.up('Space');await p.waitForTimeout(50);await p.keyboard.down('Space')}
        const kept=async why=>{
          const seen=await p.evaluate(()=>({win:CTL.carried.open(),stage:CTL.ui.carnival.describe().stage,round:CTL.ui.carnival.describe().round}));
          assert.equal(seen.round,round,why);if(free)assert.ok(seen.win,'the win is still there '+why);else assert.equal(seen.stage,'result','so are the standings '+why);
        };
        // A quick tap, as quick as the page itself can make one.
        const quick=await p.evaluate(()=>{const b=document.activeElement;if(performance.now()-window.landed>300||!b?.matches('button'))return false;for(const type of ['keydown','keyup'])b.dispatchEvent(new KeyboardEvent(type,{key:' ',code:'Space',bubbles:true,cancelable:true}));if(b.closest('#carried'))b.click();return true});
        await kept('after a quick tap'+(quick?'':' (too late to try)'));
        // Whoever holds the key for a second, and then lets go.
        for(let i=0;i<14;i++){await p.keyboard.down('Space');await p.waitForTimeout(60)}
        await p.keyboard.up('Space');await p.waitForTimeout(150);await kept('after letting go');
        await p.waitForTimeout(300);
        if(free){await p.keyboard.press('Enter');await p.waitForFunction(()=>!CTL.carried.open())}
        else{await p.locator('[data-cv="next"]').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>CTL.ui.carnival.describe().stage==='brief')}
      }));
    },
    async 'a rope match level on points says why'(open){
      const p=await open();
      const g=await p.evaluate(()=>{
        const C=CTL,D=C.carnival,s=C.create('tie126');C.transact(s,{type:'medalEnter',season:1,key:'tug',ids:[1,2]});
        const g=C.medals.game(s,'tug',[true]);D.start(g);D.advance(g,D.limit);C.transact(s,{type:'medalFinish',season:1,key:'tug',round:0,tape:g.tape});
        s.revision=C.ui.s.revision;C.ui.s=s;C.ui.olympics.scorecard('tug');
        const look=()=>{const b=C.bout.describe();if(b?.part==='tally')window.seen=b.rows;else requestAnimationFrame(look)};look();
        C.ui.carnival.official('tug',[true],2);
        const last=C.medals.game(s,'tug',[true]);D.start(last);D.advance(last,D.limit);
        return {scores:[D.teamScore(last,0),D.teamScore(last,1)],won:C.medals.won(last)};
      });
      assert.equal(g.scores[0],g.scores[1]);
      await p.waitForFunction(()=>window.seen,null,{timeout:40000});
      const rows=await p.evaluate(()=>window.seen);
      assert.deepEqual(rows.map(r=>r.won),[g.won,!g.won],'only one side runs on');
      assert.match(rows.find(r=>r.won).name,/more grip left/);
      await p.waitForFunction(()=>CTL.carried.open());
      await p.evaluate(()=>{document.querySelector('#carried').close();document.querySelector('#carried')?.remove()});
    },
    async 'two teams win or lose, and never share it'(open){
      const p=await open({calm:true}),seen=new Set();
      for(let i=0;i<8&&seen.size<2;i++){
        await p.evaluate(()=>press('carnival:tug'));await p.locator('[data-cv="free:tug"]').click();await p.locator('[data-cv="ready"]').click();
        if(i%2)await p.evaluate(()=>{const add=CTL.carnival.advance;window.back=add;CTL.carnival.advance=(s,n)=>{if(!s.fixed){s.fixed=1;for(const q of s.players)if(!q.team)q.skills=[14,14,14]}return add(s,n)}});
        await p.evaluate(()=>{for(let k=0;k<40&&CTL.ui.carnival.describe().stage!=='final';k++)advanceTime(2000)});
        await p.waitForFunction(()=>CTL.carried.open());
        const {title,heading,rows}=await p.evaluate(()=>({title:CTL.carried.describe().title||document.querySelector('#carried h1').textContent,heading:document.querySelector('.cvFreeWin h3').textContent.trim(),rows:[...document.querySelectorAll('.cvRow')].map(r=>({mine:r.querySelector('small').textContent.split(' ')[0],name:r.querySelector('b').textContent}))}));
        const drawn=rows.every(r=>r.mine==='Drew'),mine=await p.evaluate(()=>document.querySelectorAll('.cvRow').length&&CTL.ui.carnival.describe().players[0].name),won=rows.find(r=>r.name.includes(mine))?.mine==='Won';
        assert.equal(title,drawn?'A draw':won?'Your team wins':'Their team wins');assert.ok(heading.startsWith(title),heading);seen.add(title);
        await p.evaluate(()=>{if(window.back)CTL.carnival.advance=back;document.querySelector('#carried .chMore').click()});await p.waitForTimeout(700);
        await p.evaluate(()=>{const c=document.querySelector('#carried');if(c){c.close();c.remove()}});await p.reload();await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
        await p.evaluate(()=>{window.press=key=>{const b=document.createElement('button');b.dataset.do=key;document.body.append(b);b.click();b.remove()}});
      }
      await p.evaluate(()=>press('carnival'));await p.locator('[data-cv="start"]').click();
      const hint=await p.locator('.cvHint').first().textContent(),key=await p.evaluate(()=>CTL.ui.carnival.describe().key||CTL.ui.carnival.describe().event);
      assert.match(hint,key==='tug'?/Winners move 4 spaces and losers 2/:/Place 1st to 4th/);
    },
    async 'Escape keeps the plan, and Tab goes on from the new screen'(open){
      const p=await open({calm:true,instant:true});
      const plan=()=>p.evaluate(()=>JSON.stringify([CTL.ui.plan,CTL.ui.tactic]));
      await p.evaluate(()=>{const s=CTL.ui.s,other=s.owners[0].roster.find(b=>b!==CTL.ui.plan.bird);CTL.ui.plan.drill={bird:CTL.ui.plan.bird,stat:1};CTL.ui.plan.bird=other});
      let was=await plan();await p.keyboard.press('Escape');await p.keyboard.press('Escape');assert.equal(await plan(),was,'on the farm');
      await p.evaluate(()=>{CTL.ui.plan.drill=null});
      const step=async rule=>{const b=p.locator(rule).first();await b.focus();await p.keyboard.press('Enter');await idle(p);await p.waitForTimeout(120)};
      const near=()=>p.evaluate(()=>{const a=document.activeElement;return a===document.body?'nowhere':a.closest('main,dialog')?'here':a.className});
      await step('#app [data-do="lock"]');
      if(await p.evaluate(()=>document.querySelector('#popup').open)){await p.evaluate(()=>press('lockAnyway'));await idle(p)}
      assert.equal(await p.evaluate(()=>CTL.ui.s.phase),'lineup');assert.equal(await near(),'here','after locking in');
      await p.locator('#app [data-do^="planHeat:"]:not([disabled])').first().click();was=await plan();assert.ok(await p.evaluate(()=>CTL.ui.tactic>=0));
      await p.keyboard.press('Escape');assert.equal(await plan(),was,'on the race plan');
      await step('#app [data-do="compete"]');assert.equal(await near(),'here','after the race starts');
    }
  };
  const only=process.env.ONLY,list=Object.entries(jobs).filter(([name])=>!only||name.includes(only));
  // Three at a time, since each is mostly waiting for a game to be played.
  const queue=list.slice(),bad=[];
  await Promise.all([0,1,2].map(async()=>{for(let j;j=queue.shift();){const from=Date.now(),mine=[];try{await j[1](opener(mine));console.log('ok '+j[0]+' '+Math.round((Date.now()-from)/1000)+' s')}catch(e){bad.push(j[0]);console.log('FAIL '+j[0]+'\n'+(e.stack||e).toString().split('\n').slice(0,14).join('\n'))}
    // Every open game goes on drawing.
    for(const p of mine)await p.context().close().catch(()=>{});}}));
  assert.deepEqual(faults,[]);await browser.close();
  if(bad.length)process.exitCode=1;else console.log('PASS '+engine);
})().catch(e=>{console.error(e);process.exit(1)});
