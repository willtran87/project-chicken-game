// node tests/long-table.cjs <URL> [chromium|webkit|firefox] [windows|rules|use]
// The league at supper, for all eight leagues and through a season: everyone sits
// where the rules put them, the words fit every window, every farm opens, and
// looking changes nothing.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium',only]=process.argv.slice(2);
// Every window in the first browser, and the ones that differ most in the others.
const all=engine==='chromium',sizes=all?[[1440,900],[1920,1080],[1024,720],[844,390],[820,1180],[390,844],[320,640],[680,350]]:[[1440,900],[390,844]];
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const visit=async(options,prefs={})=>{
    const p=await browser.newPage(options);
    p.setDefaultTimeout(25000);p.errors=[];
    p.on('pageerror',e=>p.errors.push(e.stack||e.message));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.addInitScript(prefs=>localStorage.setItem('ctl-settings-1',JSON.stringify({openAll:true,...prefs})),prefs);
    await p.goto(url+'#/league');
    await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    // One season, day by day, with the farm choosing as a rival would.
    await p.evaluate(()=>{
      const C=CTL,s=C.create('Podium4'),o=s.owners[0],run=(type,f={})=>C.transact(s,{type,...f}),days=[JSON.stringify(s)];
      for(let d=1;d<8;d++){
        const f=C.matchOf(s.fixtures),foe=s.owners[C.opponent(f)],next=d<7?C.matchOf(s.schedule[d]).course:6,plan=C.aiMorning(s,o,foe,f.course,next);
        run('lock',{plan});run('compete',{tactic:C.aiWhistle(s,o,s.birds[plan.bird],s.birds[s.lineups[foe.id].bird],f.course,next)});run('next');
        if(s.phase==='sell'){run('list',{list:null});run('settle',{bid:null});run('leave')}
        days.push(JSON.stringify(s));
      }
      window.sit=(day,div)=>{
        const U=C.ui;U.s=JSON.parse(days[day-1]);U.div=div;
        const b=document.createElement('button');b.dataset.do='league:division';document.getElementById('app').append(b);b.click();b.remove();
        return JSON.stringify(U.s)===days[day-1];
      };
    });
    p.ready=()=>p.waitForFunction(()=>!CTL.ui.busy&&CTL.supper.describe()?.seated===8);
    return p;
  };
  // Words stay inside their own place, and a click anywhere on it finds the farm.
  const layout=p=>p.evaluate(()=>{
    const wrong=[],box=el=>el.getBoundingClientRect(),room=document.querySelector('.spRoom'),name=el=>(el.className||el.tagName)+' '+el.textContent.trim().slice(0,20);
    if(room.scrollWidth>room.clientWidth+1)wrong.push('scrolls sideways');
    for(const seat of document.querySelectorAll('.spSeat')){
      const r=box(seat);
      for(const el of seat.querySelectorAll('b,.link,.spFacts>span')){
        const q=box(el);
        if(q.width>2&&(q.left<r.left-1||q.right>r.right+1||q.top<r.top-1||q.bottom>r.bottom+1))wrong.push(name(el)+' leaves its place');
      }
      seat.scrollIntoView({block:'center'});
      const s=box(seat);
      for(const [x,y] of [[.15,.3],[.8,.75]])if(!document.elementFromPoint(s.left+s.width*x,s.top+s.height*y)?.closest('.spSeat [data-do^="owner:"]'))wrong.push(name(seat)+' cannot be clicked');
    }
    room.scrollTop=0;
    const caps=[...document.querySelectorAll('.gameHud button,.spTitle,.spNav button,.spMove')].filter(el=>el.getClientRects().length);
    caps.forEach((a,i)=>{
      const r=box(a);
      if(r.left<-1||r.right>innerWidth+1||r.top<-1)wrong.push(name(a)+' leaves the window');
      if(!a.closest('.gameHud')&&a.scrollWidth>a.clientWidth+1)wrong.push(name(a)+' is cut off');
      for(const b of caps.slice(i+1)){const q=box(b);if(r.left<q.right-1&&q.left<r.right-1&&r.top<q.bottom-1&&q.top<r.bottom-1)wrong.push(name(a)+' covers '+name(b))}
    });
    return wrong;
  });
  // What the screen says, beside what the rules say.
  const truth=p=>p.evaluate(()=>{
    const C=CTL,s=C.ui.s,d=C.ui.div,order=C.standings(s,d),played=s.day-1;
    const said=[...document.querySelectorAll('.spSeat')].map(li=>[+li.value,+li.querySelector('.link').dataset.do.split(':')[1],li.querySelector('.spFacts>span').textContent,li.querySelector('.spFacts>span:nth-child(2)').textContent,li.querySelector('.spPrize').textContent.match(/\d+/)[0],li.classList.contains('rises'),li.classList.contains('falls'),li.classList.contains('you')]);
    const rule=order.map((id,i)=>{const o=s.owners[id];return [i+1,id,o.wins+' won, '+(played-o.wins)+' lost',o.heats+(o.heats===1?' heat':' heats'),String(C.awards[i]),d<2?i===0:i<2,d<6&&i>5,id===0]});
    return {said,rule,news:document.querySelector('.spTitle p').textContent,caps:[...document.querySelectorAll('.spMove')].map(e=>e.textContent),ties:[...document.querySelectorAll('.spTie')].map(e=>e.textContent),level:order.filter(id=>order.some(k=>k!==id&&s.owners[k].wins===s.owners[id].wins&&s.owners[k].heats===s.owners[id].heats)).length};
  });
  try{
    const fits=async big=>{
      const p=await visit({viewport:{width:1280,height:800}},{big});
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height});
        for(const [day,div] of [[1,7],[5,7],[8,2]]){
          assert.ok(await p.evaluate(([day,div])=>sit(day,div),[day,div]),'Looking changes nothing');
          await p.ready();
          assert.deepEqual(await layout(p),[],width+'×'+height+(big?' larger text':'')+', day '+day);
        }
      }
      assert.deepEqual(p.errors,[]);await p.close();
    };
    const rules=async()=>{
      const p=await visit({viewport:{width:1280,height:800}});
      for(const day of [1,4,8])for(let div=0;div<8;div++){
        await p.evaluate(([day,div])=>sit(day,div),[day,div]);
        const t=await truth(p),where='day '+day+', league '+div;
        assert.deepEqual(t.said,t.rule,where);
        assert.equal(t.ties.length,day===1?0:t.level,where+': level farms say what split them');
        assert.equal(t.caps.length,div<6?2:1,where);
        assert.match(t.caps[0],day===8?div<2?/^In the Crown Final$/:/^Going up to/:div<2?/^1st goes to the final$/:/^Top 2 go up$/);
        assert.match(t.news,day===1?/^No races yet/:div===7?day===8?/^You finished/:/^You’re \d/:day===8?/finished 1st\.$/:/is in the lead\.$/);
      }
      assert.deepEqual(p.errors,[]);await p.close();
    };
    const talk=async()=>{
      const p=await visit({viewport:{width:1280,height:800}});
      await p.evaluate(()=>sit(8,7));await p.ready();await p.waitForTimeout(1500);
      // The cloth in front of you is gold, and it gets darker as the season goes on.
      const pixel=(x,y)=>p.evaluate(([x,y])=>{const c=document.querySelector('.spScene');return [...c.getContext('2d').getImageData(Math.round(c.width*x),Math.round(c.height*y),1,1).data]},[x,y]);
      const light=async()=>{const all=await p.evaluate(()=>{const c=document.querySelector('.spScene'),d=c.getContext('2d').getImageData(0,0,c.width,20).data;let n=0;for(let i=0;i<d.length;i+=4)n+=d[i]+d[i+1]+d[i+2];return n/(d.length/4)});return all};
      const you=await p.evaluate(()=>{const r=document.querySelector('.spSeat.you').getBoundingClientRect();return [(r.left+8)/innerWidth,(r.top+r.height*.6)/innerHeight]}),cloth=await pixel(...you);
      assert.ok(cloth[0]>200&&cloth[2]<150,'Gold cloth: '+cloth);
      const night=await light();
      // Painting only what moves leaves the grass as clean as painting it all. The
      // birds in the lowest seats come up from the furthest down, and on a second
      // visit they all come up at once.
      await p.setViewportSize({width:1440,height:900});
      for(const div of [2,7,2]){await p.evaluate(div=>sit(8,div),div);await p.ready()}
      await p.waitForTimeout(1500);
      const grass=()=>p.evaluate(()=>{const c=document.querySelector('.spScene'),s=document.querySelector('.spRules').getBoundingClientRect(),y=Math.ceil(c.height*(s.top+4)/innerHeight);return [...c.getContext('2d').getImageData(0,y,c.width,c.height-y).data].reduce((h,v)=>(h*31+v)|0,7)});
      const after=await grass();
      await p.evaluate(()=>dispatchEvent(new Event('resize')));await p.waitForTimeout(200);
      assert.equal(await grass(),after,'Nothing is left behind under the table');
      await p.setViewportSize({width:1280,height:800});
      await p.evaluate(()=>sit(1,7));await p.ready();await p.waitForTimeout(300);
      assert.ok(await light()>night*1.5,'Day 1 is lighter than day 8');
      // Another league is one choice away, and the lists still open.
      await p.selectOption('#div','2');await p.ready();
      assert.equal(await p.evaluate(()=>document.activeElement.id),'div');
      assert.equal(await p.locator('.spSeat.you').count(),0);
      await p.selectOption('#div','wealth');
      assert.equal(await p.locator('.standings tbody tr').count(),64);
      assert.equal(await p.locator('.supper').count(),0);
      await p.selectOption('#div','7');await p.ready();
      // By keyboard: a farm opens, closes back to its place, and Escape leaves.
      await p.locator('.spSeat .link').nth(3).focus();await p.keyboard.press('Enter');
      await p.waitForSelector('#popup[open]');await p.keyboard.press('Escape');
      await p.waitForFunction(()=>!document.getElementById('popup').open);
      assert.ok(await p.evaluate(()=>document.activeElement.closest('.spSeat')?.value===4));
      // A resized window lays it all out again.
      await p.setViewportSize({width:390,height:844});
      await p.waitForFunction(()=>CTL.supper.describe()?.wide===false);
      assert.deepEqual(await layout(p),[]);
      await p.keyboard.press('Escape');
      await p.waitForFunction(()=>!document.querySelector('.supper')&&!CTL.supper.describe());
      assert.ok(await p.evaluate(()=>document.activeElement.matches('.landmark')&&!document.activeElement.closest('[inert]')));
      assert.deepEqual(p.errors,[]);await p.close();
      // With less motion everything is simply there, and stays still.
      const c=await visit({viewport:{width:1280,height:800},reducedMotion:'reduce'},{calm:true});
      await c.evaluate(()=>sit(8,7));await c.ready();await c.waitForTimeout(500);
      const still=()=>c.evaluate(()=>document.querySelector('.spScene').toDataURL());
      const one=await still();await c.waitForTimeout(500);
      assert.equal(await still(),one,'Nothing moves');
      assert.deepEqual(c.errors,[]);await c.close();
    };
    const rest=async()=>{if(!only||only==='rules')await rules();if(!only||only==='use')await talk()};
    const windows=!only||only==='windows';
    await Promise.all([windows&&fits(false),windows&&all&&fits(true),rest()]);
    console.log('PASS The Long Table: eight leagues on three days, '+sizes.length+' windows'+(all?' with both text sizes':'')+', ties, lists, keyboard, resizing and less motion in '+engine+(only?', only '+only:''));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
