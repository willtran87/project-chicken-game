(() => {
'use strict';
const C=globalThis.CTL, U=C.ui={tab:'yard',s:null,slot:1,plan:null,tactic:-1,history:'division',screen:'',busy:false};
function esc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const icon=C.hudSymbol;
const btn=(action,body,cl='',disabled=false,title='')=>`<button type="button" data-do="${esc(action)}" class="${cl}" ${disabled?'disabled':''} ${title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':''}>${body}</button>`;
const ib=(action,n,title,cl='')=>btn(action,icon(n,19),'ib '+cl,false,title);
const coin=n=>`<span class="coinval"><span class="coin" aria-hidden="true">¢</span>${n==null?'':Number(n).toLocaleString('en-US')}</span>`;
const pip=(n)=>'<span class="pips" aria-label="'+n+' of 4 Pep">'+[0,1,2,3].map(i=>'<i class="'+(i<n?'lit':'')+'"></i>').join('')+'</span>';
const band=b=>'B'+String(b.id).padStart(3,'0');
const sex=b=>b.sex==='H'?'Hen':'Rooster';
const crest=id=>'<span class="crest">'+C.crest(id===0&&U.s.owners[0].crest?U.s.owners[0].crest:id)+'</span>';
const birdPic=(b,flip=false)=>'<div class="portrait tone'+(b.mist===2?4:b.color)+'">'+C.chicken(b,{flip})+'</div>';
const skillIcon=(i,size=17)=>icon(['wind','wheat','sparkles'][i],size,'skill'+i);
// Both pair events use the same two roster slots. Choosing a bird in the
// other slot swaps the roles, so a pair never contains the same bird twice.
U.pairPicker=(sport,team,pick,roles)=>{
  const pair=team.runners.map(b=>b.id);
  const ratings=skills=>skills.map((v,i)=>skillIcon(i,15)+' '+v).join(' ');
  const card=j=>{
    const runner=team.runners[j],bird=U.s.birds[runner.id];
    return btn(sport+'Pick:'+j,C.chicken(bird)+'<span><small>'+roles[j]+'</small><b>'+esc(bird.name)+
      '</b><small>'+ratings(runner.skills)+'</small><small>'+bird.pep+' Pep</small></span>',
      pick===j?'gold':'outline',false,'Choose '+(j?'anchor':'lead')+' · '+bird.name+' · '+runner.skills.map((v,i)=>C.skills[i]+' '+v).join(', ')+' · '+bird.pep+' Pep');
  };
  const roster=pick==null?'':'<div class="rrRoster">'+U.me().roster.map(id=>{
    const b=U.s.birds[id];
    return btn(sport+'Choose:'+id,'<b>'+esc(b.name)+'</b><small>'+ratings(C.olympicPairs.stats(b))+'</small><small>'+b.pep+' Pep</small>',
      pair[pick]===id?'gold':'outline');
  }).join('')+'</div>';
  return '<div class="rrPair">'+card(0)+btn(sport+'Swap',icon('repeat-2',22)+'<small>Swap</small>','gold',false,'Swap roles')+card(1)+'</div>'+roster;
};
U.pickPair=(action,key,pair,pick,lineup)=>{
  if(action.endsWith('Pick'))return lineup(pair,pick===+key?undefined:+key);
  if(action.endsWith('Swap'))pair.reverse();
  else if(pick==null)return lineup(pair);
  else if(pair[1-pick]===+key)pair.reverse();
  else pair[pick]=+key;
  return lineup(pair);
};
const stats=b=>'<div class="stats">'+C.skills.map((k,i)=>`<div>${skillIcon(i,18)}<b>${C.total(b,i)}</b><small>${k}</small></div>`).join('')+'</div>';
const qname=b=>['Mudlark','Roadrunner','Rooter','Crumb Counter','Splash Queen','Sunbather'][b.quirk];
const nicePct=n=>(Math.round(n*10)/10).toFixed(1).replace(/\.0$/,'')+'%';
const me=()=>U.s.owners[0], fixture=()=>C.matchOf(U.s.fixtures), rival=()=>U.s.owners[C.opponent(fixture())];
const where=()=>({yard:'yard',lineup:'match',results:'match',sell:'market',bid:'market',receipt:'market',fair:'nest',recap:'club'}[U.s.phase]);
const phaseText=()=>({yard:'Pick your entrant',lineup:U.s.held?'Resume heat '+(U.s.held+1):'Call your tactic',results:'View results',sell:'Market is open',bid:'Place your bid',receipt:'Auction receipts',fair:'Fair night',recap:'Season recap'}[U.s.phase]);
const backToDay=()=>btn('continue',phaseText()+icon('arrow-right'),'gold');
const title=(k,t,extra='')=>`<div class="titleRow"><div class="boardHeading">${C.itemIcon(U.tab)}<div><div class="label rust">${k}</div><h1>${esc(t)}</h1></div></div>${extra}</div>`;
const oname=id=>id<0?'Hatchery':esc(U.s.owners[id].farm);
function farmLink(id){return id<0?'Hatchery':btn('owner:'+id,oname(id),'link')}
const listRow=(b,extra='',sub='')=>`<div class="row item"><button class="birdlink" data-do="bird:${b.id}">${birdPic(b)}<span><b>${esc(b.name)}</b><small>${b.breed?C.breeds[b.breed][0]+' · ':''}${sub||sex(b)+' · Age '+b.age+' · '+qname(b)}</small></span></button>${extra}</div>`;
const ordinal=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const named=b=>btn('bird:'+b.id,esc(b.name),'link');
// The cap at the top left names the place and the day. It opens the calendar.
function head(){
  const o=me(),s=U.s,home=U.tab==='yard',place=home?o.farm:C.countyModel.towns[U.tab]?.name||'Racetrack';
  return `<header class="gameHud">
    ${btn('dates','<strong>'+esc(place)+'</strong><span>Day '+s.day+' / 8</span>','cap placeCap',false,place+' · Season '+s.season+', day '+s.day+' of 8. Open the calendar')}
    <div class="hudKeys">
      ${btn('wallet',coin(o.coins),'cap coinCap',false,o.coins+' coins. View ledger')}
      ${home?'':btn('tab:yard',icon('warehouse',20)+'<span>Farm</span>','hudKey',false,'Back to the farm')}
      <button type="button" data-do="more" class="hudKey overviewKey" aria-label="Show the whole county" title="Whole county (M)">${icon('maximize',20)}<span>Map</span></button>
      ${btn('menu',icon('settings',20)+'<span>Menu</span>'+(notices().any?'<i class="notice-dot"></i>':''),'hudKey',false,'Menu'+(notices().any?' · Something new':''))}
    </div>
    ${C.county.navigation()}
    </header>${U.volatile?'<div class="alert">Session only · Export your farm before closing the tab. '+btn('export','Export','link')+'</div>':''}
  ${U.stale?'<div class="alert">'+(U.readonly?'Read-only in this tab. Close the other tab to take over. ':'This farm changed in another tab. ')+btn('reload','Reload latest save','link')+'</div>':''}`
}
function notices(){
  const pips=C.plannerUI?.pips?.(U.s)||{},games=U.olympics?.waiting?.()||0;
  return {book:pips.book,desk:pips.desk,games,any:!!(pips.book||pips.desk||games)};
}
// Everything that is not today's decision lives behind one key.
function menu(){
  const s=U.s,o=me(),rank=C.standings(s,o.div).indexOf(0)+1,news=notices();
  const tile=(act,art,name,on)=>btn(act,C.itemIcon(art)+'<b>'+name+'</b>'+(on?'<i class="notice-dot" role="img" aria-label="Something new"></i>':''),'menuTile');
  const line=(act,glyph,name)=>btn(act,icon(glyph,20)+'<span>'+name+'</span>','outline');
  return `<div class="farmLine">${crest(0)}<strong>${esc(o.farm)}</strong>${ib('rename:0','pencil-line','Rename '+o.farm)}
      ${btn('tab:league',icon('trophy',16)+C.division(o.div)+(o.wins||o.heats?' · '+ordinal(rank):''),'link')}
      ${isOpen('club')?btn('tab:club',icon('star',16)+o.prestige+' prestige','link'):'<span class="link">'+icon('star',16)+o.prestige+' prestige</span>'}${C.modes?.modeBadge?.(s)||''}</div>
    <div class="menuTiles">
      ${isOpen('grounds')?btn('olympics',C.itemIcon('olympics')+'<b>'+(news.games?'Resume Olympics':'Olympics')+'</b>'+(news.games?'<i class="pendingCount">'+news.games+'</i>':''),'menuTile')+tile('daily','daily','Daily Cup'):''}
      ${tile('quick','match','Quick play')}${tile('news','news','News')}
      ${isOpen('club')?tile('book:0','egg','Farm book',news.book)+tile('desk:0','club','Farm desk',news.desk):''}
      ${isOpen('grounds')?tile('circuit','league','Legends Circuit'):''}${U.prefs?.calm?'':tile('grain','grain','Scatter grain')}
    </div>${Object.keys(C.pull.places).every(isOpen)?'':btn('openAll','More opens each day this season. Show it all now','link wide')}
    <div class="menuLines">${line('settings','settings','Settings &amp; saves')}
      ${globalThis.chickenDesktop?line('quit','x','Quit game'):line('sound',U.prefs.mute?'volume-x':'volume-2',U.prefs.mute?'Sound off':'Sound on')}${line('help','circle-help','How to play')}</div>`;
}
function dates(){
  const s=U.s,road=C.journey.summary(s);
  const day=n=>{
    const what=n===8?'Fair':[2,5].includes(n)?'Auction':'Race';
    return '<li class="'+(n<s.day?'past':n===s.day?'today':'')+'"'+(n===s.day?' aria-current="date"':'')+'>'+
      icon(n<s.day?'check':n===8?'egg':what==='Auction'?'gavel':'flag',20)+'<b>'+n+'</b><span>'+what+'</span></li>';
  };
  return `<div class="calendarList">
    <h3>Season ${s.season}</h3>
    <ol class="dayRow">${Array.from({length:8},(_,i)=>day(i+1)).join('')}</ol>
    ${C.plannerUI?.weekAhead?.(s)||''}
    <div class="item"><b>${esc(road.title)}</b><small>${esc(road.detail)}</small></div>
    ${btn('journey',icon('trophy')+'Road to the Golden Egg · '+road.earned+'/'+road.total,'green wide item')}
    <div class="actionGrid">${btn('scout',icon('eye')+'Scout '+esc(rival().farm),'outline')}
    ${btn('league:schedule',icon('calendar-days')+'Full schedule','outline')}
    ${isOpen('grounds')?btn('circuit',icon('flag')+'Legends Circuit · '+C.circuit.feathers(s.circuit)+'/42','outline'):''}
    ${btn('quick',icon('flag')+'Quick play','outline')}</div></div>`;
}
function newspaper(){
  const extras=C.ceremony?.dynastyHeadlines?C.ceremony.dynastyHeadlines(U.s).filter(n=>!U.s.news.some(x=>x.id===n.id)):[];
  const front=C.story?.frontPage?C.story.frontPage(U.s.news,U.s,7):U.s.news.slice(0,4).map(story).join('');
  return front+(extras.length?'<h3>Around the County</h3>'+extras.slice(0,3).map(story).join(''):'')+btn('league:paper','All news '+icon('arrow-right',16),'green wide item');
}
// The bird that keeps beating you comes to the back fence to look you over.
function rivalHere(){
  const r=C.pull.visitor(U.s),b=r&&U.s.birds[r.id];
  return b?`<button type="button" class="walker rivalBird" data-band="${b.id}" data-do="bird:${b.id}" aria-label="${esc('Your rival, '+b.name+'. Inspect')}">
          <span class="birdTag">${icon('eye',14)}<b>${esc(b.name)}</b></span></button>`:'';
}
function yardObjects(){
  const o=me(),s=U.s,free=s.phase==='yard';
  return `<div class="pastureWorld">
      <canvas id="range" width="${C.farmArt.border.width*C.farmArt.density}" height="${C.farmArt.border.height*C.farmArt.density}" aria-label="Fenced pasture with a barn, windmill and pond. Select a chicken by name or on its card below."></canvas>
      ${o.roster.map(id=>{
        const b=s.birds[id],selected=free&&U.plan.bird===id;
        return `<button type="button" class="walker ${selected?'chosen':''}" data-band="${id}" data-do="roam:${id}" aria-label="${esc((selected?'Selected, inspect ':free?'Select ':'Inspect ')+b.name)}">
          <span class="birdTag">${selected?icon('check',14):''}<b>${esc(b.name)}</b></span>
        </button>`;
      }).join('')}
      ${rivalHere()}
      ${btn('fly:nest','<span>'+(isOpen('nest')?'Visit Nest':'Nest · Day 5')+'</span>','yardPlace barnPlace',false,isOpen('nest')?'Barn · Visit Nest':'Barn · The Nest opens on day 5')}
      ${btn('fly:market','<span>'+(isOpen('market')?'Visit Market':'Market · Day 2')+'</span>','yardPlace millPlace',false,isOpen('market')?'Windmill · Visit Market':'Windmill · The market opens on day 2')}
      ${btn('fly:yard',C.itemIcon('yard')+' Farm','farmGate')}
      ${o.sign&&s.birds[o.sign]?'<span class="yardSignBadge" title="Hall of Fame honoree">'+icon('award',13)+' '+esc(s.birds[o.sign].name)+'</span>':''}
    </div>
`;
}
function pasture(){
  return '<section class="hero pasture" aria-label="Chicken yard"></section>';
}
// A bird's three skills on today's course, before rival and whistle bonuses.
const todaySkills=b=>{
  const c=C.courses[fixture().course];
  return c.heats.map((k,h)=>C.skill(b,k,c.ground,h,-1,-1));
};
const sum=list=>list.reduce((a,b)=>a+b,0);
// One card per bird: who it is, how rested it is and at most one short flag.
function flockRow(b,fits){
  const id=b.id,p=U.plan,free=U.s.phase==='yard',picked=free&&p.bird===id;
  const flag=free&&p.drill?.bird===id?['dumbbell','Training','']:
    b.pep<2&&!C.resistsFatigue(b)?['triangle-alert','Tired −1','bad']:
    free&&b.pep<3?['triangle-alert','Low Pep','bad']:
    fits?['star','Best fit','good']:b.loan?['heart-handshake','Loan','']:null;
  return `<div class="flockRow ${picked?'active':''}">
    <button type="button" class="flockPick" data-do="${free?'choose':'bird'}:${id}" ${free?'aria-pressed="'+picked+'"':''} aria-label="${free?'Select':'Inspect'} ${esc(b.name)} · ${b.pep} Pep${free?' · '+(b.pep>=3?'Whistle ready':'Coast only'):''}${flag?' · '+flag[1]:''}">
      ${b.run?'<span class="run" title="'+b.run+(b.run===1?' win':' wins')+' in a row">'+icon('flame',16)+b.run+'</span>':''}
      ${birdPic(b)}
      <strong${b.name.length>8?' class="long"':''}>${picked?icon('check',16):''}<span>${esc(b.name)}</span></strong>
      ${pip(b.pep)}
      <small class="flag ${flag?.[2]||''}">${flag?icon(flag[0],16)+flag[1]:''}</small>
    </button>
    ${free?ib('bird:'+id,'info','Inspect or train '+b.name,'inspect'):''}
  </div>`;
}
// One note at a time above the flock: an egg in danger, a place that opened
// today, or the coach.
function yardNote(s){
  const P=C.pull,warn=['yard','sell','fair'].includes(s.phase)&&P.eggWarning(s);
  if(warn){
    const {fix}=warn,mates=warn.kind==='pair'&&!fix&&s.phase==='yard'&&s.mode!=='ironman';
    const press=fix?.ready?btn('eggFix',esc(fix.label)+icon('arrow-right',18),'gold'):mates?btn('desk:2','Find an egg mate'+icon('arrow-right',18),'gold'):'';
    return '<div class="eggNote cap" role="status">'+icon('egg',20)+'<span>'+esc(warn.text)+'</span>'+press+'</div>';
  }
  const key=P.opensToday(s);
  if(key&&s.phase==='yard'&&!U.prefs.openAll&&U.prefs.seenPlace!==U.slot+'/'+s.seed+'/'+key)
    return key==='market'?'<div class="eggNote cap" role="status">'+C.itemIcon('market')+'<span>Your first auction is tonight, after the race.</span></div>':
      btn('newPlace:'+key,C.itemIcon(key)+'<span>'+P.places[key][1]+(P.places[key][1].endsWith('Grounds')?' are':' is')+' open</span>'+icon('arrow-right',18),'newPlace gold');
  return '';
}
const isOpen=key=>U.prefs.openAll||C.pull.isOpen(U.s,key);
// Where a press would lead, if that place has not opened yet.
function shut(act,key){
  const at=act==='desk'||act==='book'?'club':act==='simBreed'?'nest':['olympics','venue','circuit','daily'].includes(act)?'grounds':['fly','tab','visit'].includes(act)?key:'';
  if(!at||!C.pull.places[at]||isOpen(at)||U.where()===at)return '';
  const name=act==='book'?'The Farm book':act==='desk'?'The Farm desk':act==='circuit'?'Legends Circuit':act==='daily'?'Daily Cup':at==='club'?'The Clubhouse':C.pull.places[at][1];
  return name+(name.endsWith('Grounds')?' open':' opens')+' on day '+C.pull.places[at][0]+'.';
}
function roster(){
  const s=U.s,o=me(),free=s.phase==='yard',birds=o.roster.map(id=>s.birds[id]);
  // Name a best fit only when one bird is clearly ahead on today's course.
  const totals=free&&birds.length>1?birds.map(b=>sum(todaySkills(b))):[],top=Math.max(...totals);
  const clear=totals.filter(n=>n===top).length===1;
  // The first lessons say it better, while they last.
  const coach=yardNote(s)||(C.guide?.milestoneBanner?.(s)||'')+(C.lessons?.active(s)?'':C.guide?.banner?.(s)||'');
  return `<section class="roster" aria-label="Your flock">
    ${coach||free?'<div class="yardCoach">'+(free?'<h2 class="ask cap">Who races today?</h2>':'')+coach+'</div>':''}
    <div class="flockStrip">${birds.map((b,i)=>flockRow(b,clear&&totals[i]===top)).join('')}</div>
  </section>`;
}
function heats(course){
  return '<div class="heats">'+C.courses[course].heats.map((k,i)=>`<span>${skillIcon(k,20)}${C.skills[k]}</span>${i<2?icon('chevron-right',15):''}`).join('')+'</div>'
}
function versus(a,b){
  return `<div class="versus">${[a,b].map((id,i)=>`${i?'<em>VS</em>':''}<button data-do="owner:${id}">${crest(id)}<strong>${oname(id)}</strong>${id?'':'<small>You</small>'}</button>`).join('')}</div>`;
}
// The small race window uses the actual stands, surface and fair lighting.
const panoramas=new Map();
function courseView(course,tier=Math.floor(me().div/2),day=U.s.day){
  const fair=day===8,mode=C.courses[course].ground;
  const key=[tier,fair,mode].join('/');
  if(!panoramas.has(key)){
    const site=C.trackArt.venue(tier,day,mode,1.5);
    const image=site.draw({width:360,height:114,origin:[336,0,222],readable:true});
    panoramas.set(key,image.toDataURL());
  }
  return '<img class="courseView" src="'+panoramas.get(key)+'" alt="">';
}
// Conditional bonuses that depend on the opponent wait for the reveal.
function yardHeats(){
  const {bird,bank}=U.plan,b=U.s.birds[bird],c=C.courses[fixture().course];
  if(!b)return [];
  const values=todaySkills(bank.includes(bird)?{...b,run:0}:b);
  return c.heats.map((k,h)=>({skill:C.skills[k],index:k,value:values[h]}));
}
// Three shields, one per heat. A tick marks the heats where nobody else in
// the flock would do better.
function heatStrip(b){
  const rows=yardHeats(),name=esc(b.name),others=me().roster.filter(id=>id!==b.id).map(id=>todaySkills(U.s.birds[id]));
  return '<div class="yardHeats" role="group" aria-label="'+name+' · Starting skills before rival and whistle bonuses">'+
    rows.map(({skill,index,value},i)=>{
      const best=others.length&&others.every(list=>list[i]<value);
      return '<span class="heatChip'+(best?' best':'')+'" title="'+name+' · Heat '+(i+1)+' · '+skill+' '+value+(best?' · Best in your flock':'')+'">'+
        skillIcon(index,24)+'<small>'+(best?icon('check',16):'')+skill+'</small><b>'+value+'</b></span>';
    }).join('')+'</div>';
}
// A run of wins pays out now, or rides on the next race for more.
U.bankButton=b=>{
  if(b.run<2||U.s.phase!=='yard')return '';
  const banked=U.plan.bank.includes(b.id);
  return btn('bank:'+b.id,icon(banked?'check':'flame',18)+'<span>'+(banked?'Streak banked':'Bank streak')+'</span>'+coin(C.pots[b.run]),'outline bankKey',false,
    (banked?'Undo. ':'')+'Bank '+C.pots[b.run]+' coins for '+b.run+' wins in a row, or win '+C.pots[b.run+1]+' next');
};
const groundIcon=ground=>ground==='Dry'?'sun':ground==='Mud'?'cloud-rain':'star';
U.yardHeats=yardHeats;U.groundIcon=groundIcon;
// Why this one matters, when it does.
U.stakes=()=>{
  const s=U.s,f=fixture(),them=rival(),{last}=C.series(s,them.id),grudge=them.rivalry?.[0]||0;
  return s.day===8?f.rank===1?'Tier final':'County fair':last&&!last.won&&['yard','lineup'].includes(s.phase)?'Revenge':grudge>=60?'Grudge match':grudge>=30?'Rivals':'';
};
// The matchday pennant: today's course on the cap, one answer below it.
function ticket(){
  const s=U.s,f=fixture(),c=C.courses[f.course],them=rival(),p=U.plan,b=s.birds[p.bird],free=s.phase==='yard';
  const stakes=U.stakes();
  const note=p.drill&&s.birds[p.drill.bird]?esc(s.birds[p.drill.bird].name)+' trains today · '+C.drillCost(me())+' coins':'';
  return `<section class="ticket" aria-label="Today’s race">
    ${btn('scout','<strong>'+esc(c.name)+'</strong><span class="ground">'+icon(groundIcon(c.ground),20)+c.ground+'</span><small>vs '+esc(them.farm)+(stakes?' · '+icon('flame',16)+stakes:'')+'</small>','cap raceCap',false,'Scout '+them.farm+' for the '+c.name+' on '+c.ground.toLowerCase()+' ground'+(stakes?' · '+stakes:''))}
    <div class="raceCard linen">
      ${free&&b?heatStrip(b):heats(f.course)}
      ${free&&b?U.bankButton(b):''}${free&&note?'<p class="planNote">'+note+'</p>':''}
      ${free&&b?btn('lock','<span>Race '+esc(b.name)+'</span>'+icon('arrow-right',20)+(b.pep>=3?'':'<small>Coast only</small>'),'green playNow',false,'Race '+b.name+(b.pep>=3?'':'. Coast only, under 3 Pep')):
        free?'<p class="notice">No chickens can race today.</p>':backToDay()}
    </div>
  </section>`;
}
function story(n){
  const m=n.match&&C.recordFor(U.s,n.match),starred=U.s.savedNews?.some(t=>t.id===n.id);
  const action=m?'watch:'+m.id:n.bird&&U.s.birds[n.bird]?'bird:'+n.bird:n.owner>=0&&U.s.owners[n.owner]?'owner:'+n.owner:'league:paper';
  const body='<span class="newscrest">'+crest(n.owner)+'</span><span><b>'+esc(n.title)+'</b><small>Season '+n.season+', day '+n.day+' · '+U.scored(n.text)+'</small></span>'+icon('chevron-right');
  return '<div class="storyRow">'+btn(action,body,'story')+(n.id?ib('story:'+n.id,'star',starred?'Unstar story':'Save story',starred?'starred':''):'')+'</div>';
}
function yard(){
  return '<div class="yardgrid">'+pasture()+'<div class="yardDeck">'+roster()+ticket()+'</div></div>';
}
// One win, two wins.
U.many=(n,one,more=one+'s')=>n+' '+(n===1?one:more);
U.a=name=>(/^[aeiou]/i.test(name)?'an ':'a ')+name;
// Text with its scores kept on one line.
U.scored=x=>esc(x).replace(/\d–\d/g,'<span class="prScore">$&</span>');
Object.assign(U,{esc,icon,btn,ib,coin,pip,band,sex,crest,birdPic,skillIcon,stats,qname,nicePct,me,fixture,rival,where,phaseText,backToDay,title,oname,farmLink,listRow,named,ordinal,head,menu,dates,newspaper,heats,versus,story,courseView,yard,yardObjects,shut,isOpen});
})();
