// Real third-season auction, results, egg and recovery. The budget fixture is test-only.
'use strict';
const assert=require('node:assert/strict');
const {setup,act,fixture,valid}=require('./investments.cjs');
const C=CTL;
function bidding(){
  const s=setup(8);
  fixture(s,2);
  act(s,'lock',{plan:{bird:157,bank:[]}});act(s,'compete',{tactic:-1});
  act(s,'next');act(s,'list',{list:null});return s;
}
function ready(){
  const s=bidding();
  act(s,'settle',{bid:{bird:182,max:175}});act(s,'eggPlan',{pair:[182,196],breed:13});act(s,'leave');
  for(let d=3;d<=8;d++)fixture(s,182);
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
  assert.deepEqual(pick.pair,[182,196]);assert.equal(pick.breed,13);
  for(const target of pick.recipes){
    const match=C.pairLots(s,target).find(l=>l.bird===182);
    assert.ok(match&&C.eggTypes(...match.pair.map(id=>s.birds[id])).includes(target));
  }
  assert.deepEqual(s,snap);
  const listed=structuredClone(s);listed.lots.push({seller:0,bird:196,reserve:90});
  assert.ok(!C.pairLots(listed).some(t=>t.mate===196||t.bird===196));
  const lost=structuredClone(s);
  act(lost,'settle',{bid:{bird:182,max:95}});
  assert.ok(!lost.owners[0].roster.includes(182)&&!C.marketEntry(lost,lost.birds[182]));
  act(s,'settle',{bid:{bird:182,max:175}});assert.equal(C.marketEntry(s,s.birds[182]).price,125);
  act(s,'eggPlan',{pair:pick.pair,breed:13});act(s,'leave');
  for(let d=3;d<=8;d++){
    fixture(s,182);
    assert.equal(C.eggPrice(s,o,...pick.pair),d<7?60:40);
  }
  assert.equal(s.matches.filter(m=>m.rewards?.some(t=>t.includes('Market Star'))).length,1);
  assert.match(C.pairError(s,o,...pick.pair),/perch/);act(s,'move',{bird:2});
  const before=valid(s),pre=o.coins,prestige=o.prestige;
  const other=structuredClone(s);
  act(other,'hatch',{plan:{}});
  assert.ok(!other.seasonReport.star);act(other,'season');assert.ok(C.marketEntry(other,other.birds[182]).won);
  for(let d=1;d<=8;d++)fixture(other,other.owners[0].roster[0]);
  act(other,'hatch',{plan:{}});act(other,'season');
  assert.equal(C.marketEntry(other,other.birds[182]),null);
  const poor=structuredClone(s);poor.owners[0].coins=40;
  assert.match(C.pairError(poor,poor.owners[0],...pick.pair),/spendable/);
  act(s,'hatch',{plan:{pair:pick.pair,breed:13}});
  assert.equal(s.seasonReport.star,182);assert.equal(o.prestige-prestige,5);
  assert.equal(pre-o.coins-s.seasonReport.dues,40);
  assert.equal(s.birds[182].transfers.at(-1).starChick,s.seasonReport.chick);
  assert.equal(s.birds[s.seasonReport.chick].breed,13);
  valid(s);act(s,'season');valid(s);assert.equal(C.eggPrice(s,o,...pick.pair),60);
  const bad=structuredClone(s);bad.birds[182].transfers.at(-1).starChick=2;assert.throws(()=>valid(bad));
  const fake=structuredClone(before);fake.birds[182].transfers.at(-1).won=7;assert.throws(()=>valid(fake));
  const direct=setup(8);act(direct,'recruit',{index:0});
  assert.ok(!C.marketEntry(direct,direct.birds[direct.owners[0].roster.at(-1)]));
  console.log('PASS related flock, recipe filters, lost and won bids, direct purchase exclusion, live win, award expiry, price, prestige and one-time redemption');
  const h=setup(8);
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
module.exports={bidding,ready};
if(require.main===module)run();
