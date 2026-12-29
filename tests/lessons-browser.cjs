// node tests/lessons-browser.cjs <game URL> [chromium|webkit|firefox]
// The first lessons on the screen: they start by themselves on a first farm, the
// light falls on the right thing and lets presses through, he never stands on
// what he means, he follows the player into pop-ups, and he can be skipped,
// finished and asked for again.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  try{
    const start=async(size={width:1280,height:800},prefs)=>{
      const page=await browser.newPage({viewport:size,reducedMotion:'reduce'});page.setDefaultTimeout(15000);
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      if(prefs)await page.addInitScript(p=>{if(!localStorage.getItem('ctl-settings-1'))localStorage.setItem('ctl-settings-1',JSON.stringify(p))},prefs);
      const idle=()=>page.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
      const hit=async key=>{await page.locator('[data-do'+key+']:visible').first().click();await idle()};
      const at=()=>page.evaluate(()=>CTL.lessons.describe()?.step||null);
      const lesson=id=>page.waitForFunction(id=>(CTL.lessons.describe()?.step||null)===id,id);
      await page.goto(url+'#/play');await idle();
      return {page,errors,idle,hit,at,lesson};
    };
    // What he stands on, and whether everything of his is on the screen.
    const stands=page=>page.evaluate(()=>{
      const r=s=>{const b=document.querySelector('#lesson '+s).getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]};
      const card=r('.lsCard'),bird=r('.lsBird'),ring=r('.lsRing'),over=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
      const size=parseFloat(getComputedStyle(document.querySelector('#lesson p')).fontSize);
      // The middle of the ring is a press on the game, not on him.
      const under=document.elementFromPoint((ring[0]+ring[2])/2,(ring[1]+ring[3])/2);
      const measured=document.querySelector('#popup[open] .tpYou')?.getBoundingClientRect(),own=measured&&[measured.left,measured.top,measured.right,measured.bottom];
      return {hides:own?over(card,own)+over(bird,own):0,through:!!under&&!under.closest('#lesson'),covers:over(card,ring.map((v,i)=>v+(i<2?6:-6))),inside:card[0]>=0&&card[1]>=0&&card[2]<=innerWidth+1&&card[3]<=innerHeight+1&&bird[1]>-bird[3]*.2,size};
    });

    const checker=({page,at},size)=>async()=>{
      const s=await stands(page),id=await at();
      assert.equal(s.covers,0,id+' stands on its button');assert.ok(s.through,id+' is in the way of its button');assert.equal(s.hides,0,id+' stands in front of the bird on the doorpost');
      assert.ok(s.inside,id+' is off the screen');assert.ok(s.size>=(size.width<920?14:16),id+' is too small to read');
    };
    const firstDays=async size=>{
      const it=await start(size),{page,errors,hit,at,lesson,idle}=it,check=checker(it,size);
      assert.ok(['pick','go'].includes(await at()));await check();
      assert.equal(await page.locator('.ctl-guide-card').count(),0,'One teacher at a time');
      assert.ok((await page.evaluate(()=>(document.getElementById('app').innerText+' '+document.getElementById('lesson').innerText).trim().split(/\s+/).length))<=62);
      if(await at()==='pick'){
        // Pressed through the light, on the very thing it falls on.
        const best=await page.evaluate(()=>[...document.querySelectorAll('.flockPick')].find(e=>e.querySelector('.good')).dataset.do);
        await hit('="'+best+'"');
      }
      await lesson('go');await check();
      await hit('="lock"');await lesson('whistle');await check();
      await page.locator('.heatCard').nth(1).click();await idle();await lesson('start');await check();
      await hit('="compete"');await page.waitForFunction(()=>['won','lost'].includes(CTL.lessons.describe()?.step));await check();
      assert.equal(await page.locator('.lsLight:visible').count(),0,'The winners keep their own light');
      await hit('="next"');await lesson('rest');await check();
      // It picks up where it was after closing the game.
      await page.reload();await idle();await lesson('rest');
      await hit('="lock"');await lesson(null);await hit('="compete"');await hit('="next"');
      await lesson('sell');await check();await hit('="list"');
      await page.waitForFunction(()=>['bid','save'].includes(CTL.lessons.describe()?.step));
      if(await at()==='bid'){
        await check();await hit('^="bidId:"');await lesson('price');await check();
        await hit('="cancelbid"');
      }
      await hit('="pass"');await lesson('sold');await hit('="leave"');await lesson('desk');await check();
      assert.equal(await page.locator('.ctl-guide-card').count(),0,'Still one teacher');
      assert.deepEqual(errors,[]);await page.close();
    };

    // A farm on the morning of day 3, the way the first days leave it.
    const dayThree=async size=>{
      const it=await start(size),{page,idle}=it;
      await page.evaluate(async()=>{
        const C=CTL,u=C.ui,s=C.create('Lesson farm'),play=(type,x={})=>C.transact(s,{type,...x});s.welcome=true;
        for(let day=1;day<=2;day++){
          const bird=s.owners[0].roster.slice().sort((a,b)=>s.birds[b].pep-s.birds[a].pep)[0];
          play('lock',{plan:{bird,bank:[],drill:null}});play('compete',{tactic:-1});play('next');
        }
        play('list',{list:null});play('settle',{bid:null});play('leave');
        u.prefs.lesson={farm:u.slot+'/'+s.seed,raced:11,rested:true,market:12,sold:true};u.savePrefs();
        s.revision=u.s.revision+1;await C.storage.write(u.slot,s,u.s.revision);
      });
      await page.reload();await idle();await it.lesson('desk');
      return it;
    };
    const inside=page=>page.evaluate(()=>!!document.querySelector('#popup[open] #lesson'));
    const laterDays=async size=>{
      const it=await dayThree(size),{page,errors,hit,at,lesson,idle}=it,check=checker(it,size);
      // Whatever the light falls on, pressed through it.
      const lit=async()=>{
        const [x,y]=await page.evaluate(()=>{const r=document.querySelector('.lsRing').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
        await page.mouse.click(x,y);await idle();
      };
      const shut=async()=>{for(let i=0;i<4&&await page.locator('#popup[open]').count();i++){await page.keyboard.press('Escape');await page.waitForTimeout(60)}};
      const race=async()=>{await hit('="lock"');await lesson(null);await hit('="compete"');if(await page.locator('[data-do="skip"]:visible').count())await hit('="skip"');await hit('="next"')};
      const settle=()=>page.waitForFunction(()=>!CTL.county.describe().travelling);

      await check();await lit();await lesson('job');assert.ok(await inside(page),'He steps into the pop-up');await check();
      await lit();await lesson('paid');await check();
      assert.ok(await page.evaluate(()=>CTL.ui.s.board.job>0));
      await lit();await lesson(null);assert.equal(await page.locator('#popup[open]').count(),0);
      await race();

      await lesson('games');await check();await lit();await settle();await lesson('event');await check();
      await lit();await lesson('enter');assert.ok(await inside(page));await check();
      // The event itself has tests of its own. Settle it, and open its card.
      await page.evaluate(()=>{
        const C=CTL,u=C.ui,[,key,ids]=document.querySelector('#popup [data-do^="medalWatch:"]').dataset.do.split(':'),saved=u.s.revision;
        C.transact(u.s,{type:'medalEnter',key,ids:ids.split(',').map(Number),season:u.s.season});
        const g=C.medals.game(u.s,key,[true]);C.carnival.start(g);while(g.phase==='play')C.carnival.advance(g,1);
        C.transact(u.s,{type:'medalFinish',key,season:u.s.season,round:g.roundIndex,tape:g.tape});
        u.s.revision=saved;u.olympics.scorecard(key);
      });
      await lesson('xp');await check();await shut();await lesson(null);await hit('="tab:yard"');await settle();await race();

      await lesson('nest');await check();await lit();await settle();await lesson('pair');await check();
      await lit();await lesson(null);await hit('="tab:yard"');await settle();await race();
      await hit('="list"');await hit('="pass"');await hit('="leave"');

      await lesson('train');await check();await lit();await lesson('card');await check();
      await lit();await lesson('drill');await check();await lit();await lesson(null);
      assert.ok(await page.evaluate(()=>CTL.ui.plan.drill));await race();

      await lesson('league');await check();await lit();await lesson(null);await shut();
      assert.equal(await at(),null,'Seen once is enough');await race();
      assert.equal(await at(),null,'The last morning is the player’s own');await race();

      await lesson('keep');await check();await hit('="list"');await lesson(null);await hit('="pass"');await hit('="leave"');
      await lesson('kind');await check();await page.locator('.eggChoice [data-do^="egg:"]').nth(1).click();await idle();
      await lesson('hatch');await check();await lit();await lesson(null);
      await hit('="confirm"');await page.waitForFunction(()=>CTL.ui.s.phase==='recap');
      assert.equal(await at(),null,'The hatch is the family’s moment');await shut();
      await lesson('bye');await check();
      await hit('="lessonDone"');await lesson(null);
      await page.reload();await idle();assert.equal(await at(),null,'Finished is finished');
      assert.deepEqual(errors,[]);await page.close();
    };
    // Skipped from inside a pop-up, with the keyboard, he is gone everywhere.
    const skippedInside=async()=>{
      const {page,errors,hit,at,lesson,idle}=await dayThree();
      await hit('="newPlace:club"');await lesson('job');
      for(let i=0;i<40&&!await page.evaluate(()=>document.activeElement.classList.contains('lsSkip'));i++)await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');await idle();await lesson(null);
      assert.equal(await page.locator('#popup[open] .shiftGrid').count(),1,'The pop-up stays');
      await page.keyboard.press('Escape');await page.waitForTimeout(100);assert.equal(await at(),null);
      assert.ok(await page.locator('.ctl-guide-card').count(),'The usual notes take over');
      assert.deepEqual(errors,[]);await page.close();
    };

    const skipped=async()=>{
      const {page,errors,hit,at,lesson,idle}=await start();
      assert.ok(await at());
      await page.locator('.lsSkip').focus();await page.keyboard.press('Enter');await idle();await lesson(null);
      await page.reload();await idle();assert.equal(await at(),null,'Skipped stays skipped');
      const saved=await page.evaluate(()=>JSON.stringify(CTL.ui.s));
      await hit('="menu"');await hit('="help"');await hit('="lessonStart"');
      assert.ok(['pick','go'].includes(await at()));
      assert.equal(await page.evaluate(()=>JSON.stringify(CTL.ui.s)),saved,'Lessons never touch the farm');
      // Out of the way of the map, and back afterwards.
      await hit('="more"');await page.waitForFunction(()=>document.body.classList.contains('exploring'));
      assert.equal(await page.locator('#lesson:visible').count(),0);
      assert.deepEqual(errors,[]);await page.close();
    };

    const returning=async()=>{
      const {page,errors,at}=await start(undefined,{openAll:true});
      assert.equal(await at(),null,'Nobody who has seen it all is taught again');
      assert.deepEqual(errors,[]);await page.close();
    };
    const desk={width:1280,height:800},phone={width:375,height:812};
    await Promise.all([firstDays(desk),firstDays(phone),laterDays(desk),laterDays(phone),skipped(),skippedInside(),returning()]);
    console.log('First lessons in '+engine+': the whole first season at two sizes, skipped on the page and in a pop-up, asked for again, and left out for a returning player.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
