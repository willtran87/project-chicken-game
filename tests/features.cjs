const {chromium}=require('playwright'),assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const rideHome=require('./lib/ride-home.cjs');
const url=process.argv[2];
(async()=>{
 const browser=await chromium.launch();
 try{
 const pg=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const errors=[];pg.on('pageerror',e=>errors.push(e.message));pg.setDefaultTimeout(5000);
 await pg.goto(url.includes('#')?url:url+'#/play');await pg.waitForSelector('.hero');
 const hit=async k=>{k=await reach(pg,k);await pg.locator('[data-do="'+k+'"]:visible').first().click();await pg.waitForFunction(()=>!CTL.ui.busy)};
 const save=()=>pg.evaluate(()=>JSON.stringify(CTL.ui.s));
 const before=await save();
 await hit('daily');
 for(let i=0;i<3;i++){
   await hit('cup:pick:'+i);await hit('cup:run');await hit('cup:next');
 }
 // Two wins or more and your bird rides home. Fewer, and it carries.
 const ride=await rideHome(pg);assert.match(ride.words,/Daily Cup/);
 assert.equal(ride.place===1,/Clean sweep|2 wins of 3/.test(ride.words),ride.words);
 const card=await pg.inputValue('#cup-share-text');
 console.log('Cup',card);
 await hit('cup:mode:replay');
 await pg.fill('#cup-code-input','CTL0|wrong');
 await hit('cup:verify');
 assert.equal(await pg.locator('[data-do^="cup:watchshared:"]').count(),0);
 await pg.fill('#cup-code-input',card);await hit('cup:verify');
 assert.equal(await pg.locator('[data-do^="cup:watchshared:"]').count(),3);
 assert.equal(before,await save());
 await hit('close');await hit('bird:1');await hit('watchlist:1');await hit('close');
 await hit('tab:market');await pg.waitForSelector('[data-do="bird:1"]');
 await hit('tab:yard');
 await hit('news');
 await pg.locator('button[data-do^="story:"]').first().click();
 await pg.waitForFunction(()=>CTL.ui.s.savedNews.length===1);
 await hit('close');await hit('tab:league');await hit('league:saved');await pg.waitForSelector('.story');
 await pg.reload();await pg.waitForSelector('main.league');
 assert.equal(await pg.evaluate(()=>CTL.ui.s.savedNews.length),1);
 const rev=await pg.evaluate(()=>CTL.ui.s.revision);
 await pg.evaluate(()=>new Promise((resolve,reject)=>{
   const request=indexedDB.open('chicken-tycoon-league',1);
   request.onerror=reject;
   request.onsuccess=()=>{
     const db=request.result,tx=db.transaction('slots','readwrite'),tb=tx.objectStore('slots');
     tx.oncomplete=()=>{db.close();resolve()};tx.onabort=reject;
     const r=tb.get('slot:1:current');r.onsuccess=()=>{const rec=r.result;rec.state.owners[0].coins=-20;tb.put(rec,'slot:1:current')};
   };
 }));
 await pg.reload();await pg.waitForSelector('[data-do="repairBackup:0"]');
 assert.equal(await pg.locator('[data-do^="repairBackup:"]').count(),2);
 await hit('repairBackup:0');await hit('confirm');await pg.waitForSelector('.hero');
 assert.equal(await pg.evaluate(()=>CTL.ui.s.revision),rev+1);
 assert.equal(await pg.evaluate(()=>CTL.ui.s.owners[0].coins),320);
 assert.deepEqual(errors,[]);console.log('PASS isolated Cup, invalid code rejection, replay, watchlist, starred stories, corrupt save restoration');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
