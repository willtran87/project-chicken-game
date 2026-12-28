// node tests/sale.cjs <project URL> [chromium|webkit|firefox] [part of a case name]
// The auction tent plays the real bidding: every farm's lantern goes out at its
// own limit, nothing gives the result away early, and each ending is told once.
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium',only='']=process.argv.slice(2);
const cases=[
  {name:'win',seed:'Hammer61',day:2,bid:'max',title:/ is yours$/,size:[1440,900]},
  {name:'outbid on a phone',seed:'Hammer61',day:2,bid:35,title:/ took /,size:[390,844]},
  {name:'win, closed by Escape',seed:'Hammer61',day:2,bid:'max',leave:'Escape',size:[1280,800]},
  {name:'outbid, skipped',seed:'Hammer61',day:2,bid:35,leave:'skip',size:[844,390]},
  {name:'your bird sells, then you win one',seed:'Lantern71',day:5,reserve:65,coins:400,bid:'max',title:/ bought /,then:/ is yours$/,size:[1280,800]},
  {name:'nobody bids on yours',seed:'Lantern71',day:5,reserve:155,title:/^Nobody bid on /,size:[390,844]},
  {name:'win, reduced motion',seed:'Hammer61',day:2,bid:'max',title:/ is yours$/,calm:true,size:[1280,800]},
  {name:'win, instant results',seed:'Hammer61',day:2,bid:'max',instant:true,size:[1280,800]}
];
async function play(browser,test){
  const errors=[],context=await browser.newContext({viewport:{width:test.size[0],height:test.size[1]},reducedMotion:test.calm?'reduce':'no-preference'});
  const p=await context.newPage();p.setDefaultTimeout(30000);
  p.on('pageerror',e=>errors.push(e.message));
  const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
  const hit=async a=>{a=await reach(p,a);await p.locator('[data-do="'+a+'"]:visible').first().click();await idle()};
  await p.goto(url+'#/play');await p.waitForSelector('.walker');await idle();
  const lot=await p.evaluate(async test=>{
    const C=CTL,U=C.ui,s=C.create(test.seed),o=s.owners[0],run=(type,fields={})=>C.transact(s,{type,...fields});
    for(let day=1;day<=test.day;day++){
      const f=C.matchOf(s.fixtures),foe=s.owners[C.opponent(f)];
      run('lock',{plan:C.aiMorning(s,o,foe,f.course,C.matchOf(s.schedule[day]).course)});run('compete',{tactic:-1});run('next');
      if(s.phase!=='sell'||day===test.day)continue;
      // Buy a third bird, so one can be sold later.
      run('list',{list:null});
      const most=Math.floor(C.maxBid(s,o)/5)*5,l=s.lots.filter(l=>l.reserve<=most).sort((a,b)=>a.reserve-b.reserve)[0];
      run('settle',{bid:{bird:l.bird,max:Math.min(most,l.reserve+20)}});run('leave');
    }
    if(test.coins){o.coins+=test.coins;o.slots=4;s.ledger.unshift({...s.ledger[0],delta:test.coins,balance:o.coins,reason:'Prize'})} // Room and money to buy on a day you sell.
    run('list',{list:test.reserve?{bird:1,reserve:test.reserve}:null});
    const cap=Math.floor(C.maxBid(s,o)/5)*5;
    // The lot the most farms want is the best show.
    const want=l=>{const q=structuredClone(s);C.transact(q,{type:'settle',bid:{bird:l.bird,max:test.bid==='max'?cap:l.reserve+test.bid}});const r=q.sales.find(x=>x.bird===l.bird);return test.bid==='max'&&r.winner?-1:r.bids.length};
    const can=test.bid?s.lots.filter(l=>l.seller!==0&&l.reserve+(test.bid==='max'?0:test.bid)<=cap).map(l=>({l,n:want(l)})).sort((a,b)=>b.n-a.n)[0].l:null;
    await C.storage.write(U.slot,s,U.s.revision);
    return can&&{bird:can.bird,max:test.bid==='max'?cap:can.reserve+test.bid};
  },test);
  await p.goto(url+'#/market');await p.reload();await p.waitForFunction(()=>window.CTL?.ui?.s?.phase==='bid'&&!CTL.ui.busy);
  if(test.instant)await p.evaluate(()=>{CTL.ui.prefs.instant=true});
  await p.evaluate(()=>{
    const S=CTL.soundscape,play=S.stinger,score=CTL.sale.score;
    window.opened=0;window.lit=0;window.heard=[];window.prices=[];window.early=[];window.shows=[];
    S.stinger=(kind,...rest)=>{heard.push(kind);return play.call(S,kind,...rest)};
    // Watch every frame of the bidding for a word that would give it away.
    const look=()=>{
      const el=document.querySelector('.sale');
      if(el&&!opened)opened=performance.now();
      if(el?.querySelector('[data-drawn]')&&!lit)lit=performance.now();
      if(el&&el.dataset.stage==='bidding'){
        const n=+el.querySelector('.saleBid').textContent.replace(/\D/g,'');
        if(prices.at(-1)!==n)prices.push(n);
        const said=document.querySelector('#popup').innerText+document.querySelector('#dialog-title').textContent+el.querySelector('canvas').getAttribute('aria-label');
        if(/ is yours| took | bought |Nobody bid|See all sales|Next up/.test(said)||heard.includes('gavel-sold')&&!shows.length)early.push(said);
      }else if(el&&shows.at(-1)!==el.querySelector('h3').textContent)shows.push(el.querySelector('h3').textContent);
      requestAnimationFrame(look);
    };
    look();
  });
  if(lot){
    await p.selectOption('#lotSort','fit').catch(()=>{});await idle();
    // Turn the pages until the bird is on show, waiting for each page to be drawn.
    const showing=()=>p.evaluate(()=>[...document.querySelectorAll('[data-do^="bidId:"]')].filter(el=>el.checkVisibility?el.checkVisibility():el.offsetParent).map(el=>el.dataset.do).join());
    for(let page=await showing();!page.split(',').includes('bidId:'+lot.bird);page=await showing()){
      await p.locator('.pager button').last().click();
      for(let i=0;i<50&&await showing()===page;i++)await p.waitForTimeout(60);
      assert.notEqual(await showing(),page,'the bird is on one of the pages');
    }
    await hit('bidId:'+lot.bird);await p.fill('#bid',String(lot.max));
    await p.locator('[data-do="bid"]:visible').first().click();
  }else await p.locator('[data-do="pass"]:visible').first().click();
  await p.waitForFunction(()=>CTL.ui.s.phase==='receipt'&&!CTL.ui.busy);
  const sales=await p.evaluate(()=>CTL.ui.s.sales.filter(l=>l.seller===0||l.bids.some(b=>b.owner===0)).sort((a,b)=>(b.seller===0)-(a.seller===0)).map(l=>({...l,name:CTL.ui.s.birds[l.bird].name,cue:CTL.sale.score(l)})));
  if(test.instant){
    assert.equal(await p.locator('.sale').count(),0);assert.deepEqual(await p.evaluate(()=>heard.filter(k=>k==='gavel-sold')),['gavel-sold']);
    return void await context.close();
  }
  await p.waitForSelector('#popup[open] .sale .finScene[data-drawn]');
  const box=await p.locator('.finScene').boundingBox();
  assert.ok(box.width>=test.size[0]-1&&box.height>=test.size[1]-1,'the tent fills the window, not '+JSON.stringify(box));
  if(test.leave){
    assert.equal(await p.locator('.sale').getAttribute('data-stage'),'bidding');
    if(test.leave==='skip')await p.locator('.cerSkip').click();else await p.keyboard.press(test.leave);
    await p.waitForFunction(()=>!document.querySelector('#popup').open);
    const n=await p.evaluate(()=>heard.length);await p.waitForTimeout(1200);
    assert.equal(await p.evaluate(()=>heard.length),n,'nothing plays on after it is closed');
    assert.ok(await p.locator('.lotgrid').isVisible(),'the results are behind it');
    assert.deepEqual(errors,[]);return void await context.close();
  }
  for(const [i,sale] of sales.entries()){
    const last=i===sales.length-1;
    if(!test.calm)await p.waitForFunction(name=>document.querySelector('#dialog-title')?.textContent==='Bidding on '+name,sale.name);
    await p.waitForSelector('.sale[data-stage="over"]');await p.waitForSelector('.finScene[data-drawn]');
    const said=await p.locator('.saleStory').innerText();
    assert.match(await p.locator('.saleStory h3').innerText(),i?test.then:test.title);
    if(sale.winner>=0)assert.ok(said.includes(String(sale.price-(sale.seller===0?sale.fee:0))),said);
    assert.equal(await p.locator('.cerSkip:visible').count(),0);
    // Your flock on the left and the bird on the right, both in the light.
    if(sale.winner<=0)await p.waitForFunction(()=>{
      const c=document.querySelector('.finScene'),g=c.getContext('2d'),w=c.width/3|0,y=c.height*.55|0,h=c.height*.3|0;
      return [0,c.width-w].map(x=>{const d=g.getImageData(x,y,w,h).data;let n=0;for(let i=0;i<d.length;i+=4)n+=d[i]>120;return n/(w*h)}).every(lit=>lit>.2);
    },null,{timeout:5000}).catch(()=>assert.fail('somebody is missing from the picture'));
    assert.ok(await p.evaluate(()=>document.activeElement?.classList.contains('cerDone')),'the way on has the focus');
    const seen=await p.evaluate(()=>({prices:prices.splice(0),early,heard:heard.splice(0),fits:[...document.querySelectorAll('.saleStory :is(h3,p,button)')].every(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})}));
    assert.deepEqual(seen.early,[],'nothing gives the result away');
    assert.ok(seen.fits,'every word is on the screen');
    assert.equal(seen.heard.filter(k=>k==='gavel-sold').length,sale.winner<0?0:1);
    if(!test.calm){
      assert.equal(seen.prices[0],sale.reserve);
      assert.ok(seen.prices.every((n,k)=>!k||n>seen.prices[k-1]),'the price only climbs');
      if(sale.winner>=0)assert.equal(seen.prices.at(-1),sale.price);
    }
    if(process.env.CTL_SALE_SHOTS&&!i)console.log(test.name,'dark for',await p.evaluate(()=>Math.round(lit-opened)),'ms');
    if(process.env.CTL_SALE_SHOTS)await p.waitForTimeout(700),await p.screenshot({path:process.env.CTL_SALE_SHOTS+'/'+engine+'-'+test.name.replace(/\W+/g,'-')+i+'.png'});
    assert.equal(await p.locator('.cerDone').innerText(),last?'See all sales':'Next up: '+sales[i+1].name);
    await p.keyboard.press('Enter');
  }
  await p.waitForFunction(()=>!document.querySelector('#popup').open);
  assert.ok(await p.locator('.lotgrid').isVisible());
  // Every real lot of the day follows the engine's own bids.
  const odd=await p.evaluate(()=>CTL.ui.s.sales.filter(l=>{
    const q=CTL.sale.score(l),stop=l.winner<0?l.reserve:l.price;
    return q.prices[0]!==l.reserve||q.prices.at(-1)!==stop||q.end>12||q.times.some((t,i)=>i&&t<=q.times[i-1])||
      q.outs.some((t,i)=>i?l.bids[i].max<stop?t!==q.times[q.prices.findIndex(n=>n>l.bids[i].max)]:!(t>q.times.at(-1)&&t<q.end):t!==Infinity);
  }).map(l=>l.bird));
  assert.deepEqual(odd,[]);
  assert.deepEqual(errors,[]);
  await context.close();
}
(async()=>{
  const browser=await require('playwright')[engine].launch(),results=[];
  try{
    // Two at a time keeps the art workers from starving each other.
    const queue=cases.filter(t=>t.name.includes(only));
    await Promise.all([0,1].map(async()=>{for(let test;test=queue.shift();)try{await play(browser,test);results.push('ok '+test.name)}catch(e){e.message=test.name+': '+e.message;throw e}}));
    console.log('PASS auction tent: '+results.length+' auctions on '+engine);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
