'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Load core engine modules in index.html order, plus storage, guide, and modes.
for (const f of ['engine', 'birds', 'market', 'planner', 'storage', 'guide', 'modes']) {
  require(path.join(__dirname, '..', 'game', f + '.js'));
}

const C = globalThis.CTL;

// Verify exact scarf hex palette matches game/pixels.js teams[] array verbatim.
function verifyScarfPaletteAgainstPixels() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'game', 'pixels.js'), 'utf8');
  const m = src.match(/const teams=\[([\s\S]*?)\]\.map\(colors\)/);
  assert.ok(m, 'Could not find teams[] in game/pixels.js');
  const rows = [...m[1].matchAll(/'([^']+)'/g)].map(r => r[1].trim().split(/\s+/));
  assert.equal(rows.length, 8, 'Expected 8 team scarf ramps in game/pixels.js');
  for (let i = 0; i < 8; i++) {
    const sc = C.modes.scarfColors[i];
    assert.equal(sc.index, i);
    assert.equal(sc.shade, '#' + rows[i][2], `Team ${i} shade mismatch`);
    assert.equal(sc.hex,   '#' + rows[i][4], `Team ${i} mid hex mismatch`);
    assert.equal(sc.light, '#' + rows[i][6], `Team ${i} light hex mismatch`);
  }
}

// Simulate N full seasons using legal C.transact commands and AI planner helpers.
function simulateSeasons(s, count) {
  const run = (type, params = {}) => C.transact(s, { type, ...params });
  const me = () => s.owners[0];
  for (let si = 0; si < count; si++) {
    for (let d = 1; d <= 8; d++) {
      assert.equal(s.day, d, `Expected day ${d} in season ${s.season}, mode ${s.mode || 'standard'}`);
      assert.equal(s.phase, 'yard');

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
    assert.equal(s.phase, 'fair');
    const fairPlan = C.aiFair(s, me());
    run('hatch', { plan: fairPlan });
    assert.equal(s.phase, 'recap');
    C.storage.validate(s);
    run('season');
    C.storage.validate(s);
  }
}

// 1. Standard career byte-for-byte equality with unmodified C.create('Honeycomb')
const baseline = C.create('Honeycomb');
const standard = C.create('Honeycomb');
C.modes.applyStart(standard, 'standard');
assert.equal(JSON.stringify(standard), JSON.stringify(baseline), 'standard mode must leave C.create() byte-for-byte identical');
assert.equal(standard.mode, undefined);

const untouched = C.create('Honeycomb');
C.modes.applyStart(untouched, undefined);
assert.equal(JSON.stringify(untouched), JSON.stringify(baseline), 'undefined mode must leave C.create() untouched');
C.modes.applyStart(untouched, 'unknown-mode');
assert.equal(JSON.stringify(untouched), JSON.stringify(baseline), 'unknown mode must leave C.create() untouched');

// Every start opens on a course that suits one of the two starters, whichever division it lands in.
let traded = 0;
for (let i = 0; i < 90; i++) {
  const plain = C.create('First day ' + i);
  const cards = (s, div) => s.schedule.map(day => {
    const races = day.filter(f => s.owners[f.a].div === div);
    assert.equal(races.length, 4);
    assert.equal(new Set(races.map(f => f.course)).size, 1, 'A division races one course a day.');
    return races[0].course;
  });
  for (const id of ['standard', 'struggling', 'ironman', 'crown']) {
    const s = C.create('First day ' + i, 'Test Farm', id);
    const race = C.matchOf(s.fixtures), heats = C.courses[race.course].heats, me = s.owners[0];
    assert.ok([0, 2].some(k => heats.filter(x => x === k).length > 1), id + ' opens in the ' + C.courses[race.course].name);
    assert.equal(race.course, cards(s, me.div)[0]);
    assert.ok(s.news.find(n => n.id === '1/1/opener').text.includes('in the ' + C.courses[race.course].name), 'The paper names the right course.');
    for (let div = 0; div < 8; div++) {
      const was = cards(plain, div), now = cards(s, div);
      if (div !== me.div) { assert.deepEqual(now, was, 'Other divisions keep their courses.'); continue; }
      const moved = was.filter((c, d) => c !== now[d]).length;
      assert.deepEqual(now.slice().sort(), was.slice().sort(), 'The same seven races, in another order.');
      assert.ok(moved === 0 || moved === 2);
      traded += moved / 2;
    }
  }
}
assert.ok(traded > 20, 'Some farms needed the trade: ' + traded);
console.log('PASS every start opens on a course that suits a starter, ' + traded + ' of 180 after a trade');

// 2. Validate all 4 career starts and simulate 2 full seasons each.
assert.equal(C.modes.starts.length, 4);
const startIds = C.modes.starts.map(x => x.id);
assert.deepEqual(startIds, ['standard', 'struggling', 'ironman', 'crown']);

for (const id of startIds) {
  const s = C.create('Honeycomb');
  C.modes.applyStart(s, id);
  C.storage.validate(s);

  const me = s.owners[0];
  if (id === 'standard') {
    assert.equal(C.tier(me.div), 'Backyard');
    assert.equal(me.coins, 320);
    assert.equal(C.modes.modeBadge(s), '');
    assert.equal(C.modes.allowsHatchery(s), true);
  } else if (id === 'struggling') {
    assert.equal(s.mode, 'struggling');
    assert.ok(me.div === 4 || me.div === 5, 'struggling must start in Market div 4 or 5');
    assert.equal(me.coins, 215);
    assert.equal(s.openCoins, 215);
    assert.equal(me.roster.length, 3);
    const birds = me.roster.map(bid => s.birds[bid]);
    assert.equal(birds.filter(b => b.loan).length, 1, 'struggling must have 1 loan bird');
    assert.equal(birds.filter(b => !b.loan && b.age === 3).length, 2, 'struggling must have 2 age-3 birds');
    assert.ok(C.modes.modeBadge(s).includes('Rebuild'));
    assert.equal(C.modes.allowsHatchery(s), true);
  } else if (id === 'ironman') {
    assert.equal(s.mode, 'ironman');
    assert.equal(C.tier(me.div), 'Backyard');
    assert.equal(me.coins, 320);
    assert.equal(C.modes.allowsHatchery(s), false);
    assert.ok(C.modes.modeBadge(s).includes('Ironman'));
  } else if (id === 'crown') {
    assert.equal(s.mode, 'crown');
    assert.ok(me.div === 0 || me.div === 1, 'crown must start in Crown div 0 or 1');
    assert.equal(me.coins, 340);
    assert.equal(s.openCoins, 340);
    assert.equal(me.roster.length, 2);
    const birds = me.roster.map(bid => s.birds[bid]);
    for (const b of birds) {
      assert.equal(b.base.reduce((a, x) => a + x, 0), 15);
      assert.ok(b.base.every(x => x >= 2 && x <= 8));
      assert.ok(b.age === 1 || b.age === 2);
    }
    assert.ok(C.modes.modeBadge(s).includes('Crown'));
    assert.equal(C.modes.allowsHatchery(s), true);
  }

  // Verify 64 owners & 8x8 division sync
  assert.equal(s.owners.length, 64);
  assert.equal(s.divisions.length, 8);
  for (let d = 0; d < 8; d++) {
    assert.equal(s.divisions[d].length, 8);
    for (const oid of s.divisions[d]) {
      assert.equal(s.owners[oid].div, d);
    }
  }
  // Opening news preview matches owner 0's actual Day 1 opponent
  const f0 = C.matchOf(s.fixtures, 0);
  const oppId = C.opponent(f0, 0);
  const opener = s.news.find(n => n.id === '1/1/opener');
  assert.ok(opener, 'Day 1 opener news must exist');
  assert.equal(opener.owner, oppId, `opener.owner must match Day 1 opponent in ${id}`);
  assert.ok(opener.text.includes(s.owners[oppId].farm));

  simulateSeasons(s, 2);
  assert.equal(s.season, 3, `${id} should reach Season 3`);
  C.storage.validate(s);
}

// 3. CTL.guide banner, milestones, tracking, and immutability of U.s
let saveCount = 0;
C.ui = {
  prefs: {},
  savePrefs() { saveCount++; }
};

const gs = C.create('GuideSeed');
const gsSnapshot = JSON.stringify(gs);

// Track breed controls
assert.equal(C.guide.tracked(), null);
assert.equal(C.guide.setTracked(4), 4);
assert.equal(C.guide.tracked(), 4);
assert.ok(saveCount >= 1);
assert.ok(C.guide.trackControl(4).includes('data-do="trackBreed:4"'));
assert.ok(C.guide.trackControl(4).includes('aria-pressed="true"'));
assert.ok(C.guide.trackControl(1).includes('aria-pressed="false"'));
assert.equal(C.guide.trackControl(0), '');
assert.equal(C.guide.trackControl(16), '');
assert.equal(C.guide.setTracked(99), null);
assert.equal(C.guide.tracked(), null);

// Season 1 Day 1..8 banners across phases
for (const [day, phase, mustMatch] of [
  [1, 'yard', /Day 1/],
  [1, 'lineup', /whistle/i],
  [1, 'results', /heat breakdown/i],
  [2, 'yard', /Hold\/Counter|Hold & Counter|auction/i],
  [2, 'lineup', /Counter/i],
  [2, 'sell', /egg mates/i],
  [3, 'yard', /All-Rounder|Desk/i],
  [5, 'sell', /Market/i],
  [7, 'yard', /Fair Eve/i],
  [8, 'yard', /Fair Night/i],
  [8, 'fair', /egg/i],
  [8, 'recap', /Season 2/i]
]) {
  gs.season = 1; gs.day = day; gs.phase = phase;
  const html = C.guide.banner(gs);
  assert.ok(html.includes('ctl-guide-card'), `Expected guide card for S1 D${day} ${phase}`);
  assert.ok(html.includes('data-do="guideDismiss"'), 'Must include dismiss button');
  assert.match(html, mustMatch, `Unexpected copy for S1 D${day} ${phase}: ${html}`);
}

// Season > 1 suppresses banner
gs.season = 2; gs.day = 1; gs.phase = 'yard';
assert.equal(C.guide.banner(gs), '');

// Guide dismissal via U.prefs.guideOff
gs.season = 1;
C.guide.dismissGuide();
assert.equal(C.ui.prefs.guideOff, true);
assert.equal(C.guide.banner(gs), '');

// Milestones: Season 3 unlock & array/map dismissal
gs.season = 3; gs.day = 1; gs.phase = 'yard';
const s3Banner = C.guide.milestoneBanner(gs);
assert.ok(s3Banner.includes('Season 3'));
assert.ok(s3Banner.includes('Relay Shield'));
assert.ok(s3Banner.includes('Sports clinic'));
assert.ok(s3Banner.includes('Heritage egg'));
C.guide.dismissMilestone('season3-desk');
assert.equal(C.guide.milestoneBanner(gs), '');

// Map-style milestoneOff support + advanced breed recipe unlock (breed >= 4)
const ms = C.create('MilestoneBreed');
C.ui.prefs = { milestoneOff: {} };
assert.equal(C.guide.milestoneBanner(ms), '');
const [hId, rId] = ms.owners[0].roster;
ms.birds[hId].drill = [1, 0, 0];
ms.birds[rId].drill = [0, 0, 1]; // Ghost (breed 6) unlocked!
const advBanner = C.guide.milestoneBanner(ms);
assert.ok(advBanner.includes('Ghost'), 'Expected Ghost unlock callout');
assert.ok(advBanner.includes('data-do="milestoneDismiss:breed-6"'));
C.guide.dismissMilestone('breed-6');
assert.equal(C.ui.prefs.milestoneOff['breed-6'], true);
assert.equal(C.guide.milestoneBanner(ms), '');

// A type you have hatched is no news, and neither is one nobody here can lay.
C.ui.prefs = {};
ms.discoveries = { 6: { season: 1, bird: hId } };
assert.equal(C.guide.milestoneBanner(ms), '');
ms.discoveries = { 4: { season: 1, bird: hId } };
assert.ok(C.guide.milestoneBanner(ms).includes('Ghost'));

// Confirm guide never mutated gs unexpectedly (restore test mutations before comparing with a fresh read-only run)
const roState = C.create('GuideSeed');
const roBefore = JSON.stringify(roState);
C.ui.prefs = {};
C.guide.banner(roState);
C.guide.milestoneBanner(roState);
for (let b = 1; b <= 15; b++) C.guide.neededSkills(roState, b);
assert.equal(JSON.stringify(roState), roBefore, 'CTL.guide must never mutate game state');
assert.equal(typeof gsSnapshot, 'string');

// 4. neededSkills for ALL 15 breeds on fresh flock
const fresh = C.create('SkillsTest');
const expectedFresh = {
  1: [0],
  2: [1],
  3: [2],
  4: [0, 1, 2],
  5: [],
  6: [0, 2],
  7: [0, 1, 2],
  8: [1, 2],
  9: [2],
  10: [0],
  11: [1],
  12: [],
  13: [],
  14: [0, 1, 2],
  15: []
};
for (let b = 1; b <= 15; b++) {
  assert.deepEqual(C.guide.neededSkills(fresh, b), expectedFresh[b], `Fresh neededSkills mismatch for breed ${b}`);
}

// Progress after training Dash on hen
const [fHen, fRoo] = fresh.owners[0].roster;
fresh.birds[fHen].drill = [1, 0, 0];
assert.deepEqual(C.guide.neededSkills(fresh, 1), []);      // Dragon ready
assert.deepEqual(C.guide.neededSkills(fresh, 4), [1, 2]);  // Storm needs 2nd distinct skill
assert.deepEqual(C.guide.neededSkills(fresh, 6), [2]);     // Ghost needs Flair
assert.deepEqual(C.guide.neededSkills(fresh, 7), [0]);     // Clockwork closest via 2nd Dash
assert.deepEqual(C.guide.neededSkills(fresh, 10), []);     // Vampire drill met
assert.deepEqual(C.guide.neededSkills(fresh, 14), [1, 2]); // Celestial Dragon needs Forage+Flair

// Training Flair on rooster unlocks Ghost & satisfies Tide's Flair leg
fresh.birds[fRoo].drill = [0, 0, 1];
assert.deepEqual(C.guide.neededSkills(fresh, 6), []);
assert.deepEqual(C.guide.neededSkills(fresh, 8), [1]);
// With a special parent (Dragon) + 2 distinct skills, Storm is unlocked too
fresh.birds[fHen].breed = 1;
assert.deepEqual(C.guide.neededSkills(fresh, 4), []);

// Crystal (Frost + Flair): if Frost hen + non-Flair roo, still needs [2]
const cry = C.create('CrystalTest');
const [cHen, cRoo] = cry.owners[0].roster;
cry.birds[cHen].breed = 3;
cry.birds[cHen].drill = [0, 0, 0];
cry.birds[cRoo].drill = [0, 0, 0];
assert.deepEqual(C.guide.neededSkills(cry, 9), [2]);
cry.birds[cRoo].drill = [0, 0, 1];
assert.deepEqual(C.guide.neededSkills(cry, 9), []);

// 5. scarfPicker HTML + exact pixels.js color match
verifyScarfPaletteAgainstPixels();
for (let i = 0; i < 8; i++) {
  const html = C.modes.scarfPicker({ id: i });
  const radios = [...html.matchAll(/<input type="radio" name="scarf" value="(\d+)"/g)];
  assert.equal(radios.length, 8, 'scarfPicker must render 8 radio inputs');
  assert.deepEqual(radios.map(r => Number(r[1])), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.match(html, new RegExp(`value="${i}" checked`), `Owner ${i} should pre-select scarf ${i}`);
}
const customScarf = C.modes.scarfPicker({ id: 0, scarf: 5 });
assert.match(customScarf, /value="5" checked/, 'Explicit owner.scarf should override owner.id & 7');

// 6. cupTheme pure determinism
const tDry = C.modes.cupTheme([0, 3, 0]);
assert.equal(tDry.label, 'Dry Sprint');
assert.ok(tDry.tip.length > 10);
assert.deepEqual(C.modes.cupTheme([0, 3, 0]), tDry, 'cupTheme must be deterministic');

const tMud = C.modes.cupTheme([1, 2, 5]);
assert.equal(tMud.label, 'Mud Classic');

const tFlair = C.modes.cupTheme([2, 5, 2]);
assert.equal(tFlair.label, 'Flair Showcase');

const tMix = C.modes.cupTheme([0, 1, 6]);
assert.equal(tMix.label, 'County Gauntlet');

const tMedley = C.modes.cupTheme([6, 6, 0]);
assert.equal(tMedley.label, 'County Gauntlet');

const tForage = C.modes.cupTheme([4, 4, 0]);
assert.equal(tForage.label, 'Forage Circuit');

const tEmpty = C.modes.cupTheme([]);
assert.equal(tEmpty.label, 'County Gauntlet');

// Storm and Clockwork offer a choice of drills, so the pinned recipe must not ask for all three.
for (const [id, first, half] of [[4, 'Drill any two skills', 'Drill Forage or Flair'], [7, 'Drill one skill twice', 'Drill Dash again']]) {
  assert.equal(C.guide.drillText(id, [0, 1, 2]), first);
  assert.equal(C.guide.drillText(id, id === 4 ? [1, 2] : [0]), half);
}
assert.equal(C.guide.drillText(14, [0, 1, 2]), 'Drill Dash + Forage + Flair');
{
  const pair = (a, b) => { const s = C.create('Pinned'), ids = s.owners[0].roster; Object.assign(s.birds[ids[0]], { sex: 'H', drill: a }); Object.assign(s.birds[ids[1]], { sex: 'R', drill: b }); return C.eggTypes(s.birds[ids[0]], s.birds[ids[1]]).includes(7); };
  assert.equal(pair([1, 1, 0], [0, 0, 1]), false, 'One drill in each skill is not a Clockwork egg.');
  assert.equal(pair([1, 0, 0], [1, 0, 0]), true, 'The same skill twice is.');
}

console.log('PASS modes-guide:', {
  starts: startIds,
  simulatedSeasonsEach: 2,
  guideDaysChecked: '1-8',
  breedsChecked: 15,
  scarfColorsMatchedPixels: 8,
  cupThemesChecked: 7
});
