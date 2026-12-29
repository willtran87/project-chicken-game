// A short, replayable story. Only the six postcard stamps survive a new run.
(()=>{
'use strict';
const C=CTL,U=C.ui,H=C.homecoming,{btn,esc,icon,coin,skillIcon}=U;
const key='ctl-mabel-postcards-v1';
let draft,finished,stage,sessionStamps=0;
function saved(){
  try{
    const mask=Number(localStorage.getItem(key));
    if(Number.isInteger(mask)&&mask>=0&&mask<64)sessionStamps|=mask;
  }catch{}
  return sessionStamps;
}
const count=()=>H.stamps.filter((_,i)=>saved()&(1<<i)).length;
const action=(name,body,cl='outline',blocked=false)=>btn(name,body,cl+' wide',blocked);
const exit=()=>action('continue',U.quickGuest?'Title screen':U.phaseText(),'green');
function album(){
  const mask=saved(),pictures=['league','match','golden','yard','news','market'];
  return '<details class="hmAlbum"><summary>'+icon(mask===63?'crown':'feather',18)+' Postcards · '+count()+' / 6</summary>'+
    (mask===63?'<b class="hmBuilt">Complete set · Honorary keeper of Willowbank</b>':'')+
    '<div class="hmStamps">'+H.stamps.map(([name,tip],i)=>{
      const found=mask&(1<<i);
      return '<div class="'+(found?'collected':'sealed')+'"><span>'+(found?C.itemIcon(pictures[i]):icon('lock-keyhole',21))+'</span><b>'+(found?name:'Postcard '+(i+1))+'</b><small>'+tip+'</small></div>';
    }).join('')+'</div></details>';
}
function scene(left,right,title,tag,day){
  const portraits=[left,right].map((b,i)=>'<div>'+C.chicken({...b,scarf:b.owner%8},{resolution:128,flip:!!i})+'<b>'+esc(b.name)+'</b></div>');
  return '<div class="hmScene">'+U.courseView(day===2?2:3,3,day)+portraits[0]+
    '<div class="hmPlaque"><small>'+tag+'</small><h3>'+title+'</h3></div>'+portraits[1]+'</div>';
}
function page(step,html){
  stage=step;
  U.dialog('Mabel’s Return','<section class="hmPage" data-page="'+step+'">'+html+'</section>');
}
function open(){
  draft=H.open();
  const {s,reserves,rival}=draft,b=s.birds[1],nell=s.owners[rival];
  page('auction',scene(b,s.birds[2],'A fourth perch','Day 2 · Willowbank',2)+
    '<p>Winter repairs took 240 coins. Mabel just won twice for you. Her streak is worth <b>18 coins</b>, but your flock has filled the coop.</p>'+
    '<div class="hmLedger"><span>Wallet<b>'+coin(s.owners[0].coins)+'</b></span><span>After feed reserve<b>'+coin(C.spendable(s.owners[0]))+'</b></span><span>Fourth perch<b>'+coin(105)+'</b></span></div>'+
    '<div class="hmNote">'+C.crest(rival)+'<span><b>'+esc(nell.name)+' · '+esc(nell.farm)+'</b><small>Looking for '+C.skills[nell.favorite]+'. We race each other on day five.</small></span></div>'+
    '<h3>Would you sell Mabel?</h3><small>Listing banks her streak and costs 5 coins, even if nobody buys. Buyers bid in secret.</small>'+
    '<div class="hmOffers">'+reserves.slice(1).map((n,i)=>action('hcOffer:'+n,'<span>'+['Bring in bids','Hold firm','Aim high'][i]+'</span><b>'+coin(n)+'</b>','gold')).join('')+'</div>'+
    action('hcOffer:0','Keep Mabel · Carry the streak','green')+album());
}
function receipt(reserve){
  if(stage!=='auction')return;
  H.list(draft,reserve);
  const {s,sale,rival,bank,start}=draft,buyer=s.owners[sale?.winner],o=s.owners[0],bird=s.birds[1];
  const title=buyer?'Sold for '+sale.price+' coins':sale?'No sale':'Staying home';
  const text=buyer?(buyer.id===rival?'Nell ties a blue scarf around Mabel. In three days, she could be racing against you.':
    'Mabel leaves with '+esc(buyer.name)+' of '+esc(buyer.farm)+'. Nell will need another bird for your race.'):
    sale?'Nobody met your reserve. Mabel stays in the yard with a fresh streak.':'The gavel falls on the last lot. Mabel is still yours, with two wins to her name.';
  const net=buyer?sale.price-sale.fee:0;
  page('receipt',scene(bird,s.birds[129],title,sale?sale.bids+' bids · '+reserve+' coins reserve':'Day 2 · Market close',2)+
    '<p>'+text+'</p><div class="hmReceipt">'+[['Starting wallet',start],...(sale?[['Banked streak','+'+bank],['Listing fee','−5']]:[]),...(buyer?[['Sale after '+sale.fee+' coins fee','+'+net]]:[]),['Closing wallet',o.coins]].map(([t,n])=>'<div><span>'+t+'</span><b>'+n+'¢</b></div>').join('')+'</div>'+
    '<small>Next, Barnaby and Pip will each race once without a whistle. The fourth perch goes on sale after the day five fixture.</small>'+
    action('hcTravel','Ride to the Cider Cup '+icon('arrow-right',17),'green'));
}
function select(){
  if(stage!=='receipt')return;
  H.travel(draft);
  const {s,rival}=draft,c=C.courses[C.matchOf(s.fixtures).course],nell=s.owners[rival],mabel=s.birds[1];
  page('pick',scene(mabel,s.birds[2],esc(c.name),'Day 5 · '+c.ground,5)+
    '<p>'+(mabel.owner===rival?'Mabel hears your voice from across the rail. Nell keeps her lineup folded until you pick.':
      'Nell is at the rail with her team. You have one chance to beat Velvet Spur before the market opens.')+'</p>'+
    '<div class="hmCourse">'+c.heats.map(k=>'<span>'+skillIcon(k,18)+' '+C.skills[k]+'</span>').join('')+'</div>'+
    '<h3>Pick your runner</h3><small>Numbers show skill in heat order. You need 3 Pep to whistle.</small>'+
    s.owners[0].roster.map(id=>{
      const b=s.birds[id];
      return action('hcPick:'+id,C.chicken(b,{resolution:80})+'<span>'+esc(b.name)+'<small>'+b.pep+'/4 Pep'+(b.run?' · '+U.many(b.run,'win'):'')+'</small></span>'+
        c.heats.map((k,h)=>'<b>'+C.skill(b,k,c.ground,h,-1,-1)+'</b>').join(''),'outline hmBird');
    }).join('')+'<small>'+esc(nell.farm)+' · Simulated opponent</small>');
}
function calls(id){
  if(stage!=='pick')return;
  H.lock(draft,id);
  const {s,other,pick}=draft,runner=s.birds[pick],rival=s.birds[other],course=C.matchOf(s.fixtures).course,c=C.courses[course];
  page('call',scene(runner,rival,'vs Velvet Spur','Day 5 · '+c.name,5)+
    '<p>'+(other===1?'There she is. Mabel used to run toward your whistle. Today it belongs to '+esc(runner.name)+'.':esc(runner.name)+' lines up against '+esc(rival.name)+'. Win two heats to take the race.')+'</p>'+
    '<div class="hmCourse">'+c.heats.map((k,h)=>'<span>'+skillIcon(k,17)+' '+C.skills[k]+'<b>'+C.skill(runner,k,c.ground,h,-1,-1,rival)+' vs '+C.skill(rival,k,c.ground,h,-1,-1,runner)+'</b></span>').join('')+'</div>'+
    '<h3>Call the race</h3><small>'+(runner.pep>=3?'Whistle for +'+C.callRules[C.RULES].whistle+' in one heat. The percentages show your chance of winning the race.':'Only '+runner.pep+' Pep left. You can coast this time.')+'</small>'+
    C.tactics(runner).map(k=>{
      const [lo,hi]=C.forecast(runner,rival,course,k,s.owners[0].div).map(Math.round);
      return action('hcRun:'+k,'<span>'+(k<0?'Coast':'Heat '+(k+1)+' · '+C.skills[c.heats[k]]+' +'+C.callRules[C.RULES].whistle)+'</span><b>'+lo+(lo===hi?'':'–'+hi)+'%</b>',(k<0?'outline':'gold')+' hmCall');
    }).join(''));
}
const rode=new WeakSet();
function result(m){
  if(!finished)return '';
  const {s,stamp}=finished,o=s.owners[0],won=m.winner===0,score=m.a===0?m.score:3-m.score;
  const [you,them]=m.a===0?m.guestBirds:[m.guestBirds[1],m.guestBirds[0]];
  const captions=['Barnaby noses ahead. Mabel trots over to your rail anyway.','You hear yourself cheering before you remember whose scarf she wears.','Three straight for Mabel. The fourth perch can wait.','Mabel spends the race at your shoulder, watching her teammate.','A postcard arrives from Double or Cluck. Mabel has settled in.','The high reserve kept Mabel home. She starts her next streak in your colors.'];
  const need=105-C.spendable(o);
  if(!rode.has(m)){
    rode.add(m);
    U.ending={from:s,win:[won?you:them],beaten:[won?them:you],medals:false,place:won?1:2,plain:true,title:(won?you:them).name+' wins',
      line:won?them.name+' carries the bale':you.name+' carries the bale',note:captions[stamp],next:['See the postcard']};
  }
  return '<section class="hmPage hmFinish" data-page="finish">'+scene(you,them,esc(H.stamps[stamp][0]),'Postcard '+(stamp+1)+' / 6',5)+
    '<div class="hmLedger"><span>Willowbank<b>'+score+'</b></span><span>'+(won?'Victory':'Defeat')+'<b>'+coin(won?54:30)+'</b></span><span>Velvet Spur<b>'+(3-score)+'</b></span></div>'+
    '<div class="hmWins" aria-label="Heat winners">'+C.courses[m.course].heats.map((k,i)=>'<span class="'+(m.heats[i]===0?'home':'away')+'">'+skillIcon(k,16)+' '+C.skills[k]+'<b>'+esc((m.heats[i]===0?you:them).name)+'</b></span>').join('')+'</div>'+
    '<p>'+captions[stamp]+'</p>'+
    (o.slots===4?'<div class="hmBuilt">'+icon('check',20)+' Fourth perch built · '+coin(o.coins)+' left</div>':
      need>0?'<small>You’re '+need+' coins short of a fourth perch after reserving feed.</small>':action('hcBuild','Build the fourth perch · '+coin(105),'gold'))+
    album()+'<div class="hmActions">'+action('homecoming','Try another choice')+(!U.prefs.calm?action('hcReplay','Replay'):'')+'</div>'+
    action('quick','Quick play')+exit()+'</section>';
}
function handle(act,id){
  if(act==='hcOffer')receipt(id);
  if(act==='hcTravel')select();
  if(act==='hcPick')calls(id);
  if(act==='hcRun'&&stage==='call'){
    const m=H.race(draft,id);stage='finish';finished=draft;
    const mask=saved()|(1<<draft.stamp);sessionStamps=mask;
    try{localStorage.setItem(key,String(mask))}catch{}
    return m;
  }
  if(act==='hcBuild'&&U.watch?.storyRace&&finished?.s.owners[0].slots===3){
    H.build(finished);U.render();
    U.sfx('bell');
  }
}
function summary(){
  const page=document.querySelector('#popup[open] .hmPage')||document.querySelector('#app .hmFinish');
  if(!page)return null;
  const d=page.dataset.page==='finish'?finished:draft;
  if(!d)return null;
  return {stage:page.dataset.page,count:count(),reserve:d.reserve,stamp:d.stamp,pick:d.pick,day:d.s.day,coins:d.s.owners[0].coins,slots:d.s.owners[0].slots};
}
U.homecoming={open,result,action:handle,summary,count};
})();
