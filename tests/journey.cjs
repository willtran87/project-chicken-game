// Run: node tests/journey.cjs
// Verifies CTL.journey API, Road to the Golden Egg progress path, 12 permanent badges,
// 6 post-win goals, old-save compatibility, zero state/storage mutation, SVG pixel art,
// XSS escaping, internal dialog button/keyboard bindings, and real data-do targets.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Guard against any accidental storage access in journey.js
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  get() { throw new Error('journey.js must never touch localStorage'); }
});
Object.defineProperty(globalThis, 'sessionStorage', {
  configurable: true,
  get() { throw new Error('journey.js must never touch sessionStorage'); }
});

for (const f of ['engine', 'birds', 'market', 'planner', 'storage', 'modes', 'journey']) {
  require(path.join(__dirname, '..', 'game', f + '.js'));
}

const C = globalThis.CTL;
assert.ok(C.journey, 'CTL.journey must be defined');
assert.equal(typeof C.journey.open, 'function');
assert.equal(typeof C.journey.summary, 'function');
assert.equal(typeof C.journey.analyze, 'function');
assert.equal(typeof C.journey.badgeArt, 'function');

function assertPlainText(str, label) {
  assert.equal(typeof str, 'string', `${label} must be string`);
  assert.ok(str.trim().length > 0, `${label} must be non-empty`);
  assert.ok(!/<[^>]+>/.test(str), `${label} must not contain HTML tags: ${str}`);
  assert.ok(!/&(?:amp|lt|gt|quot|nbsp|#\d+);/i.test(str), `${label} must not contain HTML entities: ${str}`);
}

function assertSummaryShape(sum, label) {
  assert.deepEqual(Object.keys(sum).sort(), ['detail', 'earned', 'title', 'total'], `${label}: exact keys`);
  assertPlainText(sum.title, `${label}.title`);
  assertPlainText(sum.detail, `${label}.detail`);
  assert.ok(Number.isInteger(sum.earned) && sum.earned >= 0, `${label}.earned non-neg int`);
  assert.ok(Number.isInteger(sum.total) && sum.total === 12, `${label}.total === 12`);
  assert.ok(sum.earned <= sum.total, `${label}.earned <= total`);
}

function simulateSeason(s, opts = {}) {
  const run = (type, params = {}) => C.transact(s, { type, ...params });
  const me = () => s.owners[0];
  for (let d = 1; d <= 8; d++) {
    const m = C.matchOf(s.fixtures, 0);
    const opp = s.owners[C.opponent(m, 0)];
    const tomorrow = d < 7 ? C.matchOf(s.schedule[d], 0).course : d === 7 ? 6 : null;
    const plan = C.aiMorning(s, me(), opp, m.course, tomorrow);
    run('lock', { plan });
    run('compete', { tactic: -1 });
    run('next');
    if (s.phase === 'sell') {
      run('list', { list: null });
      run('settle', { bid: null });
      run('leave');
    }
  }
  const fairPlan = opts.skipEgg ? { pair: null, retire: [] } : C.aiFair(s, me());
  run('hatch', { plan: fairPlan });
  if (!opts.stopAtRecap) run('season');
}

// 1. Null/empty state safety
const nullSum = C.journey.summary(null);
assertSummaryShape(nullSum, 'null state');
assert.equal(nullSum.earned, 0);
assert.equal(C.journey.open({ state: null }), false);

// 2. Fresh careers across all 4 modes: 0 badges on Day 1, zero state mutation
for (const mode of ['standard', 'struggling', 'ironman', 'crown']) {
  const s = C.create('Journey-' + mode, 'Clover <Farm> & Co', mode);
  const snap = JSON.stringify(s);
  const sum = C.journey.summary(s);
  assertSummaryShape(sum, `fresh-${mode}`);
  assert.equal(sum.earned, 0, `${mode} Day 1 should start at 0 badges`);
  const data = C.journey.analyze(s);
  assert.equal(data.stages.length, 5);
  assert.equal(data.badges.length, 12);
  assert.equal(data.postWin.length, 6);
  assert.ok(data.nextSteps.length >= 1 && data.nextSteps.length <= 3);
  if (mode === 'crown') {
    assert.equal(data.stages[0].status, 'done', 'Crown mode starts past Market');
    assert.equal(data.stages[1].status, 'current', 'Crown mode needs homebred contender');
    assert.match(sum.title, /homebred|breed|pair/i);
  } else if (mode === 'struggling') {
    assert.equal(data.stages[0].status, 'done', 'Struggling mode starts in Market');
    assert.equal(data.stages[1].status, 'current', 'Struggling mode highlights breeding next');
  } else {
    assert.equal(data.stages[0].status, 'current', `${mode} starts on Backyard -> Market`);
  }
  assert.equal(JSON.stringify(s), snap, `analyze/summary must not mutate ${mode} state`);
}

// 3. Multi-season simulation updates real progress without mutation
const sim = C.create('JourneySim-77');
simulateSeason(sim);
simulateSeason(sim);
const simSnap = JSON.stringify(sim);
const simAnalysis = C.journey.analyze(sim);
const simSum = C.journey.summary(sim);
assertSummaryShape(simSum, 'sim-2-seasons');
assert.ok(simAnalysis.stats.season === 3);
assert.ok(simSum.earned >= 1, 'After 2 seasons at least 1 permanent badge should be earned');
assert.equal(JSON.stringify(sim), simSnap, 'analyze must not mutate simulated state');

// 4. Old save compatibility (stripped modern optional properties)
const oldSave = C.create('OldSave-1');
oldSave.season = 5;
oldSave.day = 4;
oldSave.owners[0].div = 2; // County A (promoted twice in an old save!)
oldSave.owners[0].career = 18;
oldSave.owners[0].played = 26;
oldSave.owners[0].titles = 1;
oldSave.owners[0].raised = 1;
oldSave.owners[0].prestige = 160;
const hbId = oldSave.nextBand++;
oldSave.birds[hbId] = {
  id: hbId, name: 'Goldie', owner: 0, breeder: 0, parents: [1, 2], age: 2, sex: 'H',
  base: [7, 4, 4], drill: [1, 0, 0], quirk: 0, pep: 4, run: 2, best: 5, wins: 8, starts: 10,
  titles: 1, color: 1, mist: 2, stripe: 1, comb: 0, tail: 0, loan: false, bought: 0,
  status: 'active', transfers: []
};
oldSave.owners[0].roster.push(hbId);
// Strip newer fields to simulate a legacy v1 save
delete oldSave.milestones;
delete oldSave.discoveries;
delete oldSave.series;
delete oldSave.board;
delete oldSave.archive;
delete oldSave.honors;
delete oldSave.marketLog;
delete oldSave.replays;
delete oldSave.mode;
delete oldSave.owners[0].projects;
delete oldSave.owners[0].pasture;
delete oldSave.owners[0].cups;
delete oldSave.owners[0].shields;

const oldSnap = JSON.stringify(oldSave);
const oldData = C.journey.analyze(oldSave);
const oldSum = C.journey.summary(oldSave);
assertSummaryShape(oldSum, 'old-save');
assert.equal(oldData.stages.find(x => x.id === 'market').status, 'done');
assert.equal(oldData.stages.find(x => x.id === 'homebred').status, 'done');
assert.equal(oldData.stages.find(x => x.id === 'county').status, 'done');
assert.equal(oldData.stages.find(x => x.id === 'crown').status, 'current');
assert.equal(oldData.badges.find(b => b.id === 'first-win').earned, true);
assert.equal(oldData.badges.find(b => b.id === 'promoted').earned, true);
assert.equal(oldData.badges.find(b => b.id === 'homebred').earned, true);
assert.equal(oldData.badges.find(b => b.id === 'streak-gold').earned, true);
assert.equal(oldData.badges.find(b => b.id === 'tier-champ').earned, true);
assert.equal(oldData.badges.find(b => b.id === 'raised-here').earned, true);
assert.equal(oldData.postWin.find(g => g.id === 'pw-plumage').done, true, 'Lavender Barred detected on old save');
assert.equal(JSON.stringify(oldSave), oldSnap, 'old save must remain byte-for-byte untouched');

// 5. Golden Egg won -> switches to Post-Win goals, then Dynasty Complete when all 6 done
const champ = C.create('CrownChamp-1');
champ.season = 6;
champ.day = 8;
champ.owners[0].div = 0;
champ.owners[0].golden = true;
champ.owners[0].titles = 2;
champ.owners[0].career = 30;
champ.owners[0].played = 40;
champ.owners[0].raised = 1;
champ.owners[0].projects = [0, 1, 2];
champ.owners[0].prestige = 200;
const gId = champ.nextBand++;
champ.birds[gId] = {
  id: gId, name: 'Solstice', owner: 0, breeder: 0, parents: [1, 2], age: 2, sex: 'H',
  base: [7, 4, 4], drill: [2, 1, 0], quirk: 1, pep: 4, run: 0, best: 5, wins: 12, starts: 14,
  titles: 2, golds: 1, breed: 1, rosettes: [{ season: 5, day: 6, owner: 0 }],
  color: 0, mist: 1, stripe: 1, comb: 0, tail: 0, loan: false, bought: 0,
  status: 'active', transfers: [{ from: 0, to: 1, price: 120, season: 4, day: 2 }]
};
champ.owners[0].goldenBird = gId;
champ.owners[0].roster.push(gId);
champ.discoveries = { 1: { season: 4, bird: gId } };
champ.milestones = {
  sale: { season: 3, day: 2, bird: gId },
  promotion: { season: 1, day: 8, bird: null },
  upset: { season: 2, day: 5, bird: gId },
  band: { season: 5, day: 5, bird: gId },
  raised: { season: 5, day: 8, bird: gId },
  golden: { season: 6, day: 8, bird: gId }
};

const champSnap = JSON.stringify(champ);
const champData = C.journey.analyze(champ);
const champSum = C.journey.summary(champ);
assertSummaryShape(champSum, 'post-win');
assert.equal(champSum.earned, 12, 'All 12 permanent badges earned');
assert.equal(champData.stages.every(st => st.status === 'done'), true, 'All 5 road stages complete');
assert.equal(champSum.title, 'Legendary Cross', 'Post-win summary advances to first open mastery goal');
assert.equal(JSON.stringify(champ), champSnap, 'post-win analysis must not mutate state');

// Complete all 6 post-win goals and verify Dynasty Complete summary
champ.owners[0].coins = 99999; // Wealth #1
for (let br = 1; br <= 15; br++) {
  const id = champ.nextBand++;
  champ.birds[id] = {
    id, name: 'Spec' + br, owner: -1, breeder: 0, playerOwned: true, parents: [1, 2],
    age: 5, sex: 'H', base: [5, 5, 5], drill: [0, 0, 0], quirk: 0, pep: 4, run: 0, best: 2,
    wins: 2, starts: 4, titles: 0, breed: br, color: 0, mist: 2, stripe: 1, comb: 0, tail: 0,
    loan: false, bought: 0, status: 'retired', transfers: []
  };
  champ.discoveries[br] = { season: 5, bird: id };
}
champ.archive = [{
  season: 5, div: 0, to: 0, wins: 6, rank: 1, title: true,
  worms: { place: 1, score: 25, name: 'Solstice' },
  flight: { place: 2, score: 220, name: 'Solstice' },
  obstacles: { place: 3, score: 190, name: 'Solstice' },
  relayRace: { place: 1, score: 170, names: ['Solstice', 'Mabel'] },
  tug: { place: 1, score: 4, names: ['Solstice', 'Mabel'] }
}];
const allDoneData = C.journey.analyze(champ);
assert.equal(allDoneData.postWin.every(g => g.done), true, 'All 6 post-win goals done');
assert.equal(allDoneData.summary.title, 'Golden Egg Dynasty Complete');

// 6. Original Pixel-Art SVG Badges: unique, crispEdges, valid markup
const seenArt = new Set();
const allBadgeIds = [
  ...champData.badges.map(b => b.id),
  ...champData.postWin.map(g => g.id)
];
assert.equal(allBadgeIds.length, 18);
for (const id of allBadgeIds) {
  const earnedSvg = C.journey.badgeArt(id, true);
  const openSvg = C.journey.badgeArt(id, false);
  assert.ok(earnedSvg.includes('<svg ') && earnedSvg.includes('shape-rendering="crispEdges"'), `${id} earned SVG`);
  assert.ok(earnedSvg.includes('<path '), `${id} pixel paths`);
  assert.ok(openSvg.includes('is-open'), `${id} open state`);
  assert.notEqual(earnedSvg, openSvg);
  seenArt.add(earnedSvg);
}
assert.equal(seenArt.size, 18, 'Every badge & post-win emblem must have unique original pixel art');

// 7. Verify all emitted data-do actions exist in game/app.js + XSS escaping + dialog binding
const appSource = fs.readFileSync(path.join(__dirname, '..', 'game', 'app.js'), 'utf8');
const knownCases = new Set([...appSource.matchAll(/case\s+'([^']+)'\s*:/g)].map(m => m[1]));

// Lightweight DOM + dialog harness to test CTL.journey.open() & internal buttons/keyboard
function runDialogTest(state) {
  let dialogTitle = '';
  let dialogHtml = '';
  let dialogControls = '';
  const listeners = new Map();
  const focusLog = [];
  let announcements = [];

  function makeShell(html) {
    return {
      _html: html,
      get outerHTML() { return this._html; },
      set outerHTML(next) {
        dialogHtml = next;
        popup._shell = makeShell(next);
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      querySelector(sel) {
        return {
          selector: sel,
          focus() { focusLog.push(sel); }
        };
      }
    };
  }

  const popup = {
    _shell: null,
    querySelector(sel) {
      if (sel === '.ctlJourney') return this._shell;
      return null;
    }
  };

  const prevDoc = globalThis.document;
  const prevUi = C.ui;
  const prevA11y = C.a11y;
  try {
    globalThis.document = {
      getElementById(id) { return id === 'popup' ? popup : null; }
    };
    C.a11y = { announce(msg) { announcements.push(msg); } };
    C.ui = {
      s: state,
      dialog(name, body, controls = '') {
        dialogTitle = name;
        dialogHtml = body;
        dialogControls = controls;
        listeners.clear();
        popup._shell = makeShell(body);
      }
    };

    const res = C.journey.open();
    assert.ok(res && res.valid, 'open() returns analysis');
    assert.equal(dialogTitle, 'Road to the Golden Egg');
    assert.ok(dialogHtml.includes('<small>' + res.summary.earned + '/' + res.summary.total + '</small>'), 'Badges earned are counted');
    assert.ok(dialogHtml.includes('egScene'), 'The egg has somewhere to rise');
    assert.equal((dialogHtml.match(/data-journey-step=/g) || []).length, 5, 'Every step can be chosen');
    assert.ok(!dialogHtml.includes('<script>'), 'XSS escaped');

    const checkDataDo = html => {
      const actions = [...html.matchAll(/data-do="([^"]+)"/g)].map(m => m[1]);
      assert.ok(actions.length > 0, 'Dialog emits real data-do actions');
      for (const act of actions) {
        const prefix = act.split(':')[0];
        assert.ok(knownCases.has(prefix), `Unknown data-do action "${act}" (prefix "${prefix}") not in app.js`);
      }
    };

    checkDataDo(dialogHtml);

    // Click internal step button 4 (Golden Egg)
    const clickFns = listeners.get('click') || [];
    assert.ok(clickFns.length > 0, 'Internal click listener bound');
    clickFns.at(-1)({
      target: {
        closest(sel) {
          if (sel === '[data-journey-step]') return { getAttribute: () => '4' };
          return null;
        }
      }
    });
    assert.ok(focusLog.includes('[data-journey-step="4"]'), 'Step click refreshes and keeps focus');
    assert.ok(dialogHtml.includes('Golden Egg'), 'Selected step detail shown');
    checkDataDo(dialogHtml);

    // Click internal tab button -> badges
    (listeners.get('click') || []).at(-1)({
      target: {
        closest(sel) {
          if (sel === '[data-journey-tab]') return { getAttribute: () => 'badges' };
          return null;
        }
      }
    });
    assert.ok(dialogHtml.includes('id="jrn-panel-badges"'), 'Badges tab rendered');
    assert.ok(focusLog.includes('[data-journey-tab="badges"]'));
    checkDataDo(dialogHtml);

    // Click internal badge filter -> open
    (listeners.get('click') || []).at(-1)({
      target: {
        closest(sel) {
          if (sel === '[data-journey-filter]') return { getAttribute: () => 'open' };
          return null;
        }
      }
    });
    assert.ok(focusLog.includes('[data-journey-filter="open"]'));

    // Keyboard ArrowRight from badges tab -> beyond tab
    let prevented = false;
    (listeners.get('keydown') || []).at(-1)({
      key: 'ArrowRight',
      preventDefault() { prevented = true; },
      target: {
        closest(sel) {
          if (sel === '[data-journey-tab]') return { getAttribute: () => 'badges' };
          return null;
        }
      }
    });
    assert.equal(prevented, true, 'ArrowRight prevents default');
    assert.ok(dialogHtml.includes('id="jrn-panel-beyond"'), 'Beyond tab rendered via keyboard');
    assert.ok(focusLog.includes('[data-journey-tab="beyond"]'));
    checkDataDo(dialogHtml);

    assert.ok(announcements.length >= 4, 'Polite announcements emitted on open and tab changes');
  } finally {
    globalThis.document = prevDoc;
    C.ui = prevUi;
    C.a11y = prevA11y;
  }
}

// Run dialog + XSS + data-do checks on fresh career with XSS chars AND Golden Egg career
const xssState = C.create('XssSeed', '<script>alert(1)</script>');
xssState.birds[xssState.owners[0].roster[0]].name = '<img src=x onerror=1>';
const xssSnap = JSON.stringify(xssState);
runDialogTest(xssState);
assert.equal(JSON.stringify(xssState), xssSnap, 'open() & internal clicks must not mutate state');
runDialogTest(champ);

// 6. Badges are earned on your farm, and advice points at places that are open
{
  const s = C.create('Bought-1'), o = s.owners[0], star = s.birds[s.owners[5].roster.shift()];
  const badge = id => C.journey.analyze(s).badges.find(b => b.id === id).earned;
  assert.equal(C.journey.analyze(s).postWin.find(g => g.id === 'pw-wealth').done, false, 'a tie on opening day is not a lead');
  Object.assign(star, { best: 5, golds: 1, wins: 9, owner: 0, transfers: [{ from: 5, to: 0, price: 150, season: 1, day: 2 }] });
  o.roster.push(star.id);
  o.played = 1;
  assert.equal(badge('streak-gold'), false, 'nobody buys Five in a Row');
  assert.equal(badge('first-win'), false, 'nor a first win');
  s.milestones.band = { season: 1, day: 7, bird: star.id };
  assert.equal(badge('streak-gold'), true);
}
for (const mode of ['struggling', 'crown']) {
  const s = C.create('Start-' + mode);
  C.modes.applyStart(s, mode);
  assert.equal(C.journey.analyze(s).stages.find(x => x.id === 'market').detail, 'Racing in Market or higher.', mode);
}
{
  // The Desk, Nest and Olympics open later in a new farm's first week.
  const s = C.create('Shut-1');
  s.welcome = true;
  const was = C.ui;
  C.ui = { s, shut: act => (['desk', 'olympics', 'book'].includes(act) ? 'Not open yet.' : '') };
  for (const step of C.journey.analyze(s).nextSteps.slice(1)) assert.doesNotMatch(step.do, /^(desk|olympics|book)/, step.title);
  C.ui = was;
}

{
  // With all five events entered this season there is nothing to offer.
  const offers = keys => {
    const s = C.create('Entries-1');
    s.season = 2; s.welcome = true;
    s.board = { ...C.board(s), ...Object.fromEntries(keys.map(k => [k, { live: { heats: [] } }])) };
    const results = Object.fromEntries(keys.map(k => [k, C[k]]));
    for (const k of keys) C[k] = { ...C[k], result: () => ({ place: 4 }), records: () => ({ medals: [0, 0, 0] }) };
    const found = C.journey.analyze(s).nextSteps.some(x => /Olympic/.test(x.title));
    Object.assign(C, results);
    return found;
  };
  const five = ['worms', 'flight', 'obstacles', 'relayRace', 'tug'];
  assert.equal(offers(five.slice(1)), true, 'one event is still open');
  assert.equal(offers(five), false, 'the career page offers events you have already entered');
}
{
  // First in Crown and beaten in the final: being first is not what was missing.
  const s = C.create('Crown-final');
  const o = s.owners[0], other = s.divisions[0][0];
  s.divisions[o.div] = s.divisions[o.div].map(id => id === 0 ? other : id);
  s.divisions[0][0] = 0; s.owners[other].div = o.div; o.div = 0;
  Object.assign(s, { season: 4, day: 8, phase: 'results' });
  for (const id of s.divisions[0]) Object.assign(s.owners[id], { wins: id ? 1 : 7, played: 7 });
  Object.assign(s.birds[o.roster[0]], { breeder: 0, parents: [s.owners[1].roster[0], s.owners[1].roster[1]] });
  const { title, detail } = C.journey.analyze(s).summary;
  assert.match(detail, /^Placed #1 in /, title);
  assert.doesNotMatch(detail, /target #1/);
  assert.match(detail, /homebred to win on Day 8/);
}

console.log('PASS journey:', JSON.stringify({
  modesTested: 4,
  badges: 12,
  postWinGoals: 6,
  uniqueSvgArt: seenArt.size,
  oldSaveBadges: oldSum.earned,
  champBadges: champSum.earned,
  simSeason3Summary: simSum
}));
