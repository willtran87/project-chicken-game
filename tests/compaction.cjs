// Run: node tests/compaction.cjs [seasons] [seed]
// Simulates a long career (default 50 seasons), tracks JSON & gzip byte growth every 10 seasons,
// validates the final state, and asserts zero loss of player lineage, Hall of Fame retired birds,
// watchlist birds, Raised Here honors, or active rosters across all 64 owners.
'use strict';
const assert = require('node:assert/strict');
const zlib = require('node:zlib');
for (const f of ['engine', 'birds', 'planner', 'market', 'storage']) require('../game/' + f + '.js');

const C = CTL;
const seasons = Number(process.argv[2] || 50);
const seed = process.argv[3] || 'Compaction50';
const s = C.create(seed);

const trackedLineage = new Set(); // All ancestors ever seen for player active/pasture/retired/breeder===0 birds
const trackedPlayerSeeds = new Set();
const trackedHof = new Set(); // Retired birds with playerOwned || breeder === 0
const trackedWatchlist = new Set();
const trackedHonors = new Set(); // Raised Here honor keys (bird + season + farm)

function recordInvariants(state) {
  const me = state.owners[0];
  const pastureSet = new Set(me.pasture || []);
  const queue = [];

  for (const b of Object.values(state.birds)) {
    const isPlayerActive = b.owner === 0 && b.status === 'active' && !b.loan;
    const isPlayerPasture = pastureSet.has(b.id) || b.status === 'pasture';
    const isPlayerRetired = b.status === 'retired' && (b.owner === 0 || b.playerOwned || b.breeder === 0);
    const isPlayerBred = b.breeder === 0;
    const isPlayerOwned = Boolean(b.playerOwned);
    if (isPlayerActive || isPlayerPasture || isPlayerRetired || isPlayerBred || isPlayerOwned) {
      trackedPlayerSeeds.add(b.id);
      queue.push(b.id);
    }
    if (b.status === 'retired' && (b.playerOwned || b.breeder === 0)) {
      trackedHof.add(b.id);
    }
  }

  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    const b = state.birds[id];
    if (!b || !Array.isArray(b.parents)) continue;
    for (const pid of b.parents) {
      if (!trackedLineage.has(pid)) {
        trackedLineage.add(pid);
        queue.push(pid);
      }
    }
  }

  for (const id of state.watchlist || []) trackedWatchlist.add(id);
  for (const h of state.honors || []) {
    trackedHonors.add(`${h.season}:${h.farm}:${h.bird}`);
  }
}

function assertInvariants(state, label) {
  // All 64 owners and active rosters intact
  assert.equal(state.owners.length, 64, `${label}: expected 64 owners`);
  for (const o of state.owners) {
    assert.ok(o.coins >= 0, `${label}: owner ${o.id} negative coins`);
    assert.ok(o.roster.length >= 2 && o.roster.length <= o.slots, `${label}: owner ${o.id} roster size ${o.roster.length}`);
    for (const id of o.roster) {
      const b = state.birds[id];
      assert.ok(b, `${label}: missing active bird ${id} on owner ${o.id}`);
      assert.equal(b.status, 'active', `${label}: bird ${id} status ${b.status}`);
      assert.equal(b.owner, o.id, `${label}: bird ${id} owner mismatch`);
    }
  }

  // Zero loss of player seed birds or their full ancestry
  for (const id of trackedPlayerSeeds) {
    assert.ok(state.birds[id], `${label}: lost player/bred bird ${id}`);
  }
  for (const id of trackedLineage) {
    assert.ok(state.birds[id], `${label}: lost player lineage ancestor ${id}`);
  }

  for (const farm of state.owners) {
    if (!farm.golden) continue;
    const champion = state.birds[farm.goldenBird];
    assert.equal(champion?.breeder, farm.id, `${label}: lost farm ${farm.id}'s Golden Egg champion`);
    for (const id of champion.parents || []) assert.ok(state.birds[id], `${label}: lost champion parent ${id}`);
  }

  // Zero loss of Hall of Fame retired birds
  for (const id of trackedHof) {
    const b = state.birds[id];
    assert.ok(b, `${label}: lost Hall of Fame retired bird ${id}`);
    assert.equal(b.status, 'retired', `${label}: Hall of Fame bird ${id} no longer retired`);
  }

  // Zero loss of watchlist birds
  const currentWatch = new Set(state.watchlist || []);
  for (const id of trackedWatchlist) {
    assert.ok(currentWatch.has(id), `${label}: watchlisted bird ${id} dropped from watchlist`);
    assert.ok(state.birds[id], `${label}: lost watchlisted bird ${id} from birds map`);
  }

  // Zero loss of Raised Here honors and referenced birds/matches
  const currentHonors = new Set((state.honors || []).map(h => `${h.season}:${h.farm}:${h.bird}`));
  for (const key of trackedHonors) {
    assert.ok(currentHonors.has(key), `${label}: lost Raised Here honor ${key}`);
  }
  for (const h of state.honors || []) {
    assert.ok(state.birds[h.bird], `${label}: honor references missing bird ${h.bird}`);
    if (h.match) {
      assert.ok(state.birds[h.match.x], `${label}: honor match references missing bird ${h.match.x}`);
      assert.ok(state.birds[h.match.y], `${label}: honor match references missing bird ${h.match.y}`);
    }
  }
}

function measure(state) {
  const json = JSON.stringify(state);
  const jsonBytes = Buffer.byteLength(json, 'utf8');
  const gzipBytes = zlib.gzipSync(Buffer.from(json, 'utf8')).length;
  const totalBirds = Object.keys(state.birds).length;
  const activeBirds = state.owners.reduce((sum, o) => sum + o.roster.length, 0);
  return { jsonBytes, gzipBytes, totalBirds, activeBirds };
}

function run(type, values = {}) {
  C.transact(s, { type, ...values });
}

const snapshots = [];
recordInvariants(s);
const startSize = measure(s);
snapshots.push({ season: 0, ...startSize, hof: trackedHof.size, lineage: trackedLineage.size, watchlist: trackedWatchlist.size, honors: trackedHonors.size });

for (let z = 1; z <= seasons; z++) {
  const human = s.owners[0];
  const old = s.season;

  // Add a few rival birds to the watchlist early so compaction preserves watchlisted birds + ancestry.
  if ((s.watchlist || []).length < 4 && (z === 1 || z === 11 || z === 21 || z === 31)) {
    const rival = s.owners.slice(1).flatMap(o => o.roster.map(id => s.birds[id]))
      .find(b => b && !b.loan && b.status === 'active' && !(s.watchlist || []).includes(b.id));
    if (rival) run('watchlist', { id: rival.id });
  }

  for (let d = 1; d <= 8; d++) {
    const f = C.matchOf(s.fixtures);
    const opp = s.owners[C.opponent(f)];
    const tom = d < 7 ? C.matchOf(s.schedule[d]).course : 6;
    const plan = C.aiMorning(s, human, opp, f.course, tom);
    run('lock', { plan });
    const tactic = C.aiWhistle(s, human, s.birds[plan.bird], s.birds[s.lineups[opp.id].bird], f.course, tom);
    run('compete', { tactic });
    run('next');
    if (s.phase === 'sell') {
      let list = null;
      const candidate = human.roster.map(k => s.birds[k]).find(x => !x.loan && x.age < 5 && x.bought !== s.season);
      if (candidate && human.roster.length >= 3 && d === 5 && C.spendable(human) >= 5) {
        list = { bird: candidate.id, reserve: C.reserves(candidate)[0] };
      }
      run('list', { list });
      const pick = s.lots.find(l => l.seller !== 0 && l.reserve <= C.maxBid(s, human));
      const bid = pick && d === 2 ? { bird: pick.bird, max: C.maxBid(s, human) } : null;
      run('settle', { bid });
      run('leave');
    }
  }

  assert.equal(s.phase, 'fair');
  const fairPlan = C.aiFair(s, human);
  run('hatch', { plan: fairPlan });
  assert.equal(s.phase, 'recap');
  recordInvariants(s);
  run('season');
  assert.equal(s.season, old + 1);
  assertInvariants(s, `S${z}`);

  if (z % 10 === 0 || z === seasons) {
    const m = measure(s);
    snapshots.push({
      season: z,
      ...m,
      hof: trackedHof.size,
      lineage: trackedLineage.size,
      watchlist: trackedWatchlist.size,
      honors: trackedHonors.size,
      nextBand: s.nextBand
    });
  }
}

// Validate final state thoroughly through storage.validate (includes 8 MiB limit).
C.storage.validate(s);
if (typeof C.checkImport === 'function') C.checkImport(s);

// Ensure compaction actually pruned dead unrelated birds over a 50-season career.
const totalCreated = s.nextBand - 1;
const totalRetained = Object.keys(s.birds).length;
assert.ok(totalRetained < totalCreated, `expected compaction to prune unrelated birds (${totalRetained} retained vs ${totalCreated} created)`);
assert.ok(trackedHof.size > 0, 'expected at least one Hall of Fame retired bird over 50 seasons');
assert.ok(trackedWatchlist.size > 0, 'expected watchlisted birds to be tracked');
assert.ok(trackedLineage.size > 0, 'expected player lineage ancestors to be tracked');

console.log(`Compaction check passed for ${seasons} seasons (seed="${seed}")`);
console.log(`Birds created: ${totalCreated}, retained: ${totalRetained}, pruned: ${totalCreated - totalRetained}`);
console.log('Season | JSON bytes | Gzip bytes | Birds | Active | HoF | Lineage | Watchlist | Honors');
for (const row of snapshots) {
  console.log(
    String(row.season).padStart(6), '|',
    String(row.jsonBytes).padStart(10), '|',
    String(row.gzipBytes).padStart(10), '|',
    String(row.totalBirds).padStart(5), '|',
    String(row.activeBirds).padStart(6), '|',
    String(row.hof).padStart(3), '|',
    String(row.lineage).padStart(7), '|',
    String(row.watchlist).padStart(9), '|',
    String(row.honors).padStart(6)
  );
}
const final = snapshots[snapshots.length - 1];
console.log('FINAL_STATS', JSON.stringify({
  seasons,
  seed,
  birdsCreated: totalCreated,
  birdsRetained: totalRetained,
  birdsPruned: totalCreated - totalRetained,
  finalJsonBytes: final.jsonBytes,
  finalGzipBytes: final.gzipBytes,
  hofBirds: final.hof,
  lineageAncestors: final.lineage,
  watchlistBirds: final.watchlist,
  raisedHereHonors: final.honors
}));
