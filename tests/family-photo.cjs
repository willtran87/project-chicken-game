// node tests/family-photo.cjs <URL> [chromium|webkit|firefox]
// The winning photograph shows the champion and the family it really came from,
// its words fit every window, every card leads somewhere, and looking changes
// nothing. The career in it is played by the game's own rules.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const [url,engine='chromium']=process.argv.slice(2);
const all=engine==='chromium',sizes=all?[[1440,900],[1920,1080],[1280,720],[1024,768],[844,390],[820,1180],[390,844],[320,568]]:[[1440,900],[390,844]];

// Plays careers until one wins the Golden Egg with a family of three generations.
function golden(){
  const G=path.join(__dirname,'..','game')+path.sep;
  for(const m of ['engine','dynasty','homestead','circuit','worms','flight','obstacle-course','olympic-pairs','relay-race','tug-of-war','birds','market','planner','pull','storage','modes'])require(G+m+'.js');
  const C=globalThis.CTL,until=Date.now()+60000;
  for(let n=0;Date.now()<until;n++){
    const s=C.create('Gold crown'+n,'Willow End','crown'),run=(type,f={})=>C.transact(s,{type,...f});
    for(let d=0;d<72;d++){
      const me=s.owners[0];
      if(s.phase==='fair'){run('hatch',{plan:C.aiFair(s,me)});if(me.golden)break;run('season');continue}
      const f=C.matchOf(s.fixtures),opp=s.owners[C.opponent(f)],next=s.day<7?C.matchOf(s.schedule[s.day]).course:6,plan=C.aiMorning(s,me,opp,f.course,next);
      run('lock',{plan});run('compete',{tactic:C.aiWhistle(s,me,s.birds[plan.bird],s.birds[s.lineups[opp.id].bird],f.course,next)});run('next');
      if(s.phase==='sell'){run('list',{list:null});const max=C.maxBid(s,me),lot=s.lots.find(l=>l.seller!==0&&l.reserve<=max);run('settle',{bid:lot&&s.day===2?{bird:lot.bird,max}:null});run('leave')}
    }
    const o=s.owners[0],parents=o.golden&&s.birds[o.goldenBird].parents.map(id=>s.birds[id]);
    if(parents&&parents.length===2&&parents.every(b=>b?.parents?.length===2))return s;
  }
  throw Error('No career won the Golden Egg.');
}
(async()=>{
  const save=golden(),browser=await require('playwright')[engine].launch();
  const open=async(size,prefs={},won=true)=>{
    const p=await browser.newPage({viewport:{width:size[0],height:size[1]}});
    p.setDefaultTimeout(25000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack||e.message));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.addInitScript(prefs=>localStorage.setItem('ctl-settings-1',JSON.stringify({openAll:true,opened:true,...prefs})),prefs);
    await p.goto(url+'#/play');await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    if(won){
      await p.evaluate(async t=>{const s=JSON.parse(t);s.savedAt=Date.now();s.slotId=1;const old=await CTL.storage.read(1).catch(()=>null);await CTL.storage.write(1,s,old?.revision||0)},JSON.stringify(save));
      await p.reload();await p.waitForFunction(()=>window.CTL?.ui?.s?.owners[0].golden&&!CTL.ui.busy);
    }
    await p.evaluate(()=>{
      window.before=JSON.stringify(CTL.ui.s);
      window.press=key=>{const b=document.createElement('button');b.dataset.do=key;(document.querySelector('#popup[open]')||document.body).append(b);b.click();b.remove()};
      press('credits');
    });
    await p.waitForFunction(()=>!CTL.ui.busy);
    return p;
  };
  const taken=p=>p.waitForFunction(()=>CTL.photo.describe()?.done);
  const faults=p=>p.evaluate(()=>{
    const out=[],box=e=>e.getBoundingClientRect(),root=document.querySelector('.photo'),frame=box(document.querySelector('.phPrint')),d=CTL.photo.describe();
    if(root.scrollWidth>root.clientWidth+1)out.push('scrolls sideways');
    const words=[...document.querySelectorAll('.phName,.phSign,.phDone,.phGo button')].filter(e=>e.offsetWidth);
    words.forEach((e,i)=>{
      const a=box(e),name=e.textContent.trim().slice(0,24);
      if(e.scrollWidth>e.clientWidth+1||e.matches('.phName,.phSign')&&e.scrollHeight>e.clientHeight+2)out.push('spills: '+name);
      if(a.left<-1||a.right>innerWidth+1)out.push('leaves the window: '+name);
      for(const o of words.slice(i+1)){const b=box(o);if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push('covers: '+name+' and '+o.textContent.trim().slice(0,24))}
      if(e.matches('button')){
        e.scrollIntoView({block:'center'});const q=box(e),hit=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);
        if(hit?.closest('button')!==e)out.push('cannot be pressed: '+name);
        if(q.height<24)out.push('too low to press: '+name);
      }
    });
    root.scrollTop=0;
    // Everybody is in the picture and stands over their own name.
    const cards=[...document.querySelectorAll('.phName')],at=box(document.querySelector('.phPrint'));
    for(const b of d.birds){
      const x=b.x*d.q,y=b.y*d.q,card=cards.find(c=>c.firstChild.textContent===b.name),q=card&&box(card);
      if(!q){out.push('no name for '+b.name);continue}
      if(Math.abs(q.left+q.width/2-at.left-x)>Math.max(8,b.n*d.q*.25)||q.top-at.top<y-8)out.push(b.name+' is not over their name');
      if(b.n*d.q<30)out.push(b.name+' is too small to see');
      if(y-b.n*d.q*.8<-2||y>frame.height)out.push(b.name+' is out of the picture');
    }
    return out;
  });
  try{
    const fits=(list,big)=>async()=>{
      const p=await open(list[0],{calm:true,big});
      for(const [width,height] of list){
        await p.setViewportSize({width,height});await p.waitForFunction(w=>innerWidth===w,width);await p.waitForTimeout(150);await taken(p);
        assert.deepEqual(await faults(p),[],width+'x'+height+(big?' larger text':''));
      }
      assert.deepEqual(p.errors,[]);await p.close();
    };
    const truth=async()=>{
      const p=await open([1440,900]);
      // Before the flash there are no names, and Done is already within reach of Escape.
      assert.equal(await p.locator('.phName').first().isVisible(),false);
      assert.match(await p.locator('.photo').innerText(),/Hold still, everybody/);
      await taken(p);
      const seen=await p.evaluate(()=>[...document.querySelectorAll('.phName')].map(b=>[b.dataset.do.split(':')[1],b.querySelector('b').textContent,b.querySelector('small').textContent]));
      const s=save,star=s.birds[s.owners[0].goldenBird],[mum,dad]=star.parents.map(id=>s.birds[id]),old=[mum,dad].flatMap(b=>b.parents).map(id=>s.birds[id]);
      const role=(b,hen,rooster)=>b.sex==='H'?hen:rooster,line=(b,r)=>[String(b.id),b.name,r];
      const want=[...new Set(old)].filter(b=>b!==mum&&b!==dad).map(b=>line(b,role(b,'Grandma','Grandpa'))).concat([mum,dad].map(b=>line(b,role(b,'Mother','Father'))),[line(star,'Champion')]);
      assert.deepEqual(seen,want);
      const m=s.goldenMatch,mine=m.a===0,words=await p.locator('.phWords').innerText();
      assert.ok(words.includes(`${star.name} beat ${m.names[mine?1:0]} of ${m.farms[mine?1:0]} 2–1`)||words.includes(`${star.name} beat ${m.names[mine?1:0]} of ${m.farms[mine?1:0]} 3–0`),words);
      assert.doesNotMatch(await p.locator('.photo').innerText(),/undefined|NaN|null/);
      assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Done');
      for(const key of await p.evaluate(()=>[...document.querySelectorAll('.photo [data-do]')].map(b=>b.dataset.do))){
        await p.evaluate(key=>document.querySelector('.photo [data-do="'+key+'"]').click(),key);
        await p.waitForFunction(()=>!CTL.ui.busy&&!document.querySelector('#popup[open] .photo'));
        assert.equal(await p.evaluate(()=>JSON.stringify(CTL.ui.s)===before),true,key+' changed the career');
        assert.equal(await p.evaluate(key=>key==='close'?!document.querySelector('#popup').open:document.querySelector('#popup').open||!!document.querySelector('.arena-shell'),key),true,key+' leads somewhere');
        await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();press('credits')});
        await p.waitForFunction(()=>!CTL.ui.busy&&CTL.photo.describe());
      }
      assert.deepEqual(p.errors,[]);await p.close();
    };
    // With reduced motion it is a picture from the start. A farm that has not won one is shown its goals.
    const still=async()=>{
      const p=await open([1440,900],{calm:true}),look=()=>p.evaluate(()=>document.querySelector('.phScene').toDataURL());
      await taken(p);const a=await look();await p.waitForTimeout(900);assert.equal(await look()===a,true,'Nothing moves.');
      assert.deepEqual(p.errors,[]);await p.close();
      const q=await open([1280,800],{},false);
      assert.equal(await q.evaluate(()=>!document.querySelector('.photo')&&document.querySelector('#popup').open),true);
      assert.deepEqual(q.errors,[]);await q.close();
    };
    const jobs=[truth,still,fits(sizes,false),...(all?[fits(sizes,true)]:[])];
    await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()()}));
    console.log('PASS',engine,'family photograph: who is in it, every card, still in reduced motion, '+sizes.length+' windows');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
