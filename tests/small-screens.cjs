// node tests/small-screens.cjs <URL> [chromium|webkit|firefox]
// On a phone every button can be pressed where it stands, notes keep clear of
// the top bar and names are whole. In the coached events, what a call says stays
// on the ground mown for it, and the words along the bottom clear the caps.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2),all=engine==='chromium';
(async()=>{
  const browser=await require('playwright')[engine].launch(),errors=[];
  // A farm that has raced to a chosen day, the same one every time.
  const play=({season,day,phase='yard'})=>{
    const C=CTL,s=C.create('small-screens','Willow End');s.welcome=true;
    const run=(type,f={})=>C.transact(s,{type,...f});
    for(let n=0;n<400&&!(s.season===season&&(s.day===day||phase==='recap')&&s.phase===phase);n++){
      const me=s.owners[0];
      if(s.phase==='yard')run('lock',{plan:{bird:[...me.roster].sort((a,b)=>s.birds[b].pep-s.birds[a].pep)[0],bank:[],drill:null}});
      else if(s.phase==='lineup')run('compete',{tactic:-1,signal:0});
      else if(s.phase==='results')run('next');
      else if(s.phase==='sell')run('list',{list:null});
      else if(s.phase==='bid')run('settle',{bid:null});
      else if(s.phase==='receipt')run('leave');
      else if(s.phase==='fair')run('hatch',{plan:{pair:null,retire:[]}});
      else run('season');
    }
    return s;
  };
  const open=async(size,when,{big=false,openAll=true}={})=>{
    const phone=Math.min(...size)<700,c=await browser.newContext({viewport:{width:size[0],height:size[1]},reducedMotion:'reduce',hasTouch:phone,...(phone&&engine!=='firefox'?{isMobile:true}:{})});
    const p=await c.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.stack||e.message));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.addInitScript(x=>localStorage.setItem('ctl-settings-1',JSON.stringify({opened:true,mute:true,...x})),{big,openAll});
    await p.goto(url+'#/title');await p.waitForFunction(()=>window.CTL?.ui&&CTL.storage);
    await p.evaluate(async([make,when])=>{
      const s=(0,eval)('('+make+')')(when),old=await CTL.storage.read(1).catch(()=>null);
      s.savedAt=Date.now();s.slotId=1;await CTL.storage.write(1,s,old?.revision||0);
    },[play.toString(),when]);
    await p.goto(url+'#/play');await p.reload();await idle(p);
    await p.evaluate(()=>{window.press=key=>{const b=document.createElement('button');b.dataset.do=key;(document.querySelector('#popup[open]')||document.body).append(b);b.click();b.remove()}});
    return p;
  };
  const idle=async p=>{await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);await p.evaluate(()=>document.fonts.ready)};
  const press=async(p,key)=>{await p.evaluate(k=>window.press(k),key);await idle(p)};
  // What a finger would touch at the middle of something, or a little way from it.
  const under=(p,q,dx=0,dy=0)=>p.evaluate(([q,dx,dy])=>{
    const r=document.querySelector(q).getBoundingClientRect(),at=document.elementFromPoint(r.x+r.width/2+dx*r.width/2,r.y+r.height/2+Math.sign(dy)*r.height/2+dy);
    return at?.closest('button')===document.querySelector(q);
  },[q,dx,dy]);

  // ---- The map: the way on is never under the keys.
  const map=async(size,big)=>{
    const p=await open(size,{season:1,day:3},{big});
    await press(p,'more');await p.waitForSelector('body.exploring .gameDock',{state:'visible'});await p.waitForSelector('.mapPrompt button',{state:'visible'});
    for(const [dx,dy] of [[0,0],[-.9,0],[.9,0]])assert.ok(await under(p,'.mapPrompt button',dx,dy),'Map button '+size+' '+big);
    const keys=await p.$$eval('.gameDock button',all=>all.map(e=>{const r=e.getBoundingClientRect();return [r.width,r.height,r.left,r.right]}));
    for(const [w,h,l,r] of keys)assert.ok(w>=44&&h>=44&&w<90&&l>=0&&r<=size[0],'Zoom key '+size+' '+[w,h,l,r]);
    await p.context().close();
  };
  // ---- The farm: notes start below the top bar and fit across the screen.
  const notes=async(size,when,big,q,openAll=true)=>{
    const p=await open(size,when,{big,openAll});await p.waitForSelector(q,{state:'visible'});
    const [top,bar,left,right,wide]=await p.evaluate(q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.top,document.querySelector('.placeCap').getBoundingClientRect().bottom,r.left,r.right,innerWidth]},q);
    assert.ok(top>=bar,q+' under the top bar at '+size+(big?' larger':'')+': '+[top,bar]);
    assert.ok(left>=0&&right<=wide,q+' runs off '+size+': '+[left,right]);
    if(await p.$('.flockRow .inspect')){
      const i=await p.evaluate(()=>{
        const e=document.querySelector('.flockRow .inspect'),r=e.getBoundingClientRect();
        return [[-10,14],[14,38],[14,14]].map(([x,y])=>document.elementFromPoint(r.x+x,r.y+y)?.closest('.inspect')===e);
      });
      assert.deepEqual(i,[true,true,true],'The info button is easy to press.');
    }
    await p.context().close();
  };
  // ---- The start line: a name is whole whenever there is room to spare.
  const line=async()=>{
    const p=await open([390,844],{season:1,day:1});await press(p,'lock');await p.waitForSelector('.racePlan .racer b');await p.waitForTimeout(400);
    const cut=await p.$$eval('.racer b',all=>all.filter(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().width>e.getBoundingClientRect().width+.05}).map(e=>e.textContent));
    assert.deepEqual(cut,[],'Names cut on the start line');
    await p.context().close();
  };
  // ---- The coached events, every one at every size.
  const coach=async(event,sizes)=>{
    const p=await open([1280,800],{season:1,day:3});
    await press(p,event);await p.waitForSelector('#popup[open] .mown');
    await p.evaluate(()=>[...document.querySelectorAll('#popup [data-do]')].find(b=>/Practice/.test(b.dataset.do)&&!b.disabled).click());await idle(p);
    await p.waitForSelector('.mown[data-mode=coach] .mwFoot');
    for(const big of [false,true])for(const [width,height] of sizes){
      await p.setViewportSize({width,height});await p.evaluate(b=>{document.documentElement.classList.toggle('bigText',b);dispatchEvent(new Event('resize'))},big);
      await p.waitForFunction(([w,h])=>{const r=document.querySelector('.mown canvas').getBoundingClientRect();return Math.abs(r.width-w)<4&&Math.abs(r.height-h)<4},[width,height]);
      await p.waitForTimeout(160);
      const faults=await p.evaluate(()=>{
        const out=[],range=document.createRange(),words=e=>{range.selectNodeContents(e);return range.getBoundingClientRect()},foot=words(document.querySelector('.mwFoot'));
        const meet=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
        for(const e of document.querySelectorAll('.mwMore summary')){const r=e.getBoundingClientRect();if(meet(r,foot))out.push('footer under '+e.textContent);if(r.left<0||r.right>innerWidth||r.bottom>innerHeight)out.push('off screen: '+e.textContent)}
        for(const c of document.querySelectorAll('.mwCall:not(:disabled)')){
          const r=c.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          if(r.left<-2||r.right>innerWidth+2)out.push('call off screen');
          for(const t of c.querySelectorAll('b,strong,small')){
            if(!t.getClientRects().length)continue;
            const w=words(t),far=Math.hypot(w.width/2/(r.width/2),(Math.abs(w.y+w.height/2-y)+w.height*.2)/(r.height/2));
            if(far>1.36)out.push('spills from its circle: '+t.textContent+' '+far.toFixed(2));
          }
        }
        for(const e of document.querySelectorAll('.mwSide>b,.mwSide>div:first-child'))if(getComputedStyle(e).overflow==='hidden'&&e.scrollWidth>e.clientWidth+1)out.push('cut: '+e.textContent);
        return out;
      });
      assert.deepEqual(faults,[],event+' at '+width+'x'+height+(big?' larger':''));
    }
    await p.context().close();
  };
  // ---- Small buttons reach past their edges, but never over the next one.
  const reach=async()=>{
    const p=await open([390,844],{season:3,day:4});
    for(const [key,q] of [['book:1','.bookNav button'],['desk:1','.deskNav button']]){
      await press(p,key);await p.waitForSelector('#popup[open] '+q);
      const bad=await p.evaluate(q=>{
        const all=[...document.querySelectorAll('#popup '+q)],owner=(x,y)=>document.elementFromPoint(x,y)?.closest('button');
        return all.flatMap(e=>{
          const r=e.getBoundingClientRect(),x=r.x+r.width/2,out=[];let up=0,down=0;
          while(up<20&&owner(x,r.top-up-1)===e)up++;while(down<20&&owner(x,r.bottom+down+1)===e)down++;
          if(r.height+up+down<41)out.push(e.textContent+' '+[r.height,up,down]);
          for(const y of [r.top+1,r.bottom-1])if(owner(x,y)!==e)out.push(e.textContent+' is partly covered');
          return out;
        });
      },q);
      assert.deepEqual(bad,[],key);
    }
    await p.context().close();
  };
  try{
    const sizes=all?[[900,700],[1024,768],[1180,820],[1280,800],[1920,1080],[844,390],[390,844],[360,640],[320,568]]:[[1024,768],[390,844],[320,568]];
    const jobs=[()=>map([390,844],false),()=>map([320,568],true),()=>map([320,568],false),line,reach,
      ()=>notes([320,568],{season:3,day:4},false,'.ctl-milestone'),()=>notes([320,568],{season:3,day:4},true,'.ctl-milestone'),()=>notes([320,568],{season:1,day:3},true,'.newPlace',false),
      ...['wormWars','obstacles','tug','flight','relayRace'].map(e=>()=>coach(e,sizes))];
    await Promise.all([0,1,2].map(async()=>{for(let job;job=jobs.shift();)await job()}));
    assert.deepEqual(errors,[]);
    console.log('PASS '+engine+': phone map, notes, start line, small buttons and five coached events at '+sizes.length+' sizes');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
