// Both formats share the season board and one entry per event.
(() => {
'use strict';
const C=CTL,U=C.ui,B=C.bout,{btn,esc,icon}=U,popup=document.getElementById('popup');
const events=U.olympicEvents=[
  {key:'worms',action:'wormWars',coach:U.wormCoach,symbol:'wheat',title:'Worm Wars'},
  {key:'flight',action:'flight',coach:U.flightCoach,symbol:'feather',title:'Flight School'},
  {key:'obstacles',action:'obstacles',coach:U.obstacleCoach,symbol:'flag',title:'Obstacle Course'},
  {key:'relayRace',action:'relayRace',coach:U.relayCoach,symbol:'repeat-2',title:'Relay Race',pair:true},
  {key:'tug',action:'tug',coach:U.tugCoach,symbol:'tug',title:'Tug of War',pair:true}
];
const places=['Gold','Silver','Bronze','4th place'];
const sportName=key=>U.s.board?.[key]?.live?C.medals.event(key).title:events.find(e=>e.key===key).title;
function pips(now,was=now,n=6){
  return '<span class="olyPips" aria-hidden="true">'+Array.from({length:n},(_,i)=>
    '<i class="'+(i<Math.min(was,now)?'lit':i<now?'gained':i<was?'spend':'')+'"></i>').join('')+'</span>';
}
U.olympicTip=key=>'<div class="wwIntro">'+(U.s.board?.[key]?'Free practice · No rewards':C.medals.event(key).tip)+'</div>';
function prizes(key,birds){
  const skill=C.medals.event(key).primary;
  const rows=places.map((place,i)=>{
    const {coins,prestige,xp}=C.medals.payout(key,i+1);
    return '<div><b>'+place+'</b><span>'+coins+' coins · '+prestige+' prestige · '+xp+' XP</span></div>';
  }).join('');
  const progress=birds.map(b=>{
    const xp=b.podium?.xp[skill]||0;
    return esc(b.name)+' '+(xp>=6?'+1 '+C.skills[skill]:xp+'/6 XP');
  }).join(' · ');
  return '<details class="olyPrizes"><summary>Rewards · 1 entry per season</summary>'+
    '<div class="olyRanking">'+rows+'</div><p>Play and Watch pay the same. Each bird earns XP. At 6 XP, gain +1 '+C.skills[skill]+' permanently, once per bird.</p>'+
    '<strong>'+progress+'</strong><p>Coach awards medals and prestige only.</p></details>';
}
// The event's own name. All events, in the bar above, leads to the other four.
U.olympicTitle=selected=>{
  const {symbol,title}=events.find(e=>e.action===selected);
  return '<h3>'+icon(symbol,22)+title+'</h3>';
};
U.olympicDialog=body=>U.dialog('Chicken Olympics',body,'<span class="olySeason">· Season '+U.s.season+'</span>'+
  btn('olympicBoard',icon('medal',17)+'All events','gold olyBack'));
// Every event is played out in one wheat field that fills the window. Calls sit
// on the field. Choosing birds and reading results happen on a sheet of linen.
// `entry` is who is in it, `at` and `of` say how far along it is, and `match` is
// for an event with more than one.
U.mownDialog=({cls,mode,key,headline,label,field='',sheet='',more='',entry,at=0,of=1,match='',replay=false})=>{
  B.stop();B.drop();
  U.olympicDialog('<section class="mown '+cls+'" data-mode="'+mode+'"><canvas class="mwScene" aria-label="'+label+'"></canvas>'+
    '<div class="mwWords" aria-hidden="true"></div>'+
    '<div class="wwTitle">'+U.olympicTitle(key)+'<div>'+headline.replace(/^Practice( · | )/,'<span class="mwDry">$&</span>')+'</div></div>'+field+
    (sheet?'<div class="ocPanel mwSheet">'+sheet+(more?'<div class="mwMore">'+more+'</div>':'')+'</div>':more?'<div class="mwMore">'+more+'</div>':'')+'</section>');
  if(mode==='play')C.carried.warm();
  const canvas=popup.querySelector('.mwScene');
  setTheScene(canvas,{mode,key,entry,at,of,match,replay});
  return canvas;
};
// Going from choosing a bird to the first call, the field is mown for the event.
// After that the light goes and the music fills out as the calls run out.
let was={},along={at:0,of:1};
const crew=entry=>entry.field.flatMap(team=>C.medals.members(team)).map(b=>U.s.birds[b.id]);
function setTheScene(canvas,{mode,key,entry,at,of,match,replay}){
  const live=mode==='coach'||mode==='play',{title}=events.find(e=>e.action===key),name=was.key===key&&was.match&&was.match!==match?match:title;
  const opens=mode==='coach'&&!at&&!replay&&(was.mode==='pick'||was.key!==key||was.match!==match),wait=!live||replay?null:'wait-'+(at>=of-1?2:at*3>=of?1:0);
  was={mode,key,match:live?match:''};along={at,of,done:mode==='done',live};
  if(mode==='pick'){C.score.ready('open','wait-0','wait-1');if(B.moves()){B.ready(canvas,title,crew(entry));B.ready(canvas,C.medals.event(events.find(e=>e.action===key).key).title)}}
  if(live&&at>=of-2)C.score.ready('tally','win','carry');
  if(live&&at>=of-1&&B.moves())B.soon(canvas,4);
  if(opens&&B.begin(canvas,{name,note:name===title?match:'',birds:crew(entry),root:canvas.parentElement,then:()=>C.score.stage('wait-0')}))return;
  if(!B.lit())C.score.stage(wait);
}
function leaveField(){B.stop();B.drop();was={};C.mown.dusk(0);if(!B.lit())C.score.stage()}
// What the coach's own events run out at the end: [how far, from 0 to 1, what to
// say when they stop, or as they go] for each farm.
U.tallyRows=(entry,places,each)=>entry.field.map((team,i)=>{
  const birds=C.medals.members(team).map(b=>U.s.birds[b.id]),[share,text]=each(i);
  return {birds,name:both(birds),won:places[i]===1,share,text:typeof text==='function'?text:f=>f<1?'':text};
});
// The clock so far: you on the left, whoever else is out there on the right.
U.mownClock=({who,meter='',note='',rivals,times,seconds,route=''})=>{
  const lead=Math.min(...times),begun=times.some(Boolean),gap=i=>times[i]===lead?'':'+'+seconds(times[i]-lead);
  const order=[1,2,3].sort((a,b)=>times[a]-times[b]),first=order[0];
  return '<div class="mwSides mwClock"><div class="mwSide"><b>You · '+who+'</b><span>'+(begun?seconds(times[0])+' · '+(gap(0)||'Leading'):'Ready')+'</span>'+
    '<small>'+meter+note+'</small></div>'+route+
    '<div class="mwSide theirs"><b>'+(begun?'#'+(first+1)+' · '+rivals[first]:'Three rivals')+'</b><span>'+(begun?gap(first)||(times[0]===lead?'Level':'Leading'):'')+'</span>'+
    '<small>'+(begun?order.slice(1).map(i=>'<span>#'+(i+1)+' '+rivals[i]+' '+(gap(i)||'Level')+'</span>'):[1,2,3].map(i=>rivals[i])).join(begun?'':' · ')+'</small></div></div>';
};
U.olympicEntry=(key,ids,enter,practice)=>{
  const s=U.s,existing=s.board?.[key],locked=s.phase!=='yard'||U.stale;
  const birds=ids.map(id=>s.birds[id]),tired=birds.some(b=>!b.pep);
  const cost=birds.length===2?'1 Pep each':'1 Pep';
  const label=U.stale?'Reload save':U.readonly?'Read-only':locked?'Lineup locked':tired?'Needs '+cost:'Coach · '+cost;
  const medal=existing?btn(events.find(e=>e.key===key).action,C[key].result(s)?'View results':'View entry','outline'):
    btn(enter,label,'outline',locked||tired||U.readonly);
  const hint=existing?'Practice leaves your medal entry unchanged.':
    U.stale?'Reload the latest save to enter.':U.readonly||locked?'Free practice uses no Pep.':
    tired?'Choose '+(birds.length===2?'two rested birds':'a rested bird')+' or practice for free.':
    'Pep after entry '+birds.map(b=>'<span>'+esc(b.name)+pips(b.pep-1,b.pep,4)+(b.pep-1)+'/4</span>').join('');
  const risks=existing||tired||locked||U.readonly?[]:birds.flatMap(b=>{
    if(b.pep===3)return [esc(b.name)+' can only Coast if picked to race today.'];
    if(b.pep===2&&!C.resistsFatigue(b))return [esc(b.name)+' will be tired for today’s race (−1 skill).'];
    return [];
  });
  const party=C.medals.event(key);
  const arena=existing?'':'<section class="olyLive">'+
    '<div class="olyPitch"><b>'+icon('medal',22)+party.title+'</b><span>'+cost+' · '+U.skillIcon(party.primary,16)+C.skills[party.primary]+' XP</span></div>'+
    '<p>'+party.help+' '+(key==='tug'?'Win the semifinal to reach the gold match.':key==='relayRace'?'Both runners contribute their skills.':'')+'</p>'+
    '<div class="wwFoot olyPep">'+hint+'</div>'+
    (risks.length?'<div class="olyRisk">'+risks.join(' ')+'</div>':'')+
    entryButtons(key,ids,locked||tired||U.readonly)+
    prizes(key,birds)+'</section>';
  return arena+(existing?'<div class="wwFoot olyPep">'+hint+'</div>':'')+
    '<div class="wwButtons">'+medal+btn(practice,'Free practice','outline')+'</div>'+
    btn('carnival:'+key+':'+ids.join(','),icon('sparkles',17)+' Local exhibition · No rewards','outline wide');
};
function entryButtons(key,ids,blocked){
  const args=':'+key+':'+ids.join(',');
  return '<div class="olyChoices">'+btn('medalPlay'+args,icon('circle-play',19)+' Play','green',blocked)+
    (key==='tug'?btn('medalDuo'+args,'2 players','outline',blocked):'')+
    btn('medalWatch'+args,icon('eye',17)+' Watch','gold',blocked)+'</div>';
}
function sport(key,id){
  if(U.s.board?.[key]?.live)return scorecard(key);
  return events.find(e=>e.key===key).coach.open(id);
}
function liveReport(key){
  const s=U.s,e=s.board[key],r=C[key].result(s),game=C.medals.event(key);
  return {event:game.title,key,mode:r?'results':'entered',live:true,heats:e.live.heats,
    ids:C.medals.members(e.field[0]).map(b=>b.id),earned:e.live.earned,result:r,
    prize:r?C.medals.payout(key,r.place):null};
}
// Against the clock, whoever took longest gets the least far.
U.clockShare=(times,i)=>{const best=Math.min(...times),worst=Math.max(...times);return worst===best?1:1-.62*(times[i]-best)/(worst-best)*Math.min(1,(worst-best)/best*5+.3)};
// ---- How an event ends: carried home by the birds you beat, or doing the
// carrying. `gap` says how far apart you and farm `i` were.
const both=birds=>birds.map(b=>b.name).join(' & '),listed=names=>names.length<2?names.join(''):names.slice(0,-1).join(', ')+' and '+names.at(-1);
function home({title,field,places,ride,carry,metal,gap,got='',said='',note='',next,more}){
  const teams=field.map(team=>C.medals.members(team).map(b=>U.s.birds[b.id])),[mine]=teams,[place]=places,pair=mine.length>1;
  const order=[1,2,3].sort((a,b)=>places[a]-places[b]),top=ride||(place===1?[0]:[]).concat(order.filter(i=>places[i]===1));
  const up=top.includes(0),rest=carry||(up?[]:[0]).concat(order.filter(i=>!top.includes(i))),joint=place===1&&top.length>1,who=both(mine),won=listed(top.map(i=>both(teams[i])));
  C.carried.show({win:top.flatMap(i=>teams[i]).slice(0,4),beaten:rest.flatMap(i=>teams[i]),away:carry&&teams.flatMap((t,i)=>top.includes(i)||rest.includes(i)?[]:t),place,metal,team:mine.length,
    title:joint?'Joint gold':C.medals.labels[place-1],
    line:joint?won+' share '+title:place===1?who+(pair?' win ':' wins ')+title:who+(pair?' come ':' comes ')+U.ordinal(place)+' in '+title,
    note:note||(joint||!gap?'':place===1?both(teams[order[0]])+(pair?' were ':' was ')+gap(order[0])+' behind.':won+(top.length>1?' shared the win, ':' won, ')+gap(top[0])+' ahead of you.'),
    got,said,next,more});
}
const {many}=U;
// The coach's own events hand over their final places.
U.coachHome=(key,e,places,gap,note)=>{
  // Winning has a tune of its own. Without the music there is still a chime.
  if(places[0]===1&&!C.score.audible())C.soundscape?.stinger('milestone-chime');
  home({title:events.find(x=>x.key===key).title+(e.practice?' practice':''),field:e.field,places,gap,note,
  got:!e.practice&&places[0]<4?'<span>+'+C[key].awards[places[0]-1]+' prestige</span>':'',
  next:['All events',()=>U.olympics.board()],more:['Scores and replays']});
};
function rideHome(key){
  const e=U.s.board[key],{result:r,prize}=liveReport(key),{title}=C.medals.event(key),{heats}=e.live,last=heats.at(-1),press=q=>()=>popup.querySelector(q)?.click();
  const next=report().rows,onward=next.find(row=>row.state==='active')||next.find(row=>row.state==='open'),xp='+'+prize.xp+' '+C.skills[prize.skill]+' XP';
  const spec={title,field:e.field,got:(prize.coins?'<span><i class="coin" aria-hidden="true">¢</i>+'+prize.coins+'</span>':'')+(prize.prestige?'<span>+'+prize.prestige+' prestige</span>':'')+'<span>'+xp+'</span>',
    said:prize.coins+' coins, '+prize.prestige+' prestige, '+xp+' per bird.',
    next:onward?['Next: '+onward.title,press('.olyNext')]:['All events',press('.olyFinish button')],more:['Scores and training',()=>popup.querySelector('.olyRibbon h2')?.focus({preventScroll:true})]};
  if(key==='tug'){
    // Two matches decide it. Whoever won the last one rides. The bronze match is
    // only between two pairs, so nobody else is there to carry.
    const foe=heats[0].next,final=heats[0].won,match=(final?'gold':'bronze')+' match',places=[r.place,4,4,4];
    places[foe]=r.place%2?r.place+1:r.place-1;
    if(final)places[1]=3;
    const names=both(C.medals.members(e.field[foe]).map(b=>U.s.birds[b.id]));
    return home({...spec,places,ride:[last.won?0:foe],carry:final?null:[last.won?foe:0],metal:final?0:2,note:last.won?'You beat '+names+' in the '+match+'.':names+' won the '+match+'.'});
  }
  home({...spec,places:last.scores.map(n=>1+last.scores.filter(x=>x>n).length),gap:i=>many(Math.abs(last.scores[i]-last.scores[0]),'point')});
}
function scorecard(key,celebrate=false){
  leaveField();
  const s=U.s,e=s.board[key],game=C.medals.event(key);
  const {ids,result:r,prize,heats,earned}=liveReport(key);
  const athletes=ids.map(id=>s.birds[id]),last=heats.at(-1);
  const title=r?C.medals.labels[r.place-1]:checkpoint(key,e);
  const score=last?'<strong class="olyLine">'+esc(last.detail)+'</strong>':'';
  const crew=athletes.map((b,i)=>{
    const x=earned?.[i],level=x&&x.before<6&&x.after>=6;
    const runner=C.medals.members(e.field[0])[i];
    const line=x?'+'+prize.xp+' '+C.skills[prize.skill]+' XP':
      [game.primary,game.secondary].map(k=>C.skills[k]+' '+(runner.skills?.[k]??(k?runner.flair:runner.dash))).join(' · ');
    const bar=x?'<span class="olyGain">'+pips(x.after,x.before)+'<b>'+(level?'+1 '+C.skills[prize.skill]:x.after>=6?'Mastered':x.after+'/6')+'</b></span>':'';
    return '<div class="olyAthlete'+(level?' level':'')+'">'+C.chicken(b)+'<div><strong>'+esc(b.name)+'</strong><small>'+line+'</small>'+bar+'</div></div>';
  }).join('');
  const reward=r?'<div class="olyReward">'+(prize.coins?'<span>'+U.coin(prize.coins)+' coins</span><span>+'+prize.prestige+' prestige</span>':'+'+prize.xp+' '+C.skills[prize.skill]+' XP')+'</div>':'';
  const rows=key==='tug'?heats.map((h,i)=>{
    const foe=e.field[i?heats[0].next:1];
    const tied=h.scores[0]===h.scores[2]?' · Level, so grip decides':'';
    return '<div>'+U.crest(foe.owner)+'<span><small>'+(i?heats[0].won?'Gold match':'Bronze match':'Semifinal')+tied+'</small>'+esc(s.owners[foe.owner].farm)+'</span><b>'+esc(h.detail)+'</b><em class="'+(h.won?'won':'lost')+'">'+(h.won?'Win':'Loss')+'</em></div>';
  }).join(''):!r?'':e.field.map((team,i)=>({team,i,n:last.scores[i]})).sort((a,b)=>b.n-a.n).map(({team,i,n})=>
    '<div class="'+(i?'':'olyHome')+'"><b>#'+(1+last.scores.filter(x=>x>n).length)+'</b>'+U.crest(team.owner)+'<span>'+
    esc(C.medals.members(team).map(b=>s.birds[b.id].name).join(' & '))+'<small>'+esc(s.owners[team.owner].farm)+'</small></span><b>'+n+' pts</b></div>').join('');
  const block=U.stale?'Reload the latest save to continue.':U.readonly?'Read-only · Resume in the active tab.':
    s.phase==='yard'?'':s.day===8?'This season’s medal entries have closed.':'Resume on the farm before the last lineup lock.';
  const opponent=key==='tug'&&!r?'<strong>Against '+esc(s.owners[e.field[heats[0]?.next??1].owner].farm)+'</strong>':'';
  const away=athletes.filter(b=>!U.me().roster.includes(b.id)).map(b=>esc(b.name));
  const note=away.length?'Medals and XP stay with the original entrants, including '+away.join(' & ')+'.':'Entry saved. Resume without spending more Pep.';
  const play=r?'':block?'<p>'+block+'</p>':opponent+
    '<p>'+game.help+' '+game.tip+'</p>'+entryButtons(key,ids,false)+'<small>'+note+'</small>';
  const board=r?report():null,next=board?.rows.find(row=>row.state==='active')||board?.rows.find(row=>row.state==='open');
  const proceed=next?btn(events.find(x=>x.key===next.key).action,(next.state==='active'?'Resume ':'Next · ')+next.title+icon('arrow-right',17),'green wide olyNext'):'';
  U.olympicDialog('<section class="olyCard" data-medal="'+key+'">'+
    '<div class="olyRibbon place'+(r?.place||0)+'"><canvas width="'+(r?480:248)+'" height="'+(r?240:128)+'" aria-hidden="true"></canvas>'+
    '<div><small>'+game.title+'</small><h2>'+icon(r&&r.place<=3?'medal':'flag',29)+title+'</h2>'+reward+'</div></div>'+
    '<div class="olyCrew">'+crew+'</div>'+play+(key==='tug'?'':score)+'<div class="olyRanking">'+rows+'</div>'+
    (r?'<p class="olySaved">'+icon('check',16)+' Saved · '+board.completed+' of 5 events complete</p>':'')+
    '<div class="olyFinish">'+btn('olympicBoard',board?.completed===5?'Season results':'All events',(next?'outline':'green')+' wide')+proceed+'</div>'+
    btn('carnival:'+key+':'+ids.join(','),'Local exhibition · No rewards','outline wide')+'</section>');
  const canvas=popup.querySelector('.olyCard canvas');
  if(r)U.podiumArt(canvas,athletes,r.place);
  else illustrate(canvas,key);
  const heading=popup.querySelector('.olyRibbon h2');
  heading.tabIndex=-1;heading.focus({preventScroll:true});
  if(celebrate&&r)return rideHome(key);
  C.a11y?.announce(game.title+' · '+title+(r?' · '+prize.coins+' coins, '+prize.prestige+' prestige, '+prize.xp+' '+C.skills[prize.skill]+' XP per bird.':''));
}
function checkpoint(key,e){
  if(e.live)return !e.live.heats.length?key==='tug'?'Semifinal':'Medal event':e.live.heats[0].won?'Gold match':'Bronze match';
  if(key==='worms')return 'Round '+(e.orders.length+1)+' of 6';
  if(key==='flight'){
    const cue=e.attempts.length&&!e.attempts.at(-1).cue;
    return 'Jump '+(e.attempts.length+(cue?0:1))+(cue?' · At ramp':' of 3');
  }
  if(key==='obstacles')return C.obstacles.stages[e.orders.length].name;
  if(key==='relayRace')return C.relayRace.legs[e.calls.length];
  const m=C.tug.replay(U.s,e).current;
  return m.title+' · '+(m.pull>C.tug.limit?'Decider':'Pull '+m.pull);
}
function score(key,n){
  if(key==='worms')return n+' pts';
  if(key==='flight')return (n/10).toFixed(1)+' m';
  if(key==='tug')return (n>0?'+':'')+n+' net';
  return C[key].seconds(n);
}
function report(){
  const s=U.s,medals=[0,0,0],earned={coins:0,prestige:0,xp:0};
  const rested=U.me().roster.filter(id=>s.birds[id].pep>0).length;
  const locked=s.phase!=='yard',closed=locked&&s.day===8;
  const rows=events.map(({key,title,pair})=>{
    const e=s.board?.[key],cost=pair?2:1;
    const item={key,title,cost};
    if(e?.live)item.title=C.medals.event(key).title;
    if(!e){
      const reason=U.stale?'Reload save':U.readonly?'Read-only':closed?'Season closed':locked?'Lineup locked':rested<cost?'Low Pep':null;
      const game=C.medals.event(key);
      return {...item,title:reason?title:game.title,state:reason?'practice':'open',detail:reason?'Free practice':title+' · '+C.skills[game.primary]+' XP',label:reason?'Practice':pair?'Choose pair':'Choose bird',
        sub:reason||(pair?'1 Pep each':'1 Pep')};
    }
    const members=pair?e.field[0].runners:[e.field[0]];
    const detail=members.map(b=>s.birds[b.id].name).join(' & ');
    const result=C[key].result(s);
    if(result){
      if(result.place<4)medals[result.place-1]++;
      const prize=C.medals.payout(key,result.place);
      earned.prestige+=prize.prestige;
      if(result.live){
        earned.coins+=prize.coins;
        earned.xp+=prize.xp*members.length;
      }
      return {...item,state:'finished',detail,place:result.place,label:places[result.place-1],
        sub:result.live?(key==='tug'?e.live.heats.at(-1).detail:result.score+' pts'):score(key,result.score)};
    }
    const label=closed?'Closed':U.stale?'Reload save':U.readonly?'Read-only':locked?'Paused':'Resume';
    return {...item,state:closed?'closed':locked||U.readonly||U.stale?'paused':'active',label,detail,sub:checkpoint(key,e)};
  });
  return {event:'Chicken Olympics',mode:'board',season:s.season,day:s.day,medals,earned,
    completed:rows.filter(r=>r.state==='finished').length,rows};
}
function board(){
  leaveField();
  const r=report();
  const complete=r.completed===events.length;
  const tally=r.medals.map((n,i)=>'<span class="olyMedal place'+(i+1)+(n?'':' empty')+'">'+icon('medal',23)+places[i]+' '+n+'</span>').join('');
  const rows=r.rows.map(({key,state,title,label,sub,detail,place},i)=>{
    const award=place<=3?icon('medal',21):'';
    const active=state==='open',skill=C.medals.event(key).primary;
    const description=active?events[i].title+' · '+U.skillIcon(skill,15)+' '+C.skills[skill]+' XP':esc(detail);
    return btn(events[i].action,'<canvas width="248" height="128" aria-hidden="true"></canvas>'+
      '<span class="olyName"><b>'+title+'</b><small>'+description+'</small></span>'+
      '<span class="olyStatus place'+(place||0)+'"><b>'+award+label+'</b><small>'+esc(sub)+'</small></span>'+
      icon('chevron-right',18),'outline olyEvent '+state+(place?' rank'+place:''));
  }).join('');
  const deadline=U.s.day===8&&U.s.phase!=='yard'?'Medal entries closed for this season.':
    (r.day===8?'Finish before today’s lineup lock.':'Finish before lineup lock on day 8.');
  const {coins,prestige,xp}=r.earned;
  const rewards=r.completed?U.coin(coins)+' coins · '+prestige+' prestige · '+xp+' flock XP':
    r.rows.some(x=>x.state==='open')?'Play or watch · Coins, prestige &amp; XP':'';
  U.dialog('Chicken Olympics · Season '+r.season,'<section class="olyBoard'+(complete?' complete':'')+'">'+
    '<div class="olyTop"><span>'+icon('trophy',25)+' '+r.completed+' of '+events.length+' complete</span><div>'+tally+'</div></div>'+
    (rewards?'<div class="olyEarnings">'+rewards+'</div>':'')+
    '<div class="olyRows">'+rows+'</div><div class="wwFoot">'+(r.completed===events.length?'':'Day '+r.day+' of 8 · '+deadline)+'</div>'+
    btn('carnival',icon('sparkles',18)+' Exhibition · No rewards','outline wide')+'</section>');
  popup.querySelectorAll('.olyEvent canvas').forEach((canvas,i)=>{
    const key=events[i].key,team=U.s.board?.[key]?.field[0];
    illustrate(canvas,key,team&&C.medals.members(team).map(b=>U.s.birds[b.id]));
  });
  (popup.querySelector('.olyEvent.active,.olyEvent.paused')||popup.querySelector('.olyEvent.open')||
    popup.querySelector('.olyEvent')).focus({preventScroll:true});
  C.a11y?.announce('Chicken Olympics · '+r.completed+' of '+events.length+' complete. '+(complete?coins+' coins, '+prestige+' prestige and '+xp+' flock XP.':deadline));
}
function unfinished(){
  return events.filter(e=>U.s.board?.[e.key]&&!C[e.key].result(U.s));
}
// Events entered this season and still waiting for a call.
const waiting=()=>U.s.phase==='yard'?unfinished().length:0;
function warnBeforeLock(){
  const s=U.s;
  if(s.day!==8||s.phase!=='yard'||U.readonly||U.stale)return false;
  const pending=unfinished();
  if(!pending.length)return false;
  const rows=pending.map(({key,action,symbol})=>
    btn(action,icon(symbol,22)+'<b>'+sportName(key)+'</b><small>'+esc(checkpoint(key,s.board[key]))+'</small>'+
      icon('chevron-right',16),'outline',false,'Resume '+sportName(key))
  ).join('');
  U.dialog('Last day of the Olympics','<section class="olyDeadline">'+
    '<p>Locking today’s lineup closes these medal entries for the season. You can still finish them now.</p>'+
    rows+'<div class="row foot">'+btn('close','Back to farm','outline')+btn('lockAnyway','Lock anyway','gold')+'</div></section>');
  popup.querySelector('.olyDeadline button').focus({preventScroll:true});
  return true;
}
function open(){
  // Preserve the shortcut for a single scorecard. Let the coach choose when
  // several competitions need attention instead of imposing a sport order.
  const entered=events.filter(e=>U.s.board?.[e.key]);
  const pending=unfinished();
  const target=pending.length===1?pending[0]:entered.length===1&&!U.s.board[entered[0].key].live?entered[0]:null;
  if(target&&U.s.phase==='yard')return sport(target.key);
  board();
}
function describe(){
  if(!popup.open)return;
  if(popup.querySelector('.olyBoard'))return report();
  const medal=popup.querySelector('[data-medal]')?.dataset.medal;
  if(medal&&U.s?.board?.[medal]?.live)return liveReport(medal);
  for(const e of events){
    const view=e.coach.describe();
    if(view)return film?.duration?{...view,playback:film.status()}:view;
  }
}
// All five sports share one clock. A frame only reads the settled turn.
// Dragging the playhead pauses the clip and never repeats a coaching action.
let film;
U.clipPanel=(v,title,detail,skip,back)=>
  '<div class="wwPlayback"><div class="wwTicker">'+title+'</div>'+
  (v.still?'':'<input class="olySeek" aria-label="Animation position" type="range" min="0" max="100" step="1" value="0">')+
  '<div class="wwSkip"><span>'+detail+'</span><div class="olyControls">'+
  (v.still?'':btn('olyPause','Pause','outline')+btn('olySlow','½×','outline',false,'Half speed'))+
  btn(skip,v.still?back:'Skip','outline')+'</div></div></div>';
U.playClip=(key,v,duration,paint,finish,idleDelay)=>{
  stop();
  const playing=!!(v.playing||v.turn);
  const sound=playing&&!v.still?C.olympicAudio.track(key,v,duration):null;
  const seek=popup.querySelector('.olySeek'),pause=popup.querySelector('[data-do="olyPause"]');
  const slow=popup.querySelector('[data-do="olySlow"]');
  let paused=false,half=false,then,settle;
  const connected=()=>film===clip&&popup.open&&v.canvas.isConnected;
  const speed=()=>!playing?1:half ? .5 : U.prefs.speed;
  function render(){
    v.phase=v.still?1:playing?Math.min(1,v.elapsed/duration):0;
    if(along.live||along.done)C.mown.dusk(along.done?1:(along.at+(playing?v.phase:0))/along.of);
    if(seek){
      const percent=Math.round(100*v.phase);
      seek.value=percent;
      seek.style.setProperty('--progress',percent+'%');
      seek.setAttribute('aria-valuetext',(v.elapsed/1000).toFixed(1)+' of '+(duration/1000).toFixed(1)+' seconds');
    }
    B.over(v.canvas,()=>paint(v));
    if(!paused)sound?.sync(v.elapsed,speed());
  }
  function advance(ms){
    if(paused||!connected()||U.prefs.calm||!Number.isFinite(ms))return;
    v.elapsed+=Math.max(ms,0);
    // A clock that is wound by hand has nobody watching the beginning or the end.
    if(C.studio.strict())B.skip();else B.tick(v.canvas,ms);
    if(playing&&v.elapsed>=duration){
      stop();
      if(!v.ending||!B.moves())return finish(v);
      return B.finish(v.canvas,{rows:v.ending(),shout:({obstacles:'Final times',relayRace:'Final times',tug:'All over!'})[key]||'Final score',root:v.canvas.parentElement},()=>finish(v));
    }
    render();
  }
  function tick(now){
    clip.raf=0;
    if(!connected()||paused)return;
    if(document.hidden){then=undefined;return}
    then??=now;
    const dt=now-then;
    if(dt>=(playing||B.opening(v.canvas)?15:idleDelay)){
      then=now;advance(Math.min(100,dt)*speed());
    }
    if(connected()&&!paused&&!document.hidden)clip.raf=requestAnimationFrame(tick);
  }
  function resume(){
    if(!connected()||paused||U.prefs.calm||document.hidden||clip.raf)return;
    then=undefined;
    clip.raf=requestAnimationFrame(tick);
  }
  function hold(on){
    paused=on;
    pause.textContent=paused?'Play':'Pause';
    pause.setAttribute('aria-pressed',String(paused));
    if(clip.raf){cancelAnimationFrame(clip.raf);clip.raf=0}
    then=undefined;
    if(paused)sound?.stop();
    else if(!U.prefs.calm){
      sound?.sync(v.elapsed,speed());
      resume();
    }
  }
  // Once a stopped clock has been left alone, draw exactly that moment.
  function quiet(){
    clearTimeout(settle);
    settle=setTimeout(()=>{if(connected()&&paused)C.studio.exact(render)},140);
  }
  const clip=film={
    raf:0,
    duration:playing?duration:0,connected,render,advance,sound,resume,
    refresh(){render();if(paused)quiet()},
    status:()=>({paused:paused||!!v.still,rate:speed(),progress:v.phase,still:!!v.still}),
    control(action){
      if(!seek||!connected())return;
      if(action==='olyPause')return hold(!paused);
      half=!half;slow.setAttribute('aria-pressed',String(half));
      if(!paused&&!U.prefs.calm)sound?.sync(v.elapsed,speed());
    }
  };
  if(seek){
    pause.setAttribute('aria-pressed','false');
    slow.setAttribute('aria-pressed','false');
    pause.focus({preventScroll:true});
    seek.onpointerdown=()=>hold(true);
    seek.oninput=()=>{
      hold(true);
      v.elapsed=duration*seek.valueAsNumber/100;
      render();
      // Once the slider rests, make sure every bird is in exactly that pose.
      quiet();
    };
  }
  render();
  if(!U.prefs.calm&&!document.hidden)clip.raf=requestAnimationFrame(tick);
};
const advance=window.advanceTime;
window.advanceTime=ms=>film?.connected()?film.advance(ms):advance(ms);
function stop(){
  if(!film)return;
  if(film.raf)cancelAnimationFrame(film.raf);
  film.raf=0;
  film.sound?.stop();
  film=null;
}
popup.addEventListener('close',()=>{if(!popup.open){stop();if(!U.carnival?.active()&&!C.carried.open())leaveField()}});
// Pressing anywhere on a field that is still being mown gets straight to it.
popup.addEventListener('pointerdown',e=>{if(e.target.closest?.('.mown.opening')){B.hush();B.skip()}});
// The calls are already there behind the wheat, and one of them has the keyboard.
// Until they can be seen, a key only skips.
let skipped='';
for(const type of ['keydown','keyup'])popup.addEventListener(type,e=>{
  if(['Tab','Escape'].includes(e.key)||e.ctrlKey||e.metaKey||e.altKey)return;
  const open=popup.querySelector('.mown.opening');
  if(!open&&(skipped!==e.code||type==='keydown'&&!e.repeat))return void(skipped='');
  e.preventDefault();e.stopPropagation();
  if(type==='keyup')skipped='';
  else if(open&&!e.repeat&&['Enter',' '].includes(e.key)){skipped=e.code;B.skip()}
},true);
document.addEventListener('visibilitychange',()=>{
  if(!film)return;
  if(document.hidden){
    if(film.raf){cancelAnimationFrame(film.raf);film.raf=0}
    film.sound?.stop();
  }else{
    film.resume?.();
  }
});
window.addEventListener('pagehide',()=>film?.sound?.stop());
U.olympics={refresh:()=>{if(film?.connected())film.refresh()},open,board,report,describe,sport,scorecard,stop,waiting,warnBeforeLock,illustrate,control:action=>film?.control(action),
  soundCues:()=>film?.sound?.cues||[]};

// Every event has a card: a small corner of the field with somebody in it.
// Entered events use the actual birds from this career, so a previous save's
// team can never appear on the board. The rest are kept once they are painted.
const posters=new Map();
const extras=[{color:1,sex:'R',scarf:0},{color:0,sex:'H',scarf:1}].map((b,i)=>({owner:0,comb:1,tail:2,stripe:0,...b,id:-60-i}));
const lane={seed:4,cut:[['strip',-20,96,270,96,25]],chalk:[],pools:[],props:[],crowd:[]};
const corners={
  worms:{scene:{...lane,cut:[['strip',62,92,170,92,36]],pools:[['mud',166,92,38,25]]},draw(f,who){
    f.bird(who[0],72,112,{size:104,long:.62,pose:{action:'interact',frame:1,frames:6,yaw:1.2}});
    C.wormGarden.crawl(f,168,104,.7,{size:3.9,order:74});
  }},
  flight:{scene:{...lane,chalk:[50,100,150,200].map(x=>['line','fffbea',2.4,x,73,x,119])},draw(f,who){
    f.bird(who[0],104,118,{size:92,up:34,away:16,long:.7,drift:46,pose:C.obstacleField.posture('vault',3)});
    f.over(()=>{for(let i=0;i<7;i++)f.box('#fffbea',12+i*8,104-i*7-i*i*.4,3,3)});
  }},
  obstacles:{scene:{...lane,props:[['hay',132,112,2.5,1.57],['barrels',216,112,2.2,.25]]},draw(f,who){
    f.bird(who[0],112,112,{size:94,up:40,away:24,long:.6,drift:10,pose:C.obstacleField.posture('leap',8)});
  }},
  relayRace:{scene:{...lane,chalk:[92,176].map(x=>['line','fffbea',2.4,x,71,x,121])},draw(f,who){
    f.bird(who[0],66,116,{size:88,long:.62,pose:C.obstacleField.posture('run',2)});
    f.bird(who[1],188,112,{size:88,long:.62,side:'theirs',pose:C.obstacleField.posture('run',6)});
    f.over(()=>{for(let j=-13;j<=13;j++){const x=122+j,y=92-j*.35;f.box('#33140f',x,y-5,2,11);f.box(Math.abs(Math.abs(j)-7)<2?'#fffbea':'#1c9db8',x,y-3,2,7)}});
  }},
  tug:{scene:{...lane,chalk:[['line','fffbea',2.6,124,71,124,121]]},draw(f,who){
    const [a,b]=[0,1].map(i=>f.bird(who[i],i?200:48,116,{size:92,long:.6,flip:!!i,side:i?'theirs':'mine',scarf:i,slant:.2,pose:C.tugField.haul(3,0,false)}));
    f.over(g=>{const y=Math.round((a.y+b.y)/2);C.mown.rope(g,a,b,4,5);f.box('#762433',118,y-4,13,26);f.box('#ef3027',119,y-3,11,24);f.box('#ff8252',119,y-3,3,24)});
  }}
};
function illustrate(canvas,key,birds){
  const g=canvas.getContext('2d'),id=key+canvas.width;
  if(!g)return;
  if(!birds&&posters.has(id)){g.drawImage(posters.get(id),0,0);return}
  const {scene,draw}=corners[key],who=[0,1].map(i=>birds?.[i]||extras[i]);
  const paint=()=>{
    const f=C.mown.begin(canvas,scene,0);
    draw(f,who);
    if(f.show({calm:true})&&!birds){
      const copy=canvas.cloneNode();copy.getContext('2d').drawImage(canvas,0,0);posters.set(id,copy);
    }
  };
  C.mown.card(canvas,paint);paint();
}
})();
