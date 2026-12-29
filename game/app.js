(() => {
'use strict';
const C=CTL,U=C.ui,{ib,btn,coin,icon,esc,me}=U;
const $=id=>document.getElementById(id),popup=$('popup'),carnival=$('carnival'),app=$('app'),prefsKey='ctl-settings-1';
const freshSeed=()=>'County-'+Math.random().toString(36).slice(2,11);
// A first farm opens its places one at a time. Anyone who has already seen a
// second season, or asked for everything, starts with the whole county.
const fresh=s=>{
  if((s.mode||'standard')==='standard'&&!U.prefs.openAll&&!profiles?.some(p=>p?.season>1))s.welcome=true;
  return s;
};
let timer, pending, backups=[], profiles=[], editingSlot;
const readPref=()=>{try{return JSON.parse(localStorage.getItem(prefsKey))||{}}catch{return {}}};
U.prefs={speed:1,mute:false,music:true,musicVolume:36,ambience:true,ambienceVolume:39,fastGfx:false,instant:false,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,volume:80,birds:85,crowd:60,introVolume:80,...readPref()};
U.slot=[1,2,3].includes(U.prefs.slot)?U.prefs.slot:1;
// The Windows version adds files, Steam and a way to quit. In a browser this is undefined.
const desk=globalThis.chickenDesktop;
function honours(){
  if(desk?.steam&&U.s&&!U.quickGuest)desk.achieve(C.journey.analyze(U.s).badges.filter(b=>b.earned).map(b=>b.id));
}
const savedWhere=()=>desk?'Saved on this computer'+(desk.steam?' and copied by Steam Cloud':'')+'.':'';
function savePrefs(){
  U.prefs.slot=U.slot;
  try{localStorage.setItem(prefsKey,JSON.stringify(U.prefs))}catch{}
}
U.savePrefs=savePrefs;
// Larger text scales every size in pennants.css at once.
const sizeText=()=>document.documentElement.classList.toggle('bigText',!!U.prefs.big);
sizeText();
function toast(text){
  const el=$('toast');(popup.open?popup:document.body).append(el);
  el.textContent=text;el.classList.add('visible');clearTimeout(timer);
  C.a11y?.announce?.(text);
  timer=setTimeout(()=>el.classList.remove('visible'),3800);
}
function close(){if(popup.open)popup.close();if(popup.contains($('toast')))document.body.append($('toast'))}
// A queued close from the confirmation can arrive after the hatch opens.
popup.addEventListener('close',()=>{if(!popup.open){pending=null;C.signatureAudio.stop('preview')}});
popup.onclose=()=>{if(!popup.open&&popup.contains($('toast')))document.body.append($('toast'))};
popup.onclick=e=>{
  if(e.target!==popup||(e.detail===0&&e.clientX===0&&e.clientY===0))return;
  const r=popup.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
};
C.a11y?.bind?.(popup);
C.a11y?.bind?.(carnival);
// Run once the dialog has really closed, by any route. See the note above.
function afterDialog(fn){
  if(!popup.open)return fn();
  const run=()=>{if(popup.open)return;popup.removeEventListener('close',run);fn()};
  popup.addEventListener('close',run);
}
function dialog(name,body,controls=''){
  U.olympics?.stop();
  C.signatureAudio.stop('preview');
  C.signatureAudio.stop('yard');
  if(popup.contains($('toast')))document.body.append($('toast'));
  const wasOpen=popup.open,held=popup.contains(document.activeElement)?document.activeElement.dataset.do:'';
  popup.innerHTML='<div class="row dialogHead"><h2 id="dialog-title" tabindex="-1">'+esc(name)+'</h2>'+controls+ib('close','x','Close')+'</div>'+body;
  U.polish(popup);
  C.bindViewer(popup);
  C.a11y?.bind?.(popup);
  if(!wasOpen)popup.showModal();
  else if(!popup.contains(document.activeElement)){
    // Redrawn with the same button on it, a page keeps you on that button.
    const same=held&&held!=='close'&&[...popup.querySelectorAll('[data-do]')].find(b=>b.dataset.do===held&&!b.disabled);
    const target=same||C.a11y?.getFocusable?.(popup)?.[0]||$('dialog-title')||popup;
    target?.focus?.({preventScroll:true});
  }
  popup.scrollTop=0;C.press.mount();C.roost.mount();
}
function confirmAction(name,description,label,fn){
  pending=fn;dialog(name,'<p>'+esc(description)+'</p><div class="row foot">'+btn('close','Cancel','outline')+btn('confirm',label,'gold')+'</div>');
}
function resetPlan(){
  U.coaching=false;
  const rested=me().roster.slice().sort((a,b)=>U.s.birds[b].pep-U.s.birds[a].pep);
  U.plan={bird:rested[0],bank:[],drill:null};U.tactic=-1;
  U.egg=U.s.eggPlan?.breed||0;U.retire=[];U.dam=U.s.eggPlan?.hen??null;U.sire=U.s.eggPlan?.roo??null;U.bidId=U.listId=null;
  U.div=me().div;U.round=null;U.history=null;U.lotSort='fit';U.pairBreed=null;U.simDrills=null;U.simBreed=null;
  if(U.s.phase==='receipt'&&U.s.eggPlan&&U.s.sales.some(t=>!t.winner&&[U.dam,U.sire].includes(t.bird)))U.pairBreed=U.egg;
}
const route=()=>Object.keys(C.countyModel.towns).find(t=>location.hash==='#/'+t);
// An address can't open a place before its day either.
const openRoute=()=>{const key=route();return key&&!U.shut('tab',key)?key:''};
let lastScreen;
function render(){
  if(U.quickGuest){
    U.ending=null;
    app.innerHTML=U.quick.frame();
    U.polish(app);
    if(U.ending)C.carried.show(U.ending);
    syncScene();
    return;
  }
  const screen=[U.tab,U.s.season,U.s.day,U.s.phase,U.tab==='league'?U.history:'',U.watch?.id,U.playing()].join('/');
  const scroll=screen===lastScreen?app.querySelector('main')?.scrollTop:0;
  if(screen!==lastScreen)C.locations.enter();
  if(C.county.station()!=null)U.station=C.county.station();
  const oldCounter=app.querySelector('#counter');
  const inside=screen===lastScreen&&oldCounter?.dataset.station===String(U.station)?(oldCounter.querySelector('.counterBody')?.scrollTop||0):0;
  lastScreen=screen;
  U.volatile=!!C.storage.volatile;
  U.expanded=U.s.expanded?.[0]===U.s.season*100+U.s.day;
  document.body.classList.toggle('calm',U.prefs.calm);
  const focus=document.activeElement?.dataset?.do;
  document.body.classList.toggle('atFarm',U.tab==='yard');
  document.body.classList.toggle('atLocation',C.locations.active()||U.tab==='grounds');
  const track=U.tab==='match'&&U.trackOnly;
  document.body.classList.toggle('trackOnly',track);
  U.ending=null;
  app.innerHTML=U.head()+'<main class="frame '+U.tab+'">'+(track?'':U[U.tab]())+'</main>';
  U.polish(app);
  if(scroll){const mainEl=app.querySelector('main');if(mainEl)mainEl.scrollTop=scroll;}
  C.county.mount();
  if(app.querySelector('.gatePanel'))U.paintGate();
  if(app.querySelector('.winFirst'))U.paintWin();
  if(app.querySelector('.racePlan'))U.paintPlan();
  if(U.ending)C.carried.show(U.ending);
  C.supper.mount();C.cabinet.mount();C.press.mount();C.roost.mount();C.lessons.mount();
  if(inside){const cb=app.querySelector('.counterBody');if(cb)cb.scrollTop=inside;}
  if(focus&&!popup.open){
    // When the button that was pressed has gone, Tab goes on from the new screen.
    const same=Array.from(app.querySelectorAll('[data-do]')).find(b=>b.dataset.do===focus&&!b.disabled),main=app.querySelector('main');
    if(!same)main.tabIndex=-1;
    (same||main).focus({preventScroll:true});
  }
  syncScene();
}
// The keyboard is on nothing in particular.
U.adrift=()=>!document.activeElement||document.activeElement===document.body||document.activeElement.matches('main');
function syncScene(){
  if(!U.s)return C.score.sync();
  // Held heats wait for the player at the gate without restarting the music.
  const live=U.playing()||U.cupPlaying?.()||(U.tab==='match'&&U.s.phase==='lineup'&&U.s.held>0);
  const place=live?'race':C.county.musicLocation()||U.tab;
  const night=place==='nest'&&U.s.phase==='fair'||place==='club'&&U.s.phase==='recap';
  C.score.select(place,night?'fair':place);
}
Object.assign(U,{dialog,toast,render,syncScene});
function go(key,push=true,m=null,leagueTab=null,station=null,trackOnly=false){
  C.county.request(key,station);U.trackOnly=trackOnly;
  if(key==='league')U.history=leagueTab;
  close();U.freeze();U.coaching=false;U.watch=null;U.tab=key;
  lastScreen=null;
  const hash='#/'+key;
  if(location.hash!==hash){
    try{history[push?'pushState':'replaceState'](null,'',hash)}catch{location.hash=hash}
  }
  if(m)U.play(m,push);else render();
  if(leagueTab)app.querySelector('.counterTabs [aria-current]')?.focus({preventScroll:true});
  window.scrollTo(0,0);
}
let pendingHash=false;
function handleHashChange(){
  if(U.busy){pendingHash=true;return}
  pendingHash=false;
  // A challenge link pasted into a game that is already open.
  const link=C.social.parseChallengeUrl(location.hash);
  if(link&&!U.quickGuest){
    try{history.replaceState(null,'',C.opening.active()?'#/title':'#/'+(route()||U.where()))}catch{}
    return guard(()=>challenge(link));
  }
  if(U.quickGuest)return toTitle();
  if(location.hash==='#/title'&&!C.opening.active()&&U.s)return toTitle();
  if(C.opening.active()){
    if(route()||location.hash==='#/play')guard(()=>enterCareer(true));
    return;
  }
  if(U.s)go(openRoute()||U.where(),false);
}
function flushHash(){
  if(pendingHash&&!U.busy){pendingHash=false;handleHashChange()}
}
window.onhashchange=handleHashChange;
let leaseToken=0,releaseLease,heldSlot,repairSlots=new Set(),importDraft,recoveryDraft;
// A missing current record can still have surviving snapshots. Never seed
// a new farm on top of them just because the player opened the game.
async function readCareer(slot){
  const state=await C.storage.read(slot);
  if(!state&&(await C.storage.backups(slot)).length)throw Error('Only backup copies remain for slot '+slot+'.');
  return state;
}
async function listCareers(){
  repairSlots.clear();
  profiles=await Promise.all([1,2,3].map(n=>readCareer(n).catch(()=>{repairSlots.add(n);return null})));
}
function claim(slot){
  if(!navigator.locks?.request||heldSlot===slot)return;
  releaseLease?.();heldSlot=undefined;
  const token=++leaseToken;
  navigator.locks.request('ctl:playing:'+slot,{ifAvailable:true},lock=>{
    if(token!==leaseToken)return;
    if(!lock){U.readonly=U.stale=true;render();return}
    heldSlot=slot;
    const wasReadonly=U.readonly;
    U.readonly=false;
    if(wasReadonly){U.stale=false;render()}
    return new Promise(done=>{releaseLease=done});
  }).catch(()=>{}); // Revision checks still apply if Web Locks are unavailable.
}
function releaseCareer(){
  leaseToken++;releaseLease?.();releaseLease=heldSlot=undefined;
}
window.addEventListener('pagehide',releaseCareer);
window.addEventListener('pageshow',e=>{if(e.persisted&&U.s&&!U.quickGuest)claim(U.slot)});
function migrated(s){
  s.rulesVersion??=1;s.contentVersion=2;
  s.watchlist??=[];s.savedNews??=[];s.milestones??={};
  C.awardRosettes(s);C.restoreSeries(s);
  s.news.forEach((n,i)=>{n.id??=['past',n.season,n.day,i].join('/')});
  return s;
}
// Every farm has its own first day, so what you read is kept per farm.
const readKey=n=>U.slot+'/'+U.s.seed+'/'+n.id;
function welcome(last){
  if(!last||Math.max(0,Date.now()-last)<14400000)return;
  const marker='ctl:welcome:'+U.slot;
  try{if(localStorage.getItem(marker)===String(last))return;localStorage.setItem(marker,String(last))}catch{}
  const s=U.s,c=C.courses[U.fixture().course],tip=s.phase==='yard'?'Look for '+C.skills[c.heats[0]]+' against '+U.rival().farm+' in the '+c.name+'.':U.phaseText()+'.';
  const stories=s.news.filter(n=>!(U.prefs.read||[]).includes(readKey(n))).slice(0,3);
  const previous=s.matches.slice().reverse().find(m=>m.a===0||m.b===0);
  dialog('Welcome back', '<p>Season '+s.season+' · Day '+s.day+'. No fixtures advanced while you were away.</p><p class="notice">'+esc(tip)+'</p>'+
    (stories.length?stories.map(U.story).join(''):previous?btn('watch:'+previous.id,'Last match · '+U.oname(previous.winner)+' won','outline'):'')+
    '<div class="foot">'+btn('continue',U.phaseText(),'gold wide')+'</div>');
  U.prefs.read=[...stories.map(readKey),...(U.prefs.read||[])].slice(0,96);savePrefs();
}
// The browser version exports a farm to Downloads. Listing those here means a
// controller never has to work a file window.
let brought=[];
async function bring(){
  brought=(await desk.farms()).map(f=>{
    try{const s=JSON.parse(f.text);C.storage.validate(s);C.checkImport(s);return s}catch{return null}
  }).filter(Boolean);
  dialog('Bring over a farm',(brought.length?'<p>Found in your Downloads folder.</p>'+brought.map((s,i)=>
    '<div class="row item"><div><b>'+esc(s.owners[0].farm)+'</b><small>'+description(s)+'</small></div>'+btn('bring:'+i,'Bring over','gold')+'</div>').join(''):
    '<p>In the browser game, open Settings &amp; saves and choose Export. The farm then shows up here from your Downloads folder.</p>')+
    btn('importFile',icon('upload')+'Choose a file','outline wide'));
}
async function chooseImport(s){
  importDraft=migrated(s);
  const slots=await Promise.all([1,2,3].map(i=>C.storage.inspect(i).catch(()=>null)));
  profiles=slots.map(info=>info?.state);
  dialog('Import a career','<p>'+esc(s.owners[0].farm)+' · '+description(s)+'</p><p>Choose where to save this copy.</p>'+
    slots.map((info,i)=>{
      const locked=!info||info.status==='future',repair=info&&(info.status==='damaged'||info.status==='empty'&&info.backups.length);
      const label=locked?info?'Newer version':'Unavailable':repair?'Needs recovery':info.state?esc(info.state.owners[0].farm):'Empty';
      return '<div class="row item"><b>Slot '+(i+1)+' · '+label+'</b>'+btn((repair?'repairImport:':'importSlot:')+(i+1),repair?'Recover':info?.state?'Replace':'Import','outline',locked)+'</div>';
    }).join(''));
}
async function recovery(slot,error){
  const info=await C.storage.inspect(slot).catch(()=>null);
  const states=info?.backups||[],locked=!info||info.status==='future'||error.code==='UNSUPPORTED_VERSION';
  recoveryDraft={slot,states};
  let msg='<p>'+esc(error.message)+'</p>';
  if(locked)msg+='<p>Slot '+slot+' is protected. You can continue in another slot.</p>';
  else if(info.state)msg+=btn('safeSlot:'+slot,'Reload slot '+slot,'gold wide');
  else if(states.length){
    msg+='<p>Choose a verified backup for slot '+slot+'. Both backup slots stay intact.</p>';
    msg+=states.map((st,i)=>btn('repairBackup:'+i,esc(st.owners[0].farm)+' · '+description(st),i?'outline wide item':'gold wide item')).join('');
  }else{
    msg+='<p>No healthy backups found for slot '+slot+'. Import an exported career or start fresh.</p>'+
      btn('repairFresh:'+slot,'Start fresh in slot '+slot,'outline wide item');
  }
  for(const k of [1,2,3])if(k!==slot){
    const alt=await readCareer(k).catch(()=>false);
    if(alt!==false)msg+=btn('safeSlot:'+k,'Slot '+k+' · '+(alt?esc(alt.owners[0].farm):'New career'),'outline wide item');
  }
  dialog('Career recovery',msg+btn('import','Import a career','outline wide item'));
}
function repair(slot,state){
  confirmAction('Recover slot '+slot+'?',state.owners[0].farm+' · '+description(state)+'. This replaces the damaged save. Verified backups will be preserved.','Recover slot '+slot,async()=>{
    try{restore(await C.storage.recover(slot,state),slot)}
    catch(error){await recovery(slot,error)}
  });
}
function restore(s,slot,initial=false){
  C.opening.close();
  U.resetWin?.();
  const keepReadonly=Boolean(U.readonly&&U.slot===slot&&heldSlot!==slot&&navigator.locks?.request);
  U.s=migrated(s);U.slot=slot;U.readonly=keepReadonly;claim(slot);U.stale=keepReadonly;savePrefs();resetPlan();go(initial&&openRoute()||U.where(),false);honours();
}
async function write(slot,s,rev){
  if(U.quickGuest)throw Error('Return to your career to save a farm.');
  if(slot===U.slot&&U.readonly)throw Error('This tab is read-only. Close the other tab and reload this slot.');
  const doWrite=async()=>{
    s.savedAt=Date.now();s.slotId=slot;
    if(!U.asked&&navigator.storage?.persist){U.asked=true;navigator.storage.persist().catch(()=>{})}
    try{return await C.storage.write(slot,s,rev)}catch(e){
      if(U.s&&!/revision conflict/i.test(e.message)){
        dialog('Could not save','<p>Progress is paused. The last confirmed save is intact. '+(desk?'Check that the disk has free space':'Free up browser storage')+' and retry, or export the current save.</p>'+btn('close','Return to decision','outline')+' '+btn('export','Export','gold'));
      }
      throw e;
    }
  };
  if(slot!==U.slot&&heldSlot!==slot&&navigator.locks?.request){
    let locked=false,denied=false;
    try{
      return await navigator.locks.request('ctl:playing:'+slot,{ifAvailable:true},lock=>{
        if(!lock){denied=true;throw Error('Slot '+slot+' is open in another tab. Close that tab before replacing it.');}
        locked=true;
        return doWrite();
      });
    }catch(e){
      if(denied||locked)throw e;
    }
  }
  return doWrite();
}
async function commit(type,fields={}){
  const from=U.s.held||0;
  const live=type==='compete'&&(U.coaching||from>0);
  const next=C.transact(structuredClone(U.s),{type,...fields});
  await write(U.slot,next,U.s.revision);
  const prev=U.s;
  const phase=U.s.phase;U.s=next;honours();
  if(type==='project'){
    C.soundscape?.stinger?.('milestone-chime');
  }else if(type==='season'){
    if(next.owners[0].div<prev.owners[0].div)C.soundscape?.stinger?.('promotion-chime');
  }else if(type==='compete'&&next.owners[0].golden&&!prev.owners[0].golden){
    C.soundscape?.stinger?.('golden-egg');
  }
  if(type==='hold')return U.play(C.liveRace(next),false,from,true);
  if(type==='hatch'&&(next.seasonReport.title||next.season%5===0||JSON.stringify(next).length>6000000))toast('Back up your career from Settings → Export.');
  if(type==='wormCall'&&next.board.worms.orders.length<C.worms.rounds)return;
  if(type==='flightRun'||(type==='flightCue'&&next.board.flight.attempts.length<C.flight.rounds))return;
  if(type==='obstacleCall'&&next.board.obstacles.orders.length<C.obstacles.rounds)return;
  if(type==='relayRaceCall'&&next.board.relayRace.calls.length<C.relayRace.rounds)return;
  if(type==='tugCall'&&!C.tug.result(next))return;
  if(phase!==next.phase){
    const target=U.pairBreed;
    resetPlan();
    if(type==='settle'&&next.sales.some(l=>l.winner===0))U.pairBreed=target;
    if(type==='next'&&next.phase==='yard'&&me().roster.includes(fields.pick))U.plan.bird=fields.pick;
    if(live)return U.play(C.recordFor(next,next.last),false,from);
    go(U.where(),false,type==='compete'?next.matches.find(m=>m.id===next.last):null);
    if(type==='settle'){
      // The auction tent has its own sound, so a win is not given away early.
      if(!C.ceremony?.hammer?.(next.sales,0)&&next.sales.some(l=>l.winner===0))C.soundscape?.stinger?.('gavel-sold');
    }else if(type==='hatch'){
      const rep=next.seasonReport;
      // The season's result waits until the chick is met, however that closes.
      let told=false;
      const podium=()=>{
        if(told||U.s!==next)return;
        told=true;C.ceremony?.podium?.(next,rep);
      };
      if(rep?.chick&&next.birds[rep.chick]){
        const chick=next.birds[rep.chick];
        C.ceremony?.hatch?.(chick,{
          discovery:!!(chick.breed&&next.discoveries?.[chick.breed]?.bird===chick.id),
          legendary:chick.breed>=14,
          heritage:!!rep.harvest?.heritage,
          marketStar:!!rep.star,
          next:podium
        });
        afterDialog(podium);
      }else podium(); // No egg, so the season's best bird closes it.
    }
  }else{
    if(type==='circuit')return; // The race film mounts immediately after the save.
    if(['rehome','move','recruit','trade'].includes(type))resetPlan();
    render();
  }
}
// The buzzer runs outside the usual click guard. Keep the entry open until
// the same revision-checked save used by the rest of the farm succeeds.
U.finishMedal=async g=>{
  if(U.busy||U.readonly||U.stale||U.quickGuest||g.origin!==U.s)throw Error('The farm is unavailable. Reopen your saved entry.');
  U.busy=true;
  try{
    await commit('medalFinish',{key:g.key,round:g.roundIndex,season:U.s.season,tape:g.tape});
  }catch(err){
    if(/revision conflict/i.test(err.message)){U.stale=true;render()}
    throw err;
  }finally{U.busy=false;flushHash()}
};
async function medalStart(act,key,ids){
  if(U.readonly||U.stale||U.quickGuest||U.s.phase!=='yard')throw Error('Enter before lineup lock.');
  if(!U.s.board?.[key])await commit('medalEnter',{key,ids:ids.split(',').map(Number),season:U.s.season});
  U.olympics.scorecard(key);
  U.carnival.official(key,act==='medalDuo'?[false,false]:[act==='medalWatch']);
}
function help(){
  dialog('How to play',`<p>Manage a flock against 63 farms run by the computer. Take a homebred chicken from Backyard to the Crown final and win the Golden Egg. The league only moves when you do.</p>
  ${U.s&&!U.quickGuest?btn('lessonStart',icon('flag')+'Learn by racing · First lessons','gold wide item'):''}
  ${btn('journey',icon('trophy')+'Road to the Golden Egg','green wide item')}
  ${U.isOpen('grounds')?btn('circuit',icon('flag')+'Legends Circuit · Practice your calls','gold wide item'):''}
  <div class="guide"><h3>Explore the county</h3><p class="byPad">${C.pad?.glyph('view')} opens the whole island. Look around with ${C.pad?.glyph('rs')} and zoom with ${C.pad?.glyph('lt')} ${C.pad?.glyph('rt')}. ${C.pad?.glyph('b')} returns to the last place. Open a building to use it or choose the racetrack to plan a race.</p><p class="byHand">Drag the landscape or use the arrow keys to pan. Pinch, scroll or use + and − to zoom. Use Map or M to see the island and choose a destination. Home returns to the last place. You can also travel using the miniature map. Open a building to use it or tap the racetrack to plan a race.</p>
  <h3>Pick for the course</h3><p>Choose a chicken in the pasture to select it. Choose it again to inspect it. Scatter grain on the grass to call the flock over for free. The barn opens the Nest and the windmill opens the Market. In the village, choose a building or its sign to visit a counter. In League Square, open the clock tower for standings or the scoreboard for fixtures. The scoreboard counts wins and losses from the seven regular matches. Choose a visiting bird to inspect it. Close the counter with × to explore. Choose a bird whose skills match today’s three heats. Win two heats to win the fixture. Choose a name to see how its quirk handles mud or dry ground. To train one reserve for ${C.drillCost(me())} coins, open it from the i on its card and choose Train.</p>
  <h3>Time your whistle</h3><p>Normally, coasting costs 2 Pep and whistling costs 3 to boost one heat by 6 skill points. A miss costs 4 Pep. Bold and Patient birds can save 1 Pep. Below 2 Pep, skills lose a point unless the chicken is a Phoenix or Eclipse Phoenix. Rest normally restores 2 Pep, and Tide restores an extra +1 Pep on rest.</p>
  <h3>Coach live</h3><p>Counter gives +9 when both whistle together and +3 otherwise. If the rival has already whistled, use another call.</p><p>After locking your lineup, choose Coach live if your entrant has at least 3 Pep. Hold to run one heat and decide again, or whistle for +6 skill now and let the race finish. A rival’s call stays hidden until the heat runs. Choose More calls for Sprint, Pace, Focus, Counter or a special ability. The race waits for you at each gate. A held heat is saved and cannot be changed.</p>
  <h3>Read the scorecard</h3><p>Each heat shows your odds when coasting and how your call changed them. The diamond marks your roll. You win when it lands at or below your odds. Choose Compare calls to try another plan against the same rival call and rolls. Check the change in overall race odds and Pep spent before Care. The saved result stays the same.</p>
  <h3>Earn an All-Rounder rosette</h3><p>Win a Dash, Forage and Flair heat with the same bird in one season. Even a lost fixture can earn a new mark. The chicken’s own page shows which heats it still needs. Yard ratings include ground and fatigue. The scorecard suggests a starter by comparing all three of tomorrow’s heats and momentum. You can change the pick before locking in.</p>
  <h3>Risk a streak</h3><p>Consecutive wins by the same bird build a purse. Bank it before a match or carry it for a small odds boost. A loss wipes it out. Five wins or the end of day eight banks it automatically.</p>
  <div class="row item">${[2,3,4,5].map(n=>'<b>'+n+'W '+coin(C.pots[n])+'</b>').join('')}</div>
  <h3>Chicken Olympics</h3><p>Open Olympics from the menu or visit the Olympic Grounds. Pick an event and your birds. Play or Watch for medals, coins, prestige and XP. Choose your score to switch. Each bird can earn a permanent +1 per skill at 6 XP. Enter once per event per season for 1 Pep per bird before day 8’s lineup lock. See the Pavilion for results.</p>
  <p>Coach for medals and prestige. In Worm Wars, bank worms to protect them from thieves. In Flight School, set the run-up and launch angle, then read the wind and call a flap. Your best of three jumps counts.</p>
  <p>In Obstacle Course, pick a tactic at each checkpoint. Recover stamina on an easier section or spend it on a fast route. Each stumble adds two seconds. The lowest total time over five stages wins.</p>
  <p>In Relay Race, two birds alternate over four legs. Put Flair on the bends and Dash on the straights. Choose the opening pace, then coach each baton pass. Use your whistle once to steady a risky handoff.</p>
  <p>In Tug of War, put Dash at the front and Forage at the anchor. Read the other pair’s likely moves and call a brace, steady pull or big heave. Move the ribbon three marks left or lead after five pulls. A tied match goes to one deciding pull.</p>
  <h3>Farm book</h3><p>Open Farm book from the menu to equip racing builds, see breeding recipes and improve your farm. A chicken develops a personality after repeating a race tactic or training. A rematch costs 1 Pep once per season. Win it for a pennant and 3 prestige.</p>
  <h3>Farm desk</h3><p>Open Farm desk from the menu to assign a shift, sign a season contract or enter the Harvest Cup before lock. Hatchery recruits rotate daily. Put extra birds in pasture and bring breeders back for the fair. Complete the season goals under Today to choose a chick’s sex.</p>
  <h3>Market Stars &amp; Heritage</h3><p>From season 3, sort the auction by Egg mates to find a compatible mate and save a recipe when you win. Win a league race with that recruit and breed it with an active partner by the end of the following season. Your first qualifying egg costs 20 less and earns 5 prestige. One award per purchase and one per egg.</p><p>A Heritage hatch at the breeding lab uses a retired parent once and costs 70 extra. Afterward, only active parents can breed for the next two fairs.</p>
  <h3>Build a dynasty</h3><p>Auctions follow days 2, 5 and 8. Budget for feed and keep one perch and ${C.eggCost(me())} coins free to hatch an egg at the fair. The top two in each division move up and the bottom two move down where possible. Day eight pits equal ranks against each other for bragging rights and a tier cup for the division winners.</p>
  </div>${btn('close','Got it','gold wide')}`);
}
function wallet(){
  const o=me(),bill=C.bill(o.roster.length,o);
  const line=(name,value,tone='')=>'<div><span>'+name+'</span><b class="'+tone+'">'+value+'</b></div>';
  dialog('Farm ledger',`<div class="purse"><div><small>Wallet</small><b>${coin(o.coins)}</b></div><div><small>Spendable</small><b>${coin(C.spendable(o))}</b></div></div>
    <div class="ledgerLines">${line('Held for two days of feed',o.coins-C.spendable(o))}${line('Today’s feed','−'+bill,'rust')}${line('Race win / loss','+54 / +30','positive')}${line('Fair night dues','20% above 500')}</div>
    <p>Daily upkeep is 30 for two racers, 4 per extra racer and 1 per group of three in pasture. A feed mill saves 2.</p>${U.isOpen('club')?btn('desk:5','Season investments','green wide'):''}
    <div class="cashList">${U.s.ledger.map(t=>'<div class="row item"><span>'+esc(t.reason)+'<small>Season '+t.season+' · Day '+t.day+' · Balance '+t.balance+'</small></span><b class="'+(t.delta>0?'positive':'rust')+'">'+(t.delta>0?'+':'')+t.delta+'</b></div>').join('')||'<p class="notice">Starting grant · '+o.coins+' coins</p>'}</div>`);
}
function rename(id){
  if(id&&!U.s.birds[id])return;
  const o=me(),name=id?U.s.birds[id].name:o.farm;
  const crests=[[0,'Founders',0],[14,'Meadow',25],[25,'County',75],[52,'Crown',150]];
  if(C.circuit.complete(U.s))crests.push([64,'Moonwing · 42 feathers',0]);
  dialog(id?'Rename chicken':'Edit farm',`<form id="rename" data-id="${id}"><label class="field">${id?'Chicken':'Farm'} name<input id="name" required maxlength="26" value="${esc(name)}"></label>
    ${id?'':'<div class="crestpick">'+crests.map(([k,n,v])=>'<label><input type="radio" name="crest" value="'+k+'" '+((o.crest||0)===k?'checked ':'')+(o.prestige<v?'disabled':'')+'>'+C.crest(k)+'<small>'+(o.prestige<v?v+' prestige':n)+'</small></label>').join('')+'</div>'+(C.modes?.scarfPicker?.(o)||'')}
    <button class="gold primary wide">Save name</button></form>`);
  $('name').select();
}
const moments={yard:'before the race',lineup:'planning the race',results:'after the race',sell:'market',bid:'auction',receipt:'after the auction',fair:'fair night',recap:'season over'};
const description=s=>'Season '+s.season+', day '+s.day+(moments[s.phase]?' · '+moments[s.phase]:'');
function toTitle(){
  const state=U.quickGuest?U.quickGuest.career:U.s;
  U.quickGuest=null;
  document.body.classList.remove('quickGuest');
  C.soundscape?.stop?.();
  close();U.freeze();C.county.suspend();releaseCareer();
  app.replaceChildren();U.s=null;U.watch=null;U.readonly=U.stale=false;C.lessons.mount();
  if(location.hash!=='#/title'){
    try{history.replaceState(null,'','#/title')}catch{location.hash='#/title'}
  }
  C.opening.show(state,false);

}
function soundLevel(k,name){
  return '<label class="row item soundLevel">'+name+'<input type="range" value="'+U.prefs[k]+'" data-volume="'+k+'"><output>'+U.prefs[k]+'%</output></label>';
}
function mixControls(){
  return '<div class="mixControls"><small>Theme · '+esc(C.score.describe().title)+'</small>'+
    soundLevel('musicVolume','Music')+soundLevel('ambienceVolume','Ambience')+soundLevel('introVolume','Opening')+'</div>';
}
function frontSettings(){
  const toggle=(k,name)=>btn('frontPref:'+k,name+' · '+(U.prefs[k]?'On':'Off'),'outline wide item');
  dialog('Settings','<div class="row compact mixSwitches">'+toggle('mute','Mute')+toggle('music','Music')+toggle('ambience','Ambience')+'</div>'+
    mixControls()+'<div class="frontOptions">'+toggle('big','Larger text')+toggle('calm','Reduced motion')+toggle('fastGfx','Fast graphics')+toggle('instant','Instant results')+
    btn('fullscreen',icon('maximize')+'Fullscreen','outline wide item')+(desk?btn('watchIntro','Play intro','outline wide item'):'')+'</div>'+
    '<p>Reduced motion skips the opening film and keeps the title still. You can play the film from the title screen.</p>');
}
async function careers(){
  await listCareers();
  dialog('Careers',profiles.map((s,i)=>repairSlots.has(i+1)?btn('safeSlot:'+(i+1),'Recover slot '+(i+1),'outline wide item'):
    '<div class="row item"><div><b>'+(i+1)+' · '+(s?esc(s.owners[0].farm):'Empty')+'</b>'+
    (s?'<small>Season '+s.season+' · Day '+s.day+' · '+esc(C.division(s.owners[0].div))+'</small>':'')+'</div>'+
    (s?btn('load:'+(i+1),'Continue','green'):btn('new:'+(i+1),'New farm','gold'))+'</div>').join('')+
    '<p>'+(savedWhere()||'Careers are saved in this browser.')+'</p>'+btn('import',icon('upload')+'Import a career','outline wide'));
}
async function settings(){
  await listCareers();
  backups=await C.storage.backups(U.slot);
  const pref=(key,t)=>btn('pref:'+key,'<span>'+t+'</span><i class="switch">'+(U.prefs[key]?'On':'Off')+'</i>','prefTile'+(U.prefs[key]?' lit':''));
  const slot=(s,i)=>'<div class="row item saveSlot'+(i+1===U.slot?' playing':s?'':' vacant')+'"><span class="crest">'+(s?C.crest(s.owners[0].crest||0):'<b>'+(i+1)+'</b>')+'</span><div><b>'+(i+1)+' · '+(s?esc(s.owners[0].farm):'Empty')+'</b>'+(s?'<small>'+description(s)+'</small>':'')+'</div>'+
    (i+1===U.slot?'<b class="positive">Playing</b>':s?btn('load:'+(i+1),'Play','outline'):'')+btn('new:'+(i+1),s?'Reset':'New','outline')+'</div>';
  dialog('Settings & saves',`<div class="prefGrid">${pref('big','Larger text')}${pref('calm','Reduced motion')}${pref('mute','Mute')}${pref('music','Music')}${pref('ambience','Ambience')}${pref('fastGfx','Fast graphics')}${pref('instant','Instant results')}${btn('coachNotes','<span>Season 1 coach</span><i class="switch">'+(U.prefs.guideOff?'Off':'On')+'</i>','prefTile'+(U.prefs.guideOff?'':' lit'))}${btn('speed','<span>Race speed</span><i class="switch dial">'+U.prefs.speed+'×</i>','prefTile')}</div>
    <details><summary>Sound levels</summary>${mixControls()}${[['volume','Interface'],['birds','Chickens'],['crowd','Crowd']].map(([k,name])=>soundLevel(k,name)).join('')}</details>
    <h3>Careers</h3><p>${savedWhere()||'Saved in this browser. Export a copy before you clear browser data or change devices.'}</p>
    ${profiles.map((s,i)=>repairSlots.has(i+1)?btn('safeSlot:'+(i+1),'Recover slot '+(i+1),'outline wide item'):slot(s,i)).join('')}
    <div class="actionGrid">${btn('export',icon('download')+'Export','outline')}${btn('import',icon('upload')+'Import','outline')}${btn('fullscreen','Fullscreen','outline')}</div>
    <details><summary>More</summary><p>League seed: ${esc(U.s.seed)}</p><div class="actionGrid">${desk?'':btn('cacheAudio','Save the farm for offline play', 'outline', !navigator.serviceWorker?.controller, navigator.serviceWorker?.controller?'Download every hour of the farm and all sounds':'Offline play requires an installed web host')}${C.hotkeys?.legendHtml?btn('hotkeys','Controls','outline'):''}${C.social?.challengeUrl?btn('copyChallenge','Copy challenge link','outline'):''}</div></details>
    <details><summary>Restore slot ${U.slot} · ${U.many(backups.length,'snapshot')}</summary>${backups.map((s,i)=>'<div class="row item">'+description(s)+btn('restore:'+i,'Restore','outline')+'</div>').join('')}</details>
    <div class="actionGrid">${btn('help',icon('circle-help')+'Game guide','outline')}${btn('toTitle',icon('warehouse')+'Title screen','outline')}</div>`);
}
function newFarm(id,prefill=null){
  editingSlot=id;
  const seedVal=prefill?.seed||freshSeed();
  const modeVal=prefill?.mode||'standard';
  const modesHtml=C.modes?.starts?`<fieldset class="ctl-scarf-picker" aria-label="Career mode"><legend>Career start</legend>${C.modes.starts.map(m=>`<label class="row item" style="cursor:pointer;justify-content:flex-start;gap:10px"><input type="radio" name="mode" value="${esc(m.id)}" ${m.id===modeVal?'checked':''}><span><b>${esc(m.label)}</b><small>${esc(m.tier)} · ${m.coins}¢ · ${esc(m.summary)}</small></span></label>`).join('')}</fieldset>`:'';
  dialog('Start a career',`<form id="new"><label class="field">Farm name<input required id="name" value="Clover Farm" maxlength="26"></label><label class="field">League seed<input id="seed" required maxlength="40" value="${esc(seedVal)}"></label>${modesHtml}
  ${prefill?'<p class="notice">The challenge link filled in the seed and the start.</p>':''}
  <p>Same seeds give the same initial schedule and rolls.</p>${profiles[id-1]?'<p class="notice">Starting over replaces '+esc(profiles[id-1].owners[0].farm)+' in slot '+id+'.</p>':''}<button class="gold wide primary">${profiles[id-1]?'Replace slot '+id:'Start in slot '+id}</button></form>`);
}
async function copyText(text,label){
  try{
    if(navigator.clipboard?.writeText){
      await navigator.clipboard.writeText(text);
      toast(label+' copied!');
      return;
    }
  }catch{}
  dialog(label,`<p>Copy this code:</p><textarea readonly rows="4" class="cup-code-area" style="width:100%">${esc(text)}</textarea><div class="row foot">${btn('close','Done','gold wide')}</div>`);
}
function replace(s){
  confirmAction('Restore this save?',s.owners[0].farm+' · '+description(s)+'. This will replace the current career in slot '+U.slot+'.','Replace slot '+U.slot,async()=>restore(await write(U.slot,s,U.s.revision),U.slot));
}
function download(){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(U.s)],{type:'application/json'}));
  a.download='chicken-league-'+U.slot+'-s'+U.s.season+'-d'+U.s.day+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
async function fullscreen(){
  if(desk)return desk.fullscreen();
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
  else toast('Fullscreen is unavailable in this browser.');
}
function toggle(arr,id){return arr.includes(id)?arr.filter(v=>v!==id):arr.concat(id)}
async function action(el){
  const [act,key,other]=el.dataset.do.split(':'),id=+key,s=U.s,p=U.plan,o=s?me():null;
  if(act==='league'&&key==='paper'){U.prefs.read=[...new Set([...s.news.map(readKey),...(U.prefs.read||[])])].slice(0,96);savePrefs()}
  const fieldAction=['wormCall','flightRun','flightCue','obstacleCall','relayRaceCall','tugCall'].includes(act);
  const filmControl=['racePause','raceSlow','skip','olySlow','olyPause','wormSkip','flightSkip','obstacleSkip','relaySkip','tugSkip'].includes(act)||act==='speed'&&U.playing();
  const venue=act==='venue'&&key!=='pavilion'?key:U.tab==='grounds'&&el.closest('.olyEvent')?
    U.olympicEvents.find(e=>e.action===act)?.key:null;
  if(venue&&act!=='venue')C.score.venueCue(venue);
  else if(!venue&&U.tab==='grounds')C.score.silenceVenue();
  if(!venue&&!filmControl&&(!fieldAction||U.prefs.calm||U.prefs.instant)&&!['sound','frontSound','pauseFilm','skipFilm','watchIntro'].includes(act)){
    U.sfx((act==='choose'||act==='roam')?'peck':act==='bid'||act==='pass'?'thud':'click');
  }
  const early=s&&!C.opening.active()&&U.shut(act,key);
  if(early)return toast(early);
  if(act==='quick'){
    if(C.opening.active()){
      U.quickGuest={career:C.opening.current()};
      C.opening.close();
      U.s=C.create('Grandstand','Willowbank');U.tab='match';U.trackOnly=false;
      U.readonly=true;U.stale=false;resetPlan();
      document.body.classList.remove('atFarm','atLocation','trackOnly','overview','exploring');
      document.body.classList.add('quickGuest');
    }
    if(!U.quickGuest)return dialog('Quick play',U.quick.menu());
    close();U.freeze();U.watch=null;return render();
  }
  if(act==='carnival')return U.carnival.open(key,other);
  if(act==='homecoming')return U.homecoming.open();
  if(act==='playDuel')return U.duel.open();
  if(act==='hcReplay'||act==='duoReplay')return U.watch?U.play(U.watch,true):undefined;
  if(act.startsWith('hc')||act.startsWith('duo')){
    const m=await (act.startsWith('hc')?U.homecoming:U.duel).action(act,id);
    if(!m?.exhibition)return;
    if(!U.quickGuest)return go('match',false,m);
    close();U.play(m);window.scrollTo(0,0);return;
  }
  if(act==='alumni')return U.alumni.open();
  if(act.startsWith('alum'))return U.alumni.action(act,id);
  switch(act){
    case 'beginGame':return enterCareer(false);
    case 'toTitle':return toTitle();
    case 'careers':return careers();
    case 'frontSettings':return frontSettings();
    case 'frontSound':return C.opening.sound();
    case 'frontPref':
      U.prefs[key]=!U.prefs[key];savePrefs();sizeText();
      if(['mute','music','ambience'].includes(key))syncScene();
      C.opening.sync();return frontSettings();
    case 'watchIntro':close();return C.opening.play();
    case 'quit':return desk?.quit();
    case 'skipFilm':return C.opening.skip();
    case 'pauseFilm':return C.opening.togglePause();
    case 'reload':{
      const st=await C.storage.read(U.slot);
      if(!st)throw Error('Slot '+U.slot+' is empty.');
      return restore(st,U.slot);
    }
    case 'station':return C.locations.show(id);
    case 'zoom':return C.county.zoom(key==='in'?1.32:1/1.32);
    case 'visit':return go(key,true,null,null,+other);
    case 'raceGate':return go('match');
    case 'fly':return go(key,true,null,null,null,key==='match');
    case 'newPlace':
      U.prefs.seenPlace=U.slot+'/'+s.seed+'/'+key;savePrefs();
      return key==='club'?U.desk(0):go(key);
    case 'openAll':
      U.prefs.openAll=true;savePrefs();render();
      return dialog('Menu',U.menu());
    case 'eggFix':{
      const fix=C.pull.eggCheck(s,U.retire)?.fix;
      if(!fix)return render();
      await commit('move',{bird:fix.bird,...(fix.swap?{swap:fix.swap}:{})});
      return toast(C.pull.eggCheck(U.s,U.retire)?.text||'There is room for an egg now.');
    }
    case 'tab':return go(key);
    case 'continue':return U.quickGuest?toTitle():go(U.where());
    case 'sound':{
      U.prefs.mute=!U.prefs.mute;savePrefs();
      syncScene();
      const label=U.prefs.mute?'Enable sound':'Mute sound';
      const glyph=icon(U.prefs.mute?'volume-x':'volume-2',19);
      for(const b of document.querySelectorAll('button[data-do="sound"]')){
        if(b.querySelector('span'))b.innerHTML=glyph+'<span>'+(U.prefs.mute?'Sound off':'Sound on')+'</span>';
        else{b.innerHTML=glyph;b.title=label;b.setAttribute('aria-label',label)}
      }
      U.sfx('peck');return;
    }
    case 'close':return close();
    case 'settings':return settings();
    case 'pref':
      U.prefs[key]=!U.prefs[key];savePrefs();sizeText();
      if(['mute','music','ambience'].includes(key))syncScene();
      if(U.prefs.calm||U.prefs.instant)U.freeze();
      if(!U.playing())render();
      return settings();
    case 'coachNotes':U.prefs.guideOff=!U.prefs.guideOff;savePrefs();if(!U.playing())render();return settings();
    case 'fullscreen':return fullscreen();
    case 'new':return newFarm(id);
    case 'challengeSlot':return challenged?newFarm(id,challenged):null;
    case 'load':{
      const st=await C.storage.read(id);
      if(!st)throw Error('Slot '+id+' is empty.');
      return restore(st,id);
    }
    case 'export':return download();
    case 'import':if(desk)return bring();
    case 'importFile':return $('importer').click();
    case 'bring':return brought[id]?chooseImport(brought[id]):undefined;
    case 'safeSlot':{
      try{const state=await readCareer(id);return restore(state||await write(id,fresh(C.create(freshSeed())),0),id)}
      catch(err){return recovery(id,err)}
    }
    case 'repairBackup':return recoveryDraft?.states?.[id]?repair(recoveryDraft.slot,recoveryDraft.states[id]):undefined;
    case 'repairFresh':return repair(id,fresh(C.create(freshSeed())));
    case 'repairImport':return importDraft?repair(id,importDraft):undefined;
    case 'importSlot':{
      if(!importDraft)return;
      const existing=profiles[id-1],copy=importDraft;
      const apply=async()=>restore(await write(id,copy,existing?.revision||0),id);
      return existing?confirmAction('Replace slot '+id+'?',existing.owners[0].farm+' will be replaced by '+copy.owners[0].farm+'.','Replace',apply):apply();
    }
    case 'restore':return backups[id]?replace(backups[id]):undefined;
    case 'wallet':return wallet();
    case 'help':return help();
    case 'lessonStart':
      C.lessons.begin(s);go(U.where());
      return s.phase==='yard'?undefined:toast('The lessons start with your next race.');
    case 'lessonSkip':C.lessons.end();render();return toast('Find the lessons again under Menu, How to play.');
    case 'lessonDone':C.lessons.end();break;
    case 'news':return dialog('The Daily Cluck',U.newspaper());
    case 'book':return U.book(id,+other);
    case 'desk':return U.desk(id,+other);
    case 'relay':case 'vet':{
      const patientEl=$('patient');
      const bird=act==='vet'?Number(patientEl?.value):null,cost=C.prices[act];
      if(act==='vet'&&(!bird||!s.birds[bird]))return;
      if(p.drill&&C.spendable(o)<cost+C.drillCost(o))return toast('Keep funds for the planned drill or cancel it first.');
      const title=bird?'Treat '+s.birds[bird].name+'?':'Enter the Relay Shield?';
      const text=bird?'Restore 2 Pep now. One visit per season.':'Win with three different chickens and earn all three heat marks across the flock. League results from now on count.';
      return confirmAction(title,text+' Spend '+cost+' coins.','Confirm',async()=>{
        await commit(act,{bird});U.desk(5);
      });
    }
    case 'legacy':{
      const elderEl=$('elder');if(!elderEl)return;
      const bird=Number(elderEl.value);
      if(!Number.isInteger(bird)||(bird&&!s.birds[bird]))return;
      await commit('legacy',{bird});
      U.egg=0;U.dam=null;U.sire=null;
      if(bird&&U.s.birds[bird])U[U.s.birds[bird].sex==='H'?'dam':'sire']=bird;
      return go('nest',true,null,null,0);
    }
    case 'job':await commit('job',{job:id});return U.desk(0);
    case 'signOrder':if(!C.contracts[id])return;return confirmAction('Sign '+C.contracts[id][0]+'?', (id<3?'Finish three shifts and win three '+C.skills[(id+1)%3]+' heats. ':'Win five '+C.skills[id-3]+' heats. ')+'One contract per season. Progress starts now.','Sign',async()=>{
      await commit('contract',{index:id});U.desk(0);
    });
    case 'trade':if(!s.birds[id])return;return confirmAction('Sell '+s.birds[id].name+'?', 'The co-op will take this bird permanently for '+C.tradePrice(s,id)+' coins and bank its run.','Sell',()=>commit('trade',{bird:id}));
    case 'recruit':{
      const {b,price}=C.shopBird(s,id);
      return confirmAction('Recruit '+b.name+'?',price+' coins for '+U.a(C.breeds[b.breed||0][0])+' '+U.sex(b)+'. Replaces a loan if present. Choose your lineup again.','Recruit',async()=>{
        await commit('recruit',{index:id});toast(b.name+' joined your flock.');
      });
    }
    case 'move':{
      const leaving=s.birds[+other||id];
      const move=async()=>{await commit('move',{bird:id,swap:+other||null});U.desk(1,+other||id)};
      if(leaving.run||p.drill||U.retire.length)return confirmAction('Move chickens?','Moving to pasture banks the current streak. Review lineup, training and fair plans again.','Move',move);
      return move();
    }
    case 'genes':await commit('genes',{sex:key,focus:+other});return U.desk(3);
    case 'signals':return U.signals();
    case 'signal':close();return commit('compete',{tactic:s.held||0,signal:id});
    case 'cupResult':return U.cupResult(false,id);
    case 'cupRound':
      await commit('cup',{bird:id,tactic:+other});
      if(U.prefs.instant||U.prefs.calm)return U.cupResult();
      return go('match',false,U.s.board.rounds.at(-1));
    case 'effects':return U.effects(id,+other);
    case 'swatch':return el.closest('.plumePanel').pickPlume(id);
    case 'plume':
      await commit('plume',{bird:id,plume:+other});
      U.effects(U.s.birds[id].breed,id);
      return;
    case 'challenge':return U.showChallenge(id,+other);
    case 'duelResult':return U.duelResult();
    case 'runback':
      await commit('runback',{rival:id,bird:+other,tactic:Number(el.dataset.do.split(':')[3])});
      if(U.prefs.instant||U.prefs.calm)return U.duelResult();
      return go('match',false,U.s.runback);
    case 'build':
      await commit('build',{bird:id,build:+other});return U.book(0,id);
    case 'project':{
      if(!C.projects[id])return;
      const [name,price,,benefit]=C.projects[id];
      if(p.drill&&s.phase==='yard'&&C.spendable(o)<price+C.drillCost(o))return toast('Cancel the planned drill first or keep enough for training.');
      return confirmAction('Build '+name+'?',price+' coins. '+benefit,'Build',async()=>{
        await commit('project',{project:id});toast(name+' built on your farm.');
      });
    }
    case 'egg':
      if(!C.breeds[id])return;
      if(s.phase==='recap'){U.egg=id;break}
      await commit('eggPlan',{pair:[U.dam,U.sire],breed:id});
      U.egg=id;render();toast(C.breeds[id][0]+' egg selected for fair night.');return;
    case 'menu':return dialog('Menu',U.menu());
    case 'dates':return dialog('Fair calendar',U.dates());
    case 'journey':return C.journey.open();
    case 'scout':return C.scouting.open(key==null?U.rival().id:id);
    case 'circuit':return U.circuit.open(id);
    case 'lcStep':case 'lcSignal':case 'lcHeat':return U.circuit.edit(act,id);
    case 'lcRun':{
      if(!popup.open||!popup.querySelector('.lcPlan'))return;
      const cmd=U.circuit.command(),race=C.circuit.race(s,cmd);
      const prior=s.circuit?.[cmd.stage]||0;
      if(race.badges&~prior){
        await commit('circuit',cmd);
        race.unlocked=!prior;
        race.newFeathers=C.circuit.feathers(U.s.circuit)-C.circuit.feathers(s.circuit);
      }
      return go('match',false,race);
    }
    case 'lcRetry':return U.watch?U.circuit.open(U.watch.stage,U.watch):undefined;
    case 'lcReplay':return U.watch?U.play({...U.watch,newFeathers:0,unlocked:false},true):undefined;
    case 'daily':return U.openCup();
    case 'medalPlay':case 'medalWatch':case 'medalDuo':return medalStart(act,key,other);
    case 'olympics':return id?U.olympics.sport('worms',id):U.olympics.open();
    case 'olympicBoard':return U.olympics.board();
    case 'venue':
      if(U.tab!=='grounds'||document.body.classList.contains('exploring'))go('grounds');
      if(key==='pavilion')return U.olympics.board();
      C.score.venueCue(key);
      return U.olympics.sport(key);
    case 'olyPause':case 'olySlow':return U.olympics.control(act);
    case 'tug':return U.olympics.sport('tug');
    case 'tugPick':case 'tugSwap':case 'tugChoose':case 'tugLineup':case 'tugEnter':
    case 'tugPractice':case 'tugCall':case 'tugSkip':case 'tugReplay':
      return U.tugCoach.act(act,key,commit);
    case 'relayRace':return U.olympics.sport('relayRace');
    case 'relayPick':case 'relaySwap':case 'relayChoose':case 'relayLineup':case 'relayRaceEnter':
    case 'relayPractice':case 'relaySignal':case 'relayRaceCall':case 'relaySkip':case 'relayReplay':
      return U.relayCoach.act(act,key,commit);
    case 'obstacles':return U.olympics.sport('obstacles',id);
    case 'obstacleEnter':case 'obstaclePractice':case 'obstacleCall':case 'obstacleReplay':case 'obstacleSkip':case 'obstacleScout':
      return U.obstacleCoach.act(act,key,commit);
    case 'wormWars':return U.olympics.sport('worms');
    case 'flight':return U.olympics.sport('flight',id);
    case 'flightEnter':case 'flightPractice':case 'flightRun':case 'flightCue':
    case 'flightSkip':case 'flightReplay':case 'flightAngle':case 'flightPace':
      return U.flightCoach.act(act,key,commit);
    case 'wormEnter':case 'wormPractice':case 'wormCall':case 'wormSkip':case 'wormReplay':
      return U.wormCoach.act(act,key,commit);
    case 'cup':return U.cupAction(key,other);
    case 'more':return C.county.whole();
    case 'story':await commit('story',{id:key});if(popup.open)dialog('The Daily Cluck',U.newspaper());return;
    case 'watchlist':
    case 'sign':
      if(!s.birds[id])return;
      await commit(act,{id});
      if(popup.open){
        if(act==='watchlist'&&popup.querySelector('.alWrap')){
          U.alumni.action('alumPick',id);
          popup.querySelector('[data-do="watchlist:'+id+'"]')?.focus({preventScroll:true});
        }else if(U.s.birds[id]){
          dialog(U.s.birds[id].name,U.profile(U.s.birds[id]));
        }
      }
      return;
    case 'recapClose':close();return;
    case 'exportCard':return C.story?.exportCard?.(id);
    case 'pedigree':return s.birds[id]&&C.story?.pedigree?dialog('Family tree · '+s.birds[id].name,C.story.pedigree(id)):null;
    case 'trackBreed':{
      const now=C.guide?.tracked?.()===id?null:id;
      const saved=C.guide?.setTracked?.(now);
      const bName=saved&&C.breeds[saved]?.[0];
      toast(bName?'Pinned '+bName+' target':'Cleared pinned breed');
      if(popup.open&&popup.querySelector('.plumePanel')){
        const pinned=saved===id;
        const label=C.breeds[id]?.[0]||('Breed #'+id);
        el.classList.toggle('is-tracked',pinned);
        el.setAttribute('aria-pressed',String(pinned));
        el.setAttribute('aria-label',(pinned?'Unpin ':'Pin ')+label+' target');
        el.textContent=pinned?'★ Pinned':'☆ Pin';
        render();return;
      }
      if(popup.open&&popup.querySelector('.farmBook'))return U.book(1);
      render();return;
    }
    case 'guideDismiss':
    case 'dismissGuide':
      C.guide?.dismissGuide?.();render();return;
    case 'milestoneDismiss':
    case 'dismissMilestone':
      C.guide?.dismissMilestone?.(key);render();return;
    case 'cheerBird':
      close();if(U.tab!=='yard')go('yard');
      C.yardScene?.cheer?.(id);return;
    case 'grain':
      if(U.prefs.calm)return;
      close();if(U.tab!=='yard')go('yard');
      return C.yardScene.treat();
    case 'copyBirdCode':{
      const b=s.birds[id];if(!b||!C.social?.exportBird)return;
      return copyText(C.social.exportBird(b,s.owners[b.owner]?.farm),'Champion code');
    }
    case 'copyReplayCode':{
      const m=C.recordFor(s,key);if(!m||!C.social?.exportReplay)return;
      return copyText(C.social.exportReplay(m,s),'Replay code');
    }
    case 'copyChallenge':
      if(!C.social?.challengeUrl)return;
      {
        const link=C.social.challengeUrl(s.seed,s.mode||'standard');
        if(C.social.parseChallengeUrl(link)?.seed!==s.seed)return toast('This seed contains special characters. Share the exact seed from Settings instead.');
        return copyText(location.protocol.startsWith('http')?new URL(link,location.href).href:link,'Challenge link');
      }
    case 'cacheAudio':
      if(!navigator.serviceWorker?.controller)return toast('Offline play requires a hosted HTTPS or localhost server.');
      navigator.serviceWorker.controller.postMessage({type:'CACHE_AUDIO'});
      // The farm at every hour as well. The worker keeps each picture it fetches.
      for(const hour of Object.keys(C.daylight.hours))if(hour!=='noon')for(const k of ['county','landmarks','isles'])fetch(C.daylight.sheet(k,hour)).catch(()=>{});
      toast('Saving the farm and its sounds for offline play…');return;
    case 'hotkeys':
      return C.hotkeys?.toggleLegend?C.hotkeys.toggleLegend():C.hotkeys?.legendHtml?dialog('Keyboard shortcuts',C.hotkeys.legendHtml()):null;
    case 'spar':{
      if(!C.social?.sparDialog)return;
      C.social.sparDialog(o.roster[0]);
      const panel=popup.querySelector('.social-spar');
      if(panel&&!panel.querySelector('[data-do="sparRun"]')){
        const actRow=document.createElement('div');
        actRow.className='row foot';
        actRow.innerHTML=btn('sparRun','Run spar','gold wide');
        panel.insertBefore(actRow,panel.querySelector('#social-spar-output'));
      }
      return;
    }
    case 'sparRun':{
      const birdId=Number($('social-bird')?.value||o.roster[0]);
      const code=String($('social-guest-code')?.value||'').trim();
      const course=Number($('social-course')?.value||0);
      const tactic=Number($('social-tactic')?.value??-1);
      const seed=String($('social-seed')?.value||'').trim();
      const out=C.social?.runSpar?.(birdId,code,course,tactic,seed);
      if(out&&out.error)return toast(out.error);
      return;
    }
    case 'watchSpar':
      if(!C.social?.lastSpar)return toast('Run an exhibition spar first.');
      close();return go('match',false,C.social.lastSpar);
    case 'replayCode':
      return C.social?.replayDialog?.();
    case 'loadReplayCode':{
      const code=String($('social-replay-code')?.value||'').trim();
      const out=C.social?.runReplayCode?.(code);
      if(out&&out.error)return toast(out.error);
      return;
    }
    case 'watchReplayCode':
      if(!C.social?.lastReplay)return toast('Paste and load a CLR1 replay code first.');
      close();return go('match',false,C.social.lastReplay);
    case 'exportChronicle':
      return C.chronicle?.download?.(s);
    case 'simBreed':
      U.simBreed=id||null;
      U.simDrills=null;
      close();go('nest',true,null,null,0);
      requestAnimationFrame(()=>{
        const sim=app.querySelector('.ctl-breed-sim');
        const target=sim?.closest('details')||sim;
        target?.scrollIntoView?.({behavior:U.prefs.calm?'auto':'smooth',block:'nearest'});
      });
      return;
    case 'podium':
      return C.ceremony?.podium?.(s,s.seasonReport||{season:s.season,div:o.div,to:o.div,golden:o.golden});
    case 'simDrill':{
      const side=key==='roo'?'roo':'hen',sk=Number(other);
      if(![0,1,2].includes(sk))return;
      const d=U.simDrills||(U.simDrills={hen:[0,0,0],roo:[0,0,0]});
      const baseBird=s.birds[side==='roo'?U.sire:U.dam];
      const baseDrill=baseBird?.drill||[0,0,0];
      const baseSum=baseDrill.reduce((a,v)=>a+v,0);
      let rem=Math.max(0,3-baseSum);
      for(let i=0;i<3;i++){
        const cap=Math.min(Math.max(0,2-(baseDrill[i]||0)),rem);
        d[side][i]=Math.max(0,Math.min(d[side][i]|0,cap));
        rem-=d[side][i];
      }
      const addSum=d[side].reduce((a,v)=>a+v,0);
      const curTotal=(baseDrill[sk]||0)+d[side][sk];
      if(curTotal<2&&baseSum+addSum<3)d[side][sk]++;
      else d[side][sk]=0;
      const box=app.querySelector('.ctl-breed-sim');
      if(box&&C.plannerUI?.breedSim){
        box.outerHTML=C.plannerUI.breedSim(s,U.dam,U.sire,U.simDrills);
        app.querySelector('[data-do="simDrill:'+side+':'+sk+'"]')?.focus({preventScroll:true});
        return;
      }
      break;
    }
    case 'simDrillReset':{
      U.simDrills=null;
      const box=app.querySelector('.ctl-breed-sim');
      if(box&&C.plannerUI?.breedSim){
        box.outerHTML=C.plannerUI.breedSim(s,U.dam,U.sire,null);
        app.querySelector('.ctl-breed-sim button')?.focus({preventScroll:true});
        return;
      }
      break;
    }
    case 'hammerSkip':
    case 'ceremonyClose':
      return close();
    case 'owner':return s.owners[id]?dialog(s.owners[id].farm,U.owner(id)):undefined;
    case 'bird':return s.birds[id]?dialog(s.birds[id].name,U.profile(s.birds[id])):undefined;
    case 'loanInfo':return dialog('Co-op loan','<p>Loan birds can compete and train. Recruit a permanent chicken at auction to return a loan, even with a full coop.</p>');
    case 'train':return s.birds[id]?dialog('Train '+s.birds[id].name,U.train(s.birds[id])):undefined;
    case 'drill':{
      const sk=+other;
      if(!s.birds[id]||![0,1,2].includes(sk))return;
      const backup=o.roster.find(k=>k!==id);
      if(p.bird===id){if(backup==null)return;p.bird=backup}
      p.drill={bird:id,skill:sk};
      close();break;
    }
    case 'undrill':p.drill=null;close();break;
    case 'roam':
      if(!s.birds[id])return;
      if(s.phase!=='yard'||p.bird===id)return dialog(s.birds[id].name,U.profile(s.birds[id]));
      p.bird=id;if(p.drill?.bird===id)p.drill=null;
      if(U.tab!=='yard')return go('yard');
      break;
    case 'choose':
      if(!s.birds[id]||!o.roster.includes(id))return;
      p.bird=id;if(p.drill?.bird===id)p.drill=null;
      el.closest('.scoutReport')?.syncPickedCards();
      break;
    case 'bank':if(!s.birds[id])return;p.bank=toggle(p.bank,id);if(popup.open)close();break;
    case 'lock':
      if(!U.olympics.warnBeforeLock())return commit('lock',{plan:p});
      return;
    case 'lockAnyway':
      if(popup.open&&el.closest('.olyDeadline'))return commit('lock',{plan:p});
      return;
    case 'coach':U.coaching=true;break;
    case 'exitGate':
      if(s.held)return go('yard');
      U.coaching=false;break;
    case 'hold':return commit('hold',{heat:id});
    case 'call':return commit('compete',{tactic:id});
    case 'planHeat':case 'tactic':{
      U.tactic=act==='planHeat'&&U.tactic===id?-1:id;
      render();
      C.a11y?.announce(app.querySelector('.planForecast')?.innerText);
      return;
    }
    case 'planDetails':return s.phase==='lineup'?dialog('Race details',U.planDetails()):undefined;
    case 'compete':return commit('compete',{tactic:U.tactic});
    case 'howItHappened':return U.howItHappened();
    case 'racePause':case 'raceSlow':return U.raceControl(act);
    case 'skip':U.freeze();break;
    case 'speed':
      if(!U.playing()||U.raceStatus().rate!==.5){
        U.prefs.speed=U.prefs.speed===1?2:1;savePrefs();
        const dial=el.querySelector('.dial');
        if(dial)dial.textContent=U.prefs.speed+'×';
        else el.textContent=U.prefs.speed+'×';
      }
      if(U.playing())U.raceControl(act);
      return;
    case 'compareCalls':return U.compareCalls();
    case 'watch':return go('match',true,C.recordFor(s,key));
    case 'keep':return commit('replay',{id:key});
    case 'league':return go('league',true,null,key);
    case 'pin':
      await commit('pin',{id});
      if(popup.open)dialog(U.s.owners[id].farm,U.owner(id));
      toast(U.s.pins.includes(id)?'Following '+U.s.owners[id].farm:'No longer following '+U.s.owners[id].farm);return;
    case 'rename':return rename(id);
    case 'listId':
      if(!s.birds[id])return;
      U.listId=U.listId===id?null:id;
      U.reserve=C.reserves(s.birds[id])[0];break;
    case 'decor':if(U.decoNames[id]==null)return;return confirmAction('Decorate the yard?',U.decoNames[id]+' costs '+[35,90,200][id]+' coins. This adds a decoration to your pasture.','Buy',()=>commit('decor',{item:id}));
    case 'expand':return confirmAction('Build a perch?', 'Pay '+[105,155][o.slots-3]+' coins to make room for another chicken. One expansion per auction.', 'Build',()=>commit('expand'));
    case 'rehome':if(!s.birds[id])return;return confirmAction('Rehome '+s.birds[id].name+'?', 'This permanently releases the bird for free and banks any streak.', 'Rehome',()=>commit('rehome',{bird:id}));
    case 'confirm':{const fn=pending;pending=null;close();return fn?.()}
    case 'list':
      if(U.listId&&!$('reserve').reportValidity())return;
      return commit('list',{list:U.listId?{bird:U.listId,reserve:+$('reserve').value}:null});
    case 'picks':return go('league',true,null,'saved');
    case 'marketEgg':{
      if(s.phase!=='receipt'||!s.sales.some(l=>l.winner===0&&l.bird===id))return;
      const pick=C.marketPair(s,s.birds[id],U.pairBreed);
      if(!pick)return;
      const save=async()=>{
        await commit('eggPlan',{pair:pick.pair,breed:pick.breed});
        [U.dam,U.sire]=pick.pair;U.egg=pick.breed;U.simDrills=null;toast('Pair saved for fair night.');
      };
      if(s.eggPlan)return confirmAction('Change your planned egg?','Save '+C.breeds[pick.breed][0]+' with '+s.birds[id].name+' and '+s.birds[pick.mate].name+' instead? No coins spent.','Save pair',save);
      return save();
    }
    case 'bidId':{
      const lot=s.lots.find(l=>l.bird===id);if(!lot)return;
      U.bidId=id;U.max=lot.reserve;
      render();
      const cb=app.querySelector('.counterBody');if(cb)cb.scrollTop=0;
      $('bid')?.focus({preventScroll:true});$('bid')?.select();return;
    }
    case 'cancelbid':U.bidId=null;break;
    case 'bidRules':return dialog('How bidding works',U.bidRules());
    case 'bid':if(!$('bid').reportValidity())return;
      return commit('settle',{bid:{bird:U.bidId,max:+$('bid').value}});
    case 'pass':return commit('settle',{bid:null});
    case 'retire':U.retire=toggle(U.retire,id);break;
    case 'fairEgg':case 'fairPass':{
      const pair=act==='fairEgg'?[U.dam,U.sire]:null;
      if(pair&&!U.prefs.calm)C.finale?.prepare(s,pair);
      confirmAction('Finish season '+s.season+'?',(pair?'Hatch '+U.a(C.breeds[U.egg][0])+' chicken for '+C.eggPrice(s,o,...pair)+' coins.'+(C.board(s).sex?' Spend one stamp for a '+(C.board(s).sex==='H'?'hen.':'rooster.'):'')+(C.board(s).focus>=0?' Favor '+C.skills[C.board(s).focus]+'.':''):'Skip this year’s egg.')+' '+(U.retire.length?'Retire '+U.retire.map(k=>s.birds[k].name).join(', ')+'. ':'')+'Birds aged five retire automatically.', 'Finish season',()=>commit('hatch',{plan:{pair,breed:pair?U.egg:undefined,retire:U.retire}}));return;
    }
    case 'credits':return C.photo.open();
    case 'prepare':return commit('next',{pick:id});
    case 'next':case 'leave':case 'season':return commit(act);
    default:return;
  }
  render();
  if((act==='choose'||act==='roam')&&U.tab==='yard'&&s.birds[p.bird]){
    const heatNames=U.yardHeats().map(h=>h.skill+' '+h.value);
    C.a11y?.announce(s.birds[p.bird].name+' · '+heatNames.join(', '));
    if(!U.prefs.calm)app.querySelector('.yardHeats')?.classList.add('newRunner');
  }
}
async function guard(fn){
  if(U.busy)return;
  U.busy=true;
  const pressed=document.activeElement;
  if(pressed?.tagName==='BUTTON')pressed.setAttribute('aria-busy','true');
  try{await fn()}catch(e){
    if(U.s&&/revision conflict/i.test(e.message)){close();U.freeze();U.stale=true;render()}
    toast(e.message);
  }finally{U.busy=false;pressed?.removeAttribute('aria-busy');flushHash()}
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-do]');
  if(el&&!el.disabled){
    if(U.s||C.opening.active()||popup.contains(el))guard(()=>action(el));
    else if(el.dataset.do==='reload')location.reload();
  }
});
document.onchange=e=>guard(async()=>{
  const {id,value,dataset}=e.target;
  if(id==='importer'){
    const f=e.target.files[0];e.target.value='';if(!f)return;
    if(f.size>8388608)throw Error('Save files must be under 8 MiB.');
    let s;try{s=JSON.parse(await f.text())}catch{throw Error('That file is not a Chicken League save.')}
    C.storage.validate(s);C.checkImport(s);return chooseImport(s);
  }
  if(id==='pairBreed'){
    U.pairBreed=value===''?null:Number(value);
    if(U.bidId&&!C.marketPair(U.s,U.s.birds[U.bidId],U.pairBreed))U.bidId=null;
    render();$('pairBreed')?.focus({preventScroll:true});return;
  }
  if(id==='lotSort'){
    if(value!=='pairs')U.pairBreed=null;
    U.lotSort=['fit','price','pairs'].includes(value)?value:'skill';U.sortSkill=value;
    render();$('lotSort')?.focus({preventScroll:true});return;
  }
  if(dataset.volume){
    updateLevel(e.target);savePrefs();
    if(['birds','crowd','volume'].includes(dataset.volume))U.sfx(dataset.volume==='birds'?'peck':'bell');
    return;
  }
  if(id==='div'&&U.tab==='league'){
    if(!['wealth','prestige'].includes(value))U.div=Number(value);
    U.history=['wealth','prestige'].includes(value)?value:'division';render();$('div')?.focus({preventScroll:true});return;
  }
  if(['dam','sire','div','round','treeBird'].includes(id)){U[id]=id==='round'?value:Number(value);if(id==='dam'||id==='sire')U.simDrills=null;render();$(id)?.focus({preventScroll:true})}
});
function updateLevel(input){
  U.prefs[input.dataset.volume]=+input.value;
  input.nextElementSibling.textContent=input.value+'%';
  C.score.sync();
}
document.oninput=e=>{
  if(e.target.dataset.volume)return updateLevel(e.target);
  if(e.target.id==='reserve')U.reserve=+e.target.value;
  if(e.target.id==='bid'){U.max=+e.target.value;if($('hold'))$('hold').textContent=U.holdText();}
};
document.onsubmit=e=>{
  e.preventDefault();
  guard(async()=>{
    const nameEl=e.target.querySelector('#name');if(!nameEl)return;
    const name=nameEl.value.trim();if(!name)throw Error('Choose a name.');
    if(e.target.id==='new'){
      const seedEl=e.target.querySelector('#seed');
      const seed=(seedEl?.value||'').trim();if(!seed)throw Error('Choose a league seed.');
      const mode=String(new FormData(e.target).get('mode')||'standard');
      const s=fresh(C.create(seed,name,mode));
      return restore(await write(editingSlot,s,profiles[editingSlot-1]?.revision||0),editingSlot);
    }
    const fd=new FormData(e.target);
    const renamePayload={id:+e.target.dataset.id,name,crest:Number(fd.get('crest'))};
    if(!renamePayload.id&&fd.has('scarf'))renamePayload.scarf=Number(fd.get('scarf'));
    await commit('rename',renamePayload);
    close();
  });
};
document.onkeydown=e=>{
  if(carnival?.open||U.carnival?.active?.())return;
  if(C.opening.keys(e))return;
  if(U.quickGuest){
    if(!popup.open&&e.key==='Escape'){
      e.preventDefault();
      if(U.playing()){U.freeze();render()}else toTitle();
    }
    if(!popup.open&&e.key.toLowerCase()==='f')guard(fullscreen);
    return;
  }
  if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.form&&!e.isComposing){
    e.preventDefault();e.target.form.requestSubmit();return;
  }
  if(e.key==='Escape'&&!popup.open&&app.querySelector('.gatePanel')){
    e.preventDefault();app.querySelector('[data-do="exitGate"]').click();return;
  }
  // B and D open the book/desk in the focused yard. On the map they are blocked (D pans east).
  const exploring=document.body.classList.contains('exploring');
  const k=e.key.toLowerCase();
  if(U.tab==='yard'&&!exploring&&k==='d'&&C.hotkeys?.handle?.(e))return;
  if(!app.querySelector('.arena-shell')&&C.county.keyboard(e))return;
  if(e.key==='Escape'&&!popup.open&&(C.locations.escape()||U.tab==='grounds')){e.preventDefault();return}
  if(!(exploring&&(k==='b'||k==='d'))&&C.hotkeys?.handle?.(e))return;
  if(e.target.matches('input,select,textarea')||e.altKey||e.ctrlKey||e.metaKey||popup.open)return;
  if(k==='f')guard(fullscreen);
  if(e.key==='Escape'){if(U.busy)return;if(U.playing())U.freeze();else if(U.s)U.bidId=U.listId=null;if(U.s)render()}
};
window.render_game_to_text=()=>{
  if(U.carnival.active())return JSON.stringify(U.carnival.describe());
  if(C.opening.active())return JSON.stringify(C.opening.describe());
  if(!U.s)return '{"phase":"loading"}';
  if(U.quickGuest)return JSON.stringify(U.quick.describe());
  const s=U.s,o=me(),m=U.fixture();
  return JSON.stringify({screen:U.tab,soundtrack:C.score.describe(),phase:s.phase,season:s.season,day:s.day,revision:s.revision,slot:U.slot,simulatedRivals:63,
    farm:o.farm,division:C.division(o.div),coins:o.coins,spendable:C.spendable(o),wins:o.wins,prestige:o.prestige,
    flock:o.roster.map(id=>{const b=s.birds[id];return {id,name:b.name,sex:b.sex,breed:C.breeds[b.breed||0][0],colorSet:C.plumes[b.breed||0][b.plume||0]||null,build:C.builds[b.build||0][0],mood:C.moods[C.mood(b)][0],habits:b.habits||'',podium:b.podium,skills:C.skills.map((_,i)=>C.total(b,i)),pep:b.pep,run:b.run,age:b.age}}),
    county:C.county.describe(),yard:U.tab==='yard'?C.yardScene.describe():null,location:C.locations.describe(),decision:s.phase==='yard'?U.plan:s.phase==='lineup'?U.tactic:null,course:C.courses[m.course],opponent:U.rival().farm,
    replay:U.playing()?{playback:U.raceStatus(),coordinates:'Percentages from top left of the barn view, at the runner’s feet',heat:$('heatlabel').textContent,signatures:(app.querySelector('.trackAction')?.dataset.signatures||'0/0').split('/').map(n=>C.signatures[+n]||null),score:$('score').textContent,x:[0,1].map(i=>$('runner'+i).style.left),y:[0,1].map(i=>$('runner'+i).style.top)}:null,
    auction:s.phase==='bid'?{sort:U.lotSort,hasPair:C.farmHasPair(s),target:U.pairBreed,pairs:C.pairLots(s,U.pairBreed).map(({bird,mate,breed,reserve})=>({bird,mate,breed,reserve}))}:null,
    farmBook:{heritageOpens:C.heritageOpens(s),marketStars:o.roster.filter(id=>C.marketEntry(s,s.birds[id])).map(id=>({id,...C.marketEntry(s,s.birds[id])})),board:C.board(s),pasture:o.pasture||[],relay:C.relay(s),shields:o.shields||0,stamps:o.stamps||0,cups:o.cups||0,projects:o.projects||[],discoveries:s.discoveries||{},pennants:C.pennants(s),series:s.series?.[C.opponent(m)]||null,rematch:s.runback?.season!==s.season,egg:U.tab==='nest'?C.breeds[U.egg][0]:null,eggPlan:s.eggPlan||null},
    yardHeats:U.tab==='yard'&&s.phase==='yard'?U.yardHeats():undefined,
    racePlan:app.querySelector('.planForecast')?U.racePlan():undefined,
    olympics:U.olympics.describe(),
    journey:popup.open&&popup.querySelector('.ctlJourney')?C.journey.summary(s):undefined,
    circuit:{wins:s.circuit?.length||0,feathers:C.circuit.feathers(s.circuit),plan:U.circuit.preview(),
      result:U.watch?.circuit&&!U.playing()?{stage:U.watch.stage,score:U.watch.score,badges:U.watch.badges}:null},
    gate:app.querySelector('.gatePanel')?U.callState():null,
    result:app.querySelector('.winWords')?.innerText.replace(/\s+/g,' ').trim()||null,
    scorecard:app.querySelector('.coachSheet')?U.scorecardStatus():null,
    review:app.querySelector('.raceReview')?{impact:C.callImpact(C.recordFor(s,s.last)),tomorrow:U.scout(),marks:Object.fromEntries([...C.seasonMarks(s)].filter(([id])=>o.roster.includes(id)))}:null,
    text:(popup.open?popup:app).innerText.slice(0,1250),actions:[...(popup.open?popup:app).querySelectorAll('[data-do]:enabled')].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility==='visible').slice(0,45).map(el=>el.dataset.do)});
};
async function enterCareer(initial){
  let state=await readCareer(U.slot);
  const last=state?.savedAt;
  if(!state)state=await write(U.slot,fresh(C.create(freshSeed())),0);
  if(!initial)await C.opening.depart();
  restore(state,U.slot,initial);
  welcome(last);
}
if(navigator.serviceWorker?.addEventListener){
  navigator.serviceWorker.addEventListener('message',e=>{
    if(e.data?.type==='AUDIO_CACHED'){
      toast(`Cached ${e.data.cached}/${e.data.total} sounds for offline play.`);
    }
  });
}
// A challenge link starts in an empty slot. With none left, you say which farm
// makes room. Returns false when no slot can be used.
let challenged=null;
async function challenge(link){
  await listCareers();
  const empty=profiles.findIndex((s,i)=>!s&&!repairSlots.has(i+1));
  if(empty>=0){newFarm(empty+1,link);return true}
  if(!profiles.some(Boolean))return false;
  challenged=link;
  dialog('Start a challenge','<p>This link starts a new farm with the seed '+esc(link.seed)+'. All your slots are in use, so choose the farm to replace. You can still back out on the next page.</p>'+
    profiles.map((s,i)=>s?'<div class="row item saveSlot"><span class="crest">'+C.crest(s.owners[0].crest||0)+'</span><div><b>'+(i+1)+' · '+esc(s.owners[0].farm)+'</b><small>'+description(s)+'</small></div>'+btn('challengeSlot:'+(i+1),'Replace','outline')+'</div>':'').join('')+
    '<div class="row foot">'+btn('close','Keep all my farms','gold')+'</div>');
  return true;
}
async function boot(){
  const ch=C.social?.parseChallengeUrl?.(location.hash)||C.social?.parseChallengeUrl?.(location.search);
  if(ch&&ch.seed){
    await listCareers();
    if(!profiles.some(Boolean)&&repairSlots.size===3)return enterCareer(true);
    C.opening.show(profiles[U.slot-1]||null,false);
    await challenge(ch);
    return;
  }
  if(route()||location.hash==='#/play')return enterCareer(true);
  const state=await readCareer(U.slot);
  C.county.follow(state);
  C.opening.show(state,!U.prefs.opened&&location.hash!=='#/title');
}
boot().catch(e=>{
  app.innerHTML='<div class="loading">Could not open the farm. '+esc(e.message)+' '+btn('reload','Try again','gold')+'</div>';
  recovery(U.slot,e);
});
})();
