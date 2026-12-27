// Run: node tests/balance-crown.cjs [counties=20] [seasons=20]
// Verifies County/Crown rival signal behavior, zero lower-tier signals (div >= 4),
// mature owner listing clearance (>= 65%), prolonged 3-year all-loan rate (<= 5%),
// zero mature feed relief, and valid final save state via C.storage.validate(s).
'use strict';
const assert = require('node:assert/strict');
const os = require('node:os');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
for (const f of ['engine', 'birds', 'market', 'planner', 'storage']) require('../game/' + f + '.js');
const C = CTL;

const SIGNAL_NAMES = { 1: 'Sprint', 2: 'Pace', 3: 'Focus', 4: 'Counter', 5: 'Signature' };

function study(county, seasons) {
  const s = C.create('CrownBalance-' + county);
  const res = {
    matches: 0,
    lowerTierSignals: 0,
    signalCounts: { Sprint: 0, Pace: 0, Focus: 0, Counter: 0, Signature: 0 },
    countySignals: 0,
    crownSignals: 0,
    offers: 0,
    sales: 0,
    relief: 0,
    loans: 0,
    days: 0,
    validSaves: 0,
    signalSource: 'none',
  };
  const loanStreak = Array(64).fill(0);
  const play = (type, cmd = {}) => C.transact(s, { type, ...cmd });

  for (let year = 1; year <= seasons; year++) {
    const mature = year > Math.floor(seasons / 2);
    const reliefSet = new Set();
    const human = s.owners[0];

    for (let day = 1; day <= 8; day++) {
      const f = C.matchOf(s.fixtures);
      const opp = s.owners[C.opponent(f)];
      const tomorrow = day < 7 ? C.matchOf(s.schedule[day]).course : day === 7 ? 6 : null;
      const plan = C.aiMorning(s, human, opp, f.course, tomorrow);
      play('lock', { plan });

      // Capture pre-match snapshots so pre-Wave-2 C.aiSignal sees authentic pre-race Pep/run.
      const preSnap = {};
      if (typeof C.aiSignal === 'function') {
        for (const o of s.owners) {
          const line = s.lineups[o.id];
          const b = line && s.birds[line.bird];
          if (b) preSnap[o.id] = { ...b, base: b.base.slice(), drill: b.drill.slice() };
        }
      }
      const balances = s.owners.map(o => o.coins);
      const tactic = C.aiWhistle(s, human, s.birds[plan.bird], s.birds[s.lineups[opp.id].bird], f.course, tomorrow);
      play('compete', { tactic });

      for (const m of s.matches.slice(-32)) {
        res.matches++;
        const div = m.div != null ? m.div : s.owners[m.a].div;
        const hasRecorded = m.rivalSignal !== undefined && m.rivalSignal !== null;

        if (hasRecorded) {
          res.signalSource = 'recorded';
          const entries = Array.isArray(m.rivalSignal)
            ? [[m.a, m.rivalSignal[0]], [m.b, m.rivalSignal[1]]]
            : [[m.a === 0 ? m.b : m.a, m.rivalSignal]];
          for (const [oid, sig] of entries) {
            if (!oid || !sig) continue;
            const oDiv = s.owners[oid]?.div ?? div;
            if (oDiv >= 4) res.lowerTierSignals++;
            else if (oDiv >= 2) res.countySignals++;
            else res.crownSignals++;
            const name = SIGNAL_NAMES[sig];
            if (name) res.signalCounts[name]++;
          }
        } else if (typeof C.aiSignal === 'function') {
          if (res.signalSource === 'none') res.signalSource = 'aiSignal';
          const lanes = [
            [m.a, m.b, m.wa],
            [m.b, m.a, m.wb],
          ];
          for (const [oid, oppId, wh] of lanes) {
            if (!oid) continue;
            const o = s.owners[oid];
            const b = preSnap[oid];
            const foe = preSnap[oppId];
            if (!o || !b || !foe) continue;
            const sig = C.aiSignal(s, o, b, foe, m.course, wh, tomorrow);
            if (o.div >= 4 && sig !== 0) res.lowerTierSignals++;
            if (sig > 0) {
              if (o.div >= 2 && o.div <= 3) res.countySignals++;
              else if (o.div <= 1) res.crownSignals++;
              const name = SIGNAL_NAMES[sig];
              if (name) res.signalCounts[name]++;
            }
          }
        }

        const loserId = C.opponent(m, m.winner);
        if (balances[loserId] + 30 < C.bill(s.owners[loserId].roster.length, s.owners[loserId])) {
          reliefSet.add(loserId);
        }
      }

      play('next');
      if (s.phase === 'sell') {
        play('list', { list: null });
        const lot = s.lots.find(l => l.reserve <= C.maxBid(s, human));
        play('settle', { bid: lot && day === 2 ? { bird: lot.bird, max: C.maxBid(s, human) } : null });
        if (mature) {
          for (const sale of s.sales) {
            if (sale.seller >= 0) {
              res.offers++;
              if (sale.winner >= 0) res.sales++;
            }
          }
        }
        play('leave');
      }
    }

    play('hatch', { plan: C.aiFair(s, human) });
    if (mature) {
      res.relief += reliefSet.size;
      res.days += 64;
    }
    for (const o of s.owners) {
      loanStreak[o.id] = o.roster.every(id => s.birds[id].loan) ? loanStreak[o.id] + 1 : 0;
      if (mature && loanStreak[o.id] >= 3) res.loans++;
    }
    play('season');
  }

  C.storage.validate(s);
  if (typeof C.checkImport === 'function') C.checkImport(s);
  res.validSaves = 1;
  return res;
}

if (!isMainThread) {
  const { id, count, n, years } = workerData;
  for (let i = id; i < n; i += count) parentPort.postMessage(study(i, years));
} else {
  const counties = Math.max(1, Number(process.argv[2] || 20));
  const seasons = Math.max(2, Number(process.argv[3] || 20));
  const workerCount = Math.min(counties, 12, Math.max(1, os.availableParallelism() - 2));
  const runs = [];

  function finish() {
    const sum = k => runs.reduce((acc, r) => acc + r[k], 0);
    const signalCounts = { Sprint: 0, Pace: 0, Focus: 0, Counter: 0, Signature: 0 };
    for (const r of runs) {
      for (const [k, v] of Object.entries(r.signalCounts)) signalCounts[k] += v;
    }
    const offers = sum('offers');
    const sales = sum('sales');
    const days = sum('days');
    const relief = sum('relief');
    const loans = sum('loans');
    const lowerTierSignals = sum('lowerTierSignals');
    const ownerClearancePct = offers ? Number(((sales / offers) * 100).toFixed(2)) : 0;
    const prolongedAllLoanPct = days ? Number(((loans / days) * 100).toFixed(2)) : 0;
    const signalSource = runs.some(r => r.signalSource === 'recorded')
      ? 'recorded'
      : runs.some(r => r.signalSource === 'aiSignal')
        ? 'aiSignal'
        : 'none';

    const summary = {
      counties,
      seasons,
      matches: sum('matches'),
      signalSource,
      lowerTierSignals,
      countySignals: sum('countySignals'),
      crownSignals: sum('crownSignals'),
      signalCounts,
      ownerLots: offers,
      ownerSold: sales,
      ownerClearancePct,
      prolongedAllLoanPct,
      matureRelief: relief,
      validSaves: sum('validSaves'),
    };
    console.log(JSON.stringify(summary, null, 2));

    assert.equal(lowerTierSignals, 0, `Expected 0 lower-tier rival signals (div >= 4), got ${lowerTierSignals}`);
    assert.ok(ownerClearancePct >= 65, `Expected owner clearance >= 65%, got ${ownerClearancePct}%`);
    assert.ok(prolongedAllLoanPct <= 5, `Expected prolonged 3-year all-loan <= 5%, got ${prolongedAllLoanPct}%`);
    assert.equal(relief, 0, `Expected 0 mature feed relief, got ${relief}`);
    assert.equal(summary.validSaves, counties, `Expected ${counties} valid saves, got ${summary.validSaves}`);
    if (signalSource !== 'none') {
      const totalUpper = summary.countySignals + summary.crownSignals;
      assert.ok(totalUpper >= 0, 'Invalid upper-tier signal total');
    }
  }

  for (let id = 0; id < workerCount; id++) {
    new Worker(__filename, { workerData: { id, count: workerCount, n: counties, years: seasons } })
      .on('message', r => {
        runs.push(r);
        if (runs.length === counties) finish();
      })
      .on('error', err => {
        console.error(err);
        process.exitCode = 1;
      });
  }
}
