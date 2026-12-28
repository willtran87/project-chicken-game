// node page.cjs <scene.js> <output folder> [names] [game index.html]
// Opens the game, loads the drawing kits and one scene, and saves what it draws.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const [file,out,only='',game=path.join(__dirname,'../../../index.html')]=process.argv.slice(2);
(async()=>{
  const b=await chromium.launch();
  async function open(){
    const p=await b.newPage({viewport:{width:1440,height:900}});
    p.setDefaultTimeout(60000);
    p.on('pageerror',e=>console.log('page error',String(e).slice(0,400)));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.goto(pathToFileURL(path.resolve(game)).href+'#/play');
    await p.waitForFunction(()=>window.CTL?.ui?.s&&CTL.openingLens&&CTL.farmArt);
    // Hold the game still, so the drawing has the page to itself.
    await p.evaluate(()=>{window.requestAnimationFrame=()=>0;return Promise.all([document.fonts.load('32px Coop'),document.fonts.load('700 16px CoopText')])});
    for(const f of ['../../race-day-concepts/source/kit.js','../../season-finale-concepts/source/kit.js','kit.js',file])await p.addScriptTag({path:path.join(__dirname,f)});
    return p;
  }
  fs.mkdirSync(out,{recursive:true});
  const first=await open(),names=(await first.evaluate(()=>Object.keys(RD.shots))).filter(n=>!only||only.split(',').some(o=>n.includes(o)));
  const lane=async page=>{
    const p=await page;
    for(let n;n=names.shift();){
      const t=Date.now(),url=await p.evaluate(async n=>(await RD.shots[n]()).toDataURL('image/png'),n);
      fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(url.split(',')[1],'base64'));
      console.log(n,Date.now()-t,'ms');
    }
  };
  await Promise.all([first,...Array.from({length:Math.max(0,Math.min(2,names.length-1))},open)].map(lane));
  await b.close();
})().catch(e=>{console.error(String(e).slice(0,900));process.exit(1)});
