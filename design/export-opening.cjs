// Render the actual game opening and menu with replay audio. Requires Playwright and FFmpeg.
// The Pages build has no dependency on this preview, a video decoder or these tools.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
// The film and title run for 57 seconds. The title preview takes in the end of
// the film, a look round the barn, and Start.
const fps=30,seconds=57,cut=47.5,start=61.4,end=62.6,frames=Math.round(fps*end),workers=Math.max(1,Math.min(8,os.cpus().length>>1));
(async()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ctl-opening-'));
  const b=await chromium.launch();
  const frame=n=>path.join(temp,n+'.png'),sound='assets/first-flight.mp3';
  // Every worker photographs its own share. A frame of the film depends on
  // nothing but its time, so each one starts there. The title keeps its own
  // clock, so it is stepped through from the last moment of the film.
  async function shoot(first,last){
    const p=await b.newPage({viewport:{width:1440,height:810},reducedMotion:'no-preference'});
    await p.clock.install({time:new Date('2026-12-27T12:00:00Z')});
    await p.clock.pauseAt(new Date('2026-12-27T12:00:01Z'));
    await p.goto(pathToFileURL(path.resolve('index.html')).href);
    await p.waitForSelector('.filmTools');
    await p.addStyleTag({content:'#opening :is(.filmTools,.progress){display:none}'});
    await p.evaluate(()=>document.fonts.ready);
    // Frames are stepped by hand, so sculpt every pose first. The game does
    // this between frames. Mux the same track that plays in the game.
    const from=await p.evaluate(({first,last,fps})=>{
      document.getElementById('openingTrack').pause();
      CTL.opening.rehearse(Math.min(first/fps,51),last/fps+5);
      const from=Math.min(first,Math.floor(CTL.openingTitle.bang*fps)-1);
      advanceTime(from*1000/fps);
      return from;
    },{first,last,fps});
    for(let i=from;i<last;i++){
      await p.evaluate(({i,fps,from,start})=>{
        if(i===Math.round(start*fps))CTL.opening.depart();
        if(i>from)advanceTime(1000/fps);
        for(const a of document.getAnimations()){
          a.pause();a.currentTime=Math.max(0,(i/fps-(a.animationName==='depart'?start:CTL.openingTitle.bang))*1000);
        }
      },{i,fps,from,start});
      if(i>=first)await p.screenshot({path:frame(i)});
    }
    // The game makes the sound of the doors itself. Every worker can supply it.
    const info=first?null:await p.evaluate(()=>{
      const wave=a=>{let s='';for(const v of a){const n=Math.round(Math.max(-1,Math.min(1,v))*32000)&65535;s+=String.fromCharCode(n&255,n>>8)}return btoa(s)};
      const {shut,open}=CTL.openingTitle.takes(),{bang,lead}=CTL.openingTitle;
      return {duration:CTL.openingFilm.duration,bang,lead,shut:wave(shut),open:wave(open)};
    });
    await p.close();
    return info;
  }
  try{
    const share=Math.ceil(frames/workers);
    const [{duration,bang,lead,...doors}]=await Promise.all(Array.from({length:workers},(_,k)=>shoot(k*share,Math.min(frames,(k+1)*share))));
    for(const name in doors)fs.writeFileSync(path.join(temp,name+'.raw'),Buffer.from(doors[name],'base64'));
    fs.copyFileSync(frame(Math.round((bang+3.2)*fps)),'design/title-screen.png');
    // Lay every sound on the film's clock, then cut the stretch each video shows.
    const render=(file,from,to,fade)=>{
      const raw=name=>['-f','s16le','-ar','48000','-ac','1','-i',path.join(temp,name+'.raw')],late=t=>'adelay='+Math.round(t*1000)+':all=1';
      execFileSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-start_number',String(Math.round(from*fps)),'-i',path.join(temp,'%d.png'),
        '-i',sound,'-i','assets/music-title.mp3','-i','assets/ambience-title.mp3',...raw('shut'),...raw('open'),
        '-filter_complex','[1:a]volume=0.8[film];[2:a]volume=0.36[theme];[3:a]volume=0.2964[air];'+
          `[theme][air]amix=inputs=2:normalize=0,afade=in:d=0.8,${late(duration)}[title];`+
          `[4:a]pan=stereo|c0=c0|c1=c0,volume=0.32,${late(bang-lead)}[shut];[5:a]pan=stereo|c0=c0|c1=c0,volume=0.64,${late(start)}[open];`+
          `[film][title][shut][open]amix=inputs=4:normalize=0,alimiter=limit=0.95:level=0,atrim=${from}:${to},asetpts=PTS-STARTPTS,afade=out:st=${to-from-fade}:d=${fade}[out]`,
        '-map','0:v','-map','[out]','-t',String(to-from),'-c:a','aac','-b:a','192k',
        '-c:v','libx264','-preset','slow','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',file]);
    };
    render('design/opening-preview.mp4',0,seconds,.6);
    render('design/title-preview.mp4',cut,end,.3);
    console.log('Exported the opening preview, title preview and title screen');
  }finally{
    await b.close();
    for(let i=0;i<frames;i++)fs.rmSync(frame(i),{force:true});
    for(const name of ['shut','open'])fs.rmSync(path.join(temp,name+'.raw'),{force:true});
    fs.rmdirSync(temp);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
