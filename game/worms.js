// Chicken Olympics. Only the starting field and the coach's decisions go into
// the save. Replaying those decisions also produces the animation and log.
(() => {
'use strict';
const C=globalThis.CTL, rounds=6, capacity=8;
const calls=['dig','tug','steal','bank'], awards=[5,3,1,0];
const check=(test,why)=>{if(!test)throw Error(why||'Invalid Worm Wars record.')};
const stats=b=>C.skills.map((_,k)=>C.skill(b,k,'Mud',0,-1,-1));
const digPoints=(skill,roll,room)=>Math.min(room,4,Math.max(2,Math.floor((skill+roll+2)/3)));
function draw(s,bird,practice=0){
  const home=s.owners[0];
  check(home.roster.includes(bird),'Choose a chicken from your active flock.');
  const rivals=C.shuffle(s,s.divisions[home.div].filter(Boolean),'worms',practice).slice(0,3);
  const field=[0,...rivals].map(owner=>{
    const entries=(owner?s.owners[owner].roster:[bird]).map(id=>({id,owner,skills:stats(s.birds[id])}));
    const ability=({skills:[d,f,l]})=>d+f*2+l;
    return entries.sort((a,b)=>ability(b)-ability(a))[0];
  });
  return {day:s.day,practice,field,orders:[]};
}
// A new decision starts with visible rival intentions. Heavy loads reduce
// speed. The score is protected only after a trip back to the basket.
function forecast(seed,field,table,n){
  const roll=(i,key,max=100)=>C.int(seed,max,'worm-wars',n,i,key);
  const value=n%2?4:5;
  const target=(i,ignore=[])=>table.map((p,j)=>j)
    .filter(j=>j!==i&&table[j].load&&!ignore.includes(j))
    .sort((a,b)=>table[b].load-table[a].load||table[b].bank-table[a].bank||roll(a,'mark')-roll(b,'mark'))[0];
  const orders=field.map(({skills:[dash,forage,flair]},i)=>{
    if(!i)return null;
    const load=table[i].load,mark=target(i);
    if(load>=7||load>=4&&n<rounds-1&&roll(i,'protect')<43+(load-4)*15)return 'bank';
    if(mark!=null&&table[mark].load>=3&&roll(i,'chase')<36+(dash-flair)*5)return 'steal';
    if(load<=capacity-value&&roll(i,'contest')<(value===5?61:35)+(forage-5)*4)return 'tug';
    return 'dig';
  });
  const targets=field.map((_,i)=>target(i,i?[]:orders.flatMap((c,j)=>c==='bank'?[j]:[])));
  const legal=calls.filter(call=>call==='bank'?table[0].load>0:
    table[0].load<capacity&&(call!=='steal'||targets[0]!=null));
  return {value,orders,targets,legal};
}
function settle(seed,field,before,n,plan,call){
  check(plan.legal.includes(call),'That call is unavailable this round.');
  const {value,targets}=plan,orders=plan.orders.slice();
  orders[0]=call;
  const roll=(i,key,max=100)=>C.int(seed,max,'worm-wars',n,i,key);
  const speed=i=>field[i].skills[0]-Math.floor(before[i].load/3);
  const power=i=>2*field[i].skills[1]+speed(i)+roll(i,'pull',14)+roll(i,'edge')/100;
  const tug=orders.flatMap((c,i)=>c==='tug'?[i]:[]).sort((a,b)=>power(b)-power(a));
  const plays=orders.map((action,i)=>{
    let gain=0,deposit=0;
    if(action==='dig')gain=digPoints(field[i].skills[1],roll(i,'dig',7),capacity-before[i].load);
    if(action==='tug'&&tug[0]===i)gain=value;
    if(action==='bank')deposit=before[i].load;
    return {action,gain:Math.min(gain,capacity-before[i].load),deposit,lost:0,
      target:action==='steal'?targets[i]:null,blocked:false};
  });
  // A raid can only take worms carried at the beginning of the round.
  // Resolve competing raiders by speed so seat order conveys no advantage.
  const pursuit=i=>speed(i)+roll(i,'sprint',9)+roll(i,'edge')/100;
  const raids=plays.flatMap((p,i)=>p.action==='steal'?[i]:[]).sort((a,b)=>pursuit(b)-pursuit(a));
  for(const i of raids){
    const p=plays[i],j=p.target,other=plays[j];
    if(other.action==='bank'){p.blocked=true;continue}
    const defense=field[j].skills[2]-Math.floor(before[j].load/3);
    if(roll(i,'snatch')<Math.max(20,Math.min(90,64+7*(speed(i)-defense)))){
      p.gain=Math.min(4,capacity-before[i].load,before[j].load-other.lost);
      other.lost+=p.gain;
    }
  }
  const table=before.map(({bank,load},i)=>{
    const p=plays[i];
    bank+=p.deposit;
    load+=p.gain-p.lost-p.deposit;
    if(n===rounds-1){bank+=load;load=0}
    return {bank,load};
  });
  return {before,table,plays,tug,value};
}
function replay(s,event){
  const {field,orders,day,practice}=event,history=[];
  const seed={seed:[s.seed,practice],season:s.season,day};
  let table=field.map(()=>({bank:0,load:0}));
  for(const [n,call] of orders.entries()){
    const turn=settle(seed,field,table,n,forecast(seed,field,table,n),call);
    history.push(turn);
    table=turn.table;
  }
  const done=orders.length===rounds;
  const places=table.map(p=>1+table.filter(q=>q.bank>p.bank).length);
  return {table,history,places,done,plan:done?null:forecast(seed,field,table,orders.length)};
}
function action(s,cmd){
  check(!s.board?.worms?.live,'This event is reserved for the Olympic minigame.');
  const r=C.board(s),entry=r.worms;
  check(s.phase==='yard','Enter or resume before lineup lock.');
  if(cmd.type==='wormEnter'){
    check(!entry,'One medal event each season.');
    const event=draw(s,cmd.bird);
    check(s.birds[cmd.bird].pep>0,'Your chicken needs 1 Pep.');
    s.birds[cmd.bird].pep--;
    r.worms=event;s.board=r;
    return;
  }
  check(entry&&cmd.round===entry.orders.length&&cmd.round<rounds,'That round has already closed.');
  const next={...entry,orders:[...entry.orders,cmd.call]},result=replay(s,next);
  r.worms=next;
  if(result.done)s.owners[0].prestige+=awards[result.places[0]-1];
}
function result(s){
  if(s.board?.worms?.live)return C.medals.result(s,'worms');
  const event=s.board?.worms;
  if(!event||event.orders.length!==rounds)return null;
  const {places,table}=replay(s,event);
  return {place:places[0],score:table[0].bank,name:s.birds[event.field[0].id].name};
}
function records(s){
  const all=s.archive.flatMap(r=>r.worms?[r.worms]:[]);
  const current=s.phase==='recap'?null:result(s);
  if(current)all.push(current);
  return {medals:[1,2,3].map(k=>all.filter(r=>r.place===k).length),
    best:all.filter(r=>!r.live).reduce((b,r)=>!b||r.score>b.score?r:b,null)};
}
function validate(s){
  const valid=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
  check(Array.isArray(s.archive));
  for(const r of [...s.archive,s.seasonReport])if(r?.worms!==undefined){
    const w=r.worms;
    check(w&&valid(w.place,1,4)&&(w.live===true?Number.isInteger(w.score)&&w.score>=0&&w.score<10000:w.live===undefined&&valid(w.score,0,rounds*5))&&typeof w.name==='string'&&w.name.length<=80);
  }
  const w=s.board?.worms;
  if(w===undefined)return;
  check(w&&w.practice===0&&valid(w.day,1,s.day)&&Array.isArray(w.field)&&w.field.length===4);
  const owners=new Set(),ids=new Set();
  for(const b of w.field){
    check(b&&valid(b.id,1,s.nextBand-1)&&s.birds[b.id]&&valid(b.owner,0,63)&&
      Array.isArray(b.skills)&&b.skills.length===3&&b.skills.every(v=>valid(v,0,16)));
    owners.add(b.owner);ids.add(b.id);
  }
  check(w.field[0].owner===0&&ids.size===4&&owners.size===4);
  check(Array.isArray(w.orders)&&w.orders.length<=rounds);
  replay(s,w);
}
C.worms={rounds,capacity,awards,stats,digPoints,draw,replay,action,result,records,validate};
})();
