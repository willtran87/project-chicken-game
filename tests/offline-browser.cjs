// Pass a freshly extracted Chicken-League-Pages.zip directory. Uses a temporary
// local origin and a separate browser profile. No real player saves are opened.
'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const dir=path.resolve(process.argv[2]),sw=fs.readFileSync(path.join(dir,'sw.js'),'utf8');
const version=sw.match(/const CACHE = '(ctl-pages-[0-9a-f]+)'/)[1];
// Optionally test a real upgrade across two extracted releases on the same origin.
const option=process.argv.indexOf('--upgrade-to');
const incoming=option<0?null:path.resolve(process.argv[option+1]);
const nextVersion=incoming?fs.readFileSync(path.join(incoming,'sw.js'),'utf8').match(/const CACHE = '(ctl-pages-[0-9a-f]+)'/)[1]:'ctl-pages-f00df00df00d';
assert.notEqual(nextVersion,version);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
let update=false;
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end('Monitoring update');
  if(!url.pathname.startsWith('/game/'))return res.writeHead(404).end();
  const name=url.pathname.slice(6)||'index.html';
  if(!/^(index.html|sw.js|manifest.webmanifest|(?:game|assets)\/[\w./-]+)$/.test(name)||name.includes('..'))return res.writeHead(404).end();
  fs.readFile(path.join(update&&incoming?incoming:dir,name),(err,data)=>{
    if(err)return res.writeHead(404).end();
    // Different cache name makes the browser install a second version.
    if(name==='sw.js'&&update&&!incoming)data=Buffer.from(sw.replace(version,nextVersion));
    res.writeHead(200,{'Content-Type':types[path.extname(name)],'Content-Length':data.length,'Cache-Control':'no-store'});
    res.end(data);
  });
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/game/#/play';
  if(process.argv.includes('--smoke')){
    const run=require('node:util').promisify(require('node:child_process').execFile);
    const cases=[
      ['scouting-browser',390,844],['recovery-browser',390],
      ['circuit-browser',1366,900,'calm','full'],
      ['quick-browser',390,844,'calm'],
      ['carnival-browser',390,844,'calm'],
        ['medals-browser',390,844,'calm'],
      ['postcards-browser',390,844]
    ];
    for(const [test,...args] of cases){
      const script=path.join(__dirname,test+'.cjs');
      const result=await run(process.execPath,[script,url.split('#')[0],'chromium',...args.map(String)],{windowsHide:true});
      process.stdout.write(result.stdout);
    }
  }
  const browser=await require('playwright').chromium.launch();
  try{
    const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(20000);
    const errors=[];
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    const p=await ctx.newPage();
    await p.goto(url);await p.waitForSelector('.walker');
    await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert.ok(await p.evaluate(()=>!CTL.olympicFoley));
    const store='/game/:'+version;
    const initial=await p.evaluate(async name=>{
      await caches.open('/another/:ctl-pages-111122223333');
      const cache=await caches.open(name);
      const keys=await cache.keys();
      return [keys.length,keys.some(r=>r.url.includes('.mp3'))];
    },store);
    const expected=JSON.parse(sw.match(/const CORE_ASSETS = (\[[\s\S]*?\]);/)[1]);
    assert.equal(initial[0],expected.length);assert.equal(initial[1],false);
    const result=await p.evaluate(()=>new Promise(resolve=>{
      navigator.serviceWorker.addEventListener('message',e=>{
        if(e.data?.type==='AUDIO_CACHED')resolve(e.data);
      });
      navigator.serviceWorker.controller.postMessage({type:'CACHE_AUDIO'});
    }));
    assert.ok(result.total>0);
    assert.equal(result.cached,result.total);
    await p.locator('[data-do=lock]:visible').first().click();
    await p.waitForSelector('.heatCard');
    await p.waitForFunction(()=>!!CTL.olympicFoley?.clips);
    const snapshot=await p.evaluate(()=>JSON.stringify(CTL.ui.s));
    await p.close();
    await ctx.setOffline(true);
    const cold=await ctx.newPage();
    await cold.goto(url);await cold.waitForSelector('.heatCard');
    assert.equal(await cold.evaluate(()=>JSON.stringify(CTL.ui.s)),snapshot);
    const packets=await cold.evaluate(async()=>{
      const read=async range=>{
        const res=await fetch('./assets/first-flight.mp3',{headers:{Range:range}});
        return [res.status,(await res.arrayBuffer()).byteLength];
      };
      const audio=new Audio('./assets/first-flight.mp3');
      audio.muted=true;
      await audio.play();audio.pause();
      return [await read('bytes=123-222'),await read('bytes=-8'),await read('bytes=999999999-')];
    });
    assert.deepEqual(packets,[[206,100],[206,8],[416,0]]);
    await cold.locator('[data-do=compete]:visible').first().click();await cold.waitForSelector('.winFirst');
    await cold.waitForFunction(()=>!!CTL.olympicFoley?.clips);
    const finished=await cold.evaluate(()=>JSON.stringify(CTL.ui.s));
    const before=await cold.evaluate(async()=>JSON.stringify(await CTL.storage.backups(1)));
    assert.equal(JSON.parse(before).length,2);
    assert.equal(JSON.parse(finished).matches.length,32);
    await ctx.setOffline(false);
    update=true;
    await cold.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()});
    await cold.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting);
    const keys=await cold.evaluate(()=>caches.keys());
    assert.ok(keys.includes(store)&&keys.includes('/game/:'+nextVersion));
    assert.equal(await cold.evaluate(()=>JSON.stringify(CTL.ui.s)),finished);
    const monitor=await ctx.newPage();
    // A client in scope would keep the old worker alive. Use the same
    // origin outside its scope for activation monitoring.
    await monitor.goto(url.split('/game/')[0]+'/');
    await cold.close();
    await monitor.waitForFunction(async key=>!(await caches.keys()).includes(key),store);
    assert.ok((await monitor.evaluate(()=>caches.keys())).includes('/another/:ctl-pages-111122223333'));
    await ctx.setOffline(true);
    const reopened=await ctx.newPage();
    await reopened.goto(url);await reopened.waitForSelector('.winFirst');
    assert.equal(await reopened.evaluate(()=>JSON.stringify(CTL.ui.s)),finished);
    assert.equal(await reopened.evaluate(async()=>JSON.stringify(await CTL.storage.backups(1))),before);
    if(incoming){
      const previous=JSON.parse(finished).revision;
      await reopened.locator('[data-do=next]:visible').first().click();
      await reopened.waitForFunction(rev=>!CTL.ui.busy&&CTL.ui.s.revision===rev+1,previous);
      const backups=await reopened.evaluate(()=>CTL.storage.backups(1));
      assert.deepEqual(backups,[JSON.parse(finished),JSON.parse(before)[0]]);
      console.log('PASS real offline upgrade',version,'to',nextVersion,'with intact backups and a new turn');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS cold offline relaunch, '+result.total+' cached tracks, audio playback and seeks, offline fixture, deferred upgrade and unrelated cache preservation');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
