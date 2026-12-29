(() => {
  'use strict';

  const C = (globalThis.CTL = globalThis.CTL || {});

  const DB_NAME = 'chicken-tycoon-league';
  const DB_VERSION = 1;
  const STORE_NAME = 'slots';
  const LS_PREFIX = 'ctl:v1:';
  const LOCK_PREFIX = 'chicken-tycoon-league:v1:slot:';

  const validTriggers=a=>Array.isArray(a)&&a.length===2&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=7);
  const MAX_SAVE_BYTES = 8 * 1024 * 1024;
  const OWNER_COUNT = 64;
  const DIV_COUNT = 8;
  const DIV_SIZE = 8;
  const SCHEDULE_DAYS = 7;
  const FIXTURES_PER_DAY = 32;
  const MAX_SEASON = 1000000;
  const MAX_RETIRED_AGE = 10000;
  const MAX_RIVALRY = 1000000;
  const MAX_BIRDS = 100000;
  const MAX_MATCHES = 1024;
  const MAX_LEDGER = 20000;
  const MAX_NEWS = 2000;
  const MAX_LOTS = 64;
  const MAX_SALES = 256;
  const MAX_MEMORIES = 64;
  const MAX_DECOR = 32;
  const MAX_TRANSFERS = 200;

  const PHASES = new Set([
    'yard',
    'lineup',
    'results',
    'sell',
    'bid',
    'receipt',
    'fair',
    'recap',
  ]);
  const MARKET_DAYS = new Set([2, 5, 8]);
  const BIRD_STATUSES = new Set(['active', 'pasture', 'retired', 'rehomed', 'lot']);

  const OWN_PROP = Object.prototype.hasOwnProperty;

  function hasOwn(obj, key) {
    return OWN_PROP.call(obj, key);
  }

  function assertNoPoisonKeys(root) {
    if (typeof root !== 'object' || root === null) return;
    const seen = new Set();
    const stack = [root];
    while (stack.length > 0) {
      const cur = stack.pop();
      if (seen.has(cur)) continue;
      seen.add(cur);
      if (hasOwn(cur, '__proto__') || hasOwn(cur, 'constructor') || hasOwn(cur, 'prototype')) {
        fail('forbidden key in save payload');
      }
      if (Array.isArray(cur)) {
        for (let i = 0; i < cur.length; i++) {
          const v = cur[i];
          if (typeof v === 'object' && v !== null) stack.push(v);
        }
      } else {
        const keys = Object.keys(cur);
        for (let i = 0; i < keys.length; i++) {
          const v = cur[keys[i]];
          if (typeof v === 'object' && v !== null) stack.push(v);
        }
      }
    }
  }

  function isPlainObject(v) {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
    const proto = Object.getPrototypeOf(v);
    return proto === Object.prototype || proto === null;
  }

  function isIntInRange(v, min, max) {
    return Number.isSafeInteger(v) && v >= min && v <= max;
  }

  function isNonNegInt(v) {
    return Number.isSafeInteger(v) && v >= 0;
  }

  function isPosInt(v) {
    return Number.isSafeInteger(v) && v >= 1;
  }

  function isStringLen(v, min, max) {
    return typeof v === 'string' && v.length >= min && v.length <= max;
  }

  function fail(msg, code) {
    const err = new Error('Invalid save: ' + msg);
    err.code = code || 'INVALID_SAVE';
    throw err;
  }

  function makeVersionError() {
    const err = new Error('This slot needs a newer version of the game.');
    err.code = 'UNSUPPORTED_VERSION';
    return err;
  }

  function makeCorruptError(msg) {
    const err = new Error(msg);
    err.code = 'CORRUPTED_SAVE';
    return err;
  }

  function isFutureState(st) {
    if (!isPlainObject(st)) return false;
    return (
      (typeof st.schema === 'number' && Number.isFinite(st.schema) && st.schema > 1) ||
      (typeof st.rulesVersion === 'number' && Number.isFinite(st.rulesVersion) && st.rulesVersion > 1) ||
      (typeof st.contentVersion === 'number' && Number.isFinite(st.contentVersion) && st.contentVersion > 2)
    );
  }

  function isFutureRecord(rec) {
    if (!isPlainObject(rec)) return false;
    return isFutureState(rec) || isFutureState(rec.state);
  }

  function assertSlot(slot) {
    if (slot !== 1 && slot !== 2 && slot !== 3) {
      throw new RangeError('Invalid save slot: expected 1, 2, or 3');
    }
  }

  function assertExpectedRevision(expectedRevision) {
    if (!isNonNegInt(expectedRevision) || expectedRevision >= Number.MAX_SAFE_INTEGER) {
      throw new RangeError('Invalid expectedRevision: expected a non-negative safe integer');
    }
  }

  function utf8ByteLength(str) {
    if (str.length > MAX_SAVE_BYTES) return str.length;
    if (str.length * 3 <= MAX_SAVE_BYTES) return str.length;
    if (typeof TextEncoder === 'function') {
      return new TextEncoder().encode(str).byteLength;
    }
    let bytes = 0;
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      if (code < 0x80) {
        bytes += 1;
      } else if (code < 0x800) {
        bytes += 2;
      } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
        const next = str.charCodeAt(i + 1);
        if (next >= 0xdc00 && next <= 0xdfff) {
          bytes += 4;
          i++;
        } else {
          bytes += 3;
        }
      } else {
        bytes += 3;
      }
    }
    return bytes;
  }

  function isQuotaError(err) {
    if (!err || typeof err !== 'object') return false;
    return (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 'QUOTA_EXCEEDED' ||
      err.code === 22 ||
      err.code === 1014
    );
  }

  function makeRevisionError(slot, expected, actual) {
    const err = new Error(
      `Revision conflict on slot ${slot}: expected ${expected}, found ${actual}`
    );
    err.name = 'RevisionConflictError';
    err.code = 'REVISION_CONFLICT';
    err.slot = slot;
    err.expectedRevision = expected;
    err.actualRevision = actual;
    return err;
  }

  function currentKey(slot) {
    return `slot:${slot}:current`;
  }

  function backupKey(slot, index) {
    return `slot:${slot}:backup:${index}`;
  }

  // ---------------------------------------------------------------------------
  // Synchronous validation
  // ---------------------------------------------------------------------------

  function validateFixtureList(list, label) {
    if (!Array.isArray(list) || list.length !== FIXTURES_PER_DAY) {
      fail(`${label} must be an array of ${FIXTURES_PER_DAY} fixtures`);
    }
    const seen = new Uint8Array(OWNER_COUNT);
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (!isPlainObject(f)) fail(`${label}[${i}] must be an object`);
      if (!isIntInRange(f.a, 0, OWNER_COUNT - 1)) fail(`${label}[${i}].a invalid`);
      if (!isIntInRange(f.b, 0, OWNER_COUNT - 1)) fail(`${label}[${i}].b invalid`);
      if (f.a === f.b) fail(`${label}[${i}] cannot pair an owner with itself`);
      if (!isIntInRange(f.course, 0, 6)) fail(`${label}[${i}].course invalid`);
      if (f.rank !== undefined && !isIntInRange(f.rank, 1, 8)) fail(`${label}[${i}].rank invalid`);
      if (seen[f.a] || seen[f.b]) {
        fail(`${label} assigns an owner more than once`);
      }
      seen[f.a] = 1;
      seen[f.b] = 1;
    }
  }

  function validateOwner(o, idx, rostered) {
    const p = `owners[${idx}]`;
    if (!isPlainObject(o)) fail(`${p} must be an object`);
    if (o.id !== idx) fail(`${p}.id must equal ${idx}`);
    if (!isStringLen(o.farm, 1, 100)) fail(`${p}.farm invalid`);
    if (!isStringLen(o.name, 1, 100)) fail(`${p}.name invalid`);
    if (!isIntInRange(o.div, 0, DIV_COUNT - 1)) fail(`${p}.div invalid`);
    if (!isIntInRange(o.style, 0, 5)) fail(`${p}.style invalid`);
    if (!isIntInRange(o.risk, 0, 100)) fail(`${p}.risk invalid`);
    if (!isIntInRange(o.favorite, 0, 2)) fail(`${p}.favorite invalid`);
    if (!isNonNegInt(o.coins)) fail(`${p}.coins must be a non-negative integer`);
    if (!isIntInRange(o.slots, 3, 5)) fail(`${p}.slots must be 3..5`);
    if (!Array.isArray(o.roster)) fail(`${p}.roster must be an array`);
    if (o.roster.length > o.slots) fail(`${p}.roster exceeds slots`);
    for (let r = 0; r < o.roster.length; r++) {
      const bid = o.roster[r];
      if (!isPosInt(bid)) fail(`${p}.roster[${r}] must be a positive integer`);
      if (rostered.has(bid)) fail(`bird ${bid} appears in multiple roster entries`);
      rostered.set(bid, idx);
    }
    if (!isNonNegInt(o.prestige)) fail(`${p}.prestige invalid`);
    if (!isNonNegInt(o.wins)) fail(`${p}.wins invalid`);
    if (!isNonNegInt(o.heats)) fail(`${p}.heats invalid`);
    if (!isNonNegInt(o.titles)) fail(`${p}.titles invalid`);
    if (!isPlainObject(o.rivalry)) fail(`${p}.rivalry must be an object`);
    const rivKeys = Object.keys(o.rivalry);
    if (rivKeys.length > OWNER_COUNT) fail(`${p}.rivalry exceeds owner count`);
    for (let k = 0; k < rivKeys.length; k++) {
      const key = rivKeys[k];
      const oid = Number(key);
      if (!isIntInRange(oid, 0, OWNER_COUNT - 1) || String(oid) !== key) {
        fail(`${p}.rivalry key "${key}" invalid`);
      }
      if (!isIntInRange(o.rivalry[key], 0, MAX_RIVALRY)) {
        fail(`${p}.rivalry["${key}"] invalid`);
      }
    }
    if (!Array.isArray(o.memories) || o.memories.length > MAX_MEMORIES) {
      fail(`${p}.memories invalid`);
    }
    for (let m = 0; m < o.memories.length; m++) {
      const mem = o.memories[m];
      if (!isStringLen(mem, 0, 500) && !isPlainObject(mem)) {
        fail(`${p}.memories[${m}] invalid`);
      }
    }
    if (!Array.isArray(o.decor) || o.decor.length > MAX_DECOR) {
      fail(`${p}.decor invalid`);
    }
    for (let d = 0; d < o.decor.length; d++) {
      const item = o.decor[d];
      if (!isStringLen(item, 1, 64) && !isNonNegInt(item)) {
        fail(`${p}.decor[${d}] invalid`);
      }
    }
    if (typeof o.golden !== 'boolean') fail(`${p}.golden must be boolean`);
    if (!isNonNegInt(o.raised)) fail(`${p}.raised invalid`);
    if (o.scarf !== undefined && !isIntInRange(o.scarf, 0, 7)) fail(`${p}.scarf invalid`);
    if (o.crest !== undefined && !isNonNegInt(o.crest)) fail(`${p}.crest invalid`);
    if (o.sign !== undefined && o.sign !== null && !isPosInt(o.sign)) fail(`${p}.sign invalid`);
    if (o.goldenBird !== undefined && !isPosInt(o.goldenBird)) fail(`${p}.goldenBird invalid`);
    if (
      o.pasture !== undefined &&
      (!Array.isArray(o.pasture) ||
        o.pasture.length > 15 ||
        new Set(o.pasture).size !== o.pasture.length ||
        !o.pasture.every((bid) => isPosInt(bid)))
    ) {
      fail(`${p}.pasture invalid`);
    }
    if (
      o.projects !== undefined &&
      (!Array.isArray(o.projects) ||
        !o.projects.every((i) => isIntInRange(i, 0, C.projects.length - 1)) ||
        new Set(o.projects).size !== o.projects.length)
    ) {
      fail('Invalid farm projects');
    }
  }

  function validateTransfer(t, label, season, day) {
    if (!isPlainObject(t)) fail(`${label} must be an object`);
    if (!isIntInRange(t.from, -1, OWNER_COUNT - 1)) fail(`${label}.from invalid`);
    if (!isIntInRange(t.to, -1, OWNER_COUNT - 1)) fail(`${label}.to invalid`);
    if (!isNonNegInt(t.price)) fail(`${label}.price invalid`);
    if (!isIntInRange(t.season, 1, season)) fail(`${label}.season invalid`);
    if (!isIntInRange(t.day, 1, 8)) fail(`${label}.day invalid`);
    if (t.season === season && t.day > day) fail(`${label}.day cannot be in the future`);
  }

  function validateBird(b, id, s, rostered) {
    const p = `birds[${id}]`;
    if (!isPlainObject(b)) fail(`${p} must be an object`);
    if (b.id !== id) fail(`${p}.id must match key ${id}`);
    if(b.knack!==undefined&&![0,1,2].includes(b.knack))fail('Invalid founder talent');
    if(b.podium!==undefined){
      const triple=a=>Array.isArray(a)&&a.length===3&&a.every(v=>isIntInRange(v,0,s.season*20));
      if(!isPlainObject(b.podium)||!triple(b.podium.xp)||!triple(b.podium.medals))fail('Invalid Olympic progress');
    }
    if (b.legacyChick !== undefined) {
      const child = isPosInt(b.legacyChick) && hasOwn(s.birds, String(b.legacyChick)) ? s.birds[b.legacyChick] : null;
      if (
        !isPlainObject(child) ||
        b.status !== 'retired' ||
        child.breeder !== 0 ||
        !Array.isArray(child.parents) ||
        !child.parents.includes(b.id)
      ) {
        fail('Invalid heritage record');
      }
    }
    if(b.breed!==undefined&&!isIntInRange(b.breed,0,C.breeds.length-1))fail('Unknown chicken type');
    if(b.plume!==undefined&&(!b.breed||!isIntInRange(b.plume,0,3)))fail('Unknown chicken color set');
    if(b.build!==undefined&&(!isIntInRange(b.build,0,3)||b.build&&!b.drill?.[b.build-1]))fail('Untrained build');
    if(b.habits!==undefined&&(typeof b.habits!=='string'||!/^[WCD]{0,4}$/.test(b.habits)))fail('Invalid habits');
    if(b.rosettes!==undefined){
      const seen=new Set();
      if(!Array.isArray(b.rosettes))fail(`${p}.rosettes invalid`);
      for(const r of b.rosettes){
        if(!isPlainObject(r)||!isIntInRange(r.season,1,s.season)||!isIntInRange(r.day,1,8)||
           !isIntInRange(r.owner,0,OWNER_COUNT-1)||seen.has(r.season))fail(`${p}.rosette invalid`);
        seen.add(r.season);
      }
    }
    if (typeof b.status !== 'string' || !BIRD_STATUSES.has(b.status)) {
      fail(`${p}.status invalid`);
    }

    const compact = b.status === 'retired' || b.status === 'rehomed';

    if (b.name !== undefined || !compact) {
      if (!isStringLen(b.name, 1, 80)) fail(`${p}.name invalid`);
    }
    if (b.owner !== undefined || !compact) {
      const minOwner = b.status === 'active' ? 0 : -1;
      if (!isIntInRange(b.owner, minOwner, OWNER_COUNT - 1)) fail(`${p}.owner invalid`);
    }
    if (b.breeder !== undefined || !compact) {
      if (!isIntInRange(b.breeder, -1, OWNER_COUNT - 1)) fail(`${p}.breeder invalid`);
    }
    if (b.parents !== undefined || !compact) {
      if (!Array.isArray(b.parents) || (b.parents.length !== 0 && b.parents.length !== 2)) {
        fail(`${p}.parents must be [] or [motherId, fatherId]`);
      }
      if (b.parents.length === 2) {
        const [mId, fId] = b.parents;
        if (!isPosInt(mId) || !isPosInt(fId)) fail(`${p}.parents IDs invalid`);
        if (mId === fId) fail(`${p}.parents cannot be identical`);
        if (mId >= id || fId >= id) fail(`${p}.parents must precede child band ID`);
      }
    }
    if (b.age !== undefined || !compact) {
      const maxAge = compact ? MAX_RETIRED_AGE : 5;
      if (!isIntInRange(b.age, 1, maxAge)) fail(`${p}.age invalid`);
    }
    if (b.sex !== undefined || !compact) {
      if (b.sex !== 'H' && b.sex !== 'R') fail(`${p}.sex must be 'H' or 'R'`);
    }
    if (b.base !== undefined || !compact) {
      if (!Array.isArray(b.base) || b.base.length !== 3) fail(`${p}.base must have 3 stats`);
      let sum = 0;
      for (let i = 0; i < 3; i++) {
        if (!isIntInRange(b.base[i], 2, 8)) fail(`${p}.base[${i}] must be 2..8`);
        sum += b.base[i];
      }
      if (sum !== 15) fail(`${p}.base must sum to 15`);
    }
    if (b.drill !== undefined || !compact) {
      if (!Array.isArray(b.drill) || b.drill.length !== 3) fail(`${p}.drill must have 3 entries`);
      let sum = 0;
      for (let i = 0; i < 3; i++) {
        if (!isIntInRange(b.drill[i], 0, 2)) fail(`${p}.drill[${i}] must be 0..2`);
        sum += b.drill[i];
      }
      if (sum > 3) fail(`${p}.drill total cannot exceed 3`);
    }
    if (b.quirk !== undefined || !compact) {
      if (!isIntInRange(b.quirk, 0, 5)) fail(`${p}.quirk invalid`);
    }
    if (b.pep !== undefined || !compact) {
      if (!isIntInRange(b.pep, 0, 4)) fail(`${p}.pep invalid`);
    }
    if (b.run !== undefined || !compact) {
      if (!isIntInRange(b.run, 0, 4)) fail(`${p}.run invalid`);
    }
    if (b.best !== undefined || !compact) {
      if (!isIntInRange(b.best, 0, 5)) fail(`${p}.best invalid`);
    }
    if (b.run !== undefined && b.best !== undefined && b.run > b.best) {
      fail(`${p}.run cannot exceed best`);
    }
    if (b.wins !== undefined || !compact) {
      if (!isNonNegInt(b.wins)) fail(`${p}.wins invalid`);
    }
    if (b.starts !== undefined || !compact) {
      if (!isNonNegInt(b.starts)) fail(`${p}.starts invalid`);
    }
    if (b.wins !== undefined && b.starts !== undefined && b.wins > b.starts) {
      fail(`${p}.wins cannot exceed starts`);
    }
    if (b.titles !== undefined || !compact) {
      if (!isNonNegInt(b.titles)) fail(`${p}.titles invalid`);
    }
    if (b.titles !== undefined && b.wins !== undefined && b.titles > b.wins) {
      fail(`${p}.titles cannot exceed wins`);
    }
    if (b.color !== undefined || !compact) {
      if (!isIntInRange(b.color, 0, 3)) fail(`${p}.color invalid`);
    }
    if (b.mist !== undefined || !compact) {
      if (!isIntInRange(b.mist, 0, 2)) fail(`${p}.mist invalid`);
    }
    if (b.stripe !== undefined || !compact) {
      if (!isIntInRange(b.stripe, 0, 2)) fail(`${p}.stripe invalid`);
    }
    if (b.comb !== undefined || !compact) {
      if (!isIntInRange(b.comb, 0, 2)) fail(`${p}.comb invalid`);
    }
    if (b.tail !== undefined || !compact) {
      if (!isIntInRange(b.tail, 0, 2)) fail(`${p}.tail invalid`);
    }
    if (b.loan !== undefined || !compact) {
      if (typeof b.loan !== 'boolean') fail(`${p}.loan must be boolean`);
    }
    if (b.bought !== undefined || !compact) {
      if (!isIntInRange(b.bought, 0, s.season)) fail(`${p}.bought invalid`);
    }
    if (b.transfers !== undefined || !compact) {
      if (!Array.isArray(b.transfers) || b.transfers.length > MAX_TRANSFERS) {
        fail(`${p}.transfers invalid`);
      }
      for (let i = 0; i < b.transfers.length; i++) {
        const t=b.transfers[i];
        validateTransfer(t, `${p}.transfers[${i}]`, s.season, s.day);
        if(t.auction!==undefined||t.won!==undefined||t.starChick!==undefined){
          if(t.auction!==true||t.to!==0||t.from===0||t.season<3||![2,5,8].includes(t.day))fail('Invalid auction purchase');
          if(t.won!==undefined&&(!isIntInRange(t.won,t.season,Math.min(s.season,t.season+1))||
            (t.won===t.season&&(t.day===8||s.season===t.season&&s.day<=t.day))))fail('Invalid Market Star win');
          if (t.starChick !== undefined) {
            const child = isPosInt(t.starChick) && hasOwn(s.birds, String(t.starChick)) ? s.birds[t.starChick] : null;
            if (
              !t.won ||
              !isPlainObject(child) ||
              child.breeder !== 0 ||
              !Array.isArray(child.parents) ||
              !child.parents.includes(b.id)
            ) {
              fail('Invalid Market Star chick');
            }
          }
        }
      }
    }

    // Active ownership and roster membership must agree.
    const rosterOwner = rostered.get(id);
    if (b.status === 'active') {
      if (rosterOwner !== b.owner) {
        fail(`${p} active ownership (${b.owner}) disagrees with roster`);
      }
    } else if (b.status === 'pasture') {
      if (
        b.owner !== 0 ||
        b.loan ||
        rosterOwner !== undefined ||
        !Array.isArray(s.owners[0].pasture) ||
        !s.owners[0].pasture.includes(id)
      ) {
        fail('Invalid pasture membership');
      }
    } else if (compact || b.status === 'lot') {
      if (rosterOwner !== undefined) {
        fail(`${p} with status '${b.status}' cannot be on a roster`);
      }
    }
  }

  function validateState(s, checkSize) {
    if (!isPlainObject(s)) fail('state must be a plain object');
    if (isFutureState(s)) throw makeVersionError();
    assertNoPoisonKeys(s);
    if (s.schema !== 1) fail('unsupported schema version');
    if (s.rulesVersion !== undefined && s.rulesVersion !== 1) fail('unsupported rules version');
    if (s.welcome !== undefined && (s.welcome !== true || s.season !== 1)) fail('invalid first season');
    if (s.contentVersion !== undefined && s.contentVersion !== 1 && s.contentVersion !== 2) {
      fail('unsupported content version');
    }
    if (s.mode !== undefined && !['standard','struggling','ironman','crown'].includes(s.mode)) fail('mode invalid');
    if (!isStringLen(s.seed, 1, 128)) fail('seed must be a non-empty string (<= 128 chars)');
    if (!isNonNegInt(s.revision)) fail('revision must be a non-negative integer');
    if (!isIntInRange(s.season, 1, MAX_SEASON)) fail('season invalid');
    if (!isIntInRange(s.day, 1, 8)) fail('day must be 1..8');
    if (typeof s.phase !== 'string' || !PHASES.has(s.phase)) fail('phase invalid');
    if ((s.phase === 'sell' || s.phase === 'bid' || s.phase === 'receipt') && !MARKET_DAYS.has(s.day)) {
      fail(`market phase '${s.phase}' illegal on day ${s.day}`);
    }
    if ((s.phase === 'fair' || s.phase === 'recap') && s.day !== 8) {
      fail(`phase '${s.phase}' illegal on day ${s.day}`);
    }
    if (!isPosInt(s.nextBand)) fail('nextBand must be a positive integer');
    if (s.savedAt !== undefined && !isNonNegInt(s.savedAt) && !isStringLen(s.savedAt, 1, 64)) {
      fail('savedAt invalid');
    }
    if (s.slotId !== undefined && s.slotId !== 1 && s.slotId !== 2 && s.slotId !== 3) {
      fail('slotId invalid');
    }
    if (s.board !== undefined && !isPlainObject(s.board)) fail('board must be an object');
    const validateArchiveEntry = (r, label) => {
      if (!isPlainObject(r)) fail(`${label} must be an object`);
      if (!isIntInRange(r.season, 1, s.season)) fail(`${label}.season invalid`);
      if (r.div !== undefined && !isIntInRange(r.div, 0, DIV_COUNT - 1)) fail(`${label}.div invalid`);
      if (r.to !== undefined && !isIntInRange(r.to, 0, DIV_COUNT - 1)) fail(`${label}.to invalid`);
      if (r.rank !== undefined && !isIntInRange(r.rank, 1, 8)) fail(`${label}.rank invalid`);
      if (r.wins !== undefined && !isIntInRange(r.wins, 0, 7)) fail(`${label}.wins invalid`);
      if (r.dues !== undefined && !isNonNegInt(r.dues)) fail(`${label}.dues invalid`);
      if (
        r.retired !== undefined &&
        (!Array.isArray(r.retired) || r.retired.length > 64 || !r.retired.every((id) => isPosInt(id) && id < s.nextBand))
      ) {
        fail(`${label}.retired invalid`);
      }
      if (
        r.loans !== undefined &&
        (!Array.isArray(r.loans) || r.loans.length > 16 || !r.loans.every((id) => isPosInt(id) && id < s.nextBand))
      ) {
        fail(`${label}.loans invalid`);
      }
    };
    if (!Array.isArray(s.archive) || s.archive.length > Math.min(10000, s.season)) {
      fail('archive invalid or exceeds cap');
    }
    for (let i = 0; i < s.archive.length; i++) {
      validateArchiveEntry(s.archive[i], `archive[${i}]`);
    }
    if (s.seasonReport !== undefined && s.seasonReport !== null) {
      validateArchiveEntry(s.seasonReport, 'seasonReport');
    }
    if (s.expanded !== undefined && s.expanded !== null) {
      if (!isPlainObject(s.expanded)) fail('expanded must be an object');
      const expKeys = Object.keys(s.expanded);
      if (expKeys.length > OWNER_COUNT) fail('expanded exceeds owner count');
      for (let i = 0; i < expKeys.length; i++) {
        const key = expKeys[i];
        const oid = Number(key);
        if (!isIntInRange(oid, 0, OWNER_COUNT - 1) || String(oid) !== key) {
          fail(`expanded key "${key}" invalid`);
        }
        if (!isNonNegInt(s.expanded[key])) fail(`expanded["${key}"] invalid`);
      }
    }

    // Owners
    if (!Array.isArray(s.owners) || s.owners.length !== OWNER_COUNT) {
      fail(`owners must be an array of length ${OWNER_COUNT}`);
    }
    const rostered = new Map();
    for (let i = 0; i < OWNER_COUNT; i++) {
      validateOwner(s.owners[i], i, rostered);
    }

    // Divisions
    if (!Array.isArray(s.divisions) || s.divisions.length !== DIV_COUNT) {
      fail(`divisions must be an array of ${DIV_COUNT} divisions`);
    }
    const seenOwners = new Uint8Array(OWNER_COUNT);
    for (let d = 0; d < DIV_COUNT; d++) {
      const div = s.divisions[d];
      if (!Array.isArray(div) || div.length !== DIV_SIZE) {
        fail(`divisions[${d}] must have length ${DIV_SIZE}`);
      }
      for (let seat = 0; seat < DIV_SIZE; seat++) {
        const oid = div[seat];
        if (!isIntInRange(oid, 0, OWNER_COUNT - 1)) {
          fail(`divisions[${d}][${seat}] invalid owner ID`);
        }
        if (seenOwners[oid]) fail(`owner ${oid} duplicated in divisions`);
        seenOwners[oid] = 1;
        if (s.owners[oid].div !== d) {
          fail(`owner ${oid} div (${s.owners[oid].div}) disagrees with divisions[${d}]`);
        }
      }
    }

    // Birds dictionary
    if (!isPlainObject(s.birds)) fail('birds must be a plain object');
    const birdKeys = Object.keys(s.birds);
    if (birdKeys.length > MAX_BIRDS) fail('birds exceeds maximum entry cap');
    for (let i = 0; i < birdKeys.length; i++) {
      const key = birdKeys[i];
      const id = Number(key);
      if (!isPosInt(id) || String(id) !== key) fail(`birds key "${key}" invalid`);
      if (id >= s.nextBand) fail(`bird ID ${id} must be less than nextBand (${s.nextBand})`);
      validateBird(s.birds[key], id, s, rostered);
    }
    for (const [bid, oid] of rostered.entries()) {
      const key = String(bid);
      if (!hasOwn(s.birds, key)) {
        fail(`owner ${oid} roster references missing bird ${bid}`);
      }
    }
    for (let i = 0; i < OWNER_COUNT; i++) {
      const o = s.owners[i];
      if (o.pasture !== undefined) {
        for (let j = 0; j < o.pasture.length; j++) {
          const pid = o.pasture[j];
          if (!hasOwn(s.birds, String(pid))) {
            fail(`owners[${i}].pasture references missing bird ${pid}`);
          }
          const pb = s.birds[String(pid)];
          if (pb.status !== 'pasture' || pb.owner !== i || pb.loan || rostered.has(pid)) {
            fail(`owners[${i}].pasture[${j}] invalid pasture bird ${pid}`);
          }
        }
      }
      if (o.sign !== undefined && o.sign !== null) {
        if (!hasOwn(s.birds, String(o.sign))) {
          fail(`owners[${i}].sign references missing bird ${o.sign}`);
        }
        if (i === 0) {
          const sb = s.birds[String(o.sign)];
          if (sb.status !== 'retired' || sb.loan || (!sb.playerOwned && sb.breeder !== 0)) {
            fail(`owners[0].sign must reference a non-loan Hall of Fame retired bird`);
          }
        }
      }
      if (o.goldenBird !== undefined && !hasOwn(s.birds, String(o.goldenBird))) {
        // Older seasons could prune retired rival champions. Their allocated IDs
        // are historical references. The player's champion must always exist.
        if (i === 0 || !o.golden || o.goldenBird >= s.nextBand)
          fail(`owners[${i}].goldenBird references missing bird ${o.goldenBird}`);
      }
    }

    const validDate=r=>isPlainObject(r)&&isIntInRange(r.season,1,s.season)&&isIntInRange(r.day,1,8);
    if(s.series!==undefined){
      if(!isPlainObject(s.series))fail('Invalid series');
      for(const [k,r] of Object.entries(s.series)){
        const t=isPlainObject(r)?r.last:null;
        if(!isIntInRange(+k,1,63)||String(+k)!==k||!isPlainObject(r)||!validDate(t)||typeof t.won!=='boolean'||
           !isIntInRange(t.score,0,3)||!isIntInRange(t.course,0,6)||!isStringLen(t.star,1,80)||
           ![r.wins,r.losses,r.flags].every(isNonNegInt)||r.flags>r.wins)fail('Invalid rival record');
      }
    }
    if(s.discoveries!==undefined){
      if(!isPlainObject(s.discoveries))fail('Invalid discoveries');
      for(const [k,r] of Object.entries(s.discoveries)){
        if(String(+k)!==k||!isIntInRange(+k,1,C.breeds.length-1)||!isPlainObject(r)||!isIntInRange(r.season,1,s.season)||!isPosInt(r.bird)||
          !hasOwn(s.birds,String(r.bird))||s.birds[r.bird].breed!==+k||s.birds[r.bird].breeder!==0)fail('Invalid discovery');
      }
    }
    if(s.eggPlan!==undefined){
      const r=s.eggPlan;
      if(s.phase==='recap'||!isPlainObject(r)||!isIntInRange(r.breed,0,C.breeds.length-1)||!isPosInt(r.hen)||!isPosInt(r.roo)||
         !hasOwn(s.birds,String(r.hen))||!hasOwn(s.birds,String(r.roo)))fail('Invalid egg plan');
      const hen=s.birds[r.hen],roo=s.birds[r.roo];
      const mp=Array.isArray(hen.parents)?hen.parents:[],fp=Array.isArray(roo.parents)?roo.parents:[];
      const related=mp.includes(r.roo)||fp.includes(r.hen)||mp.some(p=>fp.includes(p));
      if(![hen,roo].every(b=>C.parentOnFarm(s,s.owners[0],b))||hen.sex!=='H'||roo.sex!=='R'||related||
         !C.eggTypes(hen,roo).includes(r.breed))fail('Invalid egg plan');
    }
    if(s.runback!==undefined){
      const m=s.runback;
      if(!isPlainObject(m))fail('Invalid rematch');
      if(m.triggers!==undefined&&!validTriggers(m.triggers))fail('Invalid rematch effects');
      if((m.plumes!==undefined&&(!Array.isArray(m.plumes)||m.plumes.length!==2||!m.plumes.every(x=>isIntInRange(x,0,3))))||
        (m.energy!==undefined&&(!Array.isArray(m.energy)||m.energy.length!==2||!m.energy.every(x=>isIntInRange(x,0,4)))))fail('Invalid rematch appearance');
      if(!validDate(m)||(m.season===s.season&&m.day>s.day)||m.a!==0||!isIntInRange(m.b,1,63)||!isIntInRange(m.score,0,3)||!isIntInRange(m.course,0,6)||
        ![-1,0,1,2].includes(m.wa)||![-1,0,1,2].includes(m.wb)||
        !Array.isArray(m.names)||m.names.length!==2||!m.names.every(n=>isStringLen(n,1,80))||
        (m.rules!==undefined&&!C.callRules[m.rules])||!Array.isArray(m.p)||m.p.length!==3||!m.p.every(x=>isIntInRange(x,C.rulesOf(m).low,C.rulesOf(m).high))||
        !Array.isArray(m.rolls)||m.rolls.length!==3||!m.rolls.every(x=>isIntInRange(x,1,100))||
        !Array.isArray(m.heats)||m.heats.length!==3||!m.heats.every((v,i)=>v===(m.rolls[i]<=m.p[i]?0:m.b))||
        m.score!==m.heats.filter(v=>v===0).length||m.winner!==(m.score>=2?0:m.b))fail('Invalid rematch');
    }
    if (s.held !== undefined && (s.phase !== 'lineup' || !isIntInRange(s.held,1,2) ||
        !(Array.isArray(s.lineups) && isPlainObject(s.lineups[0]) && isPosInt(s.lineups[0].bird) &&
          hasOwn(s.birds, String(s.lineups[0].bird)) && s.birds[s.lineups[0].bird].pep >= 3))) fail('invalid live race progress');

    // Schedule
    if (!Array.isArray(s.schedule) || s.schedule.length !== SCHEDULE_DAYS) {
      fail(`schedule must be an array of ${SCHEDULE_DAYS} days`);
    }
    for (let d = 0; d < SCHEDULE_DAYS; d++) {
      validateFixtureList(s.schedule[d], `schedule[${d}]`);
    }

    // Fixtures
    if (!Array.isArray(s.fixtures)) fail('fixtures must be an array');
    if (s.fixtures.length === 0) {
      if (s.phase === 'yard' || s.phase === 'lineup' || s.phase === 'results') {
        fail(`fixtures cannot be empty during '${s.phase}' phase`);
      }
    } else {
      validateFixtureList(s.fixtures, 'fixtures');
    }

    // Matches
    if (!Array.isArray(s.matches) || s.matches.length > MAX_MATCHES) {
      fail('matches invalid or exceeds cap');
    }
    for (let i = 0; i < s.matches.length; i++) {
      const m = s.matches[i];
      if (!isPlainObject(m)) fail(`matches[${i}] must be an object`);
      if (m.season !== undefined && !isIntInRange(m.season, 1, s.season)) {
        fail(`matches[${i}].season invalid`);
      }
      if (m.day !== undefined && !isIntInRange(m.day, 1, 8)) {
        fail(`matches[${i}].day invalid`);
      }
      if (m.course !== undefined && !isIntInRange(m.course, 0, 6)) {
        fail(`matches[${i}].course invalid`);
      }
      if (m.rivalSignal !== undefined && !isIntInRange(m.rivalSignal, 0, 5)) {
        fail(`matches[${i}].rivalSignal invalid`);
      }
    }

    // Ledger
    if (!Array.isArray(s.ledger) || s.ledger.length > MAX_LEDGER) {
      fail('ledger invalid or exceeds cap');
    }
    for (let i = 0; i < s.ledger.length; i++) {
      const row = s.ledger[i];
      if (!isPlainObject(row)) fail(`ledger[${i}] must be an object`);
      if (row.delta !== undefined && !Number.isSafeInteger(row.delta)) {
        fail(`ledger[${i}].delta invalid`);
      }
      if (row.balance !== undefined && !isNonNegInt(row.balance)) {
        fail(`ledger[${i}].balance invalid`);
      }
      if (row.reason !== undefined && !isStringLen(row.reason, 0, 200)) {
        fail(`ledger[${i}].reason invalid`);
      }
      if (row.season !== undefined && !isIntInRange(row.season, 1, s.season)) {
        fail(`ledger[${i}].season invalid`);
      }
      if (row.day !== undefined && !isIntInRange(row.day, 1, 8)) {
        fail(`ledger[${i}].day invalid`);
      }
    }

    // News
    if (!Array.isArray(s.news) || s.news.length > MAX_NEWS) {
      fail('news invalid or exceeds cap');
    }
    for (let i = 0; i < s.news.length; i++) {
      const item = s.news[i];
      if (!isStringLen(item, 0, 1000) && !isPlainObject(item)) {
        fail(`news[${i}] invalid`);
      }
    }

    // Lots
    if (!Array.isArray(s.lots) || s.lots.length > MAX_LOTS) {
      fail('lots invalid or exceeds cap');
    }
    const seenLotBirds = new Set();
    const seenLotSellers = new Set();
    for (let i = 0; i < s.lots.length; i++) {
      const lot = s.lots[i];
      if (!isPlainObject(lot)) fail(`lots[${i}] must be an object`);
      if (!isPosInt(lot.bird)) fail(`lots[${i}].bird invalid`);
      if (!hasOwn(s.birds, String(lot.bird))) fail(`lots[${i}].bird missing from birds`);
      if (seenLotBirds.has(lot.bird)) fail(`lots[${i}].bird duplicated`);
      seenLotBirds.add(lot.bird);
      if (!isIntInRange(lot.seller, -1, OWNER_COUNT - 1)) fail(`lots[${i}].seller invalid`);
      if (lot.seller >= 0) {
        if (seenLotSellers.has(lot.seller)) fail(`lots[${i}].seller duplicated`);
        seenLotSellers.add(lot.seller);
      }
      if (!isPosInt(lot.reserve)) fail(`lots[${i}].reserve must be a positive integer`);
      if (s.phase === 'bid') {
        const lb = s.birds[String(lot.bird)];
        if (lb.owner !== lot.seller) {
          fail(`lots[${i}].seller disagrees with bird owner`);
        }
        if (lb.status !== 'active' && lb.status !== 'lot') {
          fail(`lots[${i}].bird status '${lb.status}' cannot be listed`);
        }
      }
    }

    // Sales
    if (!Array.isArray(s.sales) || s.sales.length > MAX_SALES) {
      fail('sales invalid or exceeds cap');
    }
    for (let i = 0; i < s.sales.length; i++) {
      const sale = s.sales[i];
      const p = `sales[${i}]`;
      if (!isPlainObject(sale)) fail(`${p} must be an object`);
      if (!isPosInt(sale.bird) || sale.bird >= s.nextBand) fail(`${p}.bird invalid`);
      if (!isIntInRange(sale.seller, -1, OWNER_COUNT - 1)) fail(`${p}.seller invalid`);
      if (!isPosInt(sale.reserve)) fail(`${p}.reserve must be a positive integer`);
      if (!isIntInRange(sale.winner, -1, OWNER_COUNT - 1)) fail(`${p}.winner invalid`);
      if (sale.winner >= 0 && sale.winner === sale.seller) {
        fail(`${p}.winner cannot equal seller`);
      }
      if (!isNonNegInt(sale.price)) fail(`${p}.price invalid`);
      if (!isNonNegInt(sale.fee)) fail(`${p}.fee invalid`);
      if (sale.winner === -1) {
        if (sale.price !== 0 || sale.fee !== 0) {
          fail(`${p} unsold lot must have price 0 and fee 0`);
        }
      } else {
        if (sale.price < sale.reserve) fail(`${p}.price cannot be below reserve`);
        if (sale.fee > sale.price) fail(`${p}.fee cannot exceed price`);
      }
      if (sale.winner >= 0 || sale.seller >= 0 || s.phase === 'receipt') {
        if (!hasOwn(s.birds, String(sale.bird))) {
          fail(`${p}.bird missing from birds`);
        }
      }
      if (!Array.isArray(sale.bids) || sale.bids.length > OWNER_COUNT) {
        fail(`${p}.bids invalid`);
      }
      const seenBidders = new Set();
      for (let j = 0; j < sale.bids.length; j++) {
        const bid = sale.bids[j];
        if (!isPlainObject(bid)) fail(`${p}.bids[${j}] must be an object`);
        if (!isIntInRange(bid.owner, 0, OWNER_COUNT - 1)) fail(`${p}.bids[${j}].owner invalid`);
        if (seenBidders.has(bid.owner)) fail(`${p}.bids[${j}].owner duplicated`);
        seenBidders.add(bid.owner);
        if (!isNonNegInt(bid.max)) fail(`${p}.bids[${j}].max invalid`);
        if (!isStringLen(bid.reason, 0, 200)) fail(`${p}.bids[${j}].reason invalid`);
      }
    }

    C.validateHome(s);
    C.worms.validate(s);
    C.flight.validate(s);
    C.obstacles.validate(s);
    C.relayRace.validate(s);
    C.tug.validate(s);
    C.medals.validate(s);

    if (checkSize) {
      let serialized;
      try {
        serialized = JSON.stringify(s);
      } catch (err) {
        fail('state is not JSON-serializable: ' + err.message);
      }
      if (typeof serialized !== 'string') fail('state is not JSON-serializable');
      if (utf8ByteLength(serialized) > MAX_SAVE_BYTES) {
        fail('state exceeds 8 MiB limit', 'SAVE_TOO_LARGE');
      }
    }

    return s;
  }

  function validate(s) {
    return validateState(s, true);
  }

  function verifyState(state, checkSize) {
    const validated = validateState(state, checkSize);
    if (typeof C.checkImport === 'function') {
      return C.checkImport(validated);
    }
    return validated;
  }

  function isValidStoredRecord(rec) {
    if (!isPlainObject(rec) || !isPlainObject(rec.state)) return false;
    if (!isNonNegInt(rec.revision) || rec.revision !== rec.state.revision) return false;
    try {
      verifyState(rec.state, false);
      return true;
    } catch (_) {
      return false;
    }
  }

  function collectValidBackups(records) {
    const valid = [];
    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (isValidStoredRecord(rec)) {
        valid.push({ idx: i, rev: rec.revision, state: rec.state });
      }
    }
    valid.sort((a, b) => b.rev - a.rev || a.idx - b.idx);
    return valid.map((entry) => entry.state);
  }

  function getStoredRevision(rec, slot) {
    if (rec === undefined || rec === null) return 0;
    if (isPlainObject(rec) && isNonNegInt(rec.revision)) return rec.revision;
    throw makeCorruptError(`Corrupted save metadata in slot ${slot}`);
  }

  // ---------------------------------------------------------------------------
  // Concurrency control (in-tab queue + optional Web Lock)
  // ---------------------------------------------------------------------------

  const slotQueues = new Map();

  function enqueueSlot(slot, fn) {
    const prev = slotQueues.get(slot) || Promise.resolve();
    const next = prev.then(fn, fn);
    const cleanup = next.then(
      () => {
        if (slotQueues.get(slot) === cleanup) slotQueues.delete(slot);
      },
      () => {
        if (slotQueues.get(slot) === cleanup) slotQueues.delete(slot);
      }
    );
    slotQueues.set(slot, cleanup);
    return next;
  }

  async function withSlotLock(slot, fn) {
    return enqueueSlot(slot, async () => {
      let locks;
      try {
        locks = globalThis.navigator && globalThis.navigator.locks;
      } catch (_) {
        locks = null;
      }
      if (locks && typeof locks.request === 'function') {
        let entered = false;
        try {
          return await locks.request(LOCK_PREFIX + slot, async () => {
            entered = true;
            return await fn();
          });
        } catch (err) {
          if (entered) throw err;
          // Web Locks unavailable in this context (e.g. file: URL or opaque origin).
        }
      }
      return await fn();
    });
  }

  // ---------------------------------------------------------------------------
  // IndexedDB backend (with file: URL / accessibility probing)
  // ---------------------------------------------------------------------------

  let cachedIdbFactory = null;
  let dbPromise = null;
  let idbFailed = false;
  let idbActive = false;

  function isPermanentIDBError(err) {
    if (!err || typeof err !== 'object') return false;
    return (
      err.name === 'SecurityError' ||
      err.name === 'NotSupportedError' ||
      err.name === 'InvalidAccessError'
    );
  }

  function makeIDBError(err) {
    if (err instanceof Error) {
      if (!err.code) err.code = 'IDB_UNAVAILABLE';
      return err;
    }
    const e = new Error('IndexedDB temporarily unavailable');
    e.code = 'IDB_UNAVAILABLE';
    return e;
  }

  function getIDBFactory() {
    let factory;
    try {
      factory = globalThis.indexedDB;
    } catch (_) {
      return null;
    }
    if (!factory || typeof factory.open !== 'function') return null;
    return factory;
  }

  function probeIDB(db) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const done = (fn, val) => {
        if (settled) return;
        settled = true;
        fn(val);
      };
      try {
        if (!db.objectStoreNames || !db.objectStoreNames.contains(STORE_NAME)) {
          done(reject, new Error('Missing object store'));
          return;
        }
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(currentKey(1));
        req.onsuccess = () => done(resolve, db);
        req.onerror = () => done(reject, req.error || new Error('IndexedDB probe failed'));
        tx.onerror = () => done(reject, tx.error || new Error('IndexedDB probe failed'));
        tx.onabort = () => done(reject, tx.error || new Error('IndexedDB probe aborted'));
      } catch (err) {
        done(reject, err);
      }
    });
  }

  // The desktop version keeps farms as files, which Steam's cloud can copy.
  const onDisk = () => globalThis.chickenDesktop?.saves || null;

  async function openIDB() {
    if (onDisk()) return null;
    const factory = getIDBFactory();
    if (!factory) {
      cachedIdbFactory = null;
      dbPromise = null;
      idbFailed = false;
      idbActive = false;
      return null;
    }

    if (factory !== cachedIdbFactory) {
      cachedIdbFactory = factory;
      dbPromise = null;
      idbFailed = false;
      idbActive = false;
    }
    if (idbFailed && !idbActive) return null;

    if (!dbPromise) {
      const pending = new Promise((resolve, reject) => {
        let settled = false;
        let blockedTimer = null;
        const done = (fn, val) => {
          if (settled) return;
          settled = true;
          if (blockedTimer !== null) {
            clearTimeout(blockedTimer);
            blockedTimer = null;
          }
          fn(val);
        };
        let req;
        try {
          req = factory.open(DB_NAME, DB_VERSION);
        } catch (err) {
          done(reject, err);
          return;
        }
        req.onupgradeneeded = () => {
          try {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
              db.createObjectStore(STORE_NAME);
            }
          } catch (err) {
            done(reject, err);
          }
        };
        req.onblocked = () => {
          // Give another tab's onversionchange handler a brief window to close before failing.
          if (blockedTimer === null) {
            blockedTimer = setTimeout(() => {
              const err = new Error('IndexedDB open blocked');
              err.code = 'IDB_BLOCKED';
              done(reject, err);
            }, 400);
          }
        };
        req.onerror = () => done(reject, req.error || new Error('IndexedDB open failed'));
        req.onsuccess = () => {
          const db = req.result;
          if (settled) {
            try {
              db.close();
            } catch (_) {}
            return;
          }
          db.onversionchange = () => {
            try {
              db.close();
            } catch (_) {}
            if (dbPromise === pending) dbPromise = null;
          };
          db.onclose = () => {
            if (dbPromise === pending) dbPromise = null;
          };
          probeIDB(db).then(
            (ready) => {
              idbActive = true;
              idbFailed = false;
              done(resolve, ready);
            },
            (err) => {
              try {
                db.close();
              } catch (_) {}
              done(reject, err);
            }
          );
        };
      });
      dbPromise = pending;
      try {
        return await pending;
      } catch (err) {
        if (dbPromise === pending) dbPromise = null;
        if (idbActive || (err && err.code === 'IDB_BLOCKED')) {
          throw makeIDBError(err);
        }
        if (isPermanentIDBError(err)) idbFailed = true;
        return null;
      }
    }

    const pending = dbPromise;
    try {
      return await pending;
    } catch (err) {
      if (dbPromise === pending) dbPromise = null;
      if (idbActive || (err && err.code === 'IDB_BLOCKED')) {
        throw makeIDBError(err);
      }
      if (isPermanentIDBError(err)) idbFailed = true;
      return null;
    }
  }

  async function runIDB(op) {
    let db = await openIDB();
    if (!db) return { used: false, value: undefined };
    try {
      const value = await op(db);
      storage.volatile = false;
      return { used: true, value };
    } catch (err) {
      if (err && err.name === 'InvalidStateError') {
        try {
          db.close();
        } catch (_) {}
        dbPromise = null;
        idbFailed = false;
        db = await openIDB();
        if (db) {
          const value = await op(db);
          storage.volatile = false;
          return { used: true, value };
        }
      }
      throw err;
    }
  }

  function idbRead(db, slot) {
    return new Promise((resolve, reject) => {
      let tx;
      try {
        tx = db.transaction(STORE_NAME, 'readonly');
      } catch (err) {
        reject(err);
        return;
      }
      let settled = false;
      const done = (fn, val) => {
        if (settled) return;
        settled = true;
        fn(val);
      };
      const req = tx.objectStore(STORE_NAME).get(currentKey(slot));
      req.onsuccess = () => {
        const rec = req.result;
        if (rec === undefined || rec === null) {
          done(resolve, null);
          return;
        }
        try {
          if (isFutureRecord(rec)) {
            throw makeVersionError();
          }
          if (!isPlainObject(rec) || !isPlainObject(rec.state)) {
            throw makeCorruptError(`Corrupted save record in slot ${slot}`);
          }
          done(resolve, verified(rec));
        } catch (err) {
          done(reject, err);
        }
      };
      req.onerror = () => done(reject, req.error || new Error('IndexedDB read failed'));
      tx.onerror = () => done(reject, tx.error || new Error('IndexedDB read failed'));
      tx.onabort = () => done(reject, tx.error || new Error('IndexedDB read aborted'));
    });
  }

  function idbBackups(db, slot) {
    return new Promise((resolve, reject) => {
      let tx;
      try {
        tx = db.transaction(STORE_NAME, 'readonly');
      } catch (err) {
        reject(err);
        return;
      }
      let settled = false;
      const done = (fn, val) => {
        if (settled) return;
        settled = true;
        fn(val);
      };
      const store = tx.objectStore(STORE_NAME);
      const req0 = store.get(backupKey(slot, 0));
      const req1 = store.get(backupKey(slot, 1));
      let rec0;
      let rec1;
      req0.onsuccess = () => {
        rec0 = req0.result;
      };
      req1.onsuccess = () => {
        rec1 = req1.result;
      };
      tx.oncomplete = () => {
        done(resolve, collectValidBackups([rec0, rec1]));
      };
      tx.onerror = () => done(reject, tx.error || new Error('IndexedDB backup read failed'));
      tx.onabort = () => done(reject, tx.error || new Error('IndexedDB backup read aborted'));
    });
  }

  function idbInspect(db, slot) {
    return new Promise((resolve, reject) => {
      let tx;
      try {
        tx = db.transaction(STORE_NAME, 'readonly');
      } catch (err) {
        reject(err);
        return;
      }
      let settled = false;
      const done = (fn, val) => {
        if (settled) return;
        settled = true;
        fn(val);
      };
      const store = tx.objectStore(STORE_NAME);
      const reqCur = store.get(currentKey(slot));
      const req0 = store.get(backupKey(slot, 0));
      const req1 = store.get(backupKey(slot, 1));
      let cur;
      let rec0;
      let rec1;
      reqCur.onsuccess = () => {
        cur = reqCur.result;
      };
      req0.onsuccess = () => {
        rec0 = req0.result;
      };
      req1.onsuccess = () => {
        rec1 = req1.result;
      };
      tx.oncomplete = () => {
        done(resolve, buildInspection(slot, cur, cur !== undefined && cur !== null, [rec0, rec1], 'indexeddb'));
      };
      tx.onerror = () => done(reject, tx.error || new Error('IndexedDB inspect failed'));
      tx.onabort = () => done(reject, tx.error || new Error('IndexedDB inspect aborted'));
    });
  }

  function idbWriteTx(db, slot, expectedRevision, nextRecord, dropSecondBackup) {
    return new Promise((resolve, reject) => {
      let tx;
      try {
        tx = db.transaction(STORE_NAME, 'readwrite');
      } catch (err) {
        reject(err);
        return;
      }
      let settled = false;
      let abortReason = null;
      const done = (fn, val) => {
        if (settled) return;
        settled = true;
        fn(val);
      };
      const abortWith = (err) => {
        if (!abortReason) abortReason = err;
        try {
          tx.abort();
        } catch (_) {
          done(reject, abortReason);
        }
      };

      const store = tx.objectStore(STORE_NAME);
      const cKey = currentKey(slot);
      const b0Key = backupKey(slot, 0);
      const b1Key = backupKey(slot, 1);

      const curReq = store.get(cKey);
      curReq.onerror = () => abortWith(curReq.error || new Error('IndexedDB read failed'));
      curReq.onsuccess = () => {
        try {
          const curRecord = curReq.result;
          if (isFutureRecord(curRecord)) {
            abortWith(makeVersionError());
            return;
          }
          const actualRevision = getStoredRevision(curRecord, slot);
          if (actualRevision !== expectedRevision) {
            abortWith(makeRevisionError(slot, expectedRevision, actualRevision));
            return;
          }

          const shouldBackup =
            curRecord !== undefined &&
            curRecord !== null &&
            isValidStoredRecord(curRecord);

          if (shouldBackup && dropSecondBackup) {
            const d1 = store.delete(b1Key);
            d1.onerror = () => abortWith(d1.error || new Error('IndexedDB backup prune failed'));
            const p0 = store.put(curRecord, b0Key);
            p0.onerror = () => abortWith(p0.error || new Error('IndexedDB backup write failed'));
            const pc = store.put(nextRecord, cKey);
            pc.onerror = () => abortWith(pc.error || new Error('IndexedDB write failed'));
          } else if (shouldBackup) {
            // Keep the latest healthy backup in place. The other key receives
            // the outgoing head. Parity predicts its location in a normal run,
            // but recovery, quotas and older clients can leave either key newest.
            const target = actualRevision % 2;
            const keys = [b0Key, b1Key];
            const rotate = (index) => {
              const bak = store.put(curRecord, keys[index]);
              bak.onerror = () => abortWith(bak.error || new Error('IndexedDB backup write failed'));
              const pc = store.put(nextRecord, cKey);
              pc.onerror = () => abortWith(pc.error || new Error('IndexedDB write failed'));
            };
            const checkBackup = (index, callback) => {
              const req = store.get(keys[index]);
              req.onerror = () => abortWith(req.error || new Error('IndexedDB backup read failed'));
              req.onsuccess = () => {
                try {
                  callback(isValidStoredRecord(req.result) ? req.result.revision : -1);
                } catch (err) {
                  abortWith(err);
                }
              };
            };
            checkBackup(1 - target, rev => {
              if (rev === actualRevision - 1) return rotate(target);
              // Replace a damaged or older copy, never the only usable copy.
              checkBackup(target, other => rotate(other > rev ? 1 - target : target));
            });
          } else if (dropSecondBackup) {
            const req0 = store.get(b0Key);
            req0.onerror = () => abortWith(req0.error || new Error('IndexedDB backup read failed'));
            req0.onsuccess = () => {
              const rec0 = req0.result;
              const req1 = store.get(b1Key);
              req1.onerror = () => abortWith(req1.error || new Error('IndexedDB backup read failed'));
              req1.onsuccess = () => {
                try {
                  const rec1 = req1.result;
                  const r0 = isValidStoredRecord(rec0) ? rec0.revision : -1;
                  const r1 = isValidStoredRecord(rec1) ? rec1.revision : -1;
                  let pruneKey = null;
                  if (r0 >= 0 && r1 >= 0) pruneKey = r0 >= r1 ? b1Key : b0Key;
                  else if (r0 >= 0 && rec1 !== undefined && rec1 !== null) pruneKey = b1Key;
                  else if (r1 >= 0 && rec0 !== undefined && rec0 !== null) pruneKey = b0Key;
                  if (pruneKey) {
                    const delReq = store.delete(pruneKey);
                    delReq.onerror = () => abortWith(delReq.error || new Error('IndexedDB backup prune failed'));
                  }
                  const pc = store.put(nextRecord, cKey);
                  pc.onerror = () => abortWith(pc.error || new Error('IndexedDB write failed'));
                } catch (err) {
                  abortWith(err);
                }
              };
            };
          } else {
            const pc = store.put(nextRecord, cKey);
            pc.onerror = () => abortWith(pc.error || new Error('IndexedDB write failed'));
          }
        } catch (err) {
          abortWith(err);
        }
      };

      tx.oncomplete = () => done(resolve, undefined);
      tx.onerror = () => done(reject, abortReason || tx.error || new Error('IndexedDB write failed'));
      tx.onabort = () => done(reject, abortReason || tx.error || new Error('IndexedDB write aborted'));
    });
  }

  async function idbWrite(db, slot, expectedRevision, nextRecord) {
    try {
      await idbWriteTx(db, slot, expectedRevision, nextRecord, false);
    } catch (err) {
      if (isQuotaError(err) && expectedRevision > 0) {
        // Under tight storage quota, retry once atomically dropping only the oldest snapshot (backup:1).
        // If that also exceeds quota, IndexedDB rolls it back atomically, leaving all keys intact.
        await idbWriteTx(db, slot, expectedRevision, nextRecord, true);
        return;
      }
      throw err;
    }
  }

  // ---------------------------------------------------------------------------
  // localStorage & in-memory fallback backend
  // ---------------------------------------------------------------------------

  const memoryStore = new Map();

  function hasAnyCTLKey(ls) {
    for (let slot = 1; slot <= 3; slot++) {
      for (const k of [currentKey(slot), backupKey(slot, 0), backupKey(slot, 1)]) {
        try {
          if (ls.getItem(LS_PREFIX + k) !== null) return true;
        } catch (_) {
          return false;
        }
      }
    }
    return false;
  }

  function getKVAdapter() {
    const disk = onDisk();
    if (disk) {
      storage.volatile = false;
      return {
        name: 'file',
        get: (k) => disk.get(k),
        set: (k, v) => disk.set(k, v),
        del: (k) => disk.del(k),
      };
    }
    let ls = null;
    try {
      const candidate = globalThis.localStorage;
      if (
        candidate &&
        typeof candidate.getItem === 'function' &&
        typeof candidate.setItem === 'function' &&
        typeof candidate.removeItem === 'function'
      ) {
        const probeKey = LS_PREFIX + '__probe__';
        try {
          candidate.setItem(probeKey, '1');
          candidate.removeItem(probeKey);
          ls = candidate;
        } catch (err) {
          if (isQuotaError(err)) {
            let emptyZeroQuota = false;
            try {
              emptyZeroQuota =
                typeof candidate.length === 'number' &&
                candidate.length === 0 &&
                !hasAnyCTLKey(candidate);
            } catch (_) {
              emptyZeroQuota = false;
            }
            if (!emptyZeroQuota) {
              ls = candidate;
            }
          }
        }
      }
    } catch (_) {
      ls = null;
    }

    if (ls) {
      storage.volatile = false;
      return {
        name: 'localstorage',
        get: (k) => ls.getItem(LS_PREFIX + k),
        set: (k, v) => ls.setItem(LS_PREFIX + k, v),
        del: (k) => ls.removeItem(LS_PREFIX + k),
      };
    }

    storage.volatile = true;
    return {
      name: 'memory',
      get: (k) => (memoryStore.has(k) ? memoryStore.get(k) : null),
      set: (k, v) => memoryStore.set(k, v),
      del: (k) => memoryStore.delete(k),
    };
  }

  function parseRecordRaw(raw, slot) {
    if (raw === null || raw === undefined) return null;
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      throw makeCorruptError(`Corrupted save JSON in slot ${slot}: ${err.message}`);
    }
    return parsed;
  }

  function kvRead(kv, slot) {
    const raw = kv.get(currentKey(slot));
    if (raw === null || raw === undefined) return null;
    const rec = parseRecordRaw(raw, slot);
    if (isFutureRecord(rec)) {
      throw makeVersionError();
    }
    if (!isPlainObject(rec) || !isPlainObject(rec.state)) {
      throw makeCorruptError(`Corrupted save record in slot ${slot}`);
    }
    return verified(rec);
  }

  function kvBackups(kv, slot) {
    const parsed = [];
    for (const index of [0, 1]) {
      const raw = kv.get(backupKey(slot, index));
      if (raw === null || raw === undefined) continue;
      try {
        parsed.push(JSON.parse(raw));
      } catch (_) {
        // Ignore corrupted individual backup entry.
      }
    }
    return collectValidBackups(parsed);
  }

  function kvInspect(kv, slot) {
    const curRaw = kv.get(currentKey(slot));
    const hasCur = curRaw !== null && curRaw !== undefined;
    const bakRecs = [];
    for (const index of [0, 1]) {
      const raw = kv.get(backupKey(slot, index));
      if (raw === null || raw === undefined) continue;
      try {
        bakRecs.push(JSON.parse(raw));
      } catch (_) {}
    }
    let cur = null;
    let parseErr = null;
    if (hasCur) {
      try {
        cur = parseRecordRaw(curRaw, slot);
      } catch (err) {
        parseErr = err;
      }
    }
    return buildInspection(slot, cur, hasCur, bakRecs, kv.name, parseErr);
  }

  function kvWrite(kv, slot, expectedRevision, nextRecord) {
    const cKey = currentKey(slot);
    const b0Key = backupKey(slot, 0);
    const b1Key = backupKey(slot, 1);

    const curRaw = kv.get(cKey);
    const bak0Raw = kv.get(b0Key);
    const bak1Raw = kv.get(b1Key);

    let curRecord = null;
    if (curRaw !== null && curRaw !== undefined) {
      curRecord = parseRecordRaw(curRaw, slot);
      if (isFutureRecord(curRecord)) {
        throw makeVersionError();
      }
      if (!isPlainObject(curRecord)) {
        throw makeCorruptError(`Corrupted save record in slot ${slot}`);
      }
    }

    const actualRevision = getStoredRevision(curRecord, slot);
    if (actualRevision !== expectedRevision) {
      throw makeRevisionError(slot, expectedRevision, actualRevision);
    }

    const nextRaw = JSON.stringify(nextRecord);
    const shouldBackup = curRecord !== null && isValidStoredRecord(curRecord);

    let bak0Valid = false;
    if (shouldBackup && bak0Raw !== null && bak0Raw !== undefined) {
      try {
        bak0Valid = isValidStoredRecord(JSON.parse(bak0Raw));
      } catch (_) {
        bak0Valid = false;
      }
    }

    let wroteB1 = false;
    let wroteB0 = false;
    let wroteC = false;

    const restoreKey = (key, raw) => {
      try {
        if (raw === null || raw === undefined) kv.del(key);
        else kv.set(key, raw);
      } catch (_) {}
    };

    const rollback = () => {
      // Delete newly added backup/current keys first so restoring originals has room.
      if (wroteB1 && (bak1Raw === null || bak1Raw === undefined)) restoreKey(b1Key, bak1Raw);
      if (wroteB0 && (bak0Raw === null || bak0Raw === undefined)) restoreKey(b0Key, bak0Raw);
      if (wroteC && (curRaw === null || curRaw === undefined)) restoreKey(cKey, curRaw);
      // Restore modified existing keys from newest/largest down to oldest.
      if (wroteC && curRaw !== null && curRaw !== undefined) restoreKey(cKey, curRaw);
      if (wroteB0 && bak0Raw !== null && bak0Raw !== undefined) restoreKey(b0Key, bak0Raw);
      if (wroteB1 && bak1Raw !== null && bak1Raw !== undefined) restoreKey(b1Key, bak1Raw);
    };

    try {
      if (shouldBackup) {
        if (bak0Valid) {
          try {
            kv.set(b1Key, bak0Raw);
            wroteB1 = true;
          } catch (b1Err) {
            if (!isQuotaError(b1Err) || (bak1Raw !== null && bak1Raw !== undefined)) {
              throw b1Err;
            }
            // b1Key was absent and adding a 2nd rolling snapshot hit quota; continue with 1 backup.
          }
        }
        kv.set(b0Key, curRaw);
        wroteB0 = true;
      }
      kv.set(cKey, nextRaw);
      wroteC = true;
    } catch (err) {
      if (isQuotaError(err) && shouldBackup) {
        let writable = wroteB1 || wroteB0;
        if (!writable && bak1Raw !== null && bak1Raw !== undefined) {
          // Confirm storage accepts same-size writes before freeing backup:1 so wedged storage keeps all backups.
          try {
            kv.set(b1Key, bak1Raw);
            writable = true;
          } catch (_) {
            writable = false;
          }
        }
        if (writable && (wroteB1 || (bak1Raw !== null && bak1Raw !== undefined))) {
          try {
            kv.del(b1Key);
            wroteB1 = true;
            if (!wroteB0) {
              kv.set(b0Key, curRaw);
              wroteB0 = true;
            }
            kv.set(cKey, nextRaw);
            wroteC = true;
            return;
          } catch (_) {
            // Fall through to full rollback below.
          }
        } else if (!wroteB0 && (bak0Raw === null || bak0Raw === undefined)) {
          // No backups exist yet and 2 copies exceed quota; atomic single-key update leaves curRaw intact if it fails.
          try {
            kv.set(cKey, nextRaw);
            wroteC = true;
            return;
          } catch (_) {}
        }
      }
      rollback();
      throw err;
    }
  }

  function buildInspection(slot, cur, hasCur, backupRecords, backend, parseErr) {
    const validBackups = collectValidBackups(backupRecords);
    const volatile = backend === 'memory';
    if (!hasCur) {
      return {
        slot,
        status: 'empty',
        state: null,
        backups: validBackups,
        error: null,
        code: null,
        backend,
        volatile,
      };
    }
    if (parseErr) {
      return {
        slot,
        status: 'damaged',
        state: null,
        backups: validBackups,
        error: parseErr.message,
        code: parseErr.code || 'CORRUPTED_SAVE',
        backend,
        volatile,
      };
    }
    if (isFutureRecord(cur)) {
      const verErr = makeVersionError();
      return {
        slot,
        status: 'future',
        state: null,
        backups: validBackups,
        error: verErr.message,
        code: verErr.code,
        backend,
        volatile,
      };
    }
    try {
      if (!isPlainObject(cur) || !isPlainObject(cur.state)) {
        throw makeCorruptError(`Corrupted save record in slot ${slot}`);
      }
      const state = verified(cur);
      return {
        slot,
        status: 'ok',
        state,
        backups: validBackups,
        error: null,
        code: null,
        backend,
        volatile,
      };
    } catch (err) {
      const status = err && err.code === 'UNSUPPORTED_VERSION' ? 'future' : 'damaged';
      return {
        slot,
        status,
        state: null,
        backups: validBackups,
        error: err ? err.message : `Corrupted save record in slot ${slot}`,
        code: (err && err.code) || 'CORRUPTED_SAVE',
        backend,
        volatile,
      };
    }
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  async function read(slot) {
    assertSlot(slot);
    const res = await runIDB((db) => idbRead(db, slot));
    if (res.used) return res.value;
    return withSlotLock(slot, () => kvRead(getKVAdapter(), slot));
  }

  async function backups(slot) {
    assertSlot(slot);
    const res = await runIDB((db) => idbBackups(db, slot));
    if (res.used) return res.value;
    return withSlotLock(slot, () => kvBackups(getKVAdapter(), slot));
  }

  async function inspect(slot) {
    assertSlot(slot);
    const res = await runIDB((db) => idbInspect(db, slot));
    if (res.used) return res.value;
    return withSlotLock(slot, () => kvInspect(getKVAdapter(), slot));
  }

  async function write(slot, s, expectedRevision) {
    assertSlot(slot);
    assertExpectedRevision(expectedRevision);
    if (!isPlainObject(s)) fail('state must be a plain object');
    if (isFutureState(s)) throw makeVersionError();

    const nextRevision = expectedRevision + 1;
    let raw;
    try {
      raw = JSON.stringify(s);
    } catch (err) {
      fail('state is not JSON-serializable: ' + err.message);
    }
    if (typeof raw !== 'string') fail('state is not JSON-serializable');

    const revByteDelta =
      String(nextRevision).length - String(s.revision).length;
    if (utf8ByteLength(raw) + Math.max(0, revByteDelta) > MAX_SAVE_BYTES) {
      fail('state exceeds 8 MiB limit', 'SAVE_TOO_LARGE');
    }

    const snapshot = JSON.parse(raw);
    snapshot.revision = nextRevision;

    verifyState(snapshot, false);

    if (revByteDelta > 0 && utf8ByteLength(JSON.stringify(snapshot)) > MAX_SAVE_BYTES) {
      fail('state exceeds 8 MiB limit', 'SAVE_TOO_LARGE');
    }

    const nextRecord = {
      revision: nextRevision,
      savedAt: Date.now(),
      state: snapshot,
    };

    await withSlotLock(slot, async () => {
      const res = await runIDB((db) =>
        idbWrite(db, slot, expectedRevision, nextRecord)
      );
      if (!res.used) {
        kvWrite(getKVAdapter(), slot, expectedRevision, nextRecord);
      }
    });

    if (!Object.isFrozen(s)) {
      s.revision = nextRevision;
      return s;
    }
    return snapshot;
  }

  // Recovery never rotates a damaged head into the healthy backup chain.
  // Re-read the current record inside the write transaction to avoid replacing another tab's repair.
  async function recover(slot, backup) {
    assertSlot(slot);
    if (!isPlainObject(backup)) fail('state must be a plain object');
    if (isFutureState(backup)) throw makeVersionError();

    let raw;
    try {
      raw = JSON.stringify(backup);
    } catch (err) {
      fail('state is not JSON-serializable: ' + err.message);
    }
    if (typeof raw !== 'string') fail('state is not JSON-serializable');
    if (utf8ByteLength(raw) > MAX_SAVE_BYTES) {
      fail('state exceeds 8 MiB limit', 'SAVE_TOO_LARGE');
    }

    const baseSnapshot = JSON.parse(raw);
    verifyState(baseSnapshot, false);

    function replaceDamaged(cur) {
      if (isFutureRecord(cur)) {
        throw makeVersionError();
      }
      if (isValidStoredRecord(cur)) {
        const err = new Error('This slot has a valid save. Reload to continue.');
        err.code = 'SLOT_VALID';
        throw err;
      }
      const curTopRev =
        isPlainObject(cur) && isNonNegInt(cur.revision) && cur.revision < Number.MAX_SAFE_INTEGER
          ? cur.revision
          : 0;
      const curStateRev =
        isPlainObject(cur) &&
        isPlainObject(cur.state) &&
        isNonNegInt(cur.state.revision) &&
        cur.state.revision < Number.MAX_SAFE_INTEGER
          ? cur.state.revision
          : 0;
      const baseRev =
        isNonNegInt(baseSnapshot.revision) && baseSnapshot.revision < Number.MAX_SAFE_INTEGER
          ? baseSnapshot.revision
          : 0;
      const revision = Math.max(baseRev, curTopRev, curStateRev) + 1;
      if (!isNonNegInt(revision)) {
        fail('revision overflow');
      }
      const savedAt = Date.now();
      const state = JSON.parse(raw);
      state.revision = revision;
      state.savedAt = savedAt;
      state.slotId = slot;
      if (utf8ByteLength(JSON.stringify(state)) > MAX_SAVE_BYTES) {
        fail('state exceeds 8 MiB limit', 'SAVE_TOO_LARGE');
      }
      return { revision, savedAt, state };
    }

    const key = currentKey(slot);
    return await withSlotLock(slot, async () => {
      let committedState = null;
      const res = await runIDB((db) =>
        new Promise((resolve, reject) => {
          let tx;
          try {
            tx = db.transaction(STORE_NAME, 'readwrite');
          } catch (err) {
            reject(err);
            return;
          }
          let settled = false;
          let abortReason = null;
          const done = (fn, val) => {
            if (settled) return;
            settled = true;
            fn(val);
          };
          const abortWith = (err) => {
            if (!abortReason) abortReason = err;
            try {
              tx.abort();
            } catch (_) {
              done(reject, abortReason);
            }
          };

          const table = tx.objectStore(STORE_NAME);
          const req = table.get(key);
          req.onerror = () => abortWith(req.error || new Error('IndexedDB read failed'));
          req.onsuccess = () => {
            try {
              const nextRec = replaceDamaged(req.result);
              committedState = nextRec.state;
              const putReq = table.put(nextRec, key);
              putReq.onerror = () =>
                abortWith(putReq.error || new Error('Could not restore the snapshot.'));
            } catch (err) {
              abortWith(err);
            }
          };
          tx.oncomplete = () => done(resolve, undefined);
          tx.onerror = () =>
            done(reject, abortReason || tx.error || new Error('Could not restore the snapshot.'));
          tx.onabort = () =>
            done(reject, abortReason || tx.error || new Error('Could not restore the snapshot.'));
        })
      );
      if (res.used) {
        const verifiedRead = await runIDB((db) => idbRead(db, slot));
        return verifiedRead.used ? verifiedRead.value : committedState;
      }
      const kv = getKVAdapter();
      let rec;
      const curRaw = kv.get(key);
      if (curRaw !== null && curRaw !== undefined) {
        try {
          rec = JSON.parse(curRaw);
        } catch (_) {
          rec = undefined;
        }
      }
      const nextRec = replaceDamaged(rec);
      kv.set(key, JSON.stringify(nextRec));
      return kvRead(kv, slot);
    });
  }

  function verified(record) {
    if (isFutureRecord(record)) {
      throw makeVersionError();
    }
    const state = verifyState(record.state, false);
    if (record.revision !== state.revision) {
      throw makeCorruptError('Inconsistent save revision');
    }
    return state;
  }

  const storage = {
    recover,
    read,
    write,
    backups,
    validate,
    inspect,
    volatile: false,
  };

  Object.assign(C, { storage });
})();
// Validate game-specific records that sit on top of the storage format before import.
(() => {
'use strict';
const C=globalThis.CTL;
const OWN=Object.prototype.hasOwnProperty;
const hasOwn=(o,k)=>OWN.call(o,k);
const isObj=v=>{
  if(typeof v!=='object'||v===null||Array.isArray(v))return false;
  const p=Object.getPrototypeOf(v);
  return p===Object.prototype||p===null;
};
C.checkImport=s=>{
  const check=ok=>{if(!ok)throw Error('The save contains an incomplete or inconsistent league record.')};
  check(isObj(s));
  if((typeof s.schema==='number'&&Number.isFinite(s.schema)&&s.schema>1)||
     (typeof s.rulesVersion==='number'&&Number.isFinite(s.rulesVersion)&&s.rulesVersion>1)||
     (typeof s.contentVersion==='number'&&Number.isFinite(s.contentVersion)&&s.contentVersion>2)){
    const err=Error('This slot needs a newer version of the game.');
    err.code='UNSUPPORTED_VERSION';
    throw err;
  }
  {
    const seen=new Set(),stack=[s];
    while(stack.length){
      const cur=stack.pop();
      if(seen.has(cur))continue;
      seen.add(cur);
      check(!hasOwn(cur,'__proto__')&&!hasOwn(cur,'constructor')&&!hasOwn(cur,'prototype'));
      if(Array.isArray(cur)){for(let i=0;i<cur.length;i++){const v=cur[i];if(typeof v==='object'&&v!==null)stack.push(v)}}
      else{const ks=Object.keys(cur);for(let i=0;i<ks.length;i++){const v=cur[ks[i]];if(typeof v==='object'&&v!==null)stack.push(v)}}
    }
  }
  const n=x=>Number.isSafeInteger(x)&&x>=0;
  const pos=x=>Number.isSafeInteger(x)&&x>=1;
  const nums=(a,k)=>Array.isArray(a)&&a.length===k&&a.every(n);
  const owner=x=>n(x)&&x<64;
  const date=x=>isObj(x)&&n(x.season)&&x.season>0&&x.season<=s.season&&n(x.day)&&x.day>=1&&x.day<=8;
  const report=r=>isObj(r)&&pos(r.season)&&r.season<=s.season&&n(r.div)&&n(r.to)&&pos(r.rank)&&r.rank<=8&&n(r.wins)&&r.wins<=7&&n(r.dues)&&
    r.div<8&&r.to<8&&Array.isArray(r.retired)&&r.retired.length<=64&&r.retired.every(id=>pos(id)&&id<s.nextBand)&&
    Array.isArray(r.loans)&&r.loans.length<=16&&r.loans.every(id=>pos(id)&&id<s.nextBand)&&nums(r.champions,4)&&r.champions.every(owner);
  check(Array.isArray(s.fixtures)&&s.fixtures.length===32&&n(s.openCoins)&&Array.isArray(s.lineups)&&Array.isArray(s.honors));
  check(Array.isArray(s.owners)&&s.owners.length===64&&isObj(s.birds)&&Array.isArray(s.schedule)&&s.schedule.length===7);
  check(Array.isArray(s.news)&&Array.isArray(s.matches)&&Array.isArray(s.ledger)&&Array.isArray(s.lots)&&Array.isArray(s.sales));
  for(const o of s.owners){
    check(isObj(o)&&Array.isArray(o.roster)&&o.roster.length>=2&&n(o.career)&&n(o.played)&&Array.isArray(o.decor)&&o.decor.every(x=>n(x)&&x<3));
    check(Array.isArray(o.memories)&&o.memories.every(t=>isObj(t)&&owner(t.other)&&date(t)&&n(t.points)));
    if(s.phase==='lineup'){
      check(s.lineups.length===64);
      const l=s.lineups[o.id];
      check(isObj(l)&&o.roster.includes(l.bird)&&(l.drill===null||(o.roster.includes(l.drill)&&l.drill!==l.bird)));
    }
  }
  for(const b of Object.values(s.birds)){
    check(isObj(b)&&(!('golds' in b)||n(b.golds)));
    check(Array.isArray(b.parents)&&Array.isArray(b.transfers)&&nums(b.base,3)&&nums(b.drill,3));
  }
  check(s.news.every(t=>date(t)&&owner(t.owner)));
  check(Array.isArray(s.pins)&&s.pins.every(owner)&&s.pins.length<=8);
  check(Array.isArray(s.marketLog)&&s.marketLog.every(t=>isObj(t)&&date(t)&&n(t.price)&&owner(t.winner)&&(owner(t.seller)||t.seller===-1)));
  check(Array.isArray(s.archive)&&s.archive.length<=Math.min(10000,s.season)&&s.archive.every(report)&&(!s.seasonReport||report(s.seasonReport)));
  check(s.owners[0].heritageSeason===s.archive.find(r=>r.harvest?.heritage)?.season);
  for(const r of [...s.archive,s.seasonReport]){
    if(r?.star!==undefined)check(Number.isInteger(r.star)&&hasOwn(s.birds,String(r.star))&&s.birds[r.star].transfers?.some(t=>isObj(t)&&t.starChick&&t.starChick===r.chick));
    if(r?.harvest?.heritage!==undefined)check(r.harvest.heritage===true&&hasOwn(s.birds,String(r.chick))&&s.birds[r.chick].parents?.some(id=>hasOwn(s.birds,String(id))&&s.birds[id].legacyChick===r.chick));
    const h=r?.harvest;
    if(h!==undefined)check(isObj(h)&&n(h.rounds)&&h.rounds<=3&&n(h.earnings)&&n(h.work)&&h.work<=8&&(h.invested===undefined||n(h.invested))&&(h.relay===undefined||['','won','entered'].includes(h.relay))&&typeof h.paid==='boolean'&&typeof h.stamp==='boolean');
  }
  check(Array.isArray(s.replays)&&s.replays.length<=20);
  for(const m of s.matches.concat(s.replays)){
    check(isObj(m)&&date(m)&&owner(m.a)&&owner(m.b)&&m.a!==m.b&&[m.a,m.b].includes(m.winner));
    check(m.id===[m.season,m.day,m.a].join('-')&&n(m.course)&&m.course<7&&n(m.score)&&m.score<=3);
    check(n(m.x)&&n(m.y)&&hasOwn(s.birds,String(m.x))&&hasOwn(s.birds,String(m.y))&&nums(m.p,3)&&nums(m.rolls,3)&&nums(m.heats,3)&&nums(m.after,2)&&m.after.every(x=>x<=4));
    if(m.ratings)check(nums(m.runs,2)&&Array.isArray(m.ratings)&&m.ratings.length===2&&m.ratings.every(a=>nums(a,3)));
    check([-1,0,1,2].includes(m.wa)&&[-1,0,1,2].includes(m.wb)&&n(m.streak)&&n(m.stopped));
  }
  if(s.phase==='results'||s.day===8&&!['yard','lineup'].includes(s.phase))check(s.matches.some(m=>m.id===s.last&&m.season===s.season&&m.day===s.day&&(!m.a||!m.b)));
  if(s.phase==='recap'){
    check(s.day===8&&s.seasonReport&&Array.isArray(s.next)&&s.next.length===8&&s.next.every(d=>nums(d,8)&&d.every(owner))&&new Set(s.next.flat()).size===64);
  }
  check((s.rulesVersion??1)===1&&[1,2].includes(s.contentVersion??1));
  check(s.fixtures.length===32&&s.schedule.every(day=>Array.isArray(day)&&day.length===32));
  const phase=s.phase,played=!['yard','lineup'].includes(phase);
  check(s.matches.filter(m=>m.season===s.season).length===32*(s.day-1+Number(played)));
  check(new Set(s.matches.map(m=>m.id)).size===s.matches.length);
  check(s.phase!=='bid'||s.lots.length>0);
  check(s.phase==='bid'||s.lots.length===0);
  if(s.phase==='bid')for(const l of s.lots){
    check(isObj(l)&&n(l.bird)&&hasOwn(s.birds,String(l.bird)));
    const bird=s.birds[l.bird];
    const [min,max]=C.reserves(bird);
    check(!bird.loan&&bird.age<=4&&l.reserve%5===0&&l.reserve>=min&&l.reserve<=max);
  }
  const openingCoins=s.mode==='struggling'?215:s.mode==='crown'?340:320;
  for(const row of s.ledger)check(isObj(row)&&n(row.balance)&&Number.isSafeInteger(row.delta)&&date(row));
  let balance=s.owners[0].coins;
  for(const row of s.ledger){check(balance===row.balance);balance-=row.delta;check(n(balance))}
  if(s.ledger.length<160)check(balance===openingCoins);
  check(Array.isArray(s.watchlist??[])&&(s.watchlist??[]).length<=24&&(s.watchlist??[]).every(id=>n(id)&&hasOwn(s.birds,String(id))));
  check(Array.isArray(s.savedNews??[])&&(s.savedNews??[]).length<=32);
  for(const item of s.news.concat(s.savedNews||[])){
    check(isObj(item)&&owner(item.owner)&&date(item)&&typeof item.title==='string'&&typeof item.text==='string');
    check(item.id==null||typeof item.id==='string'&&item.id.length<128&&!item.id.includes(':'));
    if(item.bird!=null)check(n(item.bird));
  }
  check(s.milestones==null||(isObj(s.milestones)&&Object.keys(s.milestones).length<=32&&Object.entries(s.milestones).every(([k,v])=>k!=='__proto__'&&k!=='constructor'&&k!=='prototype'&&k.length>0&&k.length<=64&&date(v))));
  check(s.honors.every(h=>isObj(h)&&owner(h.farm)&&n(h.season)&&n(h.bird)&&hasOwn(s.birds,String(h.bird))));
  for(const b of Object.values(s.birds)){
    check(!b.finish||(isObj(b.finish)&&n(b.finish.season)&&n(b.finish.place)));
    check(!b.upset||(isObj(b.upset)&&Number.isFinite(b.upset.odds)&&date(b.upset)&&owner(b.upset.other)));
  }
  check(s.goldenMatch==null||isObj(s.goldenMatch));
  const extras=[s.goldenMatch,...s.honors.map(h=>h.match),...(s.savedNews||[]).map(x=>x.replay)].filter(Boolean);
  for(const m of [...s.matches,...s.replays,...extras]){
    check(isObj(m)&&(m.rules===undefined||m.rules===1||m.rules===C.RULES));
    const r=C.rulesOf(m);
    check(isObj(m)&&date(m)&&m.id===[m.season,m.day,m.a].join('-')&&owner(m.a)&&owner(m.b)&&m.a!==m.b&&n(m.course)&&m.course<7);
    check(n(m.x)&&n(m.y)&&hasOwn(s.birds,String(m.x))&&hasOwn(s.birds,String(m.y))&&nums(m.p,3)&&nums(m.rolls,3)&&nums(m.heats,3)&&nums(m.after,2)&&m.after.every(x=>x<=4));
    check((m.runs===undefined?!m.ratings:nums(m.runs,2))&&(m.energy===undefined||(nums(m.energy,2)&&m.energy.every(x=>x<=4)))&&n(m.streak)&&n(m.stopped));
    check(m.triggers===undefined||(nums(m.triggers,2)&&m.triggers.every(x=>x<=7)));
    if(m.signal!==undefined||m.boosts!==undefined){
      check(n(m.signal)&&m.signal>0&&m.signal<C.signals.length&&n(m.coastWins)&&m.coastWins<=3);
      check(Array.isArray(m.boosts)&&m.boosts.length===3&&m.boosts.every(i=>Number.isInteger(i)&&i>=r.tired&&i<=Math.max(r.sprint,r.signature+1,r.counter[0])));
    }
    check(!m.rewards||Array.isArray(m.rewards)&&m.rewards.length<=5&&m.rewards.every(v=>typeof v==='string'&&v.length<=120));
    check(m.coast===undefined||(n(m.coast)&&m.coast>=r.low&&m.coast<=r.high));
    check(m.plumes===undefined||(nums(m.plumes,2)&&m.plumes.every(x=>x<=3)));
    check([-1,0,1,2].includes(m.wa)&&[-1,0,1,2].includes(m.wb));
    check(!m.ratings||Array.isArray(m.ratings)&&m.ratings.length===2&&m.ratings.every(row=>nums(row,3)));
    check(!m.rank||n(m.rank)&&m.rank<=8);
    for(const pair of [m.names,m.farms])check(!pair||Array.isArray(pair)&&pair.length===2&&pair.every(t=>typeof t==='string'&&t.length<=100));
    check(m.p.every((p,i)=>p>=r.low&&p<=r.high&&m.rolls[i]>=1&&m.rolls[i]<=100&&m.heats[i]===(m.rolls[i]<=p?m.a:m.b)));
    check(m.score===m.heats.filter(k=>k===m.a).length&&m.winner===(m.score>=2?m.a:m.b));
  }
  for(const l of s.sales){
    check(isObj(l)&&Array.isArray(l.bids));
    const caps=l.bids;check(caps.every((b,i)=>isObj(b)&&owner(b.owner)&&b.owner!==l.seller&&b.max>=l.reserve&&b.max%5===0&&(!i||b.max<=caps[i-1].max)));
    check(l.winner===(caps[0]?.owner??-1));
    check(l.price===(!caps.length?0:caps.length===1?l.reserve:Math.min(caps[0].max,caps[1].max+5)));
    check(l.fee===(l.seller<0?0:Math.ceil(l.price/10)));
  }
  if(played)check(s.matches.some(m=>m.id===s.last&&m.season===s.season&&m.day===s.day&&(m.a===0||m.b===0)));
  return s;
};
})();
