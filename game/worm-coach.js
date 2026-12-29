// Coaching pauses at every whistle. The animation is a replay of a settled
// call, so skipping it or leaving the dialog never rolls another outcome.
(() => {
'use strict';
const C=CTL,U=C.ui,W=C.worms,G=C.wormGarden,{esc,btn,icon,skillIcon}=U;
const popup=document.getElementById('popup');
const labels={dig:'Dig',tug:'Tug',steal:'Steal',bank:'Bank'};
const medals=['Gold','Silver','Bronze','4th place'];
let view,practice=0;
const alive=v=>v&&popup.open&&v.canvas.isConnected;
const name=(e,i)=>esc(U.s.birds[e.field[i].id].name);
const shirt=i=>'<b class="wwSeat" style="background:'+G.shirts[i]+'">'+(i+1)+'</b>';
const statLine=values=>values.map((v,k)=>skillIcon(k,15)+' '+v).join(' ');
function medalCase(){
  const {medals:counts,best}=W.records(U.s);
  return '<div class="wwMedals">'+icon('medal',19)+counts.map((n,i)=>medals[i]+' '+n).join(' · ')+
    (best?'<span>Best · '+esc(best.name)+' '+best.score+'</span>':'')+'</div>';
}
function rules(){
  return '<details class="wwRules"><summary>Field guide &amp; scoring</summary>'+
    '<p><b>Six calls.</b> All four chickens move together. Read the rivals’ plans before you call. Most points wins. Tied scores share a place.</p>'+
    '<p><b>Dig</b> for 2–4 points using Forage. <b>Tug</b> for the big worm in the middle. Gold is worth 5, pink is worth 4. Only the strongest pull wins. Forage counts twice and Dash once, plus luck.</p>'+
    '<p><b>Steal</b> up to 4 points from the biggest exposed load. Dash helps you steal and Flair helps you dodge. Faster thieves have an edge. Only worms already carried at the start can be stolen.</p>'+
    '<p><b>Bank</b> to protect your entire load before thieves strike. Carry up to 8 points. Every 3 carried costs 1 Dash and 1 defense. At the final whistle all remaining worms go into the baskets.</p>'+
    '<p>Ratings use muddy ground and opening skills at entry. Enter Worm Wars once per season. Gold earns 5 prestige, silver 3 and bronze 1. Finish before the last lineup lock. Practice costs nothing, earns no rewards and ends when you leave.</p></details>';
}
function lobby(e){
  const s=U.s,id=e.field[0].id;
  const choices=U.me().roster.map(k=>{
    const b=s.birds[k];
    return btn('olympics:'+k,C.chicken(b)+'<span><strong>'+esc(b.name)+'</strong><small>'+b.pep+' Pep</small><small>'+statLine(W.stats(b))+'</small></span>',
      k===id?'gold':'outline',false,b.name+' · '+b.pep+' Pep · '+W.stats(b).map((x,j)=>C.skills[j]+' '+x).join(', ')+(k===id?' · Selected':''));
  }).join('');
  return U.olympicTip('worms')+
    '<div class="wwPick">'+choices+'</div>'+U.olympicEntry('worms',[id],'wormEnter:'+id,'wormPractice:'+id)+medalCase();
}
function intent(v,i){
  const p=v.state.plan;
  if(!i)return 'Your call';
  if(p.orders[i]!=='steal')return labels[p.orders[i]];
  return p.targets[i]===0?'<b class="mwAlarm">Raiding you!</b>':'Steal from #'+(p.targets[i]+1);
}
// One cap for each seat, in the corner nearest its clearing.
function caps(v){
  const {event:e,state:r,playing}=v,last=r.history.at(-1),table=playing&&!v.still?last.before:r.table;
  return '<div class="mwSides mwCorners wwScores">'+[1,2,0,3].map(i=>'<div class="mwSide wwScore'+(i?' theirs':' wwYou')+'" style="--edge-of:'+G.shirts[i]+'"><div>'+
      (i?'#'+(i+1)+' · ':'You · ')+name(e,i)+'</div><div class="wwPoints"><span>Bank <b>'+table[i].bank+'</b></span><span>Load <b>'+table[i].load+'</b></span></div>'+
      '<small>'+(playing?labels[last.plays[i].action]:intent(v,i))+'</small></div>').join('')+'</div>';
}
function score(v){
  const {event:e,state:r}=v,order=[0,1,2,3].sort((i,j)=>r.places[i]-r.places[j]);
  return '<div class="ocScores">'+order.map(i=>'<div class="wwScore '+(!i?'wwYou':'')+'"><div>'+shirt(i)+'<b>'+(i?'':'You · ')+name(e,i)+'</b></div>'+
      '<small>'+medals[r.places[i]-1]+' · '+r.table[i].bank+' points</small></div>').join('')+'</div>';
}
function recap(e,t,i){
  const p=t.plays[i],who=name(e,i);
  let line;
  if(p.action==='dig')line='dug up '+p.gain;
  if(p.action==='bank')line='banked '+p.deposit+(t.plays.some(q=>q.target===i)?' and blocked a raid':'');
  if(p.action==='tug')line=p.gain?'won the '+(t.value===5?'golden ':'')+'worm for '+p.gain:'lost the tug to '+name(e,t.tug[0]);
  if(p.action==='steal')line=p.gain?'stole '+p.gain+' from '+name(e,p.target):'missed a steal on '+name(e,p.target)+(p.blocked?' (banked)':'');
  return who+' '+line+(p.lost?' but lost '+p.lost+' to a raid':'')+'.';
}
function outcome(t){
  const {action,gain,deposit,lost}=t.plays[0];
  return (action==='bank'?'You bank '+deposit:action==='dig'?'You dig up '+gain:
    action==='tug'?gain?'You win the worm':'The worm gets away':gain?'You steal '+gain:'You miss')+(lost?' · −'+lost:'');
}
function log(v){
  const {state:r,event:e}=v;
  return '<details class="wwRules wwLog"><summary>Teams, rounds &amp; replays</summary>'+
    e.field.map(({skills,owner},i)=>'<div class="wwTeam">'+shirt(i)+' '+name(e,i)+' · '+U.oname(owner)+' <span>'+statLine(skills)+'</span></div>').join('')+
    r.history.map((t,j)=>'<div class="ocLogHead"><b>Round '+(j+1)+' · '+labels[t.plays[0].action]+'</b>'+
      btn('wormReplay:'+j,U.prefs.calm?'View round':'Replay','outline')+'</div><p>'+
      t.plays.map((p,i)=>recap(e,t,i)).join(' ')+'</p>').join('')+'</details>';
}
const acts=['bank','dig','tug','steal'];
function choices(v){
  const {event:e,state:r}=v,{plan,table}=r,own=table[0],mark=plan.targets[0],space=W.capacity-own.load,skill=e.field[0].skills[1];
  const foes=plan.orders.filter(c=>c==='tug').length,threat=plan.orders.some((c,i)=>c==='steal'&&plan.targets[i]===0);
  const loot=mark==null?0:Math.min(space,4,table[mark].load),worm=Math.min(space,plan.value);
  const all={
    bank:{big:own.load?'+'+own.load:'',small:own.load?threat?'Blocks the raid':'Keeps it safe':'Empty load',worth:own.load+(threat&&own.load?2:0)},
    dig:{big:space?digRange(space,skill):'Full',small:space?'Your patch':'Bank first',worth:space?(W.digPoints(skill,0,space)+W.digPoints(skill,6,space))/2:0},
    tug:{big:space?'+'+worm:'Full',small:space?foes?foes+' rival'+(foes===1?'':'s'):'Nobody else':'Bank first',worth:worm/(1+foes*.6)},
    steal:{big:!space?'Full':loot?'+'+loot:'',small:!space?'Bank first':mark==null?'No target':'From #'+(mark+1),worth:loot*.75}
  };
  for(const k of acts)all[k].legal=plan.legal.includes(k);
  return {all,threat,space};
}
const locked=v=>!v.event.practice&&(U.s.phase!=='yard'||U.readonly||U.stale);
function result(v){
  const {event:e,state:r}=v,previous=r.history.at(-1),place=r.places[0],tied=r.places.filter(p=>p===place).length>1;
  const blocked=r.history.flatMap(t=>t.plays).filter(p=>p.target===0&&p.blocked).length;
  const lost=r.history.reduce((sum,t)=>sum+t.plays[0].lost,0);
  const finalLoad=r.table[0].bank-previous.before[0].bank-previous.plays[0].deposit;
  return '<div class="wwResult">'+icon('award',23)+(tied?'Joint ':'')+medals[place-1]+' · '+r.table[0].bank+' points'+
    (e.practice?' · Practice':place<4?' · +'+W.awards[place-1]+' prestige':'')+'</div>'+
    '<div class="wwFoot">Raids blocked&nbsp;'+blocked+' · Lost to raids&nbsp;'+lost+' · Auto-banked&nbsp;'+finalLoad+'</div>'+score(v)+'<div class="wwButtons">'+
    btn('olympics:'+e.field[0].id,e.practice?'Practice again':'Try practice','outline')+btn('close','Done','green')+'</div>'+medalCase();
}
function coaching(v){
  const {event:e,state:r,playing}=v,previous=r.history.at(-1);
  if(playing){
    const {action,target}=previous.plays[0],bird=name(e,0);
    v.intro=action==='steal'?bird+' races after '+name(e,target):
      action==='tug'?bird+' pulls for the '+(previous.value===5?'golden':'pink')+' worm':
      action==='bank'?bird+' heads for the basket':bird+' scratches through the soil';
    return caps(v)+U.clipPanel(v,v.intro,labels[action]+'!','wormSkip','Back to rounds');
  }
  if(locked(v))return caps(v)+'<div class="wwFoot mwFoot">'+(U.stale?'Reload the latest save to continue.':U.readonly?'This tab is read-only.':U.s.day===8?'Medal event closed for this season.':'Resume before the next lineup lock.')+
    btn('olympics:'+e.field[0].id,'Try practice','outline')+'</div>';
  const {all,threat,space}=v.choices,last=previous?recap(e,previous,0):'';
  const tip=!space?'Full load! Bank now.':threat?'A raid is coming. Bank to block it.':e.orders.length===W.rounds-1?'Last call. Every load is banked after this.':'';
  return caps(v)+'<div class="mwCalls wwOrders">'+acts.map(k=>{
    const {big,small,legal}=all[k];
    return btn('wormCall:'+k,(legal?'<b>'+labels[k]+'</b><strong>'+big+'</strong>':'<strong>'+labels[k]+'</strong>')+'<small>'+small+'</small>','mwCall',!legal,labels[k]+' · '+(legal?big+' · ':'')+small);
  }).join('')+'</div>'+
    '<div class="wwFoot mwFoot" role="status">'+(tip||last||'Trails show what the rivals will do.')+'<small>'+(tip&&last?last+' · ':'Carry up to '+W.capacity+' · ')+(e.practice?'Practice':'Saved')+'</small></div>';
}
function digRange(space,skill){
  const lo=W.digPoints(skill,0,space),hi=W.digPoints(skill,6,space);
  return '+'+lo+(hi===lo?'':'–'+hi);
}
function show(entry,lobbyOpen=false,animate=false,round){
  const replay=round!=null,still=replay&&U.prefs.calm;
  const event=replay?{...entry,orders:entry.orders.slice(0,round+1)}:entry;
  const state=W.replay(U.s,event);
  const playing=replay||animate&&!U.prefs.calm&&!U.prefs.instant;
  const v=view={event,entry,state,replay,still,playing,lobbyOpen,elapsed:0};
  const final=state.done&&!playing;
  const n=event.orders.length+(playing?0:1);
  const value=playing?state.history.at(-1).value:state.plan?.value;
  const headline=lobbyOpen?'Four farms':final?'Podium':(replay?'Replay · Round ':event.practice?'Practice · Round ':'Round ')+n+' / '+W.rounds;
  v.choices=state.plan&&!lobbyOpen&&!playing?choices(v):null;
  v.canvas=U.mownDialog({cls:'ww',mode:lobbyOpen?'pick':final?'done':playing?'play':'coach',key:'wormWars',headline,
    label:'Worm Wars · '+headline+' · Your chicken starts at the bottom left. Dotted trails show the rivals’ plans',
    field:lobbyOpen||final?'':coaching(v),sheet:lobbyOpen?lobby(event):final?result(v):'',more:playing?'':(lobbyOpen?'':log(v))+rules(),entry:event,at:n-1,of:W.rounds,replay});
  v.value=value;
  if(playing&&!replay&&state.done){
    const most=Math.max(1,...state.table.map(row=>row.bank));
    v.ending=()=>U.tallyRows(event,state.places,i=>[state.table[i].bank/most,f=>String(Math.round(state.table[i].bank*f))]);
  }
  // Thinking about a call shows where it would take her.
  for(const b of popup.querySelectorAll('.wwOrders button:enabled')){
    b.onfocus=b.onpointerenter=()=>{v.peek=b.dataset.do.split(':')[1];U.olympics.refresh?.()};
  }
  const active=popup.querySelector(lobbyOpen?'[data-do="olympics:'+event.field[0].id+'"]':playing?'[data-do="wormSkip"]':final?'[data-do="close"]':'[data-do="wormCall:dig"]:enabled')||popup.querySelector('.wwOrders button:enabled');
  (active||popup.querySelector('[data-do="close"]')).focus({preventScroll:true});
  if(!lobbyOpen&&!playing)C.a11y?.announce('Worm Wars · '+headline+' · '+(popup.querySelector('.wwResult,.wwFoot')?.textContent||'')+
    (final?'':' · '+[1,2,3].map(i=>name(event,i)+': '+intent(v,i).replace(/<[^>]+>/g,'')).join(' · ')));
  U.playClip('worms',v,2900,paint,finish,80);
}
function paint(v){
  const turn=v.playing?v.state.history.at(-1):null;
  const phase=v.still ? .68 : v.phase;
  if(turn){
    const result=phase>=.65,automatic=result&&v.state.done&&phase<.94&&!v.still;
    if(v.result!==result||v.automatic!==automatic){
      v.automatic=automatic;
      popup.querySelector('.wwTicker').innerHTML=result?recap(v.event,turn,0):v.intro;
      popup.querySelector('.wwSkip span').textContent=result?outcome(turn):labels[turn.plays[0].action]+'!';
      v.table=automatic?turn.table.map((row,i)=>{
        const bank=turn.before[i].bank+turn.plays[i].deposit;
        return {bank,load:row.bank-bank};
      }):result?turn.table:turn.before;
      popup.querySelectorAll('.wwPoints').forEach((row,i)=>{
        const cells=row.querySelectorAll('b');
        cells[0].textContent=v.table[i].bank;cells[1].textContent=v.table[i].load;
      });
    }
    v.result=result;
  }
  v.actors=G.paint(v.canvas,{field:v.event.field,value:v.value,turn,phase,time:v.elapsed/1000,places:v.state.done&&!v.playing?v.state.places:null,
    table:v.state.table,select:v.lobbyOpen,plan:v.choices&&v.state.plan,peek:v.peek,options:v.choices?.all});
}
// The last call ends the event, whether or not anybody watched it happen.
function ride(v){
  if(v.replay||!v.state.done)return;
  U.coachHome('worms',v.event,v.state.places,i=>{const n=Math.abs(v.state.table[i].bank-v.state.table[0].bank);return n+(n===1?' point':' points')});
}
function finish(v){
  show(v.entry);ride(v);
  if(v.replay){
    const log=popup.querySelector('.wwLog');
    log.open=true;
    log.querySelector('[data-do="wormReplay:'+(v.event.orders.length-1)+'"]').focus();
  }
}
function open(id){
  const s=U.s,o=U.me();
  if(!id&&s.board?.worms)return show(s.board.worms);
  const bird=o.roster.includes(id)?id:o.roster.find(k=>s.birds[k].pep)||o.roster[0];
  show(W.draw(s,bird),true);
}
async function act(action,key,commit){
  const v=view;
  if(!alive(v))return;
  if(action==='wormSkip')return finish(v);
  if(action==='wormReplay'&&v.state.history[+key])return show(v.entry,false,false,+key);
  if(action==='wormPractice')return show(W.draw(U.s,+key,++practice));
  if(action==='wormEnter'){
    if(U.s.phase!=='yard'||U.readonly||U.stale)return;
    await commit('wormEnter',{bird:+key});
    if(alive(v))show(U.s.board.worms);
    return;
  }
  const e=v.event;
  if(!v.state.plan?.legal.includes(key)||v.playing||v.lobbyOpen)return;
  const called=entry=>{show(entry,false,true);if(!view.playing)ride(view)};
  if(e.practice)return called({...e,orders:[...e.orders,key]});
  if(U.s.phase!=='yard'||U.readonly||U.stale)return;
  await commit('wormCall',{call:key,round:e.orders.length});
  if(alive(v))called(U.s.board.worms);
}
function describe(){
  const v=view;
  if(!alive(v))return;
  const {event:e,state:r}=v;
  return {event:'Worm Wars',practice:!!e.practice,mode:v.lobbyOpen?'selection':v.replay?'replay':v.playing?'playing':r.done?'results':'coach',
    calls:e.orders,round:Math.min(W.rounds,e.orders.length+Number(!v.playing)),rounds:W.rounds,capacity:W.capacity,
    field:e.field.map((b,i)=>({...b,name:U.s.birds[b.id].name,seat:i+1})),table:v.table||r.table,
    plan:!v.lobbyOpen&&!v.playing?r.plan:null,places:r.done&&!v.playing?r.places:null,
    coordinates:'Field units, x right and y down. Targets are zero-based field indexes.',actors:v.actors};
}
popup.addEventListener('close',()=>{
  if(popup.open||!view)return;
  // Committing entry or prestige redraws the yard, replacing the opener.
  if(view.canvas.isConnected&&document.activeElement===document.body){
    document.querySelector('#app [data-do="olympics"]')?.focus({preventScroll:true});
  }
  view=null;
});
U.wormCoach={open,act,describe};
})();
