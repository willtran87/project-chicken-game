// Measure the visible game controls, including the nested scroll region on each board.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url.includes('#')?url:url+'#/play');
    await page.waitForSelector('#range');
    await page.evaluate(()=>document.fonts.ready);
    const pixels=await page.evaluate(()=>{
      const fonts=Array.from(document.fonts,f=>[f.family,f.status]);
      const icons=Array.from(document.querySelectorAll('svg.ico'));
      return {fonts, count:icons.length,
        raster:icons.every(i=>i.hasAttribute('data-glyph')&&i.querySelector('path')&&
          Array.from(i.querySelectorAll('path')).every(p=>!/[^Mhvz0-9 -]/.test(p.getAttribute('d'))))};
    });
    assert.equal(pixels.fonts.filter(([family,state])=>family==='CoopText'&&state==='loaded').length,2);
    assert.ok(pixels.count>=15&&pixels.raster,'Utility glyphs must use filled pixel runs');
    const sizes=[[320,568],[320,640],[360,740],[375,667],[390,844],[768,1024],[1024,720],[1280,720],[1366,768],[1440,900],[2560,1600]];
    const check=async()=>{
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
        const issues=await page.evaluate(()=>{
          const main=document.querySelector('main'),yard=main.classList.contains('yard');
          const bounds=selector=>document.querySelector(selector).getBoundingClientRect();
          const failures=[],dock=bounds('.gameDock');
          if(document.documentElement.scrollWidth>innerWidth+1||dock.bottom>innerHeight+1||dock.left<0||dock.right>innerWidth+1)failures.push('viewport');
          if(bounds('.dayPlate').right>bounds('.hudWallet').left||bounds('.dayPlate').left<bounds('.farmPlate').right)failures.push('HUD');
          for(const node of document.querySelectorAll('main *, .gameHud *')){
            if(!node.getClientRects().length||!Array.from(node.childNodes).some(t=>t.nodeType===3&&t.textContent.trim()))continue;
            const style=getComputedStyle(node);
            if(!style.fontFamily.startsWith('Coop')||parseFloat(style.fontSize)<12)
              failures.push('type '+node.className+' '+style.fontFamily+' '+style.fontSize);
          }
          const scores=document.querySelector('.scroller:has(.standings)');
          if(scores&&scores.scrollWidth>scores.clientWidth+1)failures.push('wide standings');
          if(!yard){
            main.scrollTop=0;
            if(document.querySelector('.lineup-panel')&&(innerWidth>=920||innerHeight>=844)&&bounds('[data-do="compete"]').bottom>bounds('main').bottom)failures.push('race button');
            main.scrollTop=main.scrollHeight;
            if(bounds('main').bottom>dock.top||bounds('main').top<bounds('.gameHud').bottom)failures.push('board');
            if(main.scrollWidth>main.clientWidth+1)failures.push('wide board '+(main.scrollWidth-main.clientWidth));
          }else{
            const ticket=bounds('.ticket');
            if(ticket.bottom>dock.top&&ticket.left<dock.right)failures.push('ticket');
            if(document.querySelector('.flockRow.active')){
              const chosen=bounds('.flockRow.active'),strip=bounds('.flockStrip');
              if(chosen.left<strip.left-1||chosen.right>strip.right+1)failures.push('entrant');
            }
            const world=bounds('.pastureWorld');
            if(!document.fonts.check('24px Coop')||getComputedStyle(document.querySelector('.farmSeal img')).imageRendering!=='pixelated')failures.push('pixel assets');
            const controls=[...main.querySelectorAll('.yardTools button')].map(el=>el.getBoundingClientRect());
            if(controls.some(r=>r.left<0||r.right>innerWidth||r.bottom>ticket.top&&r.top<ticket.bottom&&r.right>ticket.left))failures.push('farm controls');
            if(world.top+world.height*267/320>ticket.top&&world.left+world.width*410/544>ticket.left)failures.push('walk area');
          }
          return failures.map(f=>main.className+' '+innerWidth+' '+f);
        });
        errors.push(...issues);
      }
    };
    await check();
    for(const tab of ['league','market','nest','club','yard']){
      await page.locator('.gameDock [data-do="tab:'+tab+'"]').click();
      await page.waitForSelector('main.'+tab);
      if(tab!=='yard')await check();
    }
    await page.locator('[data-do="lock"]').click();
    await page.waitForSelector('.lineup-panel');
    await check();
    await page.evaluate(()=>{
      const u=CTL.ui,o=u.s.owners[0];
      o.slots=5;
      for(const id of [3,4,5]){u.s.birds[id].owner=0;o.roster.push(id)}
      u.tab='yard';u.s.phase='yard';u.plan.bird=5;u.render();
    });
    await check();
    await page.setViewportSize({width:390,height:844});
    await page.locator('.flockNav:first-child').click();
    await page.waitForFunction(()=>!document.querySelector('.flockNav:last-child').hidden);
    assert.deepEqual(errors,[]);
    console.log('PASS pixel fonts, glyphs, standings, game HUD, dock, walk area, scrolling screens and five-bird selection across '+sizes.length+' sizes');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
