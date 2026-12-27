// node design/mix-opening.cjs <original-score.wav> <original-foley.wav>
// Render the arena accents once. One local track keeps every cut and effect
// locked to the same clock even when the browser drops a frame.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const [score,foley]=process.argv.slice(2);
if(!score||!foley)throw Error('Pass the two original Sound WAV paths, score first.');
(async()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ctl-foley-'));
  const b=await chromium.launch(),rate=48000,sound=path.join(temp,'effects.f32');
  try{
    const p=await b.newPage();
    await p.goto(pathToFileURL(path.resolve('index.html')).href+'#/title');
    await p.waitForSelector('.beginGame');
    const duration=await p.evaluate(()=>CTL.openingFilm.duration);
    const mix=await p.evaluate(async rate=>{
      // Reuse the arena effects, scheduling each on the local film timeline.
      let at=0;
      const ctx=new OfflineAudioContext(1,Math.round(rate*CTL.openingFilm.duration),rate);
      Object.defineProperty(ctx,'currentTime',{get(){return at}});
      window.AudioContext=function(){return ctx};
      for(const [time,kind] of CTL.openingFilm.sounds){at=time;CTL.ui.sfx(kind)}
      const rendered=await ctx.startRendering();
      const samples=rendered.getChannelData(0);
      const bytes=new Uint8Array(samples.buffer);
      let encoded='';
      for(let i=0;i<bytes.length;i+=16384)encoded+=String.fromCharCode(...bytes.subarray(i,i+16384));
      return btoa(encoded);
    },rate);
    const audio=Buffer.from(mix,'base64');
    if(!audio.some(byte=>byte))throw Error('Effects track was empty');
    fs.writeFileSync(sound,audio);

    // Bring up the quiet pizzicato and snare, then leave space for the gate,
    // wingbeats and final cheer. Recut the field recording around the visuals.
    const filters=[
      "[0:a]volume='if(lt(t,3.1),2.4,if(lt(t,3.46),2.4-4.7*(t-3.1),if(between(t,5.92,6.86),1.35,0.7)))':eval=frame[score]",
      '[1:a]asplit=4[a][b][c][d]',
      '[a]atrim=end=3.06,highpass=f=160,volume=33dB,afade=in:d=0.16,afade=out:st=2.62:d=0.44[birds]',
      '[b]atrim=start=3.12:end=5.41,asetpts=PTS-STARTPTS,volume=-3dB,afade=in:d=0.06,afade=out:st=2.03:d=0.23,adelay=552:all=1[rooster]',
      '[c]atrim=start=6.89:end=8.65,asetpts=PTS-STARTPTS,volume=17dB,afade=in:d=0.08,afade=out:st=1.36:d=0.4,adelay=6890:all=1[wings]',
      '[d]atrim=start=8.36,asetpts=PTS-STARTPTS,volume=-3dB,afade=in:d=0.66,afade=out:st=2.51:d=0.69,adelay=8380:all=1[crowd]',
      '[2:a]pan=stereo|c0=c0|c1=c0,volume=8dB[accents]',
      '[score][birds][rooster][wings][crowd][accents]amix=inputs=6:normalize=0,atrim=end='+duration+',afade=out:st='+(duration-.15)+':d=0.15[out]'
    ];
    const master='design/first-flight.wav';
    const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-y',...args]);
    ff('-i',score,'-i',foley,'-f','f32le','-ar',String(rate),'-ac','1','-i',sound,
      '-filter_complex',filters.join(';'),'-map','[out]','-c:a','pcm_s16le',master);
    ff('-i',master,'-c:a','libmp3lame','-q:a','2','assets/first-flight.mp3');
  }finally{
    await b.close();fs.rmSync(sound,{force:true});fs.rmdirSync(temp);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
