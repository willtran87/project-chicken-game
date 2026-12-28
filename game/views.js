(() => {
'use strict';
const C=CTL,U=C.ui;
const {btn,ib,esc,icon,skillIcon,stats,me,oname,coin,fixture,sim,title,versus,pip,heats,named,birdPic,nicePct,backToDay,listRow,band,sex,qname,farmLink,crest,story}=U;
const dayTag=(x)=>'S'+x.season+' · D'+x.day;
const options=(rows,value)=>rows.map(([id,t])=>`<option value="${esc(id)}" ${id==value?'selected':''}>${esc(t)}</option>`).join('');
const select=(id,label,rows,val)=>`<label class="field">${label}<select id="${id}">${options(rows,val)}</select></label>`;
function tabs(key,items,selected){
  return '<div class="subnav">'+items.map(([id,t])=>btn(key+':'+id,t,selected===id?'current':'')).join('')+'</div>';
}
function worth(o){
  return o.coins+[0,52,130][o.slots-3]+[...o.roster,...(o.pasture||[])].reduce((v,id)=>v+(!U.s.birds[id]||U.s.birds[id].loan?0:C.value(U.s.birds[id])),0);
}
function gameRow(m){
  const score=m.score;
  return `<div class="row item fixture">${farmLink(m.a)}${btn('watch:'+m.id,score+' – '+(3-score)+icon('circle-play',16),'matchscore')}${farmLink(m.b)}</div>`;
}
function schedule(id=0){
  const s=U.s;
  return '<section class="panel pad"><h3>Season '+s.season+' schedule</h3>'+s.schedule.concat([s.day===8?s.fixtures:[]]).map((arr,i)=>{
    const f=C.matchOf(arr,id),m=s.matches.find(t=>t.season===s.season&&t.day===i+1&&(t.a===id||t.b===id));
    return `<div class="row item schedule ${i+1===s.day?'today':''}"><b>D${i+1}</b><span>${C.courseNames[f?.course??6]}</span>${f?farmLink(C.opponent(f,id)):'<small>Fair draw</small>'}
    ${m?btn('watch:'+m.id,(m.winner===id?'W':'L')+' '+(m.a===id?m.score:3-m.score)+'–'+(m.b===id?m.score:3-m.score),'tag '+(m.winner===id?'positive':'rust')):'<small>'+(i+1===s.day?'Today':'—')+'</small>'}</div>`
  }).join('')+'</section>';
}
function standingsNote(s,d,order,i){
  const id=order[i].id,o=s.owners[id],peers=order.map(x=>x.id).filter(k=>s.owners[k].wins===o.wins);
  if(!o.played||!s.matches.some(m=>m.season===s.season))return 'Draw '+(s.divisions[d].indexOf(id)+1);
  if(peers.length===1)return 'Wins';
  const group=peers.filter(k=>s.owners[k].heats===o.heats);
  if(group.length===1)return 'Heat wins';
  const mini=k=>s.matches.filter(m=>m.day<8&&m.season===s.season&&m.winner===k&&group.includes(C.opponent(m,k))).length;
  const w=mini(id);
  return group.some(k=>k!==id&&mini(k)===w)?'Draw '+(s.divisions[d].indexOf(id)+1):'Tied group · '+w;
}
function marketFollow(){
  const list=U.s.watchlist||[];
  return '<section class="panel pad"><h3>Watchlist</h3><p>Use a bird’s profile to follow its career through transfers and retirement.</p>'+btn('alumni',icon('feather')+'Flock alumni','green wide')+list.map(id=>U.s.birds[id]).filter(Boolean).map(b=>listRow(b,b.status==='active'?farmLink(b.owner):esc(b.status))).join('')+'</section>';
}
function starHint(b){
  const t=C.marketEntry(U.s,b);
  if(!t)return '';
  const end=t.season+1;
  const beforeFair=b.age===4||end===U.s.season;
  if(!t.won&&beforeFair&&U.s.day===8&&!['yard','lineup'].includes(U.s.phase))
    return '<small class="starHint">No races left for a Market Star. This bird can still breed at the regular price.</small>';
  return '<small class="starHint">'+icon('star',14)+' Market Star · '+
    (t.won?'Win secured. Breed':'Win a league race, then breed')+' with an active partner by '+
    (beforeFair?'this fair':'season '+end)+' for −'+C.prices.star+' coins and +5 prestige.</small>';
}
function recipeSelect(types){
  const rows=[['','Any egg'],...types.map(i=>[String(i),C.breeds[i][0]+(i&&!U.s.discoveries?.[i]?' · New':'')])];
  return '<select aria-label="Target egg type" id="pairBreed">'+options(rows,String(U.pairBreed??''))+'</select>';
}
function pairingHint(pick){
  const s=U.s,planned=s.eggPlan;
  const match=planned&&planned.hen===pick.pair[0]&&planned.roo===pick.pair[1]&&planned.breed===pick.breed;
  return '<div class="wonPair"><b>'+esc(s.birds[pick.pair[0]].name)+' × '+esc(s.birds[pick.pair[1]].name)+'</b>'+
    recipeSelect(pick.recipes)+btn('marketEgg:'+pick.bird,match?'Pair saved ✓':'Plan '+esc(C.breeds[pick.breed][0])+' egg',match?'green current':'gold',match)+'</div>';
}
function holdText(){
  const s=U.s,o=me(),cap=C.maxBid(s,o),lot=s.lots.find(t=>t.bird===U.bidId);
  if(!lot)return '';
  if(U.max>cap||U.max<lot.reserve||U.max%5)return 'Choose a multiple of 5 from '+lot.reserve+' to '+cap+'.';
  const count=o.roster.length+Number(!o.roster.some(k=>s.birds[k].loan));
  const spare=C.spendable(o,count)-U.max,pick=C.marketPair(s,s.birds[lot.bird],U.pairBreed);
  if(!pick)return U.max+' reserved · '+spare+' spare after feed. Unused coins stay in the wallet.';
  const survivors=o.roster.filter(id=>s.birds[id].age<5&&!s.birds[id].loan).length+1;
  const left=C.spendable(o,Math.max(2,survivors+1))-U.max-C.eggCost(o);
  return 'With '+s.birds[pick.mate].name+' · '+C.breeds[pick.breed][0]+' egg. '+
    (survivors>=o.slots?'Free a perch at the fair.':left<0?'Short '+(-left)+' at your max for egg and feed.':left+' left at your max after egg and feed.');
}
function branch(b){
  return '<div><b>'+named(b)+'</b><small>'+band(b)+' · '+qname(b)+'</small>'+
    (b.parents.length?b.parents.map(k=>U.s.birds[k]?named(U.s.birds[k]):'Bird B'+k).join(' × '):'Founder')+'</div>';
}
function forecastEgg(ok){
  const s=U.s,o=me(),left=o.roster.map(id=>s.birds[id]).filter(b=>b.age<5&&!U.retire.includes(b.id));
  const count=left.length+Number(ok)-Number(ok&&left.length>=2&&left.some(b=>b.loan));
  const loans=Math.max(0,2-count),seats=count+loans,post=o.coins-(ok?C.eggPrice(s,o,U.dam,U.sire):0),dues=Math.floor(Math.max(0,post-500)/5);
  return '<div class="projected"><b>'+(ok?'With one egg':'Without an egg')+' · Next opener</b><div>'+seats+'/'+o.slots+' perches · '+loans+' new loans · '+C.bill(seats,{...o,pasture:o.pasture?.filter(id=>s.birds[id]&&s.birds[id].age<5)})+' daily feed</div><div>Egg '+(ok?C.eggPrice(s,o,U.dam,U.sire):0)+' · Dues '+dues+' · '+(post-dues)+' coins left</div><small>Projection using today’s roster and wallet.</small></div>';
}
function titlesAt(id){
  const s=U.s;
  return (s.honors||[]).filter(h=>h.farm===id||s.birds[h.bird]?.breeder===id).map(h=>{
    const b=s.birds[h.bird];if(!b)return '';
    return '<div class="item">Raised Here · S'+h.season+' · '+named(b)+'<small>Raised at '+oname(b.breeder)+' · Won for '+oname(h.farm)+'</small>'+(h.match?gameRow(h.match):'')+'</div>';
  }).join('');
}
function milestones(){
  const s=U.s;
  return '<details><summary>Career milestones</summary>'+Object.entries({sale:'First sale',purchase:'First auction win',promotion:'First promotion',upset:'Broke a run of three or more',band:'Five-win gold medal',ribbon:'Fair place ribbon',raised:'Raised Here',golden:'The Golden Egg'}).map(([key,t])=>{
    const e=s.milestones?.[key];return '<div class="row item"><span>'+t+'</span>'+(e?'<b>'+icon('check')+' '+dayTag(e)+'</b>':'<small>Open</small>')+'</div>'
  }).join('')+'</details>';
}
function credits(){
  const s=U.s,o=me(),champ=s.birds[o.goldenBird],visited=new Set();
  function family(id){
    const b=s.birds[id];if(!b||visited.has(id))return '';
    visited.add(id);
    const farms=[...new Set([b.breeder,...b.transfers.flatMap(t=>[t.from,t.to]),b.owner])].filter(k=>k>=0);
    return listRow(b,'',band(b)+' · '+(farms.map(oname).join(' → ')||'Founding stock'))+b.parents.map(family).join('');
  }
  return '<div class="center">'+icon('crown',45)+'<h3>'+esc(o.farm)+'</h3><p>A homebred Crown champion earned the Golden Egg. Continue your dynasty or start a new farm in another slot.</p></div>'+
    (s.goldenMatch?gameRow(s.goldenMatch):'')+(champ?'<h3>Champion and ancestors</h3>'+family(champ.id):'')+
    '<div class="row foot">'+(C.ceremony?.podium?btn('podium','View podium','outline'):'')+btn('close','Continue','gold')+btn('settings','Other careers','outline')+'</div>';
}
// The third column identifies the building to return to on Escape.
const leaguePages=[
  ['division','Standings',0],['rivals','Rivals',1],['paper','Daily Cluck',2],['schedule','Schedule',3],
  ['wealth','Wealth',0],['prestige','Prestige',0],['saved','Saved',2],['results','Results',3]
];
function league(){
  const s=U.s,o=me(),page=leaguePages.find(([id])=>id===U.history);
  const rank=C.standings(s,o.div).indexOf(0)+1;
  const status='S'+s.season+' · '+C.division(o.div)+' · #'+rank;
  const menu=leaguePages.map(([id,label])=>`<button type="button" data-do="league:${id}" ${id===U.history?'aria-current="true"':''}>${label}</button>`).join('');
  return U.place(status,'League Square',backToDay(),page?leagueContent(page[0]):'',menu);
}
function leagueContent(tab){
  const s=U.s,o=me(),d=U.div??o.div;
  if(tab==='schedule')return schedule();
  if(tab==='saved')return '<section class="panel pad"><h2>Saved stories</h2>'+((s.savedNews||[]).map(story).join('')||'<p>Star up to 32 stories in the Daily Cluck.</p>')+'</section>';
  if(tab==='paper'){
    const extras=C.ceremony?.dynastyHeadlines?C.ceremony.dynastyHeadlines(s).filter(n=>!s.news.some(x=>x.id===n.id)):[];
    return '<section class="panel pad paper"><h2 class="cluckMast"><small>Season '+s.season+'</small>The Daily Cluck<small>Day '+s.day+'</small></h2>'+(C.story?.frontPage?C.story.frontPage(s.news):s.news.map(story).join(''))+(extras.length?'<h3>Around the County</h3>'+extras.map(story).join(''):'')+'</section>'+(s.day===8&&C.story?.almanac?C.story.almanac(s):'');
  }
  if(tab==='results'){
    const days=[...new Set(s.matches.map(dayTag))].reverse();
    const day=days.includes(U.round)?U.round:days[0];
    return '<section class="panel pad">'+(day?select('round','Results for',days.map(t=>[t,t]),day)+s.matches.filter(t=>dayTag(t)===day).sort((a,b)=>Number(!b.a||!b.b)-Number(!a.a||!a.b)).map(gameRow).join(''):'<div class="emptyState">'+C.itemIcon('match')+'<b>No results yet</b><p>Play the first fixture to open the results board.</p></div>')+'</section>'
  }
  if(tab==='rivals'){
    const ordered=s.owners.slice(1).sort((a,b)=>Number(s.pins.includes(b.id))-Number(s.pins.includes(a.id))||(b.rivalry[0]||0)-(a.rivalry[0]||0));
    return '<section class="panel pad"><h3>County directory</h3>'+btn('desk:4','Harvest Cup · '+(o.cups||0)+' trophies','gold wide item')+''+btn('book:2','Rival records & rematches','green wide')+'<small>63 simulated farms · Pin favorites · Rivalry starts at 30</small>'+ordered.map(r=>`<div class="row item"><div class="row compact">${crest(r.id)}<div>${farmLink(r.id)}<small>${C.styles[r.style]} · ${C.division(r.div)} · ${r.rivalry[0]||0} rivalry</small></div></div>${ib('pin:'+r.id,s.pins.includes(r.id)?'pin-off':'pin',s.pins.includes(r.id)?'Unpin farm':'Follow farm')}</div>`).join('')+'</section>'
  }
  const regular=tab==='division',metric=r=>tab==='wealth'?worth(r):r.prestige;
  const order=regular?C.standings(s,d).map(id=>s.owners[id]):s.owners.slice().sort((a,b)=>metric(b)-metric(a));
  return `<section class="panel pad"><div class="row"><h3>${regular?C.division(d):tab==='wealth'?'Farm values':'All-time prestige'}</h3>
    ${regular?select('div','Division',s.divisions.map((_,i)=>[i,C.division(i)]),d):''}</div>
    <p>${regular?'Rank by wins, heat wins, tied-group wins, then preseason draw.':tab==='wealth'?'Cash, flock value and half of purchased perch costs.':'Prestige from wins, streaks and trophies. Higher tiers award more points.'}</p>
    <div class="scroller"><table class="standings"><thead><tr><th>#</th><th>Farm</th>${regular?'<th>W</th><th>L</th><th>Heats</th><th>Ranked by</th><th>Prize</th>':'<th>Tier</th><th>'+ (tab==='wealth'?'Coins':'Points')+'</th>'}</tr></thead><tbody>
    ${order.map((r,i)=>{
      const note=regular?standingsNote(s,d,order,i):'';
      return `<tr class="${r.id?'':'today'}"><td class="${regular&&i<2?'positive':regular&&i>5?'rust':''}">${regular?i+1:order.findIndex(x=>metric(x)===metric(r))+1}${regular&&i<2&&d>=2?' ↑':regular&&i>=6&&d<6?' ↓':''}</td><td><div class="row compact">${crest(r.id)}${farmLink(r.id)}${r.id?'':'<span class="sim">YOU</span>'}</div>${regular?'<small class="underFarm">Ranked by '+note+'</small>':''}</td>${regular?'<td>'+r.wins+'</td><td>'+C.leagueArt.record(s,r)[1]+'</td><td>'+r.heats+'</td><td><small>'+note+'</small></td><td>'+coin(C.awards[i])+'</td>':'<td>'+C.division(r.div)+'</td><td>'+metric(r)+'</td>'}</tr>`}).join('')}
    </tbody></table></div>${regular?'<p>↑ Promotion · ↓ Relegation · Day 8 pairs matching ranks across A and B. The top pair play for the trophy.</p>':''}</section>`;
}
function owner(id){
  const s=U.s,r=s.owners[id];
  if(!r)return '<p class="notice">Unknown farm.</p>';
  const badge=id&&C.ceremony?.archetypeBadge?C.ceremony.archetypeBadge(r.style):'';
  const banter=id&&C.ceremony?.banter?C.ceremony.banter(r,{favorite:r.favorite}):'';
  return `<div class="row item"><div class="row compact">${crest(id)}<div><b>${id?esc(r.name)+' · Simulated owner':'Your farm'}</b><small>${badge}${C.division(r.div)} · ${id?C.styles[r.style]:'Human'}</small></div></div>${id?ib('pin:'+id,s.pins.includes(id)?'pin-off':'pin','Toggle follow','outline'):''}</div>
    ${banter?'<blockquote class="ownerQuote">'+banter+'</blockquote>':''}
    <div class="row item">${coin(r.coins)}<b>${r.prestige} prestige</b><b>${r.titles} titles</b></div>
    ${id?'<p>'+['Saves course specialists for tomorrow.','Pushes streaks even when the odds look close.','Shops for a breeding pair and keeps an open perch.','Moves trained birds and hunts for bargains.','Pays extra for unusual plumage.','Banks early and keeps feed costs low.'][r.style]+' Favors '+C.skills[r.favorite]+'.</p><div class="row item"><span>Rivalry with you</span><b>'+(r.rivalry[0]||0)+' / 100</b></div>':''}
    ${id?btn('scout:'+id,icon('eye')+'Scout this farm','green wide item')+U.seriesRow(id):btn('journey',icon('trophy')+'Road to the Golden Egg','gold wide item')}
    ${r.roster.map(k=>s.birds[k]).filter(Boolean).map(b=>listRow(b,stats(b))).join('')}
    ${titlesAt(id)}<h3>Recent memories</h3>${r.memories.slice(0,12).map(x=>'<p>'+dayTag(x)+' · '+esc(x.message)+' · '+oname(x.other)+' +'+x.points+'</p>').join('')||'<p>No grudges yet.</p>'}${schedule(id)}`;
}
function podium(b){
  if(!b.podium)return '';
  const {xp,medals}=b.podium;
  return '<div class="olyTraining"><strong>'+icon('medal',17)+' Olympic minigames · '+
    medals.map((n,i)=>n+' '+C.medals.labels[i].toLowerCase()).join(' · ')+'</strong>'+
    C.skills.map((k,i)=>'<span>'+U.skillIcon(i,16)+k+'<meter min="0" max="6" value="'+Math.min(6,xp[i])+'"></meter>'+
      (xp[i]>=6?'+1 '+k+' · '+xp[i]+' XP':xp[i]+'/6 XP')+'</span>').join('')+
    '<small>Earn 6 XP in a skill for a permanent +1. Each skill can gain one point.</small></div>';
}
function profile(b){
  const s=U.s,owned=me().roster.includes(b.id);
  return `<div class="profile">${C.viewer(b)}<div><b>${band(b)} · ${sex(b)} · Age ${b.age}</b>
  <p>${b.status==='active'?farmLink(b.owner):esc(b.status)}${b.loan?' · Cooperative loan':''}</p>
  <div class="row compact">${pip(b.pep)} <b>${b.pep} Pep</b></div><p>${b.breed?'Inherited · ':''}${b.mist===2?'Lavender':['Buff','Gold','Black','White'][b.color]} · ${b.stripe?'Barred':'Solid'}<br>${b.mist} mist · ${b.stripe} stripe tokens</p></div></div>
  ${U.colorsButton(b)}${starHint(b)}${podium(b)}
  ${stats(b)}<p><b>${qname(b)}</b> · +1 ${C.skills[Math.floor(b.quirk/2)]} on ${b.quirk%2?'dry ground, −1 in mud':'mud, −1 on dry ground'}. Neutral on fair day.</p>
    ${owned?'<div class="twinActions">'+btn('book:0:'+b.id,'Racing builds','green')+(s.phase==='yard'?btn('train:'+b.id,icon('dumbbell')+'Train','outline'):'')+'</div>':''}
    <details><summary>${esc(C.breeds[b.breed||0][0])} · traits &amp; rosette</summary>${U.traitsCard(b)}${b.rosettes?.length?'':U.rosette(b)}</details>${b.rosettes?.length?U.rosette(b):''}
    <div class="row item"><span>${b.wins} wins in ${b.starts} starts</span><b>${b.titles} titles</b></div>
  <div class="row item"><span>Run ${b.run} · Best ${b.best}</span><span>${b.golds||0} streak medal${b.golds===1?'':'s'}</span><b>${b.loan?'Loan':coin(C.value(b))}</b></div>
  ${b.finish?'<p>Best fair finish · #'+b.finish.place+' in the county, season '+b.finish.season+'</p>':''}
  ${b.upset?'<p>Longest odds beaten · '+b.upset.odds+'% against '+farmLink(b.upset.other)+' · '+dayTag(b.upset)+'</p>':''}
  ${C.hallParent(s,b)?btn('desk:5','Plan a heritage egg','green wide item'):''}${b.legacyChick?'<p>Heritage chick · '+(s.birds[b.legacyChick]?named(s.birds[b.legacyChick]):'Bird B'+String(b.legacyChick).padStart(3,'0'))+'</p>':''}${b.status==='retired'?'<div class="notice">'+icon('award')+' Final bow · '+esc(b.name)+' retired after '+b.starts+' starts.</div>':''}
  <div class="actionGrid">${owned?btn('rename:'+b.id,icon('pencil-line')+'Rename','outline'):''}${btn('pedigree:'+b.id,icon('scroll-text')+'Family tree','outline')}${btn('exportCard:'+b.id,icon('download')+'Save card','outline')}${C.social?.exportBird?btn('copyBirdCode:'+b.id,icon('scroll-text')+'Copy code','outline'):''}${!b.loan&&b.status!=='lot'?btn('watchlist:'+b.id,icon('eye')+(s.watchlist?.includes(b.id)?'Unfollow':'Add to watchlist'),'outline'):''}
  ${b.status==='retired'&&(b.breeder===0||b.playerOwned)?btn('sign:'+b.id,me().sign===b.id?'Remove yard sign':'Pin to yard','outline'):''}</div>
  <details><summary>Family &amp; transfers</summary>
  <p>${b.parents.length?'Bred by '+farmLink(b.breeder)+' · '+b.parents.map(i=>s.birds[i]?named(s.birds[i]):'Bird B'+i).join(' × '):b.loan?'County co-op':'Founding or hatchery stock'}</p>
  ${b.transfers.map(t=>'<p>'+dayTag(t)+' · '+oname(t.from)+' → '+oname(t.to)+' · '+coin(t.price)+'</p>').join('')}
  ${Object.values(s.birds).filter(x=>x?.parents?.includes(b.id)).map(x=>listRow(x,'Offspring')).join('')}</details>`;
}
function train(b){
  const count=b.drill.reduce((a,b)=>a+b,0),other=me().roster.find(id=>id!==b.id);
  const price=C.drillCost(me());
  const tracked=C.guide?.tracked?.();
  const needed=tracked?C.guide.neededSkills(U.s,tracked):[];
  const noReserve=U.plan.bird===b.id&&other==null;
  return `<p>Train one reserve a day. ${C.installed(me(),1)?'Rest pavilion restores 1 Pep.':'Training replaces rest.'} Three career drills per chicken, up to two per skill. Your first drill equips its racing build.</p>
    ${U.traitsCard(b)}
    ${U.plan.bird===b.id?(other!=null?'<p class="notice">'+esc(safeName(other))+' will enter instead.</p>':'<p class="notice">Need a second racer before training your starter.</p>'):''}
    ${C.skills.map((name,k)=>{
      const mark=needed.includes(k)&&tracked?' <span class="ctl-mode-badge">Tracked: '+esc(C.breeds[tracked][0])+'</span>':'';
      return btn('drill:'+b.id+':'+k,skillIcon(k)+name+' '+C.total(b,k)+' → '+(C.total(b,k)+1)+'　'+coin(price)+'<small>'+C.builds[k+1][0]+' · '+C.breeds[k+1][0]+' eggs'+mark+'</small>','outline wide item trainBuild',noReserve||b.drill[k]>=2||count>=3||C.spendable(me())<price);
    }).join('')}
    <p>${count}/3 drills · ${C.spendable(me())} spendable after the feed reserve.</p>${U.plan.drill?btn('undrill','Cancel planned drill','outline wide'):''}`;
}
function safeName(id){return U.s.birds[id]?.name||''}

function tape(){
  return '<section class="panel pad"><h3>Recent sales</h3>'+(U.s.marketLog.slice(0,16).map(x=>'<div class="row item"><span><b>'+esc(x.name)+'</b> · '+dayTag(x)+'<small>'+oname(x.seller)+' → '+oname(x.winner)+'</small></span>'+coin(x.price)+'</div>').join('')||'<p>The first auction opens after day two.</p>')+'</section>';
}
const decoNames=['Painted sign','Windsock','Trophy stand'];
function market(){
  const s=U.s,o=me(),stage=s.phase;
  const wallet=`<div class="row item"><span>Wallet ${coin(o.coins)}</span><span>Spendable ${coin(C.spendable(o))}</span><b>${o.roster.length}/${o.slots} perches</b></div>`;
  const shopOpen=stage==='sell',exp=[105,155][o.slots-3];
  const supplies=`<section class="panel pad"><h3>Yard supplies</h3>${btn('desk:2','Fixed-price hatchery','green wide item')}${btn('desk:1','Manage pasture','outline wide item')}${btn('book:3','Farm improvements','outline wide')}${shopOpen?'':'<p class="notice">Purchases open before bidding on days 2, 5 and 8.</p>'}<p>Keep two days of feed in reserve. Each extra racer adds four coins to your daily bill.</p>
    <div class="row item"><b>Perch ${exp?o.slots+1:'limit reached'}</b>${exp?btn('expand','Build '+coin(exp),'outline',!shopOpen||U.expanded||C.spendable(o)<exp):''}</div>
    ${decoNames.map((name,i)=>`<div class="row item"><span>${name} <small>Decoration</small></span>${btn('decor:'+i,o.decor.includes(i)?'Owned':coin([35,90,200][i]),'outline',!shopOpen||o.decor.includes(i)||C.spendable(o)<[35,90,200][i])}</div>`).join('')}
    ${shopOpen&&o.roster.length>2?'<details><summary>Rehome a chicken for free</summary>'+o.roster.map(id=>listRow(s.birds[id],btn('rehome:'+id,'Rehome','outline'))).join('')+'</details>':''}</section>`;
  const marketSquare=(status,name,action,desk)=>U.place(status,name,action,[desk,supplies,marketFollow()+tape()]);
  if(shopOpen){
    const canList=id=>o.roster.length>2&&!s.birds[id].loan&&s.birds[id].age<5&&s.birds[id].bought!==s.season;
    const bird=s.birds[U.listId],r=bird?C.reserves(bird):[0,0];
    return marketSquare('Day '+s.day+' · Step 1 of 2','Open market',btn('list',(bird?'List & browse lots':'Browse without selling')+icon('arrow-right'),'gold primary'),
    `<section class="panel pad sellDesk"><h3>Offer a chicken</h3>${wallet}
    <small>Keep two racers. Listing costs 5 and banks the run. Sale fee 10%. No same-season resales.</small>
    ${!C.maxBid(s,o)&&o.roster.length>=o.slots&&!o.roster.some(id=>s.birds[id].loan)?btn('desk:1','Free a perch before bidding','green wide item'):
      s.season>=3&&!C.farmHasPair(s)?'<p class="notice">No active pair · Check Pairs for compatible lots. Keep a perch for the egg.</p>':
      s.day===8?'<p class="notice">Fair next · Save a perch and '+C.eggPrice(s,o,U.dam,U.sire)+' spendable coins.</p>':''}
    ${o.roster.map(id=>listRow(s.birds[id],btn('listId:'+id,id===U.listId?'Remove':'List',id===U.listId?'green':'outline',!canList(id)||C.spendable(o)<5))).join('')}
    ${o.roster.some(id=>C.tradePrice(s,id))?'<details><summary>Sell directly to the co-op</summary><p>One guaranteed sale before bidding. Receive 40% of appraised value rounded down to five. No fees.</p>'+o.roster.filter(id=>C.tradePrice(s,id)).map(id=>listRow(s.birds[id],btn('trade:'+id,'Sell '+coin(C.tradePrice(s,id)),'outline'))).join('')+'</details>':''}
    ${bird?`<label class="field">Reserve for ${esc(bird.name)} · ${r[0]}–${r[1]}<input type="number" id="reserve" min="${r[0]}" max="${r[1]}" value="${U.reserve}" step="5"></label>`:''}
    </section>`);
  }
  if(stage==='bid'){
    const cap=C.maxBid(s,o),lot=s.lots.find(x=>x.bird===U.bidId);
    const own=o.roster.map(k=>s.birds[k]).filter(Boolean);
    const best=C.skills.map((_,i)=>own.length?Math.max(...own.map(b=>C.total(b,i))):0);
    const allPairs=C.pairLots(s),recipes=[...new Set(allPairs.flatMap(p=>p.recipes))].sort((a,b)=>a-b);
    const trackedBreed=C.guide?.tracked?.();
    const pairList=U.pairBreed==null?allPairs:C.pairLots(s,U.pairBreed),pairs=new Map(pairList.map(p=>[p.bird,p]));
    const missing=!C.farmHasPair(s);
    const fit=l=>{
      const b=s.birds[l.bird],gain=best.map((v,i)=>C.total(b,i)-v);
      const needPair=missing&&pairs.has(l.bird);
      const bonus=Math.max(0,...gain);
      return {score:C.value(b)-l.reserve+bonus*25+Number(needPair)*40,
        text:needPair?'Breeding need':bonus?'Improves '+C.skills[gain.indexOf(bonus)]:'Value for coins'};
    };
    const picks=s.lots.filter(l=>l.seller!==0&&l.reserve<=cap).sort((a,b)=>fit(b).score-fit(a).score);
    const sorted=U.lotSort==='pairs'?pairList:U.lotSort==='fit'?picks.concat(s.lots.filter(l=>!picks.includes(l))):
      s.lots.slice().sort((a,b)=>U.lotSort==='skill'?C.total(s.birds[b.bird],+U.sortSkill)-C.total(s.birds[a.bird],+U.sortSkill):a.reserve-b.reserve);
    return marketSquare('Day '+s.day+' · Step 2 of 2','Sealed bids',btn('pass','Pass this auction','outline'),
    `<div class="panel pad marketHead">${U.lotSort==='pairs'&&recipes.length?recipeSelect(recipes):''}<details><summary>Bid limit · ${coin(cap)} <small>· Rules</small></summary>${wallet}
    <p>${cap?'One bid. Pay the runner-up’s maximum plus 5, up to your own cap. A lone bidder pays reserve. Your limit protects two days of feed.':'No room or spendable coins. A full coop needs a new perch or a replaceable loan. Pass to see the county results.'} Purchased birds retain Pep and age.</p><p>Pairs shows active partners, marking recipes you haven’t hatched as New. Confirm space and feed at the fair. From season 3, win a league race with a purchase and breed it with an active partner by next season’s fair for −20 coins and +5 prestige.</p></details>
    ${tabs('sort',[['fit','Fit'],['pairs','Pairs'],['price','Price'],['0','Dash'],['1','Forage'],['2','Flair']],U.lotSort==='skill'?String(U.sortSkill):U.lotSort)}</div>
    ${lot?`<section class="bidbar panel pad"><div><b>${esc(s.birds[lot.bird].name)}</b> · Reserve ${lot.reserve}</div><input aria-label="Bid maximum" type="number" id="bid" min="${lot.reserve}" max="${cap}" value="${U.max}" step="5">${btn('bid','Confirm bid','gold')}${ib('cancelbid','x','Clear bid')}<small id="hold">${esc(holdText())}</small></section>`:''}
    <div class="lotgrid">${sorted.map(l=>{
      const b=s.birds[l.bird],ownLot=l.seller===0,pick=pairs.get(l.bird);
      const show=pick&&(U.lotSort==='pairs'||U.lotSort==='fit'&&missing);
      const best=U.lotSort==='pairs'?l.reserve<=cap&&sorted.indexOf(l)<3:picks.slice(0,3).includes(l);
      const label=ownLot?'Your lot':l.reserve>cap?'Over cap':U.bidId===b.id?'Selected':'Bid';
      return `<div class="panel pad lot ${best?'topLot':''} ${U.bidId===b.id?'chosenLot':''}">
        <button class="birdlink lotBird" data-do="bird:${b.id}">${birdPic(b)}
          <span><b>${best?icon('star',13):''}${esc(b.name)}</b>
          <small>${b.breed?C.breeds[b.breed][0]+' · ':''}${sex(b)} · Age ${b.age}</small>
          <span class="lotStats">${b.base.map((_,i)=>skillIcon(i,14)+C.total(b,i)).join(' ')}</span></span>
        </button>
        <div class="lotBid">${coin(l.reserve)}${btn('bidId:'+b.id,label,ownLot||l.reserve>cap?'outline':'gold',ownLot||l.reserve>cap,label+' · '+b.name+' · '+l.reserve+' coins')}</div>
        <div class="lotMeta">${show?'<span class="lotPair">'+icon('egg',13)+' '+esc(s.birds[pick.mate].name)+' → '+esc(C.breeds[pick.breed][0])+(pick.fresh.includes(pick.breed)?' <b>New</b>':'')+(trackedBreed&&pick.recipes?.includes(trackedBreed)?' <span class="ctl-mode-badge">Tracked</span>':'')+'</span><small>Value '+C.value(b)+'</small>':
          farmLink(l.seller)+'<small>Value '+C.value(b)+(best?' · '+fit(l).text:'')+'</small>'}</div>
      </div>`}).join('')}</div>${U.lotSort==='pairs'&&!sorted.length?'<p class="notice">No compatible lots. Partners must be permanent, aged 1–4 and free of close family ties. Your listing is excluded.</p>':''}`);

  }
  if(stage==='receipt'){
    const won=s.sales.find(t=>t.winner===0);
    const mate=won&&C.marketPair(s,s.birds[won.bird],U.pairBreed);
    const involved=t=>!t.seller||t.bids.some(b=>!b.owner);
    const rows=s.sales.slice().sort((a,b)=>Number(involved(b))-Number(involved(a)));
    return marketSquare('Day '+s.day+' · Market closed','Auction receipts',btn('leave',(s.day===8?'Fair night':'Next matchday')+icon('arrow-right'),'gold primary'),
      `<section class="panel pad receipts">${wallet}${mate?pairingHint({...mate,bird:won.bird}):''}${won?starHint(s.birds[won.bird]):''}<p>${rows.filter(t=>t.winner>=0).length} of ${rows.length} lots sold. Open a receipt to see the bid order.</p>${rows.map(l=>{
        const b=s.birds[l.bird];
        const myBid=l.bids.find(v=>v.owner===0);
        const outbid=myBid&&l.winner>=0&&l.winner!==0&&C.commentary?.outbidBanter?`<p class="notice">${C.commentary.outbidBanter(l,s.owners[l.winner],myBid.max)}</p>`:'';
        return `<details ${involved(l)&&l.winner!==0?'open':''}><summary>${esc(b.name)} · ${l.winner<0?'Unsold':(l.winner?oname(l.winner):'You won')+' · '+l.price+' coins'}</summary>
        ${outbid}<p>${named(b)} · ${farmLink(l.seller)} · Reserve ${l.reserve} · ${l.seller>=0?'Seller proceeds '+(l.price-l.fee)+' · Fee '+l.fee:'Hatchery lot'}</p>
        ${l.bids.slice(0,3).map(v=>'<div class="row item">'+farmLink(v.owner)+'<small>'+esc(v.reason)+'</small>'+coin(v.max)+'</div>').join('')}</details>`
      }).join('')}</section>`);
  }
  const dates=[2,5,8],next=dates.find(day=>day>s.day||day===s.day&&['yard','lineup','results'].includes(s.phase));
  return marketSquare('Next auction · '+(next?'day '+next:'next season'),'Market',backToDay(),
    `<section class="panel pad">
      <h3>Auction days</h3>
      <div class="auctionDays">${dates.map(day=>`<div class="${day===next?'upcoming':''}">
        ${C.itemIcon('market')}<b>Day ${day}</b>
        <small>${day===next?'Next sale':!next||day<next?'Closed':'Upcoming'}</small>
      </div>`).join('')}</div>
      ${wallet}
      <p>After the match on auction days, buy, list or rehome birds and expand your coop. Listings close before sealed bids open.</p>
    </section>`);
}
function nest(){
  const s=U.s,o=me(),live=s.phase==='fair',roster=o.roster.map(id=>s.birds[id]).filter(Boolean);
  const elder=s.birds[C.board(s).legacy];
  const candidates=sex=>(elder?[elder,...roster]:roster).filter(b=>b.sex===sex&&C.parentOnFarm(s,o,b)).map(b=>[b.id,(b===elder?'Hall · ':'')+b.name+' · '+b.base.join('/')]);
  const hen=candidates('H'),roo=candidates('R');
  const female=hen.find(x=>x[0]===U.dam)||hen[0],male=roo.find(x=>x[0]===U.sire)||roo[0];
  U.dam=female?.[0];U.sire=male?.[0];
  const a=s.birds[U.dam],b=s.birds[U.sire],err=C.pairError(s,o,U.dam,U.sire,U.retire);
  const lavender=a&&b?a.mist*b.mist/4:0,barred=a&&b?1-(1-a.stripe/2)*(1-b.stripe/2):0;
  const egg=a&&b?U.eggPicker(a,b):'';
  const star=C.starParent(s,o,U.dam,U.sire);
  const hint=star?'Market Star · −'+C.prices.star+' coins, +5 prestige':elder&&[a,b].includes(elder)?'Heritage · Next available S'+(s.season+3):'Eligible pair';
  const finish=btn('fairEgg','Hatch '+C.breeds[U.egg][0]+' · '+C.eggPrice(s,o,U.dam,U.sire),'gold',!!err)+btn('fairPass','Skip egg','outline');
  return U.place('Day 8 · One egg per season',live?'Fair night':'The Nest',live?finish:backToDay(),[
    `<section class="panel pad nestPlan"><h3>${star&&!err?icon('star',16)+' '+hint:'Breeding pair'}</h3><div class="nestTools">${btn('desk:3','Lineage · '+(o.stamps||0)+(o.stamps===1?' stamp · ':' stamps · ')+(C.board(s).sex==='H'?'Hen':C.board(s).sex==='R'?'Rooster':'Random sex')+(C.board(s).focus>=0?' · '+C.skills[C.board(s).focus]:''),'green')}${btn('desk:1','Pasture','outline')}${s.season>=3?btn('desk:5',elder?'Hall · '+esc(elder.name):s.season<C.heritageOpens(s)?'Heritage · S'+C.heritageOpens(s):'Heritage','outline'):''}</div>
    <div class="parentPick">${select('dam','Hen',hen.length?hen:[['','No eligible hen']],U.dam)}${select('sire','Rooster',roo.length?roo:[['','No eligible rooster']],U.sire)}</div>
    ${a&&b?`<div class="pair nestPair">${birdPic(a)}${C.itemIcon("egg")}${birdPic(b,true)}</div>
    ${egg}<details><summary>Ancestry, genetics &amp; skill odds</summary><div class="row item">${branch(a)}${branch(b)}</div><div class="row item"><b>Lavender ${nicePct(lavender*100)}</b><b>Barred ${nicePct(barred*100)}</b></div>
    <p>Collector combination · ${nicePct(lavender*barred*100)}. Each parent passes its quirk 45% of the time, with a 10% random draw.</p>
    <h3>Possible skill combinations</h3>${C.breedOptions(s,a,b).map(x=>'<div class="row item">'+x.base.map((v,k)=>'<span>'+skillIcon(k)+' '+v+'</span>').join('')+'<b>'+nicePct(x.chance*100)+'</b></div>').join('')}</details>`:''}
    <p class="notice">${esc(err||(star?'Award from '+s.birds[star].name:hint)+' · '+C.eggPrice(s,o,U.dam,U.sire)+' coins for one egg.')}</p>
    <details><summary>Next season’s budget</summary>${forecastEgg(!err)}</details>
    ${a&&b&&C.plannerUI?.breedSim?'<details'+(U.simBreed?' open':'')+'><summary>What-If Breeding Simulator'+(U.simBreed?' · '+esc(C.breeds[U.simBreed]?.[0]||''):'')+'</summary>'+C.plannerUI.breedSim(s,U.dam,U.sire,U.simDrills)+'</details>':''}
    ${live?'':'<small>Hatch after the day-eight auction.</small>'}</section>`,
    `<section class="panel pad"><h3>Retirement porch</h3><p>At five, a chicken retires to the Hall. Age three and four birds can retire early, even after one last egg.</p>
    ${roster.map(b=>listRow(b,b.age>=5?'<b>Retiring</b>':b.age>=3&&live?btn('retire:'+b.id,U.retire.includes(b.id)?'Undo':'Retire','outline'):'')).join('')}
    <p>Remaining birds age one season and refill Pep. The co-op lends birds if fewer than two remain.</p>
    ${live?btn('fairPass','Close season without egg','outline wide'):''}</section>`,
    `<section class="panel pad"><h3>Family tree</h3><p>Open a name to trace a bird’s parents and inherited traits. Founders have no recorded parents.</p>
    ${roster.length>1?select('treeBird','Inspect chicken',roster.map(b=>[b.id,b.name]),U.treeBird&&roster.some(b=>b.id===U.treeBird)?U.treeBird:roster[0].id):''}
    ${C.story?.pedigree?(roster.length?C.story.pedigree(U.treeBird&&roster.some(b=>b.id===U.treeBird)?U.treeBird:roster[0].id):''):roster.map(b=>'<div class="row item">'+birdPic(b)+branch(b)+'</div>').join('')}
    ${btn('station:0',icon('egg')+'Plan a pairing','green wide')}</section>`
  ]);
}
function liveSummary(report){
  return U.olympicEvents.map(({key})=>{
    const row=report[key];
    if(!row?.live)return '';
    const {skill,xp,coins,prestige}=C.medals.payout(key,row.place);
    return '<p class="notice">'+icon('medal')+' '+C.medals.event(key).title+' · '+(row.names||[row.name]).map(esc).join(' &amp; ')+
      ' · '+C.medals.labels[row.place-1]+' · '+row.score+' pts · '+coin(coins)+' · +'+prestige+' prestige · +'+xp+' '+C.skills[skill]+' XP</p>';
  }).join('');
}
function club(){
  const s=U.s,o=me(),r=s.seasonReport,recap=s.phase==='recap';
  const medalCount=U.olympicEvents.flatMap(e=>C[e.key].records(s).medals).reduce((a,b)=>a+b,0);
  const hall=Object.values(s.birds).filter(b=>b.status==='retired'&&(b.playerOwned||b.breeder===0));
  return U.place('Season '+s.season+' · '+C.division(o.div),recap?'Season recap':'Clubhouse',recap?btn('season','Start season '+(s.season+1)+icon('arrow-right'),'gold primary'):backToDay(),[
  (r?`<div class="panel pad"><h2>${r.title?'Tier champions!':r.div>r.to?'Promoted to '+C.division(r.to):'Season '+r.season+' · #'+r.rank+' in '+C.division(r.div)}</h2><p>${r.wins}–${7-r.wins} · Next stop ${C.division(r.to)} · County dues ${r.dues} · ${r.retired.length} retired · ${r.loans.length} loans</p>${r.harvest?'<div class="notice">Harvest Cup · '+r.harvest.rounds+' wins · '+r.harvest.work+' shifts · '+coin(r.harvest.earnings)+' earned'+(r.harvest.paid?' · Contract filled':'')+(r.harvest.stamp?' · Stamp earned':'')+(r.harvest.relay==='won'?' · Relay Shield won':'')+(r.harvest.heritage?' · Heritage returns S'+(r.season+3):'')+(r.star?' · Market Star −20 coins, +5 prestige':'')+(r.harvest.invested?' · '+coin(r.harvest.invested)+' invested':'')+'</div>':''}
    ${liveSummary(r)}
    ${r.worms&&!r.worms.live?'<p class="notice">'+icon('medal')+' Worm Wars · '+esc(r.worms.name)+' finished #'+esc(r.worms.place)+' with '+esc(r.worms.score)+' points</p>':''}
    ${r.flight&&!r.flight.live?'<p class="notice">'+icon('medal')+' Flight School · '+esc(r.flight.name)+' finished #'+esc(r.flight.place)+' with '+(r.flight.score/10).toFixed(1)+' m</p>':''}
    ${r.obstacles&&!r.obstacles.live?'<p class="notice">'+icon('medal')+' Obstacle Course · '+esc(r.obstacles.name)+' finished #'+esc(r.obstacles.place)+' in '+C.obstacles.seconds(r.obstacles.score)+'</p>':''}
    ${r.relayRace&&!r.relayRace.live?'<p class="notice">'+icon('medal')+' Relay Race · '+r.relayRace.names.map(esc).join(' &amp; ')+' finished #'+esc(r.relayRace.place)+' in '+C.relayRace.seconds(r.relayRace.score)+'</p>':''}
    ${r.tug&&!r.tug.live?'<p class="notice">'+icon('medal')+' Tug of War · '+r.tug.names.map(esc).join(' &amp; ')+' finished #'+esc(r.tug.place)+' · Net marks '+esc(r.tug.score)+'</p>':''}
    ${r.ribbon?'<p class="notice">'+icon('ribbon')+' Fair ribbon · #'+r.rank+' pair</p>':''}
    ${r.chick&&s.birds[r.chick]?U.hatchCard(s.birds[r.chick]):''}
    <details><summary>Tier champions</summary>${r.champions.map((id,i)=>'<div class="row item">'+C.tiers[i]+farmLink(id)+'</div>').join('')}</details></div>${C.story?.almanac?C.story.almanac(s):''}`:'')+
  `<section class="panel pad"><div class="row compact">${crest(0)}<h3>Trophy cabinet</h3></div>
    <div class="trophyShelf">${[['match','First win',o.career],['league','Tier title',o.titles],['nest','Raised Here',o.raised],['golden','Golden Egg',o.golden]]
      .map(([item,name,earned])=>`<div class="${earned?'earned':'locked'}">${C.itemIcon(item)}<span>${name}</span>
      <small>${earned?icon('check',13)+' Earned':icon('lock-keyhole',13)+' Locked'}</small></div>`).join('')}</div>
    <p class="notice">${o.golden?'Golden Egg won! Your homebred champion conquered Crown.':'Win the Crown final with a chicken you bred to earn the Golden Egg.'}</p>
    ${btn('journey',icon('trophy')+'Road to the Golden Egg','green wide item')}
    ${[['Prestige',o.prestige],['Relay Shields',o.shields||0],['Tier titles',o.titles],['Career wins',o.career+' / '+o.played],['Raised Here',o.raised],['Farm value',coin(worth(o))]].map(([k,v])=>'<div class="row item">'+k+'<b>'+v+'</b></div>').join('')}
    ${btn('circuit',icon('flag')+'Legends Circuit · '+C.circuit.feathers(s.circuit)+'/42','gold wide item')}
    ${btn('desk:0','Season goals & contracts','green wide item')}${btn('desk:4','Harvest Cup · '+(o.cups||0)+' trophies','gold wide item')}
    ${btn('olympics',icon('medal')+' Chicken Olympics · '+medalCount+(medalCount===1?' medal':' medals'),'gold wide item')}
    ${btn('book:1','Chicken types · '+Object.keys(s.discoveries||{}).length+'/'+(C.breeds.length-1),'green wide item')}${U.cabinet()}${titlesAt(0)}${milestones()}
    ${o.golden?btn('credits','View honors','gold'):''}${recap&&C.ceremony?.podium?btn('podium','View podium','outline wide item'):''}<div class="row compact foot">${btn('wallet','Ledger','outline')}${btn('rename:0','Edit farm','outline')}${btn('settings','Saves','outline')}</div>${C.plannerUI?.records?C.plannerUI.records(s):''}</section>`,
    `<section class="panel pad"><h3>Hall of Fame</h3>${btn('desk:5','Heritage pairing','outline wide')}<div class="hallList">${hall.map(b=>listRow(b,b.wins+' wins')).join('')||'<p>This porch awaits your first retiree.</p>'}</div>
    <h3>Follow your alumni</h3>${Object.values(s.birds).filter(b=>b.owner>0&&b.status==='active'&&(b.breeder===0||b.transfers.some(t=>t.from===0))).map(b=>listRow(b,farmLink(b.owner))).join('')||'<p>Sell a chicken to follow its next chapter here.</p>'}
    </section>`,
    `<section class="panel pad"><div class="row"><h3>Pinned replays</h3>${btn('daily',icon('medal')+'Daily Cup','outline')}</div>
    <div class="row compact foot">${C.social?.sparDialog?btn('spar',icon('flag')+'Exhibition Spar','outline'):''}${C.social?.replayDialog?btn('replayCode',icon('circle-play')+'Watch replay code','outline'):''}${C.chronicle?.download?btn('exportChronicle',icon('download')+'Export Dynasty Book','outline'):''}${C.social?.challengeUrl?btn('copyChallenge',icon('scroll-text')+'Copy challenge link','outline'):''}</div>
    ${s.replays.map(m=>gameRow(m)+(C.social?.exportReplay?'<div class="row compact">'+btn('copyReplayCode:'+m.id,icon('scroll-text',14)+'Copy replay code','link')+'</div>':'')).join('')||'<p>Pin up to 20 matches from a scorecard.</p>'}
    <details><summary>Season archive</summary>${s.archive.map(v=>'<p>Season '+v.season+' · '+C.division(v.div)+' · #'+v.rank+' · '+v.wins+' wins '+(v.title?'· Champion':'')+'</p>').join('')}</details></section>`
  ]);
}
Object.assign(U,{owner,profile,train,league,leaguePages,schedule,market,nest,club,options,select,decoNames,credits,holdText});
})();
