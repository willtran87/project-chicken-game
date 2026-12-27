// Rebuild the static SDF terrain cache without a server or a saved career.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage();
    await p.evaluate(()=>{window.CTL={}});
    for(const name of ['sdf','world','models','pixels','pasture','landscape','league-art','village','county-model'])
      await p.addScriptTag({path:path.resolve(__dirname,'../game/'+name+'.js')});
    const data=await p.evaluate(()=>CTL.countyModel.draw().toDataURL().split(',')[1]);
    const out=path.resolve(__dirname,'../assets/county.png');
    fs.writeFileSync(out,Buffer.from(data,'base64'));
    console.log('Rendered '+fs.statSync(out).size+' bytes of terrain.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
