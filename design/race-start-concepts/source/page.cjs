// node page.cjs <scene.js> <output folder> [names] [game index.html or address]
// Opens the game on the race, loads the drawing kits and one scene, and saves
// what each picture draws. Every picture gets a page of its own.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const [file,out,only='',game=path.join(__dirname,'../../../index.html')]=process.argv.slice(2);
(async()=>{
  const b=await chromium.launch();
  async function open(){
    const p=await b.newPage({viewport:{width:1440,height:900}});
    p.setDefaultTimeout(20000);p.on('crash',()=>console.log('page crashed'));p.on('pageerror',e=>console.log('page error',String(e.stack||e).slice(0,500)));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.goto((/^http/.test(game)?game:pathToFileURL(path.resolve(game)).href)+'#/play');
    await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy&&CTL.openingLens&&CTL.farmArt&&CTL.county?.describe()?.ready&&document.querySelector('.walker')&&document.querySelector('[data-do=lock]:enabled'));
    // Go to the planning screen first, then swap in the race being drawn.
    await p.evaluate(()=>{CTL.racing.warm=()=>{}});
    await p.locator('[data-do=lock]:visible').first().click();await p.waitForSelector('.heatCard');
    await p.evaluate(()=>{
      const C=CTL,U=C.ui,s=C.create('Gate15');s.revision=U.s.revision;
      C.transact(s,{type:'lock',plan:{bird:s.owners[0].roster.find(id=>s.birds[id].name==='Mabel'),bank:[],drill:null}});
      U.s=s;U.tactic=-1;U.render();
      return Promise.all([document.fonts.load('32px Coop'),document.fonts.load('700 16px CoopText')]);
    });
    if(!/Mabel[^]*Kipper/.test(await p.locator('.racePlan').innerText()))throw Error('The game opened another race');
    // Hold the game still, so the drawing has the page to itself.
    await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
    for(const f of ['../../race-day-concepts/source/kit.js','../../season-finale-concepts/source/kit.js','kit.js',file])await p.addScriptTag({path:path.join(__dirname,f)});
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
  await Promise.all([first,...Array(Math.max(0,Math.min(2,names.length-1))).fill(null)].map(lane));
  await b.close();
})().catch(e=>{console.error(String(e).slice(0,900));process.exit(1)});
