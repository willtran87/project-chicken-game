// Opens every place and dialog, walks its tabs with the shoulder buttons and fails if the directions cannot reach a button.
const pw=require('playwright'),P=require('./lib/controller.cjs'),{career}=require('../design/store/stage.cjs'),[,,url,engine='chromium',w=1280,h=800]=process.argv;
const LISTS=[
 ['menu','dates','wallet','settings','help','news','rename:0','rename:1','hotkeys','credits','quick','owner:1','bird:1','train:1','replayCode','spar'],
 ['book:0','book:1','book:2','book:3','desk:0','desk:1','desk:2','desk:3','desk:4','desk:5','desk:6','alumni','journey','scout'],
 ['tab:nest','tab:club','tab:league','tab:market','tab:match','daily','circuit','podium','watchlist:1'],
 ['tab:grounds','olympicBoard','olympics','wormWars','flight','obstacles','relayRace','tug','carnival','homecoming','playDuel']];
// These lists open on a farm in its third season, so charts and records have something in them.
const PLAYED=[1,2];
(async()=>{
  const b=await pw[engine].launch();let bad=0,total=0;const tiny={},faint={},read={count:0,least:99,where:''};
  await Promise.all(LISTS.map(async(list,n)=>{
    const pg=await b.newPage({viewport:{width:+w,height:+h},reducedMotion:'reduce'});pg.on('pageerror',e=>console.log('ERR',list[0],e.message.slice(0,200)));
    await P.install(pg);await pg.goto(url+'#/play');await pg.waitForSelector('.walker',{timeout:15000});
    if(PLAYED.includes(n)){await career(pg,url,{season:3,day:4});await pg.waitForSelector('.walker',{timeout:15000})}
    await pg.evaluate(()=>{CTL.ui.prefs.openAll=true;__connect()});await P.tap(pg,'a');
    // Notes about new things cover part of the yard until you press Got it, which must be in reach each time.
    if(PLAYED.includes(n)){
      const notes=await pg.evaluate(async()=>{
        const find=()=>[...document.querySelectorAll('.ctl-milestone button')].find(e=>/Got it/.test(e.textContent));let shut=0;
        for(let e=find();e&&shut<9;e=find()){if(!CTL.pad.targets().includes(e))return -1;e.click();shut++;await __frames(12)}
        return shut;
      });
      if(notes<1){bad++;console.log('FAIL '+(notes?'Got it is out of reach':'no note about the new season'))}
    }
    const run=d=>pg.evaluate(async d=>{const e=document.createElement('button');e.dataset.do=d;(document.querySelector('dialog[open]')||document.body).append(e);e.click();e.remove();await __frames(4);while(CTL.ui.busy)await __frames(1);await __frames(14)},d);
    const check=async name=>{
      const r=await P.stranded(pg);total++;
      // Valve's Steam Deck rule: no character on the screen under 9 px tall at 1280 × 800.
      const small=await pg.evaluate(()=>{
        const g=(window.__ink=window.__ink||document.createElement('canvas').getContext('2d')),low={},all={count:0,least:99,where:''};
        const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),same=[];
        // Text in the colour of what is behind it cannot be read at any size. What a drawing or a dialog's painted head puts there is not known.
        const num=c=>(c.match(/[\d.]+/g)||[]).map(Number),lum=q=>q.slice(0,3).reduce((n,v,i)=>n+[.2126,.7152,.0722][i]*((v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4),0);
        const behind=e=>{for(;e;e=e.parentElement){if(e.matches('.dialogHead')||e.querySelector(':scope>canvas,:scope>*>canvas'))return null;const q=num(getComputedStyle(e).backgroundColor);if(q.length>=3&&(q[3]??1)>.9)return q}return null};
        while(walk.nextNode()){
          const n=walk.currentNode,e=n.parentElement,word=n.data.trim();if(!word||!e||/^(SCRIPT|STYLE|NOSCRIPT|OPTION)$/.test(e.tagName))continue;
          const range=document.createRange();range.selectNodeContents(n);const box=range.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2;
          if(box.width<2||box.height<4||x<0||y<0||x>innerWidth||y>innerHeight||!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
          const top=document.elementFromPoint(x,y);if(top&&!e.contains(top)&&!top.contains(e))continue;
          const c=getComputedStyle(e);g.font=c.fontWeight+' '+c.fontSize+' '+c.fontFamily;
          const ink=num(c.color),back=behind(e),[hi,lo]=back?[lum(ink),lum(back)].sort((p,q)=>q-p):[1,0];
          if((ink[3]??1)>.3&&(hi+.05)/(lo+.05)<1.6)same.push(word.slice(0,24));
          // A drawing's labels grow and shrink with the drawing.
          const drawn=e.ownerSVGElement?.getScreenCTM()?.d||1,tall=g.measureText('H').actualBoundingBoxAscent*drawn;
          all.count++;if(tall<all.least)Object.assign(all,{least:tall,where:word.slice(0,24)+' ('+c.fontSize+(drawn!==1?' × '+drawn.toFixed(2):'')+')'});
          if(tall<9)low[tall.toFixed(1)+' px '+c.fontSize+' '+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:e.tagName)]=word.slice(0,24);
        }
        return {low,all,same};
      });
      read.count+=small.all.count;if(small.all.least<read.least)Object.assign(read,small.all,{count:read.count,where:name+': '+small.all.where});
      if(small.same.length)(faint[name]=small.same);
      for(const k in small.low)(tiny[k]=tiny[k]||[]).push(name+': '+small.low[k]);
      const odd=r.skipped.length||r.left.length||!r.on||!r.count;if(odd)bad++;
      if(odd)console.log('FAIL '+name,'start '+r.start,r.count,r.left.length?'UNREACHABLE '+r.left:'',r.on?'':'start not listed',r.skipped.length?'SKIPPED '+r.skipped:'');
    };
    for(const d of list){
      await pg.evaluate(async()=>{for(const x of document.querySelectorAll('dialog[open]'))x.close();await __frames(3);if(document.body.classList.contains('exploring'))CTL.county.keyboard({key:'Escape',target:document.body,preventDefault(){}});if(CTL.ui.tab!=='yard'){const e=document.createElement('button');e.dataset.do='tab:yard';document.body.append(e);e.click();e.remove();while(CTL.ui.busy)await __frames(1)}await __frames(6)});
      try{
        await run(d);await check(d);
        const opened=await pg.evaluate(async()=>{const l=[...CTL.pad.scope().querySelectorAll('details:not([open])')].filter(e=>e.getClientRects().length);for(const e of l)e.open=true;await __frames(6);return l.length});
        if(opened)await check(d+' opened '+opened);
        const tabs=await pg.evaluate(()=>{const r=[...CTL.pad.scope().querySelectorAll('.bookNav,.counterTabs,.cup-tabs,.jrnNav,.scoutTabs,[role=tablist]')].find(e=>e.getClientRects().length);return r?r.querySelectorAll('button').length:0});
        for(let i=1;i<tabs;i++){await P.tap(pg,'rb');await pg.evaluate(async()=>{while(CTL.ui.busy)await __frames(1);await __frames(8)});await check(d+' tab '+i)}
      }catch(e){bad++;console.log('FAIL '+d,e.message.split('\n')[0].slice(0,180))}
    }
  }));
  const list=Object.entries(tiny).sort((a,b)=>parseFloat(a[0])-parseFloat(b[0]));
  console.log(list.length?'Text under 9 px tall: '+list.length+' styles\n'+list.slice(0,40).map(([k,v])=>'  '+k+' ('+v.length+') '+v[0]).join('\n'):'ok   '+read.count+' pieces of text read, the smallest capitals '+read.least.toFixed(1)+' px tall in '+read.where);
  for(const [k,v] of Object.entries(faint)){process.exitCode=1;console.log('FAIL '+k+' has text the colour of what is behind it: '+v.join(', '))}
  if(list.length&&w==1280&&h==800||read.count<1000)process.exitCode=1;
  console.log((bad?'FAIL ':'ok ')+total+' screens, '+bad+' with a button out of reach');if(bad||total<100)process.exitCode=1;await b.close();
})().catch(e=>{console.error(e.message.split('\n')[0]);process.exit(1)});
