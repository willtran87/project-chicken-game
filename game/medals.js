// Career minigames use the coach's entry draw and the same seasonal slot.
// Only input changes cross the transaction boundary. Settle them on a fresh
// simulation against the saved field before issuing a medal or paying the farm.
(()=>{
'use strict';
const C=globalThis.CTL,D=C.carnival;
const enter={worms:'wormEnter',flight:'flightEnter',obstacles:'obstacleEnter',relayRace:'relayRaceEnter',tug:'tugEnter'};
const event=key=>D.events.find(x=>x.key===key);
const members=team=>team.runners||[team];
const count=key=>key==='tug'?2:1;
const labels=['Gold','Silver','Bronze','4th place'];
const check=(ok,message)=>{if(!ok)throw Error(message||'Invalid Olympic minigame record.')};
const payout=(key,place)=>({skill:event(key).primary,xp:5-place,coins:[24,14,8,0][place-1],prestige:C[key].awards[place-1]});
function result(s,key){
  const e=s.board?.[key],heats=e?.live?.heats;
  if(heats?.length!==count(key))return null;
  const names=members(e.field[0]).map(b=>s.birds[b.id].name);
  return {live:true,place:heats.at(-1).place,score:heats.at(-1).scores[0],...(names.length===2?{names}:{name:names[0]})};
}
function seed(s,key,round){
  return C.int({seed:s.seed,season:s.season,day:s.board[key].day},2147483647,'medal-v1',key,round);
}
// The far semifinal uses the same rope and grip rules as the home bracket.
function match(s,key,round,auto,far=false){
  const e=s.board[key],rope=key==='tug',semi=e.live.heats[0];
  const against=round?semi.next:1;
  const sides=far?[2,3]:[0,against];
  const teams=rope?sides.flatMap(i=>members(e.field[i])):e.field;
  const g=D.create(auto.length,5,1,seed(s,key,far?2:round),key);
  g.official=true;g.roundIndex=round;
  g.title=rope?round?semi.won?'Gold match':'Bronze match':'Semifinal':'Medal event';
  g.players.forEach((p,i)=>{
    const [a,b]=members(teams[i]);
    p.bird=s.birds[a.id];p.name=p.bird.name;
    p.auto=auto[i]??true;
    if(rope)p.team=Number(i>=2);
    // Use entry-day ratings, including any ground and fatigue modifiers.
    p.skills=a.skills||[a.dash,5,a.flair];
    if(b){
      p.partner=s.birds[b.id];
      p.name+=' & '+p.partner.name;
      p.skills=a.skills.map((v,k)=>(v+b.skills[k])/2);
    }
  });
  return g;
}
function game(s,key,auto){
  const e=s.board?.[key];
  check(e?.live&&!result(s,key)&&s.phase==='yard','This medal event is not open.');
  return match(s,key,e.live.heats.length,auto);
}
// Level on points, whoever has more grip left takes it.
function won(g){
  const a=D.teamScore(g,0),b=D.teamScore(g,1);
  if(a!==b)return a>b;
  const grip=side=>g.players.filter(p=>p.team===side).reduce((n,p)=>n+p.grip,0);
  return grip(0)>=grip(1);
}
function settle(s,key,round,tape){
  const {auto,moves}=tape||{};
  check(Array.isArray(auto)&&(auto.length===1||key==='tug'&&auto.length===2)&&auto.every(x=>typeof x==='boolean'));
  check(Array.isArray(moves)&&moves.length<=4096);
  const g=match(s,key,round,auto);
  D.start(g);
  for(const n of moves){
    const t=Math.floor(n/8),i=n>>2&1,action=n&3;
    check(Number.isInteger(n)&&t>=g.tick&&t<D.limit&&i<auto.length);
    D.advance(g,t-g.tick);
    if(action<2)D.input(g,i,!!action);
    else D.control(g,i,action===3);
  }
  D.advance(g,D.limit-g.tick);
  const rows=g.history[0].rows;
  const heat={auto:[...auto],moves:[...moves],scores:rows.map(r=>r.score),place:rows[0].rank,detail:rows[0].detail};
  if(key==='tug'){
    heat.won=won(g);
    heat.detail=rows[0].score+' – '+rows[2].score;
    if(!round){
      const parallel=match(s,key,0,[true],true);
      D.start(parallel);D.advance(parallel,D.limit);
      heat.next=won(parallel)===heat.won?2:3;
      heat.place=0;
    }else heat.place=(s.board[key].live.heats[0].won?1:3)+Number(!heat.won);
  }
  return heat;
}
function action(s,cmd){
  const {key}=cmd;
  check(event(key)&&s.phase==='yard'&&s.season===cmd.season,'This Olympic entry is closed.');
  if(cmd.type==='medalEnter'){
    check(!s.board?.[key],'Only one entry per event each season.');
    const ids=cmd.ids;
    check(Array.isArray(ids)&&ids.length===(['relayRace','tug'].includes(key)?2:1));
    C[key].action(s,{type:enter[key],bird:ids[0],pair:[...ids]});
    s.board[key].live={heats:[]};
    return;
  }
  const e=s.board?.[key],round=cmd.round;
  check(e?.live&&e.live.heats.length===round&&round<count(key),'That heat has already closed.');
  const heat=settle(s,key,round,cmd.tape);
  e.live.heats.push(heat);
  if(!heat.place)return;
  const {coins,skill,xp,prestige}=payout(key,heat.place);
  const o=s.owners[0];
  C.money(s,o,coins,event(key).title+' · '+labels[heat.place-1]);
  // Yard income is already on the ledger when the league fixture starts.
  s.openCoins=o.coins;
  o.prestige+=prestige;
  e.live.earned=members(e.field[0]).map(({id})=>{
    const b=s.birds[id],pod=b.podium??={xp:[0,0,0],medals:[0,0,0]};
    if(heat.place<4)pod.medals[heat.place-1]++;
    const before=pod.xp[skill];
    pod.xp[skill]+=xp;
    return {id,before,after:pod.xp[skill]};
  });
}
function validate(s){
  for(const {key} of D.events){
    const e=s.board?.[key];
    if(e?.live===undefined)continue;
    check(e.live&&(e.orders||e.calls||e.attempts)?.length===0);
    const {heats,earned}=e.live;
    check(Array.isArray(heats)&&heats.length<=count(key));
    for(const [i,h] of heats.entries()){
      const replay=settle(s,key,i,h);
      check(h.place===replay.place&&h.detail===replay.detail&&h.won===replay.won&&h.next===replay.next&&
        Array.isArray(h.scores)&&h.scores.length===4&&replay.scores.every((n,j)=>n===h.scores[j]));
    }
    const end=result(s,key);
    if(!end){check(earned===undefined);continue}
    const {skill,xp}=payout(key,end.place),birds=members(e.field[0]);
    check(Array.isArray(earned)&&earned.length===birds.length&&earned.every((x,i)=>
      x&&x.id===birds[i].id&&Number.isInteger(x.before)&&x.before>=0&&x.after===x.before+xp&&
      s.birds[x.id].podium?.xp[skill]>=x.after));
  }
}
C.medals={action,game,won,result,validate,event,members,payout,labels};
})();
