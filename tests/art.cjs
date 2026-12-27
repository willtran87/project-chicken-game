// Playwright regression for the browser artwork. Run from the project root.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url.includes('#')?url:url+'#/play');
    await page.waitForSelector('.roster .chicken');
    const initial=await page.evaluate(()=>JSON.stringify(CTL.ui.s));
    const result=await page.evaluate(()=>{
      const C=CTL,s=C.ui.s,contacts=new Set();
      let count=0;
      for(const breed of C.breeds.keys())for(const source of [s.birds[1],s.birds[2]]){
        const b={...source,breed};
        for(const dir of ['SE','NW']){
          for(const [action,frames] of Object.entries({idle:8,walk:10,talk:8,interact:6,emote:8,'quest-give':10,run:10})){
            for(let frame=0;frame<frames;frame++){
              for(let variant=0;variant<3;variant++){
                const test={...b,tail:variant,comb:variant,stripe:variant};
                const board=C.sprite(test,{action,dir,frame});
                if(board.width!==192||board.height!==192)throw Error('Unexpected size');
                const bytes=board.getContext('2d').getImageData(0,0,192,192).data;
                for(let u=1;u<191;u++){
                  for(const pos of [192+u,190*192+u,192*u+1,192*u+190]){
                    if(bytes[4*pos+3])contacts.add([breed,b.sex,dir,action,frame,variant].join(' '));
                  }
                }
                count++;
              }
            }
          }
        }
      }
      const scenes=new Set();
      for(let tone=0;tone<5;tone++)scenes.add(C.paddock(tone));
      return {contacts:[...contacts],count,scenes:scenes.size,active:!!document.querySelector('canvas#range')};
    });
    assert.ok(result.active);
    assert.equal(result.scenes,5);
    assert.deepEqual(result.contacts,[]);
    for(const width of [320,375,390,640,768,900,1024,1280,1440,2560]){
      await page.setViewportSize({width,height:width>1500?1600:850});
      // The county camera projects the birds in the animation frame after
      // ResizeObserver runs. Compare both layers at the new viewport size.
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>
        requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
      const check=await page.evaluate(()=>{
        const cells=Array.from(document.querySelectorAll('.roster .flockRow'));
        const frame=document.querySelector('.pasture').getBoundingClientRect();
        for(const node of document.querySelectorAll('.walker')){
          const r=node.getBoundingClientRect();
          if(r.x<frame.x||r.right>frame.right||r.y<frame.y||r.bottom>frame.bottom)return false;
        }
        return document.body.scrollWidth<=innerWidth&&cells.length===2&&cells.every(cell=>{
          const image=cell.querySelector('.chicken');
          const top=cell.getBoundingClientRect().top;
          const rect=image.getBoundingClientRect();
          return image.complete&&image.naturalWidth===192&&rect.top+5>=top;
        });
      });
      assert.ok(check,'Portrait or viewport issue at '+width);
    }
    assert.equal(await page.evaluate(()=>JSON.stringify(CTL.ui.s)),initial);
    assert.deepEqual(errors,[]);
    console.log('PASS',result.count,'poses with clear borders, five meadows, ten viewport widths and unchanged state');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
