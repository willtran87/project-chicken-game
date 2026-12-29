// node tests/mini-weight.cjs <URL> [chromium|webkit|firefox]
// A mini game starts, builds, ends and is won to music of its own. Played in real
// time with the sound on: every part has its piece, the pieces keep to the game's
// clock, pausing and leaving are heard, and nothing here is in the way of anyone
// who wants less motion, instant results, silence or simply to start.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch(engine==='chromium'?{args:['--autoplay-policy=no-user-gesture-required']}:{});
  const open=async(prefs={})=>{
    const context=await browser.newContext({viewport:{width:1280,height:800}}),p=await context.newPage();
    p.setDefaultTimeout(25000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack||e.message));
    await p.addInitScript(prefs=>localStorage.setItem('ctl-settings-1',JSON.stringify({openAll:true,opened:true,music:true,mute:false,...prefs})),prefs);
    await p.goto(url+'#/play');await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    await p.evaluate(()=>{
      window.press=key=>{const b=document.createElement('button');b.dataset.do=key;(document.querySelector('#popup[open]')||document.body).append(b);b.click();b.remove()};
      // What was heard and seen, noted whenever it changes.
      window.parts=[];window.final=null;window.off=0;let was='',since=0;
      const look=()=>{
        const c=CTL.ui.carnival.describe(),s=CTL.score.describe(),b=CTL.bout.describe(),m=s.music;
        const now={stage:c.stage,piece:s.piece||'',moving:b?.part||'',hidden:!!document.querySelector('.opening,.tallying'),home:CTL.carried.open()};
        if(JSON.stringify(now)!==was){was=JSON.stringify(now);parts.push(now)}
        const at=c.stage==='play'?12-(720-c.tick)/60/c.rate:b?.part==='tally'?b.seconds:null;
        // A stalled page puts the two apart for a moment. What counts is how long they stay apart.
        const apart=at!=null&&at>1&&!c.paused&&m?.playing&&m.key==='music-game-'+s.piece&&Math.abs(at-m.seconds)>.3;
        if(!apart)since=0;else{since||=performance.now();window.off=Math.max(off,performance.now()-since)}
        // The finish is over in three seconds, too soon to ask about from outside.
        if(b?.part==='tally'&&b.seconds>.9&&b.seconds<2&&!final)window.final={rows:b.rows,sums:[...document.querySelectorAll('.btSum')].map(e=>e.textContent)};
        requestAnimationFrame(look);
      };look();
    });
    return p;
  };
  const idle=p=>p.waitForFunction(()=>!CTL.ui.busy);
  const start=async(p,key='worms',watch=false)=>{
    await p.evaluate(k=>press('carnival:'+k),key);
    await p.locator('[data-cv="free:'+key+'"]').click();if(watch)await p.locator('[data-cv="auto:0"]').click();
    await p.evaluate(()=>{parts.length=0});await p.locator('[data-cv="ready"]').click();
  };
  const heard=p=>p.evaluate(()=>[...new Set(parts.map(x=>x.piece).filter(Boolean))]);
  const said=p=>p.waitForFunction(()=>CTL.carried.describe()?.said,null,{timeout:45000});

  // The whole game, left to run.
  const whole=async()=>{
    const p=await open();await start(p,'worms',true);
    await said(p);
    // Level birds show the same number, whoever turns out to have won.
    const {rows,sums}=await p.evaluate(()=>final),running=sums.filter(x=>!rows.some(r=>r.score===x));
    assert.equal(sums.length,4);assert.ok(new Set(running).size<=1,'level: '+sums);
    assert.ok(sums.every(x=>+x<=Math.max(...rows.map(r=>+r.score))),'nobody counts past the winner: '+sums);
    const parts=await p.evaluate(()=>parts),won=parts.at(-1).piece;
    assert.deepEqual(await heard(p),['open','run-worms','tally',won]);assert.match(won,/^(win|carry)$/);
    assert.ok(parts.some(x=>x.moving==='opening'&&x.stage==='count'&&x.hidden),'the name is mown with nothing over it');
    assert.ok(parts.some(x=>x.stage==='count'&&!x.moving),'then it counts down');
    assert.ok(parts.filter(x=>x.stage==='play').every(x=>!x.hidden),'and nothing is hidden during the game');
    assert.equal(rows.filter(r=>r.won&&r.share===1).length>=1,true,'the winner goes the whole way');
    assert.ok(rows.every(r=>r.won===(r.share===1)&&r.share>=0),JSON.stringify(rows));
    const off=await p.evaluate(()=>window.off);assert.ok(off<1500,'the music was off the game for '+Math.round(off)+' ms');
    await p.locator('#carried .chMore').click();
    await p.waitForFunction(()=>!CTL.score.describe().piece);
    assert.deepEqual(p.errors,[]);await p.context().close();
  };
  // Pausing silences it, and it carries on from there. Leaving gives the place its own music back.
  const breaks=async()=>{
    const p=await open();await start(p,'tug');
    await p.waitForTimeout(900);await p.keyboard.press('Enter');
    await p.waitForFunction(()=>!CTL.bout.describe());
    assert.equal(await p.evaluate(()=>CTL.ui.carnival.describe().stage),'count','a press skips the name, not the countdown');
    await p.waitForFunction(()=>CTL.ui.carnival.describe().stage==='play'&&CTL.score.describe().music?.playing);
    await p.waitForTimeout(700);await p.locator('[data-cv="pause"]').click();
    await p.waitForFunction(()=>!CTL.score.describe().music);
    const tick=await p.evaluate(()=>CTL.ui.carnival.describe().tick);
    await p.locator('[data-cv="resume"]').click();
    await p.waitForFunction(()=>CTL.score.describe().music?.playing);
    assert.ok(await p.evaluate(t=>CTL.score.describe().music.seconds>t/60-.4,tick),'the tune goes on, it does not start over');
    await p.locator('[data-cv="pause"]').click();await p.locator('[data-cv="leave"]').click();
    await p.waitForFunction(()=>!CTL.score.describe().piece);
    assert.equal(await p.evaluate(()=>!!CTL.bout.describe()),false);
    assert.deepEqual(p.errors,[]);await p.context().close();
  };
  // Less motion and instant results: no name to sit through and no running, but the music still turns.
  const still=async prefs=>{
    const label=JSON.stringify(prefs),p=await open(prefs);await start(p,'worms',true);
    await p.locator('[data-cv="skip"]').click();
    await said(p);
    assert.equal(await p.evaluate(()=>parts.some(x=>x.moving||x.hidden)),false,label);
    assert.match(await p.evaluate(()=>CTL.score.describe().piece),/^(win|carry)$/,label);
    assert.deepEqual(p.errors,[]);await p.context().close();
  };
  // Silence stays silent, and the game does not wait for a tune nobody hears.
  const quiet=async()=>{
    const p=await open({mute:true});await start(p,'flight',true);
    await p.waitForFunction(()=>CTL.ui.carnival.describe().stage==='play');
    assert.equal(await p.evaluate(()=>CTL.score.describe().music),null);assert.equal(await p.evaluate(()=>CTL.score.audible()),false);
    // A press cuts the finish short, wherever the keyboard was when the buttons went.
    await p.waitForFunction(()=>CTL.bout.describe()?.seconds>.9&&CTL.bout.describe().part==='tally',null,{timeout:45000});
    await p.keyboard.press('Space');assert.equal(await p.evaluate(()=>CTL.bout.describe()),null);
    await p.waitForFunction(()=>CTL.carried.open());
    assert.deepEqual(p.errors,[]);await p.context().close();
  };
  // A coached event waits for you to its own music, which fills out toward the last call.
  const coached=async()=>{
    const p=await open();
    await p.evaluate(()=>press('wormWars'));await idle(p);
    await p.evaluate(()=>{parts.length=0});
    await p.locator('#popup [data-do^="wormPractice:"]').first().click();
    await p.waitForFunction(()=>CTL.bout.describe()?.part==='opening');
    assert.equal(await p.evaluate(()=>CTL.bout.describe().name),'Worm Wars');
    for(let i=0;i<14&&!await p.evaluate(()=>CTL.carried.open()||!!CTL.bout.ending());i++){
      await p.locator('#popup .mwCall:not([disabled])').first().click();await idle(p);
      await p.waitForTimeout(120);
      await p.evaluate(()=>document.querySelector('#popup [data-do$="Skip"]')?.click());await idle(p);
    }
    await said(p);
    const all=(await heard(p));
    assert.deepEqual(all.filter(x=>/^(open|wait)/.test(x)),['open','wait-0','wait-1','wait-2']);
    assert.match(all.at(-1),/^(win|carry)$/);
    assert.deepEqual(p.errors,[]);await p.context().close();
  };
  try{
    // These play in real time, so not all at once.
    const began=Date.now(),part=(name,run)=>run.then(()=>console.log('PASS',engine,name,Math.round((Date.now()-began)/1000)+' s'),e=>{e.message=name+': '+e.message;throw e});
    await Promise.all([part('a whole game',whole()),part('silence',quiet()),part('less motion',still({calm:true}))]);
    await Promise.all([part('pausing and leaving',breaks()),part('a coached event',coached()),part('instant results',still({instant:true}))]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
