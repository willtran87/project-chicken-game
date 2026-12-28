'use strict';
// Simulate interrupted writes only inside a disposable Playwright profile.
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium',w='1366']=process.argv.slice(2),width=Number(w);
async function damage(page,kind){
  return page.evaluate(kind=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('chicken-tycoon-league');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction('slots','readwrite'),store=tx.objectStore('slots');
      const key='slot:1:current',read=store.get(key);
      tx.oncomplete=()=>{db.close();resolve()};
      tx.onabort=()=>{db.close();reject(tx.error||Error('Missing test save'))};
      read.onsuccess=()=>{
        const rec=read.result;
        if(!rec?.state){tx.abort();return}
        if(kind==='missing'){store.delete(key);return}
        if(kind==='future')rec.state.schema=999;
        else rec.state.owners[0].coins=-1;
        if(kind==='alone')for(const i of [0,1])store.delete('slot:1:backup:'+i);
        store.put(rec,key);
      };
    };
  }),kind);
}
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const errors=[];
    for(const [mode,coins] of [['crown',340],['struggling',215]]){
      const page=await browser.newPage({viewport:{width,height:width<640?844:900},hasTouch:width<640,reducedMotion:'reduce'});
      page.setDefaultTimeout(12000);
      page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
      const hit=async a=>{
      a=await reach(page,a);
        const loc=page.locator('[data-do="'+a+'"]:visible').first();
        if(width<640)await loc.tap();else await loc.click();
        await page.waitForFunction(()=>!CTL.ui.busy);
      };
      const wait=async sel=>page.waitForSelector(sel);
      const info=()=>page.evaluate(async()=>{
        const {status,state,backups}=await CTL.storage.inspect(1);
        return [status,state?.mode,state?.owners[0].coins,backups.length];
      });
      const reopen=async kind=>{
        await damage(page,kind);await page.reload();await wait('#popup[open]');
        assert.match(await page.locator('#dialog-title').innerText(),/recovery/i);
      };
      await page.goto(url+'#/?seed=Playtest-'+mode+'&mode='+mode);
      await wait('form#new');
      assert.equal(await page.locator('#new [name=mode]:checked').inputValue(),mode);
      await page.locator('#new button').click();await wait('.walker');
      assert.deepEqual(await info(),['ok',mode,coins,0]);
      await page.reload();await wait('.walker');
      assert.deepEqual(await info(),['ok',mode,coins,0]);
      if(mode==='crown'){
        await page.keyboard.press('d');await wait('#popup[open]');
        await page.keyboard.press('Escape');
        await hit('lock');await wait('.heatCard');
        await hit('compete');await wait('.winFirst');
        await reopen('missing');
        assert.equal(await page.locator('[data-do^="repairBackup:"]').count(),2);
        await hit('repairBackup:1');await hit('confirm');await wait('.walker');
        assert.deepEqual(await info(),['ok',mode,coins,2]);
        await reopen('broken');
        await hit('repairBackup:0');await hit('confirm');await wait('.heatCard');
        assert.equal((await info())[3],2);
        await reopen('future');
        assert.equal(await page.locator('[data-do^="repair"]').count(),0);
        assert.equal((await info())[0],'future');
        await hit('safeSlot:2');await wait('.walker');
        assert.equal(await page.evaluate(()=>CTL.ui.slot),2);
        assert.equal((await info())[0],'future');
      }else{
        await reopen('alone');
        await hit('repairFresh:1');
        assert.equal((await info())[0],'damaged');
        await hit('confirm');await wait('.walker');
        assert.equal((await info())[0],'ok');
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS challenge starts, lost head, damaged save, both backups, protected future version and new slot',engine,width);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
