// Calls are untimed and saved before the birds move. Replaying a pull
// only changes the view, including at a semifinal or medal boundary.
(() => {
'use strict';
const C=CTL,U=C.ui,T=C.tug,G=C.tugField,{btn,esc,icon}=U;
const popup=document.getElementById('popup'),medals=['Gold','Silver','Bronze','4th place'];
const active=v=>v&&popup.open&&v.canvas.isConnected;
const pair=e=>e.field[0].runners.map(b=>b.id);
const names=team=>team.runners.map(b=>esc(U.s.birds[b.id].name)).join(' &amp; ');
const signed=n=>n>0?'+'+n:String(n);
const marks=n=>Math.abs(n)+(Math.abs(n)===1?' mark':' marks');
const position=n=>n?(n>0?'You lead by ':'Rivals lead by ')+marks(n):'Even';
const pulls=m=>m.pull>T.limit?'Decider':'Pull '+m.pull+' / '+T.limit;
const duration=2950;
let view,practice=0;
function records(){
  const {best,medals:counts}=T.records(U.s);
  return '<div class="wwMedals">'+icon('medal',18)+counts.map((v,i)=>medals[i]+' '+v).join(' · ')+
    (best?'<span>Best · '+best.names.map(esc).join(' &amp; ')+' · '+medals[best.place-1]+' · '+signed(best.score)+' net</span>':'')+'</div>';
}
function guide(){
  return '<details class="wwRules"><summary>Tug guide &amp; scoring</summary>'+
    '<p><b>Pull the ribbon left.</b> Reach the blue line three marks away or lead after five pulls. If the ribbon is centered, one extra pull decides it. Win the semifinal to pull for gold. Lose it and you play for bronze.</p>'+
    '<p>Each pair starts a match with 2 of 3 grip. <b>Brace</b> uses the anchor’s Forage and restores one grip. <b>Steady pull</b> uses both birds’ average Flair and keeps your grip. <b>Big heave</b> uses the lead’s Dash and spends two grip, even on a loss.</p>'+
    '<p>Brace counters a big heave. Steady pull counters a brace. Big heave counters a steady pull. A winning heave or a successful brace against a heave moves the ribbon two marks. Other wins move it one.</p>'+
    '<p>A counter adds 24 percentage points. Each point of skill difference shifts the odds by 4 points, up to 16. The buttons show your chance of winning this pull across the rival’s possible calls. Both teams commit before the pull.</p>'+
    '<p>Enter once per season for 1 Pep per bird. Skills lock at entry. Finish before the last lineup lock. Gold, silver and bronze earn 5, 3 and 1 prestige. Your best result goes by place, then the sum of your two finishing margins. Practice ends on exit.</p></details>';
}
function selection(v){
  const {e}=v;
  return U.olympicTip('tug')+
    U.pairPicker('tug',e.field[0],v.pick,['Lead','Anchor'])+
    U.olympicEntry('tug',pair(e),'tugEnter','tugPractice')+records();
}
function teams(v){
  const m=v.match,odds=!v.turn&&m.odds;
  return '<div class="mwSides twTeams">'+[0,m.right].map((id,i)=>{
    const team=v.e.field[id],grip=m.grip[i];
    return '<div class="mwSide'+(i?' theirs':'')+'"><b>'+(i?U.oname(team.owner):'You · '+names(team))+'</b><span>Grip '+grip+'/'+T.capacity+
      '<i aria-hidden="true">'+[1,2,3].map(n=>'<em class="'+(n<=grip?'full':'')+'"></em>').join('')+'</i></span>'+
      (i&&odds?'<small class="twForecast"><span class="mwLong">Likely to </span>'+odds.map((w,k)=>w?['brace','pull','heave'][k]+' <b>'+w+'%</b>':'').filter(Boolean).join(' · ')+'</small>':'')+(v.turn?'<small>'+T.calls[i?v.turn.b:v.turn.a]+'</small>':'')+'</div>';
  }).join('')+'</div>';
}
function change(t){
  const d=t.after-t.position;
  return (d>0?'You':'Rivals')+' gained '+marks(d);
}
function verdict(t){
  return (t.after>0?'You won by ':'Rivals won by ')+marks(t.after);
}
function feedback(v){
  const last=v.r.history.at(-1);
  if(!last)return 'Pull three marks left or lead after five pulls.';
  if(last.end)return (last.after>0?'Won':'Lost')+' the semifinal by '+marks(last.after)+' · Grip reset';
  if(v.match.pull>T.limit)return 'Level after five pulls · Next pull wins';
  return T.calls[last.a]+' vs '+T.calls[last.b]+' · '+change(last);
}
function coach(v){
  const {e,match:m}=v;
  if(!e.practice&&(U.readonly||U.stale||U.s.phase!=='yard'))return '<div class="wwFoot mwFoot">'+
    (U.stale?'Reload the latest save to continue.':U.readonly?'This tab is read-only.':U.s.day===8?'Tug of War closed for the season.':'Resume in the yard before lineup lock.')+
    btn('tugLineup','Try practice','outline')+'</div>';
  return '<div class="mwCalls">'+m.options.map(o=>{
      const note=o.legal?'Grip '+o.after+' left':'Needs 2 grip';
      const tip=['Beats a heave','Beats a brace','Beats a pull'][o.k];
      return btn('tugCall:'+o.k,'<b>'+o.label+'</b><strong>'+(o.legal?o.chance+'%':'Locked')+'</strong>'+
        '<small>'+(o.legal?tip:note)+'</small><small>'+(o.legal?note:'')+'</small>','mwCall',!o.legal,
        o.label+' · '+(o.legal?o.chance+'% chance to win this pull · ':'Locked · ')+note+' · '+tip);
    }).join('')+'</div><div class="wwFoot mwFoot" role="status">'+feedback(v)+'<small>'+
      (m.pull>T.limit?'One pull decides it. Grip won’t carry over.':m.grip[1]<2?'The rivals need 2 grip to heave.':position(m.position))+
      ' · '+(e.practice?'Practice':'Saved')+'</small></div>';
}
function scorecard(v){
  const {r,e}=v,place=r.places[0],order=[0,1,2,3].sort((a,b)=>r.places[a]-r.places[b]);
  const counters=r.history.filter(t=>T.counters(t.a,t.b));
  return '<div class="wwResult">'+icon('award',21)+medals[place-1]+' · '+signed(r.score)+' net '+(Math.abs(r.score)===1?'mark':'marks')+
    (e.practice?' · Practice':place<4?' · +'+T.awards[place-1]+' prestige':'')+'</div>'+
    '<div class="wwFoot">'+r.history.filter(t=>t.end).map(t=>t.title+' '+signed(t.after)).join(' · ')+
      (counters.length?' · Counters won '+counters.filter(t=>t.after>t.position).length+'/'+counters.length:' · No counters called')+'</div>'+
    '<div class="ocScores">'+order.map(i=>'<div class="wwScore '+(i?'':'wwYou')+'"><div><b>'+medals[r.places[i]-1]+' · '+
      (i?U.oname(e.field[i].owner):'You')+'</b></div><small>'+names(e.field[i])+'</small></div>').join('')+'</div>'+
    '<div class="wwButtons">'+btn('tugLineup','Choose a pair','outline')+btn('close','Done','green')+'</div>'+records();
}
function log(v){
  const {e,r}=v,farm=i=>i?U.oname(e.field[i].owner):'You';
  const match=m=>'<div class="twFixture"><b>'+m.title+'</b> · '+farm(m.winner)+' beat '+farm(m.loser)+' by '+marks(m.position)+'</div>';
  return '<details class="wwRules twLog"><summary>Bracket &amp; replays</summary>'+
    e.field.map((team,i)=>'<div class="wwTeam">'+farm(i)+' · '+names(team)+'</div>').join('')+
    (r.matches.length?r.matches.map(match).join(''):'<p>Semifinals · You vs '+farm(1)+' · '+farm(2)+' vs '+farm(3)+'</p>')+
    r.history.map((t,n)=>'<div class="ocLogHead"><b>'+t.title+' · '+pulls(t)+'</b>'+
      btn('tugReplay:'+n,U.prefs.calm?'View pull':'Replay','outline')+'</div><div class="twSplit">'+
      T.calls[t.a]+' vs '+T.calls[t.b]+' · '+change(t)+' · '+(t.end?verdict(t):position(t.after))+'</div>').join('')+'</details>';
}
const verbs=['a brace','a steady pull','a big heave'],top=text=>text[0].toUpperCase()+text.slice(1);
const gain=t=>{const d=t.after-t.position,n=Math.abs(d);return (d>0?'You gain ':'Rivals gain ')+(n===1?'a mark':n+' marks')};
function playback(v){
  const t=v.turn,[won,lost]=t.after>t.position?[t.a,t.b]:[t.b,t.a];
  return U.clipPanel(v,t.a===t.b?'Both teams call '+verbs[t.a]:top(verbs[won])+(T.counters(won,lost)?' beats ':' holds out against ')+verbs[lost],'','tugSkip','Back to bracket');
}
function show(e,{select=false,pick,play,replay=false}={}){
  const r=T.replay(U.s,e),turn=r.history[play],final=r.done&&!turn;
  const match=turn||r.current||r.history.at(-1);
  const v=view={e,r,turn,final,select,pick,replay,match,elapsed:0,still:!!turn&&U.prefs.calm};
  const headline=select?'Pairs':final?'Results':(replay?'Replay · ':e.practice?'Practice · ':'')+match.title+' · '+pulls(match);
  v.canvas=U.mownDialog({cls:'tugWar',mode:select?'pick':final?'done':turn?'play':'coach',key:'tug',headline,
    label:'Tug of War · '+headline+' · Your team pulls left',
    field:select||final?'':teams(v)+(turn?playback(v):coach(v)),sheet:select?selection(v):final?scorecard(v):'',
    more:turn?'':'<div class="twDetails">'+log(v)+guide()+'</div>',entry:e,at:match.pull-1,of:5,match:match.title,replay});
  if(turn&&!replay&&r.places)v.ending=()=>U.tallyRows(e,r.places,i=>[[1,.78,.56,.36][r.places[i]-1],medals[r.places[i]-1]]);
  if(turn){
    v.ticker=popup.querySelector('.wwSkip span');
  }
  const target=select?(pick==null?'tugSwap':'tugChoose:'+pair(e)[pick]):turn?'tugSkip':final?'close':'tugCall:1';
  (popup.querySelector('[data-do="'+target+'"]')||popup.querySelector('[data-do="close"]')).focus({preventScroll:true});
  U.playClip('tug',v,duration,paint,finish,140);
  C.a11y?.announce('Tug of War · '+headline+' · '+(final?medals[r.places[0]-1]:select?popup.querySelector('.wwIntro').textContent:
    position(turn&&v.still?turn.after:match.position)+' · '+(turn?v.ticker.textContent:feedback(v))));
}
function paint(v){
  const {phase}=v;
  v.field=G.paint(v.canvas,v,phase);
  if(!v.turn)return;
  const t=v.turn,settled=phase>=.76;
  if(v.settled!==settled){
    v.settled=settled;
    v.grip=t.grip.map((g,i)=>settled?Math.min(T.capacity,g-T.cost[i?t.b:t.a]):g);
    popup.querySelectorAll('.twTeams span').forEach((meter,i)=>{
      meter.firstChild.textContent='Grip '+v.grip[i]+'/'+T.capacity;
      meter.querySelectorAll('em').forEach((pip,j)=>pip.classList.toggle('full',j<v.grip[i]));
    });
  }
  v.ticker.textContent=settled?(t.end?verdict(t):gain(t)):
    (phase<.34?['Anchor digs in','Pull together','Lead winds up']:['Hold the line','Pull together','Heave!'])[t.a];
}
// The last call ends the event, whether or not anybody watched it happen.
function ride(v){
  if(v.replay||!v.r.places)return;
  const m=v.r.matches.find(m=>m.title==='Gold match');
  U.coachHome('tug',v.e,v.r.places,null,[m.winner,m.loser].map(i=>U.s.owners[v.e.field[i].owner].farm).join(' beat ')+' in the gold match.');
}
function finish(v){
  show(v.e);ride(v);
  if(v.replay){
    const log=popup.querySelector('.twLog');
    log.open=true;log.querySelector('[data-do="tugReplay:'+v.r.history.indexOf(v.turn)+'"]').focus();
  }
}
function lineup(ids,pick){
  show(T.draw(U.s,ids),{select:true,pick});
}
const suggested=()=>T.pairFor(U.s,0).map(b=>b.id);
function open(){
  if(U.s.board?.tug)return show(U.s.board.tug);
  lineup(suggested());
}
async function act(action,key,commit){
  const v=view;
  if(!active(v))return;
  if(action==='tugSkip')return finish(v);
  if(action==='tugReplay'){
    if(!v.r.history[+key])return;
    return show(v.e,{play:+key,replay:true});
  }
  if(action==='tugLineup')return lineup(suggested());
  if(['tugSwap','tugPick','tugChoose'].includes(action))return U.pickPair(action,key,pair(v.e),v.pick,lineup);
  if(action==='tugPractice')return show(T.draw(U.s,pair(v.e),++practice));
  if(action==='tugEnter'){
    if(U.s.phase!=='yard'||U.readonly||U.stale)return;
    await commit(action,{pair:pair(v.e)});
    if(active(v))show(U.s.board.tug);
    return;
  }
  if(v.turn||v.select||!v.match.options?.[+key]?.legal)return;
  const fields={round:v.e.calls.length,k:+key};
  let next;
  if(v.e.practice)next=T.next(U.s,v.e,fields).updated;
  else{
    if(U.s.phase!=='yard'||U.readonly||U.stale)return;
    await commit(action,fields);
    if(!active(v))return;
    next=U.s.board.tug;
  }
  if(U.prefs.instant||U.prefs.calm){show(next);return ride(view)}
  show(next,{play:fields.round});
}
function describe(){
  const v=view;
  if(!active(v))return;
  const {e,r,match:m,turn,select,final,field}=v;
  return {event:'Tug of War',mode:select?'selection':turn?v.replay?'replay':'playing':final?'results':'coach',
    practice:!!e.practice,match:m.title,rival:m.right,pull:m.pull,limit:T.limit,goal:T.goal,
    grip:final?null:v.grip||m.grip,odds:turn||final||select?null:m.odds,
    options:turn||select||final?[]:m.options,calls:e.calls,places:final?r.places:null,
    field:e.field.map(team=>({owner:team.owner,runners:team.runners.map(b=>({...b,name:U.s.birds[b.id].name}))})),
    history:r.history.map(({title,pull,a,b,position,after,end})=>({title,pull,a,b,position,after,end})),matches:r.matches,
    coordinates:'Field units, x right and y down. Positive marks pull left. Calls 0 brace, 1 steady, 2 heave. Odds in percent.',
    ...field};
}
popup.addEventListener('close',()=>{
  if(popup.open||!view)return;
  if(view.canvas.isConnected&&document.activeElement===document.body)document.querySelector('#app [data-do="olympics"]')?.focus({preventScroll:true});
  view=null;
});
U.tugCoach={open,act,describe};
})();
