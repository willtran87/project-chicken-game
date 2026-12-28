// Four farms, two semifinals, then gold and bronze matches. Store only the
// field and the coach's calls. All rope positions are in marks toward the left.
(() => {
'use strict';
const C=globalThis.CTL,P=C.olympicPairs,goal=3,limit=5,capacity=3,awards=[5,3,1,0];
const calls=['Brace','Steady pull','Big heave'],cost=[-1,0,2];
const check=(ok,msg)=>{if(!ok)throw Error(msg||'Invalid Tug of War scorecard.')};
const rate=(lead,anchor)=>3*lead[0]+3*anchor[1]+lead[2]+anchor[2];
const pairFor=(s,owner)=>P.pairFor(s,owner,rate);
const draw=(s,pair,practice=0)=>P.draw(s,pair,practice,'tug-of-war',rate);
const counters=(a,b)=>(a+2)%3===b;
function strength(team,k){
  const [lead,anchor]=team.runners.map(b=>b.skills);
  return [anchor[1],(lead[2]+anchor[2])/2,lead[0]][k];
}
function chance(left,right,a,b){
  const edge=counters(a,b)?24:counters(b,a)?-24:0;
  const skill=Math.max(-16,Math.min(16,4*(strength(left,a)-strength(right,b))));
  return 50+edge+skill;
}
// Show the very distribution used to choose the rival's move. Neither
// farm gets to see the other side's actual call before committing.
function forecast(grip,other,behind,style){
  if(grip<2)return style===0?[70,30,0]:[25,75,0];
  if(behind>=2||other<2&&style!==1)return [10,25,65];
  if(grip===capacity&&style===0)style=2;
  return [[60,25,15],[20,60,20],[20,20,60]][style];
}
function options(left,right,grip,odds){
  return calls.map((label,k)=>({
    k,label,legal:grip>=cost[k],after:grip<cost[k]?null:Math.min(capacity,grip-cost[k]),
    chance:Math.round(odds.reduce((sum,w,b)=>sum+w*chance(left,right,k,b),0)/100)
  }));
}
function replay(s,e){
  check(Array.isArray(e.calls)&&e.calls.length<=2*(limit+1));
  const seed={seed:[s.seed,'tug-of-war',e.practice],season:s.season,day:e.day};
  const history=[],matches=[];
  function match(title,left,right){
    const teams=[e.field[left],e.field[right]];
    let position=0,grip=[2,2];
    for(let pull=1;pull<=limit+1;pull++){
      const roll=(side,key,n)=>C.int(seed,n,title,left,right,pull,side,key);
      const intent=i=>forecast(grip[i],grip[1-i],i?position:-position,roll(i,'style',3));
      const choose=(i,weights)=>{
        const r=roll(i,'call',100);
        return r<weights[0]?0:r<weights[0]+weights[1]?1:2;
      };
      const odds=intent(1),plan={title,left,right,pull,position,grip,odds};
      if(!left&&history.length===e.calls.length)return {...plan,options:options(...teams,grip[0],odds)};
      const a=left?choose(0,intent(0)):e.calls[history.length],b=choose(1,odds);
      check(Number.isInteger(a)&&a>=0&&a<3);
      check(grip[0]>=cost[a]&&grip[1]>=cost[b],'A big heave needs two grip.');
      const pct=chance(...teams,a,b),won=roll(0,'pull',100)<pct;
      const winner=won?a:b,loser=won?b:a;
      const steps=winner===2||winner===0&&loser===2?2:1;
      const after=Math.max(-goal,Math.min(goal,position+(won?steps:-steps)));
      const end=Math.abs(after)===goal||pull>=limit&&after!==0;
      if(!left)history.push({...plan,a,b,pct,after,end});
      position=after;
      grip=[a,b].map((k,i)=>Math.min(capacity,grip[i]-cost[k]));
      if(end){
        const result={title,left,right,position,pulls:pull,winner:position>0?left:right,loser:position>0?right:left};
        matches.push(result);
        return result;
      }
    }
  }
  const semi=match('Semifinal',0,1);
  if(!semi.pulls)return {history,matches,current:semi,done:false};
  const other=match('Semifinal',2,3),gold=semi.winner===0;
  const final=match(gold?'Gold match':'Bronze match',0,gold?other.winner:other.loser);
  if(!final.pulls)return {history,matches,current:final,done:false};
  check(history.length===e.calls.length,'This tournament is over.');
  const parallel=match(gold?'Bronze match':'Gold match',1,gold?other.loser:other.winner);
  const first=gold?final:parallel,third=gold?parallel:final;
  const order=[first.winner,first.loser,third.winner,third.loser];
  return {history,matches,done:true,places:e.field.map((_,i)=>order.indexOf(i)+1),
    score:semi.position+final.position};
}
function next(s,e,cmd){
  check(cmd.round===e.calls.length,'That pull has already finished.');
  const updated={...e,calls:[...e.calls,cmd.k]};
  return {updated,race:replay(s,updated)};
}
function action(s,cmd){
  check(!s.board?.tug?.live,'This event is reserved for the Olympic minigame.');
  const board=C.board(s);
  check(s.phase==='yard','Coach before lineup lock.');
  if(cmd.type==='tugEnter'){
    check(!board.tug,'One Tug of War entry per season.');
    const e=draw(s,cmd.pair);
    check(cmd.pair.every(id=>s.birds[id].pep>0),'Both birds need 1 Pep.');
    for(const id of cmd.pair)s.birds[id].pep--;
    board.tug=e;s.board=board;
    return;
  }
  check(board.tug,'Enter Tug of War first.');
  const {updated,race}=next(s,board.tug,cmd);
  board.tug=updated;
  if(race.done)s.owners[0].prestige+=awards[race.places[0]-1];
}
function result(s){
  if(s.board?.tug?.live)return C.medals.result(s,'tug');
  const e=s.board?.tug;
  if(!e)return null;
  const r=replay(s,e);
  return r.done?{place:r.places[0],score:r.score,names:e.field[0].runners.map(b=>s.birds[b.id].name)}:null;
}
function records(s){
  const all=s.archive.flatMap(r=>r.tug?[r.tug]:[]);
  const current=s.phase==='recap'?null:result(s);
  if(current)all.push(current);
  return {medals:[1,2,3].map(k=>all.filter(r=>r.place===k).length),
    best:all.filter(r=>!r.live).reduce((b,r)=>!b||r.place<b.place||r.place===b.place&&r.score>b.score?r:b,null)};
}
function validate(s){
  for(const r of [...s.archive,s.seasonReport])if(r?.tug!==undefined){
    const f=r.tug;
    check(f&&Number.isInteger(f.place)&&f.place>=1&&f.place<=4&&Number.isInteger(f.score)&&
      (f.live===true?f.score>=0&&f.score<10000:f.live===undefined&&Math.abs(f.score)<=2*goal)&&Array.isArray(f.names)&&f.names.length===2&&
      f.names.every(name=>typeof name==='string'&&name.length<=80));
  }
  const e=s.board?.tug;
  if(e===undefined)return;
  P.validate(s,e);
  replay(s,e);
}
C.tug={calls,cost,goal,limit,capacity,awards,pairFor,draw,counters,strength,chance,options,replay,next,action,result,records,validate};
})();
