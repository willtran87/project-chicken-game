// Same county seeds for every policy. No policy reads future draws or AI orders.
// node tests/opening.cjs 420 [policy ...]   (run from the project root)
'use strict';
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
for(const mod of ['engine','birds','market','planner'])require('../game/'+mod+'.js');
const C=CTL;
const policies={
  fit:{},Mabel:{},Barnaby:{},alternate:{},coast:{},first:{},last:{},risk:{bank:5},third:{bank:3},
  training:{train:'fit'},builder:{train:'fit',limit:4},buy130:{bid:130},both130:{train:'fit',bid:130},
  buy:{bid:200},both:{bid:200,train:'fit'},forager:{train:1},forager2:{train:1,limit:4},
  rotateDash:{train:0},show:{train:2},rosette:{train:'inverse'},foragebuy:{train:1,bid:200},
  foragefirst:{train:1},foragelast:{train:1},foragecoast:{train:1},
  work:{train:'fit',job:1},eggs:{train:'fit',job:2},care:{train:'fit',job:3},
  sprint:{train:'fit',signal:1},pace:{train:'fit',signal:2},focus:{train:'fit',signal:3},counter:{train:'fit',signal:4},lateWhistle:{train:'fit',read:true},lateCounter:{train:'fit',read:true,signal:4},
  recruit:{train:'fit',shop:0},special:{train:'fit',shop:2},signature:{train:'fit',shop:2,signal:5},
  cup:{train:'fit',job:1,cup:true},mixed:{train:'fit',shop:2,job:1,cup:true,signal:5},
  ranch:{train:1,shop:0,job:2,cup:true},recovery:{train:'fit',shop:2,job:3,cup:true}
};
const choices=workerData?.choices||[...new Set(['fit',...process.argv.slice(3)])];
if(choices.length===1)choices.push(...Object.keys(policies).slice(1));
const n=workerData?.n||+process.argv[2]||420;
function run(seed,style){
  const s=C.create('Flight-'+seed),o=s.owners[0],cfg=policies[style];
  const act=(type,cmd={})=>C.transact(s,{type,...cmd});
  let wins=0,tired=0,price=0,drills=0,calls=0,decisive=0;
  if(cfg.job){act('job',{job:cfg.job});act('contract',{index:cfg.job-1})}
  for(let d=1;d<=8;d++){
    if(d===3&&cfg.shop!=null){
      const index=[cfg.shop,cfg.shop+1].sort((i,j)=>C.shopBird(s,j).b.base[1]-C.shopBird(s,i).b.base[1])[0];
      price=C.shopBird(s,index).price;act('recruit',{index});
    }
    if(cfg.cup){
      const pick=o.roster.map(id=>C.cupCard(s,id)).filter(t=>t?.x.pep).sort((a,b)=>b.x.pep-a.x.pep)[0];
      if(pick)act('cup',{bird:pick.x.id,tactic:pick.x.pep>=3?0:-1});
    }
    const f=C.matchOf(s.fixtures),course=C.courses[f.course],bank=o.roster.filter(id=>s.birds[id].run>=(cfg.bank||2));
    const score=id=>{
      const a=s.birds[id],b=bank.includes(id)?{...a,run:0}:a;
      return course.heats.reduce((sum,k,h)=>sum+C.skill(b,k,course.ground,h),0)+(b.pep>=3?3:0)+.6*Math.min(b.run,3)+.01*b.pep;
    };
    let bird=o.roster.slice().sort((a,b)=>score(b)-score(a))[0],drill;
    if(style==='Mabel')bird=1;
    if(style==='Barnaby')bird=2;
    if(style==='alternate')bird=1+(d-1)%2;
    if(cfg.train!=null&&(d<=2||drills<cfg.limit)){
      const id=3-bird,skill=cfg.train==='fit'?(id===1?0:2):cfg.train==='inverse'?(id===1?2:0):cfg.train;
      if(s.birds[id].drill[skill]<2){drill={bird:id,skill};drills++}
    }
    act('lock',{plan:{bank,bird,drill}});
    const a=s.birds[bird],b=s.birds[s.lineups[C.opponent(f)].bird];
    if(a.pep<2)tired++;
    let tactic=-1,signal=0;
    if(cfg.read&&a.pep>=3){
      act('hold',{heat:0});act('hold',{heat:1});
      const live=C.liveRace(s);
      if(live.score===1){
        tactic=2;
        if(cfg.signal&&b.pep>=3&&live.wa<0&&live.wb<0){signal=4;calls++}
      }
    }else if(a.pep>=3&&!style.endsWith('coast')){
      signal=C.canSignal(a,0,cfg.signal)?cfg.signal:0;
      const values=[0,1,2].map(i=>C.canSignal(a,i,signal)?
        C.tactics(b).reduce((sum,x)=>sum+C.majority(C.chances(a,b,f.course,i,x,signal)),0):-1);
      tactic=style.endsWith('first')?0:style.endsWith('last')?2:values.indexOf(Math.max(...values));
      if(signal)calls++;
    }
    act('compete',{tactic,signal});
    const m=C.recordFor(s,s.last);
    if(!m.winner)wins++;
    if(C.callImpact(m)?.decisive)decisive++;
    act('next');
    if(s.phase==='sell'){
      act('list',{list:null});
      let bid=null;
      if(d===2&&cfg.bid){
        const cap=Math.min(cfg.bid,C.maxBid(s,o));
        const [lot]=s.lots.filter(l=>l.reserve<=cap).sort((u,v)=>s.birds[v.bird].base[1]-s.birds[u.bird].base[1]||u.reserve-v.reserve);
        if(lot)bid={bird:lot.bird,max:cap};
      }
      act('settle',{bid});price+=s.sales.find(a=>a.winner===0)?.price||0;
      act('leave');
    }
  }
  const promoted=+(C.standings(s,o.div).indexOf(0)<2);
  const r=C.board(s),cash=o.coins,perchReady=!C.pairError(s,o,1,2,[]);
  if(o.roster.length===3)act('move',{bird:o.roster[2]});
  const canHatch=!C.pairError(s,o,1,2,[]);
  if(o.stamps&&canHatch)act('genes',{sex:'H',focus:-1});
  const breed=C.eggTypes(s.birds[1],s.birds[2]).at(-1);
  act('hatch',{plan:canHatch?{pair:[1,2],breed}:{}});
  act('season');
  return {winPct:wins*12.5,promotionPct:promoted*100,cash,openingCash:o.coins,tired,calls,decisive,price,
    boughtPct:+!!price*100,perchReadyPct:+perchReady*100,hatchedPct:+canHatch*100,sideIncome:r.earnings,
    contractPct:+r.paid*100,stampPct:+r.stamp*100,cupPct:+!!o.cups*100};
}
if(!isMainThread){
  const rows=[];
  for(let i=workerData.i;i<n;i+=workerData.threads)rows.push(Object.fromEntries(choices.map(t=>[t,run(i,t)])));
  parentPort.postMessage(rows);
}else{
  const data=[],threads=Math.min(n,12);
  const avg=arr=>arr.reduce((a,b)=>a+b,0)/arr.length;
  function report(){
    const out={seeds:n};
    for(const t of choices){
      const v=data.map(row=>row[t].winPct-row.fit.winPct),mean=avg(v);
      out[t]=Object.fromEntries(Object.keys(data[0][t]).map(k=>[k,+avg(data.map(d=>d[t][k])).toFixed(2)]));
      out[t].paired95HalfWidth=+(1.96*Math.sqrt(avg(v.map(x=>(x-mean)**2))/Math.max(1,n-1))).toFixed(2);
    }
    if(out.lateWhistle&&out.lateCounter){
      const delta=data.map(t=>t.lateCounter.winPct-t.lateWhistle.winPct),mean=avg(delta);
      out.timing={extraWins:Math.round(mean*n/12.5),differencePoints:+mean.toFixed(3),
        paired95HalfWidth:+(1.96*Math.sqrt(avg(delta.map(x=>(x-mean)**2))/Math.max(1,n-1))).toFixed(3)};
    }
    console.log(JSON.stringify(out,null,2));
  }
  for(let i=0;i<threads;i++)new Worker(__filename,{workerData:{i,threads,n,choices}}).on('message',rows=>{
    data.push(...rows);if(data.length===n)report();
  });
}
