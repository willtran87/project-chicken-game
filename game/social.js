// Social sharing & zero-stakes exhibition sparring for Chicken League.
// Pure browser JS: zero external deps, zero network calls, zero career-state mutation.
(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const BIRD_PREFIX = 'CLB1';
  const REPLAY_PREFIX = 'CLR1';
  const MAX_BIRD_CODE_LEN = 512;
  const MAX_REPLAY_CODE_LEN = 1024;
  const MAX_SEED_LEN = 40;
  const VALID_MODES = Object.freeze(['standard', 'struggling', 'ironman', 'crown']);

  const hasCtrlChars = s => /[\x00-\x1F\x7F]/.test(s);
  let lastSpar = null;
  let lastReplay = null;

  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function isIntIn(v, min, max) {
    return Number.isSafeInteger(v) && v >= min && v <= max;
  }

  function cleanText(raw, maxLen, allowEmpty, label) {
    if (typeof raw !== 'string') throw new Error(label + ' must be text.');
    const trimmed = raw.trim();
    if (!allowEmpty && !trimmed) throw new Error(label + ' cannot be empty.');
    if (trimmed.length > maxLen) throw new Error(label + ' exceeds ' + maxLen + ' characters.');
    if (hasCtrlChars(trimmed)) throw new Error(label + ' contains control characters.');
    return trimmed;
  }

  // Deterministic 32-bit FNV-1a checksum returned as 8 lowercase hex chars.
  function checksum(tag, payload) {
    const str = tag + ':' + payload;
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function bytesToBase64Url(bytes) {
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
      return Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    }
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function base64UrlToBytes(b64u) {
    if (!/^[A-Za-z0-9_-]+$/.test(b64u)) throw new Error('Invalid base64url characters.');
    if (b64u.length % 4 === 1) throw new Error('Invalid base64url length.');
    const padded = b64u.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64u.length % 4)) % 4);
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
      return new Uint8Array(Buffer.from(padded, 'base64'));
    }
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function encodeJson(tag, value, maxLen) {
    const json = JSON.stringify(value);
    const bytes = new TextEncoder().encode(json);
    const payload = bytesToBase64Url(bytes);
    const code = tag + '-' + payload + '-' + checksum(tag, payload);
    if (code.length > maxLen) {
      throw new Error('Encoded ' + tag + ' code exceeds ' + maxLen + ' characters (' + code.length + ').');
    }
    return code;
  }

  function decodeJson(tag, raw, maxLen) {
    if (typeof raw !== 'string') throw new Error('Paste a ' + tag + ' code first.');
    if (raw.length > maxLen + 64) {
      throw new Error('Code exceeds maximum length of ' + maxLen + ' characters.');
    }
    const trimmed = raw.trim();
    if (!trimmed) throw new Error('Paste a ' + tag + ' code first.');
    if (trimmed.length > maxLen) {
      throw new Error('Code exceeds maximum length of ' + maxLen + ' characters.');
    }
    if (hasCtrlChars(trimmed)) throw new Error('Code contains unsupported control characters.');
    if (/\s/.test(trimmed)) throw new Error('Code must not contain whitespace.');

    const parts = trimmed.split('-');
    // Allow base64url '-' inside payload by slicing first and last segments explicitly.
    const firstDash = trimmed.indexOf('-');
    const lastDash = trimmed.lastIndexOf('-');
    if (parts.length < 3 || firstDash <= 0 || lastDash <= firstDash) {
      throw new Error('Malformed ' + tag + ' code format.');
    }
    const prefix = trimmed.slice(0, firstDash);
    const payload = trimmed.slice(firstDash + 1, lastDash);
    const sum = trimmed.slice(lastDash + 1);
    if (prefix !== tag) {
      throw new Error('Expected a ' + tag + ' code, got "' + prefix.slice(0, 12) + '".');
    }
    if (!/^[0-9a-f]{8}$/.test(sum)) {
      throw new Error('Invalid ' + tag + ' checksum format.');
    }
    const expected = checksum(tag, payload);
    if (sum !== expected) {
      throw new Error(tag + ' checksum mismatch — code may be corrupted or edited.');
    }
    let text;
    try {
      const bytes = base64UrlToBytes(payload);
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      throw new Error('Could not decode ' + tag + ' payload.');
    }
    try {
      return JSON.parse(text);
    } catch {
      throw new Error('Invalid JSON inside ' + tag + ' code.');
    }
  }

  function validateBirdSpec(raw) {
    if (!Array.isArray(raw) || raw.length !== 12 && raw.length !== 13) {
      throw new Error('CLB1 payload has invalid field count.');
    }
    const [nameRaw, farmRaw, sex, base, drill, quirk, breed, plume, build, look, wins, titles, extra] = raw;
    const name = cleanText(nameRaw, 26, false, 'Bird name');
    const farm = cleanText(farmRaw, 26, true, 'Farm name');
    if (sex !== 'H' && sex !== 'R') throw new Error('Invalid sex (expected H or R).');

    if (!Array.isArray(base) || base.length !== 3 || !base.every(v => isIntIn(v, 2, 8))) {
      throw new Error('Base stats must be 3 integers between 2 and 8.');
    }
    if (base[0] + base[1] + base[2] !== 15) {
      throw new Error('Base stats must sum to 15.');
    }

    if (!Array.isArray(drill) || drill.length !== 3 || !drill.every(v => isIntIn(v, 0, 2))) {
      throw new Error('Drill stats must be 3 integers between 0 and 2.');
    }
    if (drill[0] + drill[1] + drill[2] > 3) {
      throw new Error('Drill stats sum cannot exceed 3.');
    }

    if (!isIntIn(quirk, 0, 5)) throw new Error('Quirk must be an integer 0..5.');
    if (!isIntIn(breed, 0, 15)) throw new Error('Breed must be an integer 0..15.');
    const plumeCount = C.plumes ? (C.plumes[breed]?.length || 0) : (breed ? 4 : 0);
    if (!isIntIn(plume, 0, 3) || (plume > 0 && plume >= plumeCount)) {
      throw new Error('Plume is invalid for this breed.');
    }
    if (!isIntIn(build, 0, 3)) throw new Error('Build must be an integer 0..3.');
    if (build !== 0 && !(drill[build - 1] > 0)) {
      throw new Error('Build requires a matching trained drill.');
    }

    if (!Array.isArray(look) || look.length !== 5) {
      throw new Error('Appearance array must contain 5 integers.');
    }
    const [color, mist, stripe, comb, tail] = look;
    if (!isIntIn(color, 0, 3)) throw new Error('Color must be an integer 0..3.');
    if (!isIntIn(mist, 0, 2)) throw new Error('Mist must be an integer 0..2.');
    if (!isIntIn(stripe, 0, 2)) throw new Error('Stripe must be an integer 0..2.');
    if (!isIntIn(comb, 0, 2)) throw new Error('Comb must be an integer 0..2.');
    if (!isIntIn(tail, 0, 2)) throw new Error('Tail must be an integer 0..2.');

    if (!isIntIn(wins, 0, 999999)) throw new Error('Wins must be a non-negative integer.');
    if (!isIntIn(titles, 0, 999999)) throw new Error('Titles must be a non-negative integer.');
    if (titles > wins) throw new Error('Titles cannot exceed wins.');
    // Older codes stop there. Newer ones add a natural gift (or -1) and which
    // skills have an Olympic point.
    if (raw.length === 13 && (!Array.isArray(extra) || extra.length !== 4 || !isIntIn(extra[0], -1, 2) || !extra.slice(1).every(v => isIntIn(v, 0, 1)))) {
      throw new Error('Bonus points must be a gift from -1 to 2 and three flags.');
    }

    return {
      name,
      farm: farm || 'Visiting Farm',
      sex,
      base: [base[0], base[1], base[2]],
      drill: [drill[0], drill[1], drill[2]],
      quirk,
      breed,
      plume,
      build,
      color,
      mist,
      stripe,
      comb,
      tail,
      wins,
      titles,
      ...(extra && extra[0] >= 0 ? { knack: extra[0] } : {}),
      ...(extra && extra.slice(1).some(Boolean) ? { podium: { xp: extra.slice(1).map(v => v * 6), medals: [0, 0, 0] } } : {})
    };
  }

  function exportBird(bird, farmName) {
    if (!bird || typeof bird !== 'object') throw new Error('Missing bird to export.');
    const resolvedFarm = farmName !== undefined
      ? farmName
      : (bird.farm || (bird.owner != null && C.ui?.s?.owners?.[bird.owner]?.farm) || 'Chicken League');
    const spec = [
      cleanText(String(bird.name ?? ''), 26, false, 'Bird name'),
      cleanText(String(resolvedFarm ?? ''), 26, true, 'Farm name'),
      bird.sex === 'R' ? 'R' : 'H',
      Array.isArray(bird.base) ? bird.base.slice(0, 3) : [5, 5, 5],
      Array.isArray(bird.drill) ? bird.drill.slice(0, 3) : [0, 0, 0],
      bird.quirk ?? 0,
      bird.breed ?? 0,
      bird.plume ?? 0,
      bird.build ?? 0,
      [bird.color ?? 0, bird.mist ?? 0, bird.stripe ?? 0, bird.comb ?? 0, bird.tail ?? 0],
      bird.wins ?? 0,
      bird.titles ?? 0
    ];
    const extra = [isIntIn(bird.knack, 0, 2) ? bird.knack : -1, ...[0, 1, 2].map(i => Number((bird.podium?.xp?.[i] || 0) >= 6))];
    if (extra[0] >= 0 || extra.slice(1).some(Boolean)) spec.push(extra);
    // Validate before encoding so export never emits an invalid code.
    validateBirdSpec(spec);
    return encodeJson(BIRD_PREFIX, spec, MAX_BIRD_CODE_LEN);
  }

  function importBird(code) {
    const raw = decodeJson(BIRD_PREFIX, code, MAX_BIRD_CODE_LEN);
    return validateBirdSpec(raw);
  }

  function cloneForSpar(bird, ownerId, fallbackName, fallbackFarm) {
    let base = [5, 5, 5];
    if (bird.base !== undefined) {
      if (!Array.isArray(bird.base) || bird.base.length !== 3 || !bird.base.every(v => isIntIn(v, 2, 8)) ||
          bird.base[0] + bird.base[1] + bird.base[2] !== 15) {
        throw new Error('Spar bird has invalid base stats.');
      }
      base = [bird.base[0], bird.base[1], bird.base[2]];
    }
    let drill = [0, 0, 0];
    if (bird.drill !== undefined) {
      if (!Array.isArray(bird.drill) || bird.drill.length !== 3 || !bird.drill.every(v => isIntIn(v, 0, 2)) ||
          bird.drill[0] + bird.drill[1] + bird.drill[2] > 3) {
        throw new Error('Spar bird has invalid drill stats.');
      }
      drill = [bird.drill[0], bird.drill[1], bird.drill[2]];
    }
    const podium = bird.podium && typeof bird.podium === 'object' &&
      Array.isArray(bird.podium.xp) && bird.podium.xp.length === 3 &&
      bird.podium.xp.every(v => isIntIn(v, 0, 999999))
      ? {
          xp: bird.podium.xp.slice(0, 3),
          medals: Array.isArray(bird.podium.medals) && bird.podium.medals.length === 3 &&
            bird.podium.medals.every(v => isIntIn(v, 0, 999999))
            ? bird.podium.medals.slice(0, 3)
            : [0, 0, 0]
        }
      : undefined;
    return {
      id: ownerId === 0 ? 1 : 2,
      name: cleanText(String(bird.name ?? fallbackName), 26, false, 'Bird name'),
      farm: cleanText(String(bird.farm ?? fallbackFarm), 26, true, 'Farm name') || fallbackFarm,
      sex: bird.sex === 'R' ? 'R' : 'H',
      base,
      drill,
      ...(isIntIn(bird.knack, 0, 2) ? { knack: bird.knack } : {}),
      ...(podium ? { podium } : {}),
      quirk: isIntIn(bird.quirk, 0, 5) ? bird.quirk : 0,
      breed: isIntIn(bird.breed, 0, 15) ? bird.breed : 0,
      plume: isIntIn(bird.plume, 0, 3) ? bird.plume : 0,
      build: isIntIn(bird.build, 0, 3) ? bird.build : 0,
      color: isIntIn(bird.color, 0, 3) ? bird.color : 0,
      mist: isIntIn(bird.mist, 0, 2) ? bird.mist : 0,
      stripe: isIntIn(bird.stripe, 0, 2) ? bird.stripe : 0,
      comb: isIntIn(bird.comb, 0, 2) ? bird.comb : 0,
      tail: isIntIn(bird.tail, 0, 2) ? bird.tail : 0,
      wins: isIntIn(bird.wins, 0, 999999) ? bird.wins : 0,
      titles: isIntIn(bird.titles, 0, 999999) ? bird.titles : 0,
      pep: 4,
      run: 0,
      best: 0,
      owner: ownerId,
      age: isIntIn(bird.age, 1, 99) ? bird.age : 2,
      habits: typeof bird.habits === 'string' ? bird.habits.slice(-4) : '',
      status: 'active',
      transfers: []
    };
  }

  function sanitizeSeed(raw) {
    if (raw === undefined || raw === null) return '';
    return String(raw).replace(/[^A-Za-z0-9_-]/g, '').slice(0, MAX_SEED_LEN);
  }

  function challengeUrl(seed, mode = 'standard') {
    const cleanSeed = sanitizeSeed(seed);
    if (!cleanSeed) throw new Error('Seed must contain at least one letter, digit, hyphen, or underscore.');
    const resolvedMode = mode == null || mode === '' ? 'standard' : String(mode).toLowerCase();
    if (!VALID_MODES.includes(resolvedMode)) {
      throw new Error('Invalid career mode "' + resolvedMode + '".');
    }
    return '#/?seed=' + encodeURIComponent(cleanSeed) + '&mode=' + encodeURIComponent(resolvedMode);
  }

  function parseChallengeUrl(hashOrSearch) {
    if (typeof hashOrSearch !== 'string' || !hashOrSearch.trim()) return null;
    const raw = hashOrSearch.trim();
    const qIdx = raw.indexOf('?');
    if (qIdx < 0) return null;
    const query = raw.slice(qIdx + 1).split('#')[0];
    if (!query) return null;
    let params;
    try {
      params = new URLSearchParams(query);
    } catch {
      return null;
    }
    if (!params.has('seed')) return null;
    const seed = sanitizeSeed(params.get('seed'));
    if (!seed) return null;
    const rawMode = params.has('mode') ? String(params.get('mode') || '').trim().toLowerCase() : 'standard';
    if (!VALID_MODES.includes(rawMode)) return null;
    return { seed, mode: rawMode };
  }

  function spar(myBird, guestBird, course = 0, myTactic = -1, seed = '') {
    if (!myBird || typeof myBird !== 'object') throw new Error('Select one of your birds to spar.');
    if (!guestBird || typeof guestBird !== 'object') throw new Error('Provide a valid guest champion.');
    const courseIdx = Number(course);
    if (!isIntIn(courseIdx, 0, (C.courses?.length || 7) - 1)) {
      throw new Error('Course index must be between 0 and ' + ((C.courses?.length || 7) - 1) + '.');
    }
    const wa = Number(myTactic);
    if (!isIntIn(wa, -1, 2)) throw new Error('Tactic must be -1 (coast) or 0, 1, 2.');
    if (typeof C.chances !== 'function' || typeof C.int !== 'function') {
      throw new Error('Game engine (C.chances / C.int) must be loaded before sparring.');
    }

    const myFarm = myBird.farm || (myBird.owner != null && C.ui?.s?.owners?.[myBird.owner]?.farm) || 'Your Farm';
    const guestFarm = guestBird.farm || 'Visiting Farm';
    const a = cloneForSpar(myBird, 0, 'Challenger', myFarm);
    const b = cloneForSpar(guestBird, 1, 'Guest Champion', guestFarm);

    const resolvedSeed = sanitizeSeed(seed) || sanitizeSeed(a.name + '-' + b.name + '-C' + courseIdx) || 'Spar';
    const seedObj = { seed: 'spar:' + resolvedSeed, season: 1, day: 1 };
    const wb = C.int(seedObj, 4, 'guestTactic') - 1;

    const p = C.chances(a, b, courseIdx, wa, wb);
    const rolls = p.map((_, h) => 1 + C.int(seedObj, 100, 'heat', h));
    const heats = p.map((pc, h) => (rolls[h] <= pc ? 0 : 1));
    const score = heats.filter(w => w === 0).length;
    const winner = score >= 2 ? 0 : 1;

    const look = typeof C.raceLook === 'function'
      ? C.raceLook(a, b, courseIdx, wa, wb)
      : { energy: [4, 4] };

    const cInfo = C.courses[courseIdx];
    const ratings = typeof C.skill === 'function'
      ? [a, b].map((bird, lane) => cInfo.heats.map((sk, h) =>
          C.skill(bird, sk, cInfo.ground, h, lane ? wb : wa, lane ? wa : wb, lane ? a : b)))
      : [[0, 0, 0], [0, 0, 0]];

    const match = {
      id: 'spar-' + resolvedSeed + '-' + courseIdx,
      rules: C.RULES,
      exhibition: true,
      seed: resolvedSeed,
      season: 1,
      day: 1,
      course: courseIdx,
      a: 0,
      b: 1,
      x: a.id,
      y: b.id,
      wa,
      wb,
      p,
      rolls,
      heats,
      score,
      winner,
      names: [a.name, b.name],
      farms: [a.farm, b.farm],
      runs: [0, 0],
      stopped: 0,
      ratings,
      ...look,
      birds: [a, b],
      guestBirds: [a, b]
    };
    lastSpar = match;
    return match;
  }

  function compactLook(bird) {
    if (!bird || typeof bird !== 'object') return [0, 0, 0, 0, 0, 0, 0, 0];
    return [
      bird.sex === 'R' ? 1 : 0,
      isIntIn(bird.breed, 0, 15) ? bird.breed : 0,
      isIntIn(bird.plume, 0, 3) ? bird.plume : 0,
      isIntIn(bird.color, 0, 3) ? bird.color : 0,
      isIntIn(bird.mist, 0, 2) ? bird.mist : 0,
      isIntIn(bird.stripe, 0, 2) ? bird.stripe : 0,
      isIntIn(bird.comb, 0, 2) ? bird.comb : 0,
      isIntIn(bird.tail, 0, 2) ? bird.tail : 0
    ];
  }

  function exportReplay(match, state) {
    if (!match || typeof match !== 'object') throw new Error('Missing match record.');
    const courseMax = (C.courses?.length || 7) - 1;
    if (!isIntIn(match.course, 0, courseMax)) throw new Error('Invalid course in match.');
    if (!isIntIn(match.wa, -1, 2) || !isIntIn(match.wb, -1, 2)) throw new Error('Invalid tactics in match.');
    if (!Array.isArray(match.p) || match.p.length !== 3 || !match.p.every(v => isIntIn(v, C.rulesOf(match).low, C.rulesOf(match).high))) {
      throw new Error('Invalid heat odds in match.');
    }
    if (!Array.isArray(match.rolls) || match.rolls.length !== 3 || !match.rolls.every(v => isIntIn(v, 1, 100))) {
      throw new Error('Invalid heat rolls in match.');
    }

    const aId = match.a ?? 0;
    const bId = match.b ?? 1;
    const birdA = (match.birds && match.birds[0]) || (match.guestBirds && match.guestBirds[0]) || (state && state.birds && state.birds[match.x]) || null;
    const birdB = (match.birds && match.birds[1]) || (match.guestBirds && match.guestBirds[1]) || (state && state.birds && state.birds[match.y]) || null;

    const nameA = cleanText(String((match.names && match.names[0]) || birdA?.name || 'Lane A'), 26, false, 'Lane A name');
    const nameB = cleanText(String((match.names && match.names[1]) || birdB?.name || 'Lane B'), 26, false, 'Lane B name');
    const farmA = cleanText(String((match.farms && match.farms[0]) || state?.owners?.[aId]?.farm || 'Farm A'), 26, true, 'Lane A farm');
    const farmB = cleanText(String((match.farms && match.farms[1]) || state?.owners?.[bId]?.farm || 'Farm B'), 26, true, 'Lane B farm');

    const expectedHeats = match.p.map((pc, i) => (match.rolls[i] <= pc ? 0 : 1));
    if (match.heats !== undefined) {
      if (!Array.isArray(match.heats) || match.heats.length !== 3 ||
          !match.heats.every((h, i) => (h === aId || h === bId) && (h === aId ? 0 : 1) === expectedHeats[i])) {
        throw new Error('Match heat outcomes do not match odds and rolls.');
      }
    }
    const heats = expectedHeats;
    const score = heats.filter(h => h === 0).length;
    const winner = score >= 2 ? 0 : 1;

    // A record keeps your call and the rival's. A code keeps lane A's and lane B's.
    const home = [match.signal, match.rivalSignal], lanes = bId === 0 && aId !== 0 ? home.reverse() : home;
    const signals = lanes.map((v, i) => (i ? match.wb : match.wa) >= 0 && isIntIn(v, 1, C.signals.length - 1) ? v : 0);

    const season = isIntIn(match.season, 1, 999999) ? match.season : 1;
    const day = isIntIn(match.day, 1, 8) ? match.day : 1;

    const spec = [
      match.course,
      season,
      day,
      [match.wa, match.wb],
      [match.p[0], match.p[1], match.p[2]],
      [match.rolls[0], match.rolls[1], match.rolls[2]],
      heats,
      score,
      winner,
      [nameA, nameB],
      [farmA, farmB],
      [compactLook(birdA), compactLook(birdB)],
      // Older codes stop here and replay under the first rule set.
      ...(match.rules > 1 || signals.some(Boolean) ? [match.rules || 1] : []),
      // Which call each lane used, unless both were whistles.
      ...(signals.some(Boolean) ? [signals] : [])
    ];
    return encodeJson(REPLAY_PREFIX, spec, MAX_REPLAY_CODE_LEN);
  }

  function expandLook(arr, id, owner, name, farm) {
    if (!Array.isArray(arr) || arr.length !== 8) {
      throw new Error('Invalid replay sprite look array.');
    }
    const [sexBit, breed, plume, color, mist, stripe, comb, tail] = arr;
    if (!isIntIn(sexBit, 0, 1)) throw new Error('Invalid replay sex.');
    if (!isIntIn(breed, 0, 15)) throw new Error('Invalid replay breed.');
    if (!isIntIn(plume, 0, 3)) throw new Error('Invalid replay plume.');
    if (!isIntIn(color, 0, 3)) throw new Error('Invalid replay color.');
    if (!isIntIn(mist, 0, 2)) throw new Error('Invalid replay mist.');
    if (!isIntIn(stripe, 0, 2)) throw new Error('Invalid replay stripe.');
    if (!isIntIn(comb, 0, 2)) throw new Error('Invalid replay comb.');
    if (!isIntIn(tail, 0, 2)) throw new Error('Invalid replay tail.');
    return {
      id,
      owner,
      name,
      farm,
      sex: sexBit === 1 ? 'R' : 'H',
      breed,
      plume,
      color,
      mist,
      stripe,
      comb,
      tail,
      base: [5, 5, 5],
      drill: [0, 0, 0],
      quirk: 0,
      build: 0,
      pep: 4,
      run: 0,
      status: 'active'
    };
  }

  function importReplay(code) {
    const raw = decodeJson(REPLAY_PREFIX, code, MAX_REPLAY_CODE_LEN);
    if (!Array.isArray(raw) || raw.length !== 12 && !(raw.length === 13 && raw[12] === C.RULES) && !(raw.length === 14 && isIntIn(raw[12], 1, C.RULES))) {
      throw new Error('CLR1 payload has invalid field count.');
    }
    const [course, season, day, tactics, p, rolls, heats, score, winner, names, farms, looks, rules = 1, signals = [0, 0]] = raw;
    const courseMax = (C.courses?.length || 7) - 1;
    if (!isIntIn(course, 0, courseMax)) throw new Error('Invalid course in CLR1 replay.');
    if (!isIntIn(season, 1, 999999) || !isIntIn(day, 1, 8)) throw new Error('Invalid season/day in CLR1 replay.');
    if (!Array.isArray(tactics) || tactics.length !== 2 || !isIntIn(tactics[0], -1, 2) || !isIntIn(tactics[1], -1, 2)) {
      throw new Error('Invalid tactics in CLR1 replay.');
    }
    if (!Array.isArray(signals) || signals.length !== 2 || !signals.every((v, i) => isIntIn(v, 0, tactics[i] < 0 ? 0 : C.signals.length - 1))) {
      throw new Error('Invalid calls in CLR1 replay.');
    }
    if (!Array.isArray(p) || p.length !== 3 || !p.every(v => isIntIn(v, C.callRules[rules].low, C.callRules[rules].high))) {
      throw new Error('Invalid heat odds in CLR1 replay.');
    }
    if (!Array.isArray(rolls) || rolls.length !== 3 || !rolls.every(v => isIntIn(v, 1, 100))) {
      throw new Error('Invalid heat rolls in CLR1 replay.');
    }
    if (!Array.isArray(heats) || heats.length !== 3 || !heats.every(v => v === 0 || v === 1)) {
      throw new Error('Invalid heat outcomes in CLR1 replay.');
    }
    const expectedHeats = p.map((pc, i) => (rolls[i] <= pc ? 0 : 1));
    if (heats[0] !== expectedHeats[0] || heats[1] !== expectedHeats[1] || heats[2] !== expectedHeats[2]) {
      throw new Error('CLR1 heat outcomes do not match odds and rolls.');
    }
    const expectedScore = heats.filter(h => h === 0).length;
    if (score !== expectedScore || winner !== (expectedScore >= 2 ? 0 : 1)) {
      throw new Error('CLR1 score/winner inconsistent with heats.');
    }
    if (!Array.isArray(names) || names.length !== 2 || !Array.isArray(farms) || farms.length !== 2) {
      throw new Error('Invalid participant metadata in CLR1 replay.');
    }
    const nameA = cleanText(names[0], 26, false, 'Lane A name');
    const nameB = cleanText(names[1], 26, false, 'Lane B name');
    const farmA = cleanText(farms[0], 26, true, 'Lane A farm') || 'Farm A';
    const farmB = cleanText(farms[1], 26, true, 'Lane B farm') || 'Farm B';
    if (!Array.isArray(looks) || looks.length !== 2) {
      throw new Error('Invalid participant appearance metadata.');
    }
    const birdA = expandLook(looks[0], 1, 0, nameA, farmA);
    const birdB = expandLook(looks[1], 2, 1, nameB, farmB);

    return {
      id: 'replay-S' + season + 'D' + day + '-C' + course,
      rules,
      exhibition: true,
      course,
      season,
      day,
      a: 0,
      b: 1,
      x: 1,
      y: 2,
      wa: tactics[0],
      wb: tactics[1],
      ...(signals[0] ? { signal: signals[0] } : {}),
      ...(signals[1] ? { rivalSignal: signals[1] } : {}),
      p: [p[0], p[1], p[2]],
      rolls: [rolls[0], rolls[1], rolls[2]],
      heats: [heats[0], heats[1], heats[2]],
      score,
      winner,
      names: [nameA, nameB],
      farms: [farmA, farmB],
      runs: [0, 0],
      stopped: 0,
      energy: [4, 4],
      birds: [birdA, birdB],
      guestBirds: [birdA, birdB]
    };
  }

  function renderSparSummary(match, guest, replayCode) {
    const course = C.courses[match.course];
    const skills = C.skills || ['Dash', 'Forage', 'Flair'];
    const tactName = t => (t < 0 ? 'Coast' : 'Whistle ' + skills[course.heats[t]] + ' · Heat ' + (t+1));
    const won = match.winner === 0;
    const rows = course.heats.map((sk, i) => {
      const winnerName = match.names[match.heats[i]];
      return `<div class="social-heat ${match.heats[i] === 0 ? 'is-win' : 'is-loss'}">
        <span><b>Heat ${i + 1}</b> · ${esc(skills[sk])}</span>
        <span>${match.p[i]}% (roll ${match.rolls[i]})</span>
        <strong>${esc(winnerName)}</strong>
      </div>`;
    }).join('');
    return `<div class="social-panel social-spar-result">
      <div class="social-banner ${won ? 'is-win' : 'is-loss'}">
        <strong>${won ? 'Victory!' : 'Defeat'} · ${match.score}–${3 - match.score}</strong>
        <span>${esc(match.names[0])} vs ${esc(match.names[1])} · ${esc(course.name)}</span>
      </div>
      <div class="social-meta">
        <span>Your call: <b>${esc(tactName(match.wa))}</b></span>
        <span>Guest call: <b>${esc(tactName(match.wb))}</b></span>
        <span>Zero stakes · 0 Pep · 0 coins</span>
      </div>
      <div class="social-heats">${rows}</div>
      <div class="social-actions">
        <button type="button" class="green primary wide" data-do="watchSpar">Watch race</button>
      </div>
      ${guest ? `<small class="social-note">Guest champion from ${esc(guest.farm)} (${guest.wins}W · ${guest.titles}T)</small>` : ''}
      ${replayCode ? `<label class="social-field"><span>Match replay code (CLR1)</span>
        <textarea readonly rows="2" class="social-code">${esc(replayCode)}</textarea></label>` : ''}
    </div>`;
  }

  function renderReplaySummary(match) {
    const course = C.courses[match.course];
    const skills = C.skills || ['Dash', 'Forage', 'Flair'];
    const tactName = (t, call = 0) => (t < 0 ? 'Coast' : C.signals[call][0] + ' ' + skills[course.heats[t]] + ' · Heat ' + (t+1));
    const won = match.winner === 0;
    const rows = course.heats.map((sk, i) => {
      const winnerName = match.names[match.heats[i]];
      return `<div class="social-heat ${match.heats[i] === 0 ? 'is-win' : 'is-loss'}">
        <span><b>Heat ${i + 1}</b> · ${esc(skills[sk])}</span>
        <span>${match.p[i]}% (roll ${match.rolls[i]})</span>
        <strong>${esc(winnerName)}</strong>
      </div>`;
    }).join('');
    return `<div class="social-panel social-replay-result">
      <div class="social-banner ${won ? 'is-win' : 'is-loss'}">
        <strong>${esc(match.names[match.winner])} won ${Math.max(match.score, 3 - match.score)}–${Math.min(match.score, 3 - match.score)}</strong>
        <span>${esc(course.name)} (${esc(course.ground)}) · Season ${match.season}, day ${match.day}</span>
      </div>
      <div class="social-meta">
        <span>${esc(match.names[0])} (${esc(match.farms[0])}): <b>${esc(tactName(match.wa, match.signal))}</b></span>
        <span>${esc(match.names[1])} (${esc(match.farms[1])}): <b>${esc(tactName(match.wb, match.rivalSignal))}</b></span>
      </div>
      <div class="social-heats">${rows}</div>
      <div class="social-actions">
        <button type="button" class="green primary wide" data-do="watchReplayCode">Watch race</button>
      </div>
    </div>`;
  }

  function renderReplayForm() {
    return `<div class="social-panel social-replay">
      <p class="social-note">Paste a Chicken League match replay code (CLR1-…) to inspect its heats and watch the race. Zero impact on your career save.</p>
      <label class="social-field"><span>Match replay code (CLR1-…)</span>
        <textarea id="social-replay-code" rows="3" maxlength="${MAX_REPLAY_CODE_LEN}" class="social-code" placeholder="Paste a CLR1-... replay code"></textarea>
      </label>
      <div class="social-actions">
        <button type="button" class="gold primary wide" data-do="loadReplayCode">Load replay</button>
      </div>
      <div id="social-replay-output" class="social-output" aria-live="polite"></div>
    </div>`;
  }

  function replayDialog() {
    const html = renderReplayForm();
    if (C.ui && typeof C.ui.dialog === 'function') {
      C.ui.dialog('Watch replay code', html);
    }
    return html;
  }

  function ensureGuestBird(raw, id, owner, fallbackName, fallbackFarm) {
    return {
      id: raw?.id ?? id,
      name: String(raw?.name || fallbackName),
      sex: raw?.sex === 'R' ? 'R' : 'H',
      base: Array.isArray(raw?.base) ? raw.base.slice(0, 3) : [5, 5, 5],
      drill: Array.isArray(raw?.drill) ? raw.drill.slice(0, 3) : [0, 0, 0],
      quirk: isIntIn(raw?.quirk, 0, 5) ? raw.quirk : 0,
      breed: isIntIn(raw?.breed, 0, 15) ? raw.breed : 0,
      plume: isIntIn(raw?.plume, 0, 3) ? raw.plume : 0,
      build: isIntIn(raw?.build, 0, 3) ? raw.build : 0,
      color: isIntIn(raw?.color, 0, 3) ? raw.color : 0,
      mist: isIntIn(raw?.mist, 0, 2) ? raw.mist : 0,
      stripe: isIntIn(raw?.stripe, 0, 2) ? raw.stripe : 0,
      comb: isIntIn(raw?.comb, 0, 2) ? raw.comb : 0,
      tail: isIntIn(raw?.tail, 0, 2) ? raw.tail : 0,
      pep: isIntIn(raw?.pep, 0, 4) ? raw.pep : 4,
      run: isIntIn(raw?.run, 0, 99) ? raw.run : 0,
      owner: raw?.owner ?? owner,
      farm: String(raw?.farm || fallbackFarm),
      status: raw?.status || 'active'
    };
  }

  function runReplayCode(code) {
    const imported = importReplay(code);
    const birdA = ensureGuestBird(imported.birds?.[0], 1, 0, imported.names[0], imported.farms[0]);
    const birdB = ensureGuestBird(imported.birds?.[1], 2, 1, imported.names[1], imported.farms[1]);
    const ovalMatch = {
      ...imported,
      birds: [birdA, birdB],
      guestBirds: [birdA, birdB],
      exhibition: true
    };
    lastReplay = ovalMatch;
    const html = renderReplaySummary(ovalMatch);
    if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
      const out = document.getElementById('social-replay-output');
      if (out) out.innerHTML = html;
    }
    return { ok: true, match: ovalMatch, html };
  }

  function renderSparForm(birdId) {
    const s = C.ui?.s;
    const o = s?.owners?.[0];
    const activeIds = o ? o.roster.slice() : [];
    const hallIds = s?.birds
      ? Object.values(s.birds)
          .filter(b => b.status === 'retired' && !b.loan && (b.playerOwned || b.breeder === 0))
          .map(b => b.id)
      : [];
    const allIds = [...activeIds, ...hallIds.filter(id => !activeIds.includes(id))];
    const picked = allIds.includes(Number(birdId)) ? Number(birdId) : (allIds[0] || 0);
    const birdOpts = allIds.map(id => {
      const b = s.birds[id];
      const tag = b.status === 'retired' ? ' (Hall)' : '';
      return `<option value="${id}" ${id === picked ? 'selected' : ''}>${esc(b.name)}${tag}</option>`;
    }).join('');
    const courseOpts = (C.courses || []).map((c, i) =>
      `<option value="${i}">${esc(c.name)} (${esc(c.ground)})</option>`
    ).join('');
    const tactOpts = [
      ['-1', 'Coast (no whistle)'],
      ['0', 'Whistle Heat 1'],
      ['1', 'Whistle Heat 2'],
      ['2', 'Whistle Heat 3']
    ].map(([v, label]) => `<option value="${v}">${label}</option>`).join('');
    const seedVal = s?.seed ? sanitizeSeed(s.seed + '-spar') : 'ChickenLeague';

    return `<div class="social-panel social-spar">
      <p class="social-note">Zero-stakes Chicken League exhibition spar. Uses 0 Pep, 0 coins, and never modifies your career save.</p>
      <div class="social-grid">
        <label class="social-field"><span>Your bird</span><select id="social-bird">${birdOpts || '<option value="">No birds loaded</option>'}</select></label>
        <label class="social-field"><span>Course</span><select id="social-course">${courseOpts}</select></label>
        <label class="social-field"><span>Your tactic</span><select id="social-tactic">${tactOpts}</select></label>
        <label class="social-field"><span>Spar seed</span><input id="social-seed" type="text" maxlength="${MAX_SEED_LEN}" value="${esc(seedVal)}"></label>
      </div>
      <label class="social-field"><span>Guest Champion Code (CLB1-…)</span>
        <textarea id="social-guest-code" rows="2" maxlength="${MAX_BIRD_CODE_LEN}" class="social-code" placeholder="Paste a CLB1-... champion code"></textarea>
      </label>
      <div id="social-spar-output" class="social-output" aria-live="polite"></div>
    </div>`;
  }

  function sparDialog(birdId) {
    const html = renderSparForm(birdId);
    if (C.ui && typeof C.ui.dialog === 'function') {
      C.ui.dialog('Exhibition spar', html);
    }
    return html;
  }

  function runSpar(myBirdOrId, guestCode, course = 0, myTactic = -1, seed = '') {
    let myBird = myBirdOrId;
    if (typeof myBirdOrId === 'number' || (typeof myBirdOrId === 'string' && /^\d+$/.test(myBirdOrId))) {
      myBird = C.ui?.s?.birds?.[Number(myBirdOrId)] || null;
    }
    const guest = importBird(guestCode);
    const match = spar(myBird, guest, course, myTactic, seed);
    const replayCode = exportReplay(match);
    const html = renderSparSummary(match, guest, replayCode);
    if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
      const out = document.getElementById('social-spar-output');
      if (out) out.innerHTML = html;
    }
    return { ok: true, match, guest, replayCode, html };
  }

  C.social = {
    birdPrefix: BIRD_PREFIX,
    replayPrefix: REPLAY_PREFIX,
    maxBirdCodeLen: MAX_BIRD_CODE_LEN,
    maxReplayCodeLen: MAX_REPLAY_CODE_LEN,
    validModes: VALID_MODES,
    get lastSpar() { return lastSpar; },
    get lastReplay() { return lastReplay; },
    exportBird,
    importBird,
    spar,
    sparDialog,
    runSpar,
    replayDialog,
    runReplayCode,
    challengeUrl,
    parseChallengeUrl,
    exportReplay,
    importReplay,
    renderSparForm,
    renderSparSummary,
    renderReplayForm,
    renderReplaySummary
  };
})();
