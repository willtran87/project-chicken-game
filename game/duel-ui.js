// Pass & Play mini championship UI. Ephemeral local state only;
// never writes to career saves, league RNG, or browser storage.
(()=>{
'use strict';
const C=globalThis.CTL,U=C.ui,{btn,icon,esc,skillIcon:skI,qname}=U;
const T=['Red Barn','Blue Barn'],CALLS=[0,1,3],R=C.callRules[C.RULES],MOD={0:'+'+R.whistle,1:'+'+R.sprint+'/−'+-R.tired,3:'+'+R.focus+'/+'+R.carry},GI={Dry:'sun',Mud:'cloud-rain',Neutral:'star'};
let settled=null,d=null,pool=[],stage='idle',locked1=false,draft=null,seq=0;

const D=()=>C.duel,course=i=>C.courses[i]||C.courses[0],brd=b=>C.breeds?.[b.breed||0]||['Classic',''];
const cName=i=>C.signals?.[i]?.[0]||({0:'Whistle',1:'Sprint',3:'Focus'}[i]||'Whistle');
const full=b=>b?{drill:[0,0,0],pep:4,run:0,quirk:0,...C.circuit?.stable?.find(x=>x.id===b.id),...b}:null;
const byId=id=>pool.find(b=>b.id===id)||full(C.circuit?.stable?.find(x=>x.id===id));
const pic=(b,t,r=96)=>C.chicken?.({...full(b),owner:t,scarf:t?5:1},{flip:!!t,resolution:r})||'';
const cView=(i,t=1,day=4)=>U.courseView?.(i,t,day)||'';
const qMod=(b,g)=>({k:Math.floor((b.quirk||0)/2),v:g==='Neutral'?0:((b.quirk||0)%2===0)===(g==='Mud')?1:-1});
const hasId=id=>D().choices(d).some(b=>b.id===id);
const badHeat=(s,h)=>!Number.isInteger(h)||h<0||h>2||(s===3&&h===2);
const q=(s,p)=>typeof document!=='undefined'?(p||document).querySelector(s):null;
const say=t=>C.a11y?.announce?.(t),sgn=n=>(n>0?'+':'−')+Math.abs(n);
const pips=(n,t)=>`<span class="duPips" aria-label="${T[t]} ${n}/2">${[0,1].map(i=>`<i class="${i<n?'lit':''}"></i>`).join('')}</span>`;

function scoreBar(w,r,done,act=-1){
  const mid=done?`Final · ${w[0]}–${w[1]}`:r===2?'Decider':`Round ${r+1}`;
  const side=t=>`<div class="du${t}${act===t||done&&w[t]>=2?' on':''}">${t?pips(w[1],1)+`<b>${T[1]}</b>`:`<b>${T[0]}</b>`+pips(w[0],0)}</div>`;
  return `<div class="duBar" role="status" aria-label="${T[0]} ${w[0]}, ${T[1]} ${w[1]}">${side(0)}<span>${mid}</span>${side(1)}</div>`;
}
function courseBar(idx,r=0){
  const c=course(idx),g=c.ground;
  return `<div class="duTrack${r===2?' nt':''}">${cView(idx,1,r===2?8:4)}<div><header><strong>${esc(c.name)}</strong><span class="duGround g-${g[0]}">${icon(GI[g]||'star',14)} ${g}</span></header><div class="duOrder">${c.heats.map((k,i)=>`<span><b>H${i+1}</b> ${skI(k,14)} ${C.skills[k]}</span>`).join('')}</div></div></div>`;
}
function renderCurtain(){
  const t=d.turn,o=1-t,avail=D().choices(d),used=(d.used?.[t]||[]).slice(0,d.round).map(id=>byId(id)?.name).filter(Boolean);
  const tag=locked1?`${icon('check',15)} First choice locked`:`${icon('flag',15)} Pick 1 of 2 · ${T[t]} first`;
  U.dialog('Pass & Play',`<section class="duBox du${t}">${scoreBar(d.wins,d.round,d.done,t)}${courseBar(d.course,d.round)}
    <div class="duShield"><span class="duTag">${tag}</span><i class="duLock" aria-hidden="true">${icon('lock-keyhole',26)}</i>
      <h3>Pass to ${T[t]}</h3><p>${T[o]}, look away. ${T[t]}, choose your bird and call in secret.</p>
      <small>${avail.length}/${pool.length||6} guests ready${used.length?' · Used: '+esc(used.join(', ')):''}</small>
      ${btn('duoPass',`${icon('eye',18)} I’m ${T[t]} · Choose`,'gold wide primary')}
    </div><details class="duRules"><summary>How to play</summary><p>Win two races to take the cup. Both barns can choose the same bird. Each barn must pick a fresh bird every race. Whistle adds ${R.whistle} to one heat. Sprint adds ${R.sprint}, then costs ${-R.tired} in the next heat. Focus adds ${R.focus} now and ${R.carry} in the next heat. It’s available in heats 1 and 2.</p></details></section>`);
  q('#popup [data-do="duoPass"]')?.focus({preventScroll:true});
}
function tipHtml(b,c,call,sig){
  const br=brd(b),qm=qMod(b,c.ground),qn=qname?.(b)||'';
  const qt=qm.v?`${qn} ${sgn(qm.v)} ${C.skills[qm.k]}`:`${qn||'Ground'} · even`;
  const lit=c.heats.map((k,h)=>C.signatureActive?.(b,k,c.ground,4,h,call,-1)?'heat '+(h+1):'').filter(Boolean);
  const k=c.heats[call],nk=call<2?c.heats[call+1]:-1,eff=C.skill(b,k,c.ground,call,call,-1)+C.boost(sig,call,call,-1,b,k,c.ground);
  const tip=sig===1?(call===2?`Sprint adds ${R.sprint} to ${C.skills[k]} (${eff}) in the last heat.`:`Sprint adds ${R.sprint} to ${C.skills[k]} (${eff}), then costs ${-R.tired} ${C.skills[nk]}.`):
    sig===3?`Focus adds ${R.focus} to ${C.skills[k]} (${eff}), then ${R.carry} to ${C.skills[nk]}.`:
    `Whistle adds ${R.whistle} to ${C.skills[k]} (${eff}) for this heat.`;
  return `<header><b>${esc(b.name)} · ${esc(br[0])}</b><span class="duTrait${qm.v>0?' pos':qm.v<0?' neg':''}">${esc(qt)}</span></header><small>${esc(br[1])}${lit.length?` <b>Active in ${lit.join(', ')}</b>`:''}</small><p>${icon('sparkles',14)}<span>${esc(tip)}</span></p>`;
}
function heatsHtml(b,c,call,sig){
  return `<div class="duHeats" role="group" aria-label="Choose heat">${c.heats.map((k,i)=>{
    const mod=C.boost(sig,i,call,-1,b,k,c.ground),tot=C.skill(b,k,c.ground,i,call,-1)+mod,on=i===call,no=sig===3&&i===2;
    const tag=no?'No Focus H3':on?`${cName(sig)} +${mod}`:mod>0?`Carry +${mod}`:mod<0?'Tired −'+-mod:esc(c.beats[i]);
    return `<button type="button" data-do="duoHeat:${i}" aria-pressed="${on}" class="${on?'on':mod>0?'up':mod<0?'dn':''}" ${no?'disabled':''}><span>${i+1} ${skI(k,14)} ${C.skills[k]}</span><b>${tot}</b><small>${tag}</small></button>`;
  }).join('')}</div>`;
}
function rosterHtml(list,ok,c,t){
  const inP=new Set(c.heats);
  return `<div class="duGrid" role="group" aria-label="Choose runner">${list.map(b=>{
    const can=ok.has(b.id),qm=qMod(b,c.ground);
    return `<button type="button" data-do="duoPick:${b.id}" class="${can?'':'used'}" aria-pressed="false" ${can?'':'disabled'}>${can?'':'<i class="duUsed">Used</i>'}${qm.v&&can?`<i class="duFit ${qm.v>0?'pos':'neg'}" aria-hidden="true">${sgn(qm.v)}</i>`:''}${pic(b,t)}<strong>${esc(b.name)}</strong><small>${esc(brd(b)[0])}</small><div class="duStats">${b.base.map((v,i)=>`<span class="${inP.has(i)?'in':''}">${skI(i,13)}${v}</span>`).join('')}</div></button>`;
  }).join('')}</div>`;
}
function updatePick(){
  const root=d&&draft&&q('#popup .duPick'),b=root&&byId(draft.runner),c=course(d?.course);
  if(!b)return;
  for(const el of root.querySelectorAll('[data-do^="duoPick:"]')){
    const on=el.dataset.do==='duoPick:'+draft.runner;
    el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on));
  }
  for(const el of root.querySelectorAll('[data-do^="duoSignal:"]'))el.setAttribute('aria-pressed',String(el.dataset.do==='duoSignal:'+draft.signal));
  const hb=q('.duHeatOptions',root),was=hb?.contains(document.activeElement),wDo=was?document.activeElement?.dataset?.do:null;
  if(hb){
    hb.innerHTML=heatsHtml(b,c,draft.call,draft.signal);
    if(was)(wDo&&q(`[data-do="${wDo}"]:enabled`,hb)||q('.on',hb))?.focus({preventScroll:true});
  }
  const tipEl=q('.duTip',root);
  if(tipEl)tipEl.innerHTML=tipHtml(b,c,draft.call,draft.signal);
  const lk=q('[data-do="duoLock"]',root);
  if(lk)lk.innerHTML=`${icon(locked1?'flag':'lock-keyhole',18)} Lock ${esc(b.name)}${locked1?' & Race!':' & Pass'}`;
}
function renderPick(){
  const t=d.turn,c=course(d.course),avail=D().choices(d).map(full);
  if(!avail.length)return;
  const ok=new Set(avail.map(b=>b.id)),list=pool.length?pool.slice():avail.slice();
  for(const b of avail)if(!list.some(x=>x.id===b.id))list.push(b);
  if(!draft||!ok.has(draft.runner))draft={runner:avail[0].id,call:0,signal:0};
  U.dialog('Pass & Play · '+T[t],`<section class="duBox duPick du${t}">${scoreBar(d.wins,d.round,d.done,t)}
    <div class="duSecret"><span>${icon('lock-keyhole',15)} <b>${T[t]} · Secret Desk</b></span><small>${locked1?T[1-t]+' locked · Final pick':'Pick 1 of 2 · Hidden'}</small></div>
    ${courseBar(d.course,d.round)}${rosterHtml(list,ok,c,t)}<div class="duTip" aria-live="polite"></div>
    <div class="duSignals" role="group" aria-label="Secret call">${CALLS.map(i=>btn('duoSignal:'+i,`<b>${esc(cName(i))}</b><small>${MOD[i]}</small>`,'outline')).join('')}</div>
    <div class="duHeatOptions"></div>${btn('duoLock','','green wide primary')}</section>`);
  updatePick();
  q(`#popup [data-do="duoPick:${draft.runner}"]`)?.focus({preventScroll:true});
}
const rode=new WeakSet();
function result(m){
  const d=settled;
  if(!m)return '';
  const a=m.a??0,w=d?.wins||[+(m.winner===a),+(m.winner!==a)],done=d?!!d.done:w[0]>=2||w[1]>=2;
  const hi=d?.history?.indexOf(m),r=hi>=0?hi+1:d?.round||1,hist=d?.history?.length?d.history:[m];
  const farms=m.farms||T,c=course(m.course),bs=(m.guestBirds||[]).map(full),ns=m.names||bs.map((b,i)=>b?.name||T[i]);
  const sc=m.score??m.heats.filter(v=>v===a).length,wi=+(m.winner!==a),ci=w[0]>=2?0:w[1]>=2?1:wi;
  const cTag=(s,at)=>at>=0?`${cName(s||0)} in heat ${at+1}`:'Coast';
  const title=done?`${esc(farms[ci])} wins the series!`:`${esc(farms[wi])} takes Round ${r}!`;
  const sub=done?(Math.min(w[0],w[1])?'2–1 thriller':'2–0 sweep')+' · Best of 3':w[0]===w[1]?'Tied 1–1 · Decider next!':`${esc(farms[+(w[1]>w[0])])} leads 1–0 · First to 2`;
  const side=(i,s,at)=>`<div class="du${i}${wi===i?' won':''}">${pic(bs[i],i,128)}<b>${esc(ns[i])}</b><small>${esc(farms[i])} · ${esc(cTag(s,at))}</small></div>`;
  const scene=`<div class="duMatch${m.day===8?' nt':''}">${cView(m.course,m.tier??1,m.day??4)}${side(0,m.signal,m.wa)}<div class="duCenter"><small>R${r} · ${c.ground}</small><h3>${sc}–${3-sc}</h3><small>${esc(c.name)}</small></div>${side(1,m.rivalSignal,m.wb)}</div>`;
  const rate=(i,h,k)=>{
    const b=bs[i],f=bs[1-i],at=i?m.wb:m.wa,ot=i?m.wa:m.wb,dm=b?C.boost((i?m.rivalSignal:m.signal)||0,h,at,ot,b,k,c.ground,f):0;
    return [(m.ratings?.[i]?.[h]??(b?C.skill(b,k,c.ground,h,at,ot,f):0))+dm,dm];
  };
  const heats=`<div class="duHeats" role="group" aria-label="Heat results">${c.heats.map((k,i)=>{
    const w0=m.heats[i]===a,[e0,m0]=rate(0,i,k),[e1,m1]=rate(1,i,k);
    const ms=[m0?'R'+sgn(m0):'',m1?'B'+sgn(m1):''].filter(Boolean).join(' ');
    return `<div class="du${w0?0:1}"><span>${skI(k,15)} ${C.skills[k]}${Math.abs(m.p[i]-m.rolls[i])<=2?' · Photo':''}</span><b>${e0} vs ${e1}</b><small class="duWho">${icon('check',14)} ${ns[0]===ns[1]?(w0?'Red':'Blue'):esc(ns[w0?0:1])}</small><small>Red ${m.p[i]}% · Roll ${m.rolls[i]}${ms?'<br>'+ms:''}</small></div>`;
  }).join('')}</div>`;
  const nc=!done&&d&&C.courses[d.course]?C.courses[d.course]:null;
  const next=nc?`<div class="duNext"><b>Next · R${d.round+1}</b><span>${esc(nc.name)} (${nc.ground}) · ${nc.heats.map(k=>C.skills[k]).join('/')}</span><small>${T[d.turn]} first</small></div>`:'';
  const log=hist.length>1||done?`<div class="duLog" aria-label="Rounds">${hist.map((h,i)=>`<div class="du${+(h.winner!==(h.a??0))}"><b>R${i+1}</b><span>${esc(h.names?.[0]||'Red')} <b>${h.score}–${3-h.score}</b> ${esc(h.names?.[1]||'Blue')}</span><small>${esc(C.courses[h.course]?.name||'')}</small></div>`).join('')}</div>`:'';
  if(done&&d&&m===d.history.at(-1)&&!rode.has(m)){
    // The birds who lost for the other barn take the weight.
    rode.add(m);
    const of=i=>hist.map(h=>full(h.guestBirds[i])).filter((b,k,all)=>b.id!==star.id&&all.findIndex(o=>o.id===b.id)===k),star=bs[ci];
    U.ending={win:[star],beaten:of(1-ci).reverse(),medals:false,title:farms[ci]+' wins',line:'The series ends '+Math.max(...w)+' – '+Math.min(...w),
      note:(m.names?.[ci]||star.name)+' won the last race, on '+c.name+'.',next:['Rematch',()=>q('[data-do=duoNew]')?.click()],more:['See the races']};
  }
  const ctrls=`<div class="duActions">${!done?btn('duoNext',`Next round ${icon('arrow-right',17)}`,'gold primary'):btn('duoNew',`${icon('rotate-ccw',17)} Rematch`,'gold primary')}${!U.prefs?.calm?btn('duoReplay',`${icon('circle-play',17)} Replay`,'outline'):''}${!done?btn('duoNew',`${icon('rotate-ccw',16)} New series`,'outline'):''}${btn('continue',U.quickGuest?'Title screen':'Back to the farm','green')}</div>`;
  return `<section class="duBox duRes" aria-label="Pass and Play result"><div class="duWin du${done?ci:wi}">${icon(done?'crown':'trophy',32)}<div><h2>${title}</h2><small>${sub}</small></div></div>${scoreBar(w,r-1,done,done?ci:wi)}${scene}${heats}${next}${log}${ctrls}</section>`;
}
const toCurtain=()=>{locked1=false;draft=null;stage='curtain';renderCurtain()};
function open(seed){d=D().create(seed||'duel-'+Date.now().toString(36)+'-'+(++seq));pool=D().choices(d).map(full);toCurtain()}
function action(act,id){
  const n=Number(id);
  if(act==='duoNew'){open();return}
  if(act==='duoNext'){if(!settled)open();else if(!settled.done){d=typeof structuredClone==='function'?structuredClone(settled):JSON.parse(JSON.stringify(settled));toCurtain()}return}
  if(!d||d.done)return;
  if(act==='duoPass'){if(stage==='curtain'){stage='pick';draft=null;renderPick()}return}
  if(stage!=='pick'||!draft)return;
  if(act==='duoPick'){if(!hasId(n))return;draft.runner=n;updatePick();const b=byId(n);if(b)say('Selected '+b.name);return}
  if(act==='duoSignal'){if(!CALLS.includes(n))return;draft.signal=n;if(n===3&&draft.call===2)draft.call=1;updatePick();say(cName(n)+(n===3?' · H3 locked':''));return}
  if(act==='duoHeat'){if(badHeat(draft.signal,n))return;draft.call=n;updatePick();return}
  if(act==='duoLock'){
    if(!hasId(draft.runner)||!CALLS.includes(draft.signal)||badHeat(draft.signal,draft.call))return;
    const pick={runner:draft.runner,call:draft.call,signal:draft.signal};draft=null;
    const m=D().lock(d,pick);
    if(!m){locked1=true;stage='curtain';renderCurtain();say(`${T[1-d.turn]} locked. Pass to ${T[d.turn]}.`);return}
    settled=d;locked1=false;stage=d.done?'done':'result';
    const pop=q('#popup');if(pop?.open&&pop.close)pop.close();
    return m;
  }
}
// Plain JSON public state for tests. Never leaks unrevealed picks before both lock.
function summary(draftOpen=!!q('#popup[open] .duBox'),current=d){
  const d=draftOpen?current:settled;
  if(!d)return null;
  const c=C.courses[d.course];
  return {
    open:draftOpen,stage:draftOpen?stage:d.done?'done':'result',round:d.round,turn:d.turn,team:T[d.turn],locked:draftOpen&&locked1?1:0,
    wins:[d.wins[0],d.wins[1]],used:[(d.used?.[0]||[]).slice(0,d.round),(d.used?.[1]||[]).slice(0,d.round)],
    course:d.course,courseName:c?.name||'',ground:c?.ground||'',done:Boolean(d.done),champion:d.done?(d.wins[0]>=2?0:1):null,
    history:(d.history||[]).map(h=>({course:h.course,score:h.score,winner:h.winner,names:h.names?h.names.slice():[]}))
  };
}
U.duel={open,action,result,summary};
})();
