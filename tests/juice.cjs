// Tests for CTL.soundscape and CTL.juice (game/soundscape.js + game/juice.css).
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const EXPECTED_SCENES = ['title', 'yard', 'match', 'race', 'fair', 'market', 'nest', 'club', 'league', 'grounds', 'silent'];
const EXPECTED_STINGERS = [
  'counter-clash',
  'signature-burst',
  'sprint-whoosh',
  'egg-crack',
  'hatch-fanfare',
  'gavel-sold',
  'promotion-chime',
  'golden-egg',
  'pet-chirp',
  'milestone-chime',
  'bid-tick',
  'lamp-out'
];

// --- Minimal mock Web Audio API ---
function createMockAudioContextClass(stats) {
  function makeParam(initial = 0) {
    return {
      value: initial,
      events: [],
      setValueAtTime(v, t) { this.value = v; this.events.push(['set', v, t]); },
      linearRampToValueAtTime(v, t) { this.value = v; this.events.push(['lin', v, t]); },
      exponentialRampToValueAtTime(v, t) { this.value = v; this.events.push(['exp', v, t]); },
      cancelScheduledValues(t) { this.events.push(['cancel', t]); }
    };
  }
  class MockNode {
    constructor(type) {
      this.nodeType = type;
      this.connected = 0;
      this.disconnected = 0;
      this.stopped = 0;
      this.started = 0;
      stats.created++;
      stats.nodes.push(this);
    }
    connect() { this.connected++; return arguments[0]; }
    disconnect() { this.disconnected++; stats.disconnected++; }
    start() { this.started++; }
    stop() { this.stopped++; stats.stopped++; }
  }
  return class MockAudioContext {
    constructor() {
      this.sampleRate = 44100;
      this.currentTime = 0;
      this.state = stats.initialState || 'running';
      this.destination = { nodeType: 'destination' };
      this.resumeCalls = 0;
      stats.instances++;
    }
    resume() {
      this.resumeCalls++;
      stats.resumeCalls++;
      this.state = 'running';
      return Promise.resolve();
    }
    createGain() {
      const n = new MockNode('gain');
      n.gain = makeParam(1);
      return n;
    }
    createOscillator() {
      const n = new MockNode('osc');
      n.frequency = makeParam(440);
      n.type = 'sine';
      return n;
    }
    createBiquadFilter() {
      const n = new MockNode('filter');
      n.frequency = makeParam(1000);
      n.Q = makeParam(1);
      n.type = 'lowpass';
      return n;
    }
    createBufferSource() {
      const n = new MockNode('bufferSource');
      n.buffer = null;
      n.loop = false;
      return n;
    }
    createBuffer(channels, length, sampleRate) {
      const data = new Float32Array(length);
      return { channels, length, sampleRate, getChannelData: () => data };
    }
  };
}

// --- Minimal mock DOM ---
function createMockDom() {
  const listeners = new Map();
  class MockClassList {
    constructor(el) { this.el = el; this._set = new Set(); }
    add(...names) { names.forEach(n => n && this._set.add(n)); this.el.className = [...this._set].join(' '); }
    remove(...names) { names.forEach(n => this._set.delete(n)); this.el.className = [...this._set].join(' '); }
    contains(name) { return this._set.has(name); }
    toggle(name, force) {
      const next = force === undefined ? !this._set.has(name) : Boolean(force);
      if (next) this._set.add(name); else this._set.delete(name);
      this.el.className = [...this._set].join(' ');
      return next;
    }
  }
  class MockElement {
    constructor(tag) {
      this.tagName = String(tag).toUpperCase();
      this.children = [];
      this.parentNode = null;
      this.attrs = {};
      this.style = {};
      this.textContent = '';
      this.classList = new MockClassList(this);
      this._className = '';
    }
    get className() { return this._className; }
    set className(val) {
      this._className = String(val || '');
      this.classList._set = new Set(this._className.split(/\s+/).filter(Boolean));
    }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    append(child) { return this.appendChild(child); }
    remove() {
      if (this.parentNode) {
        this.parentNode.children = this.parentNode.children.filter(c => c !== this);
        this.parentNode = null;
      }
    }
    querySelectorAll(sel) {
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const out = [];
      const walk = node => {
        for (const c of node.children) {
          if (cls && c.classList.contains(cls)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    getBoundingClientRect() {
      return { left: 100, top: 120, width: 140, height: 180 };
    }
  }
  const body = new MockElement('body');
  const doc = {
    hidden: false,
    body,
    createElement: tag => new MockElement(tag),
    addEventListener(ev, fn) {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    emit(ev) {
      for (const fn of listeners.get(ev) || []) fn();
    }
  };
  return { doc, body, MockElement, listeners };
}

// 1. Headless require() safety without window/document/AudioContext
delete globalThis.AudioContext;
delete globalThis.webkitAudioContext;
delete globalThis.document;
globalThis.CTL = {
  ui: {
    prefs: { mute: false, ambience: true, volume: 80, birds: 85, crowd: 60, calm: false }
  }
};
require('../game/soundscape.js');

const S = globalThis.CTL.soundscape;
const J = globalThis.CTL.juice;
assert.ok(S && J, 'CTL.soundscape and CTL.juice should be exposed');
assert.deepEqual([...S.scenes], EXPECTED_SCENES, 'scenes list must match all 11 scenes');
assert.deepEqual([...S.stingers], EXPECTED_STINGERS, 'stingers list must match all 12 stingers');

// Verify no-AudioContext safety for all scenes and stingers
for (const scene of EXPECTED_SCENES) {
  assert.equal(S.setScene(scene), 'silent', `headless setScene(${scene}) stays silent without throwing`);
  assert.equal(S.currentScene(), scene, `currentScene() remembers ${scene}`);
}
for (const kind of EXPECTED_STINGERS) {
  assert.equal(S.stinger(kind), false, `headless stinger(${kind}) safely returns false`);
}
assert.doesNotThrow(() => S.stop());
assert.equal(J.clash(null, 'counter', 'Clash', 'Detail'), null);
assert.equal(J.cheer(null, 'Clover'), null);
console.log('PASS headless require() & no-AudioContext safety');

// 2. Mock AudioContext: all 12 stingers, lazy resume on suspended state, and prefs gating
const stats = { instances: 0, created: 0, stopped: 0, disconnected: 0, resumeCalls: 0, initialState: 'suspended', nodes: [] };
globalThis.AudioContext = createMockAudioContextClass(stats);
const { doc, body, MockElement } = createMockDom();
globalThis.document = doc;

const prefs = globalThis.CTL.ui.prefs;
prefs.mute = false;
prefs.ambience = true;
prefs.volume = 80;
prefs.birds = 85;
prefs.crowd = 60;
prefs.calm = false;

for (const kind of EXPECTED_STINGERS) {
  const before = stats.created;
  assert.equal(S.stinger(kind), true, `stinger(${kind}) should play`);
  assert.ok(stats.created > before, `stinger(${kind}) should create AudioContext nodes`);
}
assert.ok(stats.resumeCalls >= 1, 'suspended AudioContext should lazily call resume()');
assert.equal(S.stinger('not-a-real-stinger'), false, 'unknown stinger returns false');

// Verify stinger node onended cleanup executes cleanly
for (const n of stats.nodes) {
  if (typeof n.onended === 'function') n.onended();
}
assert.ok(stats.disconnected > 0, 'stinger onended hooks disconnect nodes');

// Mute gating
const createdBeforeMute = stats.created;
prefs.mute = true;
for (const kind of EXPECTED_STINGERS) {
  assert.equal(S.stinger(kind), false, `muted stinger(${kind}) must not play`);
}
assert.equal(stats.created, createdBeforeMute, 'muted stingers create zero nodes');

// Volume=0 gating
prefs.mute = false;
prefs.volume = 0;
assert.equal(S.stinger('golden-egg'), false, 'volume=0 gates stingers');
assert.equal(stats.created, createdBeforeMute, 'volume=0 creates zero nodes');

// Birds=0 gating on pet-chirp
prefs.volume = 80;
prefs.birds = 0;
assert.equal(S.stinger('pet-chirp'), false, 'birds=0 gates pet-chirp');
assert.equal(S.stinger('gavel-sold'), true, 'birds=0 does not gate gavel-sold');
prefs.birds = 85;
console.log('PASS all 12 stingers, lazy resume, mute/volume/birds gating, node cleanup');

// 3. All scene transitions, crossfade cleanup, mute/ambience gating, document.hidden pause/resume
stats.stopped = 0;
stats.disconnected = 0;
for (const scene of EXPECTED_SCENES) {
  const active = S.setScene(scene);
  assert.equal(S.currentScene(), scene);
  if (scene === 'silent') assert.equal(active, 'silent');
  else assert.equal(active, scene, `setScene(${scene}) activates ${scene}`);
}

// Start yard, confirm nodes active and fade-in anchor is preserved after cancelScheduledValues
const nodesBeforeYard = stats.nodes.length;
assert.equal(S.setScene('yard'), 'yard');
const yardMaster = stats.nodes.slice(nodesBeforeYard).find(n => n.nodeType === 'gain' && n.gain.events.some(e => e[0] === 'lin'));
assert.ok(yardMaster, 'yard scene creates master gain with fade-in ramp');
const lastCancelIdx = yardMaster.gain.events.map(e => e[0]).lastIndexOf('cancel');
const anchorIdx = yardMaster.gain.events.findIndex((e, idx) => idx > lastCancelIdx && e[0] === 'set' && e[1] <= 0.001);
const rampIdx = yardMaster.gain.events.findIndex((e, idx) => idx > anchorIdx && e[0] === 'lin' && e[1] > 0.1);
assert.ok(anchorIdx >= 0 && rampIdx > anchorIdx, 'fade-in sets 0.0001 anchor after cancelScheduledValues and before ramp');
const activeBeforeStop = S.activeNodeCount();
assert.ok(activeBeforeStop > 0, 'active scene should track live Web Audio nodes');
const stoppedBefore = stats.stopped;
const discBefore = stats.disconnected;
S.stop();
assert.equal(S.activeNodeCount(), 0, 'stop() must dispose all active and retiring nodes');
assert.equal(S.activeScene(), 'silent');
assert.ok(stats.stopped > stoppedBefore, 'stop() must stop active source/oscillator nodes');
assert.ok(stats.disconnected > discBefore, 'stop() must disconnect all active nodes');

// Rapid scene thrashing cap + immediate stop leaves zero leaks
for (let i = 0; i < 8; i++) {
  S.setScene(EXPECTED_SCENES[i % (EXPECTED_SCENES.length-1)]);
}
assert.ok(S.activeNodeCount() > 0);
S.stop();
assert.equal(S.activeNodeCount(), 0, 'rapid transitions + stop() leaves zero leaked nodes');

// ambience === false pauses ambient bed without losing desired scene
prefs.ambience = false;
assert.equal(S.setScene('fair'), 'silent', 'ambience=false keeps bed silent');
assert.equal(S.currentScene(), 'fair', 'currentScene remembers fair while ambience disabled');
assert.equal(S.isPaused(), true);
prefs.ambience = true;
assert.equal(S.sync(), 'fair', 're-enabling ambience resumes fair via sync()');
assert.equal(S.isPaused(), false);

// mute === true pauses active bed and unmuting resumes
prefs.mute = true;
assert.equal(S.sync(), 'silent', 'muting pauses active bed');
assert.equal(S.isPaused(), true);
prefs.mute = false;
assert.equal(S.sync(), 'fair', 'unmuting resumes active bed');
assert.equal(S.isPaused(), false);

// document.hidden pause / resume via visibilitychange
doc.hidden = true;
doc.emit('visibilitychange');
assert.equal(S.activeScene(), 'silent', 'document.hidden pauses active scene');
assert.equal(S.currentScene(), 'fair', 'currentScene stays fair while hidden');
assert.equal(S.isPaused(), true);
doc.hidden = false;
doc.emit('visibilitychange');
assert.equal(S.activeScene(), 'fair', 'returning visible resumes active scene');
assert.equal(S.isPaused(), false);
S.stop();
console.log('PASS all 11 scene transitions, crossfade/stop disposal, ambience/mute & document.hidden pause/resume');

// 4. Visual juice: clash & cheer normal + calm/reduced-motion + auto-cleanup
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  const arena = new MockElement('div');
  prefs.calm = false;
  body.classList.remove('calm');

  // Normal clash creates banner + sparks + flash
  const c1 = J.clash(arena, 'counter', 'COUNTER!', 'Held firm on Mud');
  assert.ok(c1, 'clash returns overlay element');
  assert.equal(c1.getAttribute('data-kind'), 'counter');
  assert.equal(c1.getAttribute('data-calm'), '0');
  assert.equal(c1.getAttribute('aria-hidden'), 'true');
  assert.equal(arena.querySelectorAll('.juice-clash-sparks').length, 1, 'normal clash includes sparks');

  // Rapid replacement removes previous clash cleanly
  const c2 = J.clash(arena, 'dual-sig', 'DUAL SIG!', 'Both flared');
  assert.equal(arena.querySelectorAll('.juice-clash').length, 1, 'rapid clash replaces previous banner');
  assert.equal(c2.getAttribute('data-kind'), 'dual-sig');

  // Calm clash via U.prefs.calm skips sparks & marks is-calm
  prefs.calm = true;
  const c3 = J.clash(arena, 'decisive', 'DECISIVE!', 'Won by a beak');
  assert.equal(c3.getAttribute('data-calm'), '1');
  assert.ok(c3.classList.contains('is-calm'));
  assert.equal(arena.querySelectorAll('.juice-clash-sparks').length, 0, 'calm clash omits sparks');

  // Calm clash via body.calm when prefs.calm is false
  prefs.calm = false;
  body.classList.add('calm');
  const c4 = J.clash(arena, 'whistle', 'WHISTLE!', 'Push');
  assert.equal(c4.getAttribute('data-calm'), '1', 'body.calm triggers calm clash');
  assert.equal(arena.querySelectorAll('.juice-clash-sparks').length, 0);

  // Cheer triggers pet-chirp stinger and respects calm
  const birdEl = new MockElement('button');
  const beforeCheerNodes = stats.created;
  const chCalm = J.cheer(birdEl, 'Biscuit');
  assert.ok(chCalm && chCalm.classList.contains('is-calm'), 'body.calm triggers calm cheer');
  assert.ok(stats.created > beforeCheerNodes, 'cheer plays pet-chirp stinger');
  assert.equal(chCalm.querySelectorAll('.juice-cheer-spark').length, 0, 'calm cheer omits sparkles');

  // Cheer normal mode includes sparkles & bird name via safe textContent
  body.classList.remove('calm');
  const chNorm = J.cheer(birdEl, '<Clover>');
  assert.ok(chNorm && !chNorm.classList.contains('is-calm'));
  assert.equal(chNorm.querySelectorAll('.juice-cheer-spark').length, 4, 'normal cheer includes 4 sparkles');
  const nameTag = chNorm.querySelectorAll('.juice-cheer-name')[0];
  assert.equal(nameTag.textContent, '<Clover>', 'bird name safely stored as textContent');

  // Auto-cleanup check (calm timers finish ~760ms, normal cheer ~1080ms)
  await sleep(1250);
  assert.equal(arena.querySelectorAll('.juice-clash').length, 0, 'clash overlay auto-removes');
  assert.equal(body.querySelectorAll('.juice-cheer').length, 0, 'cheer overlays auto-remove');

  // Calling stop() mid-cheer immediately removes mounted .juice-cheer DOM nodes
  J.cheer(birdEl, 'Pip');
  assert.equal(body.querySelectorAll('.juice-cheer').length, 1, 'cheer mounted before stop()');
  S.stop();
  assert.equal(body.querySelectorAll('.juice-cheer').length, 0, 'stop() removes active cheer DOM nodes');
  console.log('PASS clash & cheer normal, calm/body.calm, pet-chirp link, DOM auto-cleanup, and stop() cheer removal');

  // 5. CSS sanity assertions on game/juice.css
  const css = fs.readFileSync(path.join(__dirname, '..', 'game', 'juice.css'), 'utf8');
  assert.ok(css.includes('pointer-events: none'), 'juice.css must keep overlays non-blocking');
  assert.ok(css.includes('body.calm'), 'juice.css must include body.calm reduced-motion rules');
  assert.ok(css.includes('prefers-reduced-motion: reduce'), 'juice.css must include prefers-reduced-motion media query');
  for (const k of ['counter', 'dual-sig', 'decisive', 'whistle']) {
    assert.ok(css.includes('.juice-clash--' + k), `juice.css must style clash kind ${k}`);
  }
  console.log('PASS game/juice.css invariants');
  console.log('ALL JUICE & SOUNDSCAPE TESTS PASSED');
})().catch(err => {
  console.error(err);
  process.exit(1);
});
