// Coaching stops the clock. A replay reads the same settled splits as the
// scorecard, whether a stage was watched, skipped or resumed after a reload.
(() => {
'use strict';
const C=CTL,U=C.ui,O=C.obstacles,G=C.obstacleField,{esc,btn,icon,skillIcon}=U;
const popup=document.getElementById('popup'),seconds=O.seconds;
const medals=['Gold','Silver','Bronze','4th place'];
const name=(e,i)=>esc(U.s.birds[e.field[i].id].name);
const alive=v=>v&&popup.open&&v.canvas.isConnected;
const stats=skills=>skills.map((val,i)=>skillIcon(i,15)+' '+val).join(' ');
const seat=i=>'<b class="wwSeat" style="background:'+G.colours[i]+'">'+(i+1)+'</b>';
let view,practice=0;
function records(){
  const {best,medals:counts}=O.records(U.s);
  return '<div class="wwMedals">'+icon('medal',18)+counts.map((n,i)=>medals[i]+' '+n).join(' · ')+
    (best?'<span>Best · '+esc(best.name)+' '+seconds(best.score)+'</span>':'')+'</div>';
}
function guide(){
  return '<details class="wwRules"><summary>Course guide &amp; scoring</summary>'+
    '<p><b>Five timed stages.</b> All four birds start each section together. The shortest total time wins. Tied totals share a place. Take as long as you like at each checkpoint.</p>'+
    '<p><b>Stamina</b> starts at 2 out of 3. The safe route restores one, the middle tactic holds it steady and pushing spends one. Select a later stage on the course strip to scout its tactics before you commit.</p>'+
    '<p>Each estimate uses the skill shown, fixed at entry on neutral ground. A clean run may vary by 0.2 seconds. Risk is the chance of a stumble, which adds 2 seconds to the split.</p>'+
    '<p>Enter once per season for 1 Pep. Finish before the last lineup lock. Gold earns 5 prestige, silver 3 and bronze 1. Practice ends when you close it or switch events.</p></details>';
}
function course(v){
  const n=v.select?-1:v.n;
  return '<div class="ocRoute" aria-label="Course order">'+O.stages.map((s,i)=>{
    const label=(i<n?'✓ ':i+1+' ')+s.short;
    if(!v.turn&&!v.select&&i>=n&&i!==v.scout&&(i>n||v.scout!=null)){
      return btn('obstacleScout:'+i,label,i===n?'current':'',false,(i===n?'Back to ':'Scout ')+s.name);
    }
    return '<span class="'+(i===v.scout?'scouting':i<n?'passed':i===n?'current':'')+'">'+label+'</span>';
  }).join('')+'</div>';
}
function selection(e){
  const s=U.s,id=e.field[0].id;
  const choices=U.me().roster.map(k=>{
    const b=s.birds[k],ratings=O.stats(b);
    return btn('obstacles:'+k,C.chicken(b)+'<span><strong>'+esc(b.name)+'</strong><small>'+b.pep+' Pep</small>'+
      '<small>'+stats(ratings)+'</small></span>',id===k?'gold':'outline',false,
      b.name+' · '+b.pep+' Pep · '+ratings.map((v,i)=>C.skills[i]+' '+v).join(', ')+(k===id?' · Selected':''));
  }).join('');
  return U.olympicTip('obstacles')+
    '<div class="wwPick">'+choices+'</div>'+U.olympicEntry('obstacles',[id],'obstacleEnter:'+id,'obstaclePractice:'+id)+records();
}
function scores(v){
  const {e,r,final,times}=v,order=[0,1,2,3],lead=Math.min(...times);
  if(final)order.sort((a,b)=>r.places[a]-r.places[b]);
  return '<div class="ocScores">'+order.map(i=>{
    const gap=times[i]-lead,standing=final?medals[r.places[i]-1]:!times[i]?'Ready':gap?'+'+seconds(gap):'Leader';
    return '<div class="wwScore '+(i?'':'wwYou')+'"><div>'+seat(i)+'<b>'+(i?'':'You · ')+name(e,i)+'</b></div>'+
      '<small>'+seconds(times[i])+' <span>'+standing+'</span></small></div>';
  }).join('')+'</div>';
}
function recap(split){
  return split.label+' · '+seconds(split.duration)+(split.stumble?' including a 2 s stumble':' clean');
}
function log(v){
  const {e,r}=v;
  return '<details class="wwRules ocLog"><summary>Teams, splits &amp; replays</summary>'+
    e.field.map(({owner,skills},i)=>'<div class="wwTeam">'+seat(i)+' '+name(e,i)+' · '+U.oname(owner)+'<span>'+stats(skills)+'</span></div>').join('')+
    r.history.map((t,n)=>'<div class="ocLogHead"><b>'+(n+1)+' · '+O.stages[n].name+'</b>'+
      btn('obstacleReplay:'+n,U.prefs.calm?'View finish':'Replay','outline')+'</div>'+
      t.splits.map((p,i)=>'<div class="ocLine">'+seat(i)+' <b>'+name(e,i)+'</b> '+p.label+
        (p.stumble?' <strong>+2 s</strong>':'')+' <span>'+seconds(p.duration)+'</span></div>').join('')).join('')+'</details>';
}
function coaching(v){
  const {e,r,turn,n,final}=v,last=r.history.at(-1)?.splits[0];
  if(final){
    const place=r.places[0],tie=r.places.filter(p=>p===place).length>1;
    const falls=r.history.filter(t=>t.splits[0].stumble).length;
    const clean=O.rounds-falls;
    return '<div class="wwResult">'+icon('award',22)+(tie?'Joint ':'')+medals[place-1]+' · '+seconds(r.times[0])+
      (e.practice?' · Practice':place<4?' · +'+O.awards[place-1]+' prestige':'')+'</div>'+
      '<div class="wwFoot">'+clean+' of '+O.rounds+' clean · Penalties '+seconds(falls*O.penalty)+' · '+r.stamina[0]+' stamina left</div><div class="wwButtons">'+
      btn('obstacles:'+e.field[0].id,'Try practice','outline')+btn('close','Done','green')+'</div>'+records();
  }
  const stage=O.stages[v.scout??n];
  if(turn){
    const p=turn.splits[0];
    return U.clipPanel(v,stage.name+' · '+name(e,0)+' · '+p.label,'','obstacleSkip','Back to splits');
  }
  if(!e.practice&&(U.readonly||U.stale||U.s.phase!=='yard'))return '<div class="wwFoot">'+
    (U.stale?'Reload the latest save to continue.':U.readonly?'This tab is read-only.':U.s.day===8?'Medal event closed for this season.':'Resume in the yard before lineup lock.')+'</div>'+
    btn('obstacles:'+e.field[0].id,'Try practice','outline wide');
  const energy=r.stamina[0],chips=Array.from({length:O.capacity},(_,i)=>'<i class="'+(i<energy?'full':'')+'"></i>').join('');
  const tip=last?'Last split · '+recap(last):'Choose a tactic or scout a later stage above.';
  const scout=v.scout!=null;
  return '<div class="ocStage"><span>'+icon('flag',18)+stage.name+'</span>'+
    (scout?'<span>Arrive with '+v.arrival.join('–')+' stamina</span>':'<span>Stamina '+energy+'/'+O.capacity+chips+'</span>')+'</div>'+
    '<div class="ocCalls">'+v.options.map(p=>{
      const cost=scout?{steady:'Restore up to 1',focus:'Keep stamina',push:'Needs 1 stamina'}[p.call]:
        !p.legal?'Needs 1 stamina':'Stamina '+energy+' → '+p.after;
      const body='<b>'+p.label+'</b><small>'+skillIcon(p.skill,15)+' '+C.skills[p.skill]+' '+e.field[0].skills[p.skill]+'</small>'+
        '<strong>~'+seconds(p.time)+'</strong><small>'+p.risk+'% risk of +2 s</small><small>'+cost+'</small>';
      return scout?'<div>'+body+'</div>':btn('obstacleCall:'+p.call,body,'outline',!p.legal);
    }).join('')+'</div>'+(scout?btn('obstacleScout:'+n,'Back to '+O.stages[n].name,'green wide ocBack'):
      '<div class="wwFoot" role="status">'+tip+' · '+(e.practice?'Practice':'Calls saved')+'</div>');
}
function show(e,{select=false,play,replay=false,scout}={}){
  const r=O.replay(U.s,e),turn=r.history[play],final=r.done&&!turn;
  const n=turn?play:r.round,still=!!turn&&U.prefs.calm;
  const distance=scout-n,energy=r.stamina[0];
  const arrival=scout==null?undefined:[Math.max(0,energy-distance),Math.min(O.capacity,energy+distance)];
  const options=scout==null?r.options:O.options(O.stages[scout],e.field[0],arrival[1]);
  const v=view={e,r,select,turn,n,replay,final,still,scout,arrival,options,elapsed:0,times:turn?turn.before:r.times};
  const headline=select?'Four farms':final?'Podium':(replay?'Replay ':e.practice?'Practice ':'Stage ')+(n+1)+' / '+O.rounds;
  const height=final?C.flightField.height:G.height+(turn?G.lens:0);
  const scene=select?'Obstacle course preview':final?'Obstacle course podium':O.stages[scout??n].name+' · Your chicken is in lane 1';
  U.olympicDialog(
    '<section class="obstacleCourse"><div class="wwTitle">'+U.olympicTitle('obstacles')+'<div>'+headline+'</div></div>'+
    '<div class="ocTrack"><canvas width="'+G.width*2+'" height="'+height*2+'" aria-label="'+scene+'"></canvas>'+
    (final||turn?'':course(v))+'</div><div class="ocPanel">'+(select?selection(e):(turn?'':scores(v))+coaching(v))+
    (turn?'':'<div class="ocDetails">'+(select?'':log(v))+guide()+'</div>')+'</div></section>');
  v.canvas=popup.querySelector('.ocTrack canvas');
  if(turn){
    v.ticker=popup.querySelector('.wwSkip span');
    v.limit=Math.max(...turn.splits.map(p=>p.duration));
  }
  const target=select?'obstacles:'+e.field[0].id:turn?'obstacleSkip':final?'close':'obstacleCall:focus';
  (popup.querySelector('.ocBack')||popup.querySelector('[data-do="'+target+'"]')||popup.querySelector('[data-do="close"]')).focus({preventScroll:true});
  C.a11y?.announce('Obstacle Course · '+headline+' '+(popup.querySelector('.ocStage,.wwResult,.wwTicker,.wwIntro,.wwFoot')?.textContent||''));
  U.playClip('obstacles',v,3850,paint,finish,110);
}
function paint(v){
  const {e,r,turn,n}=v;
  const {phase}=v;
  v.actors=G.paint(v.canvas,{field:e.field,turn,phase,time:v.elapsed/1000,
    stage:v.select?'preview':O.stages[v.scout??n]?.id,places:v.final?r.places:null});
  if(!turn)return;
  const own=turn.splits[0],elapsed=Math.min(v.limit,phase/G.runEnd*v.limit);
  const stumble=v.actors[0].action==='stumble';
  const before=n?r.history[n-1].splits[0].after:2;
  v.ticker.textContent=elapsed>=own.duration?seconds(own.duration)+' · '+(own.stumble?'+2 s included':'Clean'):
    stumble?'Stumble · +2 s':'Stamina '+before+' → '+own.after+' · '+seconds(Math.floor(elapsed));
}
function finish(v){
  if(!v.replay&&v.r.done&&v.r.places[0]===1)C.soundscape?.stinger('milestone-chime');
  show(v.e);
  if(v.replay){
    const panel=popup.querySelector('.ocLog');
    panel.open=true;panel.querySelector('[data-do="obstacleReplay:'+v.n+'"]').focus();
  }
}
function open(id){
  const s=U.s,roster=U.me().roster;
  if(!id&&s.board?.obstacles)return show(s.board.obstacles);
  const bird=roster.includes(id)?id:roster.find(k=>s.birds[k].pep)||roster[0];
  show(O.draw(s,bird),{select:true});
}
async function act(action,key,commit){
  const v=view;
  if(!alive(v))return;
  if(action==='obstacleSkip')return finish(v);
  if(action==='obstacleScout'){
    if(v.turn||v.select||v.final||!O.stages[+key])return;
    return show(v.e,+key>v.n?{scout:+key}:{});
  }
  if(action==='obstacleReplay'){
    if(!v.r.history[+key])return;
    return show(v.e,{play:+key,replay:true});
  }
  if(action==='obstaclePractice')return show(O.draw(U.s,+key,++practice));
  if(action==='obstacleEnter'){
    if(U.s.phase!=='yard'||U.readonly||U.stale)return;
    await commit(action,{bird:+key});
    if(alive(v))show(U.s.board.obstacles);
    return;
  }
  if(v.turn||v.select||v.scout!=null||!v.r.options.some(p=>p.legal&&p.call===key))return;
  const fields={call:key,round:v.n};
  let next;
  if(v.e.practice)next=O.next(U.s,v.e,fields).updated;
  else{
    if(U.s.phase!=='yard'||U.readonly||U.stale)return;
    await commit(action,fields);
    if(!alive(v))return;
    next=U.s.board.obstacles;
  }
  if(U.prefs.instant||U.prefs.calm)return show(next);
  show(next,{play:v.n});
}
function describe(){
  const v=view;
  if(!alive(v))return;
  const {e,r,n,final,turn,select}=v;
  return {event:'Obstacle Course',mode:select?'selection':turn?v.replay?'replay':'playing':final?'results':v.scout!=null?'scout':'coach',
    scouting:O.stages[v.scout]?.name,
    arrivalStamina:v.arrival,
    practice:!!e.practice,round:Math.min(O.rounds,n+1),rounds:O.rounds,course:O.stages.map(s=>s.name),stage:select||final?null:O.stages[n].name,
    field:e.field.map((b,i)=>({...b,lane:i+1,name:U.s.birds[b.id].name})),calls:e.orders.slice(0,n+Number(!!turn)),
    stamina:n?r.history[n-1].splits.map(p=>p.after):[2,2,2,2],capacity:O.capacity,
    options:select||turn?[]:v.options,times:v.times,splits:r.history.slice(0,n).map(t=>t.splits),places:final?r.places:null,
    units:'Time in tenths of a second. Risk in percent. Stumble adds '+O.penalty+' tenths.',
    coordinates:'480 × '+(v.canvas.height/2)+', top left, x right and y down. Lane 1 at y=190. Close-up below the lanes during playback.',actors:v.actors};
}
popup.addEventListener('close',()=>{
  if(popup.open||!view)return;
  if(view.canvas.isConnected&&document.activeElement===document.body)document.querySelector('#app [data-do="olympics"]')?.focus({preventScroll:true});
  view=null;
});
U.obstacleCoach={open,act,describe};
})();
