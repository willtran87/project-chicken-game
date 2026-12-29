// A separate modal keeps the active league, draft and guest screens intact underneath.
(()=>{
'use strict';
const C=CTL,U=C.ui,D=C.carnival,A=C.carnivalArt,B=C.bout,{esc,icon}=U;
const dialog=document.getElementById('carnival'),find=s=>dialog.querySelector(s);
const cfg={humans:1,length:5,level:1,picks:[],names:['','','',''],auto:[false,false,false,false],free:false};
let flock=[],pool=[],picker=0,slot,autoNext=false,rate=1,featured;
const watching=()=>s.players.every(p=>p.auto);
const allAuto=()=>cfg.auto.slice(0,cfg.humans).every(Boolean);
const event=k=>D.events.find(e=>e.key===k);
const btn=(key,body,cl='outline',attr='')=>'<button type="button" data-cv="'+key+'" class="'+cl+'" '+attr+'>'+body+'</button>';
const tag=i=>'P'+(i+1);
const keyName=p=>!p.key?'CPU':p.auto?'Auto':p.key;
// Each player has a key and a controller button. The page shows the one in use.
const keyArt=p=>'<span class="byHand">'+(p.key||p)+'</span><span class="byPad">'+(C.pad?.glyph('a')||'')+'</span>';
const tint=i=>'style="--team:'+A.colors[i]+'"';
const getBird=i=>({...pool.find(b=>b.id===cfg.picks[i]),scarf:[5,1,3,2][i],owner:i});
const avatar=(bird,flip=false)=>C.chicken(bird,{resolution:112,flip});
const nick=i=>cfg.names[i].trim()||getBird(i).name;
const active=()=>dialog.open;
const now=()=>performance.now();
let s=null,stage='setup',paused=false,raf=0,last=0,age=0,fraction=0,serial=0,returnStage,remaining=0;
let pads=[],cv,timer,bar,prompt,position;
const sources=Array.from({length:4},()=>new Set());
const initPress=(i,src,down)=>{
  if(!s||i>=s.humans||s.players[i].auto||paused||stage!=='play'&&stage!=='count')return;
  const set=sources[i];
  if(down)set.add(src);else set.delete(src);
  if(stage==='count')return;
  const held=!!set.size;
  if(held===s.players[i].held)return;
  D.input(s,i,held);
  if(held)U.sfx(s.key==='flight'?'step':s.key==='tug'?'thud':'peck');
  paint();
};
function release(){
  sources.forEach((set,i)=>{
    set.clear();
    const p=s?.players[i];
    if(p&&!p.auto){D.input(s,i,false);p.held=false}
  });
}
function wrap(html,focus,restore=0){
  dialog.dataset.screen=stage;
  dialog.innerHTML=html;
  dialog.querySelectorAll('[data-poster]').forEach(el=>U.olympics.illustrate(el,el.dataset.poster));
  dialog.scrollTop=restore;
  if(focus)find('[data-cv="'+focus+'"]')?.focus({preventScroll:true});
}
const poster=k=>'<canvas width="248" height="128" aria-hidden="true" data-poster="'+k+'"></canvas>';
const sound=()=>{
  const tip=U.prefs.mute?'Enable sound':'Mute sound';
  return '<button type="button" class="timber cvSound" aria-label="'+tip+'" title="'+tip+'" data-do="sound">'+icon(U.prefs.mute?'volume-x':'volume-2',18)+'</button>';
};
const header=(title,action,label)=>'<div class="cvTop">'+btn(action,label,'timber')+'<h2 id="cvTitle">'+title+'</h2>'+sound()+'</div>';
function choices(field,items){
  return '<div class="cvChoice">'+items.map(([v,text])=>btn(field+':'+v,text,cfg[field]===v?'gold':'outline','aria-pressed="'+(cfg[field]===v)+'"')).join('')+'</div>';
}
function abilities(values,indices=[0,1,2]){
  return '<div class="cvRatings">'+indices.map(i=>'<span title="'+C.skills[i]+'" aria-label="'+C.skills[i]+' '+values[i]+'">'+U.skillIcon(i,15)+values[i]+'</span>').join('')+'</div>';
}
const legend=()=>'<div class="cvSkills">'+C.skills.map((name,i)=>'<b>'+U.skillIcon(i,17)+name+'</b>').join('')+'</div>';
function loadBirds(){
  const state=U.quickGuest?U.quickGuest.career:U.s;
  flock=state?state.owners[0].roster.map(id=>{
    const b=state.birds[id];return {...b,base:[...b.base],drill:[...b.drill]};
  }):[];
  pool=[...flock,...C.circuit.stable];
  const source=state?U.slot:null;
  if(slot!==source||!cfg.picks.length||cfg.picks.some(id=>!pool.some(b=>b.id===id))){
    cfg.picks=[flock[0]?.id??-3,-11,-4,-2];slot=source;
  }
}
function choose(i){
  picker=i;stage='choose';
  const list=birds=>'<div class="cvRoster">'+birds.map(b=>{
    const player=cfg.picks.indexOf(b.id),here=player===i;
    const tagText=here?'Selected':player>=0?'Swap '+tag(player):b.id>0?'Flock':'Guest';
    return btn('bird:'+b.id,avatar({...b,owner:i,scarf:[5,1,3,2][i]})+
      '<strong>'+esc(b.name)+'</strong><small>'+tagText+'</small>'+abilities(D.ratings(b)),
      'cvCandidate '+(here?'gold':'outline'),'aria-pressed="'+here+'"');
  }).join('')+'</div>';
  wrap(header('Pick for '+tag(i),'cancelPick','Back')+'<div class="cvBody">'+legend()+
    (flock.length?'<h3>Your flock</h3><small class="cvHint">Training counts. Your birds keep their Pep.</small>'+list(flock):'')+
    '<h3>Guest birds</h3>'+list(C.circuit.stable)+'</div>','cancelPick');
}
function assign(i,id){
  const other=cfg.picks.indexOf(id);
  if(other!==-1)cfg.picks[other]=cfg.picks[i];
  cfg.picks[i]=id;
}
function modeButton(i){
  const auto=cfg.auto[i];
  return btn('auto:'+i,auto?'Watch':'Play','cvMode '+(auto?'gold':'green'),
    'aria-label="'+tag(i)+' watch automatically" aria-pressed="'+auto+'"');
}
function setup(focus){
  const scroll=focus?dialog.scrollTop:0;
  stop();release();s=null;stage='setup';paused=false;rate=1;C.score.silenceVenue();C.score.stage();
  const seats=cfg.picks.map((_,i)=>{
    const b=getBird(i),key=D.keys[cfg.humans][i],who=key?tag(i)+' · '+(cfg.auto[i]?'Auto':keyArt(key)):'CPU '+(i+1);
    return '<div class="cvSeat" '+tint(i)+'>'+
      btn('pick:'+i,'<b>'+who+'</b>'+avatar(b,i>1)+'<span>'+esc(b.name)+' '+icon('repeat-2',14)+'</span>'+abilities(D.ratings(b)),'cvSwap','aria-label="Change bird for '+tag(i)+', currently '+esc(b.name)+', '+C.skills.map((k,j)=>k+' '+C.total(b,j)).join(', ')+'"')+
      (key?'<input aria-label="'+tag(i)+' nickname" maxlength="12" autocomplete="off" data-seat="'+i+'" value="'+esc(cfg.names[i])+'" placeholder="Name '+(i+1)+'">'+modeButton(i):'<span class="cvBot">Computer</span>')+'</div>';
  }).join('');
  const modes=btn('tour','Board race',cfg.free?'outline':'green','aria-pressed="'+!cfg.free+'"')+btn('single','Free play',cfg.free?'green':'outline','aria-pressed="'+cfg.free+'"');
  const levels=cfg.humans===4?'':'<div class="cvOpt"><b>Rivals</b>'+choices('level',[[0,'Easy'],[1,'Regular'],[2,'Tough']])+'</div>';
  const free='<div class="cvPosters">'+D.events.map(e=>btn('free:'+e.key,poster(e.key)+'<span>'+e.title+'</span><small>'+U.skillIcon(e.primary,15)+' '+C.skills[e.primary]+'</small>','outline')).join('')+'</div>';
  wrap(header('Coop Carnival','back',icon('chevron-left',15)+' Back')+
    '<div class="cvBody"><div class="cvChoice cvModes">'+modes+'</div>'+
    '<div class="cvOpt"><b>Local players</b>'+choices('humans',[[1,'1'],[2,'2'],[3,'3'],[4,'4']])+'</div>'+
    '<div class="cvPickLine">'+legend()+btn('everyone',allAuto()?'Play all':'Watch all','outline')+'</div>'+
    '<div class="cvGrid">'+seats+'</div>'+
    '<small class="cvHint">Choose a bird to compare. Switch each player between Play and Watch. '+(allAuto()?'Your birds will play every round.':'<span class="byHand">Use keys or touch.</span>')+'</small>'+levels+
    (cfg.free?(featured?'<div class="cvBrief">'+poster(featured.key)+'<div><h3>'+featured.title+'</h3><p>'+featured.tip+'</p></div></div>'+
      '<div class="cvChoice">'+btn('single','All minigames')+btn('free:'+featured.key,'Continue '+icon('arrow-right',18),'gold primary')+'</div>':
      '<h3>Choose a minigame</h3>'+free):
      '<div class="cvOpt"><b>Rounds</b>'+choices('length',[[3,'3'],[5,'5'],[10,'10']])+'</div>'+
      '<div class="cvReel">'+D.events.map(e=>poster(e.key)).join('')+'</div>'+
      btn('start',(allAuto()?'Watch':'Start')+' board race '+icon('arrow-right',20),'gold primary wide'))+'</div>',focus||'humans:'+cfg.humans,scroll);
}
function open(key,ids){
  if(active())return;
  U.olympics.stop();loadBirds();featured=event(key);
  if(featured){
    cfg.free=true;
    if(ids)String(ids).split(',').map(Number).forEach((id,i)=>{
      if(flock.some(b=>b.id===id))assign(i,id);
    });
  }
  C.a11y?.bind?.(dialog);
  setup();dialog.showModal();dialog.scrollTop=0;
  find('[data-cv="humans:'+cfg.humans+'"]')?.focus({preventScroll:true});
  if(B.moves())B.standing(document.createElement('canvas'));
}
function quit(){
  stop();release();s=null;stage='setup';paused=false;
  if(active())dialog.close();
  dialog.replaceChildren();
  C.score.silenceVenue();if(!B.lit())C.score.stage();U.syncScene();
}
function official(key,auto,pace=1){
  if(document.hidden)return;
  U.olympics.stop();
  s=C.medals.game(U.s,key,auto);
  s.origin=U.s;rate=pace;
  C.a11y?.bind?.(dialog);
  if(!active())dialog.showModal();
  begin();
}
async function submit(tallied){
  const game=s,saving=()=>{stop();B.dim();stage='saving';wrap('<div class="cvBody"><h3 id="cvTitle" role="status">Saving Olympic result…</h3></div>')};
  release();
  if(!tallied)saving();
  try{
    const saved=U.finishMedal(game);
    // It is saved while the scores are being run out on the field.
    if(tallied){
      saved.catch(()=>{});await tallied;
      const slow=setTimeout(()=>{if(game===s)saving()},700);
      try{await saved}finally{clearTimeout(slow)}
    }else await saved;
  }catch(error){
    if(game!==s)return;stop();B.dim();C.score.stage();
    stage='retry';
    const stale=U.stale||U.readonly||U.s!==game.origin;
    wrap('<div class="cvBody"><h3 id="cvTitle" role="alert">Result not saved</h3><p>'+
      (stale?'Open the latest farm save to check this entry.':esc(error.message))+'</p>'+
      (stale?'':btn('retry','Retry save','green'))+btn('back','Return to farm','outline')+'</div>',stale?'back':'retry');
    return;
  }
  if(game!==s)return;
  const key=game.key,passive=watching(),pace=rate;
  stop();
  if(!C[key].result(U.s)&&passive&&!document.hidden){
    U.olympics.scorecard(key,true);
    official(key,Array(game.humans).fill(true),pace);
    return;
  }
  quit();U.olympics.scorecard(key,true);
}
function start(free=null){
  s=D.create(cfg.humans,cfg.length,cfg.level,(Date.now()+7919*(++serial))>>>0,free,
    cfg.picks.map((_,i)=>({bird:getBird(i),auto:cfg.auto[i]})));
  s.players.forEach((p,i)=>{p.name=p.key?nick(i):getBird(i).name;p.bird=getBird(i)});
  brief();
}
function title(){
  if(s.official)return s.title;
  return s.free?'Free play':'Round '+(s.round+1)+' / '+s.order.length;
}
const face=p=>'<span class="cvNumber" '+tint(p.id)+'>'+tag(p.id)+'</span>';
function map(text,sub){
  return '<div class="cvMap"><canvas width="1040" height="516" aria-label="Race board with four gold spring spaces"></canvas>'+
    '<div class="cvPlaque"><small>'+sub+'</small><h3>'+text+'</h3></div></div>';
}
function briefing(){
  const e=event(s.key);
  const team=side=>s.players.filter(p=>p.team===side).map(p=>face(p)).join('');
  return '<div class="cvBrief">'+poster(e.key)+'<div><h3>'+e.title+'</h3><p>'+e.help+'</p><p class="cvTip">'+e.tip+'</p>'+
    (s.key==='tug'?'<div class="cvTeams">'+team(0)+' vs '+team(1)+' · Shared score</div>':'')+'</div></div>';
}
function brief(focus){
  stage='brief';paused=false;autoNext=false;
  const e=event(s.key);
  const grid=s.players.map(p=>{
    const can=p.key&&p.feathers>0;
    const body='<b>'+tag(p.id)+' · '+keyName(p)+'</b>'+avatar(p.bird,p.id>1)+'<strong>'+esc(p.name)+'</strong>'+
      abilities(p.skills,[e.primary,e.secondary])+
      (s.free?'':'<small>'+U.many(p.total,'space')+'</small><span>'+(p.boost?'Boost +2':!p.feathers?'Spent':icon('feather',14)+' ×'+p.feathers)+'</span>');
    return '<div '+tint(p.id)+'>'+(can?btn('boost:'+p.id,body,'cvRunner '+(p.boost?'gold':'outline'),'aria-pressed="'+p.boost+'"'):
      '<div class="cvRunner">'+body+'</div>')+(p.key?modeButton(p.id):'')+'</div>';
  }).join('');
  const at=focus?dialog.scrollTop:0;
  wrap(header(title(),'leave','Leave')+'<div class="cvBody">'+
    (s.free?'':map('Festival Trail',s.round+1===s.order.length?'Final round · Gold +2':'Gold +2 · Purple +1 feather')+'<small class="cvHint">'+(s.key==='tug'?'Winners move 4 spaces and losers 2. A draw moves everyone 4.':'Place 1st to 4th to move 4, 3, 2 or 1 spaces.')+' Farthest wins.</small>')+
    briefing()+'<div class="cvGrid">'+grid+'</div>'+
    (!s.free&&s.players.some(p=>p.key&&p.feathers)?'<small class="cvHint">Optional · Choose your card to spend a feather for +2 spaces this round.</small>':'')+
    btn('ready',(watching()?'Watch':'Ready')+' · '+e.title+' '+icon('arrow-right',18),'green wide primary')+'</div>',focus||'ready',at);
  const board=find('.cvMap canvas');if(board)A.board(board,s,0);
  prepare(document.createElement('canvas'));
}
const cast=()=>s.players.flatMap(p=>p.partner?[p.bird,p.partner]:[p.bird]);
const lastRound=()=>s.official?s.key!=='tug'||s.roundIndex===1:s.free||s.round===s.order.length-1;
// The fields and the music it is about to need. A canvas that is nowhere yet is
// as big as the window, which is how big the game will be.
function prepare(on){
  const end=lastRound();
  C.score.ready('open','run-'+s.key,'tally',...(end?['win','carry']:[]));
  if(!B.moves())return;
  // The last one asked for is painted first, and it opens on the wheat.
  B.soon(on,s.key==='tug'?2:4);A.soon(on,s);B.ready(on,event(s.key).title,cast());
}
const LEAD=Math.round(B.LEAD*D.TICKS),COUNT=3*D.TICKS;
function countIn(){
  if(cv)A.warm(cv,s);
  prompt.hidden=remaining>COUNT;
  if(prompt.hidden)return;
  const n=Math.ceil(remaining/D.TICKS);
  prompt.dataset.beat=n;
  const keys=s.players.filter(p=>p.key&&!p.auto).map(keyArt);
  const hint=keys.length?keys.join(' + ')+' · '+event(s.key).verb:'Watching · '+rate+'×';
  const semi=s.key==='tug'&&s.roundIndex===1&&U.s?.board?.tug?.live?.heats?.[0];
  const context=semi?'Semi '+(semi.won?'won':'lost')+' '+semi.detail+' · ':'';
  if(paused)return;
  prompt.innerHTML='<div class="cvCountdown"><b>'+n+'</b><span>'+context+hint+'</span></div>';
}
function begin(){
  if(lastRound())C.carried.warm();
  stop();autoNext=false;
  stage='count';remaining=COUNT;paused=false;age=0;fraction=0;release();
  const e=event(s.key);
  wrap(header(e.title,'pause','Pause')+'<div class="cvBody'+(s.official?' cvOfficial':'')+'"><div class="cvReadout">'+
    (s.official?'<span class="cvPilot"></span>':'')+'<b>'+title()+'</b><div><i></i></div><b class="cvClock">12s</b></div>'+
    '<div class="cvScene mown"><canvas class="mwScene" aria-label="'+e.title+' playfield"></canvas><div class="mwWords" aria-hidden="true"></div><div class="cvCall" hidden></div></div>'+
    '<div class="cvGrid"></div><p class="cvInstructions"></p><div class="cvPads"></div>'+
    '<div class="cvChoice cvWatch">'+btn('speed','','outline')+btn('skip','Finish round','green')+'</div></div>',null);
  cv=find('.cvScene canvas');timer=find('.cvClock');bar=find('.cvReadout i');prompt=find('.cvCall');
  position=find('.cvReadout b');
  const scores=find('.cvGrid'),inputs=find('.cvPads');
  // Keep live pads mounted during handoffs. A teammate may be holding a pull.
  pads=s.players.map(p=>{
    const box=document.createElement(p.key?'button':'div');
    box.className='cvScore';box.style.setProperty('--team',A.colors[p.id]);
    if(p.key){box.type='button';box.dataset.cv='live:'+p.id}
    box.innerHTML='<b></b><span>'+esc(p.name)+'</span><strong>0</strong>'+
      (s.official&&s.key==='tug'?'<i class="cvGrip"></i>':'');
    scores.append(box);
    let button;
    if(p.key){
      button=document.createElement('button');button.type='button';button.dataset.pad=p.id;
      button.style.setProperty('--team',A.colors[p.id]);button.className='cvPad';
      button.setAttribute('aria-label',tag(p.id)+' '+e.verb);
      button.innerHTML='<span>'+tag(p.id)+' · '+keyArt(p)+'</span><b>'+e.verb+'</b>';
      inputs.append(button);
    }
    const total=box.querySelector('strong');
    if(button){
      total.id='cvPoints'+p.id;
      box.setAttribute('aria-label',tag(p.id)+' '+p.name+' automatic play');
      box.setAttribute('aria-describedby',total.id);
    }
    return {box,button,action:button?.querySelector('b'),total,grip:box.querySelector('.cvGrip'),flash:-100};
  });
  prepare(cv);
  const semi=s.official&&s.key==='tug';
  if(B.begin(cv,{name:semi&&s.roundIndex?(U.s?.board?.tug?.live?.heats?.[0]?.won?'Gold match':'Bronze match'):e.title,birds:cast(),root:find('.cvBody'),
    note:s.official?semi&&!s.roundIndex?'Semifinal':semi?'':'For a medal':s.free?'':title()}))remaining+=LEAD;
  else{C.score.stage('open',B.LEAD);C.score.venueCue(s.key);U.sfx('step')}
  leader=-1;countIn();syncControls();
  if(s.official)focusGame();
  paint();last=now();raf=requestAnimationFrame(tick);
}
// Straight to the count.
function hurry(){
  if(stage!=='count'||remaining<=COUNT||paused)return;
  B.drop();remaining=COUNT;C.score.stage('open',B.LEAD);U.sfx('step');countIn();paint();
}
function focusGame(){
  (pads.find(x=>x.button&&!x.button.hidden)?.button||pads[0].box).focus({preventScroll:true});
}
function syncControls(){
  const e=event(s.key);
  for(const p of s.players){
    const {box,button}=pads[p.id];
    box.querySelector('b').innerHTML=tag(p.id)+' · '+(s.official&&s.key==='tug'&&p.id===1&&!p.key?'Ally':p.key&&!p.auto?keyArt(p):keyName(p));
    if(button){
      box.title=p.auto?'Take control of '+p.name:'Let '+p.name+' play automatically';
      box.setAttribute('aria-pressed',String(p.auto));
      button.hidden=p.auto;
    }
  }
  const watch=watching();
  if(!watch)rate=1;
  if(s.official){
    const pilot=find('.cvPilot');
    pilot.textContent=watch?'Watch':'Play';
    pilot.classList.toggle('auto',watch);
    if(stage==='count')countIn();
  }
  const tip=watch?e.tip:s.official&&s.key==='tug'?'Release to refill grip. Pull on gold for double points.':e.help;
  find('.cvInstructions').textContent=tip+(s.official&&s.humans===1?
    watch?' Tap P1 to play.':' Tap P1 to watch.':' Tap a player score to switch control.');
  find('.cvPads').hidden=watch;
  find('.cvWatch').hidden=!watch;
  find('[data-cv="speed"]').textContent='Speed · '+rate+'×';
}
// The game ranks equal scores together. Rope Riot instead compares the two pairs.
function standings(){
  if(s.key==='tug'){
    const home=D.teamScore(s,0),away=D.teamScore(s,1);
    return 'Us '+home+' – '+away;
  }
  const points=s.players[0].score,rivals=s.players.slice(1);
  const place=1+rivals.filter(p=>p.score>points).length;
  const lead=points-Math.max(...rivals.map(p=>p.score));
  return ['1st','2nd','3rd','4th'][place-1]+(lead===0?' · Tie':lead>0?' · +'+lead:' · −'+(-lead));
}
let leader=-1;
// Whoever is in front has a gold card. A tie has nobody in front.
function lead(){
  const points=s.players.map(p=>s.key==='tug'?D.teamScore(s,p.team):p.score),top=Math.max(...points),ahead=s.players.filter((p,i)=>points[i]===top);
  const first=top&&(s.key==='tug'?new Set(ahead.map(p=>p.team)).size===1:ahead.length===1)?ahead[0].id:-1;
  if(first===leader)return;
  leader=first;
  for(const p of s.players){
    const {box}=pads[p.id],on=first>=0&&ahead.includes(p);
    if(on&&!box.classList.contains('ahead')&&!U.prefs.calm)box.animate([{transform:'translateY(0) scale(1)'},{transform:'translateY(-5px) scale(1.06)'},{transform:'none'}],{duration:300,easing:'ease-out'});
    box.classList.toggle('ahead',on);
  }
}
// The music is a piece of twelve seconds that ends on the bell. At twice the
// speed, only the second half of it is needed.
const follow=()=>{
  if(stage==='play')C.score.stage('run-'+s.key,Math.max(0,D.seconds-(D.limit-s.tick)/D.TICKS/rate));
  else if(stage==='count'&&remaining<=COUNT)C.score.stage('open',B.LEAD+(COUNT-remaining)/D.TICKS);
};
function paint(){
  if(!cv?.isConnected||!s||stage==='tally')return;
  C.mown.dusk(s.tick/D.limit);
  B.over(cv,()=>A.paint(cv,s));
  const secs=Math.ceil((D.limit-s.tick)/D.TICKS);
  if(timer.textContent!==secs+'s'){
    timer.textContent=secs+'s';
    timer.parentNode.classList.toggle('closing',secs<=3);
    dialog.classList.toggle('closing',secs<=3&&stage==='play');
    if(secs<=3&&secs>0&&stage==='play'&&s.tick)U.sfx('step');
  }
  if(stage==='play')lead();
  if(s.official&&stage==='play'){
    const line=standings();
    if(position.textContent!==line)position.textContent=line;
  }
  if(s.official)bar.style.clipPath='inset(0 '+(100*s.tick/D.limit)+'% 0 0)';
  else bar.style.transform='scaleX('+(1-s.tick/D.limit)+')';
  for(const p of s.players){
    const item=pads[p.id],value=String(p.score);
    if(item.total.textContent!==value)item.total.textContent=value;
    if(s.official){
      if(item.grip){
        item.grip.style.transform='scaleX('+(p.grip/100)+')';
        item.grip.classList.toggle('low',p.locked||p.grip<22);
        if(item.button){
          const action=item.action,verb=p.locked&&p.held?'Release':p.locked||p.grip<12?'Rest':'Pull';
          if(action.textContent!==verb)action.textContent=verb;
        }
      }
      if(item.flash!==p.flash){
        item.flash=p.flash;
        if(!U.prefs.calm)item.total.animate([{color:p.good?'#24642e':'#ae2f12',transform:'scale(1.14)'},{transform:'scale(1)'}],280);
      }
    }
    item.button?.classList.toggle('pressed',p.held);
  }
}
function stop(){cancelAnimationFrame(raf);raf=0;cv=null;pads=[];autoNext=false;B.stop();B.drop();C.mown.dusk(0);dialog.classList.remove('closing')}
function pause(){
  if(paused||!['play','count'].includes(stage))return;
  release();paused=true;cancelAnimationFrame(raf);C.score.stage('');
  prompt.hidden=false;delete prompt.dataset.beat;prompt.innerHTML='<div>Paused</div>'+btn('resume','Resume','green')+btn('leave','Leave','outline');
  find('[data-cv="pause"]').disabled=true;
  find('[data-cv="resume"]').focus({preventScroll:true});
}
function resume(){
  if(!paused)return;
  paused=false;prompt.hidden=stage==='play';prompt.textContent='';
  if(!prompt.hidden)countIn();
  follow();
  find('[data-cv="pause"]').disabled=false;if(s.official)focusGame();
  last=now();raf=requestAnimationFrame(tick);
}
// Time. Everybody runs out their score, unless the clock is being wound by hand.
function result(quick){
  release();shown=quick?-9999:now();
  if(quick||!B.moves())return s.official?submit():results();
  const tug=s.key==='tug',sides=tug?[0,1].map(t=>s.players.filter(p=>p.team===t)):s.players.map(p=>[p]);
  const points=sides.map((ps,i)=>tug?D.teamScore(s,i):ps[0].score),top=Math.max(...points),level=tug&&s.official&&points[0]===points[1],game=s,field=cv;
  // With people on both sides, neither of them is "us".
  const both=s.players.some(p=>p.key&&p.team),wins=i=>level?C.medals.won(s)===!i:points[i]===top;
  cancelAnimationFrame(raf);stage='tally';dialog.dataset.screen=stage;prompt.hidden=true;dialog.classList.remove('closing');
  const rows=sides.map((ps,i)=>({birds:tug?ps.map(p=>p.bird):ps[0].partner?[ps[0].bird,ps[0].partner]:[ps[0].bird],name:tug?both?names(ps):(i?'Them':'Us')+(level&&wins(i)?' · more grip left':''):ps[0].name,
    won:wins(i),share:top?points[i]/top:0,text:f=>String(Math.round(points[i]*f))}));
  const tally=then=>B.finish(field,{rows,root:find('.cvBody'),wash:lastRound()},then);
  if(s.official)submit(new Promise(tally));
  else tally(()=>{if(game===s){shown=now();results()}});
}
const names=ps=>ps.map(p=>p.name).join(' & ');
// Who has won a game between two teams.
const side=leaders=>leaders.length>2?'A draw':s.humans>1?names(leaders)+' win':leaders.includes(s.players[0])?'Your team wins':'Their team wins';
// When a result came up by itself. Somebody may still be tapping.
let shown=-9999,began='';
const early=()=>['result','final'].includes(stage)&&now()-shown<600;
function results(){
  stop();release();stage=s.phase;age=0;
  // The last notes of the finish ring on into whatever comes out of the light.
  if(!B.lit())C.score.stage();
  const final=stage==='final',rows=s.history.at(-1).rows,top=Math.max(...s.players.map(p=>p.total));
  const leaders=s.players.filter(p=>p.total===top);
  const heading=final&&s.free&&s.key==='tug'?side(leaders)+(leaders.length>2?'':'!'):leaders.length===1?esc(leaders[0].name)+(final?' wins!':' leads'):(final?'Shared win!':'Tied lead');
  const caption=final?(s.free?event(s.key).title:leaders.length===1?'Carnival champion':'Carnival champions'):'Round '+(s.round+1)+' complete';
  const standings=s.players.slice().sort((a,b)=>b.total-a.total||a.id-b.id);
  const scores=standings.map(p=>{
    // Two teams have no third place, whatever the board race pays for losing.
    const r=rows[p.id],drawn=rows.every(x=>x.rank===1),place=s.key==='tug'?drawn?'Drew':r.rank===1?'Won':'Lost':['1st','2nd','3rd','4th'][r.rank-1];
    const delta='+'+(5-r.rank)+(r.boost?' · Boost +2':'')+(r.bounce?' · Spring +2':r.pickup?' · +1 feather':'');
    return '<div class="cvRow'+(p.total===top?' leading':'')+'" '+tint(p.id)+'>'+face(p)+avatar(p.bird)+
      '<div><b>'+esc(p.name)+'</b><small>'+place+' · '+r.score+' pts'+(s.key==='tug'?' team':'')+'</small><small>'+r.detail+'</small></div>'+
      (s.free?'':'<small>'+delta+'</small>')+'<strong>'+p.total+'</strong></div>';
  }).join('');
  const log=s.history.length<2?'':'<details class="cvLog"><summary>Round results</summary>'+s.history.map(r=>
    '<div><b>'+event(r.key).title+'</b>'+r.rows.map(row=>'<span>'+tag(row.id)+' · '+row.score+'</span>').join('')+'</div>').join('')+'</details>';
  const award=final?icon('trophy',22)+' ':'';
  autoNext=!final&&watching();
  const banner=s.free?'<div class="cvFreeWin">'+poster(s.key)+'<div><small>'+caption+'</small><h3>'+award+heading+'</h3></div></div>':map(award+heading,caption);
  wrap(header(final?'Final results':'Standings',final?'setup':'leave',final?'Lobby':'Leave')+
    '<div class="cvBody">'+(autoNext?btn('hold','Pause autoplay · 7s','outline wide cvHold'):'')+
    banner+'<div class="cvLegend"><b>'+event(s.key).title+'</b><b>'+(s.free?'Points':'Total spaces')+'</b></div>'+
    '<div class="cvStand">'+scores+'</div>'+log+'<div class="cvChoice">'+
    (final?btn('setup','Change game','outline')+btn('again','Rematch','gold primary'):btn('next','Next · '+event(s.order[s.round+1]).title+' '+icon('arrow-right',16),'green primary'))+
    '</div></div>',final?'again':'next');
  if(!final){U.sfx('bell');C.a11y?.announce?.(caption+'. '+leaders.map(p=>p.name).join(' and '))}
  const board=find('.cvMap canvas');
  if(board){A.board(board,s,0);if(!U.prefs.calm||autoNext){last=now();raf=requestAnimationFrame(tick)}}
  if(final)rideHome(standings,leaders);
}
// The party's winner is carried home by everyone they beat.
function rideHome(standings,leaders){
  const birds=p=>p.partner?[p.bird,p.partner]:[p.bird],losers=standings.filter(p=>!leaders.includes(p)),what=s.free?event(s.key).title:'the board race';
  const me=s.players[0],solo=s.humans===1&&!leaders.includes(me),teams=s.key==='tug'&&s.free;
  if(solo)losers.sort((a,b)=>(b===me)-(a===me));
  const next=losers[0],gap=next&&leaders[0].total-next.total,unit=s.free?'point':'space';
  C.carried.show({win:leaders.flatMap(birds).slice(0,4),beaten:losers.flatMap(birds),medals:false,
    place:!solo?1:teams?2:standings.indexOf(me)+1,plain:true,title:teams?side(leaders):leaders.length>1?'Shared win':leaders[0].name+' wins',
    line:teams&&leaders.length>2?'Both teams pulled '+leaders[0].total+' points in '+what:solo&&teams?names(leaders)+' beat your team in '+what:teams&&s.humans>1?'Against '+names(losers)+' in '+what:solo?'You come '+['2nd','3rd','4th'][standings.indexOf(me)-1]+' in '+what:leaders.length>1?names(leaders)+' in '+what:leaders[0].bird.name===leaders[0].name?'First in '+what:'With '+birds(leaders[0]).map(b=>b.name).join(' & ')+' in '+what,
    note:next?(teams?solo?'You lost by ':s.humans>1?'They won by ':'You won by ':solo?'You were ':next.name+' was ')+gap+' '+unit+(gap===1?'':'s')+(teams?'.':' behind.'):'',
    next:['Rematch',()=>find('[data-cv="again"]')?.click()],more:['See the scores']});
}
function gamepads(){
  for(let i=0;i<s.humans;i++)initPress(i,'pad',!!C.pad?.seat(i));
}
// The word at the whistle.
function go(){
  if(!B.moves())return;
  const word=document.createElement('div');word.className='cvGo';word.textContent='Go!';word.setAttribute('aria-hidden','true');
  word.onanimationend=()=>word.remove();find('.cvScene').append(word);B.shake(cv,6);
}
function advance(ms,quick=false){
  if(!active()||!s||paused||!Number.isFinite(ms)||ms<=0)return;
  age+=ms;
  if(stage==='result'||stage==='final'){
    const board=find('.cvMap canvas');if(board&&!U.prefs.calm&&age-ms<2350)A.board(board,s,age);
    if(autoNext){
      if(age>=7000){D.next(s);return begin()}
      find('.cvHold').textContent='Pause autoplay · '+Math.ceil(7-age/1000)+'s';
    }
    return;
  }
  if(stage!=='play'&&stage!=='count')return;
  fraction+=ms*D.TICKS/1000;
  let frames=Math.floor(fraction+1e-7);fraction-=frames;
  if(stage==='count'){
    // A clock that is wound by hand has nobody watching the opening.
    if(C.studio.strict())hurry();
    if(remaining>COUNT){
      B.tick(cv,frames*1000/D.TICKS);
      const left=B.opening(cv)?COUNT+Math.max(1,Math.ceil(LEAD-B.describe().seconds*D.TICKS)):COUNT;
      frames=0;remaining=left;
      if(left===COUNT){C.score.venueCue(s.key);U.sfx('step');countIn()}
      return paint();
    }
    const prev=remaining;remaining=Math.max(0,remaining-frames);frames-=prev-remaining;
    if(remaining===0){
      D.start(s);stage='play';dialog.dataset.screen=stage;prompt.hidden=true;U.sfx('whistle');go();
      // Only presses still held at the whistle enter the replay, at tick zero.
      for(let i=0;i<s.humans;i++)if(sources[i].size)D.input(s,i,true);
    }else if(Math.ceil(prev/60)!==Math.ceil(remaining/60)){
      countIn();U.sfx('step');
    }
    follow();
  }
  if(stage==='play'){
    gamepads();
    const before=s.tick;
    D.advance(s,frames);
    if(s.phase!=='play')return result(quick||C.studio.strict());
    follow();
    const cue=D.cue(s);
    if(s.key==='worms'&&before<=cue.show&&s.tick>cue.show)U.sfx('cluck');
    if(s.key==='tug'&&!D.surge(before)&&D.surge(s.tick))U.sfx('bell');
    const hit=s.players.find(p=>p.key&&p.flash>=before&&p.flash<s.tick);
    if(hit)U.sfx(hit.good?'cluck-high':'thud');
  }
  paint();
}
function tick(t){
  const dt=Math.min(120,t-last);last=t;advance(dt*(stage==='play'?rate:1));
  if(!paused&&active()&&(stage==='play'||stage==='count'||autoNext||(['result','final'].includes(stage)&&age<2350&&!U.prefs.calm))){
    cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
  }
}
function leave(){
  hold();
  if(stage==='brief'&&s.round===0)return setup();
  returnStage=stage;
  if(!paused)pause();
  cancelAnimationFrame(raf);
  stage='confirm';
  const box=document.createElement('div');box.className='cvConfirm';
  const message=s.official?'<h3>Leave this heat?</h3><p>Restart this heat from the Olympics. Your entry is saved and costs no more Pep.</p>':
    '<h3>Leave this party?</h3><p>Round scores will be lost. Your league is safe.</p>';
  box.innerHTML='<div>'+message+'<div class="cvChoice">'+btn('stay','Keep playing','green')+btn('setup',s.official?'Leave heat':'Leave party','outline')+'</div></div>';
  dialog.scrollTop=0;
  for(const el of dialog.children)el.inert=true;
  dialog.append(box);find('[data-cv="stay"]').focus();
}
function hold(){
  if(!autoNext)return;
  autoNext=false;
  find('.cvHold')?.remove();
}
function stay(){
  find('.cvConfirm')?.remove();stage=returnStage;
  for(const el of dialog.children)el.inert=false;
  find('[data-cv="resume"],[data-cv="ready"],[data-cv="next"],[data-cv="leave"]')?.focus({preventScroll:true});
  const board=find('.cvMap canvas');if(board)A.board(board,s,2000);
}
function click(act,key){
  U.sfx('click');
  if(stage==='confirm')return act==='setup'?(s.official?quit():setup()):stay();
  if(act==='retry')return submit();
  if(act==='back')return quit();
  if(act==='setup')return setup();
  if(act==='hold')return hold();
  if((act==='speed'||act==='skip')&&watching()&&!paused&&['play','count'].includes(stage)){
    if(act==='speed'){rate=rate===1?2:1;follow();return syncControls()}
    hurry();
    // Finish with the same input and scoring logic as a frame-by-frame watch.
    return advance((D.limit+remaining)*1000/D.TICKS,true);
  }
  if(act==='leave')return leave();
  if(act==='pause')return pause();
  if(act==='resume')return resume();
  if(act==='tour'||act==='single'){featured=null;cfg.free=act==='single';return setup(act)}
  if(act==='pick')return choose(+key);
  if(act==='cancelPick')return setup('pick:'+picker);
  if(act==='bird'){
    assign(picker,+key);dialog.scrollTop=0;
    return setup('pick:'+picker);
  }
  if(act==='everyone'){
    cfg.auto.fill(!allAuto(),0,cfg.humans);return setup('everyone');
  }
  if(act==='auto'||act==='live'){
    const i=Number(key);
    if(paused)return;
    if(s?.official){
      sources[i].clear();D.control(s,i,!s.players[i].auto);syncControls();
      if(!s.players[i].auto)pads[i].button.focus({preventScroll:true});
      return paint();
    }
    cfg.auto[i]=!cfg.auto[i];
    if(stage==='setup')return setup('auto:'+i);
    sources[i].clear();D.control(s,i,cfg.auto[i]);
    if(stage==='brief')return brief('auto:'+i);
    syncControls();
    // Space would press the score card again and hand the bird straight back.
    if(!cfg.auto[i])pads[i]?.button.focus({preventScroll:true});
    return paint();
  }
  if(['humans','level','length'].includes(act)){cfg[act]=Number(key);return setup(act+':'+key)}
  if(act==='start')return start();
  if(act==='free')return start(key);
  if(act==='again')return start(s.free);
  if(act==='boost'){D.toggle(s,+key);return brief('boost:'+key)}
  if(act==='ready')return begin();
  if(act==='next'){stop();D.next(s);return brief()}
}
dialog.addEventListener('input',e=>{if(e.target.matches('[data-seat]'))cfg.names[e.target.dataset.seat]=e.target.value});
dialog.addEventListener('click',e=>{
  const b=e.target.closest('[data-cv]');
  if(b){e.stopPropagation();if(!(e.isTrusted&&early()))click(...b.dataset.cv.split(':'))}
});
function escape(){
  if(stage==='saving')return;
  if(stage==='tally')return B.enough();
  if(stage==='setup'||stage==='retry')quit();
  else if(stage==='choose')setup('pick:'+picker);
  else if(stage==='confirm')stay();
  else if(paused)resume();
  else if(stage==='play'||stage==='count')pause();
  else if(stage==='final')setup();
  else leave();
}
function keypress(e){
  if(!active()||C.carried.open()||e.key==='Tab')return;
  e.stopImmediatePropagation();
  if(e.code==='Escape'){
    e.preventDefault();
    if(e.type==='keydown'&&!e.repeat)escape();
    return;
  }
  if(stage==='tally'&&e.type==='keydown'&&!e.repeat){e.preventDefault();return B.enough()}
  if(['Space','Enter'].includes(e.code)&&['result','final'].includes(stage)){
    // Only a press that begins here counts, not the end of one from the game.
    if(e.type==='keydown'&&!e.repeat&&!early())began=e.code;
    else if(e.type==='keydown'||began!==e.code)e.preventDefault();
    if(e.type==='keyup')began='';
    return;
  }
  if((stage!=='play'&&stage!=='count')||paused||e.metaKey||e.altKey||e.ctrlKey)return;
  if(stage==='count'&&remaining>COUNT){
    if(e.type==='keydown'&&!e.repeat&&['Space','Enter'].includes(e.code)){e.preventDefault();hurry()}
    return;
  }
  // A focused menu button retains its native Space action. Always release a
  // gameplay key if the player moved focus while holding it.
  if(e.code==='Space'&&e.target.closest?.('button[data-cv],button[data-do]')&&
    (e.type==='keydown'||!sources[0].has('key')))return;
  const idx=s.players.findIndex(p=>!p.auto&&p.key&&(p.key==='Space'?e.code==='Space':e.code==='Key'+p.key));
  if(idx>=0){
    e.preventDefault();
    if(!e.repeat)initPress(idx,'key',e.type==='keydown');
  }
}
for(const e of ['keydown','keyup'])window.addEventListener(e,keypress,true);
dialog.addEventListener('cancel',e=>{e.preventDefault();escape()});
dialog.addEventListener('pointerdown',e=>{
  if(stage==='count'&&remaining>COUNT&&!e.target.closest('[data-cv],[data-do]')){B.hush();return hurry()}
  const b=e.target.closest('[data-pad]');
  if(!b||e.button!==0)return;
  e.preventDefault();b.setPointerCapture(e.pointerId);initPress(+b.dataset.pad,e.pointerId,true);
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])dialog.addEventListener(name,e=>{
  const b=e.target.closest('[data-pad]');if(b)initPress(+b.dataset.pad,e.pointerId,false);
});
window.addEventListener('blur',()=>{if(active()){hold();pause()}});
document.addEventListener('visibilitychange',()=>{if(active()&&document.hidden){hold();pause()}});
window.addEventListener('hashchange',()=>{if(active())quit()});
const prior=window.advanceTime;
window.advanceTime=ms=>active()?advance(ms):prior?.(ms);
function describe(){
  const game=s?{event:s.key,official:!!s.official,round:(s.roundIndex??s.round)+1,order:s.order,free:s.official?false:s.free,humans:s.humans,tick:s.tick,remaining,
    instructions:event(s.key).help,players:s.players.map(({bird,partner,...p})=>({...p,bird:bird.name,partner:partner?.name})),history:s.history,
    autoNext,rate,tip:event(s.key).tip,cue:D.cue(s),coordinates:'Flight height increases downwards from 0 to 202',band:D.band(s.tick)}:
    {humans:cfg.humans,level:cfg.level,length:cfg.length,seats:cfg.picks.map((id,i)=>({id,skills:D.ratings(getBird(i)),auto:i>=cfg.humans||cfg.auto[i]}))};
  return {screen:'carnival',stage,paused,...game,text:dialog.innerText,actions:[...dialog.querySelectorAll('[data-cv]:enabled')].map(e=>e.dataset.cv)};
}
// A picture that was still being painted has arrived.
const refresh=()=>{if(active()&&cv?.isConnected&&(paused||U.prefs.calm||stage==='count'))paint()};
U.carnival={refresh,open,active,describe,official};
})();
