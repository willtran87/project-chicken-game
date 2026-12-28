// Lay each concept out on one board, and all three side by side.
// node boards.cjs <folder of pictures> <output folder>
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),[,,from,to]=process.argv;
const all=[
 {n:1,file:'1-hold-it-to-the-light',c:'#ffb14a',t:'1 · Hold It to the Light',s:'The barn is dark and the egg is the only light. Hatching it lights the room.',
  egg:'hold to see who is inside',hatch:'a tiny chick throws a giant shadow',season:'only her shadow wears the crown'},
 {n:2,file:'2-best-in-show',c:'#63d3c4',t:'2 · Best in Show',s:'Your season is pinned along the judging table. Then the judges score the chick.',
  egg:'the judge finds the first crack',hatch:'the judges’ paddles are her three skills',season:'your best bird takes the stand'},
 {n:3,file:'3-the-ride-home',c:'#ffd84a',t:'3 · The Ride Home',s:'The fair is behind you. Each lantern along the lane is a race you won.',
  egg:'keep it warm on the way home',hatch:'she arrives before you do',season:'your new league is on the gate'}];
const beats=[['egg','The egg'],['hatch','The hatch'],['season','The new season']];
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
