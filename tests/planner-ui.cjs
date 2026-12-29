'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

for (const f of ['engine', 'birds', 'market', 'planner', 'storage', 'planner-ui']) {
  require(path.join(__dirname, '..', 'game', f + '.js'));
}

const C = globalThis.CTL;

function simulateSeasons(s, count) {
  const run = (type, params = {}) => C.transact(s, { type, ...params });
  const me = () => s.owners[0];
  for (let si = 0; si < count; si++) {
    for (let d = 1; d <= 8; d++) {
      const m = C.matchOf(s.fixtures, 0);
      const opp = s.owners[C.opponent(m, 0)];
      const tomorrow = d < 7 ? C.matchOf(s.schedule[d], 0).course : d === 7 ? 6 : null;
      const plan = C.aiMorning(s, me(), opp, m.course, tomorrow);
      run('lock', { plan });
      let tactic = -1;
      const entrant = s.birds[s.lineups[0].bird];
      if (entrant.pep >= 3) {
        run('hold', { heat: 0 });
        run('hold', { heat: 1 });
        if (C.liveRace(s).score === 1) tactic = 2;
      }
      run('compete', { tactic });
      run('next');
      if (s.phase === 'sell') {
        run('list', { list: null });
        run('settle', { bid: null });
        run('leave');
      }
    }
    const fairPlan = C.aiFair(s, me());
    run('hatch', { plan: fairPlan });
    run('season');
  }
}

// 1. weekAhead across Days 1, 5, 7, 8 + read-only safety
const s = C.create('PlannerSeed');
const beforeWA = JSON.stringify(s);
const d1 = C.plannerUI.upcomingDays(s);
assert.equal(d1.length, 3);
assert.deepEqual(d1.map(x => x.day), [1, 2, 3]);
assert.equal(d1[0].isToday, true);
assert.equal(d1[1].isAuction, true);
assert.equal(d1[0].isFair, false);
assert.ok(d1[0].bestBird && Number.isFinite(d1[0].bestBird.score));
const waHtml = C.plannerUI.weekAhead(s);
assert.ok(waHtml.includes('Today'));
assert.ok(waHtml.includes('Auction'));
assert.equal(JSON.stringify(s), beforeWA, 'weekAhead must never mutate state');

s.day = 7;
const d7 = C.plannerUI.upcomingDays(s);
assert.deepEqual(d7.map(x => x.day), [7, 8]);
assert.equal(d7[1].isFair, true);
assert.equal(d7[1].isAuction, true);
assert.equal(d7[1].courseIdx, 6);

s.day = 8;
const d8 = C.plannerUI.upcomingDays(s);
assert.deepEqual(d8.map(x => x.day), [8]);
assert.ok(C.plannerUI.weekAhead(s).includes('Fair'));

// 2. simulatePair & breedSim (pure + byte-for-byte immutability of s)
const simState = C.create('SimSeed');
const [henId, rooId] = simState.owners[0].roster;
const simBefore = JSON.stringify(simState);

const baseRes = C.plannerUI.simulatePair(simState, henId, rooId, { hen: [0, 0, 0], roo: [0, 0, 0] });
assert.equal(baseRes.valid, true);
assert.deepEqual(baseRes.baseTypes, [0]);
assert.deepEqual(baseRes.simTypes, [0]);
assert.deepEqual(baseRes.unlocked, []);
assert.ok(baseRes.stats.length > 0);
assert.ok(Math.abs(baseRes.stats.reduce((a, x) => a + x.chance, 0) - 1) < 1e-6);

// Hypothetical Dash on hen + Flair on roo unlocks Dragon, Frost, and Ghost!
const ghostRes = C.plannerUI.simulatePair(simState, henId, rooId, { hen: [1, 0, 0], roo: [0, 0, 1] });
assert.ok(ghostRes.unlocked.includes(1), 'Should unlock Dragon');
assert.ok(ghostRes.unlocked.includes(3), 'Should unlock Frost');
assert.ok(ghostRes.unlocked.includes(6), 'Should unlock Ghost');
assert.ok(ghostRes.simTypes.includes(6));
assert.equal(JSON.stringify(simState), simBefore, 'simulatePair must never mutate s');

// Respects per-skill cap (2) and career cap (3)
const capRes = C.plannerUI.simulatePair(simState, henId, rooId, { hen: [5, 5, 5], roo: [0, 0, 0] });
assert.deepEqual(capRes.henDrill.total, [2, 1, 0]);
assert.equal(capRes.henDrill.sum, 3);
assert.equal(capRes.henDrill.maxReached, true);

const simHtml = C.plannerUI.breedSim(simState, henId, rooId, { hen: [1, 0, 0], roo: [0, 0, 1] });
assert.ok(simHtml.includes('What-If Breeding Simulator'));
assert.ok(simHtml.includes('Ghost'));
assert.ok(simHtml.includes('data-do="simDrill:hen:0"'));
assert.ok(simHtml.includes('data-do="simDrillReset"'));
assert.equal(JSON.stringify(simState), simBefore, 'breedSim must never mutate s');

// Invalid pair handled gracefully
assert.equal(C.plannerUI.simulatePair(simState, 9999, 8888).valid, false);
assert.ok(C.plannerUI.breedSim(simState, 9999, 8888).includes('Select a hen and a rooster'));

// 3. pips quiet on Season 1 Day 1, then active on real triggers
const fresh = C.create('PipsSeed');
const p0 = C.plannerUI.pips(fresh);
assert.deepEqual(p0, { desk: false, book: false, nest: false, market: false, season: false, hints: [] });

// Day 2 unsigned contract triggers desk pip
fresh.day = 2;
const p2 = C.plannerUI.pips(fresh);
assert.equal(p2.desk, true);
assert.ok(p2.hints.some(h => h.key === 'contract'));

// Affordable eligible project triggers book pip
fresh.owners[0].played = 1; // unlocks Practice run (45¢)
const pProj = C.plannerUI.pips(fresh);
assert.equal(pProj.book, true);
assert.ok(pProj.hints.some(h => h.key === 'project-0'));

// Season 3 Relay Shield available triggers season + desk pips
fresh.season = 3;
fresh.day = 1;
fresh.owners[0].coins = 400;
const p3 = C.plannerUI.pips(fresh);
assert.equal(p3.season, true);
assert.equal(p3.desk, true);
assert.ok(p3.hints.some(h => h.key === 'relay'));

// Expiring Market Star triggers nest pip
const ms = C.create('StarPip');
ms.season = 4;
ms.day = 2;
const [starId] = ms.owners[0].roster;
ms.birds[starId].transfers = [{ from: 1, to: 0, price: 80, season: 3, day: 2, auction: true, won: 3 }];
const pStar = C.plannerUI.pips(ms);
assert.equal(pStar.nest, true);
assert.ok(pStar.hints.some(h => h.key === 'market-star-' + starId));

// Eligible Heritage hatch triggers nest + season pips
const hs = C.create('HeritagePip');
hs.season = 3;
hs.day = 1;
hs.owners[0].projects = [7]; // Breeding lab
const elderId = hs.nextBand++;
hs.birds[elderId] = {
  id: elderId, name: 'Elder', owner: -1, breeder: 0, playerOwned: true, parents: [],
  age: 5, sex: 'H', base: [5, 5, 5], drill: [1, 0, 0], quirk: 0, pep: 4,
  run: 0, best: 2, wins: 2, starts: 4, titles: 0, color: 0, mist: 1, stripe: 0,
  comb: 0, tail: 0, loan: false, bought: 0, status: 'retired', transfers: []
};
const pHer = C.plannerUI.pips(hs);
assert.equal(pHer.nest, true);
assert.equal(pHer.season, true);
assert.ok(pHer.hints.some(h => h.key === 'heritage'));

// 4. computeRecords & records over fresh and 3-season simulated career
const recFresh = C.plannerUI.computeRecords(C.create('RecFresh'));
assert.equal(recFresh.fastestGoldenEgg, null);
assert.equal(recFresh.longestStreak, null);
assert.equal(recFresh.highestSale, null);
assert.equal(recFresh.biggestUpset, null);
assert.equal(recFresh.finances.ledgerRows, 0);
assert.ok(C.plannerUI.records(C.create('RecFresh')).includes('Hall of Records'));
assert.ok(C.plannerUI.records(C.create('RecFresh')).includes('Chicken League'));

const recState = C.create('RecSim');
simulateSeasons(recState, 3);
const recBefore = JSON.stringify(recState);
const r3 = C.plannerUI.computeRecords(recState);
assert.ok(r3.finances.ledgerRows > 0);
assert.ok(r3.finances.income > 0);
assert.ok(r3.finances.upkeep > 0);
assert.equal(r3.bySkill.reduce((sum, x) => sum + x.total, 0) > 0, true);
assert.equal(
  r3.byGround.Dry.total + r3.byGround.Mud.total + r3.byGround.Neutral.total > 0,
  true
);
const r3Html = C.plannerUI.records(recState);
assert.ok(r3Html.includes('Fastest Golden Egg'));
assert.ok(r3Html.includes('Longest Win Streak'));
assert.ok(r3Html.includes('Highest Auction Sale'));
assert.ok(r3Html.includes('Biggest Upset'));
assert.equal(JSON.stringify(recState), recBefore, 'records must never mutate state');

// 5. Records are your own, and never shrink
{
  const s = C.create('RecOwn'), o = s.owners[0], star = s.birds[s.owners[5].roster[0]];
  Object.assign(star, { best: 5, golds: 1, wins: 9, upset: { odds: 11, other: 3, season: 1, day: 1, match: 'x' } });
  // Bought after it made its name elsewhere.
  s.owners[5].roster.shift();
  star.owner = 0;
  star.transfers = [{ from: 5, to: 0, price: 150, season: 1, day: 2 }];
  o.roster.push(star.id);
  let r = C.plannerUI.computeRecords(s);
  assert.equal(r.longestStreak, null, 'a run for another farm is not yours');
  // What it wins for you does count.
  s.milestones.run = { season: 1, day: 6, bird: star.id, wins: 3 };
  r = C.plannerUI.computeRecords(s);
  assert.deepEqual([r.longestStreak.wins, r.longestStreak.birdId], [3, star.id]);
}
{
  const s = C.create('RecSale'), seen = { sale: 0, run: 0 };
  let sales = 0;
  for (let i = 0; i < 6; i++) {
    simulateSeasons(s, 1);
    const r = C.plannerUI.computeRecords(s);
    sales = Math.max(sales, s.marketLog.length);
    assert.ok((r.highestSale?.price || 0) >= seen.sale, 'the dearest sale stays on record');
    assert.ok((r.longestStreak?.wins || 0) >= seen.run, 'the longest run stays on record');
    Object.assign(seen, { sale: r.highestSale?.price || 0, run: r.longestStreak?.wins || 0 });
  }
  assert.equal(sales, 50, 'the log was full, so old sales were dropped');
  C.storage.validate(JSON.parse(JSON.stringify(s)));
}

console.log('PASS planner-ui:', {
  daysChecked: [d1.length, d7.length, d8.length],
  ghostUnlocked: ghostRes.unlocked,
  s3Finances: r3.finances,
  pipsQuietOnS1D1: true
});
