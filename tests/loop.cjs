// A reproducible opening-season baseline for tuning. This is scripted play.
// Pick the most rested starter (first band on ties), skip drills and sales.
// Hold through two heats and whistle only to break a tie. Never read a
// future roll or rival tactic. Count impact after the final heat settles.
'use strict';
const assert=require('node:assert/strict');
for(const f of ['engine','birds','market','planner'])require('../game/'+f+'.js');
const C=CTL,n=Number(process.argv[2]||500);
const result={farms:n,matches:0,wins:0,openingWins:0,live:0,whistles:0,decisive:0,
  losses:0,lossesWithNewSkill:0,farmsWithRosette:0,bothStarters:0,firstAwardByDay:Array(8).fill(0)};
for(let i=0;i<n;i++){
  const s=C.create('First summer '+i),o=s.owners[0];
  const run=(type,params)=>C.transact(s,{type,...params});
  let first=0;
  for(let d=1;d<=8;d++){
    const bird=o.roster.slice().sort((a,b)=>s.birds[b].pep-s.birds[a].pep||a-b)[0];
    run('lock',{plan:{bird,bank:[]}});
    let tactic=-1;
    if(s.birds[bird].pep>=3){
      result.live++;
      run('hold',{heat:0});run('hold',{heat:1});
      if(C.liveRace(s).score===1)tactic=2;
    }
    run('compete',{tactic});
    result.matches++;
    const m=C.recordFor(s,s.last);
    if(tactic===2){
      result.whistles++;
      if(C.callImpact(m).decisive)result.decisive++;
    }
    if(!m.winner){
      result.wins++;
      if(d===1)result.openingWins++;
    }else{
      result.losses++;
      if(C.seasonMarks(s).get(bird)?.days.includes(d))result.lossesWithNewSkill++;
    }
    if(!first&&s.birds[bird].rosettes?.length)first=d;
    run('next');
    if(s.phase==='sell'){
      run('list',{list:null});run('settle',{bid:null});run('leave');
    }
  }
  if(first){
    result.farmsWithRosette++;
    result.firstAwardByDay[first-1]++;
  }
  if(o.roster.every(id=>s.birds[id].rosettes?.length))result.bothStarters++;
}
assert.equal(result.matches,8*n);
assert.equal(result.wins+result.losses,result.matches);
assert.equal(result.firstAwardByDay[0],0);
console.log(result);
