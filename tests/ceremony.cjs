// Run: node tests/ceremony.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
for (const f of ['engine', 'birds', 'planner', 'market', 'storage', 'ceremony']) {
  require('../game/' + f + '.js');
}
const C = globalThis.CTL;

function simSeasons(seed, count) {
  const s = C.create(seed);
  const run = (type, values = {}) => C.transact(s, { type, ...values });
  for (let z = 0; z < count; z++) {
    const human = s.owners[0];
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
        run('list', { list: null });
        const pick = s.lots.find(l => l.seller !== 0 && l.reserve <= C.maxBid(s, human));
        run('settle', { bid: pick && d === 2 ? { bird: pick.bird, max: C.maxBid(s, human) } : null });
        run('leave');
      }
    }
    run('hatch', { plan: C.aiFair(s, human) });
    if (s.season < count) run('season');
  }
  return s;
}

function makeMockDom(prefs = {}) {
  const ops = [];
  const stingers = [];
  const ducks = [];
  let dialogTitle = '';
  let dialogBody = '';
  const mockCtx = {
    imageSmoothingEnabled: true, globalAlpha: 1, fillStyle: '', strokeStyle: '', font: '', textAlign: 'left',
    fillRect: (...a) => ops.push(['fillRect', ...a]),
    fillText: t => ops.push(['fillText', t]),
    drawImage: () => ops.push(['drawImage']),
    save: () => {}, restore: () => {}, beginPath: () => {}, moveTo: () => {}, lineTo: () => {}, closePath: () => {}, fill: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} })
  };
  const makeEl = () => ({
    width: 0, height: 0, style: {}, textContent: '', onclick: null,
    getContext: () => mockCtx
  });
  const canvas = makeEl();
  const skipBtn = makeEl();
  const callEl = makeEl();
  const outEl = makeEl();
  globalThis.document = {
    body: { classList: { contains: cls => cls === 'calm' && !!prefs.calm } },
    createElement: () => canvas,
    querySelector: sel => {
      if (sel.includes('canvas')) return canvas;
      if (sel.includes('cerSkip')) return skipBtn;
      if (sel.includes('cerGavelCall')) return callEl;
      if (sel.includes('cerGavelOutcome')) return outEl;
      return null;
    }
  };
  C.soundscape = { stinger: kind => stingers.push(kind) };
  C.score = { duck: ms => ducks.push(ms) };
  return {
    ops, stingers, ducks, skipBtn, callEl, outEl,
    getDialog: () => ({ title: dialogTitle, body: dialogBody }),
    installUi(s) {
      C.ui = {
        s,
        prefs: { calm: false, instant: false, ...prefs },
        dialog: (t, b) => { dialogTitle = t; dialogBody = b; }
      };
    },
    cleanup() {
      delete globalThis.document;
      delete C.soundscape;
      delete C.score;
      delete C.ui;
    }
  };
}

function testImmutability() {
  const s = C.create('CeremonySeed');
  const before = JSON.stringify(s);
  const bId = s.owners[0].roster[0];
  C.ceremony.hatch(bId, { state: s, silent: true });
  C.ceremony.podium(s, { season: 1, div: 6, to: 4, rank: 1, wins: 6, title: true }, { silent: true });
  C.ceremony.hammer([{ bird: bId, seller: 0, winner: 2, price: 120, bids: [] }], 0, { state: s, silent: true });
  for (let i = 0; i < 6; i++) C.ceremony.archetypeBadge(i);
  C.ceremony.banter(s.owners[1], { s });
  C.ceremony.dynastyHeadlines(s);
  assert.equal(JSON.stringify(s), before, 'CTL.ceremony must never mutate career state or consume RNG');
  assert.equal(JSON.stringify(C.create('Honeycomb')), JSON.stringify(C.create('Honeycomb')));
}

function testArchetypesAndBanter() {
  const svgs = new Set();
  for (let i = 0; i < 6; i++) {
    const svg = C.ceremony.archetypeBadge(i);
    assert.match(svg, /^<svg /);
    assert.match(svg, /crispEdges/);
    assert.match(svg, new RegExp(C.styles[i]));
    svgs.add(svg);
  }
  assert.equal(svgs.size, 6, 'All 6 rival style archetypes must have distinct SVG badges');
  // Out-of-range fallback
  assert.equal(C.ceremony.archetypeBadge(99), C.ceremony.archetypeBadge(0));

  // Banter XSS escaping + real memory quote + former bird
  const rival = {
    id: 5, name: 'Ada <Script>', farm: 'Oak & "Pine"', style: 2, favorite: 1,
    memories: [{ season: 2, day: 4, other: 0, message: 'Lost <b>big</b>' }]
  };
  const memHtml = C.ceremony.banter(rival, { meId: 0 });
  assert.match(memHtml, /Ada &lt;Script&gt;/);
  assert.doesNotMatch(memHtml, /<Script>/);
  assert.match(memHtml, /Oak &amp; &quot;Pine&quot;/);
  assert.match(memHtml, /Lost &lt;b&gt;big&lt;\/b&gt;/);
  assert.match(memHtml, /Season 2, day 4/);

  const reunionHtml = C.ceremony.banter(rival, { formerBird: 'Clover<1>' });
  assert.match(reunionHtml, /Clover&lt;1&gt;/);
  assert.match(reunionHtml, /Reunion/);

  // Favorite skill fallback with empty memories
  const fresh = { id: 6, name: 'Bea', farm: 'Mill', style: 0, favorite: 2, memories: [] };
  assert.match(C.ceremony.banter(fresh), /Flair/);
}

function testHatchAndPodium(s) {
  // Missing bird guard
  assert.equal(C.ceremony.hatch(999999, { state: s, silent: true }).reason, 'missing-bird');

  // Construct chick with all 4 ribbons
  const proto = s.birds[s.owners[0].roster[0]];
  s.birds[9101] = { ...proto, id: 9101, name: 'HallMom', status: 'retired', legacyChick: 9102, transfers: [{ from: 2, to: 0, price: 90, season: 1, day: 2, auction: true, won: 1, starChick: 9102 }] };
  s.birds[9102] = { ...proto, id: 9102, name: 'Dawn Cross', breed: 14, plume: 1, parents: [9101], age: 1, status: 'active' };
  s.discoveries = { 14: { season: s.season, bird: 9102 } };

  // Headless no-DOM return
  const noDom = C.ceremony.hatch(9102, { state: s, silent: true });
  assert.equal(noDom.ok, false);
  assert.equal(noDom.reason, 'no-dom');
  assert.equal(noDom.ribbons.length, 4);

  // Instant / calm hatch in mock DOM
  const calmDom = makeMockDom({ calm: true });
  calmDom.installUi(s);
  try {
    const res = C.ceremony.hatch(9102, { state: s });
    assert.equal(res.ok, true);
    assert.equal(res.instant, true);
    assert.equal(res.durationMs, 0);
    assert.ok(calmDom.stingers.includes('hatch-fanfare'));
    assert.ok(calmDom.ducks.includes(1200));
    assert.match(calmDom.getDialog().body, /First Discovery/);
    assert.match(calmDom.getDialog().body, /Legendary Cross/);
    assert.match(calmDom.getDialog().body, /Market Star/);
    assert.match(calmDom.getDialog().body, /Heritage/);
    assert.match(calmDom.getDialog().body, /Dawn Cross/);
    assert.match(calmDom.getDialog().body, /(She|He)’s best at (Dash|Forage|Flair)/);
    assert.doesNotMatch(calmDom.getDialog().body, /Hold to look inside|cerSkip/);
  } finally {
    calmDom.cleanup();
  }

  // Animated hatch triggers egg-crack + skip button
  const animDom = makeMockDom({ calm: false, instant: false });
  animDom.installUi(s);
  try {
    const res = C.ceremony.hatch(9102, { state: s });
    assert.equal(res.ok, true);
    assert.equal(res.instant, false);
    assert.equal(res.durationMs, 2000);
    assert.ok(animDom.stingers.includes('egg-crack'));
    // The dialog keeps the chick's name to itself until the shell breaks.
    assert.equal(animDom.getDialog().title, 'A new egg');
    assert.match(animDom.getDialog().body, /class="finMeet" hidden/);
    assert.match(animDom.getDialog().body, /Hold to look inside/);
    assert.match(animDom.getDialog().body, /cerSkip">Skip</);
    if (animDom.skipBtn.onclick) animDom.skipBtn.onclick();
    assert.ok(animDom.stingers.includes('hatch-fanfare'));
  } finally {
    animDom.cleanup();
  }

  // Podium: missing report guard, Golden Egg & Tier Promotion
  assert.equal(C.ceremony.podium(C.create('NoReport'), null, { silent: true }).reason, 'no-report');
  const podDom = makeMockDom({ instant: true });
  s.owners[0].golden = true;
  s.owners[0].goldenBird = s.owners[0].roster[0];
  podDom.installUi(s);
  try {
    const g = C.ceremony.podium(s, { season: 3, div: 0, to: 0, rank: 1, wins: 7, title: true });
    assert.equal(g.kind, 'golden');
    assert.equal(g.stinger, 'golden-egg');
    assert.ok(podDom.ducks.includes(1500));
    assert.ok(podDom.stingers.includes('golden-egg'));
    assert.equal(g.crown, true);
    assert.match(podDom.getDialog().body, /Golden Egg champions/);
    assert.match(podDom.getDialog().body, /7 wins, 0 losses/);

    s.owners[0].golden = false;
    const pr = C.ceremony.podium(s, { season: 2, div: 4, to: 2, rank: 2, wins: 5, title: false });
    assert.equal(pr.kind, 'promotion');
    assert.equal(pr.stinger, 'promotion-chime');
    assert.equal(pr.crown, true);

    // Any season gets an ending. A good one gets the crown, a poor one does not.
    const end = report => {
      const r = C.ceremony.podium(s, { season: 2, title: false, ...report });
      return [r.kind, r.crown, r.headline.replace('\u00a0', ' '), podDom.getDialog().body.replace(/\u00a0/g, ' ')];
    };
    const good = end({ div: 6, to: 6, rank: 3, wins: 5 });
    assert.deepEqual(good.slice(0, 3), ['season', true, '3rd in Backyard A']);
    assert.match(good[3], /5 wins, 2 losses/);
    assert.match(good[3], /you stay in Backyard A\./);
    const poor = end({ div: 4, to: 6, rank: 8, wins: 1 });
    assert.deepEqual(poor.slice(0, 3), ['season', false, '8th in Market A']);
    assert.match(poor[3], /1 win, 6 losses/);
    assert.match(poor[3], /you race in Backyard A\./);
    assert.deepEqual(end({ div: 4, to: 4, rank: 5, wins: 3, ribbon: true }).slice(0, 2), ['ribbon', false]);
    // Only the recap it came from can start the next season.
    assert.doesNotMatch(poor[3], /data-do="season"/);
  } finally {
    podDom.cleanup();
  }
}

function testHammer(s) {
  const bId = s.owners[0].roster[0];
  const uninvolved = [{ bird: bId, seller: 3, winner: 4, price: 80, bids: [{ owner: 4, max: 90 }] }];
  assert.equal(C.ceremony.hammer(uninvolved, 0, { state: s }), false);
  assert.equal(C.ceremony.hammer([], 0, { state: s }), false);

  const involved = [{ bird: bId, seller: 0, winner: 5, price: 145, bids: [{ owner: 5, max: 150 }] }];
  assert.equal(C.ceremony.hammer(involved, 0, { state: s, instant: true }), false);

  const noDom = C.ceremony.hammer(involved, 0, { state: s, instant: false });
  assert.equal(noDom.reason, 'no-dom');
  assert.equal(noDom.count, 1);

  const dom = makeMockDom({ calm: false, instant: false });
  dom.installUi(s);
  try {
    const res = C.ceremony.hammer(involved, 0, { state: s });
    assert.equal(res.ok, true);
    assert.equal(res.count, 1);
    assert.match(dom.getDialog().body, /Going once/);
    if (dom.skipBtn.onclick) dom.skipBtn.onclick();
    assert.equal(dom.callEl.textContent, 'SOLD!');
    assert.ok(dom.stingers.includes('gavel-sold'));
  } finally {
    dom.cleanup();
  }

  // Calm mode returns false even with involved lots
  const calmDom = makeMockDom({ calm: true });
  calmDom.installUi(s);
  try {
    assert.equal(C.ceremony.hammer(involved, 0, { state: s }), false);
  } finally {
    calmDom.cleanup();
  }
}

function testDynastyHeadlines(s) {
  // Inject all 4 storyline types cleanly in a cloned state
  const copy = JSON.parse(JSON.stringify(s));
  const rival = copy.owners.find(o => o.id > 0);
  rival.div = 0;
  rival.titles = 3;
  copy.matches.push({
    id: 'dyn-m1', season: copy.season - 1, day: 8, a: rival.id, b: 9,
    x: rival.roster[0], y: copy.owners[9].roster[0], rank: 1, winner: rival.id, div: 2
  });
  const legBird = copy.birds[rival.roster[0]];
  legBird.breed = 14;
  legBird.status = 'active';
  legBird.loan = false;
  legBird.run = 4;

  const list = C.ceremony.dynastyHeadlines(copy);
  assert.ok(list.length >= 4);
  const kinds = new Set(list.map(x => x.kind));
  assert.ok(kinds.has('legendary-hatch'));
  assert.ok(kinds.has('crown-promo'));
  assert.ok(kinds.has('hot-streak'));
  assert.ok(kinds.has('title-milestone'));
  for (const item of list) {
    assert.ok(item.id && item.title && item.text && item.owner > 0);
    assert.equal(item.season, copy.season);
  }
}

const css = fs.readFileSync('game/ceremony.css', 'utf8');
assert.match(css, /body\.calm/);
assert.match(css, /prefers-reduced-motion:reduce/);
assert.match(css, /44px/);

testImmutability();
testArchetypesAndBanter();
const sim = simSeasons('CeremonySim-3', 3);
testHatchAndPodium(sim);
testHammer(sim);
testDynastyHeadlines(sim);

console.log('PASS tests/ceremony.cjs:', {
  seasonsSimulated: 3,
  archetypes: 6,
  dynastyHeadlinesSample: C.ceremony.dynastyHeadlines(sim).length
});
