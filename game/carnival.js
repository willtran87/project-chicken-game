// Four seats share one fixed-step clock. Bots press exactly the same buttons as people.
// No league state, wall clock or persistence is used in this module.
(()=>{
'use strict';
const C=globalThis.CTL;
const events=[
  ['worms','Worm Rush','Peck','Peck once per worm. Skip beetles to keep your streak. Gold doubles your catch.',1,0,'Forage boosts each catch. Dash keeps full points longer.'],
  ['obstacles','Hay Hop','Jump','Tap before each bale. Clear the tall barrels at the peak for extra points.',0,2,'Dash lifts your jump. Flair gives you more time to land an ace.'],
  ['flight','Cloud Cruise','Flap','Tap to climb, release to glide. Stay in your gold lane and catch the closing rings.',2,0,'Flair widens your lane. Dash makes each ring worth more.'],
  ['relayRace','Baton Blitz','Pass','Tap once per pass. Hit green to build a streak and gold to score an ace.',2,1,'Flair widens the targets. Forage adds points to each handoff.'],
  ['tug','Rope Riot','Pull','Hold to pull. Release before you slip to restore grip. Gold surges count double.',1,0,'Forage sustains your grip. Dash puts more force into every pull.']
].map(([key,title,verb,help,primary,secondary,tip])=>({key,title,verb,help,primary,secondary,tip}));
const keys=[[],['Space'],['A','L'],['A','G','L'],['A','F','J','L']];
const TICKS=60,seconds=12,limit=seconds*TICKS,slots=20;
const spring=n=>[5,9,14,17].includes(n%slots);
const feather=n=>[2,7,12,18].includes(n%slots);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
// Use the same trained totals shown at the birdhouse. Party games have no
// ground or fatigue penalty. Snapshot numbers so no seat holds a save reference.
const ratings=bird=>bird?C.skills.map((_,i)=>C.total(bird,i)):[5,5,5];
function create(humans=1,length=5,level=1,seed=1,free=null,seats=[]){
  if(![1,2,3,4].includes(humans)||![3,5,10].includes(length)||![0,1,2].includes(level)||
      free!==null&&!events.some(e=>e.key===free))throw Error('Choose a valid party.');
  let state=seed>>>0;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const order=[];
  while(order.length<length){
    const next=events.map(e=>e.key);
    for(let i=next.length-1;i;i--){
      const j=Math.floor(random()*(i+1));
      [next[i],next[j]]=[next[j],next[i]];
    }
    if(next[0]===order.at(-1))next.reverse();
    order.push(...next);
  }
  const players=Array.from({length:4},(_,i)=>({
    id:i,key:keys[humans][i]||null,auto:i>=humans||!!seats[i]?.auto,skills:ratings(seats[i]?.bird),
    total:0,wins:0,feathers:free?0:Math.ceil(length/5),boost:false
  }));
  const game={players,order:free?[free]:order.slice(0,length),level,humans,free,seed,random,round:0,history:[]};
  prepare(game);
  return game;
}
function prepare(g){
  g.phase='brief';g.tick=0;g.key=g.order[g.round];
  const rand=g.random,period=g.key==='relayRace'?90:80;
  const fakeA=1+Math.floor(rand()*3),fakeB=5+Math.floor(rand()*3);
  const gold=rand()<.5?0:4;
  g.cues=Array.from({length:limit/period},(_,i)=>{
    const start=i*period,span=52+Math.floor(rand()*30);
    return {start,show:start+11+Math.floor(rand()*24),trap:i===fakeA||i===fakeB,gold:i===gold||i===8,
      hit:start+44+Math.floor(rand()*26),center:start+Math.round(span/2)+Math.floor(rand()*(period-span)),span,
      tall:i%3===2,reverse:!!(i%2),errors:g.players.map(()=>rand()-.5),judgment:g.players.map(()=>rand())};
  });
  // Two local players face each other. Larger groups draw a teammate.
  const buddy=g.humans===2?2:[1,2,3][Math.floor(rand()*3)];
  g.players.forEach(p=>{
    Object.assign(p,{team:p.id===0||p.id===buddy?0:1,boost:false,score:0,held:false,last:-100,
      jump:-100,spent:-1,grip:100,locked:false,y:108,vy:0,effect:'',flash:-100,good:false});
    Object.assign(p,{chain:0,best:0,hits:0,aces:0,force:0,slips:0,restUntil:0});
    // Draw for every seat even in manual mode so switching controls does
    // not change the obstacles or opponents in later rounds.
    const roll=rand(),left=g.order.length-g.round;
    p.suggest=!!p.feathers&&(p.feathers>1||left<=2||roll<(spring(p.total+5) ? .65 : .2));
    p.boost=p.auto&&p.suggest;
  });
}
function control(g,i,auto){
  const p=g.players[i];
  if(!['brief','play'].includes(g.phase)||!p?.key)return;
  if(g.tape)g.tape.moves.push(g.tick*8+i*4+(auto?3:2));
  p.auto=!!auto;p.held=false;
  if(g.phase==='brief')p.boost=p.auto&&p.suggest;
}
function toggle(g,i){
  const p=g.players[i];
  if(g.phase==='brief'&&p?.key&&p.feathers)p.boost=!p.boost;
}
function start(g){
  if(g.phase!=='brief')return;
  g.phase='play';
  if(g.official)g.tape={auto:g.players.slice(0,g.humans).map(p=>p.auto),moves:[]};
  for(const p of g.players)if(p.boost)p.feathers--;
}
const cue=g=>g.cues[Math.min(g.cues.length-1,Math.floor(g.tick/(g.key==='relayRace'?90:80)))];
const band=t=>100+43*Math.sin(t*.024)+15*Math.sin(t*.049);
const surge=t=>t%240>=155&&t%240<222;
const peak=p=>36+1.8*(p.skills[0]-5);
const height=(p,t)=>{const u=clamp((t-p.jump)/42,0,1);return 4*u*(1-u)*peak(p)};
const lane=p=>13+2*p.skills[2];
const ring=t=>t%90===89;
const target=p=>.165+.02*p.skills[2];
const bull=p=>.028+.007*p.skills[2];
const baton=(c,t)=>.5+(t-c.center)/c.span*(c.reverse?-1:1);
function feedback(g,p,points,msg){
  p.score=Math.max(0,p.score+points);p.flash=g.tick;p.good=points>0;p.effect=msg||(points>0?'+'+points:'Miss');
}
function streak(p){
  p.hits++;p.best=Math.max(p.best,++p.chain);return 8*Math.min(4,p.chain-1);
}
function input(g,i,down){
  const p=g.players[i];
  if(!p||p.auto||g.phase!=='play'||p.held===down)return;
  if(g.tape)g.tape.moves.push(g.tick*8+i*4+Number(down));
  press(g,p,down);
}
function press(g,p,down){
  if(g.phase!=='play'||p.held===down)return;
  p.held=down;
  if(!down)return;
  const t=g.tick,c=cue(g);
  if(g.key==='obstacles'){
    if(t-p.jump>=45)p.jump=t;
  }else if(g.key==='flight'){
    if(t-p.last>=7)p.vy=-3.25;
  }else if(g.key!=='tug'){
    if(p.spent===c.start)return;
    p.spent=c.start;
    if(g.key==='worms'){
      if(t<c.show||c.trap){
        p.chain=0;feedback(g,p,t<c.show?0:-65,t<c.show?'Early':'Ouch!');
      }else{
        const delay=Math.max(0,t-c.show-2*p.skills[0]);
        const value=90+7*p.skills[1]-2*delay;
        feedback(g,p,(c.gold?2:1)*(Math.max(30,value)+streak(p)));
      }
    }else{
      const distance=Math.abs(baton(c,t)-.5);
      if(distance>target(p)){p.chain=0;feedback(g,p,0)}
      else{
        const ace=distance<=bull(p);
        const points=Math.round(100*(1-distance/target(p)))+6*p.skills[1]+streak(p)+(ace?35:0);
        if(ace)p.aces++;
        feedback(g,p,points,ace?'Ace +'+points:null);
      }
    }
  }
  p.last=t;
}
function cpu(g,p,c){
  // Delegated local birds use the same baseline regardless of the rival setting.
  const i=p.id,t=g.tick,d=p.key?1:g.level,noise=c.errors[i],smart=c.judgment[i];
  if(g.key==='tug'){
    const beat=t%240,delay=Math.round(14*noise);
    if(p.grip<3)p.restUntil=t+36;
    const pull=!p.locked&&t>=p.restUntil&&(
      beat>=[28,10,1][d]+delay&&beat<[84,106,118][d]||
      beat>=[131,151,154][d]+delay&&beat<[190,216,230][d]);
    press(g,p,pull);return;
  }
  let fire=false;
  if(g.key==='worms')fire=t===c.show+Math.round(26-8*d+noise*10)&&(!c.trap||smart<.46-.2*d);
  if(g.key==='obstacles')fire=t===c.hit-21+Math.round(noise*(57-d*19))&&smart>.22-.1*d;
  if(g.key==='flight')fire=t%[13,8,5][d]===0&&p.vy>=0&&p.y>band(t+9)+noise*(92-35*d)+10;
  if(g.key==='relayRace')fire=t===c.center+Math.round(noise*(42-15*d));
  if(fire){press(g,p,true);press(g,p,false)}
}
function step(g){
  const t=g.tick,c=cue(g);
  for(const p of g.players){
    if(p.auto)cpu(g,p,c);
    if(g.key==='relayRace'&&t===c.start+89&&p.spent!==c.start)p.chain=0;
    if(g.key==='worms'&&t===c.start+79&&!c.trap&&p.spent!==c.start)p.chain=0;
    if(g.key==='flight'){
      p.vy=Math.min(4,p.vy+.125);
      p.y=clamp(p.y+p.vy,22,177);
      if(p.y===22||p.y===177)p.vy=0;
      if(Math.abs(p.y-band(t))<=lane(p)){
        p.score++;p.hits++;
        if(ring(t)){p.aces++;feedback(g,p,15+3*p.skills[0])}
      }
    }
    if(g.key==='tug'){
      if(p.held&&!p.locked){
        p.force+=(surge(t)?2:1)*(85+3*p.skills[0]);p.score=Math.floor(p.force/100);
        p.grip=Math.max(0,p.grip-(1.4-.06*p.skills[1]));
        if(p.grip<=0){p.locked=true;p.slips++;feedback(g,p,0,'Slip!')}
      }else if(!p.held){
        p.grip=Math.min(100,p.grip+.85+.12*p.skills[1]);
        if(p.grip>=48)p.locked=false;
      }
    }
    if(g.key==='obstacles'&&t===c.hit){
      const h=height(p,t),ace=peak(p)-h<=1+p.skills[2]*.65;
      if(h<(c.tall?26:16))feedback(g,p,0);
      else{
        p.hits++;if(ace)p.aces++;
        const points=75+5*p.skills[0]+(ace?5*p.skills[2]:0)+(c.tall?40:0);
        feedback(g,p,points,ace?'Ace +'+points:null);
      }
    }
  }
  if(++g.tick===limit)finish(g);
}
const teamScore=(g,side)=>g.players.reduce((sum,p)=>sum+(p.team===side?p.score:0),0);
function recap(key,p){
  const aces=p.aces+(p.aces===1?' ace':' aces');
  if(key==='worms')return p.hits+' caught · Best streak '+p.best;
  if(key==='obstacles')return p.hits+'/9 cleared · '+aces;
  if(key==='flight')return (p.hits/TICKS).toFixed(1)+'s in lane · '+p.aces+'/8 rings';
  if(key==='relayRace')return p.hits+'/8 passed · '+aces;
  return p.score+' personal · '+p.slips+(p.slips===1?' slip':' slips');
}
function finish(g){
  const scores=g.players.map(p=>g.key==='tug'?teamScore(g,p.team):p.score);
  const rows=g.players.map((p,i)=>{
    const rank=1+scores.filter(x=>x>scores[i]).length,from=p.total;
    const boost=p.boost?2:0,steps=5-rank+boost;
    const bounce=!g.free&&spring(from+steps)?2:0;
    // Only a direct landing collects a prize. Spring jumps never chain.
    const pickup=g.round+1<g.order.length&&feather(from+steps);
    if(pickup)p.feathers++;
    p.total+=g.free?scores[i]:steps+bounce;
    p.held=false;
    if(rank===1)p.wins++;
    return {id:i,from,rank,boost,bounce,pickup,steps,score:scores[i],total:p.total,auto:p.auto,detail:recap(g.key,p)};
  });
  g.history.push({key:g.key,rows});
  g.phase=g.round+1===g.order.length?'final':'result';
}
function advance(g,ticks){
  for(let i=0;i<ticks&&g.phase==='play';i++)step(g);
}
function next(g){
  if(g.phase!=='result')return;
  g.round++;prepare(g);
}
C.carnival={events,keys,TICKS,seconds,limit,slots,spring,feather,create,ratings,control,toggle,start,cue,band,lane,ring,target,bull,surge,height,baton,input,advance,next,teamScore};
})();
