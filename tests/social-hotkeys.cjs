// Comprehensive tests for CTL.social (game/social.js, game/social.css) and CTL.hotkeys (game/hotkeys.js).
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Headless require() safety check (no window/document)
delete globalThis.document;
delete globalThis.window;
for (const f of ['engine', 'dynasty', 'birds', 'market', 'planner', 'storage', 'social', 'hotkeys']) {
  require('../game/' + f + '.js');
}

const C = globalThis.CTL;
const S = C.social;
const H = C.hotkeys;
assert.ok(S && H, 'CTL.social and CTL.hotkeys must be exposed');

// 1. Standard C.create() determinism & zero mutation baseline
const fresh = C.create('SocialSeed', 'Oakridge Farm');
const freshSnapshot = JSON.stringify(fresh);
const myBird = fresh.birds[1];
const myBirdSnap = JSON.stringify(myBird);

// 2. CLB1 exportBird / importBird round-trips + max-length ASCII test
const richBird = {
  name: 'Thunder-Cluck Prime 99!!', // 24 chars
  sex: 'R',
  base: [8, 5, 2],
  drill: [2, 1, 0],
  quirk: 5,
  breed: 14,
  plume: 3,
  build: 2,
  color: 3,
  mist: 2,
  stripe: 2,
  comb: 2,
  tail: 2,
  wins: 42,
  titles: 7
};
const code1 = S.exportBird(richBird, 'Golden Meadow Sanctuary 01'); // 26 chars
assert.ok(code1.startsWith('CLB1-'), 'code must start with CLB1-');
assert.ok(code1.length <= 256, `CLB1 code length ${code1.length} must be <= 256`);

const imported1 = S.importBird(code1);
assert.deepEqual(imported1, {
  ...richBird,
  farm: 'Golden Meadow Sanctuary 01'
});

// Round-trip Unicode bird/farm names
const uniCode = S.exportBird({ ...myBird, name: 'Clover·Rose', wins: 3, titles: 1 }, 'Café Coop');
assert.equal(S.importBird(uniCode).name, 'Clover·Rose');
assert.equal(S.importBird(uniCode).farm, 'Café Coop');

// Helper to build arbitrary tampered CLB1/CLR1 payloads with VALID checksum
function makeSigned(tag, arr) {
  const b64 = Buffer.from(JSON.stringify(arr), 'utf8').toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  let h = 2166136261;
  const s = tag + ':' + b64;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return tag + '-' + b64 + '-' + (h >>> 0).toString(16).padStart(8, '0');
}

// Corruption, oversize, whitespace, wrong prefix, control chars
assert.throws(() => S.importBird(''), /CLB1/);
assert.throws(() => S.importBird(code1.slice(0, -1) + (code1.endsWith('0') ? '1' : '0')), /checksum/);
assert.throws(() => S.importBird('CLB1-' + 'A'.repeat(520) + '-00000000'), /maximum length/);
assert.deepEqual(S.importBird(' ' + code1 + ' '), imported1, 'leading/trailing copy-paste whitespace is trimmed safely');
assert.throws(() => S.importBird(code1.slice(0, 8) + ' ' + code1.slice(8)), /whitespace/);
assert.throws(() => S.importBird('CLR1-abc-00000000'), /CLB1/);
assert.throws(() => S.importBird('CLB1-abc\n-00000000'), /control/);

// Strict schema bounds rejection even with valid checksum
const goodSpec = ['Pip', 'Oak', 'H', [5, 5, 5], [1, 1, 0], 2, 4, 1, 1, [1, 1, 0, 2, 1], 5, 1];
assert.doesNotThrow(() => S.importBird(makeSigned('CLB1', goodSpec)));
const badBirdSpecs = [
  ['', 'Oak', 'H', [5, 5, 5], [0, 0, 0], 0, 0, 0, 0, [0, 0, 0, 0, 0], 0, 0],           // empty name
  ['A'.repeat(27), 'Oak', 'H', [5, 5, 5], [0, 0, 0], 0, 0, 0, 0, [0, 0, 0, 0, 0], 0, 0], // name > 26
  ['Pip', 'Oak', 'X', [5, 5, 5], [0, 0, 0], 0, 0, 0, 0, [0, 0, 0, 0, 0], 0, 0],        // invalid sex
  ['Pip', 'Oak', 'H', [9, 4, 2], [0, 0, 0], 0, 0, 0, 0, [0, 0, 0, 0, 0], 0, 0],        // base > 8
  ['Pip', 'Oak', 'H', [5, 5, 6], [0, 0, 0], 0, 0, 0, 0, [0, 0, 0, 0, 0], 0, 0],        // base sum != 15
  ['Pip', 'Oak', 'H', [5, 5, 5], [3, 0, 0], 0, 0, 0, 0, [0, 0, 0, 0, 0], 0, 0],        // drill > 2
  ['Pip', 'Oak', 'H', [5, 5, 5], [2, 2, 0], 0, 0, 0, 0, [0, 0, 0, 0, 0], 0, 0],        // drill sum > 3
  ['Pip', 'Oak', 'H', [5, 5, 5], [0, 0, 0], 6, 0, 0, 0, [0, 0, 0, 0, 0], 0, 0],        // quirk > 5
  ['Pip', 'Oak', 'H', [5, 5, 5], [0, 0, 0], 0, 16, 0, 0, [0, 0, 0, 0, 0], 0, 0],       // breed > 15
  ['Pip', 'Oak', 'H', [5, 5, 5], [0, 0, 0], 0, 0, 4, 0, [0, 0, 0, 0, 0], 0, 0],        // plume > 3
  ['Pip', 'Oak', 'H', [5, 5, 5], [0, 0, 0], 0, 0, 0, 4, [0, 0, 0, 0, 0], 0, 0],        // build > 3
  ['Pip', 'Oak', 'H', [5, 5, 5], [0, 0, 0], 0, 0, 0, 0, [4, 0, 0, 0, 0], 0, 0],        // color > 3
  ['Pip', 'Oak', 'H', [5, 5, 5], [0, 0, 0], 0, 0, 0, 0, [0, 3, 0, 0, 0], 0, 0],        // mist > 2
  ['Pip', 'Oak', 'H', [5, 5, 5], [0, 0, 0], 0, 0, 0, 0, [0, 0, 3, 0, 0], 0, 0],        // stripe > 2
  ['Pip', 'Oak', 'H', [5, 5, 5], [0, 0, 0], 0, 0, 0, 0, [0, 0, 0, 3, 0], 0, 0],        // comb > 2
  ['Pip', 'Oak', 'H', [5, 5, 5], [0, 0, 0], 0, 0, 0, 0, [0, 0, 0, 0, 3], 0, 0],        // tail > 2
  ['Pip', 'Oak', 'H', [5, 5, 5], [0, 0, 0], 0, 0, 0, 0, [0, 0, 0, 0, 0], -1, 0],       // neg wins
  ['Pip', 'Oak', 'H', [5, 5, 5], [0, 0, 0], 0, 0, 0, 0, [0, 0, 0, 0, 0], 0, -2],       // neg titles
  ['Pip', 'Oak', 'H', [5, 5, 5]]                                                        // truncated
];
for (const bad of badBirdSpecs) {
  assert.throws(() => S.importBird(makeSigned('CLB1', bad)), /CLB1|name|sex|Base|Drill|Quirk|Breed|Plume|Build|Color|Mist|Stripe|Comb|Tail|Wins|Titles|field|Appearance/);
}
console.log('PASS CLB1 export/import round-trips & strict schema/checksum/oversize rejections');

// 3. Deterministic zero-stakes spar() + zero mutation of U.s / birds
globalThis.CTL.ui = { s: fresh };
const sparA = S.spar(myBird, imported1, 2, 1, 'Demo-Spar');
const sparB = S.spar(myBird, imported1, 2, 1, 'Demo-Spar');
assert.deepEqual(sparA, sparB, 'spar() must be 100% deterministic for identical inputs & seed');
assert.equal(sparA.exhibition, true);
assert.equal(sparA.p.length, 3);
assert.equal(sparA.rolls.length, 3);
assert.equal(sparA.heats.length, 3);
assert.equal(sparA.score, sparA.heats.filter(h => h === 0).length);
assert.equal(sparA.winner, sparA.score >= 2 ? 0 : 1);
assert.equal(JSON.stringify(myBird), myBirdSnap, 'spar() must never mutate player bird');
assert.equal(JSON.stringify(fresh), freshSnapshot, 'spar() must never mutate career state U.s');

// runSpar() headless check + HTML output check
const runRes = S.runSpar(1, code1, 6, 0, 'MedleyCheck');
assert.equal(runRes.ok, true);
assert.ok(runRes.replayCode.startsWith('CLR1-'));
assert.ok(runRes.html.includes('Zero stakes'));
assert.ok(S.sparDialog(1).includes('Chicken League exhibition spar'));
assert.equal(JSON.stringify(fresh), freshSnapshot, 'runSpar() must never mutate career state');
console.log('PASS deterministic zero-stakes spar(), runSpar(), and zero career-state mutation');

// 4. CLR1 exportReplay / importReplay round-trips + tampering/inconsistency rejections
const replayCode = S.exportReplay(sparA);
assert.ok(replayCode.startsWith('CLR1-'));
assert.ok(replayCode.length <= 512, `CLR1 length ${replayCode.length} must be <= 512`);
const rebuilt = S.importReplay(replayCode);
assert.equal(rebuilt.course, sparA.course);
assert.equal(rebuilt.wa, sparA.wa);
assert.equal(rebuilt.wb, sparA.wb);
assert.deepEqual(rebuilt.p, sparA.p);
assert.deepEqual(rebuilt.rolls, sparA.rolls);
assert.deepEqual(rebuilt.heats, sparA.heats);
assert.equal(rebuilt.score, sparA.score);
assert.equal(rebuilt.winner, sparA.winner);
assert.deepEqual(rebuilt.names, sparA.names);
assert.equal(rebuilt.birds[1].breed, imported1.breed);
assert.equal(rebuilt.exhibition, true);

// Test exporting a real career match (where match.a may be != 0)
let sim = C.transact(structuredClone(fresh), { type: 'lock', plan: { bird: 1, bank: [] } });
sim = C.transact(sim, { type: 'compete', tactic: 0 });
const realMatch = sim.matches[0];
const realReplayCode = S.exportReplay(realMatch, sim);
const realRebuilt = S.importReplay(realReplayCode);
assert.deepEqual(realRebuilt.p, realMatch.p);
assert.deepEqual(realRebuilt.rolls, realMatch.rolls);
assert.equal(realRebuilt.course, realMatch.course);

// CLR1 rejections
assert.throws(() => S.importReplay(replayCode.slice(0, -1) + (replayCode.endsWith('a') ? 'b' : 'a')), /checksum/);
assert.throws(() => S.importReplay('CLR1-' + 'B'.repeat(1040) + '-00000000'), /maximum length/);
// Valid checksum but inconsistent heat outcome
const badHeatSpec = [0, 1, 1, [-1, -1], [80, 80, 80], [10, 10, 10], [1, 1, 1], 0, 1, ['A', 'B'], ['F1', 'F2'], [[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0]]];
assert.throws(() => S.importReplay(makeSigned('CLR1', badHeatSpec)), /outcomes do not match/);
// Valid checksum but wrong score/winner
const badScoreSpec = [0, 1, 1, [-1, -1], [80, 80, 80], [10, 10, 10], [0, 0, 0], 1, 1, ['A', 'B'], ['F1', 'F2'], [[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0]]];
assert.throws(() => S.importReplay(makeSigned('CLR1', badScoreSpec)), /score\/winner/);
console.log('PASS CLR1 export/import round-trips (spar + career match) & corruption/consistency rejections');

// 5. Challenge URL building, parsing & XSS safety
assert.equal(S.challengeUrl('Meadow-42', 'ironman'), '#/?seed=Meadow-42&mode=ironman');
assert.deepEqual(S.parseChallengeUrl('#/?seed=Meadow-42&mode=ironman'), { seed: 'Meadow-42', mode: 'ironman' });
assert.deepEqual(S.parseChallengeUrl('?seed=Sunlit_7'), { seed: 'Sunlit_7', mode: 'standard' });
assert.deepEqual(S.parseChallengeUrl('https://example.com/#/title?seed=CrownRun&mode=crown'), { seed: 'CrownRun', mode: 'crown' });
// XSS sanitization & oversize cap
const xss = S.parseChallengeUrl('#/?seed=<script>alert(1)</script>ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&mode=struggling');
assert.ok(xss && !/[<>'"():;/\\]/.test(xss.seed), 'XSS characters must be stripped from seed');
assert.ok(xss.seed.length <= 40, 'seed must be capped to <= 40 chars');
assert.equal(xss.mode, 'struggling');
assert.equal(S.parseChallengeUrl('#/?seed=<>"\'&mode=standard'), null, 'pure unsafe seed returns null');
assert.equal(S.parseChallengeUrl('#/?seed=Valid&mode=godmode'), null, 'invalid mode returns null');
assert.equal(S.parseChallengeUrl('#/yard'), null, 'missing seed returns null');
assert.throws(() => S.challengeUrl('Valid', 'hacked'), /Invalid career mode/);
assert.throws(() => S.challengeUrl('<<<>>>', 'standard'), /Seed must/);
console.log('PASS challengeUrl / parseChallengeUrl & XSS/mode validation');

// 6. CTL.hotkeys dispatch, typing focus guard, modifier guard, opening-active guard, modal guard
function makeMockButton(doAttr, opts = {}) {
  const btn = {
    tagName: 'BUTTON',
    dataset: { do: doAttr },
    disabled: Boolean(opts.disabled),
    hidden: Boolean(opts.hidden),
    style: opts.style || {},
    clicks: 0,
    getAttribute(k) {
      if (k === 'data-do') return doAttr;
      if (k === 'disabled' && this.disabled) return '';
      return null;
    },
    click() { this.clicks++; }
  };
  return btn;
}

const clickedLog = [];
const flockButtons = [1, 2, 3, 4, 5].map(id => {
  const b = makeMockButton('choose:' + id);
  b.click = () => { b.clicks++; clickedLog.push('choose:' + id); };
  return b;
});
const bookBtn = makeMockButton('book:0'); bookBtn.click = () => { bookBtn.clicks++; clickedLog.push('book:0'); };
const deskBtn = makeMockButton('desk:0'); deskBtn.click = () => { deskBtn.clicks++; clickedLog.push('desk:0'); };
const holdBtn = makeMockButton('hold:0'); holdBtn.click = () => { holdBtn.clicks++; clickedLog.push('hold:0'); };
const whistleBtn = makeMockButton('call:0'); whistleBtn.click = () => { whistleBtn.clicks++; clickedLog.push('call:0'); };
const signalsBtn = makeMockButton('signals'); signalsBtn.click = () => { signalsBtn.clicks++; clickedLog.push('signals'); };
const counterBtn = makeMockButton('signal:4'); counterBtn.click = () => { counterBtn.clicks++; clickedLog.push('signal:4'); };

let openingIsActive = false;
let popupOpen = false;
let counterMounted = false;
let dialogOpened = null;
const dialogTitleEl = { textContent: '' };
const popupEl = {
  get open() { return popupOpen; },
  close() { popupOpen = false; }
};
const openingEl = {
  get hidden() { return !openingIsActive; },
  style: {}
};

globalThis.CTL.opening = { active: () => openingIsActive };
globalThis.CTL.ui.dialog = (title, html) => {
  dialogOpened = { title, html };
  dialogTitleEl.textContent = title;
  popupOpen = true;
};

globalThis.document = {
  activeElement: null,
  getElementById(id) {
    if (id === 'popup') return popupEl;
    if (id === 'dialog-title') return dialogTitleEl;
    if (id === 'opening') return openingEl;
    return null;
  },
  querySelectorAll(sel) {
    if (sel.includes('.flockPick')) return flockButtons;
    if (sel.includes('book:0')) return [bookBtn];
    if (sel.includes('desk:0')) return [deskBtn];
    if (sel.includes('hold:')) return [holdBtn];
    if (sel.includes('call:0')) return [whistleBtn];
    if (sel === '[data-do="signal:4"]') return counterMounted ? [counterBtn] : [];
    if (sel === '[data-do="signals"]') return [signalsBtn];
    return [];
  }
};

const keyEv = (key, extra = {}) => ({
  key,
  defaultPrevented: false,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  target: null,
  preventDefault() { this.defaultPrevented = true; },
  ...extra
});

// Typing / modifier / opening guards
for (const tag of ['INPUT', 'SELECT', 'TEXTAREA']) {
  assert.equal(H.handle(keyEv('b', { target: { tagName: tag } })), false, `must ignore when focused in ${tag}`);
}
assert.equal(H.handle(keyEv('b', { target: { tagName: 'DIV', isContentEditable: true } })), false, 'must ignore contenteditable');
assert.equal(H.handle(keyEv('b', { ctrlKey: true })), false, 'must ignore ctrl+b');
assert.equal(H.handle(keyEv('d', { altKey: true })), false, 'must ignore alt+d');
assert.equal(H.handle(keyEv('1', { metaKey: true })), false, 'must ignore meta+1');

openingIsActive = true;
assert.equal(H.handle(keyEv('1')), false, 'must ignore while #opening active');
assert.equal(H.handle(keyEv('?')), false, 'must ignore ? while #opening active');
openingIsActive = false;

// Active Yard & Gate hotkeys
assert.equal(H.handle(keyEv('1')), true);
assert.equal(H.handle(keyEv('5')), true);
assert.equal(H.handle(keyEv('b')), true);
assert.equal(H.handle(keyEv('d')), true);
assert.equal(H.handle(keyEv('h')), true);
assert.equal(H.handle(keyEv('w')), true);
assert.equal(H.handle(keyEv('c')), true); // opens More calls when signal:4 not yet mounted
counterMounted = true;
popupOpen = true;
assert.equal(H.handle(keyEv('c')), true); // clicks signal:4 even inside More calls dialog!
assert.equal(H.handle(keyEv('b')), false, 'background b blocked while popup open');
popupOpen = false;
counterMounted = false;

assert.deepEqual(clickedLog, ['choose:1', 'choose:5', 'book:0', 'desk:0', 'hold:0', 'call:0', 'signals', 'signal:4']);

// Disabled button guard
whistleBtn.disabled = true;
assert.equal(H.handle(keyEv('w')), false, 'must not trigger disabled whistle button');

// Legend toggle on '?'
assert.equal(H.handle(keyEv('?', { shiftKey: true })), true, '? opens legend');
assert.equal(dialogOpened.title, 'Keyboard shortcuts');
assert.ok(dialogOpened.html.includes('Chicken League'));
assert.equal(popupOpen, true);
assert.equal(H.handle(keyEv('?', { shiftKey: true })), true, '? toggles legend closed');
assert.equal(popupOpen, false);

// CSS sanity check
const css = fs.readFileSync(path.join(__dirname, '..', 'game', 'social.css'), 'utf8');
assert.ok(css.includes('body.calm'), 'social.css respects body.calm');
assert.ok(css.includes('prefers-reduced-motion: reduce'), 'social.css respects prefers-reduced-motion');
assert.ok(css.includes('min-height: 44px'), 'social.css uses >=44px touch targets');
console.log('PASS CTL.hotkeys dispatch, guards (input/select/textarea/contenteditable/modifiers/opening/popup/disabled), legend toggle & social.css');
console.log('ALL SOCIAL & HOTKEYS TESTS PASSED');
