'use strict';
const assert=require('node:assert/strict');
for(const f of ['engine','birds','market','planner','storage','homecoming','alumni'])require('../game/'+f+'.js');
const C=CTL,H=C.homecoming,A=C.alumni,d=H.open();
assert.deepEqual(A.list(d.s),[]);
H.list(d,65);
const first=A.byId(d.s,1);
assert.equal(first.ownerFarm,'Velvet Spur');
assert.equal(first.firstSale.price,160);
assert.equal(first.nextRematch.day,5);
assert.equal(first.reunionRecord.count,0);
assert.equal(first.featuredReplay.beforeSale,true);
assert.equal(first.sales.length,1);
H.travel(d);H.lock(d,2);H.race(d,0);
const snapshot=structuredClone(d.s);
const a=A.byId(d.s,1);
assert.equal(a.reunionRecord.count,1);
assert.equal(a.reunionRecord.losses,1);
assert.equal(a.featuredReplay.reunion,true);
assert.equal(C.recordFor(d.s,a.featuredReplay.id).day,5);
assert.equal(a.postRecord.logged,2);
assert.equal(a.nextRematch,null);
assert.equal(A.byId(d.s,2),null);
assert.deepEqual(A.grouped(d.s)[0].items,[a]);
assert.deepEqual(d.s,snapshot);
for(const [group,owner,status,div] of [['division',5,'active'],['county',5,'active',0],['returned',0,'active'],['retired',5,'retired'],['rehomed',-1,'rehomed']]){
  // Vary only presentation fields to exercise all filters on the same transaction history.
  const s=structuredClone(snapshot);
  Object.assign(s.birds[1],{owner,status});
  if(div!==undefined)s.owners[5].div=div;
  s.birds[1].name='<Special & Co>';
  const before=structuredClone(s);
  assert.equal(A.byId(s,1).group,group);
  const html=C.ui.alumni.render(s);
  assert.ok(!html.includes('<Special & Co>'));
  assert.ok(html.includes('&lt;Special &amp; Co&gt;'));
  assert.deepEqual(s,before);
}
console.log('PASS alumni history, 5 career filters, price, buyer, rematch, replay, safe names and zero writes');
