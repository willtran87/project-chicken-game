const {chromium}=require('playwright'),assert=require('node:assert/strict');
const reach=require('./lib/open-menu.cjs');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
  const browser=await chromium.launch(),errors=[];
  try{
    const pg=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,reducedMotion:'no-preference'});
    pg.on('pageerror',e=>errors.push(e.message));
    pg.setDefaultTimeout(5000);
    const hit=async key=>{
      key=await reach(pg,key);
      const node=pg.locator('button[data-do="'+key+'"]:visible').first();
      await node.click();
      await pg.waitForFunction(()=>!CTL.ui.busy);
    };
    const game=()=>pg.evaluate(()=>JSON.parse(render_game_to_text()));
    const save=()=>pg.evaluate(()=>JSON.stringify(CTL.ui.s));
    const skip=ms=>pg.evaluate(ms=>advanceTime(ms),ms);
    // The pasture and all moving layers must stay on one native pixel grid,
    // including when extra birds join the yard or its CSS size changes.
    await pg.addInitScript(()=>{
      const original=CanvasRenderingContext2D.prototype.drawImage;
      window.layersChecked=0;
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        if(this.canvas.id==='range'){
          const {a,d}=this.getTransform(),[x,y,w,h]=args;
          if(image.width!==w*a||image.height!==h*d||!Number.isInteger(x*a)||!Number.isInteger(y*d))
            throw Error('Resampled or off-grid yard layer '+image.width+' × '+image.height);
          window.layersChecked++;
        }
        return original.call(this,image,...args);
      };
    });
    await pg.goto(url.includes('#')?url:url+'#/play');
    await pg.waitForSelector('.walker');
    const original=await save(),start=await game();
    assert.equal(start.yard.actors.length,2);
    await skip(2800);
    const moved=await game();
    assert.ok(moved.yard.actors.some((a,i)=>a.x!==start.yard.actors[i].x||a.y!==start.yard.actors[i].y));
    assert.ok(moved.yard.actors.every(a=>a.footsteps===0));
    // A second handful leaves the first where it is, and the birds eat both,
    // a few grains at a time. Nothing vanishes at once.
    await hit('grain');
    assert.ok((await game()).yard.grain);
    await skip(400);
    await hit('grain');
    const fed=(await game()).yard.piles;
    assert.equal(fed.length,2,'The first handful went when the second was thrown');
    assert.ok(Math.hypot(fed[0].x-fed[1].x,2*(fed[0].y-fed[1].y))>20,'Both handfuls landed in one place');
    const eaten=await pg.evaluate(()=>{
      const left=()=>CTL.yardScene.describe().piles.reduce((n,p)=>n+p.left,0);
      const out={most:0,start:left(),time:0};
      for(let was=out.start;was&&out.time<24;out.time+=.1){
        advanceTime(100);const now=left();out.most=Math.max(out.most,was-now);was=now;
      }
      return out;
    });
    assert.ok(eaten.start>40&&eaten.most<=6,'Grain vanished: '+JSON.stringify(eaten));
    assert.ok(eaten.time<20,'The flock left its food: '+JSON.stringify(eaten));
    await skip(300);assert.equal((await game()).yard.grain,null);
    // However fast it is thrown, it never piles up.
    for(let i=0;i<12;i++)await pg.evaluate(()=>CTL.yardScene.treat());
    assert.ok((await game()).yard.piles.length<=12);
    await skip(3000);assert.ok((await game()).yard.piles.length<=6);
    await skip(30000);await skip(4000);assert.equal((await game()).yard.piles.length,0);
    const initialZoom=(await game()).county.zoom;
    await pg.keyboard.press('+');assert.ok((await game()).county.zoom>initialZoom);
    await pg.keyboard.press('-');
    await pg.keyboard.press('Home');
    const ready=()=>pg.waitForFunction(()=>!CTL.county.describe().travelling);
    await ready();
    // Measure the artwork, including the eaves and vane outside the barn button.
    for(const [width,height] of [[320,568],[360,640],[375,667],[568,320],[667,375],[844,390],[390,844]]){
      await pg.setViewportSize({width,height});
      await pg.waitForTimeout(300);await ready();
      const failures=await pg.evaluate(()=>{
        const {towns,zoom:k}=CTL.county.describe(),{x,y}=towns.yard.screen;
        const barn={left:x-214*k,right:x-44*k,top:y-180*k,bottom:y-20*k};
        const overlaps=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
        const issues=[];
        if(barn.left<0||barn.top<0||barn.bottom>innerHeight)issues.push('barn cropped');
        for(const el of document.querySelectorAll('.gameHud button,.ticket,.flockRow,.yardCoach')){
          if(overlaps(barn,el.getBoundingClientRect()))issues.push('barn behind '+(el.id||el.className));
        }
        for(const el of document.querySelectorAll('.gameHud button,.yardCoach summary,.barnPlace,.millPlace')){
          if(!el.getClientRects().length)continue;
          const r=el.getBoundingClientRect();
          if(!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))issues.push('blocked '+(el.id||el.className));
        }
        return issues;
      });
      assert.deepEqual(failures,[],width+'x'+height+' compact farm');
    }
    const tap=await pg.evaluate(()=>{
      const r=document.querySelector('.pastureWorld').getBoundingClientRect();
      for(const y of [210,230,178])for(let x=194;x<360;x+=12){
        const u=r.x+x*r.width/544,v=r.y+y*r.height/320;
        if(document.elementFromPoint(u,v)?.id==='range')return [u,v];
      }
    });
    assert.ok(tap);await pg.touchscreen.tap(...tap);
    assert.ok((await game()).yard.grain);
    await skip(2400);
    const tapBird=async id=>{
      const r=await pg.locator('[data-band="'+id+'"]').boundingBox();
      await pg.touchscreen.tap(r.x+r.width/2,r.y+r.height*.58);
      await pg.waitForFunction(()=>!CTL.ui.busy);
    };
    await tapBird(2);
    assert.equal((await game()).decision.bird,2);
    await tapBird(2);
    assert.match(await pg.locator('#dialog-title').innerText(),/Barnaby/);
    await hit('close');
    await pg.locator('.barnPlace').tap();
    await pg.waitForSelector('main.nest');await ready();
    assert.equal((await game()).yard,null);
    const home=async()=>{await hit('tab:yard');await ready()};
    await home();await pg.locator('.millPlace').tap();await pg.waitForSelector('main.market');await ready();
    await home();
    assert.equal(await save(),original);
    await hit('settings');await hit('pref:calm');await hit('close');
    const idle=await game();assert.equal(idle.yard.motion,false);
    await skip(17000);
    assert.deepEqual((await game()).yard.actors,idle.yard.actors);
    await hit('settings');await hit('pref:calm');await hit('close');
    // Exercise a fully occupied pasture using an in-memory test fixture only.
    const stress=await pg.evaluate(()=>{
      const s=CTL.ui.s,o=s.owners[0];
      o.slots=5;o.decor=[0,1,2];
      for(const id of [3,4,5]){s.birds[id].owner=0;o.roster.push(id)}
      const moves=new Set(),collisions=[],seen=new Set();
      for(let start=1;start<CTL.breeds.length;start+=5){
      for(const id of o.roster)Object.assign(s.birds[id],{breed:start+id-1,plume:id%4});
      CTL.ui.render();
      const snapshot=JSON.stringify(s);
      for(let t=0;t<150;t++){
        if(t===30||t===90)CTL.yardScene.treat();
        advanceTime(150);
        const actors=CTL.yardScene.describe().actors;
        for(const a of actors){
          moves.add(a.action);
          // At a hungry walk, the prints that last longest overlap five deep.
          if(a.footsteps>5)throw Error('Excess marks '+a.footsteps);
          if(a.footsteps)seen.add(s.birds[a.id].breed);
          if(a.x<110||a.x>411||a.y<140||a.y>268||Math.abs(a.x-264)+Math.abs(a.y-194)*2>185)throw Error('Left pasture');
          for(const b of actors)if(a.id<b.id&&Math.hypot((a.x-b.x)/59,(a.y-b.y)/66)<.96)collisions.push(t);
        }
      }
      // A stationary, inspected bird must lose its trail.
      const held=document.querySelector('.walker');
      held.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'}));
      advanceTime(1400);
      if(CTL.yardScene.describe().actors.find(a=>a.id===+held.dataset.band).footsteps)throw Error('Persistent marks');
      held.dispatchEvent(new PointerEvent('pointerleave',{pointerType:'mouse'}));
      if(snapshot!==JSON.stringify(s))throw Error('Walking changed career state');
      }
      return {moves:[...moves].sort(),collisions,seen:seen.size,count:document.querySelectorAll('.walker').length};
    });
    // Walking, pecking and standing about, and now greeting, bickering, napping,
    // cheering and shaking off the rain. Never on top of one another.
    const {moves,...flock}=stress,known=['cheer','emote','huff','idle','interact','mope','nap','shake','talk','walk'];
    assert.deepEqual(flock,{collisions:[],seen:15,count:5});
    assert.deepEqual(moves.filter(m=>!known.includes(m)),[]);
    for(const m of ['idle','interact','walk'])assert.ok(moves.includes(m),'No bird did '+m+': '+moves);
    // Two birds that meet either greet or bicker.
    assert.ok(moves.includes('talk')||moves.includes('huff'),'No two birds met: '+moves);
    await hit('settings');await hit('pref:calm');await hit('close');
    await skip(3000);assert.ok((await game()).yard.actors.every(a=>!a.footsteps&&a.action==='still'));
    assert.ok(await pg.evaluate(()=>window.layersChecked>2000));
    assert.deepEqual(errors,[]);
    console.log('PASS native pixel alignment, movement, two handfuls eaten a little at a time, touch selection and inspection, zoom, Nest and Market, save isolation, reduced motion, five-bird enclosure, all 15 walking effects and trail expiry');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
