// node tests/hud.cjs <static URL>
// The top bar, the farm's one question, race planning and the four towns at
// every supported size: nothing cut off or covered, and no small text.
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]||pathToFileURL(require('node:path').resolve('index.html')).href+'#/play';
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
    await page.goto(url.includes('#')?url:url+'#/play');await page.waitForSelector('main.yard');
    const pixels=await page.evaluate(async()=>{
      await document.fonts.ready;
      const fonts=Array.from(document.fonts,f=>[f.family,f.status]);
      const icons=Array.from(document.querySelectorAll('svg.ico'));
      return {fonts,count:icons.length,
        raster:icons.every(i=>i.hasAttribute('data-glyph')&&i.querySelector('path')&&
          Array.from(i.querySelectorAll('path')).every(p=>!/[^Mhvz0-9 -]/.test(p.getAttribute('d'))))};
    });
    assert.equal(pixels.fonts.filter(([family,state])=>family==='CoopText'&&state==='loaded').length,2);
    assert.ok(pixels.count>=8&&pixels.raster,'Utility glyphs must use filled pixel runs');
    const sizes=[[320,568],[320,640],[360,740],[375,667],[390,844],[768,1024],[1024,720],[1280,720],[1366,768],[1440,900],[2560,1600]];
    const check=async()=>{
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
        const issues=await page.evaluate(()=>{
          const main=document.querySelector('main'),yard=main.classList.contains('yard');
          const bounds=selector=>document.querySelector(selector).getBoundingClientRect();
          const failures=[],hud=bounds('.gameHud');
          const smallest=innerWidth>=920&&innerHeight>540?16:13;
          if(document.documentElement.scrollWidth>innerWidth+1)failures.push('viewport');
          // The place, the coins, the map and the menu never touch.
          const keys=[...document.querySelectorAll('.gameHud button')].filter(b=>b.getClientRects().length).map(b=>b.getBoundingClientRect());
          if(keys.length<4||keys.some((r,i)=>r.left<0||r.right>innerWidth+1||i&&r.left<keys[i-1].right))failures.push('top bar');
          for(const node of document.querySelectorAll('main *, .gameHud *')){
            if(!node.getClientRects().length||!Array.from(node.childNodes).some(t=>t.nodeType===3&&t.textContent.trim()))continue;
            const style=getComputedStyle(node);
            if(!style.fontFamily.startsWith('Coop')||parseFloat(style.fontSize)<smallest)
              failures.push('type '+node.className+' '+style.fontFamily+' '+style.fontSize);
          }
          const scores=document.querySelector('.scroller:has(.standings)');
          if(scores&&scores.scrollWidth>scores.clientWidth+1)failures.push('wide standings');
          for(const el of document.querySelectorAll('.spRoom,.spSeat,.spSeat .link,.spTitle,.spNav'))if(el.scrollWidth>el.clientWidth+1)failures.push('wide supper '+el.className);
          if(!yard){
            main.scrollTop=0;
            const start=document.querySelector('.racePlan [data-do="compete"]');
            if(start){
              const r=start.getBoundingClientRect();
              if(r.top<hud.bottom||r.bottom>innerHeight+1)failures.push('race button');
              if(document.querySelectorAll('.heatCard').length!==3)failures.push('heat cards');
            }
            main.scrollTop=main.scrollHeight;
            if(bounds('main').bottom>innerHeight+1||bounds('main').top<hud.bottom-1)failures.push('board');
            if(main.scrollWidth>main.clientWidth+1)failures.push('wide board '+(main.scrollWidth-main.clientWidth));
          }else{
            const ticket=bounds('.ticket'),go=bounds('.playNow'),cards=bounds('.flockStrip'),chosen=bounds('.flockRow.active');
            if(ticket.left<0||ticket.right>innerWidth+1||ticket.bottom>innerHeight+1)failures.push('ticket');
            if(go.top<hud.bottom||go.bottom>innerHeight||go.height<44)failures.push('race button');
            if(chosen.left<cards.left-1||chosen.right>cards.right+1)failures.push('entrant');
            if([...document.querySelectorAll('.flockRow')].some(r=>r.scrollWidth>r.clientWidth+1))failures.push('bird card');
            if(!document.fonts.check('24px Coop'))failures.push('pixel assets');
          }
          return [...new Set(failures)].map(f=>main.className+' '+innerWidth+' '+f);
        });
        errors.push(...issues);
      }
    };
    const go=async tab=>{
      const key=await reach(page,'tab:'+tab);
      await page.locator('[data-do="'+key+'"]:visible').first().click();
      await page.waitForSelector('main.'+tab);
    };
    await check();
    await page.setViewportSize({width:1440,height:900});
    for(const tab of ['league','market','nest','club','yard']){
      await go(tab);
      if(tab!=='yard')await check();
      await page.setViewportSize({width:1440,height:900});
    }
    await page.locator('[data-do="lock"]').click();
    await page.waitForSelector('.racePlan');
    await check();
    await page.evaluate(()=>{
      const u=CTL.ui,o=u.s.owners[0];
      o.slots=5;
      for(const id of [3,4,5]){u.s.birds[id].owner=0;o.roster.push(id)}
      u.tab='yard';u.s.phase='yard';u.plan.bird=5;u.render();
    });
    await check();
    // Every bird of a full flock can be picked on a phone.
    await page.setViewportSize({width:390,height:844});
    for(const id of [1,5]){
      await page.locator('.flockRow [data-do="choose:'+id+'"],.flockRow[data-do="choose:'+id+'"]').first().click();
      await page.waitForFunction(id=>CTL.ui.plan.bird===id&&!CTL.ui.busy,id);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS pixel fonts, glyphs, top bar, standings, one question per screen, race planning and five-bird selection across '+sizes.length+' sizes');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
