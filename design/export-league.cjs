// node design/export-league.cjs <local game URL> [output.mp4]
// Capture the actual replay UI and stereo effects of two unmodified fixtures.
'use strict';
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const [url,dest=path.join(__dirname,'league-in-motion.mp4')]=process.argv.slice(2);
globalThis.CTL={};
require('../game/olympic-foley.js');
require('../game/olympic-audio.js');
const {mix,rate}=CTL.olympicAudio;
(async()=>{
  const browser=await require('playwright').chromium.launch();
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'league-film-'));
  const silent=path.join(tmp,'races.mp4'),fps=24,tracks=[];
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'});
    await page.clock.install({time:new Date('2026-12-27T12:00:00Z')});
    await page.clock.pauseAt(new Date('2026-12-27T12:00:01Z'));
    await page.goto(url+'#/play');
    await page.waitForSelector('#range');
    await page.evaluate(async()=>{
      await document.fonts.ready;
      CTL.ui.prefs.mute=true;
      const compile=CTL.leagueAudio.sheet;
      CTL.leagueAudio.sheet=(...args)=>window.effects=compile(...args);
    });
    const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-i','-',
      '-an','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',silent],
      {stdio:['pipe','ignore','inherit'],windowsHide:true});
    const closed=once(ff,'close');
    try{
      for(const [seed,signal,tactic,follow] of [['Hazel-31',1,0,false],['Hazel-0',4,2,true]]){
        const {duration,cues}=await page.evaluate(([seed,signal,tactic,follow])=>{
          const C=CTL,U=C.ui,s=C.create(seed);
          C.transact(s,{type:'lock',plan:{bird:1,bank:[]}});
          C.transact(s,{type:'compete',signal,tactic});
          U.s=s;U.play(C.recordFor(s,s.last),true);
          if(follow!==U.raceStatus().follow)U.raceControl('raceFollow');
          return {duration:U.raceStatus().duration,cues:window.effects};
        },[seed,signal,tactic,follow]);
        const [left,right]=mix(cues,duration/1000);
        const samples=new Float32Array(left.length*2);
        for(let n=0;n<left.length;n++){
          samples[2*n]=left[n];samples[2*n+1]=right[n];
        }
        tracks.push(Buffer.from(samples.buffer));
        for(let i=0;i<Math.round(fps*duration/1000);i++){
          await page.evaluate(t=>advanceTime(t-CTL.ui.raceStatus().elapsed),i*1000/fps);
          const image=await page.screenshot({type:'jpeg',quality:96});
          if(!ff.stdin.write(image))await once(ff.stdin,'drain');
        }
        console.log(seed,cues.length,'effects',await page.locator('#comment').innerText());
      }
    }finally{
      ff.stdin.end();
      if((await closed)[0]!==0)throw Error('Replay video export failed');
    }
    execFileSync('ffmpeg',['-v','error','-y','-i',silent,'-f','f32le','-ar',String(rate),'-ac','2','-i','-',
      '-c:v','copy','-c:a','aac','-ar','44100','-b:a','160k','-af','volume=4dB,alimiter=limit=0.95:latency=1',
      '-movflags','+faststart',dest],{input:Buffer.concat(tracks),windowsHide:true});
  }finally{
    await browser.close();
    if(fs.existsSync(silent))fs.unlinkSync(silent);
    fs.rmdirSync(tmp);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
