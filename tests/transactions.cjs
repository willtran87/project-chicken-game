// Verify that private player decisions never change the simulated owners' sealed choices.
const assert=require('node:assert/strict');
for(const f of ['engine','birds','market','planner','storage'])require('../game/'+f+'.js');
const C=CTL,copy=structuredClone;
const command=(s,type,extra={})=>C.transact(s,{type,...extra});
function round(s){
  const me=s.owners[0],plan={bird:me.roster[(s.day+1)%2],bank:[],drill:null};
  command(s,'lock',{plan});
  const other=copy(s);
  command(s,'compete',{tactic:-1});
  command(other,'compete',{tactic:0});
  for(const m of other.matches.slice(-32)){
    const actual=s.matches.find(v=>v.id===m.id);
    assert.deepEqual(actual.rolls,m.rolls);
    if(m.a)assert.equal(m.wa,actual.wa);
    if(m.b)assert.equal(m.wb,actual.wb);
  }
  command(s,'next');
}
for(let i=0;i<10;i++){
  const s=C.create('Farm-'+i);
  const alt=copy(s);
  command(alt,'rename',{id:1,name:'Hattie'});
  round(s);round(alt);
  const gameplay=matches=>matches.map(({names,...m})=>m);
  assert.deepEqual(gameplay(alt.matches),gameplay(s.matches));
  assert.ok(C.matchOf(alt.matches).names.includes('Hattie'));
  assert.ok(C.matchOf(s.matches).names.includes('Mabel'));
  round(s);
  command(s,'list',{list:null});
  const more=copy(s),lot=s.lots[0];
  command(s,'settle',{bid:{bird:lot.bird,max:lot.reserve}});
  command(more,'settle',{bid:{bird:lot.bird,max:C.maxBid(more,more.owners[0])}});
  assert.deepEqual(s.sales.map(t=>t.bids.filter(b=>b.owner)),more.sales.map(t=>t.bids.filter(b=>b.owner)));
  for(const l of s.sales){
    if(l.winner>=0){
      assert.equal(s.birds[l.bird].owner,l.winner);
      assert.equal(l.price,l.bids.length===1?l.reserve:Math.min(l.bids[0].max,l.bids[1].max+5));
      assert.equal(l.fee,l.seller===-1?0:Math.ceil(l.price/10));
    }else assert.equal(s.birds[l.bird].owner,l.seller);
  }
  assert.throws(()=>command(s,'settle',{bid:null}));
  assert.equal(s.ledger.reduce((v,l)=>v+l.delta,320),s.owners[0].coins);
  const o=s.owners[0];
  const held=s.birds[o.roster[0]];
  held.run=4;const start=o.coins;
  C.bank(s,o,held);C.bank(s,o,held);assert.equal(o.coins,start+56);
}
console.log('PASS fixed rolls, blind whistles, sealed rival bids, transfers, second prices, fees, one-time payouts and ledger');
