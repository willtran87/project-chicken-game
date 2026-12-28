// Flight School. The saved scorecard contains the entrants and coaching
// decisions. A replay uses the same wind, takeoff and landing rolls.
(() => {
'use strict';
const C=globalThis.CTL,rounds=3,angles=[18,32,46],cues=['early','crest','flare'];
const awards=[5,3,1,0],dt=1/60;
const check=(v,msg)=>{if(!v)throw Error(msg||'Invalid Flight School scorecard.')};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const stats=b=>[C.skill(b,0,'Dry',0,-1,-1),C.skill(b,2,'Dry',0,-1,-1)];
function draw(s,bird,practice=0){
  const o=s.owners[0];
  check(o.roster.includes(bird),'Pick a chicken from the active flock.');
  const rivals=C.shuffle(s,s.divisions[o.div].filter(Boolean),'flight-school',practice).slice(0,3);
  const field=[0,...rivals].map(owner=>{
    const candidates=(owner?s.owners[owner].roster:[bird]).map(id=>{
      const [dash,flair]=stats(s.birds[id]);
      return {id,owner,dash,flair};
    });
    return candidates.sort((a,b)=>b.dash+b.flair-a.dash-a.flair)[0];
  });
  return {field,day:s.day,practice,attempts:[]};
}
const seedOf=(s,e)=>({seed:[s.seed,'flight-school',e.practice],season:s.season,day:e.day});
function conditions(s,e,n){
  const seed=seedOf(s,e);
  const forecast=C.shuffle(seed,[-2,0,2],'wind')[n];
  return {height:[1.6,2.4,3.2][n],forecast,wind:forecast+C.int(seed,3,'gust',n)-1};
}
// The same fixed-step trajectory drives both the tape measure and the bird.
// Use air-relative drag and a short wingbeat, then interpolate the instant
// the feet meet the ground. Only the measured result is rounded (decimetres).
function flight(b,weather,plan,cue,variation=0){
  const {height,wind}=weather,{angle,sprint}=plan;
  const speed=7.45+.32*b.dash+(sprint?1.15:0)+variation;
  const radians=angle*Math.PI/180;
  let x=0,y=height,vx=speed*Math.cos(radians),vy=speed*Math.sin(radians);
  const path=[{x,y}];
  let beat=-1,apex=y;
  for(let i=0;i<360;i++){
    if(beat<0&&(cue==='early'||(cue==='crest'?vy<=0:vy<0&&y<=1.55)))beat=i;
    const stroke=beat>=0&&i-beat<10;
    const relative=vx-wind*(.58+.22*Math.min(5,y));
    const ax=-.024*relative*Math.abs(relative)+(stroke?(cue==='crest'?10:cue==='early'?5:-2):0);
    // The gust reaches full strength above the trees. Keep lift below
    // gravity even for the highest launch and strongest tailwind.
    const lift=1.25+.12*b.flair+wind*clamp(y-2,0,3.3)*.23;
    const ay=-9.8+lift-.037*vy*Math.abs(vy)+(stroke?(cue==='early'?13:cue==='crest'?8:18):0);
    const dx=(vx+ax*dt/2)*dt,dy=(vy+ay*dt/2)*dt;
    if(y+dy<=0){
      x+=dx*y/-dy;path.push({x,y:0});break;
    }
    x+=dx;y+=dy;vx+=ax*dt;vy+=ay*dt;
    apex=Math.max(apex,y);path.push({x,y});
  }
  const risk=clamp(19+4*(5-b.flair)+(sprint?13:0)+(angle-32)/2+
    (cue==='flare'?-22:cue==='early'?8:0)+Math.abs(wind)*2,2,80);
  return {path,beat,apex,distance:Math.round(x*10),risk};
}
function rival(s,e,n,i,weather){
  const b=e.field[i],seed=seedOf(s,e);
  const sprint=C.int(seed,3,'sprint',i)===n;
  const angle=weather.forecast===-2?18:weather.forecast===2?46:32;
  const cue=b.flair<5&&sprint?'flare':weather.wind>0?'early':'crest';
  return {sprint,angle:C.int(seed,4,'coach',n,i)?angle:angles[C.int(seed,3,'angle',n,i)],cue};
}
function replay(s,e){
  const seed=seedOf(s,e),best=[0,0,0,0],history=[];
  for(const [n,order] of e.attempts.entries()){
    if(!order.cue)break;
    const weather=conditions(s,e,n);
    const flights=e.field.map((b,i)=>{
      const plan=i?rival(s,e,n,i,weather):order;
      const variance=(C.int(seed,81,'stride',n,i)-40)/100;
      const f=flight(b,weather,plan,plan.cue,variance);
      const tumble=C.int(seed,100,'landing',n,i)<f.risk;
      const mark=tumble?Math.round(.75*f.distance):f.distance;
      best[i]=Math.max(best[i],mark);
      return {...f,plan,mark,tumble};
    });
    history.push({weather,flights});
  }
  const done=history.length===rounds;
  const places=best.map(x=>1+best.filter(v=>v>x).length);
  return {best,history,places,done,round:history.length,pending:e.attempts[history.length],
    sprintReady:!e.attempts.some(a=>a.sprint),weather:done?null:conditions(s,e,history.length)};
}
function order(e,cmd){
  const i=cmd.round;
  check(Number.isInteger(i)&&i>=0&&i<rounds,'That attempt has closed.');
  if(cmd.type==='flightRun'){
    check(i===e.attempts.length&&(!i||e.attempts[i-1].cue),'Choose a flap cue for the current attempt.');
    check(angles.includes(cmd.angle)&&typeof cmd.sprint==='boolean','Choose a run-up and launch angle.');
    check(!cmd.sprint||!e.attempts.some(a=>a.sprint),'One sprint per meet.');
    e.attempts.push({angle:cmd.angle,sprint:cmd.sprint});
  }else{
    check(cmd.type==='flightCue'&&e.attempts[i]&&!e.attempts[i].cue&&cues.includes(cmd.cue),'Choose a flap cue at the ramp.');
    e.attempts[i].cue=cmd.cue;
  }
}
function action(s,cmd){
  check(!s.board?.flight?.live,'This event is reserved for the Olympic minigame.');
  const board=C.board(s),e=board.flight;
  check(s.phase==='yard','Coach before lineup lock.');
  if(cmd.type==='flightEnter'){
    check(!e,'One Flight School entry per season.');
    const field=draw(s,cmd.bird);
    check(s.birds[cmd.bird].pep>0,'Your chicken needs 1 Pep.');
    s.birds[cmd.bird].pep--;
    board.flight=field;s.board=board;
    return;
  }
  check(e,'Enter Flight School first.');
  order(e,cmd);
  if(cmd.type==='flightCue'&&cmd.round===rounds-1)s.owners[0].prestige+=awards[replay(s,e).places[0]-1];
}
function result(s){
  if(s.board?.flight?.live)return C.medals.result(s,'flight');
  const e=s.board?.flight;
  if(!e?.attempts[rounds-1]?.cue)return null;
  const {places,best}=replay(s,e);
  return {place:places[0],score:best[0],name:s.birds[e.field[0].id].name};
}
function records(s){
  const all=s.archive.flatMap(r=>r.flight?[r.flight]:[]);
  const current=s.phase==='recap'?null:result(s);
  if(current)all.push(current);
  return {medals:[1,2,3].map(k=>all.filter(r=>r.place===k).length),
    best:all.filter(r=>!r.live).reduce((b,r)=>!b||r.score>b.score?r:b,null)};
}
function validate(s){
  const valid=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
  for(const r of [...s.archive,s.seasonReport])if(r?.flight!==undefined){
    const f=r.flight;
    check(f&&valid(f.place,1,4)&&(f.live===true?Number.isInteger(f.score)&&f.score>=0&&f.score<10000:f.live===undefined&&valid(f.score,1,1000))&&typeof f.name==='string'&&f.name.length<=80);
  }
  const e=s.board?.flight;
  if(e===undefined)return;
  check(e&&e.practice===0&&valid(e.day,1,s.day)&&Array.isArray(e.field)&&e.field.length===4);
  const owners=new Set(),ids=new Set();
  for(const b of e.field){
    check(b&&valid(b.id,1,s.nextBand-1)&&s.birds[b.id]&&valid(b.owner,0,63)&&valid(b.dash,0,16)&&valid(b.flair,0,16));
    owners.add(b.owner);ids.add(b.id);
  }
  check(e.field[0].owner===0&&ids.size===4&&owners.size===4);
  check(Array.isArray(e.attempts)&&e.attempts.length<=rounds);
  const copy={attempts:[]};
  e.attempts.forEach((a,round)=>{
    check(a&&typeof a==='object');
    order(copy,{type:'flightRun',round,angle:a.angle,sprint:a.sprint});
    if(a.cue!==undefined)order(copy,{type:'flightCue',round,cue:a.cue});
  });
}
C.flight={draw,stats,conditions,flight,replay,order,action,result,records,validate,awards,rounds,angles,cues};
})();
