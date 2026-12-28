// Real third-season auction, results, egg and recovery. The budget fixture is test-only.
'use strict';
const assert=require('node:assert/strict');
const {setup,act,fixture,valid}=require('./investments.cjs');
const C=CTL;
// The career, and in it the season-two chick, the lot to buy and its mate.
const seed=1676,second=160,star=183,mate=206;
function bidding(){
  const s=setup(seed);
  fixture(s,2);
  act(s,'lock',{plan:{bird:second,bank:[]}});act(s,'compete',{tactic:-1});
  act(s,'next');act(s,'list',{list:null});return s;
}
function ready(){
  const s=bidding();
  act(s,'settle',{bid:{bird:star,max:175}});act(s,'eggPlan',{pair:[star,mate],breed:13});act(s,'leave');
  for(let d=3;d<=8;d++)fixture(s,star);
  act(s,'move',{bird:2});
  return valid(s);
}
function nextSeason(s){
  act(s,'season');
  for(let day=1;day<=8;day++)fixture(s,s.owners[0].roster[day%2]);
}
function run(){
  const s=bidding(),snap=structuredClone(s),o=s.owners[0];
  assert.equal(C.farmHasPair(s),false); // Both sexes present but related.
  const pick=C.pairLots(s)[0];
  assert.deepEqual(pick.pair,[star,mate]);assert.equal(pick.breed,13);
  for(const target of pick.recipes){
    const match=C.pairLots(s,target).find(l=>l.bird===star);
    assert.ok(match&&C.eggTypes(...match.pair.map(id=>s.birds[id])).includes(target));
  }
  assert.deepEqual(s,snap);
  const listed=structuredClone(s);listed.lots.push({seller:0,bird:mate,reserve:90});
  assert.ok(!C.pairLots(listed).some(t=>t.mate===mate||t.bird===mate));
  const lost=structuredClone(s);
  act(lost,'settle',{bid:{bird:star,max:95}});
  assert.ok(!lost.owners[0].roster.includes(star)&&!C.marketEntry(lost,lost.birds[star]));
  act(s,'settle',{bid:{bird:star,max:175}});assert.equal(C.marketEntry(s,s.birds[star]).price,s.sales.find(t=>t.bird===star).price);
  act(s,'eggPlan',{pair:pick.pair,breed:13});act(s,'leave');
  for(let d=3;d<=8;d++){
    fixture(s,star);
    assert.equal(C.eggPrice(s,o,...pick.pair),C.marketEntry(s,s.birds[star]).won?40:60);
  }
  assert.equal(s.matches.filter(m=>m.rewards?.some(t=>t.includes('Market Star'))).length,1);
  assert.match(C.pairError(s,o,...pick.pair),/perch/);act(s,'move',{bird:2});
  const before=valid(s),pre=o.coins,prestige=o.prestige;
  const other=structuredClone(s);
  act(other,'hatch',{plan:{}});
  assert.ok(!other.seasonReport.star);act(other,'season');assert.ok(C.marketEntry(other,other.birds[star]).won);
  for(let d=1;d<=8;d++)fixture(other,other.owners[0].roster[0]);
  act(other,'hatch',{plan:{}});act(other,'season');
  assert.equal(C.marketEntry(other,other.birds[star]),null);
  const poor=structuredClone(s);poor.owners[0].coins=40;
  assert.match(C.pairError(poor,poor.owners[0],...pick.pair),/spendable/);
  act(s,'hatch',{plan:{pair:pick.pair,breed:13}});
  assert.equal(s.seasonReport.star,star);assert.equal(o.prestige-prestige,5);
  assert.equal(pre-o.coins-s.seasonReport.dues,40);
  assert.equal(s.birds[star].transfers.at(-1).starChick,s.seasonReport.chick);
  assert.equal(s.birds[s.seasonReport.chick].breed,13);
  valid(s);act(s,'season');valid(s);assert.equal(C.eggPrice(s,o,...pick.pair),60);
  const bad=structuredClone(s);bad.birds[star].transfers.at(-1).starChick=2;assert.throws(()=>valid(bad));
  const fake=structuredClone(before);fake.birds[star].transfers.at(-1).won=7;assert.throws(()=>valid(fake));
  const direct=setup(seed);act(direct,'recruit',{index:0});
  assert.ok(!C.marketEntry(direct,direct.birds[direct.owners[0].roster.at(-1)]));
  console.log('PASS related flock, recipe filters, lost and won bids, direct purchase exclusion, live win, award expiry, price, prestige and one-time redemption');
  const h=setup(seed);
  for(let i=0;i<8;i++)fixture(h,2);
  act(h,'legacy',{bird:1});const skip=structuredClone(h);
  act(skip,'hatch',{plan:{}});act(skip,'season');assert.ok(C.hallParent(skip,skip.birds[1]));
  act(h,'hatch',{plan:{pair:[1,2],breed:1,retire:[2]}});
  assert.equal(C.heritageOpens(h),6);valid(h);
  for(const season of [4,5]){
    nextSeason(h);assert.equal(h.season,season);valid(h);
    assert.throws(()=>act(h,'legacy',{bird:2}),/season 6/);
    assert.ok(!C.hallParent(h,h.birds[2]));
    act(h,'hatch',{plan:{}});
  }
  act(h,'season');valid(h);assert.ok(C.hallParent(h,h.birds[2]));
  act(h,'legacy',{bird:2});valid(h);assert.throws(()=>act(h,'legacy',{bird:1}));
  console.log('PASS two resting fairs, skipped plan free, next eligibility, retired bird lifetime limit');
}
module.exports={bidding,ready,seed,second,star,mate};
if(require.main===module)run();
