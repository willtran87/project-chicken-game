// Open the running game, load the drawing kit and one scene file, and save what it draws.
// Up to three pictures are drawn at once, each in a page of its own.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [file,only='']=process.argv.slice(2);
(async()=>{
  const b=await chromium.launch();
  async function open(){
    const p=await b.newPage({viewport:{width:1440,height:900}});
    p.setDefaultTimeout(60000);
    p.on('console',m=>{if(m.text().startsWith('rd'))console.log(m.text())});
    p.on('pageerror',e=>console.log('page error',String(e).slice(0,300)));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.goto('http://127.0.0.1:8791/project-chicken-game/#/play',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.CTL?.ui?.s&&CTL.openingLens&&CTL.farmArt);
    // Hold the game still, so the drawing has the page to itself.
    await p.evaluate(()=>{window.requestAnimationFrame=()=>0;return Promise.all([document.fonts.load('32px Coop'),document.fonts.load('700 16px CoopText')])});
    for(const f of ['kit.js',file])await p.addScriptTag({path:path.join(__dirname,f)});
    return p;
  }
  const first=await open();
  const names=(await first.evaluate(()=>Object.keys(RD.shots))).filter(n=>!only||only.split(',').some(o=>n.includes(o)));
  const lane=async page=>{
    const p=await page;
    for(let n;n=names.shift();){
      const t=Date.now(),{url,tall}=await p.evaluate(async n=>{RD.tall=[];const cv=await RD.shots[n](),t=RD.tall.sort((a,b)=>b-a);return {url:cv.toDataURL('image/png'),tall:t.slice(0,4)}},n);
      fs.writeFileSync(path.join(__dirname,'out',n+'.png'),Buffer.from(url.split(',')[1],'base64'));
      console.log(n,Date.now()-t,'ms, tallest birds in px:',tall.join(' '));
    }
  };
  await Promise.all([first,...Array.from({length:Math.min(2,names.length-1)},open)].map(lane));
  await b.close();
})().catch(e=>{console.error(String(e).slice(0,900));process.exit(1)});
