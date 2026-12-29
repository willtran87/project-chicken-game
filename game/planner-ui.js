// Chicken League • Read-only planning aids, What-If breeding simulator,
// Hall of Records, and lightweight contextual attention pips.
// Never mutates U.s and never consumes C.int RNG keys.
(() => {
'use strict';
const C = globalThis.CTL = globalThis.CTL || {};

function esc(x) {
  return String(x ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
function skillName(i) {
  return (C.skills && C.skills[i]) || ['Dash', 'Forage', 'Flair'][i] || '';
}
function skillGlyph(i) {
  const U = C.ui;
  if (U && typeof U.skillIcon === 'function') return U.skillIcon(i, 14);
  return ['⚡', '🌾', '✨'][i] || '';
}
function pct(n) {
  return (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '') + '%';
}
function doubledSkill(courseIdx) {
  const c = C.courses && C.courses[courseIdx];
  if (!c || !Array.isArray(c.heats)) return -1;
  const counts = [0, 0, 0];
  for (let i = 0; i < c.heats.length; i++) counts[c.heats[i]]++;
  return counts.findIndex(n => n >= 2);
}

// ---------------------------------------------------------------------------
// 1. Compact 3-day lookahead strip (purely read-only; never reads rival lineups)
// ---------------------------------------------------------------------------
function upcomingDays(s) {
  if (!s || !s.owners || !s.owners[0] || !Array.isArray(C.courses)) return [];
  const me = s.owners[0];
  const roster = (me.roster || []).map(id => s.birds[id]).filter(Boolean);
  const startDay = Math.max(1, Math.min(8, s.day || 1));
  const endDay = Math.min(8, startDay + 2);
  const out = [];

  for (let d = startDay; d <= endDay; d++) {
    let courseIdx = 6;
    if (d < 8 && Array.isArray(s.schedule) && Array.isArray(s.schedule[d - 1])) {
      const fx = typeof C.matchOf === 'function' ? C.matchOf(s.schedule[d - 1], 0) : null;
      if (fx && Number.isInteger(fx.course)) courseIdx = fx.course;
    }
    const c = C.courses[courseIdx];
    if (!c) continue;
    const isToday = d === startDay;
    const daysOut = d - startDay;
    const isAuction = d === 2 || d === 5 || d === 8;
    const isFair = d === 8;
    const dbl = doubledSkill(courseIdx);

    let bestBird = null;
    let bestScore = -Infinity;
    for (let i = 0; i < roster.length; i++) {
      const b = roster[i];
      const restGain = daysOut > 0 && typeof C.resting === 'function' ? C.resting(b) * daysOut : 0;
      const projPep = Math.min(4, (b.pep || 0) + restGain);
      const view = projPep === b.pep ? b : { ...b, pep: projPep };
      let score = 0;
      for (let h = 0; h < c.heats.length; h++) {
        score += typeof C.skill === 'function'
          ? C.skill(view, c.heats[h], c.ground, h, -1, -1)
          : ((view.base?.[c.heats[h]] || 0) + (view.drill?.[c.heats[h]] || 0));
      }
      if (
        score > bestScore ||
        (score === bestScore && bestBird && (view.pep > bestBird.projPep || (view.pep === bestBird.projPep && b.id < bestBird.id)))
      ) {
        bestScore = score;
        bestBird = { id: b.id, name: b.name, score, projPep, nowPep: b.pep || 0 };
      }
    }

    out.push({
      day: d,
      isToday,
      courseIdx,
      courseName: c.name,
      ground: c.ground,
      heats: c.heats.slice(),
      doubledSkill: dbl,
      doubledName: dbl >= 0 ? skillName(dbl) : 'All 3',
      isAuction,
      isFair,
      bestBird
    });
  }
  return out;
}

function weekAhead(s) {
  const days = upcomingDays(s);
  if (!days.length) return '';
  const cards = days.map(item => {
    const groundCls = item.ground === 'Dry' ? 'is-dry' : item.ground === 'Mud' ? 'is-mud' : 'is-neutral';
    const tags = [
      item.isAuction ? '<span class="ctl-wa-tag is-auction">Auction</span>' : '',
      item.isFair ? '<span class="ctl-wa-tag is-fair">Fair</span>' : ''
    ].filter(Boolean).join('');
    const sk = item.doubledSkill >= 0
      ? `${skillGlyph(item.doubledSkill)} <span>2× ${esc(item.doubledName)}</span>`
      : '<span>All 3 skills</span>';
    const fit = item.bestBird
      ? `<div class="ctl-wa-fit" title="Projected rating sum with natural rest">Best: <b>${esc(item.bestBird.name)}</b> <span class="ctl-wa-score">${item.bestBird.score}</span></div>`
      : '';
    return `<article class="ctl-wa-card${item.isToday ? ' is-today' : ''}">
      <div class="ctl-wa-top">
        <strong class="ctl-wa-day">${item.isToday ? `Today` : `Day ${item.day}`}</strong>
        <span class="ctl-wa-ground ${groundCls}">${esc(item.ground)}</span>
      </div>
      <div class="ctl-wa-course">${esc(item.courseName)}</div>
      <div class="ctl-wa-meta">${sk}${tags}</div>
      ${fit}
    </article>`;
  }).join('');
  return `<section class="ctl-week-ahead" aria-label="Three-day lookahead"><div class="ctl-wa-grid">${cards}</div></section>`;
}

// ---------------------------------------------------------------------------
// 2. Pure "What-If" Breeding Simulator + HTML
// ---------------------------------------------------------------------------
function normalizeDrillBonus(baseDrill, bonus) {
  const base = [0, 1, 2].map(i => Math.max(0, Math.min(2, Number(baseDrill?.[i] || 0))));
  const baseSum = base[0] + base[1] + base[2];
  const raw = Array.isArray(bonus) ? bonus : [0, 0, 0];
  const added = [0, 0, 0];
  const total = base.slice();
  let used = baseSum;

  for (let i = 0; i < 3; i++) {
    const want = Math.max(0, Math.floor(Number(raw[i] || 0)));
    const skillCap = 2 - total[i];
    const careerCap = Math.max(0, 3 - used);
    const apply = Math.min(want, skillCap, careerCap);
    added[i] = apply;
    total[i] += apply;
    used += apply;
  }
  return { base, added, total, sum: used, maxReached: used >= 3 };
}

function simulatePair(s, henId, rooId, simDrills) {
  const hen = s && s.birds ? s.birds[henId] : null;
  const roo = s && s.birds ? s.birds[rooId] : null;
  if (!hen || !roo || !Array.isArray(hen.base) || !Array.isArray(roo.base)) {
    return {
      valid: false,
      baseTypes: [0],
      simTypes: [0],
      unlocked: [],
      stats: [],
      lavenderPct: 0,
      barredPct: 0,
      collectorPct: 0,
      henDrill: normalizeDrillBonus([0, 0, 0], [0, 0, 0]),
      rooDrill: normalizeDrillBonus([0, 0, 0], [0, 0, 0])
    };
  }

  const henBonus = Array.isArray(simDrills) ? simDrills : (simDrills && simDrills.hen) || [0, 0, 0];
  const rooBonus = !Array.isArray(simDrills) && simDrills && simDrills.roo ? simDrills.roo : [0, 0, 0];
  const henDrill = normalizeDrillBonus(hen.drill, henBonus);
  const rooDrill = normalizeDrillBonus(roo.drill, rooBonus);

  const simHen = { ...hen, drill: henDrill.total.slice() };
  const simRoo = { ...roo, drill: rooDrill.total.slice() };

  const baseTypes = typeof C.eggTypes === 'function' ? C.eggTypes(hen, roo) : [0];
  const simTypes = typeof C.eggTypes === 'function' ? C.eggTypes(simHen, simRoo) : [0];
  const unlocked = simTypes.filter(id => !baseTypes.includes(id));

  let stats = [];
  if (typeof C.breedOptions === 'function') {
    stats = C.breedOptions(s, simHen, simRoo);
  } else if (typeof C.offspringOptions === 'function') {
    stats = C.offspringOptions(simHen, simRoo);
  }

  const lavenderPct = ((hen.mist || 0) * (roo.mist || 0) / 4) * 100;
  const barredPct = (1 - (1 - (hen.stripe || 0) / 2) * (1 - (roo.stripe || 0) / 2)) * 100;
  const collectorPct = (lavenderPct * barredPct) / 100;

  return {
    valid: true,
    henId,
    rooId,
    henName: hen.name,
    rooName: roo.name,
    baseTypes,
    simTypes,
    unlocked,
    stats,
    lavenderPct,
    barredPct,
    collectorPct,
    henDrill,
    rooDrill
  };
}

function breedSim(s, henId, rooId, simDrills) {
  const res = simulatePair(s, henId, rooId, simDrills);
  if (!res.valid) {
    return '<section class="ctl-breed-sim"><p class="ctl-sim-empty">Select a hen and a rooster to simulate hypothetical drills and egg odds.</p></section>';
  }

  const parentControls = (role, name, d) => {
    // Whoever has retired is done with training.
    const done = s.birds[role === 'hen' ? res.henId : res.rooId]?.status === 'retired';
    const btns = [0, 1, 2].map(k => {
      const canAdd = !done && d.total[k] < 2 && d.sum < 3;
      const isAdded = d.added[k] > 0;
      const deltaTag = isAdded ? ` (+${d.added[k]})` : '';
      return `<button type="button" class="ctl-sim-drill${isAdded ? ' is-added' : ''}" data-do="simDrill:${role}:${k}" aria-pressed="${isAdded}" ${!canAdd && !isAdded ? 'disabled' : ''}>
        ${skillGlyph(k)} ${esc(skillName(k))} <b>${d.total[k]}/2</b>${deltaTag}
      </button>`;
    }).join('');
    return `<div class="ctl-sim-parent">
      <div class="ctl-sim-parent-head"><strong>${esc(name)}</strong><small>${done ? 'Retired · No more drills' : d.sum + '/3 drills'}</small></div>
      <div class="ctl-sim-drill-row">${btns}</div>
    </div>`;
  };

  const recipesHtml = res.simTypes.map(id => {
    const bName = (C.breeds && C.breeds[id] && C.breeds[id][0]) || `Type ${id}`;
    const isNew = res.unlocked.includes(id);
    return `<span class="ctl-sim-chip${isNew ? ' is-new' : ''}">${isNew ? '★ ' : ''}${esc(bName)}${isNew ? ' <small>New</small>' : ''}</span>`;
  }).join('');

  const topStats = res.stats.slice(0, 6).map(row => {
    const p = Math.round(row.chance * 1000) / 10;
    return `<div class="ctl-sim-stat-row">
      <span class="ctl-sim-stat-vec">${row.base.join(' / ')}</span>
      <span class="ctl-sim-bar"><i style="width:${Math.min(100, p)}%"></i></span>
      <b class="ctl-sim-stat-pct">${pct(p)}</b>
    </div>`;
  }).join('');

  const anyAdded = res.henDrill.added.some(Boolean) || res.rooDrill.added.some(Boolean);

  return `<section class="ctl-breed-sim" aria-label="What-If Breeding Simulator">
    <div class="ctl-sim-head">
      <div>
        <h3>Try out a pair</h3>
        <small>Toggle hypothetical drills — no coins spent, flock unchanged</small>
      </div>
      ${anyAdded ? '<button type="button" class="ctl-sim-reset" data-do="simDrillReset">Reset</button>' : ''}
    </div>
    <div class="ctl-sim-parents">
      ${parentControls('hen', res.henName, res.henDrill)}
      ${parentControls('roo', res.rooName, res.rooDrill)}
    </div>
    <div class="ctl-sim-block">
      <div class="ctl-sim-label">Unlocked egg recipes${res.unlocked.length ? ` <b>(+${res.unlocked.length} new)</b>` : ''}</div>
      <div class="ctl-sim-chips">${recipesHtml}</div>
    </div>
    <div class="ctl-sim-odds">
      <span>Lavender <b>${pct(res.lavenderPct)}</b></span>
      <span>Barred <b>${pct(res.barredPct)}</b></span>
      <span>Combo <b>${pct(res.collectorPct)}</b></span>
    </div>
    ${topStats ? `<div class="ctl-sim-block">
      <div class="ctl-sim-label">Top inherited base distributions (Dash / Forage / Flair)</div>
      <div class="ctl-sim-stats">${topStats}</div>
    </div>` : ''}
  </section>`;
}

// ---------------------------------------------------------------------------
// 3. Hall of Records (pure analyzer + Clubhouse HTML)
// ---------------------------------------------------------------------------
function computeRecords(s) {
  const emptySkill = [0, 1, 2].map(i => ({ skill: i, name: skillName(i), wins: 0, losses: 0, total: 0, rate: 0 }));
  const emptyGround = {
    Dry: { ground: 'Dry', wins: 0, losses: 0, total: 0, rate: 0 },
    Mud: { ground: 'Mud', wins: 0, losses: 0, total: 0, rate: 0 },
    Neutral: { ground: 'Neutral', wins: 0, losses: 0, total: 0, rate: 0 }
  };
  if (!s || !s.owners || !s.owners[0]) {
    return {
      fastestGoldenEgg: null,
      longestStreak: null,
      highestSale: null,
      biggestUpset: null,
      bySkill: emptySkill,
      byGround: emptyGround,
      finances: { income: 0, upkeep: 0, spend: 0, net: 0, balance: 0, ledgerRows: 0 }
    };
  }

  const me = s.owners[0];
  const allBirds = Object.values(s.birds || {});
  const ownBirds = allBirds.filter(b => b && (b.owner === 0 || b.breeder === 0 || b.playerOwned || b.loan)); // only you borrow birds

  // Fastest Golden Egg
  const gm = s.milestones && s.milestones.golden;
  const fastestGoldenEgg = gm
    ? {
        season: gm.season,
        day: gm.day,
        birdId: gm.bird || me.goldenBird || null,
        birdName: (gm.bird && s.birds[gm.bird]?.name) || (me.goldenBird && s.birds[me.goldenBird]?.name) || 'Champion'
      }
    : null;

  // Longest win streak across player's birds
  let longestStreak = null;
  const runs = new Map();
  const ran = (id, wins) => { if (wins > (runs.get(id) || 0)) runs.set(id, wins); };
  if (s.milestones?.run) ran(s.milestones.run.bird, s.milestones.run.wins || 0);
  for (const m of s.matches || []) if (m && m.winner === 0) ran(m.a === 0 ? m.x : m.y, m.streak || 0);
  for (const b of ownBirds) ran(b.id, C.wellTravelled(b) ? 0 : b.best || 0);
  for (const [id, best] of runs) {
    const b = s.birds[id];
    if (b && (!longestStreak || best > longestStreak.wins || (best === longestStreak.wins && b.id < longestStreak.birdId))) {
      longestStreak = { wins: best, birdId: b.id, birdName: b.name || `B${b.id}`, active: b.status === 'active' && b.owner === 0 };
    }
  }

  // Highest auction sale (prefer marketLog; county-wide highest)
  let highestSale = null; // The log keeps the dearest sale when it drops old ones.
  const log = Array.isArray(s.marketLog) ? s.marketLog : [];
  for (let i = 0; i < log.length; i++) {
    const t = log[i];
    if (!t || !Number.isFinite(t.price)) continue;
    if (!highestSale || t.price > highestSale.price) {
      highestSale = {
        price: t.price,
        birdId: t.bird,
        birdName: t.name || s.birds[t.bird]?.name || `B${t.bird}`,
        seller: t.seller,
        winner: t.winner,
        season: t.season,
        day: t.day
      };
    }
  }

  // Biggest upset: the longest odds one of your birds has beaten. Winning as the favorite is not one.
  const findUpset = pool => {
    let best = null;
    for (let i = 0; i < pool.length; i++) {
      const b = pool[i];
      if (!b || !b.upset || !(b.upset.odds < 50)) continue;
      if (!best || b.upset.odds < best.odds) {
        best = {
          odds: b.upset.odds,
          birdId: b.id,
          birdName: b.name || `B${b.id}`,
          other: b.upset.other,
          season: b.upset.season,
          day: b.upset.day
        };
      }
    }
    return best;
  };
  // Whose colors the bird wore that day. A sale comes after the day's race.
  const wore = b => {
    let farm = b.transfers?.length ? b.transfers[0].from : b.owner;
    for (const t of b.transfers || []) if (t.season < b.upset.season || t.season === b.upset.season && t.day < b.upset.day) farm = t.to;
    return farm;
  };
  const biggestUpset = findUpset(ownBirds.filter(b => b.upset && wore(b) <= 0));

  // Win rate by skill & terrain from recorded player matches
  const matches = Array.isArray(s.matches) ? s.matches : [];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    if (!m || (m.a !== 0 && m.b !== 0)) continue;
    const c = C.courses && C.courses[m.course];
    if (!c) continue;
    const gBucket = emptyGround[c.ground];
    if (gBucket) {
      gBucket.total++;
      if (m.winner === 0) gBucket.wins++;
      else gBucket.losses++;
    }
    if (Array.isArray(m.heats) && Array.isArray(c.heats)) {
      for (let h = 0; h < Math.min(m.heats.length, c.heats.length); h++) {
        const k = c.heats[h];
        const skBucket = emptySkill[k];
        if (!skBucket) continue;
        skBucket.total++;
        if (m.heats[h] === 0) skBucket.wins++;
        else skBucket.losses++;
      }
    }
  }
  for (const sk of emptySkill) sk.rate = sk.total ? Math.round((sk.wins / sk.total) * 1000) / 10 : 0;
  for (const g of Object.values(emptyGround)) g.rate = g.total ? Math.round((g.wins / g.total) * 1000) / 10 : 0;

  // Career income vs upkeep/spend from ledger
  const ledger = Array.isArray(s.ledger) ? s.ledger : [];
  let income = 0, upkeep = 0, spend = 0;
  for (let i = 0; i < ledger.length; i++) {
    const row = ledger[i];
    if (!row || !Number.isFinite(row.delta)) continue;
    if (row.delta > 0) income += row.delta;
    else if (row.delta < 0) {
      const amt = Math.abs(row.delta);
      if (/^(Coop & feed|County dues)$/.test(String(row.reason || ''))) upkeep += amt;
      else spend += amt;
    }
  }

  return {
    fastestGoldenEgg,
    longestStreak,
    highestSale,
    biggestUpset,
    bySkill: emptySkill,
    byGround: emptyGround,
    finances: {
      income,
      upkeep,
      spend,
      net: income - upkeep - spend,
      balance: me.coins || 0,
      ledgerRows: ledger.length
    }
  };
}

function records(s) {
  const r = computeRecords(s);
  const tile = (label, value, sub) => `<div class="ctl-rec-tile">
    <span class="ctl-rec-label">${esc(label)}</span>
    <strong class="ctl-rec-val">${esc(value)}</strong>
    <small class="ctl-rec-sub">${esc(sub)}</small>
  </div>`;

  const skillRows = r.bySkill.map(x => `<div class="ctl-rec-bar-row">
    <span class="ctl-rec-bar-name">${skillGlyph(x.skill)} ${esc(x.name)}</span>
    <span class="ctl-rec-track"><i style="width:${x.total ? x.rate : 0}%"></i></span>
    <b class="ctl-rec-pct">${x.total ? `${x.wins}–${x.losses} (${pct(x.rate)})` : '—'}</b>
  </div>`).join('');

  const groundRows = ['Dry', 'Mud', 'Neutral'].map(g => {
    const x = r.byGround[g];
    return `<div class="ctl-rec-bar-row">
      <span class="ctl-rec-bar-name">${esc(g)}</span>
      <span class="ctl-rec-track"><i class="is-${g.toLowerCase()}" style="width:${x.total ? x.rate : 0}%"></i></span>
      <b class="ctl-rec-pct">${x.total ? `${x.wins}–${x.losses} (${pct(x.rate)})` : '—'}</b>
    </div>`;
  }).join('');

  const fin = r.finances;
  return `<section class="ctl-records" aria-label="Hall of Records">
    <div class="ctl-rec-head"><h3>Hall of Records</h3><small>Chicken League career ledger &amp; county highs</small></div>
    <div class="ctl-rec-grid">
      ${tile('Fastest Golden Egg', r.fastestGoldenEgg ? `Season ${r.fastestGoldenEgg.season}` : 'Unclaimed', r.fastestGoldenEgg ? `${r.fastestGoldenEgg.birdName} · Day ${r.fastestGoldenEgg.day}` : 'Win Crown final with a homebred bird')}
      ${tile('Longest Win Streak', r.longestStreak ? r.longestStreak.wins + (r.longestStreak.wins === 1 ? ' win' : ' wins') : 'None yet', r.longestStreak ? `${r.longestStreak.birdName}${r.longestStreak.active ? ' (active flock)' : ''}` : 'Chain consecutive match wins')}
      ${tile('Highest Auction Sale', r.highestSale ? `${r.highestSale.price.toLocaleString('en-US')} coins` : 'No sales', r.highestSale ? `${r.highestSale.birdName} · Season ${r.highestSale.season}, day ${r.highestSale.day}` : 'Auctions open after Day 2')}
      ${tile('Biggest Upset', r.biggestUpset ? `${pct(r.biggestUpset.odds)} odds` : 'None yet', r.biggestUpset ? `${r.biggestUpset.birdName} · Season ${r.biggestUpset.season}, day ${r.biggestUpset.day}` : 'Beat a heavy favorite')}
    </div>
    <div class="ctl-rec-splits">
      <div><h4>Heat Win Rate by Skill</h4>${skillRows}</div>
      <div><h4>Match Win Rate by Terrain</h4>${groundRows}</div>
    </div>
    <div class="ctl-rec-fin">
      <span>Income <b>+${fin.income.toLocaleString('en-US')}</b></span>
      <span>Feed &amp; dues <b>−${fin.upkeep.toLocaleString('en-US')}</b></span>
      <span>Drills / bids / builds <b>−${fin.spend.toLocaleString('en-US')}</b></span>
      <span>Net <b class="${fin.net >= 0 ? 'is-pos' : 'is-neg'}">${fin.net >= 0 ? '+' : '−'}${Math.abs(fin.net).toLocaleString('en-US')} coins</b></span>
    </div>
    <small class="ctl-rec-note">Win rates cover this season and last.</small>
    ${fin.ledgerRows >= 160 ? '<small class="ctl-rec-note">Financial totals reflect the latest 160 ledger entries.</small>' : ''}
  </section>`;
}

// ---------------------------------------------------------------------------
// 4. Lightweight contextual attention pips (quiet on Season 1 Day 1)
// ---------------------------------------------------------------------------
function pips(s) {
  const out = { desk: false, book: false, nest: false, market: false, season: false, hints: [] };
  if (!s || !s.owners || !s.owners[0]) return out;
  const o = s.owners[0];
  const b = typeof C.board === 'function' ? C.board(s) : {};
  const free = typeof C.spendable === 'function' ? C.spendable(o) : 0;
  const earlyDay1 = s.season === 1 && s.day === 1;

  // Unsigned season contract (quiet on Season 1 Day 1)
  if (!earlyDay1 && s.phase === 'yard' && b.contract === -1 && s.day <= 6) {
    out.desk = true;
    out.hints.push({ target: 'desk', key: 'contract', label: 'Sign a season contract' });
  }

  // Expiring Market Star
  if (typeof C.marketEntry === 'function') {
    for (const id of o.roster || []) {
      const bird = s.birds[id];
      if (!bird) continue;
      const entry = C.marketEntry(s, bird);
      if (!entry) continue;
      const expiring = s.season >= entry.season + 1 || bird.age === 4;
      if (!expiring) continue;
      out.nest = true;
      if (!entry.won) {
        out.hints.push({ target: 'nest', key: 'market-star-' + id, label: `${bird.name}: win to earn Market Star before the season ${Math.min(entry.season + 1, s.season + 4 - bird.age)} fair` });
      } else {
        out.hints.push({ target: 'nest', key: 'market-star-' + id, label: `${bird.name}: Market Star expires this fair` });
      }
      break;
    }
  }

  // Newly affordable unlocked project (never fires on S1 D1 when nothing is eligible)
  if (Array.isArray(C.projects) && typeof C.installed === 'function') {
    for (let i = 0; i < C.projects.length; i++) {
      const [name, cost, , , eligible] = C.projects[i];
      if (!C.installed(o, i) && typeof eligible === 'function' && eligible(s, o) && free >= cost) {
        out.book = true;
        out.hints.push({ target: 'book', key: 'project-' + i, label: `Build ${name} (${cost} coins)` });
        break;
      }
    }
  }

  // Season 3 investments available
  if (s.season >= 3 && C.prices) {
    const canRelay = s.phase === 'yard' && s.day <= 2 && !b.relayDay && free >= C.prices.relay;
    const canVet = s.phase === 'yard' && typeof C.installed === 'function' && C.installed(o, 5) && !b.vet &&
      free >= C.prices.vet && (o.roster || []).some(id => (s.birds[id]?.pep ?? 4) <= 2);
    if (canRelay || canVet) {
      out.season = true;
      out.desk = true;
      out.hints.push({
        target: 'season',
        key: canRelay ? 'relay' : 'vet',
        label: canRelay ? 'Relay Shield open through Day 2' : 'Sports clinic ready for tired racer'
      });
    }
  }

  // Eligible Heritage hatch
  if (
    typeof C.heritageOpens === 'function' &&
    s.season >= C.heritageOpens(s) &&
    typeof C.installed === 'function' && C.installed(o, 7) &&
    !b.legacy &&
    typeof C.hallParent === 'function'
  ) {
    const hasHall = Object.values(s.birds || {}).some(bird => C.hallParent(s, bird));
    if (hasHall) {
      out.nest = true;
      out.season = true;
      out.hints.push({ target: 'nest', key: 'heritage', label: 'Heritage egg available from Hall of Fame' });
    }
  }

  return out;
}

C.plannerUI = {
  weekAhead,
  upcomingDays,
  simulatePair,
  breedSim,
  computeRecords,
  records,
  pips
};
})();
