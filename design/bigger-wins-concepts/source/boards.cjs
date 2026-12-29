// Lay the concepts out on boards. node boards.cjs <folder of pictures> <output folder>
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),[,,from,to]=process.argv;
const wins=[
 {n:1,file:'1-struck-in-gold',c:'#ffd34f',t:'1 · Struck in Gold',s:'Your medal is struck in front of you at the forge. The metal glows white, and its colour as it cools tells you where you came.',a:'one blow, and all four birds are waiting on it',b:'your own bird, pressed into the gold'},
 {n:2,file:'2-cut-into-the-field',c:'#ff9a4c',t:'2 · Cut into the Field',s:'The whole wheat field is cut into a picture of the winner, big enough to see from the air.',a:'it starts with the comb. Whose is it?',b:'your bird, as big as the field'},
 {n:3,file:'3-carried-home',c:'#5fd0c4',t:'3 · Carried Home',s:'The crowd runs on, and the birds you beat carry you home with the sun behind you. Come second and you do the carrying.',a:'the bell goes and the field fills up',b:'Tilly, Daisy and Relish take the weight'}];
const races=[
 {file:'4-the-whole-league',c:'#ffd34f',t:'A · The Whole League',s:'All eight farms in your league already race the same course on the same day. Now you’d see them all, and each pair is its own race.',pics:[['r-gate','The start','everyone lines up. You still plan against one rival'],['r-run','Heat 3','big shadows for your race, and the other scores as they happen'],['r-line','The line','the first of each pair wins its heat']]},
 {file:'5-four-to-a-race',c:'#ff9a4c',t:'B · Four to a Race',s:'New rules. Four farms race at once, every place scores points, and all four shadows matter.',pics:[['r-four','Heat 3','second place still pays, so there’s a race behind the leader']]}];
(async()=>{
  const b=await chromium.launch(),img=(n,w,h)=>`<img width=${w} height=${h} src="data:image/png;base64,${fs.readFileSync(path.join(from,n+'.png')).toString('base64')}">`,cap=(t,s)=>`<p><b>${t}:</b> ${s}</p>`,head=a=>`<h1>${a.t}</h1><h2>${a.s}</h2>`;
  const small=(n,t,w=720)=>`<div>${img(n,w,w*.625)}<p style="padding:10px 2px 22px">${t}</p></div>`;
  await Promise.all([
    ...wins.map(a=>[a.file,1488,`<div style="--c:${a.c}">${head(a)}${img(a.n+'-a',1440,900)}${cap('First',a.a)}${img(a.n+'-b',1440,900)}${cap('Then',a.b)}</div>`]),
    ...races.map(a=>[a.file,1488,`<div style="--c:${a.c}">${head(a)}${a.pics.map(([n,t,s])=>img(n,1440,900)+cap(t,s)).join('')}</div>`]),
    ['compare-wins',2232,`<div class="row">${wins.map(a=>`<div style="--c:${a.c}"><h1>${a.t}</h1>${small(a.n+'-a','<b>First:</b> '+a.a)}${small(a.n+'-b','<b>Then:</b> '+a.b)}</div>`).join('')}</div>`],
    ['compare-races',2232,`<div class="row"><div style="--c:#cdbfd0"><h1>Today</h1>${small('now-race','<b>Two birds</b> on the whole track')}</div>${races.map(a=>`<div style="--c:${a.c}"><h1>${a.t}</h1>${small(a.pics[a.pics.length>1?1:0][0],a.pics.length>1?'<b>Eight birds.</b> Same rules':'<b>Four birds.</b> New rules')}</div>`).join('')}</div>`],
    ['today',1488,`<div style="--c:#ffd34f"><div class="g">${small('now-win','<b>Winning gold</b> today',717)}${small('now-race','<b>A league race</b> today',717)}</div></div>`]
  ].map(async([file,w,html])=>{
    const p=await b.newPage({viewport:{width:w,height:300}});
    await p.goto('file:///'+path.join(__dirname,'../../race-day-concepts/source/board.html').replace(/\\/g,'/'));
    await p.evaluate(async([html,w])=>{document.body.style.width=w+'px';document.body.innerHTML=html;await document.fonts.load('32px Coop');await Promise.all([...document.images].map(i=>i.decode()))},[html,w]);
    await p.screenshot({path:path.join(to,file+'.png'),fullPage:true});await p.close();
  }));
  await b.close();console.log('boards done');
})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
