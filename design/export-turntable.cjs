// Export a small turntable from the in-game 3D models. Run from the project
// root with Playwright, Chromium and ffmpeg available. No source art is read.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch();
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ctl-turn-'));
  const frames=120;
  try{
    const page=await browser.newPage({reducedMotion:'reduce'});
    await page.goto(pathToFileURL(path.resolve('index.html')).href+'#/play');
    await page.waitForSelector('.hero');
    await page.evaluate(()=>document.fonts.ready);
    for(let frame=0;frame<frames;frame++){
      const png=await page.evaluate(({frame,frames})=>{
        const c=document.createElement('canvas');
        c.width=768;c.height=400;
        const ctx=c.getContext('2d');
        ctx.imageSmoothingEnabled=false;
        ctx.fillStyle='#fff4db';ctx.fillRect(0,0,c.width,c.height);
        ctx.textAlign='center';ctx.font='28px Coop';
        for(const j of [0,1]){
          const b=CTL.ui.s.birds[1+j];
          const yaw=2*Math.PI*frame/frames+(j?-1:1)*Math.PI/4;
          const image=CTL.sprite(b,{yaw,action:'idle',frame:(frame+19*j)%60,frames:60});
          ctx.drawImage(image,384*j,-6,384,384);
          ctx.fillStyle='#183447';ctx.fillText(b.name,384*j+192,371);
        }
        return c.toDataURL().split(',')[1];
      },{frame,frames});
      fs.writeFileSync(path.join(temp,frame+'.png'),Buffer.from(png,'base64'));
    }
    execFileSync('ffmpeg',['-v','error','-y','-framerate','20','-i',path.join(temp,'%d.png'),
      '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none',
      '-loop','0','design/chicken-turntable.gif']);
  }finally{
    await browser.close();
    for(let i=0;i<frames;i++)fs.rmSync(path.join(temp,i+'.png'),{force:true});
    fs.rmdirSync(temp);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
