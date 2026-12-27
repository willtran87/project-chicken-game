// Coaching pauses at every whistle. The animation is a replay of a settled
// call, so skipping it or leaving the dialog never rolls another outcome.
(() => {
'use strict';
const C=CTL,U=C.ui,W=C.worms,G=C.wormGarden,{esc,btn,icon,skillIcon}=U;
const popup=document.getElementById('popup');
const labels={dig:'Dig',tug:'Tug',steal:'Steal',bank:'Bank'};
const medals=['Gold','Silver','Bronze','4th place'];
let view,practice=0;
const alive=v=>v&&popup.open&&v.canvas.isConnected;
const name=(e,i)=>esc(U.s.birds[e.field[i].id].name);
const shirt=i=>'<b class="wwSeat" style="background:'+G.shirts[i]+'">'+(i+1)+'</b>';
const statLine=values=>values.map((v,k)=>skillIcon(k,15)+' '+v).join(' ');
function medalCase(){
  const {medals:counts,best}=W.records(U.s);
  return '<div class="wwMedals">'+icon('medal',19)+counts.map((n,i)=>medals[i]+' '+n).join(' · ')+
    (best?'<span>Best · '+esc(best.name)+' '+best.score+'</span>':'')+'</div>';
}
function rules(){
  return '<details class="wwRules"><summary>Field guide &amp; scoring</summary>'+
    '<p><b>Six calls.</b> All four chickens move together. Read the rivals’ plans before you call. Most points wins. Tied scores share a place.</p>'+
    '<p><b>Dig</b> for 2–4 points using Forage. <b>Tug</b> for the big worm in the middle. Gold is worth 5, pink is worth 4. Only the strongest pull wins. Forage counts twice and Dash once, plus luck.</p>'+
    '<p><b>Steal</b> up to 4 points from the biggest exposed load. Dash beats Flair. Faster thieves get first pick. Only worms already carried at the start can be stolen.</p>'+
    '<p><b>Bank</b> to protect your entire load before thieves strike. Carry up to 8 points. Every 3 carried costs 1 Dash and 1 defense. At the final whistle all remaining worms go into the baskets.</p>'+
    '<p>Ratings use muddy ground and opening skills at entry. One medal event per season before lineup lock. Gold earns 5 prestige, silver 3 and bronze 1. Finish before the last lineup lock. Practice costs nothing, earns no rewards and ends when you close it.</p></details>';
}
function lobby(e){
  const s=U.s,id=e.field[0].id,locked=s.phase!=='yard',spent=!!s.board?.worms;
  const choices=U.me().roster.map(k=>{
    const b=s.birds[k];
    return btn('olympics:'+k,C.chicken(b)+'<span><strong>'+esc(b.name)+'</strong><small>'+b.pep+' Pep</small><small>'+statLine(W.stats(b))+'</small></span>',
      k===id?'gold':'outline',false,b.name+' · '+b.pep+' Pep · '+W.stats(b).map((x,j)=>C.skills[j]+' '+x).join(', ')+(k===id?' · Selected':''));
  }).join('');
  return '<div class="wwIntro">Pick your chicken. Call the tactics. Bank the most worms in six rounds.</div>'+
    '<div class="wwPick">'+choices+'</div><div class="wwButtons">'+
    (spent?btn('olympics','Medal event','outline'):btn('wormEnter:'+id,locked?'Lineup locked':!s.birds[id].pep?'Needs 1 Pep':'Enter · 1 Pep','green',locked||!s.birds[id].pep||U.readonly))+
    btn('wormPractice:'+id,'Free practice','outline')+'</div>'+
    '<div class="wwFoot">One medal event per season · No league day spent</div>'+medalCase();
}
function intent(v,i){
  const p=v.state.plan;
  if(!i)return 'Your call';
  if(p.orders[i]!=='steal')return labels[p.orders[i]];
  return p.targets[i]===0?'<strong class="rust">Raiding you!</strong>':'Steal from #'+(p.targets[i]+1);
}
function score(v){
  const {event:e,state:r,playing}=v,last=r.history.at(-1),final=r.done&&!playing;
  const table=playing?last.before:r.table;
  const order=[0,1,2,3];
  if(final)order.sort((i,j)=>r.places[i]-r.places[j]);
  return '<div class="wwScores">'+order.map(i=>{
    const text=playing?labels[last.plays[i].action]:final?medals[r.places[i]-1]:intent(v,i);
    return '<div class="wwScore '+(!i?'wwYou':'')+'"><div>'+shirt(i)+'<b>'+name(e,i)+(i?'':' · You')+'</b></div>'+
      '<small>'+(final?U.oname(e.field[i].owner):text)+'</small>'+
      '<div class="wwPoints"><span>'+(final?text:'Bank')+' <b>'+table[i].bank+'</b></span>'+
      (final?'':'<span>Load <b>'+table[i].load+'</b></span>')+'</div></div>';
  }).join('')+'</div>';
}
function recap(e,t,i){
  const p=t.plays[i],who=name(e,i);
  let line;
  if(p.action==='dig')line='dug up '+p.gain;
  if(p.action==='bank')line='banked '+p.deposit+(t.plays.some(q=>q.target===i)?' and blocked a raid':'');
  if(p.action==='tug')line=p.gain?'won the '+(t.value===5?'golden ':'')+'worm for '+p.gain:'lost the tug to '+name(e,t.tug[0]);
  if(p.action==='steal')line=p.gain?'stole '+p.gain+' from '+name(e,p.target):'missed a steal on '+name(e,p.target)+(p.blocked?' (banked)':'');
  return who+' '+line+(p.lost?' but lost '+p.lost+' to a raid':'')+'.';
}
function log(v){
  const {state:r,event:e}=v;
  return '<details class="wwRules"><summary>Teams &amp; round log</summary>'+
    e.field.map(({skills,owner},i)=>'<div class="wwTeam">'+shirt(i)+' '+name(e,i)+' · '+U.oname(owner)+' <span>'+statLine(skills)+'</span></div>').join('')+
    r.history.map((t,j)=>'<p><b>Round '+(j+1)+'</b> · '+t.plays.map((p,i)=>recap(e,t,i)).join(' ')+'</p>').join('')+'</details>';
}
function coaching(v){
  const {event:e,state:r,playing}=v,previous=r.history.at(-1),plan=r.plan;
  if(playing)return '<div class="wwSkip">'+labels[e.orders.at(-1)]+' · Round '+e.orders.length+btn('wormSkip','Skip animation','outline')+'</div>';
  const last=previous?recap(e,previous,0):'Rival calls are shown below their names. Only banked worms are safe.';
  if(r.done){
    const place=r.places[0],tied=r.places.filter(p=>p===place).length>1;
    return '<div class="wwResult">'+icon('award',23)+(tied?'Joint ':'')+medals[place-1]+' · '+r.table[0].bank+' points'+
      (e.practice?' · Practice':place<4?' · +'+W.awards[place-1]+' prestige':'')+'</div>'+
      '<div class="wwFoot">'+last+' Final loads banked.</div><div class="wwButtons">'+
      btn('olympics:'+e.field[0].id,'Practice again','outline')+btn('close','Done','green')+'</div>'+medalCase();
  }
  const mark=plan.targets[0],space=W.capacity-r.table[0].load;
  const foes=plan.orders.filter(c=>c==='tug').length;
  const threat=plan.orders.some((c,i)=>c==='steal'&&plan.targets[i]===0);
  const hints={
    dig:space?minText(space):'Full load',
    tug:space?'+'+Math.min(space,plan.value)+' · '+(foes?foes+' rival'+(foes===1?'':'s'):'Unopposed'):'Full load',
    steal:!space?'Full load':mark==null?'No target':'Up to '+Math.min(space,4,r.table[mark].load)+' from #'+(mark+1),
    bank:space===W.capacity?'Empty load':threat?'Block raid · +'+r.table[0].load:'Secure '+r.table[0].load
  };
  const locked=!e.practice&&U.s.phase!=='yard';
  const tip=!space?'Full load! Bank now.':e.orders.length===W.rounds-1?'Last call. All loads bank after this round.':threat?'Raid incoming. Bank to block it.':'';
  return '<div class="wwCallout" role="status">'+last+' <b>'+tip+'</b></div>'+
    (locked?'<div class="wwFoot">Lineup locked. Resume before the next lock this season.</div>':
      '<div class="wwOrders">'+Object.keys(labels).map((c,k)=>btn('wormCall:'+c,
        '<span>'+icon(['wheat','sparkles','wind','shield-check'][k],18)+' '+labels[c]+'</span><small>'+hints[c]+'</small>',
        c==='bank'&&(threat||!space)?'green':c==='tug'&&plan.value===5?'gold':'outline',!plan.legal.includes(c))).join('')+'</div>')+
    '<div class="wwFoot">'+(e.practice?'Practice · Close to leave': 'Calls saved · Close to pause')+' · Load limit '+W.capacity+'</div>';
}
function minText(space){return space<=2?'+'+space:'+2–'+Math.min(4,space)}
function show(event,lobbyOpen=false,animate=false){
  const state=W.replay(U.s,event);
  const playing=animate&&!U.prefs.calm&&!U.prefs.instant;
  const v=view={event,state,playing,lobbyOpen,elapsed:0};
  const final=state.done&&!playing;
  const n=event.orders.length+(playing?0:1);
  const value=playing?state.history.at(-1).value:state.plan?.value;
  const headline=lobbyOpen?'Four farms · Six rounds':final?'Podium':(event.practice?'Practice · ':'')+'Round '+n+' / '+W.rounds;
  const badges=Array.from({length:W.rounds},(_,i)=>'<i class="'+(i<n-1||final?'won':i===n-1?'now':'')+'"></i>').join('');
  const body='<section class="ww"><div class="wwTitle">'+C.itemIcon('olympics')+'<h3>Worm Wars</h3><div>'+headline+
    (final||lobbyOpen?'':'<div class="wwRounds" aria-hidden="true">'+badges+'</div>')+'</div></div>'+
    '<canvas width="'+G.width*2+'" height="'+G.height*2+'" aria-label="Worm Wars garden. You are bird 1, lower left."></canvas>'+
    (lobbyOpen?lobby(event):score(v)+coaching(v)+(playing?'':log(v)))+(playing?'':rules())+'</section>';
  U.dialog('Chicken Olympics · Season '+U.s.season,body);
  v.canvas=popup.querySelector('.ww canvas');
  v.value=value;
  const active=popup.querySelector(lobbyOpen?'[data-do="olympics:'+event.field[0].id+'"]':playing?'[data-do="wormSkip"]':final?'[data-do="close"]':'.wwOrders button:enabled');
  active?.focus({preventScroll:true});
  if(!lobbyOpen&&!playing)C.a11y?.announce(headline+' '+popup.querySelector('.wwCallout,.wwResult')?.textContent);
  paint(v);
  if(!U.prefs.calm)requestAnimationFrame(now=>frame(v,now));
}
function paint(v){
  const turn=v.playing?v.state.history.at(-1):null;
  const phase=v.playing?Math.min(1,v.elapsed/2350):0;
  if(v.playing&&phase>=1)return finish(v);
  if(v.playing&&phase>.51&&!v.cue){
    v.cue=true;
    if(turn.tug.length>1&&turn.plays[0].action==='tug')C.soundscape?.stinger('counter-clash');
    else U.sfx(turn.plays[0].gain?'peck':'thud');
  }
  v.actors=G.paint(v.canvas,v.event.field,v.value,turn,phase,v.elapsed/1000,v.state.done&&!v.playing?v.state.places:null);
}
function frame(v,now){
  if(v!==view||!alive(v))return;
  const dt=now-(v.time??now);
  if(dt>(v.playing?31:80)){
    v.elapsed+=Math.min(dt,140)*(v.playing?U.prefs.speed:1);
    paint(v);v.time=now;
  }
  v.time??=now;
  if(view===v)requestAnimationFrame(t=>frame(v,t));
}
function finish(v){
  if(v.state.done&&v.state.places[0]===1)C.soundscape?.stinger('milestone-chime');
  show(v.event);
}
function open(id){
  const s=U.s,o=U.me();
  if(!id&&s.board?.worms)return show(s.board.worms);
  const bird=o.roster.includes(id)?id:o.roster.find(k=>s.birds[k].pep)||o.roster[0];
  show(W.draw(s,bird),true);
}
async function act(action,key,commit){
  const v=view;
  if(!alive(v))return;
  if(action==='wormSkip')return finish(v);
  if(action==='wormPractice')return show(W.draw(U.s,+key,++practice));
  if(action==='wormEnter'){
    await commit('wormEnter',{bird:+key});
    if(alive(v))show(U.s.board.worms);
    return;
  }
  const e=v.event;
  if(!v.state.plan?.legal.includes(key)||v.playing||v.lobbyOpen)return;
  if(e.practice)return show({...e,orders:[...e.orders,key]},false,true);
  await commit('wormCall',{call:key,round:e.orders.length});
  if(alive(v))show(U.s.board.worms,false,true);
}
function describe(){
  const v=view;
  if(!alive(v))return;
  const {event:e,state:r}=v;
  return {event:'Worm Wars',practice:!!e.practice,mode:v.lobbyOpen?'selection':v.playing?'playing':r.done?'results':'coach',
    calls:e.orders,round:Math.min(W.rounds,e.orders.length+Number(!v.playing)),rounds:W.rounds,capacity:W.capacity,
    field:e.field.map((b,i)=>({...b,name:U.s.birds[b.id].name,seat:i+1})),table:v.playing?r.history.at(-1).before:r.table,
    plan:!v.lobbyOpen&&!v.playing?r.plan:null,places:r.done&&!v.playing?r.places:null,
    coordinates:'440 × 198, top left, x right and y down. Targets are zero-based field indexes.',actors:v.actors};
}
const advance=window.advanceTime;
window.advanceTime=ms=>{
  if(!alive(view))return advance(ms);
  if(Number.isFinite(ms)&&!U.prefs.calm){view.elapsed+=Math.max(0,ms);paint(view)}
};
U.wormCoach={open,act,describe};
})();
