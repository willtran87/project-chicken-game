// Olympic pairs relay. Independent of the Relay Shield league investment.
// Store the runners at entry plus four coaching calls. All times are tenths.
(() => {
'use strict';
const C=globalThis.CTL,rounds=4,awards=[5,3,1,0],penalty=18,whistleBonus=24;
const legs=['Opening bend','Back straight','Orchard bend','Home straight'];
const starts=['Easy start','Quick start','Sprint start'];
const passes=['Stop & pass','Match stride','Flying pass'];
const {stats}=C.olympicPairs;
const seconds=t=>(t/10).toFixed(1)+' s';
const check=(ok,msg)=>{if(!ok)throw Error(msg||'Invalid relay scorecard.')};
const rate=(a,b)=>4*a[2]+4*b[0]+a[1]+b[1];
const pairFor=(s,owner)=>C.olympicPairs.pairFor(s,owner,rate);
const draw=(s,pair,practice=0)=>C.olympicPairs.draw(s,pair,practice,'relay-race',rate);
// The incoming bird's Flair and the receiver's Forage keep the baton safe.
// A fast leg makes the next pass harder. The whistle steadies one exchange.
function options(team,n,pressure,whistle=false){
  const runner=team.runners[n%2],incoming=team.runners[1-n%2];
  const skill=n%2?0:2;
  const pace=(n%2?59:64)+2*(5-runner.skills[skill]);
  const handling=n?incoming.skills[2]+runner.skills[1]:runner.skills[0]+runner.skills[2];
  return (n?passes:starts).map((label,k)=>{
    const time=pace+[5,0,-5][k];
    const risk=k?Math.max(0,Math.min(75,[0,12,35][k]+(10-handling)*3+pressure-(whistle?whistleBonus:0))):0;
    return {k,label,time,risk,skill,pressure:[-8,0,14][k]};
  });
}
function replay(s,e){
  check(Array.isArray(e.calls)&&e.calls.length<=rounds);
  const seed={seed:[s.seed,'relay-race',e.practice],season:s.season,day:e.day};
  const roll=(n,i,key,limit)=>C.int(seed,limit,n,i,key);
  const history=[],times=[0,0,0,0],pressure=[0,0,0,0],ready=[true,true,true,true];
  for(const [n,order] of e.calls.entries()){
    check(order&&Number.isInteger(order.k)&&order.k>=0&&order.k<=2&&typeof order.whistle==='boolean');
    check(!order.whistle||(n>0&&ready[0]&&order.k>0),'Save the whistle for one moving handoff.');
    const before=times.slice();
    const splits=e.field.map((team,i)=>{
      const signal=i?ready[i]&&n>0&&(n===3||pressure[i]>0||roll(n,i,'signal',4)===0):order.whistle;
      const choices=options(team,n,pressure[i],signal);
      let k=order.k;
      if(i){
        const chasing=before[i]>Math.min(...before)+4;
        const cost=p=>p.time+p.risk*(chasing ? .12 : .21)+(n<3?p.pressure*.15:0)+roll(n,i,'call'+p.k,6);
        k=choices.slice().sort((a,b)=>cost(a)-cost(b))[0].k;
      }
      const tactic=choices[k],whistle=signal&&k>0;
      const fault=roll(n,i,'grip',100)<tactic.risk;
      const duration=tactic.time+roll(n,i,'stride',5)-2+(fault?penalty:0);
      if(whistle)ready[i]=false;
      times[i]+=duration;
      pressure[i]=fault?0:tactic.pressure;
      return {...tactic,whistle,fault,duration};
    });
    history.push({before,splits,totals:times.slice()});
  }
  const round=e.calls.length,done=round===rounds;
  const places=times.map(t=>1+times.filter(x=>x<t).length);
  return {history,round,done,times,places,pressure,ready};
}
function next(s,e,cmd){
  check(cmd.round===e.calls.length&&cmd.round<rounds,'This leg has already been run.');
  const updated={...e,calls:[...e.calls,{k:cmd.k,whistle:cmd.whistle}]};
  const race=replay(s,updated);
  return {updated,race};
}
function action(s,cmd){
  check(!s.board?.relayRace?.live,'This event is reserved for the Olympic minigame.');
  const board=C.board(s);
  check(s.phase==='yard','Coach before lineup lock.');
  if(cmd.type==='relayRaceEnter'){
    check(!board.relayRace,'One Olympic relay per season.');
    const event=draw(s,cmd.pair);
    check(cmd.pair.every(id=>s.birds[id].pep>0),'Both runners need 1 Pep.');
    for(const id of cmd.pair)s.birds[id].pep--;
    board.relayRace=event;s.board=board;
    return;
  }
  check(board.relayRace,'Enter the relay first.');
  const {updated,race}=next(s,board.relayRace,cmd);
  board.relayRace=updated;
  if(race.done)s.owners[0].prestige+=awards[race.places[0]-1];
}
function result(s){
  if(s.board?.relayRace?.live)return C.medals.result(s,'relayRace');
  const e=s.board?.relayRace;
  if(e?.calls.length!==rounds)return null;
  const {places,times}=replay(s,e);
  return {place:places[0],score:times[0],names:e.field[0].runners.map(b=>s.birds[b.id].name)};
}
function records(s){
  const all=s.archive.flatMap(r=>r.relayRace?[r.relayRace]:[]);
  const current=s.phase==='recap'?null:result(s);
  if(current)all.push(current);
  return {medals:[1,2,3].map(k=>all.filter(r=>r.place===k).length),
    best:all.filter(r=>!r.live).reduce((b,r)=>!b||r.score<b.score?r:b,null)};
}
function validate(s){
  const valid=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
  for(const r of [...s.archive,s.seasonReport])if(r?.relayRace!==undefined){
    const f=r.relayRace;
    check(f&&valid(f.place,1,4)&&(f.live===true?Number.isInteger(f.score)&&f.score>=0&&f.score<10000:f.live===undefined&&valid(f.score,1,500))&&Array.isArray(f.names)&&f.names.length===2&&
      f.names.every(name=>typeof name==='string'&&name.length<=80));
  }
  const e=s.board?.relayRace;
  if(e===undefined)return;
  C.olympicPairs.validate(s,e);
  replay(s,e);
}
C.relayRace={rounds,legs,awards,penalty,whistleBonus,stats,seconds,pairFor,draw,options,replay,next,action,result,records,validate};
})();
