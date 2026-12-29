// node tests/phone-sites.cjs <static URL> [chromium|webkit]
// Check both ways into a site: its sign and the projection of the building itself.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const reach=require('./lib/open-menu.cjs');
const [url=pathToFileURL(require('node:path').resolve('index.html')).href,engine='chromium']=process.argv.slice(2);
(async()=>{
  const browser=await require('playwright')[engine].launch(),errors=[];
  try{
    const p=await browser.newPage({hasTouch:true,isMobile:true,reducedMotion:'reduce',viewport:{width:320,height:568}});
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(9000);
    await p.goto(url+'#/play');
    const ready=()=>p.waitForFunction(()=>window.CTL?.county?.describe()?.ready&&!CTL.ui.busy&&!CTL.county.describe().travelling);
    await ready();await p.evaluate(()=>document.fonts.ready);
    const save=()=>p.evaluate(()=>JSON.stringify(CTL.ui.s));
    const before=await save();
    const sizes=[[320,480],[320,568],[360,640],[375,667],[390,844],[430,932],[568,320],[667,375],[740,360],[844,390],[915,412]];
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});
      await p.waitForFunction(([w,h])=>{
        const canvas=document.querySelector('#terrain');
        return canvas.width===w&&canvas.height===h;
      },[width,height]);
      for(const id of ['nest','market','club','league','grounds','match']){
        const way=await reach(p,'tab:'+id);await p.locator('[data-do="'+way+'"]').first().evaluate(el=>el.click());await p.waitForSelector('main.'+id,{state:'attached'});
        await ready();
        const check=async()=>{
          const issues=await p.evaluate(id=>{
            const c=CTL.county.describe(),town=c.towns[id],m=CTL.countyModel.landmarks[id];
            const {x,y}=town.screen,k=c.zoom,problems=[];
            const hit=(x,y)=>document.elementFromPoint(x,y)?.closest('button');
            const rect=s=>document.querySelector(s).getBoundingClientRect();
            const drawer=document.querySelector('#counter'),hud=rect('.gameHud'),dock={top:innerHeight};
            const half=(id==='match'?250:id==='grounds'?62:82)*k;
            const top=y-(id==='match'?165:town.y-m.y+m.rise*m.focus)*k;
            const bottom=y+(id==='match'?130:id==='grounds'?30:10)*k;
            if(top<hud.bottom-1||bottom>dock.top+1||x-half<0||x+half>innerWidth)problems.push('cropped');
            const selectors=drawer?'#counter':id==='match'?'.trackGate,.mapPrompt button':
              '.landmark>span,.venueSign,.guest span,.villageBar>*';
            for(const el of document.querySelectorAll(selectors)){
              const r=el.getBoundingClientRect(),b=el.closest('button'),name=b?.dataset.do||el.className;
              // On a low screen the auction takes the whole height.
              if(el.matches('.strip')&&innerHeight<=540)continue;
              // The league table and the trophy cabinet fill the window on purpose.
              if(el.matches('.supper,.cabinetry'))continue;
              if(r.left<x+half&&r.right>x-half&&r.top<bottom&&r.bottom>top)problems.push(name+' over landmark');
              if(r.left<-.5||r.right>innerWidth+.5||r.top<hud.bottom-.5||r.bottom>dock.top+.5)problems.push(name+' clipped');
              if(b&&hit(r.left+r.width/2,r.top+r.height/2)!==b)problems.push(name+' blocked');
            }
            if(drawer){
              const body=document.querySelector('.counterBody');
              if(body.clientHeight<60||body.scrollWidth>body.clientWidth+1)problems.push('counter body');
            }else{
              const sites=id==='match'?[[0,8]]:CTL.locations.describe().buildings.map(b=>b.at);
              const buttons=document.querySelectorAll(id==='match'?'.trackGate':id==='grounds'?'.venue':'.landmark');
              sites.forEach(([a,b],i)=>{
                if(hit(x+a*k,y+(b-(i?8:30))*k)!==buttons[i])problems.push('model '+i);
              });
            }
            return problems;
          },id);
          if(issues.length)errors.push([width,height,id,issues]);
        };
        await check();
        if((width===320||width===568)&&!['grounds','match'].includes(id)){
          const [x,y]=await p.evaluate(id=>{
            const c=CTL.county.describe(),t=c.towns[id],m=CTL.countyModel.landmarks[id];
            return [t.screen.x,t.screen.y+(m.y-t.y-30)*c.zoom];
          },id);
          await p.touchscreen.tap(x,y);await p.waitForSelector('#counter');await ready();
          await check();
          await p.locator('#counter [data-do="station:-1"]').tap();await ready();
        }
      }
    }
    assert.equal(await save(),before);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'six locations, building taps, sign clearance, counter panels and save at',sizes.length,'phone sizes');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
