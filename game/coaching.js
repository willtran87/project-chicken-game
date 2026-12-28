// The coach sees finished heats and public odds only. A held heat is saved
// before it plays. No race timer is running while a decision is on screen.
(() => {
'use strict';
const C=CTL,U=C.ui,{btn,esc,icon,skillIcon}=U;
// A spent call can still affect the next heat (Sprint or Focus). Until it
// is observed, show the range over public options for this heat alone.
function gateRange(m,move,signal=0,onlyCalls=false){
  const s=U.s,k=m.heats.length,id=C.opponent(m);
  const x=s.birds[s.lineups[0].bird],y=s.birds[s.lineups[id].bird];
  const shown=m.a?m.wa:m.wb;
  const choices=shown>=0?[[shown,m.rivalSignal||0]]:
    C.possibleCalls(y,s.owners[id].div).filter(([at])=>at===k||!onlyCalls&&at<0);
  const odds=choices.map(([at,sig])=>C.chances(x,y,m.course,move,at,signal,sig)[k]);
  return [Math.min(...odds),Math.max(...odds)];
}
U.gateRange=gateRange;
function callState(m=C.liveRace(U.s)){
  const s=U.s,k=m.heats.length,me=s.birds[s.lineups[0].bird];
  const them=s.birds[s.lineups[C.opponent(m)].bird];
  const used=m.wa>=0||m.wb>=0,ready=them.pep>=3&&!used;
  const won=m.heats.filter(w=>w===0).length;
  return {heat:k+1,entrant:me.name,pep:me.pep,score:[won,k-won],rivalWhistle:used?'spent':ready?'available':'unavailable',
    hold:gateRange(m,-1),whistle:gateRange(m,k),completed:m.heats.map(id=>id===0?'you':'rival')};
}
function odds([low,high]){return low===high?low+'%':low+'–'+high+'%'}
function gatePanel(m){
  const c=C.courses[m.course],g=callState(m),k=g.heat-1,final=k===2;
  const [us,them]=g.score;
  const id=U.s.lineups[0].bird;
  const earned=marks(id).slice();
  m.heats.forEach((winner,i)=>{if(winner===0)earned[c.heats[i]]=U.s.day});
  const close=!earned[c.heats[k]]&&earned.filter(Boolean).length===2;
  const line=close?'Win '+C.skills[c.heats[k]]+' for an All-Rounder!':us===2?'Race won · Go for a sweep?':them===2?(m.day===8?'Race lost · Last heat at the fair':'Race lost · Heats break ties'):
    final?'Winner takes the race':us===1?'One more heat to win':them===1?'Win both to come back':'One whistle · Win two heats';
  const rival={spent:m.rivalSignal?'Rival used '+C.signals[m.rivalSignal][0]:'Rival blew their whistle',available:'Rival can still whistle',unavailable:'Rival must coast'}[g.rivalWhistle];
  const trail=c.heats.map((skill,i)=>{
    const status=i<k?(m.heats[i]===0?'Won':'Lost'):i===k?'Now':C.skills[skill];
    return `<span class="${i===k?'now':i>k?'later':m.heats[i]===0?'mine':'theirs'}">${skillIcon(skill,16)}${i<k?status:C.skills[skill]}${i===k?icon('chevron-right',13):''}</span>`;
  }).join('');
  const entrant=U.s.birds[id];
  const hold=btn(final?'call:-1':'hold:'+k,`<b>${final?'Coast':'Hold'} ${odds(g.hold)}</b>
    <small>${final?C.pepCost(entrant,-1)+' Pep total':'Save whistle'}</small>`,'green');
  const fire=btn('call:'+k,`<b>Whistle ${odds(g.whistle)}</b><small>${C.pepCost(entrant,k)} Pep · 4 on miss</small>`,'gold');
  return `<section class="arena-controls gatePanel" aria-label="Live coaching">
    <div class="gateRead" role="status">
      <div class="legTrail">${trail}</div>
      <h3>${line}</h3>
      <small>${rival} · You have ${g.pep} Pep</small>
    </div>
    <div class="gateActions">
      <div class="callQuestion">Heat ${k+1} odds · ${btn('signals','More calls '+icon('chevron-right',14),'moreCalls')}</div>
      ${hold}${fire}
    </div>
  </section>`;
}
function paintGate(){
  const m=C.liveRace(U.s),c=C.courses[m.course],k=m.heats.length;
  const get=id=>document.getElementById(id);
  get('score').textContent=m.score+' – '+(k-m.score);
  for(let i=0;i<=k;i++)get('heatpip'+i).classList.add(i===k?'active':m.heats[i]===m.a?'win-a':'win-b');
  get('heatlabel').textContent='Heat '+(k+1)+' · '+c.beats[k];
  const world=document.querySelector('main .raceWorld'),tier=Math.floor(U.me().div/2),birds=[U.s.birds[m.x],U.s.birds[m.y]];
  const open=()=>C.racing.live(world,ms=>C.racing.paint(world,m,birds,tier,m.day,k,0,0,0,ms,'intro'));
  if(C.racing.prepare(m.course,tier,m.day,false,open))open();
}
// Win one heat in each discipline over the course of the season. The award
// stays with that bird and has no effect on the economy or future rolls.
function marks(id){return C.seasonMarks(U.s).get(id)?.days||[0,0,0]}
function rosette(b,postRace=false){
  const days=marks(b.id),count=days.filter(Boolean).length;
  const earned=b.rosettes||[],won=earned.some(x=>x.season===U.s.season&&x.day===U.s.day);
  const name=postRace?esc(b.name):'Season '+U.s.season;
  const title=count===3?(won&&postRace?name+' earned the All-Rounder rosette!':name+' · All-Rounder') :
    name+' · All-Rounder '+count+'/3';
  const last=U.s.day===8&&['results','sell','bid','receipt','fair','recap'].includes(U.s.phase);
  const description=count===3?'Won all three skills this season.':last?'Season complete · '+count+' of 3 skills won.':
    count===2?'Win a '+C.skills[days.indexOf(0)]+' heat to earn the rosette.':'Win a heat in each skill this season.';
  const history=!postRace&&earned.length?'<small>Rosettes · '+earned.map(r=>'Season '+r.season+', day '+r.day).join(' · ')+'</small>':'';
  if(!postRace&&b.status!=='active'&&!count&&!earned.length)return '';
  return `<div class="badgeTrack ${count===3?'complete':''}">
    <div><strong>${icon('award',18)}${title}</strong><small>${description}</small>${history}</div>
    <div class="legTrail">${days.map((day,i)=>`<span class="${!day?'later':postRace&&day===U.s.day?'now':'mine'}">
      ${skillIcon(i,15)}${C.skills[i]}${day?icon('check',13):''}</span>`).join('')}</div>
  </div>`;
}
function cabinet(){
  const birds=Object.values(U.s.birds).filter(b=>b.rosettes?.some(r=>r.owner===0));
  const tally=birds.reduce((sum,b)=>sum+b.rosettes.filter(r=>!r.owner).length,0);
  return `<details class="cabinet"><summary>${icon('award',17)} All-Rounder rosettes · ${tally}</summary>
    <p>Win a Dash, Forage and Flair heat with one chicken in a season. The rosette stays with the bird after a transfer.</p>
    ${birds.map(b=>`<div class="row item">${U.named(b)}<small>${b.rosettes.filter(r=>!r.owner).map(r=>'Season '+r.season+', day '+r.day).join(' · ')}</small></div>`).join('')}
    ${U.me().roster.map(k=>`<div class="row item">${U.named(U.s.birds[k])}<small>This season · ${marks(k).filter(Boolean).length}/3</small></div>`).join('')}
  </details>`;
}
function yardStats(b){
  const days=marks(b.id),c=C.courses[U.fixture().course];
  return '<div class="stats">'+C.skills.map((skill,i)=>{
    const value=C.skill(b,i,c.ground),desc=skill+' '+value+' today'+(days[i]?' · Rosette heat won':'');
    return `<div class="${days[i]?'hasMark':''} ${c.heats.includes(i)?'inPlay':''}" title="${desc}">
      ${skillIcon(i,16)}<b>${value}</b><small>${skill}</small>
      ${days[i]?'<span class="visuallyHidden">Heat won this season</span>':''}</div>`;
  }).join('')+'</div>';
}
function impact(m){
  const change=C.callImpact(m);
  if(!change){
    if((m.a===0?m.wa:m.wb)===-1){
      const end=m.after?.[m.a===0?0:1];
      return end>=2&&m.day<8?'Coasted · Fresh legs for tomorrow':'Coasted · No whistle used';
    }
    return '';
  }
  const {heat,coast,boost,roll,flipped,decisive}=change;
  if(m.signal){
    const message=decisive?' won the race':m.winner&&m.coastWins>=2?' cost you the race':' · Heat '+(heat+1);
    const label=m.signal===4?'Counter '+(m.boosts[heat]===C.rulesOf(m).counter[0]?'matched +':'unmatched +')+m.boosts[heat]:C.signals[m.signal][0];
    return label+message+' · '+coast+'% → '+boost+'%';
  }
  const result=decisive?'Your whistle won the race':flipped?'Your whistle won heat '+(heat+1):
    roll<=coast?'Coasting would also have won heat '+(heat+1):'The whistle missed in heat '+(heat+1);
  return result+' · '+coast+'% → '+boost+'%';
}
// Rate the next card with current Pep, terrain and momentum. This is a
// comparison of your own birds. It never looks at unrevealed rival plans.
function scout(s=U.s){
  if(s.day===8)return null;
  const fixture=s.day===7?null:C.matchOf(s.schedule[s.day]);
  const course=C.courses[fixture?fixture.course:6];
  const repeated=course.heats.find((k,i,a)=>a.indexOf(k)!==i);
  const ranked=s.owners[0].roster.map(id=>s.birds[id]).filter(Boolean).map(b=>{
    const values=course.heats.map((k,h)=>C.skill(b,k,course.ground,h));
    const score=5*values.reduce((a,n)=>a+n,0)+3*Math.min(3,b.run);
    return {b,values,score};
  }).sort((a,b)=>b.score-a.score||b.b.pep-a.b.pep);
  if(!ranked.length)return null;
  const {b,values}=ranked[0];
  return {course,bird:b.id,values,repeated,market:s.day===2||s.day===5};
}
function nextCard(){
  const t=scout();
  if(!t)return U.s.day===8?'<div class="nextCard"><div><strong>Fair night · One egg</strong><small>Leave a free perch and '+C.eggCost(U.me())+' spendable coins after the auction to hatch a chick.</small></div></div>':'';
  const b=U.s.birds[t.bird],c=t.course;
  const focus=t.repeated===undefined?'All three skills':C.skills[t.repeated]+' twice';
  const head='Tomorrow · '+c.name+' · '+c.ground;
  const line=esc(b.name)+' · '+t.values.map((n,i)=>skillIcon(c.heats[i],15)+n).join(' ')+' · '+b.pep+' Pep';
  return `<div class="nextCard">
    ${U.birdPic(b)}
    <div><strong>${esc(head)}</strong><small>${focus} · ${line}</small></div>
    ${t.market?'<b>Market first</b>':btn('prepare:'+b.id,'Pick '+esc(b.name)+icon('arrow-right',15),'outline',false,'Advance to the yard with '+b.name+' selected. You can change your pick.')}
  </div>`;
}
function review(m,sheet){
  const b=U.s.birds[m.a===0?m.x:m.y];
  if(!b)return sheet||'';
  return `<section class="raceReview" aria-label="Race review">
    ${sheet||'<div class="callReport">'+icon('flag',16)+impact(m)+'</div>'}
    ${U.progressLine(m,b)}
    ${rosette(b,true)}
    ${nextCard()}
  </section>`;
}
Object.assign(U,{callState,gatePanel,paintGate,rosette,cabinet,yardStats,review,scout});
})();
