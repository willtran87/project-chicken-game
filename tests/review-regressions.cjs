// Automated regression suite covering P0/P1/P2 defects fixed across all 6 review domains:
// core-sim, ui-routing, minigames, render-world, opening-audio, and css-infra.
// Run: node tests/review-regressions.cjs
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const results = [];

function runCase(domain, name, fn) {
  const res = fn();
  if (res && typeof res.then === 'function') {
    return res.then(() => {
      results.push({ domain, name, ok: true });
    }, err => {
      results.push({ domain, name, ok: false, err });
      throw new Error(`[${domain}] ${name}: ${err && err.stack ? err.stack : err}`);
    });
  }
  results.push({ domain, name, ok: true });
  return Promise.resolve();
}

function loadSandbox(files, extraGlobals = {}) {
  const sandbox = {
    console,
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    btoa,
    atob,
    Buffer,
    structuredClone,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    performance,
    CTL: {},
    ...extraGlobals,
  };
  sandbox.globalThis = sandbox;
  if (!sandbox.window) sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const f of files) {
    const filePath = path.join(root, 'game', f);
    const code = fs.readFileSync(filePath, 'utf8');
    vm.runInContext(code, sandbox, { filename: 'game/' + f });
  }
  return sandbox;
}

function readGameFile(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

(async () => {
  // =========================================================================
  // 1. CORE-SIM REGRESSIONS
  // =========================================================================
  const CORE_FILES = [
    'engine.js', 'dynasty.js', 'homestead.js', 'circuit.js',
    'worms.js', 'flight.js', 'obstacle-course.js', 'olympic-pairs.js',
    'relay-race.js', 'tug-of-war.js', 'birds.js', 'market.js',
    'planner.js', 'storage.js', 'ui.js', 'cup.js', 'modes.js',
    'social.js', 'duel.js', 'carnival.js', 'medals.js',
  ];
  const core = loadSandbox(CORE_FILES);
  const C = core.CTL;

  await runCase('core-sim', 'storage keys invariant & RNG determinism', () => {
    const src = readGameFile('game/storage.js');
    assert.ok(src.includes("const DB_NAME = 'chicken-tycoon-league';"), 'DB_NAME key changed');
    assert.ok(src.includes("const LS_PREFIX = 'ctl:v1:';"), 'LS_PREFIX key changed');
    assert.ok(src.includes("const LOCK_PREFIX = 'chicken-tycoon-league:v1:slot:';"), 'LOCK_PREFIX key changed');
    const a = JSON.stringify(C.create('Regress-Seed-7'));
    const b = JSON.stringify(C.create('Regress-Seed-7'));
    assert.equal(a, b, 'C.create() must remain 100% deterministic');
  });

  await runCase('core-sim', 'storage concurrent openIDB onblocked does not poison idbFailed', async () => {
    let openCalls = 0;
    const mockStore = new Map();
    const fakeIDB = {
      open() {
        openCalls++;
        const req = {
          result: null,
          error: null,
          onupgradeneeded: null,
          onblocked: null,
          onerror: null,
          onsuccess: null,
        };
        if (openCalls === 1) {
          setTimeout(() => req.onblocked && req.onblocked(), 10);
        } else {
          const fakeDb = {
            objectStoreNames: { contains: () => true },
            createObjectStore: () => {},
            close: () => {},
            transaction() {
              const tx = {
                oncomplete: null,
                onerror: null,
                onabort: null,
                objectStore() {
                  return {
                    get(k) {
                      const r = { result: mockStore.get(k), onsuccess: null, onerror: null };
                      setTimeout(() => { r.onsuccess && r.onsuccess(); tx.oncomplete && tx.oncomplete(); }, 0);
                      return r;
                    },
                    put(v, k) {
                      mockStore.set(k, v);
                      const r = { result: k, onsuccess: null, onerror: null };
                      setTimeout(() => { r.onsuccess && r.onsuccess(); tx.oncomplete && tx.oncomplete(); }, 0);
                      return r;
                    },
                    delete(k) {
                      mockStore.delete(k);
                      const r = { result: undefined, onsuccess: null, onerror: null };
                      setTimeout(() => { r.onsuccess && r.onsuccess(); tx.oncomplete && tx.oncomplete(); }, 0);
                      return r;
                    },
                  };
                },
              };
              return tx;
            },
          };
          req.result = fakeDb;
          setTimeout(() => req.onsuccess && req.onsuccess(), 5);
        }
        return req;
      },
    };
    const sb = loadSandbox(CORE_FILES, {
      indexedDB: fakeIDB,
    });
    const st = sb.CTL.storage;
    // Two concurrent reads trigger the 400ms onblocked timeout simultaneously.
    // Per Review #4 P1 #5, both reject with recoverable IDB_BLOCKED (never silently falling back to empty KV),
    // while sharing a single openIDB attempt and letting a subsequent write retry and succeed.
    const [r1, r2] = await Promise.allSettled([st.read(1), st.read(2)]);
    assert.equal(r1.status, 'rejected', 'Blocked IDB read 1 must reject instead of silent KV split');
    assert.equal(r2.status, 'rejected', 'Blocked IDB read 2 must reject instead of silent KV split');
    assert.equal(r1.reason?.code, 'IDB_BLOCKED');
    assert.equal(r2.reason?.code, 'IDB_BLOCKED');
    assert.equal(openCalls, 1, 'Expected single shared IDB open for concurrent calls');
    // Subsequent write must retry openIDB (not poisoned by IDB_BLOCKED).
    const state = sb.CTL.create('IDB-Retry');
    await st.write(1, state, 0);
    assert.ok(openCalls >= 2, 'IndexedDB should have been retried after transient IDB_BLOCKED');
    assert.ok(mockStore.size > 0, 'Expected IndexedDB write to succeed after transient block cleared');
  });

  await runCase('core-sim', 'storage validateState/checkImport hostile ordering, recap day-8, runback, null transfer', () => {
    // 1. Hostile board.relayDay + matches: null must throw validation Error (not TypeError).
    const s1 = C.create('Hostile-1');
    s1.board = { relayDay: 1 };
    s1.matches = null;
    assert.throws(
      () => C.storage.validate(s1),
      err => !(err instanceof TypeError),
      'Hostile board.relayDay + matches:null should not throw raw TypeError'
    );

    // 2. recap phase with day !== 8 must be rejected by validateState.
    const s2 = C.create('Hostile-Recap');
    s2.phase = 'recap';
    s2.day = 3;
    assert.throws(() => C.storage.validate(s2), /recap|phase|day/i);

    // 3. s.runback invalid p/score/future day rejected.
    const s3 = C.create('Hostile-Runback');
    s3.runback = {
      id: 1, season: 1, day: 8, course: 0, a: 0, b: 1, x: 1, y: 3,
      wa: -1, wb: -1, p: [10, 50, 50], rolls: [50, 50, 50],
      heats: [0, 0, 0], score: 3, winner: 0,
    };
    assert.throws(() => C.storage.validate(s3), /runback|invalid/i);

    // 4. checkImport with null transfer entry on archive/seasonReport star bird must not throw raw TypeError.
    const s4 = C.create('Hostile-Transfer');
    s4.birds[1].transfers = [null];
    s4.seasonReport = {
      season: 1, div: 7, place: 1, wins: 5, heats: 15, coins: 320,
      prestige: 0, roster: 2, born: 0, sold: 0, spent: 0, trophy: 0,
      star: 1, chick: 2,
    };
    assert.throws(
      () => C.checkImport(s4),
      err => !(err instanceof TypeError),
      'checkImport with null transfer should not throw raw TypeError'
    );
  });

  await runCase('core-sim', 'homestead validateHome null rolls/p, bounds, 80-char names, relay() guards', () => {
    const s = C.create('Home-Valid');
    s.board = {
      rounds: [{
        day: 1, course: 0, bird: 1,
        names: ['A'.repeat(80), 'B'],
        heats: [0, 0, 1], p: null, rolls: null, energy: [4, 4],
        score: 2, win: true,
      }],
    };
    assert.throws(
      () => C.validateHome(s),
      err => !(err instanceof TypeError),
      'validateHome must not throw raw TypeError on null p/rolls'
    );
    // Reject impossible p < 15 / rolls < 1
    s.board.rounds[0].p = [10, 50, 50];
    s.board.rounds[0].rolls = [0, 50, 50];
    assert.throws(() => C.validateHome(s));

    // Reject 81-char name while allowing valid 80-char name
    const sGood = C.create('Home-Cup-80');
    C.transact(sGood, { type: 'cup', bird: sGood.owners[0].roster[0], tactic: -1 });
    assert.ok(sGood.board.rounds.length === 1);
    sGood.board.rounds[0].names[0] = 'X'.repeat(80);
    C.validateHome(sGood); // 80 chars OK
    sGood.board.rounds[0].names[0] = 'X'.repeat(81);
    assert.throws(() => C.validateHome(sGood));

    // relay() non-array matches safe
    assert.doesNotThrow(() => C.relay({ matches: null, season: 1, day: 1, board: {} }));
  });

  await runCase('core-sim', 'engine morning() atomic validation, duplicate bank rejection, bank-funded drill', () => {
    const s = C.create('Atomic-Morning');
    const o = s.owners[0];
    const [b1, b2] = o.roster;
    s.birds[b1].run = 2;
    s.birds[b2].run = 1;
    const coinsBefore = o.coins;
    const runBefore = s.birds[b1].run;

    // Duplicate bird IDs in plan.bank rejected
    assert.throws(() => C.transact(s, { type: 'lock', plan: { bird: b1, bank: [b1, b1] } }));
    assert.equal(o.coins, coinsBefore, 'Duplicate bank failure must not mutate coins');
    assert.equal(s.birds[b1].run, runBefore, 'Duplicate bank failure must not mutate bird.run');

    // Non-object plan / non-array bank rejected cleanly
    assert.throws(() => C.transact(s, { type: 'lock', plan: null }), err => !(err instanceof TypeError));
    assert.throws(() => C.transact(s, { type: 'lock', plan: { bird: b1, bank: 'bad' } }), err => !(err instanceof TypeError));

    // Atomic failure: valid bank + invalid drill must NOT mutate coins/prestige/bird.run/ledger
    const ledgerLen = s.ledger.length;
    assert.throws(() => C.transact(s, {
      type: 'lock',
      plan: { bird: b1, bank: [b1], drill: { bird: b1, skill: 0 } }, // entrant cannot drill
    }));
    assert.equal(o.coins, coinsBefore, 'Failed drill must not leak bank() coin mutation');
    assert.equal(s.birds[b1].run, runBefore, 'Failed drill must not leak bank() run reset');
    assert.equal(s.ledger.length, ledgerLen, 'Failed drill must not leak bank() ledger entry');

    // Banking streak CAN fund a drill when raw coins alone aren't enough
    const feed = C.bill(o.roster.length, o);
    const drillCost = C.drillCost(o);
    o.coins = 2 * feed + drillCost - 5; // 5 short without banking (run=2 pays 18)
    C.transact(s, { type: 'lock', plan: { bird: b1, bank: [b1], drill: { bird: b2, skill: 0 } } });
    assert.equal(s.phase, 'lineup');
    assert.equal(s.birds[b2].drill[0], 1);
  });

  await runCase('core-sim', 'engine C.int() bounds, rename/decor/pin/eggPlan/list strict typing & related pair rejection', () => {
    const s = C.create('Strict-Typing');
    const o = s.owners[0];
    const [henId, rooId] = o.roster;

    // C.int bounds
    assert.throws(() => C.int(s, 0, 'zero'));
    assert.throws(() => C.int(s, -5, 'neg'));
    assert.throws(() => C.int(s, 4294967297, 'huge'));
    const v = C.int(s, 10, 'ok');
    assert.ok(Number.isInteger(v) && v >= 0 && v < 10);

    // rename: undefined/null name does not become "undefined"/"null"; invalid crest/scarf rejected atomically
    const origFarm = o.farm;
    const origCrest = o.crest;
    assert.throws(() => C.transact(s, { type: 'rename', name: undefined }));
    assert.throws(() => C.transact(s, { type: 'rename', name: 'Valid Farm', crest: -1 }));
    assert.throws(() => C.transact(s, { type: 'rename', name: 'Valid Farm', crest: 1.5 }));
    assert.throws(() => C.transact(s, { type: 'rename', name: 'Valid Farm', crest: NaN }));
    assert.throws(() => C.transact(s, { type: 'rename', id: String(henId), name: 'Cluck' }));
    assert.throws(() => C.transact(s, { type: 'rename', name: 'Changed', crest: 2, scarf: 999 }));
    assert.equal(o.farm, origFarm, 'Invalid scarf must not mutate farm name');
    assert.equal(o.crest, origCrest, 'Invalid scarf must not mutate crest');

    // pin rejects string ID
    assert.throws(() => C.transact(s, { type: 'pin', bird: String(henId) }));

    // eggPlan rejects string IDs, non-array pair, and related parents
    assert.throws(() => C.transact(s, { type: 'eggPlan', pair: [String(henId), String(rooId)], breed: 0 }));
    assert.throws(() => C.transact(s, { type: 'eggPlan', pair: 'bad', breed: 0 }), err => !(err instanceof TypeError));
    // Make roo a child of hen -> related pair must be rejected
    const sRel = C.create('Related-EggPlan');
    const [hId, rId] = sRel.owners[0].roster;
    sRel.birds[rId].parents = [hId, 99999];
    assert.throws(() => C.transact(sRel, { type: 'eggPlan', pair: [hId, rId], breed: 0 }));

    // decor & list reject string IDs
    const sSell = C.create('Sell-Phase');
    sSell.phase = 'sell';
    sSell.owners[0].coins = 500;
    assert.throws(() => C.transact(sSell, { type: 'decor', item: '0' }));
    assert.throws(() => C.transact(sSell, { type: 'list', list: { bird: String(sSell.owners[0].roster[0]), reserve: 60 } }));

    // transact non-object cmd rejected cleanly
    assert.throws(() => C.transact(s, null), err => !(err instanceof TypeError));
  });

  await runCase('core-sim', 'cup utcDate invalid rejection, corrupt JSON self-heal, midnight summary preservation', () => {
    assert.throws(() => C.cup.utcDate('invalid'), /invalid/i);

    // Corrupt localStorage JSON must not permanently poison writes
    const mem = new Map([['ctl-daily-cup-v1', '{not valid json!!!']]);
    const mockLS = {
      getItem: k => (mem.has(k) ? mem.get(k) : null),
      setItem: (k, v) => mem.set(k, String(v)),
      removeItem: k => mem.delete(k),
    };
    let fakeNow = Date.UTC(2026, 6, 10, 23, 55, 0);
    class FakeDate extends Date {
      constructor(...args) { super(...(args.length ? args : [fakeNow])); }
      static now() { return fakeNow; }
    }
    const popEl = {
      open: false,
      innerHTML: '',
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      querySelector: () => null,
      querySelectorAll: () => [],
      contains: () => false,
      showModal() { this.open = true; },
      close() { this.open = false; },
    };
    const cupSb = loadSandbox(
      ['engine.js', 'dynasty.js', 'homestead.js', 'icons.js', 'art.js', 'birds.js', 'market.js', 'planner.js', 'storage.js', 'ui.js', 'cup.js'],
      {
        Date: FakeDate,
        localStorage: mockLS,
        document: {
          hidden: false,
          getElementById: id => (id === 'popup' ? popEl : null),
          querySelector: () => null,
        },
        navigator: {},
      }
    );
    cupSb.CTL.chicken = () => '<img class="chicken">';
    cupSb.CTL.crest = () => '<svg></svg>';
    cupSb.CTL.arena = { markup: () => '<div></div>' };
    cupSb.CTL.racing = { still: () => '<div></div>' };
    cupSb.CTL.ui.prefs = { instant: true };
    cupSb.CTL.ui.dialog = (_t, html) => { popEl.innerHTML = html; popEl.open = true; };
    cupSb.CTL.ui.toast = () => {};
    cupSb.CTL.ui.render = () => {};
    cupSb.CTL.ui.syncScene = () => {};
    const rides = [];
    cupSb.CTL.carried = { show: spec => rides.push(spec) };
    cupSb.CTL.ui.openCup();
    // Play all 3 fixtures to reach summary on 2026-07-10
    for (let r = 0; r < 3; r++) {
      cupSb.CTL.ui.cupAction('pick', r);
      cupSb.CTL.ui.cupAction('tactic', -1);
      cupSb.CTL.ui.cupAction('run');
      cupSb.CTL.ui.cupAction('next');
    }
    assert.ok(popEl.innerHTML.includes('CTL2|2026-07-10|'), 'Summary should contain 2026-07-10 share card');
    assert.ok(rides.length === 1 && rides[0].win.length === 1 && rides[0].beaten.length && rides[0].line.includes('2026-07-10'), 'The Cup ends with one ride home');
    // Verify corrupt JSON healed and wrote valid JSON back to localStorage
    const saved = JSON.parse(mem.get('ctl-daily-cup-v1'));
    assert.ok(saved.days['2026-07-10'], 'Self-healed storage should persist 2026-07-10 run');

    // Cross UTC midnight to 2026-07-11: clicking mode:play must NOT wipe the summary
    fakeNow = Date.UTC(2026, 6, 11, 0, 5, 0);
    cupSb.CTL.ui.cupAction('mode', 'play');
    assert.ok(popEl.innerHTML.includes('CTL2|2026-07-10|'), 'Crossing midnight must preserve active summary');
    // Reopening Daily Cup rotates cleanly to 2026-07-11
    cupSb.CTL.ui.openCup();
    assert.ok(popEl.innerHTML.includes('2026-07-11'), 'Reopening Daily Cup after midnight should rotate to new UTC day');
  });

  await runCase('core-sim', 'social spar NaN/invalid stats rejection & exportReplay guestBirds fallback', () => {
    const s = C.create('Social-Regress');
    const mine = s.birds[s.owners[0].roster[0]];
    assert.throws(() => C.social.spar(mine, { name: 'Bad', base: [NaN, 5, 5], drill: [0, 0, 0] }, 0));
    assert.throws(() => C.social.spar(mine, { name: 'BadSum', base: [8, 8, 8], drill: [0, 0, 0] }, 0));
    assert.throws(() => C.social.spar(mine, { name: 'BadDrill', base: [5, 5, 5], drill: [2, 2, 0] }, 0));

    // exportReplay using guestBirds (birds not in s.birds)
    const circuitMatch = C.circuit.race(s, { stage: 0, runner: C.circuit.runners(s)[0].id, call: 0, signal: 0 });
    const code = C.social.exportReplay(circuitMatch, s);
    const decoded = C.social.importReplay(code);
    assert.equal(decoded.course, circuitMatch.course);
    assert.equal(decoded.birds[1].name, circuitMatch.guestBirds[1].name);
    assert.equal(decoded.birds[1].breed, circuitMatch.guestBirds[1].breed);
  });

  await runCase('core-sim', 'planner aiWhistle minimal state, modes swapOwnerDiv guard, circuit & duel guards', () => {
    const birdA = { id: 1, base: [5, 5, 5], drill: [0, 0, 0], pep: 4, run: 0, breed: 0 };
    const birdB = { id: 2, base: [5, 5, 5], drill: [0, 0, 0], pep: 4, run: 0, breed: 0 };
    const w = C.aiWhistle({ season: 1, day: 1 }, { id: 1, style: 0, risk: 50 }, birdA, birdB, 0, 1);
    assert.ok(w >= -1 && w <= 2, 'aiWhistle should work with tomorrowIndex even when s.birds is absent');

    // modes swapOwnerDiv safe when owner 0 is missing from oldDiv
    const sM = C.create('Modes-Swap');
    const oldDiv = sM.owners[0].div;
    sM.divisions[oldDiv] = sM.divisions[oldDiv].filter(id => id !== 0);
    assert.doesNotThrow(() => C.modes.applyStart(sM, 'crown'));
    assert.ok(!('-1' in sM.divisions[oldDiv]), 'swapOwnerDiv must never write index -1');

    // circuit null & feathers([0])
    const sC = C.create('Circuit-Guard');
    assert.throws(() => C.circuit.race(sC, null), err => !(err instanceof TypeError));
    assert.equal(C.circuit.feathers(null), 0);
    assert.equal(C.circuit.feathers([0]), 0);
    assert.equal(C.circuit.feathers([1, 3, 7]), 6);

    // duel resolve tampered _pick
    const d = C.duel.create('Duel-Regress');
    const c0 = C.duel.choices(d)[0];
    C.duel.lock(d, { runner: c0.id, call: 0, signal: 0 });
    d._pick.runner = 999999;
    const c1 = C.duel.choices(d)[0];
    assert.throws(() => C.duel.lock(d, { runner: c1.id, call: 0, signal: 0 }), /Invalid duel bird/i);
  });

  // =========================================================================
  // 2. UI-ROUTING REGRESSIONS
  // =========================================================================
  await runCase('ui-routing', 'a11y focus trap: inert/hidden/closed-details, queued close race, Shift+Tab on dialog, data-do fallback', () => {
    let activeEl = null;
    const makeEl = (tag, props = {}) => {
      const listeners = {};
      const el = {
        tagName: tag.toUpperCase(),
        disabled: false,
        hidden: false,
        inert: false,
        isConnected: true,
        open: false,
        style: {},
        dataset: props.dataset || {},
        attrs: { ...(props.attrs || {}) },
        children: [],
        parentNode: null,
        getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
        addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
        dispatch(type, evt = {}) { (listeners[type] || []).forEach(fn => fn(evt)); },
        contains(node) {
          let cur = node;
          while (cur) { if (cur === this) return true; cur = cur.parentNode; }
          return false;
        },
        focus() { activeEl = this; },
        querySelectorAll() {
          const out = [];
          const walk = n => {
            for (const c of n.children) {
              if (['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY'].includes(c.tagName)) out.push(c);
              walk(c);
            }
          };
          walk(this);
          return out;
        },
        ...props,
      };
      return el;
    };
    const append = (p, c) => { c.parentNode = p; p.children.push(c); return c; };

    const body = makeEl('body');
    const opener = append(body, makeEl('button', { dataset: { do: 'openBook' } }));
    const replacementOpener = append(body, makeEl('button', { dataset: { do: 'openBook' } }));
    const dialog = append(body, makeEl('dialog', {
      showModal() { this.open = true; },
      close() { this.open = false; },
    }));
    const btnOk = append(dialog, makeEl('button', { id: 'ok' }));
    const inertWrap = append(dialog, makeEl('div', { inert: true }));
    const btnInert = append(inertWrap, makeEl('button', { id: 'inertBtn' }));
    const closedDet = append(dialog, makeEl('details', { open: false }));
    const detSummary = append(closedDet, makeEl('summary', { id: 'sum' }));
    const detHiddenBtn = append(closedDet, makeEl('button', { id: 'insideClosed' }));
    const btnLast = append(dialog, makeEl('button', { id: 'last' }));

    const doc = {
      body,
      get activeElement() { return activeEl; },
      querySelectorAll(sel) {
        if (sel === '[data-do]') return [opener, replacementOpener].filter(x => x.isConnected);
        return [];
      },
      getElementById: () => null,
      createElement: t => makeEl(t),
    };
    const sb = loadSandbox(['a11y.js'], { document: doc });
    const a11y = sb.CTL.a11y;
    a11y.bind(dialog);

    // 1. getFocusable filters out inert subtree and non-summary inside closed <details>
    const focusables = a11y.getFocusable(dialog);
    assert.deepEqual(Array.from(focusables, x => x.id), ['ok', 'sum', 'last']);
    assert.ok(!focusables.includes(btnInert));
    assert.ok(!focusables.includes(detHiddenBtn));

    // 2. Capture opener on showModal; stale queued close while dialog.open === true must NOT steal focus
    activeEl = opener;
    dialog.showModal();
    activeEl = btnOk;
    dialog.dispatch('close'); // dialog.open is still true!
    assert.equal(activeEl, btnOk, 'Stale queued close while dialog.open===true must not steal focus');

    // 3. Shift+Tab when activeElement === dialog wraps to last focusable
    activeEl = dialog;
    let prevented = false;
    dialog.dispatch('keydown', { key: 'Tab', shiftKey: true, preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(activeEl, btnLast);

    // 4. Real close restores focus via [data-do] fallback when original opener was detached by re-render
    opener.isConnected = false;
    dialog.close();
    dialog.dispatch('close');
    assert.equal(activeEl, replacementOpener, 'restoreOpener should fall back to replacement [data-do] element');
  });

  await runCase('ui-routing', '0-bird, 1-bird, pruned legacyChick, ceremony hatchRibbons opts, story regex metacharacters', () => {
    const sb = loadSandbox([
      'engine.js', 'dynasty.js', 'homestead.js', 'birds.js', 'market.js', 'planner.js', 'storage.js',
      'pull.js', 'icons.js', 'art.js', 'ui.js', 'views.js',
      'scorecard.js', 'scorecard-ui.js', 'coaching.js', 'farm-book.js',
      'homestead-ui.js', 'story.js', 'ceremony.js', 'commentary.js',
    ]);
    const U = sb.CTL.ui;
    const sc = sb.CTL.create('Edge-UI-Test');
    U.s = sc;
    U.icon = () => '<svg></svg>';
    sb.CTL.chicken = () => '<img class="chicken">';
    sb.CTL.viewer = () => '';
    sb.CTL.itemIcon = () => '<svg></svg>';
    sb.CTL.crest = () => '<svg></svg>';

    // 1. 0-bird edge state across UI helpers
    const s0 = sb.CTL.create('Zero-Bird');
    s0.owners[0].roster = [];
    U.s = s0;
    U.plan = { bird: undefined, bank: [] };
    U.egg = 0;
    U.retire = [];
    U.prefs = { calm: true };
    U.dialog = () => {};
    U.olympics = { shortcut: () => '' };
    U.olympicEvents = [{}, {}, {}, {}, {}];
    U.place = () => '';
    U.pickPair = U.pickPair || (() => {});
    sb.CTL.trackArt = { venue: () => ({ draw: () => ({ toDataURL: () => '' }) }) };
    sb.document = { querySelector: () => null };
    assert.doesNotThrow(() => U.yardHeats());
    assert.doesNotThrow(() => U.yard());
    assert.doesNotThrow(() => U.story({ id: 1, title: 'T', text: 'X', season: 1, day: 1, owner: -1 }));
    assert.ok(!U.story({ id: 1, title: 'T', text: 'X', season: 1, day: 1, owner: -1 }).includes('owner:-1'));
    assert.doesNotThrow(() => U.market());
    assert.doesNotThrow(() => U.nest());
    assert.doesNotThrow(() => U.desk(3)); // lineage with 0 birds
    assert.doesNotThrow(() => U.desk(4)); // cup with 0 birds
    assert.doesNotThrow(() => U.desk(999)); // out-of-bounds desk index
    assert.doesNotThrow(() => U.signals()); // out-of-phase signals
    assert.doesNotThrow(() => U.scout());
    assert.equal(sb.CTL.analyseRace(s0, null), null);

    // 2. 1-bird edge state in U.train(b)
    const s1 = sb.CTL.create('One-Bird');
    s1.owners[0].roster = [s1.owners[0].roster[0]];
    U.s = s1;
    U.plan = { bird: s1.owners[0].roster[0], bank: [] };
    const trainHtml = U.train(s1.birds[s1.owners[0].roster[0]]);
    assert.ok(trainHtml.includes('Need a second racer'), '1-bird train() must warn and disable drills');

    // 3. Pruned legacyChick in U.profile(b)
    const sPruned = sb.CTL.create('Pruned-Chick');
    U.s = sPruned;
    const b0 = sPruned.birds[sPruned.owners[0].roster[0]];
    b0.legacyChick = 999999; // pruned ID not in s.birds
    const prof = U.profile(b0);
    assert.ok(prof.includes('Heritage chick · a past bird'), 'Pruned legacyChick should render plain fallback words');

    // 4. ceremony.hatch honors explicit opts flags (discovery/legendary/marketStar/heritage)
    const h1 = sb.CTL.ceremony.hatch(b0, { state: sPruned, discovery: true, legendary: true, marketStar: true, heritage: true, instant: true });
    assert.deepEqual(Array.from(h1.ribbons, r => r.key), ['discovery', 'legendary', 'star', 'heritage']);

    // 5. story.js regex escaping: bird named "..." must NOT match arbitrary prose like "abc"
    const sStory = sb.CTL.create('Story-Regex');
    U.s = sStory;
    const rBird = sStory.birds[sStory.owners[0].roster[0]];
    rBird.name = '...';
    const html = sb.CTL.story.frontPage([{
      id: 99, season: 1, day: 1, owner: 0,
      title: 'Morning Report',
      text: 'The yard stayed calm and sunny all morning',
    }], sStory);
    assert.ok(!html.includes('bird:' + rBird.id), 'Regex-metacharacter bird name "..." must not match unrelated prose');
  });

  await runCase('ui-routing', 'app.js & hotkeys.js #carnival a11y bind, speed .dial preserve, ?seed + #hash parse', () => {
    const appSrc = readGameFile('game/app.js');
    const hkSrc = readGameFile('game/hotkeys.js');
    assert.ok(appSrc.includes('C.a11y?.bind?.(carnival)'), 'app.js must bind C.a11y on #carnival');
    assert.ok(appSrc.includes("querySelector('.dial')"), 'app.js case speed must preserve .dial child markup');
    assert.ok(appSrc.includes('parseChallengeUrl?.(location.hash)||C.social?.parseChallengeUrl?.(location.search)'), 'boot() must check both hash and search');
    assert.ok(hkSrc.includes("getElementById('carnival')"), 'hotkeys.js must gate on #carnival.open');
  });

  // =========================================================================
  // 3. MINIGAMES REGRESSIONS
  // =========================================================================
  await runCase('minigames', 'all 5 Olympic validators check seasonReport, 80-char name cap, and live===undefined', () => {
    const events = [
      { key: 'worms', mod: C.worms },
      { key: 'flight', mod: C.flight },
      { key: 'obstacles', mod: C.obstacles },
      { key: 'relayRace', mod: C.relayRace },
      { key: 'tug', mod: C.tug },
    ];
    for (const { key, mod } of events) {
      // 1. Corrupt s.seasonReport[key] must fail validation
      const sBad = C.create('Oly-Report-' + key);
      sBad.seasonReport = { season: 1, [key]: { bad: true } };
      assert.throws(() => mod.validate(sBad), `${key}.validate must reject corrupt seasonReport.${key}`);

      // 2. Non-live record with live: false must be rejected
      const sLive = C.create('Oly-Live-' + key);
      sLive.board = { [key]: { live: false } };
      assert.throws(() => mod.validate(sLive), `${key}.validate must reject live:false`);

      // 3. Verify 80-char limit (not 64) in validator source
      const fileMap = {
        worms: 'game/worms.js',
        flight: 'game/flight.js',
        obstacles: 'game/obstacle-course.js',
        relayRace: 'game/relay-race.js',
        tug: 'game/tug-of-war.js',
      };
      const src = readGameFile(fileMap[key]);
      assert.ok(src.includes('<=80') || src.includes('<= 80'), `${fileMap[key]} must allow up to 80-char names`);
    }
  });

  await runCase('minigames', 'medals.validate rejects earned:[null] cleanly; the field handles null C.ui.s', () => {
    const s = C.create('Medals-Null');
    const bId = s.owners[0].roster[0];
    C.transact(s, { type: 'medalEnter', key: 'worms', season: s.season, ids: [bId] });
    C.transact(s, { type: 'medalFinish', key: 'worms', season: s.season, round: 0, tape: { auto: [true], moves: [] } });
    C.medals.validate(s); // valid before tampering
    s.board.worms.live.earned = [null];
    assert.throws(
      () => C.medals.validate(s),
      err => !(err instanceof TypeError),
      'medals.validate must not throw raw TypeError on earned:[null]'
    );

    // The title screen has no save, and the field asks the studio who wears what.
    assert.ok(readGameFile('game/studio.js').includes('C.ui?.s?.owners?.[owner]?.scarf') && readGameFile('game/mown-field.js').includes('S.likeness(b)'),
      'studio.js likeness() must optional-chain C.ui.s for Title-screen Carnival');
  });

  await runCase('minigames', 'carnival-ui Tab pass-through, !p.auto release, ids guard, grounds & coach U.stale guards', () => {
    const cvSrc = readGameFile('game/carnival-ui.js');
    assert.ok(cvSrc.includes("e.key==='Tab'") || cvSrc.includes("e.key === 'Tab'"), 'carnival-ui must allow Tab to reach C.a11y focus trap');
    assert.ok(cvSrc.includes('C.a11y?.bind?.(dialog)'), 'carnival-ui must bind C.a11y on dialog');
    assert.ok(cvSrc.includes('!p.auto'), 'carnival-ui release() must not corrupt CPU auto seats');
    assert.ok(cvSrc.includes('if(ids)'), 'carnival-ui open() must guard omitted ids');

    const grSrc = readGameFile('game/grounds.js');
    assert.ok(grSrc.includes('U.s&&field?.isConnected') || grSrc.includes('U.s && field?.isConnected'), 'grounds.js must guard U.s === null on #popup close');
    assert.ok(grSrc.includes('U.carnival?.active?.()'), 'grounds.js must pause when #carnival is open');

    for (const f of ['worm-coach.js', 'flight-coach.js', 'obstacle-coach.js', 'relay-coach.js', 'tug-coach.js']) {
      const cSrc = readGameFile('game/' + f);
      assert.ok(cSrc.includes('U.stale'), `game/${f} must guard U.stale`);
    }
  });

  // =========================================================================
  // 4. RENDER-WORLD REGRESSIONS
  // =========================================================================
  await runCase('render-world', 'icons.hudSymbol XSS attribute escaping & size sanitization', () => {
    const sb = loadSandbox(['icons.js']);
    const out1 = sb.CTL.hudSymbol('trophy', '18" onload="alert(1)', 'x" onmouseover="alert(1)');
    assert.ok(!out1.includes('onload="alert'), 'hudSymbol must sanitize non-numeric size');
    assert.ok(!out1.includes('onmouseover="alert'), 'hudSymbol must escape class attribute');
    assert.ok(out1.includes('width="18" height="18"'), 'Invalid size should fall back to 18');
    assert.ok(out1.includes('&quot;'), 'Quotes in class must be entity-escaped');

    const out2 = sb.CTL.hudSymbol('<img src=x>', NaN, 'a<b');
    assert.ok(out2.includes('data-glyph="&lt;img src=x&gt;"'), 'data-glyph must be escaped');
    assert.ok(out2.includes('class="ico a&lt;b"'), 'class must be escaped');
  });

  await runCase('render-world', 'pixels, effect-art, league-art (digits 8/9 & negative loss), sdf, league-motion, county-model, birds, race-effects', () => {
    // 1. SDF collinear axes & zero-size / null-ctx render
    const sdfSb = loadSandbox(['sdf.js'], {
      document: { createElement: () => ({ width: 0, height: 0, getContext: () => null }) },
    });
    const [ax, ay, az] = sdfSb.CTL.sdf.axes([0, 1, 0], [0, 1, 0]);
    for (const v of [...ax, ...ay, ...az]) assert.ok(Number.isFinite(v), 'Collinear SDF axes must remain finite');
    assert.doesNotThrow(() => sdfSb.CTL.sdf.render({ parts: [] }, { size: 0 }));

    // 2. league-motion travel() clamping & call() guards
    const lmSb = loadSandbox(['engine.js', 'dynasty.js', 'homestead.js', 'birds.js', 'league-motion.js']);
    const sampleM = { course: 0, a: 0, b: 1, wa: 0, wb: -1, signal: 99, rivalSignal: 0, p: [50, 50, 50], rolls: [40, 40, 40], runs: [0, 0] };
    assert.ok(Number.isFinite(lmSb.CTL.leagueMotion.travel(sampleM, 0, 0, true, -0.5, 0, { style: 'sprint' })));
    assert.ok(Number.isFinite(lmSb.CTL.leagueMotion.travel(sampleM, 0, 0, true, 1.5, 0, { style: 'sprint' })));
    assert.doesNotThrow(() => lmSb.CTL.leagueMotion.call(sampleM, 0, 0, null));

    // 3. birds.pairError null parents guard
    const sPair = C.create('Pair-Null');
    assert.equal(typeof C.pairError(sPair, sPair.owners[0], 99999, 88888), 'string');

    // 4. league-art digits 8 & 9 and negative losses guard
    const laSrc = readGameFile('game/league-art.js');
    assert.ok(laSrc.includes("8:['111','101','111','101','111']"), 'league-art must define digit 8');
    assert.ok(laSrc.includes("9:['111','101','111','001','111']"), 'league-art must define digit 9');
    assert.ok(laSrc.includes('Math.max(0,played-wins)'), 'league-art record() must clamp negative losses to 0');

    // 5. county.js suspend() calls C.grounds?.mount?.() & arena.js sfx() guards hidden/interrupted/onended/Coast
    const ctSrc = readGameFile('game/county.js');
    assert.ok(ctSrc.includes('C.grounds?.mount?.()'), 'county.js suspend() must call C.grounds?.mount?.()');
    const arSrc = readGameFile('game/arena.js');
    assert.ok(arSrc.includes('document.hidden'), 'arena.js must check document.hidden');
    assert.ok(arSrc.includes("'interrupted'"), 'arena.js must handle iOS Safari interrupted AudioContext state');

    // 6. race-effects.js active() fallback passes heat & win counts for Clockwork/Crystal CLR1 replays
    const reSrc = readGameFile('game/race-effects.js');
    assert.ok(reSrc.includes('C.signatureActive(b,c.heats[heat],c.ground,m.energy?.[lane]??b.pep,heat,lane?m.wb:m.wa,lane?m.wa:m.wb)'),
      'race-effects.js active() fallback must pass heat and win counts');

    // 7. items.js KNOWN Set & county-model decor guard & world.js ry<=0 guard
    const itSrc = readGameFile('game/items.js');
    assert.ok(itSrc.includes('KNOWN'), 'items.js must bound cache to known keys');
    const cmSrc = readGameFile('game/county-model.js');
    assert.ok(cmSrc.includes('owner?.decor||[]'), 'county-model decor() must guard undefined owner/decor');
    const wSrc = readGameFile('game/world.js');
    assert.ok(wSrc.includes('if(ry<=0)return'), 'world.js ring() must guard ry <= 0');
  });

  // =========================================================================
  // 5. OPENING-AUDIO REGRESSIONS
  // =========================================================================
  await runCase('opening-audio', 'score.js volume clamp <=1 on race 100/100, NaN prefs, headless safety', () => {
    const seenVolumes = [];
    class MockAudio {
      constructor() {
        this._vol = 1;
        this.paused = true;
        this.loop = false;
        this.preload = 'none';
        this.readyState = 1;
        this.currentTime = 0;
        this.duration = 30;
      }
      get volume() { return this._vol; }
      set volume(v) {
        if (!Number.isFinite(v) || v < 0 || v > 1) throw new RangeError('IndexSizeError: volume out of [0,1]: ' + v);
        this._vol = v;
        seenVolumes.push(v);
      }
      play() { this.paused = false; return Promise.resolve(); }
      pause() { this.paused = true; }
      removeAttribute() {}
      load() {}
    }
    const sb = loadSandbox(['score.js'], {
      Audio: MockAudio,
      location: { protocol: 'file:' },
      CTL: {
        ui: { prefs: { mute: false, music: true, ambience: true, musicVolume: 100, ambienceVolume: 100, crowd: 100 } },
        soundscape: { sync() {}, context() { return null; } },
      },
    });
    sb.CTL.score.select('race');
    const desc = sb.CTL.score.describe();
    assert.ok(seenVolumes.length > 0, 'Expected Audio.volume assignments');
    assert.ok(desc.ambience && desc.ambience.volume <= 1 && desc.ambience.volume >= 0,
      `Expected ambience.volume in [0,1], got ${desc.ambience?.volume}`);
    sb.CTL.ui.prefs.ambienceVolume = NaN;
    sb.CTL.ui.prefs.musicVolume = NaN;
    assert.doesNotThrow(() => sb.CTL.score.sync());
    const descNaN = sb.CTL.score.describe();
    assert.ok(!descNaN.music || descNaN.music.volume === 0);
    assert.ok(!descNaN.ambience || descNaN.ambience.volume === 0);
  });

  await runCase('opening-audio', 'signature-audio.js invalid hatch breed returns null & valid breeds 1..15 return finite PCM', () => {
    const sb = loadSandbox(['signature-audio.js'], {
      CTL: { ui: { prefs: { mute: false, birds: 85, ambienceVolume: 39 } } },
    });
    assert.equal(sb.CTL.signatureAudio.samples(0, 'hatch'), null, 'Breed 0 hatch must return null');
    assert.equal(sb.CTL.signatureAudio.samples(16, 'hatch'), null, 'Breed 16 hatch must return null');
    assert.equal(sb.CTL.signatureAudio.samples(-1, 'hatch'), null, 'Breed -1 hatch must return null');
    for (let breed = 1; breed <= 15; breed++) {
      const pcm = sb.CTL.signatureAudio.samples(breed, 'hatch');
      assert.ok(pcm && pcm.length > 0, `Breed ${breed} hatch should return non-empty PCM`);
      for (let i = 0; i < pcm.length; i++) {
        assert.ok(Number.isFinite(pcm[i]), `Breed ${breed} PCM sample ${i} must be finite`);
      }
    }
  });

  await runCase('opening-audio', 'olympic-audio, league-audio, soundscape, opening, ambience headless & edge guards', () => {
    const sb = loadSandbox(['soundscape.js', 'league-audio.js', 'olympic-audio.js'], {
      CTL: { ui: { prefs: { mute: false, sfx: true, sfxVolume: 70 } } },
    });
    assert.doesNotThrow(() => sb.CTL.soundscape.sync());
    assert.doesNotThrow(() => sb.CTL.soundscape.stinger('win'));
    const tl = sb.CTL.olympicAudio.timeline('worms', [], 1000);
    assert.doesNotThrow(() => tl.stop());
    assert.doesNotThrow(() => sb.CTL.olympicAudio.mix([], 0.5, { mute: false, sfx: NaN, birds: NaN }, 1));

    const ssSrc = readGameFile('game/soundscape.js');
    assert.ok(ssSrc.includes("'interrupted'"), 'soundscape.js must resume interrupted AudioContext');
    const opSrc = readGameFile('game/opening.js');
    assert.ok(opSrc.includes('prefers-reduced-motion') && opSrc.includes("classList.contains('calm')") && opSrc.includes('setTimeout(cleanup'),
      'opening.js must guard .daylight for calm & reduced-motion with fallback cleanup timer');
    const amSrc = readGameFile('game/ambience.js');
    assert.ok(amSrc.includes('fastGfx'), 'ambience.js must respect U.prefs.fastGfx');
  });

  // =========================================================================
  // 6. CSS-INFRA REGRESSIONS
  // =========================================================================
  await runCase('css-infra', 'all 50 game/*.css balanced syntax, existing relative url(...) assets, and critical a11y/layout rules', () => {
    const cssDir = path.join(root, 'game');
    const cssFiles = fs.readdirSync(cssDir).filter(f => f.endsWith('.css')).sort();
    assert.equal(cssFiles.length, 50, `Expected 50 CSS files, found ${cssFiles.length}`);

    for (const file of cssFiles) {
      const text = fs.readFileSync(path.join(cssDir, file), 'utf8');
      // Strip /* ... */ comments and check balanced braces
      const stripped = text.replace(/\/\*[\s\S]*?\*\//g, '');
      assert.ok(!stripped.includes('/*'), `Unclosed comment in game/${file}`);
      let depth = 0;
      for (const ch of stripped) {
        if (ch === '{') depth++;
        else if (ch === '}') depth--;
        assert.ok(depth >= 0, `Extra closing brace in game/${file}`);
      }
      assert.equal(depth, 0, `Unclosed brace in game/${file}`);

      // Verify all non-data relative url(...) targets exist on disk
      for (const m of stripped.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
        const ref = m[2].trim();
        if (ref.startsWith('data:') || ref.startsWith('#')) continue;
        assert.ok(!/^(?:https?:)?\/\//.test(ref), `External URL in game/${file}: ${ref}`);
        const cleanRef = ref.split('?')[0].split('#')[0];
        const target = path.resolve(cssDir, cleanRef);
        assert.ok(fs.existsSync(target), `Missing CSS asset in game/${file}: ${ref} -> ${target}`);
      }
    }

    // Specific P1/P2 CSS regression assertions
    const openingCss = readGameFile('game/opening.css');
    assert.ok(/body\.calm\s+\.daylight\s*\{[^}]*display\s*:\s*none/.test(openingCss), 'opening.css must hide .daylight under body.calm');

    const quickCss = readGameFile('game/quick.css');
    assert.ok(!quickCss.includes('top:-12px'), 'quick.css must not reintroduce broken top:-12px header hack');

    const ifaceCss = readGameFile('game/interface.css');
    assert.ok(!/\.arena-shell\s+\.arena-controls\s+button:focus-visible[^{]*\{[^}]*#ffea8a/i.test(ifaceCss),
      'interface.css must not apply low-contrast #ffea8a focus ring to light-parchment .arena-controls');

    const compactCss = readGameFile('game/compact.css');
    assert.ok(compactCss.includes('28px'), 'compact.css must preserve 28px right padding on .parentPick select');

    const plannerCss = readGameFile('game/planner-ui.css');
    const socialCss = readGameFile('game/social.css');
    assert.ok(plannerCss.includes('forced-colors:none') || plannerCss.includes('forced-colors: none'),
      'planner-ui.css must guard custom select caret in forced-colors media query');
    assert.ok(socialCss.includes('forced-colors:none') || socialCss.includes('forced-colors: none'),
      'social.css must guard custom select caret in forced-colors media query');

    // game.css stops all movement for the yard and top bar as well.
    for (const f of ['game.css', 'finish.css', 'carnival.css']) {
      const s = readGameFile('game/' + f);
      assert.ok(s.includes('prefers-reduced-motion'), `game/${f} must include prefers-reduced-motion rule`);
      assert.ok(s.includes('.calm'), `game/${f} must include body.calm rule`);
    }
  });

  // =========================================================================
  // 7. POST-MILESTONES 2/3/4 REVIEW REGRESSIONS (WAVE 1 — 14 FIXES)
  // =========================================================================
  await runCase('render-world', 'arena.js planHeats uses +6 callRules whistle, resetWin/winKey across slots, freeze clears anim.idle', () => {
    const sb = loadSandbox([
      'engine.js', 'dynasty.js', 'homestead.js', 'pull.js', 'icons.js', 'art.js',
      'birds.js', 'market.js', 'planner.js', 'storage.js', 'ui.js', 'views.js',
      'league-motion.js', 'league-audio.js', 'arena.js',
    ], {
      document: { hidden: false, addEventListener() {}, querySelector: () => null, getElementById: () => null },
      addEventListener() {},
    });
    const C2 = sb.CTL, U2 = C2.ui;
    const s = C2.create('Arena-Whistle6');
    C2.transact(s, { type: 'lock', plan: { bird: s.owners[0].roster[0], bank: [] } });
    U2.s = s;
    U2.slot = 1;
    U2.prefs = { calm: true, instant: true };
    U2.icon = () => '<svg></svg>';
    U2.traits = () => [];
    C2.chicken = () => '<img class="chicken">';
    C2.crest = () => '<svg></svg>';
    C2.racing = { warm() {}, paint() {}, still: () => '' };

    // Compare planDetails(coast=-1) vs planDetails(whistle=0): heat 1 skill must increase by C.callRules[C.RULES].whistle (+6), not +3
    const expectedWhistle = C2.callRules[C2.RULES].whistle;
    assert.equal(expectedWhistle, 6, 'Current ruleset whistle bonus should be 6');
    U2.tactic = -1;
    const coastHtml = U2.planDetails();
    U2.tactic = 0;
    const whistleHtml = U2.planDetails();
    // Extract the first heat's "mine vs theirs" numbers from planDetails
    const m0 = C2.matchOf(s.fixtures);
    const c = C2.courses[m0.course];
    const r = C2.opponent(m0);
    const a = s.birds[s.lineups[0].bird], b = s.birds[s.lineups[r].bird];
    const baseSkill = C2.skill(a, c.heats[0], c.ground, 0, -1, -1, b);
    const whistledSkill = C2.skill(a, c.heats[0], c.ground, 0, 0, -1, b) + expectedWhistle;
    const rivalSkill = C2.skill(b, c.heats[0], c.ground, 0, -1, 0, a);
    assert.ok(whistleHtml.includes(' · ' + whistledSkill + ' against ' + rivalSkill),
      `planDetails(0) must display whistled skill ${whistledSkill} against ${rivalSkill} (base ${baseSkill} + ${expectedWhistle})`);
    assert.ok(coastHtml.includes(' · ' + baseSkill + ' against '),
      `planDetails(-1) must display unboosted base skill ${baseSkill}`);
    assert.notEqual(coastHtml, whistleHtml);

    // resetWin exported on U; opened keyed by slot/seed/season/id; freeze clears anim.idle
    assert.equal(typeof U2.resetWin, 'function', 'arena.js must export U.resetWin');
    assert.doesNotThrow(() => U2.resetWin());
    const arSrc = readGameFile('game/arena.js');
    assert.ok(arSrc.includes('C.callRules[C.RULES].whistle'), 'arena.js planHeats must use C.callRules[C.RULES].whistle');
    assert.ok(arSrc.includes('[U.slot,U.s.seed,U.s.season,id].join') || arSrc.includes('[U.slot, U.s.seed, U.s.season, id].join'),
      'arena.js freshWin/opened must be keyed by slot, seed, season, and match id');
    assert.ok(arSrc.includes('if(anim?.idle)clearTimeout(anim.idle)') || arSrc.includes('if (anim?.idle) clearTimeout(anim.idle)'),
      'arena.js freeze() must clear anim.idle timeout');
  });

  await runCase('core-sim', 'pull.js eggCheck(s, retire), full vs coins priority, and rivalBird 2-season window', () => {
    const sb = loadSandbox([
      'engine.js', 'dynasty.js', 'homestead.js', 'pull.js',
      'birds.js', 'market.js', 'planner.js', 'storage.js',
    ]);
    const C2 = sb.CTL;

    // 1. eggCheck(s, retire): full coop with age-3 retiree clears full-coop blocker
    const s = C2.create('Pull-Retire');
    s.day = 8;
    s.phase = 'fair';
    const o = s.owners[0];
    o.coins = 500;
    // Fill all 3 perches with a 3rd bird aged 3
    const extra = C2.spawn(s, 0, 'hen', 'extra-retire');
    extra.age = 3;
    assert.equal(o.roster.length, o.slots, 'Coop must be full (3/3)');
    const blocked = C2.pull.eggCheck(s);
    assert.equal(blocked?.kind, 'full', 'Full coop without retire should report kind=full');
    assert.equal(C2.pull.eggCheck(s, [extra.id]), null, 'Passing eligible retiree must clear eggCheck blocker');

    // 2. eggCheck full vs coins priority: freeing a perch when coins are STILL below eggPrice must report kind=coins (fix: null)
    const sPoor = C2.create('Pull-Poor');
    sPoor.day = 8;
    sPoor.phase = 'fair';
    const oP = sPoor.owners[0];
    const extraP = C2.spawn(sPoor, 0, 'hen', 'extra-poor');
    const [hId, rId] = oP.roster;
    const price = C2.eggPrice(sPoor, oP, hId, rId);
    // Two racers and the chick to feed, with the third bird out in the pasture.
    const feed2 = 2 * C2.bill(3, { pasture: [0] });
    // Case A: coins too low even after freeing 1 perch -> kind: 'coins', fix: null
    oP.coins = feed2 + price - 10;
    const poorRes = C2.pull.eggCheck(sPoor);
    assert.equal(poorRes?.kind, 'coins', 'Insufficient coins even after freeing a perch must report kind=coins');
    assert.equal(poorRes?.fix, null, 'Coins blocker must not offer misleading pasture fix');
    // Case B: coins sufficient after freeing 1 perch -> kind: 'full', fix non-null
    oP.coins = feed2 + price + 5;
    const roomRes = C2.pull.eggCheck(sPoor);
    assert.equal(roomRes?.kind, 'full', 'Sufficient coins after freeing perch should keep kind=full');
    assert.ok(roomRes?.fix && roomRes.fix.type === 'move', 'Should offer one-press pasture fix when coins suffice');
    // The press it offers has to leave an egg that can hatch.
    C2.transact(sPoor, roomRes.fix);
    assert.equal(C2.pull.eggCheck(sPoor), null, 'The one-press fix must clear the way for the egg');

    // 3. rivalBird strictly filters to m.season >= s.season - 1
    const sRiv = C2.create('Pull-Rival-Window');
    const myBird = sRiv.owners[0].roster[0];
    const opp1 = sRiv.owners[1], opp2 = sRiv.owners[2];
    const oldBird = opp1.roster[0], recentBird = opp2.roster[0];
    sRiv.season = 4;
    sRiv.matches = [
      // Season 1 (too old for season 4!) — 3 losses
      { id: '1-1-0', season: 1, day: 1, course: 0, a: 0, b: 1, x: myBird, y: oldBird, heats: [1, 1, 0], score: 1, winner: 1 },
      { id: '1-2-0', season: 1, day: 2, course: 0, a: 0, b: 1, x: myBird, y: oldBird, heats: [1, 1, 0], score: 1, winner: 1 },
      { id: '1-3-0', season: 1, day: 3, course: 0, a: 0, b: 1, x: myBird, y: oldBird, heats: [1, 1, 0], score: 1, winner: 1 },
      // Season 3 (within last two seasons: >= 4 - 1 = 3) — 1 loss
      { id: '3-2-0', season: 3, day: 2, course: 0, a: 0, b: 2, x: myBird, y: recentBird, heats: [2, 2, 0], score: 1, winner: 2 },
    ];
    const riv = C2.pull.rivalBird(sRiv);
    assert.equal(riv?.id, recentBird, 'rivalBird must ignore Season 1 losses in Season 4 and pick Season 3 rival');
  });

  await runCase('ui-routing', 'Fair Night retirement keeps Hatch button, shut() labels, hotkeys b/d guards, single-escaped HUD title, calm grain hide', () => {
    const sb = loadSandbox([
      'engine.js', 'dynasty.js', 'homestead.js', 'pull.js', 'circuit.js',
      'icons.js', 'art.js', 'birds.js', 'market.js', 'planner.js', 'storage.js',
      'ui.js', 'views.js', 'journey.js', 'hotkeys.js',
    ]);
    const C2 = sb.CTL, U2 = C2.ui;
    const s = C2.create('UI-Wave1');
    s.welcome = true;
    s.owners[0].farm = "O'Malley & Sons";
    U2.s = s;
    U2.tab = 'yard';
    U2.plan = { bird: s.owners[0].roster[0], bank: [] };
    U2.egg = 0;
    U2.retire = [];
    U2.prefs = { calm: false, openAll: false };
    U2.icon = () => '<svg></svg>';
    U2.eggPicker = () => '';
    U2.place = (_sub, _t, action) => String(action);
    C2.chicken = () => '<img class="chicken">';
    C2.itemIcon = () => '<svg></svg>';
    C2.crest = () => '<svg></svg>';
    C2.countyModel = { towns: {} };
    C2.county = { navigation: () => '' };

    // 1. HUD head() must NOT double-escape farm name in title / aria-label
    const headHtml = U2.head();
    assert.ok(!headHtml.includes('&amp;#39;') && !headHtml.includes('&amp;amp;'),
      'HUD head() must not double-escape farm name in title/aria-label');
    assert.ok(headHtml.includes('O&#39;Malley &amp; Sons'), 'Farm name should be single-escaped');

    // 2. shut() gates circuit & daily under grounds and distinguishes book / desk / club / circuit / daily
    assert.equal(U2.shut('book', '0'), 'The Farm book opens on day 3.');
    assert.equal(U2.shut('desk', '0'), 'The Farm desk opens on day 3.');
    assert.equal(U2.shut('tab', 'club'), 'The Clubhouse opens on day 3.');
    assert.equal(U2.shut('circuit'), 'Legends Circuit opens on day 4.');
    assert.equal(U2.shut('daily'), 'Daily Cup opens on day 4.');
    assert.ok(!U2.dates().includes('data-do="circuit"'), 'dates() must hide Legends Circuit before grounds opens');

    // 3. menu() hides Scatter grain under calm: true (and shows it when calm: false)
    assert.ok(U2.menu().includes('data-do="grain"'), 'menu() should include Scatter grain when calm is false');
    U2.prefs.calm = true;
    assert.ok(!U2.menu().includes('data-do="grain"'), 'menu() must hide Scatter grain when calm is true');
    const appSrc = readGameFile('game/app.js');
    assert.ok(/case\s+'grain'\s*:\s*if\s*\(\s*U\.prefs\.calm\s*\)\s*return;/.test(appSrc),
      'app.js must guard case grain in calm mode');
    assert.ok(appSrc.includes('U.resetWin?.()'), 'app.js restore() must call U.resetWin?.()');

    // 4. hotkeys.js blocks b & d when gated (Day 1) or in quickGuest mode
    let bookOpened = 0, deskOpened = 0;
    U2.book = () => { bookOpened++; };
    U2.desk = () => { deskOpened++; };
    sb.document = {
      querySelector: () => null,
      querySelectorAll: () => [],
      getElementById: () => null,
    };
    const mkEvt = k => ({ key: k, altKey: false, ctrlKey: false, metaKey: false, target: null, preventDefault() {} });
    assert.equal(C2.hotkeys.handle(mkEvt('b')), false, 'Day 1 hotkey b must be blocked by shut()');
    assert.equal(C2.hotkeys.handle(mkEvt('d')), false, 'Day 1 hotkey d must be blocked by shut()');
    assert.equal(bookOpened, 0);
    assert.equal(deskOpened, 0);
    // Open all, but enable quickGuest -> still blocked
    U2.prefs.openAll = true;
    U2.quickGuest = true;
    assert.equal(C2.hotkeys.handle(mkEvt('b')), false, 'quickGuest hotkey b must be blocked');
    assert.equal(C2.hotkeys.handle(mkEvt('d')), false, 'quickGuest hotkey d must be blocked');
    // Disable quickGuest -> now allowed
    U2.quickGuest = false;
    assert.equal(C2.hotkeys.handle(mkEvt('b')), true, 'Unlocked non-guest hotkey b should open book');
    assert.equal(C2.hotkeys.handle(mkEvt('d')), true, 'Unlocked non-guest hotkey d should open desk');
    assert.equal(bookOpened, 1);
    assert.equal(deskOpened, 1);

    // 5. Fair Night retirement clears pairError and shows active fairEgg (Hatch) button instead of eggFix
    const sFair = C2.create('Fair-Retire-UI');
    sFair.day = 8;
    sFair.phase = 'fair';
    sFair.owners[0].coins = 500;
    const extra = C2.spawn(sFair, 0, 'hen', 'fair-extra');
    extra.age = 3;
    U2.s = sFair;
    U2.retire = [];
    const beforeRetireHtml = U2.nest();
    assert.ok(beforeRetireHtml.includes('data-do="eggFix"'), 'Full coop without retirement should show eggFix');
    U2.retire = [extra.id];
    const afterRetireHtml = U2.nest();
    assert.ok(afterRetireHtml.includes('data-do="fairEgg"') && !afterRetireHtml.includes('data-do="eggFix"'),
      'Retiring an age-3/4 bird must replace eggFix with active fairEgg Hatch button');
  });

  await runCase('render-world', 'cup.js CTL2 examples + CTL1 compat + async prepare/raceTime, barn-race view() cache invalidation, studio revokeObjectURL, social Watch race copy', () => {
    // 1. cup.js CTL2 error/placeholder while CTL1 parseCode/replayCode stays intact
    const badRes = C.cup.parseCode('not-a-code');
    assert.ok(!badRes.ok && badRes.error.includes('CTL2|'), `Expected CTL2 example in parseCode error, got: ${badRes.error}`);
    const sim = C.cup.simulateRun('2026-07-10', [{ birdIdx: 0, tactic: -1 }, { birdIdx: 1, tactic: -1 }, { birdIdx: 2, tactic: -1 }]);
    const ctl1Code = sim.code.replace(/^CTL2\|/, 'CTL1|');
    const rep1 = C.cup.replayCode(ctl1Code);
    assert.ok(rep1.ok && rep1.codeVersion === 'CTL1', 'CTL1 Daily Cup codes must remain 100% replayable');

    const cupSrc = readGameFile('game/cup.js');
    assert.ok(cupSrc.includes('C.racing?.prepare?.(fx.course, 0, 8)') || cupSrc.includes('C.racing?.prepare?.(fx.course,0,8)'),
      'cup.js must warm barn assets on lineup render');
    assert.ok(cupSrc.includes('Opening the gates…'), 'cup.js startPlayback must wait asynchronously with Opening the gates…');
    assert.ok(cupSrc.includes('C.leagueMotion.intro + k * C.leagueMotion.heat + t * C.leagueMotion.heat'),
      'cup.js stepAnim must map raceTime to Barn Race timeline for smooth whistle hold veil');

    // 2. barn-race.js view(el) invalidates WeakMap cache when gate or foot changes
    const brSrc = readGameFile('game/barn-race.js');
    const viewBody = brSrc.slice(brSrc.indexOf('function view(el)'), brSrc.indexOf('// Scenery and shadows'));
    assert.ok(viewBody.indexOf('const foot=') < viewBody.indexOf('if(known&&'),
      'barn-race.js view() must compute foot and gate before checking WeakMap cache');
    assert.ok(viewBody.includes('known.foot===foot&&known.gate===gate'),
      'barn-race.js view() cache condition must compare foot and gate');

    // 3. studio.js revokes Blob URL in finally
    const stSrc = readGameFile('game/studio.js');
    assert.ok(stSrc.includes('finally{URL.revokeObjectURL(url)}') || stSrc.includes('finally { URL.revokeObjectURL(url); }'),
      'studio.js hire() must revoke Blob url in finally');

    // 4. social.js updated copy to Watch race / watch the race
    const socSrc = readGameFile('game/social.js');
    assert.ok(!socSrc.includes('Watch on the oval') && !socSrc.includes('watch it on the oval'),
      'social.js must not contain stale oval copy');
    assert.ok(socSrc.includes('Watch race') && socSrc.includes('watch the race'),
      'social.js must use Watch race / watch the race copy');
  });

  await runCase('css-infra', 'pennants.css mobile coach positioning, single .flag rule, and CI barn-race + pull-browser coverage', () => {
    const penCss = readGameFile('game/pennants.css');
    assert.ok(/\.ctl-guide-card\s*\{[^}]*position\s*:\s*static[^}]*overflow\s*:\s*visible/.test(penCss),
      'pennants.css .ctl-guide-card must use position:static;overflow:visible so popover anchors to .yardCoach');
    assert.ok(/\.ctl-guide-body\s*\{[^}]*box-sizing\s*:\s*border-box/.test(penCss),
      'pennants.css .ctl-guide-body must set box-sizing:border-box');
    const flagMatches = [...penCss.matchAll(/(?:^|\n)\.flag\s*\{/g)];
    assert.equal(flagMatches.length, 1, `pennants.css must have exactly 1 standalone .flag rule, found ${flagMatches.length}`);

    const ciYml = readGameFile('.github/workflows/ci-pages.yml');
    assert.ok(ciYml.includes('tests/barn-race.cjs'), 'CI workflow must run tests/barn-race.cjs');
    assert.ok(ciYml.includes('tests/pull-browser.cjs'), 'CI workflow must run tests/pull-browser.cjs');
  });

  // =========================================================================
  // 8. DEEP CODE REVIEW #2 REGRESSIONS (MILESTONE 5 — #108..#111)
  // =========================================================================
  await runCase('render-world', 'daylight.js & world.js: 5 clean hours, object light specs, sea() guard, zero-red skyMask, opt.accent, bounds ao/rim, dip() cache & null-ctx', () => {
    const makeCanvas = (nullCtx = false) => {
      const c = {
        width: 0,
        height: 0,
        getContext() {
          if (nullCtx) return null;
          return {
            globalCompositeOperation: 'source-over',
            fillStyle: '',
            drawImage() {},
            fillRect() {},
            createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
            putImageData() {},
          };
        },
      };
      return c;
    };
    const sb = loadSandbox(['engine.js', 'art.js', 'birds.js', 'sdf.js', 'world.js', 'daylight.js', 'studio.js', 'models.js', 'landscape.js', 'obstacles.js', 'pixels.js', 'pasture.js', 'barn-art.js', 'venues.js'], {
      document: { createElement: () => makeCanvas(false), querySelectorAll: () => [], addEventListener() {}, readyState: 'loading' },
      addEventListener() {},
    });
    const C2 = sb.CTL, D = C2.daylight;

    // 1. daylight.hours strictly holds the 5 county hours (no 'track-' pollution from barn-art.js)
    const keys = Object.keys(D.hours).sort();
    assert.deepEqual(Array.from(keys), ['dawn', 'dusk', 'gold', 'night', 'rain'],
      'C.daylight.hours must contain only the 5 county hours');

    // 2. sea() safely handles non-county object specs, unknown strings, and zero color
    assert.equal(D.sea(0xff445566, { base: 4 }), 0xff445566, 'sea() with waterless light object must return original color');
    assert.equal(D.sea(0xff445566, 'nonexistent'), 0xff445566, 'sea() with unknown hour must return original color');
    assert.equal(D.sea(0, 'night'), 0, 'sea() with zero color must return 0');

    // 3. daylight.within() accepts light-config object directly
    const prevNow = D.now;
    const objLight = C2.barnArt.scenes.gold;
    let insideNow = null;
    D.within(objLight, () => { insideNow = D.now; });
    assert.equal(insideNow, objLight, 'daylight.within() must accept object light spec');
    assert.equal(D.now, prevNow, 'daylight.within() must restore previous hour');

    // 4. dip() multi-hour Map cache reuse & null-ctx guard
    const srcImg = { width: 16, height: 16 };
    const dDawn1 = D.dip(srcImg, 'dawn');
    const dNight = D.dip(srcImg, 'night');
    const dDawn2 = D.dip(srcImg, 'dawn');
    assert.notEqual(dDawn1, dNight, 'Different hours should produce distinct dipped canvases');
    assert.equal(dDawn1, dDawn2, 'Alternating hours should reuse cached dipped canvas from Map');

    const sbNull = loadSandbox(['art.js', 'sdf.js', 'world.js', 'daylight.js'], {
      document: { createElement: () => makeCanvas(true) },
    });
    assert.equal(sbNull.CTL.daylight.dip(srcImg, 'dawn'), srcImg, 'dip() must return original image when 2D context is null');

    // 5. shade() zero-red sky pixel (0xff402000) keeps alpha=255 via skyMask, while k=0 stays transparent 0
    const W = 4, H = 4;
    const dst = {
      W, H,
      z: new Float32Array(W * H).fill(-1000),
      part: new Uint16Array(W * H),
      nx: new Float32Array(W * H),
      ny: new Float32Array(W * H),
      nz: new Float32Array(W * H),
      tone: new Float32Array(W * H),
      colors: null,
      scale: 1,
      px: 2,
      py: 2,
    };
    const pixels = new Uint32Array(W * H);
    D.shade(dst, [], pixels, {
      sky: (x, y) => (x === 0 && y === 0 ? 0xff402000 : 0),
    }, 'night');
    assert.equal(pixels[0] >>> 0, 0xff402000, 'Opaque zero-red sky pixel must preserve alpha=255');
    assert.equal(pixels[1] >>> 0, 0, 'Empty sky pixel (k===0) must stay transparent');

    // 6. Verify opt.accent & bounds-checked ao/rim in daylight.js + object light check in world.js
    const dlSrc = readGameFile('game/daylight.js');
    assert.ok(dlSrc.includes('opt.accent') && dlSrc.includes('accent.intensity>0'), 'daylight.shade() must support opt.accent rim glow');
    assert.ok(dlSrc.includes('if(x>0)') && dlSrc.includes('if(x<W-1)') && dlSrc.includes('if(y>0)') && dlSrc.includes('if(y<H-1)'),
      'daylight.shade() must bounds-check 4-neighbor ao/rim');
    const wSrc = readGameFile('game/world.js');
    assert.ok(wSrc.includes("typeof light==='object'"), 'world.js must accept object light specs directly');
  });

  await runCase('render-world', 'pasture/seaside noon width guard, ambience/county fallbacks & fadeFrame cleanup, locations/grounds calm hour sync & deduped FX', () => {
    const pasSrc = readGameFile('game/pasture.js');
    assert.ok(pasSrc.includes('C.daylight?.hours?.[C.daylight.now]'), 'pasture.js must check daylight.hours[now] so noon does not widen birdView');
    const seaSrc = readGameFile('game/seaside.js');
    assert.ok(seaSrc.includes('C.daylight?.hours?.[C.daylight.now]'), 'seaside.js must check daylight.hours[now] so noon does not widen model');

    const ambSrc = readGameFile('game/ambience.js');
    assert.ok(ambSrc.includes("!source&&hour!=='noon'") || ambSrc.includes("!source && hour !== 'noon'"),
      'ambience.js roofs() must fall back to noon on load failure');
    const ctySrc = readGameFile('game/county.js');
    assert.ok(ctySrc.includes("name!=='noon'") && ctySrc.includes('fadeFrame') && ctySrc.includes('clearTimeout(later)'),
      'county.js must have noon fallback in chart(), track/cancel fadeFrame, and clearTimeout(later) in suspend()');
    const clSrc = readGameFile('game/county-life.js');
    assert.ok(clSrc.includes('if(!g)return canvas'), 'county-life.js mirrored() must guard null 2D context');
    const locSrc = readGameFile('game/locations.js');
    assert.ok(locSrc.includes('v.hour') && !locSrc.includes('fillRect(round(x),round(y),1,7)'),
      'locations.js must track hour for calm redraw and omit duplicate vertical rain/firefly loops');
    const grSrc = readGameFile('game/grounds.js');
    assert.ok(grSrc.includes('drawnHour'), 'grounds.js must track drawnHour for async calm-mode redraw');
    const yardSrc = readGameFile('game/yard.js');
    assert.ok(!yardSrc.includes('firefly') && !yardSrc.includes('rgba(255,232,126'),
      'yard.js must not render duplicate Fair-night fireflies');
  });

  await runCase('core-sim', 'barn-art/venues/barn-race/studio: moodOf, tier clamping, tiny-u guards, studio.strict() & exact venue(), live() WeakMap, parts order', () => {
    const makeCanvas = () => ({
      width: 0,
      height: 0,
      getContext: () => ({
        fillStyle: '',
        drawImage() {},
        fillRect() {},
        createImageData(w, h) {
          assert.ok(w >= 1 && h >= 1, `createImageData dimensions must be >= 1, got ${w}x${h}`);
          return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
        },
        putImageData() {},
      }),
    });
    const sb = loadSandbox(['engine.js', 'art.js', 'birds.js', 'sdf.js', 'world.js', 'daylight.js', 'studio.js', 'models.js', 'landscape.js', 'obstacles.js', 'pixels.js', 'pasture.js', 'barn-art.js', 'venues.js'], {
      document: { createElement: () => makeCanvas(), querySelectorAll: () => [], addEventListener() {}, readyState: 'loading' },
      addEventListener() {},
    });
    const C2 = sb.CTL;

    // 1. moodOf fallback & zero track- keys
    assert.equal(C2.barnArt.moodOf('gold'), 'gold');
    assert.equal(C2.barnArt.moodOf('night-wet'), 'night-wet');
    assert.equal(C2.barnArt.moodOf(true), 'night');
    assert.equal(C2.barnArt.moodOf('unknown-legacy'), 'gold');
    assert.ok(!Object.keys(C2.daylight.hours).some(k => k.startsWith('track-')));

    // 2. venues tiny-u scale guards (no infinite loop in far(), no 0-height IndexSizeError in haze())
    const farC = C2.barnArt.paints.far(30, 0.01, 'unknown');
    assert.ok(farC.width >= 1);
    const hazeC = C2.barnArt.paints.haze(0.001);
    assert.ok(hazeC.width >= 1 && hazeC.height >= 1);

    // 3. studio.strict() tracks exact() nesting cleanly even on throw
    assert.equal(C2.studio.strict(), false);
    let insideStrict = false;
    C2.studio.exact(() => { insideStrict = C2.studio.strict(); });
    assert.equal(insideStrict, true);
    assert.equal(C2.studio.strict(), false);
    assert.throws(() => C2.studio.exact(() => { throw new Error('boom'); }));
    assert.equal(C2.studio.strict(), false, 'studio.strict() must reset to false after throw');

    // 4. studio.js parts order ('pasture' before 'barn-art'/'venues'/'finale-art') & barn-race.js guards
    const stSrc = readGameFile('game/studio.js');
    const partsLine = stSrc.slice(stSrc.indexOf('const parts=['), stSrc.indexOf('];', stSrc.indexOf('const parts=[')));
    assert.ok(partsLine.indexOf("'pasture'") >= 0 && partsLine.indexOf("'pasture'") < partsLine.indexOf("'barn-art'"),
      'studio.js parts must place pasture before barn-art');
    const brSrc = readGameFile('game/barn-race.js');
    assert.ok(brSrc.includes('clampTier'), 'barn-race.js must clamp tier');
    assert.ok(brSrc.includes('max(1,round(45*u))'), 'barn-race.js verge() must clamp step >= 1');
    assert.ok(brSrc.includes('C.studio.strict?.()'), 'barn-race.js venue() must render synchronously under exact()/strict()');
    assert.ok(brSrc.includes('liveLoops') && brSrc.includes('C.ui?.prefs?.calm'),
      'barn-race.js live() must track WeakMap loops and exit cleanly on calm');
  });

  await runCase('ui-routing', 'finale.js calm static lists/rAF stop/gen bitmap leak guard/prune/retry cap, finale-art.js col clamp, ceremony skip audio & layout CSS', () => {
    const finSrc = readGameFile('game/finale.js');
    assert.ok(finSrc.includes('hatchStillList') && finSrc.includes('closeStillList'),
      'finale.js must define minimal still asset lists for reduced-motion');
    assert.ok(finSrc.includes('ResizeObserver') && finSrc.includes('if(!still||(g&&!shown))raf=requestAnimationFrame(tick)'),
      'finale.js stage() must stop idle rAF once still && shown and observe resize');
    assert.ok(finSrc.includes('if(g!==gen){image?.close?.();return}'),
      'finale.js pump() must close late ImageBitmap after forget() via gen guard');
    assert.ok(finSrc.includes('function prune()') && finSrc.includes('job.tries<=3'),
      'finale.js must prune superseded resize bitmaps and cap urgent-eviction retries');

    const faSrc = readGameFile('game/finale-art.js');
    assert.ok(faSrc.includes('if(col<0||col>=n)continue'), 'finale-art.js must clamp crown scan column');

    const cerSrc = readGameFile('game/ceremony.js');
    const skipSection = cerSrc.slice(cerSrc.indexOf('if (skipBtn) skipBtn.onclick'), cerSrc.indexOf('// --- 2.'));
    assert.ok(skipSection.includes("C.signatureAudio.preview(bird.breed, 'hatch', .8)"),
      'ceremony.js egg-stage skipBtn must preview special breed hatch audio');

    const cerCss = readGameFile('game/ceremony.css');
    assert.ok(cerCss.includes('.finMeet{') && cerCss.includes('max(60px,clamp(20px,3vh,44px) + 26px)'),
      'ceremony.css must lift .finMeet clear above .finWay');
    assert.ok(cerCss.includes('@media(max-height:480px) and (min-aspect-ratio:1/1)'),
      'ceremony.css must include short-landscape responsive adjustment');
  });

  await runCase('css-infra', 'build-pages.py 15 hour-lit WebPs + SCENE_ASSETS + daylight.js patch & county/grounds WebP matchers', () => {
    const bpSrc = readGameFile('design/build-pages.py');
    assert.ok(bpSrc.includes('SCENE_ASSETS') && bpSrc.includes('SCENE_STORE'),
      'build-pages.py must include dedicated on-demand SCENE_ASSETS/SCENE_STORE tier');
    assert.ok(bpSrc.includes("game/daylight.js") && bpSrc.includes("const stamp='?v="),
      'build-pages.py must patch game/daylight.js stamp with version hash');
    const ctyTest = readGameFile('tests/county.cjs');
    assert.ok(ctyTest.includes('dawn|gold|dusk|rain|night'), 'tests/county.cjs must match hour-lit WebP sheets');
    const grTest = readGameFile('tests/grounds.cjs');
    assert.ok(grTest.includes('dawn|gold|dusk|rain|night'), 'tests/grounds.cjs must match hour-lit isles WebP sheets');
  });

  // =========================================================================
  // 9. DEEP CODE REVIEW #3 REGRESSIONS (AUCTION TENT, LIGHTING & NULL-CTX — #122..#126)
  // =========================================================================
  await runCase('ui-routing', 'sale.js & ceremony.js: 2-bird !p.home guard, resize st.seated, glad[2]||calm[0] ready-gate, still calm guards, .saleWait !scene hide, myId forwarding', () => {
    const saleSrc = readGameFile('game/sale.js');
    assert.ok(saleSrc.includes('p.home=home;') && saleSrc.includes('!p.home&&p.me'),
      'sale.js must store p.home and gate p.me draw on !p.home&&p.me');
    assert.ok(!saleSrc.includes('p.close.cast.length<3&&p.me'),
      'sale.js must not use broken p.close.cast.length<3&&p.me condition');
    assert.ok(saleSrc.includes('p.lamp&&p.lamp.out>st.t?[myId]:[]'),
      'sale.js resize must only include myId in st.seated while player lamp is still lit');
    assert.ok(saleSrc.includes('p.close.cast.map(c=>c.glad[2]||c.calm[0])'),
      'sale.js st.step ready-gate must match list(p) with c.glad[2]||c.calm[0]');
    assert.ok(saleSrc.includes('wave=st.still?0:flicker(time)') &&
      saleSrc.includes('c.glad.length&&!st.still') &&
      saleSrc.includes('if(!st.still)motes('),
      'sale.js ending() must freeze flicker, bounce, and motes when st.still is true');
    assert.ok(saleSrc.includes('function company(s,lot,myId=0)') &&
      saleSrc.includes('function plan(v,s,lot,cue,cast,myId=0)') &&
      saleSrc.includes('function open(canvas,{state,lot,myId=0'),
      'sale.js must accept and forward myId cleanly');

    const cerSrc = readGameFile('game/ceremony.js');
    assert.ok(cerSrc.includes('wait = find(\'.saleWait\')') &&
      cerSrc.includes('for (const el of [box, bid, way, wait]) if (el) el.hidden = true;'),
      'ceremony.js hammer() over() must hide .saleWait on !scene fallback');
    assert.ok(cerSrc.includes('lights = { s, myId, out: new Set() }') &&
      cerSrc.includes('state.out.has(state.myId ?? 0)') &&
      cerSrc.includes('state: s, lot, myId, still'),
      'ceremony.js must forward myId to lights, nameLights(), and C.sale.open()');
  });

  await runCase('css-infra', 'ceremony.css reduced-motion .saleWait & portrait clearance, league-motion.css pointer-events:none, studio.js monotonic parts order', () => {
    const cerCss = readGameFile('game/ceremony.css');
    assert.ok(cerCss.includes('body.calm .finScene[data-drawn]~.saleWait{transition:none}') &&
      cerCss.includes('@media (prefers-reduced-motion:reduce){.finScene[data-drawn]~.saleWait{transition:none}}'),
      'ceremony.css must disable .saleWait transition under body.calm and prefers-reduced-motion');
    assert.ok(cerCss.includes('#popup .sale .saleBid{inset:clamp(68px,9vh,100px)') &&
      cerCss.includes('.saleStory{top:max(70px,8.2vh)}'),
      'ceremony.css portrait media query must keep .saleBid (>=68px) and .saleStory (>=70px) clear of close button');

    const lmCss = readGameFile('game/league-motion.css');
    assert.ok(/\.arena:has\(>\.raceWorld\[style\*="hidden"\]\)::after\s*\{[^}]*pointer-events\s*:\s*none/.test(lmCss),
      'league-motion.css hidden-world ::after overlay must set pointer-events:none');

    // Programmatically verify ALL studio.js worker parts appear in exact monotonic index.html load order
    const stSrc = readGameFile('game/studio.js');
    const partsMatch = stSrc.match(/const parts=\[([\s\S]*?)\];/);
    assert.ok(partsMatch, 'studio.js missing parts array');
    const parts = [...partsMatch[1].matchAll(/'([\w-]+)'/g)].map(m => m[1]);
    assert.ok(parts.length >= 20, `Expected >=20 studio worker parts, got ${parts.length}`);
    const idxHtml = readGameFile('index.html');
    const idxOrder = [...idxHtml.matchAll(/src="\.\/game\/([\w-]+)\.js"/g)].map(m => m[1]);
    let prevPos = -1;
    for (const mod of parts) {
      const pos = idxOrder.indexOf(mod);
      assert.ok(pos > prevPos, `studio.js part '${mod}' (index.html pos ${pos}) is out of order after pos ${prevPos}`);
      prevPos = pos;
    }
  });

  await runCase('render-world', 'sale-art guards, ambience & Olympic field null-ctx guards', () => {
    // 1. sale-art runtime zero-size/zero-radius/null-ctx checks
    const makeNullCanvas = () => ({ width: 0, height: 0, getContext: () => null });
    const sb = loadSandbox(['engine.js', 'art.js', 'birds.js', 'sdf.js', 'world.js', 'daylight.js', 'studio.js', 'models.js', 'landscape.js', 'obstacles.js', 'pixels.js', 'pasture.js', 'barn-art.js', 'finale-art.js', 'sale-art.js'], {
      document: { createElement: () => makeNullCanvas(), querySelectorAll: () => [], addEventListener() {}, readyState: 'loading' },
      addEventListener() {},
    });
    const kinds = sb.CTL.finaleArt;
    assert.doesNotThrow(() => kinds.draw(['lantern', 0, true]));
    assert.doesNotThrow(() => kinds.draw(['lantern', -4, false]));
    const lan0 = kinds.draw(['lantern', 0, true]);
    assert.equal(lan0.width, 1);
    assert.equal(lan0.height, 1);
    assert.doesNotThrow(() => kinds.draw(['tent', 8, 8, { cx: 4, cy: 4, f: 10, rx: 1, rz: 1, cz: 2 }, [], 0.1, [], [[4, 4, 0, 0.5], [4, 4, -2, 0.5]]]));

    // 2. Source checks for null-ctx guards
    // Every event is drawn on the same field, which has nothing to give without a 2D context.
    const fieldSrc = readGameFile('game/mown-field.js');
    assert.ok(fieldSrc.includes('if(!g)return null;'), 'mown-field.js begin() must guard null 2D ctx');
    for (const f of ['obstacle-field.js', 'relay-field.js', 'tug-field.js', 'flight-field.js', 'worm-garden.js', 'carnival-art.js'])
      assert.ok(/if\(!f\)return/.test(readGameFile('game/' + f)), f + ' must stop when the field has no 2D ctx');
    assert.ok(readGameFile('game/mown-art.js').includes('if(!g)return c;'), 'mown-art.js must guard null 2D ctx');

    const ambSrc = readGameFile('game/ambience.js');
    assert.ok(ambSrc.includes('if(!sctx)return false;') && ambSrc.includes('ctx.drawImage(spectators,'),
      'ambience.js dipCrowd/paintSpectators must guard null sctx with untinted fallback');
  });

  // =========================================================================
  // 10. DEEP CODE REVIEW #4 REGRESSIONS (PERSISTENCE, UI/A11Y, BITMAPS, AUDIO, SW — #137..#144)
  // =========================================================================
  await runCase('core-sim', 'Review #4 persistence/economy/social: poison keys, validation hardening, CLB1/UTF-8/spar, fair() atomicity, loan hygiene, Struggling Coop pasture, duel, rename, cup', () => {
    // 1. Recursive __proto__ / constructor / prototype rejection in validateState & checkImport
    const sProto = JSON.parse(JSON.stringify(C.create('Proto-Poison')));
    sProto.birds['1'].extra = JSON.parse('{"__proto__":{"polluted":true}}');
    assert.throws(() => C.storage.validate(sProto), /incomplete|inconsistent|proto|forbidden|invalid/i);
    assert.throws(() => C.checkImport(sProto), /incomplete|inconsistent|proto|forbidden|invalid/i);
    const sCtor = JSON.parse(JSON.stringify(C.create('Ctor-Poison')));
    sCtor.owners[0].meta = JSON.parse('{"constructor":{"x":1}}');
    assert.throws(() => C.storage.validate(sCtor), /incomplete|inconsistent|constructor|forbidden|invalid/i);

    // 2. Hardened save validation: owners[1].pasture, status:'lot' on roster, related eggPlan, invalid sign, archive bounds
    const sPast = C.create('Hard-Pasture');
    sPast.owners[1].pasture = [99999];
    assert.throws(() => C.storage.validate(sPast));

    const sLot = C.create('Hard-Lot');
    sLot.birds[sLot.owners[0].roster[0]].status = 'lot';
    assert.throws(() => C.storage.validate(sLot));

    const sPlan = C.create('Hard-EggPlan');
    const [hId, rId] = sPlan.owners[0].roster;
    sPlan.birds[rId].parents = [hId, 99999];
    sPlan.eggPlan = { hen: hId, roo: rId, breed: 0 };
    assert.throws(() => C.storage.validate(sPlan));

    const sSign = C.create('Hard-Sign');
    sSign.owners[0].sign = sSign.owners[0].roster[0]; // active bird cannot be Hall of Fame yard sign
    assert.throws(() => C.storage.validate(sSign));

    const sArch = C.create('Hard-Archive');
    sArch.archive.push({ season: 99, div: 7, rank: 9, wins: 8, heats: 0, coins: 100, prestige: 0, roster: 2, born: 0, sold: 0, spent: 0, trophy: 0 });
    assert.throws(() => C.storage.validate(sArch));

    // Locked KV reads & quota backup pruning source checks
    const stSrc = readGameFile('game/storage.js');
    assert.ok(stSrc.includes('idbActive') && stSrc.includes('isPermanentIDBError'),
      'storage.js must track idbActive and permanent vs transient IDB errors');
    assert.ok(stSrc.includes('withSlotLock(slot, () => kvRead') || stSrc.includes('withSlotLock(slot,'),
      'storage.js must guard KV reads/backups/inspect under withSlotLock');

    // 3. CLB1 validation (untrained build, Classic plume, titles > wins), 26-char UTF-8 round-trip, spar knack/podium, trailing newline trim, exportReplay heats check
    const sSoc = C.create('Social-R4');
    const baseB = sSoc.birds[sSoc.owners[0].roster[0]];
    assert.throws(() => C.social.exportBird({ ...baseB, drill: [0, 0, 0], build: 1 }, 'Oak'));
    assert.throws(() => C.social.exportBird({ ...baseB, breed: 0, plume: 1 }, 'Oak'));
    assert.throws(() => C.social.exportBird({ ...baseB, wins: 2, titles: 3 }, 'Oak'));

    const utfName = '🐓'.repeat(13); // 26 UTF-16 code units, 52 UTF-8 bytes
    const utfFarm = 'é'.repeat(26);
    const utfCode = C.social.exportBird({ ...baseB, name: utfName, wins: 5, titles: 2 }, utfFarm);
    assert.ok(utfCode.length <= 512, 'UTF-8 CLB1 code must fit inside 512 cap');
    const utfBack = C.social.importBird(utfCode + '\n'); // trailing newline trims cleanly before hasCtrlChars
    assert.equal(utfBack.name, utfName);
    assert.equal(utfBack.farm, utfFarm);

    const knackBird = { ...baseB, knack: 2, podium: { xp: [3, 1, 0], medals: [1, 0, 0] } };
    const snapPodium = JSON.stringify(knackBird.podium);
    const sparM = C.social.spar(knackBird, utfBack, 0, -1, 'KnackSeed');
    assert.equal(sparM.guestBirds[0].knack, 2, 'spar must preserve knack');
    assert.deepEqual(Array.from(sparM.guestBirds[0].podium.xp), [3, 1, 0], 'spar must preserve podium.xp');
    assert.equal(JSON.stringify(knackBird.podium), snapPodium, 'spar must not mutate source podium');

    assert.throws(() => C.social.exportReplay({
      course: 0, season: 1, day: 1, wa: -1, wb: -1,
      p: [80, 80, 80], rolls: [10, 10, 10], heats: [1, 1, 1], score: 0, winner: 1,
      a: 0, b: 1, x: 1, y: 3,
    }, sSoc), /heat|outcome/i);

    // 4. fair() atomicity & loan bird hygiene (never playerOwned, rejected in retire/sign, age-5 loan -> rehomed)
    const sFair = C.create('Fair-Atomic-R4');
    sFair.day = 8; sFair.phase = 'fair';
    const [fh, fr] = sFair.owners[0].roster;
    sFair.birds[fh].playerOwned = false;
    sFair.birds[fr].playerOwned = false;
    assert.throws(() => C.transact(sFair, { type: 'hatch', plan: { pair: [fh, fr], breed: 99, retire: [] } }), /cannot produce this type/i);
    assert.equal(sFair.birds[fh].playerOwned, false, 'Failed fair() must not stamp playerOwned');

    const sLoan = C.create('Loan-Hygiene-R4');
    sLoan.day = 8; sLoan.phase = 'fair';
    const loanB = C.spawn(sLoan, 0, 'hen', 'loan-r4');
    loanB.loan = true; loanB.age = 5;
    loanB.status = 'retired';
    assert.throws(() => C.transact(sLoan, { type: 'sign', bird: loanB.id }), /Hall of Fame|loan|retired|invalid/i);
    loanB.status = 'active';
    assert.throws(() => C.transact(sLoan, { type: 'hatch', plan: { pair: null, retire: [loanB.id] } }), /Invalid retire selection/i);
    C.transact(sLoan, { type: 'hatch', plan: null });
    assert.equal(sLoan.birds[loanB.id].status, 'rehomed', 'Age-5 loan bird must retire as rehomed, not retired');
    assert.ok(!sLoan.birds[loanB.id].playerOwned, 'Loan bird must never be stamped playerOwned');

    // 5. Struggling Coop Day-1 pasture round-trip keeps loan bird
    const sStrug = C.create('Strug-Pasture', 'Farm', 'struggling');
    const oS = sStrug.owners[0];
    const loanBefore = oS.roster.find(id => sStrug.birds[id].loan);
    const permBird = oS.roster.find(id => !sStrug.birds[id].loan);
    assert.ok(loanBefore && permBird, 'Struggling start must have both loan and permanent birds');
    C.transact(sStrug, { type: 'move', bird: permBird }); // move out to pasture
    C.transact(sStrug, { type: 'move', bird: permBird }); // move back in
    assert.ok(oS.roster.includes(loanBefore), 'Struggling Coop Day-1 pasture round-trip must NOT dismiss loan for free');

    // 6. duel.resolve tampered call/signal rejected; rename NaN rejected while id:0 renames farm; cup.js U.s guard
    const d4 = C.duel.create('Duel-R4');
    const dc0 = C.duel.choices(d4)[0];
    C.duel.lock(d4, { runner: dc0.id, call: 0, signal: 0 });
    d4._pick.call = 99;
    const dc1 = C.duel.choices(d4)[0];
    assert.throws(() => C.duel.lock(d4, { runner: dc1.id, call: 0, signal: 0 }));

    const sRen = C.create('Rename-R4');
    assert.throws(() => C.transact(sRen, { type: 'rename', id: NaN, name: 'Oops' }));
    assert.throws(() => C.transact(sRen, { type: 'rename', id: '', name: 'Oops' }));
    C.transact(sRen, { type: 'rename', id: 0, name: 'Sunny Acres', crest: 1 });
    assert.equal(sRen.owners[0].farm, 'Sunny Acres', 'rename id:0 must still rename farm');

    const cupSrc = readGameFile('game/cup.js');
    assert.ok(cupSrc.includes('U.s&&!anim') || cupSrc.includes('U.s && !anim'), 'cup.js must gate Legends Circuit button on U.s');
  });

  await runCase('ui-routing', 'Review #4 UI/a11y/scouting: busy guards, .storyRow pager, ?/exploring hotkeys, document Tab trap, scouting customCourse, simDrills reset, cross-slot lock, ceremony hidden pause, simBreed gate', () => {
    const appSrc = readGameFile('game/app.js');
    assert.ok(appSrc.includes('pendingHash') && appSrc.includes('flushHash'), 'app.js must defer onhashchange while U.busy');
    assert.ok(appSrc.includes('tabindex="-1"') && appSrc.includes('C.a11y?.getFocusable'), 'app.js dialog() must retain focus inside open #popup');
    assert.ok(appSrc.includes('U.simDrills=null'), 'app.js must reset U.simDrills on Nest parent change');
    assert.ok(appSrc.includes("navigator.locks.request('ctl:playing:'+slot") || appSrc.includes("navigator.locks.request('ctl:playing:' + slot"),
      'app.js write() must check cross-slot lock before overwriting another slot');

    const cmpSrc = readGameFile('game/compact.js');
    assert.ok(cmpSrc.includes("'.counterBody .storyRow'"), 'compact.js must paginate .counterBody .storyRow');

    const hkSrc = readGameFile('game/hotkeys.js');
    assert.ok(hkSrc.includes('if (C.ui?.busy) return false;') && hkSrc.includes("contains?.('exploring')"),
      'hotkeys.js must guard C.ui.busy and exploring');

    const a11ySrc = readGameFile('game/a11y.js');
    assert.ok(a11ySrc.includes('isTopModal'), 'a11y.js must attach document-level Tab trap gated by isTopModal');

    const scSrc = readGameFile('game/scouting.js');
    assert.ok(scSrc.includes('customCourse'), 'scouting.js must track customCourse across activateTab()');

    const cerSrc = readGameFile('game/ceremony.js');
    assert.ok(cerSrc.includes('visibilitychange'), 'ceremony.js scheduleAnim must pause on document.hidden');

    // Runtime check for ui.js shut('simBreed') on Day 1 welcome farm
    const sb = loadSandbox(['engine.js', 'dynasty.js', 'homestead.js', 'pull.js', 'icons.js', 'art.js', 'birds.js', 'market.js', 'planner.js', 'storage.js', 'ui.js']);
    const s = sb.CTL.create('Shut-SimBreed');
    s.welcome = true;
    sb.CTL.ui.s = s;
    sb.CTL.ui.prefs = { openAll: false };
    assert.equal(sb.CTL.ui.shut('simBreed'), 'The Nest opens on day 5.');
  });

  // The second of two buttons with one name would do what the first one does.
  await runCase('ui-routing', 'every button name is handled in one place', () => {
    const src = readGameFile('game/app.js'), start = src.indexOf('async function action(el)'), seen = new Set(), twice = [];
    for (const m of src.slice(start, src.indexOf("document.addEventListener('click'", start)).matchAll(/^    case '([^']+)'/gm)) {
      if (seen.has(m[1])) twice.push(m[1]);
      seen.add(m[1]);
    }
    assert.ok(seen.size > 150, 'Only ' + seen.size + ' names found.');
    assert.deepEqual(twice, []);
  });

  await runCase('render-world', 'Review #4 bitmaps, GPU restore, hidden-tab pause, podium guards, suspended AudioContext, opening-art LRU, opening idle rAF, and SW 206 Range caching', async () => {
    const finSrc = readGameFile('game/finale.js');
    assert.ok(finSrc.includes("'finale:'+g+':'+job.key"), 'finale.js must include generation g in studio.order key');
    assert.ok(finSrc.includes('visibilitychange') && finSrc.includes('if(document.hidden){last=0;return}'),
      'finale.js stage() must pause rAF and clock on document.hidden');

    const stSrc = readGameFile('game/studio.js');
    assert.ok(stSrc.includes('image.width===0&&image.height===0'), 'studio.js finish() must guard closed ImageBitmaps');
    assert.ok(stSrc.includes('prev.close?.()') && stSrc.includes('grab') && stSrc.includes('drop'),
      'studio.js feed() and shelf() must close replaced/evicted ImageBitmaps safely');

    const ctySrc = readGameFile('game/county.js');
    assert.ok(ctySrc.includes('if(hour===name&&image===sheets.get(name))return;'),
      'county.js turn() must compare image === sheets.get(name) for GPU context restore');

    const podSrc = readGameFile('game/olympic-podium.js');
    assert.ok(podSrc.includes('clampPlace') && podSrc.includes('prefers-reduced-motion'),
      'olympic-podium.js must clamp place and honor reduced-motion');

    // Opening-art 120-entry LRU & opening.js idle rAF sleep/wake
    const oaSrc = readGameFile('game/opening-art.js');
    assert.ok(oaSrc.includes('ART_CACHE_LIMIT=120') || oaSrc.includes('120'), 'opening-art.js must bound art cache at 120 entries');
    const opSrc = readGameFile('game/opening.js');
    assert.ok(opSrc.includes('needsFrame') && opSrc.includes('MutationObserver'), 'opening.js must stop idle rAF and wake on change');

    // Suspended AudioContext zero-node runtime check across soundscape & signature-audio
    let oscCreated = 0;
    const suspendedAc = {
      state: 'suspended',
      currentTime: 0,
      destination: {},
      addEventListener() {},
      resume: () => Promise.resolve(),
      createOscillator() { oscCreated++; throw new Error('Must not create oscillator on suspended AudioContext'); },
      createBufferSource() { oscCreated++; throw new Error('Must not create bufferSource on suspended AudioContext'); },
      createGain() { return { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect() {}, disconnect() {} }; },
    };
    const audioSb = loadSandbox(['soundscape.js', 'signature-audio.js'], {
      AudioContext: function() { return suspendedAc; },
      CTL: { ui: { prefs: { mute: false, sfx: true, sfxVolume: 80, ambience: true, ambienceVolume: 60, birds: 85 } } },
    });
    assert.equal(audioSb.CTL.soundscape.stinger('win'), false, 'stinger() must return false on suspended AudioContext');
    assert.doesNotThrow(() => audioSb.CTL.soundscape.sync());
    assert.equal(oscCreated, 0, 'Suspended AudioContext must create 0 audio source nodes');

    // SW inside Chicken-League-Pages.zip: Range 206 background warm + cached 206/416 slicing
    const { execFileSync } = require('node:child_process');
    const swText = execFileSync('python', ['-c', "import zipfile; print(zipfile.ZipFile('Chicken-League-Pages.zip').read('sw.js').decode('utf-8'))"], { encoding: 'utf8' });
    assert.ok(swText.includes('partialAudio') && swText.includes('warmAudio') && swText.includes('WARMING_AUDIO'),
      'Packaged sw.js must include Range 206 slicing and background audio warming');
    const swListeners = {};
    const swCacheMap = new Map();
    const fullBytes = new Uint8Array([10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
    let fullFetchCount = 0;
    const makeMockResp = (status, bodyBytes, headersObj = {}) => {
      const hdrs = new Map(Object.entries(headersObj).map(([k, v]) => [k.toLowerCase(), String(v)]));
      return {
        status,
        ok: status >= 200 && status < 300,
        type: 'basic',
        headers: { get: k => hdrs.get(String(k).toLowerCase()) || null },
        arrayBuffer: async () => bodyBytes.buffer.slice(bodyBytes.byteOffset, bodyBytes.byteOffset + bodyBytes.byteLength),
        clone() { return makeMockResp(status, bodyBytes, headersObj); },
      };
    };
    class MockResponse {
      constructor(body, init = {}) {
        this.body = body;
        this.status = init.status || 200;
        this.headers = new Map(Object.entries(init.headers || {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
      }
      getHeader(k) { return this.headers.get(k.toLowerCase()); }
    }
    class MockRequest {
      constructor(u, opts = {}) {
        this.url = typeof u === 'string' ? u : u.url;
        this.method = opts.method || 'GET';
        const m = new Map(Object.entries(opts.headers || {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
        this.headers = {
          get: k => m.get(String(k).toLowerCase()) || null,
          has: k => m.has(String(k).toLowerCase()),
        };
      }
    }
    const mockSwCache = {
      match: async key => swCacheMap.get(typeof key === 'string' ? key : key.url) || null,
      put: async (key, val) => { swCacheMap.set(typeof key === 'string' ? key : key.url, val); },
      addAll: async () => {},
    };
    const audioMatch = swText.match(/const AUDIO_ASSETS = (\[[\s\S]*?\]);/);
    const firstMp3 = JSON.parse(audioMatch[1])[0];
    const mp3Href = 'https://example.test/league/' + firstMp3.replace(/^\.\//, '');
    const swSandbox = {
      URL,
      Promise,
      Response: MockResponse,
      Request: MockRequest,
      caches: { open: async () => mockSwCache, keys: async () => [], delete: async () => true, match: async () => null },
      fetch: async req => {
        const range = req.headers?.get?.('range');
        if (range) return makeMockResp(206, fullBytes.slice(0, 4), { 'content-type': 'audio/mpeg', 'content-range': 'bytes 0-3/10' });
        fullFetchCount++;
        return makeMockResp(200, fullBytes, { 'content-type': 'audio/mpeg' });
      },
      self: {
        registration: { scope: 'https://example.test/league/' },
        location: { origin: 'https://example.test' },
        addEventListener: (t, fn) => { swListeners[t] = fn; },
        clients: { claim: async () => {}, matchAll: async () => [] },
      },
    };
    vm.runInContext(swText, vm.createContext(swSandbox), { filename: 'sw.js' });
    // 1. Two overlapping uncached Range requests -> return 206 and schedule 1 deduped non-Range warm fetch
    const waits = [];
    const fireFetch = (rangeHdr) => {
      let respP;
      swListeners.fetch({
        request: new MockRequest(mp3Href, { headers: rangeHdr ? { range: rangeHdr } : {} }),
        respondWith: p => { respP = p; },
        waitUntil: p => { waits.push(p); },
      });
      return respP;
    };
    const rA = await fireFetch('bytes=0-3');
    const rB = await fireFetch('bytes=0-3');
    await Promise.all(waits);
    assert.equal(rA.status, 206);
    assert.equal(rB.status, 206);
    assert.equal(fullFetchCount, 1, 'Overlapping uncached Range requests must dedupe background 200 warm to 1 fetch');
    assert.ok(swCacheMap.has(mp3Href), 'Full 200 audio response should be cached after background warm');
    // 2. Subsequent Range request hits cache -> returns exact sliced 206 (and 416 on unsatisfiable range) with 0 network refetches
    const rHit = await fireFetch('bytes=2-5');
    assert.equal(rHit.status, 206);
    assert.equal(rHit.getHeader('content-range'), 'bytes 2-5/10');
    assert.equal(rHit.getHeader('content-length'), '4');
    assert.deepEqual(Array.from(new Uint8Array(rHit.body)), [30, 40, 50, 60]);
    const r416 = await fireFetch('bytes=99-');
    assert.equal(r416.status, 416);
    assert.equal(fullFetchCount, 1, 'Cached Range requests must not refetch from network');
  });

  console.log(`PASS review-regressions: ${results.length}/${results.length} cases passed across 6 domains`);
})().catch(err => {
  console.error('FAIL review-regressions:', err);
  process.exit(1);
});
