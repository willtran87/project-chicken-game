// Sets up real gameplay for the store pictures and the trailer. Careers are played
// through by the game's own rules and saved, then the page is used like a player would.
async function open(b,url,{w=1920,h=1080,film}={}){
  const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'no-preference'});
  const p=await c.newPage();p.setDefaultTimeout(15000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));
  await c.addInitScript(()=>{try{localStorage.setItem('ctl-settings-1',JSON.stringify({openAll:true,opened:true,mute:true,...JSON.parse(localStorage.getItem('ctl-settings-1')||'{}')}))}catch{}});
  if(film)await p.clock.install({time:new Date('2026-12-27T12:00:00Z')});
  await p.goto(url+'#/title');await p.waitForFunction(()=>window.CTL?.ui&&CTL.storage);
  return p;
}
// Play to a day of a season. `stop` is lineup, sell, market or fair. `ground` picks a race on wet or dry ground.
async function career(p,url,{seed='Honeycomb',season=1,day=1,stop='yard',ground,buy=true}={}){
  const told=await p.evaluate(async({seed,season,day,stop,ground,buy})=>{
    const C=CTL;
    for(let n=0;n<40;n++){
      const s=C.create(seed+(n||''),'Willow End'),run=(type,f={})=>C.transact(s,{type,...f});
      const race=()=>{
        const me=s.owners[0],f=C.matchOf(s.fixtures),opp=s.owners[C.opponent(f)],next=s.day<7?C.matchOf(s.schedule[s.day]).course:6,plan=C.aiMorning(s,me,opp,f.course,next);
        run('lock',{plan});run('compete',{tactic:C.aiWhistle(s,me,s.birds[plan.bird],s.birds[s.lineups[opp.id].bird],f.course,next)});run('next');
      };
      const sale=()=>{run('list',{list:null});const o=s.owners[0],max=C.maxBid(s,o),lot=s.lots.find(l=>l.seller!==0&&l.reserve<=max);run('settle',{bid:buy&&lot&&s.day===2?{bird:lot.bird,max}:null});run('leave')};
      while(s.season<season||s.day<day){
        if(s.phase==='fair'){run('hatch',{plan:C.aiFair(s,s.owners[0])});run('season');continue}
        race();if(s.phase==='sell')sale();
      }
      if(ground&&(C.courses[C.matchOf(s.fixtures).course].ground==='Mud')!==(ground==='wet'))continue;
      if(stop==='sell'||stop==='market'||stop==='fair'){race();if(stop!=='sell')run('list',{list:null});if(stop==='fair'){run('settle',{bid:null});run('leave')}}
      const old=await C.storage.read(1).catch(()=>null);s.savedAt=Date.now();s.slotId=1;
      await C.storage.write(1,s,old?.revision||0);
      return {seed:seed+(n||''),season:s.season,day:s.day,phase:s.phase};
    }
    throw Error('No such day');
  },{seed,season,day,stop,ground,buy});
  await p.goto(url+'#/play');await p.reload();await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy);
  return told;
}
const act=async(p,d)=>{await p.evaluate(d=>{const all=[...document.querySelectorAll('[data-do]')].filter(e=>e.getClientRects().length),e=all.find(e=>e.dataset.do===d)||all.find(e=>e.dataset.do.startsWith(d+':'));if(!e)throw Error('No button '+d+' in '+[...new Set(all.map(e=>e.dataset.do))].slice(0,40));e.click()},d);await p.waitForFunction(()=>!CTL.ui.busy)};
// Wait for the painted scenery and hide the pointer, so no frame shows a half-drawn place.
const settle=async(p,ms=1500)=>{await p.waitForFunction(()=>!document.querySelector('.countyMap:not(.ready),.loading'),null,{timeout:12000}).catch(()=>{});await p.waitForTimeout(ms)};
// A control that is not on the screen itself, such as a place on the map.
const go=async(p,d)=>{await p.evaluate(d=>{const e=document.createElement('button');e.dataset.do=d;(document.querySelector('dialog[open]')||document.body).append(e);e.click();e.remove()},d);await p.waitForFunction(()=>!CTL.ui.busy)};
// Photograph every frame. The game's clock stands still in between, and styled movement
// is stepped with it, so the film is smooth however busy the computer is.
async function film(p,{skip=0,seconds,fps=60,save,at={},drive,still}){
  const cdp=await p.context().newCDPSession(p),step=1000/fps;
  await p.clock.pauseAt(await p.evaluate(()=>Date.now()+500));
  const tick=async ms=>{
    if(drive)await drive(p,ms);else await p.clock.runFor(ms);
    await p.evaluate(ms=>{for(const a of document.getAnimations()){
      const end=a.effect?.getComputedTiming().endTime,was=a.stepped??0;a.pause();a.stepped=was+ms;
      if(a.stepped>=end)a.finish();else a.currentTime=a.stepped;
    }},ms);
  };
  for(let t=0;t<skip*1000;t+=50)await tick(50);
  const frames=Math.round(seconds*fps);
  for(let i=0;i<frames;i++){
    if(at[i/fps])await at[i/fps](p);
    await tick(step);
    const {data}=await cdp.send('Page.captureScreenshot',still?{format:'png'}:{format:'jpeg',quality:94,optimizeForSpeed:true});
    await save(i,Buffer.from(data,'base64'));
  }
}
module.exports={open,career,act,go,settle,film};
