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
    const [r1, r2] = await Promise.all([st.read(1), st.read(2)]);
    assert.equal(r1, null);
    assert.equal(r2, null);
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
    cupSb.CTL.ui.openCup();
    // Play all 3 fixtures to reach summary on 2026-07-10
    for (let r = 0; r < 3; r++) {
      cupSb.CTL.ui.cupAction('pick', r);
      cupSb.CTL.ui.cupAction('tactic', -1);
      cupSb.CTL.ui.cupAction('run');
      cupSb.CTL.ui.cupAction('next');
    }
    assert.ok(popEl.innerHTML.includes('CTL1|2026-07-10|'), 'Summary should contain 2026-07-10 share card');
    // Verify corrupt JSON healed and wrote valid JSON back to localStorage
    const saved = JSON.parse(mem.get('ctl-daily-cup-v1'));
    assert.ok(saved.days['2026-07-10'], 'Self-healed storage should persist 2026-07-10 run');

    // Cross UTC midnight to 2026-07-11: clicking mode:play must NOT wipe the summary
    fakeNow = Date.UTC(2026, 6, 11, 0, 5, 0);
    cupSb.CTL.ui.cupAction('mode', 'play');
    assert.ok(popEl.innerHTML.includes('CTL1|2026-07-10|'), 'Crossing midnight must preserve active summary');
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
      'icons.js', 'art.js', 'ui.js', 'views.js',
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
    assert.ok(prof.includes('Bird B999999'), 'Pruned legacyChick should render band fallback');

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

  await runCase('minigames', 'medals.validate rejects earned:[null] cleanly; obstacle-field handles null C.ui.s', () => {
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

    const obsSrc = readGameFile('game/obstacle-field.js');
    assert.ok(obsSrc.includes('C.ui?.s?.owners?.[b.owner]?.scarf') || obsSrc.includes('C.ui.s?.owners?.[b.owner]?.scarf'),
      'obstacle-field.js must optional-chain C.ui.s for Title-screen Carnival');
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
  await runCase('css-infra', 'all 38 game/*.css balanced syntax, existing relative url(...) assets, and critical a11y/layout rules', () => {
    const cssDir = path.join(root, 'game');
    const cssFiles = fs.readdirSync(cssDir).filter(f => f.endsWith('.css')).sort();
    assert.equal(cssFiles.length, 38, `Expected 38 CSS files, found ${cssFiles.length}`);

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

    for (const f of ['game.css', 'hud.css', 'yard.css', 'finish.css', 'carnival.css']) {
      const s = readGameFile('game/' + f);
      assert.ok(s.includes('prefers-reduced-motion'), `game/${f} must include prefers-reduced-motion rule`);
      assert.ok(s.includes('.calm'), `game/${f} must include body.calm rule`);
    }
  });

  console.log(`PASS review-regressions: ${results.length}/${results.length} cases passed across 6 domains`);
})().catch(err => {
  console.error('FAIL review-regressions:', err);
  process.exit(1);
});
