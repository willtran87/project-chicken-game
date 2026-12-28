// Usage: node tests/county.cjs <local URL or index.html file URL>
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const reach=require('./lib/open-menu.cjs');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,reducedMotion:'no-preference'});
    const errors=[],images=new Set();
    p.on('pageerror',e=>errors.push(e.message));
    let cover,landmarks;
    p.on('response',r=>{
      if(r.status()>=400)errors.push(r.url());
      if(/\/assets\/county(?:-(?:dawn|gold|dusk|rain|night))?\.(?:png|webp)(?:\?|$)/.test(r.url()))images.add(r.url());
      if(r.url().includes('/assets/cover.png'))cover=r;
      if(/\/assets\/landmarks(?:-(?:dawn|gold|dusk|rain|night))?\.(?:png|webp)(?:\?|$)/.test(r.url()))landmarks=r;
    });
    p.setDefaultTimeout(9000);
    const view=()=>p.evaluate(()=>JSON.parse(render_game_to_text()).county);
    const save=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    const ready=()=>p.waitForFunction(()=>!CTL.ui.busy&&CTL.county.describe()?.ready&&!CTL.county.describe().travelling);
    const click=async selector=>{await p.locator(selector).first().click();await ready()};
    const act=async k=>{k=await reach(p,k);return click('[data-do="'+k+'"]:visible')};
    const pin=k=>click('.mapPin[data-do="fly:'+k+'"]');
    const beacon=async k=>{if(!await p.locator('.mapPin:visible').count())await act('more');await pin(k)};
    const press=async key=>{await p.keyboard.press(key);await ready()};
    const near=(a,b)=>assert.ok(Math.abs(a-b)<.05,a+' != '+b);
    // Compare the actual seats in the composite. Require enough strongly
    // changed pixels to exclude passing clouds, rain and distant birds.
    const checkCrowd=async (regions,moving)=>{
      const {center:[x,y],zoom:k}=await view(),{width,height}=p.viewportSize();
      for(const [cx,cy] of regions){
        const clip={x:width/2+(cx-x-18)*k,y:height/2+(cy-y-12)*k,width:36*k,height:24*k};
        const shot=async()=>(await p.screenshot({clip})).toString('base64');
        const a=await shot();await p.evaluate(()=>advanceTime(650));
        const b=await shot();
        if(!moving){assert.equal(a===b,true,'Reduced motion moved the crowd');continue}
        const changed=await p.evaluate(async frames=>{
          const pixels=await Promise.all(frames.map(async frame=>{
            const img=new Image();img.src='data:image/png;base64,'+frame;await img.decode();
            const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
            const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
            return ctx.getImageData(0,0,c.width,c.height).data;
          }));
          return pixels[0].reduce((n,v,j)=>n+Number(Math.abs(v-pixels[1][j])>48),0)/pixels[0].length;
        },[a,b]);
        assert.ok(changed>.025,'Still crowd at '+[cx,cy]+' ('+changed+')');
      }
    };
    const terrace=[[145,-293]],stands=[[695,-102],[785,-58]];
    const drag=async(x,y,dx,dy)=>{
      await p.mouse.move(x,y);await p.mouse.down();
      await p.mouse.move(x+dx,y+dy,{steps:7});await p.mouse.up();await ready();
    };
    await p.goto(url.includes('#')?url:url+'#/play');await ready();
    const initial=await save();
    await p.waitForFunction(()=>CTL.countyLife.masked());
    // Decode the served atlas in-page, including when the game runs from a
    // file URL. An opaque water panel would erase every moving wave.
    const water=await p.evaluate(async data=>{
      const {width,height,left,top,riverX}=CTL.countyModel;
      const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
      const c=document.createElement('canvas');c.width=width;c.height=height;
      const g=c.getContext('2d',{willReadFrequently:true});
      g.drawImage(image,0,-height);
      const alpha=(x,y)=>g.getImageData(Math.floor(x-left),Math.floor(y-top),1,1).data[3];
      const mask=[alpha(213,153),alpha(riverX(65),71),alpha(408,492),alpha(0,0),alpha(238,12)];
      g.clearRect(0,0,width,height);g.drawImage(image,0,-2*height);
      const pier=g.getImageData(-552-left,386-top,84,58).data;
      const reflected=pier.some((a,i)=>i%4===3&&a>0);
      c.width=240;c.height=94;g.translate(-300,-405);
      const surf=t=>{
        g.clearRect(300,405,240,94);
        // Ask for this exact moment, not the last one the background made.
        CTL.studio.exact(()=>CTL.countyLife.surf(g,t,3,(x,y,r)=>Math.abs(x-420)<120+r&&Math.abs(y-452)<47+r,false));
        return g.getImageData(0,0,240,94).data;
      };
      const a=surf(1),b=surf(2),again=surf(1);
      return {mask,reflected,moved:a.some((v,i)=>v!==b[i]),repeat:a.every((v,i)=>v===again[i])};
    },(await cover.body()).toString('base64'));
    assert.deepEqual(water,{mask:[0,0,0,255,255],reflected:true,moved:true,repeat:true});
    await p.evaluate(()=>window.originalTerrain=document.getElementById('terrain'));
    await act('choose:2');
    const first=await view();
    assert.equal(first.mode,'focus');
    const barn=await p.locator('.barnPlace').boundingBox();
    await drag(barn.x+barn.width/2,barn.y+barn.height/2,140,55);
    const moved=await view();
    assert.equal(moved.mode,'free');
    assert.equal(await p.evaluate(()=>CTL.ui.tab),'yard','drag must not activate the barn');
    near(moved.center[0],first.center[0]-140/first.zoom);
    near(moved.center[1],first.center[1]-55/first.zoom);
    await p.mouse.move(560,360);await p.mouse.wheel(0,-150);
    await p.waitForFunction(k=>CTL.county.describe().zoom>k,moved.zoom);
    const zoom=await view();
    near(moved.center[0]-160/moved.zoom,zoom.center[0]-160/zoom.zoom);
    near(moved.center[1]-90/moved.zoom,zoom.center[1]-90/zoom.zoom);
    await press('ArrowUp');assert.ok((await view()).center[1]<zoom.center[1]);
    await press('Home');assert.equal((await view()).mode,'focus');
    // Pan from the farm all the way to the Market and go straight into a
    // building without using the mini-map or a destination sign.
    const t=first.towns.market.screen;
    await drag(345,710,Math.round(720-t.x),Math.round(450-t.y));
    assert.equal(await p.evaluate(()=>CTL.ui.tab),'yard');
    await click('[data-town="market"] .siteSign:nth-of-type(2)');
    assert.equal(await p.evaluate(()=>CTL.locations.describe().station),'Coop');
    await press('m');assert.equal((await view()).mode,'all');
    await press('m');assert.equal(await p.locator('#counter').isVisible(),true);
    await act('station:-1');
    for(const key of ['nest','club','grounds','league','match','yard']){
      await act('more');
      assert.equal(await p.locator('.mapPin:visible').count(),7);
      // Travel through the building itself, including the barn away from
      // the Farm label. Later tests use the sign and the minimap.
      await click('.mapPin[data-do="fly:'+key+'"] .mapModel');
      assert.equal(await p.evaluate(()=>CTL.ui.tab),key);
      assert.equal(await p.locator('.mapModel:visible').count(),0);
      if(key==='league')await checkCrowd(terrace,true);
      if(key==='match'){
        await checkCrowd(stands,true);
        // The centre trophy itself should open the same board as the sign.
        await click('.trackGate .cupTarget');assert.ok(await p.locator('main.match').isVisible());
      }
    }
    assert.equal(await p.evaluate(()=>CTL.ui.plan.bird),2);
    assert.equal(await save(),initial);
    assert.equal(await p.evaluate(()=>originalTerrain===document.getElementById('terrain')),true);
    const [todaySheet,nextSheet]=await p.evaluate(()=>[CTL.daylight.of(CTL.ui.s),CTL.daylight.after(CTL.ui.s)]
      .map(h=>new URL(CTL.daylight.sheet('county',h),location.href).href));
    assert.ok(images.has(todaySheet),'Active county sheet did not load: '+todaySheet);
    assert.ok([...images].every(u=>u===todaySheet||u===nextSheet),'Unexpected county sheets: '+[...images].join(', '));
    assert.ok(landmarks?.ok(),'Overview landmark art did not load');
    await p.setViewportSize({width:390,height:844});await p.waitForTimeout(180);
    const session=await p.context().newCDPSession(p);
    const touch=(type,points)=>session.send('Input.dispatchTouchEvent',{
      type,touchPoints:points.map(([x,y],id)=>({id,x,y}))
    });
    const before=await view();
    await touch('touchStart',[[155,170],[235,170]]);
    await touch('touchMove',[[130,170],[260,170]]);
    await touch('touchMove',[[115,170],[275,170]]);
    await touch('touchEnd',[]);
    await p.waitForFunction(k=>CTL.county.describe().zoom>k*1.7,before.zoom);
    near((await view()).zoom,before.zoom*2);
    assert.equal(await p.evaluate(()=>visualViewport.scale),1);
    await touch('touchStart',[[165,275]]);
    await touch('touchMove',[[205,245]]);
    await touch('touchEnd',[]);
    assert.ok((await view()).center[0]<before.center[0]);
    assert.equal(await save(),initial);
    await act('more');
    for(const [width,height] of [[320,640],[844,390],[768,1024],[2560,1600]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(150);
      const unreachable=await p.locator('.mapPin').evaluateAll(pins=>pins.filter(pin=>{
        return [pin,pin.querySelector('.mapModel')].some(target=>{
          const r=target.getBoundingClientRect();
          return !r.width||r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||
            document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==pin;
        });
      }).map(pin=>pin.textContent));
      assert.deepEqual(unreachable,[],width+' map');
    }
    await p.setViewportSize({width:1280,height:800});await p.waitForTimeout(120);
    await beacon('yard');await act('settings');await act('pref:calm');await act('close');
    await p.locator('.overviewKey').click();
    assert.equal((await view()).travelling,false);
    await pin('league');await checkCrowd(terrace,false);
    await act('more');
    await pin('yard');
    for(let day=1;day<=2;day++){
      await act('lock');await act('planHeat:1');await act('more');await pin('nest');
      await act('continue');assert.equal(await p.evaluate(()=>CTL.ui.tactic),1);
      await act('compete');await act('next');
    }
    await act('list');await click('[data-do^="bidId:"]:enabled');
    await p.locator('#bid').fill('150');
    const auction=await save();
    await act('more');await pin('club');await beacon('market');
    assert.equal(await p.locator('#bid').inputValue(),'150');
    assert.equal(await save(),auction);
    assert.deepEqual(errors,[]);
    console.log('PASS one county, anchored zoom, drag from barn, pan into shop, seven destinations, keyboard, pinch, responsive map, pending entrant, tactics and bid');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
