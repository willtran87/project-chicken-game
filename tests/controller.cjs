// Plays with a pretend controller, then with the keyboard alone. Every move is a real press.
const pw=require('playwright'),assert=require('node:assert/strict'),P=require('./lib/controller.cjs');
const [,,url,engine='chromium',only='']=process.argv;
const at=(b,options={})=>b.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce',...options});
const idle=pg=>pg.waitForFunction(()=>!CTL.ui.busy);
const frames=(pg,n=8)=>pg.evaluate(n=>__frames(n),n);
const info=pg=>pg.evaluate(()=>{const p=document.getElementById('popup');return {season:CTL.ui.s.season,day:CTL.ui.s.day,phase:CTL.ui.s.phase,tab:CTL.ui.tab,
  playing:!!CTL.ui.playing(),box:p.open?document.getElementById('dialog-title')?.textContent||'?':'',on:CTL.pad.describe().on}});
async function open(b,id,hash='',options){
  const pg=await at(b,options);pg.errors=[];pg.on('pageerror',e=>pg.errors.push(e.message));
  await P.install(pg,id);await pg.goto(url+hash);
  await pg.waitForSelector(hash?'.walker':'.beginGame:visible',{timeout:20000});
  return pg;
}
// What the screen shows must match what is in the player's hands.
const reach=async(pg,where)=>{
  const r=await P.stranded(pg);
  assert.ok(r.on&&!r.left.length&&!r.skipped.length,'On '+where+', from '+r.start+': out of reach '+r.left+' · covered '+r.skipped);
};
const parts={
  async season(b){
    const pg=await open(b);
    await pg.evaluate(()=>__connect());
    assert.equal(await pg.evaluate(()=>CTL.pad.active),false,'A resting controller changes nothing');
    await P.tap(pg,'a');
    assert.deepEqual(await pg.evaluate(()=>[CTL.pad.active,CTL.pad.describe().on]),[true,'beginGame'],'The first press only brings up the frame');
    await P.tap(pg,'a');await pg.waitForSelector('.walker');
    const seen=new Set();let presses=2,same=0,last='';
    for(let i=0;i<160;i++){
      await idle(pg);await frames(pg);
      const s=await info(pg);if(s.season>1)break;
      const name=[s.phase,s.tab,s.box].join(' ');
      if(!seen.has(name)&&!s.playing){seen.add(name);await reach(pg,name)}
      const key=JSON.stringify(s);same=key===last?same+1:0;last=key;
      assert.ok(same<4,'Stuck at '+key);presses++;
      if(s.playing||s.box&&same)await P.tap(pg,'b');
      else if(s.phase==='fair'&&!s.box)await P.go(pg,'[data-do=fairEgg]:enabled,[data-do=fairPass]');
      else await P.tap(pg,'a');
    }
    const s=await info(pg);
    assert.deepEqual([s.season,s.phase],[2,'yard'],'Season 1 can be finished with a controller alone');
    assert.ok(presses<90,'A season takes few presses: '+presses);
    assert.deepEqual(pg.errors,[]);
    return presses+' presses, '+seen.size+' screens';
  },
  async keyboard(b){
    const pg=await open(b);
    let presses=0;const key=async k=>{presses++;await pg.keyboard.press(k)};
    await key('Enter');await pg.waitForSelector('.walker');
    let same=0,last='',trail=[];
    for(let i=0;i<220;i++){
      await idle(pg);await frames(pg,6);
      const s=await info(pg);if(s.season>1)break;
      s.focus=await pg.evaluate(()=>document.activeElement?.dataset.do||'');
      const at=JSON.stringify(s);same=at===last?same+1:0;last=at;trail=[...trail,s.tab+':'+s.focus].slice(-40);
      assert.ok(same<5,'Stuck at '+at);
      if(s.playing||s.box&&same>1)await key('Escape');
      else if(s.box&&s.focus!=='confirm'&&await pg.locator('#popup [data-do=confirm]').count())await key('Tab');
      else if(s.phase==='fair'&&s.tab==='nest'&&!s.box&&!/^fair/.test(s.focus))await key('Tab');
      else await key('Enter');
    }
    const s=await info(pg);
    assert.deepEqual([s.season,s.phase],[2,'yard'],'Season 1 can be finished with a keyboard alone. Last stops: '+trail.join(' '));
    assert.equal(await pg.evaluate(()=>CTL.pad.active),false);
    assert.deepEqual(pg.errors,[]);
    return presses+' presses';
  },
  async forms(b){
    const pg=await open(b,undefined,'#/play');
    await pg.evaluate(()=>__connect());await P.tap(pg,'a','menu');
    await P.go(pg,'[data-do="rename:0"]');await frames(pg);
    assert.equal((await info(pg)).on,'name');
    await P.tap(pg,'a');await reach(pg,'the letters');
    for(let i=0;i<26;i++)await P.tap(pg,'x');
    for(const c of ['J','o'])await P.go(pg,'[data-key="+'+c+'"]');
    await P.tap(pg,'y');
    await P.go(pg,'[data-key=page]');await P.go(pg,'[data-key="+É"]');await P.go(pg,'[data-key="+ñ"]');
    assert.equal(await pg.evaluate(()=>CTL.pad.describe().typing),'Jo Éñ');
    await P.tap(pg,'menu');
    assert.equal(await pg.inputValue('#name'),'Jo Éñ');
    await P.go(pg,'#name');await P.tap(pg,'x','b');
    assert.equal(await pg.inputValue('#name'),'Jo Éñ','B leaves the name as it was');
    await P.go(pg,'#rename button.primary');await idle(pg);
    assert.equal(await pg.evaluate(()=>CTL.ui.s.owners[0].farm),'Jo Éñ');
    // Choosing from a list and moving a slider
    await pg.evaluate(()=>{const e=document.createElement('button');e.dataset.do='spar';document.body.append(e);e.click();e.remove()});await frames(pg);
    await P.go(pg,'#social-course');await reach(pg,'a list');
    await P.go(pg,'[data-pick="2"]');
    assert.equal(await pg.evaluate(()=>document.getElementById('social-course').selectedIndex),2);
    await P.go(pg,'#social-guest-code');await P.tap(pg,'b','b');await frames(pg);
    await P.tap(pg,'menu');await P.go(pg,'[data-do=settings]');await idle(pg);await frames(pg);
    await P.go(pg,'summary');await P.go(pg,'[data-volume=musicVolume]',false);
    const level=()=>pg.evaluate(()=>CTL.ui.prefs.musicVolume),was=await level();
    await P.tap(pg,was>50?'left':'right');
    assert.equal(Math.abs(await level()-was),5,'A push moves the slider');
    assert.deepEqual(pg.errors,[]);
  },
  async pictures(b){
    const sets={xbox:'Xbox 360 Controller (XInput STANDARD GAMEPAD)',sony:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',
      switch:'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)',deck:'Microsoft X-Box 360 pad (Vendor: 28de Product: 11ff)'};
    const pg=await open(b,sets.xbox,'#/play');await pg.evaluate(()=>__connect());
    const art=new Set();
    for(const [kind,id] of Object.entries(sets)){
      await pg.evaluate(id=>{__pads[0].id=id},id);
      await P.tap(pg,'up');
      const now=await pg.evaluate(()=>[document.documentElement.dataset.controller,getComputedStyle(document.documentElement).getPropertyValue('--pg-a')+getComputedStyle(document.documentElement).getPropertyValue('--pg-lb')]);
      assert.equal(now[0],kind);art.add(now[1]);
    }
    assert.equal(art.size,4,'Each family has its own pictures');
    // Nintendo prints A on the right, where the others print B.
    await pg.evaluate(id=>{__pads[0].id=id},sets.switch);
    await P.tap(pg,'menu');await frames(pg);assert.equal((await info(pg)).box,'Menu');
    await P.tap(pg,'a');await frames(pg);assert.equal((await info(pg)).box,'','The lower button goes back on Nintendo');
    // Words about keys and mice give way to pictures, and come back with the mouse.
    await pg.evaluate(id=>{__pads[0].id=id},sets.xbox);
    await P.tap(pg,'up');
    const words=()=>pg.evaluate(()=>{CTL.ui.dialog('Controls',CTL.hotkeys.legendHtml());return [document.querySelectorAll('#popup kbd').length,document.querySelectorAll('#popup .pg').length]});
    assert.equal((await words())[0],0);assert.ok((await words())[1]>10);
    await frames(pg,10);assert.equal(await pg.evaluate(()=>document.querySelector('#popup .dialogHead [data-do=close]').dataset.padKey),'b');
    await pg.mouse.move(200,200);await pg.mouse.move(400,300);await frames(pg);
    assert.deepEqual(await pg.evaluate(()=>[CTL.pad.active,document.documentElement.dataset.controller||'',document.querySelectorAll('[data-pad-key]').length]),[false,'',0]);
    assert.ok((await words())[0]>5);
    assert.deepEqual(pg.errors,[]);
  },
  async play(b){
    const pg=await open(b,undefined,'#/play',{reducedMotion:'no-preference'});
    await pg.evaluate(()=>{CTL.ui.prefs.mute=true;__connect()});await P.tap(pg,'a');
    // A pulled cable pauses the race.
    await P.go(pg,'[data-do=lock]');await idle(pg);await pg.waitForSelector('[data-do=compete]:visible');await frames(pg,20);
    await P.go(pg,'[data-do=compete]');await pg.waitForFunction(()=>CTL.ui.playing());await frames(pg,20);
    await P.tap(pg,'menu');assert.equal(await pg.evaluate(()=>CTL.ui.raceStatus().paused),true);
    await P.tap(pg,'menu');assert.equal(await pg.evaluate(()=>CTL.ui.raceStatus().paused),false);
    await pg.evaluate(()=>{window.__pads=[];return __frames(4)});
    assert.deepEqual(await pg.evaluate(()=>[CTL.pad.active,CTL.ui.raceStatus().paused]),[false,true],'Losing the controller pauses the race');
    await pg.evaluate(()=>{const e=document.querySelector('[data-do=skip]');e.click()});await idle(pg);
    // Carnival reads the press itself, so the frame stays out of the way.
    await pg.evaluate(()=>{const one=id=>({id,index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
      window.__pads=[one('Xbox'),one('Xbox')];__connect();CTL.ui.carnival.open()});
    await P.tap(pg,'a');await reach(pg,'Coop Carnival');
    await P.go(pg,'[data-cv="humans:2"]');await P.go(pg,'[data-cv=single]');await frames(pg);
    await P.go(pg,'[data-cv="free:worms"]');await frames(pg);
    if(await pg.locator('[data-cv=ready]:visible').count())await P.go(pg,'[data-cv=ready]');
    await pg.waitForFunction(()=>document.getElementById('carnival').dataset.screen==='play',null,{timeout:15000});
    const down=()=>pg.evaluate(()=>[...document.querySelectorAll('.cvPad')].map(e=>e.classList.contains('pressed')));
    await pg.evaluate(async()=>{__set('a',true,1);await __frames(4)});
    assert.deepEqual(await down(),[false,true],'The second controller plays the second bird');
    await pg.evaluate(async()=>{__set('a',false,1);__set('a',true,0);await __frames(4)});
    assert.deepEqual(await down(),[true,false]);
    await pg.evaluate(async()=>{__set('a',false,0);await __frames(3)});
    await P.tap(pg,'menu');assert.ok(await pg.locator('[data-cv=resume]:visible').count(),'Menu pauses the party');
    assert.deepEqual(pg.errors,[]);
  },
  async egg(b){
    // The egg is held to the light with A.
    const pg=await open(b,undefined,'#/play',{reducedMotion:'no-preference'});
    await pg.evaluate(async()=>{
      const C=CTL,U=C.ui,s=C.create('FairNight'),o=s.owners[0];
      const run=(type,fields={})=>C.transact(s,{type,...fields});
      for(let day=1;day<=8;day++){
        const f=C.matchOf(s.fixtures),foe=s.owners[C.opponent(f)];
        run('lock',{plan:C.aiMorning(s,o,foe,f.course,day<7?C.matchOf(s.schedule[day]).course:6)});
        run('compete',{tactic:-1});run('next');
        if(s.phase==='sell'){run('list',{list:null});run('settle',{bid:null});run('leave')}
      }
      await C.storage.write(U.slot,s,U.s.revision);
    });
    await pg.goto(url+'#/nest');await pg.reload();await pg.waitForFunction(()=>window.CTL?.ui?.s?.phase==='fair');
    await pg.evaluate(()=>{CTL.ui.prefs.mute=true;__connect()});await P.tap(pg,'a');
    if((await info(pg)).tab!=='nest'){await P.go(pg,'[data-do=continue]');await idle(pg);await frames(pg,30)}
    await reach(pg,'fair night');
    await P.go(pg,'[data-do=fairEgg]');await frames(pg);await P.go(pg,'[data-do=confirm]');
    await pg.waitForSelector('.cerHatch canvas[data-drawn]');await frames(pg,20);
    await P.go(pg,'.finHold',false);
    await pg.evaluate(async()=>{__set('a',true);await __frames(12)});
    assert.equal(await pg.locator('.finHold.held').count(),1,'A is held like the mouse');
    await pg.evaluate(async()=>{__set('a',false);await __frames(4)});
    assert.equal(await pg.locator('.finHold.held').count(),0,'Letting go lets the egg down');
    await pg.evaluate(()=>__set('a',true));await pg.waitForSelector('.cerHatch[data-stage=hatching]',{timeout:15000});
    await pg.evaluate(()=>__set('a',false));
    assert.deepEqual(pg.errors,[]);
  }
};
(async()=>{
  const b=await pw[engine].launch();
  try{
    await Promise.all(Object.entries(parts).filter(([k])=>!only||only===k).map(async([k,run])=>{
      try{console.log('ok   '+k+' '+(await run(b)||''))}catch(e){console.log('FAIL '+k+' '+e.message.split('\n').slice(0,6).join(' | ').slice(0,700));process.exitCode=1}
    }));
  }finally{await b.close()}
})();
