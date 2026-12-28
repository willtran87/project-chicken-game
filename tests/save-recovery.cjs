// Focused resilience & recovery test suite for game/storage.js (IndexedDB, localStorage, memory fallback).
// Run: node tests/save-recovery.cjs
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');

for (const mod of ['engine', 'birds', 'market', 'planner', 'modes', 'storage']) {
  require(path.join(__dirname, '..', 'game', mod + '.js'));
}

const C = globalThis.CTL;
const S = C.storage;
const LS_PREFIX = 'ctl:v1:';

// ---------------------------------------------------------------------------
// Helpers & mock storage backends
// ---------------------------------------------------------------------------

function defineGlobal(name, desc) {
  Object.defineProperty(globalThis, name, { configurable: true, ...desc });
}

function setGlobalValue(name, value) {
  defineGlobal(name, { writable: true, enumerable: true, value });
}

function clearBackends() {
  setGlobalValue('indexedDB', undefined);
  setGlobalValue('localStorage', undefined);
}

function playOneDay(s) {
  const me = s.owners[0];
  const f = C.matchOf(s.fixtures);
  const opp = s.owners[C.opponent(f)];
  const tom = s.day < 7 ? C.matchOf(s.schedule[s.day]).course : 6;
  const plan = C.aiMorning(s, me, opp, f.course, tom);
  C.transact(s, { type: 'lock', plan });
  const tactic = C.aiWhistle(
    s,
    me,
    s.birds[plan.bird],
    s.birds[s.lineups[opp.id].bird],
    f.course,
    tom
  );
  C.transact(s, { type: 'compete', tactic });
  C.transact(s, { type: 'next' });
  if (s.phase === 'sell') {
    C.transact(s, { type: 'list', list: null });
    C.transact(s, { type: 'settle', bid: null });
    C.transact(s, { type: 'leave' });
  }
  return s;
}

function createMockLS(opts = {}) {
  const map = new Map();
  let quotaBytes = opts.quotaBytes !== undefined ? opts.quotaBytes : Infinity;
  let wedged = Boolean(opts.wedged);

  function totalSize(ignoreKey) {
    let total = 0;
    for (const [k, v] of map.entries()) {
      if (k === ignoreKey) continue;
      total += k.length + v.length;
    }
    return total;
  }

  function makeQuotaErr() {
    const e = new Error('Storage quota exceeded');
    e.name = 'QuotaExceededError';
    e.code = 22;
    return e;
  }

  return {
    get length() {
      return map.size;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      const str = String(v);
      if (wedged) throw makeQuotaErr();
      if (totalSize(k) + k.length + str.length > quotaBytes) {
        throw makeQuotaErr();
      }
      map.set(k, str);
    },
    removeItem(k) {
      map.delete(k);
    },
    clear() {
      map.clear();
    },
    _map: map,
    _setQuota(bytes) {
      quotaBytes = bytes;
    },
    _setWedged(v) {
      wedged = v;
    },
  };
}

function createMockIDB(opts = {}) {
  const storeMap = new Map();
  let failOpen = Boolean(opts.failOpen);
  let blockMs = opts.blockMs || 0;
  let quotaBytes = opts.quotaBytes !== undefined ? opts.quotaBytes : Infinity;
  let failNextTxInvalidState = false;
  let openCount = 0;
  let upgraded = false;

  function calcBytes(map) {
    let total = 0;
    for (const [k, v] of map.entries()) {
      total += k.length + JSON.stringify(v).length;
    }
    return total;
  }

  function makeQuotaErr() {
    const e = new Error('IndexedDB quota exceeded');
    e.name = 'QuotaExceededError';
    return e;
  }

  function makeDB() {
    let closed = false;
    let hasStore = upgraded;

    const db = {
      onclose: null,
      onversionchange: null,
      objectStoreNames: {
        contains(name) {
          return hasStore && name === 'slots';
        },
      },
      createObjectStore(name) {
        if (name === 'slots') hasStore = true;
        return {};
      },
      close() {
        closed = true;
        if (typeof db.onclose === 'function') db.onclose();
      },
      transaction(name, mode) {
        if (closed) {
          const e = new Error('Database connection is closed');
          e.name = 'InvalidStateError';
          throw e;
        }
        if (failNextTxInvalidState && hasStore) {
          failNextTxInvalidState = false;
          closed = true;
          const e = new Error('Database connection is closing');
          e.name = 'InvalidStateError';
          throw e;
        }
        if (!hasStore || name !== 'slots') {
          const e = new Error('Object store not found');
          e.name = 'NotFoundError';
          throw e;
        }

        const rw = mode === 'readwrite';
        const working = rw ? new Map(storeMap) : storeMap;
        const queue = [];
        let aborted = false;
        let finished = false;
        let scheduled = false;

        function scheduleDrain() {
          if (scheduled || finished) return;
          scheduled = true;
          queueMicrotask(drain);
        }

        function drain() {
          scheduled = false;
          while (queue.length > 0 && !aborted && !finished) {
            const op = queue.shift();
            op();
          }
          if (!aborted && !finished && queue.length === 0) {
            finished = true;
            if (rw) {
              storeMap.clear();
              for (const [k, v] of working.entries()) storeMap.set(k, v);
            }
            if (typeof tx.oncomplete === 'function') tx.oncomplete();
          }
        }

        const tx = {
          error: null,
          oncomplete: null,
          onerror: null,
          onabort: null,
          abort() {
            if (finished) return;
            aborted = true;
            finished = true;
            queue.length = 0;
            queueMicrotask(() => {
              if (typeof tx.onabort === 'function') tx.onabort();
            });
          },
          objectStore(storeName) {
            if (storeName !== 'slots') throw new Error('Unknown store');
            return {
              get(key) {
                const req = { result: undefined, error: null, onsuccess: null, onerror: null };
                queue.push(() => {
                  if (aborted) return;
                  req.result = working.has(key) ? structuredClone(working.get(key)) : undefined;
                  if (typeof req.onsuccess === 'function') req.onsuccess();
                });
                scheduleDrain();
                return req;
              },
              put(val, key) {
                if (!rw) throw new Error('ReadOnlyError');
                const req = { result: key, error: null, onsuccess: null, onerror: null };
                queue.push(() => {
                  if (aborted) return;
                  const prev = working.has(key) ? working.get(key) : undefined;
                  working.set(key, structuredClone(val));
                  if (calcBytes(working) > quotaBytes) {
                    if (prev === undefined) working.delete(key);
                    else working.set(key, prev);
                    const qErr = makeQuotaErr();
                    req.error = qErr;
                    tx.error = qErr;
                    if (typeof req.onerror === 'function') req.onerror();
                    if (!finished) {
                      aborted = true;
                      finished = true;
                      queue.length = 0;
                      if (typeof tx.onabort === 'function') tx.onabort();
                    }
                    return;
                  }
                  if (typeof req.onsuccess === 'function') req.onsuccess();
                });
                scheduleDrain();
                return req;
              },
              delete(key) {
                if (!rw) throw new Error('ReadOnlyError');
                const req = { result: undefined, error: null, onsuccess: null, onerror: null };
                queue.push(() => {
                  if (aborted) return;
                  working.delete(key);
                  if (typeof req.onsuccess === 'function') req.onsuccess();
                });
                scheduleDrain();
                return req;
              },
            };
          },
        };

        return tx;
      },
    };
    return db;
  }

  return {
    open() {
      openCount++;
      const req = {
        result: null,
        error: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
        onblocked: null,
      };
      const finishOpen = () => {
        if (failOpen) {
          req.error = new Error('IndexedDB unavailable');
          if (typeof req.onerror === 'function') req.onerror();
          return;
        }
        const db = makeDB();
        req.result = db;
        if (!upgraded) {
          if (typeof req.onupgradeneeded === 'function') req.onupgradeneeded();
          upgraded = true;
        }
        if (typeof req.onsuccess === 'function') req.onsuccess();
      };
      if (blockMs > 0) {
        const delay = blockMs;
        blockMs = 0;
        queueMicrotask(() => {
          if (typeof req.onblocked === 'function') req.onblocked();
          setTimeout(finishOpen, delay);
        });
      } else {
        queueMicrotask(finishOpen);
      }
      return req;
    },
    _store: storeMap,
    _setQuota(bytes) {
      quotaBytes = bytes;
    },
    _setFailOpen(v) {
      failOpen = v;
    },
    _setCloseOnce(v) {
      failNextTxInvalidState = v;
    },
    _getOpenCount() {
      return openCount;
    },
  };
}

// ---------------------------------------------------------------------------
// Test 1: All 4 career modes round-trip (regression test for struggling/crown ledger bug)
// ---------------------------------------------------------------------------
async function testCareerModesPersistence() {
  clearBackends();
  setGlobalValue('localStorage', createMockLS());

  const expectedCoins = { standard: 320, struggling: 215, ironman: 320, crown: 340 };
  for (const mode of ['standard', 'struggling', 'ironman', 'crown']) {
    const ls = createMockLS();
    setGlobalValue('localStorage', ls);

    const s = C.create('ModeSeed-' + mode, 'Test Farm', mode);
    assert.equal(s.owners[0].coins, expectedCoins[mode]);
    C.storage.validate(s);
    C.checkImport(s);

    await S.write(1, s, 0);
    const loaded0 = await S.read(1);
    assert.equal(loaded0.revision, 1);
    assert.equal(loaded0.owners[0].coins, expectedCoins[mode]);

    playOneDay(s);
    await S.write(1, s, 1);
    const loaded1 = await S.read(1);
    assert.equal(loaded1.revision, 2);
    assert.equal(loaded1.day, 2);

    const baks = await S.backups(1);
    assert.equal(baks.length, 1);
    assert.equal(baks[0].revision, 1);

    const info = await S.inspect(1);
    assert.equal(info.status, 'ok');
    assert.equal(info.backups.length, 1);

    // Tampered opening balance must still fail checkImport
    const tampered = C.create('ModeSeed-' + mode, 'Test Farm', mode);
    tampered.owners[0].coins = expectedCoins[mode] + 5;
    assert.throws(() => C.checkImport(tampered));
  }
}

// ---------------------------------------------------------------------------
// Test 2: Legacy v1 saves (contentVersion 1, missing energy/runs/watchlist/series)
// survive both raw load AND post-migration re-save to contentVersion 2.
// ---------------------------------------------------------------------------
async function testLegacySaveCompatibility() {
  clearBackends();
  setGlobalValue('localStorage', createMockLS());

  const s = C.create('LegacySeed', 'Old Coop');
  playOneDay(s);
  assert.ok(s.matches.length === 32);

  // Strip newer v2 optional fields to emulate a legacy v1 save
  delete s.rulesVersion;
  s.contentVersion = 1;
  delete s.watchlist;
  delete s.savedNews;
  delete s.milestones;
  delete s.series;
  for (const n of s.news) delete n.id;
  for (const m of s.matches) {
    delete m.energy;
    delete m.runs;
    delete m.ratings;
    delete m.temper;
  }

  S.validate(s);
  C.checkImport(s);
  await S.write(1, s, 0);
  const loaded = await S.read(1);
  assert.equal(loaded.contentVersion, 1);

  // Emulate app.js migrated(s) upgrade to contentVersion 2, then save & reload
  loaded.rulesVersion = loaded.rulesVersion ?? 1;
  loaded.contentVersion = 2;
  loaded.watchlist = loaded.watchlist ?? [];
  loaded.savedNews = loaded.savedNews ?? [];
  loaded.milestones = loaded.milestones ?? {};
  C.awardRosettes(loaded);
  C.restoreSeries(loaded);
  loaded.news.forEach((n, i) => {
    n.id = n.id ?? ['past', n.season, n.day, i].join('/');
  });

  await S.write(1, loaded, loaded.revision);
  const reloaded = await S.read(1);
  assert.equal(reloaded.contentVersion, 2);
  assert.equal(reloaded.matches.length, 32);

  // Corrupted energy / after values must still be rejected
  const badEnergy = structuredClone(reloaded);
  badEnergy.matches[0].energy = [5, 0];
  assert.throws(() => C.checkImport(badEnergy));

  const badAfter = structuredClone(reloaded);
  badAfter.matches[0].after = [5, 0];
  assert.throws(() => C.checkImport(badAfter));
}

// ---------------------------------------------------------------------------
// Test 3: Future version protection across validate, read, write, recover, inspect
// ---------------------------------------------------------------------------
async function testFutureVersionProtection() {
  for (const backend of ['localstorage', 'indexeddb']) {
    clearBackends();
    let ls = null;
    let idb = null;
    if (backend === 'localstorage') {
      ls = createMockLS();
      setGlobalValue('localStorage', ls);
    } else {
      idb = createMockIDB();
      setGlobalValue('indexedDB', idb);
    }

    const valid = C.create('FutureCheck');
    await S.write(1, valid, 0);

    for (const [label, futureRec] of [
      ['schema>1', { revision: 5, savedAt: Date.now(), state: { ...structuredClone(valid), schema: 2, revision: 5 } }],
      ['rulesVersion>1', { revision: 5, savedAt: Date.now(), state: { ...structuredClone(valid), rulesVersion: 2, revision: 5 } }],
      ['contentVersion>2', { revision: 5, savedAt: Date.now(), state: { ...structuredClone(valid), contentVersion: 3, revision: 5 } }],
      ['wrapper-schema>1', { schema: 2, revision: 5, payload: {} }],
    ]) {
      if (ls) {
        ls._map.set(LS_PREFIX + 'slot:1:current', JSON.stringify(futureRec));
      } else {
        idb._store.set('slot:1:current', structuredClone(futureRec));
      }

      await assert.rejects(() => S.read(1), (err) => err.code === 'UNSUPPORTED_VERSION', `${backend} ${label} read`);
      await assert.rejects(
        () => S.write(1, structuredClone(valid), 5),
        (err) => err.code === 'UNSUPPORTED_VERSION',
        `${backend} ${label} write must never downgrade in place`
      );
      await assert.rejects(
        () => S.recover(1, structuredClone(valid)),
        (err) => err.code === 'UNSUPPORTED_VERSION',
        `${backend} ${label} recover must never overwrite newer version`
      );

      const info = await S.inspect(1);
      assert.equal(info.status, 'future', `${backend} ${label} inspect`);
      assert.equal(info.code, 'UNSUPPORTED_VERSION');
      assert.equal(info.state, null);

      // Verify raw future record is untouched
      if (ls) {
        assert.equal(ls._map.get(LS_PREFIX + 'slot:1:current'), JSON.stringify(futureRec));
      } else {
        assert.deepEqual(idb._store.get('slot:1:current'), futureRec);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Test 4: write() enforces full checkImport invariants before touching storage
// ---------------------------------------------------------------------------
async function testWriteRejectsInconsistentState() {
  clearBackends();
  const ls = createMockLS();
  setGlobalValue('localStorage', ls);

  const s = C.create('StrictWrite');
  await S.write(1, s, 0);
  playOneDay(s);
  await S.write(1, s, 1);

  const snapBefore = new Map(ls._map);

  // Broken ledger continuity (passes validateState, fails checkImport)
  const badLedger = structuredClone(s);
  badLedger.owners[0].coins += 100;
  await assert.rejects(() => S.write(1, badLedger, 2));

  // Illegal lineup where entrant is also drilling
  const badLineup = C.create('BadLineup');
  C.transact(badLineup, { type: 'lock', plan: { bird: 1, bank: [], drill: null } });
  badLineup.lineups[0].drill = badLineup.lineups[0].bird;
  await assert.rejects(() => S.write(1, badLineup, 2));

  // Empty lots during bid phase
  const badBid = structuredClone(s);
  badBid.day = 2;
  badBid.phase = 'bid';
  badBid.lots = [];
  await assert.rejects(() => S.write(1, badBid, 2));

  // Storage must be 100% untouched after all rejected writes
  assert.deepEqual(ls._map, snapBefore);
  const stillGood = await S.read(1);
  assert.equal(stillGood.revision, 2);
}

// ---------------------------------------------------------------------------
// Test 5: Backup filtering, newest-first sorting & self-healing rotation
// ---------------------------------------------------------------------------
async function testBackupsFilteringAndSelfHealing() {
  for (const backend of ['localstorage', 'indexeddb']) {
    clearBackends();
    let ls = null;
    let idb = null;
    if (backend === 'localstorage') {
      ls = createMockLS();
      setGlobalValue('localStorage', ls);
    } else {
      idb = createMockIDB();
      setGlobalValue('indexedDB', idb);
    }

    const s = C.create('BackupChain-' + backend);
    await S.write(1, s, 0); // rev 1
    playOneDay(s);
    await S.write(1, s, 1); // rev 2 (bak0=1)
    playOneDay(s);
    await S.write(1, s, 2); // rev 3 (bak0=2, bak1=1)

    let baks = await S.backups(1);
    assert.deepEqual(baks.map((x) => x.revision), [2, 1], `${backend} normal backup order`);

    // Corrupt backup:0 (mismatched wrapper revision) while backup:1 (rev 1) stays healthy
    if (ls) {
      const b0 = JSON.parse(ls._map.get(LS_PREFIX + 'slot:1:backup:0'));
      b0.revision = 999;
      ls._map.set(LS_PREFIX + 'slot:1:backup:0', JSON.stringify(b0));
    } else {
      const b0 = idb._store.get('slot:1:backup:0');
      b0.revision = 999;
      idb._store.set('slot:1:backup:0', b0);
    }

    baks = await S.backups(1);
    assert.deepEqual(baks.map((x) => x.revision), [1], `${backend} filters mismatched revision backup`);

    // Next write must NOT clobber healthy backup:1 with corrupted backup:0, and restores backup:0=3
    playOneDay(s);
    await S.write(1, s, 3); // rev 4
    baks = await S.backups(1);
    assert.deepEqual(baks.map((x) => x.revision), [3, 1], `${backend} self-heals backup chain`);

    // Out-of-order backups (backup:0 older than backup:1) must still return newest-first
    if (ls) {
      const a = ls._map.get(LS_PREFIX + 'slot:1:backup:0');
      const b = ls._map.get(LS_PREFIX + 'slot:1:backup:1');
      ls._map.set(LS_PREFIX + 'slot:1:backup:0', b);
      ls._map.set(LS_PREFIX + 'slot:1:backup:1', a);
    } else {
      const a = idb._store.get('slot:1:backup:0');
      const b = idb._store.get('slot:1:backup:1');
      idb._store.set('slot:1:backup:0', b);
      idb._store.set('slot:1:backup:1', a);
    }
    baks = await S.backups(1);
    assert.deepEqual(baks.map((x) => x.revision), [3, 1], `${backend} sorts backups newest-first`);
    if (idb) {
      const k0 = 'slot:1:backup:0', k1 = 'slot:1:backup:1';
      // Active saves can come from older clients where the newest backup
      // was always stored in key 0. A parity hint cannot overrule its revision.
      const legacy = structuredClone(idb._store.get(k1));
      idb._store.set(k1, idb._store.get(k0));
      idb._store.set(k0, legacy);
      await S.write(1, s, 4);
      assert.deepEqual((await S.backups(1)).map(x => x.revision), [4, 3]);
      assert.deepEqual(idb._store.get(k0), legacy);
      await S.write(1, s, 5);
      assert.deepEqual((await S.backups(1)).map(x => x.revision), [5, 4]);
      idb._store.get(k0).state.owners[0].coins = -1;
      await S.write(1, s, 6);
      assert.deepEqual((await S.backups(1)).map(x => x.revision), [6, 4]);
      await S.write(1, s, 7);
      assert.deepEqual((await S.backups(1)).map(x => x.revision), [7, 6]);
      await S.write(1, s, 8);
      assert.deepEqual((await S.backups(1)).map(x => x.revision), [8, 7]);
    }
  }
}

// ---------------------------------------------------------------------------
// Test 6: Recovery under every corruption pattern + healthy-slot protection
// ---------------------------------------------------------------------------
async function testRecoveryPatterns() {
  for (const backend of ['localstorage', 'indexeddb']) {
    clearBackends();
    let ls = null;
    let idb = null;
    if (backend === 'localstorage') {
      ls = createMockLS();
      setGlobalValue('localStorage', ls);
    } else {
      idb = createMockIDB();
      setGlobalValue('indexedDB', idb);
    }

    const s = C.create('Recovery-' + backend);
    await S.write(1, s, 0); // rev 1
    playOneDay(s);
    await S.write(1, s, 1); // rev 2 (bak0=1)
    playOneDay(s);
    await S.write(1, s, 2); // rev 3 (bak0=2, bak1=1)

    const origB0 = ls ? ls._map.get(LS_PREFIX + 'slot:1:backup:0') : structuredClone(idb._store.get('slot:1:backup:0'));
    const origB1 = ls ? ls._map.get(LS_PREFIX + 'slot:1:backup:1') : structuredClone(idb._store.get('slot:1:backup:1'));

    // Refuses to overwrite an already valid slot
    const baks = await S.backups(1);
    await assert.rejects(() => S.recover(1, baks[0]), (err) => err.code === 'SLOT_VALID');

    // Case A: Torn revision mismatch where state.revision (7) > wrapper revision (3)
    const torn = { revision: 3, savedAt: Date.now(), state: { ...structuredClone(s), revision: 7, owners: structuredClone(s.owners) } };
    torn.state.owners[0].coins = -20;
    if (ls) ls._map.set(LS_PREFIX + 'slot:1:current', JSON.stringify(torn));
    else idb._store.set('slot:1:current', torn);

    await assert.rejects(() => S.read(1));
    const infoA = await S.inspect(1);
    assert.equal(infoA.status, 'damaged');
    assert.deepEqual(infoA.backups.map((x) => x.revision), [2, 1]);

    const recA = await S.recover(1, infoA.backups[0]);
    assert.equal(recA.revision, 8, `${backend} recovery revision exceeds both wrapper and state revisions`);
    assert.equal(recA.slotId, 1);
    assert.equal(recA.owners[0].coins, infoA.backups[0].owners[0].coins);

    // Backup chain was NOT polluted with the damaged head
    if (ls) {
      assert.equal(ls._map.get(LS_PREFIX + 'slot:1:backup:0'), origB0);
      assert.equal(ls._map.get(LS_PREFIX + 'slot:1:backup:1'), origB1);
    } else {
      assert.deepEqual(idb._store.get('slot:1:backup:0'), origB0);
      assert.deepEqual(idb._store.get('slot:1:backup:1'), origB1);
    }

    // Case B: Corrupted MAX_SAFE_INTEGER revision must not overflow into unsafe integer
    const huge = { revision: Number.MAX_SAFE_INTEGER, savedAt: Date.now(), state: { bad: true } };
    if (ls) ls._map.set(LS_PREFIX + 'slot:1:current', JSON.stringify(huge));
    else idb._store.set('slot:1:current', huge);

    const recB = await S.recover(1, infoA.backups[0]);
    assert.ok(Number.isSafeInteger(recB.revision) && recB.revision > infoA.backups[0].revision);
    assert.equal((await S.read(1)).revision, recB.revision);

    // Case C: Truncated JSON / "null" literal in localStorage, or non-object in IDB, with zero backups
    if (ls) {
      ls._map.delete(LS_PREFIX + 'slot:1:backup:0');
      ls._map.delete(LS_PREFIX + 'slot:1:backup:1');
      ls._map.set(LS_PREFIX + 'slot:1:current', '{"revision":9,"state":');
    } else {
      idb._store.delete('slot:1:backup:0');
      idb._store.delete('slot:1:backup:1');
      idb._store.set('slot:1:current', 'corrupt-primitive');
    }

    const infoC = await S.inspect(1);
    assert.equal(infoC.status, 'damaged');
    assert.equal(infoC.backups.length, 0);

    // Recovering a damaged slot with no backups using a fresh or imported valid save works cleanly
    const imported = C.create('FreshImport-' + backend);
    const recC = await S.recover(1, imported);
    assert.equal(recC.seed, 'FreshImport-' + backend);
    assert.equal(recC.revision, 1);

    // Follow-up write after recovery succeeds
    const savedRevision=recC.revision;
    playOneDay(recC);
    await S.write(1, recC, savedRevision);
    assert.equal((await S.read(1)).revision, 2);
  }
}

// ---------------------------------------------------------------------------
// Test 7: localStorage quota pressure, safe degradation & rollback guarantees
// ---------------------------------------------------------------------------
async function testLocalStorageQuotaAndRollback() {
  clearBackends();
  const ls = createMockLS();
  setGlobalValue('localStorage', ls);

  const s = C.create('LSQuota');
  await S.write(1, s, 0); // rev 1
  playOneDay(s);
  await S.write(1, s, 1); // rev 2
  playOneDay(s);
  await S.write(1, s, 2); // rev 3 (bak0=2, bak1=1)

  const mapBytes = (m) => {
    let total = 0;
    for (const [k, v] of m.entries()) total += k.length + v.length;
    return total;
  };
  const curKey = LS_PREFIX + 'slot:1:current';
  const curEntryLen = curKey.length + ls._map.get(curKey).length;
  const bak0Key = LS_PREFIX + 'slot:1:backup:0';
  const bak0EntryLen = bak0Key.length + ls._map.get(bak0Key).length;
  const beforeWedged = new Map(ls._map);

  // 7a: Completely wedged storage (every setItem throws QuotaExceededError) preserves ALL 3 keys
  ls._setWedged(true);
  const next4 = structuredClone(s);
  playOneDay(next4);
  const next4EntryLen =
    curKey.length +
    JSON.stringify({ revision: 4, savedAt: Date.now(), state: { ...next4, revision: 4 } }).length;
  await assert.rejects(() => S.write(1, next4, 3), (err) => err.name === 'QuotaExceededError');
  assert.deepEqual(ls._map, beforeWedged, 'wedged localStorage must leave current + both backups intact');
  assert.equal((await S.read(1)).revision, 3);
  assert.deepEqual((await S.backups(1)).map((x) => x.revision), [2, 1]);

  // 7b: Tight byte budget between current 3-key total and new 3-key total:
  // drops backup:1 so current (rev 4) + backup:0 (rev 3) succeed!
  ls._setWedged(false);
  const curTotal = mapBytes(ls._map);
  const tightQuota = Math.max(curTotal, curEntryLen + next4EntryLen) + 500;
  assert.ok(tightQuota < bak0EntryLen + curEntryLen + next4EntryLen, 'tight quota must force 3-copy overflow');
  ls._setQuota(tightQuota);
  await S.write(1, next4, 3);
  assert.equal((await S.read(1)).revision, 4);
  assert.deepEqual((await S.backups(1)).map((x) => x.revision), [3]);

  // 7c: Budget too tight for 2 copies when backup:0 already exists -> rejects and keeps rev 4 + backup:0 (rev 3)
  const beforeTooTight = new Map(ls._map);
  const next5 = structuredClone(next4);
  playOneDay(next5);
  const twoCopyNow = mapBytes(ls._map);
  ls._setQuota(twoCopyNow + 200);
  await assert.rejects(() => S.write(1, next5, 4), (err) => err.name === 'QuotaExceededError');
  assert.deepEqual(ls._map, beforeTooTight, 'failed write under extreme quota must roll back cleanly');

  // 7d: No backups exist yet and 1 copy fits while 2 copies exceed quota -> atomic in-place update saves progress
  const lsSingle = createMockLS();
  setGlobalValue('localStorage', lsSingle);
  const solo = C.create('SingleCopy');
  await S.write(2, solo, 0);
  const soloKey = LS_PREFIX + 'slot:2:current';
  const soloEntryLen = soloKey.length + lsSingle._map.get(soloKey).length;
  playOneDay(solo);
  const nextSoloLen =
    soloKey.length +
    JSON.stringify({ revision: 2, savedAt: Date.now(), state: { ...solo, revision: 2 } }).length;
  assert.ok(nextSoloLen + 500 < soloEntryLen + nextSoloLen);
  lsSingle._setQuota(nextSoloLen + 500);
  await S.write(2, solo, 1);
  assert.equal((await S.read(2)).revision, 2);

  // 7e: Corrupted JSON literal "null" in current slot is rejected on write(expectedRevision=0)
  lsSingle._setQuota(Infinity);
  lsSingle._map.set(LS_PREFIX + 'slot:3:current', 'null');
  await assert.rejects(
    () => S.write(3, C.create('NullGuard'), 0),
    (err) => err.code === 'CORRUPTED_SAVE'
  );
}

// ---------------------------------------------------------------------------
// Test 8: IndexedDB quota pressure, atomic rollback, InvalidStateError & transient block
// ---------------------------------------------------------------------------
async function testIndexedDBResilience() {
  clearBackends();
  // 8a: Transient onblocked resolves within 30ms -> IDB stays active (not permanently failed)
  const idb = createMockIDB({ blockMs: 30 });
  setGlobalValue('indexedDB', idb);

  const s = C.create('IDBResilience');
  await S.write(1, s, 0); // rev 1
  assert.equal(S.volatile, false);
  assert.equal((await S.inspect(1)).backend, 'indexeddb');

  playOneDay(s);
  await S.write(1, s, 1); // rev 2
  playOneDay(s);
  await S.write(1, s, 2); // rev 3 (bak0=2, bak1=1)

  const idbMapBytes = (m) => {
    let total = 0;
    for (const [k, v] of m.entries()) total += k.length + JSON.stringify(v).length;
    return total;
  };
  const curIdbBytes = 'slot:1:current'.length + JSON.stringify(idb._store.get('slot:1:current')).length;
  const bak0IdbBytes = 'slot:1:backup:0'.length + JSON.stringify(idb._store.get('slot:1:backup:0')).length;

  // 8b: Completely full IDB (< 2 copies): aborts atomically, leaving all 3 records intact
  const snapFull = structuredClone(idb._store);
  const next4 = structuredClone(s);
  playOneDay(next4);
  const next4IdbBytes =
    'slot:1:current'.length +
    JSON.stringify({ revision: 4, savedAt: Date.now(), state: { ...next4, revision: 4 } }).length;
  idb._setQuota(curIdbBytes + next4IdbBytes - 1000);
  await assert.rejects(() => S.write(1, next4, 3), (err) => err.name === 'QuotaExceededError');
  assert.deepEqual(idb._store, snapFull, 'IDB quota abort must leave current + both backups intact');

  // 8c: Tight IDB quota (fits 2 copies, overflows 3 copies): retries atomically dropping backup:1
  const idbTightQuota = Math.max(idbMapBytes(idb._store), curIdbBytes + next4IdbBytes) + 500;
  assert.ok(idbTightQuota < bak0IdbBytes + curIdbBytes + next4IdbBytes, 'tight IDB quota must overflow 3 copies');
  idb._setQuota(idbTightQuota);
  await S.write(1, next4, 3);
  assert.equal((await S.read(1)).revision, 4);
  assert.deepEqual((await S.backups(1)).map((x) => x.revision), [3]);

  // 8d: Safari/WebKit idle connection close (InvalidStateError) transparently reopens and succeeds
  idb._setQuota(Infinity);
  const opensBefore = idb._getOpenCount();
  idb._setCloseOnce(true);
  const afterReopen = await S.read(1);
  assert.equal(afterReopen.revision, 4);
  assert.ok(idb._getOpenCount() > opensBefore, 'must reopen IDB after InvalidStateError');

  idb._setCloseOnce(true);
  playOneDay(next4);
  await S.write(1, next4, 4);
  assert.equal((await S.read(1)).revision, 5);
}

// ---------------------------------------------------------------------------
// Test 9: Fallback chain & storage.volatile accuracy (including 0-byte Private Mode)
// ---------------------------------------------------------------------------
async function testFallbackAndVolatileFlag() {
  // 9a: IDB disabled + 0-byte quota empty localStorage -> falls back to memory with volatile=true
  clearBackends();
  setGlobalValue('indexedDB', createMockIDB({ failOpen: true }));
  setGlobalValue('localStorage', createMockLS({ quotaBytes: 0 }));

  const s = C.create('ZeroQuotaPrivate');
  await S.write(1, s, 0);
  assert.equal(S.volatile, true, '0-byte empty localStorage must fall back to volatile memory');
  const infoMem = await S.inspect(1);
  assert.equal(infoMem.backend, 'memory');
  assert.equal(infoMem.volatile, true);
  assert.equal(infoMem.status, 'ok');
  assert.equal((await S.read(1)).revision, 1);

  // 9b: IDB disabled + localStorage getter throws SecurityError -> volatile=true
  defineGlobal('localStorage', {
    get() {
      throw new Error('SecurityError: blocked');
    },
  });
  assert.equal((await S.read(1)).revision, 1);
  assert.equal(S.volatile, true);

  // 9c: IDB disabled + genuinely full localStorage WITH an existing CTL save -> stays on localStorage (volatile=false)
  const fullLS = createMockLS();
  setGlobalValue('localStorage', fullLS);
  const existing = C.create('ExistingFullLS');
  await S.write(2, existing, 0);
  assert.equal(S.volatile, false, 'working localStorage must reset volatile=false');
  fullLS._setWedged(true);
  const readExisting = await S.read(2);
  assert.equal(readExisting.seed, 'ExistingFullLS');
  assert.equal(S.volatile, false, 'full localStorage containing real saves must NOT silently switch to memory');
  await assert.rejects(() => S.write(2, existing, 1), (err) => err.name === 'QuotaExceededError');

  // 9d: Restoring working IDB resets volatile=false
  setGlobalValue('indexedDB', createMockIDB());
  await S.write(3, C.create('BackToIDB'), 0);
  assert.equal(S.volatile, false);
  assert.equal((await S.inspect(3)).backend, 'indexeddb');
}

// ---------------------------------------------------------------------------
// Test 10: Concurrency, revision conflicts & argument guards
// ---------------------------------------------------------------------------
async function testConcurrencyAndGuards() {
  clearBackends();
  setGlobalValue('indexedDB', createMockIDB());

  const s = C.create('ConcurrentTabs');
  await S.write(1, s, 0);

  const tabA = structuredClone(s);
  const tabB = structuredClone(s);
  playOneDay(tabA);
  playOneDay(tabB);

  const results = await Promise.allSettled([S.write(1, tabA, 1), S.write(1, tabB, 1)]);
  const ok = results.filter((r) => r.status === 'fulfilled');
  const failed = results.filter((r) => r.status === 'rejected');
  assert.equal(ok.length, 1, 'exactly one concurrent writer must win');
  assert.equal(failed.length, 1, 'second concurrent writer must hit revision conflict');
  const err = failed[0].reason;
  assert.equal(err.code, 'REVISION_CONFLICT');
  assert.match(err.message, /revision conflict/i);
  assert.equal(err.expectedRevision, 1);
  assert.equal(err.actualRevision, 2);

  // Argument & overflow guards
  await assert.rejects(() => S.write(1, s, Number.MAX_SAFE_INTEGER), RangeError);
  for (const badSlot of [0, 4, '1', null, NaN]) {
    await assert.rejects(() => S.read(badSlot), RangeError);
    await assert.rejects(() => S.backups(badSlot), RangeError);
    await assert.rejects(() => S.inspect(badSlot), RangeError);
    await assert.rejects(() => S.write(badSlot, s, 0), RangeError);
    await assert.rejects(() => S.recover(badSlot, s), RangeError);
  }
}

// ---------------------------------------------------------------------------
// Test 11: Hostile / malformed inputs fail cleanly (never unhandled TypeError)
// ---------------------------------------------------------------------------
async function testMalformedInputsNeverCrashWithTypeError() {
  const base = C.create('MalformedGuard');
  playOneDay(base);

  const rawBadInputs = [
    null,
    undefined,
    42,
    'not-an-object',
    [],
    {},
    { schema: 1, seed: 'x', revision: 0, season: 1, day: 1, phase: 'yard' },
    { schema: 1, seed: 'x', revision: 0, season: 1, day: 1, phase: 'yard', owners: null, birds: null, archive: null },
  ];

  for (const bad of rawBadInputs) {
    assert.throws(
      () => S.validate(bad),
      (err) => err instanceof Error && !(err instanceof TypeError),
      'validate must throw controlled Error, not TypeError'
    );
    assert.throws(
      () => C.checkImport(bad),
      (err) => err instanceof Error && !(err instanceof TypeError),
      'checkImport must throw controlled Error, not TypeError'
    );
  }

  const mutations = [
    (x) => { x.owners = null; },
    (x) => { x.birds = null; },
    (x) => { x.archive = null; },
    (x) => { x.archive = [null]; },
    (x) => { x.board = []; },
    (x) => { x.expanded = 'oops'; },
    (x) => { x.watchlist = 'not-an-array'; },
    (x) => { x.milestones = JSON.parse('{"__proto__":{"season":1,"day":1}}'); },
    (x) => { x.owners[0].sign = 99999; },
    (x) => { x.owners[0].goldenBird = 99999; },
    (x) => { x.goldenMatch = false; },
    (x) => { x.runback = null; },
    (x) => { x.news = ['plain-string-breaks-checkImport']; },
    (x) => { x.honors = [null]; },
  ];

  for (let i = 0; i < mutations.length; i++) {
    const copy = structuredClone(base);
    mutations[i](copy);
    assert.throws(
      () => C.checkImport(S.validate(copy)),
      (err) => err instanceof Error && !(err instanceof TypeError),
      `mutation #${i} must reject without TypeError`
    );
  }
}

// ---------------------------------------------------------------------------
// Test 12: inspect(slot) empty slot with surviving backup can be recovered
// ---------------------------------------------------------------------------
async function testEmptyHeadWithSurvivingBackup() {
  clearBackends();
  const ls = createMockLS();
  setGlobalValue('localStorage', ls);

  const s = C.create('OrphanBackup');
  await S.write(1, s, 0);
  playOneDay(s);
  await S.write(1, s, 1);

  // Delete only current key (simulating partial eviction)
  ls._map.delete(LS_PREFIX + 'slot:1:current');

  assert.equal(await S.read(1), null);
  const info = await S.inspect(1);
  assert.equal(info.status, 'empty');
  assert.equal(info.state, null);
  assert.equal(info.backups.length, 1);
  assert.equal(info.backups[0].revision, 1);

  // Recover restores the surviving backup cleanly
  const restored = await S.recover(1, info.backups[0]);
  assert.equal(restored.seed, 'OrphanBackup');
  assert.equal(restored.revision, 2);
  assert.equal((await S.inspect(1)).status, 'ok');
}

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
(async () => {
  try {
    await testCareerModesPersistence();
    await testLegacySaveCompatibility();
    await testFutureVersionProtection();
    await testWriteRejectsInconsistentState();
    await testBackupsFilteringAndSelfHealing();
    await testRecoveryPatterns();
    await testLocalStorageQuotaAndRollback();
    await testIndexedDBResilience();
    await testFallbackAndVolatileFlag();
    await testConcurrencyAndGuards();
    await testMalformedInputsNeverCrashWithTypeError();
    await testEmptyHeadWithSurvivingBackup();
    console.log(
      'PASS save-recovery: 12 suites (career modes, legacy v1 migration, future-version guard, strict write validation, backup self-healing, corruption recovery, localStorage/IDB quota & rollback, InvalidStateError reopen, volatile/private-mode fallback, concurrency, hostile JSON, orphan backup recovery)'
    );
  } finally {
    clearBackends();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
