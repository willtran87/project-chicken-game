// Export a camera sweep of the in-game SDF worlds. Run from the project
// root with Playwright, Chromium and ffmpeg available. No source art is read.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch();
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ctl-world-'));
  const frames=60;
  try{
    const page=await browser.newPage({reducedMotion:'reduce'});
    await page.goto(pathToFileURL(path.resolve('index.html')).href+'#/play');
    await page.waitForSelector('.hero');
    // Use the actual solids, with the bird fields in the same depth pass.
    await page.evaluate(()=>{
      const pasture=CTL.farmArt.build(1,5,[0,1,2],1.25);
      const race=CTL.trackArt.venue(3,1,'Dry',1.25);
      window.worlds=[pasture,race];
      const {birdScale}=CTL.farmArt,birds=CTL.ui.s.birds;
      pasture.at(201,207,.84,birdScale).chicken(birds[1]);
      pasture.at(326,219,-.93,birdScale).chicken(birds[2]);
      for(const lane of [0,1]){
        const p=CTL.trackArt.position(2,.84-.06*lane,lane);
        race.at(p.x,p.y,p.yaw,birdScale).chicken(birds[lane+1],{action:'run',frame:2+4*lane});
      }
    });
    for(let frame=0;frame<frames;frame++){
      const png=await page.evaluate(({frame,frames})=>{
        const c=document.createElement('canvas');
        c.width=680;c.height=804;
        const ctx=c.getContext('2d'),t=2*Math.PI*frame/frames;
        const [farm,track]=window.worlds;
        const a=farm.draw({yaw:.149*Math.sin(t),elevation:Math.PI/6+.029*Math.cos(t)});
        const b=track.draw({yaw:.149*Math.sin(t),elevation:Math.PI/6+.029*Math.cos(t)});
        ctx.fillStyle='#173346';ctx.fillRect(0,0,c.width,c.height);
        ctx.drawImage(a,0,0);
        ctx.drawImage(b,0,404);
        return c.toDataURL().split(',')[1];
      },{frame,frames});
      fs.writeFileSync(path.join(temp,frame+'.png'),Buffer.from(png,'base64'));
    }
    execFileSync('ffmpeg',['-v','error','-y','-framerate','12','-i',path.join(temp,'%d.png'),
      '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none',
      '-loop','0','design/world-sweep.gif']);
  }finally{
    await browser.close();
    for(let i=0;i<frames;i++)fs.rmSync(path.join(temp,i+'.png'),{force:true});
    fs.rmdirSync(temp);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
