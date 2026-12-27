// Multi-season player-seat test. Same plans and seeds, varying the shift.
// Run node tests/farm-strategies.cjs 64 20 [single|market|scout]
// In single mode, use each investment separately on the same Forage seeds.
'use strict';
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
for(const mod of ['engine','birds','market','planner','storage'])require('../game/'+mod+'.js');
const C=CTL,assert=require('node:assert/strict');
const counties=workerData?.counties||+process.argv[2]||64,years=workerData?.years||+process.argv[3]||20;
const mode=workerData?.mode||process.argv[4]||'default';
const scenarios=mode==='scout'?
  [1,2,3].flatMap(job=>['special','collector'].map(route=>({name:C.jobs[job]+' '+route,job,invest:'all',route}))):
  mode==='market'?
  [1,2,3].flatMap(job=>['auction','both','hatchery'].map(route=>({name:C.jobs[job]+' '+route,job,invest:'all',route}))):
  mode==='single'?
  ['relay','clinic','heritage'].map(only=>({name:'Forage '+only,job:1,invest:only})):
  [...C.jobs.map((name,job)=>({name,job})),...[1,2,3].map(job=>({name:C.jobs[job]+' invested',job,invest:'all'}))];
function career(seed,job,invest,route){
  const use=option=>(invest==='all'||invest===option)&&!(route==='auction'&&option==='heritage');
  const purchases=new Set();
  const s=C.create('Homestead-'+seed),o=s.owners[0];
  const act=(type,data={})=>C.transact(s,{type,...data});
  const mature={bids:0,attempts:0,sold:0,spent:0,starts:0,parents:0,instant:0,stars:0,newTypes:0,sinks:0,entries:0,shields:0,vet:0,legacy:0,relief:0,rich:0,seasons:0,wins:0,contracts:0,sideIncome:0,trophies:0,stamps:0,hatches:0,expenses:0,cash:0,dues:0,projects:0,loans:0};
  for(let y=1;y<=years;y++){
    const late=y>Math.floor(years/2);
    // Invest surplus only. Protect day-to-day commitments and keep saving for construction.
    const shopping=invest&&y>=3&&o.coins>=420;
    if(shopping&&use('relay'))act('relay');
    if(job){act('job',{job});act('contract',{index:job-1})}
    let expenses=0,recruit=null,offers=0,paid=0;
    const initialTypes=Object.keys(s.discoveries||{}).length;
    for(let d=1;d<=8;d++){
      // Buy long-term upgrades without using the money set aside for an egg.
      if(job)for(const i of [0,3,5,4,2,1,6,7,8]){
        const [,price,,,eligible]=C.projects[i];
        if(!C.installed(o,i)&&eligible(s,o)&&C.spendable(o)>=price+115){
          expenses+=price;act('project',{project:i});break;
        }
      }
      const flock=()=>o.roster.map(id=>s.birds[id]);
      if(d===1&&C.shopRoom(s)>=230&&(flock().some(b=>b.loan)||o.roster.length<3)){
        const hens=flock().filter(b=>b.sex==='H'&&!b.loan).length;
        act('recruit',{index:hens?3:2});
      }
      const f=C.matchOf(s.fixtures),other=C.opponent(f),tom=d<7?C.matchOf(s.schedule[d]).course:d===7?6:null;
      if(shopping&&use('clinic')&&C.installed(o,5)&&!s.board.vet&&C.spendable(o)>=230){
        const patient=flock().filter(b=>b.pep<=2).sort((a,b)=>a.pep-b.pep)[0];
        if(patient)act('vet',{bird:patient.id});
      }
      const plan=C.aiMorning(s,o,s.owners[other],f.course,tom);
      if(job){
        const reserve=flock().filter(b=>b.id!==plan.bird&&b.pep>1).sort((a,b)=>b.pep-a.pep)[0];
        if(reserve&&C.cupCard(s,reserve.id))act('cup',{bird:reserve.id,tactic:reserve.pep>=3?0:-1});
      }
      if(plan.drill&&C.spendable(o)<C.drillCost(o))plan.drill=null;
      if(late&&purchases.has(plan.bird))mature.starts++;
      act('lock',{plan});
      const a=s.birds[plan.bird],b=s.birds[s.lineups[other].bird],tactic=C.aiWhistle(s,o,a,b,f.course,tom);
      const signal=job&&C.canSignal(a,tactic,5)?5:0;
      act('compete',{tactic,signal});act('next');
      if(s.phase==='sell'){
        if(o.slots<5&&C.spendable(o)>320)act('expand');
        // Only shop for a missing pairing, and leave the fair budget intact.
        const needMate=route&&y>=3&&!recruit&&!C.farmHasPair(s);
        const shoppingForMate=needMate||(route==='collector'&&y>=3&&!recruit&&o.coins>=520);
        const shop=route==='special'||route==='hatchery',cost=route==='special'?155:115;
        const limit=Math.min(175,C.maxBid(s,o)-120);
        if(shoppingForMate&&shop&&limit>=cost){
          const index=(route==='special'?[2,3]:[0,1]).find(i=>C.marketPair(s,C.shopBird(s,i).b));
          if(index!=null){
            offers++;act('recruit',{index});recruit=o.roster.at(-1);paid=cost;
          }
        }
        act('list',{list:null});
        let bid=null;
        if(shoppingForMate&&!shop&&limit>0){
          const lot=C.pairLots(s).find(l=>l.reserve<=limit&&(needMate||l.fresh.length));
          if(lot){
            bid={bird:lot.bird,max:Math.min(limit,Math.max(lot.reserve,C.value(s.birds[lot.bird])+20))};
            offers++;
          }
        }
        act('settle',{bid});
        const won=s.sales.find(l=>l.winner===0);
        if(won){recruit=won.bird;paid=won.price}
        if(recruit)purchases.add(recruit);
        act('leave');
      }
    }
    const eligible=id=>!s.birds[id].loan&&s.birds[id].age<5;
    const members=o.roster.filter(eligible);
    if(members.length===o.slots){
      const saved=route==='collector'&&recruit?C.marketPair(s,s.birds[recruit])?.pair:[];
      const extra=members.find(id=>!saved?.includes(id)&&members.some(q=>id!==q&&s.birds[q].sex===s.birds[id].sex));
      if(extra)act('move',{bird:extra});
    }
    const plan=C.aiFair(s,o),r=C.board(s);
    if(route==='collector'&&recruit){
      const offer=C.marketPair(s,s.birds[recruit]);
      if(offer?.fresh.length&&!C.pairError(s,o,...offer.pair,[])){plan.pair=offer.pair;plan.retire=[]}
    }
    if(plan.pair&&C.pairError(s,o,...plan.pair,plan.retire))plan.pair=null;
    // At fair night use the most recent compatible alumnus only when the current pair cannot hatch.
    if(!plan.pair&&use('heritage')&&y>=3&&C.installed(o,7)&&C.spendable(o)>=300){
      const alumni=Object.values(s.birds).filter(b=>C.hallParent(s,b)).reverse();
      outer:for(const b of alumni){
        act('legacy',{bird:b.id});
        for(const id of members.filter(id=>o.roster.includes(id))){
          const pair=b.sex==='H'?[b.id,id]:[id,b.id];
          if(!C.pairError(s,o,...pair,[])){plan.pair=pair;plan.retire=[];break outer}
        }
      }
    }
    if(plan.pair){
      const types=C.eggTypes(...plan.pair.map(id=>s.birds[id]));
      plan.breed=types.find(t=>t&&!s.discoveries?.[t])||types.at(-1);
      if(job)act('genes',{sex:o.stamps?(o.roster.filter(id=>s.birds[id].sex==='H').length<2?'H':'R'):'',focus:C.installed(o,7)?y%3:-1});
    }
    act('hatch',{plan});
    if(late){
      const m=mature;
      m.bids+=offers;m.attempts+=+(offers>0);m.sold+=+!!recruit;m.spent+=paid;
      m.instant+=+!!(recruit&&s.seasonReport.chick&&plan.pair.includes(recruit));
      m.parents+=+!!(s.seasonReport.chick&&plan.pair.some(id=>purchases.has(id)));
      m.stars+=+!!s.seasonReport.star;
      m.newTypes+=Object.keys(s.discoveries||{}).length-initialTypes;
      m.sinks+=s.seasonReport.harvest.invested;m.entries+=+!!r.relayDay;m.shields+=+!!r.relayWon;m.vet+=+!!r.vet;
      m.legacy+=+!!(s.seasonReport.chick&&plan.pair.some(id=>s.birds[id].legacyChick===s.seasonReport.chick));m.relief+=+s.ledger.some(l=>l.season===y&&l.reason==='County feed relief');m.rich+=+(o.coins>750);
      m.seasons++;m.wins+=r.wins;m.contracts+=+r.paid;m.sideIncome+=r.earnings;
      m.trophies+=+(s.seasonReport.harvest.rounds===3);m.stamps+=+r.stamp;
      m.hatches+=+!!s.seasonReport.chick;m.expenses+=expenses;m.cash+=o.coins;m.dues+=s.seasonReport.dues;
      m.projects+=o.projects?.length||0;m.loans+=+o.roster.every(id=>s.birds[id].loan);
    }
    act('season');
    assert.equal(s.board,undefined);
  }
  C.checkImport(C.storage.validate(s));return mature;
}
if(!isMainThread){
  for(let i=workerData.index;i<counties;i+=workerData.threads)parentPort.postMessage(scenarios.map(({job,invest,route})=>career(i,job,invest,route)));
}else{
  const data=[],threads=Math.min(counties,12);
  function report(){
    const out={counties,years};
    for(const [k,{name:job}] of scenarios.entries()){
      const sum=key=>data.reduce((n,r)=>n+r[k][key],0),n=sum('seasons');
      const avg=key=>+(sum(key)/n).toFixed(2),pct=(key,d=1)=>+(100*sum(key)/n/d).toFixed(2);
      out[job]={seasons:n,winPct:pct('wins',8),contractPct:pct('contracts'),cupPct:pct('trophies'),stampPct:pct('stamps'),
        hatchPct:pct('hatches'),allLoanPct:pct('loans'),meanCash:avg('cash'),sideIncome:avg('sideIncome'),meanDues:avg('dues'),meanProjects:avg('projects'),newBuildingSpend:avg('expenses'),
        investments:avg('sinks'),relayEntryPct:pct('entries'),shieldsPct:pct('shields'),clinicPct:pct('vet'),heritagePct:pct('legacy'),reliefPct:pct('relief'),above750Pct:pct('rich')};
      if(mode==='market'||mode==='scout')Object.assign(out[job],{offers:sum('bids'),shoppingPct:pct('attempts'),buyPct:pct('sold'),meanSpend:avg('spent'),
        costPerPurchase:+(sum('spent')/Math.max(1,sum('sold'))).toFixed(2),startsPct:pct('starts',8),
        parentPct:pct('parents'),purchaseHatchedPct:pct('instant'),starPct:pct('stars'),newTypes:sum('newTypes')});
    }
    console.log(JSON.stringify(out,null,2));
  }
  for(let index=0;index<threads;index++)new Worker(__filename,{workerData:{threads,index,counties,years,mode}}).on('message',row=>{
    data.push(row);if(data.length===counties)report();
  });
}
