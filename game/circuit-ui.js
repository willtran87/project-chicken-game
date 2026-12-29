// A Circuit card is only a draft until its race starts. The league lineup,
// coaching orders and career clock stay where the player left them.
(()=>{
'use strict';
const C=CTL,U=C.ui,D=C.circuit,{btn,icon,esc,skillIcon}=U;
const voices=[
  'The last dash is the one to watch.',
  'Catch me on the plank, if you can.',
  'I save my best bow for the judges.',
  'One seed. Two decoys. No time to blink.',
  'Keep an eye on the cider barrel.',
  'I’ve been rehearsing in the rain.',
  'Three skills. One full turn of the track.',
  'The tide has turned on Worm Derby.',
  'Mind the apple. I dropped mine last year.',
  'The first corner belongs to me.',
  'Try to keep up when the lights come on.',
  'No one gets past my scarecrow.',
  'Even the puddles have stars tonight.',
  'One last lap under the moon.'
];
let plan;
const tour=i=>i>=7?'Moonlight':'Sunrise';
const count=s=>s.circuit?.length||0;
const callName=i=>C.signals[i][0];
function banner(m,result=false){
  const [x,y]=m.guestBirds,stage=D.stages[m.stage],course=C.courses[m.course];
  const sprite=(b,side)=>'<div>'+C.chicken(b,{flip:!!side,resolution:128})+'<b>'+esc(b.name)+'</b></div>';
  return '<div class="lcScene '+(stage.night?'lcNight':'')+'">'+U.courseView(m.course,m.tier,m.day)+
    sprite(x,0)+'<div class="lcCenter"><small>'+tour(m.stage)+' · '+(m.stage%7+1)+' / 7</small><h3>'+
    (result?m.score+' – '+(3-m.score):esc(course.name))+'</h3><small>'+
    (result?esc(course.name):course.ground+' · '+(m.wb<0?'Coast':callName(m.rivalSignal)+' on '+(m.wb+1)))+
    '</small></div>'+sprite(y,1)+'</div>';
}
function awards(m,mask){
  const v=D.stages[m.stage];
  return '<div class="lcAwards" aria-label="Circuit objectives">'+['Win','Sweep','Win with '+D.stable[v.guest].name+' using '+callName(v.bonus)].map((name,j)=>
    '<span class="'+(mask&(1<<j)?'lit':'')+'">'+icon(mask&(1<<j)?'check':'feather',16)+name+'</span>').join('')+'</div>';
}
function heats(m,result=false){
  return '<div class="lcHeats" role="group" aria-label="Heat targets">'+m.p.map((n,i)=>{
    const k=C.courses[m.course].heats[i],won=m.heats[i]===0,selected=i===m.wa;
    const body='<span>'+skillIcon(k,16)+' '+C.skills[k]+'</span><b>'+n+' / '+m.rolls[i]+'</b><small>'+
      (won?icon('check',15)+' '+(result?'Won':'Clear'):(m.rolls[i]-n)+' short')+'</small>';
    const cl=(won?'lcClear ':'')+(selected?'lcPick':'');
    return result?'<div class="'+cl+'">'+body+'</div>':
      '<button type="button" data-do="lcHeat:'+i+'" aria-pressed="'+selected+'" aria-label="Heat '+(i+1)+' · '+C.skills[k]+' · '+n+' of '+m.rolls[i]+'" class="'+cl+'" '+(m.signal===3&&i===2?'disabled':'')+'>'+body+'</button>';
  }).join('')+'</div>';
}
function steps(stage){
  const n=count(U.s),first=stage<7?0:7;
  const turn=first?6:7;
  return '<div class="lcPath" role="group" aria-label="Tour stops">'+
    D.stages.slice(first,first+7).map((v,j)=>{
      const i=first+j,medals=U.s.circuit?.[i],name=v.ghost.name;
      return '<button type="button" data-do="circuit:'+i+'" aria-label="'+tour(i)+' '+(j+1)+' · '+name+' · '+(medals?D.feathers([medals])+' of 3 feathers':n===i?'Open':'Locked')+
        '" '+(stage===i?'aria-current="step" ':'')+(i>n?'disabled':'')+'>'+
        (i>n?icon('lock-keyhole',17):medals===7?icon('crown',21):medals?icon('check',18):j+1)+'</button>';
    }).join('')+btn('circuit:'+turn,icon(first?'sun':'moon',18),'lcTurn',n<7,first?'Sunrise tour':n<7?'Win Sunrise to unlock Moonlight':'Moonlight tour')+'</div>';
}
function update(){
  const el=document.querySelector('#popup .lcPlan');
  if(!el||!plan)return;
  const m=D.race(U.s,plan);
  const old=el.querySelector('.lcHeats'),focus=old?.contains(document.activeElement);
  el.querySelector('.lcHero').innerHTML=banner(m);
  el.querySelector('.lcHeatBox').innerHTML=heats(m);
  if(focus)el.querySelector('.lcPick')?.focus({preventScroll:true});
  for(const b of el.querySelectorAll('[data-do^="lcSignal:"]'))b.setAttribute('aria-pressed',b.dataset.do==='lcSignal:'+m.signal);
  el.querySelector('.lcHint').textContent=({0:'+6 skill in one heat.',1:'+8 skill now, −2 in the next heat.',3:'+4 skill now, +2 in the next heat.'})[m.signal];
  el.querySelector('.lcProjection').textContent=m.score+' of 3 clear';
  el.querySelector('select').value=String(plan.runner);
  el.querySelector('.lcQuote').textContent=m.names[1]+' · “'+voices[m.stage]+'”';
}
function open(stage,previous){
  const s=U.s,n=count(s);
  if(!Number.isInteger(stage))stage=Math.min(n,D.stages.length-1);
  const v=D.stages[stage];
  if(!v||stage>n)return;
  const roster=D.runners(s);
  const entry=roster.find(b=>b.id===previous?.runner)||D.stable[v.guest];
  plan={stage,runner:entry.id,call:previous?.wa??0,signal:previous?.signal??0};
  const m=D.race(s,plan);
  const group=(name,birds)=>'<optgroup label="'+name+'">'+birds.map(b=>
    '<option value="'+b.id+'">'+esc(b.name)+' · '+C.breeds[b.breed||0][0]+'</option>').join('')+'</optgroup>';
  U.dialog('Legends Circuit','<section class="lcPlan">'+steps(stage)+
    '<div class="lcHero"></div><small class="lcQuote"></small>'+
    '<div class="lcRacer">'+btn('lcStep:-1',icon('chevron-left',20),'outline',false,'Previous runner')+
    '<select aria-label="Choose your runner">'+group('Circuit guests',roster.filter(b=>b.id<0))+group('Your flock',roster.filter(b=>b.id>0))+'</select>'+
    btn('lcStep:1',icon('chevron-right',20),'outline',false,'Next runner')+'</div>'+
    '<div class="lcSignals" role="group" aria-label="Choose a call">'+D.calls.map(i=>btn('lcSignal:'+i,callName(i),'outline')).join('')+'</div>'+
    '<small class="lcHint"></small><div class="lcLead"><b>Pick a heat to call</b><span aria-live="polite" class="lcProjection"></span></div>'+
    '<div class="lcHeatBox"></div><small>Match two targets to win. A tie counts.</small>'+
    awards(m,s.circuit?.[stage]||0)+
    btn('lcRun',icon('flag',19)+' Race '+esc(m.names[1]),'green wide primary',U.readonly||U.stale)+
    '<details><summary>How to play · '+D.feathers(s.circuit)+' / 42 feathers</summary><p>Race a recorded rival. The left number is your pace, the right is their fixed target. Each point of skill changes your pace by 5, up to 90. Pick a bird and move your call between heats to see the change.</p>'+
    '<p>Win to recruit your rival for Circuit races. Earn the other two feathers by clearing all three heats and by winning with the named guest and call. You can earn them on separate attempts.</p>'+
    '<p>Both birds start at full Pep with no streak. Your flock, coins and fixtures stay untouched. Beat all seven Sunrise rivals to open the Moonlight tour. Collect all 42 feathers to unlock the Moonwing farm crest.</p></details></section>');
  const select=document.querySelector('.lcRacer select');
  select.onchange=()=>{plan.runner=Number(select.value);update()};
  update();
}
function edit(act,id){
  if(!plan)return;
  if(act==='lcStep'){
    const list=D.runners(U.s),idx=list.findIndex(b=>b.id===plan.runner);
    // Match the picker's order, including the wrap from guests to farm.
    const ids=list.map(b=>b.id);
    plan.runner=ids[(idx+id+ids.length)%ids.length];
  }
  if(act==='lcHeat')plan.call=id;
  if(act==='lcSignal'){
    plan.signal=id;
    if(id===3&&plan.call===2)plan.call=1;
  }
  update();
}
const rode=new WeakSet();
function result(m){
  const s=U.s,n=count(s),mask=s.circuit?.[m.stage]||0,clear=!m.winner;
  const all=D.complete(s);
  const next=m.stage+1<D.stages.length?m.stage+1:s.circuit?.findIndex(v=>v!==7);
  const title=clear?all?'All 42 feathers!':m.stage===13?'Circuit champion!':m.stage===6?'Sunrise champion!':m.score===3?'Clean sweep!':'Stage won!':'Try another call';
  const reward=clear?(m.unlocked?esc(m.names[1])+' joined your Circuit team. ':'')+
    (m.newFeathers?'+'+m.newFeathers+' '+(m.newFeathers===1?'feather':'feathers')+' · ':'')+D.feathers(s.circuit)+' / 42 feathers':
    'Move your call or try another bird. The targets stay the same.';
  if(clear&&m.unlocked&&!rode.has(m)){
    rode.add(m);
    U.ending={win:[m.guestBirds[0]],beaten:D.stages.slice(Math.max(0,m.stage-2),m.stage+1).reverse().map(x=>x.ghost).filter(b=>b.id!==m.guestBirds[0].id),medals:false,title,
      line:m.names[0]+' beats '+m.names[1]+' '+m.score+' – '+(3-m.score),note:m.names[1]+' joins your Circuit team.',next:['See the result']};
  }
  return '<section class="lcResult">'+
    '<div class="lcWin">'+(all&&clear?C.crest(64):icon(clear?'trophy':'flag',32))+'<h2>'+title+'</h2></div>'+
    banner(m,true)+'<p class="center">'+reward+'</p>'+heats(m,true)+awards(m,mask)+
    (all&&clear&&s.owners[0].crest!==64?btn('rename:0','Moonwing crest unlocked · Edit farm','lcPrizeBtn wide'):'')+
    '<div class="lcControls">'+btn('lcRetry',clear?'Race again':'Change plan',clear?'outline':'gold')+
    (!U.prefs.calm?btn('lcReplay',icon('circle-play',17)+' Replay','outline'):'')+
    (clear&&next>=0&&next<=n?btn('circuit:'+next,(m.stage===6?'Moonlight tour':m.stage===13?'Missing feathers':'Next race')+icon('arrow-right',17),'gold'):'')+
    btn('continue',U.phaseText(),'green')+'</div></section>';
}
function preview(){
  if(!document.querySelector('#popup[open] .lcPlan'))return null;
  const m=D.race(U.s,plan);
  return {...plan,pace:m.p,targets:m.rolls,score:m.score};
}
U.circuit={open,edit,result,preview,command:()=>({...plan})};
})();
