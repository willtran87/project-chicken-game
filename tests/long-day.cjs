// A season is one long day: the clock, its pictures and the four racetracks.
// node tests/long-day.cjs <project URL> [chromium|webkit|firefox]
const assert=require('node:assert/strict');
const [url,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch();
  const open=async(options={},before=()=>{})=>{
    const p=await browser.newPage({viewport:{width:1280,height:800},...options}),errors=[];
    p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));
    await before(p);
    await p.goto(url+'#/play');
    await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
    return {p,errors};
  };
  // Go to a day of a season whose race that day is on wet or dry ground.
  const go=(p,day,wet=false)=>p.evaluate(({day,wet})=>{
    const C=CTL,u=C.ui;
    for(let i=0;i<300;i++){
      const s=C.create('Long day '+i);
      while(s.day<day){
        C.transact(s,{type:'lock',plan:{bird:s.owners[0].roster[s.day%2],bank:[],drill:null}});
        C.transact(s,{type:'compete',tactic:-1});C.transact(s,{type:'next'});
        if(s.phase==='sell'){C.transact(s,{type:'list',list:null});C.transact(s,{type:'settle',bid:null});C.transact(s,{type:'leave'})}
      }
      if((C.courses[C.matchOf(s.fixtures).course].ground==='Mud')!==wet)continue;
      s.revision=u.s.revision;u.s=s;u.tab='yard';u.plan={bird:s.owners[0].roster[0],bank:[],drill:null};u.render();
      return;
    }
    throw Error('No season has '+(wet?'mud':'dry ground')+' on day '+day);
  },{day,wet});
  const lit=(p,hour)=>p.waitForFunction(hour=>CTL.county.hour===hour&&document.querySelector('.ready[data-hour="'+hour+'"]'),hour);
  // How far apart two small pictures are, from 0 to 255.
  const apart=(a,b)=>a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length;
  const small=(p,png)=>p.evaluate(async data=>{
    const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
    const c=document.createElement('canvas');c.width=48;c.height=30;
    const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,48,30);
    return [...g.getImageData(0,0,48,30).data].filter((v,i)=>i%4!==3);
  },png.toString('base64'));
  try{
    const clock=async()=>{
      const {p,errors}=await open();
      const read=await p.evaluate(async()=>{
        const D=CTL.daylight,days=[1,2,3,4,5,6,7,8],size=async src=>{
          const response=await fetch(src);
          if(!response.ok)return src+' '+response.status;
          const blob=await response.blob(),image=await createImageBitmap(blob);
          return [image.width,image.height,blob.size];
        };
        const sheets={};
        for(const kind of ['county','landmarks','isles'])for(const hour of ['noon',...Object.keys(D.hours)])
          (sheets[kind]=sheets[kind]||{})[hour]=await size(D.sheet(kind,hour));
        return {dry:days.map(d=>D.hourOf(d,'Dry')),mud:days.map(d=>D.hourOf(d,'Mud')),none:D.of(null),sheets};
      });
      assert.deepEqual(read.dry,['dawn','dawn','noon','noon','gold','gold','dusk','night']);
      assert.deepEqual(read.mud,[...Array(7).fill('rain'),'night'],'rain never puts out the lanterns on Fair night');
      assert.equal(read.none,'dawn');
      for(const [kind,hours] of Object.entries(read.sheets))for(const [hour,size] of Object.entries(hours)){
        assert.ok(Array.isArray(size),'missing picture: '+size);
        assert.deepEqual(size.slice(0,2),hours.noon.slice(0,2),kind+' at '+hour+' does not line up with noon');
      }
      // The first morning is part of the first download.
      assert.ok(read.sheets.county.dawn[2]<1.3e6,'dawn takes '+read.sheets.county.dawn[2]+' bytes');
      await go(p,7);await lit(p,'dusk');
      assert.deepEqual(errors,[]);
      await p.close();
    };
    // An hour without its picture borrows noon, and the day can still be played.
    // The packaged game's service worker would fetch the lost pictures itself, so it stays out.
    const lost=async()=>{
      const {p,errors}=await open({serviceWorkers:'block'},p=>p.route(/county-(dawn|gold|rain)[^/]*\.webp/,r=>r.abort()));
      await go(p,1);await lit(p,'noon');
      await go(p,5);
      await p.waitForTimeout(1500);
      assert.equal(await p.evaluate(()=>CTL.county.hour),'noon');
      await go(p,8);await lit(p,'night');
      await p.locator('[data-do="lock"]:visible').first().click();
      await p.waitForFunction(()=>!CTL.ui.busy&&CTL.ui.s.phase!=='yard');
      assert.deepEqual(errors,[]);
      await p.close();
    };
    // With reduced motion neither the rain nor the light moves.
    const still=async()=>{
      const {p,errors}=await open({reducedMotion:'reduce'});
      await go(p,3,true);await lit(p,'rain');
      await p.waitForTimeout(3000);
      // On a slow computer a bird can still be on its way. It would look like movement.
      await p.waitForFunction(()=>CTL.studio.describe().waiting===0);
      await p.evaluate(()=>{const t=document.getElementById('toast');if(t)t.style.visibility='hidden'});
      const first=await p.screenshot();
      await p.waitForTimeout(900);
      assert.ok(first.equals(await p.screenshot()),'the yard moves in the rain with reduced motion');
      assert.deepEqual(errors,[]);
      await p.close();
    };
    // Every league, hour and weather gives a race picture of its own.
    const tracks=async()=>{
      const {p,errors}=await open(),looks={};
      for(const [name,tier,day,wet] of [['Backyard',3,1],['Market',2,1],['County',1,1],['Crown',0,1],
        ['Backyard noon',3,3],['Backyard gold',3,5],['Backyard dusk',3,7],['Backyard night',3,8],['Backyard rain',3,3,true],['Crown night',0,8]]){
        await p.evaluate(async({tier,day,wet})=>{
          const C=CTL,s=C.ui.s,course=C.courses.findIndex(c=>(c.ground==='Mud')===!!wet);
          const x=s.birds[s.owners[0].roster[0]],y=s.birds[s.owners[1].roster[0]];
          const m={id:9000,a:0,b:1,x:x.id,y:y.id,course,p:[62,48,55],rolls:[30,70,40],heats:[0,1,0],winner:0,tier,day,wa:1,wb:-1,ta:1,tb:-1};
          document.getElementById('shot')?.remove();
          const el=document.createElement('div');el.id='shot';el.style.cssText='position:fixed;inset:0;z-index:99999';
          el.innerHTML=C.racing.markup();el.firstChild.style.cssText='position:absolute;inset:0';document.body.append(el);
          await new Promise(done=>{if(C.racing.prepare(course,tier,day,false,done))done()});
          C.racing.paint(el.firstChild,m,[x,y],tier,day,0,0,.6,0,1800,'heat',[null,null]);
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        },{tier,day,wet});
        looks[name]=await small(p,await p.screenshot());
      }
      const names=Object.keys(looks);let least=[255];
      for(const [i,a] of names.entries())for(const b of names.slice(i+1)){
        const gap=apart(looks[a],looks[b]);
        if(gap<least[0])least=[gap,a,b];
      }
      assert.ok(least[0]>9,'too alike to tell apart: '+least.join(', '));
      assert.deepEqual(errors,[]);
      await p.close();
      return least;
    };
    const [least]=await Promise.all([tracks(),clock(),lost(),still()]);
    console.log('PASS',engine,'eight days, 18 pictures, lost pictures, still rain and ten race views; closest pair',least[1],'and',least[2],least[0].toFixed(1));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
