// Review the actual race preview and portrait canvases at native pixel density.
// Run with Node, Playwright, Chromium and FFmpeg from the project root.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
(async()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ctl-powers-'));
  const browser=await chromium.launch();
  const write=(file,png)=>fs.writeFileSync(file,Buffer.from(png.split(',')[1],'base64'));
  const count=96;
  try{
    const p=await browser.newPage({reducedMotion:'reduce'});
    await p.goto(pathToFileURL(path.resolve('index.html')).href+'#/play');
    await p.waitForSelector('.hero');await p.evaluate(()=>document.fonts.ready);
    const sheet=await p.evaluate(()=>{
      const cv=document.createElement('canvas');cv.width=920;cv.height=846;
      const ctx=cv.getContext('2d');
      const font=getComputedStyle(document.body).getPropertyValue('--display');
      ctx.fillStyle='#ffeec5';ctx.fillRect(0,0,cv.width,cv.height);
      ctx.fillStyle='#522817';ctx.fillRect(0,0,cv.width,44);
      ctx.textAlign='center';
      for(let breed=1;breed<=5;breed++){
        const x=(breed-1)*184+92;
        ctx.fillStyle='#ffdf87';ctx.font='24px '+font;
        ctx.fillText(CTL.breeds[breed][0],x,31);
        ctx.fillStyle='#4d2516';ctx.font='20px '+font;
        for(let plume=0;plume<4;plume++){
          const y=46+plume*200,b={...CTL.ui.s.birds[1],breed,plume};
          ctx.drawImage(CTL.sprite(b,{dir:'SE',action:'idle',resolution:184}),x-92,y-3);
          ctx.fillText(CTL.plumes[breed][plume],x,y+188);
        }
      }
      return cv.toDataURL();
    });
    write('design/feather-colors.png',sheet);
    for(let i=0;i<count;i++){
      const image=await p.evaluate(i=>{
        const cv=document.createElement('canvas');cv.width=936;cv.height=468;
        const ctx=cv.getContext('2d'),font=getComputedStyle(document.body).getPropertyValue('--display');
        const tile=document.createElement('canvas');tile.width=392;tile.height=224;
        ctx.imageSmoothingEnabled=false;
        ctx.textAlign='center';
        for(let breed=0;breed<=5;breed++){
          const b={...CTL.ui.s.birds[1],breed,plume:i<48?0:[0,1,2,3,3,2][breed]};
          CTL.racing.preview(tile,b,(i%48)/48);
          const x=(breed%3)*312,y=234*Math.floor(breed/3);
          ctx.fillStyle='#50291a';ctx.fillRect(x,y,312,234);
          ctx.drawImage(tile,42,9,304,186,x+4,y+44,304,186);
          ctx.fillStyle='#ffeec5';ctx.fillRect(x+4,y+4,304,40);
          ctx.fillStyle='#53271a';ctx.font='20px '+font;
          const label=breed?CTL.breeds[breed][0]+' · '+CTL.signatures[breed]:'Classic';
          ctx.fillText(label,x+156,y+31);
        }
        return cv.toDataURL();
      },i);
      write(path.join(temp,i+'.png'),image);
    }
    execFileSync('ffmpeg',['-v','error','-y','-framerate','24','-i',path.join(temp,'%d.png'),
      '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none',
      '-loop','0','design/race-effects.gif']);
  }finally{
    await browser.close();
    for(let i=0;i<count;i++)fs.rmSync(path.join(temp,i+'.png'),{force:true});
    fs.rmdirSync(temp);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
