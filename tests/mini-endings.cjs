// node tests/mini-endings.cjs <URL> [chromium|webkit|firefox]
// However a mini game is played, it ends the same way: every coached event brings
// the winner home with and without motion, so do games started from the title
// screen, and the words name everyone who shared a place.
'use strict';
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const open=async(prefs={},hash='#/play')=>{
    const p=await browser.newPage({viewport:{width:1280,height:800}});
    p.setDefaultTimeout(25000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack||e.message));
    await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.addInitScript(prefs=>localStorage.setItem('ctl-settings-1',JSON.stringify({openAll:true,opened:true,...prefs})),prefs);
    await p.goto(url+hash);
    await p.waitForFunction(hash=>hash==='#/title'?window.CTL?.opening?.active?.():window.CTL?.ui?.s&&!CTL.ui.busy,hash);
    await p.evaluate(()=>{
      window.press=key=>{const b=document.createElement('button');b.dataset.do=key;(document.querySelector('#popup[open]')||document.body).append(b);b.click();b.remove()};
      window.chimes=0;const play=CTL.soundscape.stinger;CTL.soundscape.stinger=function(name,...r){if(name==='milestone-chime')chimes++;return play.call(this,name,...r)};
    });
    return p;
  };
  const idle=p=>p.waitForFunction(()=>!CTL.ui.busy);
  // Plays the open event with the first call it offers, skipping what it can.
  const play=async p=>{
    for(let i=0;i<16&&!await p.evaluate(()=>CTL.carried.open());i++){
      await p.evaluate(()=>{const q=s=>[...document.querySelectorAll('#popup '+s)].find(b=>!b.disabled);
        (q('[data-do$="Skip"]')||q('[data-do^="flightCue:"]')||q('[data-do="flightRun"]')||q('[data-do^="obstacleCall:"]')||q('[data-do^="relayRaceCall:"]')||q('[data-do="tugCall:1"]')||q('[data-do^="wormCall:"]'))?.click()});
      await idle(p);await p.evaluate(()=>document.querySelector('#popup [data-do$="Skip"]')?.click());await idle(p);
    }
  };
  const events=async(prefs,label)=>{
    const p=await open(prefs);
    for(const key of ['obstacles','tug','relayRace','flight','wormWars']){
      await p.evaluate(key=>{chimes=0;press(key)},key);await idle(p);
      await p.evaluate(()=>[...document.querySelectorAll('#popup [data-do]')].find(b=>/Practice/.test(b.dataset.do)&&!b.disabled).click());await idle(p);
      await play(p);
      const end=await p.evaluate(()=>({open:CTL.carried.open(),scenes:document.querySelectorAll('#carried').length,place:CTL.carried.describe()?.place,music:CTL.score.audible(),chimes}));
      assert.deepEqual([end.open,end.scenes],[true,1],label+' '+key);
      // The chime is only for playing without music. With it, winning has a tune.
      assert.equal(end.chimes,end.place===1&&!end.music?1:0,label+' '+key+' chime');
      // The next thing takes the keyboard, and the scene is not shown twice.
      await p.waitForFunction(()=>CTL.carried.describe().said);await p.waitForTimeout(450);
      assert.equal(await p.evaluate(()=>CTL.score.describe().piece),end.place===1?'win':'carry',label+' '+key+' tune');
      await p.locator('#carried .primary').click();await p.waitForFunction(()=>!CTL.carried.open());await idle(p);
      assert.equal(await p.evaluate(()=>document.activeElement.matches('dialog[open] *')&&!document.activeElement.matches('[data-do="close"]')),true,label+' '+key+' focus: '+await p.evaluate(()=>document.activeElement.outerHTML.slice(0,90)));
      await p.evaluate(()=>document.querySelector('#popup').close());
    }
    assert.deepEqual(p.errors,[]);await p.close();
  };
  // A game started from the title screen ends no differently from one in a career.
  const guest=async()=>{
    const p=await open({instant:true},'#/title');
    await p.waitForTimeout(1200);await p.evaluate(()=>press('quick'));await idle(p);
    assert.equal(await p.evaluate(()=>!!CTL.ui.quickGuest),true);
    await p.evaluate(()=>press('playDuel'));await idle(p);
    for(let i=0;i<30&&!await p.evaluate(()=>CTL.carried.open());i++){
      await p.evaluate(()=>{const q=s=>[...document.querySelectorAll(s)].find(b=>!b.disabled);(q('[data-do="skip"]')||q('#popup[open] [data-do="duoPass"]')||q('#popup[open] [data-do="duoLock"]')||q('[data-do="duoNext"]'))?.click()});
      await idle(p);await p.waitForTimeout(40);
    }
    assert.equal(await p.evaluate(()=>CTL.carried.open()),true,'Pass & Play from the title screen');
    await p.evaluate(()=>{CTL.carried.close();press('quick')});await idle(p);await p.evaluate(()=>press('homecoming'));await idle(p);
    for(const key of ['hcOffer:0','hcTravel','hcPick:','hcRun:-1']){await p.evaluate(k=>document.querySelector('#popup [data-do^="'+k+'"]').click(),key);await idle(p)}
    await p.waitForTimeout(100);await p.evaluate(()=>document.querySelector('[data-do="skip"]')?.click());await idle(p);
    await p.waitForFunction(()=>CTL.carried.open());
    assert.match(await p.evaluate(()=>document.querySelector('#carried').getAttribute('aria-label')),/Mabel|Chestnut/);
    assert.deepEqual(p.errors,[]);await p.close();
  };
  // Three farms on the same score, two farms ahead of you, and a pair in second.
  const words=async()=>{
    const p=await open({instant:true});
    const home=async(places,pair)=>{
      await p.evaluate(([places,pair])=>{
        CTL.carried.close();const s=CTL.ui.s;let runners=s.owners.slice(0,4).map(o=>o.roster.map(id=>({id})));
        window.teams=runners.map(t=>t.slice(0,pair?2:1).map(r=>s.birds[r.id].name));
        const field=runners.map((r,owner)=>pair?{owner,runners:r.slice(0,2)}:{owner,id:r[0].id});
        CTL.ui.coachHome(pair?'relayRace':'worms',{practice:1,field},places,()=>'2 points');
      },[places,pair]);
      await p.waitForFunction(()=>CTL.carried.describe()?.said);
      return p.evaluate(()=>({text:document.querySelector('.chWords').innerText.replace(/\s+/g,' '),teams,...CTL.carried.describe()}));
    };
    let r=await home([1,1,4,1]);
    assert.ok(r.text.includes(r.teams[0][0]+', '+r.teams[1][0]+' and '+r.teams[3][0]+' share'),r.text);assert.equal(r.riding.length,3);
    r=await home([4,1,3,1]);
    assert.ok(r.text.includes(r.teams[1][0]+' and '+r.teams[3][0]+' shared the win, 2 points ahead of you.'),r.text);
    r=await home([1,2,3,4]);assert.match(r.text,/Gold/);assert.doesNotMatch(r.text,/shared?\b/);
    r=await home([2,1,3,4],true);assert.match(r.text,/Silver/);assert.deepEqual(r.carrying.slice(0,2),r.teams[0]);
    assert.deepEqual(p.errors,[]);await p.close();
  };
  // Rope Riot has two teams, so nobody in it comes third. Both a win and a loss turn up.
  const sides=async()=>{
    const p=await open({instant:true}),seen=new Set();
    await p.evaluate(()=>press('carnival:tug'));
    await p.locator('[data-cv="free:tug"]').click();await p.locator('[data-cv="auto:0"]').click();
    for(let i=0;i<24&&seen.size<2;i++){
      await p.locator('[data-cv="ready"]').click();await p.locator('[data-cv="skip"]').click();
      await p.waitForFunction(()=>CTL.carried.describe()?.said);
      const r=await p.evaluate(()=>({place:CTL.carried.describe().place,text:document.querySelector('.chWords').innerText.replace(/\s+/g,' '),rows:[...document.querySelectorAll('.cvStand .cvRow small:first-of-type')].map(e=>e.textContent.split(' · ')[0])}));
      assert.doesNotMatch(r.text+r.rows,/2nd|3rd|4th/);
      if(r.rows.includes('Drew'))assert.deepEqual(r.rows,['Drew','Drew','Drew','Drew']);
      else{
        assert.deepEqual(r.rows,['Won','Won','Lost','Lost']);
        if(r.place===1)assert.match(r.text,/ & .* in Rope Riot/);else{assert.equal(r.place,2);assert.match(r.text,/ & .* beat your team in Rope Riot You lost by \d+ points?\./)}
        seen.add(r.place);
      }
      await p.waitForTimeout(450);await p.locator('#carried .primary').click();await p.waitForFunction(()=>!CTL.carried.open());
    }
    assert.deepEqual([...seen].sort(),[1,2]);assert.deepEqual(p.errors,[]);await p.close();
  };
  // Two pairs pull the bronze match. The loser of it carries the winner, whoever
  // else played that day. And the coached event names the farms in the gold match.
  const rope=async()=>{
    const p=await open({instant:true});
    const seen=await p.evaluate(()=>{
      const C=CTL,D=C.carnival,out={bronze:[],fourth:[],gold:[]},was=C.ui.s;
      for(let n=0;n<80&&(out.bronze.length<2||out.fourth.length<2);n++){
        const s=C.create('rope'+n);C.transact(s,{type:'medalEnter',season:1,key:'tug',ids:[1,2]});
        for(let r=0;r<2;r++){const g=C.medals.game(s,'tug',[true]);D.start(g);D.advance(g,D.limit);C.transact(s,{type:'medalFinish',season:1,key:'tug',round:r,tape:g.tape})}
        const e=s.board.tug,place=C.tug.result(s).place,list=out[place===3?'bronze':'fourth'];
        if(place<3||list.length>=2)continue;
        C.ui.s=s;C.ui.olympics.scorecard('tug',true);
        const names=i=>e.field[i].runners.map(b=>s.birds[b.id].name),{riding,carrying}=C.carried.describe();
        list.push({riding,carrying,mine:names(0),rival:names(e.live.heats[0].next),winner:names(1)});
        C.carried.close();document.getElementById('popup').close();
      }
      C.ui.s=was;return out;
    });
    assert.deepEqual([seen.bronze.length,seen.fourth.length],[2,2]);
    for(const [list,up,down] of [[seen.bronze,'mine','rival'],[seen.fourth,'rival','mine']])for(const r of list){
      assert.deepEqual(r.riding,r[up]);assert.deepEqual(r.carrying.slice(0,2),r[down]);
      assert.ok(!r.winner.some(n=>r.carrying.includes(n)),'The pair in the gold match is not here. '+JSON.stringify(r));
    }
    // Coached, on to the final: the note is about the two farms that met for gold.
    for(let i=0,finals=0;i<12&&finals<2;i++){
      await p.evaluate(()=>press('tug'));await idle(p);
      await p.evaluate(()=>[...document.querySelectorAll('#popup [data-do]')].find(b=>/Practice/.test(b.dataset.do)&&!b.disabled).click());await idle(p);
      await play(p);await p.waitForFunction(()=>CTL.carried.describe()?.said);
      const r=await p.evaluate(()=>({place:CTL.carried.describe().place,note:document.querySelector('.chNote').textContent,farm:CTL.ui.s.owners[0].farm}));
      const [won,lost]=r.note.split(' in the gold match')[0].split(' beat ');
      assert.equal(won===r.farm,r.place===1,r.note);assert.equal(lost===r.farm,r.place===2,r.note);finals+=r.place<3;
      await p.evaluate(()=>{CTL.carried.close();document.querySelector('#popup').close()});
    }
    assert.deepEqual(p.errors,[]);await p.close();
  };
  try{
    await Promise.all([events({instant:true},'instant'),events({calm:true},'reduced motion'),events({},'in full'),guest(),words(),sides(),rope()]);
    console.log('PASS',engine,'mini game endings: five events three ways, from the title screen, ties, pairs, two teams and the bronze match');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
