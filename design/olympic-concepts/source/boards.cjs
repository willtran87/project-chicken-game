// Lay each concept out on one board, and all three side by side.
// node boards.cjs <folder of pictures> <output folder>
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),[,,from,to]=process.argv;
const all=[
 {n:1,file:'1-the-mown-field',c:'#ffd34f',t:'1 · The Mown Field',s:'Every event is cut into one field of wheat, and the birds’ long shadows compete across it.',
  choose:'a wider circle is a better chance',play:'the whole rope slides past the marks',flight:'the gap to her shadow is her height'},
 {n:2,file:'2-under-the-turf',c:'#ffa64a',t:'2 · Under the Turf',s:'The ground is cut open. The match is on top, and the moles watch from below.',
  choose:'a roomier burrow is a better chance',play:'the mole’s lamp follows the ribbon',flight:'a mole digs up where she should land'},
 {n:3,file:'3-from-the-tractor-seat',c:'#4fd0c4',t:'3 · From the Tractor Seat',s:'It is dusk, the farms have parked round the field with their lamps on, and you have a front seat.',
  choose:'the needles show your chances',play:'they haul the rope past your bonnet',flight:'the lamps hold her and the dash counts'}];
const beats=[['choose','You choose'],['play','You win a mark'],['flight','Flight School']];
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
