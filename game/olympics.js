// Both formats share the season board and one entry per event.
(() => {
'use strict';
const C=CTL,U=C.ui,{btn,esc,icon}=U,popup=document.getElementById('popup');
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
U.olympicTabs=selected=>'<span class="olympicTabs" role="group" aria-label="Olympic events">'+
  events.map(({action,symbol,title},i)=>btn(action,icon(symbol,19)+'<span>'+title+'</span><span class="olyShort">'+
    ['Worms','Flight','Course','Relay','Tug'][i]+'</span>',action===selected?'gold':'outline',action===selected,title)).join('')+'</span>';
U.olympicDialog=body=>U.dialog('Chicken Olympics',body,'<span class="olySeason">· Season '+U.s.season+'</span>'+
  btn('olympicBoard',icon('medal',17)+'All events','gold olyBack'));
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
function scorecard(key,celebrate=false){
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
    const tied=h.scores[0]===h.scores[2]?' · Tiebreak':'';
    return '<div>'+U.crest(foe.owner)+'<span><small>'+(i?heats[0].won?'Gold match':'Bronze match':'Semifinal')+tied+'</small>'+esc(s.owners[foe.owner].farm)+'</span><b>'+esc(h.detail)+'</b><em class="'+(h.won?'won':'lost')+'">'+(h.won?'Win':'Loss')+'</em></div>';
  }).join(''):!r?'':e.field.map((team,i)=>({team,i,n:last.scores[i]})).sort((a,b)=>b.n-a.n).map(({team,i,n})=>
    '<div class="'+(i?'':'olyHome')+'"><b>#'+(1+last.scores.filter(x=>x>n).length)+'</b>'+U.crest(team.owner)+'<span>'+
    esc(C.medals.members(team).map(b=>s.birds[b.id].name).join(' & '))+'<small>'+esc(s.owners[team.owner].farm)+'</small></span><b>'+n+' pts</b></div>').join('');
  const block=U.stale?'Reload the latest save to continue.':U.readonly?'Read-only · Resume in the active tab.':
    s.phase==='yard'?'':s.day===8?'This season’s medal entries have closed.':'Resume in the yard before the last lineup lock.';
  const opponent=key==='tug'&&!r?'<strong>Against '+esc(s.owners[e.field[heats[0]?.next??1].owner].farm)+'</strong>':'';
  const away=athletes.filter(b=>!U.me().roster.includes(b.id)).map(b=>esc(b.name));
  const note=away.length?'Medals and XP stay with the original entrants, including '+away.join(' & ')+'.':'Entry saved. Resume without spending more Pep.';
  const play=r?'':block?'<p>'+block+'</p>':opponent+
    '<p>'+game.help+' '+game.tip+'</p>'+entryButtons(key,ids,false)+'<small>'+note+'</small>';
  const board=r?report():null,next=board?.rows.find(row=>row.state==='active')||board?.rows.find(row=>row.state==='open');
  const proceed=next?btn(events.find(x=>x.key===next.key).action,(next.state==='active'?'Resume ':'Next · ')+next.title+icon('arrow-right',17),'green wide olyNext'):'';
  U.olympicDialog('<section class="olyCard'+(celebrate&&r&&!U.prefs.calm&&!U.prefs.instant?' celebrate':'')+'" data-medal="'+key+'">'+
    '<div class="olyRibbon place'+(r?.place||0)+'"><canvas width="'+(r?480:248)+'" height="'+(r?240:128)+'" aria-hidden="true"></canvas>'+
    '<div><small>'+game.title+'</small><h2>'+icon(r&&r.place<=3?'medal':'flag',29)+title+'</h2>'+reward+'</div></div>'+
    '<div class="olyCrew">'+crew+'</div>'+play+(key==='tug'?'':score)+'<div class="olyRanking">'+rows+'</div>'+
    (r?'<p class="olySaved">'+icon('check',16)+' Saved · '+board.completed+' of 5 events complete</p>':'')+
    '<div class="olyFinish">'+btn('olympicBoard',board?.completed===5?'Season results':'All events',(next?'outline':'green')+' wide')+proceed+'</div>'+
    btn('carnival:'+key+':'+ids.join(','),'Local exhibition · No rewards','outline wide')+'</section>');
  const canvas=popup.querySelector('.olyCard canvas');
  if(r)U.podiumArt(canvas,athletes,r.place,key,celebrate&&!U.prefs.instant);
  else illustrate(canvas,key);
  const heading=popup.querySelector('.olyRibbon h2');
  heading.tabIndex=-1;heading.focus({preventScroll:true});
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
function shortcut(){
  const pending=U.s.phase==='yard'?unfinished():[];
  const message=pending.length?'Resume '+pending.map(e=>sportName(e.key)).join(', '):events.map(e=>C.medals.event(e.key).title).join(', ');
  const count=pending.length?'<b class="pendingCount" aria-hidden="true">'+pending.length+'</b>':'';
  return btn('olympics',C.itemIcon('olympics')+count+'<span>'+(pending.length?'Resume':'Olympics')+'</span>',
    'sideKey olympicsKey',false,'Chicken Olympics · '+message);
}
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
    rows+'<div class="row foot">'+btn('close','Back to yard','outline')+btn('lockAnyway','Lock anyway','gold')+'</div></section>');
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
  let paused=false,half=false,then;
  const connected=()=>film===clip&&popup.open&&v.canvas.isConnected;
  const speed=()=>!playing?1:half ? .5 : U.prefs.speed;
  function render(){
    v.phase=v.still?1:playing?Math.min(1,v.elapsed/duration):0;
    if(seek){
      const percent=Math.round(100*v.phase);
      seek.value=percent;
      seek.style.setProperty('--progress',percent+'%');
      seek.setAttribute('aria-valuetext',(v.elapsed/1000).toFixed(1)+' of '+(duration/1000).toFixed(1)+' seconds');
    }
    paint(v);
    if(!paused)sound?.sync(v.elapsed,speed());
  }
  function advance(ms){
    if(paused||!connected()||U.prefs.calm||!Number.isFinite(ms))return;
    v.elapsed+=Math.max(ms,0);
    if(playing&&v.elapsed>=duration){stop();return finish(v)}
    render();
  }
  function tick(now){
    if(!connected()||paused)return;
    if(document.hidden){then=undefined;clip.raf=requestAnimationFrame(tick);return}
    then??=now;
    const dt=now-then;
    if(dt>=(playing?15:idleDelay)){
      then=now;advance(Math.min(100,dt)*speed());
    }
    if(connected())clip.raf=requestAnimationFrame(tick);
  }
  function hold(on){
    paused=on;
    pause.textContent=paused?'Play':'Pause';
    pause.setAttribute('aria-pressed',String(paused));
    cancelAnimationFrame(clip.raf);
    then=undefined;
    if(paused)sound?.stop();
    else if(!U.prefs.calm){
      sound?.sync(v.elapsed,speed());
      clip.raf=requestAnimationFrame(tick);
    }
  }
  const clip=film={
    duration:playing?duration:0,connected,advance,sound,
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
    };
  }
  render();
  if(!U.prefs.calm)clip.raf=requestAnimationFrame(tick);
};
const advance=window.advanceTime;
window.advanceTime=ms=>film?.connected()?film.advance(ms):advance(ms);
function stop(){
  if(!film)return;
  cancelAnimationFrame(film.raf);
  film.sound?.stop();
  film=null;
}
popup.addEventListener('close',()=>{if(!popup.open)stop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)film?.sound?.stop()});
window.addEventListener('pagehide',()=>film?.sound?.stop());
U.olympics={open,board,report,describe,sport,scorecard,stop,shortcut,warnBeforeLock,illustrate,control:action=>film?.control(action),
  soundCues:()=>film?.sound?.cues||[]};

// Cache the open-event posters. Entered events use the actual birds from
// this career, so a previous save's team can never appear on the board.
const posters=new Map();
function illustrate(canvas,key,birds){
  const g=canvas.getContext('2d');
  if(!birds&&posters.has(key)){g.setTransform(1,0,0,1,0,0);g.drawImage(posters.get(key),0,0);return}
  const rand=C.countyArt.makeRng(603+key.length);
  g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=false;
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
  function oval(c,x,y,w,h){
    for(let j=-h;j<=h;j++){
      const d=Math.round(w*Math.sqrt(1-(j/h)**2));
      rect(c,x-d,y+j,2*d+1,1);
    }
  }
  function bird(x,y,colour,pose,frame,mirror=false,size=63){
    const pic=C.sprite(birds?.[Number(mirror)]||{owner:0,sex:colour%2?'H':'R',color:colour,scarf:mirror?1:0,comb:1,tail:2,stripe:0},
      {action:pose,frame,yaw:1.2,elevation:.18,span:132,resolution:120,pivot:.8,shadow:false});
    if(!air)oval('#66341b64',x,pose==='leap'?56:y,14,3);
    g.save();g.translate(x,y);if(mirror)g.scale(-1,1);
    g.drawImage(pic,-size/2,-size*.8,size,size);g.restore();
  }
  const air=key==='flight',track=key==='relayRace',level=air?51:26;
  const sky=air?['#589dd3','#7bc8da','#fce6b2']:['#68b4ca','#98d4d0','#ffe6ac'];
  sky.forEach((c,i)=>rect(c,0,i*(air?17:8),124,20));
  oval('#fff7b9',99,10,7,7);
  for(let j=0;j<6;j++){
    const x=5+j*23,y=7+Math.floor(rand()*7);
    oval('#ffe5b1',x,y+3,12,2);oval('#fff8d7',x,y,7,3);
  }
  for(let j=0;j<9;j++){
    const x=j*16,y=level+3,h=7+Math.floor(rand()*9);
    oval('#428263',x,y,19,h);oval(j%2?'#72ad54':'#9bc251',x-2,y,17,h-3);
  }
  rect('#537933',0,level,124,64-level);
  rect('#86aa3d',0,level+4,124,64-level);
  rect('#b2c951',0,level+9,124,64-level);
  rect('#8ab040',0,58,124,6);
  for(let x=0;x<124;x++){
    const y=Math.round(4*Math.sin(x*Math.PI/124));
    rect('#714023',x,y,1,1);
    if(x%13<9)rect(['#c5393b','#f5ad31','#3866a8','#218765'][Math.floor(x/13)%4],x,y+1,1,6-Math.abs(x%13-4));
  }
  if(!air)for(let x=0;x<130;x+=15){
    rect('#a06738',x,level-5,15,3);rect('#fff4b1',x,level-6,15,2);
    rect('#894823',x,level-9,4,13);rect('#fff1bd',x,level-10,3,12);
  }
  if(track||key==='tug'){
    rect('#b5572a',0,32,124,29);rect(track?'#df7d49':'#edae57',0,34,124,25);
    rect('#fff3bc',0,56,124,2);
  }
  for(let i=0;i<90;i++)rect(i%2?'#fff3b984':'#83482e55',rand()*124,level+4+rand()*(60-level),1+i%3,1);
  if(key==='worms'){
    oval('#86422b',81,48,40,10);oval('#ae6035',81,46,39,9);
    bird(33,51,1,'interact',1,false,74);
    C.wormGarden.worm(g,85,47,1.1,true,2.2);C.wormGarden.worm(g,108,51,1.5,false,1.1);
  }else if(air){
    for(let x=0;x<40;x++){
      const y=51-Math.floor(x*.5);rect('#843f22',x,y,1,64-y);rect('#ffd654',x,y,1,4);
    }
    for(let i=0;i<8;i++)rect('#fff9d3',42+i*11,19+(i-2)**2*.8,3,2);
    bird(65,45,0,'leap',10,false,69);rect('#673c26',106,27,2,36);rect('#d6361e',108,27,14,10);
  }else if(key==='obstacles'){
    for(const x of [15,87]){
      rect('#62321e',x,32,23,24);rect('#aa5527',x+2,33,19,21);
      rect('#ffb84a',x+3,33,5,21);
      for(const y of [36,48])rect('#513138',x,y,23,4);
    }
    rect('#86401c',37,39,50,18);rect('#ef9d27',38,40,48,14);rect('#ffdd5b',38,40,48,4);
    for(const x of [46,73])rect('#ad5224',x,40,3,14);
    bird(59,45,3,'leap',8,false,65);
  }else if(track){
    bird(32,52,2,'run',2);bird(91,53,1,'run',4,true);
    g.save();g.translate(49,30);g.rotate(-.32);
    rect('#6a331e',0,-4,26,8);rect('#ffce28',1,-3,24,5);rect('#fff9b2',2,-3,21,2);
    for(const x of [4,18])rect('#008b8a',x,-3,3,5);g.restore();
  }else{
    rect('#fff1ba',61,33,3,24);
    bird(23,53,1,'idle',1);bird(101,53,0,'idle',1,true);
    rect('#4e261b',39,29,47,6);rect('#ffbe36',40,30,45,3);
    for(let x=40;x<83;x+=5)rect('#9f4c1e',x,31,2,3);
    rect('#861d21',55,27,14,18);rect('#f73523',57,28,10,15);rect('#ffdb43',57,28,10,5);
  }
  // Cache the bitmap only, never the dialog and its focus handlers.
  if(!birds){
    const copy=canvas.cloneNode();copy.getContext('2d').drawImage(canvas,0,0);posters.set(key,copy);
  }
}
})();
