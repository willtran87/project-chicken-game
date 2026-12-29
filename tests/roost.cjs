// node tests/roost.cjs <URL> [chromium|webkit|firefox]
// The family tree is a coop at night. Everybody sits above their own name, all
// names fit and can be pressed, lost pages and loops are told apart, a big brood
// fits, and looking changes nothing.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
const all=engine==='chromium',sizes=all?[[1280,800],[1920,1080],[1024,768],[844,390],[820,1180],[390,844],[320,568]]:[[1280,800],[390,844]];
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const open=async(size,prefs={})=>{
    const p=await browser.newPage({viewport:{width:size[0],height:size[1]}});
    p.setDefaultTimeout(25000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack||e.message));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.addInitScript(prefs=>localStorage.setItem('ctl-settings-1',JSON.stringify({openAll:true,...prefs})),prefs);
    await p.goto(url+'#/play');await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    await p.evaluate(()=>{
      const s=CTL.ui.s,b=s.birds,me=b[s.owners[0].roster[0]],mk=(id,o)=>b[id]={...structuredClone(me),id,parents:[],breeder:-1,transfers:[],...o};
      mk(9001,{name:'Peppercorn',sex:'H',breed:4,status:'retired',owner:-1,parents:[9008,9099]});mk(9008,{name:'Clementine',sex:'H'});
      mk(9002,{name:'Butterscotch',sex:'H',breed:9,status:'pasture',parents:[9001,9088]});mk(9003,{name:'Sir Pecksalot',sex:'R',breed:2,parents:[9001,9007]});mk(9007,{name:'Old Tom',sex:'R',status:'retired',owner:-1});
      mk(9004,{name:'Buttercup Junior',sex:'H',breed:11,parents:[9002,9003],owner:0});
      for(let i=0;i<18;i++)mk(9100+i,{name:['Pip','Marmalade','Tangerine','Jo'][i%4],sex:i%2?'H':'R',breed:i%16,parents:[9004,9003],status:i%3?'active':'retired',owner:i%3?0:-1});
      mk(9010,{name:'Loop One',sex:'H',parents:[9011]});mk(9011,{name:'Loop Two',sex:'R',parents:[9010]});mk(9020,{name:'Borrowed',loan:true});
      window.before=JSON.stringify(s);
      window.press=key=>{const b=document.createElement('button');b.dataset.do=key;(document.querySelector('#popup[open]')||document.body).append(b);b.click();b.remove()};
    });
    return p;
  };
  const show=async(p,id)=>{await p.evaluate(id=>press('pedigree:'+id),id);await ready(p,id)};
  const ready=(p,id)=>p.waitForFunction(id=>{const d=CTL.roost.describe().find(r=>r.dialog);return !CTL.ui.busy&&d?.ready&&(!id||d.birds.some(b=>b.row==='star'&&b.id===id))},id);
  const faults=p=>p.evaluate(()=>{
    const out=[],box=e=>e.getBoundingClientRect(),popup=document.querySelector('#popup'),room=popup.querySelector('.rsRoom'),names=[...popup.querySelectorAll('.rsName')],d=CTL.roost.describe().find(r=>r.dialog),scale=box(room).width/room.offsetWidth;
    if(popup.scrollWidth>popup.clientWidth+1)out.push('scrolls sideways');
    if(names.length!==d.birds.length)out.push(names.length+' names, '+d.birds.length+' birds');
    names.forEach((e,i)=>{
      const a=box(e),r=box(room),name=e.textContent,b=d.birds[i];
      if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+2)out.push('spills: '+name);
      if(a.left<r.left-1||a.right>r.right+1||a.bottom>r.bottom+1)out.push('leaves the coop: '+name);
      if(a.width<43.5||a.height<43.5)out.push('too small to press: '+name);
      if(b.id!==+e.dataset.bird)out.push('somebody else sits above '+name);
      if(Math.abs(r.left+b.x*d.q*scale-a.left-a.width/2)>4*scale)out.push('nobody sits right above '+name);
      if(b.n*d.q<44)out.push('too small to know: '+name+' '+b.n*d.q);
      for(const o of names.slice(i+1)){const z=box(o);if(a.left<z.right-1&&z.left<a.right-1&&a.top<z.bottom-1&&z.top<a.bottom-1)out.push('covers: '+name)}
      if(e.matches('button')){e.scrollIntoView({block:'center'});const q=box(e);if(document.elementFromPoint(q.left+q.width/2,q.top+q.height/2)?.closest('.rsName')!==e)out.push('cannot be pressed: '+name)}
    });
    popup.scrollTop=0;
    return out;
  });
  try{
    const fits=(list,big)=>async()=>{
      const p=await open(list[0],{calm:true,big});
      for(const [width,height] of list){
        await p.setViewportSize({width,height});await p.waitForFunction(w=>innerWidth===w,width);await p.waitForTimeout(120);
        for(const id of [9004,9002,9020]){await show(p,id);assert.deepEqual(await faults(p),[],width+'x'+height+(big?' larger text ':' ')+id)}
      }
      assert.deepEqual(p.errors,[]);await p.close();
    };
    const truth=async()=>{
      const p=await open([1280,800]),text=()=>p.locator('#popup').innerText(),row=name=>p.locator('#popup [data-row='+name+'] .rsName').allInnerTexts().then(l=>l.map(x=>x.replace(/\s+/g,' ')));
      await show(p,9004);
      assert.deepEqual(await row('elders'),['Peppercorn Grandma','B9088 Page lost','Peppercorn Grandma','Old Tom Grandpa'],'One grandmother may sit on both sides.');
      assert.deepEqual(await row('parents'),['Butterscotch Mother','Sir Pecksalot Father']);
      assert.equal((await row('kids')).length,18);assert.match(await text(),/Further back: Clementine, B9099 \(page lost\)/);
      // Whoever has stopped racing is asleep.
      const asleep=await p.evaluate(()=>CTL.roost.describe().find(r=>r.dialog).birds.map(b=>[b.id,b.asleep]));
      for(const [id,a] of asleep)assert.equal(a,await p.evaluate(id=>CTL.ui.s.birds[id]?.status!=='active',id),'Bird '+id);
      // Pressing a relative goes to its own family; pressing the bird itself opens its page.
      await p.locator('#popup [data-row=parents] .rsName').first().click();await ready(p,9002);
      assert.match(await p.locator('#dialog-title').innerText(),/Butterscotch/);assert.deepEqual(await row('kids'),['Buttercup Junior Daughter']);
      await p.locator('#popup .rsName.star').click();await p.waitForFunction(()=>!CTL.ui.busy&&!document.querySelector('.rsRoom'));
      assert.match(await text(),/Butterscotch/);
      await show(p,9010);assert.deepEqual(await row('elders'),['Loop One Listed above']);
      await show(p,9020);assert.match(await text(),/on loan/);assert.match(await text(),/No chicks yet/);
      const yours=await p.evaluate(()=>CTL.ui.s.owners[0].roster[0]);await show(p,yours);assert.match(await text(),/before anybody kept a book/);
      assert.equal(await p.evaluate(()=>JSON.stringify(CTL.ui.s)===before),true,'Looking changed the career.');
      assert.deepEqual(p.errors,[]);await p.close();
    };
    // Sleepers breathe, and with reduced motion they lie still.
    const motion=calm=>async()=>{
      const p=await open([1024,768],{calm});await show(p,9004);
      const looks=await p.evaluate(async()=>{const c=document.querySelector('#popup .rsScene'),seen=new Set();for(let i=0;i<26;i++){let h=0;for(const v of c.getContext('2d').getImageData(0,0,c.width,c.height).data)h=h*31+v|0;seen.add(h);await new Promise(r=>setTimeout(r,110))}return seen.size});
      if(calm)assert.equal(looks,1,'The coop moved with reduced motion.');else assert.ok(looks>1,'Nobody breathed.');
      assert.deepEqual(p.errors,[]);await p.close();
    };
    // The Nest shows the same coop in its narrow panel, and follows the list.
    const nest=async()=>{
      const p=await open([1280,800],{calm:true});
      for(const key of ['tab:nest','station:2']){await p.evaluate(key=>press(key),key);await p.waitForFunction(()=>!CTL.ui.busy&&!CTL.county.describe()?.travelling)}
      await p.waitForFunction(()=>CTL.roost.describe().some(r=>!r.dialog&&r.ready));
      const pick=p.locator('#treeBird');
      if(await pick.count()){const other=await pick.locator('option').nth(1).getAttribute('value');await pick.selectOption(other);await p.waitForFunction(id=>CTL.roost.describe().some(r=>!r.dialog&&r.ready&&r.birds.some(b=>b.row==='star'&&b.id===id)),+other)}
      const over=await p.evaluate(()=>{const e=document.querySelector('#counter .rsRoom');return [...e.querySelectorAll(".rsName")].filter(n=>n.scrollWidth>n.clientWidth+1).length+Math.max(0,e.scrollWidth-e.clientWidth-2)});
      assert.equal(over,0);assert.deepEqual(p.errors,[]);await p.close();
    };
    await Promise.all([fits(sizes,false),fits(all?sizes.slice(3):sizes.slice(1),true),truth,nest,...all?[motion(true),motion(false)]:[]].map(f=>f()));
    console.log('The Roost passed in '+engine+'.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
