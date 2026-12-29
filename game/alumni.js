// Flock alumni — read-only career followup for every chicken you sold.
// Zero state mutation, zero league RNG, no guessed finances or histories.
(() => {
'use strict';
const C=globalThis.CTL||(globalThis.CTL={}),U=C.ui||(C.ui={});
const MAX_EV=12,MAX_KIDS=6,MAX_REU=8;
const GROUPS=Object.freeze(['division:In your division:Your div','county:Racing elsewhere:Elsewhere','returned:Back on your farm:Returned','retired:Retired:Retired','rehomed:Co-op & rehomed:Co-op']
  .map((r,i)=>{const [key,label,short]=r.split(':');return Object.freeze({id:i+1,key,label,short})}));
let view={group:0,bird:null};

const esc=x=>U.esc?U.esc(x):String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico=(n,sz=15)=>U.icon?U.icon(n,sz):C.hudSymbol?C.hudSymbol(n,sz):'';
const sIco=i=>U.skillIcon?U.skillIcon(i,14):ico(['wind','wheat','sparkles'][i],14);
const btn=(d,b,cl='',dis=false,t='',ex='')=>`<button type="button" data-do="${esc(d)}"${cl?` class="${cl}"`:''}${dis?' disabled':''}${t?` aria-label="${esc(t)}" title="${esc(t)}"`:''}${ex}>${b}</button>`;
const coin=n=>U.coin?U.coin(n):`<span class="coinval"><span class="coin" aria-hidden="true">¢</span>${Number(n||0).toLocaleString('en-US')}</span>`;
const many=(n,one)=>n+' '+one+(n===1?'':'s');
const farm=(s,id,neg='County Co-op')=>id<0?neg:s.owners?.[id]?.farm||'Farm #'+id;
const div=d=>C.division?C.division(d):((C.tiers||['Crown','County','Market','Backyard'])[d>>1]||'Backyard')+' '+(d%2?'B':'A');
const tag=(se,d)=>`Season ${se}, day ${d}`,after=(a,b)=>a.season>b.season||(a.season===b.season&&a.day>b.day);
const cmpD=(a,b)=>(a.season-b.season)||(a.day-b.day),put=(m,k,v)=>(m.get(k)||m.set(k,[]).get(k)).push(v);
const watchOk=(s,id)=>Boolean(id&&!String(id).includes(':')&&(C.recordFor?C.recordFor(s,id):s.matches?.some(m=>m?.id===id)));
const art=b=>{
  const t=b.mist===2?4:(b.color||0);
  if(C.chicken&&typeof document!=='undefined'){try{return `<div class="portrait tone${t}">${C.chicken(b,{resolution:128})}</div>`}catch{}}
  return `<div class="portrait tone${t} alFall" aria-hidden="true">${esc((b.name||'?').slice(0,1))}</div>`;
};

function indexMatches(s){
  const map=new Map(),seen=new Set();
  const add=(m,rb=false)=>{
    if(!m||m.x==null||m.y==null||!Array.isArray(m.heats))return;
    if(!rb&&m.id){if(seen.has(m.id))return;seen.add(m.id)}
    const r={m,watchable:!rb&&watchOk(s,m.id),runback:rb};put(map,m.x,r);put(map,m.y,r);
  };
  for(const m of s.matches||[])add(m);
  for(const m of s.replays||[])add(m);
  for(const h of s.honors||[])add(h?.match);
  add(s.goldenMatch);
  for(const n of s.savedNews||[])add(n?.replay);
  add(s.runback,true);
  for(const a of map.values())a.sort((x,y)=>cmpD(x.m,y.m));
  return map;
}

function mergeTransfers(s,b,logs,recs){
  const out=[],keys=new Set(),rm=new Map();let seq=0;
  for(const r of recs)if(r?.winner>=0)rm.set([r.season??s.season,r.day??s.day,r.seller,r.winner,r.price].join('|'),r);
  const add=(from,to,price,season,day)=>{
    if(![from,to,season,day].every(Number.isInteger))return;
    const k=[season,day,from,to,price].join('|');if(keys.has(k))return;keys.add(k);
    const r=rm.get(k);
    out.push({from,to,price:Number(price)||0,season,day,coop:to<0,seq:seq++,bidders:r?.bids?.length||0,fee:Number.isInteger(r?.fee)?r.fee:null});
  };
  for(const t of b.transfers||[])if(t)add(t.from,t.to,t.price,t.season,t.day);
  for(const e of logs)if(e?.winner>=0)add(e.seller,e.winner,e.price,e.season,e.day);
  for(const r of recs)if(r?.winner>=0)add(r.seller,r.winner,r.price,r.season??s.season,r.day??s.day);
  return out.sort((a,c)=>cmpD(a,c)||a.seq-c.seq);
}

function nextGames(s,b){
  if(b.status!=='active'||!(b.owner>0)||!s.owners?.[b.owner])return [null,null];
  const ph=s.phase,day=s.day||1,pre=ph==='yard'||ph==='lineup',post=['results','sell','bid','receipt'].includes(ph);
  const pack=(fx,d,today)=>{
    const opp=fx.a===b.owner?fx.b:fx.a,c=C.courses?.[fx.course]||{name:'Course',ground:'Neutral'};
    const st=today&&ph==='lineup'?s.lineups?.[b.owner]?.bird:null;
    return {season:s.season,day:d,daysAway:d-day,ownerId:opp,farm:farm(s,opp),course:fx.course,courseName:c.name,ground:c.ground,
      today,vsHuman:!opp,isFinal:fx.rank===1,lockedIn:st===b.id,resting:Boolean(st&&st!==b.id),starter:st&&st!==b.id?s.birds?.[st]?.name||'':''};
  };
  const find=(a,x,o)=>Array.isArray(a)&&a.find(f=>f&&(o==null?f.a===x||f.b===x:(f.a===x&&f.b===o)||(f.a===o&&f.b===x)));
  let nxt=null,rem=null,fx=pre?find(s.fixtures,b.owner):post&&day<7?find(s.schedule?.[day],b.owner):null;
  if(fx){nxt=pack(fx,pre?day:day+1,pre);if(nxt.vsHuman)rem=nxt}
  if(!rem&&(pre||post)&&Array.isArray(s.schedule))
    for(let d=day+1;d<=Math.min(7,s.schedule.length);d++){const r=find(s.schedule[d-1],b.owner,0);if(r){rem=pack(r,d,false);break}}
  return [nxt,rem];
}

function list(s){
  if(!s?.birds||!Array.isArray(s.owners)||!s.owners[0])return [];
  const mMap=indexMatches(s),lMap=new Map(),sMap=new Map(),kMap=new Map(),out=[];
  for(const e of s.marketLog||[])if(e?.bird!=null)put(lMap,e.bird,e);
  for(const r of s.sales||[])if(r?.bird!=null)put(sMap,r.bird,r);
  const birds=Object.values(s.birds).filter(Boolean),wSet=new Set(s.watchlist||[]),tiers=C.tiers||['Crown','County','Market','Backyard'];
  for(const b of birds)for(const p of b.parents||[])put(kMap,p,b);

  for(const b of birds){
    const tr=mergeTransfers(s,b,lMap.get(b.id)||[],sMap.get(b.id)||[]),sales=tr.filter(t=>t.from===0);
    if(!sales.length)continue;
    const fs=sales[0],ls=sales.at(-1),afFair=se=>se>fs.season||(se===fs.season&&fs.day<8),hb=b.breeder===0;
    const g=b.owner===0&&(b.status==='active'||b.status==='pasture')?GROUPS[2]:b.status==='active'&&b.owner>0?(s.owners[0].div!=null&&s.owners[b.owner]?.div===s.owners[0].div?GROUPS[0]:GROUPS[1]):b.status==='retired'?GROUPS[3]:GROUPS[4];
    const mapM=({m,watchable,runback})=>{
      const sd=m.x===b.id?0:1,own=sd?m.b:m.a,opp=sd?m.a:m.b,sf=sd?3-m.score:m.score,c=C.courses?.[m.course]||{name:'Course',ground:'Neutral'};
      return {id:m.id||'',season:m.season,day:m.day,courseName:c.name,owner:own,opp,oppFarm:farm(s,opp),oppBird:m.names?.[1-sd]||s.birds?.[sd?m.x:m.y]?.name||'B'+(sd?m.x:m.y),
        won:m.winner===own,scoreFor:sf,scoreAgainst:3-sf,isFinal:m.rank===1,tier:m.tier!=null?tiers[m.tier]||'':'',reunion:own!==0&&!opp,homeRace:!own,watchable,streak:m.streak||0,runback};
    };
    const allM=(mMap.get(b.id)||[]).map(mapM),pm=allM.filter(m=>after(m,fs)),away=pm.filter(m=>!m.homeRace),reu=pm.filter(m=>m.reunion);
    const hon=(s.honors||[]).filter(h=>h?.bird===b.id&&h.farm!==0&&afFair(h.season));
    const ros=(b.rosettes||[]).filter(r=>r&&r.owner!==0&&after(r,fs)),pt=away.filter(m=>m.isFinal&&m.won);
    const pFin=b.finish&&afFair(b.finish.season)?b.finish:null,pUps=b.upset&&after(b.upset,fs)?b.upset:null;
    const kids=(kMap.get(b.id)||[]).slice().sort((x,y)=>x.id-y.id).slice(0,MAX_KIDS).map(k=>({id:k.id,name:k.name,breeder:k.breeder,breederFarm:farm(s,k.breeder,'Hatchery')}));
    const [nxt,rem]=nextGames(s,b),wPost=pm.filter(m=>m.watchable),wPre=allM.filter(m=>m.watchable).at(-1);
    const wHon=hon.filter(h=>watchOk(s,h.match?.id)).map(h=>mapM({m:h.match,watchable:true,runback:false}));
    const rep=wPost.filter(m=>m.reunion).at(-1)||wHon.at(-1)||wPost.filter(m=>m.isFinal&&m.won).at(-1)||wPost.at(-1)||(wPre?{...wPre,beforeSale:true}:null);

    const ach=[],addA=(kind,label,postSale=true)=>ach.push({kind,label,postSale});
    const ev=[],addE=(era,season,day,ord,pri,kind,text,detail='',m=null)=>ev.push({era,season,day,ord,pri,kind,text,detail,matchId:m?.id||'',watchable:Boolean(m?.watchable)});
    const hIds=new Set(),exT=pt.filter(m=>!hon.some(h=>h.season===m.season));
    if(hb){const h=(s.archive||[]).find(r=>r?.chick===b.id);addE(h?1:0,h?h.season:0,h?8:0,0,3,'origin','Hatched on your farm',h?'Fair · Season '+h.season:'Homebred')}
    for(const t of tr){
      const post=after(t,fs)||t.seq>fs.seq;
      if(t.from===0)addE(1,t.season,t.day,2,t===fs?9:6,'sale',`Sold to ${t.coop?'County Co-op':farm(s,t.to)} · ${t.price} coins`,t.bidders>1?`${t.bidders} bidders${t.fee!=null?' · fee '+t.fee+'¢':''}`:t.coop?'Co-op sale':'');
      else if(t.to===0)addE(1,t.season,t.day,2,post?6:2,'transfer',`${post?'Returned to':'Joined'} flock · ${t.price} coins`,'From '+farm(s,t.from,'Hatchery'));
      else if(post)addE(1,t.season,t.day,2,5,'transfer',`Moved to ${farm(s,t.to)} · ${t.price} coins`,'From '+farm(s,t.from,'Hatchery'));
    }
    for(const h of hon){addA('honor','Raised Here · Season '+h.season);if(h.match?.id)hIds.add(h.match.id);addE(1,h.season,8,1,8,'honor','Raised Here · Cup for '+farm(s,h.farm),'Final · Season '+h.season,watchOk(s,h.match?.id)?{id:h.match.id,watchable:true}:null)}
    for(const m of exT)addA('title',(m.tier?m.tier+' Cup':'Tier Cup')+' · Season '+m.season);
    if((b.titles||0)>hon.length+exT.length)addA('career',`${b.titles} career title${b.titles===1?'':'s'}`,false);
    for(const r of ros){addA('rosette','Rosette · '+tag(r.season,r.day));addE(1,r.season,r.day,1,6,'award','Rosette for '+farm(s,r.owner),'All 3 skills · Season '+r.season)}
    if(b.status==='active'&&b.owner>0&&(b.run||0)>=2)addA('streak',b.run+'W streak');
    if(pFin)addA('finish',`Fair #${pFin.place} · Season ${pFin.season}`);
    if(pUps)addA('upset',`Upset ${pUps.odds}% · ${tag(pUps.season,pUps.day)}`);
    if(kids.length){addA('family',`${kids.length} chick${kids.length===1?'':'s'}`,kids.some(k=>k.breeder>0));for(const k of kids.filter(x=>x.breeder>0).slice(0,2))addE(2,0,0,3,4,'family','Parent of '+k.name,'At '+k.breederFarm)}
    for(const m of pm){
      if(hIds.has(m.id))continue;
      const res=`${m.won?'Won':'Lost'} ${m.scoreFor}–${m.scoreAgainst}`;
      if(m.reunion)addE(1,m.season,m.day,1,8,'reunion','Reunion · '+res,`${m.courseName} vs ${m.oppBird}${m.runback?' (rematch)':''}`,m);
      else if(m.isFinal&&m.won&&!m.homeRace)addE(1,m.season,m.day,1,7,'honor',`Won ${m.tier?m.tier+' ':''}final · ${res}`,`${farm(s,m.owner)} vs ${m.oppFarm}`,m);
      else addE(1,m.season,m.day,1,m.streak>=3?4:m.homeRace?3:2,'match',`${res} · ${m.courseName}`,`${m.homeRace?'Back for you':farm(s,m.owner)} vs ${m.oppFarm}`,m);
    }
    if(b.status==='retired')addE(2,0,1,3,7,'status',`Retired · ${many(b.starts||0,'start')}`,`${many(b.wins||0,'win')}${b.titles?' · '+many(b.titles,'title'):''}`);
    else if(b.status==='rehomed'&&!ls.coop)addE(2,0,1,3,6,'status','Later rehomed','Left active roster');
    ev.sort((x,y)=>(x.era-y.era)||(x.season-y.season)||(x.day-y.day)||(x.ord-y.ord));
    const tl=ev.length<=MAX_EV?ev:ev.map((x,i)=>({x,i})).sort((a,c)=>(c.x.pri-a.x.pri)||(c.i-a.i)).slice(0,MAX_EV).sort((a,c)=>a.i-c.i).map(v=>v.x);

    const of=b.status==='retired'?'Retired':b.status==='active'&&b.owner>=0?farm(s,b.owner):b.owner===0&&b.status==='pasture'?farm(s,0):ls.coop?'County Co-op':'Rehomed';
    const od=b.status==='active'&&b.owner>=0&&s.owners[b.owner]?s.owners[b.owner].div:null,aw=reu.filter(m=>m.won).length;
    const bond=g.key==='returned'?`Sold in ${tag(fs.season,fs.day)}, then welcomed back home.`:
      hon.length?`Homebred — lifted a cup for ${farm(s,hon[0].farm)}.`:
      rem?(rem.today?(rem.resting?`${of} faces you today, resting ${b.name}.`:`${rem.lockedIn?'Locked in vs you today':of+' faces you today'} at ${rem.courseName}.`):`Circle ${tag(rem.season,rem.day)} — ${of} meets you at ${rem.courseName}.`):
      reu.length?`Met your farm ${reu.length} time${reu.length===1?'':'s'} since leaving.`:
      b.status==='active'&&b.owner>0?(b.run>=2?`Hot for ${of} on a ${b.run}-win streak.`:`Racing${od!=null?' in '+div(od):''} for ${of}${hb?' — homebred.':'.'}`):
      b.status==='retired'?`Retired after ${many(b.starts||0,'start')}${b.wins?' and '+many(b.wins,'win')+'.':'.'}`:
      ls.coop?`Sold to Co-op in ${tag(ls.season,ls.day)} for ${ls.price} coins.`:`Later rehomed after ${tag(fs.season,fs.day)}.`;

    out.push({
      id:b.id,bird:b,name:b.name,group:g.key,groupId:g.id,groupLabel:g.label,status:b.status,owner:b.owner,ownerFarm:of,ownerDiv:od,
      homebred:hb,following:wSet.has(b.id),sales,firstSale:fs,lastSale:ls,transfers:tr,postMatches:pm,reunions:reu.slice(-MAX_REU),
      postRecord:{wins:away.filter(m=>m.won).length,losses:away.filter(m=>!m.won).length,logged:away.length},
      reunionRecord:{wins:aw,losses:reu.length-aw,count:reu.length},
      honors:hon,achievements:ach,offspring:kids,nextOpponent:nxt,nextRematch:rem,featuredReplay:rep,timeline:tl,totalEvents:ev.length,
      archived:fs.season<(s.season||1)-1,bond
    });
  }
  return out.sort((a,c)=>(a.groupId-c.groupId)||(Number(!a.nextRematch)-Number(!c.nextRematch))||((a.nextRematch?.daysAway??99)-(c.nextRematch?.daysAway??99))||(Number(!a.honors.length)-Number(!c.honors.length))||cmpD(c.lastSale,a.lastSale)||(c.id-a.id));
}
const grouped=s=>{const a=list(s);return GROUPS.map(g=>({...g,items:a.filter(x=>x.groupId===g.id)})).filter(g=>g.items.length)};
const byId=(s,id)=>Number.isInteger(id)?list(s).find(a=>a.id===id)||null:null;
const subTag=a=>a.nextRematch?(a.nextRematch.today?'Rematch today':'Rematch day '+a.nextRematch.day):a.honors.length?'Cup winner':a.reunionRecord.count?`${a.reunionRecord.count} reunion${a.reunionRecord.count===1?'':'s'}`:a.ownerFarm;

function profileHtml(s,a,idx,total){
  const b=a.bird,riv=b.status==='active'&&b.owner>0&&s.owners?.[b.owner],st=(k,v)=>`<div><small>${k}</small><b>${v}</b></div>`;
  const home=riv?`<div class="alHome">${C.crest?`<span class="crest">${C.crest(b.owner)}</span>`:''}<div>${btn('owner:'+b.owner,esc(a.ownerFarm),'link')}<small>${esc(div(a.ownerDiv))}</small></div></div>`:`<div class="alHome"><span class="alTag">${esc(a.groupLabel)}</span><small>${esc(a.ownerFarm)}</small></div>`;
  let spot='';
  if(a.nextRematch){const r=a.nextRematch,nt=r.today?(r.lockedIn?'Locked in today':r.resting?`Resting (${esc(r.starter)})`:'Today'):`In ${r.daysAway}d`;spot+=`<div class="alSpot alRem">${ico('calendar-days',17)}<div><b>${r.isFinal?'Final rematch':'Rematch'} · ${tag(r.season,r.day)}</b><small>${esc(r.courseName)} (${esc(r.ground)}) · ${nt}</small></div>${btn('owner:'+b.owner,'Farm','outline',false,'View '+a.ownerFarm)}</div>`}
  else if(a.nextOpponent){const n=a.nextOpponent;spot+=`<div class="alSpot">${ico('flag',16)}<div><b>Next fixture · ${tag(n.season,n.day)}</b><small>vs ${esc(n.farm)} · ${esc(n.courseName)}${n.resting?' (resting)':''}</small></div>${n.ownerId>0?btn('owner:'+n.ownerId,'Opp','outline',false,'View '+n.farm):''}</div>`}
  if(a.featuredReplay){const m=a.featuredReplay;spot+=btn('watch:'+m.id,`${ico('circle-play',17)}<span><b>${m.reunion?'Reunion replay':m.beforeSale?'Farewell replay':'Latest replay'} · ${tag(m.season,m.day)}</b><small>${m.won?'Won':'Lost'} ${m.scoreFor}–${m.scoreAgainst} · ${esc(m.courseName)}</small></span>`,'green wide alRep')}
  const facts=`<div class="alFacts">${st('Sold '+tag(a.firstSale.season,a.firstSale.day),coin(a.firstSale.price)+(a.sales.length>1?' ×'+a.sales.length:''))}${st('Career',`${b.wins||0}W / ${b.starts||0}`)}${st(a.postRecord.logged?'Logged away':'Reunions',a.postRecord.logged?`${a.postRecord.wins}W–${a.postRecord.losses}L`:a.reunionRecord.count?`${a.reunionRecord.wins}W–${a.reunionRecord.losses}L`:'None yet')}</div>`;
  const ach=a.achievements.length?`<div class="alBadges">${a.achievements.map(x=>`<span${x.postSale?' class="post"':''}>${ico(x.kind==='honor'||x.kind==='title'?'trophy':x.kind==='rosette'?'award':x.kind==='streak'?'flame':'star',13)}${esc(x.label)}</span>`).join('')}</div>`:'';
  const feed=`<div class="alTime"><h4>Timeline${a.totalEvents>a.timeline.length?` <small>${a.timeline.length}/${a.totalEvents}</small>`:''}</h4><ol class="alFeed">${a.timeline.map(e=>{const w=e.era===1?tag(e.season,e.day):e.era===0?'Origin':e.kind==='family'?'Lineage':'Now';return `<li class="al-${e.kind}"><span>${w}</span><div><b>${esc(e.text)}</b>${e.detail?`<small>${esc(e.detail)}</small>`:''}</div>${e.watchable?btn('watch:'+e.matchId,ico('circle-play',14)+' Watch','outline alMini',false,'Watch '+w):''}</li>`}).join('')}</ol>${a.archived?'<small class="alNote">Match logs older than last season are archived unless pinned or honored.</small>':''}</div>`;
  const acts=`<div class="alActs">${btn('bird:'+b.id,ico('info',15)+' Profile','outline')}${riv?btn('owner:'+b.owner,ico('warehouse',15)+' '+esc(a.ownerFarm),'outline'):''}${!b.loan&&b.status!=='lot'?btn('watchlist:'+b.id,ico('eye',15)+(a.following?' Unfollow':' Follow'),a.following?'gold':'outline'):''}</div>`;
  const sks=C.skills||['Dash','Forage','Flair'],qks=C.quirks||['Mudlark','Roadrunner','Rooter','Crumb Counter','Splash Queen','Sunbather'],tot=(i)=>C.total?C.total(b,i):(b.base?.[i]||0)+(b.drill?.[i]||0);
  const step=total>1?`<div class="alStep">${btn('alumStep:-1',ico('chevron-left',16),'outline',false,'Previous alum')}<small aria-live="polite">${idx}/${total}</small>${btn('alumStep:1',ico('chevron-right',16),'outline',false,'Next alum')}</div>`:'';
  return `<article class="alCard" aria-label="${esc(b.name)} alumni profile"><div class="alHero"><div class="alArt">${art(b)}<small>B${String(b.id).padStart(3,'0')} · ${b.sex==='H'?'Hen':'Rooster'} · Age ${b.age||1}</small></div><div class="alInfo"><div class="alTop"><h3>${esc(b.name)}</h3>${a.homebred?'<span class="alHB">Homebred</span>':''}${step}</div><small class="alSub">${esc(C.breeds?.[b.breed||0]?.[0]||'Classic')} · ${esc(qks[b.quirk]||'Classic')}</small>${home}<div class="alMet"><div class="alSkills">${sks.map((n,i)=>`<span>${sIco(i)}<b>${tot(i)}</b><small>${n}</small></span>`).join('')}</div>${b.status==='active'?`<span class="pips" aria-label="${b.pep||0} of 4 Pep">${[0,1,2,3].map(i=>`<i class="${i<(b.pep||0)?'lit':''}"></i>`).join('')}</span>`:''}</div></div></div><p class="alBond">${esc(a.bond)}</p>${spot}${facts}${ach}${feed}${acts}</article>`;
}

function resolve(items,o=view){
  let g=Number.isInteger(o?.group)&&GROUPS.some(x=>x.id===o.group)?o.group:0,fl=g?items.filter(a=>a.groupId===g):items;
  if(!fl.length){g=0;fl=items}
  return {g,fl,cur:fl.find(a=>a.id===o?.bird)||fl[0]||null};
}

function render(s,o=view){
  const items=list(s);
  if(!items.length){
    const d=s?.day||1,ph=s?.phase||'yard',nx=[2,5,8].find(x=>x>d||(x===d&&['yard','lineup','results'].includes(ph)));
    return `<section class="alWrap alEmpty"><div class="alRoom" data-bird="${s?.owners?.[0]?.roster?.[0]??''}"><canvas class="alScene" aria-hidden="true"></canvas></div><h3>No flock alumni yet</h3><p>Chickens you sell at auction or to the County Co-op stay here to track their farms, trophies, replays and rematches.</p><small class="alWhen">${esc(ph==='sell'?'The sell desk is open now.':nx?`Next auction opens after Day ${nx}.`:'Next auction opens next season.')}</small>${U.isOpen('market')?btn('tab:market',ico('gavel',16)+' Visit the market','gold wide'):''}</section>`;
  }
  const {g,fl,cur}=resolve(items,o),nonEmpty=GROUPS.map(x=>({...x,n:items.filter(a=>a.groupId===x.id).length})).filter(x=>x.n),vis=nonEmpty.filter(x=>!g||x.id===g);
  const idx=Math.max(0,fl.findIndex(a=>a.id===cur?.id))+1;
  const bar=`<div class="alGroups" role="group" aria-label="Filter by outcome">${btn('alumGroup:0',`All <small>${items.length}</small>`,'outline',false,'All alumni, '+items.length,` aria-pressed="${g===0}"`)}${nonEmpty.map(x=>btn('alumGroup:'+x.id,`${esc(x.short)} <small>${x.n}</small>`,'outline',false,`${x.label}, ${x.n}`,` aria-pressed="${g===x.id}"`)).join('')}</div>`;
  const shelf=`<div class="alShelf" role="region" aria-label="Sold birds by outcome">${vis.map(x=>{const mem=fl.filter(a=>a.groupId===x.id);return `<div class="alGrp"><div class="alGH"><b>${esc(x.label)}</b><small>${mem.length}</small></div><div class="alChips">${mem.map(a=>btn('alumPick:'+a.id,`<b>${esc(a.name)}</b><small>${esc(subTag(a))}</small>`,'alChip'+(a.nextRematch?' rem':''),false,`${a.name} · ${subTag(a)}`,cur&&a.id===cur.id?' aria-current="true"':'')).join('')}</div></div>`}).join('')}</div>`;
  return `<section class="alWrap">${bar}${shelf}${cur?profileHtml(s,cur,idx,fl.length):''}</section>`;
}

function paint(s,foc='',cur=null){
  const el=typeof document!=='undefined'&&document.querySelector('#popup .alWrap');
  if(el){el.outerHTML=render(s,view);if(foc)document.querySelector('#popup '+foc)?.focus({preventScroll:true});if(cur)C.a11y?.announce?.(`${cur.name} · ${cur.groupLabel} · ${cur.bond}`)}
  else if(typeof U.dialog==='function')U.dialog('Flock alumni',render(s,view));
  return cur;
}
function open(id){
  const s=U.s,items=list(s);
  view={group:0,bird:Number.isInteger(id)&&items.some(a=>a.id===id)?id:items[0]?.id??null};
  if(typeof U.dialog==='function')U.dialog('Flock alumni',render(s,view));
  return items.find(a=>a.id===view.bird)||null;
}
function action(act,id){
  const s=U.s,items=list(s);
  if(!items.length)return open();
  const n=Number(id);let foc='';
  if(act==='alumGroup'){view.group=Number.isInteger(n)&&GROUPS.some(x=>x.id===n)?n:0;const r=resolve(items,view);view.group=r.g;view.bird=r.cur?.id??null;foc=`[data-do="alumGroup:${view.group}"]`}
  else if(act==='alumPick'){if(Number.isInteger(n)&&items.some(a=>a.id===n)){view.bird=n;if(view.group&&!items.some(a=>a.id===n&&a.groupId===view.group))view.group=0;foc=`[data-do="alumPick:${n}"]`}}
  else if(act==='alumStep'){const {fl,cur}=resolve(items,view);if(fl.length){const i=Math.max(0,fl.findIndex(a=>a.id===cur?.id)),st=n<0?-1:1;view.bird=fl[(i+st+fl.length)%fl.length].id;foc=`[data-do="alumStep:${st}"]`}}
  else return null;
  return paint(s,foc,items.find(a=>a.id===view.bird)||null);
}

C.alumni={groups:GROUPS,list,grouped,byId};
U.alumni={open,action,render};
})();
