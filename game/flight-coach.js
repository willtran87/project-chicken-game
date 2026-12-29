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
  return '<div class="fsScores ocScores">'+order.map(i=>'<div class="wwScore '+(i?'':'wwYou')+'"><b>'+
    (i?'#'+(i+1):'You')+' · '+name(e,i)+'</b> <small>'+(final?medals[r.places[i]-1]:'Best')+' '+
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
  return '<details class="wwRules fsLog"><summary>Scorecard &amp; replays</summary>'+(r.done?'':scores(v))+e.field.map(({owner,dash,flair},i)=>
    '<div class="wwTeam"><b>'+(i?'#'+(i+1):'You')+' · '+name(e,i)+'</b> '+U.oname(owner)+'<span>'+skillIcon(0)+' '+dash+' '+skillIcon(2)+' '+flair+'</span></div>'+
    r.history.map(({flights,weather},n)=>{
      const f=flights[i];
      return '<div class="fsEntry"><span>'+ (n+1)+'. '+wind(weather.wind)+' · '+run(f.plan)+' · '+cues[f.plan.cue]+' · '+mark(f)+'</span>'+
        btn('flightReplay:'+n+'-'+i,U.prefs.calm?'View':'Replay','outline')+'</div>';
    }).join('')).join('')+'</details>';
}
const call=(key,name,big,small,label,locked=false,kind='')=>btn(key,(name?'<b>'+name+'</b>':'')+'<strong>'+big+'</strong>'+(small?'<small>'+small+'</small>':''),('mwCall '+kind).trim(),locked,label);
function setup(v){
  const {plan:p,r,shot}=v;
  return '<div class="mwCalls fsPlan">'+
    call('flightPace:steady','','Steady','Run-up','Steady run-up',false,'mwPick')+
    call('flightPace:sprint','','Sprint',r.sprintReady?'One left':'Used','Sprint run-up · '+(r.sprintReady?'One left':'Used'),!r.sprintReady,'mwPick')+
    F.angles.map((a,i)=>call('flightAngle:'+a,angleNames[i],a+'°','','Launch '+angleNames[i]+' '+a+'°',false,'mwPick')).join('')+
    call('flightRun','Start run','~'+metres(shot.distance),shot.risk+'% tumble','Start run · About '+metres(shot.distance)+' with a flap at the top · '+shot.risk+'% tumble risk',false,'mwGo')+'</div>';
}
function cue(v){
  return '<div class="mwCalls fsCues">'+F.cues.map(c=>{
    const f=v.options[c];
    return call('flightCue:'+c,cues[c],'~'+metres(f.distance),f.risk+'% tumble',cues[c]+' · About '+metres(f.distance)+' · '+f.risk+'% tumble risk');
  }).join('')+'</div>';
}
const target=v=>{
  const rival=Math.max(...v.best.slice(1));
  return !rival?'':v.best[0]>rival?'You lead by '+metres(v.best[0]-rival):v.best[0]===rival?'Level for the lead':'Beat '+metres(rival)+' to lead';
};
// Her on one side of the field, and what she is up against on the other.
function sides(v){
  const {weather:w,mode,index:i,plan}=v,forecast=mode==='run'||mode==='setup',goal=target(v);
  return '<div class="mwSides fsConditions"><div class="mwSide'+(i?' theirs':'')+'" style="order:0"><b>'+(i?'#'+(i+1):'You')+' · '+name(v.e,i)+'</b>'+
    '<span>'+(v.best[i]?'Best '+metres(v.best[i]):'Jump '+(v.n+1))+'</span>'+
    '<small>'+(mode==='setup'?goal||'Best of three jumps':run(plan)+(mode==='air'?' · '+cues[plan.cue]:goal?' · '+goal:''))+'</small></div>'+
    '<div class="mwSide theirs"><b>'+icon('wind')+' '+wind(w.wind)+'</b><span>'+w.height+' m ramp</span>'+
    '<small>'+(forecast?'May shift by 1 m/s':w.forecast===w.wind?'Forecast held':'Forecast was '+wind(w.forecast))+'</small></div></div>';
}
function results(v){
  const {e,r}=v,place=r.places[0],tie=r.places.filter(p=>p===place).length>1;
  const n=r.history.findIndex(t=>t.flights[0].mark===r.best[0]),best=r.history[n].flights[0];
  return '<div class="wwResult">'+icon('award',22)+(tie?'Joint ':'')+medals[place-1]+' · '+metres(r.best[0])+
      (e.practice?' · Practice':place<4?' · +'+F.awards[place-1]+' prestige':'')+'</div>'+
    '<div class="wwFoot">Best jump '+(n+1)+' · '+run(best.plan)+' · '+cues[best.plan.cue]+' · '+mark(best)+'</div>'+scores(v)+
    '<div class="wwButtons">'+btn('flight:'+e.field[0].id,'Try practice','outline')+btn('close','Done','green')+'</div>'+records();
}
function coaching(v){
  const {e,r,mode}=v,last=r.history.at(-1)?.flights[0],ready=mode==='cue';
  if(v.playing)return sides(v)+U.clipPanel(v,run(v.plan)+(mode==='run'?'':' · '+cues[v.plan.cue]),
    mode==='run'?'Run-up':v.shot.tumble?'Tumble':'Clean landing','flightSkip','Back to scorecard');
  if(!e.practice&&(U.s.phase!=='yard'||U.readonly||U.stale))return sides(v)+'<div class="wwFoot mwFoot">'+
    (U.stale?'Reload the latest save to continue.':U.readonly?'This tab is read-only.':U.s.day===8?'Medal event closed for this season.':'Resume before the next lineup lock.')+
    btn('flight:'+e.field[0].id,'Try practice','outline')+'</div>';
  return sides(v)+(ready?cue(v):setup(v))+
    '<div class="wwFoot mwFoot" role="status">'+(ready?'When should '+name(e,0)+' flap?':last?'Jump '+r.round+' · '+mark(last):'Pick a run-up and a launch.')+
    '<small>'+(ready?'A tumble costs 25%':'Your best jump counts')+' · '+(e.practice?'Practice':'Saved')+'</small></div>';
}
function show(e,mode,plan,attempt,index=0,replay=false,focus){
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
  const headline=lobbyOpen?'Four farms':final?'Podium':(replay?'Replay · Jump ':e.practice?'Practice · Jump ':'Jump ')+(n+1)+' / '+F.rounds;
  v.canvas=U.mownDialog({cls:'flightSchool',mode:lobbyOpen?'pick':final?'done':playing?'play':'coach',key:'flight',headline,
    label:'Flight School · '+headline+' · Seen from above. The dotted line shows where the bird’s shadow runs. The further it is from the bird, the higher the flight',
    field:lobbyOpen||final?'':coaching(v),sheet:lobbyOpen?lobby(e):final?results(v):'',more:playing?'':(lobbyOpen?'':log(v))+guide(),entry:e,at:n,of:F.rounds,replay});
  if(mode==='air'&&!replay&&r.done)v.ending=()=>U.tallyRows(e,r.places,i=>[r.best[i]/Math.max(1,...r.best),f=>metres(Math.round(r.best[i]*f))]);
  for(const b of popup.querySelectorAll('.fsPlan .mwPick,.wwPick button')){
    const [action,key]=b.dataset.do.split(':');
    b.setAttribute('aria-pressed',b.classList.contains('gold')||action==='flightPace'&&(key==='sprint')===plan.sprint||action==='flightAngle'&&+key===plan.angle);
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
  C.a11y?.announce('Flight School · '+headline+' '+[...popup.querySelectorAll('.fsConditions,.wwResult,.wwIntro,.mwFoot')].map(el=>el.textContent).join(' · '));
  U.playClip('flight',v,mode==='run'?(plan.sprint?820:1100):replay?4600:3800,paint,finish,90);
}
function paint(v){
  const {mode,e,shot,r,weather,index,leader,plan}=v;
  const leadIn=G.runShare(v);
  const running=mode==='run'||v.phase<leadIn;
  const phase=running&&leadIn?v.phase/leadIn:((v.phase||0)-leadIn)/(1-leadIn);
  v.actor=G.paint(v.canvas,{field:e.field,mode:running?'run':mode,weather,shot,plan,phase,index,time:v.elapsed/1000,leader,options:v.options,sprintReady:r.sprintReady,places:mode==='results'?r.places:null});
  if(mode==='air'&&!v.still){
    const landed=v.actor.mark!=null;
    const says=running?'Run-up':landed?shot.tumble?'Tumble':'Clean landing':v.actor.wingbeat?({early:'Flap!',crest:'Push!',flare:'Flare!'})[plan.cue]:v.actor.action==='climb'?'Climbing':'Gliding';
    const words=popup.querySelector('.wwSkip span');
    if(words.textContent!==says)words.textContent=says;
  }
}
// The last call ends the event, whether or not anybody watched it happen.
function ride(v){
  if(v.replay||!v.r.done)return;
  U.coachHome('flight',v.e,v.r.places,i=>metres(Math.abs(v.r.best[i]-v.r.best[0])));
}
function finish(v){
  if(v.replay){
    show(v.e,undefined,v.previousPlan);
    const log=popup.querySelector('.fsLog');
    log.open=true;
    log.querySelector('[data-do="flightReplay:'+v.n+'-'+v.index+'"]').focus();
    return;
  }
  show(v.e);ride(v);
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
  if(U.prefs.instant||U.prefs.calm){show(next);return ride(view)}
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
    coordinates:'Field units, x right and y down. A jump is measured from line. Distances and altitude in metres.',index,actor:v.actor};
}
popup.addEventListener('close',()=>{
  if(popup.open||!view)return;
  if(view.canvas.isConnected&&document.activeElement===document.body)document.querySelector('#app [data-do="olympics"]')?.focus({preventScroll:true});
  view=null;
});
U.flightCoach={open,act,describe};
})();
