'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

for (const f of ['engine', 'birds', 'market', 'planner', 'storage']) {
  require(path.join(__dirname, '..', 'game', f + '.js'));
}

const C = globalThis.CTL;

// Helper to build a minimal bird clone for deterministic tactic unit checks
function bird(overrides = {}) {
  return {
    id: 10, name: 'Test', owner: 1, breeder: -1, parents: [],
    age: 2, sex: 'H', base: [5, 5, 5], drill: [0, 0, 0],
    quirk: 0, pep: 4, run: 0, best: 0, wins: 0, starts: 0, titles: 0,
    color: 0, mist: 0, stripe: 0, comb: 0, tail: 0, loan: false, bought: 0,
    status: 'active', transfers: [], breed: 0, build: 0,
    ...overrides
  };
}

// 1. Backyard (6-7) & Market (4-5) MUST ALWAYS return 0 across all styles, breeds, days, and heats
const s = C.create('TacticsSeed');
for (const div of [4, 5, 6, 7]) {
  for (const style of [0, 1, 2, 3, 4, 5]) {
    for (const day of [1, 4, 8]) {
      for (const br of [0, 1, 4, 14]) {
        const st = { ...s, day };
        const owner = { id: 2, div, style };
        const a = bird({ breed: br, pep: 4, run: 3 });
        const b = bird({ id: 11, owner: 0, pep: 4, run: 1 });
        for (const h of [-1, 0, 1, 2]) {
          assert.equal(C.aiSignal(st, owner, a, b, 0, h, 1), 0, `div ${div} style ${style} must return 0`);
        }
      }
    }
  }
}

// 2. Guard checks: negative heat, missing birds, invalid course
assert.equal(C.aiSignal(s, { id: 1, div: 0, style: 0 }, bird(), bird({ id: 2 }), 0, -1, null), 0);
assert.equal(C.aiSignal(s, { id: 1, div: 0, style: 0 }, null, bird({ id: 2 }), 0, 0, null), 0);
assert.equal(C.aiSignal(s, { id: 1, div: 0, style: 0 }, bird(), null, 0, 0, null), 0);
assert.equal(C.aiSignal(s, { id: 1, div: 0, style: 0 }, bird(), bird({ id: 2 }), 99, 0, null), 0);

// 3. Crown special-breed owner triggers Signature (5) when inactive on high-leverage heat
// Dragon (breed 1) is active on Dash+Dry; on Mud (course 1, Worm Derby: [1,0,1]), Dragon signature is INACTIVE.
const crownOwner = { id: 5, div: 0, style: 2 };
const dragonBird = bird({ breed: 1, pep: 4, base: [5, 5, 5], run: 0 });
const foe = bird({ id: 20, owner: 0, pep: 4, base: [5, 5, 5] });
const sig5 = C.aiSignal({ ...s, day: 8 }, crownOwner, dragonBird, foe, 1, 0, null);
assert.equal(sig5, 5, 'Crown Dragon on Mud Fair Day should fire Signature (5)');
assert.equal(C.canSignal(dragonBird, 0, sig5), true);

// When Dragon IS already active (Dry course 0, Dash heat 0), do NOT waste Signature (5)
const sigActive = C.aiSignal({ ...s, day: 8 }, crownOwner, dragonBird, foe, 0, 0, null);
assert.notEqual(sigActive, 5, 'Should not fire Signature (5) when already active');

// 4. Tacticians (style 0): Counter (4) in Crown when rival pep >= 3 & close heat; Focus (3) before close next heat
const tactCrown = { id: 7, div: 1, style: 0 };
const tactCounty = { id: 7, div: 2, style: 0 };
const plain = bird({ pep: 4, base: [5, 5, 5] });
let sawCounter = false;
let sawFocus = false;
for (let day = 1; day <= 8; day++) {
  for (let oid = 1; oid <= 30; oid++) {
    const out = C.aiSignal({ ...s, day }, { id: oid, div: 0, style: 0 }, plain, foe, 6, 0, 1);
    assert.equal(C.canSignal(plain, 0, out), true, 'Tactician signal must satisfy canSignal');
    if (out === 4) sawCounter = true;
    if (out === 3) sawFocus = true;
  }
}
assert.equal(sawCounter, true, 'Expected Crown Tactician to pick Counter (4) on some seeded heats');
assert.equal(sawFocus, true, 'Expected Crown Tactician to pick Focus (3) on remaining close-next heats');

// County Tactician (div 2) must NOT pick Counter (4), but SHOULD pick Focus (3) before close next heat
const countyTactOut = C.aiSignal(s, tactCounty, plain, foe, 6, 0, 1);
assert.equal(countyTactOut, 3, 'County Tactician should choose Focus (3) before close next heat');
// County Tactician on heat 2 (no next heat) returns 0
assert.equal(C.aiSignal(s, tactCounty, plain, foe, 6, 2, null), 0);

// 5. Streak Chasers (style 1): Sprint (1) at pep 4 on heat 2, streak >= 2, or Day 8
const chaserCrown = { id: 9, div: 0, style: 1 };
const chaserCounty = { id: 9, div: 3, style: 1 };
assert.equal(C.aiSignal(s, chaserCrown, bird({ pep: 4, run: 0 }), foe, 0, 2, null), 1);
assert.equal(C.aiSignal(s, chaserCounty, bird({ pep: 4, run: 2 }), foe, 0, 0, null), 1);
assert.equal(C.aiSignal({ ...s, day: 8 }, chaserCounty, bird({ pep: 4, run: 0 }), foe, 6, 0, null), 1);
// Not at pep 3 (Sprint requires pep 4)
assert.equal(C.aiSignal(s, chaserCrown, bird({ pep: 3, run: 3 }), foe, 0, 2, null), 0);

// 6. Sealed against uncommitted human choice mutations (held, lineups, UI tactic)
const clean = C.create('SealSeed');
const dirty = structuredClone(clean);
dirty.held = 2;
dirty.lineups = [{ bird: 1, drill: null }];
const before = JSON.stringify(clean);
const r1 = C.aiSignal(clean, tactCrown, plain, foe, 6, 0, 1);
const r2 = C.aiSignal(dirty, tactCrown, plain, foe, 6, 0, 1);
assert.equal(r1, r2, 'aiSignal must ignore uncommitted human state (held/lineups)');
assert.equal(JSON.stringify(clean), before, 'aiSignal must never mutate state');

console.log('PASS rival-tactics:', {
  lowerTierAlwaysZero: true,
  crownSignature: sig5,
  sawCounter,
  sawFocus,
  countyFocus: countyTactOut,
  chaserSprint: 1,
  sealedAgainstHumanState: true
});
