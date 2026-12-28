(() => {
'use strict';
const C=globalThis.CTL, U=C.ui={tab:'yard',s:null,slot:1,plan:null,tactic:-1,history:'division',screen:'',busy:false};
function esc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const icon=C.hudSymbol;
const btn=(action,body,cl='',disabled=false,title='')=>`<button type="button" data-do="${esc(action)}" class="${cl}" ${disabled?'disabled':''} ${title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':''}>${body}</button>`;
const ib=(action,n,title,cl='')=>btn(action,icon(n,19),'ib '+cl,false,title);
const coin=n=>`<span class="coinval"><span class="coin" aria-hidden="true">¢</span>${n==null?'':Number(n).toLocaleString('en-US')}</span>`;
const sim='<span class="sim">SIM</span>', pip=(n)=>'<span class="pips" aria-label="'+n+' of 4 Pep">'+[0,1,2,3].map(i=>'<i class="'+(i<n?'lit':'')+'"></i>').join('')+'</span>';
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
const tabs=[['yard','birdhouse','Yard'],['match','flag','Match'],['league','trophy','League'],['market','gavel','Market'],['nest','egg','Nest'],['club','warehouse','Clubhouse']];
const me=()=>U.s.owners[0], fixture=()=>C.matchOf(U.s.fixtures), rival=()=>U.s.owners[C.opponent(fixture())];
const where=()=>({yard:'yard',lineup:'match',results:'match',sell:'market',bid:'market',receipt:'market',fair:'nest',recap:'club'}[U.s.phase]);
const phaseText=()=>({yard:'Pick your entrant',lineup:U.s.held?'Resume heat '+(U.s.held+1):'Call your tactic',results:'View results',sell:'Market is open',bid:'Place your bid',receipt:'Auction receipts',fair:'Fair night',recap:'Season recap'}[U.s.phase]);
const backToDay=()=>btn('continue',phaseText()+icon('arrow-right'),'gold');
const title=(k,t,extra='')=>`<div class="titleRow"><div class="boardHeading">${C.itemIcon(U.tab)}<div><div class="label rust">${k}</div><h1>${esc(t)}</h1></div></div>${extra}</div>`;
const oname=id=>id<0?'Hatchery':esc(U.s.owners[id].farm);
function farmLink(id){return id<0?'Hatchery':btn('owner:'+id,oname(id)+(id?' '+sim:''),'link')}
const listRow=(b,extra='',sub='')=>`<div class="row item"><button class="birdlink" data-do="bird:${b.id}">${birdPic(b)}<span><b>${esc(b.name)}</b><small>${b.breed?C.breeds[b.breed][0]+' · ':''}${sub||sex(b)+' · Age '+b.age+' · '+qname(b)}</small></span></button>${extra}</div>`;
const named=b=>btn('bird:'+b.id,esc(b.name),'link');
function head(){
  const o=me(),s=U.s,rank=C.standings(s,o.div).indexOf(0)+1;
  const nav=C.county.navigation();
  return `<header class="gameHud">
    <div class="hudInner">
      <div class="farmPlate timber">
        ${btn('tab:yard','<img src="'+C.spriteUrl({id:'seal',color:3,sex:'H',tail:0,comb:0},{resolution:54,span:78,pivot:1.02,yaw:.42,elevation:.21,shadow:false,scarf:true})+'" alt="">','farmSeal',false,'Chicken League yard')}
        <div class="farmName">${btn('rename:0','<span>'+esc(o.farm)+'</span>'+icon('pencil-line',13),'editFarm',false,'Edit '+o.farm)}
        <div>${btn('tab:league',icon('trophy',13)+C.division(o.div)+(o.wins||o.heats?' #'+rank:''))}${btn('tab:club',icon('star',13)+o.prestige,'prestige',false,o.prestige+' prestige')}${C.modes?.modeBadge?.(s)||''}</div></div>
      </div>
      <button class="dayPlate timber" data-do="dates" title="Calendar, goals and Legends Circuit">
        <span class="daySun">${icon(s.day===8?'moon':'sun',28)}</span>
        <span>Season ${s.season}<b>Day ${s.day} / 8</b></span>
        <span class="dayTicks">${Array.from({length:8},(_,i)=>'<i class="'+(i<s.day?'filled':'')+'"></i>').join('')}</span>
      </button>
      <div class="hudWallet">
        ${btn('wallet',coin(o.coins),'goldCount',false,o.coins+' coins. View ledger')}
        ${btn('wallet',icon('wheat',20)+C.bill(o.roster.length,o)+'<small>/day</small>','feedCount',false,'Daily feed cost, '+C.bill(o.roster.length,o)+' coins')}
        ${ib('sound',U.prefs.mute?'volume-x':'volume-2',U.prefs.mute?'Enable sound':'Mute sound','soundKey timber')}
        ${ib('settings','settings','Settings and saves','timber')}
      </div>
    </div>
    ${nav}
    </header>${U.volatile?'<div class="alert">Session only · Export your farm before closing the tab. '+btn('export','Export','link')+'</div>':''}
  ${U.stale?'<div class="alert">'+(U.readonly?'Read-only in this tab. Close the other tab to take over. ':'This farm changed in another tab. ')+btn('reload','Reload latest save','link')+'</div>':''}`
}
function dates(){
  const s=U.s;
  const road=C.journey.summary(s);
  return `<div class="calendarList">
    <h3>Season ${s.season} · Day ${s.day}</h3>
    <div class="row item"><span>Next auction</span><b>${[2,5,8].includes(s.day)&&!['receipt','recap','fair'].includes(s.phase)?'Today':s.day<2?'Day 2':s.day<5?'Day 5':s.day<8?'Day 8':'Next season'}</b></div>
    <div class="row item"><span>Breeding fair</span><b>Day 8</b></div>
    <div class="item"><b>${esc(road.title)}</b><small>${esc(road.detail)}</small></div>
    ${btn('journey',icon('trophy')+'Road to the Golden Egg · '+road.earned+'/'+road.total,'green wide item')}
    ${btn('circuit',icon('flag')+'Legends Circuit · '+C.circuit.feathers(s.circuit)+'/42','gold wide item')}
    ${btn('scout',icon('eye')+'Scout '+esc(rival().farm),'outline wide item')}
    ${btn('quick',icon('flag')+'Quick play · Story & two players','outline wide item')}
    ${btn('league:schedule',icon('calendar-days')+' See fixtures','green wide item')}</div>`;
}
function newspaper(){
  const extras=C.ceremony?.dynastyHeadlines?C.ceremony.dynastyHeadlines(U.s).filter(n=>!U.s.news.some(x=>x.id===n.id)):[];
  const front=C.story?.frontPage?C.story.frontPage(U.s.news):U.s.news.slice(0,4).map(story).join('');
  return front+(extras.length?'<h3>Around the County</h3>'+extras.slice(0,3).map(story).join(''):'')+btn('league:paper','All news '+icon('arrow-right',16),'green wide item');
}
function yardObjects(){
  const o=me(),s=U.s,free=s.phase==='yard';
  return `<div class="pastureWorld">
      <canvas id="range" width="${C.farmArt.border.width*C.farmArt.density}" height="${C.farmArt.border.height*C.farmArt.density}" aria-label="Fenced pasture with a barn, windmill and pond. Select a chicken by name or use Your flock below."></canvas>
      ${o.roster.map(id=>{
        const b=s.birds[id],selected=free&&U.plan.bird===id;
        return `<button type="button" class="walker ${selected?'chosen':''}" data-band="${id}" data-do="roam:${id}" aria-label="${esc((selected?'Selected, inspect ':free?'Select ':'Inspect ')+b.name)}">
          <span class="birdTag">${selected?icon('check',14):''}<b>${esc(b.name)}</b></span>
        </button>`;
      }).join('')}
      ${btn('fly:nest','<span>Visit Nest</span>','yardPlace barnPlace',false,'Barn · Visit Nest')}
      ${btn('fly:market','<span>Visit Market</span>','yardPlace millPlace',false,'Windmill · Visit Market')}
      ${btn('fly:yard',C.itemIcon('yard')+' Farm','farmGate')}
      ${o.sign&&s.birds[o.sign]?'<span class="yardSignBadge" title="Hall of Fame honoree">'+icon('award',13)+' '+esc(s.birds[o.sign].name)+'</span>':''}
    </div>
`;
}
function pasture(){
  return `<section class="hero pasture" aria-label="Chicken yard">
    <div class="yardTools">
    ${btn('daily',C.itemIcon('daily')+'<span>Daily Cup</span>','sideKey',false,'Daily Cup')}
    ${btn('news',C.itemIcon('news')+'<span>News</span>','sideKey',false,'The Daily Cluck')}
    ${U.olympics.shortcut()}
    ${ib('help','circle-help','How to play','sideHelp')}
    ${!U.prefs.calm?'<button id="treat" aria-label="Scatter grain" type="button" title="Call the flock over for free">'+C.itemIcon('grain')+'<span>Scatter grain</span></button>':''}
    ${ib('pastureSize',U.farmWide?'minimize':'maximize',U.farmWide?'Restore yard':'Expand yard')}
    </div>
  </section>`;
}
function flockRow(b){
  const id=b.id,p=U.plan,free=U.s.phase==='yard',picked=free&&p.bird===id,training=free&&p.drill?.bird===id;
  const ground=C.courses[fixture().course].ground,bank=p.bank.includes(id);
  const delta=ground==='Neutral'?0:((b.quirk%2===0)===(ground==='Mud')?1:-1);
  const effect=free&&delta?'<span class="bonus '+(delta>0?'positive':'rust')+'">'+skillIcon(Math.floor(b.quirk/2),13)+(delta>0?'+1':'−1')+'</span>':'';
  const state=training?'Training':b.loan?'Co-op loan':b.breed?C.breeds[b.breed][0]:b.build?C.builds[b.build][0]:C.mood(b)?C.moods[C.mood(b)][0]:qname(b);
  return `<div class="flockRow ${picked?'active':''} ${training?'drilling':''}">
    <button type="button" class="flockPick" data-do="${free?'choose':'bird'}:${id}" ${free?'aria-pressed="'+picked+'"':''} aria-label="${free?'Select':'Inspect'} ${esc(b.name)} · ${b.pep} Pep${free?' · '+(b.pep>=3?'Whistle ready':'Coast only'):''}">
      ${free?'<span class="pickMark">'+(picked?icon('check',16):'')+'</span>':''}
      ${birdPic(b)}
      <span class="identity"><strong>${esc(b.name)}</strong><small>${state} ${effect}</small></span>
      <span class="energy ${b.pep<2?'rust':''}">${pip(b.pep)}<small>${b.pep<2&&!C.resistsFatigue(b)?'Tired −1':'Pep '+b.pep+'/4'}</small></span>
      ${free?U.yardStats(bank?{...b,run:0}:b):stats(b)}
    </button>
    ${free?'<div class="rosterOps">'+ib('bird:'+id,'info','Inspect '+b.name)+ib('train:'+id,'dumbbell',(training?'Change drill for ':'Train ')+b.name)+(picked?ib('cheerBird:'+id,'party-popper','Cheer '+b.name):'')+'</div>':''}
    ${b.run?'<div class="streakRow">'+icon('flame',14)+b.run+'W '+(free&&b.run>=2?btn('bank:'+id,(bank?'Undo ':'Bank ')+coin(C.pots[b.run]),'link'):' · Next '+coin(C.pots[b.run+1]))+'</div>':''}
  </div>`;
}
function roster(){
  const s=U.s,o=me(),pips=C.plannerUI?.pips?.(s)||{};
  const pipDot=on=>on?'<i class="ctl-pip" aria-label="Action available"></i>':'';
  const loan=o.roster.find(id=>s.birds[id].loan);
  return `<section class="roster" aria-label="Your flock">
    <div class="sectionTitle"><h3>Your flock</h3>${btn('book:0','Farm book'+pipDot(pips.book),'openBook')}${btn('desk:0','Desk'+pipDot(pips.desk),'openBook openDesk',false,'Farm desk · Work, pasture, hatchery and Harvest Cup')}<small>${o.roster.length}/${o.slots}</small>
      ${loan?ib('loanInfo','info','Co-op loan rules'):''}
      ${o.sign&&s.birds[o.sign]?ib('bird:'+o.sign,'award','Yard honoree · '+s.birds[o.sign].name):''}
      <div class="trayNav">
        <button type="button" class="flockNav" hidden aria-label="Previous chickens">${icon('chevron-left')}</button>
        <span class="trayCount"></span>
        <button type="button" class="flockNav" hidden aria-label="Next chickens">${icon('chevron-right')}</button>
      </div>
    </div>
    <div class="flockTray">
      <div class="flockStrip">${o.roster.map(id=>flockRow(s.birds[id])).join('')}</div>
    </div>
  </section>`;
}
function heats(course){
  return '<div class="heats">'+C.courses[course].heats.map((k,i)=>`<span>${skillIcon(k,20)}${C.skills[k]}</span>${i<2?icon('chevron-right',15):''}`).join('')+'</div>'
}
function versus(a,b){
  return `<div class="versus">${[a,b].map((id,i)=>`${i?'<em>VS</em>':''}<button data-do="owner:${id}">${crest(id)}<strong>${oname(id)}</strong><small>${!id?'YOU':sim}</small></button>`).join('')}</div>`;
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
  const entrant=bank.includes(bird)?{...b,run:0}:b;
  return c.heats.map((k,h)=>({skill:C.skills[k],index:k,value:C.skill(entrant,k,c.ground,h,-1,-1)}));
}
function heatStrip(b){
  if(!b)return '';
  const rows=yardHeats(),name=esc(b.name);
  return '<div class="heats yardHeats" role="group" aria-label="'+name+' · Starting skills before rival and whistle bonuses">'+
    rows.map(({skill,index,value},i)=>'<span title="'+name+' · Heat '+(i+1)+' · '+skill+' '+value+' before rival and whistle bonuses">'+
      skillIcon(index,17)+skill+' <b>'+value+'</b></span>').join(icon('chevron-right',12))+'</div>';
}
U.yardHeats=yardHeats;
function ticket(){
  const s=U.s,f=fixture(),c=C.courses[f.course],them=rival(),p=U.plan,b=s.birds[p.bird],free=s.phase==='yard';
  const banked=p.bank.reduce((sum,k)=>sum+(C.pots[s.birds[k]?.run]||0),0);
  const shift=free&&b&&C.shift(s,p.bird,p.drill?.bird);
  const floor=Math.max(0,me().coins+banked-(p.drill?C.drillCost(me()):0)+30+(shift?.coins||0)-C.bill(me().roster.length,me()))+(s.day===8?C.awards[C.standings(s,me().div).indexOf(0)]:0);
  const event=s.day===8?f.rank===1?'Tier final':'County fair':'Matchday '+s.day;
  const series=C.series(s,them.id);
  const rivalry=series.last?'Series '+series.wins+'–'+series.losses+(series.last.won?'':' · Revenge'):them.rivalry[0]>=60?'Grudge match':them.rivalry[0]>=30?'Rival fixture':'';
  return `<section class="ticket matchBoard" aria-label="Matchday lineup">
    <div class="matchInfo">
      <button class="courseHeading" data-do="tab:match" title="Open match details">
        ${courseView(f.course)}
        <span class="matchRibbon">${icon('flag',15)}${event}</span>
        <span class="groundBadge">${icon(c.ground==='Dry'?'sun':c.ground==='Mud'?'cloud-rain':'star',15)}${c.ground}</span>
        <strong>${esc(c.name)} ${icon('chevron-right',20)}</strong>
      </button>
      ${versus(0,them.id)}
      ${rivalry?'<div class="rivalTag">'+icon('flame',14)+rivalry+'</div>':''}
      ${free&&b?heatStrip(b):heats(f.course)}
    </div>
    <div class="matchPlan">
      ${roster()}
      <div class="matchActions">
      ${free&&b?`<div class="purseLine"><span>Win ${coin(54)} <small>/ Loss 30</small></span><span>After feed ≥ ${coin(floor)}</span></div>
        ${p.drill||b.run>=2?'<div class="planNote">'+[p.drill?'Drill −'+C.drillCost(me()):'', b.run>=2?(p.bank.includes(b.id)?'Bank '+C.pots[b.run]+' · Reset run':'Risk '+C.pots[b.run]+' for '+C.pots[b.run+1]):''].filter(Boolean).join(' · ')+'</div>':''}
        ${btn('lock','<span>Lock in '+esc(b.name)+'</span><small>'+(b.pep>=3?'Whistle ready':'Coast only')+'</small>'+icon('arrow-right',17),'playNow',false,'Lock lineup with '+b.name+(b.pep>=3?' and choose a tactic':'. Coast only, under 3 Pep'))}`:free?'<p class="notice">No active chickens available.</p>':backToDay()}
      </div>
    </div>
  </section>`;
}
function story(n){
  const m=n.match&&C.recordFor(U.s,n.match),starred=U.s.savedNews?.some(t=>t.id===n.id);
  const action=m?'watch:'+m.id:n.bird&&U.s.birds[n.bird]?'bird:'+n.bird:n.owner>=0&&U.s.owners[n.owner]?'owner:'+n.owner:'league:paper';
  const body='<span class="newscrest">'+crest(n.owner)+'</span><span><b>'+esc(n.title)+'</b> '+(n.owner?sim:'')+'<small>S'+n.season+' · D'+n.day+'　'+esc(n.text)+'</small></span>'+icon('chevron-right');
  return '<div class="storyRow">'+btn(action,body,'story')+(n.id?ib('story:'+n.id,'star',starred?'Unstar story':'Save story',starred?'starred':''):'')+'</div>';
}
function yard(){
  const s=U.s;
  const coach=(C.guide?.milestoneBanner?.(s)||'')+(C.guide?.banner?.(s)||'')+(C.plannerUI?.weekAhead?.(s)||'');
  return `<div class="yardgrid ${U.farmWide?'farmWide':''}">
    ${pasture()}${coach?'<div class="yardCoach">'+coach+'</div>':''}${ticket()}
  </div>`;
}
Object.assign(U,{esc,icon,btn,ib,coin,sim,pip,band,sex,crest,birdPic,skillIcon,stats,qname,nicePct,me,fixture,rival,where,phaseText,backToDay,title,oname,farmLink,listRow,named,head,dates,newspaper,heats,versus,story,courseView,yard,yardObjects});
})();
