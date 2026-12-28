// Node, Playwright/Chromium, FFmpeg. Export from the live game renderers.
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
globalThis.CTL={};require('../game/signature-audio.js');
const {samples,rate}=CTL.signatureAudio;
(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chicken-hatches-'));
  const browser=await chromium.launch(),fps=30;
  let count=0;
  try{
    const p=await browser.newPage({reducedMotion:'reduce'});
    await p.goto((process.argv[2]||'http://127.0.0.1:8563/project-chicken-game/')+'#/play');
    await p.waitForSelector('.walker');
    const {n,duration}=await p.evaluate(async()=>{
      await document.fonts.ready;
      const cv=document.createElement('canvas'),board=document.createElement('canvas');
      board.width=392;board.height=260;
      const g=board.getContext('2d');
      g.font='18px '+getComputedStyle(document.body).getPropertyValue('--display');
      window.take=(breed,t)=>{
        const b={...CTL.ui.s.birds[1],breed};
        CTL.hatchArt.render(cv,b,Math.min(1,t*1000/CTL.hatchArt.duration));
        g.drawImage(cv,0,0);
        g.fillStyle='#29192b';g.fillRect(0,224,392,36);
        g.fillStyle='#ffbc60';g.fillRect(0,224,392,2);
        g.fillText(String(breed).padStart(2,'0')+' / 15',12,249);
        g.fillStyle='#fff4cb';g.fillText(CTL.breeds[breed][0],96,249);
        for(let i=0;i<15;i++){
          g.fillStyle=i<breed?'#ffc35d':'#684248';
          g.fillRect(268+7*i,239,5,7);
        }
        return board.toDataURL().split(',')[1];
      };
      return {n:CTL.breeds.length-1,duration:CTL.hatchArt.duration};
    });
    const frames=Math.ceil(duration*fps/1000)+9;
    const mix=new Float32Array(n*frames*rate/fps);
    for(let i=1;i<=n;i++){
      mix.set(samples(i,'hatch'),(i-1)*frames*rate/fps);
      for(let f=0;f<frames;f++){
        const png=await p.evaluate(([i,t])=>take(i,t),[i,f/fps]);
        fs.writeFileSync(path.join(dir,count++ +'.png'),Buffer.from(png,'base64'));
      }
    }
    const audio=path.join(dir,'mix.f32');
    fs.writeFileSync(audio,Buffer.from(mix.buffer));
    execFileSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',path.join(dir,'%d.png'),
      '-f','f32le','-ar',String(rate),'-ac','1','-i',audio,
      '-vf','scale=1568:1040:flags=neighbor','-c:v','libx264','-crf','16','-pix_fmt','yuv420p',
      '-af','volume=1.7','-ar','48000','-c:a','aac','-b:a','144k','-movflags','+faststart','design/hatching.mp4']);
    console.log('Rendered',n,'hatches',count,'frames');
  }finally{
    await browser.close();
    for(let i=0;i<count;i++)fs.rmSync(path.join(dir,i+'.png'),{force:true});
    fs.rmSync(path.join(dir,'mix.f32'),{force:true});fs.rmdirSync(dir);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
