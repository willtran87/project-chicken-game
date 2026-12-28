// Serve the extracted Pages build with gzip support for CSS and JS.
// Includes the document and all completed page resource transfers up to
// the first interactive yard. Background service worker installation is
// tested separately in offline-browser.cjs.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [url,rounds='3']=process.argv.slice(2);
(async()=>{
  const browser=await chromium.launch(),runs=[];
  try{
    for(let i=0;i<Number(rounds);i++){
      const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      const session=await page.context().newCDPSession(page);
      await session.send('Network.enable');
      await session.send('Network.emulateNetworkConditions',{offline:false,latency:30,downloadThroughput:1250000,uploadThroughput:500000});
      // The page reports back by itself. Asking it anything from here counts
      // as a player's first press, which is what the music waits for.
      await page.addInitScript(()=>{
        const timer=setInterval(()=>{
          if(!(window.CTL?.ui?.s&&!CTL.ui.busy&&CTL.county?.describe()?.ready&&document.querySelector('.walker')&&document.querySelector('[data-do=lock]:enabled')))return;
          clearInterval(timer);console.log('yard ready');
        },16);
      });
      const ready=page.waitForEvent('console',m=>m.text()==='yard ready');
      await page.goto(url+'#/play',{waitUntil:'commit'});await ready;
      const run=await page.evaluate(()=>{
        const items=performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource'));
        return {ms:Math.round(performance.now()),bytes:items.reduce((sum,r)=>sum+r.transferSize,0),
          earlyAudio:items.filter(r=>r.name.includes('.mp3')||r.name.includes('olympic-foley.js')).length};
      });
      console.log('Cold yard',i+1,run);
      assert.equal(run.earlyAudio,0);
      runs.push(run);
      if(i===0){
        const saved=await page.evaluate(()=>JSON.stringify(CTL.ui.s));
        await session.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
        for(const days of [30,-30]){
          await page.clock.setFixedTime(new Date(Date.now()+days*86400000));
          await page.reload();await page.waitForSelector('.walker');
          assert.equal(await page.evaluate(()=>JSON.stringify(CTL.ui.s)),saved);
        }
      }
      await page.locator('[data-do=lock]:visible').first().tap();
      await page.waitForSelector('.heatCard');
      assert.deepEqual(errors,[]);
      await page.close();
    }
    const median=runs.sort((a,b)=>a.ms-b.ms)[Math.floor(runs.length/2)];
    console.log('Median',median.ms+'ms','peak',Math.max(...runs.map(r=>r.bytes))+' bytes','clock isolation passed');
    if(process.argv.includes('--budget')){
      assert.ok(median.ms<3000,'Startup took at least 3 seconds');
      assert.ok(runs.every(r=>r.bytes<2*1024*1024),'Startup transfer reached 2 MiB');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,400));process.exitCode=1});
