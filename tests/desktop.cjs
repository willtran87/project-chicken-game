// The Windows version, started from its built folder: node tests/desktop.cjs "desktop/dist/Chicken League/Chicken League.exe"
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {_electron}=require('playwright'),P=require('./lib/controller.cjs'),Files=require('../desktop/files.js'),{connect}=require('../desktop/steam.js');
const exe=path.resolve(process.argv[2]||'desktop/dist/Chicken League/Chicken League.exe');
const home=fs.mkdtempSync(path.join(os.tmpdir(),'chicken-desktop-')),saves=path.join(home,'saves'),farm=path.join(saves,'farm-1.json');
const step=t=>console.log('ok   '+t);

// The file store on its own
{
  const dir=path.join(home,'unit'),f=Files.open(dir);
  assert.equal(f.get('slot:1:current'),null);
  f.set('slot:1:current','{"a":1}');f.set('slot:1:backup:0','old');f.set('slot:1:current','{"a":2}');
  assert.deepEqual(fs.readdirSync(dir).sort(),['farm-1-backup-1.json','farm-1.json'],'No half-written files are left');
  assert.equal(f.get('slot:1:current'),'{"a":2}');
  for(const bad of ['slot:4:current','slot:1:../../x','../secret','slot:1:backup:2',''])assert.throws(()=>f.set(bad,'x'),/Unknown save/);
  assert.throws(()=>f.set('slot:1:current',5),/too large/);
  f.del('slot:1:backup:0');f.del('slot:1:backup:0');assert.equal(f.get('slot:1:backup:0'),null);
  fs.writeFileSync(path.join(dir,'extras.json'),'{broken');assert.deepEqual(f.extras(),{});
  const down=path.join(home,'unit-down');fs.mkdirSync(down);
  for(const n of ['chicken-league-1-s2-d3.json','chicken-league-1-s2-d3 (1).json','taxes.json','chicken-league-1-s2-d3.json.exe'])fs.writeFileSync(path.join(down,n),n);
  assert.deepEqual(Files.exported(down).map(x=>x.name).sort(),['chicken-league-1-s2-d3 (1).json','chicken-league-1-s2-d3.json'],'Only the game’s own exports are opened');
  step('files are replaced whole, and nothing else can be read or written');
}
// Steam, with a stand-in for its library
{
  assert.equal(connect(0).on,false);
  assert.equal(connect(5,()=>{throw Error('not running')}).on,false,'The game starts without Steam');
  const got=[],client={achievement:{isActivated:id=>id==='promoted',activate:id=>(got.push(id),true)},input:{init(){},getControllers:()=>[{getType:()=>'PS5Controller'}]},utils:{isSteamRunningOnSteamDeck:()=>true}};
  const s=connect(5,()=>({init:()=>client}));
  s.achieve(['first-win','promoted']);s.achieve(['first-win','promoted','homebred']);
  assert.deepEqual([got,s.controller(),s.deck()],[['first-win','homebred'],'sony',true]);
  step('badges are sent once, and Steam names the real controller (stand-in library)');
}
(async()=>{
  assert.ok(fs.existsSync(exe),'Build it first with node desktop/build.cjs');
  const errors=[];
  const launch=async()=>{
    const app=await _electron.launch({executablePath:exe,args:['--windowed','--inactive'],env:{...process.env,CHICKEN_LEAGUE_HOME:home}});
    const pg=await app.firstWindow();pg.on('pageerror',e=>errors.push(e.message));pg.setDefaultTimeout(9000);
    await pg.waitForFunction(()=>window.CTL?.opening&&(CTL.opening.active()||CTL.ui.s),null,{timeout:30000});
    const cdp=await pg.context().newCDPSession(pg);await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:true});
    return {app,pg};
  };
  const pad=async pg=>{
    await pg.evaluate(()=>{
      const n=['a','b','x','y','lb','rb','lt','rt','view','menu','l3','r3','up','down','left','right'];
      window.__pads=[{id:'Xbox 360 Controller',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}];
      navigator.getGamepads=()=>window.__pads;
      window.__frames=k=>new Promise(r=>{const f=()=>k--?requestAnimationFrame(f):r();f()});
      window.__set=(name,on)=>{const b=window.__pads[0].buttons[n.indexOf(name)];b.pressed=on;b.value=on?1:0};
      window.__tap=async name=>{window.__set(name,true);await window.__frames(2);window.__set(name,false);await window.__frames(2)};
      window.dispatchEvent(new Event('gamepadconnected'));
    });
    await P.tap(pg,'a');
    // The opening film plays on the first start. One press skips it.
    if(await pg.locator('[data-do=skipFilm]:visible').count())await P.tap(pg,'a');
    await pg.waitForSelector('.beginGame:visible',{timeout:10000});await pg.evaluate(()=>__frames(30));
  };
  const begin=async pg=>{await P.go(pg,'.beginGame');await pg.waitForFunction(()=>CTL.ui.s&&!CTL.ui.busy,null,{timeout:10000});await pg.evaluate(()=>__frames(10))};
  const saved=()=>JSON.parse(fs.readFileSync(farm,'utf8'));
  let run=await launch();
  try{
    let {app,pg}=run;
    assert.equal(pg.url(),'coop://game/');
    assert.deepEqual(await pg.evaluate(()=>[typeof require,typeof process,Object.keys(chickenDesktop).sort().join()]),
      ['undefined','undefined','achieve,controller,deck,farms,fullscreen,quit,saves,steam,version'],'The page only gets its own small bridge');
    assert.equal(await pg.evaluate(()=>fetch('https://example.com/').then(()=>'reached',()=>'blocked')),'blocked');
    assert.deepEqual(await pg.evaluate(async()=>{
      const all=await fetch('./assets/music-yard.mp3'),part=await fetch('./assets/music-yard.mp3',{headers:{range:'bytes=100-199'}}),out=await fetch('coop://game/..%2f..%2fpackage.json');
      return [all.status,(await all.arrayBuffer()).byteLength>50000,part.status,(await part.arrayBuffer()).byteLength,out.status];
    }),[200,true,206,100,403],'Sound is served from the disk, and only the game’s folder is');
    step('opens at the title, offline, with no way out of its folder');

    await pad(pg);await begin(pg);
    await P.go(pg,'[data-do=lock]');await pg.waitForFunction(()=>CTL.ui.s.phase==='lineup'&&!CTL.ui.busy);
    const played=await pg.evaluate(()=>({revision:CTL.ui.s.revision,farm:CTL.ui.s.owners[0].farm}));
    assert.deepEqual([saved().state.phase,saved().state.owners[0].farm],['lineup',played.farm]);
    assert.ok(fs.existsSync(path.join(saves,'farm-1-backup-1.json')));
    await app.close();
    ({app,pg}=run=await launch());
    await pg.waitForSelector('.beginGame:visible',{timeout:10000});
    assert.ok((await pg.locator('.beginGame').innerText()).includes(played.farm),'The title offers the same farm');
    await pad(pg);await begin(pg);
    assert.equal(await pg.evaluate(()=>CTL.ui.s.phase),'lineup');
    step('a farm played by controller is a file, and carries on after a restart');

    // A farm that Steam copied from another computer
    await pg.evaluate(()=>localStorage.setItem('ctl-mabel-postcards-v1','5'));
    await app.close();
    assert.equal(JSON.parse(fs.readFileSync(path.join(saves,'extras.json'),'utf8'))['ctl-mabel-postcards-v1'],'5');
    const other=saved();other.state.owners[0].farm='From The Deck';fs.writeFileSync(farm,JSON.stringify(other));
    fs.writeFileSync(path.join(saves,'extras.json'),JSON.stringify({'ctl-mabel-postcards-v1':'21'}));
    ({app,pg}=run=await launch());
    await pg.waitForSelector('.beginGame:visible');
    const words=await pg.locator('.beginGame').innerText(),cards=await pg.evaluate(()=>localStorage.getItem('ctl-mabel-postcards-v1'));
    assert.deepEqual([words.includes('From The Deck'),cards],[true,'21']);
    step('a farm copied in from another computer is the one that opens');

    // Bring over a farm from the browser version
    const down=path.join(home,'Downloads'),text=JSON.stringify({...other.state,owners:other.state.owners.map((o,i)=>i?o:{...o,farm:'Browser Acre'})});
    fs.writeFileSync(path.join(down,'chicken-league-1-s1-d1.json'),text);fs.writeFileSync(path.join(down,'chicken-league-2-s1-d1.json'),'{"not":"a farm"}');
    await pad(pg);await P.go(pg,'[data-do=careers]');await pg.waitForFunction(()=>!CTL.ui.busy);await pg.evaluate(()=>__frames(8));
    await P.go(pg,'[data-do=import]');await pg.waitForSelector('[data-do="bring:0"]');await pg.evaluate(()=>__frames(8));
    assert.equal(await pg.locator('[data-do^="bring:"]').count(),1,'A file that is not a farm is left out');
    await P.go(pg,'[data-do="bring:0"]');await pg.waitForSelector('[data-do="importSlot:2"]');await pg.evaluate(()=>__frames(8));
    await P.go(pg,'[data-do="importSlot:2"]');await pg.waitForFunction(()=>CTL.ui.s?.owners[0].farm==='Browser Acre'&&!CTL.ui.busy);
    assert.equal(JSON.parse(fs.readFileSync(path.join(saves,'farm-2.json'),'utf8')).state.owners[0].farm,'Browser Acre');
    // And back out again, without a file window
    await pg.evaluate(()=>{const e=document.createElement('button');e.dataset.do='export';document.body.append(e);e.click();e.remove()});
    for(let i=0;i<40&&!fs.existsSync(path.join(down,'chicken-league-2-s1-d1 (1).json'));i++)await new Promise(r=>setTimeout(r,100));
    assert.equal(JSON.parse(fs.readFileSync(path.join(down,'chicken-league-2-s1-d1 (1).json'),'utf8')).owners[0].farm,'Browser Acre');
    step('a browser farm is brought over and exported by controller');

    // A file cut short by a power cut
    await app.close();
    const whole=fs.readFileSync(farm,'utf8');fs.writeFileSync(farm,whole.slice(0,whole.length>>1));
    ({app,pg}=run=await launch());
    const seen=await pg.evaluate(async()=>{const i=await CTL.storage.inspect(1);return [i.status,i.backend,i.backups.length>0]});
    assert.deepEqual(seen,['damaged','file',true],'The damage is noticed and the backups are offered');
    step('a damaged file is noticed and its backups are kept');

    // Quitting from the title
    await pg.evaluate(()=>{const e=document.createElement('button');e.dataset.do='quit';(document.querySelector('dialog[open]')||document.getElementById('opening')).append(e);e.click()});
    await Promise.race([app.waitForEvent('close'),new Promise((_,no)=>setTimeout(()=>no(Error('Quit did nothing')),8000))]);
    run=null;step('Quit closes the game');
    assert.deepEqual(errors,[]);
    const log=path.join(home,'problems.log');
    console.log('blocked or logged: '+(fs.existsSync(log)?[...new Set(fs.readFileSync(log,'utf8').trim().split('\n').map(l=>l.slice(25)))].join(' · '):'nothing'));
  }finally{await run?.app.close().catch(()=>{});for(let i=0;i<5;i++)try{fs.rmSync(home,{recursive:true,force:true});break}catch{await new Promise(r=>setTimeout(r,300))}}
})().catch(e=>{console.error('FAIL '+e.message.split('\n').slice(0,8).join(' | ').slice(0,900));process.exitCode=1});
