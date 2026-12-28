// Run: node tests/scouting.cjs
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

for (const f of ['engine', 'birds', 'market', 'planner', 'art', 'icons', 'modes', 'ceremony', 'scouting']) {
  require(path.join(__dirname, '..', 'game', f + '.js'));
}

const C = globalThis.CTL;

function stripTags(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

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
      const entrant = s.birds[s.lineups[0].bird];
      const oppEntrant = s.birds[s.lineups[opp.id].bird];
      const tactic = C.aiWhistle(s, me(), entrant, oppEntrant, m.course, tomorrow);
      run('compete', { tactic });
      run('next');
      if (s.phase === 'sell') {
        let list = null;
        if (d === 5 && me().roster.length >= 3 && C.spendable(me()) >= 5) {
          const cand = me().roster.map(id => s.birds[id]).find(b => !b.loan && b.age < 5 && b.bought !== s.season);
          if (cand) list = { bird: cand.id, reserve: C.reserves(cand)[0] };
        }
        run('list', { list });
        const cap = C.maxBid(s, me());
        const pick = s.lots.find(l => l.seller !== 0 && l.reserve <= cap);
        const bid = pick && d === 2 ? { bird: pick.bird, max: cap } : null;
        run('settle', { bid });
        run('leave');
      }
    }
    const fairPlan = C.aiFair(s, me());
    run('hatch', { plan: fairPlan });
    if (si < count - 1) run('season');
  }
}

// ---------------------------------------------------------------------------
// 1. Fixed seeds, determinism, immutability & default foe resolution
// ---------------------------------------------------------------------------
function testFixedSeedsAndImmutability() {
  for (const seed of ['Honeycomb', 'Willow-13', 'ScoutSeed-42']) {
    const s = C.create(seed);
    const before = JSON.stringify(s);
    const fx = C.matchOf(s.fixtures, 0);
    const expectedFoe = C.opponent(fx, 0);

    // Undefined / null / empty / NaN / 0 all default to current foe
    for (const arg of [undefined, null, '', NaN, 0]) {
      const r = C.scouting.analyze(arg, s);
      assert.equal(r.ok, true, `default arg ${String(arg)} should succeed on seed ${seed}`);
      assert.equal(r.ownerId, expectedFoe, `default arg ${String(arg)} should resolve to current foe`);
      assert.equal(r.isTodayOpponent, true);
      assert.equal(r.canPickForToday, true);
      assert.equal(r.course.index, fx.course);
    }

    // All tabs render deterministically and without NaN / undefined
    for (const tab of ['matchup', 'patterns', 'courses', 'all']) {
      const h1 = C.scouting.render(undefined, s, { tab });
      const h2 = C.scouting.render(expectedFoe, s, { tab });
      assert.equal(h1, h2, `render(${tab}) must be deterministic on seed ${seed}`);
      assert.ok(!/\bNaN\b|\bInfinity\b/.test(h1), `No NaN/Infinity in ${tab} HTML on seed ${seed}`);
      assert.ok(h1.includes(s.owners[expectedFoe].farm), 'Must display rival farm name');
      assert.ok(h1.includes('SIM'), 'Must label rival as SIM');
    }

    // State must remain byte-for-byte unchanged
    assert.equal(JSON.stringify(s), before, `Scouting must never mutate state on seed ${seed}`);
    // C.create determinism intact
    assert.equal(JSON.stringify(C.create(seed)), before, `C.create(${seed}) must remain deterministic`);
  }
}

// ---------------------------------------------------------------------------
// 2. Zero private plan leaks & zero misleading exact odds
// ---------------------------------------------------------------------------
function testNoPrivatePlanLeaksOrExactOdds() {
  const s = C.create('NoLeakSeed');
  const fx = C.matchOf(s.fixtures, 0);
  const foeId = C.opponent(fx, 0);
  const foe = s.owners[foeId];
  foe.risk = 77; // distinctive sentinel value that must never be leaked

  // Inject a canary private lineup during yard phase (must NEVER be read!)
  const origLineups = s.lineups;
  s.lineups = [];
  s.lineups[foeId] = { bird: foe.roster[foe.roster.length - 1], drill: null, banked: 0 };

  const orig = {
    aiMorning: C.aiMorning,
    aiWhistle: C.aiWhistle,
    aiSignal: C.aiSignal,
    liveRace: C.liveRace,
    int: C.int
  };
  C.aiMorning = () => { throw new Error('LEAK: called aiMorning'); };
  C.aiWhistle = () => { throw new Error('LEAK: called aiWhistle'); };
  C.aiSignal = () => { throw new Error('LEAK: called aiSignal'); };
  C.liveRace = () => { throw new Error('LEAK: called liveRace'); };
  C.int = () => { throw new Error('LEAK: consumed league RNG via C.int'); };

  try {
    const rep = C.scouting.analyze(undefined, s);
    assert.equal(rep.ok, true);
    assert.equal(rep.revealedRivalBirdId, null, 'Must never read s.lineups during yard phase');
    const htmlAll = C.scouting.render(rep, s, { tab: 'all' });
    assert.ok(!htmlAll.includes('Locked in'), 'Must not reveal starter during yard phase');
    const visibleText = stripTags(htmlAll);
    assert.ok(!/\b\d+(?:\.\d+)?%/.test(visibleText), `No misleading exact percentage odds in text: ${visibleText}`);
    assert.ok(!visibleText.includes('Risk 77') && !visibleText.includes('risk: 77'), 'Must not leak hidden risk score');

    // Now test lineup phase: publicly revealed starter IS allowed, tactics STILL forbidden
    s.phase = 'lineup';
    const lineupRep = C.scouting.analyze(undefined, s);
    assert.equal(lineupRep.revealedRivalBirdId, foe.roster[foe.roster.length - 1]);
    assert.equal(lineupRep.canPickForToday, false, 'Must not offer yard pick after lineup lock');
    const lineupHtml = C.scouting.render(lineupRep, s, { tab: 'all' });
    assert.ok(lineupHtml.includes('Locked in'), 'Should note publicly revealed starter during lineup phase');
    assert.ok(!lineupHtml.includes('data-do="choose:'), 'Must not render yard choose buttons during lineup phase');
    const lineupText = stripTags(lineupHtml);
    assert.ok(!/\b\d+(?:\.\d+)?%/.test(lineupText), `No misleading exact percentage odds in lineup phase: ${lineupText}`);
  } finally {
    Object.assign(C, orig);
    s.lineups = origLineups;
    s.phase = 'yard';
  }
}

// ---------------------------------------------------------------------------
// 3. Authentic multi-season form, patterns, course profile, H2H & reunions
// ---------------------------------------------------------------------------
function testMultiSeasonAuthenticIntelAndReunion() {
  const s = C.create('Willow-13');
  simulateSeasons(s, 2); // ends at season 2 recap
  C.transact(s, { type: 'season' }); // now Season 3 Day 1 (yard phase) with rich Season 2 matches!
  assert.equal(s.phase, 'yard');

  const fx = C.matchOf(s.fixtures, 0);
  const foeId = C.opponent(fx, 0);
  const foe = s.owners[foeId];
  const me = s.owners[0];

  // Add a guaranteed former-owner reunion (a bird we bred/sold now racing for foe)
  const foeBird = s.birds[foe.roster[0]];
  foeBird.breeder = 0;
  foeBird.transfers = [{ from: 0, to: foeId, price: 145, season: 2, day: 5 }];

  // Add a second reunion in opposite direction (bird from foe now on our farm)
  const myBird = s.birds[me.roster[0]];
  myBird.transfers = [{ from: foeId, to: 0, price: 110, season: 2, day: 2 }];

  // Ensure rival has rivalry + memory about player
  foe.rivalry[0] = 65;
  foe.memories.unshift({ id: 'test-mem', season: 2, day: 7, other: 0, message: 'Broke a 3-win streak', points: 25 });

  // The generated auction also transferred one of our original birds.
  const before = JSON.stringify(s);
  const rep = C.scouting.analyze(foeId, s);
  assert.equal(JSON.stringify(s), before, 'analyze must not mutate multi-season state');

  // Form & patterns grounded in actual s.matches
  const actualMatches = s.matches.filter(m => m.a === foeId || m.b === foeId);
  assert.ok(actualMatches.length >= 7, 'Simulated rival should have recorded matches');
  assert.equal(rep.form.totalLogged, actualMatches.length);
  assert.equal(rep.form.whistleCount + rep.form.coastCount, rep.form.totalLogged);
  assert.equal(rep.form.whistleByHeat.reduce((a, b) => a + b, 0), rep.form.whistleCount);
  assert.ok(rep.form.recent.length > 0 && rep.form.recent.length <= 6);

  // Course profile grounded directly in actual rival roster
  assert.equal(rep.courseProfile.courses.length, 7);
  assert.ok(rep.courseProfile.strongest && rep.courseProfile.weakest);
  assert.ok(rep.courseProfile.strongest.bestRestedScore >= rep.courseProfile.weakest.bestRestedScore);
  for (const row of rep.courseProfile.courses) {
    const course = C.courses[row.courseIdx];
    const manualMax = Math.max(...foe.roster.map(id => {
      const b = { ...s.birds[id], pep: 4 };
      return course.heats.reduce((sum, sk, h) => sum + C.skill(b, sk, course.ground, h, -1, -1), 0);
    }));
    assert.equal(row.bestRestedScore, manualMax, `Course ${course.name} peak must match actual roster C.skill sum`);
  }

  // Reunions & history
  const expectedAlumni=[...foe.roster,...me.roster,...(me.pasture||[])].filter(id=>{
    const b=s.birds[id],other=b.owner===0?foeId:0;
    return b.breeder===other||b.transfers.some(t=>t.from===other||t.to===other);
  });
  assert.deepEqual(rep.history.reunions.map(x=>x.birdId),expectedAlumni);
  assert.ok(expectedAlumni.includes(foeBird.id)&&expectedAlumni.includes(myBird.id));
  assert.equal(rep.history.rivalry, 65);
  assert.equal(rep.history.rivalryTier, 'Grudge');
  assert.equal(rep.history.memoriesAboutPlayer, true);

  // Your bird choices & yard data-do actions
  assert.equal(rep.myComparisons.length, me.roster.length);
  assert.equal(rep.canPickForToday, true);
  for (const mc of rep.myComparisons) {
    assert.equal(mc.heatValues.length, 3);
    assert.equal(mc.vsRivals.length, foe.roster.length);
    for (const vs of mc.vsRivals) {
      assert.equal(vs.diffs.length, 3);
      assert.equal(vs.ahead + vs.tied + vs.behind, 3);
    }
  }

  // Render all tabs & assert key UI, charts, actions, and NO exact odds
  const matchupHtml = C.scouting.render(rep, s, { tab: 'matchup' });
  assert.ok(matchupHtml.includes('Reunion watch:'));
  assert.ok(matchupHtml.includes('145¢'));
  assert.ok(matchupHtml.includes(`data-do="choose:${me.roster[0]}"`), 'Must expose existing yard choose action');
  assert.ok(matchupHtml.includes('scDivergeTrack'), 'Must include diverging matchup chart');
  assert.ok(matchupHtml.includes('scSkillBars'), 'Must include rival skill bar chart');
  assert.ok(matchupHtml.includes('--team-pri:'), 'Must bind team colors');

  const patternsHtml = C.scouting.render(rep, s, { tab: 'patterns' });
  assert.ok(patternsHtml.includes('WHISTLE VS COAST'), 'Must include SVG whistle cadence chart');
  assert.ok(patternsHtml.includes('WHISTLE HEATS'), 'Must include SVG heat target chart');
  assert.ok(patternsHtml.includes('data-do="watch:'), 'Recent results should link to replays');

  const coursesHtml = C.scouting.render(rep, s, { tab: 'courses' });
  assert.ok(coursesHtml.includes('scCourseChart'), 'Must include 7-course readiness chart');
  assert.ok(coursesHtml.includes('Strongest'), 'Must tag strongest course');
  assert.ok(coursesHtml.includes('Weakest'), 'Must tag weakest course');
  assert.ok(coursesHtml.includes('You (peak)'), 'Must include peak skill compare SVG');
  assert.ok(coursesHtml.includes('65 / 100'), 'Must show rivalry intensity');
  assert.ok(coursesHtml.includes('Broke a 3-win streak'), 'Must show rival memory');

  const allText = stripTags(matchupHtml + patternsHtml + coursesHtml);
  assert.ok(!/\b\d+(?:\.\d+)?%/.test(allText), `No misleading exact win percentages allowed: ${allText}`);

  // Scouting a DIFFERENT rival during yard phase must NOT offer choose: for today, and offers scout:todayFoe
  const otherId = foeId === 1 ? 2 : 1;
  const otherRep = C.scouting.analyze(otherId, s);
  assert.equal(otherRep.isTodayOpponent, false);
  assert.equal(otherRep.canPickForToday, false);
  const otherHtml = C.scouting.render(otherRep, s, { tab: 'matchup' });
  assert.ok(!otherHtml.includes('data-do="choose:'), 'Non-today rival must not show yard choose buttons');
  assert.ok(otherHtml.includes(`data-do="scout:${foeId}"`), 'Non-today rival should link back to today’s foe');
}

// ---------------------------------------------------------------------------
// 4. Empty data, malformed states, compacted birds & XSS safety
// ---------------------------------------------------------------------------
function testEmptyDataAndEdgeCases() {
  // Null / undefined state
  const noState = C.scouting.analyze(undefined, null);
  assert.equal(noState.ok, false);
  assert.equal(noState.reason, 'no-state');
  const noStateHtml = C.scouting.render(undefined, null);
  assert.ok(noStateHtml.includes('No scouting report available'));

  // Empty object state
  const emptyObj = { seed: 'Empty', season: 1, day: 1, phase: 'yard', owners: [], birds: {}, fixtures: [], matches: [], schedule: [], marketLog: [], pins: [] };
  assert.equal(C.scouting.analyze(undefined, emptyObj).ok, false);
  assert.ok(C.scouting.render(undefined, emptyObj).includes('No scouting report available'));

  // Rival with empty roster, empty matches, empty memories, no fixtures
  const sparse = {
    seed: 'Sparse',
    season: 1,
    day: 1,
    phase: 'yard',
    owners: [
      { id: 0, farm: 'My <Farm>', name: 'You', div: 6, roster: [], coins: 320, prestige: 0, titles: 0, wins: 0, heats: 0, slots: 3, rivalry: {}, memories: [] },
      { id: 1, farm: 'Empty <Rival>', name: 'Alex "Ace"', style: 0, favorite: 0, div: 6, roster: [], coins: 100, prestige: 0, titles: 0, wins: 0, heats: 0, slots: 3, rivalry: {}, memories: [{ season: 1, day: 1, other: 0, message: '<script>bad()</script>', points: 10 }] }
    ],
    birds: {},
    divisions: [[], [], [], [], [], [], [0, 1], []],
    fixtures: [],
    schedule: [],
    matches: [],
    marketLog: [],
    pins: []
  };
  const sparseRep = C.scouting.analyze(1, sparse);
  assert.equal(sparseRep.ok, true);
  assert.equal(sparseRep.rivalCards.length, 0);
  assert.equal(sparseRep.myComparisons.length, 0);
  assert.equal(sparseRep.form.totalLogged, 0);
  const sparseHtml = C.scouting.render(sparseRep, sparse, { tab: 'all' });
  assert.ok(!/\bNaN\b|\bInfinity\b/.test(sparseHtml), 'Empty roster must never produce NaN/Infinity');
  assert.ok(sparseHtml.includes('Empty &lt;Rival&gt;'), 'Must HTML-escape rival farm name');
  assert.ok(!sparseHtml.includes('<script>bad()</script>'), 'Must HTML-escape memory messages');
  assert.ok(sparseHtml.includes('&lt;script&gt;bad()&lt;/script&gt;'));
  assert.ok(sparseHtml.includes('No public races logged yet'));
  assert.ok(sparseHtml.includes('First meeting'));

  // Unknown owner ID
  const real = C.create('UnknownIdSeed');
  const unknown = C.scouting.analyze(999, real);
  assert.equal(unknown.ok, false);
  assert.equal(unknown.reason, 'unknown-rival');
  assert.ok(C.scouting.render(999, real).includes('not in this league'));
  assert.equal(C.scouting.analyze(-5, real).ok, false);

  // Compacted bird missing from s.birds while referenced in s.matches
  const comp = C.create('CompactSeed');
  simulateSeasons(comp, 1);
  const sampleMatch = comp.matches.find(m => m.a !== 0 && m.b !== 0);
  assert.ok(sampleMatch);
  delete comp.birds[sampleMatch.x];
  const compRep = C.scouting.analyze(sampleMatch.a, comp);
  assert.equal(compRep.ok, true);
  assert.ok(C.scouting.render(compRep, comp, { tab: 'all' }).includes(sampleMatch.names[0]));
}

// ---------------------------------------------------------------------------
// 5. U.dialog integration, tab switching, keyboard arrows & pick sync (mock DOM)
// ---------------------------------------------------------------------------
function testDialogAndKeyboardInteractions() {
  const s = C.create('DialogSeed');
  const fx = C.matchOf(s.fixtures, 0);
  const foeId = C.opponent(fx, 0);
  const [birdA, birdB] = s.owners[0].roster;

  let dialogTitle = '';
  let dialogBody = '';
  const listeners = new Map();
  let focusedEl = null;

  function makeBtn(attrs = {}) {
    const classes = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
    const attrMap = { ...attrs };
    return {
      dataset: { ...attrs.dataset },
      innerHTML: '',
      classList: {
        toggle: (c, force) => { if (force === undefined) classes.has(c) ? classes.delete(c) : classes.add(c); else if (force) classes.add(c); else classes.delete(c); },
        contains: c => classes.has(c)
      },
      setAttribute: (k, v) => { attrMap[k] = String(v); },
      getAttribute: k => attrMap[k] ?? null,
      focus: function () { focusedEl = this; },
      closest: function (sel) {
        if (sel === '[data-scout-tab]' && this.dataset.scoutTab) return this;
        if (sel === '[data-scout-pick]' && this.dataset.scoutPick) return this;
        return null;
      }
    };
  }

  const tabBtns = [
    makeBtn({ dataset: { scoutTab: 'matchup' }, 'aria-selected': 'true', tabindex: '0', class: 'current' }),
    makeBtn({ dataset: { scoutTab: 'patterns' }, 'aria-selected': 'false', tabindex: '-1' }),
    makeBtn({ dataset: { scoutTab: 'courses' }, 'aria-selected': 'false', tabindex: '-1' })
  ];
  const pickBtnA = makeBtn({ dataset: { scoutPick: String(birdA) }, 'aria-pressed': 'true', class: 'gold scPickBtn is-picked' });
  const pickBtnB = makeBtn({ dataset: { scoutPick: String(birdB) }, 'aria-pressed': 'false', class: 'green scPickBtn' });
  const cardA = {
    dataset: { scoutCard: String(birdA) },
    classList: pickBtnA.classList,
    querySelector: sel => (sel === '[data-scout-pick]' ? pickBtnA : null)
  };
  const cardB = {
    dataset: { scoutCard: String(birdB) },
    classList: pickBtnB.classList,
    querySelector: sel => (sel === '[data-scout-pick]' ? pickBtnB : null)
  };
  const panelEl = {
    innerHTML: '',
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = String(v); }
  };
  const tabListEl = {
    addEventListener(ev, fn) { listeners.set('tablist:' + ev, fn); }
  };
  const rootEl = {
    isConnected: true,
    querySelector(sel) {
      if (sel === '#sc-panel') return panelEl;
      if (sel === '[role="tablist"]') return tabListEl;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === '[data-scout-tab]') return tabBtns;
      if (sel === '[data-scout-card]') return [cardA, cardB];
      return [];
    },
    addEventListener(ev, fn) { listeners.set('root:' + ev, fn); }
  };

  const prevDoc = globalThis.document;
  const prevUi = C.ui;
  globalThis.document = {
    querySelector: sel => (sel === '#popup .scoutReport' ? rootEl : null)
  };
  C.ui = {
    s,
    tab: 'yard',
    plan: { bird: birdA, bank: [], drill: { bird: birdB, skill: 0 } },
    dialog(title, body) {
      dialogTitle = title;
      dialogBody = body;
    }
  };

  try {
    const before = JSON.stringify(s);
    const res = C.scouting.open(); // default to current foe
    assert.equal(res.ok, true);
    assert.equal(res.opened, true);
    assert.equal(res.ownerId, foeId);
    assert.equal(dialogTitle, `Scouting · ${s.owners[foeId].farm}`);
    assert.ok(dialogBody.includes('Drilling (picking cancels)'));
    assert.ok(dialogBody.includes(`data-do="choose:${birdA}"`));
    assert.ok(dialogBody.includes(`data-do="choose:${birdB}"`));

    // Keyboard ArrowRight on tablist moves matchup -> patterns
    let prevented = false;
    listeners.get('tablist:keydown')({
      key: 'ArrowRight',
      target: tabBtns[0],
      preventDefault() { prevented = true; }
    });
    assert.equal(prevented, true);
    assert.equal(focusedEl, tabBtns[1]);
    assert.equal(tabBtns[1].getAttribute('aria-selected'), 'true');
    assert.equal(tabBtns[0].getAttribute('aria-selected'), 'false');
    assert.equal(panelEl.attrs['aria-labelledby'], 'sc-tab-patterns');
    assert.ok(panelEl.innerHTML.includes('Observed habits'));

    // Keyboard End jumps to courses tab
    listeners.get('tablist:keydown')({
      key: 'End',
      target: tabBtns[1],
      preventDefault() {}
    });
    assert.equal(focusedEl, tabBtns[2]);
    assert.equal(tabBtns[2].getAttribute('aria-selected'), 'true');
    assert.ok(panelEl.innerHTML.includes('Course strengths'));

    // Keyboard Home returns to matchup tab
    listeners.get('tablist:keydown')({
      key: 'Home',
      target: tabBtns[2],
      preventDefault() {}
    });
    assert.equal(focusedEl, tabBtns[0]);
    assert.equal(tabBtns[0].getAttribute('aria-selected'), 'true');

    // Simulate user clicking pick button for birdB (app.js updates U.plan.bird)
    C.ui.plan.bird = birdB;
    C.ui.plan.drill = null;
    rootEl.syncPickedCards();
    assert.equal(pickBtnB.getAttribute('aria-pressed'), 'true');
    assert.equal(pickBtnA.getAttribute('aria-pressed'), 'false');
    assert.equal(JSON.stringify(s), before, 'Dialog interactions must never mutate career state');
  } finally {
    globalThis.document = prevDoc;
    C.ui = prevUi;
  }
}

(async () => {
  testFixedSeedsAndImmutability();
  testNoPrivatePlanLeaksOrExactOdds();
  testMultiSeasonAuthenticIntelAndReunion();
  testEmptyDataAndEdgeCases();
  await testDialogAndKeyboardInteractions();
  console.log('PASS scouting: fixed seeds, zero leaks/exact odds, multi-season intel & reunion, empty data/XSS, dialog keyboard & pick sync');
})().catch(err => {
  console.error(err);
  process.exit(1);
});
