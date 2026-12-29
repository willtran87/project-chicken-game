// Lay each concept out on one board, and all three side by side.
// node boards.cjs <folder of pictures> <output folder>
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),[,,from,to]=process.argv;
const all=[
 {n:1,file:'1-the-long-table',c:'#ffd34f',t:'1 · The Long Table',s:'The league table is a real table. The leaders get the good chairs, and there’s a pie on your plate for every win.',
  mid:'four wins, four pies. Last place has none',end:'it’s darker, the lamps are brighter and the pies have piled up'},
 {n:2,file:'2-make-hay',c:'#ff9a4c',t:'2 · Make Hay',s:'Every win puts another bale under your bird, so you can see how far ahead or behind you are.',
  mid:'you’re one bale clear of the next two farms',end:'seven wins make a stack that towers over the rest'},
 {n:3,file:'3-two-seats-on-the-wagon',c:'#5fd0c4',t:'3 · Two Seats on the Wagon',s:'The wagon to County has two seats. The middle of the table walks behind, and the bottom two are stuck in a puddle.',
  mid:'you’re riding. Third has as many wins as second',end:'the bottom two turn round for Backyard'}];
const beats=[['mid','Day 5'],['end','After day 7']];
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
