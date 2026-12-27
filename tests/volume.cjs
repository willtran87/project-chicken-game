// Exercise real depth, turning, framing and profile input on the static site.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
  const browser=await chromium.launch(),errors=[];
  try{
    const page=await browser.newPage({hasTouch:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url.includes('#')?url:url+'#/play');
    await page.waitForSelector('.walker');
    const state=()=>page.evaluate(()=>JSON.stringify(CTL.ui.s));
    const before=await state();
    await page.locator('[data-do="bird:2"]:visible').first().click();
    const canvas=page.locator('.modelView canvas');
    const picture=()=>canvas.evaluate(async c=>{
      await new Promise(requestAnimationFrame);
      return c.toDataURL();
    });
    const initial=await picture();
    const changed=async()=>assert.ok((await picture())!==initial,'Model should turn');
    const reset=async()=>assert.ok((await picture())===initial,'Reset should restore the isometric view');
    await page.locator('[data-turn="1"]').tap();await changed();
    await page.locator('[data-turn="-1"]').tap();await reset();
    await canvas.press('ArrowUp');await changed();
    await canvas.press('Home');await reset();
    const r=await canvas.boundingBox();
    const x=r.x+r.width*.5,y=r.y+r.height*.5;
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x-50,y+10,{steps:4});await page.mouse.up();await changed();
    await page.locator('[data-turn="0"]').click();await reset();
    const touch=await page.context().newCDPSession(page);
    for(const type of ['touchStart','touchMove','touchEnd']){
      const touchPoints=type==='touchEnd'?[]:[{x:type==='touchStart'?x:x+50,y}];
      await touch.send('Input.dispatchTouchEvent',{type,touchPoints});
    }
    await changed();
    await canvas.press('Home');await reset();
    const {count,comparisons,closest}=await page.evaluate(()=>{
      // Reverse depth without changing drawing order. Two differently colored
      // spheres on the same sight line must swap at the center pixel.
      const model=CTL.sculpt(CTL.ui.s.birds[1]);
      const ball=(z,color)=>({...model[0],center:[0,0,z],radii:[6,6,6],color:Array(9).fill(color)});
      const pair=[ball(9,0xff0000ff),ball(-9,0xffff0000)];
      for(const yaw of [0,Math.PI]){
        const image=CTL.sdf.render(pair,{yaw,elevation:0,pivot:.5,resolution:64,span:36});
        const pixel=image.getContext('2d').getImageData(32,32,1,1).data;
        if(pixel[yaw?2:0]!==255)throw Error('Wrong nearest surface');
      }
      let count=0;
      for(const breed of CTL.breeds.keys())for(const id of [1,2]){
        const b={...CTL.ui.s.birds[id],breed,comb:2,tail:2};
        const views=new Set();
        const check=opts=>{
          const c=opts.yard?CTL.farmArt.birdView(b,opts.yaw,opts.action,opts.frame):CTL.sprite(b,opts);
          const w=c.width,h=c.height;
          const raster=new Uint32Array(c.getContext('2d').getImageData(0,0,w,h).data.buffer);
          const clipped=()=>{throw Error('Clipped '+breed+' '+b.name+' '+JSON.stringify(opts))};
          for(let j=0;j<w;j++)if(raster[j]||raster[w*(h-1)+j])clipped();
          for(let j=0;j<h;j++)if(raster[j*w]||raster[(j+1)*w-1])clipped();
          count++;
          return c;
        };
        for(let i=0;i<48;i++){
          const yaw=i*Math.PI/24;
          for(const [action,frame] of [['idle',0],['walk',1],['interact',2]]){
            const canvas=check({yard:true,yaw,action,frame});
            if(action==='idle')views.add(canvas.toDataURL());
          }
          if(i%4===0)for(const elevation of [.24,.9])check({yaw,elevation,span:118,pivot:.8,resolution:240});
        }
        if(views.size!==48)throw Error('Expected 48 distinct headings');
        for(const [action,n] of [['run',10],['interact',6],['emote',8]]){
          for(let frame=0;frame<n;frame++){
            const {yaw}=CTL.trackArt.position(frame%3,frame/n,id-1);
            check({yard:true,yaw,action,frame});
          }
        }
      }
      // Compare occupied pixels only, dropping the translucent ground shadow.
      // Include profiles and rear views because those hide most face details.
      let comparisons=0,closest=1;
      for(const yaw of [Math.PI/4,Math.PI/2,Math.PI*3/4,Math.PI])for(const [action,frame] of [['idle',0],['run',3]]){
        const masks=CTL.breeds.map((_,breed)=>{
          const c=CTL.farmArt.birdView({...CTL.ui.s.birds[1],breed},yaw,action,frame);
          const px=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          return Uint8Array.from({length:px.length/4},(_,i)=>px[i*4+3]===255?1:0);
        });
        for(const [i,a] of masks.entries())for(let j=0;j<i;j++){
          const b=masks[j];
          let changed=0,area=0;
          for(let k=0;k<a.length;k++){
            changed+=a[k]^b[k];
            area+=a[k]|b[k];
          }
          if(!(changed/area>=.06))throw Error('Too similar in silhouette '+[i,j,yaw,action,changed/area]);
          closest=Math.min(closest,changed/area);
          comparisons++;
        }
      }
      return {count,comparisons,closest};
    });
    assert.equal(count,6144);
    assert.equal(comparisons,960);
    console.log('PASS',comparisons,'yard silhouettes compared, smallest difference',(100*closest).toFixed(1)+'%');
    assert.equal(await state(),before);
    assert.deepEqual(errors,[]);
    console.log('PASS depth reversal, 6,144 camera and pose checks, 48 distinct headings per bird, drag, touch, keyboard, reset, unchanged game state');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
