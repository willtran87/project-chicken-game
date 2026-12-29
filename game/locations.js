// Buildings and moving birds are real buttons anchored to the projected ground.
// Only the selected counter is mounted, so hidden forms cannot submit a trade.
(() => {
'use strict';
const C=CTL,U=C.ui,V=C.village,{btn,ib,esc,icon}=U;
const {density,footX,footY}=C.farmArt;
const stops={
  league:[['Standings','trophy','division'],['Rivals','shield-check','rivals'],['Daily Cluck','scroll-text','paper'],['Races','calendar-days','schedule']],
  market:[['Auction','gavel'],['Coop','wheat'],['Following','eye']],
  nest:[['Breeding pair','egg'],['Retirement porch','warehouse'],['Family tree','feather']],
  club:[['Trophy cabinet','trophy'],['Hall of Fame','star'],['Replays','circle-play']]
};
const labels={league:'League Square',market:'Market',nest:'The Nest',club:'Clubhouse'};
const active=()=>Object.hasOwn(stops,U.tab);
let live=[],clock,mounted=false,town;
function visitors(tab){
  const {s}=U,o=U.me();
  let ids;
  if(tab==='league'){
    const rival=U.rival();
    // Only show committed entrants once both lineups have been revealed.
    const guest=owner=>{
      if(!owner)return null;
      const bird=s.phase!=='yard'&&s.lineups[owner.id]?.bird;
      if(owner.roster.includes(bird))return bird;
      return owner.id?owner.roster[(s.day-1)%owner.roster.length]:U.plan.bird;
    };
    ids=[guest(o),guest(rival)];
  }
  if(tab==='nest'){
    const parent=(id,sex)=>C.legacy(s,o,s.birds[id])?id:o.roster.find(k=>k===id)||o.roster.find(k=>{
      const b=s.birds[k];return b&&b.sex===sex&&!b.loan&&b.age<=4;
    });
    ids=[parent(U.dam,'H'),parent(U.sire,'R')];
  }
  if(tab==='market'){
    const listed=s.phase==='bid'?s.lots.map(l=>l.bird):s.phase==='receipt'?s.sales.map(l=>l.bird):[];
    ids=[U.bidId,U.listId,...listed,...(s.watchlist||[]),...(U.rival()?.roster||[])];
  }
  if(tab==='club')ids=[s.seasonReport?.chick,...o.roster.slice().sort((a,b)=>(s.birds[b]?.wins||0)-(s.birds[a]?.wins||0))];
  return [...new Set(ids)].filter(id=>s.birds[id]).slice(0,2);
}
// A strip hangs across the bottom so the stalls stay in view above it.
function strip(title,action,section,{ask,tools,note,label},live){
  const station=U.station,items=stops.market;
  const tab=([name,glyph],i)=>`<button data-do="station:${i}" ${station===i?'aria-current="true"':''}>${icon(glyph,18)}${name}</button>`;
  return `<aside id="counter" class="strip ${mounted?'':'arriving'}" data-station="${station}" aria-label="${items[station][0]}">
    <h2 class="ask cap">${ask[station]}</h2>
    <div class="counterTop cap"><div class="counterTabs">${items.map((item,i)=>tab(i?item:label,i)).join('')}</div>
      <div class="stripTools">${station===0?tools:''}</div>${ib('station:-1','x','Close and look around the market')}</div>
    <div class="counterBody" tabindex="0" role="region" aria-label="${items[station][0]}">${section}</div>
    ${live||note[station]?`<div class="counterFoot"><div class="footNote">${note[station]}</div>${live?station===0?action:btn('station:0',icon('chevron-left',20)+label[0],'gold'):''}</div>`:''}
  </aside>`;
}
function place(status,title,action,sections,menu,hung){
  const id=U.tab,items=stops[id];
  if(!items)return '';
  const station=U.station,open=station>=0&&station<items.length,live=U.where()===id;
  const tabs=menu||items.map(([name,glyph],i)=>`<button data-do="station:${i}" ${station===i?'aria-current="true"':''}>${icon(glyph,16)}${name}</button>`).join('');
  // The top bar already names the place, so only screen readers get a title.
  const name=`<h1 class="visuallyHidden">${labels[id]} · ${status}</h1>`;
  const arriving=open&&!mounted;
  // Trophies stand in a cabinet that fills the room, with the records beside it.
  const cabinet=station===0&&hung?.cabinet;
  const hanging=cabinet?'':hung?.seated&&open?`<aside id="counter" class="supper" data-station="${station}" aria-label="${items[station][0]}">${hung.seated}</aside>`:hung&&!hung.cabinet&&open?strip(title,action,sections[station],hung,live):'';
  mounted=open;
  const drawer=hanging||(open?`<aside id="counter" class="${cabinet?'cabinetry':arriving?'arriving':''}" data-station="${station}" aria-label="${items[station][0]}">
    <div class="counterTop">${C.itemIcon(id)}<div><h2>${menu||station===0?title:items[station][0]}</h2><small>${status}</small></div>
      ${ib('station:-1','x','Close and explore '+labels[id])}</div>
    <div class="counterTabs">${tabs}</div>
    ${cabinet?'<div class="cbPages">'+cabinet:''}<div class="counterBody" tabindex="0" role="region" aria-label="${cabinet?'Records':items[station][0]}">${menu?sections:sections[station]}</div>${cabinet?'</div>':''}
    ${live?'<div class="counterFoot">'+(station===0?action:btn('station:0',icon(items[0][1])+title+icon('arrow-right'),'gold'))+'</div>':''}
  </aside>`:'');
  const next=live?btn('station:0',title+icon('arrow-right'),'gold'):action;
  return `<div class="villageMap"${(hung?.seated||cabinet)&&open?' inert':''}>
    ${open?'':name+'<div class="villageBar">'+next+'</div>'}
    <div class="fieldSpace"></div>
  </div>${drawer}`;
}
U.place=place;
function enter(){
  // The panel slides in when it opens or the town changes, not on every page.
  if(U.tab!==town){town=U.tab;mounted=false}
  if(U.tab==='league'){
    U.station=U.leaguePages.find(([id])=>id===U.history)?.[2]??-1;
    return;
  }
  U.station=active()&&U.where()===U.tab?0:-1;
}
function show(index){
  if(!active())return;
  const items=stops[U.tab];
  if(index!==-1&&(!Number.isInteger(index)||index<0||index>=items.length))return;
  const last=U.station;
  if(U.tab==='league'&&index===-1)U.history=null;
  U.station=index;C.county.request(U.tab);U.render();
  const target=index<0?document.querySelectorAll('.landmark')[last]:
    document.querySelector('.strip .counterTabs [aria-current],.counterTop button');
  target?.focus({preventScroll:true});
}
function escape(){
  if(!active())return false;
  if(U.station>=0)show(-1);
  return true;
}
// When several squares are visible together, give each an independent
// pair of visitors. The selected counter keeps its exact career participants.
function passersby(id){
  const {s}=U;
  const reserved=active()?visitors(U.tab):[],rival=U.rival()?.id;
  const hosts=s.owners.filter(o=>o.id&&o.id!==rival&&!o.roster.some(b=>reserved.includes(b)));
  if(!hosts.length)return [];
  const start=(((s.day*2+C.countyModel.villages.indexOf(id)*2)%hosts.length)+hosts.length)%hosts.length;
  return [hosts[start],hosts[(start+1)%hosts.length]].map(o=>o?.roster?.[0]).filter(b=>s.birds[b]);
}
function objects(id){
  const here=id===U.tab,items=stops[id],station=here?U.station:-1;
  // No signs go up outside a place that has not opened yet.
  const entry=(here||!U.shut('visit',id)?items:[]).map(([name,glyph,link],i)=>{
    const command=link?'league:'+link:here?'station:'+i:'visit:'+id+':'+i;
    const label=name;
    return `<button class="siteSign ${here?'landmark':''}" data-do="${command}" aria-label="${label}" aria-expanded="${station===i}">
      <span>${icon(glyph,18)}${label}${icon('chevron-right',14)}</span></button>`;
  }).join('');
  const birds=(here?visitors(id):passersby(id)).map(k=>{
    const b=U.s.birds[k];
    return `<button class="visitor ${here?'guest':''}" data-guest="${k}" data-do="bird:${k}" aria-label="Inspect ${esc(b.name)}">
      <span>${esc(b.name)}</span></button>`;
  }).join('');
  const saved=id==='league'&&U.s.savedNews?.length&&station===-1?
    btn('league:saved',icon('star',17)+U.s.savedNews.length,'savedShelf',false,'Saved stories'):'';
  return `<div class="villageField ${id}" data-town="${id}"><canvas width="488" height="328"></canvas>${entry}${birds}${saved}</div>`;
}
let lastTick=0;
function stopClock(){
  if(clock){cancelAnimationFrame(clock);clock=0}
}
function tick(t){
  clock=0;
  if(!live.length||U.prefs.calm||document.hidden)return;
  if(!live.some(v=>v.field.isConnected)){live=[];return}
  // Nothing moves on the map while a race, or its plan, covers all of it.
  if(U.playing()||C.carried?.open()||document.querySelector('.racePlan.hung,.supper,.cabinetry'))lastTick=t;
  else if(t-lastTick>=1000/24){
    const dt=Math.min(.1,(t-lastTick)/1000);
    for(const view of live)if(view.visible)advance(view,dt);
    C.grounds.advance(dt);
    lastTick=t;
  }
  clock=requestAnimationFrame(tick);
}
function startClock(){
  if(clock||!live.length||U.prefs.calm||document.hidden)return;
  if(!live.some(v=>v.field.isConnected)){live=[];return}
  lastTick=performance.now();
  clock=requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stopClock();
  else startClock();
});
function mount(){
  stopClock();
  C.grounds.mount();
  const prev=live;
  live=[...document.querySelectorAll('#county [data-town]')].map(field=>{
    const id=field.dataset.town,layout=V.layout(false,id),prior=prev.find(v=>v.id===id);
    const ctx=field.querySelector('canvas')?.getContext('2d');
    if(!ctx)return null;
    ctx.setTransform(density,0,0,density,122*density,34*density);ctx.imageSmoothingEnabled=false;
    const actors=[...field.querySelectorAll('[data-guest]')].map((el,i)=>({
      el,id:+el.dataset.guest,time:prior?.actors.find(a=>a.id===+el.dataset.guest)?.time??i*.9,held:false
    }));
    const view={id,field,ctx,actors,time:prior?.time||0,night:id==='nest'&&U.s.phase==='fair',
      layout,paused:U.prefs.calm,visible:false};
    for(const a of actors){
      const hold=v=>{a.held=v;if(view.visible)draw(view)};
      a.el.onpointerenter=e=>{if(e.pointerType==='mouse')hold(true)};
      a.el.onfocus=()=>hold(true);a.el.onpointerdown=()=>hold(true);
      a.el.onpointerup=e=>{if(e.pointerType!=='mouse')hold(false)};
      a.el.onpointercancel=a.el.onblur=a.el.onpointerleave=()=>hold(false);
    }
    for(const [i,button] of [...field.querySelectorAll('.siteSign')].entries()){
      const [x,y]=layout.sites[i],board=id==='league'&&i===3;
      // Enlarge just the main counter around the same feet as its model.
      const {focus:scale,rise}=C.countyModel.landmarks[id];
      const w=board?72:i?87:115*scale,b=board?25:i?37:41+30*(scale-1);
      const h=board?68:i?119:b+rise*scale;
      button.style.cssText='--site-x:'+(272+x-w/2)/544*100+'%;--site-y:'+(160+y+b-h)/320*100+'%;--site-w:'+w/544*100+'%;--site-h:'+h/320*100+'%';
      if(board){
        const [wins,losses]=C.leagueArt.record(U.s,U.me());
        button.setAttribute('aria-label','Fixtures and results · '+U.many(wins,'win')+', '+U.many(losses,'loss','losses'));
      }
    }
    const shelf=field.querySelector('.savedShelf');
    if(shelf){
      const [x,y]=layout.sites[2];
      shelf.style.left=(272+x+31)/544*100+'%';shelf.style.top=(160+y-36)/320*100+'%';
    }
    return view;
  }).filter(Boolean);
  startClock();
}
function project(k,place){
  C.grounds.project(k,place);
  const hour=C.county?.hour;
  for(const v of live){
    const visible=place(v.field,v.id);
    if(visible&&(!v.visible||v.k!==k||v.hour!==hour)){
      v.k=k;v.hour=hour;draw(v);
    }
    v.visible=visible;
  }
}
function draw(view){
  const {ctx,layout,actors,field,k,time,paused}=view;
  if(!layout)return;
  ctx.clearRect(-122,-34,244,164);
  const [a,b,range]=layout.walk;
  const w=k*544,h=k*320;
  for(const [i,actor] of actors.entries()){
    // Short foraging trips along a 2:1 diagonal. Wait while a player aims.
    const dir=i?-1:1,t=actor.time,phase=t%10,travel=Math.min(2,Math.max(0,phase-2))-Math.min(2,Math.max(0,phase-6));
    const distance=(travel-1)*range;
    const walking=phase>2&&phase<4||phase>6&&phase<8;
    const eating=!paused&&(phase>4.4&&phase<5.1||phase>8.4&&phase<9.1);
    actor.x=Math.round((-dir*a+distance*dir)*density)/density;
    actor.y=Math.round((b+distance*.5+(i?4:-3))*density)/density;
    actor.action=walking?'walk':eating?'interact':'idle';
    actor.travel=(phase>6?4-travel:travel)*range*Math.SQRT2;
    const turn=Math.min(1,Math.max(0,(phase-5.1)*1.2))-Math.min(1,Math.max(0,(phase-8)*1.2));
    actor.yaw=dir*(Math.PI/4-turn*Math.PI);
    if(actor.held){
      C.countyArt.ring(ctx,actor.x,actor.y+1,15,'#613019');
      C.countyArt.ring(ctx,actor.x,actor.y,15,'#fff3ac');
    }
    const bird=U.s?.birds?.[actor.id];
    if(!bird)continue;
    const img=C.yardScene.sprite(bird,actor,view.night,view.id+actor.id,true);
    if(img)ctx.drawImage(img,actor.x-footX,actor.y-footY,img.width/density,img.height/density);
    if(!paused&&actor.action==='interact'){
      const bx=actor.x+Math.sin(actor.yaw)*8,by=actor.y+Math.cos(actor.yaw)*3.5;
      for(let j=0;j<2;j++){
        const f=(actor.time*2.6+j*.48)%1;
        ctx.globalAlpha=(1-f)*.8;
        ctx.fillStyle=j?'#ffe27a':'#c98750';
        ctx.fillRect(Math.round(bx+(j-.5)*4),Math.round(by-Math.sin(f*Math.PI)*3),1.5,1);
      }
      ctx.globalAlpha=1;
    }
    actor.el.style.left=(w*.5+actor.x*k)+'px';
    actor.el.style.top=(h*.5+actor.y*k)+'px';
    actor.el.style.width=Math.max(42,k*35)+'px';
    actor.el.style.height=Math.max(40,k*32)+'px';
  }
  if(!view.night&&!paused){
    if(view.id==='nest'){
      const x=Math.round(83+Math.sin(time*.43)*13),y=Math.round(b+8+Math.sin(time*1.47)*4);
      ctx.drawImage(C.farmArt.detail(1,Number(Math.sin(time*13)>0)),x-7.5,y-7.5,15,15);
      for(let j=0;j<14;j++){
        const f=(time*.25+j*.077)%1;
        ctx.globalAlpha=Math.min(1,f*5,(1-f)*3)*.95;
        ctx.fillStyle=j%2?'#ff9eb0':'#fff5ea';
        ctx.fillRect(Math.round(-95+((j*27+f*66)%196)+Math.sin(time*1.7+j)*7),Math.round(-24+f*138),2,1.5);
      }
      ctx.globalAlpha=1;
    }else if(view.id==='market'){
      for(let j=0;j<9;j++){
        const a=time*(2.4+j*.25)+j*1.4;
        const x=Math.round(-88+j*22+Math.cos(a)*10),y=Math.round(42+(j%3)*24+Math.sin(a*2)*5);
        ctx.fillStyle='#ffcf24';ctx.fillRect(x,y,2,1);
        ctx.fillStyle='#2b1c17';ctx.fillRect(x+1,y,1,1);
        if(Math.sin(time*29+j)>0){ctx.fillStyle='#ffffffd8';ctx.fillRect(x,y-1,2,1)}
      }
    }else if(view.id==='club'){
      for(let j=0;j<11;j++){
        const f=(time*.23+j*.095)%1;
        ctx.globalAlpha=Math.min(1,f*4,(1-f)*3)*.9;
        ctx.fillStyle=j%3===0?'#ffe478':'#f36c76';
        ctx.fillRect(Math.round(-90+((j*33+f*54)%185)+Math.sin(time*1.4+j)*8),Math.round(-18+f*126),2,1.5);
      }
      ctx.globalAlpha=1;
    }else if(view.id==='league'){
      for(let j=0;j<12;j++){
        const f=(time*.26+j*.088)%1;
        ctx.globalAlpha=Math.min(1,f*4,(1-f)*3)*.92;
        ctx.fillStyle=['#ffc62c','#50cbbb','#ef4541','#9fd04e'][j%4];
        ctx.fillRect(Math.round(-98+((j*37+f*76)%200)+Math.sin(time*1.8+j)*9),Math.round(-20+f*134),2.5,1.5);
      }
      ctx.globalAlpha=1;
    }
  }
}
function advance(view,dt){
  if(view.paused||document.getElementById('popup')?.open)return;
  view.time+=dt;
  for(const a of view.actors)if(!a.held)a.time+=dt;
  draw(view);
}
function describe(){
  if(U.tab==='grounds')return C.grounds.describe();
  const run=live.find(v=>v.id===U.tab);
  if(!run)return null;
  const {id,actors,layout,paused}=run;
  return {name:labels[id],ready:true,motion:!paused,coordinates:'Ground units from town center, x right and y down',
    ...(id==='league'?{page:U.history,record:C.leagueArt.record(U.s,U.me())}:{}),
    station:stops[id][U.station]?.[0]||null,
    buildings:stops[id].map(([name],i)=>({name,at:layout.sites[i]})),
    birds:actors.map(({id,x,y,action})=>({id,x,y,action:paused?'still':action}))};
}
const previous=window.advanceTime;
window.advanceTime=ms=>{
  previous(ms);
  if(!Number.isFinite(ms))return;
  const dt=Math.max(0,Math.min(30000,ms))/1000;
  for(const view of live)if(view.visible)advance(view,dt);
  C.grounds.advance(dt);
};
C.locations={active,enter,mount,show,escape,describe,objects,project};
})();
