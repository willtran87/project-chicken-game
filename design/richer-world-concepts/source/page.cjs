// Open the running game, load the drawing kit and one scene file, and save what it draws.
// Up to three pictures are drawn at once, each in a page of its own.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [files,only='',out=path.join(__dirname,'out')]=process.argv.slice(2);
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch();
  async function open(){
    const p=await b.newPage({viewport:{width:1280,height:800}});
    p.setDefaultTimeout(100000);
    p.on('console',m=>{if(m.text().startsWith('rw'))console.log(m.text())});
    p.on('pageerror',e=>console.log('page error',String(e).slice(0,300)));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.goto('http://127.0.0.1:8791/project-chicken-game/#/play',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.CTL?.ui?.s&&CTL.openingLight&&CTL.farmArt&&CTL.barnArt&&CTL.countyModel);
    // Hold the game still, so the drawing has the page to itself.
    await p.evaluate(()=>{window.requestAnimationFrame=()=>0;return Promise.all([document.fonts.load('32px Coop'),document.fonts.load('700 16px CoopText')])});
    for(const f of files.split(','))await p.addScriptTag({path:path.join(__dirname,f+'.js')});
    return p;
  }
  const first=await open();
  const names=(await first.evaluate(()=>Object.keys(RW.shots))).filter(n=>!only||only.split(',').some(o=>n.includes(o)));
  const lane=async page=>{
    const p=await page;
    for(let n;n=names.shift();){
      const t=Date.now(),url=await p.evaluate(async n=>(await RW.shots[n]()).toDataURL('image/png'),n);
      fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(url.split(',')[1],'base64'));
      console.log(n,Date.now()-t,'ms');
    }
  };
  await Promise.all([first,...Array.from({length:Math.min(2,names.length-1)},open)].map(lane));
  await b.close();
})().catch(e=>{console.error(String(e).slice(0,900));process.exit(1)});
