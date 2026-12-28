// node tests/season-podium.cjs <project URL> [chromium|webkit|firefox]
// A season that ends in promotion or the Golden Egg shows its podium after the
// hatch celebration, however that is closed. Other seasons show only the hatch.
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
const cases=[
  {name:'promotion',seed:'Podium27',close:'button',kind:'promotion'},
  {name:'promotion by Escape, reduced motion',seed:'Podium27',close:'Escape',kind:'promotion',calm:true},
  {name:'Golden Egg',seed:'Podium4',golden:true,close:'button',kind:'golden'},
  {name:'ordinary season',seed:'Podium0',close:'button',kind:null},
  {name:'promotion without an egg',seed:'Podium27',pass:true,kind:'promotion'}
];
async function play(browser,test){
  const errors=[],context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:test.calm?'reduce':'no-preference'});
  const p=await context.newPage();p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));
  const hit=async a=>{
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
  const chimes=()=>p.evaluate(()=>fanfares.filter(k=>k==='promotion-chime'||k==='golden-egg').length);
  await hit(test.pass?'fairPass':'fairEgg');await hit('confirm');
  if(!test.pass){
    await p.waitForSelector('#popup[open] .cerHatch');
    // Nothing gives the result away while the egg hatches.
    await p.waitForTimeout(300);
    assert.equal(await p.locator('.cerPodium').count(),0);assert.equal(await chimes(),0);
    if(test.close==='Escape')await p.keyboard.press('Escape');else await hit('close');
  }
  if(test.kind){
    await p.waitForSelector('#popup[open] .cerPodium-'+test.kind);
    assert.equal(await chimes(),1);
    if(process.env.CTL_SHOTS){await p.waitForTimeout(2400);await p.screenshot({path:process.env.CTL_SHOTS+'/podium-'+test.name.replace(/\W+/g,'-')+'.png'})}
    const saved=await p.evaluate(()=>JSON.stringify(CTL.ui.s));
    await hit('close');
    await p.waitForTimeout(300);
    // It appears once, and the recap still offers it again.
    assert.equal(await p.locator('#popup[open]').count(),0);
    await hit('podium');await p.waitForSelector('#popup[open] .cerPodium');await hit('close');
    assert.equal(await p.evaluate(()=>JSON.stringify(CTL.ui.s)),saved);
  }else{
    await p.waitForTimeout(400);
    assert.equal(await p.locator('#popup[open]').count(),0);
  }
  assert.equal(await p.evaluate(()=>CTL.ui.s.phase),'recap');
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
