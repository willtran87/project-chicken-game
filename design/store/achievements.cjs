// Writes the 12 badges as Steam achievements: node design/store/achievements.cjs <game url>
// Names, wording and pictures come from the game itself, so the two never disagree.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const out=path.join(__dirname,'achievements');
(async()=>{
  const b=await chromium.launch(),p=await b.newPage({viewport:{width:256,height:256}});
  await p.goto(process.argv[2]);await p.waitForFunction(()=>window.CTL?.journey&&CTL.create);
  const list=await p.evaluate(()=>{
    const s=CTL.create({seed:'STORE-1',farm:'Farm'});
    return CTL.journey.analyze(s).badges.map(b=>({id:b.id,name:b.name,desc:b.desc,won:CTL.journey.badgeArt(b.id,true),open:CTL.journey.badgeArt(b.id,false)}));
  });
  // 16 × 16 drawings at exactly 14 times their size, on the badge's own night sky.
  for(const a of list)for(const [kind,art] of [['won',a.won],['locked',a.open]]){
    await p.setContent('<style>*{margin:0}body{width:256px;height:256px;display:grid;place-items:center;background:'+(kind==='won'?'#3a2030':'#231a2c')+';box-shadow:inset 0 0 0 8px '+(kind==='won'?'#e2a63a':'#4a3d52')+'}svg{width:224px!important;height:224px!important;opacity:1!important;filter:'+(kind==='won'?'none':'grayscale(1) brightness(.62)')+'!important}</style>'+art);
    await p.screenshot({path:path.join(out,a.id+(kind==='won'?'':'-locked')+'.png')});
  }
  await b.close();
  fs.writeFileSync(path.join(out,'achievements.json'),JSON.stringify(list.map(({id,name,desc})=>({id,name,desc,icon:id+'.png',locked:id+'-locked.png'})),null,2)+'\n');
  console.log(list.length+' achievements: '+list.map(a=>a.id).join(', '));
})().catch(e=>{console.error(e.message);process.exit(1)});
