// Render a type board and a moving lineup from the live, articulated models.
// Run from the project root with Playwright, Chromium and ffmpeg available.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch();
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ctl-types-'));
  const frames=84;
  try{
    const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1152,height:836}});
    await page.goto(pathToFileURL(path.resolve('index.html')).href+'#/play');
    await page.waitForSelector('.hero');
    await page.evaluate(()=>document.fonts.ready);
    await page.evaluate(()=>{
      const rows=[['SE','idle',0],['SW','run',3],['NW','walk',6],['NE','interact',2]];
      const root=document.createElement('div');
      root.style.cssText='position:fixed;inset:0;z-index:9999;background:#ffeec5;display:grid;grid-template-columns:repeat(6,192px);grid-template-rows:50px repeat(4,192px);text-align:center;color:#51291b;align-items:center;font:22px var(--display)';
      const founders=CTL.breeds.slice(0,6);
      for(const [title] of founders){
        const h=document.createElement('span');h.innerText=title;root.append(h);
      }
      for(const [dir,action,frame] of rows)for(const breed of founders.keys()){
        const bird=CTL.ui.s.birds[action==='idle'||action==='walk'?1:2];
        root.append(CTL.sprite({...bird,breed},{action,frame,dir}));
      }
      document.body.append(root);
    });
    await page.screenshot({path:'design/chicken-types.png'});
    for(let i=0;i<frames;i++){
      const png=await page.evaluate(i=>{
        const c=document.createElement('canvas');
        c.width=960;c.height=214*Math.ceil((CTL.breeds.length-1)/5);
        const ctx=c.getContext('2d');
        ctx.imageSmoothingEnabled=false;
        ctx.fillStyle='#ffeec5';ctx.fillRect(0,0,c.width,c.height);
        ctx.fillStyle='#51291b';ctx.textAlign='center';ctx.font='22px '+getComputedStyle(document.body).getPropertyValue('--display');
        const t=Math.max(0,Math.min(1,(i-6)/69));
        const yaw=Math.PI*(.25+2*t*t*(3-2*t));
        const pose=i<12?{action:'idle',frame:i,frames:12}
          :i<42?{action:'run',frame:(i-12)%10}
          :i<72?{action:'walk',frame:(i-42)%10}
          :{action:'emote',frame:i-72,frames:12};
        for(let breed=1;breed<CTL.breeds.length;breed++){
          const bird={...CTL.ui.s.birds[1],breed};
          const x=192*((breed-1)%5),y=Math.floor((breed-1)/5)*214;
          ctx.drawImage(CTL.sprite(bird,{yaw,...pose,span:122}),x,y);
          ctx.fillText(CTL.breeds[breed][0],x+96,y+198,184);
        }
        return c.toDataURL().split(',')[1];
      },i);
      fs.writeFileSync(path.join(temp,i+'.png'),Buffer.from(png,'base64'));
    }
    execFileSync('ffmpeg',['-v','error','-y','-framerate','14','-i',path.join(temp,'%d.png'),
      '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none',
      '-loop','0','design/special-motion.gif']);
  }finally{
    await browser.close();
    for(let i=0;i<frames;i++)fs.rmSync(path.join(temp,i+'.png'),{force:true});
    fs.rmdirSync(temp);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
