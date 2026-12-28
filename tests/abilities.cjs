// Browser integration plus rules regression for heat signatures and colors.
// NODE_PATH points to Playwright. Pass a static site URL, engine and width.
'use strict';
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium',width='1280',capture]=process.argv.slice(2);
for(const f of ['engine','birds','market','planner','storage'])require('../game/'+f+'.js');
const C=CTL,check=s=>C.checkImport(C.storage.validate(JSON.parse(JSON.stringify(s))));
const state=C.create('Plume13');
const command=(s,type,fields)=>C.transact(s,{type,...fields});
for(const breed of [0,1,2,3,4,5])for(let pep=0;pep<=4;pep++)
  for(const ground of ['Dry','Mud','Neutral'])for(const k of [0,1,2]){
    const bird={breed,pep};
    const expected=[false,k===0&&ground==='Dry',k===1&&ground==='Mud',k===2&&ground==='Mud',pep===4&&k<2,pep<2][breed];
    assert.equal(C.signatureActive(bird,k,ground),expected);
    assert.equal(C.bonus(bird,k,ground),Number(expected));
  }
const change=(s,bird,plume)=>command(s,'plume',{bird,plume});
assert.throws(()=>change(state,1,0));
state.birds[1].breed=1;state.birds[2].breed=4;
for(const v of [-1,4,.25,'1',null]){
  assert.throws(()=>change(state,1,v));
  const copy=structuredClone(state);copy.birds[1].plume=v;assert.throws(()=>check(copy));
}
// Snapshot contextual powers against an independent truth table, including
// both whistle orders, a changing streak, a rival's training and fair day.
let cases=0;
for(let breed=6;breed<C.breeds.length;breed++)for(let course=0;course<7;course++)
  for(let pep=0;pep<=4;pep++)for(const run of [0,2])
    for(const call of [-1,0,1,2])for(const rival of [-1,0,1,2]){
      const x={...state.birds[1],breed,pep,run},y={...state.birds[2],base:[4,5,5],drill:[0,0,1]};
      const {heats,ground}=C.courses[course];
      const {triggers}=C.raceLook(x,y,course,call,rival);
      const forward=C.chances(x,y,course,call,rival),reverse=C.chances(y,x,course,rival,call);
      for(const [h,k] of heats.entries()){
        const expected=[h===2&&!run,h===call,pep===4&&k===1,h===rival,k===0&&!!run,
          k===0&&ground==='Mud',course===6,pep>=2&&k===2,course===6||ground==='Dry'&&k===0,pep<2||k===2][breed-6];
        assert.equal(!!(triggers[0]&(1<<h)),expected);
        assert.equal(C.skill(x,k,ground,h,call,rival,y)-C.skill({...x,breed:0},k,ground),Number(expected));
        assert.equal(forward[h]+reverse[h],100);
        cases++;
      }
    }
assert.equal(C.resting({breed:8}),3);assert.equal(C.resting({breed:8,build:2,pep:0}),4);
for(const [breed,other] of [[7,1],[1,9],[7,9],[6,10],[13,9],[14,15]]){
  const s=C.create('Plume13'),foe=C.opponent(C.matchOf(s.fixtures));
  s.birds[1].breed=breed;
  for(const id of s.owners[foe].roster)s.birds[id].breed=other;
  change(s,1,3);command(s,'lock',{plan:{bird:1}});command(s,'hold',{heat:0});
  const live=C.liveRace(s);
  const x=structuredClone(s.birds[1]),y=structuredClone(s.birds[s.lineups[foe].bird]);
  command(s,'compete',{tactic:1});
  const m=C.recordFor(check(s),s.last),us=Number(m.a!==0);
  assert.equal(m.triggers[us]&1,live.triggers[us]&1);
  assert.equal(C.callImpact(m).coast,C.chances(x,y,m.course,-1,us?m.wa:m.wb)[1]);
  assert.deepEqual(m.p,C.chances(...(us?[y,x]:[x,y]),m.course,m.wa,m.wb));
  const copy=structuredClone(s);
  C.recordFor(copy,copy.last).triggers=[8,0];assert.throws(()=>check(copy));
}
console.log('PASS',cases,'new ability conditions, lane symmetry, whistled and coast ratings, replay triggers');
const foe=C.opponent(C.matchOf(state.fixtures)),theirs=state.owners[foe].roster[0];
state.birds[theirs].breed=3;
assert.throws(()=>change(state,theirs,1));
const rounds=[];
for(let plume=0;plume<4;plume++){
  const s=structuredClone(state);
  change(s,1,plume);command(s,'lock',{plan:{bird:1}});
  assert.throws(()=>change(s,1,2));
  command(s,'hold',{heat:0});
  const held=C.liveRace(s);
  command(s,'compete',{tactic:1});
  const m=C.recordFor(check(s),s.last);
  assert.deepEqual(m.energy,held.energy);assert.deepEqual(m.plumes,held.plumes);
  assert.equal(m.plumes?.[0]||0,plume);
  rounds.push([m.p,m.rolls,m.heats,m.ratings,s.owners[0].coins]);
  command(s,'next');change(s,1,(plume+1)%4);
  assert.equal(m.plumes?.[0]||0,plume);
  change(s,2,2);
  command(s,'runback',{bird:2,rival:foe,tactic:-1});
  assert.equal(s.runback.energy[0],4);assert.equal(s.birds[2].pep,3);
  assert.equal(check(s).runback.plumes[0],2);
  const bad=structuredClone(s);bad.runback.plumes[1]=9;assert.throws(()=>check(bad));
  const corrupt=structuredClone(s);C.recordFor(corrupt,s.last).plumes=[4,0];assert.throws(()=>check(corrupt));
}
for(const r of rounds)assert.deepEqual(r,rounds[0]);
console.log('PASS 270 trigger combinations, color choices, legacy defaults, validation, identical outcomes, rematch and pre-cost Pep');
(async()=>{
  const browser=await require('playwright')[engine].launch(),errors=[];
  try{
    const p=await browser.newPage({viewport:{width:+width,height:+width<600?844:850},reducedMotion:'no-preference'});
    p.setDefaultTimeout(16000);p.on('pageerror',e=>errors.push(e.message));
    const idle=()=>p.waitForFunction(()=>!!CTL.ui.s&&!CTL.ui.busy);
    const hit=async key=>{key=await reach(p,key);await p.locator('[data-do="'+key+'"]:visible').first().click();await idle()};
    const read=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
    const shot=async name=>{if(capture)await p.screenshot({path:capture+'/'+name+'.png'})};
    await p.goto(url.includes('#')?url:url+'#/play');await idle();
    const fxChecks=await p.evaluate(()=>{
      const C=CTL,tile=document.createElement('canvas');
      tile.width=448;tile.height=384;
      const ctx=tile.getContext('2d',{willReadFrequently:true});
      ctx.scale(2,2);
      let checks=0;
      const bird={...C.ui.s.birds[1],breed:1};
      // In a straight side view the beak is 16 course units ahead. Test
      // the actual raster, including sparks and both sides of the jump.
      for(const sign of [-1,1])for(let plume=0;plume<4;plume++)for(let i=1;i<20;i++){
        const pct=i/20;
        const lift=Math.max(0,15*(1-((pct-.5)/.112)**2));
        const pose={yaw:sign*Math.PI/2,x:112,y:112,lane:0,progress:pct,jump:15,lift};
        ctx.clearRect(0,0,224,192);
        C.raceFX.draw(ctx,{...bird,plume},pose,-1,pct);
        const data=new Uint32Array(ctx.getImageData(0,0,448,384).data.buffer);
        let seen=0,rear=0,front=0;
        for(let j=0;j<data.length;j++)if(data[j]){
          const d=(j%448-224)*sign;
          seen++;rear=Math.max(rear,-d);front=Math.max(front,d);
        }
        if(!!seen!==C.raceFX.inWindow(pct)||front>3||(pct>.3&&pct<.7&&rear<86))
          throw Error('Afterburn direction or timing '+[sign,plume,pct,seen,front,rear]);
        checks++;
      }
      const cv=document.createElement('canvas');cv.width=392;cv.height=224;
      const gestures=new Set(),gaits=new Set();
      for(let breed=1;breed<C.breeds.length;breed++){
        C.racing.preview(cv,{...bird,breed},0);
        const first=cv.toDataURL();
        C.racing.preview(cv,{...bird,breed},1);
        if(first!==cv.toDataURL())throw Error('Preview loop seam '+breed);
        C.yardFX.preview(cv,{...bird,breed},0);
        const walk=cv.toDataURL();
        C.yardFX.preview(cv,{...bird,breed},1);
        if(walk!==cv.toDataURL())throw Error('Walk loop seam '+breed);
        const steps=new Set(),races=new Set();
        for(let plume=0;plume<4;plume++){
          const b={...bird,breed,plume};
          ctx.clearRect(0,0,224,192);
          const empty=tile.toDataURL(),pose={yaw:1,x:112,y:112,progress:.51,distance:102,lift:0};
          C.raceFX.draw(ctx,b,pose,-1,.51);
          if(tile.toDataURL()===empty)throw Error('No race effect '+breed);
          races.add(tile.toDataURL());
          ctx.clearRect(0,0,224,192);
          const a={id:1,x:116,y:112,travel:4,marks:[]};
          C.yardFX.step(a,breed,32*C.farmArt.birdScale,0,112,112,1,.15);
          C.yardFX.paint(ctx,b,a,1.3);
          if(tile.toDataURL()===empty)throw Error('No farm effect '+breed);
          steps.add(tile.toDataURL());
          ctx.clearRect(0,0,224,192);C.yardFX.paint(ctx,b,a,2.5);
          if(a.marks.length||tile.toDataURL()!==empty)throw Error('Persistent marks '+breed);
        }
        if(races.size!==4||steps.size!==4)throw Error('Reused effect palette '+breed);
        // Keep the camera and the foot fixed. The effect itself must move,
        // even if a replay first visited a later frame or the other lane.
        const b={...bird,breed,plume:2};
        const pose={...C.trackArt.position(0,.42,1),lane:1,progress:.42,jump:15,lift:7};
        const actor={id:1,x:116,y:112,travel:4,marks:[]};
        C.yardFX.step(actor,breed,32*C.farmArt.birdScale,0,112,112,1,.15);
        for(const race of [true,false]){
          const draw=t=>{
            ctx.clearRect(0,0,224,192);
            if(race){
              ctx.save();ctx.translate(112-pose.x,112-pose.y);
              C.raceFX.draw(ctx,b,pose,0,t,true);
              ctx.restore();
            }else C.yardFX.paint(ctx,b,actor,1+t);
            return tile.toDataURL();
          };
          const samples=[.21,.38,.57].map(draw);
          if(new Set(samples).size!==3||draw(.38)!==samples[1])
            throw Error('Static or history-dependent effect '+[breed,race]);
        }
        const track=walk=>[.11,.21,.39,.78].map(t=>{
          const {rise,pitch,tilt,nod,spread}=C.effectArt.accent(b,t,walk);
          const joints=[rise,pitch,tilt,nod,spread];
          if(!joints.every(Number.isFinite))throw Error('Invalid pose '+breed);
          return joints;
        });
        gestures.add(JSON.stringify(track(false)));gaits.add(JSON.stringify(track(true)));
      }
      if(gestures.size!==15||gaits.size!==15)throw Error('Reused running or walking gesture');
      return checks;
    });
    assert.equal(fxChecks,152);
    console.log('PASS',fxChecks,'Afterburn side views and 15 exact preview loops');
    await hit('settings');await hit('new:2');await p.fill('#seed','Plume13');
    await p.locator('#new button').click();await p.waitForFunction(()=>CTL.ui.slot===2&&!CTL.ui.busy);
    const save=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    const before=await save();
    await hit('book:0');await hit('book:1');await hit('effects:1');
    for(let i=1;i<C.breeds.length;i++){
      if(i!==1)await hit('effects:'+i);
      const profiles=new Set(),frames=new Set();
      for(let j=0;j<=3;j++){
        await hit('swatch:'+j);
        const [portrait,preview,pressed,overflow]=await p.evaluate(()=>{
          const panel=document.querySelector('.plumePanel'),cv=panel.querySelector('canvas');
          const btn=panel.querySelector('.plumeGrid [aria-pressed=true]'),dialog=document.getElementById('popup');
          return [btn.querySelector('img').src,cv.toDataURL(),btn.dataset.do,dialog.scrollWidth-dialog.clientWidth];
        });
        assert.ok(overflow<=1);assert.equal(pressed,'swatch:'+j);
        profiles.add(portrait);frames.add(preview);
      }
      assert.equal(profiles.size,4);assert.equal(frames.size,4);
    }
    const walk=p.getByRole('button',{name:'Farm walk'});
    await walk.click();await hit('effects:1');
    assert.equal(await walk.getAttribute('aria-pressed'),'true');
    await hit('effects:15');
    await p.getByRole('button',{name:'Race ability'}).click();
    await hit('close');assert.equal(await save(),before);
    // Controlled setup in the disposable browser. The two human choices,
    // auto-save, coached leg, settlement and replay use the normal controls.
    await p.evaluate(()=>{
      const s=CTL.ui.s,other=CTL.opponent(CTL.matchOf(s.fixtures));
      s.birds[1].breed=1;
      for(const id of s.owners[other].roster)Object.assign(s.birds[id],{breed:4,plume:1,pep:4});
      CTL.ui.render();
    });
    await hit('book:0');await hit('book:0:1');await hit('effects:1:1');await hit('swatch:1');
    await shot('race-colors');
    await hit('plume:1:1');await hit('close');await p.reload();await idle();
    assert.equal((await read()).flock[0].colorSet,'Obsidian');
    await hit('bird:1');await hit('effects:1:1');
    assert.equal(await p.locator('.plumeGrid [aria-pressed=true]').innerText(),'Obsidian');await hit('close');
    await p.clock.install({time:new Date('2026-12-27T12:00:00Z')});
    await p.clock.pauseAt(new Date('2026-12-27T12:00:01Z'));
    await hit('choose:1');await hit('lock');await hit('coach');
    const jump=async ms=>p.evaluate(ms=>advanceTime(ms),ms);
    const canvas=()=>p.locator('main .trackAction').evaluate(c=>c.toDataURL());
    await hit('hold:0');await jump(910);
    assert.deepEqual((await read()).replay.signatures,['Afterburn','Chain Lightning']);
    const held=await canvas();
    await shot('race-powers');
    await hit('skip');await hit('call:1');await jump(910);
    assert.deepEqual((await read()).replay.signatures,[null,'Chain Lightning']);
    await hit('skip');await hit('howItHappened');
    assert.equal(await p.locator('.effectNote').count(),4);
    const match=await p.evaluate(()=>CTL.ui.s.last);
    await p.evaluate(()=>{CTL.ui.s.birds[1].plume=3});
    const after=await save();
    await hit('watch:'+match);await jump(900);
    assert.deepEqual((await read()).replay.signatures,[null,null]);
    await hit('speed');
    await jump(455);assert.equal(await canvas(),held);
    await hit('speed');
    await jump(920);assert.deepEqual((await read()).replay.signatures,[null,null]);
    await hit('skip');assert.equal(await save(),after);
    await p.evaluate(()=>{CTL.ui.prefs.calm=true;CTL.ui.render()});
    assert.equal(await p.locator('main .still-card').count(),3);
    assert.equal(await p.locator('main .effectNote').count(),4);
    assert.equal(await save(),after);assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'60 looks, preview, equip, reload, coaching, simultaneous bonuses, replay frame, reduced motion and unmodified save');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
