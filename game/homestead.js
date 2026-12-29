// Optional decisions live on the same eight-day calendar as league fixtures.
(() => {
'use strict';
const C=globalThis.CTL;
const requireRule=(ok,message)=>{if(!ok)throw Error(message)};
const signals=[
  ['Whistle','+6 now. Usual Pep cost.'],
  ['Sprint','+8 now, −2 next heat. Costs 4 Pep.'],
  ['Pace','+3 now. Costs only 2 Pep, even on a miss.'],
  ['Focus','+4 now and +2 next heat. Usual Pep cost.'],
  ['Counter','+9 against their whistle, +3 otherwise.'],
  ['Signature','+7 and trigger your special bonus now. Does not stack. Costs 4 Pep.']
];
function canSignal(x,h,n){
  return C.tactics(x).includes(h)&&Number.isInteger(n)&&!!signals[n]&&(!n||
    h>=0&&(n!==3||h<2)&&(n!==1&&n!==5||x.pep===4)&&(n!==5||!!x.breed));
}
// Scorecards can use the original signature state even years after a race.
function callPoints(n,h,call,counter,active,rules=C.RULES){
  if(call<0)return 0;
  const r=C.callRules[rules];
  if(h===call+1)return n===1?r.tired:n===3?r.carry:0;
  if(h!==call)return 0;
  if(n===5)return r.signature+Number(!active);
  return [r.whistle,r.sprint,r.pace,r.focus,r.counter[Number(call!==counter)]][n];
}
function boost(n,h,call,counter,x,k,ground,y,rules){
  const active=n===5&&h===call&&call>=0&&C.signatureActive(x,k,ground,x.pep,h,call,counter,y);
  return callPoints(n,h,call,counter,active,rules);
}
function signalCost(b,call,success,n=0,temper){
  return n===1||n===5?4:n===2?2:C.pepCost(b,call,success,temper);
}
const jobs=['Rest','Forage','Gather eggs','Care'];
const contracts=[
  ['Mill delivery',1,3,12],['Breakfast order',2,3,12],['Track nurse',3,3,15],
  ['Dash sponsor',4,5,20],['Forage sponsor',5,5,20],['Flair sponsor',6,5,20]
];
function board(s){
  return s.board||{job:0,contract:-1,progress:0,heats:0,paid:false,bought:0,rounds:[],work:0,earnings:0,drills:0,starters:[],wins:0,stamp:false,sex:'',focus:-1};
}
// Optional investments. A relay uses settled league heats, never exhibition wins.
const prices=Object.freeze({relay:55,vet:30,legacy:70,star:20});
const heritageOpens=s=>s.owners[0].heritageSeason?s.owners[0].heritageSeason+3:3;
const hallParent=(s,b)=>!!(s.season>=heritageOpens(s)&&C.installed(s.owners[0],7)&&b?.status==='retired'&&!b.loan&&!b.legacyChick&&(b.wins>=2||b.rosettes?.length)&&
  (b.playerOwned||b.breeder===0)&&b.base&&b.drill);
function legacy(s,o,b){
  return o.id===0&&s.board?.legacy===b?.id&&hallParent(s,b);
}
function parentOnFarm(s,o,b){
  return b&&!b.loan&&(o.roster.includes(b.id)&&b.owner===o.id&&b.status==='active'&&b.age>=1&&b.age<=4||legacy(s,o,b));
}
// A qualifying transfer must still be the bird's latest one. Direct recruits never qualify.
function marketEntry(s,b){
  const t=b?.transfers?.at(-1);
  return b?.owner===0&&b.status==='active'&&b.age<=4&&t?.auction&&!t.starChick&&s.season<=t.season+1?t:null;
}
function starParent(s,o,hen,roo){
  if(o.id||!hen||!roo||!o.roster.includes(hen)||!o.roster.includes(roo))return null;
  // Use the earlier expiring award first. A second eligible bird keeps its own award.
  const a=marketEntry(s,s.birds[hen]),b=marketEntry(s,s.birds[roo]);
  if(a?.won&&(!b?.won||a.season<=b.season))return hen;
  return b?.won?roo:null;
}
function eggPrice(s,o,hen,roo){
  const cost=C.eggCost(o);
  if(o.id)return cost;
  if(s.board?.legacy&&[hen,roo].includes(s.board.legacy))return cost+prices.legacy;
  return cost-(starParent(s,o,hen,roo)?prices.star:0);
}
function relay(s){
  const r=board(s),won=new Set(),marks=new Set();
  if(r.relayDay&&Array.isArray(s.matches))for(const m of s.matches){
    if(!m||typeof m!=='object'||m.season!==s.season||m.day<r.relayDay||m.a&&m.b||!Array.isArray(m.heats)||!C.courses[m.course])continue;
    if(m.winner===0)won.add(m.a===0?m.x:m.y);
    m.heats.forEach((id,k)=>{if(id===0)marks.add(C.courses[m.course].heats[k])});
  }
  return {entrants:[...won],marks:[...marks],complete:won.size>=3&&marks.size===3};
}
function invest(s,c){
  const o=s.owners[0],r=board(s),b=s.birds[c.bird];
  requireRule(s.season>=3,'Season investments begin in season three.');
  if(c.type==='legacy'){
    requireRule(!c.bird||s.season>=heritageOpens(s),'Heritage returns in season '+heritageOpens(s)+'.');
    requireRule(s.phase!=='recap'&&Number.isInteger(c.bird)&&(c.bird===0||hallParent(s,b)),'The lab needs an unused Hall bird with two wins or a rosette.');
    if(c.bird!==r.legacy)delete s.eggPlan;
    r.legacy=c.bird;
  }else{
    const cost=prices[c.type];
    requireRule(s.phase==='yard'&&C.spendable(o)>=cost,'Invest before lineup lock and keep two days of feed.');
    if(c.type==='relay'){
      requireRule(!r.relayDay&&s.day<=2,'Enter the Relay Shield once, before locking day two.');
      r.relayDay=s.day;
      C.money(s,o,-cost,'Relay Shield · entry');
    }else{
      requireRule(c.type==='vet'&&C.installed(o,5)&&!r.vet&&o.roster.includes(c.bird)&&b.pep<=2,'One clinic visit per season for an active chicken at 0–2 Pep.');
      b.pep+=2;r.vet=b.id;
      C.money(s,o,-cost,'Sports clinic · '+b.name);
    }
    s.openCoins=o.coins;
  }
  s.board=r;
}
function goals(s){
  const r=board(s);
  return [['Start two different chickens',r.starters.length,2],['Train a reserve',r.drills,1],['Win league fixtures',r.wins,4]];
}
C.projects.push(
 ['Greenhouse',55,'Complete a farm shift.','Foraging and gathering earn 2 extra coins.',(s,o)=>!!o.shifts],
 ['Feed mill',95,'Complete a league season.','Daily feed costs 2 fewer coins.',(s,o)=>o.played>=8],
 ['Veterinary clinic',80,'Complete a contract.','Care restores 2 Pep instead of 1.',(s,o)=>!!o.orders],
 ['Training arena',90,'Build the practice run and win six fixtures.','Drills cost 12 coins.',(s,o)=>C.installed(o,0)&&o.career>=6],
 ['Breeding lab',110,'Hatch a special chicken.','Favor the strongest possible inherited roll in one skill.',s=>Object.keys(s.discoveries||{}).length>0],
 ['Trophy pavilion',85,'Win a Harvest Cup round.','Each Cup win earns 5 extra coins and 1 extra prestige.',(s,o)=>!!o.cupWins]
);
function shift(s,bird,drill,job=board(s).job){
  if(!job)return null;
  const o=s.owners[0],pool=[...o.roster,...(o.pasture||[])].filter(id=>id!==bird&&id!==drill).map(id=>s.birds[id]);
  const score=b=>job===1?C.total(b,1):job===2?C.total(b,2)+Number(b.sex==='H'):0;
  const worker=pool.sort((a,b)=>score(b)-score(a)||a.id-b.id)[0];
  if(!worker)return null;
  const coins=job===3?0:Math.min(7,Math.max(3,score(worker)-(job===2?1:0)))+2*Number(C.installed(o,3));
  return {worker:worker.id,job,coins,care:job===3?1+Number(C.installed(o,5)):0};
}
function finishDay(s,m){
  const o=s.owners[0],r=s.board=board(s),{bird,drill}=s.lineups[0],b=s.birds[bird];
  const w=shift(s,bird,drill),contract=contracts[r.contract];
  if(!r.starters.includes(bird))r.starters.push(bird);
  if(drill)r.drills++;
  if(!m.winner)r.wins++;
  for(const id of o.pasture||[]){const p=s.birds[id];p.pep=Math.min(4,p.pep+C.resting(p))}
  const notes=[];
  const transfer=marketEntry(s,b);
  if(transfer&&!transfer.won&&m.winner===0){
    transfer.won=s.season;
    notes.push('Market Star · Use an active partner '+(Math.min(transfer.season+1,s.season+4-b.age)>s.season?'by season '+(s.season+1):'by this fair')+' for −'+prices.star+' coins and +5 prestige');
  }
  if(w){
    o.shifts=(o.shifts||0)+1;
    r.work++;r.earnings+=w.coins;
    const care=Math.min(4-b.pep,w.care);
    b.pep+=care;
    m.after[Number(!!m.a)]=b.pep;
    if(w.coins)C.money(s,o,w.coins,jobs[w.job]+' · '+s.birds[w.worker].name);
    notes.push(jobs[w.job]+' +'+(w.coins?w.coins+' coins':care+' Pep'));
  }else if(r.job)notes.push('No free reserve for '+jobs[r.job]);
  if(contract&&!r.paid){
    const [name,k,target,pay]=contract;
    const skill=k<=3?k%3:k-4;
    const heatWins=m.heats.filter((id,i)=>!id&&C.courses[m.course].heats[i]===skill).length;
    if(k<=3)r.heats=Math.min(3,r.heats+heatWins);
    r.progress=Math.min(target,r.progress+(k<=3?Number(w?.job===k):heatWins));
    if(r.progress===target&&(k>3||r.heats===3)){
      r.paid=true;o.orders=(o.orders||0)+1;
      C.money(s,o,pay,name);r.earnings+=pay;
      notes.push(name+' +'+pay+' coins');
    }
  }
  if(!r.stamp&&goals(s).every(([,done,need])=>done>=need)){
    r.stamp=true;o.stamps=(o.stamps||0)+1;
    notes.push('Season goals complete · +1 breeding stamp');
  }
  if(r.relayDay&&!r.relayWon&&relay(s).complete){
    r.relayWon=true;o.shields=(o.shields||0)+1;o.prestige+=8;o.stamps=(o.stamps||0)+1;
    notes.push('Relay Shield · +8 prestige · +1 stamp');
  }
  if(notes.length)m.rewards=notes;
}
function breedOptions(s,a,b){
  const k=board(s).focus,all=C.offspringOptions(a,b);
  if(k<0)return all;
  const best=Math.max(...all.map(t=>t.base[k])),top=all.filter(t=>t.base[k]===best);
  const sum=top.reduce((v,t)=>v+t.chance,0);
  return top.map(t=>({...t,chance:t.chance/sum}));
}
function applyGenes(s,a,b,chick){
  const o=s.owners[0],r=board(s);
  if(r.focus>=0){
    const opts=breedOptions(s,a,b);
    let draw=C.int(s,1000000,'lab',chick.id)/1000000;
    chick.base=(opts.find(t=>(draw-=t.chance)<0)||opts.at(-1)).base;
  }
  if(r.sex)o.stamps--;
}
function endBoard(s,report){
  const o=s.owners[0],r=board(s);
  report.harvest={relay:r.relayDay?r.relayWon?'won':'entered':'',invested:(r.relayDay?prices.relay:0)+(r.vet?prices.vet:0)+
    (report.chick&&s.birds[report.chick].parents.includes(r.legacy)?prices.legacy:0),rounds:r.rounds.filter(m=>!m.winner).length,earnings:r.earnings,work:r.work,paid:r.paid,stamp:r.stamp};
  if(r.legacy&&report.chick&&s.birds[report.chick].parents.includes(r.legacy)){
    s.birds[r.legacy].legacyChick=report.chick;
    o.heritageSeason=s.season;report.harvest.heritage=true;
  }
  delete r.legacy;
  if(o.pasture)o.pasture=o.pasture.filter(id=>{
    const b=s.birds[id];
    if(b.age<5){b.age++;b.pep=4;return true}
    b.status='retired';b.owner=-1;report.retired.push(id);return false;
  });
  r.sex='';
}
function shopBird(s,i){
  const mock={seed:s.seed,season:s.season,day:s.day,owners:s.owners,birds:{},nextBand:s.nextBand};
  const b=C.spawn(mock,-1,i%2?'lotRooster':'lotHen','counter'+i);
  delete b.breed;delete b.plume;b.age=1;
  if(i>=2){
    // A predictable rotation guarantees both sexes of each starter lineage.
    b.breed=1+((s.season-1)*8+s.day-1)%3;
    b.plume=C.int(s,4,'hatchery-color',i);
  }
  return {b,price:i<2?115:155};
}
function shopRoom(s){
  const o=s.owners[0],size=o.roster.length+1-Number(o.roster.some(id=>s.birds[id].loan));
  return size<=o.slots?C.spendable(o,size):-1;
}
function recruit(s,i){
  requireRule(s.mode!=='ironman','Fixed-price hatchery is closed in Ironman mode.');
  const o=s.owners[0],r=board(s);
  requireRule(['yard','sell'].includes(s.phase)&&[0,1,2,3].includes(i)&&r.bought!==s.day,'One hatchery purchase per day.');
  const {b,price}=shopBird(s,i);
  requireRule(shopRoom(s)>=price,'Make room and keep two days of feed in reserve.');
  s.nextBand++;s.birds[b.id]=b;
  Object.assign(b,{owner:0,status:'active',playerOwned:true,bought:s.season});
  b.transfers.push({from:-1,to:0,price,season:s.season,day:s.day});
  o.roster.push(b.id);C.returnLoan(s,o);
  C.money(s,o,-price,'Hatchery · '+b.name);
  r.bought=s.day;s.board=r;
}
function move(s,id,swap){
  const o=s.owners[0],p=o.pasture||[],b=s.birds[id],out=o.roster.includes(id);
  requireRule(['yard','sell','fair'].includes(s.phase)&&b&&!b.loan&&(out||p.includes(id)),'Move permanent birds before lock or at the fair.');
  requireRule(!swap||!out&&o.roster.includes(swap)&&!s.birds[swap].loan,'Select a permanent racer to swap.');
  if(out||swap){
    requireRule(swap||o.roster.length>2&&p.length<15,'Keep two racers and up to 15 pasture birds.');
    const k=swap||id,x=s.birds[k];
    C.bank(s,o,x);x.playerOwned=true;x.status='pasture';
    o.roster.splice(o.roster.indexOf(k),1);p.push(k);
  }
  if(!out){
    requireRule(o.roster.length<o.slots||o.roster.some(k=>s.birds[k].loan),'Make room or choose a swap.');
    p.splice(p.indexOf(id),1);b.status='active';o.roster.push(id);
    const permanent=o.roster.filter(k=>!s.birds[k].loan).length;
    if(!swap&&(permanent>=3||o.roster.length>o.slots))C.returnLoan(s,o);
  }
  o.pasture=p;
}
const stages=['Quarterfinal','Semifinal','Final'];
function cupCard(s,bird){
  const o=s.owners[0],rounds=board(s).rounds,n=rounds.length;
  if(n===3||rounds.at(-1)?.winner||!o.roster.includes(bird))return null;
  const x=s.birds[bird],field=rounds.at(-1)?.field||[0,...C.shuffle({...s,day:1},s.divisions[o.div].filter(Boolean),'cup')];
  const course=n===2?6:(s.season+n*3-1)%6;
  const entrants=field.map(id=>id?s.owners[id].roster.map(k=>s.birds[k]).sort((a,b)=>{
    const strength=t=>C.courses[course].heats.reduce((sum,k,h)=>sum+C.skill(t,k,C.courses[course].ground,h,-1,-1),0);
    return strength(b)-strength(a)||a.id-b.id;
  })[0]:x);
  return {field,entrants,x,y:entrants[1],course,n};
}
function playCup(s,bird,tactic){
  const o=s.owners[0],r=board(s),card=cupCard(s,bird);
  requireRule(s.phase==='yard'&&card&&r.rounds.at(-1)?.day!==s.day,'One Harvest Cup round per day before lineup lock.');
  const {field,entrants,course,n}=card,next=[];
  requireRule(card.x.pep>=1&&C.tactics(card.x).includes(tactic),'Enter a rested bird and choose a legal call.');
  let m;
  for(let i=0;i<field.length;i+=2){
    const a=field[i],b=field[i+1],x=entrants[i],y=entrants[i+1];
    const call=z=>z.pep>=3?C.int(s,3,'cup-call',n,z.id):-1;
    const wa=a?call(x):tactic,wb=call(y),p=C.chances(x,y,course,wa,wb);
    const rolls=p.map((_,k)=>1+C.int(s,100,'cup-heat',n,a,b,k));
    const heats=p.map((pc,k)=>rolls[k]<=pc?a:b),score=heats.filter(v=>v===a).length,winner=score>=2?a:b;
    next.push(winner);
    if(!a)m={tournament:true,rules:C.RULES,stage:n,a,b,x:x.id,y:y.id,...C.raceLook(x,y,course,wa,wb),season:s.season,day:s.day,names:[x.name,y.name],course,p,rolls,heats,score,wa,wb,winner,field:next,prize:0};
  }
  card.x.pep--;
  if(!m.winner){
    const extra=Number(C.installed(o,8));
    m.prize=[6,10,20][n]+5*extra;
    C.money(s,o,m.prize,'Harvest Cup · '+stages[n]);r.earnings+=m.prize;
    o.cupWins=(o.cupWins||0)+1;o.prestige+=1+extra;
    if(n===2)o.cups=(o.cups||0)+1;
  }
  r.rounds.push(m);s.board=r;
}
function tradePrice(s,id){
  const o=s.owners[0],b=s.birds[id];
  return s.phase==='sell'&&board(s).tradeDay!==s.day&&o.roster.length>2&&o.roster.includes(id)&&
    !b.loan&&b.age<5&&b.bought!==s.season?5*Math.floor(C.value(b)*.4/5):0;
}
function homeAction(s,c){
  const o=s.owners[0],r=board(s);
  switch(c.type){
    case 'trade':{
      const price=tradePrice(s,c.bird);
      requireRule(price,'Choose an eligible chicken before bidding. One co-op sale per market.');
      const b=C.rehome(s,o,c.bird);b.playerOwned=true;
      b.transfers.push({from:0,to:-1,price,season:s.season,day:s.day});
      C.money(s,o,price,'Co-op sale · '+b.name);
      (s.milestones??={}).sale??={season:s.season,day:s.day,bird:b.id};
      r.tradeDay=s.day;s.board=r;break;
    }
    case 'move':move(s,c.bird,c.swap);break;
    case 'recruit':recruit(s,c.index);break;
    case 'cup':playCup(s,c.bird,c.tactic);break;
    case 'job':
      requireRule(s.phase==='yard'&&Number.isInteger(c.job)&&jobs[c.job],'Choose a farm shift before lineup lock.');
      r.job=c.job;s.board=r;break;
    case 'contract':
      requireRule(s.phase==='yard'&&Number.isInteger(c.index)&&contracts[c.index]&&r.contract===-1,'Choose one order per season.');
      r.contract=c.index;s.board=r;break;
    case 'genes':
      requireRule(s.phase!=='recap'&&['','H','R'].includes(c.sex)&&(!c.sex||o.stamps>0)&&
        [-1,0,1,2].includes(c.focus)&&(c.focus===-1||C.installed(o,7)),'Earn a breeding stamp or build the lab first.');
      r.sex=c.sex;r.focus=c.focus;s.board=r;break;
    default:throw Error('Unknown farm action.');
  }
  if(s.phase==='yard')s.openCoins=o.coins;
}
function validateHome(s){
  if(s.circuit!==undefined)C.circuit.validate(s.circuit);
  if(s.owners[0].crest===64&&!C.circuit.complete(s))throw Error('Moonwing requires all 42 feathers.');
  const o=s.owners[0],p=o.pasture??[],r=board(s);
  const ok=v=>requireRule(v,'Invalid pasture or season board.');
  const num=(v,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
  ok(Array.isArray(p)&&p.length<=15&&new Set(p).size===p.length&&p.every(id=>num(id)&&s.birds[id]?.status==='pasture'));
  for(const k of ['shifts','orders','stamps','cupWins','cups','shields'])if(o[k]!==undefined)ok(num(o[k]));
  if(o.heritageSeason!==undefined)ok(num(o.heritageSeason,s.season)&&o.heritageSeason>=3&&
    (o.heritageSeason<s.season||s.phase==='recap'));
  if(s.board===undefined)return;
  if(r.relayDay!==undefined)ok(s.season>=3&&[1,2].includes(r.relayDay)&&r.relayDay<=s.day&&!!r.relayWon===relay(s).complete);
  if(r.relayWon!==undefined)ok(r.relayDay&&r.relayWon===true&&o.shields>0);
  if(r.vet!==undefined)ok(s.season>=3&&C.installed(o,5)&&num(r.vet)&&s.birds[r.vet]);
  if(r.legacy!==undefined)ok(num(r.legacy)&&(!r.legacy||hallParent(s,s.birds[r.legacy])));
  if(r.tradeDay!==undefined)ok([2,5,8].includes(r.tradeDay)&&r.tradeDay<=s.day);
  ok(r===s.board&&num(r.job,3)&&Number.isInteger(r.contract)&&r.contract>=-1&&r.contract<contracts.length&&num(r.progress,contracts[r.contract]?.[2]||0));
  ok(['work','drills','wins','bought'].every(k=>num(r[k],s.day))&&num(r.earnings)&&typeof r.stamp==='boolean'&&num(r.heats,3)&&r.paid===(r.progress===contracts[r.contract]?.[2]&&(r.contract>=3||r.heats===3)));
  ok(Array.isArray(r.starters)&&r.starters.length<=s.day&&r.starters.every(id=>num(id)&&s.birds[id]));
  ok(['','H','R'].includes(r.sex)&&(!r.sex||o.stamps>0)&&[-1,0,1,2].includes(r.focus)&&(r.focus===-1||C.installed(o,7)));
  ok(Array.isArray(r.rounds)&&r.rounds.length<=3);
  const nums=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every(i=>num(i,max));
  r.rounds.forEach((m,i)=>{
    ok(m&&m.tournament===true&&m.stage===i&&m.season===s.season&&num(m.day,s.day)&&m.day>(r.rounds[i-1]?.day||0)&&!r.rounds[i-1]?.winner);
    ok(m.a===0&&num(m.b,63)&&m.b>0&&num(m.x)&&num(m.y)&&s.birds[m.x]&&s.birds[m.y]&&num(m.course,6)&&num(m.score,3)&&num(m.prize,25));
    ok(m.rules===undefined||C.callRules[m.rules]);
    ok(nums(m.p,3,C.rulesOf(m).high)&&m.p.every(v=>v>=C.rulesOf(m).low)&&nums(m.rolls,3,100)&&m.rolls.every(v=>v>=1)&&nums(m.heats,3,63)&&nums(m.energy,2,4)&&[m.wa,m.wb].every(w=>[-1,0,1,2].includes(w)));
    ok(m.heats.every((id,h)=>id===(m.rolls[h]<=m.p[h]?0:m.b))&&m.score===m.heats.filter(id=>!id).length);
    ok(nums(m.field,4>>i,63)&&new Set(m.field).size===m.field.length&&m.field[0]===m.winner&&m.winner===(m.score>=2?0:m.b));
    ok(Array.isArray(m.names)&&m.names.length===2&&m.names.every(name=>typeof name==='string'&&name.length>=1&&name.length<=80));
    if(m.plumes)ok(nums(m.plumes,2,3));
    if(m.triggers)ok(nums(m.triggers,2,7));
  });
}
Object.assign(C,{prices,invest,relay,heritageOpens,marketEntry,starParent,hallParent,parentOnFarm,legacy,eggPrice,signals,canSignal,callPoints,boost,signalCost,board,goals,jobs,contracts,shift,finishDay,breedOptions,applyGenes,endBoard,
  shopBird,shopRoom,tradePrice,stages,cupCard,homeAction,validateHome});
})();
