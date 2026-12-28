// Re-score a finished fixture from the player's lane. The only current bird
// property used here is breed, which is fixed at hatch. Training, Pep, form
// and even the personality can have changed before a pinned replay is opened.
(()=>{
'use strict';
const C=globalThis.CTL;
function analyse(m,birds){
  if(!m||m.exhibition||m.tournament||m.a&&m.b||!m.ratings||!m.energy||!m.runs)return null;
  const me=Number(m.a!==0),them=1-me,course=C.courses[m.course];
  if(!course||!birds?.[me]||!birds?.[them])return null;
  const at=me?m.wb:m.wa,rivalAt=me?m.wa:m.wb,mode=m.signal||0,rivalMode=m.rivalSignal||0;
  const rules=m.rules||1,{signature}=C.callRules[rules];
  const pep=m.energy[me],starter={breed:birds[me].breed,pep},temper=m.temper?.[me];
  const rolls=m.rolls.map(r=>me?101-r:r),recorded=m.p.map(p=>me?100-p:p);
  // Clockwork moves with its own whistle, Crystal with its opponent's.
  // Other powers stay fixed. Remove a forced activation from the bit mask
  // before deciding whether another Signature call should add its +1.
  function active(j,k,call){
    const breed=birds[j].breed;
    if(j===me&&breed===7||j===them&&breed===9)return call===k;
    if(j===me&&mode===5&&k===at)return m.boosts[k]===signature;
    // The rival planner only forces a dormant ability. A Crystal responding
    // to our whistle was handled above.
    if(j===them&&rivalMode===5&&k===rivalAt)return false;
    if(m.triggers)return !!(m.triggers[j]&(1<<k));
    return C.signatureActive({breed,pep:m.energy[j],run:m.runs[j]},course.heats[k],course.ground,m.energy[j],k);
  }
  function plan(call,signal){
    const heats=course.heats.map((skill,k)=>{
      const power=active(me,k,call),rivalPower=active(them,k,call);
      const mine=C.callPoints(signal,k,call,rivalAt,power,rules);
      const rival=C.callPoints(rivalMode,k,rivalAt,call,rivalPower,rules);
      const a=m.ratings[me][k]+mine+Number(power)-Number(active(me,k,at));
      const b=m.ratings[them][k]+rival+Number(rivalPower)-Number(active(them,k,at));
      const odds=C.heatChance(a,b,m.runs[me],m.runs[them],rules);
      return {skill,odds,roll:rolls[k],won:rolls[k]<=odds,mine,rival,power,rivalPower};
    });
    const spent=temper==null?null:Math.min(pep,C.signalCost(starter,call,heats[call]?.won,signal,temper));
    const wins=heats.filter(h=>h.won).length;
    const chance=C.majority(heats.map(h=>h.odds));
    const name=call<0?'Coast':C.signals[signal][0];
    return {call,signal,name,heats,wins,chance,spent};
  }
  const coast=plan(-1,0),plans=[coast];
  for(let k=0;k<3;k++)for(let n=0;n<C.signals.length;n++){
    if(!C.canSignal(starter,k,n))continue;
    // At the live gate Counter is unavailable once the rival has called.
    if(n===4&&(m.energy[them]<3||rivalAt>=0&&rivalAt<k))continue;
    plans.push(plan(k,n));
  }
  const actual=plans.find(p=>p.call===at&&p.signal===mode)??plan(at,mode);
  // Incomplete or older records still have the original heat log. Never
  // present a speculative comparison if we can't reproduce the saved odds.
  if(actual.heats.some((h,i)=>h.odds!==recorded[i])||
     m.coast!=null&&coast.heats[at]?.odds!==m.coast||
     m.coastWins!=null&&coast.wins!==m.coastWins)return null;
  const changes=actual.heats.map((h,i)=>Number(h.won)-Number(coast.heats[i].won));
  const others=plans.filter(p=>p!==actual);
  // Prefer a win on the recorded rolls, then a cheaper way to keep the
  // score, then a stronger chance against that same rival plan.
  const betterOdds=(a,b)=>b.chance-a.chance||a.spent-b.spent||b.wins-a.wins;
  const win=actual.wins<2&&others.filter(p=>p.wins>=2).sort(betterOdds)[0];
  const cheaper=others.filter(p=>p.wins>=actual.wins&&p.spent<actual.spent)
    .sort((a,b)=>a.spent-b.spent||betterOdds(a,b))[0];
  const stronger=others.filter(p=>p.wins>=actual.wins&&p.chance>actual.chance+.05).sort(betterOdds)[0];
  const extra=others.filter(p=>p.wins>actual.wins).sort(betterOdds)[0];
  const pick=win||cheaper||stronger||extra;
  const reason=win?'win':cheaper?'save':stronger?'odds':extra?'extra':others.length?'keep':'rest';
  const sample=pick||(at<0?others.sort(betterOdds)[0]:coast);
  return {me,pep,rules,breed:starter.breed,rivalBreed:birds[them].breed,rivalAt,rivalMode,actual,coast,changes,plans,reason,suggested:plans.indexOf(sample)};
}
C.analyseRace=analyse;
})();
