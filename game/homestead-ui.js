// Farm desk, open from the flock strip or any relevant county counter.
(() => {
'use strict';
const C=CTL,U=C.ui,{btn,esc,icon,coin,skillIcon,birdPic,me,sex,nicePct}=U;
// Four tabs. Contracts, family lines and the Cup sit one press inside them.
const tabs=[['Today',0,6],['Flock',1,3],['Hatchery',2],['Season',4,5]];
const type=b=>C.breeds[b.breed||0][0], panel=(title,info)=>'<h3>'+title+'</h3><p>'+info+'</p>';
const title=b=>esc(b.name)+' · '+type(b);
const serial=b=>'<small>'+sex(b)+' · Age '+b.age+' · '+b.pep+' Pep</small>';
const row=(body,action='',active=false)=>'<div class="bookRow '+(active?'inUse':'')+'"><div>'+body+'</div>'+action+'</div>';
function work(){
  const s=U.s,r=C.board(s),locked=s.phase!=='yard',p=locked?s.lineups?.[0]:U.plan;
  const order=C.contracts[r.contract];
  return '<div class="row"><h3>Day '+s.day+' · Reserve shift</h3>'+btn('book:3','Projects '+icon('chevron-right',14),'link')+'</div>'+
    (U.isOpen('grounds')?btn('olympics',icon('medal',20)+' Chicken Olympics · '+U.olympicEvents.length+' events','gold wide item'):'')+
    '<p>'+(locked?'Change shifts before the next lock.':'One free reserve works and rests each race. Training takes priority.')+'</p>'+
    '<div class="shiftGrid">'+C.jobs.map((name,i)=>{
      const t=C.shift(s,p?.bird,p?.drill?.bird||p?.drill,i),selected=r.job===i;
      const tip=!i?'No shift':!t?'No free bird':esc(s.birds[t.worker].name)+' · '+(t.coins?'+'+t.coins+' coins':'+'+t.care+' Pep to racer');
      const glyph=['moon','wheat','egg','heart-handshake'][i];
      return btn('job:'+i,'<b>'+icon(glyph,18)+' '+name+(selected?' ✓':'')+'</b><small>'+tip+'</small>',selected?'green current':'outline',locked||selected);
    }).join('')+'</div>'+
    (order?row('<b>'+order[0]+' · '+coin(order[3])+'</b><small>'+orderProgress(r,order)+'</small>',r.paid?'Paid':btn('desk:6','Details','outline'),r.paid):
    btn('desk:6',icon('scroll-text',18)+' Choose a contract · up to '+coin(20),'gold wide'))+
    '<div class="goalBlock"><h3>Season goals · '+(r.stamp?'Stamp earned':'1 breeding stamp')+'</h3>'+
    C.goals(s).map(([name,v,n])=>'<div class="goalLine">'+icon(v>=n?'check':'flag',15)+'<span>'+name+'</span><b>'+Math.min(v,n)+' / '+n+'</b></div>').join('')+'</div>'+
    (s.season>=3?btn('desk:5',r.relayWon?'Relay Shield won':r.relayDay?'Relay Shield · Check progress':'Season investments '+icon('arrow-right',15),'outline wide'):'');
}
function orderProgress(r,[,k,n]){
  return k<=3?r.progress+'/'+n+' shifts · '+r.heats+'/3 '+C.skills[k%3]+' heats':r.progress+'/'+n+' '+C.skills[k-4]+' heats';
}
function orders(){
  // From day 7 there are too few races left for any of them.
  const s=U.s,r=C.board(s),signed=r.contract!==-1,late=s.day>6;
  return panel(signed?'Your contract':late?'Too late for a contract':'Choose one contract',signed?'Payment is automatic when complete.':late?'Two race days are too few to finish one. Sign the next at the start of the season.':'Only new shifts and league heats count. Finish by fair night.')+
    '<div class="orderGrid">'+C.contracts.map(([name,k,n,pay],i)=>signed&&i!==r.contract?'':row('<b>'+name+' · '+coin(pay)+'</b><small>'+(k<=3?C.jobs[k]+' × '+n+' · 3 '+C.skills[k%3]+' heat wins':n+' '+C.skills[k-4]+' heat wins')+'</small>',
      signed?orderProgress(r,C.contracts[i]):btn('signOrder:'+i,'Sign','gold',s.phase!=='yard'||late),r.paid)).join('')+'</div>'+btn('desk:0','Back to shifts','outline wide');
}
function investments(){
  const s=U.s,o=me(),r=C.board(s),cash=C.spendable(o),{vet,relay,legacy}=C.prices;
  const locked=s.phase!=='yard'||s.season<3;
  const entry=r.relayDay,done=r.relayWon,score=C.relay(s);
  const relayTip=done?'Won · +8 prestige and 1 breeding stamp':entry?
    'Winners '+Math.min(3,score.entrants.length)+'/3 · '+C.skills.map((k,i)=>(score.marks.includes(i)?'✓ ':'○ ')+k).join(' · '):
    'Enter by day 2. Win league races with three birds and win a heat in all three skills for 8 prestige and a stamp.';
  const roster=o.roster.map(id=>s.birds[id]),ready=roster.filter(b=>b.pep<=2);
  const clinic=C.installed(o,5),lab=C.installed(o,7),elders=Object.values(s.birds).filter(b=>C.hallParent(s,b)).reverse();
  const select=(id,options)=>'<select id="'+id+'">'+options+'</select>';
  return '<div class="row"><h3>Season investments</h3><b>'+coin(cash)+' free</b></div>'+
    (s.season<3?'<p class="notice">Opens in season 3. Keep two days of feed.</p>':'')+btn('desk:4','Harvest Cup'+icon('chevron-right',16),'outline wide')+
    '<div class="service '+(done?'inUse':'')+'"><div class="row"><h3>'+icon('award',19)+' Relay Shield · '+(o.shields||0)+'</h3>'+
    (entry?'<b>'+(done?'Won':s.phase==='recap'?'Closed':'Entered')+'</b>':btn('relay',s.day>2?'Closed':'Enter '+coin(relay),'gold',locked||s.day>2||cash<relay))+'</div><small>'+relayTip+'</small></div>'+
    '<div class="service"><h3>'+icon('heart-handshake',19)+' Sports clinic</h3><small>'+(!clinic?'Build the veterinary clinic first.':r.vet?esc(s.birds[r.vet]?.name||'A racer')+' recovered 2 Pep this season.':'Restore 2 Pep to one racer at 0–2 Pep. Once per season.')+'</small>'+
    (clinic&&!r.vet?'<div class="servicePick">'+select('patient',ready.map(b=>'<option value="'+b.id+'">'+esc(b.name)+' · '+b.pep+' → '+(b.pep+2)+' Pep</option>').join('')||'<option>No tired racers</option>')+btn('vet','Treat '+coin(vet),'gold',locked||cash<vet||!ready.length)+'</div>':'')+'</div>'+
    '<div class="service"><h3>'+icon('egg',18)+' Heritage egg</h3><small>'+(!lab?'Build the breeding lab first.':s.season<C.heritageOpens(s)?'Returns in season '+C.heritageOpens(s)+'. Try Egg mates at auction for an active partner.':!elders.length?'Retire a bird with 2 wins or a rosette. The lab rests two fairs after a Heritage hatch.':'One pairing per retiree with 2 wins or a rosette. +'+legacy+' on hatch, then two fairs off.')+'</small>'+
    (elders.length?'<div class="servicePick">'+select('elder','<option value="0">Active parents only</option>'+elders.map(b=>'<option '+(r.legacy===b.id?'selected ':'')+'value="'+b.id+'">'+title(b)+' · '+sex(b)+' · '+U.band(b)+'</option>').join(''))+btn('legacy','Plan egg','green',s.phase==='recap')+'</div>':'')+'</div>'+
    '<div class="twinActions">'+btn('book:3','Projects','outline')+(U.isOpen('nest')?btn('visit:nest:0','Visit the Nest','green'):'')+'</div>';
}
function pasture(pick){
  const s=U.s,o=me(),p=o.pasture||[],open=['yard','sell','fair'].includes(s.phase);
  const hall=Object.values(s.birds).filter(b=>b.status==='retired'&&(b.playerOwned||b.breeder===0)).reverse();
  const birds=[...p.map(id=>s.birds[id]),...hall],x=birds.find(b=>b.id===pick)||birds[0];
  const room=o.roster.length<o.slots||o.roster.some(id=>s.birds[id].loan);
  const options=o.roster.map(id=>s.birds[id]).filter(b=>!b.loan);
  return panel('Pasture · '+p.length+' / 15','Keep two racers. Groups of three cost 1 coin daily. Moving out banks the streak. Return to race or breed.')+
    (x?'<div class="pastureView"><canvas data-preview="'+x.id+'" width="392" height="224"></canvas><div><h3>'+title(x)+'</h3>'+serial(x)+'<small>'+U.many(x.wins,'win')+' · Best run '+x.best+'</small>'+
      (x.status==='pasture'?btn('move:'+x.id,'Return to flock','green item',!open||!room):'<b>Retired</b>')+'</div></div>':'')+
    (p.length?'<b>At pasture</b><div class="bookFlock">'+p.map(id=>btn('desk:1:'+id,birdPic(s.birds[id])+esc(s.birds[id].name),x.id===id?'gold':'outline')).join('')+'</div>':'')+
    '<h3>Active flock · '+o.roster.length+' / '+o.slots+'</h3>'+
    (open?'':'<small>Move birds before lineup lock, before bidding or at the fair.</small>')+
    options.map(b=>row('<b>'+title(b)+'</b>'+serial(b),
      '<div class="moveChoices">'+(x?.status==='pasture'?btn('move:'+x.id+':'+b.id,'Swap','outline',!open):'')+
      btn('move:'+b.id,'Pasture','green',!open||o.roster.length<=2||p.length>=15)+'</div>')).join('')+
    (x?.status==='pasture'?'<small>Swap exchanges the selected pasture bird with a racer.</small>':'')+
    btn('desk:3',icon('egg',18)+'Breeding and family lines','outline wide')+
    (hall.length?'<h3>Retired · '+hall.length+'</h3><div class="bookFlock alumni">'+hall.map(b=>btn('desk:1:'+b.id,esc(b.name),x.id===b.id?'gold':'outline')).join('')+'</div>':'');
}
function shop(){
  const s=U.s,o=me(),ironman=s.mode==='ironman',cash=C.shopRoom(s),sold=C.board(s).bought===s.day,open=!ironman&&['yard','sell'].includes(s.phase);
  const note=ironman?'Fixed-price Hatchery is closed in Ironman mode. Grow strictly via auctions and breeding.':sold?'You recruited today. New stock tomorrow.':!open?'Recruit before lineup lock or before bids open.':cash<0?'No free perch. Move a bird to pasture first.':coin(cash)+' available after feed · '+o.roster.length+'/'+o.slots+' perches';
  return panel('Hatchery · Day '+s.day,'One recruit per day. Replaces a loan first. Specials rotate daily.')+
    '<div class="notice">'+note+'</div><div class="recruitGrid">'+
    [0,1,2,3].map(i=>{
      const {b,price}=C.shopBird(s,i);
      return '<div class="hatchCard">'+birdPic(b)+'<div><b>'+title(b)+'</b>'+serial(b)+'<small>'+
        b.base.map((v,k)=>skillIcon(k,15)+' '+v).join(' · ')+'</small></div>'+btn('recruit:'+i,coin(price),'gold',ironman||sold||!open||cash<price)+'</div>';
    }).join('')+'</div><div class="twinActions">'+btn('desk:1','Pasture','green')+btn('visit:market:0','Auction','outline')+'</div>';
}
function lineage(pick){
  const s=U.s,o=me(),r=C.board(s),ids=[...o.roster,...(o.pasture||[])],b=s.birds[pick]||s.birds[ids[0]];
  const node=x=>btn('desk:3:'+x.id,birdPic(x)+esc(x.name)+'<small>'+type(x)+'</small>',x===b?'gold':'outline');
  const parents=x=>(x.parents||[]).map(id=>s.birds[id]).filter(Boolean);
  const family=(head,birds)=>birds.length?'<h3>'+head+'</h3><div class="bookFlock">'+birds.map(node).join('')+'</div>':'';
  const active=s.phase!=='recap',lab=C.installed(o,7);
  return panel('Breeding plan · '+U.many(o.stamps||0,'stamp'),'Stamps carry over and are spent only at hatch.')+
    '<div class="deskChoices">'+['','H','R'].map((v,i)=>btn('genes:'+v+':'+r.focus,['Random sex','Hen · 1 stamp','Rooster · 1 stamp'][i],v===r.sex?'green':'outline',!active||!!v&&!o.stamps)).join('')+'</div>'+
    (lab?'<p>Lab focus keeps only legal offspring with the highest possible value in that skill. Total base points stay at 15.</p><div class="deskChoices">'+['Random',...C.skills].map((name,i)=>btn('genes:'+r.sex+':'+(i-1),name,r.focus===i-1?'green':'outline',!active)).join('')+'</div>':'<p>Hatch a special bird to unlock the breeding lab.</p>')+
    '<div class="twinActions">'+(U.isOpen('nest')?btn('visit:nest:0','Nest & odds','green'):'')+btn('desk:5','Heritage egg','outline')+'</div>'+
    '<h3>Legendary crosses</h3>'+[[14,1,12],[15,5,10]].map(([n,a,c])=>{
      const have=k=>ids.some(id=>s.birds[id].breed===k);
      return row('<b>'+C.breeds[n][0]+'</b><small>'+[a,c].map(k=>(have(k)?'✓ ':'○ ')+C.breeds[k][0]).join(' · ')+'</small><small>'+C.breeds[n][2]+'</small>',btn('book:1','Recipes','outline'),!!s.discoveries?.[n]);
    }).join('')+
    (b?'<details '+(pick?'open':'')+'><summary>Family tree · '+esc(b.name)+'</summary>'+family('Your flock & pasture',ids.map(id=>s.birds[id]).filter(Boolean))+
    '<h3>'+title(b)+'</h3>'+serial(b)+
    (parents(b).length?family('Parents',parents(b))+family('Grandparents',parents(b).flatMap(parents)):'<p>Founder · no recorded parents.</p>')+
    family('Offspring',Object.values(s.birds).filter(v=>v?.parents?.includes(b.id)))+'</details>':'<p class="notice">No chickens on your farm yet.</p>');
}
// The draw grows upward: eight farms along the bottom and the trophy on top.
function cupTree(s,rounds){
  const o=me(),fields=[[0,...C.shuffle({...s,day:1},s.divisions[o.div].filter(Boolean),'cup')],...rounds.map(m=>m.field||[])],n=rounds.length;
  const rows=[0,1,2].map(r=>Array.from({length:8>>r},(_,i)=>fields[r]?.[i]??null)),won=rounds[2]?rounds[2].winner||0:null,out=rounds.at(-1)?.winner;
  const node=(id,r,i)=>{
    const through=r<2?rows[r+1][i>>1]===id&&id!=null:won===id&&id!=null;
    return '<span class="cupNode'+(id===0?' mine':'')+(through?' through':id!=null&&n>r?' out':'')+'" style="grid-column:span '+(1<<r)+'">'+(id==null?'<i class="cupBlank">?</i>':U.crest(id))+'</span>';
  };
  const say=out?'You went out in the '+C.stages[n-1]+'.':n===3?'You won the cup.':'You are in the '+C.stages[n]+' against '+s.owners[rows[n][1]].farm+'.';
  return '<div class="cupTree" role="img" aria-label="Harvest Cup draw. '+esc(say)+'"><span class="cupTop'+(won!=null?' won':'')+'">'+(won!=null?U.crest(won):icon('trophy',30))+'</span>'+[2,1,0].map(r=>rows[r].map((id,i)=>node(id,r,i)).join('')).join('')+'</div>';
}
function cup(pick){
  const s=U.s,o=me(),r=C.board(s),last=r.rounds.at(-1),bird=o.roster.includes(pick)?pick:o.roster.includes(U.plan.bird)?U.plan.bird:o.roster[0];
  const card=bird!=null?C.cupCard(s,bird):null,locked=s.phase!=='yard'||last?.day===s.day;
  const top=panel('Harvest Cup · '+U.many(o.cups||0,'trophy','trophies'),'Win three rounds. One race a day, before you pick today’s racer. Costs 1 Pep.');
  const draw=(o.roster.length||last?cupTree(s,r.rounds):'')+
    (last?'<details '+(!card?'open':'')+'><summary>Round history · '+r.rounds.length+'</summary>'+r.rounds.map(m=>row(C.stages[m.stage]+' · '+U.oname(m.b)+'<small>'+m.score+'–'+(3-m.score)+' · Day '+m.day+'</small>',btn('cupResult:'+m.stage,'Review','outline'),!m.winner)).join('')+'</details>':'');
  const more=btn('desk:5','Season investments '+icon('arrow-right',16),'outline wide item');
  if(!card)return top+draw+'<h3>'+(last?(last.winner?'Eliminated · Try again next season':'Harvest Cup champions!'):'No active chickens available.')+'</h3>'+more;
  const {x,y,course,n,field}=card;
  return top+'<div class="cupSplit"><div class="cupDraw">'+draw+'</div><div><h3>'+C.stages[n]+' · '+coin([6,10,20][n]+5*Number(C.installed(o,8)))+' for a win</h3>'+
    '<p>'+esc(x.name)+' vs '+esc(y.name)+' of '+U.oname(y.owner)+' · '+C.courses[course].name+'</p>'+U.heats(course)+
    '<div class="bookFlock">'+o.roster.map(k=>btn('desk:4:'+k,birdPic(s.birds[k])+esc(s.birds[k].name)+' · '+s.birds[k].pep+' Pep',k===bird?'gold':'outline')).join('')+'</div>'+
    '<b>'+(locked?s.day===8?'The Cup is over for this season.':'Next round available tomorrow.':x.pep?'Choose a tactic to race · Win chance':'Choose a rested chicken')+'</b>'+
    '<div class="cupPicks">'+C.tactics(x).map(t=>{
      const [lo,hi]=C.forecast(x,y,course,t);
      return btn('cupRound:'+bird+':'+t,(t<0?'Coast':'Whistle heat '+(t+1))+' · '+nicePct(lo)+(hi===lo?'':' – '+nicePct(hi)),'wide item '+(t<0?'green':'outline'),locked||!x.pep);
    }).join('')+'</div></div></div><details class="cupMore"><summary>View draw</summary>'+cupTree(s,r.rounds)+field.map((id,i)=>i%2?'':row(U.oname(id)+' vs '+U.oname(field[i+1]))).join('')+'</details>'+more;
}
function cupResult(track=false,index){
  const m=C.board(U.s).rounds[index]||C.board(U.s).rounds.at(-1);
  if(!m)return track?'':undefined;
  const head=C.stages[m.stage]+' · '+m.score+'–'+(3-m.score);
  const body='<div class="farmBook"><h3>'+(m.winner?U.oname(m.winner)+' advances':(m.stage===2?'Cup champions':'Through to the next round')+' · +'+coin(m.prize))+'</h3>'+
    '<p>'+C.courses[m.course].name+' · Day '+m.day+' · '+esc(m.names[0])+' spent 1 Pep.</p>'+
    m.heats.map((v,i)=>row(skillIcon(C.courses[m.course].heats[i])+' '+esc(m.names[Number(!!v)])+' wins','<small>'+m.p[i]+'% · Roll '+m.rolls[i]+'</small>',!v)).join('')+
    '<div class="row foot">'+btn('desk:4','Cup draw','outline')+btn(track?'tab:yard':'close',track?'Back to farm':'Done','green')+'</div></div>';
  if(track)return '<section class="panel pad exhibition"><h2>'+head+'</h2>'+body+'</section>';
  U.dialog(head,body);
}
function desk(i=0,id){
  const pages=[work,pasture,shop,lineage,cup,investments,orders];
  const idx=Number.isInteger(i)&&pages[i]?i:0;
  U.dialog('Farm desk · Season '+U.s.season,'<div class="farmBook deskPage deskPage'+idx+'"><div class="bookNav deskNav">'+tabs.map(([label,...pages])=>btn('desk:'+pages[0],label,pages.includes(idx)?'current':'')).join('')+'</div>'+
    pages[idx](id)+'</div>');
  const canvas=document.querySelector('#popup [data-preview]');
  if(!canvas)return;
  const bird=U.s.birds[+canvas.dataset.preview];
  if(!bird)return;
  let then=-100;
  function paint(now){
    if(!canvas.isConnected||!canvas.closest('dialog[open]'))return;
    if(now-then>40){C.yardFX.preview(canvas,bird,U.prefs.calm ? .3 : now/6400%1);then=now}
    if(!U.prefs.calm)requestAnimationFrame(paint);
  }
  paint(performance.now());
}
function signals(){
  const s=U.s;
  if(s.phase!=='lineup'||!s.lineups?.[0])return;
  const m=C.liveRace(s),h=m.heats.length,x=s.birds[s.lineups[0].bird],y=s.birds[s.lineups[C.opponent(m)].bird];
  if(!x||!y)return;
  const ready=U.callState(m).rivalWhistle==='available';
  U.dialog('Coach · Heat '+(h+1),'<div class="farmBook">'+panel(esc(x.name)+' · '+x.pep+' Pep','Choose a call to finish. Usual cost '+C.pepCost(x,h)+' Pep · 4 on a miss.')+
    C.signals.map(([name,tip],i)=>{
      const legal=C.canSignal(x,h,i)&&(i!==4||ready);
      const range=([lo,hi])=>lo===hi?lo+'%':lo+'–'+hi+'%';
      const label=range(U.gateRange(m,h,i));
      const detail=i!==4?tip:!ready?'No opposing whistle left.':
        '+9 vs whistle · '+range(U.gateRange(m,h,i,true))+' win<br>+3 vs coast · '+C.chances(x,y,m.course,h,-1,i)[h]+'% win';
      return row('<b>'+name+'</b><small>'+detail+'</small>',btn('signal:'+i,legal?label:i===4?'Spent':i===3?'Too late':i===5&&!x.breed?'Special only':'4 Pep','gold',!legal));
    }).join('')+'</div>');
}
Object.assign(U,{desk,cupResult,signals});
})();
