// node tests/season-podium.cjs <project URL> [chromium|webkit|firefox]
// Holding the egg to the light hatches it, and every season then shows how it
// ended, however the hatch is closed. No egg goes straight to the result.
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium']=process.argv.slice(2);
const cases=[
  {name:'promotion',seed:'Podium27',close:'hold',kind:'promotion',crown:true},
  {name:'promotion by Escape, reduced motion',seed:'Podium27',close:'Escape',kind:'promotion',crown:true,calm:true},
  {name:'Golden Egg',seed:'Podium4',golden:true,close:'button',kind:'golden',crown:true},
  {name:'league title by keyboard',seed:'Podium4',close:'keys',kind:'title',crown:true,start:true},
  {name:'ordinary season, skipped',seed:'Podium0',close:'skip',kind:'season'},
  {name:'promotion without an egg',seed:'Podium27',pass:true,kind:'promotion',crown:true}
];
async function play(browser,test){
  const errors=[],context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:test.calm?'reduce':'no-preference'});
  const p=await context.newPage();p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));
  const hit=async a=>{
      a=await reach(p,a);
    await p.locator('[data-do="'+a+'"]:visible').first().click();
    await p.waitForFunction(()=>!CTL.ui.busy);
  };
  await p.goto(url+'#/play');await p.waitForSelector('.walker');
  await p.evaluate(async({seed,golden})=>{
    const C=CTL,U=C.ui,s=C.create(seed),o=s.owners[0];
    const run=(type,fields={})=>C.transact(s,{type,...fields});
    for(let day=1;day<=8;day++){
      const f=C.matchOf(s.fixtures),foe=s.owners[C.opponent(f)];
      run('lock',{plan:C.aiMorning(s,o,foe,f.course,day<7?C.matchOf(s.schedule[day]).course:6)});
      run('compete',{tactic:-1});run('next');
      if(s.phase==='sell'){run('list',{list:null});run('settle',{bid:null});run('leave')}
    }
    if(golden){
      const m=s.matches.find(m=>m.id===s.last);
      o.golden=true;o.goldenBird=m.a===0?m.x:m.y;s.goldenMatch=m;
    }
    await C.storage.write(U.slot,s,U.s.revision);
  },test);
  await p.goto(url+'#/nest');await p.reload();await p.waitForFunction(()=>CTL.ui.s?.phase==='fair');
  await p.evaluate(()=>{
    const S=CTL.soundscape,play=S.stinger;
    window.fanfares=[];S.stinger=(kind,...rest)=>{fanfares.push(kind);return play.call(S,kind,...rest)};
  });
  const chimes=()=>p.evaluate(()=>fanfares.filter(k=>k==='promotion-chime'||k==='golden-egg'||k==='milestone-chime').length);
  await hit(test.pass?'fairPass':'fairEgg');await hit('confirm');
  if(!test.pass){
    await p.waitForSelector('#popup[open] .cerHatch');
    // Nothing gives the result away while the egg hatches.
    await p.waitForTimeout(300);
    assert.equal(await p.locator('.cerPodium').count(),0);assert.equal(await chimes(),0);
    const stage=()=>p.evaluate(()=>document.querySelector('.cerHatch').dataset.stage);
    const name=await p.evaluate(()=>CTL.ui.s.birds[CTL.ui.s.seasonReport.chick].name);
    const told=()=>p.locator('#popup').evaluate((d,n)=>d.innerText.includes(n)||[...d.querySelectorAll('[aria-label]')].some(e=>e.getAttribute('aria-label').includes(n)),name);
    if(test.calm){assert.equal(await stage(),'met');assert.ok(await told());assert.equal(await p.locator('.finHold,.cerSkip').count(),0)}
    else{assert.equal(await stage(),'egg');assert.ok(!await told())}
    if(test.close==='hold'||test.close==='keys'){
      await p.waitForSelector('.cerHatch canvas[data-drawn]');
      const box=await p.locator('.finHold').boundingBox();
      if(test.close==='hold')await p.mouse.move(box.x+box.width/2,box.y+box.height/3);
      const down=()=>test.close==='hold'?p.mouse.down():p.keyboard.down('Space');
      const up=()=>test.close==='hold'?p.mouse.up():p.keyboard.up('Space');
      // Letting go early closes the light again and keeps the secret.
      await down();await p.waitForTimeout(150);assert.match(await p.locator('.finHold').innerText(),/Keep holding/);await up();
      assert.match(await p.locator('.finHold').innerText(),/Hold to look inside/);
      await p.waitForTimeout(700);assert.equal(await stage(),'egg');assert.ok(!await told());
      await down();await p.waitForSelector('.cerHatch[data-stage=hatching]');await up();
      await p.waitForSelector('.cerHatch[data-stage=met]');assert.ok(await told());
      const done=p.locator('.cerDone:not([hidden])');await done.waitFor();
      assert.match(await done.innerText(),/See your season/);
      if(test.close==='keys')await p.keyboard.press('Enter');else await done.click();
    }else if(test.close==='skip'){
      await p.locator('.cerSkip').click();assert.equal(await stage(),'met');assert.ok(await told());
      await p.locator('.cerDone').click();
    }else if(test.close==='Escape')await p.keyboard.press('Escape');else await hit('close');
  }
  {
    await p.waitForSelector('#popup[open] .cerPodium-'+test.kind);
    assert.equal(await chimes(),1);
    const scene=await p.locator('.cerPodium canvas').getAttribute('aria-label');
    if(test.crown)assert.match(scene,/wearing a crown/);
    await p.waitForSelector('.cerPodium canvas[data-drawn]');
    if(test.pass)for(const [width,height] of [[1920,1080],[2560,1440],[390,844],[844,390],[1280,800]]){
      // The picture fills the window exactly, and nothing to read or press leaves it.
      await p.setViewportSize({width,height});await p.waitForTimeout(350);
      const [scene,...rest]=await p.evaluate(()=>['.cerPodium','.finStory h3','.finStory .cerDone','.finGo .finQuiet'].map(q=>{const r=document.querySelector('#popup '+q).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)}));
      assert.deepEqual(scene,[0,0,width,height],width+' × '+height);
      for(const [l,t,r,b] of rest)assert.ok(l>=0&&t>=0&&r<=width&&b<=height,width+' × '+height+' '+[l,t,r,b]);
    }
    if(process.env.CTL_SHOTS){await p.waitForTimeout(2400);await p.screenshot({path:process.env.CTL_SHOTS+'/podium-'+test.name.replace(/\W+/g,'-')+'.png'})}
    const saved=await p.evaluate(()=>JSON.stringify(CTL.ui.s));
    await hit('close');
    await p.waitForTimeout(300);
    // It appears once, and the recap still offers it again.
    assert.equal(await p.locator('#popup[open]').count(),0);
    await hit('podium');await p.waitForSelector('#popup[open] .cerPodium');await hit('close');
    assert.equal(await p.evaluate(()=>JSON.stringify(CTL.ui.s)),saved);
  }
  assert.equal(await p.evaluate(()=>CTL.ui.s.phase),'recap');
  if(test.start){
    await hit('podium');await p.locator('#popup [data-do="season"]').click();
    await p.waitForFunction(()=>CTL.ui.s.season===2&&!document.getElementById('popup').open);
  }
  assert.deepEqual(errors,[]);
  await context.close();
}
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const done=await Promise.allSettled(cases.map(test=>play(browser,test)));
    const failed=done.flatMap((r,i)=>r.status==='rejected'?[cases[i].name+': '+(r.reason.stack||r.reason)]:[]);
    assert.equal(failed.length,0,failed.join('\n\n'));
    console.log('PASS',engine,cases.map(c=>c.name).join(', '));
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message||e);process.exitCode=1});
