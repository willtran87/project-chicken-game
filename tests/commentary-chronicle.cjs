// Run: node tests/commentary-chronicle.cjs
'use strict';
const assert = require('node:assert/strict');
for (const f of ['engine', 'birds', 'planner', 'market', 'storage', 'planner-ui', 'commentary', 'chronicle']) {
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

function testCommentaryQuirksBuildsMoods() {
  const quirkNames = ['Mudlark', 'Roadrunner', 'Rooter', 'Crumb Counter', 'Splash Queen', 'Sunbather'];
  for (let q = 0; q < 6; q++) {
    const skill = Math.floor(q / 2);
    const favGround = q % 2 === 0 ? 'Mud' : 'Dry';
    const matchLine = C.commentary.beat({
      heat: 0, skill, ground: favGround, beatLabel: 'Bridge dash',
      a: { name: 'Alpha', quirk: q, build: 0, habits: '', pep: 4, breed: 0 },
      b: { name: 'Beta', quirk: (q + 2) % 6, build: 0, habits: '', pep: 4, breed: 0 },
      winnerLane: 0, callA: -1, callB: -1, roll: 20, seed: 'Q' + q
    });
    assert.ok(matchLine.includes(quirkNames[q]), `Expected quirk ${quirkNames[q]} in: ${matchLine}`);

    // Must NOT mention quirk on Neutral ground or non-matching skill
    const neutralLine = C.commentary.beat({
      heat: 0, skill, ground: 'Neutral', beatLabel: 'Grandstand',
      a: { name: 'Alpha', quirk: q, build: 0, habits: '', pep: 4, breed: 0 },
      b: { name: 'Beta', quirk: (q + 2) % 6, build: 0, habits: '', pep: 4, breed: 0 },
      winnerLane: 0, callA: -1, callB: -1, roll: 20, seed: 'Q' + q
    });
    assert.ok(!neutralLine.includes(quirkNames[q]), `Should NOT fabricate quirk ${quirkNames[q]} on Neutral: ${neutralLine}`);

    const wrongSkillLine = C.commentary.beat({
      heat: 0, skill: (skill + 1) % 3, ground: favGround, beatLabel: 'Other lane',
      a: { name: 'Alpha', quirk: q, build: 0, habits: '', pep: 4, breed: 0 },
      b: { name: 'Beta', quirk: (q + 2) % 6, build: 0, habits: '', pep: 4, breed: 0 },
      winnerLane: 0, callA: -1, callB: -1, roll: 20, seed: 'Q' + q
    });
    assert.ok(!wrongSkillLine.includes(quirkNames[q]), `Should NOT mention ${quirkNames[q]} on wrong skill`);
  }

  // All 3 builds
  const sprinter = C.commentary.beat({
    heat: 0, skill: 0, ground: 'Neutral', beatLabel: 'Cart dodge',
    a: { name: 'Dasher', quirk: 2, build: 1, pep: 4, breed: 0 },
    b: { name: 'Other', quirk: 4, build: 0, pep: 4, breed: 0 },
    winnerLane: 0, callA: -1, callB: -1, roll: 12, seed: 'B1'
  });
  assert.match(sprinter, /Sprinter/);

  const forager = C.commentary.beat({
    heat: 1, skill: 1, ground: 'Neutral', beatLabel: 'Seed hunt',
    a: { name: 'Digger', quirk: 0, build: 2, pep: 4, breed: 0 },
    b: { name: 'Other', quirk: 4, build: 0, pep: 4, breed: 0 },
    winnerLane: 0, callA: -1, callB: -1, roll: 12, seed: 'B2'
  });
  assert.match(forager, /Forager/);

  const showbird = C.commentary.beat({
    heat: 2, skill: 2, ground: 'Neutral', beatLabel: 'Bow',
    a: { name: 'Poser', quirk: 0, build: 3, pep: 4, breed: 0 },
    b: { name: 'Other', quirk: 2, build: 0, pep: 4, breed: 0 },
    winnerLane: 0, callA: -1, callB: -1, roll: 12, seed: 'B3'
  });
  assert.match(showbird, /Showbird/);

  // All 3 moods
  const bold = C.commentary.beat({
    heat: 0, skill: 0, ground: 'Neutral', beatLabel: 'Gate',
    a: { name: 'Bolder', quirk: 2, habits: 'WW', pep: 4, breed: 0 },
    b: { name: 'Foe', quirk: 4, habits: '', pep: 4, breed: 0 },
    winnerLane: 0, callA: 0, callB: -1, signalA: 0, roll: 5, seed: 'M1'
  });
  assert.match(bold, /Bold/);

  const patient = C.commentary.beat({
    heat: 0, skill: 0, ground: 'Neutral', beatLabel: 'Gate',
    a: { name: 'CalmOne', quirk: 2, habits: 'CC', pep: 4, breed: 0 },
    b: { name: 'Foe', quirk: 4, habits: '', pep: 4, breed: 0 },
    winnerLane: 0, callA: -1, callB: -1, roll: 5, seed: 'M2'
  });
  assert.match(patient, /Patient/);

  const curious = C.commentary.beat({
    heat: 1, skill: 1, ground: 'Neutral', beatLabel: 'Feeder',
    a: { name: 'Pecker', quirk: 0, habits: 'DD', pep: 4, breed: 0 },
    b: { name: 'Foe', quirk: 4, habits: '', pep: 4, breed: 0 },
    winnerLane: 0, callA: -1, callB: -1, roll: 5, seed: 'M3'
  });
  assert.match(curious, /Curious/);
}

function testSignaturesCollisionsAndSignals() {
  // All 15 breed signatures
  for (let b = 1; b <= 15; b++) {
    const line = C.commentary.beat({
      heat: 0, skill: 0, ground: 'Dry', beatLabel: 'Track',
      a: { name: 'Hero', breed: b, pep: 4 },
      b: { name: 'Foe', breed: 0, pep: 4 },
      winnerLane: 0, sigA: true, sigB: false, callA: -1, callB: -1, roll: 10, seed: 'S' + b
    });
    assert.ok(line.includes(C.signatures[b]), `Missing signature ${C.signatures[b]} in: ${line}`);
  }

  // Dual signature collision
  const clash = C.commentary.beat({
    heat: 1, skill: 1, ground: 'Mud', beatLabel: 'Plank',
    a: { name: 'Clock<1>', breed: 7, pep: 4 },
    b: { name: 'Prism', breed: 9, pep: 4 },
    winnerLane: 1, sigA: true, sigB: true, callA: 1, callB: 1, signalA: 0, rivalSignal: 4, roll: 44, seed: 'D1'
  });
  assert.match(clash, /Overdrive collides with Refraction/);
  assert.match(clash, /Prism claims the heat/);

  // Matched Counter (player & rival)
  const playerCounter = C.commentary.beat({
    heat: 2, skill: 2, ground: 'Dry', beatLabel: 'Finale',
    a: { name: 'Ace', breed: 0, pep: 4 },
    b: { name: 'Rival', breed: 0, pep: 4 },
    winnerLane: 0, callA: 2, callB: 2, signalA: 4, rivalSignal: 1, roll: 30, seed: 'C1'
  });
  assert.match(playerCounter, /Counter \+9/);
  assert.match(playerCounter, /Sprint/);

  const rivalCounter = C.commentary.beat({
    heat: 1, skill: 1, ground: 'Dry', beatLabel: 'Feeder',
    a: { name: 'Ace', breed: 0, pep: 4 },
    b: { name: 'Rival', breed: 0, pep: 4 },
    winnerLane: 1, callA: 1, callB: 1, signalA: 3, rivalSignal: 4, roll: 60, seed: 'C2'
  });
  assert.match(rivalCounter, /Counter \+9/);
  assert.match(rivalCounter, /Focus/);

  // Determinism check
  const ctx = {
    heat: 0, skill: 0, ground: 'Mud', beatLabel: 'Turn 1',
    a: { name: 'A', quirk: 0, build: 1, pep: 4, breed: 11 },
    b: { name: 'B', quirk: 1, breed: 0, pep: 4 },
    winnerLane: 0, sigA: true, callA: -1, callB: -1, roll: 22, seed: 'DET'
  };
  assert.equal(C.commentary.beat(ctx), C.commentary.beat(ctx));

  // XSS escaping in commentary
  const xss = C.commentary.beat({
    heat: 0, skill: 0, ground: 'Dry', beatLabel: '<b>Beat</b>',
    a: { name: '<script>x</script>', breed: 0, pep: 4 },
    b: { name: 'B&C', breed: 0, pep: 4 },
    winnerLane: 0, callA: -1, callB: -1, roll: 1, seed: 'X'
  });
  assert.doesNotMatch(xss, /<script>/);
  assert.match(xss, /&lt;script&gt;x&lt;\/script&gt;/);
  assert.match(xss, /B&amp;C/);
}

function testOutbidBanter() {
  for (let st = 0; st < 6; st++) {
    const line = C.commentary.outbidBanter(
      { bird: 12, name: 'Clover<1>', price: 145 },
      { name: 'Ada&Co', farm: 'Oak "Hollow"', style: st },
      130
    );
    assert.match(line, /145/);
    assert.match(line, /15 over your 130 cap/);
    assert.match(line, /Ada&amp;Co/);
    assert.match(line, /Oak &quot;Hollow&quot;/);
    assert.match(line, /Clover&lt;1&gt;/);
    assert.doesNotMatch(line, /<1>/);
  }
}

function testChronicle(simState) {
  const s = JSON.parse(JSON.stringify(simState));
  // Inject XSS probes + Golden Egg champion with 3-gen lineage + compacted ancestor
  s.owners[0].farm = 'Pennyroyal <script>alert(1)</script>';
  s.seed = 'Seed"<b>';
  const proto = s.birds[s.owners[0].roster[0]];
  s.birds[9801] = { ...proto, id: 9801, name: 'G3 Anc', parents: [], status: 'retired', owner: -1, breeder: 0 };
  s.birds[9802] = { ...proto, id: 9802, name: 'G2 Dam', parents: [9801, 99977], status: 'retired', owner: -1, breeder: 0 };
  s.birds[9803] = { ...proto, id: 9803, name: 'G1 Sire', parents: [9802], status: 'retired', owner: -1, breeder: 0 };
  s.birds[9804] = { ...proto, id: 9804, name: 'Golden<Bird>', breed: 14, mist: 2, stripe: 1, parents: [9803], status: 'retired', owner: -1, breeder: 0, playerOwned: true, titles: 1, rosettes: [{ season: 3, day: 6, owner: 0 }] };
  s.owners[0].golden = true;
  s.owners[0].goldenBird = 9804;
  s.goldenMatch = { id: '3-8-0', season: 3, day: 8, a: 0, b: 2, x: 9804, y: s.owners[2].roster[0], winner: 0, rank: 1 };
  s.honors.unshift({ bird: 9804, season: 3, farm: 2 });

  const before = JSON.stringify(s);
  const html = C.chronicle.buildHtml(s);
  assert.equal(JSON.stringify(s), before, 'chronicle.buildHtml must not mutate state');

  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /Chicken League — .*Dynasty Chronicle/);
  assert.match(html, /@media print/);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.doesNotMatch(html, /\bundefined\b/);
  assert.doesNotMatch(html, /https?:\/\//i);
  assert.match(html, /Season 3/);
  assert.match(html, /Golden&lt;Bird&gt;/);
  assert.match(html, /G3 Anc/);
  assert.match(html, /B99977.*archived/);
  assert.match(html, /Hall of Records/);
  assert.match(html, /Season-by-Season Timeline/);
  assert.match(html, /Hall of Fame Retirees/);
  assert.match(html, /Raised Here Alumni/);
  assert.match(html, /Notable Rivals &amp; Series/);

  // Going down a division is part of the story, whatever else happened that day.
  const down = structuredClone(s);
  Object.assign(down.archive[0], { title: false, ribbon: true, div: 2, to: 4 });
  assert.match(C.chronicle.buildHtml(down), /Relegated → /);
  Object.assign(down.archive[0], { to: 2 });
  assert.match(C.chronicle.buildHtml(down), /Fair Ribbon/);

  const dl = C.chronicle.download(s);
  assert.equal(dl.ok, false);
  assert.equal(dl.reason, 'no-dom');
  assert.match(dl.filename, /^chicken-league-chronicle-[a-z0-9-]+\.html$/);
  assert.equal(dl.html, html);
}

testCommentaryQuirksBuildsMoods();
testSignaturesCollisionsAndSignals();
testOutbidBanter();
const sim = simSeasons('ChronicleSim-3', 3);
testChronicle(sim);

console.log('PASS tests/commentary-chronicle.cjs:', {
  quirks: 6,
  builds: 3,
  moods: 3,
  signatures: 15,
  styles: 6,
  chronicleSeasons: 3
});
