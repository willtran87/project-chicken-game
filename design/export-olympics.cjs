// Export five free-practice clips from the game's own timeline.
// node design/export-olympics.cjs <local game URL> [output.mp4]
'use strict';
// node design/export-olympics.cjs --audio   (refresh the media-only fallback)
const {spawn,execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os');
globalThis.CTL={};
require('../game/olympic-foley.js');
require('../game/olympic-audio.js');
const {mix,rate}=CTL.olympicAudio;
const {once}=require('node:events');
const path=require('node:path');
const [url='http://127.0.0.1:8563/project-chicken-game/',dest=path.join(__dirname,'olympics-in-motion.mp4')]=process.argv.slice(2);
(async()=>{
  if(url==='--audio'){
    const folder=path.join(__dirname,'..','assets','olympics');
    fs.mkdirSync(folder,{recursive:true});
    for(const name of CTL.olympicAudio.names){
      const data=CTL.olympicAudio.sample(name);
      execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',String(rate),'-ac','1','-i','pipe:0',
        '-b:a','80k',path.join(folder,name+'.mp3')],{input:Buffer.from(data.buffer),windowsHide:true});
    }
    return;
  }
  const browser=await require('playwright').chromium.launch();
  const fps=30,tracks=[];
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'chicken-olympics-'));
  const silent=path.join(tmp,'pictures.mp4');
  const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-i','-',
    '-an','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',silent],
    {stdio:['pipe','ignore','inherit'],windowsHide:true});
  const closed=once(ff,'close');
  try{
    const p=await browser.newPage({reducedMotion:'no-preference'});
    const idle=()=>p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    await p.goto(url+'#/play');await idle();
    p.on('pageerror',err=>{console.error(err);process.exitCode=1});
    await p.evaluate(async()=>{
      await document.fonts.ready;
      const out=document.createElement('canvas');
      out.width=1040;out.height=760;
      const g=out.getContext('2d'),font=getComputedStyle(document.body).getPropertyValue('--display');
      const box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
      const text=(s,x,y,px,c,align='center',limit=975)=>{
        g.font=px+'px '+font;g.textAlign=align;g.fillStyle=c;g.fillText(s,x,y,limit);
      };
      window.capture=({i,title,f,progress})=>{
        const el=document.querySelector('.olySeek'),field=document.querySelector('#popup canvas');
        el.value=String(f*100);el.dispatchEvent(new Event('input',{bubbles:true}));
        const ink='#391d1d',cream='#fff1c3',gold='#ffcd53',blue='#12496b';
        box(ink,0,0,1040,760);box('#5c3024',6,6,1028,748);
        for(let j=0;j<22;j++){
          box(j%2?'#653522':'#763f26',9,10+j*34,1022,31);
          for(let n=0;n<19;n++)box('#ffcc7220',12+(j*211+n*183)%957,15+j*34+n%4*6,14+n*2,1);
        }
        box(ink,10,10,1020,74);box(blue,12,12,1016,68);
        text('Chicken Olympics',32,58,33,cream,'left');
        text(title,520,59,38,gold);
        for(let n=0;n<5;n++){
          box(ink,812+n*41,27,37,39);box(n===i?gold:'#31668b',815+n*41,30,31,32);
          text(n+1,830+n*41,54,24,n===i?ink:cream);
        }
        const s=Math.min(985/field.width,518/field.height),w=Math.round(s*field.width),h=Math.round(s*field.height);
        const left=Math.round((1040-w)/2),top=Math.round(357-h/2);
        box(ink,left-9,top-9,w+18,h+19);box('#ffce73',left-6,top-6,w+12,h+12);
        box(ink,left-3,top-3,w+6,h+6);
        g.imageSmoothingEnabled=false;g.drawImage(field,left,top,w,h);
        box(ink,10,631,1020,119);box('#ffdf94',13,634,1014,112);box(cream,16,637,1008,106);
        text(document.querySelector('.wwTicker').textContent,520,679,35,ink);
        text(document.querySelector('.wwSkip span').textContent,520,719,28,blue);
        box('#99612c',16,736,1008,7);box('#de8b16',16,736,Math.round(1008*progress),7);
        return out.toDataURL().split(',')[1];
      };
    });
    const click=async(...keys)=>{
      for(const key of keys){
        await p.locator((key==='olympics'?'#app':'dialog[open]')+' [data-do="'+key+'"]:visible').first().click();
        await idle();
      }
    };
    const titles=['Worm Wars','Flight School','Obstacle Course','Relay Race','Tug of War'];
    async function clip(i,seconds,lo=0,hi=1){
      await click('olyPause');
      const count=Math.round(fps*seconds);
      // Use the true frame count, including rounding at 30 fps. The cue sheet
      // comes from this specific practice turn, including its faults and wind.
      const cues=await p.evaluate(()=>CTL.ui.olympics.soundCues());
      if(!cues.length)throw Error('Missing sound cues for '+titles[i]);
      const [left,right]=mix(cues,count/fps);
      const samples=new Float32Array(left.length*2);
      for(let n=0;n<left.length;n++){
        samples[2*n]=left[n];samples[2*n+1]=right[n];
      }
      tracks.push(Buffer.from(samples.buffer));
      for(let j=0;j<count;j++){
        const f=Math.min(1,j/(count-1));
        const data=await p.evaluate(args=>window.capture(args),{i,title:titles[i],f,progress:lo+f*(hi-lo)});
        if(!ff.stdin.write(Buffer.from(data,'base64')))await once(ff.stdin,'drain');
      }
      console.log(titles[i],await p.locator('.wwTicker').innerText(),await p.locator('.wwSkip span').innerText());
    }
    await click('olympics','wormWars','wormPractice:1','wormCall:tug');await clip(0,3.6);
    await click('flight','flightPractice:1','flightPace:sprint','flightRun');await clip(1,1,0,.2);
    await click('flightSkip','flightCue:crest');await clip(1,4,.2,1);
    await click('obstacles','obstaclePractice:1','obstacleCall:focus');await clip(2,4.3);
    await click('relayRace','relayPractice','relayRaceCall:1','relaySkip','relaySignal','relayRaceCall:1');await clip(3,4.8);
    await click('tug','tugPractice','tugCall:2');await clip(4,3.35,0,.5);
    await click('tugSkip','tugCall:0');await clip(4,3.35,.5,1);
  }finally{
    ff.stdin.end();await browser.close();
    if((await closed)[0]!==0)throw Error('Video export failed');
  }
  try{
    execFileSync('ffmpeg',['-v','error','-y','-i',silent,'-f','f32le','-ar',String(rate),'-ac','2','-i','-',
      '-c:v','copy','-c:a','aac','-ar','44100','-b:a','160k','-af','volume=4dB,alimiter=limit=0.95:latency=1',
      '-movflags','+faststart',dest],{input:Buffer.concat(tracks),windowsHide:true});
  }finally{
    fs.unlinkSync(silent);fs.rmdirSync(tmp);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
