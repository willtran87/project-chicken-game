// Films the trailer's clips from real play at 1920 × 1080 and 60 frames a second:
// node design/store/clips.cjs <game url> <folder> [names...]   Needs Playwright and FFmpeg.
// With --stills it takes the store screenshots instead, from the same play.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{chromium}=require('playwright'),T=require('./stage.cjs');
const STILLS=process.argv.includes('--stills'),[,,url,out,...only]=process.argv.filter(a=>a!=='--stills'),FPS=+(process.env.FPS||60);
const started=p=>p.waitForFunction(()=>!/Opening the gates/.test(document.body.innerText)&&!CTL.ui.busy,null,{timeout:30000});
const race=async(p,when)=>{await T.career(p,url,when);await T.settle(p);await T.act(p,'lock');await T.settle(p,1800);await T.act(p,'compete');await started(p)};
const hold=p=>p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>/look inside/.test(b.textContent));b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1,isPrimary:true,button:0}))});
const event=async(p,open,call)=>{await T.career(p,url,{season:2,day:5,ground:'dry'});await T.settle(p,800);await T.go(p,'olympics');for(const d of open){await T.act(p,d);await p.waitForTimeout(500)}await p.waitForTimeout(3000);for(const d of call){await T.act(p,d);if(d!==call.at(-1))await p.waitForTimeout(6000)}return {seconds:4}};
const CLIPS={
  gold:p=>race(p,{season:2,day:5,ground:'dry'}).then(()=>({seconds:10})),
  rain:p=>race(p,{season:2,day:3,ground:'wet'}).then(()=>({skip:3.5,seconds:5})),
  night:p=>race(p,{season:2,day:8}).then(()=>({skip:5,seconds:7})),
  async lineup(p){await T.career(p,url,{season:2,day:5,ground:'dry'});await T.settle(p);await T.act(p,'lock');await p.waitForSelector('.racePlan.hung',{timeout:60000});await p.waitForTimeout(1500);
    return {seconds:3,at:{.8:p=>T.act(p,'planHeat:1')}}},
  async sale(p){await T.career(p,url,{season:1,day:2,stop:'market'});await T.settle(p,1500);
    await p.evaluate(()=>[...document.querySelectorAll('[data-do^="bidId:"]')].find(e=>e.getClientRects().length&&!e.disabled).click());await p.waitForTimeout(400);
    await p.locator('input[type=number]:visible').first().fill('200');await T.act(p,'bid');return {skip:3.4,seconds:7.5}},
  async hatch(p){await T.career(p,url,{season:1,day:8,stop:'fair',buy:false});await T.settle(p,1500);await T.act(p,'egg:1');await T.act(p,'fairEgg');await p.waitForTimeout(300);await T.act(p,'confirm');return {skip:4.5,seconds:8.5,at:{.7:hold}}},
  async farm(p){await T.career(p,url,{season:2,day:5,ground:'dry'});await T.settle(p,2500);return {seconds:5,at:{1.5:p=>T.act(p,'more')}}},
  flight:p=>event(p,['flight','flightPractice:1','flightPace:sprint'],['flightRun','flightCue:crest']),
  obstacles:p=>event(p,['obstacles','obstaclePractice:1'],['obstacleCall:push']),
  tug:p=>event(p,['tug','tugPractice'],['tugCall:0']),
  worms:p=>event(p,['wormWars','wormPractice:1'],['wormCall:dig']),
  // The doors come together on the name, as they do at the end of the opening film.
  async title(p){
    await p.evaluate(()=>CTL.opening.play());await p.waitForSelector('.filmTools');
    await p.addStyleTag({content:'#opening :is(.filmTools,.progress,.frontMenu,.frontMenu *,button){visibility:hidden!important}'});
    await p.evaluate(()=>{const b=CTL.openingTitle.bang;CTL.opening.rehearse(b-1,b+7);advanceTime((b-.9)*1000)});
    return {seconds:6,drive:(p,ms)=>p.evaluate(ms=>advanceTime(ms),ms)};
  }
};
// Screenshot name, the clip it comes from and the moment.
const SHOTS=[['1-shadow-race','gold',4.4],['2-auction','sale',5.6],['3-hatching','hatch',9.4],['4-farm','farm',.5],['5-rain','rain',6.4],['6-island','farm',4.5],['7-night-final','night',7],['8-whistle','lineup',2.5],['9-flight-school','flight',1.4]];
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch(),names=Object.keys(CLIPS).filter(n=>(!only.length||only.includes(n))&&(!STILLS||SHOTS.some(s=>s[1]===n)));
  await Promise.all(names.map(async name=>{
    const p=await T.open(b,url,{film:true}),began=Date.now();
    try{
      const plan=await CLIPS[name](p);
      if(STILLS){
        let now=0;
        for(const [file,,when] of SHOTS.filter(s=>s[1]===name)){
          const first=now===0,at=Object.fromEntries(Object.entries(plan.at||{}).map(([t,f])=>[+t+(plan.skip||0),f]));
          // Step coarsely to the moment, pressing whatever the clip presses on the way.
          await T.film(p,{seconds:when-now,fps:20,at:Object.fromEntries(Object.entries(at).map(([t,f])=>[Math.round((t-now)*20)/20,f]).filter(([t])=>t>=0)),save(){}});
          await T.film(p,{seconds:.05,fps:20,still:true,save:(i,png)=>fs.writeFileSync(path.join(out,file+'.png'),png)});
          now=when+.05;if(first)console.log(name+' ready');
        }
        await p.context().close();return;
      }
      const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',String(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','12','-pix_fmt','yuv420p','-threads','3',path.join(out,name+'.mp4')],{stdio:['pipe','inherit','inherit']});
      const done=new Promise((ok,no)=>ff.on('close',code=>code?no(Error('FFmpeg stopped on '+name)):ok()));
      await T.film(p,{...plan,fps:FPS,save:(i,data)=>ff.stdin.write(data)||new Promise(r=>ff.stdin.once('drain',r))});
      ff.stdin.end();await done;console.log(name+': '+plan.seconds+' s, filmed in '+Math.round((Date.now()-began)/1000)+' s'+(p.errors.length?' ERRORS '+p.errors:''));
    }catch(e){console.log('FAIL '+name+' '+e.message.split('\n')[0].slice(0,300));process.exitCode=1}
    await p.context().close();
  }));
  await b.close();
})();
