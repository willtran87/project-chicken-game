// Isolated Daily Cup challenge: shared UTC fixed 3-fixture trial, local personal bests,
// and untrusted-safe replayable plain-text result codes. Never mutates career state.
(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});
  const U = C.ui || (C.ui = {});

  const RULESET = 'DC2';
  const CODE_VERSION = 'CTL2';
  // Codes from the first rule set still replay with the calls they were run under.
  const RULES_OF = { CTL1: 1, CTL2: 2 };
  const MAX_CODE_LEN = 512;
  const STORAGE_KEY = 'ctl-daily-cup-v1';
  const MAX_SAVED_DAYS = 60;
  const ANIM_TOTAL_MS = 6000;
  const HEAT_MS = 2000;

  const QUIRK_NAMES = [
    'Mudlark',
    'Roadrunner',
    'Rooter',
    'Crumb Counter',
    'Splash Queen',
    'Sunbather'
  ];

  const CUP_HENS = [
    'Biscuit', 'Clover', 'Marigold', 'Nutmeg', 'Pip', 'Plum',
    'Poppy', 'Saffron', 'Hazel', 'Ginger', 'Tilly', 'Winnie',
    'Maple', 'Peaches', 'Daffodil', 'Juniper', 'Buttercup', 'Olive',
    'Rosie', 'Maisie', 'Pearl', 'Ruby', 'Fern', 'Willow',
    'Tansy', 'Wren', 'Lark', 'Brioche', 'Crumpet', 'Scone',
    'Apricot', 'Quince', 'Sorrel', 'Fennel', 'Pansy', 'Acorn'
  ];

  const CUP_ROOSTERS = [
    'Kipper', 'Turnip', 'Sprout', 'Cheddar', 'Mustard', 'Dumpling',
    'Puddles', 'Barnacle', 'Colonel', 'Major', 'Captain', 'Sheriff',
    'Judge', 'Squire', 'Hector', 'Rupert', 'Jasper', 'Otis',
    'Milo', 'Percy', 'Reggie', 'Archie', 'Walter', 'Cedric',
    'Wilbur', 'Monty', 'Baxter', 'Rufus', 'Chester', 'Banjo',
    'Fiddle', 'Bugle', 'Piccolo', 'Caper', 'Radish', 'Barley'
  ];

  // All 19 basic stat triples (each 3..7, sum 15), plus per-skill specialist pools (>= 6).
  const BASIC_SHAPES = [];
  for (let d = 3; d <= 7; d++) {
    for (let f = 3; f <= 7; f++) {
      const fl = 15 - d - f;
      if (fl >= 3 && fl <= 7) BASIC_SHAPES.push([d, f, fl]);
    }
  }
  const SKILL_SHAPES = [0, 1, 2].map(sk => BASIC_SHAPES.filter(sh => sh[sk] >= 6));

  function esc(x) {
    return typeof U.esc === 'function'
      ? U.esc(x)
      : String(x ?? '').replace(/[&<>"']/g, ch => ({
          '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[ch]));
  }

  const icon=U.icon;

  function btn(action, body, cl = '', disabled = false, title = '', extra = '') {
    if (!extra && typeof U.btn === 'function') return U.btn(action, body, cl, disabled, title);
    return `<button type="button" data-do="${esc(action)}" class="${cl}"${disabled ? ' disabled' : ''}${title ? ` aria-label="${esc(title)}" title="${esc(title)}"` : ''}${extra ? ' ' + extra : ''}>${body}</button>`;
  }

  function skillIcon(i, size = 16) {
    return icon(['wind', 'wheat', 'sparkles'][i] || 'star', size, 'skill' + i);
  }

  function pipBar(n) {
    return typeof U.pip === 'function'
      ? U.pip(n)
      : '<span class="pips" aria-label="' + n + ' of 4 Pep">' + [0, 1, 2, 3].map(i => '<i class="' + (i < n ? 'lit' : '') + '"></i>').join('') + '</span>';
  }

  function nicePct(n) {
    return typeof U.nicePct === 'function'
      ? U.nicePct(n)
      : (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '') + '%';
  }

  function birdPic(b, flip = false) {
    const tone = b.mist === 2 ? 4 : (b.color | 0);
    return '<div class="portrait tone' + tone + '">' + C.chicken(b, { flip }) + '</div>';
  }

  function crestSvg(id) {
    return '<span class="crest">' + C.crest(id) + '</span>';
  }

  function notify(text) {
    if (typeof U.toast === 'function') U.toast(text);
  }

  function playSfx(kind) {
    if (typeof U.sfx === 'function') U.sfx(kind);
  }

  function utcDate(now = new Date()) {
    const d = now instanceof Date ? now : new Date(now);
    if (Number.isNaN(d.getTime())) throw new Error('Invalid UTC date.');
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function isValidDate(str) {
    if (typeof str !== 'string') return false;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
    if (!m) return false;
    const y = Number(m[1]), mo = Number(m[2]), da = Number(m[3]);
    if (y < 2020 || y > 2099 || mo < 1 || mo > 12 || da < 1 || da > 31) return false;
    const dt = new Date(Date.UTC(y, mo - 1, da));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === da;
  }

  function shuffleDet(seedObj, arr, ...keys) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = C.int(seedObj, i + 1, ...keys, i);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function cloneBird(b) {
    return {
      ...b,
      base: b.base.slice(),
      drill: b.drill.slice(),
      parents: b.parents.slice(),
      transfers: []
    };
  }

  function pickUniqueName(seedObj, sex, used, ...keys) {
    const pool = sex === 'H' ? CUP_HENS : CUP_ROOSTERS;
    const start = C.int(seedObj, pool.length, 'cupName', ...keys);
    for (let step = 0; step < pool.length; step++) {
      const candidate = pool[(start + step) % pool.length];
      if (!used.has(candidate)) {
        used.add(candidate);
        return candidate;
      }
    }
    return pool[start];
  }

  function quirkDelta(quirk, ground) {
    if (ground === 'Neutral') return 0;
    return ((quirk % 2 === 0) === (ground === 'Mud')) ? 1 : -1;
  }

  function makeCupBird(seedObj, spec, usedNames) {
    const { id, owner, tag, base, drill, quirk, sex } = spec;
    const mistRoll = C.int(seedObj, 20, tag, 'mist', id);
    const mist = mistRoll < 3 ? 2 : mistRoll < 10 ? 1 : 0;
    const stripe = C.int(seedObj, 10, tag, 'stripe', id) < 4 ? 1 : 0;
    return {
      id,
      name: pickUniqueName(seedObj, sex, usedNames, tag, id),
      owner,
      breeder: -1,
      parents: [],
      age: 1 + C.int(seedObj, 4, tag, 'age', id),
      sex,
      base: base.slice(),
      drill: drill.slice(),
      quirk,
      pep: 4,
      run: 0,
      best: 0,
      wins: 0,
      starts: 0,
      titles: 0,
      color: C.int(seedObj, 4, tag, 'color', id),
      mist,
      stripe,
      comb: C.int(seedObj, 3, tag, 'comb', id),
      tail: C.int(seedObj, 3, tag, 'tail', id),
      loan: false,
      bought: 0,
      status: 'active',
      transfers: []
    };
  }

  function buildTrial(dateStr, version = CODE_VERSION) {
    if (!isValidDate(dateStr)) throw new Error('Invalid UTC date.');
    const seed = `daily:DC1:${dateStr}`; // Same birds and fixtures in every version.
    const s0 = { seed, season: 1, day: 1 };
    const usedNames = new Set();

    // Pick 3 distinct courses; place County Medley (6) as the finale if drawn.
    const courses = shuffleDet(s0, [0, 1, 2, 3, 4, 5, 6], 'cupCourses').slice(0, 3);
    const medleyAt = courses.indexOf(6);
    if (medleyAt >= 0 && medleyAt < 2) {
      courses[medleyAt] = courses[2];
      courses[2] = 6;
    }

    // Build 3 distinct rental birds covering Dash, Forage, and Flair specializations.
    const skillOrder = shuffleDet(s0, [0, 1, 2], 'cupRentalSkillOrder');
    const quirkPool = shuffleDet(s0, [0, 1, 2, 3, 4, 5], 'cupRentalQuirks');
    const rentals = [];
    const usedShapes = new Set();
    for (let i = 0; i < 3; i++) {
      const pool = SKILL_SHAPES[skillOrder[i]];
      let shape = pool[C.int(s0, pool.length, 'cupRentalShape', i)];
      if (usedShapes.has(shape.join(','))) {
        const alt = pool.find(sh => !usedShapes.has(sh.join(',')));
        if (alt) shape = alt;
      }
      usedShapes.add(shape.join(','));
      const sex = C.int(s0, 2, 'cupRentalSex', i) === 0 ? 'H' : 'R';
      rentals.push(makeCupBird(s0, {
        id: i + 1,
        owner: 0,
        tag: 'rental',
        base: shape,
        drill: [0, 0, 0],
        quirk: quirkPool[i],
        sex
      }, usedNames));
    }

    // Pick 3 distinct simulated rivals and build escalating entrants (0, 1, 2 career drills).
    const allRivals = Array.from({ length: 63 }, (_, i) => i + 1);
    const rivalIds = shuffleDet(s0, allRivals, 'cupRivals').slice(0, 3);
    const fixtures = [];
    for (let r = 0; r < 3; r++) {
      const ownerId = rivalIds[r];
      const profile = typeof C.identity === 'function'
        ? C.identity(ownerId)
        : { name: 'Rival ' + ownerId, farm: 'County Yard ' + ownerId, style: r % 6, risk: 50, favorite: r % 3 };
      const owner = { ...profile, id: ownerId, roster: [101 + r], rivalry: {} };
      const base = BASIC_SHAPES[C.int(s0, BASIC_SHAPES.length, 'cupOppShape', r)];
      const drill = [0, 0, 0];
      for (let d = 0; d < r; d++) {
        const sk = C.int(s0, 3, 'cupOppDrill', r, d);
        if (drill[sk] < 2) drill[sk]++;
        else drill[(sk + 1) % 3]++;
      }
      const oppBird = makeCupBird(s0, {
        id: 101 + r,
        owner: ownerId,
        tag: 'rival',
        base,
        drill,
        quirk: C.int(s0, 6, 'cupOppQuirk', r),
        sex: C.int(s0, 2, 'cupOppSex', r) === 0 ? 'H' : 'R'
      }, usedNames);
      fixtures.push({
        round: r,
        course: courses[r],
        ownerId,
        owner,
        bird: oppBird
      });
    }

    return { date: dateStr, ruleset: version === 'CTL1' ? 'DC1' : RULESET, codeVersion: version, rules: RULES_OF[version], seed, rentals, fixtures };
  }

  function resolveFixture(trial, flock, roundIdx, birdIdx, tactic) {
    if (!Number.isInteger(roundIdx) || roundIdx < 0 || roundIdx > 2) {
      throw new Error('Invalid Daily Cup fixture index.');
    }
    if (!Number.isInteger(birdIdx) || birdIdx < 0 || birdIdx > 2) {
      throw new Error('Choose one of the three rental birds.');
    }
    const bird = flock[birdIdx];
    const legal = C.tactics(bird);
    if (!legal.includes(tactic)) {
      throw new Error(`Illegal tactic on Fixture ${roundIdx + 1}: ${bird.name} has ${bird.pep} Pep and must Coast.`);
    }

    const fx = trial.fixtures[roundIdx];
    const opp = cloneBird(fx.bird);
    const rSeed = { seed: trial.seed, season: 1, day: roundIdx + 1 };
    const course = C.courses[fx.course];

    const wb = typeof C.aiWhistle === 'function'
      ? C.aiWhistle(rSeed, fx.owner, opp, bird, fx.course, null, trial.rules)
      : -1;

    const p = C.chances(bird, opp, fx.course, tactic, wb, 0, 0, trial.rules);
    const rolls = [0, 1, 2].map(k => 1 + C.int(rSeed, 100, 'cupHeat', roundIdx, k));
    const heats = p.map((pc, k) => (rolls[k] <= pc ? 0 : 1));
    const score = heats.filter(w => w === 0).length;
    const won = score >= 2;

    const pepBefore = [bird.pep, opp.pep];
    const runBefore = [bird.run, opp.run];
    const ratings = [bird, opp].map(b => course.heats.map(k => C.skill(b, k, course.ground)));

    const birdCost = tactic < 0 ? 2 : (heats[tactic] === 0 ? 3 : 4);
    const oppCost = wb < 0 ? 2 : (heats[wb] === 1 ? 3 : 4);
    bird.pep = Math.max(0, bird.pep - birdCost);
    opp.pep = Math.max(0, opp.pep - oppCost);

    const rested = [];
    for (let j = 0; j < flock.length; j++) {
      if (j === birdIdx) continue;
      const before = flock[j].pep;
      flock[j].pep = Math.min(4, before + 2);
      rested.push({ idx: j, name: flock[j].name, before, after: flock[j].pep });
    }

    bird.starts++;
    if (won) {
      bird.wins++;
      bird.run++;
      bird.best = Math.max(bird.best, bird.run);
    } else {
      bird.run = 0;
    }

    return {
      round: roundIdx,
      rules: trial.rules,
      course: fx.course,
      birdIdx,
      birdSnap: cloneBird({ ...bird, pep: pepBefore[0], run: runBefore[0] }),
      oppSnap: cloneBird({ ...opp, pep: pepBefore[1], run: runBefore[1] }),
      owner: fx.owner,
      wa: tactic,
      wb,
      p,
      rolls,
      heats,
      score,
      won,
      pepBefore,
      pepAfter: [bird.pep, opp.pep],
      runBefore,
      runAfter: bird.run,
      ratings,
      rested
    };
  }

  function compareScore(a, b) {
    if (!a && !b) return 0;
    if (!a) return -1;
    if (!b) return 1;
    return (a.wins - b.wins) || (a.heats - b.heats) || (a.pep - b.pep);
  }

  function formatMoveToken(move) {
    return String(move.birdIdx + 1) + (move.tactic < 0 ? 'C' : 'W' + (move.tactic + 1));
  }

  function formatMoveHuman(move) {
    return 'B' + (move.birdIdx + 1) + '·' + (move.tactic < 0 ? 'C' : 'W' + (move.tactic + 1));
  }

  function encodeCode(dateStr, moves, version = CODE_VERSION) {
    if (!isValidDate(dateStr)) throw new Error('Invalid date for Daily Cup code.');
    if (!Array.isArray(moves) || moves.length !== 3) throw new Error('Daily Cup code requires 3 fixtures.');
    const tokens = moves.map(m => {
      if (!m || !Number.isInteger(m.birdIdx) || m.birdIdx < 0 || m.birdIdx > 2) {
        throw new Error('Invalid bird index in move.');
      }
      if (!Number.isInteger(m.tactic) || m.tactic < -1 || m.tactic > 2) {
        throw new Error('Invalid tactic in move.');
      }
      return formatMoveToken(m);
    });
    return `${version}|${dateStr}|${tokens.join('-')}`;
  }

  function formatCard(run) {
    const code = run.code || encodeCode(run.date, run.moves);
    const { wins, heats, pep } = run.score;
    const seq = run.moves.map((m, i) => `R${i + 1} ${formatMoveHuman(m)}`).join(' | ');
    return [
      'Chicken League · Daily Cup',
      `${run.date} · ${run.ruleset || RULESET} · ${wins}–${3 - wins} (${heats}/9 heats · ${pep}/12 Pep)`,
      seq,
      `Code: ${code}`
    ].join('\n');
  }

  const niceDate = d => {
    const [y, m, day] = String(d).split('-').map(Number);
    return m ? new Date(Date.UTC(y, m - 1, day)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }) : String(d);
  };

  function simulateRun(dateStr, moves, version = CODE_VERSION) {
    const trial = buildTrial(dateStr, version);
    if (!Array.isArray(moves) || moves.length !== 3) {
      throw new Error('A Daily Cup run requires exactly 3 fixture decisions.');
    }
    const flock = trial.rentals.map(cloneBird);
    const matches = [];
    for (let r = 0; r < 3; r++) {
      const mv = moves[r];
      if (!mv || typeof mv !== 'object') throw new Error(`Missing decision for Fixture ${r + 1}.`);
      matches.push(resolveFixture(trial, flock, r, mv.birdIdx, mv.tactic));
    }
    const score = {
      wins: matches.filter(m => m.won).length,
      heats: matches.reduce((sum, m) => sum + m.score, 0),
      pep: flock.reduce((sum, b) => sum + b.pep, 0)
    };
    const normMoves = moves.map(m => ({ birdIdx: m.birdIdx, tactic: m.tactic }));
    const code = encodeCode(dateStr, normMoves, version);
    const out = {
      date: dateStr,
      ruleset: trial.ruleset,
      codeVersion: version,
      trial,
      moves: normMoves,
      matches,
      finalFlock: flock,
      score,
      code
    };
    out.card = formatCard(out);
    return out;
  }

  function parseCode(raw) {
    if (typeof raw !== 'string') {
      return { ok: false, error: 'Paste a Daily Cup card or code to verify.' };
    }
    if (raw.length > MAX_CODE_LEN) {
      return { ok: false, error: `Input exceeds the ${MAX_CODE_LEN}-character limit (${raw.length} characters).` };
    }
    if (/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(raw)) {
      return { ok: false, error: 'Input contains unsupported control characters.' };
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      return { ok: false, error: 'Paste a Daily Cup card or code first.' };
    }

    const lines = trimmed.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const codeLines = [];
    for (let i = 0; i < lines.length; i++) {
      const m = /^code\s*:\s*(.+)$/i.exec(lines[i]);
      if (m) codeLines.push(m[1].trim());
    }
    if (codeLines.length > 1) {
      return { ok: false, error: 'Multiple Code lines found. Paste a single Daily Cup result.' };
    }

    let token = codeLines.length === 1 ? codeLines[0] : '';
    if (!token) {
      const piped = lines.filter(l => l.includes('|') && !/^R1\s/.test(l));
      if (piped.length === 1) token = piped[0];
      else if (lines.length === 1) token = lines[0];
      else return { ok: false, error: `No Daily Cup code found. Expected a line like ${CODE_VERSION}|YYYY-MM-DD|1C-2W1-3C.` };
    }

    if (/\s/.test(token)) {
      return { ok: false, error: 'Invalid code format: unexpected whitespace inside the code token.' };
    }

    const parts = token.split('|');
    if (parts.length !== 3) {
      return { ok: false, error: `Unrecognized Daily Cup code format. Expected ${CODE_VERSION}|YYYY-MM-DD|1C-2W1-3C.` };
    }

    const [ver, dateStr, seqStr] = parts;
    if (!Object.hasOwn(RULES_OF, ver)) {
      if (/^(?:CTL|DC)[A-Za-z0-9._-]{1,12}$/i.test(ver)) {
        return { ok: false, error: `Incompatible Daily Cup version "${ver}". This client supports ${CODE_VERSION} (${RULESET}).` };
      }
      return { ok: false, error: `Unrecognized Daily Cup code header. Expected ${CODE_VERSION}|YYYY-MM-DD|...` };
    }

    if (!isValidDate(dateStr)) {
      return { ok: false, error: 'Invalid UTC date in code. Expected a real YYYY-MM-DD date (2020–2099).' };
    }

    const rawMoves = seqStr.split('-');
    if (rawMoves.length !== 3) {
      return { ok: false, error: 'Code must include exactly three fixture actions (e.g. 1C-2W1-3W2).' };
    }

    const moves = [];
    for (let i = 0; i < 3; i++) {
      const tok = rawMoves[i];
      const m = /^([123])(C|W([123]))$/.exec(tok);
      if (!m) {
        return {
          ok: false,
          error: `Unknown action token on Fixture ${i + 1}. Allowed tokens are bird 1–3 with C (Coast) or W1–W3 (Whistle).`
        };
      }
      moves.push({
        birdIdx: Number(m[1]) - 1,
        tactic: m[2] === 'C' ? -1 : Number(m[3]) - 1
      });
    }

    return { ok: true, codeVersion: ver, ruleset: ver === 'CTL1' ? 'DC1' : RULESET, date: dateStr, moves, code: token };
  }

  function replayCode(raw) {
    const parsed = parseCode(raw);
    if (!parsed.ok) return parsed;
    try {
      const sim = simulateRun(parsed.date, parsed.moves, parsed.codeVersion);
      return { ok: true, shared: true, ...sim };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : 'Could not replay code.' };
    }
  }

  // ---------------------------------------------------------------------------
  // Local Personal Best Storage (graceful fallback when localStorage is blocked)
  // ---------------------------------------------------------------------------

  let storageFailed = false;
  const memDays = Object.create(null);

  function sanitizeRecord(rec) {
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return null;
    const { wins, heats, pep, attempts, code } = rec;
    if (!Number.isSafeInteger(wins) || wins < 0 || wins > 3) return null;
    if (!Number.isSafeInteger(heats) || heats < 0 || heats > 9) return null;
    if (!Number.isSafeInteger(pep) || pep < 0 || pep > 12) return null;
    const att = Number.isSafeInteger(attempts) && attempts >= 1 ? attempts : 1;
    const safeCode = typeof code === 'string' && code.length <= MAX_CODE_LEN ? code : '';
    return { wins, heats, pep, attempts: att, code: safeCode };
  }

  function readStore() {
    const out = Object.create(null);
    for (const k in memDays) out[k] = { ...memDays[k] };
    if (storageFailed) return out;
    let raw = null;
    try {
      raw = globalThis.localStorage && globalThis.localStorage.getItem(STORAGE_KEY);
    } catch {
      storageFailed = true;
      return out;
    }
    if (!raw) return out;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.days && typeof parsed.days === 'object') {
        const keys = Object.keys(parsed.days);
        for (let i = 0; i < keys.length; i++) {
          const d = keys[i];
          if (!isValidDate(d)) continue;
          const clean = sanitizeRecord(parsed.days[d]);
          if (clean) out[d] = clean;
        }
      }
    } catch {
      // Ignore corrupted JSON without disabling localStorage writes.
    }
    return out;
  }

  function writeStore(days) {
    const sorted = Object.keys(days).filter(isValidDate).sort().slice(-MAX_SAVED_DAYS);
    const trimmed = Object.create(null);
    for (const k in memDays) delete memDays[k];
    for (let i = 0; i < sorted.length; i++) {
      const d = sorted[i];
      trimmed[d] = days[d];
      memDays[d] = { ...days[d] };
    }
    if (storageFailed) return false;
    try {
      if (!globalThis.localStorage) {
        storageFailed = true;
        return false;
      }
      globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, days: trimmed }));
      return true;
    } catch {
      storageFailed = true;
      return false;
    }
  }

  function getBest(dateStr) {
    if (!isValidDate(dateStr)) return null;
    const days = readStore();
    return days[dateStr] || null;
  }

  function recordBest(dateStr, score, code) {
    const days = readStore();
    const prev = days[dateStr] || null;
    const attempts = prev ? prev.attempts + 1 : 1;
    const improved = !prev || compareScore(score, prev) > 0;
    const next = improved
      ? { wins: score.wins, heats: score.heats, pep: score.pep, attempts, code }
      : { ...prev, attempts };
    days[dateStr] = next;
    writeStore(days);
    return { best: next, isNewBest: improved, prev };
  }

  // ---------------------------------------------------------------------------
  // Modal Session State & Playback Loop (zero stale DOM listeners)
  // ---------------------------------------------------------------------------

  let session = null;
  let viewMode = 'play'; // 'play' | 'replay'
  let replayInput = '';
  let replayResult = null;
  let replayError = '';
  let watching = null; // { match, source: 'play'|'replay', returnTo: 'result'|'summary'|'replay', roundIdx }
  let anim = null;
  let frameId = 0;
  let cupSpeed = 1;

  function prefsCalm() {
    if (U.prefs && typeof U.prefs.calm === 'boolean') return U.prefs.calm;
    try {
      return !!(globalThis.matchMedia && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {
      return false;
    }
  }

  function prefsInstant() {
    return !!(U.prefs && U.prefs.instant);
  }

  function stopAnim() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    const playing = !!anim;
    anim = null;
    if (playing) U.syncScene?.();
  }

  function startSession(dateStr) {
    stopAnim();
    watching = null;
    const trial = buildTrial(dateStr);
    const flock = trial.rentals.map(cloneBird);
    session = {
      date: dateStr,
      trial,
      flock,
      round: 0,
      pickedBird: 0,
      tactic: -1,
      moves: [],
      results: [],
      stage: 'pick', // 'pick' | 'result' | 'summary'
      summary: null,
      isNewBest: false
    };
  }

  function ensureSession(rotateCompleted = false) {
    const today = utcDate();
    if (!session) {
      startSession(today);
    } else if (rotateCompleted && session.stage === 'summary' && session.date !== today) {
      // Previous day's completed run rotates cleanly to today's new Daily Cup on reopen.
      startSession(today);
    }
  }

  function scoreLabel(sc) {
    return `${sc.wins}–${3 - sc.wins} · ${sc.heats}/9H · ${sc.pep}/12 Pep`;
  }

  function tacticName(w) {
    return w < 0 ? 'Coast' : `Whistle heat ${w + 1}`;
  }

  function groundBadge(ground) {
    const ic = ground === 'Dry' ? 'sun' : ground === 'Mud' ? 'cloud-rain' : 'star';
    return `<span class="cup-ground cup-ground-${ground.toLowerCase()}">${icon(ic, 14)}${esc(ground)}</span>`;
  }

  function renderHeatsRow(courseIdx) {
    const c = C.courses[courseIdx];
    return '<div class="cup-heats">' + c.heats.map((k, i) =>
      `<span>${skillIcon(k, 16)}<b>${esc(C.skills[k])}</b></span>${i < 2 ? icon('chevron-right', 13) : ''}`
    ).join('') + '</div>';
  }

  function renderProgressStrip() {
    const { trial, results, round, stage } = session;
    return '<div class="cup-strip" role="list" aria-label="Three cup fixtures">' + trial.fixtures.map((fx, i) => {
      const done = results[i];
      const active = stage !== 'summary' && i === round && !watching;
      const c = C.courses[fx.course];
      const cls = done ? (done.won ? 'won' : 'lost') : (active ? 'active' : 'upcoming');
      const status = done
        ? `<strong class="${done.won ? 'positive' : 'rust'}">${done.won ? 'W' : 'L'} ${done.score}–${3 - done.score}</strong>`
        : active ? '<span class="cup-live-pill">Up now</span>' : `<small>${esc(c.ground)}</small>`;
      return `<div class="cup-step ${cls}" role="listitem">
        <div class="cup-step-top"><span>Fixture ${i + 1}</span>${status}</div>
        <div class="cup-step-name">${esc(c.name)}</div>
      </div>`;
    }).join('') + '</div>';
  }

  function renderBanner() {
    const today = utcDate();
    // A code from another day brings its own date, courses and best score.
    const checked = viewMode === 'replay' && replayResult;
    const activeDate = checked ? replayResult.date : session.date;
    const best = getBest(activeDate);
    const rolledOver = viewMode === 'play' && session.date !== today;
    const theme = C.modes?.cupTheme?.(((checked ? replayResult.trial : session.trial)?.fixtures || []).map(fx => fx.course));
    return `<div class="cup-banner">
      <div class="cup-banner-main">
        <div class="cup-eyebrow">${icon('calendar-days', 15)} <span>${esc(niceDate(activeDate))}</span><span>New cup at midnight UTC</span></div>
        <h3>${theme ? esc(theme.label) : 'Three-fixture trial'}</h3>
        <small>${theme ? esc(theme.tip) + ' ' : ''}Three fixtures, kept apart from your career.</small>
      </div>
      <div class="cup-best-pill" title="Local personal best for ${esc(activeDate)}">
        ${icon('trophy', 15)}<span>${best ? 'Best ' + scoreLabel(best) : 'No best yet'}</span>
      </div>
    </div>
    ${rolledOver ? `<div class="cup-notice-bar"><span>Date frozen at ${esc(session.date)}. Today’s UTC cup (${esc(today)}) is open.</span>${btn('cup:today', 'Switch to ' + esc(today), 'outline')}</div>` : ''}
    ${storageFailed ? '<div class="cup-soft-warn">Session-only personal bests · Browser local storage is unavailable here.</div>' : ''}`;
  }

  function renderTabs() {
    const canRestart = session.results.length > 0 || session.stage !== 'pick';
    return `<div class="row cup-navrow">
      <div class="subnav cup-tabs" role="tablist" aria-label="Daily Cup sections">
        ${btn('cup:mode:play', icon('flag', 16) + 'Play Trial', viewMode === 'play' ? 'current' : '', false, '', `role="tab" aria-selected="${viewMode === 'play'}"`)}
        ${btn('cup:mode:replay', icon('shield-check', 16) + 'Replay Code', viewMode === 'replay' ? 'current' : '', false, '', `role="tab" aria-selected="${viewMode === 'replay'}"`)}
      </div>
      ${viewMode === 'play' && canRestart ? btn('cup:restart', icon('rotate-ccw', 15) + 'Restart', 'outline cup-restart-btn') : ''}
    </div>`;
  }

  function renderPickView() {
    const { trial, flock, round, pickedBird } = session;
    const fx = trial.fixtures[round];
    const course = C.courses[fx.course];
    const bird = flock[pickedBird];
    const legalTactics = C.tactics(bird);
    if (!legalTactics.includes(session.tactic)) session.tactic = -1;
    const tactic = session.tactic;
    const [low, high] = C.forecast(bird, fx.bird, fx.course, tactic);

    const rentalCards = flock.map((b, idx) => {
      const selected = idx === pickedBird;
      const qSkill = Math.floor(b.quirk / 2);
      const qMod = quirkDelta(b.quirk, course.ground);
      const modHtml = qMod
        ? `<span class="cup-qmod ${qMod > 0 ? 'positive' : 'rust'}">${skillIcon(qSkill, 13)}${qMod > 0 ? '+1' : '−1'}</span>`
        : '';
      return `<button type="button" data-do="cup:pick:${idx}" class="cup-bird-card ${selected ? 'selected' : ''}" aria-pressed="${selected}">
        <div class="cup-bird-head">
          <div>
            <strong>#${idx + 1} ${esc(b.name)}</strong>
            <small>${b.sex === 'H' ? 'Hen' : 'Rooster'} · ${esc(QUIRK_NAMES[b.quirk])}${modHtml}</small>
          </div>
          ${selected ? '<span class="cup-check">' + icon('check', 14) + '</span>' : ''}
        </div>
        <div class="cup-bird-art">
          ${birdPic(b)}
          ${b.run ? `<span class="cup-streak">${icon('flame', 13)}${b.run}W (+${Math.min(3, b.run)}%)</span>` : ''}
        </div>
        <div class="cup-pep-row ${b.pep < 2 ? 'rust' : ''}">
          <span>${b.pep < 2 ? 'Tired −1' : 'Pep'}</span>${pipBar(b.pep)}<b>${b.pep}/4</b>
        </div>
        <div class="cup-stats">
          ${C.skills.map((sk, k) => `<span>${skillIcon(k, 14)}<b>${C.total(b, k)}</b></span>`).join('')}
        </div>
      </button>`;
    }).join('');

    const oppQSkill = Math.floor(fx.bird.quirk / 2);
    const oppQMod = quirkDelta(fx.bird.quirk, course.ground);
    const oppModHtml = oppQMod
      ? ` <span class="cup-qmod ${oppQMod > 0 ? 'positive' : 'rust'}">${skillIcon(oppQSkill, 13)}${oppQMod > 0 ? '+1' : '−1'}</span>`
      : '';

    const tacticBtn = (k, i) => {
      const disabled = i >= 0 && bird.pep < 3;
      const chosen = tactic === i;
      return btn(
        'cup:tactic:' + i,
        `${i < 0 ? icon('feather', 19) : skillIcon(k, 19)}<b>${i < 0 ? 'Coast' : 'Heat ' + (i + 1)}</b><span>${i < 0 ? '−2 Pep' : esc(C.skills[k]) + ' +' + C.callRules[C.RULES].whistle}</span>`,
        'tactic cup-tactic ' + (chosen ? 'chosen' : ''),
        disabled,
        '',
        `aria-pressed="${chosen}"`
      );
    };

    const upcoming = trial.fixtures.slice(round + 1);
    const upcomingHtml = upcoming.length
      ? `<details class="cup-upcoming"><summary>Scout remaining ${upcoming.length === 1 ? 'fixture' : 'fixtures'}</summary>
        ${upcoming.map(u => {
          const uc = C.courses[u.course];
          return `<div class="row item cup-scout-row">
            <div>
              <b>Fixture ${u.round + 1} · ${esc(uc.name)}</b>
              <small>${esc(uc.ground)} · ${uc.heats.map(k => C.skills[k]).join(' › ')}</small>
            </div>
            <div class="cup-scout-opp">
              <b>${esc(u.bird.name)}</b>
              <small>${esc(u.owner.farm)} · ${C.skills.map((_, k) => C.total(u.bird, k)).join('/')} · ${esc(QUIRK_NAMES[u.bird.quirk])}</small>
            </div>
          </div>`;
        }).join('')}
      </details>`
      : '';

    const restNames = flock.filter((_, idx) => idx !== pickedBird).map(b => `${b.name} (${Math.min(4, b.pep + 2)}/4)`).join(', ');

    return `${renderProgressStrip()}
      <section class="cup-fixture-box">
        <div class="row cup-fx-head">
          <div>
            <div class="label rust">Fixture ${round + 1} of 3${round === 2 ? ' · Cup Final' : ''}</div>
            <h3>${esc(course.name)}</h3>
          </div>
          ${groundBadge(course.ground)}
        </div>
        ${renderHeatsRow(fx.course)}
        <div class="cup-rival-card">
          <div class="cup-rival-art">${birdPic(fx.bird, true)}</div>
          <div class="cup-rival-info">
            <div class="row compact">${crestSvg(fx.ownerId)}<div><b>${esc(fx.bird.name)}</b><small>${esc(fx.owner.farm)} · ${esc(C.styles[fx.owner.style] || 'Rival')}</small></div></div>
            <small>${fx.bird.sex === 'H' ? 'Hen' : 'Rooster'} · ${esc(QUIRK_NAMES[fx.bird.quirk])}${oppModHtml} · Pep ${fx.bird.pep}/4</small>
            <div class="cup-stats cup-stats-inline">
              ${C.skills.map((sk, k) => `<span>${skillIcon(k, 14)}<b>${C.total(fx.bird, k)}</b><small>${sk}</small></span>`).join('')}
            </div>
          </div>
        </div>
      </section>

      <div class="cup-sec-head">
        <h3>1 · Choose your rental bird</h3>
        <small>Resting birds recover +2 Pep</small>
      </div>
      <div class="cup-roster" role="group" aria-label="Rental flock">${rentalCards}</div>

      <div class="cup-compare">
        <div class="row cup-cmp-head">
          <span>#${pickedBird + 1} ${esc(bird.name)}</span>
          <span>Effective skills</span>
          <span>${esc(fx.bird.name)}</span>
        </div>
        ${course.heats.map((k, i) => {
          const myVal = C.skill(bird, k, course.ground);
          const oppVal = C.skill(fx.bird, k, course.ground);
          return `<div class="row cup-cmp-row">
            <b>${myVal}${tactic === i ? '<strong class="positive"> +' + C.callRules[C.RULES].whistle + '</strong>' : ''}</b>
            <span>${skillIcon(k, 15)} ${esc(course.beats[i])} <small>· ${esc(C.skills[k])}</small></span>
            <b>${oppVal}</b>
          </div>`;
        }).join('')}
      </div>

      <div class="row cup-sec-head">
        <h3>2 · Call your tactic</h3>
        <span class="soft cup-forecast">Win chance <b>${nicePct(low)}${low === high ? '' : ' – ' + nicePct(high)}</b></span>
      </div>
      <p class="cup-hint">${bird.pep < 3 ? esc(bird.name) + ' needs at least 3 Pep to whistle. Coast now (−2 Pep).' : 'Whistle boosts one heat by +' + C.callRules[C.RULES].whistle + ' (3 Pep, or 4 if that heat is lost).'} Resting: ${esc(restNames)}.</p>
      <div class="tactics cup-tactics" role="group" aria-label="Match tactic">${tacticBtn(-1, -1)}${course.heats.map(tacticBtn).join('')}</div>

      <div class="row foot cup-foot">
        ${btn('close', 'Close', 'outline')}
        ${btn('cup:run', icon('flag', 18) + (round === 2 ? 'Run Cup Final' : 'Run Fixture ' + (round + 1)), 'gold primary')}
      </div>
      ${upcomingHtml}`;
  }

  function renderAnimatedArena(m) {
    const a = m.birdSnap, b = m.oppSnap;
    return `<div class="cup-live-wrap">
      <div class="livebar cup-livebar">
        <div class="row compact"><i class="laneNo">1</i>${crestSvg(0)} <b>${esc(a.name)}</b></div>
        <div id="cup-score" class="cup-score">0 – 0</div>
        <div class="row compact right"><b>${esc(b.name)}</b> ${crestSvg(m.owner.id)}<i class="laneNo">2</i></div>
      </div>
      <div class="arena cup-arena">
        ${C.racing.markup(true)}
        <span class="heatlabel" id="cup-heatlabel">Fixture ${m.round + 1} · Ready!</span>
        <div id="cup-prize" class="cup-prize"></div>
      </div>
      <div class="row cup-controls">
        <div>
          <h3 id="cup-comment" role="status" aria-live="polite">To the line…</h3>
          <small>${esc(C.courses[m.course].name)} · Results are already locked.</small>
        </div>
        <div class="row compact">
          ${btn('cup:speed', cupSpeed + '×', 'outline', false, 'Toggle playback speed')}
          ${btn('cup:skip', 'Skip ' + icon('skip-forward', 16), 'outline')}
        </div>
      </div>
    </div>`;
  }

  function renderIllustratedStills(m) {
    const c = C.courses[m.course];
    const a = m.birdSnap, b = m.oppSnap;
    return '<div class="cup-stills" aria-label="Three illustrated heats">' + c.heats.map((k, i) => {
      const playerWon = m.heats[i] === 0;
      const close = Math.abs(m.p[i] - m.rolls[i]) <= 2;
      const whistled = m.wa === i || m.wb === i;
      return `<div class="cup-still ${playerWon ? 'won' : 'lost'}">
        <div class="cup-still-top">
          <span>${skillIcon(k, 15)} Heat ${i + 1} · ${esc(C.skills[k])}</span>
          <strong class="${playerWon ? 'positive' : 'rust'}">${playerWon ? 'WIN' : 'LOSS'}</strong>
        </div>
        <div class="still-stage" aria-hidden="true">
          ${C.racing.still(m,[a,b],0,8,i,playerWon?0:1)}
          ${whistled?'<span class="still-stamp">'+icon('megaphone',16)+'</span>':''}
        </div>
        <div class="cup-still-beat">${esc(c.beats[i])}${close ? ' · Photo finish!' : ''}</div>
        <small>${m.p[i]}% odds · Roll ${m.rolls[i]} · ${esc(playerWon ? a.name : b.name)}</small>
      </div>`;
    }).join('') + '</div>';
  }

  function renderScorecardDetails(m) {
    const c = C.courses[m.course];
    const a = m.birdSnap, b = m.oppSnap;
    const sign = n => (n >= 0 ? '+' + n : String(n));
    return `<details open class="cup-details">
      <summary>Scorecard · ${esc(a.name)} had ${nicePct(C.majority(m.p))} match odds</summary>
      <div class="scroller"><table class="cup-table">
        <thead><tr><th>Heat</th><th>${esc(a.name)} odds</th><th>Roll</th><th>Winner</th></tr></thead>
        <tbody>${c.heats.map((k, i) => `<tr>
          <td>${skillIcon(k, 14)} ${esc(c.beats[i])}</td>
          <td>${m.p[i]}%</td>
          <td>${m.rolls[i]}</td>
          <td class="${m.heats[i] === 0 ? 'positive' : 'rust'}">${esc(m.heats[i] === 0 ? a.name : b.name)}</td>
        </tr>`).join('')}</tbody>
      </table></div>
      <p class="cup-hint">Rolls at or below the listed odds go to ${esc(a.name)}. Pep after: ${esc(a.name)} ${m.pepAfter[0]}/4, ${esc(b.name)} ${m.pepAfter[1]}/4.</p>
    </details>
    <details class="cup-details">
      <summary>How the odds were set</summary>
      ${c.heats.map((k, i) => {
        const sDiff = m.ratings[0][i] - m.ratings[1][i];
        const wDiff = Number(m.wa === i) - Number(m.wb === i);
        const rDiff = Math.min(3, m.runBefore[0]) - Math.min(3, m.runBefore[1]);
        return `<div class="row item">
          <div>${skillIcon(k, 14)} ${esc(c.beats[i])}<small>50% · Skill ${sign(sDiff * 5)} · Whistle ${sign(wDiff * 5 * C.rulesOf(m).whistle)} · Streak ${sign(rDiff)}</small></div>
          <b>${m.p[i]}%</b>
        </div>`;
      }).join('')}
    </details>`;
  }

  function renderFixtureResultView(m, opts = {}) {
    const { isShared = false, isReview = false } = opts;
    const c = C.courses[m.course];
    const a = m.birdSnap, b = m.oppSnap;
    const winnerName = m.won ? a.name : b.name;
    const nextLabel = m.round === 2 ? 'View Final Score' : `Next: Fixture ${m.round + 2}`;

    const restSummary = m.rested && m.rested.length
      ? '<div class="cup-rest-line"><b>Rested (+2 Pep):</b> ' + m.rested.map(r => `${esc(r.name)} ${r.before}→${r.after}`).join(' · ') + '</div>'
      : '';

    return `${!isShared ? renderProgressStrip() : ''}
      <section class="cup-result-card">
        <div class="center">
          <div class="label rust">${isShared ? 'Shared Replay · ' : ''}Fixture ${m.round + 1} · ${esc(c.name)} (${esc(c.ground)})</div>
          <h2 class="${m.won ? 'positive' : 'rust'}">${esc(winnerName)} ${m.won ? 'wins' : 'takes it'} ${Math.max(m.score, 3 - m.score)}–${Math.min(m.score, 3 - m.score)}</h2>
        </div>
        <div class="resultbirds cup-resultbirds">
          <div>
            ${birdPic(a)}
            <b>#${m.birdIdx + 1} ${esc(a.name)}</b>
            <small>${esc(tacticName(m.wa))} · Pep ${m.pepBefore[0]}→${m.pepAfter[0]}</small>
          </div>
          <div class="bigscore cup-bigscore">${m.score} : ${3 - m.score}</div>
          <div>
            ${birdPic(b, true)}
            <b>${esc(b.name)}</b>
            <small>${esc(m.owner.farm)} · ${esc(tacticName(m.wb))}</small>
          </div>
        </div>
        ${renderIllustratedStills(m)}
        ${restSummary}
        <div class="row foot cup-foot">
          <div class="row compact">
            ${prefsCalm() || prefsInstant() ? '' : btn((isShared ? 'cup:watchshared:' : 'cup:watch:') + m.round, icon('repeat-2', 16) + 'Animate', 'outline')}
            ${btn('close', 'Close', 'outline')}
          </div>
          ${isReview
            ? btn(isShared ? 'cup:backreplay' : 'cup:backsummary', 'Back to summary', 'gold')
            : btn('cup:next', nextLabel + icon('arrow-right', 17), 'gold primary')}
        </div>
        ${renderScorecardDetails(m)}
      </section>`;
  }

  function renderSummaryView() {
    const run = session.summary;
    const { wins, heats, pep } = run.score;
    const best = getBest(run.date);
    const verdict = wins === 3 ? 'Clean Sweep!' : wins === 2 ? 'Strong Cup Run!' : wins === 1 ? 'Hard-Fought Trial' : 'Tough Day on the Track';

    return `${renderProgressStrip()}
      <section class="cup-summary">
        <div class="center cup-summary-head">
          <div class="label rust">Daily Cup Complete · UTC ${esc(run.date)}</div>
          <h2>${icon(wins >= 2 ? 'trophy' : 'medal', 26)} ${verdict}</h2>
          ${session.isNewBest ? `<div class="cup-new-best">${icon('party-popper', 16)} New personal best for ${esc(run.date)}!</div>` : ''}
        </div>
        <div class="cup-score-grid">
          <div class="cup-metric"><span>Fixture Wins</span><b>${wins} / 3</b></div>
          <div class="cup-metric"><span>Heat Wins</span><b>${heats} / 9</b></div>
          <div class="cup-metric"><span>Remaining Pep</span><b>${pep} / 12</b></div>
        </div>
        ${best ? `<div class="cup-best-row"><span>Personal best (${esc(run.date)}) · ${best.attempts} ${best.attempts === 1 ? 'attempt' : 'attempts'}</span><b>${scoreLabel(best)}</b></div>` : ''}

        <div class="cup-recap-list">
          ${run.matches.map(m => {
            const c = C.courses[m.course];
            return `<div class="row item cup-recap-row">
              <div>
                <b>F${m.round + 1} · ${esc(c.name)}</b>
                <small>#${m.birdIdx + 1} ${esc(m.birdSnap.name)} (${esc(tacticName(m.wa))}) vs ${esc(m.oppSnap.name)} (${esc(tacticName(m.wb))})</small>
              </div>
              <div class="row compact">
                <strong class="tag ${m.won ? 'positive' : 'rust'}">${m.won ? 'W' : 'L'} ${m.score}–${3 - m.score}</strong>
                ${btn('cup:watch:' + m.round, icon('circle-play', 16) + 'Watch', 'outline cup-mini-btn')}
              </div>
            </div>`;
          }).join('')}
        </div>

        <div class="cup-share-box">
          <div class="row">
            <label for="cup-share-text"><b>Shareable result card</b></label>
            <small>${run.card.length} / ${MAX_CODE_LEN} chars</small>
          </div>
          <textarea id="cup-share-text" class="cup-code-area" readonly rows="4" aria-label="Daily Cup shareable result card">${esc(run.card)}</textarea>
          <p class="cup-hint">Paste this card into <b>Replay Code</b> on any compatible device to verify and watch the exact run locally. No server or global leaderboard.</p>
          <div class="row foot cup-foot">
            <div class="row compact">
              ${btn('cup:copy', icon('scroll-text', 16) + 'Copy result', 'gold')}
              ${btn('cup:restart', icon('rotate-ccw', 16) + 'Try again', 'outline')}
            </div>
            ${btn('close', 'Close', 'outline')}
          </div>
        </div>
      </section>`;
  }

  function renderReplayView() {
    let body = `<section class="cup-replay-box">
      <p class="cup-hint">Paste a Daily Cup card or code (up to ${MAX_CODE_LEN} characters). All inputs are validated strictly and every fixture is recomputed locally from the UTC seed.</p>
      <label class="field" for="cup-code-input">Shared Daily Cup card or code
        <textarea id="cup-code-input" class="cup-code-area" rows="4" maxlength="${MAX_CODE_LEN}" placeholder="${CODE_VERSION}|${esc(utcDate())}|1W2-2C-3W1">${esc(replayInput)}</textarea>
      </label>
      <div class="row compact cup-replay-actions">
        ${btn('cup:verify', icon('shield-check', 17) + 'Verify & replay', 'gold')}
        ${replayInput || replayResult || replayError ? btn('cup:clearcode', 'Clear', 'outline') : ''}
        ${btn('close', 'Close', 'outline')}
      </div>
      ${replayError ? `<div class="cup-error" role="alert">${icon('triangle-alert', 17)}<span>${esc(replayError)}</span></div>` : ''}
    </section>`;

    if (replayResult) {
      const r = replayResult;
      body += `<section class="cup-shared-card">
        <div class="cup-shared-badge">${icon('shield-check', 16)} Shared Result · Recomputed Locally · Does Not Count as Personal Best</div>
        <div class="row cup-shared-head">
          <div>
            <h3>UTC ${esc(r.date)} · ${esc(r.ruleset)}</h3>
            <small>Code: ${esc(r.code)}</small>
          </div>
          <strong class="cup-shared-score">${r.score.wins}–${3 - r.score.wins}</strong>
        </div>
        <div class="cup-score-grid">
          <div class="cup-metric"><span>Fixture Wins</span><b>${r.score.wins} / 3</b></div>
          <div class="cup-metric"><span>Heat Wins</span><b>${r.score.heats} / 9</b></div>
          <div class="cup-metric"><span>Remaining Pep</span><b>${r.score.pep} / 12</b></div>
        </div>
        <div class="cup-shared-flock">
          ${r.trial.rentals.map((b, i) => `<span class="cup-chip">#${i + 1} ${esc(b.name)} (${b.base.join('/')} · ${esc(QUIRK_NAMES[b.quirk])})</span>`).join('')}
        </div>
        <div class="cup-recap-list">
          ${r.matches.map(m => {
            const c = C.courses[m.course];
            return `<div class="row item cup-recap-row">
              <div>
                <b>F${m.round + 1} · ${esc(c.name)} (${esc(c.ground)})</b>
                <small>#${m.birdIdx + 1} ${esc(m.birdSnap.name)} (${esc(tacticName(m.wa))}) vs ${esc(m.oppSnap.name)} (${esc(tacticName(m.wb))}) · Pep ${m.pepBefore[0]}→${m.pepAfter[0]}</small>
              </div>
              <div class="row compact">
                <strong class="tag ${m.won ? 'positive' : 'rust'}">${m.won ? 'W' : 'L'} ${m.score}–${3 - m.score}</strong>
                ${btn('cup:watchshared:' + m.round, icon('circle-play', 16) + 'Watch', 'outline cup-mini-btn')}
              </div>
            </div>`;
          }).join('')}
        </div>
      </section>`;
    }

    return body;
  }

  function renderBody() {
    if (anim) return renderAnimatedArena(anim.match);
    if (watching) {
      return renderFixtureResultView(watching.match, {
        isShared: watching.source === 'replay',
        isReview: watching.returnTo !== 'result'
      });
    }
    if (viewMode === 'replay') return renderReplayView();
    if (session.stage === 'summary') return renderSummaryView();
    if (session.stage === 'result') return renderFixtureResultView(session.results[session.round]);
    return renderPickView();
  }

  function modalTitle() {
    return 'Daily Cup';
  }

  function draw(preserveScroll = false) {
    ensureSession();
    if (!anim && session.stage === 'result') tally();
    const popup = document.getElementById('popup');
    const prevScroll = preserveScroll && popup && popup.open ? popup.scrollTop : 0;
    const activeDo = popup && popup.contains(document.activeElement)
      ? document.activeElement.dataset && document.activeElement.dataset.do
      : null;

    const circuit=U.s&&!anim&&!watching&&viewMode==='play'&&session.stage==='pick'&&session.round===0
      ?btn('circuit',icon('flag',17)+' Legends Circuit · 14 challenge races','outline wide item'):'';
    const html = `<div class="cup-root">${renderBanner()}${renderTabs()}${renderBody()}${circuit}</div>`;
    if (typeof U.dialog === 'function') {
      U.dialog(modalTitle(), html);
    }

    if (!anim && !watching && viewMode === 'play' && session.stage === 'pick' && !prefsCalm() && !prefsInstant()) {
      const fx = session.trial.fixtures[session.round];
      if (fx) C.racing?.prepare?.(fx.course, 0, 8);
    }

    if (popup && popup.open) {
      if (preserveScroll) popup.scrollTop = prevScroll;
      if (activeDo && !anim) {
        const match = Array.from(popup.querySelectorAll('[data-do]')).find(el => el.dataset.do === activeDo);
        // The button you pressed may be gone. Move on to the one that comes next.
        const next = match && !match.disabled ? match : activeDo.startsWith('cup:') && popup.querySelector('.cup-root .gold:not(:disabled)');
        if (next) next.focus({ preventScroll: true });
      }
    }
  }

  function stepAnim(ms) {
    if (!anim) return;
    const popup = document.getElementById('popup');
    const r0 = document.getElementById('cup-runner0');
    const r1 = document.getElementById('cup-runner1');
    if (!popup || !popup.open || !r0 || !r1) {
      stopAnim();
      return;
    }

    const m = anim.match;
    anim.t += Math.min(ms, 200) * cupSpeed;
    if (anim.t >= ANIM_TOTAL_MS) {
      finishAnim();
      return;
    }

    const k = Math.min(2, Math.floor(anim.t / HEAT_MS));
    const t = (anim.t % HEAT_MS) / HEAT_MS;
    const c = C.courses[m.course];
    const sk = c.heats[k];
    const leader = m.heats[k] === 0 ? 0 : 1;
    const pct = Math.min(1, Math.max(0, (t - 0.08) / 0.62));
    const finished = t > 0.72;
    const beat = k * 2 + (finished ? 1 : 0);

    if (anim.beat !== beat) {
      anim.beat = beat;
      const count = k + Number(finished);
      const sc = m.heats.slice(0, count).filter(w => w === 0).length;
      const scoreEl = document.getElementById('cup-score');
      const heatEl = document.getElementById('cup-heatlabel');
      const commentEl = document.getElementById('cup-comment');
      const prizeEl = document.getElementById('cup-prize');
      if (scoreEl) scoreEl.textContent = sc + ' – ' + (count - sc);
      if (heatEl) heatEl.textContent = 'Heat ' + (k + 1) + ' / 3  ·  ' + C.skills[sk];
      if (commentEl) {
        commentEl.textContent = finished
          ? (leader === 0 ? m.birdSnap.name : m.oppSnap.name) + ' wins Heat ' + (k + 1) + '!'
          : c.beats[k] + ((m.wa === k || m.wb === k) ? ' · Whistle!' : '');
      }
      if (prizeEl) prizeEl.innerHTML = icon(['flag', 'wheat', 'star'][sk], 24);
      playSfx(finished ? 'bell' : (m.wa === k || m.wb === k) ? 'whistle' : 'peck');
      if (finished) playSfx('crowd');
    }

    const raceTime = C.leagueMotion
      ? C.leagueMotion.intro + k * C.leagueMotion.heat + t * C.leagueMotion.heat
      : anim.t;
    C.racing.paint(r0.parentElement,m,[m.birdSnap,m.oppSnap],0,8,k,leader,pct,Math.max(0,(t-.72)/.28),raceTime,'heat');
  }

  function finishAnim() {
    const prev = anim;
    stopAnim();
    if (!prev) return;
    watching = {
      match: prev.match,
      source: prev.source,
      returnTo: prev.returnTo,
      roundIdx: prev.match.round
    };
    if (prev.source === 'play' && prev.returnTo === 'result') {
      watching = null;
      session.stage = 'result';
    }
    draw(false);
  }

  function startPlayback(match, source, returnTo) {
    stopAnim();
    if (prefsCalm() || prefsInstant()) {
      if (source === 'play' && returnTo === 'result') {
        watching = null;
        session.stage = 'result';
      } else {
        watching = { match, source, returnTo, roundIdx: match.round };
      }
      draw(false);
      return;
    }

    watching = null;
    const run = { match, source, returnTo, t: 0, beat: -1, waiting: false };
    anim = run;
    U.syncScene?.();
    draw(false);
    let last = 0;
    function tick(now) {
      frameId = 0;
      if (anim !== run || run.waiting) return;
      const popup = document.getElementById('popup');
      if (!popup || !popup.open) {
        stopAnim();
        return;
      }
      if (!document.hidden) stepAnim(Math.max(0, Math.min(100, now - last)));
      last = now;
      if (anim === run) frameId = requestAnimationFrame(tick);
    }
    function start() {
      if (anim !== run) return;
      const popup = document.getElementById('popup');
      const r0 = document.getElementById('cup-runner0');
      if (!popup || !popup.open || !r0) {
        stopAnim();
        return;
      }
      run.waiting = false;
      const world = r0.parentElement;
      if (world) world.style.visibility = '';
      last = performance.now();
      stepAnim(0);
      if (anim === run) frameId = requestAnimationFrame(tick);
    }
    const ready = !C.racing?.prepare || C.racing.prepare(match.course, 0, 8, false, start);
    if (!ready) {
      run.waiting = true;
      const commentEl = document.getElementById('cup-comment');
      if (commentEl) commentEl.textContent = 'Opening the gates…';
      const world = document.getElementById('cup-runner0')?.parentElement;
      if (world) world.style.visibility = 'hidden';
    } else {
      start();
    }
  }

  function copyCard(text) {
    const ta = document.getElementById('cup-share-text');
    const fallback = () => {
      if (ta) {
        ta.focus();
        ta.select();
        try {
          if (document.execCommand && document.execCommand('copy')) {
            notify('Daily Cup result copied!');
            return;
          }
        } catch {}
        notify('Result selected — press Ctrl+C or Cmd+C to copy.');
        return;
      }
      notify('Copy is unavailable in this browser.');
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(
        () => notify('Daily Cup result copied!'),
        () => fallback()
      );
    } else {
      fallback();
    }
  }

  // Two wins or more and your bird rides home. Otherwise a bird who beat you does.
  function rideHome() {
    const { score: { wins, heats }, matches, date } = session.summary, up = wins > 1;
    const last = matches.filter(m => !!m.won === up).at(-1), birds = own => [...new Map(matches.filter(m => !!m.won === up).reverse().map(m => own ? m.birdSnap : m.oppSnap).map(b => [b.name, b])).values()];
    C.carried.show({ win: [up ? last.birdSnap : last.oppSnap], beaten: birds(!up), medals: false, place: up ? 1 : 2,
      title: wins === 3 ? 'Clean sweep' : wins + (wins === 1 ? ' win' : ' wins') + ' of 3', line: 'Daily Cup, ' + date, got: '<span>' + heats + ' of 9 heats</span>',
      note: session.isNewBest && wins ? 'That’s your best today.' : up ? last.birdSnap.name + ' won race ' + (last.round + 1) + ' over ' + last.oppSnap.name + '.' : last.oppSnap.name + ' beat ' + last.birdSnap.name + ' in race ' + (last.round + 1) + '.',
      next: ['See the scorecard'] });
  }

  // A cup counts once its third race is over, whatever you press next.
  function tally() {
    if (session.summary || session.results.length < 3) return;
    const score = {
      wins: session.results.filter(m => m.won).length,
      heats: session.results.reduce((sum, m) => sum + m.score, 0),
      pep: session.flock.reduce((sum, b) => sum + b.pep, 0)
    };
    const code = encodeCode(session.date, session.moves);
    const run = {
      date: session.date,
      ruleset: RULESET,
      codeVersion: CODE_VERSION,
      trial: session.trial,
      moves: session.moves.slice(),
      matches: session.results.slice(),
      finalFlock: session.flock.map(cloneBird),
      score,
      code
    };
    run.card = formatCard(run);
    const rec = recordBest(session.date, score, code);
    session.summary = run;
    session.isNewBest = rec.isNewBest;
  }

  function openCup() {
    stopAnim();
    watching = null;
    cupSpeed = (U.prefs && U.prefs.speed === 2) ? 2 : 1;
    ensureSession(true);
    draw(false);
  }

  function cupAction(key, other) {
    ensureSession();
    const num = other === undefined ? NaN : Number(other);

    switch (key) {
      case 'mode':
        if (other === 'play' || other === 'replay') {
          if (viewMode === 'replay') {
            const inputEl = document.getElementById('cup-code-input');
            if (inputEl) replayInput = inputEl.value;
          }
          stopAnim();
          watching = null;
          viewMode = other;
          draw(false);
        }
        return;

      case 'pick':
        if (viewMode === 'play' && session.stage === 'pick' && [0, 1, 2].includes(num)) {
          session.pickedBird = num;
          if (!C.tactics(session.flock[num]).includes(session.tactic)) session.tactic = -1;
          draw(true);
        }
        return;

      case 'tactic':
        if (viewMode === 'play' && session.stage === 'pick' && [-1, 0, 1, 2].includes(num)) {
          const legal = C.tactics(session.flock[session.pickedBird]);
          if (legal.includes(num)) {
            session.tactic = num;
            draw(true);
          } else {
            notify('That bird needs at least 3 Pep to whistle.');
          }
        }
        return;

      case 'run': {
        if (viewMode !== 'play' || session.stage !== 'pick') return;
        const roundIdx = session.round;
        const move = { birdIdx: session.pickedBird, tactic: session.tactic };
        const match = resolveFixture(session.trial, session.flock, roundIdx, move.birdIdx, move.tactic);
        session.moves.push(move);
        session.results.push(match);
        session.stage = 'result';
        startPlayback(match, 'play', 'result');
        return;
      }

      case 'speed': {
        cupSpeed = cupSpeed === 1 ? 2 : 1;
        const spdBtn = document.querySelector('#popup [data-do="cup:speed"]');
        if (spdBtn) spdBtn.textContent = cupSpeed + '×';
        return;
      }

      case 'skip':
        finishAnim();
        return;

      case 'next':
        if (viewMode !== 'play' || session.stage !== 'result') return;
        stopAnim();
        watching = null;
        if (session.round < 2) {
          session.round++;
          // Default to the freshest rental bird for the next fixture.
          let bestIdx = 0;
          for (let i = 1; i < session.flock.length; i++) {
            if (session.flock[i].pep > session.flock[bestIdx].pep) bestIdx = i;
          }
          session.pickedBird = bestIdx;
          session.tactic = -1;
          session.stage = 'pick';
        } else {
          tally();
          session.stage = 'summary';
          draw(false);
          rideHome();
          return;
        }
        draw(false);
        return;

      case 'watch':
        if ([0, 1, 2].includes(num) && session.results[num]) {
          viewMode = 'play';
          const ret = session.stage === 'summary' ? 'summary' : 'result';
          startPlayback(session.results[num], 'play', ret);
        }
        return;

      case 'watchshared':
        if (replayResult && [0, 1, 2].includes(num) && replayResult.matches[num]) {
          viewMode = 'replay';
          startPlayback(replayResult.matches[num], 'replay', 'replay');
        }
        return;

      case 'backsummary':
        stopAnim();
        watching = null;
        viewMode = 'play';
        draw(false);
        return;

      case 'backreplay':
        stopAnim();
        watching = null;
        viewMode = 'replay';
        draw(false);
        return;

      case 'restart':
        viewMode = 'play';
        startSession(session.date);
        notify('Daily Cup restarted for ' + session.date + '.');
        draw(false);
        return;

      case 'today':
        viewMode = 'play';
        startSession(utcDate());
        notify('Switched to today’s Daily Cup (' + session.date + ').');
        draw(false);
        return;

      case 'copy':
        if (session.summary && session.summary.card) {
          copyCard(session.summary.card);
        }
        return;

      case 'verify': {
        const inputEl = document.getElementById('cup-code-input');
        replayInput = inputEl ? inputEl.value : replayInput;
        const res = replayCode(replayInput);
        if (!res.ok) {
          replayResult = null;
          replayError = res.error;
          notify(res.error);
        } else {
          replayError = '';
          replayResult = res;
          notify('Shared result verified & recomputed.');
        }
        viewMode = 'replay';
        draw(false);
        return;
      }

      case 'clearcode':
        replayInput = '';
        replayResult = null;
        replayError = '';
        viewMode = 'replay';
        draw(false);
        return;

      default:
        return;
    }
  }

  C.cup = {
    RULESET,
    CODE_VERSION,
    MAX_CODE_LEN,
    STORAGE_KEY,
    utcDate,
    isValidDate,
    buildTrial,
    resolveFixture,
    simulateRun,
    compareScore,
    encodeCode,
    formatCard,
    parseCode,
    replayCode,
    getBest,
    recordBest
  };

  Object.assign(U, { openCup, cupAction, cupPlaying: () => !!anim });
})();
