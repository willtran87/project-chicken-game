// What brings a player back: places that open as they start to matter, one
// thing nearly earned after every race, a rival, a story and a favorite spot
// for each bird, and a warning while there is still time to save an egg.
// Everything here is read from the career. Nothing is rolled or changed.
(()=>{
'use strict';
const C=globalThis.CTL=globalThis.CTL||{};
const low=words=>words[0].toLowerCase()+words.slice(1);
const count=(n,one,many=one+'s')=>(['No','One','Two','Three','Four','Five','Six','Seven'][n]||n)+' '+(n===1?one:many);
const mine=s=>s.owners[0];
const name=(s,id)=>s.birds[id]?.name||'';
const farm=(s,id)=>s.owners[id]?.farm||'';
const played=s=>{
  const list=s.matches.filter(m=>m.a===0||m.b===0);
  if(s.runback&&!list.some(m=>m.id&&m.id===s.runback.id))list.push(s.runback);
  return list.sort((a,b)=>a.season-b.season||a.day-b.day);
};

// --- One new place a day ---
// Only a farm started with `welcome` opens its places one at a time, and only
// in its first season. Every older career has them all.
const places={market:[2,'The market'],club:[3,'The Farm desk'],grounds:[4,'The Olympic Grounds'],nest:[5,'The Nest']};
const isOpen=(s,key)=>!s?.welcome||s.season>1||!places[key]||s.day>=places[key][0];
const opensToday=s=>s?.welcome&&s.season===1&&Object.keys(places).find(key=>places[key][0]===s.day)||null;

// --- The season's pennants ---
// One entry for each race so far: the skill of the heat that settled it, or
// -1 for a loss. The rope in the yard flies one pennant for each win.
function raceLine(s){
  const line=[];
  for(const m of s.matches){
    if(m.season!==s.season||m.a&&m.b)continue;
    const heats=C.courses[m.course].heats,own=m.heats.map((w,i)=>w===0?i:-1).filter(i=>i>=0);
    line[m.day-1]=m.winner===0?heats[own[1]]:-1;
  }
  return Array.from(line,v=>v??-1);
}

// --- The rival ---
// The bird that has given this flock the most trouble in the last two seasons.
function rivalBird(s){
  const seen=new Map();
  for(const m of played(s)){
    if(m.season<s.season-1)continue;
    const home=m.a===0,id=home?m.y:m.x,b=s.birds[id];
    if(!b||b.status!=='active'||!b.owner||!mine(s).roster)continue;
    const row=seen.get(id)||{id,farm:b.owner,won:0,lost:0,close:0,last:null,first:null};
    const beat=m.winner!==0;
    row[beat?'lost':'won']++;
    if(m.heats.filter(w=>w===0).length%3)row.close++;
    const meeting={season:m.season,day:m.day,course:m.course,bird:home?m.x:m.y,beat,score:m.heats.filter(w=>w!==0).length};
    row.last=meeting;
    if(beat)row.first??=meeting;
    seen.set(id,row);
  }
  const rows=[...seen.values()].filter(r=>r.lost);
  rows.sort((a,b)=>b.lost*3+b.won*2+b.close-(a.lost*3+a.won*2+a.close)||
    b.last.season-a.last.season||b.last.day-a.last.day||a.id-b.id);
  return rows[0]||null;
}
// They come to the fence on the morning you race them, and the day after a win.
function visitor(s){
  const r=rivalBird(s);
  if(!r||s.phase!=='yard'||!s.fixtures)return null;
  const today=C.opponent(C.matchOf(s.fixtures))===r.farm;
  const fresh=r.last.beat&&r.last.season===s.season&&r.last.day===s.day-1;
  return today||fresh?{...r,today}:null;
}
const canRematch=(s,id)=>s.runback?.season!==s.season&&!!s.series?.[id]?.last;

// --- Somewhere of their own ---
// Each bird has one spot in the yard. Chicks usually take after a parent.
const spots=[
  {text:'Naps by the hay bales',x:214,y:160,act:'nap'},
  {text:'Takes dust baths in the path',x:262,y:246,act:'dig'},
  {text:'Watches the windmill turn',x:318,y:176,act:'watch'},
  {text:'Crows at the barn door',x:176,y:182,act:'crow'},
  {text:'Digs by the sunflowers',x:380,y:203,act:'dig'},
  {text:'Keeps watch at the front fence',x:206,y:226,act:'watch'},
  {text:'Dances for the crowd',x:300,y:220,act:'crow'},
  {text:'Suns on the bridge path',x:346,y:206,act:'nap'}
];
function spot(s,b,depth=0){
  const parents=(b.parents||[]).filter(id=>s.birds[id]);
  if(parents.length&&b.id%3&&depth<6){
    const from=s.birds[parents[b.id%parents.length]];
    return {...spot(s,from,depth+1),from};
  }
  return {...spots[(b.id*5+(b.quirk||0)*3+2)%spots.length],from:null};
}

// Up to four retired birds stand in copper on the farm's roofs. The one on the
// farm's sign comes first, then the most decorated.
const roofs=['barn','windmill','barn','silo'];
function hall(s){
  const sign=s.owners[0].sign,rank=b=>(b.id===sign?1e6:0)+(b.titles||0)*1000+(b.wins||0)*10+(b.rosettes?.length||0);
  return Object.values(s.birds).filter(b=>b.status==='retired'&&(b.playerOwned||b.breeder===0)).sort((a,b)=>rank(b)-rank(a)||a.id-b.id).slice(0,roofs.length);
}
// --- A story in a few short lines ---
function tale(s,b){
  const lines=[],own=b.owner===0,gone=b.status==='retired',r=rivalBird(s),games=played(s);
  const origin=()=>{
    if(b.loan)return own?'On loan from the co-op.':'Was on loan from the co-op.';
    if(b.status==='lot')return 'For sale from the Hatchery.';
    if(b.status==='rehomed')return 'Left for the co-op.';
    if(b.parents?.length){
      const names=b.parents.map(id=>name(s,id)).filter(Boolean);
      return names.length===2?'Chick of '+names.join(' and ')+'.':'Hatched at '+farm(s,b.breeder)+'.';
    }
    const bought=(b.transfers||[]).filter(t=>t.to===0).at(-1);
    if(own&&bought&&bought.from<0)return 'Came from the Hatchery for '+bought.price+' coins.';
    if(own&&bought)return 'Bought from '+farm(s,bought.from)+' for '+bought.price+' coins.';
    if(own)return b.id<129?'Here since the very first day.':'Came from the Hatchery.';
    if(gone)return b.playerOwned?'Raced for your farm.':'Retired from racing.';
    return 'Races for '+farm(s,b.owner)+'.';
  };
  lines.push(origin());
  const wins=games.filter(m=>m.winner===0&&(m.a===0?m.x:m.y)===b.id),first=wins.find(m=>m.season===s.season)||wins[0];
  if(mine(s).goldenBird===b.id)lines.push('Won the Golden Egg.');
  else if(b.titles)lines.push('Champion of '+low(count(b.titles,'cup'))+'.');
  else if(b.rosettes?.length)lines.push('Wears '+(b.rosettes.length>1?low(count(b.rosettes.length,'All-Rounder rosette')):'an All-Rounder rosette')+'.');
  else if(b.best>=3)lines.push('Once won '+count(b.best,'race').toLowerCase()+' in a row.');
  else if(own&&first)lines.push('Beat '+(name(s,first.a===0?first.y:first.x)||farm(s,C.opponent(first)))+' '+Math.max(first.score,3-first.score)+'–'+Math.min(first.score,3-first.score)+' on day '+first.day+'.');
  else if(b.starts&&(b.wins||!gone))lines.push(b.wins?count(b.wins,'win')+' from '+count(b.starts,'race').toLowerCase()+'.':'Still chasing a first win.');
  else if(!gone)lines.push('Has yet to race.');
  const perch=gone?hall(s).findIndex(x=>x.id===b.id):-1;
  if(perch>=0)lines.push('Stands in copper on the '+roofs[perch]+' roof.');
  if(r&&r.id===b.id){
    const at=r.first;
    lines.push('Your rival. Beat '+(name(s,at.bird)||'your bird')+' '+at.score+'–'+(3-at.score)+' on day '+at.day+(at.season===s.season?'':' of season '+at.season)+'.');
    lines.push(r.won?'You have won '+r.won+' and lost '+r.lost+'.':'You have not beaten '+b.name+' yet.');
  }else if(own){
    if(r&&r.first.bird===b.id&&!r.won)lines.push('Owes '+name(s,r.id)+' a race.');
    else if(r&&games.some(m=>m.winner===0&&(m.a===0?m.y:m.x)===r.id&&(m.a===0?m.x:m.y)===b.id))lines.push('Has beaten your rival, '+name(s,r.id)+'.');
    const at=spot(s,b);
    lines.push(at.text+(at.from?', just like '+at.from.name:'')+'.');
  }
  return lines;
}

// --- The egg on Fair night ---
// Null when a pair can hatch tonight. Otherwise what is in the way, with the
// one press that fixes it when there is one.
// The farm as it would stand after one move, leaving the save alone.
function moved(s,id,swap){
  const o={...mine(s)},birds={...s.birds},out=o.roster.includes(id),gone=out?id:swap;
  o.roster=o.roster.filter(k=>k!==gone);o.pasture=(o.pasture||[]).filter(k=>k!==id);
  if(gone!=null){
    o.coins+=C.pots[birds[gone].run]||0;o.pasture.push(gone);
    birds[gone]={...birds[gone],status:'pasture'};
  }
  if(!out){
    o.roster.push(id);birds[id]={...birds[id],status:'active'};
    const loan=o.roster.find(k=>birds[k].loan);
    if(loan!=null&&!swap&&(o.roster.filter(k=>!birds[k].loan).length>=3||o.roster.length>o.slots))o.roster=o.roster.filter(k=>k!==loan);
  }
  return {...s,birds,owners:[o,...s.owners.slice(1)]};
}
// Coins still missing for this pair, with two days of feed kept back.
const missing=(s,pair,ret)=>{
  const o=mine(s),n=Math.max(2,C.afterHatch(s,o,new Set(ret)));
  return C.eggPrice(s,o,...pair)+2*C.bill(n,o)-o.coins;
};
function eggCheck(s,retire=[]){
  const o=mine(s),birds=o.roster.map(id=>s.birds[id]).filter(Boolean);
  const ret=Array.isArray(retire)?retire:[];
  const elder=s.birds[s.board?.legacy],pool=(elder?[elder]:[]).concat(birds);
  // Rest the least valuable bird that is not needed as a parent.
  const spareFor=pair=>birds.filter(b=>!pair.includes(b.id)&&!b.loan&&b.age<5&&!ret.includes(b.id)).sort((a,b)=>C.value(a)-C.value(b))[0];
  let best=null;
  for(const h of pool)for(const r of pool){
    if(h.sex!=='H'||r.sex!=='R')continue;
    const why=C.pairError(s,o,h.id,r.id,ret);
    if(!why)return null;
    const kind=/perch/.test(why)?'full':/coins/.test(why)?'coins':null;
    if(!kind)continue;
    const pair=[h.id,r.id],spare=kind==='full'?spareFor(pair):null,cost=spare?C.value(spare):1e9;
    if(!best||kind==='full'&&(best.kind==='coins'||cost<best.cost))best={kind,pair,spare,cost};
  }
  const canMove=['yard','sell','fair'].includes(s.phase);
  // Nothing more can be earned once the fair has begun.
  const poor=(pair,n)=>({kind:'coins',pair,fix:null,
    text:s.phase==='fair'?'You are '+n+(n===1?' coin':' coins')+' short of an egg.':'Save '+n+' more '+(n===1?'coin':'coins')+' for an egg.'});
  if(best?.kind==='full'){
    const {spare}=best,room=spare&&birds.length>2&&(o.pasture||[]).length<15;
    const need=missing(room?moved(s,spare.id):s,best.pair,ret);
    if(room&&need>0)return poor(best.pair,need);
    return {kind:'full',pair:best.pair,text:'No free perch for an egg.',
      fix:room?{type:'move',bird:spare.id,label:'Rest '+spare.name+' in the pasture',ready:canMove}:null};
  }
  if(best?.kind==='coins'){
    const need=poor(best.pair,missing(s,best.pair,ret)),spare=s.phase==='fair'&&birds.length>2&&(o.pasture||[]).length<15&&spareFor(best.pair);
    // A bird at pasture needs no feed, and that can be all that was missing.
    if(spare&&missing(moved(s,spare.id),best.pair,ret)<=0)return {...need,text:need.text+' A bird at pasture needs no feed.',
      fix:{type:'move',bird:spare.id,label:'Rest '+spare.name+' in the pasture',ready:canMove}};
    return need;
  }
  // Nobody on the roster can pair. A bird resting in the pasture might.
  for(const id of o.pasture||[]){
    const b=s.birds[id];
    if(!b||b.loan||b.age>4)continue;
    const mate=birds.find(x=>!x.loan&&x.age<5&&x.sex!==b.sex&&!related(x,b));
    if(!mate)continue;
    const out=birds.filter(x=>x!==mate&&!x.loan).sort((x,y)=>C.value(x)-C.value(y))[0];
    const free=birds.length<o.slots||birds.some(x=>x.loan);
    if(!free&&!out)continue;
    // A full coop needs a second press to make room for the chick.
    let then=moved(s,id,free?undefined:out.id);
    const pair=mate.sex==='H'?[mate.id,id]:[id,mate.id],rest=/perch/.test(C.pairError(then,mine(then),...pair,ret))&&
      mine(then).roster.map(k=>s.birds[k]).filter(x=>!pair.includes(x.id)&&!x.loan&&x.age<5).sort((x,y)=>C.value(x)-C.value(y))[0];
    if(rest)then=moved(then,rest.id);
    const need=missing(then,pair,ret);
    if(need>0)return poor(pair,need);
    return {kind:'pair',pair,text:'You have no pair for an egg.',
      fix:{type:'move',bird:id,...(free?{}:{swap:out.id}),label:'Bring '+b.name+' in from the pasture',ready:canMove}};
  }
  return {kind:'pair',pair:null,text:'You have no pair for an egg.',fix:null};
}
function related(a,b){
  const x=a.parents||[],y=b.parents||[];
  return x.includes(b.id)||y.includes(a.id)||x.some(id=>y.includes(id));
}
const eggWarning=s=>s.day>=5&&!['recap'].includes(s.phase)?eggCheck(s):null;

// --- Always something close ---
// One line after every race. The first that applies is the nearest.
function nearly(s,m){
  const o=mine(s),id=m.a===0?m.x:m.y,b=s.birds[id],won=m.winner===0,left=8-s.day;
  const line=C.seasonMarks(s).get(id),days=line?.days||[0,0,0],earned=days.filter(Boolean).length;
  const out=(key,text,have,need)=>({key,text,have,need});
  const warn=s.day===7&&eggWarning(s);
  if(warn)return out('egg',warn.kind==='coins'?warn.text:warn.kind==='full'?'Free a perch before Fair night.':'Find an egg mate before Fair night.',s.day,8);
  if(won&&s.season===1&&s.matches.filter(x=>(x.a===0||x.b===0)&&x.winner===0).length===1)
    return out('first','Your first pennant flies over the yard.',1,8);
  if(earned===2&&left>0){
    const k=[0,1,2].find(i=>!days[i]);
    return out('rosette','One '+C.skills[k]+' win from the All-Rounder rosette.',2,3);
  }
  if(b&&b.run>=1&&b.run<5&&left>0&&!b.loan){
    const next=b.run+1;
    if(b.run>=2||C.pots[next])return out('streak','One more win makes the streak worth '+C.pots[next]+' coins.',b.run,next);
  }
  const near=o.roster.map(i=>s.birds[i]).flatMap(x=>(x?.podium?.xp||[]).map((xp,k)=>({x,k,xp})))
    .filter(t=>t.xp>=2&&t.xp<6).sort((x,y)=>y.xp-x.xp)[0];
  if(near)return out('skill',near.x.name+' is '+(6-near.xp)+' Olympic XP from +1 '+C.skills[near.k]+'.',near.xp,6);
  if(!won&&left>0){
    const foe=C.opponent(m);
    if(canRematch(s,foe))return out('rematch','A rematch with '+farm(s,foe)+' is open.',0,1);
  }
  if(o.div>=2&&s.day<7){
    const order=C.standings(s,o.div),rank=order.indexOf(0)+1,second=s.owners[order[1]];
    if(rank<=2)return out('promotion','Stay in the top two to move up.',3-rank,2);
    if(second.wins-o.wins===1)return out('promotion','One win behind a place that moves up.',o.wins,second.wins);
  }
  if(o.slots<5){
    const cost=[105,155][o.slots-3],spare=C.spendable(o);
    if(cost>spare&&cost-spare<=45&&[2,5].includes(s.day))return out('perch',(cost-spare)+' coins from a new perch.',spare,cost);
  }
  if(left>0)return out('hatch',left===1?'Fair night is tomorrow. An egg can hatch.':count(left,'day')+' until an egg can hatch.',s.day,8);
  return out('fair',eggCheck(s)?'Fair night is next.':'An egg hatches at Fair night.',8,8);
}

// --- Bird of the season ---
// When no egg hatches, the season still ends with somebody on the top step.
function birdOfSeason(s,season=s.season){
  const seen=new Map();
  for(const m of played(s)){
    if(m.season!==season)continue;
    const id=m.a===0?m.x:m.y,row=seen.get(id)||{id,wins:0,starts:0,heats:0};
    row.starts++;row.wins+=Number(m.winner===0);row.heats+=m.heats.filter(w=>w===0).length;
    seen.set(id,row);
  }
  const list=[...seen.values()].filter(r=>s.birds[r.id]).sort((a,b)=>b.wins-a.wins||b.heats-a.heats||a.starts-b.starts||a.id-b.id);
  return list.length?{...list[0],second:list[1]?.id??null,rival:rivalBird(s)?.id??null}:null;
}

C.pull={places,isOpen,opensToday,raceLine,rivalBird,visitor,canRematch,spots,spot,hall,tale,eggCheck,eggWarning,nearly,birdOfSeason};
})();
