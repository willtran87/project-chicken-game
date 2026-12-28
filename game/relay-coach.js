// The game pauses between legs. The manager chooses the pace and exchange,
// while the two runners carry the baton and react to the whistle themselves.
(() => {
'use strict';
const C=CTL,U=C.ui,R=C.relayRace,G=C.relayField,{esc,btn,icon}=U;
const popup=document.getElementById('popup'),{seconds}=R;
const medals=['Gold','Silver','Bronze','4th place'];
const alive=v=>v&&popup.open&&v.canvas.isConnected;
const name=(team,j)=>esc(U.s.birds[team.runners[j%2].id].name);
const teamName=team=>name(team,0)+' &amp; '+name(team,1);
const seat=i=>'<b class="wwSeat" style="background:'+G.colours[i]+'">'+(i+1)+'</b>';
const pairOf=e=>e.field[0].runners.map(b=>b.id);
let view,practice=0;
function records(){
  const {best,medals:counts}=R.records(U.s);
  return '<div class="wwMedals">'+icon('medal',18)+counts.map((v,i)=>medals[i]+' '+v).join(' · ')+
    (best?'<span>Best · '+best.names.map(esc).join(' &amp; ')+' · '+seconds(best.score)+'</span>':'')+'</div>';
}
function guide(){
  return '<details class="wwRules"><summary>Relay guide &amp; scoring</summary>'+
    '<p><b>Two birds, four legs.</b> The lead runs bends 1 and 3 using Flair. The anchor runs straights 2 and 4 using Dash. Both carry the baton twice. Each team keeps its lead or deficit across legs.</p>'+
    '<p>Set the opening pace. At each exchange, the passer’s Flair and receiver’s Forage help them hold the baton. A quick leg puts pressure on the next pass. A cautious leg settles the team.</p>'+
    '<p>Use your whistle for one moving handoff. It cuts the chance of a drop by up to '+R.whistleBonus+' percentage points. A slip at the start or a dropped baton costs '+seconds(R.penalty)+'. Clean estimates vary by up to 0.2 s.</p>'+
    '<p>Lowest total time wins. Ties share a place. Gold, silver and bronze earn 5, 3 and 1 prestige. Enter once per season for 1 Pep per runner. Skills lock at entry. Finish before the last lineup lock. Practice ends on exit. The Olympic relay is separate from the Relay Shield.</p></details>';
}
function selection(v){
  const {e,pick}=v,team=e.field[0];
  return U.olympicTip('relayRace')+
    U.pairPicker('relay',team,pick,['Lead · 1 &amp; 3','Anchor · 2 &amp; 4'])+
    U.olympicEntry('relayRace',pairOf(e),'relayRaceEnter','relayPractice')+records();
}
function route(v){
  const team=v.e.field[0];
  return '<div class="rrRoute">'+R.legs.map((label,n)=>'<div class="'+(n<v.n?'passed':!v.select&&n===v.n?'current':'')+'">'+
    '<span>'+(n<v.n?'✓ ':n+1+' ')+name(team,n)+'</span><small>'+label+'</small></div>').join('')+'</div>';
}
function scores(v){
  const {e,r,final,times,n}=v,lead=Math.min(...times),order=[0,1,2,3];
  if(final)order.sort((a,b)=>r.places[a]-r.places[b]);
  return '<div class="ocScores">'+order.map(i=>{
    const team=e.field[i],gap=times[i]-lead;
    const standing=final?medals[r.places[i]-1]:!times[i]?'Ready':gap?'+'+seconds(gap):'Leader';
    return '<div class="wwScore '+(i?'':'wwYou')+'"><div>'+seat(i)+'<b>'+(final?teamName(team):(i?'':'You · ')+name(team,n))+
      '</b></div><small>'+seconds(times[i])+' <span>'+standing+'</span></small></div>';
  }).join('')+'</div>';
}
function summary(p,n){
  return seconds(p.duration)+(p.fault?' · '+(n?'Dropped baton':'Slipped')+' +'+seconds(R.penalty):n?' · Clean pass':' · Clean start');
}
function log(v){
  return '<details class="wwRules rrLog"><summary>Pairs, splits &amp; replays</summary>'+
    v.e.field.map((team,i)=>'<div class="wwTeam">'+seat(i)+' '+U.oname(team.owner)+' · '+teamName(team)+'</div>').join('')+
    v.r.history.map((t,n)=>'<div class="ocLogHead"><b>'+(n+1)+' · '+R.legs[n]+'</b>'+
      btn('relayReplay:'+n,U.prefs.calm?'View finish':'Replay','outline')+'</div>'+
      t.splits.map((p,i)=>'<div class="ocLine">'+seat(i)+' <b>'+name(v.e.field[i],n)+'</b> '+esc(p.label)+
        (p.whistle?' · Whistle':'')+(p.fault?' <strong>+'+seconds(R.penalty)+'</strong>':'')+
        '<span>'+seconds(p.duration)+'</span></div>').join('')).join('')+'</details>';
}
function coaching(v){
  const {e,r,n,turn,final,whistle}=v,team=e.field[0];
  if(final){
    const place=r.places[0],tie=r.places.filter(p=>p===place).length>1;
    const splits=r.history.map(t=>t.splits[0]),faults=splits.filter(p=>p.fault).length;
    const clean=splits.slice(1).filter(p=>!p.fault).length;
    return '<div class="wwResult">'+icon('award',21)+(tie?'Joint ':'')+medals[place-1]+' · '+seconds(r.times[0])+
      (e.practice?' · Practice':place<4?' · +'+R.awards[place-1]+' prestige':'')+'</div>'+
      '<div class="wwFoot">'+teamName(team)+' · '+clean+'/3 clean passes · Penalties '+seconds(faults*R.penalty)+
        (r.ready[0]?' · Whistle unused':' · Whistle on leg '+(1+splits.findIndex(p=>p.whistle)))+'</div>'+
      '<div class="wwButtons">'+btn('relayLineup','Choose a pair','outline')+btn('close','Done','green')+'</div>'+records();
  }
  const teamLine=n?name(team,n-1)+' → '+name(team,n):name(team,0)+' · Opening pace';
  if(turn){
    const call=turn.splits[0];
    return U.clipPanel(v,teamLine+' · '+esc(call.label)+(call.whistle?' · Whistle':''),'','relaySkip','Back to splits');
  }
  if(!e.practice&&(U.readonly||U.stale||U.s.phase!=='yard'))return '<div class="wwFoot">'+
    (U.stale?'Reload the latest save to continue.':U.readonly?'This tab is read-only.':U.s.day===8?'Relay closed for the season.':'Resume before the next lineup lock.')+'</div>'+
    btn('relayLineup','Try practice','outline wide');
  const signal=n?btn('relaySignal',icon('wind',17)+(whistle?'Whistle on':r.ready[0]?'Use whistle ×1':'Whistle used'),
    whistle?'gold':'outline',!r.ready[0]):'';
  const pressure=r.pressure[0];
  const line=n?(pressure>0?'Fast approach · Higher risk':pressure<0?'Calm approach · Lower risk':'Steady approach'):'Faster starts put pressure on the first handoff.';
  const tip=n?'Last leg · '+summary(r.history[n-1].splits[0],n-1):'A slip or dropped baton adds '+seconds(R.penalty)+'.';
  const base=whistle?R.options(team,n,pressure):null;
  const risk=p=>base&&p.k?base[p.k].risk+'% → '+p.risk+'%':p.risk+'% '+(n?'drop':'slip')+' risk';
  return '<div class="rrStage"><div><b>'+teamLine+'</b><small>'+line+'</small></div>'+signal+'</div>'+
    '<div class="ocCalls">'+v.options.map(p=>btn('relayRaceCall:'+p.k,
      '<b>'+esc(p.label)+'</b><strong>~'+seconds(p.time)+'</strong><small>'+risk(p)+'</small>',
      'outline')).join('')+'</div>'+
    '<div class="wwFoot" role="status">'+(whistle?'Drop risk before → after whistle. Stop &amp; pass saves it.':tip)+' · '+(e.practice?'Practice':'Calls saved')+'</div>';
}
function show(e,{select=false,pick,play,replay=false,whistle=false}={}){
  const r=R.replay(U.s,e),turn=r.history[play],final=r.done&&!turn,n=turn?play:r.round;
  const options=select||turn||final?[]:R.options(e.field[0],n,r.pressure[0],whistle);
  const v=view={e,r,n,turn,final,select,pick,whistle,options,replay,elapsed:0,still:!!turn&&U.prefs.calm,times:turn?turn.before:r.times};
  const headline=select?'Pairs':final?'Podium':(replay?'Replay ':e.practice?'Practice ':'Leg ')+(n+1)+' / 4';
  U.olympicDialog(
    '<section class="relayRace"><div class="wwTitle">'+U.olympicTitle('relayRace')+'<div>'+headline+'</div></div>'+
    '<div class="rrTrack"><canvas width="'+G.width*2+'" height="'+(G.height+(turn?C.obstacleField.lens:0))*2+'" aria-label="Relay Race · '+headline+' · Your pair runs in lane 1"></canvas>'+
    (final||turn?'':route(v))+'</div><div class="ocPanel">'+(select?selection(v):(turn?'':scores(v))+coaching(v))+
    (turn?'':'<div class="rrDetails">'+(select?'':log(v))+guide()+'</div>')+'</div></section>');
  v.canvas=popup.querySelector('.rrTrack canvas');
  if(turn){
    v.ticker=popup.querySelector('.wwSkip span');
    v.first=Math.min(...turn.before);v.span=Math.max(...turn.totals)-v.first;
  }
  const signal=popup.querySelector('[data-do="relaySignal"]');
  signal?.setAttribute('aria-pressed',String(whistle));
  const target=select?(pick==null?'relaySwap':'relayChoose:'+e.field[0].runners[pick].id):turn?'relaySkip':final?'close':'relayRaceCall:1';
  (popup.querySelector('[data-do="'+target+'"]')||popup.querySelector('[data-do="close"]')).focus({preventScroll:true});
  C.a11y?.announce('Relay Race · '+headline+' '+(popup.querySelector('.rrStage,.wwResult,.wwTicker,.wwIntro,.wwFoot')?.textContent||''));
  U.playClip('relayRace',v,4350,paint,finish,120);
}
function paint(v){
  const {phase}=v;
  v.actors=G.paint(v.canvas,v,phase);
  if(!v.turn)return;
  const split=v.turn.splits[0],{action,signal}=v.actors[0];
  v.ticker.textContent=action==='finish'?summary(split,v.n):action==='fault'?(v.n?'Dropped baton':'Slip')+' +'+seconds(R.penalty):
    signal?'Whistle · Ready to pass':action==='pass'?(v.actors[0].recovered?'Recovering baton':'Handoff'):
    v.clock<v.turn.before[0]?'Waiting for our runner…':'Clock · '+seconds(Math.floor(v.clock));
}
function finish(v){
  if(!v.replay&&v.r.done&&v.r.places[0]===1)C.soundscape?.stinger('milestone-chime');
  show(v.e,{whistle:v.whistle});
  if(v.replay){
    const log=popup.querySelector('.rrLog');
    log.open=true;log.querySelector('[data-do="relayReplay:'+v.n+'"]').focus();
  }
}
function lineup(pair,pick){
  show(R.draw(U.s,pair),{select:true,pick});
}
function open(){
  if(U.s.board?.relayRace)return show(U.s.board.relayRace);
  lineup(R.pairFor(U.s,0).map(b=>b.id));
}
async function act(action,key,commit){
  const v=view;
  if(!alive(v))return;
  const pair=pairOf(v.e);
  if(action==='relaySkip')return finish(v);
  if(action==='relayReplay'){
    if(!v.r.history[+key])return;
    return show(v.e,{play:+key,replay:true,whistle:v.whistle});
  }
  if(action==='relayLineup')return lineup(R.pairFor(U.s,0).map(b=>b.id));
  if(['relaySwap','relayPick','relayChoose'].includes(action))return U.pickPair(action,key,pair,v.pick,lineup);
  if(action==='relayPractice')return show(R.draw(U.s,pair,++practice));
  if(action==='relayRaceEnter'){
    if(U.s.phase!=='yard'||U.readonly||U.stale)return;
    await commit(action,{pair});
    if(alive(v))show(U.s.board.relayRace);
    return;
  }
  if(action==='relaySignal'){
    if(v.turn||v.select||v.final||!v.n||!v.r.ready[0])return;
    return show(v.e,{whistle:!v.whistle});
  }
  if(v.turn||v.select||!v.options[+key])return;
  const fields={round:v.n,k:+key,whistle:v.whistle&&+key!==0};
  let next;
  if(v.e.practice)next=R.next(U.s,v.e,fields).updated;
  else{
    if(U.s.phase!=='yard'||U.readonly||U.stale)return;
    await commit(action,fields);
    if(!alive(v))return;
    next=U.s.board.relayRace;
  }
  if(U.prefs.instant||U.prefs.calm)return show(next);
  show(next,{play:v.n});
}
function describe(){
  const v=view;
  if(!alive(v))return;
  const {e,r,n,final,turn,select}=v;
  return {event:'Relay Race',mode:select?'selection':turn?v.replay?'replay':'playing':final?'results':'coach',
    practice:!!e.practice,round:Math.min(n+1,R.rounds),rounds:R.rounds,legs:R.legs,
    field:e.field.map((team,i)=>({lane:i+1,owner:team.owner,runners:team.runners.map(b=>({...b,name:U.s.birds[b.id].name}))})),
    calls:e.calls.slice(0,n+Number(!!turn)),times:v.times,places:final?r.places:null,
    whistle:v.whistle,whistleReady:r.ready[0],options:v.options,splits:r.history.slice(0,n).map(t=>t.splits),
    units:'Time in tenths of a second. Risk in percent.',coordinates:'500 × '+(v.canvas.height/2)+', top left, x right and y down. Lane 1 at y=187. Close-up below the lanes during playback.',actors:v.actors};
}
popup.addEventListener('close',()=>{
  if(popup.open||!view)return;
  if(view.canvas.isConnected&&document.activeElement===document.body)document.querySelector('#app [data-do="olympics"]')?.focus({preventScroll:true});
  view=null;
});
U.relayCoach={open,act,describe};
})();
