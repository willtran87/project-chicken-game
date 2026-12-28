// node tests/hatch-effects.cjs <project URL> [chromium|webkit|firefox]
const assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const [url,engine='chromium']=process.argv.slice(2);
globalThis.CTL={};require('../game/signature-audio.js');
const {samples,rate}=CTL.signatureAudio;
const clips=new Set();
for(let id=1;id<=15;id++){
  const clip=samples(id,'hatch');
  assert.ok(clip.length>1.3*rate&&clip.length<=2*rate);
  assert.ok(clip.every(n=>Number.isFinite(n)&&Math.abs(n)<.37));
  assert.ok(clip.some(n=>n>.09));
  clips.add(Buffer.from(clip.buffer).toString('base64'));
}
assert.equal(clips.size,15);
(async()=>{
  const browser=await require('playwright')[engine].launch(),errors=[];
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
    p.setDefaultTimeout(12000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    const hit=async a=>{
      a=await reach(p,a);
      await p.locator('[data-do="'+a+'"]:visible').first().click();
      await p.waitForFunction(()=>!CTL.ui.busy);
    };
    const save=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    await p.goto(url+'#/play');await p.waitForSelector('.walker');
    await hit('book:0');await hit('book:1');await hit('effects:8');
    await p.getByRole('button',{name:'Hatch',exact:true}).click();
    await p.locator('.previewSound').click();
    assert.equal(await p.locator('.previewSound').getAttribute('aria-label'),'Play Tide hatching sound');
    await hit('close');
    const before=await save();
    const counts=await p.evaluate(()=>{
      const C=CTL,cv=document.createElement('canvas'),ctx=cv.getContext('2d');
      const poses=new Set(),eggs=new Set(),trails=new Set(),base=C.ui.s.birds[1];
      cv.width=392;cv.height=224;
      for(let i=1;i<C.breeds.length;i++)for(let j=0;j<4;j++){
        const b={...base,breed:i,plume:j};
        C.hatchArt.render(cv,b,.1);eggs.add(cv.toDataURL());
        C.hatchArt.render(cv,b,.69);poses.add(cv.toDataURL());
        ctx.clearRect(0,0,392,224);
        const p={x:121,y:78,yaw:.6,distance:113,lane:0,progress:.5};
        ctx.save();ctx.scale(2,2);C.yardFX.racing(ctx,b,p,-1,false);ctx.restore();
        trails.add(cv.toDataURL());
      }
      // Check the animated geometry, independently of the particle colors.
      const sprite=C.sprite,moves=new Set();
      for(let breed=1;breed<C.breeds.length;breed++){
        const track=[],b={...base,breed,plume:0};
        C.sprite=(bird,opt)=>{
          if(opt.action==='hatch')track.push(opt);
          return sprite(bird,opt);
        };
        const draw=ms=>C.hatchArt.render(cv,b,ms/C.hatchArt.duration);
        draw(700);
        if(track.length)throw Error('Chick visible before break');
        for(const ms of [833,1033,1167,1333,1500,1567,1650,1900,2400])draw(ms);
        if(!track.some(p=>p.motion.feet>3)||!track.some(p=>p.motion.gape>1)||
           track.at(-1).motion.feet>.001||track.at(-1).expression==='happy')
          throw Error('Missing jump, call or settling pose for '+breed);
        const final=cv.toDataURL();
        draw(300);draw(2400);
        if(final!==cv.toDataURL())throw Error('Hatch replay changed the final pose');
        moves.add(JSON.stringify(track.map(p=>[p.motion.feet,p.motion.spread,p.yaw])));
      }
      C.sprite=sprite;
      if(moves.size!==15)throw Error('Reused hatch motion');
      // Exercise a real bend with one bonus and one ordinary lane.
      const root=document.createElement('div');root.innerHTML=C.racing.markup();
      const birds=[1,2].map(breed=>({...base,breed}));
      const m={course:0,rolls:[40,20,30],p:[60,70,70],triggers:[0,1],heats:[0,1,0]};
      const paint=pct=>C.racing.paint(root,m,birds,0,1,0,0,pct,0,850,'heat');
      const original=C.yardFX.racing,seen=[];
      C.yardFX.racing=(ctx,b,p,h,active,...args)=>{
        seen.push([b.breed,active]);return original(ctx,b,p,h,active,...args);
      };
      paint(.34);const layer=root.querySelector('.trackAction'),frame=layer.toDataURL();
      C.yardFX.racing=()=>{};paint(.34);
      if(layer.toDataURL()===frame)throw Error('No race trails');
      C.yardFX.racing=original;paint(.67);paint(.34);
      if(layer.toDataURL()!==frame)throw Error('Replay retained stale steps');
      // The farther lane is painted first.
      seen.sort((a,b)=>a[0]-b[0]);
      return [eggs.size,poses.size,trails.size,seen,layer.dataset.signatures];
    });
    assert.deepEqual(counts,[60,60,60,[[1,false],[2,true]],'0/2']);
    assert.equal(await save(),before);
    // Drive the real eight days in a disposable browser career. A frost
    // parent guarantees the available type without changing the egg rules.
    await p.evaluate(async()=>{
      const C=CTL,U=C.ui,s=C.create('FairNight'),o=s.owners[0];
      s.birds[1].breed=3;
      const run=(type,fields={})=>C.transact(s,{type,...fields});
      for(let day=1;day<=8;day++){
        const f=C.matchOf(s.fixtures),foe=s.owners[C.opponent(f)];
        run('lock',{plan:C.aiMorning(s,o,foe,f.course,day<7?C.matchOf(s.schedule[day]).course:6)});
        run('compete',{tactic:-1});run('next');
        if(s.phase==='sell'){run('list',{list:null});run('settle',{bid:null});run('leave')}
      }
      await C.storage.write(U.slot,s,U.s.revision);
    });
    await p.goto(url+'#/nest');await p.reload();await p.waitForFunction(()=>CTL.ui.s?.phase==='fair');
    await p.evaluate(()=>{
      const A=CTL.signatureAudio;
      const play=A.preview,oldStop=A.stop;
      window.hatchEvents=[];
      A.preview=(...args)=>{const ok=play(...args);hatchEvents.push([args[0],args[1],ok]);return ok};
      A.stop=kind=>{oldStop(kind);if(hatchEvents.length)hatchEvents.push(kind)};
    });
    await hit('egg:3');await hit('fairEgg');await hit('confirm');
    // The egg stays quiet and unopened until it has been held to the light.
    await p.waitForSelector('.cerHatch canvas[data-drawn]');await p.waitForTimeout(250);
    assert.deepEqual(await p.evaluate(()=>hatchEvents),[]);
    const lamp=await p.locator('.finHold').boundingBox();
    await p.mouse.move(lamp.x+lamp.width/2,lamp.y+lamp.height/3);await p.mouse.down();
    await p.waitForSelector('.cerHatch[data-stage=hatching]');await p.mouse.up();
    assert.deepEqual(await p.evaluate(()=>hatchEvents),[[3,'hatch',true]]);
    const saved=await save();
    const captured=JSON.parse(saved);
    assert.equal(captured.birds[captured.seasonReport.chick].breed,3);
    await p.locator('.cerSkip').click();
    assert.equal(await p.locator('.cerSkip').innerText(),'Hatch again');
    await p.locator('.cerSkip').click();
    await p.waitForFunction(()=>document.querySelector('.cerSkip')?.innerText==='Hatch again');
    assert.equal(await p.evaluate(()=>hatchEvents.filter(Array.isArray).length),2);
    assert.equal(await save(),saved);
    await hit('close');await p.waitForSelector('#popup[open] .cerPodium');await hit('close');
    const check=await p.evaluate(()=>{
      const C=CTL,U=C.ui;
      U.prefs.calm=true;U.prefs.mute=true;
      const m=C.ceremony.hatch(U.s.seasonReport.chick);
      return [m.instant,m.durationMs,document.querySelectorAll('.cerSkip').length,hatchEvents.at(-1)];
    });
    assert.deepEqual(check,[true,0,0,[3,'hatch',false]]);
    await hit('close');await p.reload();await p.waitForFunction(()=>CTL.ui.s?.phase==='recap');
    assert.equal(await save(),saved);assert.deepEqual(errors,[]);
    console.log('PASS',engine,'15 hatch sounds, 60 eggs, reveals and footprints, two lanes, seek, Fair Night, hold to the light, skip, hatch again, quiet still and reload');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
