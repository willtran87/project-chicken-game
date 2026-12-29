// The first lessons say true things about the farm in front of the player, come
// in order over the first season, end by themselves and never touch the career.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
for(const f of ['engine','dynasty','homestead','birds','market','planner','pull','storage','lessons'])require(path.join(__dirname,'..','game',f+'.js'));
const C=globalThis.CTL,{follow,step,newcomer}=C.lessons;
const words=t=>t.trim().split(/\s+/).length,heard={};
const sum=(s,id)=>{const c=C.courses[C.matchOf(s.fixtures).course];return c.heats.reduce((n,k,h)=>n+C.skill(s.birds[id],k,c.ground,h,-1,-1),0)};

// What a player does with it from day 3: `heeds` everything, or `passes` it by.
function season(seed,{coast=false,buy='high',heeds=true,full=false,single=false}={}){
  const s=C.create('Lesson '+seed);s.welcome=true;
  let L={farm:'1/'+s.seed};
  // Look, and check that looking changed nothing.
  const see=(v={})=>{
    const before=JSON.stringify(s);
    L=follow(s,L,v);
    const at=step(s,L,v);
    assert.equal(JSON.stringify(s),before,'A lesson never changes the farm');
    if(at){
      assert.ok(words(at.text)<=24,at.id+' is too long: '+at.text);
      assert.doesNotMatch(at.text,/undefined|null|NaN|  |^ /);
      heard[at.id]=(heard[at.id]||0)+1;
    }
    return at;
  };
  const go=(type,x={})=>C.transact(s,{type,...x}),flock=()=>s.owners[0].roster;

  assert.ok(newcomer(s));
  let bird=flock()[0];
  const first=see({bird}),top=flock().slice().sort((a,b)=>sum(s,b)-sum(s,a))[0];
  if(first.id==='pick'){
    assert.ok(sum(s,top)>sum(s,bird));assert.deepEqual(first.at,['[data-do="choose:'+top+'"]']);assert.match(first.text,new RegExp(s.birds[top].name));
    // Nothing is locked. The other bird can still race, and he only keeps suggesting.
    assert.equal(see({bird}).id,'pick');
    bird=top;
    assert.match(see({bird,picked:true}).text,/^These numbers are/);
  }
  assert.equal(see({bird}).id,'go');
  assert.ok(sum(s,bird)>=sum(s,top));

  go('lock',{plan:{bird,bank:[],drill:null}});
  const plan=see({tactic:-1}),heat=+/planHeat:(\d)/.exec(plan.at[0])[1];
  assert.equal(plan.id,'whistle');
  const m=C.matchOf(s.fixtures),r=C.opponent(m),odds=[0,1,2].map(i=>C.forecast(s.birds[bird],s.birds[s.lineups[r].bird],m.course,i,s.owners[r].div).reduce((a,b)=>a+b));
  assert.equal(odds[heat],Math.max(...odds),'The light falls on the heat that helps most');
  assert.equal(see({tactic:heat}).id,'start');
  assert.equal(see({tactic:-1,gate:true}).id,'gate');
  go('compete',{tactic:coast?-1:heat});
  const won=s.matches.find(x=>x.id===s.last).winner===0,end=see();
  assert.equal(end.id,won?'won':'lost');assert.equal(end.quiet,true);
  go('next');

  // Day 2: whoever raced rests, whichever bird is chosen on the screen.
  const rested=flock().find(id=>id!==bird);
  assert.equal(newcomer(s),false);
  const rest=see({bird:rested}),pep=s.birds[bird].pep;
  assert.equal(rest.id,'rest');
  if(pep<=2){
    assert.match(rest.text,new RegExp('^'+s.birds[bird].name+' has '+pep+' Pep'));assert.match(rest.text,new RegExp('race '+s.birds[rested].name));
    assert.deepEqual(rest.at,['[data-do="lock"]']);
    assert.deepEqual(see({bird}).at,['[data-do="choose:'+rested+'"]']);
  }
  const was=s.birds[bird].pep;
  go('lock',{plan:{bird:rested,bank:[],drill:null}});
  assert.equal(see({tactic:-1}),null,'The second race is the player’s own');
  go('compete',{tactic:-1});assert.equal(see(),null);
  go('next');

  assert.equal(s.phase,'sell');assert.equal(see().id,'sell');
  go('list',{list:null});
  const cap=C.maxBid(s,s.owners[0]),lots=s.lots.filter(l=>l.seller!==0&&l.reserve<=cap);
  if(!lots.length)assert.equal(see().id,'save');
  else{assert.equal(see().id,'bid');assert.match(see({lot:lots[0].bird}).text,new RegExp(s.birds[lots[0].bird].name))}
  const bid=buy&&lots.length?{bird:lots[0].bird,max:buy==='low'?lots[0].reserve:Math.floor(cap/5)*5}:null;
  go('settle',{bid});
  const sold=see(),got=s.sales.some(l=>l.winner===0);
  assert.equal(sold.id,'sold');assert.match(sold.text,got?/^Welcome, /:bid?/^Outbid!.*day 5/:/^No new bird.*day 5/);
  heard[got?'bought':bid?'outbid':'passed']=true;
  go('leave');
  assert.ok(s.birds[bird].pep-was>=2||s.birds[bird].pep===4,'A day off brings back 2');

  assert.equal(s.day,3);
  const name=id=>s.birds[id].name,says=(at,...bits)=>bits.forEach(x=>assert.ok(at.text.includes(x),at.id+' should say '+x+': '+at.text));
  const fresh=()=>flock().slice().sort((a,b)=>s.birds[b].pep-s.birds[a].pep||a-b)[0],told=[];
  const table=()=>C.standings(s,s.owners[0].div).join();let settled;
  for(let day=3;day<=8;day++){
    assert.equal(s.day,day);if(day===8)settled=table();
    const bird=fresh(),yard={place:'yard',bird},o=s.owners[0],opens=see(yard),plan={bird,bank:[],drill:null};
    if(opens)told.push(opens.id);
    // A pop-up of its own hides him, and so does any other place.
    for(const v of [{...yard,popup:'other'},{...yard,place:'grounds',popup:'other'}])assert.equal(step(s,L,v),null);
    if(heeds)switch(opens?.id){
      case 'desk':{
        const job=see({...yard,popup:'desk'}),i=+/job:(\d)/.exec(job.at[0])[1],t=C.shift(s,bird,null,i);
        assert.equal(job.id,'job');says(job,name(t.worker)+' stays home today',' '+t.coins+' coins');
        assert.equal(t.coins,Math.max(...[1,2].map(k=>C.shift(s,bird,null,k).coins)),'He names the job that pays most');
        assert.equal(see(yard),null,'Once seen, he leaves the yard alone');
        go('job',{job:i});assert.equal(see({...yard,popup:'desk'}).id,'paid');
        const worker=s.birds[t.worker],pep=worker.pep,earned=C.board(s).earnings;
        go('lock',{plan});go('compete',{tactic:-1});
        assert.equal(C.board(s).earnings-earned,t.coins,'The job pays what he said');
        assert.equal(worker.pep,Math.min(4,pep+C.resting(worker)),'Whoever works still rests');
        break;
      }
      case 'games':{
        if(/pavilion/.test(step(s,L,{place:'grounds',bird}).at[0])){
          assert.ok(flock().every(id=>id===bird||!s.birds[id].pep),'Only when nobody else has the Pep');
          assert.equal(see({place:'grounds',bird}).id,'event');heard.tired=true;break;
        }
        const at=see({place:'grounds',bird}),key=/venue:(\w+)/.exec(at.at[0])[1],b=flock().map(id=>s.birds[id]).find(b=>at.text.startsWith(b.name+' stays home'));
        assert.equal(at.id,'event');assert.notEqual(b.id,bird);assert.ok(b.pep>0);
        const k=C.medals.event(key).primary;says(at,'best at '+C.skills[k]);assert.equal(C.total(b,k),Math.max(...[0,1,2].map(j=>C.total(b,j))));
        assert.ok(see({place:'grounds',bird,popup:'board'}).text.includes(C.medals.event(key).title));
        const event={key,ids:[bird],blocked:false},rider=see({place:'grounds',bird,popup:'event',event});
        assert.equal(rider.id,'rider');says(rider,'Choose '+b.name,name(bird)+' needs');
        const enter=see({place:'grounds',bird,popup:'event',event:{...event,ids:[b.id]}}),pep=b.pep;
        assert.equal(enter.id,'enter');
        assert.equal(see({place:'grounds',bird,popup:'event',event:{...event,blocked:true}}),null);
        go('medalEnter',{key,ids:[b.id],season:s.season});assert.equal(b.pep,pep-1,'It costs 1 Pep');
        assert.equal(see({place:'grounds',bird,popup:'card',event:{key}}),null,'Nothing about prizes until there are some');
        const g=C.medals.game(s,key,[true]);C.carnival.start(g);while(g.phase==='play')C.carnival.advance(g,1);
        go('medalFinish',{key,season:s.season,round:g.roundIndex,tape:g.tape});
        assert.equal(see({place:'grounds',bird,popup:'card',event:{key}}).id,'xp');assert.ok(b.podium.xp[k]>0);
        assert.equal(see({place:'grounds',bird}),null,'One event is enough of a lesson');
        break;
      }
      case 'nest':{
        const at=see({place:'nest',station:-1,bird}),pairs=flock().flatMap(h=>flock().map(r=>[h,r])).filter(([h,r])=>!C.pairError(s,o,h,r,[]));
        assert.equal(at.id,'pair');
        if(pairs.length){assert.ok(pairs.some(([h,r])=>at.text.startsWith(name(h)+' and '+name(r)+' can have a chick')));says(at,C.eggCost(o)+' coins')}
        else assert.match(at.text,/^An egg (costs|needs)/);
        assert.equal(see({place:'nest',station:0,bird}),null);
        break;
      }
      case 'train':{
        const id=+/bird:(\d+)/.exec(opens.at[0])[1],b=s.birds[id];
        assert.notEqual(id,bird);says(opens,b.name+' could train',C.drillCost(o)+' coins');
        assert.equal(see({...yard,popup:'bird',id}).id,'card');assert.equal(step(s,L,{...yard,popup:'bird',id:bird}),null);
        const drill=see({...yard,popup:'train',id}),k=+/drill:\d+:(\d)/.exec(drill.at[0])[1];
        assert.equal(drill.id,'drill');says(drill,C.skills[k],C.breeds[k+1][0]);
        plan.drill={bird:id,skill:k};
        assert.equal(see({...yard,drill:id}),null);
        const coins=o.coins;go('lock',{plan});assert.equal(o.coins,coins-C.drillCost(o));
        assert.ok(flock().filter(x=>s.birds[x].sex!==b.sex).every(x=>C.eggTypes(b,s.birds[x]).includes(k+1)),'That skill brings that egg');
        break;
      }
      case 'league':{
        const rank=C.standings(s,o.div).indexOf(0)+1;
        says(opens,'We are '+(['','1st','2nd','3rd'][rank]||rank+'th')+' of 8','The top two',C.tiers[(o.div-2)>>1]+' league',s.day===7?'today’s race is the last that counts':'after day 7');
        assert.equal(see({...yard,popup:'dates'}),null);assert.equal(see(yard),null);
      }
    }
    if(s.phase==='yard')go('lock',{plan});
    assert.equal(see({place:'match',tactic:-1}),null,'He leaves the later races to the player');
    if(s.phase==='lineup')go('compete',{tactic:-1});
    assert.equal(see({place:'match'}),null);go('next');
    if(s.phase==='sell'){
      const at=see({place:'market'});
      if(day===8){
        assert.equal(at.id,'keep');
        if(/60 coins/.test(at.text))assert.notEqual(C.pull.eggCheck(s)?.kind,'pair');
        else assert.match(at.text,/look for (a hen|a rooster|a new hen or rooster) tonight/);
      }else assert.equal(at,null,'One auction lesson is enough');
      go('list',{list:null});assert.equal(see({place:'market'}),null);
      const cap=C.maxBid(s,o),lot=full&&o.roster.length<o.slots&&s.lots.filter(l=>l.seller!==0&&l.reserve<=cap).sort((a,b)=>a.reserve-b.reserve)[0];
      go('settle',{bid:lot?{bird:lot.bird,max:Math.floor(cap/5)*5}:null});go('leave');
    }
  }
  if(!heeds)assert.deepEqual(told.slice(0,3),['desk','games','nest'],'Each comes once, on its own day');
  for(const id of told)assert.equal(told.filter(x=>x===id).length,1,id+' came twice');

  // Fair Night: what he says is what the farm can do.
  assert.equal(s.phase,'fair');
  if(single)for(const id of flock())if(s.birds[id].sex==='R')s.birds[id].sex='H';
  const night=()=>{const of=x=>flock().filter(id=>s.birds[id].sex===x)[0];return {place:'nest',station:0,dam:of('H'),sire:of('R'),egg:0,retire:[]}};
  let v=night(),at=see(v);
  if(at.id==='room'){
    const {fix}=C.pull.eggCheck(s,[]);
    says(at,name(fix.bird));go('move',{bird:fix.bird,...(fix.swap?{swap:fix.swap}:{})});
    assert.equal(C.pull.eggCheck(s,[]),null,'One press makes room');v=night();at=see(v);
  }
  // Two that can't be parents, though the farm has a pair.
  if(!C.pull.eggCheck(s,[]))assert.equal(see({...v,sire:v.dam}).id,'mates');
  if(at.id==='kind'){
    const types=C.eggTypes(s.birds[v.dam],s.birds[v.sire]).filter(Boolean);
    assert.ok(types.length);if(types.length===1)says(at,C.breeds[types[0]][0]);
    v={...v,egg:types[0]};at=see(v);
  }
  if(at.id==='hatch'){
    says(at,name(v.dam)+' and '+name(v.sire));go('hatch',{plan:{pair:[v.dam,v.sire],breed:v.egg,retire:[]}});
  }else{
    assert.equal(at.id,'noegg');assert.ok(C.pull.eggCheck(s,[]));go('hatch',{plan:{pair:null,retire:[]}});
  }
  // Day 7 was the last race to count, and the top two moved up.
  assert.equal(table(),settled,'The last race leaves the league as it was');
  const place=settled.split(',').indexOf('0')+1,{div,to}=s.seasonReport;
  assert.equal(C.tiers[to>>1]===C.tiers[(div-2)>>1],place<3,'The top two move up a league, and nobody else');
  const bye=see({place:'club'}),chick=s.birds[s.seasonReport.chick];
  assert.equal(bye.id,'bye');assert.equal(bye.thanks,true);assert.equal(L.done,undefined);
  assert.equal(/^Welcome, /.test(bye.text),!!chick);if(chick)says(bye,chick.name);
  go('season');
  assert.equal(see({place:'yard',bird:flock()[0]}),null);assert.equal(L.done,true,'One season, and he is done');
}
for(let i=0;i<20;i++)season(i,{coast:i%4===3,buy:['high','low','high','low',''][i%5],heeds:i%4!==1,full:i%3===0,single:i%10===9});
for(const id of ['pick','go','whistle','start','gate','won','lost','rest','sell','bid','price','sold','bought','outbid','passed','desk','job','paid','games','event','rider','enter','xp','nest','pair','train','card','drill','league','keep','room','kind','hatch','mates','noegg','bye'])assert.ok(heard[id],'Never came up: '+id);

// In the top league there is nowhere to move up to, only a title to race for.
for(const day of [5,7]){
  const s=C.create('Crown '+day),o=s.owners[0],from=s.divisions[o.div],swap=s.divisions[0][3];
  while(s.day<day){
    const bird=o.roster.slice().sort((a,b)=>s.birds[b].pep-s.birds[a].pep)[0];
    C.transact(s,{type:'lock',plan:{bird,bank:[],drill:null}});C.transact(s,{type:'compete',tactic:-1});C.transact(s,{type:'next'});
    if(s.phase==='sell'){C.transact(s,{type:'list',list:null});C.transact(s,{type:'settle',bid:null});C.transact(s,{type:'leave'})}
  }
  from[from.indexOf(0)]=swap;s.divisions[0][3]=0;s.owners[swap].div=o.div;o.div=0;
  const at=step(s,{raced:11,rested:true,market:12,sold:true,today:['league',s.season*10+day],heard:['league']},{place:'yard',bird:o.roster[0]});
  assert.equal(at.id,'league');assert.match(at.text,/Be first( after day 7)? to race for the Crown title\.$/);
  assert.ok(at.text.split(/\s+/).length<=24);
}

// Asked for again later on, the lessons fit whatever day it is.
for(let i=0;i<6;i++){
  const s=C.create('Again '+i);let L={farm:'1/'+s.seed},ended=false;
  for(let turn=0;turn<200&&!ended;turn++){
    const v={bird:s.owners[0].roster[0],tactic:-1,dam:s.owners[0].roster.find(id=>s.birds[id].sex==='H'),sire:s.owners[0].roster.find(id=>s.birds[id].sex==='R')};
    L=follow(s,L,v);ended=!!L.done;
    {const at=step(s,L,v);if(at)assert.doesNotMatch(at.text,/undefined|null|NaN/)}
    const o=s.owners[0],r=s.owners[C.opponent(C.matchOf(s.fixtures))];
    if(turn===i*5){L={farm:'1/'+s.seed}}
    if(s.phase==='yard'){const m=C.matchOf(s.fixtures),plan=C.aiMorning(s,o,r,m.course,s.day<7?C.matchOf(s.schedule[s.day]).course:6);plan.drill=null;C.transact(s,{type:'lock',plan})}
    else if(s.phase==='lineup')C.transact(s,{type:'compete',tactic:-1});
    else if(s.phase==='results')C.transact(s,{type:'next'});
    else if(s.phase==='sell')C.transact(s,{type:'list',list:null});
    else if(s.phase==='bid')C.transact(s,{type:'settle',bid:null});
    else if(s.phase==='receipt')C.transact(s,{type:'leave'});
    else if(s.phase==='fair')C.transact(s,{type:'hatch',pair:null,retire:[]});
    else C.transact(s,{type:'season'});
  }
  assert.ok(ended,'The lessons end however late they start');
}
console.log('First lessons: 20 first seasons and 6 later starts, every lesson heard. '+Object.entries(heard).map(([k,n])=>k+(n===true?'':' '+n)).join(', '));
