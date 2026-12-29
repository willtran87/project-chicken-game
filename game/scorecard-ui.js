// A read-only view of one completed league race. Changing the comparison
// never enters the career command loop, spends Pep or replaces the result.
(()=>{
'use strict';
const C=CTL,U=C.ui,{btn,icon,skillIcon,nicePct}=U;
const score=p=>p.wins+'–'+(3-p.wins);
const label=p=>p.call<0?'Coast':p.name+' in Heat '+(p.call+1);
const signed=v=>v<0?'−'+Math.abs(v):'+'+v;
let review;
function headline({actual:a,coast,changes,reason,rivalAt,rules}){
  if(reason==='rest')return 'Coast was your only option';
  if(a.call<0)return 'You coasted through all three heats';
  const name=a.signal===4?'Counter '+(a.call===rivalAt?'matched +'+C.callRules[rules].counter[0]:'unmatched +'+C.callRules[rules].counter[1]):a.name;
  const gain=changes.indexOf(1),loss=changes.indexOf(-1);
  if(gain>=0&&loss>=0)return name+' won Heat '+(gain+1)+' but cost you Heat '+(loss+1);
  if(loss>=0)return name+' cost you Heat '+(loss+1)+(coast.wins>=2&&a.wins<2?' and the race':'');
  if(gain>=0){
    const heats=changes.map((v,i)=>v?i+1:0).filter(Boolean);
    if(heats.length===1&&coast.wins<2&&a.wins>=2)return name+' won the race in Heat '+(gain+1);
    return name+' turned '+(heats.length>1?'Heats ':'Heat ')+heats.join(' and ')+(coast.wins<2&&a.wins>=2?' and won the race':'');
  }
  return name+' · Same heat winners as coasting';
}
function advice(r){
  const a=r.actual,p=r.plans[r.suggested];
  if(r.reason==='rest')return 'Start with at least 3 Pep to call a heat. A rested bird with 4 Pep can also Sprint.';
  if(r.reason==='keep'){
    if(!r.plans.some(x=>x.wins>=2))return 'No available call wins on these rolls. Try a stronger starter for '+weakSkill(a)+' next time.';
    if(a.wins===3)return 'A sweep. No cheaper plan won all three heats on these rolls.';
    return 'Keep this plan. No alternative improved your odds while keeping the same score or better.';
  }
  if(r.reason==='save')return label(p)+' scores '+score(p)+' on these rolls and saves '+(a.spent-p.spent)+' Pep. Race odds '+nicePct(a.chance)+' → '+nicePct(p.chance)+'.';
  if(r.reason==='odds')return label(p)+' raises your race odds from '+nicePct(a.chance)+' to '+nicePct(p.chance)+' against this rival plan.';
  if(r.reason==='win')return label(p)+' wins '+score(p)+' on these rolls. Race odds '+nicePct(a.chance)+' → '+nicePct(p.chance)+'.';
  return label(p)+' scores '+score(p)+' on these rolls. '+(p.wins<2?'No call wins two heats here.':'That earns an extra heat.');
}
function weakSkill(p){
  const misses=p.heats.filter(h=>!h.won).sort((a,b)=>(a.roll-a.odds)-(b.roll-b.odds));
  return C.skills[misses[0].skill];
}
function note(r,k){
  const h=r.actual.heats[k],c=r.coast.heats[k];
  const own=h.mine<0?'Sprint fatigue '+signed(h.mine):h.mine?(r.actual.call===k?r.actual.name:'Focus carry')+' '+signed(h.mine):'';
  const other=h.rival?(h.rival<0?'fatigue':r.rivalAt===k?C.signals[r.rivalMode][0]:'Focus carry')+' '+signed(h.rival):'';
  const extras=[];
  if(h.power&&!c.power)extras.push(C.breeds[r.breed][0]+' +1');
  if(h.rivalPower&&!c.rivalPower)extras.push('Rival '+C.breeds[r.rivalBreed][0]+' +1');
  if(h.mine===C.callRules[r.rules].signature+1&&r.actual.signal===5)extras.push('power included');
  const calls=[own,other?'Rival '+other:'',...extras].filter(Boolean).join(' · ');
  let verdict;
  if(r.changes[k])verdict=r.changes[k]>0?'Turned a loss into a win':'Turned a win into a loss';
  else if(own)verdict=h.odds===c.odds?'Odds unchanged':h.won?'Won either way':'Lost either way';
  else verdict=h.won?(h.roll===h.odds?'Won on the line':'Won by '+(h.odds-h.roll)):'Short by '+(h.roll-h.odds);
  return {calls:calls||'Both coasted',verdict};
}
function tile(r,h,k){
  const from=r.coast.heats[k].odds,to=h.odds,delta=to-from;
  const {calls,verdict}=note(r,k);
  return '<li class="heatTile '+(r.changes[k]>0?'turned':r.changes[k]<0?'cost':'')+'">'+
    '<div class="heatTop">'+skillIcon(h.skill,17)+'<strong>Heat '+(k+1)+' · '+C.skills[h.skill]+'</strong>'+
      '<b class="heatVerdict '+(h.won?'won':'lost')+'">'+(h.won?'Won':'Lost')+'</b></div>'+
    '<div class="heatNumbers"><b>'+(delta?'<span>'+from+'% → </span>':'')+to+'%</b><span>Roll '+h.roll+'</span></div>'+
    '<div class="heatGauge" aria-hidden="true" style="--common:'+Math.min(from,to)+'%;--change:'+Math.abs(delta)+'%;--roll:'+h.roll+'%">'+
      '<i></i><i class="'+(delta<0?'negative':'')+'"></i><b></b></div>'+
    '<div class="heatCall">'+calls+'</div><div class="heatEffect">'+verdict+'</div></li>';
}
function coachSheet(m,birds){
  const r=review=C.analyseRace(m,birds);
  if(!r)return '';
  const compare=r.suggested<0?'':btn('compareCalls','Compare calls '+icon('chevron-right',15),'outline');
  return '<section class="coachSheet" aria-label="Coaching review">'+
    '<div class="reviewHeading"><h2 class="callReport">'+icon('flag',19)+headline(r)+'</h2>'+
    '<span>Your odds · Coast → Actual &nbsp; <i aria-hidden="true"></i> Roll</span></div>'+
    '<ol class="heatTiles">'+r.actual.heats.map((h,k)=>tile(r,h,k)).join('')+'</ol>'+
    '<div class="coachAdvice"><div><strong>Next time</strong> '+advice(r)+'</div>'+compare+'</div>'+
    '</section>';
}
function compareCalls(){
  const r=review;if(!r)return;
  const a=r.actual;
  const option=(p,i)=>'<option value="'+i+'"'+(i===r.suggested?' selected':'')+'>'+label(p)+
    (p.call>=0?' · '+C.skills[p.heats[p.call].skill]:'')+(p===a?' (actual)':'')+'</option>';
  U.dialog('Compare calls','<section class="callLab">'+
    '<p>Same rival plan, same rolls. Try another call from the start without changing your result.</p>'+
    '<label>Try instead <select id="alternateCall">'+r.plans.map(option).join('')+'</select></label>'+
    '<div id="callComparison" aria-live="polite" aria-atomic="true"></div></section>');
  const select=document.getElementById('alternateCall');
  if(!select)return;
  function update(){
    const p=r.plans[Number(select.value)];if(!p)return;
    const result=h=>'<td class="'+(h.won?'won':'lost')+'">'+(h.won?'Win':'Loss')+' · '+h.odds+'%</td>';
    const row=(name,x,y)=>'<tr><th scope="row">'+name+'</th><td>'+x+'</td><td>'+y+'</td></tr>';
    const power=C.callRules[r.rules],after=n=>n>0?'+'+n:'−'+-n;
    const effect=p.signal===1&&p.call===2?'+'+power.sprint+' in the last heat. No fatigue penalty. Costs 4 Pep.':
      p.call<0?'No call bonus or carryover.':p.signal===4?
      (p.call===r.rivalAt?'Matched the rival call for +'+power.counter[0]+'.':'No rival call in this heat, so Counter adds +'+power.counter[1]+'.'):
      p.signal===5?(p.heats[p.call].mine>power.signature?'The +'+(power.signature+1)+' includes the newly triggered power.':'The power was already active, so Signature adds +'+power.signature+'.'):
      r.rules===C.RULES?C.signals[p.signal][1]:'+'+[power.whistle,power.sprint,power.pace,power.focus][p.signal]+' now'+(p.signal===3?' and '+after(power.carry)+' next heat.':p.signal===1?', '+after(power.tired)+' next heat.':'.');
    const opponent=r.rivalAt<0?'Rival coasted':'Rival used '+C.signals[r.rivalMode][0]+' in Heat '+(r.rivalAt+1);
    const trade=p.chance-a.chance;
    const change=Math.abs(trade)<.05?'Race odds stay the same.':'Race odds '+(trade>0?'rise':'fall')+' by '+Number(Math.abs(trade).toFixed(1))+(Number(Math.abs(trade).toFixed(1))===1?' percentage point.':' percentage points.');
    const reminder=p.signal>0?' Use Coach live → More calls at Heat '+(p.call+1)+'.':'';
    document.getElementById('callComparison').innerHTML=
      '<div class="altEffect">'+effect+'</div>'+
      '<table><thead><tr><th scope="col">Your bird</th><th scope="col">Actual<small>'+label(a)+'</small></th>'+
      '<th scope="col">What if<small>'+label(p)+'</small></th></tr></thead><tbody>'+
      a.heats.map((h,i)=>'<tr class="'+(h.won!==p.heats[i].won?'swing':'')+'"><th scope="row">'+skillIcon(h.skill,15)+' Heat '+(i+1)+
        '<small>'+C.skills[h.skill]+' · Roll '+h.roll+'</small></th>'+result(h)+result(p.heats[i])+'</tr>').join('')+
      row('Score',score(a),score(p))+row('Race odds',nicePct(a.chance),nicePct(p.chance))+
      (p.spent==null?'':row('Pep spent',a.spent,p.spent))+'</tbody></table>'+
      '<p><b>'+opponent+'.</b> '+change+reminder+'</p>'+
      '<small>Win a heat by rolling at or below its odds. Pep spent is measured before Care.</small>';
  }
  select.onchange=update;update();
}
function scorecardStatus(){
  if(!review)return null;
  const {actual,coast,changes,plans,suggested,reason}=review;
  const select=document.querySelector('#popup[open] #alternateCall');
  return {actual,coast,changes,reason,suggested:plans[suggested]||null,comparison:select?plans[select.value]:null};
}
Object.assign(U,{coachSheet,compareCalls,scorecardStatus});
})();
