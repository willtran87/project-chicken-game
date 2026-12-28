// Lay each concept out on one board, and all three side by side.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),dir=process.argv[2];
const all=[
 {n:1,file:'1-big-shadows',c:'#ffb14a',t:'1 · Big Shadows',s:'Each bird’s shadow is what it thinks it is. The bigger shadow is winning.',
  k:['Dash','a racehorse'],g:[['forage','Forage','a fox'],['flair','Flair','a peacock'],['whistle','The whistle','hers takes wing, his is just a rooster'],['win','The win','no pretending: she’s as big as the barn']]},
 {n:2,file:'2-lantern-lap',c:'#4fe6da',t:'2 · Lantern Lap',s:'The crowd’s lanterns turn the leader’s colour. The more blue-green, the bigger her lead.',
  k:['Dash','lanterns held out over the lane'],g:[['forage','Forage','lanterns down on the ground'],['flair','Flair','lanterns strung overhead'],['whistle','The whistle','dark, then every light is hers'],['win','The win','the crowd lets the lanterns go']]},
 {n:3,file:'3-neck-and-neck',c:'#ffd84a',t:'3 · Neck and Neck',s:'The rail between them is the lead. It presses down on whoever is losing.',
  k:['Dash','flat out past the farm'],g:[['forage','Forage','deep in the corn'],['flair','Flair','showing off at the fair'],['whistle','The whistle','she slams the rail down on him'],['win','The win','the flock hops up beside her']]}];
(async()=>{
  const b=await chromium.launch(),src=(n,k)=>'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'out',`s${n}-${k}.png`)).toString('base64');
  await Promise.all([...all.map(a=>[a.file,1488,`<div style="--c:${a.c}"><h1>${a.t}</h1><h2>${a.s}</h2><img width=1440 height=900 src="${src(a.n,'race')}"><p><b>${a.k[0]}:</b> ${a.k[1]}</p><div class="g">${a.g.map(([k,t,d])=>`<div><img src="${src(a.n,k)}"><p><b>${t}:</b> ${d}</p></div>`).join('')}</div></div>`]),
    ['compare',2232,`<div class="row">${all.map(a=>`<div style="--c:${a.c}"><h1>${a.t}</h1><img width=720 height=450 src="${src(a.n,'race')}"><p><b>The whistle</b></p><img style="margin-top:12px" width=720 height=450 src="${src(a.n,'whistle')}"></div>`).join('')}</div>`]
  ].map(async([file,w,html])=>{
    const p=await b.newPage({viewport:{width:w,height:900}});
    await p.goto('file:///'+path.join(__dirname,'board.html').replace(/\\/g,'/'));
    await p.evaluate(async([html,w])=>{document.body.style.width=w+'px';document.body.innerHTML=html;await document.fonts.load('32px Coop');await Promise.all([...document.images].map(i=>i.decode()))},[html,w]);
    await p.screenshot({path:path.join(dir,file+'.png'),fullPage:true});
  }));
  await b.close();console.log('boards done');
})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
