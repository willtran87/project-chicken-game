// node page.cjs <scene.js> <output folder> [names]
// Opens the game, loads the drawing kits and one scene, and saves what each
// picture draws. Every picture gets a page of its own, two at a time.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const [file,out,only='']=process.argv.slice(2),game=path.join(__dirname,'../../../index.html');
(async()=>{
  const b=await chromium.launch();
  async function open(){
    const p=await b.newPage({viewport:{width:1440,height:900}});
    p.setDefaultTimeout(25000);p.on('pageerror',e=>console.log('page error',String(e.stack||e).slice(0,500)));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.goto(pathToFileURL(game).href+'#/play');
    await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy&&CTL.openingLight&&CTL.openingArt&&CTL.openingStory&&CTL.county?.describe()?.ready);
    await p.evaluate(()=>Promise.all([document.fonts.load('32px Coop'),document.fonts.load('700 16px CoopText')]));
    // Hold the game still, so the drawing has the page to itself.
    await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
    for(const f of ['../../race-day-concepts/source/kit.js','../../season-finale-concepts/source/kit.js','../../olympic-concepts/source/kit.js','../../standings-concepts/source/kit.js','kit.js',file])await p.addScriptTag({path:path.join(__dirname,f)});
    return p;
  }
  fs.mkdirSync(out,{recursive:true});
  const first=await open(),names=(await first.evaluate(()=>Object.keys(RD.shots))).filter(n=>!only||only.split(',').some(o=>n.includes(o)));
  const lane=async page=>{
    for(let n;n=names.shift();page=null){
      const p=page||await open(),t=Date.now();
      await p.evaluate(n=>RD.shots[n](),n);await p.waitForTimeout(150);
      await p.screenshot({path:path.join(out,n+'.png')});await p.close();
      console.log(n,Date.now()-t,'ms');
    }
  };
  await Promise.all([first,...names.length>1?[null]:[]].map(lane));
  await b.close();
})().catch(e=>{console.error(String(e).slice(0,900));process.exit(1)});
