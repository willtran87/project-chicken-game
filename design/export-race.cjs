// Capture a deterministic in-game replay. Run from the repository root.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
(async()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ctl-lap-'));
  const browser=await chromium.launch(),fps=16,frames=10.5*fps;
  try{
    const page=await browser.newPage({viewport:{width:1366,height:850},reducedMotion:'no-preference'});
    await page.clock.install({time:new Date('2026-12-27T12:00:00Z')});
    await page.clock.pauseAt(new Date('2026-12-27T12:00:01Z'));
    await page.goto(pathToFileURL(path.resolve('index.html')).href+'#/play');
    await page.waitForSelector('#range');await page.evaluate(()=>document.fonts.ready);
    for(const action of ['lock','tactic:1','compete']){
      await page.locator('[data-do="'+action+'"]:visible').first().click();
      await page.waitForFunction(()=>!CTL.ui.busy);
    }
    await page.waitForSelector('.trackAction');
    for(let frame=0;frame<frames;frame++){
      if(frame)await page.evaluate(ms=>advanceTime(ms),1000/fps);
      const png=await page.screenshot({animations:'disabled',path:path.join(temp,frame+'.png')});
      if(frame===120)fs.writeFileSync('design/race-preview.png',png);
    }
    execFileSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',path.join(temp,'%d.png'),
      '-filter_complex','scale=964:600:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
      '-loop','0','design/race-lap.gif']);
  }finally{
    await browser.close();
    for(let frame=0;frame<frames;frame++)fs.rmSync(path.join(temp,frame+'.png'),{force:true});
    fs.rmdirSync(temp);
  }
})().catch(e=>{console.error(e);process.exitCode=1});