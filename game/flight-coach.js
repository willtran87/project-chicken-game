// Each decision is saved before the chicken moves. Replays only read the scorecard.
(() => {
'use strict';
const C=CTL,U=C.ui,F=C.flight,G=C.flightField,{esc,icon,btn,skillIcon}=U;
const popup=document.getElementById('popup');
const medals=['Gold','Silver','Bronze','4th place'],cues={early:'Early lift',crest:'At the top',flare:'Late flare'};
const angleNames=['Low','Mid','High'];
let view,practice=0;
const alive=v=>v&&popup.open&&v.canvas.isConnected;
const name=(e,i)=>esc(U.s.birds[e.field[i].id].name);
const metres=d=>(d/10).toFixed(1)+' m';
const wind=n=>n?Math.abs(n)+' m/s '+(n<0?'headwind':'tailwind'):'Calm';
const run=p=>(p.sprint?'Sprint':'Steady')+' · '+p.angle+'°';
const mark=f=>f.tumble?'Tumble · '+metres(f.distance)+' → '+metres(f.mark):'Clean landing · '+metres(f.mark);
function records(){
  const {medals:counts,best}=F.records(U.s);
  return '<div class="wwMedals">'+icon('medal',19)+counts.map((n,i)=>medals[i]+' '+n).join(' · ')+
    (best?'<span>Best · '+esc(best.name)+' '+metres(best.score)+'</span>':'')+'</div>';
}
function lobby(e){
  const s=U.s,id=e.field[0].id;
  const choices=U.me().roster.map(k=>{
    const b=s.birds[k],[d,f]=F.stats(b);
    return btn('flight:'+k,C.chicken(b)+'<span><strong>'+esc(b.name)+'</strong><small>'+b.pep+' Pep · '+
      skillIcon(0,15)+' '+d+' '+skillIcon(2,15)+' '+f+'</small></span>',id===k?'gold':'outline',false,
      b.name+' · '+b.pep+' Pep · Dash '+d+' · Flair '+f+(k===id?' · Selected':''));
  }).join('');
  return U.olympicTip('flight')+
    '<div class="wwPick">'+choices+'</div>'+U.olympicEntry('flight',[id],'flightEnter:'+id,'flightPractice:'+id)+records();
}
function scores(v){
  const {e,r}=v,order=[0,1,2,3],final=r.done&&!v.playing;
  if(final)order.sort((a,b)=>r.places[a]-r.places[b]);
  return '<div class="fsScores">'+order.map(i=>'<div class="wwScore '+(i?'':'wwYou')+'"><b>'+
    (i?'#'+(i+1):'You')+' · '+name(e,i)+'</b><small>'+(final?medals[r.places[i]-1]:'Best')+' '+
    (v.best[i]?metres(v.best[i]):'–')+'</small></div>').join('')+'</div>';
}
function guide(){
  return '<details class="wwRules"><summary>Field guide &amp; scoring</summary>'+
    '<p>Your best marked jump counts. All four chickens face the same wind and ramp. The red flag marks the distance to beat. Ties share a place.</p>'+
    '<p>Choose <b>Steady</b> for control or spend your one <b>Sprint</b> for speed. A low launch cuts through headwinds. A high launch catches more tailwind but risks a tumble.</p>'+
    '<p>The wind can shift by 1 m/s at the ramp. Call <b>Early lift</b> to climb, <b>At the top</b> to push forward or <b>Late flare</b> to cushion the landing. Stride length varies. A tumble costs a quarter of the jump.</p>'+
    '<p>Dash and Flair use dry conditions at entry. Finish before the last lineup lock. Gold earns 5 prestige, silver 3 and bronze 1. Leaving practice ends it without spending Pep or earning rewards.</p></details>';
}
function log(v){
  const {e,r}=v;
  return '<details class="wwRules fsLog"><summary>Scorecard &amp; replays</summary>'+e.field.map(({owner,dash,flair},i)=>
    '<div class="wwTeam"><b>'+(i?'#'+(i+1):'You')+' · '+name(e,i)+'</b> '+U.oname(owner)+'<span>'+skillIcon(0)+' '+dash+' '+skillIcon(2)+' '+flair+'</span></div>'+
    r.history.map(({flights,weather},n)=>{
      const f=flights[i];
      return '<div class="fsEntry"><span>'+ (n+1)+'. '+wind(weather.wind)+' · '+run(f.plan)+' · '+cues[f.plan.cue]+' · '+mark(f)+'</span>'+
        btn('flightReplay:'+n+'-'+i,U.prefs.calm?'View':'Replay','outline')+'</div>';
    }).join('')).join('')+'</details>';
}
function setup(v){
  const {plan:p,r,shot}=v;
  const choice=(key,label,active,locked=false)=>btn(key,label,active?'gold':'outline',locked);
  return '<div class="fsPlan"><div><b>Run-up</b>'+
    choice('flightPace:steady','Steady',!p.sprint)+choice('flightPace:sprint',r.sprintReady?'Sprint ×1':'Sprint used',p.sprint,!r.sprintReady)+
    '</div><div><b>Launch</b>'+F.angles.map((a,i)=>choice('flightAngle:'+a,angleNames[i]+' '+a+'°',a===p.angle)).join('')+'</div></div>'+
    '<div class="fsSend"><span>With a flap at the top · <b>~'+metres(shot.distance)+'</b> · '+shot.risk+'% tumble risk</span>'+
    btn('flightRun','Start run '+icon('arrow-right'),'green')+'</div>';
}
function cue(v){
  const rival=Math.max(...v.best.slice(1));
  const target=!rival?'Clean landing estimates':v.best[0]>rival?'You lead by '+metres(v.best[0]-rival):'Beat '+metres(rival)+' to lead';
  return '<div class="wwIntro"><b>'+run(v.plan)+'</b> · '+target+'</div>'+
    '<div class="fsCues">'+F.cues.map(c=>{
      const f=v.options[c];
      return btn('flightCue:'+c,'<span>'+cues[c]+'</span><strong>~'+metres(f.distance)+'</strong><small>'+f.risk+'% risk</small>','outline');
    }).join('')+'</div>';
}
function coaching(v){
  const {e,r,mode,weather:w,shot}=v;
  const last=r.history.at(-1)?.flights[0];
  if(v.playing)return '<div class="fsConditions"><span>'+icon('flag')+' '+w.height+' m ramp</span><span>'+icon('wind')+
    (mode==='run'?'Forecast · ':'')+wind(w.wind)+'</span></div>'+scores(v)+
    U.clipPanel(v,name(e,v.index)+' · '+run(v.plan)+' · '+(mode==='run'?'Run-up':cues[v.plan.cue]),
      mode==='run'?'Wind check ahead':mark(shot),'flightSkip','Back to scorecard');
  if(r.done){
    const place=r.places[0],tie=r.places.filter(p=>p===place).length>1;
    const n=r.history.findIndex(t=>t.flights[0].mark===r.best[0]),best=r.history[n].flights[0];
    return scores(v)+'<div class="wwResult">'+icon('award',22)+(tie?'Joint ':'')+medals[place-1]+' · '+metres(r.best[0])+
      (e.practice?' · Practice':place<4?' · +'+F.awards[place-1]+' prestige':'')+'</div>'+
      '<div class="wwFoot">Best jump '+(n+1)+' · '+run(best.plan)+' · '+cues[best.plan.cue]+' · '+mark(best)+'</div><div class="wwButtons">'+btn('flight:'+e.field[0].id,'Try practice','outline')+
      btn('close','Done','green')+'</div>'+records();
  }
  if(!e.practice&&(U.s.phase!=='yard'||U.readonly||U.stale))return scores(v)+'<div class="wwFoot">'+
    (U.stale?'Reload the latest save to continue.':U.readonly?'This tab is read-only.':U.s.day===8?'Medal event closed for this season.':'Resume before the next lineup lock.')+
    '</div>'+btn('flight:'+e.field[0].id,'Try practice','outline wide');
  const ready=mode==='cue';
  const windCheck=w.forecast===w.wind?'Forecast held':'Forecast was '+wind(w.forecast);
  return '<div class="fsConditions"><span>'+icon('flag')+' '+w.height+' m ramp</span><span>'+icon('wind')+
    (ready?'At ramp · ':'Forecast · ')+wind(w.wind)+'</span></div>'+scores(v)+(ready?cue(v):setup(v))+
    '<div class="wwFoot" role="status">'+(last&&!ready?'Jump '+r.round+' · '+mark(last)+' · ':'')+
    (ready?windCheck+' · Tumble costs 25%':'Wind may shift by 1 m/s')+' · '+(e.practice?'Practice':'Calls saved')+'</div>';
}
function show(e,mode,plan,attempt,index=0,replay=false,focus){
  const previous=alive(view)?Math.min(popup.querySelector('.flightSchool').offsetHeight,innerHeight*.96-74):0;
  const r=F.replay(U.s,e);
  if(!mode)mode=r.done?'results':r.pending?'cue':'setup';
  const playing=mode==='run'||mode==='air',still=playing&&U.prefs.calm;
  const n=attempt??r.round,finished=mode==='air'?r.history[n]:null;
  const weather=finished?finished.weather:mode==='cue'?r.weather:r.done?null:{...r.weather,wind:r.weather.forecast};
  const actual=finished?.flights[index];
  plan=actual?.plan||r.pending||plan||{angle:32,sprint:false};
  const options=mode==='cue'?Object.fromEntries(F.cues.map(c=>[c,F.flight(e.field[0],weather,plan,c)])):null;
  const shot=actual||(!r.done&&(options?.crest||F.flight(e.field[0],weather,plan,'crest')));
  const best=r.best.map((_,i)=>Math.max(0,...r.history.slice(0,n).map(t=>t.flights[i].mark)));
  const v=view={e,r,mode,n,plan,weather,shot,best,leader:Math.max(...best),index,options,playing,still,replay,elapsed:0};
  const lobbyOpen=mode==='selection',final=mode==='results';
  const headline=lobbyOpen?'Four farms':final?'Podium':(replay?'Replay ':e.practice?'Practice ':'Jump ')+(n+1)+' / '+F.rounds;
  U.olympicDialog(
    '<section class="flightSchool"><div class="wwTitle">'+U.olympicTitle('flight')+'<div>'+headline+'</div></div>'+
    '<canvas width="'+G.width*2+'" height="'+G.height*2+'" aria-label="Flight School runway. The dotted line shows the flight path."></canvas>'+
    '<div class="fsPanel">'+(lobbyOpen?lobby(e):coaching(v))+(playing?'':(lobbyOpen?'':log(v))+guide())+'</div></section>');
  v.canvas=popup.querySelector('.flightSchool canvas');
  if(mode==='cue')v.canvas.parentElement.style.minHeight=previous+'px';
  for(const b of popup.querySelectorAll('.fsPlan button,.fsPanel .wwPick button')){
    b.setAttribute('aria-pressed',b.classList.contains('gold'));
  }
  if(options)for(const b of popup.querySelectorAll('.fsCues button')){
    b.onfocus=b.onpointerenter=()=>{
      v.shot=options[b.dataset.do.split(':')[1]];
      paint(v);
    };
  }
  const target=focus||(lobbyOpen?'flight:'+e.field[0].id:playing?'flightSkip':final?'close':mode==='cue'?'flightCue:crest':'flightPace:steady');
  const active=popup.querySelector('[data-do="'+target+'"]');
  (active||popup.querySelector('[data-do="close"]')).focus({preventScroll:true});
  C.a11y?.announce('Flight School · '+headline+' '+(popup.querySelector('.fsConditions,.wwResult,.wwTicker,.wwIntro,.wwFoot')?.textContent||''));
  U.playClip('flight',v,mode==='run'?(plan.sprint?820:1100):replay?4600:3800,paint,finish,90);
}
function paint(v){
  const {mode,e,shot,r,weather,index,leader,plan}=v;
  const leadIn=G.runShare(v);
  const running=mode==='run'||v.phase<leadIn;
  const phase=running&&leadIn?v.phase/leadIn:((v.phase||0)-leadIn)/(1-leadIn);
  v.actor=G.paint(v.canvas,{field:e.field,mode:running?'run':mode,weather,shot,plan,phase,index,time:v.elapsed/1000,leader,places:mode==='results'?r.places:null});
  if(mode==='air'&&!v.still){
    const landed=v.actor.mark!=null;
    popup.querySelector('.wwSkip span').textContent=running?'Run-up':landed?mark(shot):
      (v.actor.wingbeat?cues[plan.cue]+' · ':'')+v.actor.metres.toFixed(1)+' m';
  }
}
function finish(v){
  if(v.replay){
    show(v.e,undefined,v.previousPlan);
    const log=popup.querySelector('.fsLog');
    log.open=true;
    log.querySelector('[data-do="flightReplay:'+v.n+'-'+v.index+'"]').focus();
    return;
  }
  if(v.r.done&&!v.replay&&v.r.places[0]===1)C.soundscape?.stinger('milestone-chime');
  show(v.e);
}
function open(id){
  const s=U.s,o=U.me();
  if(!id&&s.board?.flight)return show(s.board.flight);
  const bird=o.roster.includes(id)?id:o.roster.find(k=>s.birds[k].pep)||o.roster[0];
  show(F.draw(s,bird),'selection');
}
async function act(action,key,commit){
  const v=view;
  if(!alive(v))return;
  const {e,r,mode,plan}=v;
  if(action==='flightSkip')return finish(v);
  if(action==='flightPractice')return show(F.draw(U.s,+key,++practice));
  if(action==='flightEnter'){
    if(U.s.phase!=='yard'||U.readonly||U.stale)return;
    await commit(action,{bird:+key});
    if(alive(v))show(U.s.board.flight);
    return;
  }
  if(action==='flightReplay'){
    const [n,i]=key.split('-').map(Number);
    if(!r.history[n]?.flights[i])return;
    show(e,'air',null,n,i,true);
    view.previousPlan=plan;
    return;
  }
  if(action==='flightPace'||action==='flightAngle'){
    if(mode!=='setup')return;
    if(action==='flightPace'&&key==='sprint'&&!r.sprintReady)return;
    if(action==='flightAngle'&&!F.angles.includes(+key))return;
    const changes=action==='flightPace'?{sprint:key==='sprint'}:{angle:+key};
    return show(e,mode,{...plan,...changes},undefined,0,false,action+':'+key);
  }
  const running=action==='flightRun';
  if(mode!==(running?'setup':'cue'))return;
  const fields={round:r.round,...(running?plan:{cue:key})};
  let next;
  if(e.practice){
    next=structuredClone(e);
    F.order(next,{type:action,...fields});
  }else{
    if(U.s.phase!=='yard'||U.readonly||U.stale)return;
    await commit(action,fields);
    if(!alive(v))return;
    next=U.s.board.flight;
  }
  if(U.prefs.instant||U.prefs.calm)return show(next);
  show(next,running?'run':'air',null,r.round);
}
function describe(){
  const v=view;
  if(!alive(v))return;
  const {e,r,mode,weather,plan,shot,n,index,options}=v;
  return {event:'Flight School',mode,practice:!!e.practice,round:Math.min(n+1,F.rounds),rounds:F.rounds,
    field:e.field.map(b=>({...b,name:U.s.birds[b.id].name})),sprintReady:r.sprintReady,plan,weather,
    estimate:shot?{metres:shot.distance/10,risk:shot.risk}:null,
    cues:options&&Object.fromEntries(F.cues.map(c=>[c,{metres:options[c].distance/10,risk:options[c].risk}])),
    bestMetres:v.best.map(x=>x/10),marks:r.history.slice(0,n).map(t=>t.flights.map(f=>f.mark/10)),places:mode==='results'?r.places:null,
    coordinates:'480 × 202, top left, x right and y down. Distances in metres.',index,actor:v.actor};
}
popup.addEventListener('close',()=>{
  if(popup.open||!view)return;
  if(view.canvas.isConnected&&document.activeElement===document.body)document.querySelector('#app [data-do="olympics"]')?.focus({preventScroll:true});
  view=null;
});
U.flightCoach={open,act,describe};
})();
