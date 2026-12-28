// Lay each concept out on one board, and all three side by side.
// node boards.cjs <folder of pictures> <output folder>
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),[,,from,to]=process.argv;
const all=[
 {n:1,file:'1-last-lantern-lit',c:'#ffb14a',t:'1 · Last Lantern Lit',s:'Every bidder brings a lantern and blows it out when the price passes their limit.',
  bid:'five of eleven farms are still lit',won:'yours is the last light burning',lost:'yours goes out, theirs stays lit'},
 {n:2,file:'2-tip-the-plank',c:'#63d3c4',t:'2 · Tip the Plank',s:'Two farms pile grain on a seesaw. The bird slides to whoever pays more.',
  bid:'he wobbles as the price climbs',won:'your end drops, he slides to you',lost:'yours flies up, he slides away'},
 {n:3,file:'3-who-lifts-the-lid',c:'#ffd84a',t:'3 · Who Lifts the Lid',s:'You wait inside the crate with the bird until somebody opens it.',
  bid:'the bidders look in at the gap',won:'your birds lift the lid',lost:'they lift it, and Mabel looks in'}];
const beats=[['bid','The bidding'],['won','You win'],['lost','You’re outbid']];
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
