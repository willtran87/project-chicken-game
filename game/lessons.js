// The first lessons. The white rooster from the opening film teaches a new
// player on their own farm, over its real first season: pick a bird for the
// course, whistle once, rest whoever raced and bid at the first auction. Then
// one new thing a day, as each place opens: a job, an event, the Nest, training
// and the league. Fair Night's egg is the last. He says one thing at a time,
// and the sun falls on what he means. No button is ever locked, so a player can
// always do something else instead, and what they pass by he doesn't repeat.
// What he says is worked out from the farm, so nothing here is saved with it.
// Settings only remember which farm he is teaching and how far it has come.
(()=>{
'use strict';
const C=globalThis.CTL=globalThis.CTL||{};
const MARKET=['sell','bid','receipt'];
const stamp=s=>s.season*10+s.day;

// ---- What has been learned -------------------------------------------------
// Only a first farm that opens its places one at a time starts by itself.
const newcomer=s=>s.welcome===true&&s.season===1&&s.day===1&&s.phase==='yard'&&!s.matches.length;
// Once the first race, rest and auction are behind them, one of these a day.
const TOPICS=['desk','games','nest','train','league'],PLACES=['desk','games','nest'];
const entered=s=>['worms','flight','obstacles','relayRace','tug'].some(key=>s.board?.[key]);
const opened=(s,key)=>!C.pull||C.pull.isOpen(s,key);
// Whether there is still something to teach about it today.
function ready(s,topic){
  if(topic==='desk')return opened(s,'club')&&!C.board(s).job;
  if(topic==='games')return opened(s,'grounds')&&!entered(s);
  if(topic==='nest')return opened(s,'nest');
  if(topic==='train')return !!pupil(s);
  return s.day>2;
}
const visits={desk:v=>v.popup==='desk',games:v=>v.place==='grounds'||['board','event'].includes(v.popup),nest:v=>v.place==='nest',train:v=>v.popup==='train'||v.drill!=null,league:v=>v.popup==='dates'};
// `raced`, `market`, `keep`, `fair` and `bye` hold the day each first happened.
// `today` is the topic and its day, `heard` every topic so far, and `went` says
// the player has been to see today's. `v` is what is on the screen.
function follow(s,was,v={}){
  const L={...was},now=stamp(s),trading=MARKET.includes(s.phase);
  if(s.phase==='results')L.raced??=now;
  if(L.raced==null)return L;
  if(s.phase==='lineup'&&now>L.raced)L.rested=true;
  if(trading)L.market??=now;
  if(L.market!=null&&(now>L.market||!trading))L.sold=true;
  if(!L.rested||!L.sold)return L;
  if(s.phase==='yard'&&L.today?.[1]!==now){
    const heard=L.heard||[],topic=TOPICS.find(t=>!heard.includes(t)&&ready(s,t)&&(s.day<8||t==='nest'||t==='games'));
    L.today=[topic||'',now];L.went=false;
    if(topic)L.heard=[...heard,topic];
  }
  if(L.today?.[0]&&L.today[1]===now&&visits[L.today[0]](v))L.went=true;
  if(s.phase==='sell'&&s.day===8)L.keep??=now;
  if(s.phase==='fair')L.fair??=now;
  if(s.phase==='recap'&&PLACES.every(t=>L.heard?.includes(t)||!ready(s,t)))L.bye??=now;
  if(L.bye!=null&&(now!==L.bye||s.phase!=='recap'))L.done=true;
  return L;
}

// ---- What he says ----------------------------------------------------------
// Who suits today's course, and the skill it asks for twice.
function fit(s){
  const c=C.courses[C.matchOf(s.fixtures).course],twice=[0,1,2].find(k=>c.heats.filter(x=>x===k).length>1);
  const rows=s.owners[0].roster.map(id=>{
    const b=s.birds[id],at=(k,h)=>C.skill(b,k,c.ground,h,-1,-1);
    return {id,sum:c.heats.reduce((n,k,h)=>n+at(k,h),0),twice:twice==null?0:at(twice,c.heats.indexOf(twice))};
  }).sort((a,b)=>b.sum-a.sum);
  const best=rows.length>1&&rows[0].sum>rows[1].sum?rows[0]:null;
  return {course:c,rows,best:best?.id??null,skill:best&&twice!=null&&rows.every(r=>r===best||r.twice<best.twice)?C.skills[twice]:''};
}
// The heat where a whistle does most for the whole race.
function bestHeat(s){
  const m=C.matchOf(s.fixtures),r=C.opponent(m),a=s.birds[s.lineups[0].bird],b=s.birds[s.lineups[r].bird];
  const odds=[0,1,2].map(i=>C.forecast(a,b,m.course,i,s.owners[r].div).reduce((x,y)=>x+y));
  return odds.indexOf(Math.max(...odds));
}
const nextAuction=s=>[2,5,8].find(d=>d>s.day);
const nth=n=>['','1st','2nd','3rd'][n]||n+'th';
const total=(b,k)=>C.total(b,k),bestAt=b=>[0,1,2].sort((x,y)=>total(b,y)-total(b,x))[0];
const mine=s=>s.owners[0].roster.map(id=>s.birds[id]);
// Whoever stays home today and could go to an event, and the event that suits.
const SOLO=['obstacles','worms','flight'];
function athlete(s,bird){
  const b=mine(s).filter(b=>b.id!==bird&&b.pep>0).sort((x,y)=>total(y,bestAt(y))-total(x,bestAt(x)))[0];
  return b?{b,skill:bestAt(b),key:SOLO.find(key=>C.medals.event(key).primary===bestAt(b))}:null;
}
// Whoever could train today and leave enough coins for an egg.
const drills=(b,k)=>b.drill[k]<2&&b.drill.reduce((x,y)=>x+y,0)<3;
function pupil(s,bird){
  const o=s.owners[0];
  if(o.roster.length<2||C.spendable(o)<C.drillCost(o)+C.eggCost(o))return null;
  return mine(s).filter(b=>b.id!==bird&&!b.loan&&b.age<5&&b.pep>1&&drills(b,bestAt(b))).sort((x,y)=>y.pep-x.pep||total(y,bestAt(y))-total(x,bestAt(x)))[0]||null;
}
function parents(s,retire=[]){
  const o=s.owners[0],birds=mine(s);
  for(const h of birds)for(const r of birds)if(h.sex==='H'&&r.sex==='R'&&!C.pairError(s,o,h.id,r.id,retire))return [h,r];
  return null;
}
// Today's topic: first where to go, then what to do there.
function topic(s,L,v){
  const o=s.owners[0],at=v.place||'yard',home=at==='yard'&&!L.went&&(!v.popup||v.popup==='menu'),go=(id,text,...names)=>({id,text,at:names});
  switch(L.today[0]){
    case 'desk':{
      if(v.popup==='desk'){
        const job=C.board(s).job;
        if(job)return go('paid',job===3?'Good! Whoever stays home now helps your racer get Pep back.':'Good! That pays after every race, whoever stays home. You can change it any morning.','[data-do="close"]');
        const [best]=[1,2].map(i=>C.shift(s,v.bird,v.drill,i)).filter(Boolean).sort((a,b)=>b.coins-a.coins),name=best&&s.birds[best.worker].name;
        return best?go('job',name+' stays home today. Let '+name+(best.job===1?' forage':' gather eggs')+' for '+best.coins+' coins, and still get a rest.','[data-do="job:'+best.job+'"]'):null;
      }
      return home?go('desk','The Farm desk is open. Whoever stays home can do a small job there for coins.','[data-do="newPlace:club"]','[data-do="desk:0"]','[data-do="menu"]'):null;
    }
    case 'games':{
      const who=athlete(s,v.bird),e=v.event;
      if(v.popup==='card')return s.board?.[e.key]?.live&&C[e.key].result(s)?go('xp','Every event earns XP. At 6 XP, that skill goes up by 1 for good. Each event is once a season.','.olyGain','.olyCrew'):null;
      if(v.popup==='event'){
        if(e.blocked)return null;
        if(who&&e.ids.length===1&&e.ids[0]===v.bird)return go('rider','Choose '+who.b.name+'. '+s.birds[v.bird].name+' needs that Pep for today’s race.','[data-do="'+(e.key==='worms'?'olympics':e.key)+':'+who.b.id+'"]');
        return go('enter','Play it yourself or just watch. The prizes are the same, and it costs '+(e.ids.length>1?'each bird ':'')+'1 Pep.','.olyChoices');
      }
      if(home)return go('games','The Olympics are open! Five events, with medals, coins and skill to win.','[data-do="newPlace:grounds"]','[data-do="olympics"]','[data-do="menu"]');
      const board=v.popup==='board';
      if(!board&&(v.popup||at!=='grounds')||entered(s))return null;
      if(!who)return board?null:go('event','Each event is open once a season, until the last race. Come back with a rested bird.','[data-do="venue:pavilion"]');
      return go('event',who.b.name+' stays home today, and is best at '+C.skills[who.skill]+'. '+(board?C.medals.event(who.key).title:{worms:'Worm Wars',flight:'Flight School',obstacles:'The Obstacle Course'}[who.key])+' is all about that.',
        board?'[data-do="'+(who.key==='worms'?'wormWars':who.key)+'"]':'[data-do="venue:'+who.key+'"]');
    }
    case 'nest':{
      if(home)return go('nest','The Nest is open. One egg can hatch there '+(s.day===8?'tonight.':'on Fair Night, after the last race.'),'[data-do="newPlace:nest"]','[data-do="fly:nest"]');
      if(at!=='nest'||v.popup||v.station===0)return null;
      const pair=parents(s),cost=C.eggCost(o),wrong=pair?null:C.pull.eggCheck(s)?.kind;
      return go('pair',pair?pair[0].name+' and '+pair[1].name+' can have a chick. Keep '+C.eggPrice(s,o,pair[0].id,pair[1].id)+' coins and a free perch for Fair Night.':
        wrong==='full'?'An egg costs '+cost+' coins and needs a free perch. A spare bird can move to the pasture.':
        wrong==='coins'?'An egg costs '+cost+' coins on top of two days of feed. Every race pays something.':
        'An egg needs a hen and a rooster who aren’t related. Look for one at an auction.','[data-do="station:0"]');
    }
    case 'train':{
      if(v.popup==='train'){
        const b=s.birds[v.id],k=b&&[0,1,2].filter(k=>drills(b,k)).sort((x,y)=>total(b,y)-total(b,x))[0];
        if(k==null||v.drill!=null)return null;
        return go('drill',(k===bestAt(b)?C.skills[k]+' is '+b.name+'’s best skill. Train it':'Train '+C.skills[k])+', and this season’s egg can be a '+C.breeds[k+1][0]+'.','[data-do="drill:'+b.id+':'+k+'"]');
      }
      if(v.popup==='bird'&&s.birds[v.id]&&!L.went&&v.id!==v.bird)return go('card','Press Train to see what '+s.birds[v.id].name+' can learn.','[data-do="train:'+v.id+'"]');
      const b=home&&!v.popup&&pupil(s,v.bird);
      return b?go('train',b.name+' could train today instead of resting. That costs '+C.drillCost(o)+' coins, and can lead to a special egg.','[data-do="bird:'+b.id+'"]'):null;
    }
    case 'league':{
      if(!home||v.popup)return null;
      // Day 8 is for prizes, so the places are settled once day 7 is run.
      const rank=C.standings(s,o.div).indexOf(0)+1,up=o.div>=2,last=s.day===7,there=C.tiers[up?(o.div-2)>>1:0];
      return go('league','We are '+nth(rank)+' of 8'+(last?', and today’s race is the last that counts. ':'. ')+
        (up?'The top two'+(last?'':' after day 7')+' move up to the '+there+' league'+(last?'.':', so every win counts.'):'Be first'+(last?'':' after day 7')+' to race for the '+there+' title.'),'[data-do="dates"]');
    }
  }
  return null;
}
// The last night: one egg, or what stands in its way.
function fairNight(s,v){
  const o=s.owners[0],a=s.birds[v.dam],b=s.birds[v.sire],retire=v.retire||[],back='[data-do="station:0"]';
  const err=C.pairError(s,o,v.dam,v.sire,retire),block=C.pull.eggCheck(s,retire);
  if(!err){
    const types=C.eggTypes(a,b).filter(Boolean),drilled=[...a.drill,...b.drill].some(Boolean);
    if(types.length&&!v.egg)return {id:'kind',at:['.eggChoice',back],
      text:(drilled?'Training pays off! ':'')+'This egg can be '+(types.length>1?'something special':'a '+C.breeds[types[0]][0])+'. Choose a kind, then hatch it.'};
    return {id:'hatch',at:['[data-do="fairEgg"]',back],text:a.name+' and '+b.name+' can have a chick tonight. Press here when you are happy with the pair.'};
  }
  if(!block)return {id:'mates',at:['.parentPick',back],text:'These two can’t have an egg together. Try another hen or rooster.'};
  if(block.fix){
    const name=s.birds[block.fix.bird].name;
    return {id:'room',at:['[data-do="eggFix"]','.parentPick',back],
      text:block.kind==='pair'?'We have no pair yet. Press here, and '+name+' comes in from the pasture.':block.kind==='full'?'An egg needs a free perch. Press here, and '+name+' rests in the pasture.':'We are a few coins short. Press here, and '+name+' rests in the pasture, where feed is free.'};
  }
  return {id:'noegg',at:['[data-do="fairPass"]',back],text:'No egg this time, and that’s fine. Next season, keep a pair, a free perch and '+C.eggCost(o)+' coins.'};
}
// One lesson for this moment, or null. `v` is what is chosen on the screen.
// `at` names what the light falls on, the first of them that is showing.
function step(s,L,v={}){
  const o=s.owners[0],now=stamp(s),named=id=>s.birds[id]?.name||'',lock='[data-do="lock"]',card=id=>'[data-do="choose:'+id+'"]';
  if(L.done)return null;
  if(s.phase==='yard'&&L.today?.[1]===now)return topic(s,L,v);
  if(v.popup||v.place&&v.place!=='yard'&&s.phase==='yard')return null;
  if(s.phase==='sell'&&L.keep===now&&L.market!==now){
    const birds=mine(s).filter(b=>!b.loan&&b.age<5),sexes=['H','R'].filter(x=>!birds.some(b=>b.sex===x));
    return {id:'keep',at:['[data-do="list"]'],text:C.pull.eggCheck(s)?.kind!=='pair'?'Last auction, and the egg comes next. Keep a free perch and '+C.eggCost(o)+' coins for it.':
      'Last auction! An egg needs a pair, so look for '+(sexes.length===1?sexes[0]==='H'?'a hen':'a rooster':'a new hen or rooster')+' tonight.'};
  }
  if(s.phase==='fair'&&L.fair===now)return fairNight(s,v);
  if(s.phase==='recap'&&L.bye===now){
    const chick=s.birds[s.seasonReport?.chick];
    return {id:'bye',thanks:true,at:['.hatchCard','[data-do="season"]'],text:(chick?'Welcome, '+chick.name+'! ':'')+'That’s a whole season, and you know all I know. Good luck out there!'};
  }
  if(s.phase==='yard'){
    if(L.raced==null){
      const {course,best,skill}=fit(s),why=skill?course.name+' has two '+skill+' heats, and '+named(best)+' has the most '+skill+'.':named(best)+' suits '+course.name+' best.';
      if(best!=null&&v.bird!==best)return {id:'pick',at:[card(best)],text:why+' Pick '+named(best)+'.'};
      return {id:'go',at:['.raceCard'],text:(best!=null&&!v.picked?why:'These numbers are '+named(v.bird)+'’s skill in each heat.')+' Win two heats and you win the race.'};
    }
    if(L.rested||now<=L.raced)return null;
    const last=s.matches.filter(m=>m.a===0||m.b===0).sort((a,b)=>stamp(b)-stamp(a))[0],tired=last&&(last.a===0?last.x:last.y);
    const fresh=fit(s).rows.map(r=>r.id).find(id=>id!==tired&&s.birds[id].pep>=3);
    if(fresh==null||!o.roster.includes(tired)||s.birds[tired].pep>2)
      return {id:'rest',at:[lock],text:'Racing uses up Pep, and a day off brings back 2. Share the races between your birds.'};
    return {id:'rest',at:[s.birds[v.bird]?.pep>=3&&v.bird!==tired?lock:card(fresh)],
      text:named(tired)+' has '+s.birds[tired].pep+' Pep left out of 4. A day off brings back 2, so race '+(v.bird!==tired&&s.birds[v.bird]?.pep>=3?named(v.bird):named(fresh))+' today.'};
  }
  if(s.phase==='lineup'&&L.raced==null){
    const m=C.matchOf(s.fixtures),a=s.birds[s.lineups[0].bird],b=s.birds[s.lineups[C.opponent(m)].bird],plus=C.callRules[C.RULES].whistle+Number(a.breed===7);
    if(v.gate)return {id:'gate',at:['.gateActions'],text:'Hold runs this heat and saves your whistle. Blow it now for +'+plus+', or keep it for a heat you need more.'};
    if(a.pep>=3&&!(v.tactic>=0)){
      const i=bestHeat(s);
      return {id:'whistle',at:['[data-do="planHeat:'+i+'"]'],text:'One whistle a race. It adds '+plus+' to one heat, and helps most in Heat '+(i+1)+'.'};
    }
    return {id:'start',at:['[data-do="compete"]'],text:a.name+' is blue, '+b.name+' is red. Longer bar, better chance.'};
  }
  if(s.phase==='results'&&L.raced===now){
    const m=s.matches.find(x=>x.id===s.last),won=m?.winner===0,name=m?named(m.a===0?m.x:m.y):'';
    // The birds are still celebrating, so the light stays off them.
    return {id:won?'won':'lost',quiet:true,at:['[data-do="next"]'],
      text:won?'What a finish! That was tiring, so give '+name+' the next day off.':'I’ve been knocked flat too. Up we get, and on to the next one.'};
  }
  if(MARKET.includes(s.phase)&&L.market===now&&!L.sold){
    if(s.phase==='sell')return {id:'sell',at:['[data-do="list"]'],
      text:o.roster.length<=2?'Auction night! You need two birds to race, so keep both. Let’s see who is for sale.':'Auction night! You can sell a bird first, or go and see who is for sale.'};
    if(s.phase==='bid'){
      const cap=C.maxBid(s,o);
      if(!s.lots.some(l=>l.seller!==0&&l.reserve<=cap))return {id:'save',at:['[data-do="pass"]'],text:'Nobody we can bid on tonight. Keep your coins for another auction.'};
      if(v.lot==null)return {id:'bid',at:['[data-do^="bidId:"]'],text:'Everyone bids once, in secret. Look for a bird that beats yours at something, and bid.'};
      return {id:'price',at:['.amount'],text:'Enter the most you would pay for '+named(v.lot)+'. If you win, you pay only 5 more than the next bid.'};
    }
    const mine=s.sales.find(l=>l.winner===0),tried=s.sales.some(l=>l.seller!==0&&l.bids.some(b=>b.owner===0)),day=nextAuction(s),next='The next auction is '+(day?'on day '+day:'next season')+'.';
    return {id:'sold',at:['[data-do="leave"]'],text:mine?'Welcome, '+named(mine.bird)+'! More birds means more rest for everyone.':tried?'Outbid! It happens. '+next:'No new bird tonight, and that’s fine. '+next};
  }
  return null;
}

// ---- Who is being taught ---------------------------------------------------
const farm=s=>C.ui.slot+'/'+s.seed;
const taught=s=>{const L=C.ui.prefs?.lesson;return !!L&&!L.done&&L.farm===farm(s)};
// A new farm counts from its first screen, before anything is written down.
const active=s=>!!s&&!C.ui.quickGuest&&(taught(s)||newcomer(s)&&!C.ui.prefs?.lesson?.done);
function keep(L){C.ui.prefs.lesson=L;C.ui.savePrefs()}
function begin(s){picked=false;keep({farm:farm(s)})}
function end(){keep({done:true})}
let picked=false;

C.lessons={follow,step,newcomer,active,begin,end,mount(){}};
if(typeof document==='undefined'||!C.finaleArt)return;

// ---- On the screen ---------------------------------------------------------
const {max,min,round,ceil,abs,sqrt}=Math,even=v=>max(2,round(v/2)*2),clamp=(v,a,b)=>max(a,min(b,v));
let root=null,parts,now=null,timer=0,seen='',from=0;
const calm=()=>C.ui.prefs.calm;
function build(){
  root=document.createElement('aside');
  root.id='lesson';root.hidden=true;root.setAttribute('aria-label','First lessons');
  root.innerHTML='<canvas class="lsLight" aria-hidden="true"></canvas><i class="lsRing" aria-hidden="true"></i>'+
    '<div class="lsBox"><canvas class="lsBird" aria-hidden="true"></canvas><div class="lsCard"><p role="status"></p>'+
    '<div class="lsKeys"><button type="button" class="lsThanks" data-do="lessonDone">Thanks!</button><button type="button" class="lsSkip" data-do="lessonSkip">Skip lessons</button></div></div></div>';
  const get=name=>root.querySelector('.'+name);
  parts={light:get('lsLight'),ring:get('lsRing'),box:get('lsBox'),bird:get('lsBird'),card:get('lsCard'),words:root.querySelector('p'),thanks:get('lsThanks'),skip:get('lsSkip')};
  addEventListener('resize',()=>now&&place(true));
}
function hide(){
  if(!now)return;
  now=null;seen='';root.hidden=true;clearInterval(timer);timer=0;
  for(const image of store.values())image.close?.();
  store.clear();
}

// The art workers draw him, so he stands in the farm's own light and scarf.
const store=new Map(),asked=new Set();
const look={shade:[.66,.56,.72],light:[1.06,1.02,.94],rim:[{from:[.5,-1],color:0xffe9a8,width:2,power:.8,inner:.4}]};
function picture(pose,n){
  const args=['bird',C.studio.likeness(C.openingArt.cast[0]),{elevation:.05,pivot:.8,...pose},n,look],key=JSON.stringify(args),known=store.get(key);
  if(known)return known;
  const make=()=>{const c=C.finaleArt.draw(args);store.set(key,c);return c};
  if(C.studio.strict())return make();
  if(asked.has(key))return null;
  asked.add(key);
  if(C.studio.order('lesson:'+key,'finale',()=>args,image=>{
    asked.delete(key);
    if(!now)return image?.close?.();
    if(image)store.set(key,image);else if(image===null)make();
    paint();
  },'urgent'))return null;
  asked.delete(key);
  return make();
}
// He talks when he has something new to say, and otherwise looks where he means.
function paint(){
  if(!now?.n)return;
  const {n,side}=now,t=(performance.now()-from)/1000,yaw=side*.55,still=calm();
  const pose=!still&&t<1.5?{action:'talk',frame:Math.floor(t*7)%4,yaw}:{action:'idle',frame:still?0:[0,0,2,4,2][Math.floor(t*2.2)%5],yaw};
  const image=picture(pose,n)||now.image||picture({action:'idle',frame:0,yaw},n);
  if(!image||now.image===image)return;
  now.image=image;
  const {bird}=parts,g=bird.getContext('2d');
  if(!g)return;
  if(bird.width!==n)bird.width=bird.height=n;
  g.clearRect(0,0,n,n);g.drawImage(image,0,0);
}

// A shaft of sun from the top of the screen to one thing, and dusk elsewhere.
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
let shone='';
function shine(t,q){
  const {light}=parts,w=ceil(innerWidth/q),h=ceil(innerHeight/q),key=[w,h,q,...[t.left,t.top,t.right,t.bottom].map(round)].join();
  if(key===shone)return;
  shone=key;
  const g=(light.width=w,light.height=h,light.getContext('2d'));
  light.style.width=w*q+'px';light.style.height=h*q+'px';
  if(!g)return;
  const img=g.createImageData(w,h),px=new Uint32Array(img.data.buffer);
  const x0=(t.left-7)/q,x1=(t.right+7)/q,y0=(t.top-7)/q,y1=(t.bottom+7)/q,cx=(x0+x1)/2,wide=(x1-x0)/2,top=cx+(cx<w/2?1:-1)*min(w*.3,y1*.45),dusk=0x2e1c23,sun=0x86e0ff;
  // Even dusk first, then only the rows and columns the sun reaches.
  px.fill((102<<24|dusk)>>>0);
  for(let y=0;y<min(h,y0+3);y++){
    const down=clamp(y/y0,0,1),mid=top+(cx-top)*down,half=max(5,wide*(.3+.7*down));
    for(let x=max(0,ceil(mid-half*1.46)),end=min(w,mid+half*1.46);x<end;x++){
      const d=abs(x-mid)/half,grain=BAYER[(y&3)*4+(x&3)];
      // Strongest down the middle and near what it falls on.
      px[y*w+x]=d<1?(steps((.1+.2*down)*(1.15-d*d)*20,grain)/20*255<<24|sun)>>>0:(steps(clamp((d-1)*2.2,.35,1)*8,grain)/8*102<<24|dusk)>>>0;
    }
  }
  for(let y=max(0,ceil(y0));y<min(h,y1);y++)px.fill(0,y*w+max(0,ceil(x0)),y*w+min(w,ceil(x1)));
  g.putImageData(img,0,0);
}
const steps=(v,grain)=>Math.floor(v+grain);

// Pop-ups lie over the page and shut out everything outside them, so he steps
// inside. As a popover he still has the whole window to stand in.
const popup=document.getElementById('popup'),carnival=document.getElementById('carnival');
const away=()=>carnival?.open||C.carried?.open()||document.body.classList.contains('exploring');
function seat(){
  const inside=popup.open;
  if(inside&&root.parentElement!==popup)popup.append(root);
  else if(!inside&&(root.parentElement!==document.body)){
    root.removeAttribute('popover');root.style.zoom='';
    document.getElementById('app').after(root);
  }
  if(!inside)return;
  root.style.zoom=1/(parseFloat(getComputedStyle(popup).zoom)||1);
  if(!root.showPopover)return;
  root.setAttribute('popover','manual');
  if(!root.matches(':popover-open'))root.showPopover();
}
// A place on the map is as big as the place and its sign together.
const box=el=>{
  const all=[el,...el.querySelectorAll('.venueSign')].map(e=>e.getBoundingClientRect()),left=min(...all.map(r=>r.left)),top=min(...all.map(r=>r.top)),right=max(...all.map(r=>r.right)),bottom=max(...all.map(r=>r.bottom));
  return {left,top,right,bottom,w:right-left,h:bottom-top};
};
const shows=el=>{const r=el.getBoundingClientRect();return r.width>1&&r.height>1&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth&&getComputedStyle(el).visibility!=='hidden'};
const find=names=>{
  for(const name of names||[]){
    const el=[...document.querySelectorAll((popup.open?'#popup ':':is(#app,#county) ')+name)].find(e=>!e.disabled&&!root.contains(e)&&(popup.open||e.closest('.counterBody')?e.getClientRects().length:shows(e)));
    if(el)return el;
  }
  return null;
};
// Pop-ups and panels can be longer than the window. Only what is on show is lit.
const inView=el=>{
  const frame=el.closest('.counterBody,#popup');
  if(!frame)return true;
  const r=el.getBoundingClientRect(),p=frame.getBoundingClientRect();
  return r.top>=max(0,p.top)-2&&r.bottom<=min(innerHeight,p.bottom)+2;
};
const over=(a,b)=>max(0,min(a.right,b.right)-max(a.left,b.left))*max(0,min(a.bottom,b.bottom)-max(a.top,b.top));
// Stand him where he covers least, as near as he can get to what he means.
function place(force=false,reach=false){
  seat();
  let el=find(now.step.at);
  if(el&&!inView(el)){if(reach)el.scrollIntoView({block:'center'});if(!inView(el))el=null}
  const t=el&&box(el),key=t?[t.left,t.top,t.right,t.bottom].map(round).join():'';
  // Another screen is open over this one, or its button is on its way.
  const lost=!t&&(!now.step.thanks||popup.open)||away();
  root.hidden=lost;
  if(lost){now.key=null;return}
  if(!force&&now.key===key)return;
  now.key=key;
  const ratio=devicePixelRatio||1,q=max(1,round(sqrt(innerWidth*innerHeight*ratio*ratio/4e5)))/ratio,small=innerWidth<920||innerHeight<=540;
  const {box:held,card,bird,ring,light}=parts,n=even((small?104:168)/q),size=n*q;
  held.style.transform='';
  const W=card.offsetWidth,H=card.offsetHeight,up=size*.74,gap=small?8:16;
  const solid=[...document.querySelectorAll(popup.open?'#popup :is(button,input,select,summary,p,h2,h3,b,small)':'#app :is(button,input,select,.cap,.heatCard,.raceCard,.winWords>*,.gateRead,.lotFacts,.lotFoot,.amount,.footNote,.panel),#objects .walker,#county :is(.venueSign,.siteSign>span)')].filter(e=>!root.contains(e)&&shows(e)&&inView(e)).map(e=>({...box(e),weight:e.matches('.walker')?.5:e.matches('.venueSign,.siteSign>span')?2:e.matches('button,input,select,.lotFacts,.lotFoot,.footNote')?3:e.matches('.cap')?2:1}));
  // The bird on show for an event stands in the left half of the field.
  if(!small&&popup.open&&popup.querySelector('.mwScene'))solid.push({left:innerWidth*.12,right:innerWidth*.42,top:innerHeight*.38,bottom:innerHeight*.86,weight:1});
  // Nor does he stand in front of the one being measured on the doorpost.
  const measured=popup.open&&popup.querySelector('.tpYou');
  if(measured)solid.push({...box(measured),weight:1});
  if(t)solid.push({...t,left:t.left-8,right:t.right+8,top:t.top-8,bottom:t.bottom+8,weight:40});
  const to=t||{left:0,right:innerWidth,top:innerHeight*.6,bottom:innerHeight*.6},tx=(to.left+to.right)/2,ty=(to.top+to.bottom)/2;
  let best=null;
  const fine=max(12,round(innerHeight/45));
  for(let y=gap+up*.9;y<=innerHeight-H-gap;y+=fine)for(let x=gap;x<=max(gap,innerWidth-W-gap);x+=fine){
    // He stands on the end of the card that is further from what he means.
    const left=x+W/2<tx,bx=left?x+8:x+W-size-8;
    const me={left:x,right:x+W,top:y,bottom:y+H},him={left:bx+size*.2,right:bx+size*.8,top:y-up,bottom:y};
    let cost=hyp(max(0,to.left-me.right,me.left-to.right),max(0,to.top-me.bottom,him.top-to.bottom))*4+abs(x+W/2-tx)*.6+abs(y-ty)*.2;
    for(const r of solid)cost+=(over(me,r)*1.4+over(him,r))*r.weight*.12;
    if(!best||cost<best.cost)best={cost,x,y,left};
  }
  best??={x:gap,y:max(gap,innerHeight-H-gap),left:true};
  held.style.left=round(best.x)+'px';held.style.top=round(best.y)+'px';
  bird.style.cssText='width:'+size+'px;height:'+size+'px;top:'+round(4-size*.8)+'px;'+(best.left?'left':'right')+':8px';
  now.n=n;now.side=best.left?1:-1;now.image=null;paint();
  const lit=t&&!now.step.quiet;
  light.hidden=!lit;ring.hidden=!t;
  if(t)ring.style.cssText='left:'+round(t.left-7)+'px;top:'+round(t.top-7)+'px;width:'+round(t.w+14)+'px;height:'+round(t.h+14)+'px';
  if(lit)shine(t,q);
}
const hyp=(a,b)=>sqrt(a*a+b*b);

// Called after every screen the game draws.
function screen(U){
  const v={place:U.tab,station:U.station,bird:U.plan?.bird,drill:U.plan?.drill?.bird,tactic:U.tactic,lot:U.bidId,picked,gate:!!document.querySelector('#app .gatePanel'),dam:U.dam,sire:U.sire,egg:U.egg,retire:U.retire};
  if(!popup.open)return v;
  const get=q=>popup.querySelector(q),part=(el,i)=>el.dataset.do.split(':')[i];let el;
  if(el=get('.olyCard'))return {...v,popup:'card',event:{key:el.dataset.medal}};
  if(get('.olyBoard'))return {...v,popup:'board'};
  if(el=get('[data-do^="medalPlay:"]'))return {...v,popup:'event',event:{key:part(el,1),ids:part(el,2).split(',').map(Number),blocked:el.disabled}};
  if(get('[data-do^="job:"]'))return {...v,popup:'desk'};
  if(el=get('[data-do^="drill:"]'))return {...v,popup:'train',id:+part(el,1)};
  if(el=get('[data-do^="train:"]'))return {...v,popup:'bird',id:+part(el,1)};
  return {...v,popup:get('.calendarList')?'dates':get('.menuTile')?'menu':'other'};
}
function mount(){
  const U=C.ui,s=U.s;
  if(!s||U.quickGuest||U.readonly||C.opening?.active())return hide();
  if(!active(s))return hide();
  if(!taught(s))begin(s);
  const v=screen(U),L=follow(s,U.prefs.lesson,v);
  if(JSON.stringify(L)!==JSON.stringify(U.prefs.lesson))keep(L.done?{done:true}:L);
  const here=U.tab===U.where()||s.phase==='yard'&&['grounds','nest'].includes(U.tab);
  const at=U.playing()||!here?null:step(s,L,v);
  if(!at)return hide();
  if(!root)build();
  if(at.id==='pick')picked=true;
  const words=at.id+at.text,news=words!==seen;
  const {box:held,words:say,thanks,skip}=parts;
  const same=now?.step.id===at.id&&!news;
  now={...now,step:at};
  if(news){
    if(seen&&!away())U.sfx('cluck-low');
    seen=words;from=performance.now();
    say.textContent=at.text;thanks.hidden=!at.thanks;skip.hidden=!!at.thanks;
    held.classList.remove('fresh');void held.offsetWidth;held.classList.add('fresh');
  }
  root.hidden=false;
  place(!same,news);
  timer||=setInterval(()=>{if(!now||document.hidden)return;place();if(!root.hidden)paint()},130);
}
// Opening, turning and closing a pop-up draws no new screen, so watch for it.
const watch=new MutationObserver(()=>C.ui?.s&&mount());
watch.observe(popup,{childList:true,attributes:true,attributeFilter:['open']});
if(carnival)watch.observe(carnival,{attributes:true,attributeFilter:['open']});
Object.assign(C.lessons,{mount,describe:()=>now&&!root.hidden?{step:now.step.id,text:now.step.text,lit:!parts.ring.hidden}:null});
})();
