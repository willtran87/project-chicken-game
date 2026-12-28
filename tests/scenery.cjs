// Check the world passes independently of the career and motion clock.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url.includes('#')?url:url+'#/play');
    await page.waitForSelector('.pasture');
    const before=await page.evaluate(()=>JSON.stringify(CTL.ui.s));
    const result=await page.evaluate(()=>{
      const C=CTL,art=C.farmArt,track=C.trackArt;
      const signature=canvas=>{
        const w=canvas.width,h=canvas.height;
        const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
        for(let j=3;j<pixels.length;j+=4)if(pixels[j]!==255)throw Error('Unshaded pixel on ground or sky');
        return canvas.toDataURL();
      };
      const venue=new Set(),decor=new Set(),obstacles=new Set();
      for(let tier=0;tier<4;tier++){
        for(const day of [1,8])venue.add(signature(track.venue(tier,day,'Dry',1).draw()));
      }
      const base=art.build(3,1,[],1);
      const original=signature(base.draw());
      decor.add(original);
      for(let i=0;i<3;i++)decor.add(signature(art.build(3,1,[i],1).draw()));
      const orbit=signature(base.draw({yaw:.15}));
      const trackBase=track.venue(3,1,'Mud',1);
      const clay=signature(trackBase.draw());
      const rain=!venue.has(clay);
      const yaw=signature(trackBase.draw({yaw:.062}));
      const cached=art.scene(3,1,[])===art.scene(3,7,[]);
      for(const key of C.beatKeys.flat()){
        const c=track.obstacle(key).draw();
        const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        if(!pixels.some((v,i)=>i%4===3&&v))throw Error('Empty prop '+key);
        obstacles.add(c.toDataURL());
      }
      // Overlapping rounded prism and cylinder on the sight line. A reversed
      // camera must see the opposite solid regardless of submission order.
      const g=C.countyArt.world(48,48,{elevation:Math.PI/6});
      const s=g.at(24,24);
      s.box(Array(9).fill(0xff0000ff),0,0,8,9,9,9,1.5);
      s.drum(Array(9).fill(0xffff0000),0,0,-8,9,4.5,3.5);
      const center=yaw=>Array.from(g.draw({yaw,elevation:0}).getContext('2d').getImageData(24,24,1,1).data);
      return {venues:venue.size,decor:decor.size,props:obstacles.size,cache:cached,rain,
        geometry:orbit!==original&&yaw!==clay,repeat:signature(base.draw())===original,
        near:center(0),far:center(Math.PI)};
    });
    assert.deepEqual(result,{venues:8,decor:4,props:21,cache:true,rain:true,geometry:true,repeat:true,
      near:[255,0,0,255],far:[0,0,255,255]});
    assert.equal(await page.evaluate(()=>JSON.stringify(CTL.ui.s)),before);
    const hit=async key=>{
      key=await reach(page,key);
      await page.locator('[data-do="'+key+'"]:visible').first().click();
      await page.waitForFunction(()=>!CTL.ui.busy);
    };
    async function verifyStills(selector){
      const nodes=page.locator(selector+' .still-stage');
      assert.equal(await nodes.count(),3);
      await page.waitForFunction(sel=>Array.from(document.querySelectorAll(sel+' .still-stage')).every(
        el=>el.querySelector('.trackStill')?.naturalWidth===504&&el.querySelector('.trackStill').naturalHeight===296),selector);
    }
    await hit('daily');await hit('cup:pick:0');await hit('cup:run');
    await verifyStills('#popup');
    await hit('close');await hit('lock');await hit('compete');
    // Without the moving race, three pictures tell it on the win itself.
    assert.equal(await page.locator('.winStills .trackStill').count(),3);
    await hit('howItHappened');await verifyStills('main');
    assert.deepEqual(errors,[]);
    console.log('PASS solid depth, orbit, deterministic cache, three decorations, eight venues, mud, 21 unique props, career and Cup stills');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
