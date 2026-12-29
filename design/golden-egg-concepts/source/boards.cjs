// Lay each concept out on one board, and all three side by side.
// node boards.cjs <folder of pictures> <output folder>
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),[,,from,to]=process.argv;
const all=[
 {n:1,file:'1-egg-rise',c:'#ffd34f',t:'1 · Egg Rise',s:'The Golden Egg is the sun. Each step you finish opens a sunflower and lifts it higher.',
  new:'only the tip is showing',mid:'two flowers are open and it’s lighter',won:'the whole egg clears the fields'},
 {n:2,file:'2-queen-of-the-roost',c:'#ff8a5c',t:'2 · Queen of the Roost',s:'The champion is asleep on the egg. Climb the henhouse ladder and take her seat.',
  new:'she hasn’t noticed you',mid:'now she has, and more of the egg shows',won:'your bird gets the crown and the egg'},
 {n:3,file:'3-the-county-quilt',c:'#4fd0c4',t:'3 · The County Quilt',s:'Every step, badge and extra goal is a patch. Finish one and it’s sewn in bright cloth.',
  new:'the pictures are only chalked on',mid:'the needle is at the patch you’re working on',won:'the finished quilt goes to bed with the egg'}];
const beats=[['new','A new farm'],['mid','Season 3'],['won','You win it']];
(async()=>{
  const b=await chromium.launch(),src=(n,k)=>'data:image/png;base64,'+fs.readFileSync(path.join(from,`${n}-${k}.png`)).toString('base64');
  await Promise.all([...all.map(a=>[a.file,1488,`<div style="--c:${a.c}"><h1>${a.t}</h1><h2>${a.s}</h2>${beats.map(([k,t])=>`<img width=1440 height=900 src="${src(a.n,k)}"><p><b>${t}:</b> ${a[k]}</p>`).join('')}</div>`]),
    ['compare',2232,`<div class="row">${all.map(a=>`<div style="--c:${a.c}"><h1>${a.t}</h1>${beats.map(([k,t])=>`<img width=720 height=450 src="${src(a.n,k)}"><p style="padding:10px 2px 22px"><b>${t}:</b> ${a[k]}</p>`).join('')}</div>`).join('')}</div>`]
  ].map(async([file,w,html])=>{
    const p=await b.newPage({viewport:{width:w,height:900}});
    await p.goto('file:///'+path.join(__dirname,'../../race-day-concepts/source/board.html').replace(/\\/g,'/'));
    await p.evaluate(async([html,w])=>{document.body.style.width=w+'px';document.body.innerHTML=html;await document.fonts.load('32px Coop');await Promise.all([...document.images].map(i=>i.decode()))},[html,w]);
    await p.screenshot({path:path.join(to,file+'.png'),fullPage:true});
  }));
  await b.close();console.log('boards done');
})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
