// Career development. No random draws here share a key with league fixtures.
(() => {
'use strict';
const C=globalThis.CTL;
const requireRule=(ok,message)=>{if(!ok)throw Error(message)};
const breeds=[
  ['Classic','Original plumage and inherited traits.','Any eligible pair.'],
  ['Dragon','+1 Dash on dry courses.','A parent with a Dash drill.'],
  ['Bloom','+1 Forage in mud.','A parent with a Forage drill.'],
  ['Frost','+1 Flair in mud.','A parent with a Flair drill.'],
  ['Storm','+1 Dash and Forage in the first two heats at 4 Pep.','A special parent and two different trained skills across the pair.'],
  ['Phoenix','+1 to every skill below 2 Pep, cancelling fatigue.','A special parent and an All-Rounder rosette on either parent.'],
  ['Ghost','+1 in the final heat without a win streak.','Dash and Flair drills across the pair.'],
  ['Clockwork','+1 in the heat you whistle.','Two drills in the same skill across the pair.'],
  ['Tide','+1 Forage at full Pep. Rest restores an extra Pep.','Forage and Flair drills across the pair.'],
  ['Crystal','+1 in the heat your rival whistles.','Frost parent and a Flair drill on either parent.'],
  ['Vampire','+1 Dash on a streak or after a personal best of two wins.','Ghost parent and a Dash drill on either parent.'],
  ['Mushroom','+1 Dash in mud.','Bloom parent and a Forage drill on either parent.'],
  ['Celestial','+1 in all three County Medley heats.','Storm parent and an All-Rounder rosette on either parent.'],
  ['Mimic','+1 in the rival’s strongest trained skill at 2+ Pep. Ties favor Dash, then Forage.','Two distinct special types as parents.'],
  ['Celestial Dragon','+1 Dash on dry tracks and +1 in the County Medley.','Pair a Celestial with a Dragon. Train all three skills across the pair.'],
  ['Eclipse Phoenix','+1 in all heats below 2 Pep. Otherwise +1 Flair.','Pair a Phoenix with a Vampire. One must have an All-Rounder rosette.']
];
// Cosmetic choices are independent of inherited color, traits and training.
const signatures=['','Afterburn','Wildflower Trail','Ice Spires','Chain Lightning','Rebirth',
  'Spirit Train','Overdrive','Riptide','Refraction','Night Flight','Spore Sprint',
  'Star Map','Double Take','Comet Tail','Totality'];
const plumes=[
  [],['Jade','Obsidian','Cobalt','Ruby'],['Peony','Lilac','Sunflower','Lotus'],
  ['Glacier','Aurora','Amethyst','Rose ice'],['Thunder','Monsoon','Tempest','Arc'],
  ['Ember','Sunrise','Blue fire','Dusk'],
  ['Wisp','Lilac fog','Candle','Siren'],['Brass','Verdigris','Silver','Copper'],
  ['Surf','Coral','Kelp','Abyss'],['Quartz','Opal','Peridot','Topaz'],
  ['Velvet','Plum','Midnight','Ivory'],['Toadstool','Morel','Inkcap','Glowcap'],
  ['Starlight','Orion','Nova','Daybreak'],['Harlequin','Parrot','Carnival','Jester'],
  ['Nebula','Quasar','Solar','Borealis'],['Umbra','Blood moon','Corona','Blue moon']
];
// Freeze the three activation bits per lane before training, streak changes
// or Pep costs can change a replay. Older matches use the original Pep rules.
function raceLook(x,y,course,wa,wb,force=false){
  const look={energy:[x.pep,y.pep]};
  if(x.plume||y.plume)look.plumes=[x.plume||0,y.plume||0];
  if((force||x.breed>=4||y.breed>=4)&&course!=null){
    const {ground,heats}=C.courses[course];
    const mask=(b,foe,call,counter)=>heats.reduce((bits,k,h)=>
      bits|(Number(signatureActive(b,k,ground,b.pep,h,call,counter,foe))<<h),0);
    look.triggers=[mask(x,y,wa,wb),mask(y,x,wb,wa)];
  }
  return look;
}
const builds=[
  ['Natural','No specialization.'],
  ['Sprinter','+2 Dash at 3–4 Pep. Rotate often.'],
  ['Forager','+1 Forage and 1 extra Pep when resting at zero.'],
  ['Showbird','+1 Flair, rising to +2 while on a winning streak.']
];
const moods={
  '': ['Finding a rhythm','Repeat a habit twice in four outings.'],
  W:['Bold','A winning whistle costs one less Pep.'],
  C:['Patient','Coasting costs one less Pep.'],
  D:['Curious','+1 Forage at full Pep.']
};
const habitNames={W:'Whistle',C:'Coast',D:'Drill'};
// Highest count among the last four actions wins. Most recent breaks a tie.
function mood(b){
  const log=b.habits||'';
  let lead='',most=1;
  for(let i=log.length-1;i>=0;i--){
    const n=log.split(log[i]).length-1;
    if(n>most){most=n;lead=log[i]}
  }
  return lead;
}
function learn(b,action){
  const old=mood(b);
  b.habits=((b.habits||'')+action).slice(-4);
  const now=mood(b);
  return old!==now?moods[now][0]:'';
}
// The renderer and the scores consult the same condition, including Pep
// before the whistle cost or the exhibition entry fee is deducted.
function signatureActive(b,k,ground,pep=b.pep,h=-1,call=-1,counter=-1,foe){
  switch(b.breed){
    case 1:return k===0&&ground==='Dry';
    case 2:return k===1&&ground==='Mud';
    case 3:return k===2&&ground==='Mud';
    case 4:return pep===4&&h<2&&(k===0||k===1);
    case 5:return pep<2;
    case 6:return h===2&&!b.run;
    case 7:return h>=0&&call===h;
    case 8:return k===1&&pep===4;
    case 9:return h>=0&&counter===h;
    case 10:return k===0&&(b.run>0||b.best>=2);
    case 11:return k===0&&ground==='Mud';
    case 12:return ground==='Neutral';
    case 13:{
      if(!foe||pep<2)return false;
      const values=[0,1,2].map(i=>C.total(foe,i));
      return k===values.indexOf(Math.max(...values));
    }
    case 14:return ground==='Neutral'||k===0&&ground==='Dry';
    case 15:return pep<2||k===2;
    default:return false;
  }
}
function bonus(b,k,ground,h,call,counter,foe){
  const f=b.build||0,trait=signatureActive(b,k,ground,b.pep,h,call,counter,foe);
  const role=f===1&&k===0&&b.pep>=3?2:f===2&&k===1?1:f===3&&k===2?(b.run?2:1):0;
  return Number(trait)+role+Number(k===1&&b.pep===4&&mood(b)==='D');
}
function pepCost(b,whistle,success=true,temper=mood(b)){
  return whistle<0?(temper==='C'?1:2):success?(temper==='W'?2:3):4;
}
const resting=b=>2+Number(b.build===2&&b.pep===0)+Number(b.breed===8);
const resistsFatigue=b=>b.breed===5||b.breed===15;
function canBuild(b,build){return build===0||Number.isInteger(build)&&build>=1&&build<=3&&b.drill[build-1]>0}
function eggTypes(a,b){
  const available=new Set([0]);
  if(!a||!b)return [0];
  const typed=a.breed||b.breed;
  const drills=a.drill.map((n,i)=>n+b.drill[i]);
  drills.forEach((n,k)=>{if(n)available.add(k+1)});
  for(const x of [a,b])if(x.breed)available.add(x.breed);
  if(typed&&drills.filter(Boolean).length>=2)available.add(4);
  if(typed&&(a.rosettes?.length||b.rosettes?.length))available.add(5);
  const has=n=>a.breed===n||b.breed===n;
  const rosette=a.rosettes?.length||b.rosettes?.length;
  if(drills[0]&&drills[2])available.add(6);
  if(drills.some(n=>n>=2))available.add(7);
  if(drills[1]&&drills[2])available.add(8);
  if(has(3)&&drills[2])available.add(9);
  if(has(6)&&drills[0])available.add(10);
  if(has(2)&&drills[1])available.add(11);
  if(has(4)&&rosette)available.add(12);
  if(a.breed&&b.breed&&a.breed!==b.breed)available.add(13);
  if(has(1)&&has(12)&&drills.every(Boolean))available.add(14);
  if(has(5)&&has(10)&&rosette)available.add(15);
  return [...available].sort((a,b)=>a-b);
}
function rememberHatch(s,b){
  if(b.breeder!==0||!b.breed)return;
  const book=s.discoveries??={};
  book[b.breed]??={season:s.season,bird:b.id};
}
const projects=[
  ['Practice run',45,'Race your first fixture.','Drills cost 15 instead of 20 coins.',(s,o)=>o.played>0],
  ['Rest pavilion',70,'Earn a pennant or win three league races.','Drilling also restores 1 Pep.',(s,o)=>pennants(s)>0||o.career>=3],
  ['Sun incubator',75,'Earn a rosette or breed a chick.','Eggs cost 45 instead of 60 coins.',s=>Object.values(s.birds).some(b=>b.breeder===0||b.rosettes?.some(r=>!r.owner))]
];
const installed=(o,i)=>!!o.projects?.includes(i);
const drillCost=o=>installed(o,6)?12:installed(o,0)?15:20;
const eggCost=o=>installed(o,2)?45:60;
function construct(s,i){
  const o=s.owners[0],project=projects[i];
  requireRule(['yard','sell'].includes(s.phase)&&Number.isInteger(i)&&project&&!installed(o,i),'That project is unavailable.');
  requireRule(project[4](s,o),project[2]);
  requireRule(C.spendable(o)>=project[1],'Keep two days of feed in reserve.');
  C.money(s,o,-project[1],project[0]);
  (o.projects??=[]).push(i);
  if(s.phase==='yard')s.openCoins=o.coins;
}
function series(s,id){return s.series?.[id]||{wins:0,losses:0,flags:0}}
function pennants(s){return Object.values(s.series||{}).reduce((sum,r)=>sum+r.flags,0)}
function recordDuel(s,m,challenge=false,backfill=false){
  const id=C.opponent(m),ours=m.a===0,won=m.winner===0,score=ours?m.score:3-m.score;
  const rows=s.series??={},r=rows[id]??=series(s,id);
  const returned=r.last&&!r.last.won;
  const flag=won&&(challenge||returned)&&!backfill;
  if(flag)r.flags++;
  r[won?'wins':'losses']++;
  r.last={season:m.season,day:m.day,score,won,course:m.course,challenge,star:m.names[ours?1:0]};
  if(backfill)return;
  const points=challenge?32:score===1||score===2?12:6;
  C.grudge(s,id,0,points,(challenge?'Runback':'League')+' · '+m.names[ours?0:1]+' '+score+'–'+(3-score)+' vs '+r.last.star);
  if(flag){
    s.owners[0].prestige+=3;
    m.pennant=true;
  }
}
function restoreSeries(s){
  if(s.series)return;
  s.series={};
  for(const m of s.matches.filter(m=>(!m.a||!m.b)&&m.names).sort((a,b)=>a.season-b.season||a.day-b.day))
    recordDuel(s,m,false,true);
}
// One extra race a season. Use current opponents and a separate seeded deck.
// The rival sends its strongest current entrant on the last shared course.
function runbackCard(s,id,bird){
  const r=series(s,id),o=s.owners[id],x=s.birds[bird];
  if(!r.last||!o||!id||!s.owners[0].roster.includes(bird))return null;
  const course=r.last.course,c=C.courses[course];
  const strength=b=>c.heats.reduce((n,k,h)=>n+C.skill(b,k,c.ground,h,-1,-1,x),0);
  const y=o.roster.map(k=>s.birds[k]).sort((a,b)=>strength(b)-strength(a)||a.id-b.id)[0];
  return {x,y,course};
}
function runback(s,id,bird,tactic){
  const card=runbackCard(s,id,bird);
  requireRule(s.phase==='yard'&&Number.isInteger(id)&&s.runback?.season!==s.season&&card,'One rematch per season before lineup lock.');
  const {x,y,course}=card;
  requireRule(x.pep>=1&&C.tactics(x).includes(tactic),'Pick a rested chicken and a legal whistle.');
  const wb=y.pep>=3?C.int(s,3,'runback-call',id):-1;
  const p=C.chances(x,y,course,tactic,wb);
  const rolls=p.map((_,k)=>1+C.int(s,100,'runback-roll',id,k));
  const heats=p.map((pc,k)=>rolls[k]<=pc?0:id),score=heats.filter(v=>!v).length;
  const m={rules:C.RULES,a:0,b:id,x:bird,y:y.id,...raceLook(x,y,course,tactic,wb),season:s.season,day:s.day,names:[x.name,y.name],course,p,rolls,heats,score,wa:tactic,wb,winner:score>=2?0:id};
  x.pep--;
  recordDuel(s,m,true);
  s.runback=m;
}
Object.assign(C,{breeds,signatures,plumes,signatureActive,raceLook,builds,moods,habitNames,mood,learn,bonus,pepCost,resting,resistsFatigue,canBuild,eggTypes,rememberHatch,
  projects,installed,drillCost,eggCost,construct,series,pennants,recordDuel,restoreSeries,runbackCard,runback});
})();
