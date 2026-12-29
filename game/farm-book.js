// All farm-book actions go through the same saved career commands as the yard.
(() => {
'use strict';
const C=CTL,U=C.ui,{esc,btn,coin,icon,skillIcon,birdPic,me,crest,named}=U;
const breed=b=>C.breeds[b.breed||0],role=b=>C.builds[b.build||0],manner=b=>C.moods[C.mood(b)];
const names=['Flock','Types','Rivals','Projects'];
function traits(b){
  return [b.breed?breed(b)[0]:'',b.build?role(b)[0]:'',C.mood(b)?manner(b)[0]:''].filter(Boolean).join(' · ');
}
function traitsCard(b){
  const habits=(b.habits||'').split('').map(k=>C.habitNames[k]).join(' → ');
  return `<section class="bioTraits">
    <div><b>${breed(b)[0]} chicken</b> ${breed(b)[1]}</div>
    ${b.knack===undefined?'':'<div><b>Born talent</b> +1 '+C.skills[b.knack]+'. Chicks don’t inherit it.</div>'}
    <div><b>${role(b)[0]}</b> ${role(b)[1]}</div>
    <div><b>${manner(b)[0]}</b> ${manner(b)[1]}</div>
    ${C.mood(b)?'<small>'+esc(b.name)+' '+({W:'paws the chalk whenever you lift the whistle.',C:'watches the inside lane and lets the pack rush ahead.',D:'pecks at every practice marker, even on rest days.'})[C.mood(b)]+'</small>':''}
    <small>Recent habits · ${habits||'First day out'}</small>
  </section>`;
}
function flockPage(id){
  const s=U.s,o=me(),b=s.birds[o.roster.includes(id)?id:o.roster.includes(U.plan.bird)?U.plan.bird:o.roster[0]];
  if(!b)return '<p class="notice">No active chickens in your flock.</p>';
  const yard=s.phase==='yard';
  return `<div class="bookFlock">${o.roster.map(k=>btn('book:0:'+k,birdPic(s.birds[k])+esc(s.birds[k].name),b.id===k?'gold':'outline')).join('')}</div>
    ${colorsButton(b)}<div class="roleLine">${esc(b.name)} · ${esc(breed(b)[0])} · ${manner(b)[0]}</div>
    <div class="row item"><h3>Racing build</h3>${yard?btn('train:'+b.id,icon('dumbbell',17)+'Train','green'):''}</div>
    <small>Train a skill to unlock its build. Switch free before lock.</small>
    ${C.builds.map(([name,text],i)=>{
      const active=(b.build||0)===i,unlocked=C.canBuild(b,i);
      return `<div class="bookRow ${active?'inUse':''}"><div><b>${i?skillIcon(i-1,17):icon('feather',17)} ${name}</b><small>${text}</small></div>
        ${active?'<b>Equipped</b>':unlocked?btn('build:'+b.id+':'+i,'Equip','outline',!yard):'<small>'+C.skills[i-1]+' drill</small>'}</div>`;
    }).join('')}
    <details><summary>Ability, personality &amp; rosette</summary>${traitsCard(b)}${U.rosette(b)}<p>The most frequent habit in the last four league starts and drills sets temperament. It must occur twice. The latest habit breaks ties. The change takes effect after that outing.</p>
    ${Object.entries(C.habitNames).map(([k,v])=>'<p><b>'+v+' → '+C.moods[k][0]+'</b> · '+C.moods[k][1]+'</p>').join('')}</details>`;
}
function sampleBird(i){
  return {name:C.breeds[i][0],id:1200+i,sex:'H',breed:i,color:0,owner:0,comb:0,tail:1};
}
function sample(i){return birdPic(sampleBird(i))}
function colorsButton(b){
  if(!b.breed)return '';
  return btn('effects:'+b.breed+':'+b.id,icon('sparkles',16)+' Race colors · '+C.plumes[b.breed][b.plume||0],'outline wide');
}
let previewMode=0;
function effects(i,id){
  const live=U.s.birds[id],b=live||sampleBird(i);
  const owned=live&&me().roster.includes(id),canEquip=owned&&U.s.phase==='yard';
  const title=[breed(b)[0],C.signatures[i]].filter(Boolean).join(' · ');
  const switcher=live?'':btn('effects:'+(i===1?C.breeds.length-1:i-1),icon('chevron-left',19),'outline',false,'Previous type');
  const next=live?'':btn('effects:'+(i%(C.breeds.length-1)+1),icon('chevron-right',19),'outline',false,'Next type');
  const hatch=me().roster.map(k=>U.s.birds[k]).find(b=>b.breed===i);
  const back=live?btn('bird:'+id,'Back to '+esc(b.name),'outline'):btn('book:1','All types','outline');
  U.dialog(live?b.name+' · '+breed(b)[0]:'Chicken effects',`<section class="plumePanel">
    <div class="row plumeHead">${switcher}<div><h3>${title}</h3><small>${breed(b)[1]}</small></div>${next}</div>
    <small class="recipeHint"><b>Hatch</b> ${breed(b)[2]} ${!live&&U.s.discoveries?.[i]?(U.s.birds[U.s.discoveries[i].bird]?btn('bird:'+U.s.discoveries[i].bird,'First hatch · Season '+U.s.discoveries[i].season,'link'):'First hatch · Season '+U.s.discoveries[i].season):''}</small>
    <div class="previewMode" role="group" aria-label="Choose a preview">
      <button type="button" class="outline">Race ability</button>
      <button type="button" class="outline">Farm walk</button>
      <button type="button" class="outline">Hatch</button>
      <button type="button" class="outline previewSound">${icon(U.prefs.mute||!U.prefs.birds?'volume-x':'volume-2',19)}</button>
    </div>
    <canvas width="392" height="224" role="img" aria-label="${title}"></canvas>
    <div class="row plumeTitle" ${C.plumes[i].length?'':'hidden'}><b>Race colors</b><small>${canEquip?'Free · Cosmetic only':owned?'Equip in the yard before lock':'Preview only'}</small></div>
    <div class="plumeGrid">${C.plumes[i].map((name,j)=>
      btn('swatch:'+j,C.chicken({...b,plume:j})+'<span>'+name+'</span>','outline',false,name)).join('')}</div>
    <div class="row plumeActions">${back}${C.guide?.trackControl?.(i)||''}${btn('simBreed:'+i,'Test in simulator','outline')}${canEquip?'<button type="button" class="green equipPlume"></button>':
      !live&&hatch?btn('effects:'+i+':'+hatch.id,'Customize '+esc(hatch.name),'green'):''}</div>
  </section>`);
  const panel=document.querySelector('#popup .plumePanel'),canvas=panel.querySelector('canvas');
  const equip=panel.querySelector('.equipPlume');
  const selected={...b};
  let start,previous=-100;
  const modes=panel.querySelectorAll('.previewMode button:not(.previewSound)');
  const speaker=panel.querySelector('.previewSound');
  const duration=()=>previewMode===1?6400:previewMode===2?C.hatchArt.duration:2000;
  const paint=t=>previewMode===2?C.hatchArt.render(canvas,selected,t):
    (previewMode===1?C.yardFX:C.racing).preview(canvas,selected,t);
  function choose(j){
    C.signatureAudio.stop('preview');
    selected.plume=j;
    panel.querySelectorAll('.plumeGrid button').forEach((el,k)=>el.setAttribute('aria-pressed',String(k===j)));
    const name=C.plumes[i][j];
    canvas.setAttribute('aria-label',name+' '+title+'. '+[breed(b)[1],'Walking on the farm.','Hatching in the nest.'][previewMode]);
    modes.forEach((el,k)=>el.setAttribute('aria-pressed',String(k===previewMode)));
    speaker.title=['Play '+C.signatures[i]+' sound','Play '+breed(b)[0]+' footsteps','Play '+breed(b)[0]+' hatching sound'][previewMode];
    speaker.setAttribute('aria-label',speaker.title);
    if(equip){
      equip.disabled=j===(b.plume||0);
      equip.dataset.do='plume:'+id+':'+j;
      equip.textContent=equip.disabled?'Equipped':'Equip '+name;
    }
    const pose=[.51,.31,U.prefs.calm?1:0][previewMode];
    paint(pose);
    start=performance.now()-duration()*pose;
  }
  modes.forEach((el,k)=>el.onclick=()=>{
    previewMode=k;choose(selected.plume);
  });
  speaker.onclick=()=>{
    if(U.prefs.mute||!U.prefs.birds)return U.toast(U.prefs.mute?'Unmute sound to listen.':'Turn up Chickens in Sound levels.');
    if(!C.signatureAudio.preview(i,[false,true,'hatch'][previewMode]))return U.toast('Audio unavailable in this browser.');
    if(!U.prefs.calm){
      // Start on a fresh footfall or the first flare, once per button press.
      start=performance.now()-duration()*[.16,.02,0][previewMode];
    }
  };
  panel.pickPlume=choose;
  choose(b.plume||0);
  if(U.prefs.calm)return;
  function tick(now){
    if(!panel.isConnected||!panel.closest('dialog[open]'))return;
    if(now-previous>=1000/30-1){
      const t=Math.max(0,(now-start)/duration());
      if(previewMode!==2||previous-start<duration())paint(previewMode===2?Math.min(1,t):t%1);
      previous=now;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
function typesPage(){
  const found=U.s.discoveries||{},pinned=C.guide?.tracked?.();
  return `<div class="row item"><h3>Hatched · ${Object.keys(found).length}/${C.breeds.length-1}</h3>${btn('visit:nest:0','Plan a pair '+icon('arrow-right',15),'green')}</div>
    <small>Pick a bird to see its recipe, colors and sounds. A check marks your own hatches.${pinned?' · Pinned: <b>'+esc(C.breeds[pinned][0])+'</b>':''}</small>
    ${pinned?`<div class="row item compact">${C.guide.trackControl(pinned)}<small>${C.guide.neededSkills(U.s,pinned).length?'Drill '+C.guide.neededSkills(U.s,pinned).map(k=>C.skills[k]).join(' + '):'Recipe ready or needs parent/rosette'}</small></div>`:''}
    <div class="typeGrid">${C.breeds.slice(1).map(([name,ability,recipe],j)=>{
      const i=j+1,first=found[i];
      return btn('effects:'+i,sample(i)+'<span>'+name+'</span>'+(first?'<b>✓</b>':pinned===i?'<b>★</b>':''),'typePick breed'+i,false,name+' · '+recipe);
    }).join('')}</div>`;
}
function eggPicker(a,b){
  const types=C.eggTypes(a,b);
  if(!types.includes(U.egg))U.egg=0;
  const t=C.breeds[U.egg],plan=U.s.eggPlan;
  const saved=plan&&plan.hen===a.id&&plan.roo===b.id&&plan.breed===U.egg;
  return `<div class="eggChoice"><div class="row"><h3>Choose egg type</h3>${btn('book:1','All recipes','link')}</div>
    <div class="bookFlock">${types.map(i=>btn('egg:'+i,sample(i)+C.breeds[i][0],i===U.egg?'gold':'outline')).join('')}</div>
    <b>${t[0]} · ${t[1]}</b>
    <small>${saved?'Saved for fair night.':types.length===1?'Train Dash, Forage or Flair to unlock Dragon, Bloom or Frost.':'Select a type to save this pair.'}</small>
  </div>`;
}
function hatchCard(b){
  return `<div class="hatchCard breed${b.breed||0}">${birdPic(b)}<div>
    <small>${b.breed&&U.s.discoveries?.[b.breed]?.bird===b.id?'New discovery':'Homebred hatchling'}</small>
    <h3>${named(b)} · ${breed(b)[0]}</h3><b>${breed(b)[1]}</b>
    ${btn('book:1','View type book','link')}</div></div>`;
}
function seriesRow(id,showButton=true){
  const r=C.series(U.s,id),l=r.last;
  if(!l)return '';
  const can=U.s.phase==='yard'&&U.s.runback?.season!==U.s.season;
  return `<div class="bookRow duel"><div><b>${U.farmLink(id)} · ${r.wins}–${r.losses}</b>
    <small>Season ${l.season}, day ${l.day} · ${l.challenge?'Rematch':'League'} ${l.score}–${3-l.score} vs ${esc(l.star)}</small>
    <small>${U.many(r.flags,'pennant')}${!l.won?' · Beat them next time for a pennant':''}</small></div>
    ${can&&showButton?btn('challenge:'+id,'Rematch','green'):crest(id)}</div>`;
}
function rivalsPage(){
  const s=U.s,last=s.runback;
  const ids=Object.keys(s.series||{}).map(Number).filter(id=>s.series[id]?.last).sort((a,b)=>{
    const x=s.series[a].last,y=s.series[b].last;
    return y.season-x.season||y.day-x.day;
  });
  return `<h3>${icon('flag',20)} ${U.many(C.pennants(s),'pennant')}</h3>
    <p>Beat a farm after losing to them or win an exhibition rematch. Each pennant adds 3 prestige and the first unlocks the Rest pavilion.</p>
    <div class="notice">${last?.season===s.season?'Rematch used this season.':s.phase==='yard'?'One rematch available this season · Costs 1 Pep.':'Challenge a past opponent in the yard before lineup lock.'}
    ${last?btn('duelResult','Last rematch','link'):''}</div>
    ${ids.map(id=>seriesRow(id)).join('')||'<p>Your first league race starts a rivalry.</p>'}`;
}
function showChallenge(id,pick){
  const s=U.s,o=me(),bird=pick||U.plan.bird;
  if(!s.owners[id])return;
  const card=C.runbackCard(s,id,bird);
  if(!card)return;
  const {x,y,course}=card;
  const cost=x.pep>0;
  U.dialog('Rematch · '+s.owners[id].farm,`<div class="farmBook">
    ${seriesRow(id,false)}
    <h3>${C.courses[course].name}</h3>${U.heats(course)}
    <div class="bookFlock">${o.roster.map(k=>btn('challenge:'+id+':'+k,birdPic(s.birds[k])+esc(s.birds[k].name)+' · '+s.birds[k].pep+' Pep',k===bird?'gold':'outline')).join('')}</div>
    <div class="rivalWords">${crest(id)}<div><b>${esc(s.owners[id].name)}</b>
    <small>${C.series(s,id).last.won?'“You beat '+esc(C.series(s,id).last.star)+' last time. See if you can do it again.”':'“Remember '+esc(C.series(s,id).last.star)+'? Let’s settle this on the same track.”'}</small></div></div>
    <p><b>${esc(x.name)} vs ${esc(y.name)}</b> · Their strongest entrant on this course. The whistle is free here but still requires 3 Pep.</p>
    <div class="notice">One exhibition per season · Spend 1 Pep now. Win a pennant and 3 prestige. No change to the day, payouts, streaks or league table.</div>
    <b>Choose a tactic to race · Win chance</b>
    ${C.tactics(x).map(t=>{
      const [lo,hi]=C.forecast(x,y,course,t);
      return btn('runback:'+id+':'+bird+':'+t,(t<0?'Coast':'Whistle heat '+(t+1))+' · '+U.nicePct(lo)+(hi===lo?'':' – '+U.nicePct(hi)),'wide item '+(t<0?'green':'outline'),!cost);
    }).join('')}${cost?'':'<small>Choose a chicken with at least 1 Pep.</small>'}
    ${btn('book:2','Back to rivals','link')}</div>`);
}
function duelResult(onTrack=false){
  const m=U.s.runback;if(!m)return;
  const title='Rematch · '+m.score+'–'+(3-m.score);
  const body=`<div class="farmBook">
    <h3>${m.pennant?'Pennant won · +3 prestige':'Victory for '+U.oname(m.b)}</h3>
    <p>${esc(m.names[0])} vs ${esc(m.names[1])} · ${C.courses[m.course].name} · Season ${m.season}, day ${m.day}</p>
    ${m.heats.map((v,i)=>`<div class="bookRow ${v?'':'inUse'}"><b>${skillIcon(C.courses[m.course].heats[i])} Heat ${i+1}</b>
      <div>${esc(m.names[Number(!!v)])} wins<small>Your odds ${m.p[i]}% · Roll ${m.rolls[i]}${i===m.wa?' · You whistled':''}${i===m.wb?' · Rival whistled':''}</small></div></div>`).join('')}
    <div class="row foot">${btn('book:2','All rivals','outline')}${btn(onTrack?'tab:yard':'close',onTrack?'Back to farm':'Done','green')}</div></div>`;
  if(onTrack)return '<section class="panel pad exhibition"><h2>'+title+'</h2>'+body+'</section>';
  U.dialog(title,body);
}
function projectsPage(group){
  group=[0,1,2].includes(group)?group:0;
  const s=U.s,o=me(),open=['yard','sell'].includes(s.phase);
  return `<h3>Farm improvements · ${o.projects?.length||0}/${C.projects.length}</h3>
    <small>${coin(C.spendable(o))} after feed · Build before lock or while listing</small>
    <div class="miniTabs">${['Essentials','Farm','Advanced'].map((label,k)=>btn('book:3:'+k,label,k===group?'green':'outline')).join('')}</div>
    ${C.projects.map(([name,price,goal,benefit,eligible],i)=>{
      if(Math.floor(i/3)!==group)return '';
      const built=C.installed(o,i),met=eligible(s,o);
      return `<div class="projectRow ${built?'inUse':''}">${C.itemIcon(['match','yard','egg','grain','grain','yard','match','egg','match'][i])}<div><h3>${name}</h3>${benefit}
        <small>${built?'Built on your farm':met?'Unlocked':goal}</small></div>
        ${built?icon('check',24):btn('project:'+i,'Build '+coin(price),'gold',!open||!met||C.spendable(o)<price)}</div>`;
    }).join('')}
    ${btn('desk:5','Season investments '+icon('arrow-right',16),'outline wide item')}`;
}
function book(i=0,id){
  const pages=[flockPage,typesPage,rivalsPage,projectsPage];
  const idx=Number.isInteger(i)&&pages[i]?i:0;
  U.dialog('Farm book',`<div class="farmBook"><div class="bookNav">${names.map((n,k)=>btn('book:'+k,n,k===idx?'current':'')).join('')}</div>
    ${pages[idx](id)}</div>`);
}
function progressLine(m,b){
  const r=C.series(U.s,C.opponent(m)),first=me().played===1;
  if(m.rewards?.length)return btn('desk:0',icon('award',16)+m.rewards.map(esc).join(' · ')+icon('chevron-right',14),'progressLine');
  const detail=m.pennant?'Pennant won · +3 prestige':m.personality?esc(b.name)+' · '+esc(m.personality)+' · '+manner(b)[1]:
    first?'Practice run unlocked · Build for cheaper drills':m.winner&&U.s.runback?.season!==U.s.season?'Rematch available from the yard':'Head to head · '+r.wins+'–'+r.losses;
  const page=m.pennant?2:m.personality?0:first?3:2;
  return btn('book:'+page+':'+b.id,icon(m.pennant?'flag':'award',16)+detail+icon('chevron-right',14),'progressLine');
}
Object.assign(U,{traits,traitsCard,effects,colorsButton,book,eggPicker,hatchCard,seriesRow,showChallenge,duelResult,progressLine});
})();
