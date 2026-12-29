// Rules shared by humans and simulated farms. Only phase commands advance the county.
(() => {
  'use strict';
  const C = globalThis.CTL = {};
  const courses = [
    ['Bean Stall Sprint',[0,1,0],'Dry',['Dodge the cart','Find a bean','Paper bag dash']],
    ['Worm Derby',[1,0,1],'Mud',['Spot the worm','Cross the plank','Untangle decoys']],
    ['Puddle Parade',[2,0,2],'Mud',['Strike a pose','Skirt the puddle','Take a bow']],
    ['Cider Cup',[0,2,0],'Dry',['Vault a crate','Balance an apple','Race the barrel']],
    ['Seed Detectives',[1,2,1],'Dry',['Pick the seed','Bluff the scarecrow','Solve the feeder']],
    ['Lantern Revue',[2,1,2],'Mud',['Raise the curtain','Find the switch','Hay bale finale']],
    ['County Medley',[0,1,2],'Neutral',['Grandstand sprint','Golden kernel','Annual photo']]
  ].map(([name,heats,ground,beats])=>({name,heats,ground,beats}));
  const pots = [0,0,18,32,56,96], premiums=[0,0,1,2,4,9], awards=[40,30,20,18,16,12,10,8];
  const tiers=['Crown','County','Market','Backyard'];
  const styles=['Tactician','Streak chaser','Breeder','Dealer','Collector','Thrifty'];
  const tier=d=>tiers[Math.floor(d/2)], division=d=>tier(d)+' '+(d%2?'B':'A'), mult=o=>4-Math.floor(o.div/2);
  const skills=['Dash','Forage','Flair'];
  const check=(ok,msg)=>{ if(!ok)throw Error(msg) };
  // Domain-separated seeds ensure a replay or roster sort never consumes a game draw.
  function int(s,n,...keys){
    check(Number.isInteger(n)&&n>=1&&n<=4294967296,'Invalid random range.');
    let str=JSON.stringify([s.seed,s.season,s.day,...keys]),h=2166136261;
    for(let i=0;i<str.length;i++) h=Math.imul(h^str.charCodeAt(i),16777619);
    let x;
    do{
      let t=h=(h+0x6D2B79F5)|0;
      t=Math.imul(t^(t>>>15),t|1);
      t^=t+Math.imul(t^(t>>>7),t|61);
      x=(t^(t>>>14))>>>0;
    }while(x>=4294967296-4294967296%n);
    return x%n;
  }
  function shuffle(s,arr,...keys){
    let a=arr.slice();
    for(let i=a.length-1;i;i--){let j=int(s,i+1,...keys,i); [a[i],a[j]]=[a[j],a[i]]}
    return a;
  }
  // Shared housing makes a third starter practical. Three pasture birds share a feed unit.
  const bill=(n,o)=>12+9*Math.min(2,n)+4*Math.max(0,n-2)+Math.ceil((o?.pasture?.length||0)/3)-(o?.projects?.includes(4)?2:0);
  // Raced for another farm at some time, so its record is not all yours.
  const wellTravelled=b=>Boolean(b.transfers?.some(t=>t&&(t.from>0||t.to>0)));
  const spendable=(o,n=o.roster.length)=>Math.max(0,o.coins-2*bill(n,o));
  function money(s,o,delta,reason){
    check(Number.isSafeInteger(delta)&&o.coins+delta>=0,'Not enough coins.');
    o.coins+=delta;
    if(!o.id&&delta){
      const serial=s.cashSerial=(s.cashSerial||0)+1;
      s.ledger.unshift({id:'S'+s.season+'-D'+s.day+'-C'+serial,phase:s.phase,season:s.season,day:s.day,delta,reason,balance:o.coins});
      s.ledger.length=Math.min(160,s.ledger.length);
    }
  }
  function bank(s,o,b){
    if(!b.run)return;
    check(b.owner===o.id,'That bird has changed farms.');
    o.prestige+=premiums[b.run]*mult(o);
    money(s,o,pots[b.run],b.name+' · '+b.run+' wins banked');
    if(b.run===5)b.golds=(b.golds||0)+1;
    b.run=0;
  }
  function grudge(s,id,other,points,message,bird=null){
    if(id===other||id<0||other<0)return;
    const o=s.owners[id];
    o.rivalry[other]=Math.min(100,(o.rivalry[other]||0)+points);
    const key=[s.season,s.day,id,other,points,s.phase,bird].join('-');
    o.memories.unshift({id:key,season:s.season,day:s.day,other,message,points,bird});
    o.memories.length=Math.min(12,o.memories.length);
  }
  const total=(b,i)=>b.base[i]+b.drill[i]+Number(b.knack===i)+Number((b.podium?.xp[i]||0)>=6);
  function skill(b,i,ground,h,call,counter,foe){
    const mod=ground==='Neutral'||Math.floor(b.quirk/2)!==i?0:
      ((b.quirk%2===0)===(ground==='Mud')?1:-1);
    return total(b,i)+mod-(b.pep<2?1:0)+C.bonus(b,i,ground,h,call,counter,foe);
  }
  // Calls grew stronger in the second rule set. A race remembers which set it
  // ran under, so older replays, scorecards and codes still add up.
  const callRules=[null,
    {whistle:3,sprint:4,tired:-1,pace:1,focus:2,carry:1,counter:[6,2],signature:3,low:15,high:85},
    {whistle:6,sprint:8,tired:-2,pace:3,focus:4,carry:2,counter:[9,3],signature:7,low:10,high:90}];
  const RULES=2,rulesOf=m=>callRules[m?.rules||1];
  function heatChance(x,y,runX,runY,rules=RULES){
    const {low,high}=callRules[rules];
    return Math.min(high,Math.max(low,50+5*(x-y)+Math.min(3,runX)-Math.min(3,runY)));
  }
  function chances(a,b,course,wa=-1,wb=-1,sa=0,sb=0,rules=RULES){
    const {ground,heats}=courses[course],{whistle}=callRules[rules];
    if(sa||sb)return heats.map((i,h)=>heatChance(
      skill(a,i,ground,h,wa,wb,b)+C.boost(sa,h,wa,wb,a,i,ground,b,rules),
      skill(b,i,ground,h,wb,wa,a)+C.boost(sb,h,wb,wa,b,i,ground,a,rules),a.run,b.run,rules));
    return heats.map((i,h)=>heatChance(skill(a,i,ground,h,wa,wb,b)+whistle*(wa===h),skill(b,i,ground,h,wb,wa,a)+whistle*(wb===h),a.run,b.run,rules));
  }
  const majority=([a,b,c])=>((a*b+a*c+b*c)*100-2*a*b*c)/10000;
  const tactics=b=>b.pep>=3?[-1,0,1,2]:[-1];
  // Public bounds, independent of the rival planner. A higher tier can
  // use advanced calls. Forecast all legal replies, never the sealed one.
  function possibleCalls(b,div=7){
    const choices=[[-1,0]];
    if(b.pep>=3)for(let k=0;k<3;k++){
      const options=div<2?[0,1,2,3,4,5]:div<4?[0,1,2,3]:[0];
      for(const sig of options)if(C.canSignal(b,k,sig))choices.push([k,sig]);
    }
    return choices;
  }
  C.possibleCalls=possibleCalls;
  function forecast(a,b,course,move,div){
    const p=possibleCalls(b,div).map(([other,sig])=>majority(chances(a,b,course,move,other,0,sig)));
    return [Math.min(...p),Math.max(...p)];
  }
  function standings(s,d){
    const ids=s.divisions[d].slice(),tied={};
    const cmp=(a,b)=>s.owners[b].wins-s.owners[a].wins||s.owners[b].heats-s.owners[a].heats;
    for(const m of s.matches){
      if(m.season===s.season&&m.day<=7&&ids.includes(m.a)&&!cmp(m.a,m.b))tied[m.winner]=(tied[m.winner]||0)+1;
    }
    return ids.sort((a,b)=>cmp(a,b)||(tied[b]||0)-(tied[a]||0)||s.divisions[d].indexOf(a)-s.divisions[d].indexOf(b));
  }
  const matchOf=(list,id=0)=>list.find(m=>m.a===id||m.b===id);
  const opponent=(m,id=0)=>m.a===id?m.b:m.a;
  function today(s){
    if(s.day<8) s.fixtures=s.schedule[s.day-1];
    else{
      s.fixtures=[];
      for(let i=0;i<8;i+=2){
        const a=standings(s,i),b=standings(s,i+1);
        for(let j=0;j<8;j++)s.fixtures.push({a:a[j],b:b[j],course:6,rank:j+1});
      }
    }
    s.phase='yard';
    s.lineups=[];s.openCoins=s.owners[0].coins;
    s.window=null;
  }
  // Two Dash or two Flair heats, so one of a new farm's starters clearly suits the day.
  const suitsStarter=c=>courses[c].heats.filter(k=>k!==1).length>1;
  function calendar(s){
    s.day=1;
    s.schedule=Array.from({length:7},()=>[]);
    s.divisions=s.divisions.map((ids,d)=>{
      let seats=shuffle(s,ids,'seats',d), circle=seats.slice();
      const cards=shuffle(s,[0,1,2,3,4,5],'cards',d).concat(int(s,6,'repeat',d));
      if(s.season===1&&ids.includes(0)){
        const first=cards.findIndex(suitsStarter);
        [cards[0],cards[first]]=[cards[first],cards[0]];
      }
      for(let j=0;j<7;j++){
        for(let k=0;k<4;k++)s.schedule[j].push({a:circle[k],b:circle[7-k],course:cards[j]});
        circle.splice(1,0,circle.pop());
      }
      return seats;
    });
    today(s);
  }
  function create(seed='Honeycomb',farm='Pennyroyal Farm',mode='standard'){
    const s={schema:1,rulesVersion:1,contentVersion:2,revision:0,savedNews:[],watchlist:[],milestones:{},seed,season:1,day:1,owners:[],birds:{},nextBand:1,divisions:Array.from({length:8},()=>[]),
      matches:[],series:{},news:[],ledger:[],lots:[],sales:[],archive:[],pins:[],replays:[],marketLog:[],honors:[],seasonReport:null};
    const seats=shuffle(s,Array.from({length:63},(_,i)=>i+1),'clubs');
    seats.splice(48+int(s,16,'home'),0,0);
    for(let id=0;id<64;id++){
      const div=Math.floor(seats.indexOf(id)/8);
      const profile=id?C.identity(id,s):{farm,name:'You',style:0,risk:50,favorite:0};
      if(id)profile.risk=[40,85,45,55,50,20][profile.style]+int(s,11,'risk',id)-5;
      s.owners.push({...profile,id,div,preferredColor:int(s,4,'preferred',id),coins:320,slots:3,roster:[],prestige:0,wins:0,heats:0,titles:0,rivalry:{},
        memories:[],decor:[],golden:false,raised:0,career:0,played:0});
      s.divisions[div].push(id);
      for(const kind of ['hen','rooster'])C.spawn(s,id,kind,'start'+id+kind);
    }
    calendar(s);
    preview(s);
    if(mode&&mode!=='standard'&&C.modes)C.modes.applyStart(s,mode);
    return s;
  }
  function tom(s,id){return s.day<7?matchOf(s.schedule[s.day],id).course:s.day===7?6:null}
  function morning(s,input){
    check(input&&typeof input==='object','Invalid lineup plan.');
    const plans=s.owners.map(o=>{
      if(!o.id)return input;
      const m=matchOf(s.fixtures,o.id);
      return C.aiMorning(s,o,s.owners[opponent(m,o.id)],m.course,tom(s,o.id));
    });
    s.lineups=plans.map((p,i)=>{
      const o=s.owners[i],b=s.birds[p.bird];
      check(o.roster.includes(p.bird),'Pick a chicken in your yard.');
      check(p.bank==null||Array.isArray(p.bank),'Invalid bank choice.');
      const bankIds=p.bank||[];
      check(new Set(bankIds).size===bankIds.length&&bankIds.every(id=>o.roster.includes(id)),'Invalid bank choice.');
      const banked=bankIds.reduce((v,id)=>v+(pots[s.birds[id]?.run]||0),0);
      if(p.drill){
        check(typeof p.drill==='object','Invalid training plan.');
        const d=s.birds[p.drill.bird],k=p.drill.skill;
        check(o.roster.includes(p.drill.bird)&&d!==b,'Your entrant cannot drill today.');
        check(Math.max(0,o.coins+banked-2*bill(o.roster.length,o))>=C.drillCost(o),'Keep two days of feed in reserve.');
        check([0,1,2].includes(k)&&d.drill[k]<2&&d.drill.reduce((x,y)=>x+y,0)<3,'Training limit reached.');
      }
      for(let id of bankIds)bank(s,o,s.birds[id]);
      if(p.drill){
        const d=s.birds[p.drill.bird],k=p.drill.skill;
        money(s,o,-C.drillCost(o),d.name+' · '+skills[k]+' drill');
        d.drill[k]++;
        C.learn(d,'D');
        if(!d.build)d.build=k+1;
      }
      return {bird:p.bird,drill:p.drill?.bird??null,banked};
    });
    s.phase='lineup';
  }
  function rivalOrder(s,o){
    const m=matchOf(s.fixtures,o.id);
    return C.aiWhistle(s,o,s.birds[s.lineups[o.id].bird],s.birds[s.lineups[opponent(m,o.id)].bird],m.course,tom(s,o.id));
  }
  // Holding the whistle commits one unboosted leg. Reconstruct the completed
  // prefix from the same seeds as settlement, without paying out or revealing
  // the rival's future order. No duplicate match or separate RNG to persist.
  function rivalSignal(s,o,wh){
    if(!o||!o.id||o.div>=4||wh<0||typeof C.aiSignal!=='function')return 0;
    const m=matchOf(s.fixtures,o.id);
    const bird=s.birds[s.lineups[o.id].bird],opp=s.birds[s.lineups[opponent(m,o.id)].bird];
    return C.aiSignal(s,o,bird,opp,m.course,wh,tom(s,o.id))||0;
  }
  function raceLegs(s,m,wa,wb,count,sa=0,sb=0){
    const {a,b,course}=m;
    const x=s.birds[s.lineups[a].bird],y=s.birds[s.lineups[b].bird];
    check(tactics(x).includes(wa)&&tactics(y).includes(wb),'A whistle needs at least three Pep.');
    const p=chances(x,y,course,wa,wb,sa,sb).slice(0,count),rolls=p.map((_,k)=>1+int(s,100,'heat',a,b,k));
    const heats=p.map((pc,k)=>rolls[k]<=pc?a:b), score=heats.filter(h=>h===a).length;
    return {p,rolls,heats,score};
  }
  function liveRace(s){
    check(s.phase==='lineup','No active race.');
    const m=matchOf(s.fixtures),other=opponent(m),count=s.held||0;
    const rival=count?rivalOrder(s,s.owners[other]):-1;
    const shown=rival<count?rival:-1,wa=m.a?shown:-1,wb=m.b?shown:-1;
    const x=s.birds[s.lineups[m.a].bird],y=s.birds[s.lineups[m.b].bird];
    const sig=shown<0?0:rivalSignal(s,s.owners[other],shown);
    const look=C.raceLook(x,y,m.course,wa,wb,sig===5);
    if(sig===5)look.triggers[Number(m.a===0)]|=1<<shown;
    return {...m,rules:RULES,season:s.season,day:s.day,x:x.id,y:y.id,...look,...(sig?{rivalSignal:sig}:{}),
      wa,wb,temper:[m.a,m.b].map(id=>C.mood(s.birds[s.lineups[id].bird])),
      ...raceLegs(s,m,wa,wb,count,m.a?sig:0,m.b?sig:0)};
  }
  // The other races on the same track. Every farm in a league runs the same
  // course on the same day. Once the day is settled these are its records. Until
  // then they come from the same seeds, and only go as far as this race has. At
  // the fair two leagues meet in eight races, and four of them run at a time.
  function alongside(s,m){
    if(!s||m.exhibition||m.tournament||m.a==null||!s.owners[m.a])return [];
    const near=o=>!m.rank||Math.ceil(o.rank/4)===Math.ceil(m.rank/4);
    const same=o=>o.season===m.season&&o.day===m.day&&o.div===m.div&&o.id!==m.id&&near(o);
    if(m.id!=null)return s.matches.filter(same);
    if(s.phase!=='lineup')return [];
    const div=s.owners[m.a].div,count=m.heats?.length||0;
    return s.fixtures.filter(f=>f.a!==m.a&&s.divisions[div].includes(f.a)&&near(f)).map(f=>{
      const birds=[f.a,f.b].map(id=>s.birds[s.lineups[id].bird]);
      const calls=[f.a,f.b].map(id=>count?rivalOrder(s,s.owners[id]):-1),[wa,wb]=calls.map(at=>at<count?at:-1);
      return {...f,rules:RULES,season:s.season,day:s.day,div,x:birds[0].id,y:birds[1].id,wa,wb,names:birds.map(b=>b.name),
        ...C.raceLook(...birds,f.course,wa,wb),...raceLegs(s,f,...calls,count)};
    });
  }
  // Replay the player's heat without their whistle using match-time ratings.
  function callImpact(m){
    const side=Number(m.a!==0),k=side?m.wb:m.wa;
    if(k<0||!m.ratings||!m.runs||m.a&&m.b)return null;
    const other=side?m.wa:m.wb;
    const coast=m.coast??heatChance(m.ratings[side][k],m.ratings[1-side][k]+rulesOf(m).whistle*(other===k),m.runs[side],m.runs[1-side],m.rules||1);
    const roll=side?101-m.rolls[k]:m.rolls[k],boost=side?100-m.p[k]:m.p[k];
    const flipped=roll>coast&&roll<=boost;
    return {heat:k,coast,boost,roll,flipped,decisive:m.coastWins!=null?!m.winner&&m.coastWins<2:flipped&&m.heats.filter(w=>!w).length===2};
  }
  // A heat counts even in a lost fixture. Record the first day each skill
  // was won, following the bird's band across sales within the same season.
  function seasonMarks(s,season=s.season){
    const marks=new Map();
    const fixtures=s.matches.filter(m=>m.season===season).sort((a,b)=>a.day-b.day);
    for(const m of fixtures){
      m.heats.forEach((winner,i)=>{
        const id=winner===m.a?m.x:m.y,skill=courses[m.course].heats[i];
        if(!marks.has(id))marks.set(id,{days:[0,0,0]});
        const entry=marks.get(id);
        if(entry.days[skill])return;
        entry.days[skill]=m.day;
        if(entry.days.every(Boolean)){
          entry.day=m.day;
          entry.owner=winner;
        }
      });
    }
    return marks;
  }
  function awardRosettes(s){
    for(const [id,mark] of seasonMarks(s)){
      if(!mark.day)continue;
      const b=s.birds[id];
      b.rosettes??=[];
      if(b.rosettes.some(x=>x.season===s.season))continue;
      b.rosettes.push({season:s.season,day:mark.day,owner:mark.owner});
      if(!mark.owner&&!b.loan)b.playerOwned=true;
    }
  }
  function result(s,m,orders,signal){
    const {a,b,course}=m,A=s.owners[a],B=s.owners[b];
    const x=s.birds[s.lineups[a].bird],y=s.birds[s.lineups[b].bird];
    const wa=orders[a],wb=orders[b];
    const isHuman=!a||!b;
    const sa=a?(isHuman?rivalSignal(s,A,wa):0):signal;
    const sb=b?(isHuman?rivalSignal(s,B,wb):0):signal;
    const {p,rolls,heats,score}=raceLegs(s,m,wa,wb,3,sa,sb);
    const win=score>=2?A:B,lose=win===A?B:A,star=win===A?x:y,fallen=win===A?y:x;
    const record={...m,rules:RULES,id:[s.season,s.day,a].join('-'),season:s.season,day:s.day,x:x.id,y:y.id,wa,wb,p,rolls,heats,score,
      names:[x.name,y.name],farms:[A.farm,B.farm],div:A.div,tier:Math.floor(A.div/2),banked:s.lineups[0].banked||0,
      winner:win.id,runs:[x.run,y.run],...C.raceLook(x,y,m.course,wa,wb),stopped:fallen.run,
      ratings:[x,y].map((bird,lane)=>courses[course].heats.map((k,h)=>
        skill(bird,k,courses[course].ground,h,lane?wb:wa,lane?wa:wb,lane?x:y))),
      homecoming:x.transfers.some(t=>t.from===b)||y.transfers.some(t=>t.from===a)};
    const rivalSig=isHuman?(a?sa:sb):0;
    if(rivalSig>0&&A.div<4)record.rivalSignal=rivalSig;
    if(sa===5||sb===5){
      const look=C.raceLook(x,y,m.course,wa,wb,true);
      record.triggers=look.triggers;
      if(sa===5&&wa>=0)record.triggers[0]|=1<<wa;
      if(sb===5&&wb>=0)record.triggers[1]|=1<<wb;
    }
    if(!a||!b){
      record.temper=[C.mood(x),C.mood(y)];
      // Coasting also removes Clockwork's boost or the rival Crystal's counter.
      const call=a?wb:wa,rCall=a?wa:wb;
      if(signal){
        const lane=Number(!!a),bird=a?y:x,foe=a?x:y,c=courses[course];
        record.signal=signal;
        const baseline=chances(bird,foe,course,-1,rCall,0,rivalSig);
        record.coastWins=baseline.filter((v,i)=>(a?101-rolls[i]:rolls[i])<=v).length;
        record.boosts=c.heats.map((k,h)=>C.boost(signal,h,call,rCall,bird,k,c.ground,foe));
        if(signal===5){
          const look=record.triggers?record:C.raceLook(x,y,m.course,wa,wb,true);
          record.triggers=look.triggers;
          record.triggers[lane]|=1<<call;
        }
      }
      if(call>=0&&(signal||rivalSig||(a?y:x).breed===7||(a?x:y).breed===9))
        record.coast=chances(a?y:x,a?x:y,course,-1,rCall,0,rivalSig)[call];
    }
    highlights(s,record,star,fallen,win,lose);
    if(s.day<8){win.wins++;A.heats+=score;B.heats+=3-score}
    if(m.rank===1){
      star.titles++;win.titles++;win.prestige+=10*mult(win);
      grudge(s,lose.id,win.id,25,'Lost the '+tier(win.div)+' final',fallen.id);
      if(star.breeder===win.id&&tier(win.div)==='Crown'&&!win.golden){
        win.golden=true;win.goldenBird=star.id;
        if(!win.id){milestone(s,'golden',star.id);s.goldenMatch=record}
      }
      if(star.breeder>=0&&star.breeder!==win.id&&!star.raised){
        star.raised=true;s.owners[star.breeder].raised++;
        if(star.breeder===0||win.id===0){
          if(star.breeder===0)milestone(s,'raised',star.id);
          s.honors.unshift({bird:star.id,season:s.season,farm:win.id,match:record});
        }
      }
    }
    if(fallen.run>=3)grudge(s,lose.id,win.id,25,fallen.name+' lost a '+fallen.run+'-win run',fallen.id);
    win.prestige+=mult(win);win.career++;
    star.wins++;star.run++;star.best=Math.max(star.best,star.run);fallen.run=0;
    record.streak=star.run;
    // A run is banked when a bird is sold, so this one was all run for you.
    if(!win.id&&star.run>(s.milestones?.run?.wins||0)){s.milestones??={};s.milestones.run={season:s.season,day:s.day,bird:star.id,wins:star.run}}
    if(star.run===5)bank(s,win,star);
    for(const [o,bird,w,sig] of [[A,x,wa,sa],[B,y,wb,sb]]){
      o.played++;bird.starts++;
      const costPep=C.signalCost(bird,w,heats[w]===o.id,sig);
      bird.pep=Math.max(0,bird.pep-costPep);
      const change=C.learn(bird,w<0?'C':'W');
      if(!o.id&&change)record.personality=change;
      for(const id of o.roster)if(id!==bird.id){
        const bench=s.birds[id],training=id===s.lineups[o.id].drill;
        const gain=training?Number(C.installed(o,1)):C.resting(bench);
        bench.pep=Math.min(4,bench.pep+gain);
      }
      money(s,o,o===win?54:30,'Fixture · '+(o===win?'win':'appearance'));
      const cost=bill(o.roster.length,o);
      if(o.coins<cost)money(s,o,cost-o.coins,'County feed relief');
      money(s,o,-cost,'Coop & feed');
    }
    record.after=[x.pep,y.pep];
    return record;
  }

  function news(s,entry){
    const id=entry.id||[s.season,s.day,entry.match||'market',entry.owner].join('/');
    if(s.news.some(n=>n.id===id))return;
    s.news.unshift({season:s.season,day:s.day,...entry,id});
    s.news.length=Math.min(s.news.length,32);
  }
  function preview(s){
    const match=matchOf(s.fixtures),r=s.owners[opponent(match)],bird=s.birds[r.roster[0]];
    const event=s.season+'/1/';
    news(s,{owner:r.id,id:event+'wish',title:r.farm+' scout the market',text:r.name+' favors '+skills[r.favorite]+'. The first auction opens after day two.'});
    news(s,{owner:r.id,id:event+'opener',title:s.season===1?'Opening day at the fair':'Season '+s.season+' starts in '+division(r.div),text:r.farm+' face '+s.owners[0].farm+' in the '+courses[match.course].name+'. Watch '+bird.name+' with '+total(bird,r.favorite)+' '+skills[r.favorite]+'.'});
  }
  function paper(s,games){
    const sorted=games.map(m=>{
      const relevant=[m.a,m.b].some(id=>s.pins.includes(id));
      const weight=(m.rank===1?90:m.homecoming?80:m.stopped>=3?60:10)
        +(!m.a||!m.b?30:0)+(relevant?15:0);
      return {m,weight,tie:int(s,10000,'paper',m.a,m.b)};
    }).sort((a,b)=>b.weight-a.weight||a.tie-b.tie).slice(0,4);
    for(const {m} of sorted.reverse()){
      const winner=s.owners[m.winner],loser=s.owners[opponent(m,m.winner)];
      const b=s.birds[m.winner===m.a?m.x:m.y],x=s.birds[m.x],y=s.birds[m.y];
      const returning=x.transfers.some(t=>t.from===m.b)?x:y;
      const sale=m.homecoming&&returning.transfers.slice().reverse().find(t=>t.from===(returning===x?m.b:m.a));
      const trophy=tier(winner.div)+' cup',course=courses[m.course].name;
      const pick=(...lines)=>lines[int(s,lines.length,'headline',m.id)];
      const headline=m.rank===1?pick(winner.farm+' lift the '+trophy,b.name+' brings home the '+trophy,trophy+' goes to '+winner.farm,'A title for '+b.name):
        m.homecoming?pick(returning.name+' faces a former farm','Familiar colors for '+returning.name,'A reunion at the '+course,'The return of '+returning.name):
        m.stopped>=3?pick(b.name+' ends a '+m.stopped+'-win streak','The run stops at '+m.stopped,loser.farm+' lose their streak','Streak breaker of the day · '+b.name):
        m.streak>=3?pick(b.name+' makes it '+m.streak+' in a row','A hot streak for '+winner.farm,b.name+' strings together '+m.streak+' wins',winner.farm+' on a roll'):
        m.score%3?pick(b.name+' edges it at the wire',winner.farm+' win by one heat','A narrow win for '+b.name,course+' decided by a single heat'):
        pick(b.name+' takes a clean sweep','All three heats for '+winner.farm,'A perfect outing for '+b.name,loser.farm+' shut out at the '+course);
      const note=sale?' '+returning.name+' left '+s.owners[sale.from].farm+' for '+sale.price+' coins in S'+sale.season+' D'+sale.day+'.':'';
      news(s,{title:headline,owner:winner.id,bird:b.id,match:m.id,returning:sale?returning.id:null,text:winner.farm+' beat '+loser.farm+' '+(m.score%3?'2–1':'3–0')+' in '+course+'.'+note});
    }
  }
  function milestone(s,key,bird){
    s.milestones??={};
    s.milestones[key]??={season:s.season,day:s.day,bird};
  }
  function highlights(s,m,star,fallen,win,lose){
    const chance=majority(m.p),odds=m.winner===m.a?chance:100-chance;
    if(!star.upset||odds<star.upset.odds)star.upset={odds:Math.round(odds*10)/10,season:s.season,day:s.day,other:lose.id,match:m.id};
    if(win.id===0&&fallen.run>=3)milestone(s,'upset',star.id);
    if(win.id===0&&star.run===4)milestone(s,'band',star.id);
    if(!m.rank)return;
    if(m.rank!==1)win.ribbons=(win.ribbons||0)+1;
    if(!win.id&&m.rank!==1)milestone(s,'ribbon',star.id);
    for(const b of [star,fallen]){
      const place=Math.floor(win.div/2)*16+(m.rank-1)*2+Number(b===fallen)+1;
      if(!b.finish||place<b.finish.place)b.finish={place,season:s.season};
    }
  }
  function trackPrice(s){
    const sold=s.sales.filter(l=>l.winner>=0);
    if(!sold.length)return;
    const score=l=>Number(l.bids.length>1)*40+Number([l.seller,l.winner,l.bids[1]?.owner].includes(0))*30+Number(s.pins.includes(l.winner))*15;
    const sale=sold.sort((a,b)=>score(b)-score(a)||b.price-a.price)[0],b=s.birds[sale.bird];
    const runner=sale.bids[1],w=s.owners[sale.winner],from=sale.seller<0?'the hatchery':s.owners[sale.seller].farm;
    news(s,{title:runner?w.farm+' outbid '+s.owners[runner.owner].farm:b.name+' changes hands',owner:w.id,bird:b.id,text:w.farm+' paid '+sale.price+' coins for '+b.name+' from '+from+'.'});
    for(const l of sold){
      if(l.seller===0)milestone(s,'sale',l.bird);
      if(l.winner===0){
        milestone(s,'purchase',l.bird);
        if(s.season>=3)s.birds[l.bird].transfers.at(-1).auction=true;
      }
    }
  }
  function compete(s,tactic,signal=0){
    check(tactic===-1||tactic>=(s.held||0),'That heat has already run.');
    check(C.canSignal(s.birds[s.lineups[0].bird],tactic,signal),'That whistle is unavailable.');
    const orders=s.owners.map(o=>o.id?rivalOrder(s,o):tactic);
    delete s.held;
    if(s.day===8)for(const o of s.owners)for(const id in o.rivalry)o.rivalry[id]=Math.max(0,o.rivalry[id]-10);
    const games=s.fixtures.map(m=>result(s,m,orders,m.a&&m.b?0:signal));
    s.matches.push(...games);
    awardRosettes(s);
    if(s.day===8){
      for(let d=0;d<8;d++)standings(s,d).forEach((id,j)=>{
        const o=s.owners[id];
        money(s,o,awards[j],'Season finish · #'+(j+1));
        o.roster.forEach(k=>bank(s,o,s.birds[k]));
      });
    }
    s.phase='results';
    const own=matchOf(games);
    C.recordDuel(s,own);
    C.finishDay(s,own);
    own.cost=bill(s.owners[0].roster.length,s.owners[0]);
    own.net=s.owners[0].coins-s.openCoins;
    s.last=own.id;
    paper(s,games);
  }
  function fair(s,plan){
    plan=plan&&typeof plan==='object'?plan:{};
    const me=s.owners[0];
    if(plan.retire!=null){
      check(Array.isArray(plan.retire),'Invalid retire list');
      for(const id of plan.retire){
        const b=Number.isInteger(id)&&me.roster.includes(id)?s.birds[id]:null;
        check(b&&b.status==='active'&&b.owner===me.id&&!b.loan&&b.age>=3,'Invalid retire selection.');
      }
    }
    if(plan.pair!=null){
      check(Array.isArray(plan.pair)&&plan.pair.length===2,'Pair must be [motherId, fatherId]');
      const err=C.pairError(s,me,plan.pair[0],plan.pair[1],plan.retire??[]);
      check(!err,err);
    }
    if(plan.breed!=null)check(Array.isArray(plan.pair)&&plan.pair.length===2&&plan.pair.every(id=>Number.isInteger(id)&&s.birds[id])&&C.eggTypes(...plan.pair.map(id=>s.birds[id])).includes(plan.breed),'Those parents cannot produce this type.');
    for(const id of me.roster){const b=s.birds[id];if(b&&!b.loan)b.playerOwned=true}
    const plans=s.owners.map(o=>o.id?C.aiFair(s,o):plan);
    const rank=standings(s,me.div).indexOf(0)+1;
    const next=s.divisions.map(()=>[]),champions=[];
    const round=matchOf(s.fixtures);
    const report={season:s.season,div:me.div,wins:me.wins,rank,champions,
      match:s.last,ribbon:round.rank>1&&s.matches.find(m=>m.id===s.last).winner===0,
      title:round.rank===1&&s.matches.find(m=>m.id===s.last).winner===0};
    for(let d=0;d<8;d++)standings(s,d).forEach((id,j)=>{
      const dest=j<2&&d>=2?d-2:j>=6&&d<6?d+2:d;
      next[dest].push(id);
    });
    for(const m of s.matches)if(m.season===s.season&&m.rank===1)champions.push(m.winner);
    for(const o of s.owners){
      const flock=C.rollFlock(s,o,plans[o.id]);
      const dues=Math.floor(Math.max(0,o.coins-500)/5);
      if(dues)money(s,o,-dues,'County dues');
      if(!o.id)Object.assign(report,flock,{dues,to:next.findIndex(x=>x.includes(0))});
    }
    if(report.to<report.div)milestone(s,'promotion',null);
    C.endBoard(s,report);
    const worms=C.worms.result(s);
    if(worms)report.worms=worms;
    const flight=C.flight.result(s);
    if(flight)report.flight=flight;
    const obstacles=C.obstacles.result(s);
    if(obstacles)report.obstacles=obstacles;
    const relayRace=C.relayRace.result(s);
    if(relayRace)report.relayRace=relayRace;
    const tug=C.tug.result(s);
    if(tug)report.tug=tug;
    s.archive.unshift(report);
    s.seasonReport=report;
    s.next=next;
    delete s.eggPlan;
    s.phase='recap';
  }
  function openSeason(s){
    s.divisions=s.next;s.next=null;
    s.divisions.forEach((ids,d)=>ids.forEach(id=>Object.assign(s.owners[id],{div:d,wins:0,heats:0})));
    s.season++;delete s.board;delete s.welcome;
    s.matches=s.matches.filter(m=>m.season>=s.season-1);
    // Keep complete ancestry of live birds, every farm's founding champion and the player's alumni.
    const keep=new Set([...s.owners.flatMap(o=>o.roster),...s.matches.concat(s.replays).flatMap(m=>[m.x,m.y]),
      ...s.owners.map(o=>o.goldenBird).filter(Boolean),
      ...(s.watchlist||[]),...(s.savedNews||[]).flatMap(n=>n.replay?[n.replay.x,n.replay.y]:[n.bird]),
      ...s.honors.flatMap(h=>h.match?[h.match.x,h.match.y]:[h.bird]),
      ...(s.goldenMatch?[s.goldenMatch.x,s.goldenMatch.y]:[]),...s.sales.map(t=>t.bird), ...s.marketLog.map(t=>t.bird), ...s.lots.map(t=>t.bird)]);
    // A loan bird that won for you keeps its page: the record books and the cabinet count from it.
    for(const b of Object.values(s.birds))if(b.owner===0||b.breeder===0||b.playerOwned||b.loan&&b.wins||b.transfers?.some(t=>!t.from||!t.to))keep.add(b.id);
    for(const id of keep)for(const p of s.birds[id]?.parents||[])keep.add(p);
    for(const b of Object.values(s.birds)){
      if(!keep.has(b.id)&&b.status!=='active'){delete s.birds[b.id];continue}
      if((b.status==='retired'||b.status==='rehomed')&&b.owner!==0&&b.breeder!==0&&!b.playerOwned&&
        !(s.watchlist||[]).includes(b.id)&&Array.isArray(b.transfers)&&b.transfers.length>20&&!b.transfers.some(t=>!t.from||!t.to)){
        b.transfers=[b.transfers[0],...b.transfers.slice(-19)];
      }
    }
    calendar(s);preview(s);
  }
  function recordFor(s,id){
    return s.matches.find(m=>m.id===id)||s.replays.find(m=>m.id===id)||s.honors.find(h=>h.match?.id===id)?.match||
      (s.goldenMatch?.id===id?s.goldenMatch:null)||(s.savedNews||[]).find(n=>n.replay?.id===id)?.replay;
  }
  function transact(s,cmd){
    check(cmd&&typeof cmd==='object','Unknown command.');
    const me=s.owners[0];
    const is=phase=>check(s.phase===phase,'This decision is already locked.');
    switch(cmd.type){
      case 'circuit':C.circuit.record(s,cmd);break;
      case 'eggPlan':{
        check(Array.isArray(cmd.pair)&&cmd.pair.length===2,'Choose an available egg and parents.');
        const [hen,roo]=cmd.pair;
        const pair=cmd.pair.map(id=>Number.isInteger(id)?s.birds[id]:null);
        const mp=pair[0]?.parents||[],fp=pair[1]?.parents||[];
        const related=mp.includes(roo)||fp.includes(hen)||mp.some(p=>fp.includes(p));
        check(s.phase!=='recap'&&pair.every(b=>C.parentOnFarm(s,me,b))&&
          pair[0].sex==='H'&&pair[1].sex==='R'&&!related&&C.eggTypes(...pair).includes(cmd.breed),'Choose an available egg and parents.');
        s.eggPlan={hen,roo,breed:cmd.breed};break;
      }
      case 'plume':{
        is('yard');
        const b=s.birds[cmd.bird];
        check(me.roster.includes(cmd.bird)&&b?.breed&&Number.isInteger(cmd.plume)&&
          !!C.plumes[b.breed][cmd.plume],'Choose an available color for a special chicken in your flock.');
        b.plume=cmd.plume;break;
      }
      case 'build':{
        is('yard');
        check(me.roster.includes(cmd.bird)&&C.canBuild(s.birds[cmd.bird],cmd.build),'Train the matching skill first.');
        s.birds[cmd.bird].build=cmd.build;break;
      }
      case 'relay':case 'vet':case 'legacy':C.invest(s,cmd);break;
      case 'medalEnter':case 'medalFinish':C.medals.action(s,cmd);break;
      case 'wormEnter':case 'wormCall':C.worms.action(s,cmd);break;
      case 'flightEnter':case 'flightRun':case 'flightCue':C.flight.action(s,cmd);break;
      case 'obstacleEnter':case 'obstacleCall':C.obstacles.action(s,cmd);break;
      case 'relayRaceEnter':case 'relayRaceCall':C.relayRace.action(s,cmd);break;
      case 'tugEnter':case 'tugCall':C.tug.action(s,cmd);break;
      case 'trade':case 'job':case 'contract':case 'cup':case 'move':case 'recruit':case 'genes':C.homeAction(s,cmd);break;
      case 'project':C.construct(s,cmd.project);break;
      case 'runback':C.runback(s,cmd.rival,cmd.bird,cmd.tactic);break;
      case 'lock':is('yard');morning(s,cmd.plan);break;
      case 'hold':
        is('lineup');
        check(cmd.heat===(s.held||0)&&cmd.heat<2,'That heat is already locked.');
        check(s.birds[s.lineups[0].bird].pep>=3,'A whistle needs at least three Pep.');
        s.held=cmd.heat+1;
        break;
      case 'compete':is('lineup');compete(s,cmd.tactic,cmd.signal);break;
      case 'next':
        is('results');
        if([2,5,8].includes(s.day))s.phase='sell';
        else{s.day++;today(s)}
        break;
      case 'expand':is('sell');C.expand(s,me);break;
      case 'rehome':is('sell');C.rehome(s,me,cmd.bird);break;
      case 'decor':{
        is('sell');
        const cost=Number.isInteger(cmd.item)?[35,90,200][cmd.item]:undefined;
        check(cost!==undefined&&cost<=spendable(me)&&!me.decor.includes(cmd.item),'That purchase is unavailable.');
        money(s,me,-cost,'Yard decoration');me.decor.push(cmd.item);break;
      }
      case 'list':is('sell');C.catalogue(s,cmd.list);s.phase='bid';break;
      case 'settle':{
        is('bid');
        C.settle(s,cmd.bid);
        s.phase='receipt';
        trackPrice(s);
        for(const t of s.sales)if(t.winner>=0)s.marketLog.unshift({bird:t.bird,name:s.birds[t.bird].name,winner:t.winner,seller:t.seller,price:t.price,season:s.season,day:s.day});
        // The last fifty sales, and always the dearest one there has been.
        const top=s.marketLog.reduce((a,b)=>b.price>a.price?b:a,s.marketLog[0]);
        s.marketLog.length=Math.min(s.marketLog.length,50);
        if(top&&!s.marketLog.includes(top))s.marketLog[49]=top;
        break;
      }
      case 'leave':
        is('receipt');
        if(s.day===8)s.phase='fair';
        else{s.day++;today(s)}break;
      case 'hatch':is('fair');fair(s,cmd.plan);break;
      case 'season':is('recap');openSeason(s);break;
      case 'watchlist':{
        const b=s.birds[cmd.id];check(b&&b.status!=='lot'&&!b.loan,'Follow a permanent chicken from a farm.');
        const a=s.watchlist||[];s.watchlist=a.includes(b.id)?a.filter(id=>id!==b.id):[b.id,...a].slice(0,24);break;
      }
      case 'sign':{
        const b=s.birds[cmd.id];check(b&&b.status==='retired'&&!b.loan&&(b.playerOwned||b.breeder===0),'Choose a Hall of Fame bird.');
        me.sign=me.sign===b.id?null:b.id;break;
      }
      case 'story':{
        const a=s.savedNews||[],n=s.news.find(t=>t.id===cmd.id)||
          (String(cmd.id).startsWith('dyn-')&&C.ceremony?.dynastyHeadlines(s).find(t=>t.id===cmd.id));
        if(a.some(t=>t.id===cmd.id))s.savedNews=a.filter(t=>t.id!==cmd.id);
        else if(n)s.savedNews=[{...n,replay:s.matches.find(m=>m.id===n.match)||null},...a].slice(0,32);
        break;
      }
      case 'pin':{
        check(Number.isInteger(cmd.id)&&cmd.id>0&&s.owners[cmd.id],'Unknown rival.');
        s.pins=s.pins.includes(cmd.id)?s.pins.filter(n=>n!==cmd.id):[cmd.id,...s.pins].slice(0,8);break;
      }
      case 'rename':{
        let name=String(cmd.name??'').trim().slice(0,26);check(name,'Choose a name.');
        if(cmd.id!==undefined&&cmd.id!==null&&cmd.id!==0){check(Number.isInteger(cmd.id)&&me.roster.includes(cmd.id),'You can only rename your flock.');s.birds[cmd.id].name=name}
        else {
          const crest=cmd.crest===undefined?0:cmd.crest;
          check(Number.isSafeInteger(crest)&&crest>=0,'Choose a valid farm crest.');
          if(crest===64)check(C.circuit.complete(s),'Earn all 42 feathers to wear Moonwing.');
          if(cmd.scarf!==undefined){
            check(Number.isInteger(cmd.scarf)&&cmd.scarf>=0&&cmd.scarf<=7,'Choose a valid team scarf color.');
            me.scarf=cmd.scarf;
          }
          me.farm=name;me.crest=crest;
        }
        break;
      }
      case 'replay':{
        const m=recordFor(s,cmd.id);
        if(s.replays.some(t=>t.id===cmd.id))s.replays=s.replays.filter(t=>t.id!==cmd.id);
        else if(m)s.replays=[m,...s.replays].slice(0,20);
        break;
      }
      default:throw Error('Unknown command.');
    }
    if(s.eggPlan&&![s.eggPlan.hen,s.eggPlan.roo].every(id=>C.parentOnFarm(s,me,s.birds[id])))delete s.eggPlan;
    s.revision++;
    return s;
  }
  Object.assign(C,{courses,courseNames:courses.map(c=>c.name),tiers,styles,skills,tier,division,pots,awards,int,shuffle,bill,spendable,suitsStarter,wellTravelled,money,bank,grudge,total,skill,heatChance,chances,majority,tactics,forecast,callRules,rulesOf,RULES,standings,matchOf,opponent,recordFor,liveRace,alongside,callImpact,seasonMarks,awardRosettes,create,transact});
})();
// Browser scripts are deferred in index order. Headless seasons load the same rules.
if(typeof module!=='undefined'&&module.exports){
  require('./dynasty.js');require('./homestead.js');require('./worms.js');require('./flight.js');
  require('./obstacle-course.js');require('./olympic-pairs.js');require('./relay-race.js');
  require('./tug-of-war.js');require('./circuit.js');
  require('./carnival.js');require('./medals.js');
}
