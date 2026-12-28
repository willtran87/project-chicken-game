// Lay each concept out on one board, and all three side by side.
// node boards.cjs <folder of pictures> <output folder>
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),[,,from,to]=process.argv;
const all=[
 {n:1,file:'1-on-the-line',c:'#ff9db0',t:'1 · On the Line',s:'You plan at the start line. Each sheet is a heat, and the bigger shadow is ahead.',
  plan:'the hem shows your odds',whistle:'her peacock outgrows his',start:'they run from where they stood'},
 {n:2,file:'2-three-doors',c:'#ffc35a',t:'2 · Three Doors',s:'You wait in the dark barn. The wider a door stands open, the better your chance.',
  plan:'the middle door is nearly shut',whistle:'that door slides open',start:'every door opens on the track'},
 {n:3,file:'3-the-corncob-cup',c:'#ffe04f',t:'3 · The Corncob Cup',s:'They play the race out first, with corncobs on a hay bale.',
  plan:'the cob in front is ahead',whistle:'her cob jumps past his',start:'the real birds take over'}];
const beats=[['plan','The plan'],['whistle','You whistle'],['start','The start']];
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
