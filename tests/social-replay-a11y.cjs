// Tests for oval playback records (CLR1 lastReplay / spar lastSpar) and CTL.a11y.
'use strict';
const assert = require('node:assert/strict');

// 1. Headless require() safety for a11y + social stack
delete globalThis.document;
delete globalThis.window;
for (const f of ['engine', 'dynasty', 'birds', 'market', 'planner', 'storage', 'social', 'a11y']) {
  require('../game/' + f + '.js');
}

const C = globalThis.CTL;
const S = C.social;
const A = C.a11y;
assert.ok(S && A, 'CTL.social and CTL.a11y must be exposed');
assert.equal(A.bind(null), false, 'headless a11y.bind(null) returns false safely');
assert.equal(A.announce('Hello'), false, 'headless a11y.announce() returns false safely');

const REQUIRED_BIRD_FIELDS = [
  'id', 'name', 'sex', 'base', 'drill', 'quirk', 'breed', 'plume',
  'build', 'color', 'mist', 'stripe', 'comb', 'tail', 'pep', 'run',
  'owner', 'farm', 'status'
];

function assertOvalBird(b, label) {
  for (const field of REQUIRED_BIRD_FIELDS) {
    assert.ok(Object.prototype.hasOwnProperty.call(b, field) && b[field] !== undefined,
      `${label} must include renderer field "${field}"`);
  }
}

// 2. spar() / runSpar() -> C.social.lastSpar oval-ready record + Watch on the oval button
const career = C.create('OvalReplaySeed', 'Maple Hollow');
const careerSnap = JSON.stringify(career);
C.ui = { s: career };

const guestCode = S.exportBird({
  name: 'Comet Crest',
  sex: 'R',
  base: [6, 5, 4],
  drill: [1, 1, 0],
  quirk: 3,
  breed: 12,
  plume: 2,
  build: 1,
  color: 2,
  mist: 1,
  stripe: 2,
  comb: 1,
  tail: 0,
  wins: 14,
  titles: 2
}, 'Starlight Coop');

const sparRes = S.runSpar(1, guestCode, 6, 0, 'OvalCheck1');
assert.equal(sparRes.ok, true);
assert.ok(S.lastSpar, 'C.social.lastSpar must be populated');
assert.equal(S.lastSpar.exhibition, true);
assert.equal(S.lastSpar.guestBirds.length, 2);
assertOvalBird(S.lastSpar.guestBirds[0], 'lastSpar.guestBirds[0]');
assertOvalBird(S.lastSpar.guestBirds[1], 'lastSpar.guestBirds[1]');
assert.equal(S.lastSpar.guestBirds[1].name, 'Comet Crest');
assert.equal(S.lastSpar.guestBirds[1].breed, 12);
assert.equal(S.lastSpar.guestBirds[1].farm, 'Starlight Coop');
assert.ok(sparRes.html.includes('data-do="watchSpar"'), 'spar summary must render Watch on the oval button');
assert.ok(sparRes.html.includes('Watch on the oval'));

// 3. replayDialog() + runReplayCode() -> C.social.lastReplay oval-ready record + Watch on the oval button
const rDialogHtml = S.replayDialog();
assert.ok(rDialogHtml.includes('id="social-replay-code"'));
assert.ok(rDialogHtml.includes('data-do="loadReplayCode"'));
assert.ok(rDialogHtml.includes('Chicken League'));

const replayRes = S.runReplayCode(sparRes.replayCode);
assert.equal(replayRes.ok, true);
assert.ok(S.lastReplay, 'C.social.lastReplay must be populated');
assert.equal(S.lastReplay.exhibition, true);
assert.equal(S.lastReplay.guestBirds.length, 2);
assertOvalBird(S.lastReplay.guestBirds[0], 'lastReplay.guestBirds[0]');
assertOvalBird(S.lastReplay.guestBirds[1], 'lastReplay.guestBirds[1]');
assert.equal(S.lastReplay.course, S.lastSpar.course);
assert.deepEqual(S.lastReplay.p, S.lastSpar.p);
assert.deepEqual(S.lastReplay.rolls, S.lastSpar.rolls);
assert.deepEqual(S.lastReplay.heats, S.lastSpar.heats);
assert.equal(S.lastReplay.score, S.lastSpar.score);
assert.equal(S.lastReplay.winner, S.lastSpar.winner);
assert.equal(S.lastReplay.guestBirds[1].breed, 12);
assert.equal(S.lastReplay.guestBirds[1].plume, 2);
assert.ok(replayRes.html.includes('data-do="watchReplayCode"'), 'replay summary must render Watch on the oval button');
assert.ok(replayRes.html.includes('Watch on the oval'));

// Invalid replay code throws cleanly without overwriting lastReplay
const prevReplay = S.lastReplay;
assert.throws(() => S.runReplayCode('CLR1-bad-00000000'), /checksum/);
assert.equal(S.lastReplay, prevReplay, 'failed load must leave lastReplay intact');

// Zero mutation to U.s
assert.equal(JSON.stringify(career), careerSnap, 'spar & replay inspection must never mutate U.s');
console.log('PASS CLR1 lastReplay & spar lastSpar oval-ready records + Watch on the oval buttons + zero U.s mutation');

// 4. CTL.a11y focus trap, opener restoration, disconnected opener, double-bind guard, live region announce
function makeEl(tag, opts = {}) {
  const listeners = new Map();
  const el = {
    tagName: tag.toUpperCase(),
    id: opts.id || '',
    type: opts.type || '',
    className: '',
    textContent: '',
    disabled: Boolean(opts.disabled),
    hidden: Boolean(opts.hidden),
    style: opts.style || {},
    attrs: opts.attrs || {},
    isConnected: opts.isConnected !== false,
    parentNode: null,
    children: [],
    focused: 0,
    open: false,
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : (k === 'disabled' && this.disabled ? '' : null); },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    appendChild(child) { child.parentNode = this; this.children.push(child); return child; },
    contains(target) {
      let cur = target;
      while (cur) { if (cur === this) return true; cur = cur.parentNode; }
      return false;
    },
    addEventListener(ev, fn) {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    emit(ev, payload = {}) {
      for (const fn of listeners.get(ev) || []) fn(payload);
    },
    focus() {
      this.focused++;
      mockDoc.activeElement = this;
    },
    showModal() { this.open = true; },
    close() { this.open = false; this.emit('close'); }
  };
  return el;
}

const byId = new Map();
const body = makeEl('body');
const openerBtn = makeEl('button', { id: 'open-btn' });
body.appendChild(openerBtn);

const dialog = makeEl('dialog', { id: 'popup' });
const btnFirst = makeEl('button', { id: 'first' });
const btnDisabled = makeEl('button', { id: 'dis', disabled: true });
const btnHidden = makeEl('button', { id: 'hid', hidden: true });
const inputHidden = makeEl('input', { id: 'hin', type: 'hidden' });
const btnLast = makeEl('button', { id: 'last' });
for (const c of [btnFirst, btnDisabled, btnHidden, inputHidden, btnLast]) dialog.appendChild(c);
dialog.querySelectorAll = () => [btnFirst, btnDisabled, btnHidden, inputHidden, btnLast];
body.appendChild(dialog);
byId.set('popup', dialog);

const mockDoc = {
  body,
  activeElement: openerBtn,
  createElement: tag => {
    const el = makeEl(tag);
    return el;
  },
  getElementById(id) {
    if (byId.has(id)) return byId.get(id);
    return body.children.find(c => c.id === id) || null;
  }
};
globalThis.document = mockDoc;

// Bind once; second bind is a safe no-op
assert.equal(A.bind(dialog), true);
assert.equal(A.bind(dialog), false, 'double-bind must return false');

// Open dialog from openerBtn; verify original opener kept even if showModal called again while open
openerBtn.focus();
dialog.showModal();
btnFirst.focus();
dialog.showModal(); // simulates dialog re-render while open

// Focus trap: forward Tab from last wraps to first
btnLast.focus();
let prevented = false;
dialog.emit('keydown', { key: 'Tab', shiftKey: false, preventDefault() { prevented = true; } });
assert.equal(prevented, true);
assert.equal(mockDoc.activeElement, btnFirst, 'Tab from last wraps to first');

// Focus trap: Shift+Tab from first wraps to last (skipping disabled/hidden)
prevented = false;
dialog.emit('keydown', { key: 'Tab', shiftKey: true, preventDefault() { prevented = true; } });
assert.equal(prevented, true);
assert.equal(mockDoc.activeElement, btnLast, 'Shift+Tab from first wraps to last');

// Non-wrapping Tab does not interfere
prevented = false;
btnLast.focus();
dialog.emit('keydown', { key: 'Escape', shiftKey: false, preventDefault() { prevented = true; } });
assert.equal(prevented, false);

// Close restores focus to original openerBtn
dialog.close();
assert.equal(mockDoc.activeElement, openerBtn, 'closing dialog restores focus to opener');

// Disconnected opener does not throw or steal focus
const deadOpener = makeEl('button', { id: 'dead', isConnected: false });
mockDoc.activeElement = deadOpener;
dialog.showModal();
deadOpener.isConnected = false;
assert.doesNotThrow(() => dialog.close());
assert.equal(deadOpener.focused, 0, 'disconnected opener must not receive focus');

// announce() creates polite visuallyHidden live region and toggles duplicate text
assert.equal(A.announce('Champion code copied!'), true);
const live = body.children.find(c => c.id === 'ctl-a11y-live');
assert.ok(live, 'announce() must create #ctl-a11y-live');
assert.equal(live.className, 'visuallyHidden');
assert.equal(live.getAttribute('role'), 'status');
assert.equal(live.getAttribute('aria-live'), 'polite');
assert.equal(live.textContent, 'Champion code copied!');

assert.equal(A.announce('Champion code copied!'), true);
assert.notEqual(live.textContent, 'Champion code copied!', 'duplicate announcement toggles text for screen readers');
assert.equal(live.textContent.trim(), 'Champion code copied!');
assert.equal(A.announce('   '), false, 'blank announcement clears cleanly');
assert.equal(live.textContent, '');

console.log('PASS CTL.a11y focus trap, opener restore, double-bind guard, disconnected opener, and live announce');
console.log('ALL SOCIAL-REPLAY & A11Y TESTS PASSED');
