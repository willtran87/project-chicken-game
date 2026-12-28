// Render the game's actual preview animations and dry sound effects.
// Run with --audio to refresh the fallback MP3s using Node and FFmpeg.
// Pass a served project URL instead to render the comparison in Chromium.
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
globalThis.CTL={};
require('../game/signature-audio.js');
const {samples,rate}=CTL.signatureAudio;
const fps=30,length=2.6;
(async()=>{
  if(process.argv[2]==='--audio'){
    for(let i=1;i<=15;i++)for(const mode of [false,true,'hatch']){
      const file='assets/'+(mode==='hatch'?'hatch':mode?'footstep':'power')+'-'+i+'.mp3';
      execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',String(rate),'-ac','1',
        '-i','pipe:0','-ar','48000','-b:a','96k',file],{input:Buffer.from(samples(i,mode).buffer)});
    }
    return;
  }
  const {chromium}=require('playwright');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ctl-signatures-'));
  const browser=await chromium.launch();
  let frames=0;
  try{
    const page=await browser.newPage({reducedMotion:'reduce'});
    // Read the county texture and canvas under the same HTTP origin.
    const url=process.argv[2]||'http://127.0.0.1:8563/project-chicken-game/';
    await page.goto(url+'#/play');
    await page.waitForFunction(()=>CTL.county.describe()?.ready);
    const count=await page.evaluate(async()=>{
      await document.fonts.ready;
      const create=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
      const board=create(864,432),screen=create(392,224),ctx=board.getContext('2d');
      ctx.imageSmoothingEnabled=false;
      const font=getComputedStyle(document.body).getPropertyValue('--display');
      const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
      function text(str,x,y,size,color,align='left'){
        ctx.font=size+'px '+font;
        ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(str,x,y);
      }
      const dark='#291a20',gold='#ffd36f',paper='#ffefca';
      window.drawPair=(i,t)=>{
        const bird={...CTL.ui.s.birds[1],breed:i,plume:(i-1)%4},walk=t>=1.64;
        rect(0,0,864,432,dark);
        rect(5,5,854,422,'#b26635');
        rect(8,8,848,416,'#4b2a22');
        rect(10,10,844,68,'#733c25');
        rect(10,10,844,3,'#da9855');
        rect(10,76,844,2,'#23161c');
        text(CTL.breeds[i][0],34,55,32,paper);
        text(CTL.signatures[i],830,55,28,gold,'right');
        for(const side of [0,1]){
          const x=28+416*side,on=side===Number(walk),c=on?gold:'#94624a';
          rect(x,94,392,266,dark);
          rect(x,94,392,3,c);rect(x,357,392,3,c);
          rect(x,97,3,260,c);rect(x+389,97,3,260,c);
          rect(x+3,97,386,37,on?'#a5552b':'#38242a');
          text(side?'Farm walk':'Race ability',x+196,122,22,on?paper:'#cfa789','center');
          if(on){
            for(let k=0;k<5;k++){
              const h=4+Math.round(15*Math.abs(Math.sin(11*t+1.08*k)));
              rect(x+24+k*6,115-(h>>1),4,h,c);
            }
          }
          if(side)CTL.yardFX.preview(screen,bird,t/6.4);
          else CTL.racing.preview(screen,bird,Math.min(1,t/2));
          ctx.drawImage(screen,3,0,386,224,x+3,133,386,224);
        }
        text('Chicken League',30,404,21,'#f4cd9b');
        const n=CTL.breeds.length-1;
        for(let j=1;j<=n;j++)rect(372+j*23,389,17,10,j<i?'#d69748':j===i?gold:'#80503b');
        text(i+' / '+n,832,404,21,paper,'right');
        return board.toDataURL().split(',')[1];
      };
      return CTL.breeds.length-1;
    });
    const mix=new Float32Array(rate*length*count);
    for(let i=1;i<=count;i++){
      for(const walk of [false,true]){
        // Four or six special contacts per crossing, at the game cadence.
        const step=([1,4,8,14].includes(i)?4.25:4.75)*length/6;
        const clip=samples(i,walk),at=rate*((i-1)*length+(walk?step:.32));
        mix.set(clip,Math.round(at));
      }
      for(let frame=0;frame<fps*length;frame++){
        const png=await page.evaluate(([i,t])=>drawPair(i,t),[i,frame/fps]);
        fs.writeFileSync(path.join(dir,frames++ +'.png'),Buffer.from(png,'base64'));
      }
    }
    const audio=path.join(dir,'cues.f32');
    fs.writeFileSync(audio,Buffer.from(mix.buffer));
    execFileSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',path.join(dir,'%d.png'),
      '-f','f32le','-ar',String(rate),'-ac','1','-i',audio,
      '-vf','scale=1728:864:flags=neighbor','-c:v','libx264','-crf','17','-pix_fmt','yuv420p',
      '-af','volume=1.7','-ar','48000','-c:a','aac','-b:a','144k','-movflags','+faststart','design/chicken-sounds.mp4']);
    console.log('Rendered',count,'pairs in',frames,'frames');
  }finally{
    await browser.close();
    for(let i=0;i<frames;i++)fs.rmSync(path.join(dir,i+'.png'),{force:true});
    fs.rmSync(path.join(dir,'cues.f32'),{force:true});
    fs.rmdirSync(dir);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
