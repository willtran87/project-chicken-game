// Run: node tests/story.cjs
'use strict';
const assert = require('node:assert/strict');
for (const f of ['engine', 'birds', 'planner', 'market', 'storage', 'story']) {
  require('../game/' + f + '.js');
}
const C = globalThis.CTL;

function simSeasons(seed, count) {
  const s = C.create(seed);
  const snapshots = {};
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
        let list = null;
        const sellable = human.roster.map(k => s.birds[k]).find(x => !x.loan && x.age < 5 && x.bought !== s.season);
        if (sellable && human.roster.length >= 3 && d === 5 && C.spendable(human) >= 5) {
          list = { bird: sellable.id, reserve: C.reserves(sellable)[0] };
        }
        run('list', { list });
        const pick = s.lots.find(l => l.seller !== 0 && l.reserve <= C.maxBid(s, human));
        const bid = pick && d === 2 ? { bird: pick.bird, max: C.maxBid(s, human) } : null;
        run('settle', { bid });
        run('leave');
      }
      if (s.season === 1 && d === 1) snapshots.early = JSON.stringify(s);
      if (s.season === 2 && d === 8) snapshots.s2d8 = JSON.stringify(s);
    }
    const plan = C.aiFair(s, human);
    run('hatch', { plan });
    if (s.season === count) snapshots.recap = JSON.stringify(s);
    else run('season');
  }
  return { s, snapshots };
}

function testImmutabilityAndSeedPreservation() {
  const s = C.create('StorySeed');
  const before = JSON.stringify(s);
  const bId = s.owners[0].roster[0];
  const f = C.matchOf(s.fixtures);
  const a = s.birds[s.owners[f.a].roster[0]];
  const b = s.birds[s.owners[f.b].roster[0]];

  C.story.pedigree(bId, s);
  C.story.marquee(f, a, b, s);
  C.story.frontPage(s.news, s);
  C.story.almanac(s);
  C.story.exportCard(bId, s);

  assert.equal(JSON.stringify(s), before, 'CTL.story must never mutate game state or consume RNG');
  // Standard C.create() must remain deterministic
  assert.equal(JSON.stringify(C.create('Honeycomb')), JSON.stringify(C.create('Honeycomb')));
}

function testPedigree() {
  const s = C.create('PedigreeSeed');
  const founderId = s.owners[0].roster[0];
  const founderHtml = C.story.pedigree(founderId, s);
  assert.match(founderHtml, /data-do="bird:\d+"/);
  assert.match(founderHtml, /Founder/);
  assert.match(founderHtml, /No chicks yet/);

  // Missing bird
  assert.match(C.story.pedigree(99999, s), /Family tree unavailable/);

  // Build a 3-generation ancestor tree + direct offspring + all tags + compacted ancestor
  const base = s.birds[founderId];
  const mkBird = (id, name, sex, overrides = {}) => {
    const bird = {
      ...base, id, name, sex, base: [5, 5, 5], drill: [1, 0, 0],
      parents: [], transfers: [], rosettes: [], starts: 4, wins: 3, titles: 0,
      run: 0, best: 2, golds: 0, status: 'retired', owner: -1, breeder: 0, loan: false,
      ...overrides
    };
    s.birds[id] = bird;
    return bird;
  };
  mkBird(9001, 'Anc-G3-Compacted-Live', 'H', { breed: 1, plume: 0, mist: 2, stripe: 1 });
  mkBird(9002, 'Grandma Gem', 'H', { parents: [9001, 99988], breed: 4, plume: 1, breeder: 2, owner: 0, status: 'active', transfers: [{ from: 2, to: 0, price: 110, season: 1, day: 2, auction: true, won: 1 }] });
  mkBird(9003, 'Grandpa Gus', 'R', { parents: [], breeder: 3, owner: -1, legacyChick: 9004 });
  mkBird(9004, 'Mom Maple', 'H', { parents: [9002, 9003], breed: 5, plume: 2, breeder: 0, raised: true, titles: 1, finish: { place: 4, season: 2 }, transfers: [{ from: 0, to: 4, price: 140, season: 2, day: 5 }] });
  mkBird(9005, 'Dad Dusty', 'R', { parents: [], breeder: 4, owner: 4, status: 'active' });
  mkBird(9006, 'Star Subject', 'H', { parents: [9004, 9005], breed: 14, plume: 0, owner: 0, breeder: 0, status: 'active', titles: 1, finish: { place: 1, season: 3 } });
  mkBird(9007, 'Chick Pip', 'R', { parents: [9006, 9005], breed: 15, plume: 1, owner: 0, breeder: 0, status: 'active', age: 1 });
  s.owners[0].goldenBird = 9006;

  const html = C.story.pedigree(9006, s);
  assert.match(html, /Star Subject/);
  assert.match(html, /Mom Maple/);
  assert.match(html, /Grandma Gem/);
  assert.match(html, /Anc-G3-Compacted-Live/);
  assert.match(html, /B99988/);
  assert.match(html, /B99988 \(page lost\)/);
  assert.match(html, /Chick Pip/);
  assert.match(html, /Golden Egg/);
  assert.match(html, /Crown/);
  // Each relative's own page says the rest about it.
  const mom = C.story.pedigree(9004, s), gran = C.story.pedigree(9002, s);
  assert.match(mom, /Raised Here/);
  assert.match(mom, /Heritage/);
  assert.match(mom, /→/);
  assert.match(gran, /Market Star/);
  assert.match(C.story.pedigree(9001, s), /Lavender Barred/);
  // Mothers sit on the left with their own parents above them.
  const names = [...html.matchAll(/class="rsName[^"]*"[^>]*data-bird="(\d+)"/g)].map(m => +m[1]);
  assert.deepEqual(names, [9002, 9003, 9004, 9005, 9006, 9007]);

  // Cycle guard
  s.birds[9010] = mkBird(9010, 'LoopA', 'H', { parents: [9011] });
  s.birds[9011] = mkBird(9011, 'LoopB', 'R', { parents: [9010] });
  const loopHtml = C.story.pedigree(9010, s);
  assert.match(loopHtml, /Listed above/);
}

function testMarquee() {
  const s = C.create('MarqueeSeed');
  const f = C.matchOf(s.fixtures);
  const aId = s.owners[f.a].roster[0];
  const bId = s.owners[f.b].roster[0];
  const birdA = s.birds[aId];
  const birdB = s.birds[bId];
  const otherId = f.a === 0 ? f.b : f.a;

  // Ordinary match -> empty string
  assert.equal(C.story.marquee(f, birdA, birdB, s), '');

  // Grudge rival + real memory quote
  s.owners[otherId].rivalry[f.a === 0 ? 0 : f.b] = 72;
  s.owners[otherId].memories.unshift({ id: 'm1', season: 1, day: 3, other: f.a === 0 ? 0 : f.b, message: 'Lost a tight sprint', points: 25 });
  const grudgeHtml = C.story.marquee(f, birdA, birdB, s);
  assert.match(grudgeHtml, /Grudge · 72/);
  assert.match(grudgeHtml, /Lost a tight sprint/);

  // Former-owner reunion via transfer
  s.owners[otherId].rivalry[0] = 0;
  s.owners[otherId].memories = [];
  birdA.transfers = [{ from: otherId, to: f.a, price: 135, season: 1, day: 2 }];
  const reunionHtml = C.story.marquee(f, birdA, birdB, s);
  assert.match(reunionHtml, /Former-Owner Reunion/);
  assert.match(reunionHtml, /135 coins/);

  // Former-owner reunion via breeder
  birdA.transfers = [];
  birdA.breeder = otherId;
  const breederReunionHtml = C.story.marquee(f, birdA, birdB, s);
  assert.match(breederReunionHtml, /Former-Owner Reunion/);
  assert.match(breederReunionHtml, /bred at/);
  birdA.breeder = f.a;

  // Day-8 Tier Final
  const finalMatch = { ...f, rank: 1 };
  const finalHtml = C.story.marquee(finalMatch, birdA, birdB, s);
  assert.match(finalHtml, /Tier Final/);

  // Streak at risk + series quote
  birdB.run = 4;
  s.series[otherId] = { wins: 2, losses: 1, flags: 1, last: { season: 1, day: 4, score: 2, won: true, course: 0, star: 'Pippin' } };
  const streakHtml = C.story.marquee(f, birdA, birdB, s);
  assert.match(streakHtml, /4-Win Streak at Risk/);
  assert.match(streakHtml, /Series 2–1/);
  assert.match(streakHtml, /Pippin/);
}

function testFrontPage(simState) {
  const emptyHtml = C.story.frontPage([], C.create('EmptyNews'));
  assert.match(emptyHtml, /presses are warming up/);
  assert.match(emptyHtml, /No graduates on other farms yet/);

  // Add guaranteed active & retired alumni on other farms + XSS test name
  const s = JSON.parse(JSON.stringify(simState));
  const proto = s.birds[s.owners[0].roster[0]];
  s.birds[9501] = {
    ...proto, id: 9501, name: 'Alum<Racer>', status: 'active', owner: 5, breeder: 0, loan: false,
    wins: 6, starts: 8, titles: 1, transfers: [{ from: 0, to: 5, price: 120, season: 1, day: 5 }]
  };
  s.birds[9502] = {
    ...proto, id: 9502, name: 'AlumRetired', status: 'retired', owner: -1, breeder: 0, loan: false,
    wins: 9, starts: 12, titles: 0, transfers: [{ from: 0, to: 8, price: 95, season: 1, day: 2 }]
  };
  // Player-retired bird should NOT appear in Alumni Watch
  s.birds[9503] = {
    ...proto, id: 9503, name: 'HomeRetiredOnly', status: 'retired', owner: -1, breeder: 0, loan: false,
    transfers: []
  };

  const fpHtml = C.story.frontPage(s.news, s);
  assert.match(fpHtml, /Lead Story/);
  assert.match(fpHtml, /Alumni Watch/);
  assert.match(fpHtml, /Alum&lt;Racer&gt;/);
  assert.doesNotMatch(fpHtml, /Alum<Racer>/);
  assert.match(fpHtml, /AlumRetired/);
  assert.match(fpHtml, /Racing/);
  assert.match(fpHtml, /Retired/);
  assert.doesNotMatch(fpHtml, /HomeRetiredOnly/);
  assert.match(fpHtml, /data-do="owner:5"/);
  assert.match(fpHtml, /data-do="owner:8"/);
}

function testAlmanac(earlyState, s2d8State, recapState) {
  // Fresh empty state
  const fresh = C.create('FreshAlmanac');
  const freshHtml = C.story.almanac(fresh);
  assert.match(freshHtml, /Awaiting opening day results/);
  assert.match(freshHtml, /No upsets recorded yet/);
  assert.match(freshHtml, /First gavel falls on Day 2/);
  assert.match(freshHtml, /Fair Night/);

  // Early season (after Day 1)
  const earlyHtml = C.story.almanac(earlyState);
  assert.match(earlyHtml, /County MVP/);
  assert.match(earlyHtml, /Biggest Upset/);

  // Season 2 Day 8 before recap (stale s.seasonReport from Season 1 MUST be ignored)
  assert.equal(s2d8State.season, 2);
  assert.equal(s2d8State.seasonReport?.season, 1);
  const s2d8Html = C.story.almanac(s2d8State);
  assert.match(s2d8Html, /Season 2 Almanac/);
  assert.doesNotMatch(s2d8Html, /Season 1 Almanac/);
  assert.match(s2d8Html, /County MVP/);
  assert.match(s2d8Html, /Record Auction Sale/);

  // Full season recap
  const recapHtml = C.story.almanac(recapState);
  assert.match(recapHtml, /Season 4 Almanac/);
  assert.match(recapHtml, /County MVP/);
  assert.match(recapHtml, /Biggest Upset/);
  assert.match(recapHtml, /Record Auction Sale/);
  assert.match(recapHtml, /Top Breeder/);
  assert.match(recapHtml, /heats/);

  // Compacted bird safety
  const copy = JSON.parse(JSON.stringify(recapState));
  const anyMatch = copy.matches.find(m => m.season === 4);
  if (anyMatch) delete copy.birds[anyMatch.x];
  const compactedHtml = C.story.almanac(copy);
  assert.match(compactedHtml, /County MVP/);
}

function testExportCard(recapState) {
  assert.equal(C.story.exportCard(999999, recapState).reason, 'missing-bird');

  const bId = recapState.owners[0].roster[0];
  const res = C.story.exportCard(bId, recapState);
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'no-dom');
  assert.equal(res.width, 540);
  assert.equal(res.height, 760);
  assert.match(res.filename, /^chicken-card-B\d{3,}\.png$/);
  assert.equal(res.cardData.stats.length, 3);
  assert.ok(res.cardData.breed);
  assert.ok(res.cardData.quirk);
  assert.ok(res.cardData.build);
  assert.ok(Array.isArray(res.cardData.rosettes));
  assert.ok(Array.isArray(res.cardData.parents));
  assert.equal(res.cardData.farm, recapState.owners[0].farm);

  // Test mock DOM/Canvas/dialog path
  const ops = [];
  let dialogTitle = '';
  let dialogBody = '';
  const mockCtx = {
    imageSmoothingEnabled: true,
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left', textBaseline: 'top',
    fillRect: (...a) => ops.push(['fillRect', ...a]),
    strokeRect: (...a) => ops.push(['strokeRect', ...a]),
    fillText: (t) => ops.push(['fillText', t]),
    drawImage: () => ops.push(['drawImage']),
    measureText: (t) => ({ width: String(t).length * 8 }),
    createLinearGradient: () => ({ addColorStop: () => {} })
  };
  const mockCanvas = {
    width: 0, height: 0, className: '',
    getContext: () => mockCtx,
    setAttribute: () => {},
    toBlob: (cb) => cb(null),
    toDataURL: () => 'data:image/png;base64,FAKE'
  };
  globalThis.document = {
    createElement: (tag) => tag === 'canvas' ? mockCanvas : { click: () => {}, remove: () => {}, style: {} },
    querySelector: () => ({ appendChild: () => {}, onclick: null }),
    body: { appendChild: () => {} }
  };
  C.ui = {
    s: recapState,
    dialog: (t, body) => { dialogTitle = t; dialogBody = body; }
  };
  try {
    const domRes = C.story.exportCard(bId);
    assert.equal(domRes.ok, true);
    assert.equal(mockCanvas.width, 540);
    assert.equal(mockCanvas.height, 760);
    assert.match(dialogTitle, /Champion Card/);
    assert.match(dialogBody, /Download PNG/);
    assert.ok(ops.some(o => o[0] === 'fillText' && o[1] === recapState.birds[bId].name || String(o[1]).includes(recapState.birds[bId].name.slice(0, 4))));
  } finally {
    delete globalThis.document;
    delete C.ui;
  }
}

const { s: recapState, snapshots } = simSeasons('StoryCareer-4', 4);
const earlyState = JSON.parse(snapshots.early);
const s2d8State = JSON.parse(snapshots.s2d8);

testImmutabilityAndSeedPreservation();
testPedigree();
testMarquee();
testFrontPage(recapState);
testAlmanac(earlyState, s2d8State, recapState);
testExportCard(recapState);

console.log('PASS tests/story.cjs:', {
  seasonsSimulated: 4,
  matches: recapState.matches.length,
  marketLog: recapState.marketLog.length,
  news: recapState.news.length,
  birds: Object.keys(recapState.birds).length
});
