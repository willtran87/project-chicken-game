// Shared entry snapshots for two-bird Olympic events. Each sport rates its own roles.
(() => {
'use strict';
const C=globalThis.CTL;
const stats=b=>C.skills.map((_,i)=>C.skill(b,i,'Neutral',0,-1,-1));
const check=(ok,msg)=>{if(!ok)throw Error(msg||'Invalid Olympic pair.')};
function pairFor(s,owner,rate){
  const pool=s.owners[owner].roster.map(id=>({id,skills:stats(s.birds[id])}));
  let best=-Infinity,pair;
  for(const a of pool)for(const b of pool){
    if(a===b)continue;
    const tired=Number(!s.birds[a.id].pep)+Number(!s.birds[b.id].pep);
    const rating=rate(a.skills,b.skills)-(!owner?200*tired:0);
    if(rating>best){best=rating;pair=[a,b]}
  }
  return pair;
}
function draw(s,pair,practice,key,rate){
  const home=s.owners[0];
  check(Array.isArray(pair)&&pair.length===2&&pair[0]!==pair[1]&&pair.every(id=>home.roster.includes(id)),
    'Choose two different chickens from the active flock.');
  const rivals=C.shuffle(s,s.divisions[home.div].filter(Boolean),key,practice).slice(0,3);
  const field=[0,...rivals].map(owner=>({owner,runners:owner?pairFor(s,owner,rate):pair.map(id=>({id,skills:stats(s.birds[id])}))}));
  return {field,day:s.day,practice,calls:[]};
}
function validate(s,e){
  const valid=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
  check(e&&e.practice===0&&valid(e.day,1,s.day)&&Array.isArray(e.field)&&e.field.length===4);
  const owners=new Set(),ids=new Set();
  for(const team of e.field){
    check(team&&valid(team.owner,0,63)&&Array.isArray(team.runners)&&team.runners.length===2);
    owners.add(team.owner);
    for(const b of team.runners){
      check(b&&valid(b.id,1,s.nextBand-1)&&s.birds[b.id]&&
        Array.isArray(b.skills)&&b.skills.length===3&&b.skills.every(x=>valid(x,0,16)));
      ids.add(b.id);
    }
  }
  check(e.field[0].owner===0&&ids.size===8&&owners.size===4);
}
C.olympicPairs={stats,pairFor,draw,validate};
})();
