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
  return '<div class="mwRoute" role="group" aria-label="Legs">'+R.legs.map((label,n)=>'<span class="'+(n<v.n?'passed':n===v.n?'current':'')+'" title="'+label+'">'+
    (n<v.n?'✓ ':n+1+' ')+name(team,n)+'</span>').join('')+'</div>';
}
function scores(v){
  const {e,r,times}=v,order=[0,1,2,3].sort((a,b)=>r.places[a]-r.places[b]),lead=Math.min(...times);
  return '<div class="ocScores">'+order.map(i=>
    '<div class="wwScore '+(i?'':'wwYou')+'"><div>'+seat(i)+'<b>'+teamName(e.field[i])+'</b></div>'+
      '<small>'+medals[r.places[i]-1]+' · '+seconds(times[i])+(times[i]>lead?' · +'+seconds(times[i]-lead):'')+'</small></div>').join('')+'</div>';
}
function caps(v){
  const {e,r,n,turn}=v,team=e.field[0],pressure=r.pressure[0];
  const note=turn||!n?R.legs[n]:pressure>0?'Fast approach · Harder pass':pressure<0?'Calm approach · Easier pass':'Steady approach';
  return U.mownClock({who:n?name(team,n-1)+' → '+name(team,n):name(team,0),note,rivals:e.field.map(t=>name(t,n)),times:v.times,seconds,route:turn?'':route(v)});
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
function result(v){
  const {e,r}=v,team=e.field[0],place=r.places[0],tie=r.places.filter(p=>p===place).length>1;
  const splits=r.history.map(t=>t.splits[0]),faults=splits.filter(p=>p.fault).length;
  const clean=splits.slice(1).filter(p=>!p.fault).length;
  return '<div class="wwResult">'+icon('award',21)+(tie?'Joint ':'')+medals[place-1]+' · '+seconds(r.times[0])+
    (e.practice?' · Practice':place<4?' · +'+R.awards[place-1]+' prestige':'')+'</div>'+
    '<div class="wwFoot">'+teamName(team)+' · '+clean+'/3 clean passes · Penalties '+seconds(faults*R.penalty)+
      (r.ready[0]?' · Whistle unused':' · Whistle on leg '+(1+splits.findIndex(p=>p.whistle)))+'</div>'+scores(v)+
    '<div class="wwButtons">'+btn('relayLineup','Choose a pair','outline')+btn('close','Done','green')+'</div>'+records();
}
function coaching(v){
  const {e,r,n,turn,whistle}=v,team=e.field[0];
  if(turn){
    const call=turn.splits[0];
    return caps(v)+U.clipPanel(v,(n?name(team,n-1)+' → '+name(team,n):name(team,0))+' · '+esc(call.label)+(call.whistle?' · Whistle':''),'','relaySkip','Back to splits');
  }
  if(v.locked)return caps(v)+'<div class="wwFoot mwFoot">'+
    (U.stale?'Reload the latest save to continue.':U.readonly?'This tab is read-only.':U.s.day===8?'Relay closed for the season.':'Resume before the next lineup lock.')+
    btn('relayLineup','Try practice','outline')+'</div>';
  const base=whistle?R.options(team,n,r.pressure[0]):null;
  const tip=n?'Last leg · '+summary(r.history[n-1].splits[0],n-1):'A slip or a dropped baton costs '+seconds(R.penalty)+'.';
  return caps(v)+'<div class="mwCalls">'+v.options.map(p=>{
      const risk=!p.risk?'No risk':base&&p.k?base[p.k].risk+'% → '+p.risk+'% drop':p.risk+'% '+(n?'drop':'slip');
      const skill=C.skills[p.skill]+' '+team.runners[n%2].skills[p.skill];
      return btn('relayRaceCall:'+p.k,'<b>'+esc(p.label)+'</b><strong>~'+seconds(p.time)+'</strong><small>'+risk+'</small><small>'+skill+'</small>','mwCall',false,
        p.label+' · about '+seconds(p.time)+' · '+risk+' · '+skill);
    }).join('')+(n?btn('relaySignal','<b>Whistle</b><small>'+(whistle?'On':r.ready[0]?'Use it':'Used')+'</small>','mwCall mwPick',!r.ready[0],
      r.ready[0]?'Whistle · Steadies one moving handoff':'Whistle · Used'):'')+'</div>'+
    '<div class="wwFoot mwFoot" role="status">'+(whistle?'The whistle steadies a moving pass.':tip)+'<small>'+
      (whistle?'Stop &amp; pass saves it':n?'A calm leg makes the next pass easier':'A fast leg makes the next pass harder')+' · '+(e.practice?'Practice':'Saved')+'</small></div>';
}
function show(e,{select=false,pick,play,replay=false,whistle=false}={}){
  const r=R.replay(U.s,e),turn=r.history[play],final=r.done&&!turn,n=turn?play:r.round;
  const options=select||turn||final?[]:R.options(e.field[0],n,r.pressure[0],whistle);
  const v=view={e,r,n,turn,final,select,pick,whistle,options,replay,elapsed:0,still:!!turn&&U.prefs.calm,times:turn?turn.before:r.times};
  v.locked=!e.practice&&(U.readonly||U.stale||U.s.phase!=='yard');
  const headline=select?'Pairs':final?'Podium':(replay?'Replay · ':e.practice?'Practice · ':'')+R.legs[n]+' · '+(n+1)+' / 4';
  v.canvas=U.mownDialog({cls:'relayRace',mode:select?'pick':final?'done':turn?'play':'coach',key:'relayRace',headline,
    label:'Relay Race · '+headline+' · Your pair runs on the outside of the loop',
    field:select||final?'':coaching(v),sheet:select?selection(v):final?result(v):'',more:turn?'':(select?'':log(v))+guide(),entry:e,at:n,of:4,replay});
  if(turn&&!replay&&r.done)v.ending=()=>U.tallyRows(e,r.places,i=>[U.clockShare(r.times,i),seconds(r.times[i])]);
  if(turn){
    v.ticker=popup.querySelector('.wwSkip span');
    v.first=Math.min(...turn.before);v.span=Math.max(...turn.totals)-v.first;
  }
  const signal=popup.querySelector('[data-do="relaySignal"]');
  signal?.setAttribute('aria-pressed',String(whistle));
  const target=select?(pick==null?'relaySwap':'relayChoose:'+e.field[0].runners[pick].id):turn?'relaySkip':final?'close':'relayRaceCall:1';
  (popup.querySelector('[data-do="'+target+'"]')||popup.querySelector('[data-do="close"]')).focus({preventScroll:true});
  C.a11y?.announce('Relay Race · '+headline+' '+(popup.querySelector('.wwResult,.wwTicker,.wwIntro,.wwFoot')?.textContent||''));
  U.playClip('relayRace',v,4350,paint,finish,120);
}
function paint(v){
  const {phase}=v;
  v.actors=G.paint(v.canvas,v,phase);
  if(!v.turn)return;
  const split=v.turn.splits[0],{action,signal}=v.actors[0];
  v.ticker.textContent=action==='finish'?summary(split,v.n):action==='fault'?(v.n?'Dropped baton':'Slip')+' +'+seconds(R.penalty):
    signal?'Whistle!':action==='pass'?(v.actors[0].recovered?'Picked up':'Handoff!'):
    v.clock<v.turn.before[0]?name(v.e.field[0],v.n-1)+' is on the way':seconds(Math.floor(v.clock));
}
// The last call ends the event, whether or not anybody watched it happen.
function ride(v){
  if(v.replay||!v.r.done)return;
  U.coachHome('relayRace',v.e,v.r.places,i=>seconds(Math.abs(v.r.times[i]-v.r.times[0])));
}
function finish(v){
  show(v.e,{whistle:v.whistle});ride(v);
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
  if(U.prefs.instant||U.prefs.calm){show(next);return ride(view)}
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
    units:'Time in tenths of a second. Risk in percent.',coordinates:'Field units, x right and y down. Along is the share of the leg covered. Lane 1 is outermost.',actors:v.actors};
}
popup.addEventListener('close',()=>{
  if(popup.open||!view)return;
  if(view.canvas.isConnected&&document.activeElement===document.body)document.querySelector('#app [data-do="olympics"]')?.focus({preventScroll:true});
  view=null;
});
U.relayCoach={open,act,describe};
})();
