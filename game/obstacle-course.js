// The scorecard stores one call per checkpoint. All clocks are in tenths of
// a second, including the two seconds spent recovering from a stumble.
(() => {
'use strict';
const C=globalThis.CTL,awards=[5,3,1,0],capacity=3,penalty=20;
const stages=[
  {id:'hay',name:'Hay hurdles',short:'Hay',time:59,calls:['Short hops','Wing vault','Power leap'],skills:[1,2,0]},
  {id:'barrels',name:'Barrel weave',short:'Barrels',time:66,calls:['Wide turns','Read gaps','Cut inside'],skills:[0,1,2]},
  {id:'mud',name:'Mud flats',short:'Mud',time:64,calls:['Skirt mud','Stone steps','Charge through'],skills:[2,1,0]},
  {id:'beam',name:'Balance beam',short:'Beam',time:62,calls:['Small steps','Wings out','Pick a line'],skills:[0,2,1]},
  {id:'hoops',name:'Hoop sprint',short:'Hoops',time:56,calls:['Measured hops','Thread hoops','Dash through'],skills:[1,2,0]}
];
const calls=['steady','focus','push'],rounds=stages.length;
const check=(ok,reason)=>{if(!ok)throw Error(reason||'Invalid obstacle course scorecard.')};
const stats=b=>C.skills.map((_,i)=>C.skill(b,i,'Neutral',0,-1,-1));
const seconds=t=>(t/10).toFixed(1)+' s';
function draw(s,bird,practice=0){
  const home=s.owners[0];
  check(home.roster.includes(bird),'Choose a chicken from the active flock.');
  const rivals=C.shuffle(s,s.divisions[home.div].filter(Boolean),'obstacles',practice).slice(0,3);
  const field=[0,...rivals].map(owner=>{
    const pool=(owner?s.owners[owner].roster:[bird]).map(id=>({id,owner,skills:stats(s.birds[id])}));
    const fitness=({skills:[d,f,l]})=>d+f+l+Math.min(d,f,l);
    return pool.sort((a,b)=>fitness(b)-fitness(a))[0];
  });
  return {field,day:s.day,practice,orders:[]};
}
function options(stage,bird,stamina){
  return calls.map((call,k)=>{
    const skill=stage.skills[k],rating=bird.skills[skill];
    const time=stage.time+[5,0,-8][k]+2*(5-rating);
    const risk=k?Math.max(2,Math.min(65,[0,12,31][k]+(5-rating)*4)):0;
    const after=Math.min(capacity,stamina+1-k);
    return {call,label:stage.calls[k],skill,time,risk,after,legal:after>=0};
  });
}
function replay(s,e){
  check(Array.isArray(e.orders)&&e.orders.length<=rounds);
  const seed={seed:[s.seed,'obstacles',e.practice],season:s.season,day:e.day};
  const roll=(n,i,key,max)=>C.int(seed,max,n,i,key);
  const history=[],times=[0,0,0,0],stamina=[2,2,2,2];
  for(const [n,order] of e.orders.entries()){
    const stage=stages[n],before=times.slice();
    const splits=e.field.map((bird,i)=>{
      const plans=options(stage,bird,stamina[i]).filter(p=>p.legal);
      // Rival coaches value energy early on and accept more risk when behind.
      function cost(p){
        const chasing=before[i]>Math.min(...before)+8;
        const reserve=Math.min(rounds-n-1,p.after);
        return p.time+p.risk*(chasing ? .09 : .21)-reserve*4+roll(n,i,p.call,9);
      }
      const plan=i?plans.sort((a,b)=>cost(a)-cost(b))[0]:plans.find(p=>p.call===order);
      check(plan,'Choose an available tactic. Pushing costs one stamina.');
      const stumble=roll(n,i,'footing',100)<plan.risk;
      const duration=plan.time+roll(n,i,'stride',5)-2+(stumble?penalty:0);
      times[i]+=duration;stamina[i]=plan.after;
      return {...plan,stumble,duration};
    });
    history.push({before,splits,totals:times.slice()});
  }
  const round=e.orders.length,done=round===rounds;
  const places=times.map(t=>1+times.filter(x=>x<t).length);
  return {history,times,stamina,round,done,places,options:done?[]:options(stages[round],e.field[0],stamina[0])};
}
function next(s,e,cmd){
  check(cmd.round===e.orders.length&&cmd.round<rounds,'That checkpoint has closed.');
  const updated={...e,orders:[...e.orders,cmd.call]};
  const race=replay(s,updated);
  return {updated,race};
}
function action(s,cmd){
  check(!s.board?.obstacles?.live,'This event is reserved for the Olympic minigame.');
  const board=C.board(s);
  check(s.phase==='yard','Coach before lineup lock.');
  if(cmd.type==='obstacleEnter'){
    check(!board.obstacles,'One obstacle course entry per season.');
    const e=draw(s,cmd.bird);
    check(s.birds[cmd.bird].pep>0,'Your chicken needs 1 Pep.');
    s.birds[cmd.bird].pep--;
    board.obstacles=e;s.board=board;
    return;
  }
  check(board.obstacles,'Enter the obstacle course first.');
  const {updated,race}=next(s,board.obstacles,cmd);
  board.obstacles=updated;
  if(race.done)s.owners[0].prestige+=awards[race.places[0]-1];
}
function result(s){
  if(s.board?.obstacles?.live)return C.medals.result(s,'obstacles');
  const e=s.board?.obstacles;
  if(e?.orders.length!==rounds)return null;
  const {places,times}=replay(s,e);
  return {place:places[0],score:times[0],name:s.birds[e.field[0].id].name};
}
function records(s){
  const all=s.archive.flatMap(r=>r.obstacles?[r.obstacles]:[]);
  const current=s.phase==='recap'?null:result(s);
  if(current)all.push(current);
  return {medals:[1,2,3].map(k=>all.filter(r=>r.place===k).length),
    best:all.filter(r=>!r.live).reduce((b,r)=>!b||r.score<b.score?r:b,null)};
}
function validate(s){
  const valid=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
  for(const r of [...s.archive,s.seasonReport])if(r?.obstacles!==undefined){
    const f=r.obstacles;
    check(f&&valid(f.place,1,4)&&(f.live===true?Number.isInteger(f.score)&&f.score>=0&&f.score<10000:f.live===undefined&&valid(f.score,1,600))&&typeof f.name==='string'&&f.name.length<=80);
  }
  const e=s.board?.obstacles;
  if(e===undefined)return;
  check(e&&e.practice===0&&valid(e.day,1,s.day)&&Array.isArray(e.field)&&e.field.length===4);
  const owners=new Set(),ids=new Set();
  for(const b of e.field){
    check(b&&valid(b.id,1,s.nextBand-1)&&s.birds[b.id]&&valid(b.owner,0,63)&&
      Array.isArray(b.skills)&&b.skills.length===3&&b.skills.every(x=>valid(x,0,16)));
    owners.add(b.owner);ids.add(b.id);
  }
  check(e.field[0].owner===0&&ids.size===4&&owners.size===4);
  replay(s,e);
}
C.obstacles={rounds,stages,capacity,penalty,awards,stats,seconds,draw,options,replay,next,action,result,records,validate};
})();
