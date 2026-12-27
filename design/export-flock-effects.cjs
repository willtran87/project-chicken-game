// Usage: node design/export-flock-effects.cjs (Playwright, Chromium, FFmpeg).
// Every image uses the in-game palette and real 3D model, preview and terrain.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch();
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ctl-flock-effects-'));
  const write=(name,data)=>fs.writeFileSync(name,Buffer.from(data.split(',')[1],'base64'));
  const frames=96;
  try{
    const p=await browser.newPage({reducedMotion:'reduce'});
    // Serve the local terrain and scripts from the same origin as the canvas.
    await p.route('http://localhost/**',route=>{
      const file=new URL(route.request().url()).pathname.slice(1);
      if(!/^(?:index\.html|(?:game|assets)\/[a-z0-9.-]+)$/.test(file))return route.abort();
      return route.fulfill({path:path.resolve(file)});
    });
    await p.goto('http://localhost/index.html#/play');
    await p.waitForFunction(()=>CTL.county.describe()?.ready&&CTL.ui.s);
    await p.evaluate(()=>document.fonts.ready);
    const sheet=await p.evaluate(()=>{
      const cv=document.createElement('canvas');cv.width=960;cv.height=1760;
      const ctx=cv.getContext('2d');
      const font=getComputedStyle(document.body).getPropertyValue('--display');
      ctx.fillStyle='#ffeec5';ctx.fillRect(0,0,cv.width,cv.height);
      ctx.textAlign='center';
      for(let i=0;i<10;i++){
        const x=i%5*192+96,top=Math.floor(i/5)*880,breed=i+6;
        ctx.fillStyle='#50291a';ctx.fillRect(x-96,top,192,40);
        ctx.fillStyle='#ffdf87';ctx.font='20px '+font;
        ctx.fillText(CTL.breeds[breed][0],x,top+27);
        for(let plume=0;plume<4;plume++){
          const y=top+40+plume*210,b={...CTL.ui.s.birds[1],breed,plume,tail:1,comb:0};
          ctx.drawImage(CTL.sprite(b,{yaw:plume===3?3.98:.98,action:'idle',resolution:192}),x-96,y-4);
          ctx.fillStyle='#4d2516';ctx.font='18px '+font;ctx.fillText(CTL.plumes[breed][plume],x,y+196);
        }
      }
      return cv.toDataURL();
    });
    write('design/new-breeds.png',sheet);
    for(const walk of [true,false]){
      for(let i=0;i<frames;i++){
        const png=await p.evaluate(({walk,i,frames})=>{
          const cv=document.createElement('canvas'),tile=document.createElement('canvas');
          const w=walk?222:264,h=walk?150:180,header=walk?32:54;
          cv.width=5*(w+6);cv.height=(walk?3:2)*(h+header+6);
          tile.width=392;tile.height=224;
          const ctx=cv.getContext('2d'),font=getComputedStyle(document.body).getPropertyValue('--display');
          ctx.imageSmoothingEnabled=false;
          ctx.fillStyle='#4c271c';ctx.fillRect(0,0,cv.width,cv.height);
          ctx.textAlign='center';
          for(let j=0;j<(walk?15:10);j++){
            const breed=j+(walk?1:6),x=j%5*(w+6)+3,y=Math.floor(j/5)*(h+header+6)+3;
            const b={...CTL.ui.s.birds[1],breed,plume:walk?0:i<48?0:2,id:1200+breed,tail:1,comb:0};
            if(walk)CTL.yardFX.preview(tile,b,i/frames);
            else CTL.racing.preview(tile,b,(i%48)/48);
            ctx.drawImage(tile,walk?85:45,walk?38:12,w,h,x,y+header,w,h);
            ctx.fillStyle='#ffedbd';ctx.fillRect(x,y,w,header);
            ctx.fillStyle='#50291a';ctx.font='20px '+font;
            ctx.fillText(CTL.breeds[breed][0],x+w/2,y+23);
            if(!walk){
              ctx.fillStyle='#854326';ctx.font='16px '+font;
              ctx.fillText(CTL.signatures[breed],x+w/2,y+44);
            }
          }
          return cv.toDataURL();
        },{walk,i,frames});
        write(path.join(dir,i+'.png'),png);
      }
      execFileSync('ffmpeg',['-v','error','-y','-framerate',walk?'15':'24','-i',path.join(dir,'%d.png'),
        '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none','-loop','0',
        walk?'design/farm-footsteps.gif':'design/new-race-effects.gif']);
    }
  }finally{
    await browser.close();
    for(let i=0;i<frames;i++)fs.rmSync(path.join(dir,i+'.png'),{force:true});
    fs.rmdirSync(dir);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
