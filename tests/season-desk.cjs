// Use an actual 3rd-season career for controls, charges, reload and a combined fair-night purchase.
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const {setup,act,fixture,valid}=require('./investments.cjs');
const [url,engine='chromium',size='390']=process.argv.slice(2);
(async()=>{
  const s=setup(8),o=s.owners[0];
  const b=await require('playwright')[engine].launch();
  try{
    const width=+size,p=await b.newPage({viewport:{width,height:width<=420?844:768},reducedMotion:'reduce'});
    const errors=[];p.on('pageerror',e=>errors.push(e.stack||e.message));
    p.setDefaultTimeout(12000);
    // An open dialog covers the page, which can hold a button for the same action.
    const hit=async k=>{
      k=await reach(p,k);
      const button='[data-do="'+k+'"]:visible',open=await p.locator('#popup[open]').count();
      await p.locator(open?'#popup '+button:button).first().click();await idle();
    };
    const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    const reload=async()=>{await p.reload();await idle()};
    const snapshot=()=>p.evaluate(()=>CTL.ui.s);
    const install=async state=>p.evaluate(s=>{
      const u=CTL.ui;s.revision=u.s.revision;u.s=s;u.plan={bird:2,bank:[],drill:null};u.render();
    },state);
    await p.goto(url.includes('#')?url:url+'#/play');await idle();await install(s);
    for(const a of ['desk:0','desk:2','desk:4','desk:5']){
      await hit(a);
      const [w,h]=await p.locator('#popup').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight]);
      assert.ok(w<=1&&h<=1,[a,w,h].join('/'));
    }
    await hit('relay');await hit('confirm');act(s,'relay');
    await reload();assert.equal((await snapshot()).board.relayDay,1);
    assert.equal((await snapshot()).owners[0].coins,o.coins);
    fixture(s,2);await install(s);
    await hit('desk:0');await hit('desk:5');await hit('vet');await hit('confirm');act(s,'vet',{bird:2});
    await reload();assert.equal((await snapshot()).birds[2].pep,s.birds[2].pep);
    for(let d=2;d<=8;d++)fixture(s,o.roster[(d-1)%3]);
    assert.equal(o.shields,1);
    await install(s);await hit('desk:0');await hit('desk:5');
    await p.selectOption('#elder','1');await hit('legacy');await hit('egg:1');await reload();
    assert.equal(await p.inputValue('#dam'),'1');assert.equal(await p.inputValue('#sire'),'2');
    assert.match(await p.locator('[data-do="fairEgg"]:visible').first().innerText(),/130/);
    await hit('fairEgg');await hit('confirm');
    await p.waitForSelector('#popup .cerHatch');await hit('close');
    // How the season ended follows the chick.
    await p.waitForSelector('#popup[open] .cerPodium');await hit('close');
    const fair=valid(await snapshot());assert.equal(fair.seasonReport.harvest.invested,155);
    assert.equal(fair.seasonReport.harvest.relay,'won');
    assert.equal(fair.birds[1].legacyChick,fair.seasonReport.chick);
    await hit('season');await reload();assert.equal((await snapshot()).owners[0].shields,1);
    await hit('book:0');await hit('book:1');
    assert.equal(await p.locator('#popup .typeGrid button:visible').count(),15);
    assert.ok(await p.locator('#popup').evaluate(d=>d.scrollHeight<=d.clientHeight+1));
    await hit('book:3');await hit('book:3:2');assert.equal(await p.locator('.projectRow').count(),3);
    await hit('close');await hit('wallet');
    const turn=p.getByRole('button',{name:'Next page'});
    await turn.click();assert.match(await p.locator('#popup .pageStrip').innerText(),/7–12/);
    await p.locator('#popup .pageStrip input').fill('Heritage');
    assert.equal(await p.locator('.cashList>.row:visible').count(),1);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'season desk, clinic, relay, Hall, saved plan, fair price, type guide, projects, ledger pages and search');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
