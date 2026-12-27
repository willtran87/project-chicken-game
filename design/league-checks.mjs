// Design checks for Chicken Tycoon League v0.1. Run with node design/league-checks.mjs.
// This is an executable rules example, not a game client or a full AI simulation.
import assert from 'node:assert/strict';

function fixtures(owners) {
  const circle = owners.slice(), rounds = [];
  for (let d = 1; d <= 7; d++) {
    rounds.push([0,1,2,3].map(i => [circle[i], circle[7-i]]));
    circle.splice(1, 0, circle.pop());
  }
  return rounds;
}
const divisions = Array.from({length:8}, (_,d) => Array.from({length:8},(_,i) => 8*d+i));
const rounds = divisions.map(fixtures);
for (const div of rounds) {
  for (const round of div) assert.equal(new Set(round.flat()).size, 8);
  assert.equal(new Set(div.flat().map(pair => pair.slice().sort((a,b)=>a-b).join('-'))).size, 28);
}
function move(ranked) {
  const next = ranked.map(()=>[]);
  ranked.forEach((teams,d) => teams.forEach((team,rank) => {
    const to = rank<2 && d>=2 ? d-2 : rank>=6 && d<6 ? d+2 : d;
    next[to].push(team);
  }));
  return next;
}
const fair = [];
for (let d=0; d<8; d+=2) for(let i=0;i<8;i++) fair.push([divisions[d][i], divisions[d+1][i]]);
assert.equal(new Set(fair.flat()).size,64);
const moved = move(divisions);
assert.ok(moved.every(d => d.length===8));
assert.equal(new Set(moved.flat()).size,64);
assert.ok(moved[0].includes(16) && moved[7].includes(47));
console.log('Calendar: 224 distinct round-robin pairs + 32 placement fixtures. 64 owners preserved after swaps.');

const clamp=(min,v,max)=>Math.max(min,Math.min(max,v));
const majority=([a,b,c])=>(a*b*100+a*c*100+b*c*100-2*a*b*c)/1e6;
const winChance=(a,b,runA=0,runB=0)=>clamp(15,50+5*(a-b)+Math.min(runA,3)-Math.min(runB,3),85);
const demo=(focusA,focusB,streak=2)=>[6,5,4].map((v,i)=>winChance(
  v+3*(i===focusA), [4,6,5][i]+3*(i===focusB), streak,0));
const expected = demo(2,0);
assert.deepEqual(expected,[47,47,62]);
assert.ok(Math.abs(majority(expected)-.529784)<1e-12);
let hits=0;
for(let i=1;i<=100;i++)for(let j=1;j<=100;j++)for(let k=1;k<=100;k++)
  hits+=((i<=expected[0])+(j<=expected[1])+(k<=expected[2])>=2);
assert.equal(hits,529784);
for(let a=0;a<=15;a++)for(let b=0;b<=15;b++)for(let x=0;x<=4;x++)for(let y=0;y<=4;y++)
  assert.equal(winChance(a,b,x,y)+winChance(b,a,y,x),100);
console.log('Match check:',hits,'of 1,000,000 rolls win. Forecast rows are Mabel’s choices. Columns are the rival’s choices.');
console.table([-1,0,1,2].map(a=>Object.fromEntries([-1,0,1,2].map((b,i)=>[['coast','dash','forage','flair'][i],(majority(demo(a,b))*100).toFixed(2)]))));
function auction(reserve,offers) {
  // Precondition: valid bids, escrow and capacity already checked. Tie order is the public draw.
  const bids=offers.filter(n=>n>=reserve).sort((a,b)=>b-a);
  if(!bids.length) return null;
  const price=bids.length===1 ? reserve : Math.min(bids[0],bids[1]+5);
  const fee=Math.ceil(price/10);
  return { price, fee, seller:price-fee, release:bids[0]-price };
}
assert.equal(auction(90,[85]),null);
assert.equal(auction(90,[130]).price,90);
assert.equal(auction(90,[130,130]).price,130);
assert.deepEqual(auction(100,[160,135,120]),{price:140,fee:14,seller:126,release:20});
for(let a=50;a<=300;a+=5)for(let b=50;b<=300;b+=5){
  const result=auction(90,[a,b]);
  if(!result){assert.ok(Math.max(a,b)<90);continue;}
  const {price,seller,fee,release}=result;
  assert.ok(price>=90 && price<=Math.max(a,b) && release>=0);
  assert.equal(price,seller+fee);
  assert.equal(price+release,Math.max(a,b));
}
console.log('Market: 2,601 bid pairs checked against reserve, escrow and fee invariants.');
// Offspring base: inherit a complete shape, then transfer one point on a legal ordered pair.
function shapes(){
  const out=[];
  for(let a=2;a<=8;a++)for(let b=2;b<=8;b++)
    if(15-a-b>=2&&15-a-b<=8)out.push([a,b,15-a-b]);
  return out;
}
let children=0;
for(const parent of shapes())for(let from=0;from<3;from++)for(let to=0;to<3;to++){
  if(from===to||parent[from]===2||parent[to]===8)continue;
  const child=parent.slice();child[from]--;child[to]++;
  assert.equal(child.reduce((x,y)=>x+y,0),15);
  assert.ok(child.every(v=>v>=2&&v<=8));children++;
}
console.log('Inheritance:', shapes().length, 'valid body types and',children,'legal point transfers.');
// Controlled scenario: constant roster, no auction, no birth, no transfers or upkeep relief.
// All 256 sequences are equally likely under the assumed independent 50% model.
const awards = [40,30,20,18,16,12,10,8];
const runPot=[0,0,18,32,56,96];
function season(mask,stop,slots){
  const runs=[0,0];let bonus=0,wins=0;
  for(let day=0;day<8;day++){
    const bird=day%2;
    if(mask & (1<<day)){
      wins++;runs[bird]++;
      if(runs[bird]===stop){bonus+=runPot[stop];runs[bird]=0;}
    }else runs[bird]=0;
  }
  bonus+=runs.reduce((sum,n)=>sum+runPot[n],0);
  return {bonus,delta:8*30+24*wins+bonus-8*(12+9*slots)};
}
const placeMean=awards.reduce((a,b)=>a+b,0)/8;
for(const stop of [2,3,4,5]){
  const rows=Array.from({length:256},(_,i)=>season(i,stop,3));
  const avg=key=>rows.reduce((a,b)=>a+b[key],0)/256;
  console.log('Bank at',stop,'mean bonus',avg('bonus'),'mean 3-bird change with average placement before optional buys or dues', avg('delta')+placeMean);
}
assert.equal(season(0,2,2).delta,0);
assert.equal(season(255,2,2).bonus,72);
console.log('All isolated model checks passed. Full league balancing and human playtests remain open.');

