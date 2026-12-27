// Render the actual game opening and menu with replay audio. Requires Playwright and FFmpeg.
// The Pages build has no dependency on this preview, a video decoder or these tools.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
(async()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ctl-opening-'));
  const b=await chromium.launch(),fps=30,frames=fps*14;
  const frame=n=>path.join(temp,n+'.png'),sound='assets/first-flight.mp3';
  try{
    const p=await b.newPage({viewport:{width:1440,height:810},reducedMotion:'no-preference'});
    await p.clock.install({time:new Date('2026-12-27T12:00:00Z')});
    await p.clock.pauseAt(new Date('2026-12-27T12:00:01Z'));
    await p.goto(pathToFileURL(path.resolve('index.html')).href);
    await p.waitForSelector('.filmTools');
    await p.addStyleTag({content:'#opening :is(.filmTools,.progress){display:none}'});
    await p.evaluate(()=>document.fonts.ready);
    // Frames are stepped by hand. Mux the same file that plays in the game.
    await p.evaluate(()=>document.getElementById('openingTrack').pause());
    for(let i=0;i<frames;i++){
      await p.evaluate(({i,fps})=>{
        if(i)advanceTime(1000/fps);
        for(const a of document.getAnimations()){
          a.pause();a.currentTime=Math.max(0,(i/fps-CTL.openingFilm.duration)*1000);
        }
      },{i,fps});
      await p.screenshot({path:frame(i)});
    }
    fs.copyFileSync(frame(371),'design/title-screen.png');
    execFileSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',path.join(temp,'%d.png'),
      '-i',sound,'-i','assets/music-title.mp3','-i','assets/ambience-title.mp3',
      '-filter_complex','[1:a]volume=0.8[film];[2:a]volume=0.36[theme];[3:a]volume=0.2964[air];'+
        '[theme][air]amix=inputs=2:normalize=0,afade=in:d=0.8,atrim=end=2.35,afade=out:st=2:d=0.35,adelay=11650:all=1[title];'+
        '[film][title]amix=inputs=2:normalize=0[out]',
      '-map','0:v','-map','[out]','-c:a','aac','-b:a','192k',
      '-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','design/opening-preview.mp4']);
    console.log('Exported 14 s opening preview and title screen');
  }finally{
    await b.close();
    for(let i=0;i<frames;i++)fs.rmSync(frame(i),{force:true});
    fs.rmdirSync(temp);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
