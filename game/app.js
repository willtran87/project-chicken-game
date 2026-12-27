(() => {
'use strict';
const C=CTL,U=C.ui,{ib,btn,coin,icon,esc,me}=U;
const $=id=>document.getElementById(id),popup=$('popup'),app=$('app'),prefsKey='ctl-settings-1';
const freshSeed=()=>'County-'+Math.random().toString(36).slice(2,11);
let timer, pending, backups=[], profiles=[], editingSlot;
const readPref=()=>{try{return JSON.parse(localStorage.getItem(prefsKey))||{}}catch{return {}}};
U.prefs={speed:1,mute:false,music:true,musicVolume:36,ambience:true,ambienceVolume:39,fastGfx:false,instant:false,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,volume:80,birds:85,crowd:60,introVolume:80,...readPref()};
U.slot=[1,2,3].includes(U.prefs.slot)?U.prefs.slot:1;
function savePrefs(){
  U.prefs.slot=U.slot;
  try{localStorage.setItem(prefsKey,JSON.stringify(U.prefs))}catch{}
}
U.savePrefs=savePrefs;
function toast(text){
  const el=$('toast');(popup.open?popup:document.body).append(el);
  el.textContent=text;el.classList.add('visible');clearTimeout(timer);
  C.a11y?.announce?.(text);
  timer=setTimeout(()=>el.classList.remove('visible'),3800);
}
function close(){if(popup.open)popup.close();if(popup.contains($('toast')))document.body.append($('toast'))}
// A queued close from the confirmation can arrive after the hatch opens.
popup.addEventListener('close',()=>{if(!popup.open)C.signatureAudio.stop('preview')});
popup.onclose=()=>{if(!popup.open&&popup.contains($('toast')))document.body.append($('toast'))};
popup.onclick=e=>{if(e.target===popup&&!(e.clientX>=popup.offsetLeft&&e.clientX<popup.offsetLeft+popup.offsetWidth))close()};
function dialog(name,body){
  C.signatureAudio.stop('preview');
  C.signatureAudio.stop('yard');
  if(popup.contains($('toast')))document.body.append($('toast'));
  popup.innerHTML='<div class="row dialogHead"><h2 id="dialog-title">'+esc(name)+'</h2>'+ib('close','x','Close')+'</div>'+body;
  U.polish(popup);
  C.bindViewer(popup);
  C.a11y?.bind?.(popup);
  if(!popup.open)popup.showModal();
  popup.scrollTop=0;
}
function confirmAction(name,description,label,fn){
  pending=fn;dialog(name,'<p>'+esc(description)+'</p><div class="row foot">'+btn('close','Cancel','outline')+btn('confirm',label,'gold')+'</div>');
}
function resetPlan(){
  U.coaching=false;
  const rested=me().roster.slice().sort((a,b)=>U.s.birds[b].pep-U.s.birds[a].pep);
  U.plan={bird:rested[0],bank:[],drill:null};U.tactic=-1;
  U.egg=U.s.eggPlan?.breed||0;U.retire=[];U.dam=U.s.eggPlan?.hen??null;U.sire=U.s.eggPlan?.roo??null;U.bidId=U.listId=null;
  U.div=me().div;U.round=null;U.history=null;U.lotSort='fit';U.pairBreed=null;U.simDrills=null;
  if(U.s.phase==='receipt'&&U.s.eggPlan&&U.s.sales.some(t=>!t.winner&&[U.dam,U.sire].includes(t.bird)))U.pairBreed=U.egg;
}
const route=()=>['yard','match','league','market','nest','club'].find(t=>location.hash==='#/'+t);
let lastScreen;
function render(){
  const screen=[U.tab,U.s.season,U.s.day,U.s.phase,U.tab==='league'?U.history:'',U.watch?.id,U.playing()].join('/');
  const scroll=screen===lastScreen?app.querySelector('main')?.scrollTop:0;
  if(screen!==lastScreen)C.locations.enter();
  if(C.county.station()!=null)U.station=C.county.station();
  const oldCounter=app.querySelector('#counter');
  const inside=screen===lastScreen&&oldCounter?.dataset.station===String(U.station)?oldCounter.querySelector('.counterBody').scrollTop:0;
  lastScreen=screen;
  U.volatile=!!C.storage.volatile;
  U.expanded=U.s.expanded?.[0]===U.s.season*100+U.s.day;
  document.body.classList.toggle('calm',U.prefs.calm);
  const focus=document.activeElement?.dataset?.do;
  document.body.classList.toggle('atFarm',U.tab==='yard');
  document.body.classList.toggle('atLocation',C.locations.active());
  const track=U.tab==='match'&&U.trackOnly;
  document.body.classList.toggle('trackOnly',track);
  app.innerHTML=U.head()+'<main class="frame '+U.tab+'">'+(track?'':U[U.tab]())+'</main>';
  U.polish(app);
  if(scroll)app.querySelector('main').scrollTop=scroll;
  C.county.mount();
  if(app.querySelector('.gatePanel'))U.paintGate();
  if(inside)app.querySelector('.counterBody').scrollTop=inside;
  if(focus&&!popup.open)Array.from(app.querySelectorAll('[data-do]')).find(b=>b.dataset.do===focus)?.focus({preventScroll:true});
  syncScene();
}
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
  lastScreen=null;U.farmWide=false;
  const hash='#/'+key;
  if(location.hash!==hash){
    try{history[push?'pushState':'replaceState'](null,'',hash)}catch{location.hash=hash}
  }
  if(m)U.play(m,push);else render();
  if(leagueTab)app.querySelector('.counterTabs [aria-current]')?.focus({preventScroll:true});
  window.scrollTo(0,0);
}
window.onhashchange=()=>{
  if(location.hash==='#/title'&&!C.opening.active()&&U.s)return toTitle();
  if(C.opening.active()){
    if(route()||location.hash==='#/play')guard(()=>enterCareer(true));
    return;
  }
  if(U.s)go(route()||U.where(),false);
};
let leaseToken=0,releaseLease,heldSlot,repairSlots=new Set(),importDraft;
function claim(slot){
  if(!navigator.locks?.request||heldSlot===slot)return;
  releaseLease?.();heldSlot=undefined;
  const token=++leaseToken;
  navigator.locks.request('ctl:playing:'+slot,{ifAvailable:true},lock=>{
    if(token!==leaseToken)return;
    if(!lock){U.readonly=U.stale=true;render();return}
    heldSlot=slot;U.readonly=false;
    return new Promise(done=>{releaseLease=done});
  }).catch(()=>{}); // Revision checks still apply if Web Locks are unavailable.
}
function releaseCareer(){
  leaseToken++;releaseLease?.();releaseLease=heldSlot=undefined;
}
window.addEventListener('pagehide',releaseCareer);
window.addEventListener('pageshow',e=>{if(e.persisted&&U.s)claim(U.slot)});
function migrated(s){
  s.rulesVersion??=1;s.contentVersion=2;
  s.watchlist??=[];s.savedNews??=[];s.milestones??={};
  C.awardRosettes(s);C.restoreSeries(s);
  s.news.forEach((n,i)=>{n.id??=['past',n.season,n.day,i].join('/')});
  return s;
}
function welcome(last){
  if(!last||Math.max(0,Date.now()-last)<14400000)return;
  const marker='ctl:welcome:'+U.slot;
  try{if(localStorage.getItem(marker)===String(last))return;localStorage.setItem(marker,String(last))}catch{}
  const s=U.s,c=C.courses[U.fixture().course],tip=s.phase==='yard'?'Look for '+C.skills[c.heats[0]]+' against '+U.rival().farm+' in the '+c.name+'.':U.phaseText()+'.';
  const stories=s.news.filter(n=>!(U.prefs.read||[]).includes(n.id)).slice(0,3);
  const previous=s.matches.slice().reverse().find(m=>m.a===0||m.b===0);
  dialog('Welcome back', '<p>Season '+s.season+' · Day '+s.day+'. No fixtures advanced while you were away.</p><p class="notice">'+esc(tip)+'</p>'+
    (stories.length?stories.map(U.story).join(''):previous?btn('watch:'+previous.id,'Last match · '+U.oname(previous.winner)+' won','outline'):'')+
    '<div class="foot">'+btn('continue',U.phaseText(),'gold wide')+'</div>');
  U.prefs.read=[...stories.map(n=>n.id),...(U.prefs.read||[])].slice(0,32);savePrefs();
}
async function chooseImport(s){
  importDraft=migrated(s);
  const slots=await Promise.all([1,2,3].map(i=>C.storage.read(i).catch(()=>false)));
  profiles=slots;
  dialog('Import a career','<p>'+esc(s.owners[0].farm)+' · '+description(s)+'</p><p>Choose where to save this copy.</p>'+
    slots.map((st,i)=>'<div class="row item"><b>Slot '+(i+1)+' · '+(st===false?'Needs recovery':st?esc(st.owners[0].farm):'Empty')+'</b>'+btn('importSlot:'+(i+1),st?'Replace':'Import','outline',st===false)+'</div>').join(''));
}
async function recovery(slot,error){
  const states=(await C.storage.backups(slot).catch(()=>[])).filter(s=>{try{C.checkImport(s);return true}catch{return false}});
  let msg='<p>'+esc(error.message)+'</p>';
  if(states.length){
    msg+='<p>Restore a verified backup to slot '+slot+'? Existing backups will be preserved.</p>';
    pending=async()=>restore(await C.storage.recover(slot,states[0]),slot);
    msg+=btn('confirm','Restore '+description(states[0]),'gold wide');
  }
  for(const k of [1,2,3])if(k!==slot){
    const alt=await C.storage.read(k).catch(()=>false);
    if(alt!==false)msg+=btn('safeSlot:'+k,'Slot '+k+' · '+(alt?esc(alt.owners[0].farm):'New career'),'outline wide item');
  }
  dialog('Career recovery',msg);
}
function restore(s,slot,initial=false){
  C.opening.close();
  U.s=migrated(s);U.slot=slot;U.readonly=false;claim(slot);U.stale=false;savePrefs();resetPlan();go(initial&&route()||U.where(),false);
}
async function write(slot,s,rev){
  if(slot===U.slot&&U.readonly)throw Error('This tab is read-only. Close the other tab and reload this slot.');
  s.savedAt=Date.now();s.slotId=slot;
  if(!U.asked&&navigator.storage?.persist){U.asked=true;navigator.storage.persist().catch(()=>{})}
  try{return await C.storage.write(slot,s,rev)}catch(e){
    if(U.s&&!/revision conflict/i.test(e.message)){
      dialog('Could not save','<p>Progress is paused. The last confirmed save is intact. Free up browser storage and retry, or export the current save.</p>'+btn('close','Return to decision','outline')+' '+btn('export','Export','gold'));
    }
    throw e;
  }
}
async function commit(type,fields={}){
  const from=U.s.held||0;
  const live=type==='compete'&&(U.coaching||from>0);
  const next=C.transact(structuredClone(U.s),{type,...fields});
  await write(U.slot,next,U.s.revision);
  const prev=U.s;
  const phase=U.s.phase;U.s=next;
  if(type==='hatch'){
    if(next.seasonReport?.to<next.seasonReport?.div)C.soundscape?.stinger?.('promotion-chime');
  }else if(type==='settle'&&next.sales.some(l=>l.winner===0)){
    C.soundscape?.stinger?.('gavel-sold');
  }else if(type==='project'){
    C.soundscape?.stinger?.('milestone-chime');
  }else if(type==='season'){
    if(next.owners[0].div<prev.owners[0].div)C.soundscape?.stinger?.('promotion-chime');
  }else if(type==='compete'&&next.owners[0].golden&&!prev.owners[0].golden){
    C.soundscape?.stinger?.('golden-egg');
  }
  if(type==='hold')return U.play(C.liveRace(next),false,from,true);
  if(type==='hatch'&&(next.seasonReport.title||next.season%5===0||JSON.stringify(next).length>6000000))toast('Back up your career from Settings → Export.');
  if(type==='wormCall'&&next.board.worms.orders.length<C.worms.rounds)return;
  if(phase!==next.phase){
    const target=U.pairBreed;
    resetPlan();
    if(type==='settle'&&next.sales.some(l=>l.winner===0))U.pairBreed=target;
    if(type==='next'&&next.phase==='yard'&&me().roster.includes(fields.pick))U.plan.bird=fields.pick;
    if(live)return U.play(C.recordFor(next,next.last),false,from);
    go(U.where(),false,type==='compete'?next.matches.find(m=>m.id===next.last):null);
    if(type==='settle'&&next.phase==='receipt'&&!U.prefs.calm&&!U.prefs.instant){
      C.ceremony?.hammer?.(next.sales,0);
    }else if(type==='hatch'){
      const rep=next.seasonReport;
      if(rep?.chick&&next.birds[rep.chick]){
        const chick=next.birds[rep.chick];
        C.ceremony?.hatch?.(chick,{
          discovery:!!(chick.breed&&next.discoveries?.[chick.breed]?.bird===chick.id),
          legendary:chick.breed>=14,
          heritage:!!rep.harvest?.heritage,
          marketStar:!!rep.star
        });
      }else if(rep&&(rep.to<rep.div||rep.title&&next.owners[0].golden)){
        C.ceremony?.podium?.(next,rep);
      }
    }
  }else{
    if(['rehome','move','recruit','trade'].includes(type))resetPlan();
    render();
  }
}
function help(){
  dialog('How to play',`<p>Manage a flock against 63 simulated farms. Take a homebred chicken from Backyard to the Crown final and win the Golden Egg. The league only moves when you do.</p>
  <div class="guide"><h3>Explore the county</h3><p>Drag the landscape or use the arrow keys to pan. Pinch, scroll or use + and − to zoom. Use Map or M to see the island and choose a destination. Home returns to the last place. You can also travel using the miniature map. Open a building to use it or tap the racetrack to plan a race.</p>
  <h3>Pick for the course</h3><p>Tap a chicken in the pasture to select it. Tap it again to inspect it. Scatter grain on the grass to call the flock over for free. The barn opens the Nest and the windmill opens the Market. In the village, tap a building or its sign to visit a counter. In League Square, open the clock tower for standings or the scoreboard for fixtures. The scoreboard counts wins and losses from the seven regular matches. Tap a visiting bird to inspect it. Close the counter with × or Escape to explore. Choose a bird whose skills match today’s three heats. Win two heats to win the fixture. Click a name to see how its quirk handles mud or dry ground. Use the dumbbell to train one reserve for ${C.drillCost(me())} coins.</p>
  <h3>Time your whistle</h3><p>Normally, coasting costs 2 Pep and whistling costs 3 to boost one heat by 3 skill points. A miss costs 4 Pep. Bold and Patient birds can save 1 Pep. Below 2 Pep, skills lose a point unless the chicken is a Phoenix or Eclipse Phoenix. Rest normally restores 2 Pep, and Tide restores an extra +1 Pep on rest.</p>
  <h3>Coach live</h3><p>Counter gives +6 when both whistle together and +2 otherwise. If the rival has already whistled, use another call.</p><p>After locking your lineup, choose Coach live if your entrant has at least 3 Pep. Hold to run one heat and decide again, or whistle for +3 skill now and let the race finish. A rival’s call stays hidden until the heat runs. Choose More calls for Sprint, Pace, Focus, Counter or a special ability. The race waits for you at each gate. A held heat is saved and cannot be changed.</p>
  <h3>Earn an All-Rounder rosette</h3><p>Win a Dash, Forage and Flair heat with the same bird in one season. Even a lost fixture can earn a new mark. Gold marks on the yard card follow that chicken through the season. Yard ratings include ground and fatigue. The scorecard suggests a starter by comparing all three of tomorrow’s heats and momentum. You can change the pick before locking in.</p>
  <h3>Risk a streak</h3><p>Consecutive wins by the same bird build a purse. Bank it before a match or carry it for a small odds boost. A loss wipes it out. Five wins or the end of day eight banks it automatically.</p>
  <div class="row item">${[2,3,4,5].map(n=>'<b>'+n+'W '+coin(C.pots[n])+'</b>').join('')}</div>
  <h3>Chicken Olympics</h3><p>Open Olympics in the yard to coach a chicken in Worm Wars. Enter before lineup lock for 1 Pep once per season, or practice for free. Bank worms to protect them from thieves. The final whistle banks every remaining load.</p>
  <h3>Farm book</h3><p>Open Farm book beside Your flock to equip racing builds, see breeding recipes and improve your farm. A chicken develops a personality after repeating a race tactic or training. A rematch costs 1 Pep once per season. Win it for a pennant and 3 prestige.</p>
  <h3>Farm desk</h3><p>Open Desk from Your flock to assign a shift, sign a season contract or enter the Harvest Cup before lock. Hatchery recruits rotate daily. Put extra birds in pasture and bring breeders back for the fair. Complete the goals under Work to choose a chick’s sex.</p>
  <h3>Market Stars &amp; Heritage</h3><p>From season 3, use Pairs at auction to find a compatible mate and save a recipe when you win. Win a league race with that recruit and breed it with an active partner by the end of the following season. Your first qualifying egg costs 20 less and earns 5 prestige. One award per purchase and one per egg.</p><p>A Heritage hatch at the breeding lab uses a retired parent once and costs 70 extra. Afterward, only active parents can breed for the next two fairs.</p>
  <h3>Build a dynasty</h3><p>Auctions follow days 2, 5 and 8. Budget for feed and keep one perch and ${C.eggCost(me())} coins free to hatch an egg at the fair. The top two in each division move up and the bottom two move down where possible. Day eight pits equal ranks against each other for bragging rights and a tier cup for the division winners.</p>
  </div>${btn('close','Got it','gold wide')}`);
}
function wallet(){
  const o=me(),bill=C.bill(o.roster.length,o);
  dialog('Farm ledger',`${btn('desk:5','Season investments','green wide')}<div class="row item"><h3>${coin(o.coins)}</h3><b>${coin(C.spendable(o))} spendable</b></div><p>Two days of feed are held back. Daily upkeep is 30 for two racers, 4 per extra racer and 1 per group of three in pasture. A feed mill saves 2. Today’s bill is ${bill} coins. Wins pay 54 and losses pay 30. At fair night the county collects 20% of coins above 500.</p>
    <div class="cashList">${U.s.ledger.map(t=>'<div class="row item"><span>'+esc(t.reason)+'<small>Season '+t.season+' · Day '+t.day+' · Balance '+t.balance+'</small></span><b class="'+(t.delta>0?'positive':'rust')+'">'+(t.delta>0?'+':'')+t.delta+'</b></div>').join('')||'<p class="notice">Starting grant · 320 coins</p>'}</div>`);
}
function rename(id){
  const o=me(),name=id?U.s.birds[id].name:o.farm;
  const crests=[[0,'Founders',0],[14,'Meadow',25],[25,'County',75],[52,'Crown',150]];
  dialog(id?'Rename chicken':'Edit farm',`<form id="rename" data-id="${id}"><label class="field">${id?'Chicken':'Farm'} name<input id="name" required maxlength="26" value="${esc(name)}"></label>
    ${id?'':'<div class="crestpick">'+crests.map(([k,n,v])=>'<label><input type="radio" name="crest" value="'+k+'" '+((o.crest||0)===k?'checked ':'')+(o.prestige<v?'disabled':'')+'>'+C.crest(k)+'<small>'+(o.prestige<v?v+' prestige':n)+'</small></label>').join('')+'</div>'+(C.modes?.scarfPicker?.(o)||'')}
    <button class="gold primary wide">Save name</button></form>`);
  $('name').select();
}
const description=s=>'Season '+s.season+' · Day '+s.day+' · '+s.phase+' · v'+s.revision;
function toTitle(){
  const state=U.s;
  C.soundscape?.stop?.();
  close();U.freeze();C.county.suspend();releaseCareer();
  app.replaceChildren();U.s=null;U.watch=null;U.readonly=U.stale=false;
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
    mixControls()+'<div class="frontOptions">'+toggle('calm','Reduced motion')+toggle('fastGfx','Fast graphics')+toggle('instant','Instant results')+
    btn('fullscreen',icon('maximize')+'Fullscreen','outline wide item')+'</div>'+
    '<p>Reduced motion skips the opening film and keeps the title still. You can play the film from the title screen.</p>');
}
async function careers(){
  repairSlots.clear();profiles=await Promise.all([1,2,3].map(n=>C.storage.read(n).catch(()=>{repairSlots.add(n);return null})));
  dialog('Careers',profiles.map((s,i)=>repairSlots.has(i+1)?btn('safeSlot:'+(i+1),'Recover slot '+(i+1),'outline wide item'):
    '<div class="row item"><div><b>'+(i+1)+' · '+(s?esc(s.owners[0].farm):'Empty')+'</b>'+
    (s?'<small>Season '+s.season+' · Day '+s.day+' · '+esc(C.division(s.owners[0].div))+'</small>':'')+'</div>'+
    (s?btn('load:'+(i+1),'Continue','green'):btn('new:'+(i+1),'New farm','gold'))+'</div>').join('')+
    '<p>Careers are saved in this browser.</p>'+btn('import',icon('upload')+'Import a career','outline wide'));
}
async function settings(){
  repairSlots.clear();profiles=await Promise.all([1,2,3].map(n=>C.storage.read(n).catch(()=>{repairSlots.add(n);return null})));
  backups=await C.storage.backups(U.slot);
  const pref=(key,t)=>btn('pref:'+key,t+' '+(U.prefs[key]?icon('check'):'Off'),'outline '+(U.prefs[key]?'active':''));
  dialog('Settings & saves',`<div class="row compact foot">${pref('mute','Mute')}${pref('music','Music')}${pref('ambience','Ambience')}${pref('calm','Reduced motion')}${pref('fastGfx','Fast graphics')}${pref('instant','Instant results')}${btn('speed',U.prefs.speed+'×','outline')}</div>
    <details><summary>Sound levels</summary>${mixControls()}${[['volume','Interface'],['birds','Chickens'],['crowd','Crowd']].map(([k,name])=>soundLevel(k,name)).join('')}</details>
    <h3>Careers</h3><p>Saved in this browser. Export a copy before clearing site data or switching devices. Seed · ${esc(U.s.seed)}</p>
    ${profiles.map((s,i)=>repairSlots.has(i+1)?btn('safeSlot:'+(i+1),'Recover slot '+(i+1),'outline wide item'):'<div class="row item"><div><b>'+(i+1)+' · '+(s?esc(s.owners[0].farm):'Empty')+'</b>'+(s?'<small>'+description(s)+'</small>':'')+'</div>'+(i+1===U.slot?'<b class="positive">Playing</b>':s?btn('load:'+(i+1),'Play','outline'):'')+btn('new:'+(i+1),s?'Reset':'New','outline')+'</div>').join('')}
    <div class="row compact foot">${btn('export',icon('download')+'Export','outline')}${btn('import',icon('upload')+'Import','outline')}${btn('fullscreen','Fullscreen','outline')}${btn('cacheAudio','Cache audio', 'outline', !navigator.serviceWorker?.controller, navigator.serviceWorker?.controller?'Download audio for offline play':'Offline audio requires an installed web host')}</div>
    <div class="row compact foot">${C.hotkeys?.legendHtml?btn('hotkeys','Keyboard shortcuts','outline'):''}${C.social?.challengeUrl?btn('copyChallenge','Copy challenge link','outline'):''}</div>
    <details><summary>Restore slot ${U.slot} · ${backups.length} snapshots</summary>${backups.map((s,i)=>'<div class="row item">'+description(s)+btn('restore:'+i,'Restore','outline')+'</div>').join('')}</details>
    <div class="row compact">${btn('help','Game guide','link')}${btn('toTitle',icon('warehouse')+'Title screen','outline')}</div>`);
}
function newFarm(id,prefill=null){
  editingSlot=id;
  const seedVal=prefill?.seed||freshSeed();
  const modeVal=prefill?.mode||'standard';
  const modesHtml=C.modes?.starts?`<fieldset class="ctl-scarf-picker" aria-label="Career mode"><legend>Career start</legend>${C.modes.starts.map(m=>`<label class="row item" style="cursor:pointer;justify-content:flex-start;gap:10px"><input type="radio" name="mode" value="${esc(m.id)}" ${m.id===modeVal?'checked':''}><span><b>${esc(m.label)}</b><small>${esc(m.tier)} · ${m.coins}¢ · ${esc(m.summary)}</small></span></label>`).join('')}</fieldset>`:'';
  dialog('Start a career',`<form id="new"><label class="field">Farm name<input required id="name" value="Clover Farm" maxlength="26"></label><label class="field">League seed<input id="seed" required maxlength="40" value="${esc(seedVal)}"></label>${modesHtml}
  ${prefill?'<p class="notice">Challenge link loaded! Choose an empty slot or confirm replacing this one.</p>':''}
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
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
  else toast('Fullscreen is unavailable in this browser.');
}
function toggle(arr,id){return arr.includes(id)?arr.filter(v=>v!==id):arr.concat(id)}
async function action(el){
  const [act,key,other]=el.dataset.do.split(':'),id=+key,s=U.s,p=U.plan,o=s?me():null;
  if(act==='league'&&key==='paper'){U.prefs.read=s.news.map(n=>n.id);savePrefs()}
  if(!['sound','frontSound','pauseFilm','skipFilm','watchIntro'].includes(act))U.sfx((act==='choose'||act==='roam')?'peck':act==='bid'||act==='pass'?'thud':'click');
  switch(act){
    case 'beginGame':return enterCareer(false);
    case 'toTitle':return toTitle();
    case 'careers':return careers();
    case 'frontSettings':return frontSettings();
    case 'frontSound':return C.opening.sound();
    case 'frontPref':
      U.prefs[key]=!U.prefs[key];savePrefs();
      if(['mute','music','ambience'].includes(key))syncScene();
      C.opening.sync();return frontSettings();
    case 'watchIntro':return C.opening.play();
    case 'skipFilm':return C.opening.skip();
    case 'pauseFilm':return C.opening.togglePause();
    case 'reload':return restore(await C.storage.read(U.slot),U.slot);
    case 'station':return C.locations.show(id);
    case 'zoom':return C.county.zoom(key==='in'?1.32:1/1.32);
    case 'visit':return go(key,true,null,null,+other);
    case 'raceGate':return go('match');
    case 'fly':return go(key,true,null,null,null,key==='match');
    case 'tab':return go(key,true,null,null,null,key==='match'&&!!el.closest('.radar'));
    case 'continue':return go(U.where());
    case 'sound':
      U.prefs.mute=!U.prefs.mute;savePrefs();
      syncScene();
      el.innerHTML=icon(U.prefs.mute?'volume-x':'volume-2',19);
      el.title=U.prefs.mute?'Enable sound':'Mute sound';el.setAttribute('aria-label',el.title);U.sfx('peck');return;
    case 'close':return close();
    case 'settings':return settings();
    case 'pref':
      U.prefs[key]=!U.prefs[key];savePrefs();
      if(['mute','music','ambience'].includes(key))syncScene();
      if(U.prefs.calm||U.prefs.instant)U.freeze();
      if(!U.playing())render();
      return settings();
    case 'fullscreen':return fullscreen();
    case 'new':return newFarm(id);
    case 'load':return restore(await C.storage.read(id),id);
    case 'export':return download();
    case 'import':return $('importer').click();
    case 'safeSlot':{
      try{const state=await C.storage.read(id);return restore(state||await write(id,C.create(freshSeed()),0),id)}
      catch(err){return recovery(id,err)}
    }
    case 'importSlot':{
      const existing=profiles[id-1],copy=importDraft;
      const apply=async()=>restore(await write(id,copy,existing?.revision||0),id);
      return existing?confirmAction('Replace slot '+id+'?',existing.owners[0].farm+' will be replaced by '+copy.owners[0].farm+'.','Replace',apply):apply();
    }
    case 'restore':return replace(backups[id]);
    case 'wallet':return wallet();
    case 'help':return help();
    case 'news':return dialog('The Daily Cluck',U.newspaper());
    case 'book':return U.book(id,+other);
    case 'desk':return U.desk(id,+other);
    case 'relay':case 'vet':{
      const bird=act==='vet'?Number($('patient').value):null,cost=C.prices[act];
      if(p.drill&&C.spendable(o)<cost+C.drillCost(o))return toast('Keep funds for the planned drill or cancel it first.');
      const title=bird?'Treat '+s.birds[bird].name+'?':'Enter the Relay Shield?';
      const text=bird?'Restore 2 Pep now. One visit per season.':'Win with three different chickens and earn all three heat marks across the flock. League results from now on count.';
      return confirmAction(title,text+' Spend '+cost+' coins.','Confirm',async()=>{
        await commit(act,{bird});U.desk(5);
      });
    }
    case 'legacy':{
      const bird=Number($('elder').value);
      await commit('legacy',{bird});
      U.egg=0;U.dam=null;U.sire=null;
      if(bird)U[U.s.birds[bird].sex==='H'?'dam':'sire']=bird;
      return go('nest',true,null,null,0);
    }
    case 'job':await commit('job',{job:id});return U.desk(0);
    case 'signOrder':return confirmAction('Sign '+C.contracts[id][0]+'?', (id<3?'Finish three shifts and win three '+C.skills[(id+1)%3]+' heats. ':'Win five '+C.skills[id-3]+' heats. ')+'One contract per season. Progress starts now.','Sign',async()=>{
      await commit('contract',{index:id});U.desk(0);
    });
    case 'trade':return confirmAction('Sell '+s.birds[id].name+'?', 'The co-op will take this bird permanently for '+C.tradePrice(s,id)+' coins and bank its run.','Sell',()=>commit('trade',{bird:id}));
    case 'recruit':{
      const {b,price}=C.shopBird(s,id);
      return confirmAction('Recruit '+b.name+'?',price+' coins for a '+C.breeds[b.breed||0][0]+' '+U.sex(b)+'. Replaces a loan if present. Choose your lineup again.','Recruit',async()=>{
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
      const [name,price,,benefit]=C.projects[id];
      if(p.drill&&s.phase==='yard'&&C.spendable(o)<price+C.drillCost(o))return toast('Cancel the planned drill first or keep enough for training.');
      return confirmAction('Build '+name+'?',price+' coins. '+benefit,'Build',async()=>{
        await commit('project',{project:id});toast(name+' built on your farm.');
      });
    }
    case 'egg':
      if(s.phase==='recap'){U.egg=id;break}
      await commit('eggPlan',{pair:[U.dam,U.sire],breed:id});
      U.egg=id;render();toast(C.breeds[id][0]+' egg selected for fair night.');return;
    case 'dates':return dialog('Fair calendar',U.dates());
    case 'daily':return U.openCup();
    case 'olympics':return U.wormCoach.open(id);
    case 'wormEnter':case 'wormPractice':case 'wormCall':case 'wormSkip':
      return U.wormCoach.act(act,key,commit);
    case 'cup':return U.cupAction(key,other);
    case 'more':return C.county.whole();
    case 'story':await commit('story',{id:key});if(popup.open)dialog('The Daily Cluck',U.newspaper());return;
    case 'watchlist':
    case 'sign':
      await commit(act,{id});if(popup.open)dialog(U.s.birds[id].name,U.profile(U.s.birds[id]));return;
    case 'recapClose':close();return;
    case 'exportCard':return C.story?.exportCard?.(id);
    case 'pedigree':return s.birds[id]&&C.story?.pedigree?dialog('Family tree · '+s.birds[id].name,C.story.pedigree(id)):null;
    case 'trackBreed':{
      const now=C.guide?.tracked?.()===id?null:id;
      C.guide?.setTracked?.(now);
      toast(now?'Pinned '+C.breeds[now][0]+' target':'Cleared pinned breed');
      if(popup.open&&popup.querySelector('.plumePanel')){
        el.classList.toggle('is-tracked',now===id);
        el.setAttribute('aria-pressed',String(now===id));
        el.textContent=now===id?'★ Pinned':'☆ Pin';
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
      C.yardScene?.cheer?.(id);return;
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
      return copyText(C.social.challengeUrl(s.seed,s.mode||'standard'),'Challenge link');
    case 'cacheAudio':
      if(!navigator.serviceWorker?.controller)return toast('Offline audio caching requires a hosted HTTPS or localhost server.');
      navigator.serviceWorker.controller.postMessage({type:'CACHE_AUDIO'});
      toast('Caching audio for offline play…');return;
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
      const d=U.simDrills||(U.simDrills={hen:[0,0,0],roo:[0,0,0]});
      const baseBird=s.birds[side==='roo'?U.sire:U.dam];
      const baseSum=(baseBird?.drill||[0,0,0]).reduce((a,v)=>a+v,0);
      const addSum=d[side].reduce((a,v)=>a+v,0);
      const curTotal=(baseBird?.drill?.[sk]||0)+d[side][sk];
      if(curTotal<2&&baseSum+addSum<3)d[side][sk]++;
      else d[side][sk]=0;
      const box=app.querySelector('.ctl-breed-sim');
      if(box&&C.plannerUI?.breedSim){box.outerHTML=C.plannerUI.breedSim(s,U.dam,U.sire,U.simDrills);return}
      break;
    }
    case 'simDrillReset':{
      U.simDrills=null;
      const box=app.querySelector('.ctl-breed-sim');
      if(box&&C.plannerUI?.breedSim){box.outerHTML=C.plannerUI.breedSim(s,U.dam,U.sire,null);return}
      break;
    }
    case 'hammerSkip':
    case 'ceremonyClose':
      return close();
    case 'owner':return dialog(s.owners[id].farm,U.owner(id));
    case 'bird':return dialog(s.birds[id].name,U.profile(s.birds[id]));
    case 'loanInfo':return dialog('Co-op loan','<p>Loan birds can compete and train. Recruit a permanent chicken at auction to return a loan, even with a full coop.</p>');
    case 'train':return dialog('Train '+s.birds[id].name,U.train(s.birds[id]));
    case 'drill':
      p.drill={bird:id,skill:+other};
      if(p.bird===id)p.bird=o.roster.find(k=>k!==id);
      close();break;
    case 'undrill':p.drill=null;close();break;
    case 'pastureSize':U.farmWide=!U.farmWide;C.county.request('yard');break;
    case 'roam':
      if(s.phase!=='yard'||p.bird===id)return dialog(s.birds[id].name,U.profile(s.birds[id]));
      p.bird=id;if(p.drill?.bird===id)p.drill=null;
      if(U.tab!=='yard')return go('yard');
      break;
    case 'choose':p.bird=id;if(p.drill?.bird===id)p.drill=null;break;
    case 'bank':p.bank=toggle(p.bank,id);break;
    case 'lock':return commit('lock',{plan:p});
    case 'coach':U.coaching=true;break;
    case 'exitGate':
      if(s.held)return go('yard');
      U.coaching=false;break;
    case 'hold':return commit('hold',{heat:id});
    case 'call':return commit('compete',{tactic:id});
    case 'tactic':U.tactic=id;break;
    case 'compete':return commit('compete',{tactic:U.tactic});
    case 'skip':U.freeze();break;
    case 'speed':U.prefs.speed=U.prefs.speed===1?2:1;savePrefs();el.textContent=U.prefs.speed+'×';return;
    case 'watch':return go('match',true,C.recordFor(s,key));
    case 'keep':return commit('replay',{id:key});
    case 'league':return go('league',true,null,key);
    case 'pin':
      await commit('pin',{id});
      if(popup.open)dialog(U.s.owners[id].farm,U.owner(id));
      toast(U.s.pins.includes(id)?'Following '+U.s.owners[id].farm:'Unpinned farm');return;
    case 'rename':return rename(id);
    case 'listId':
      U.listId=U.listId===id?null:id;
      U.reserve=C.reserves(s.birds[id])[0];break;
    case 'decor':return confirmAction('Decorate the yard?',U.decoNames[id]+' costs '+[35,90,200][id]+' coins. This adds a decoration to your pasture.','Buy',()=>commit('decor',{item:id}));
    case 'expand':return confirmAction('Build a perch?', 'Pay '+[105,155][o.slots-3]+' coins to make room for another chicken. One expansion per auction.', 'Build',()=>commit('expand'));
    case 'rehome':return confirmAction('Rehome '+s.birds[id].name+'?', 'This permanently releases the bird for free and banks any streak.', 'Rehome',()=>commit('rehome',{bird:id}));
    case 'confirm':{const fn=pending;pending=null;close();return fn()}
    case 'list':
      if(U.listId&&!$('reserve').reportValidity())return;
      return commit('list',{list:U.listId?{bird:U.listId,reserve:+$('reserve').value}:null});
    case 'picks':return go('league',true,null,'saved');
    case 'sort':if(key!=='pairs')U.pairBreed=null;U.lotSort=['fit','price','pairs'].includes(key)?key:'skill';U.sortSkill=key;break;
    case 'marketEgg':{
      if(s.phase!=='receipt'||!s.sales.some(l=>l.winner===0&&l.bird===id))return;
      const pick=C.marketPair(s,s.birds[id],U.pairBreed);
      if(!pick)return;
      const save=async()=>{
        await commit('eggPlan',{pair:pick.pair,breed:pick.breed});
        [U.dam,U.sire]=pick.pair;U.egg=pick.breed;toast('Pair saved for fair night.');
      };
      if(s.eggPlan)return confirmAction('Change your planned egg?','Save '+C.breeds[pick.breed][0]+' with '+s.birds[id].name+' and '+s.birds[pick.mate].name+' instead? No coins spent.','Save pair',save);
      return save();
    }
    case 'bidId':
      U.bidId=id;U.max=s.lots.find(l=>l.bird===id).reserve;
      render();app.querySelector('.counterBody').scrollTop=0;$('bid').focus({preventScroll:true});$('bid').select();return;
    case 'cancelbid':U.bidId=null;break;
    case 'bid':if(!$('bid').reportValidity())return;
      return commit('settle',{bid:{bird:U.bidId,max:+$('bid').value}});
    case 'pass':return commit('settle',{bid:null});
    case 'retire':U.retire=toggle(U.retire,id);break;
    case 'fairEgg':case 'fairPass':{
      const pair=act==='fairEgg'?[U.dam,U.sire]:null;
      confirmAction('Finish season '+s.season+'?',(pair?'Hatch a '+C.breeds[U.egg][0]+' chicken for '+C.eggPrice(s,o,...pair)+' coins.'+(C.board(s).sex?' Spend one stamp for a '+(C.board(s).sex==='H'?'hen.':'rooster.'):'')+(C.board(s).focus>=0?' Favor '+C.skills[C.board(s).focus]+'.':''):'Skip this year’s egg.')+' '+(U.retire.length?'Retire '+U.retire.map(k=>s.birds[k].name).join(', ')+'. ':'')+'Birds aged five retire automatically.', 'Finish season',()=>commit('hatch',{plan:{pair,breed:pair?U.egg:undefined,retire:U.retire}}));return;
    }
    case 'credits':return dialog('The Golden Egg',U.credits());
    case 'prepare':return commit('next',{pick:id});
    case 'next':case 'leave':case 'season':return commit(act);
    default:return;
  }
  render();
}
async function guard(fn){
  if(U.busy)return;
  U.busy=true;
  const pressed=document.activeElement;
  if(pressed?.tagName==='BUTTON')pressed.setAttribute('aria-busy','true');
  try{await fn()}catch(e){
    if(U.s&&/revision conflict/i.test(e.message)){close();U.freeze();U.stale=true;render()}
    toast(e.message);
  }finally{U.busy=false;pressed?.removeAttribute('aria-busy')}
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-do]');
  if(el&&!el.disabled){
    if(U.s||C.opening.active()||/^(safeSlot:|confirm$|close$)/.test(el.dataset.do))guard(()=>action(el));
    else if(el.dataset.do==='reload')location.reload();
  }
});
document.onchange=e=>guard(async()=>{
  const {id,value,dataset}=e.target;
  if(id==='importer'){
    const f=e.target.files[0];e.target.value='';if(!f)return;
    if(f.size>8388608)throw Error('Save files must be under 8 MiB.');
    const s=JSON.parse(await f.text());C.storage.validate(s);C.checkImport(s);return chooseImport(s);
  }
  if(id==='pairBreed'){
    U.pairBreed=value===''?null:Number(value);
    if(U.bidId&&!C.marketPair(U.s,U.s.birds[U.bidId],U.pairBreed))U.bidId=null;
    render();$('pairBreed')?.focus({preventScroll:true});return;
  }
  if(dataset.volume){
    updateLevel(e.target);savePrefs();
    if(['birds','crowd','volume'].includes(dataset.volume))U.sfx(dataset.volume==='birds'?'peck':'bell');
    return;
  }
  if(['dam','sire','div','round','treeBird'].includes(id)){U[id]=id==='round'?value:Number(value);render();$(id)?.focus({preventScroll:true})}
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
    const name=$('name').value.trim();if(!name)throw Error('Choose a name.');
    if(e.target.id==='new'){
      const seed=$('seed').value.trim();if(!seed)throw Error('Choose a league seed.');
      const mode=String(new FormData(e.target).get('mode')||'standard');
      const s=C.create(seed,name,mode);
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
  if(C.opening.keys(e))return;
  if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.form&&!e.isComposing){
    e.preventDefault();e.target.form.requestSubmit();return;
  }
  if(e.key==='Escape'&&!popup.open&&app.querySelector('.gatePanel')){
    e.preventDefault();app.querySelector('[data-do="exitGate"]').click();return;
  }
  if(!app.querySelector('.arena-shell')&&C.county.keyboard(e))return;
  if(e.key==='Escape'&&!popup.open&&C.locations.escape()){e.preventDefault();return}
  if(C.hotkeys?.handle?.(e))return;
  if(e.target.matches('input,select,textarea')||e.altKey||e.ctrlKey||e.metaKey||popup.open)return;
  if(e.key.toLowerCase()==='f')guard(fullscreen);
  if(e.key==='Escape'){if(U.playing())U.freeze();else if(U.s){U.bidId=U.listId=null;U.tactic=-1;if(U.s.phase==='yard')resetPlan()}if(U.s)render()}
};
window.render_game_to_text=()=>{
  if(C.opening.active())return JSON.stringify(C.opening.describe());
  if(!U.s)return '{"phase":"loading"}';
  const s=U.s,o=me(),m=U.fixture();
  return JSON.stringify({screen:U.tab,soundtrack:C.score.describe(),phase:s.phase,season:s.season,day:s.day,revision:s.revision,slot:U.slot,simulatedRivals:63,
    farm:o.farm,division:C.division(o.div),coins:o.coins,spendable:C.spendable(o),wins:o.wins,prestige:o.prestige,
    flock:o.roster.map(id=>{const b=s.birds[id];return {id,name:b.name,sex:b.sex,breed:C.breeds[b.breed||0][0],colorSet:C.plumes[b.breed||0][b.plume||0]||null,build:C.builds[b.build||0][0],mood:C.moods[C.mood(b)][0],habits:b.habits||'',skills:C.skills.map((_,i)=>C.total(b,i)),pep:b.pep,run:b.run,age:b.age}}),
    county:C.county.describe(),yard:U.tab==='yard'?C.yardScene.describe():null,location:C.locations.describe(),decision:s.phase==='yard'?U.plan:s.phase==='lineup'?U.tactic:null,course:C.courses[m.course],opponent:U.rival().farm,
    replay:U.playing()?{coordinates:'Percentages from top left on the oval, lane 1 inside and lane 2 outside',heat:$('heatlabel').textContent,signatures:(app.querySelector('.trackAction')?.dataset.signatures||'0/0').split('/').map(n=>C.signatures[+n]||null),score:$('score').textContent,x:[0,1].map(i=>$('runner'+i).style.left),y:[0,1].map(i=>$('runner'+i).style.top)}:null,
    auction:s.phase==='bid'?{sort:U.lotSort,hasPair:C.farmHasPair(s),target:U.pairBreed,pairs:C.pairLots(s,U.pairBreed).map(({bird,mate,breed,reserve})=>({bird,mate,breed,reserve}))}:null,
    farmBook:{heritageOpens:C.heritageOpens(s),marketStars:o.roster.filter(id=>C.marketEntry(s,s.birds[id])).map(id=>({id,...C.marketEntry(s,s.birds[id])})),board:C.board(s),pasture:o.pasture||[],relay:C.relay(s),shields:o.shields||0,stamps:o.stamps||0,cups:o.cups||0,projects:o.projects||[],discoveries:s.discoveries||{},pennants:C.pennants(s),series:s.series?.[C.opponent(m)]||null,rematch:s.runback?.season!==s.season,egg:U.tab==='nest'?C.breeds[U.egg][0]:null,eggPlan:s.eggPlan||null},
    olympics:U.wormCoach.describe(),
    gate:app.querySelector('.gatePanel')?U.callState():null,
    review:app.querySelector('.raceReview')?{impact:C.callImpact(C.recordFor(s,s.last)),tomorrow:U.scout(),marks:Object.fromEntries([...C.seasonMarks(s)].filter(([id])=>o.roster.includes(id)))}:null,
    text:(popup.open?popup:app).innerText.slice(0,1250),actions:[...(popup.open?popup:app).querySelectorAll('[data-do]:enabled')].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility==='visible').slice(0,45).map(el=>el.dataset.do)});
};
async function enterCareer(initial){
  let state=await C.storage.read(U.slot);
  const last=state?.savedAt;
  if(!state)state=await write(U.slot,C.create(freshSeed()),0);
  restore(state,U.slot,initial);
  welcome(last);
}
if(navigator.serviceWorker?.addEventListener){
  navigator.serviceWorker.addEventListener('message',e=>{
    if(e.data?.type==='AUDIO_CACHED'){
      toast(`Cached ${e.data.cached}/${e.data.total} audio tracks for offline play.`);
    }
  });
}
async function boot(){
  const ch=C.social?.parseChallengeUrl?.(location.hash||location.search);
  if(ch&&ch.seed){
    repairSlots.clear();
    profiles=await Promise.all([1,2,3].map(n=>C.storage.read(n).catch(()=>{repairSlots.add(n);return null})));
    const empty=profiles.findIndex(st=>!st);
    const slotIdx=empty>=0?empty+1:1;
    const active=profiles[U.slot-1]||null;
    C.opening.show(active,false);
    newFarm(slotIdx,ch);
    return;
  }
  if(route()||location.hash==='#/play')return enterCareer(true);
  const state=await C.storage.read(U.slot);
  C.opening.show(state,!U.prefs.opened&&location.hash!=='#/title');
}
boot().catch(e=>{
  app.innerHTML='<div class="loading">Could not open the farm. '+esc(e.message)+' '+btn('reload','Try again','gold')+'</div>';
  recovery(U.slot,e);
});
})();
