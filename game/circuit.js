// Legends Circuit. Each ghost runs a fixed tape. The same three league
// matchups always face the same targets, even after reloading the farm.
(()=>{
'use strict';
const C=globalThis.CTL;
const stable=[
  // Name, breed, skill spread, ground quirk, silk color.
  ['Pip',1,[6,5,4],1,0],
  ['Sorrel',2,[4,7,4],2,2],
  ['Skipper',8,[6,5,4],3,0],
  ['Velvet',3,[4,4,7],4,2],
  ['Copper',7,[5,5,5],5,1],
  ['Gust',4,[6,4,5],1,0],
  ['Bramble',11,[3,7,5],4,3],
  ['Solstice',12,[5,5,5],3,2],
  ['Echo',13,[4,6,5],2,1],
  ['Wisp',6,[5,4,6],5,1],
  ['Garnet',10,[7,4,4],1,2],
  ['Prism',9,[4,5,6],4,3],
  ['Ember',5,[5,6,4],2,0],
  ['Comet',14,[6,4,5],1,1],
  ['Umbra',15,[5,4,6],4,0]
].map(([name,breed,base,quirk,plume],i)=>({
  id:-1-i,name,breed,base,quirk,plume,sex:i%2?'H':'R',color:i%4,
  comb:i%3,tail:(i+1)%3,drill:[0,0,0],pep:4,run:0,best:0,build:0
}));
// Course, ghost heat and signal, targets, bonus rider and call. The targets were
// retuned with the second rule set, so each stage has about as many answers as before.
const stages=[
  [0,-1,0,[60,60,75],0,0],
  [1,1,0,[55,45,55],1,0],
  [2,2,0,[15,60,30],2,1],
  [4,0,3,[35,55,50],1,3],
  [3,1,1,[70,15,55],4,0],
  [5,2,0,[50,35,70],3,1],
  [6,0,3,[35,55,50],5,3],
  [1,1,1,[50,45,55],6,0],
  [3,0,3,[65,30,60],7,1],
  [0,1,0,[70,30,45],2,3],
  [5,2,1,[75,55,20],3,1],
  [4,1,3,[60,60,45],8,0],
  [2,0,1,[50,60,60],9,3],
  [6,2,0,[55,60,55],13,0]
].map(([course,call,signal,targets,guest,bonus],i)=>({
  course,call,signal,targets,guest,bonus,ghost:stable[i+1],night:i>=7
}));
const calls=[0,1,3]; // Whistle, Sprint and Focus
function check(valid){if(!valid)throw Error('Invalid Legends Circuit entry.')}
function validate(list){
  check(Array.isArray(list)&&list.length<=stages.length);
  for(const n of list)check([1,3,5,7].includes(n));
}
function runners(s){
  return [...s.owners[0].roster.map(id=>s.birds[id]),...stable.slice(0,1+(s.circuit?.length||0))];
}
function race(s,cmd){
  check(cmd&&typeof cmd==='object');
  const {stage,runner,call,signal}=cmd;
  check(Number.isInteger(stage)&&stage>=0&&stage<stages.length&&stage<=(s.circuit?.length||0));
  const pick=runners(s).find(b=>b.id===runner);
  check(pick&&calls.includes(signal)&&Number.isInteger(call)&&call>=0&&call<3&&!(signal===3&&call===2));
  const {course,ghost,call:wb,signal:rivalSignal,targets,guest,bonus,night}=stages[stage];
  const x={...pick,owner:0,pep:4,run:0,farm:s.owners[0].farm};
  const y={...ghost,owner:1,farm:night?'Moonlight tour':'Sunrise tour'};
  const wa=call,{heats:skills,ground}=C.courses[course];
  const coast=C.chances(x,y,course,-1,wb,0,rivalSignal);
  const p=C.chances(x,y,course,wa,wb,signal,rivalSignal);
  const heats=p.map((v,i)=>Number(v<targets[i])),score=3-heats.reduce((n,x)=>n+x,0);
  const badges=score<2?0:1+(score===3?2:0)+(pick.id===stable[guest].id&&signal===bonus?4:0);
  const birds=[x,y];
  return {
    id:'circuit-'+stage+'-'+runner+'-'+call+'-'+signal,exhibition:true,circuit:true,rules:C.RULES,
    stage,runner,badges,course,tier:night?0:3-Math.floor(stage/2),day:night?8:stage+1,
    a:0,b:1,x:x.id,y:y.id,wa,wb,signal,rivalSignal,p,rolls:targets,heats,score,winner:Number(score<2),
    names:birds.map(b=>b.name),farms:birds.map(b=>b.farm),guestBirds:birds,runs:[0,0],
    ratings:birds.map((b,j)=>skills.map((k,h)=>C.skill(b,k,ground,h,j?wb:wa,j?wa:wb,birds[1-j]))),
    coast:coast[wa],coastWins:coast.filter((v,i)=>v>=targets[i]).length,
    ...C.raceLook(x,y,course,wa,wb,true)
  };
}
function record(s,cmd){
  const m=race(s,cmd);
  check(m.badges);
  // Only append a new win or fill in missing feathers. Never store a
  // reference to a transferred bird or write to the league result archive.
  const list=s.circuit??=[];
  list[m.stage]=(list[m.stage]||0)|m.badges;
}
function feathers(list=[]){
  return (list||[]).reduce((sum,n)=>sum+Number(!!(n&1))+Number(!!(n&2))+Number(!!(n&4)),0);
}
const complete=s=>feathers(s.circuit)===stages.length*3;
C.circuit={stable,stages,calls,runners,validate,race,record,feathers,complete};
})();
