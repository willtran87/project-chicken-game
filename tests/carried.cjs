// Carried home: how every mini game ends. The birds and the words are right for
// each place, it can be skipped, slow drawing never holds up the result, and it
// can be read and used on every screen, with a keyboard and with a controller.
// node tests/carried.cjs <project URL> [chromium|firefox|webkit]
'use strict';
const assert=require('node:assert/strict'),P=require('./lib/controller.cjs');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const open=async(width,height,{calm=false,instant=false,big=false,pad=false,lost=false}={})=>{
    const p=await browser.newPage({viewport:{width,height}}),errors=[];
    p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));
    if(pad)await P.install(p);
    // The painters never hear about these pictures.
    if(lost)await p.addInitScript(()=>{const send=Worker.prototype.postMessage;window.__lost=0;Worker.prototype.postMessage=function(m,...r){if(['carried','finale'].includes(m?.kind)){__lost++;return}return send.call(this,m,...r)}});
    await p.goto(url+'#/play');await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    await p.evaluate(o=>{Object.assign(CTL.ui.prefs,o);document.documentElement.classList.toggle('bigText',o.big);window.__pressed=[]},{calm,instant,big});
    return {p,errors};
  };
  // Second and third put your bird under the bale. A pair rides and carries together.
  const show=(p,place=1,many=1,extra={})=>p.evaluate(([place,many,extra])=>{
    const s=CTL.ui.s,farm=i=>s.owners[i].roster.slice(0,many).map(id=>s.birds[id]),mine=farm(0),rivals=[farm(1),farm(2),farm(3)];
    const order=place===1?[mine,...rivals]:[rivals[0],mine,...rivals.slice(1)],names=l=>l.map(b=>b.name).join(' & ');
    CTL.carried.show({win:order[0],beaten:order.slice(1).flat(),place,title:['Gold','Silver','Bronze','4th place'][place-1],line:names(mine)+(place===1?' win':' come '+['','2nd','3rd','4th'][place-1]+' in')+' Obstacle Course',
      got:'<span>24 coins</span><span>+5 prestige</span>',note:names(rivals[0])+' were 17 points behind.',next:['Next: Relay Race',()=>__pressed.push('next')],more:['Scores and training',()=>__pressed.push('more')],...extra});
    return {mine:mine.map(b=>b.name),first:rivals[0].map(b=>b.name)};
  },[place,many,extra]);
  const now=p=>p.evaluate(()=>CTL.carried.describe());
  const pressed=p=>p.evaluate(()=>({open:CTL.carried.open(),dialogs:document.querySelectorAll('#carried').length,list:__pressed}));
  // What spills, sits under something else, is too small to press, or too small to read.
  const faults=p=>p.evaluate(()=>{
    const out=[],box=e=>e.getBoundingClientRect(),least=innerWidth>=900?16:13,parts=[...document.querySelectorAll('.chWords :is(h1,h2,p,button)')];
    // The words drop in: judge where they come to rest.
    document.querySelector('#carried').getAnimations({subtree:true}).forEach(a=>a.finish());
    parts.forEach((e,i)=>{
      const a=box(e),name=e.innerText.replace(/\s+/g,' ').slice(0,30);
      if(a.left<-1||a.right>innerWidth+1||a.top<-1||a.bottom>innerHeight+1)out.push('off the screen: '+name);
      if(e.scrollWidth>e.clientWidth+1)out.push('spills: '+name);
      if(parseFloat(getComputedStyle(e).fontSize)<least)out.push('too small to read: '+name);
      if(e.matches('button')&&a.height<44)out.push('too small to press: '+name);
      for(const o of parts.slice(i+1)){const b=box(o);if(Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>2)out.push('overlap: '+name+' and '+o.innerText.slice(0,20))}
    });
    // Held upright, the words stay above the birds, and the buttons below them.
    const d=CTL.carried.describe();
    if(!d.wide){const last=Math.max(...parts.filter(e=>!e.matches('button')).map(e=>box(e).bottom));if(last>d.head+2)out.push('words over the winners: '+Math.round(last)+' past '+Math.round(d.head))}
    return out;
  });

  const places=async()=>{
    const {p,errors}=await open(1366,768);
    for(const [place,many] of [[1,1],[2,1],[3,2],[4,1],[1,2]]){
      const who=await show(p,place,many);
      assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Skip');
      await p.waitForFunction(()=>CTL.carried.describe().said);
      const d=await now(p),words=await p.locator('.chWords').innerText();
      assert.equal(d.place,place);assert.deepEqual(d.riding,place===1?who.mine:who.first);
      if(place>1)assert.deepEqual(d.carrying.slice(0,many),who.mine,'You carry whoever beat you.');
      assert.ok(d.carrying.length>=3&&d.crowd>=4);
      assert.match(words,new RegExp(['Gold','Silver','Bronze','4th place'][place-1]));assert.match(words,/24 coins/);assert.match(words,/17 points/);
      assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Next: Relay Race');
      assert.deepEqual(await faults(p),[]);
      await p.waitForTimeout(400);
      await p.locator(place%2?'#carried .primary':'#carried .chMore').click();
      const after=await pressed(p);
      assert.deepEqual([after.open,after.dialogs,after.list.pop()],[false,0,place%2?'next':'more']);
    }
    assert.deepEqual(errors,[]);await p.close();
  };
  // The press that ended the game must not also skip its ending.
  const keys=async()=>{
    const {p,errors}=await open(1280,720);
    // Presses made as it opens, before anyone has seen it, do nothing.
    await p.evaluate(()=>{
      window.__escape=()=>document.querySelector('#carried').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
      const show=CTL.carried.show;
      CTL.carried.show=spec=>{show(spec);document.querySelector('.chSkip').click();__escape();window.__early=CTL.carried.describe()?.said;CTL.carried.show=show};
    });
    await show(p);assert.equal(await p.evaluate(()=>__early),false);
    // Later on, Enter skips. The same goes for the words: they can't be pressed away as they arrive.
    await p.waitForTimeout(650);await p.keyboard.press('Enter');assert.equal((await now(p)).said,true);
    await p.evaluate(()=>CTL.carried.close());await show(p);await p.waitForTimeout(650);
    const kept=await p.evaluate(()=>{const was=CTL.carried.describe().said;document.querySelector('.chSkip').click();if(!was){document.querySelector('#carried .primary').click();__escape()}return CTL.carried.describe()?.said});
    assert.equal(kept,true);
    await p.waitForTimeout(400);await p.keyboard.press('Tab');
    assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Scores and training');
    await p.keyboard.press('Escape');
    let r=await pressed(p);assert.deepEqual([r.open,r.list],[false,['more']]);
    // Leaving the page takes the scene with it.
    await show(p);await p.evaluate(()=>{location.hash='#/play/market'});await p.waitForFunction(()=>!CTL.carried.open());
    r=await pressed(p);assert.deepEqual([r.dialogs,r.list.length],[0,1]);
    assert.deepEqual(errors,[]);await p.close();
  };
  // Reduced motion and instant races go straight to the result, and with reduced motion nothing moves.
  const still=async prefs=>{
    const {p,errors}=await open(1024,768,prefs);await show(p,2);
    assert.equal((await now(p)).said,true);
    assert.equal(await p.evaluate(()=>document.querySelector('#carried').getAnimations({subtree:true}).filter(a=>a.animationName!=='dimIn').length),0,'Only the fade every dialog has.');
    await p.waitForFunction(()=>CTL.carried.describe().ready);
    const picture=()=>p.evaluate(()=>{const c=document.querySelector('.chScene');return c.toDataURL().length+':'+c.toDataURL().slice(-600)});
    if(prefs.calm){await p.waitForTimeout(300);const a=await picture();await p.waitForTimeout(700);assert.equal(await picture(),a,'Nothing moves.')}
    assert.deepEqual(await faults(p),[]);await p.locator('#carried .primary').click();
    assert.deepEqual((await pressed(p)).list,['next']);assert.deepEqual(errors,[]);await p.close();
  };
  const sizes=async(list,big)=>{for(const [w,h] of list){
    const {p,errors}=await open(w,h,{calm:true,big});
    for(const [place,many,extra] of [[2,2,{}],[1,1,{title:'Clean sweep!',plain:true}]]){
      await show(p,place,many,extra);await p.waitForFunction(()=>CTL.carried.describe().ready);
      assert.deepEqual(await faults(p),[],w+'x'+h+(big?' larger text ':' ')+(extra.title||''));
      await p.evaluate(()=>CTL.carried.close());
    }
    assert.deepEqual(errors,[]);await p.close();
  }};
  const turned=async()=>{
    const {p,errors}=await open(844,390);await show(p);await p.waitForFunction(()=>CTL.carried.describe().said);
    assert.equal((await now(p)).wide,true);await p.setViewportSize({width:390,height:844});
    await p.waitForFunction(()=>!CTL.carried.describe().wide);assert.deepEqual(await faults(p),[]);
    assert.deepEqual(errors,[]);await p.close();
  };
  const controller=async()=>{
    const {p,errors}=await open(1280,800,{pad:true});await p.evaluate(()=>__connect());await P.tap(p,'x');
    await show(p);await p.waitForFunction(()=>CTL.carried.describe().said);await p.waitForTimeout(500);
    const r=await P.stranded(p);assert.deepEqual([r.skipped,r.left],[[],[]]);
    await P.go(p,'.chMore');assert.deepEqual((await pressed(p)).list,['more']);
    await show(p);await p.waitForTimeout(700);await P.tap(p,'b');assert.equal((await now(p)).said,true);
    await p.waitForTimeout(450);await P.tap(p,'b');assert.deepEqual((await pressed(p)).list,['more','more']);
    assert.deepEqual(errors,[]);await p.close();
  };
  // Pictures that never come: the result is there within three seconds all the same.
  const late=async()=>{
    const {p,errors}=await open(1280,720,{lost:true});
    // A browser without painters draws for itself, and is never kept waiting.
    if(!await p.evaluate(()=>CTL.studio.describe().workers))return p.close();
    await show(p,3);await p.waitForFunction(()=>CTL.carried.describe().said,null,{timeout:4000});
    assert.equal((await now(p)).ready,false);assert.ok(await p.evaluate(()=>__lost)>0);
    assert.match(await p.locator('.chWords').innerText(),/Bronze/);await p.waitForTimeout(400);
    await p.locator('#carried .primary').click();assert.deepEqual((await pressed(p)).list,['next']);
    assert.deepEqual(errors,[]);await p.close();
  };
  try{
    const jobs=[places,keys,()=>still({calm:true}),()=>still({instant:true}),controller,late,turned,
      ()=>sizes([[320,568],[390,844],[768,1024]],false),()=>sizes([[320,568],[390,844],[412,915]],true),
      ()=>sizes([[667,375],[844,390],[1024,768],[1920,1080]],false),()=>sizes([[667,375],[1366,768],[2560,1080]],true)];
    await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()()}));
    console.log('PASS',engine,'carried home: places, pairs, skip, keys, controller, still scenes, late pictures and every screen');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
