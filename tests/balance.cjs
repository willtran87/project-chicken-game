// Run node tests/balance.cjs 100 100. Keep stock game rules and measure the league without a UI.
const { Worker,isMainThread,parentPort,workerData }=require('node:worker_threads');
const os=require('node:os'),{gzipSync}=require('node:zlib');
const counties=+process.argv[2]||100,seasons=+process.argv[3]||100;
for(const f of ['engine','birds','market','planner','storage'])require('../game/'+f+'.js');
const C=CTL;
function study(county,seasons){
  const s=C.create('County-'+county),r={sales:0,offers:0,hatchery:0,relief:0,days:0,loans:0,buyers:0,net:0,maxTitles:0,careers:0,age:0};
  const stats=r.stats={};
  const count=k=>stats[k]=(stats[k]||0)+1;
  let before=[];
  let streak=Array(64).fill(0);
  const play=(type,cmd={})=>C.transact(s,{type,...cmd});
  for(let year=1;year<=seasons;year++){
    const mature=year>Math.floor(seasons/2),relief=new Set(),buyers=new Set();
    const o=s.owners[0];
    for(let day=1;day<=8;day++){
      const f=C.matchOf(s.fixtures),opp=s.owners[C.opponent(f)],tomorrow=day<7?C.matchOf(s.schedule[day]).course:day===7?6:null;
      const plan=C.aiMorning(s,o,opp,f.course,tomorrow);
      if(mature)for(const o of s.owners)for(const i of o.roster)before[i]=s.birds[i].run;
      play('lock',{plan});
      const balances=s.owners.map(b=>b.coins);
      play('compete',{tactic:C.aiWhistle(s,o,s.birds[plan.bird],s.birds[s.lineups[opp.id].bird],f.course,tomorrow)});
      // Only a losing farm can need relief at the current maximum coop size.
      for(const m of s.matches.slice(-32)){
        if(mature)for(let j=0;j<2;j++){
          const id=j?m.b:m.a;if(!id)continue;
          const band=j?m.y:m.x, bird=s.birds[band],ty=bird.breed||0,club=s.owners[id];
          count("size"+club.roster.length);count("starts"+ty);
          if(m.winner===id)count("winSize"+club.roster.length);
          if(m.energy[j]>=3){count('can');if((j?m.wb:m.wa)<0)count('coast')}
          if(s.lineups[id].drill)count('drill');
          if(m.energy[j]<2)count("tired");
          if(before[band]===2){count("two");if(!m.runs[j])count("banked")}
          if(!bird.loan)count("perm");
          if(ty>0){
            const on=m.triggers?m.triggers[j]:C.courses[m.course].heats.some(k=>C.signatureActive(bird,k,C.courses[m.course].ground,m.energy[j]));
            if(on)count("active"+ty);
          }
        }
        const id=C.opponent(m,m.winner);
        if(balances[id]+30<C.bill(s.owners[id].roster.length))relief.add(id);
      }
      play('next');
      if(s.phase==='sell'){
        play('list',{list:null});
        const l=s.lots.find(l=>l.reserve<=C.maxBid(s,o));
        const loanIDs=new Set(s.owners.filter(o=>o.id&&o.roster.every(id=>s.birds[id].loan)).map(o=>o.id));
        play('settle',{bid:l&&day===2?{bird:l.bird,max:C.maxBid(s,o)}:null});
        if(mature){
          count("markets");
          for(const id of loanIDs)count("loanFarmWindows");
          const unsold=s.sales.filter(a=>a.winner<0);
          if(unsold.length)count("idleSupply");
          if(s.sales.some(a=>a.bids.length>=8)&&unsold.length)count("pileups");
        }
        if(mature)for(const a of s.sales){
          if(a.winner>=0)count("allSold");
          if(a.bids.length>=8)count("eightBids");
          if(a.bids.length===0)count("empty");
          if(loanIDs.has(a.winner))count("loanBuyer");
          for(const b of a.bids){if(b.owner){count("bidsAI"); if(loanIDs.has(b.owner))count("loanBid")}}
          count("allLots");
          if(a.winner>=0&&a.bids.length>1)count('competitive');
          if(s.birds[a.bird].breed){count('specialLots');count('lot'+s.birds[a.bird].breed);if(a.winner>=0)count('specialSold')}
          if(a.seller>=0){r.offers++;if(a.winner>=0)r.sales++}
          else if(a.winner>=0)r.hatchery++;
          if(a.winner>=0)buyers.add(a.winner);
        }
        play('leave');
      }
    }
    const roster=s.owners.flatMap(o=>o.roster);
    play('hatch',{plan:C.aiFair(s,o)});
    if(mature){
      for(const o of s.owners.slice(1)){
        const brood=o.roster.map(id=>s.birds[id]);
        for(const b of brood)if(b.age===1&&b.parents.length===2)count("hatch"+(b.breed||0));
        count('capacity'+o.slots);if(brood.every(b=>b.loan)){count('loansNow');if(o.coins>=300)count('loansRich')}
      }
      for(const id of roster){
        const b=s.birds[id];
        if(b.status==='retired'&&!b.loan){r.careers++;r.age+=b.age}
      }
      r.relief+=relief.size;r.days+=64;r.buyers+=buyers.size;
    }
    for(const b of s.owners){
      streak[b.id]=b.roster.every(id=>s.birds[id].loan)?streak[b.id]+1:0;
      if(mature&&streak[b.id]>=3)r.loans++;
    }
    play('season');
  }
  C.checkImport(C.storage.validate(s));
  r.money=s.owners.map(o=>o.coins);
  r.net=r.money.reduce((a,b)=>a+b)-64*320;
  r.maxTitles=Math.max(...s.owners.map(o=>o.titles));
  r.gzip=gzipSync(JSON.stringify(s)).length;
  r.strategies=C.styles.map((_,i)=>{
    const clubs=s.owners.slice(1).filter(o=>o.style===i);
    return [clubs.length,clubs.reduce((v,o)=>v+o.titles,0)];
  });
  return r;
}
if(!isMainThread){
  const {id,count,n,years}=workerData;
  for(let i=id;i<n;i+=count)parentPort.postMessage(study(i,years));
}else{
  const count=Math.min(counties,14,Math.max(1,os.availableParallelism()-2)),runs=[];
  function report(){
    const sum=k=>runs.reduce((v,r)=>v+r[k],0);
    const quantile=(arr,f)=>arr.sort((x,y)=>x-y)[Math.floor(f*arr.length)];
    const metrics={};for(const r of runs)for(const [k,v] of Object.entries(r.stats))metrics[k]=(metrics[k]||0)+v;
    const cash=runs.flatMap(r=>r.money);
    console.log(JSON.stringify({metrics,counties,seasons,matches:counties*seasons*256,medianCash:quantile(cash,.5),p90Cash:quantile(cash,.9),
      coinDelta:sum('net'),relief:sum('relief')/sum('days'),allLoan3Years:sum('loans')/sum('days'),
      buyerShare:sum('buyers')/sum('days'),ownerLots:sum('offers'),sold:sum('sales'),sellThrough:sum('sales')/sum('offers'),
      hatcherySales:sum('hatchery'),retirementAge:sum('age')/sum('careers'),championShare:sum('maxTitles')/(4*seasons*counties),meanGzipBytes:sum('gzip')/counties,
      titlesPerSim:Object.fromEntries(C.styles.map((style,i)=>[style,runs.reduce((v,r)=>v+r.strategies[i][1],0)/runs.reduce((v,r)=>v+r.strategies[i][0],0)]))},null,2));
  }
  for(let id=0;id<count;id++)new Worker(__filename,{workerData:{id,count,n:counties,years:seasons}}).on('message',r=>{
    runs.push(r);if(runs.length===counties)report();
  });
}
