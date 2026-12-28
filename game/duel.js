// Pass & Play Duel: same-device best-of-three championship for Red Barn vs Blue Barn.
// Uses six balanced Legends Circuit guests with isolated deterministic rolls and zero career writes.
(()=>{
'use strict';
const C=globalThis.CTL;
const teams=Object.freeze(['Red Barn','Blue Barn']);
const calls=Object.freeze([0,1,3]); // Whistle, Sprint, Focus
// Six balanced guests from C.circuit.stable (3 Dry / 3 Mud, 3 Rooster / 3 Hen):
// Pip (Dragon), Sorrel (Bloom), Skipper (Tide), Velvet (Frost), Copper (Clockwork), Prism (Crystal).
const guestIndices=[0,1,2,3,4,11];
function check(ok,msg){if(!ok)throw Error(msg)}
const pool=()=>guestIndices.map(i=>C.circuit.stable[i]);
const cloneBird=b=>({...b,base:b.base.slice(),drill:b.drill.slice()});
const validCall=(c,s)=>Number.isInteger(c)&&c>=0&&c<3&&calls.includes(s)&&!(s===3&&c===2);
const rng=(seed,round=0)=>({seed:'duel:'+String(seed),season:1,day:round+1});
function validState(d){
  return Boolean(d&&typeof d==='object'&&Array.isArray(d.wins)&&d.wins.length===2&&
    Array.isArray(d.used)&&d.used.length===2&&Array.isArray(d.used[0])&&Array.isArray(d.used[1])&&
    Array.isArray(d.history)&&Array.isArray(d._courses)&&d._courses.length===3&&
    (d.turn===0||d.turn===1)&&Number.isInteger(d.round)&&d.round>=0&&d.round<=3&&
    Number.isInteger(d.course)&&d.course>=0&&d.course<C.courses.length);
}
function drawCourses(seed){
  const ids=C.courses.map((_,i)=>i),s=rng(seed,0);
  for(let i=ids.length-1;i>0;i--){
    const j=C.int(s,i+1,'duel-course',i);
    [ids[i],ids[j]]=[ids[j],ids[i]];
  }
  return ids.slice(0,3);
}
function create(seed){
  const s=seed==null||seed===''?'duel':seed;
  const _courses=drawCourses(s);
  return {
    seed:s,round:0,turn:0,wins:[0,0],used:[[],[]],course:_courses[0],done:false,history:[],
    _courses,_pick:null
  };
}
function choices(d){
  check(validState(d),'Invalid duel state.');
  if(d.done)return [];
  const taken=d.used[d.turn];
  return pool().filter(b=>!taken.includes(b.id)).map(cloneBird);
}
function resolve(d,p0,p1){
  const round=d.round,course=d.course,{heats:skills,ground}=C.courses[course];
  check(p0&&p1&&validCall(p0.call,p0.signal)&&validCall(p1.call,p1.signal),'Invalid duel call.');
  const raw=pool();
  const b0=raw.find(b=>b.id===p0.runner),b1=raw.find(b=>b.id===p1.runner);
  check(b0&&b1,'Invalid duel bird.');
  const x={...cloneBird(b0),owner:0,scarf:1,pep:4,run:0,best:0,farm:teams[0]};
  const y={...cloneBird(b1),owner:1,scarf:5,pep:4,run:0,best:0,farm:teams[1]};
  const birds=[x,y],wa=p0.call,wb=p1.call,signal=p0.signal,rivalSignal=p1.signal;
  const coast=C.chances(x,y,course,-1,wb,0,rivalSignal);
  const p=C.chances(x,y,course,wa,wb,signal,rivalSignal);
  const rSeed=rng(d.seed,round);
  const rolls=p.map((_,k)=>1+C.int(rSeed,100,'duel-heat',round,k));
  const heats=p.map((pc,k)=>rolls[k]<=pc?0:1);
  const score=heats.filter(w=>w===0).length;
  const winner=score>=2?0:1;
  return {
    id:'duel-'+d.seed+'-'+round+'-'+x.id+'-'+y.id,exhibition:true,duel:true,rules:C.RULES,
    round,course,tier:Math.max(0,2-round),season:1,day:round===2?8:round+1,
    a:0,b:1,x:x.id,y:y.id,wa,wb,signal,rivalSignal,p,rolls,heats,score,winner,
    names:birds.map(b=>b.name),farms:[teams[0],teams[1]],guestBirds:birds,runs:[0,0],
    ratings:birds.map((b,j)=>skills.map((k,h)=>C.skill(b,k,ground,h,j?wb:wa,j?wa:wb,birds[1-j]))),
    coast:coast[wa],coastWins:coast.filter((v,i)=>rolls[i]<=v).length,
    ...C.raceLook(x,y,course,wa,wb,true)
  };
}
function lock(d,entry){
  check(validState(d)&&!d.done&&d.round<3,'Duel series is already complete.');
  check(entry&&typeof entry==='object','Invalid duel entry.');
  const {runner,call,signal}=entry,team=d.turn;
  check(!d._pick||(typeof d._pick==='object'&&(d._pick.team===0||d._pick.team===1)&&d._pick.team!==team&&!d.used[d._pick.team].includes(d._pick.runner)),'Invalid duel turn.');
  const guest=pool().find(b=>b.id===runner);
  check(Number.isInteger(runner)&&guest&&!d.used[team].includes(runner),'Choose an unused guest bird.');
  check(Number.isInteger(call)&&call>=0&&call<3,'Choose heat 1, 2 or 3.');
  check(calls.includes(signal)&&!(signal===3&&call===2),'Choose Whistle, Sprint or Focus (Focus unavailable on heat 3).');
  const current={team,runner,call,signal};
  if(!d._pick){
    d._pick=current;
    d.turn=1-team;
    return null;
  }
  const p0=d._pick.team===0?d._pick:current;
  const p1=d._pick.team===1?d._pick:current;
  const m=resolve(d,p0,p1);
  d._pick=null;
  d.used[0].push(p0.runner);
  d.used[1].push(p1.runner);
  d.wins[m.winner]++;
  d.history.push(m);
  d.round++;
  d.done=d.wins[0]>=2||d.wins[1]>=2;
  d.turn=d.round%2;
  if(!d.done)d.course=d._courses[d.round];
  return m;
}
C.duel={teams,calls,create,choices,lock};
})();
