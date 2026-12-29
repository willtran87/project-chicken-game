// Road to the Golden Egg — actionable career journal, permanent achievements,
// and post-win dynasty goals. Read-only over saved state; zero storage writes,
// zero state mutation, and zero league RNG consumption.
(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const TIERS = ['Crown', 'County', 'Market', 'Backyard'];
  const SKILLS = ['Dash', 'Forage', 'Flair'];
  const OLYMPIC_KEYS = ['worms', 'flight', 'obstacles', 'relayRace', 'tug'];
  const SPECIAL_BREED_TOTAL = 15;
  const TOTAL_PROJECTS = 9;

  // Ephemeral in-memory dialog state only (never written to storage or save).
  const viewState = {
    tab: 'road',
    filter: 'all',
    selectedStep: null
  };

  // --- Safe helpers (work in both browser and headless Node) ---

  function ui() { return C.ui || null; }

  function esc(x) {
    return String(x ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function fmtNum(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  function tierName(div) {
    const idx = Math.max(0, Math.min(3, Math.floor((Number(div) || 0) / 2)));
    return (C.tiers && C.tiers[idx]) || TIERS[idx] || 'Backyard';
  }

  function divName(div) {
    if (typeof C.division === 'function') return C.division(div);
    return tierName(div) + ' ' + ((Number(div) || 0) % 2 ? 'B' : 'A');
  }

  function skillName(i) {
    return (C.skills && C.skills[i]) || SKILLS[i] || '';
  }

  function safeValue(b) {
    if (!b || b.loan) return 0;
    if (typeof C.value === 'function') {
      try { return C.value(b); } catch {}
    }
    const age = Math.max(0, 5 - (b.age | 0)) * 10;
    const drills = Array.isArray(b.drill) ? ((b.drill[0] | 0) + (b.drill[1] | 0) + (b.drill[2] | 0)) * 15 : 0;
    const best = Math.min(Math.max(0, b.best | 0), 5) * 5;
    const rare = b.mist === 2 && (b.stripe | 0) > 0 ? 20 : 0;
    const fam = b.breed >= 14 ? 30 : b.breed >= 9 ? 15 : b.breed ? 5 : 0;
    return 90 + age + drills + best + rare + fam;
  }

  function ownerWorth(s, o) {
    if (!o) return 0;
    const slotBonus = [0, 52, 130][Math.max(0, Math.min(2, (o.slots || 3) - 3))] || 0;
    const ids = [...(Array.isArray(o.roster) ? o.roster : []), ...(Array.isArray(o.pasture) ? o.pasture : [])];
    let birdsVal = 0;
    for (let i = 0; i < ids.length; i++) {
      const b = s.birds && s.birds[ids[i]];
      if (b && !b.loan) birdsVal += safeValue(b);
    }
    return (o.coins || 0) + slotBonus + birdsVal;
  }

  function safeSpendable(o) {
    if (!o) return 0;
    if (typeof C.spendable === 'function') {
      try { return C.spendable(o); } catch {}
    }
    const n = Array.isArray(o.roster) ? o.roster.length : 2;
    const pasture = Array.isArray(o.pasture) ? o.pasture.length : 0;
    const mill = Array.isArray(o.projects) && o.projects.includes(4) ? 2 : 0;
    const bill = 12 + 9 * Math.min(2, n) + 4 * Math.max(0, n - 2) + Math.ceil(pasture / 3) - mill;
    return Math.max(0, (o.coins || 0) - 2 * bill);
  }

  function safeEggCost(o) {
    if (!o) return 60;
    if (typeof C.eggCost === 'function') {
      try { return C.eggCost(o); } catch {}
    }
    return Array.isArray(o.projects) && o.projects.includes(2) ? 45 : 60;
  }

  function safeDrillCost(o) {
    if (!o) return 20;
    if (typeof C.drillCost === 'function') {
      try { return C.drillCost(o); } catch {}
    }
    if (Array.isArray(o.projects) && o.projects.includes(6)) return 12;
    if (Array.isArray(o.projects) && o.projects.includes(0)) return 15;
    return 20;
  }

  function safeStandingsRank(s, div) {
    if (!s || !Array.isArray(s.divisions) || !Array.isArray(s.divisions[div])) return 1;
    if (typeof C.standings === 'function') {
      try {
        const idx = C.standings(s, div).indexOf(0);
        if (idx >= 0) return idx + 1;
      } catch {}
    }
    const ids = s.divisions[div].slice().sort((a, b) => {
      const oa = s.owners[a] || {}, ob = s.owners[b] || {};
      return (ob.wins || 0) - (oa.wins || 0) || (ob.heats || 0) - (oa.heats || 0);
    });
    const pos = ids.indexOf(0);
    return pos >= 0 ? pos + 1 : 1;
  }

  function safePhaseLabel(s) {
    const map = {
      yard: 'Go to the farm',
      lineup: s?.held ? 'Resume Heat ' + (s.held + 1) : 'Call Tactic',
      results: 'View Results',
      sell: 'Open Market',
      bid: 'Place Bid',
      receipt: 'View Receipts',
      fair: 'Open Fair Night',
      recap: 'Open Recap'
    };
    return map[s?.phase] || 'Back to Farm';
  }

  function areRelated(a, b) {
    if (!a || !b || a.id === b.id) return true;
    const pa = Array.isArray(a.parents) ? a.parents : [];
    const pb = Array.isArray(b.parents) ? b.parents : [];
    if (pa.includes(b.id) || pb.includes(a.id)) return true;
    for (let i = 0; i < pa.length; i++) {
      if (pa[i] > 0 && pb.includes(pa[i])) return true;
    }
    return false;
  }

  function findEligiblePair(s, o) {
    if (!s || !o || !s.birds) return null;
    const roster = (Array.isArray(o.roster) ? o.roster : []).map(id => s.birds[id]).filter(Boolean);
    const elder = s.board?.legacy && s.birds[s.board.legacy] ? s.birds[s.board.legacy] : null;
    const pool = elder ? [elder, ...roster] : roster;
    const hens = pool.filter(b => b.sex === 'H' && !b.loan && (b === elder || (b.status === 'active' && b.age >= 1 && b.age <= 4)));
    const roos = pool.filter(b => b.sex === 'R' && !b.loan && (b === elder || (b.status === 'active' && b.age >= 1 && b.age <= 4)));
    for (let i = 0; i < hens.length; i++) {
      for (let j = 0; j < roos.length; j++) {
        if (!areRelated(hens[i], roos[j])) return [hens[i], roos[j]];
      }
    }
    return null;
  }

  function olympicStats(s) {
    let medals = 0;
    let golds = 0;
    let sportsMedaled = 0;
    let unfinished = 0;
    const archive = Array.isArray(s?.archive) ? s.archive : [];

    for (let i = 0; i < OLYMPIC_KEYS.length; i++) {
      const key = OLYMPIC_KEYS[i];
      const mod = C[key];
      let sportMedals = 0;
      let sportGolds = 0;
      if (mod && typeof mod.records === 'function' && Array.isArray(s?.archive)) {
        try {
          const rec = mod.records(s);
          if (rec && Array.isArray(rec.medals)) {
            sportGolds = rec.medals[0] || 0;
            sportMedals = (rec.medals[0] || 0) + (rec.medals[1] || 0) + (rec.medals[2] || 0);
          }
        } catch {}
      } else {
        for (let j = 0; j < archive.length; j++) {
          const r = archive[j] && archive[j][key];
          if (r && r.place >= 1 && r.place <= 3) {
            sportMedals++;
            if (r.place === 1) sportGolds++;
          }
        }
      }
      if (s?.board && s.board[key] && mod && typeof mod.result === 'function') {
        try {
          if (!mod.result(s)) unfinished++;
        } catch {}
      }
      medals += sportMedals;
      golds += sportGolds;
      if (sportMedals > 0) sportsMedaled++;
    }
    // You get one entry in each event a season.
    return { medals, golds, sportsMedaled, unfinished, open: OLYMPIC_KEYS.filter(k => !s?.board?.[k]).length };
  }

  // --- Original 16x16 Pixel-Art Badge Renderer (gold/green farm style) ---

  const PAL = {
    ink: '#2d1810',
    dimInk: '#4d3523',
    gold: '#ffc93c',
    bright: '#fff29c',
    amber: '#d98824',
    umber: '#8b4b22',
    bark: '#663419',
    cream: '#fff5d8',
    green: '#2b8a4b',
    leaf: '#5cc458',
    sprout: '#b6ef6b',
    pine: '#185432',
    red: '#d94526',
    rose: '#ff8a63',
    sky: '#49c5e8',
    blue: '#2272a8',
    lav: '#b88ae6',
    lilac: '#ebd8ff',
    silver: '#c2d3de',
    white: '#ffffff'
  };

  const badgeCache = new Map();

  function renderPixelGrid(paint, locked) {
    const n = 16;
    const grid = Array.from({ length: n }, () => Array(n).fill(null));
    const box = (x, y, w = 1, h = 1, c = PAL.gold) => {
      for (let j = y; j < y + h; j++) {
        for (let i = x; i < x + w; i++) {
          if (i >= 1 && j >= 1 && i < n - 1 && j < n - 1) grid[j][i] = c;
        }
      }
    };
    const line = (x, y, u, v, c = PAL.gold, weight = 1) => {
      const len = Math.max(1, Math.abs(x - u), Math.abs(y - v));
      for (let k = 0; k <= len; k++) {
        box(Math.round(x + (u - x) * k / len), Math.round(y + (v - y) * k / len), weight, weight, c);
      }
    };
    const disc = (cx, cy, r, c = PAL.gold) => {
      for (let j = 1; j < n - 1; j++) {
        for (let i = 1; i < n - 1; i++) {
          if ((i - cx) ** 2 + (j - cy) ** 2 <= r * r) grid[j][i] = c;
        }
      }
    };

    paint(box, line, disc);

    const edge = locked ? PAL.dimInk : PAL.ink;
    const outlined = grid.map((row, y) =>
      row.map((c, x) => c || (grid[y - 1]?.[x] || grid[y + 1]?.[x] || row[x - 1] || row[x + 1] ? edge : null))
    );

    const paths = new Map();
    for (let y = 0; y < n; y++) {
      const row = outlined[y];
      for (let x = 0; x < n;) {
        const color = row[x];
        const start = x;
        while (x < n && row[x] === color) x++;
        if (!color) continue;
        const w = x - start;
        paths.set(color, (paths.get(color) || '') + 'M' + start + ' ' + y + 'h' + w + 'v1h-' + w + 'z');
      }
    }
    return Array.from(paths, ([fill, d]) => `<path fill="${fill}" d="${d}"/>`).join('');
  }

  const BADGE_PAINTERS = {
    'first-win': (b, l, d) => {
      b(5, 9, 2, 5, PAL.green); b(9, 9, 2, 5, PAL.leaf);
      b(5, 13, 1, 1, PAL.pine); b(10, 13, 1, 1, PAL.pine);
      d(7.5, 6.2, 4.3, PAL.amber); d(7.5, 5.8, 3.5, PAL.gold);
      b(6, 4, 2, 2, PAL.bright); b(7, 5, 2, 2, PAL.cream);
    },
    'promoted': (b, l) => {
      b(3, 10, 10, 4, PAL.umber); b(4, 11, 8, 2, PAL.amber);
      b(7, 4, 2, 8, PAL.green); b(7, 4, 1, 7, PAL.leaf);
      for (let i = 0; i < 4; i++) b(4 + i, 6 - i, 8 - i * 2, 1, i > 1 ? PAL.sprout : PAL.leaf);
      b(7, 2, 2, 2, PAL.gold); b(7, 2, 1, 1, PAL.bright);
    },
    'homebred': (b, l, d) => {
      d(7.5, 9.5, 4.2, PAL.amber); d(7.5, 9, 3.6, PAL.cream);
      b(5, 6, 6, 2, PAL.gold); b(6, 7, 1, 1, PAL.amber); b(9, 7, 1, 1, PAL.amber);
      b(7, 3, 2, 4, PAL.green); b(5, 3, 2, 2, PAL.leaf); b(9, 2, 2, 2, PAL.sprout);
      b(6, 9, 2, 2, PAL.white);
    },
    'market-hand': (b, l, d) => {
      l(3, 11, 8, 6, PAL.umber, 2);
      b(6, 2, 6, 4, PAL.amber); b(7, 2, 4, 3, PAL.gold); b(7, 2, 3, 1, PAL.bright);
      d(10.5, 11.2, 2.7, PAL.amber); d(10.5, 11, 2, PAL.gold); b(10, 10, 1, 1, PAL.bright);
    },
    'all-rounder': (b, l, d) => {
      d(7.5, 7.5, 5.2, PAL.pine); d(7.5, 7.5, 4.3, PAL.green); d(7.5, 7.5, 2.8, PAL.cream);
      b(7, 3, 2, 2, PAL.sky); b(4, 9, 2, 2, PAL.gold); b(10, 9, 2, 2, PAL.lav);
      b(7, 7, 2, 2, PAL.gold); b(7, 7, 1, 1, PAL.bright);
    },
    'streak-gold': (b) => {
      const w = [1, 1, 2, 2, 6, 5, 4, 3, 4, 4, 5, 5];
      for (let j = 0; j < w.length; j++) {
        const x = 8 - w[j];
        b(x, 2 + j, w[j] * 2, 1, j < 4 ? PAL.bright : j < 8 ? PAL.gold : PAL.amber);
      }
      b(7, 11, 2, 3, null);
      b(7, 5, 2, 3, PAL.green); b(7, 5, 1, 2, PAL.sprout);
    },
    'giant-killer': (b, l, d) => {
      d(7.5, 9.5, 4.2, PAL.red); b(6, 4, 4, 5, PAL.red); b(7, 3, 2, 3, PAL.rose);
      b(6, 8, 4, 4, PAL.gold);
      l(3, 12, 12, 3, PAL.pine, 2); l(3, 11, 12, 2, PAL.sprout, 1);
    },
    'special-hatch': (b, l, d) => {
      b(2, 4, 4, 7, PAL.green); b(3, 3, 3, 5, PAL.leaf); b(2, 5, 2, 2, PAL.sprout);
      b(10, 4, 4, 7, PAL.green); b(10, 3, 3, 5, PAL.leaf); b(12, 5, 2, 2, PAL.sprout);
      d(7.5, 8.8, 3.6, PAL.amber); d(7.5, 8.3, 3, PAL.gold); b(6, 6, 2, 3, PAL.bright);
    },
    'tier-champ': (b, l, d) => {
      b(2, 4, 12, 3, PAL.gold); b(3, 5, 10, 1, null);
      b(4, 3, 8, 5, PAL.gold); b(5, 3, 2, 4, PAL.bright);
      b(5, 6, 6, 1, PAL.green);
      b(7, 8, 2, 3, PAL.amber); b(5, 11, 6, 3, PAL.umber); b(6, 11, 4, 1, PAL.gold);
    },
    'raised-here': (b, l) => {
      b(3, 6, 10, 7, PAL.cream); b(3, 6, 10, 2, PAL.green);
      for (let i = 0; i < 4; i++) b(4 + i, 5 - i, 8 - i * 2, 1, PAL.gold);
      b(5, 9, 6, 3, PAL.amber); b(6, 9, 4, 2, PAL.gold); b(7, 9, 2, 1, PAL.bright);
      b(10, 11, 3, 3, PAL.red); b(11, 12, 1, 1, PAL.bright);
    },
    'county-builder': (b, l) => {
      b(3, 7, 10, 7, PAL.red); b(4, 8, 8, 6, PAL.umber);
      b(6, 9, 4, 5, PAL.gold); b(7, 10, 2, 4, PAL.amber);
      for (let i = 0; i < 5; i++) b(3 + i, 7 - i, 10 - i * 2, 1, i === 0 ? PAL.bark : PAL.green);
      b(7, 2, 2, 2, PAL.bright);
    },
    'golden-egg': (b, l, d) => {
      b(2, 7, 2, 5, PAL.green); b(3, 11, 3, 2, PAL.leaf);
      b(12, 7, 2, 5, PAL.green); b(10, 11, 3, 2, PAL.leaf);
      d(7.5, 9, 3.8, PAL.amber); d(7.5, 8.4, 3.3, PAL.gold);
      b(6, 6, 2, 3, PAL.bright); b(6, 6, 1, 2, PAL.white);
      b(5, 2, 1, 3, PAL.gold); b(7, 1, 2, 4, PAL.bright); b(10, 2, 1, 3, PAL.gold);
      b(5, 4, 6, 1, PAL.amber);
    },
    'pw-legendary': (b, l, d) => {
      b(2, 5, 4, 6, PAL.lav); b(3, 4, 3, 4, PAL.lilac);
      b(10, 5, 4, 6, PAL.amber); b(10, 4, 3, 4, PAL.gold);
      d(7.5, 7.8, 3.2, PAL.gold); b(7, 5, 2, 5, PAL.bright); b(5, 7, 6, 2, PAL.bright);
    },
    'pw-codex': (b) => {
      b(2, 3, 12, 10, PAL.umber); b(3, 4, 5, 8, PAL.cream); b(8, 4, 5, 8, PAL.cream);
      b(7, 4, 2, 8, PAL.amber); b(4, 6, 3, 1, PAL.green); b(4, 8, 3, 1, PAL.green);
      b(9, 6, 3, 1, PAL.amber); b(9, 8, 3, 1, PAL.amber);
      b(10, 11, 2, 3, PAL.leaf);
    },
    'pw-wealth': (b, l, d) => {
      b(2, 6, 12, 7, PAL.pine); b(3, 7, 10, 5, PAL.green); b(2, 6, 12, 2, PAL.amber);
      b(6, 7, 4, 3, PAL.gold); b(7, 8, 2, 1, PAL.bright);
      d(5.5, 4.5, 2, PAL.gold); d(8.5, 4, 2.2, PAL.bright); d(11, 4.8, 1.8, PAL.gold);
    },
    'pw-plumage': (b, l) => {
      for (let i = 0; i < 8; i++) {
        const col = i % 2 === 0 ? PAL.lav : PAL.lilac;
        b(4 + i, 10 - i, 3, 3, col);
      }
      l(3, 13, 11, 5, PAL.umber, 1);
      b(11, 2, 2, 2, PAL.gold); b(12, 2, 1, 1, PAL.white);
    },
    'pw-olympics': (b, l, d) => {
      b(2, 10, 4, 4, PAL.silver); b(10, 11, 4, 3, PAL.amber); b(6, 8, 4, 6, PAL.gold);
      b(7, 9, 2, 2, PAL.bright);
      d(7.5, 4.5, 2.4, PAL.green); b(7, 4, 2, 2, PAL.sprout);
      b(3, 6, 2, 2, PAL.gold); b(11, 7, 2, 2, PAL.gold);
    },
    'pw-hall': (b) => {
      b(2, 3, 12, 11, PAL.umber); b(3, 4, 10, 9, PAL.cream);
      b(3, 4, 10, 2, PAL.green);
      b(4, 8, 2, 2, PAL.gold); b(7, 7, 2, 3, PAL.bright); b(10, 8, 2, 2, PAL.gold);
      b(5, 11, 6, 1, PAL.amber);
    }
  };

  function badgeArt(id, earned = true) {
    const key = id + ':' + (earned ? '1' : '0');
    if (badgeCache.has(key)) return badgeCache.get(key);
    const painter = BADGE_PAINTERS[id] || BADGE_PAINTERS['golden-egg'];
    const art = renderPixelGrid(painter, !earned);
    const svg = `<svg class="jrnBadgeSvg${earned ? ' is-earned' : ' is-open'}" viewBox="0 0 16 16" width="36" height="36" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${art}</svg>`;
    badgeCache.set(key, svg);
    return svg;
  }

  // --- Core Verified State Analyzer (Pure & Read-Only) ---

  function analyze(s) {
    if (!s || !Array.isArray(s.owners) || !s.owners[0]) {
      const emptySummary = {
        title: 'Start your farm',
        detail: 'Open a career to begin the Road to the Golden Egg.',
        earned: 0,
        total: 12
      };
      return {
        valid: false,
        stages: [],
        nextSteps: [],
        badges: [],
        postWin: [],
        summary: emptySummary,
        stats: {}
      };
    }

    const o = s.owners[0];
    const birdsObj = s.birds && typeof s.birds === 'object' ? s.birds : {};
    const allBirds = Object.values(birdsObj).filter(Boolean);
    const rosterIds = Array.isArray(o.roster) ? o.roster : [];
    const pastureIds = Array.isArray(o.pasture) ? o.pasture : [];
    const rosterBirds = rosterIds.map(id => birdsObj[id]).filter(Boolean);
    const pastureBirds = pastureIds.map(id => birdsObj[id]).filter(Boolean);
    const archive = Array.isArray(s.archive) ? s.archive : [];
    const matches = Array.isArray(s.matches) ? s.matches : [];
    const replays = Array.isArray(s.replays) ? s.replays : [];
    const marketLog = Array.isArray(s.marketLog) ? s.marketLog : [];
    const sales = Array.isArray(s.sales) ? s.sales : [];
    const honors = Array.isArray(s.honors) ? s.honors : [];
    const milestones = s.milestones && typeof s.milestones === 'object' ? s.milestones : {};
    const discoveries = s.discoveries && typeof s.discoveries === 'object' ? s.discoveries : {};
    const projects = Array.isArray(o.projects) ? o.projects : [];
    const mode = s.mode || 'standard';

    const curDiv = Number.isInteger(o.div) ? o.div : 6;
    const curTierIdx = Math.max(0, Math.min(3, Math.floor(curDiv / 2))); // 3=Backyard, 2=Market, 1=County, 0=Crown
    const curRank = safeStandingsRank(s, curDiv);
    const season = Math.max(1, Number(s.season) || 1);
    const day = Math.max(1, Math.min(8, Number(s.day) || 1));
    const phase = s.phase || 'yard';

    // Golden Egg verification
    const hasGoldenEgg = Boolean(o.golden || milestones.golden || s.goldenMatch);
    const goldenBirdId = o.goldenBird || milestones.golden?.bird || null;
    const goldenBird = goldenBirdId ? birdsObj[goldenBirdId] : null;

    // Best tier ever reached (checks current div, archive history, seasonReport, milestones, golden)
    let bestTierIdx = curTierIdx;
    for (let i = 0; i < archive.length; i++) {
      const r = archive[i];
      if (!r) continue;
      if (Number.isInteger(r.div)) bestTierIdx = Math.min(bestTierIdx, Math.floor(r.div / 2));
      if (Number.isInteger(r.to)) bestTierIdx = Math.min(bestTierIdx, Math.floor(r.to / 2));
    }
    if (s.seasonReport) {
      if (Number.isInteger(s.seasonReport.div)) bestTierIdx = Math.min(bestTierIdx, Math.floor(s.seasonReport.div / 2));
      if (Number.isInteger(s.seasonReport.to)) bestTierIdx = Math.min(bestTierIdx, Math.floor(s.seasonReport.to / 2));
    }
    if (milestones.promotion) bestTierIdx = Math.min(bestTierIdx, 2);
    if (hasGoldenEgg) bestTierIdx = 0;

    // Genuine promotion earned (does not trigger on Day 1 of Struggling/Crown starts)
    const archivedPromotion = archive.some(r => r && Number.isInteger(r.div) && Number.isInteger(r.to) && r.to < r.div)
      || Boolean(s.seasonReport && Number.isInteger(s.seasonReport.div) && Number.isInteger(s.seasonReport.to) && s.seasonReport.to < s.seasonReport.div);
    const crownTopTwo = mode === 'crown' && (
      archive.some(r => r && r.div < 2 && r.rank <= 2)
      || Boolean(s.seasonReport && s.seasonReport.div < 2 && s.seasonReport.rank <= 2)
      || (o.titles || 0) > 0
      || hasGoldenEgg
    );
    const legacyPromoted = season > 1 && (
      (mode === 'struggling' && bestTierIdx < 2)
      || ((mode === 'standard' || mode === 'ironman') && bestTierIdx < 3)
    );
    const hasPromoted = Boolean(milestones.promotion || archivedPromotion || crownTopTwo || legacyPromoted);

    // Homebred birds
    const homebredBirds = allBirds.filter(b => b.breeder === 0);
    const archivedChicks = archive.filter(r => r && r.chick).length;
    const homebredCount = Math.max(homebredBirds.length, archivedChicks, Object.keys(discoveries).length > 0 ? 1 : 0);
    const activeHomebred = rosterBirds.filter(b => b.breeder === 0);
    const pastureHomebred = pastureBirds.filter(b => b.breeder === 0);

    // Player-linked birds for durable stats
    const ownBirds = allBirds.filter(b => b.owner === 0 || b.breeder === 0 || b.playerOwned || rosterIds.includes(b.id) || pastureIds.includes(b.id));

    // Career wins (safe fallback for older saves)
    const matchWins = matches.filter(m => m && m.winner === 0).length;
    const archiveWins = archive.reduce((sum, r) => sum + (Number(r?.wins) || 0), 0);
    const birdWins = ownBirds.reduce((sum, b) => sum + ((b.breeder === 0 || b.owner === 0) && !C.wellTravelled(b) ? (Number(b.wins) || 0) : 0), 0);
    const careerWins = Math.max(Number(o.career) || 0, Number(o.wins) || 0, matchWins, archiveWins, birdWins > 0 && (o.played || 0) > 0 ? 1 : 0);

    // Auction activity (sale or winning bid)
    const hasSale = Boolean(
      milestones.sale
      || marketLog.some(t => t && t.seller === 0)
      || sales.some(t => t && t.seller === 0 && t.winner >= 0)
      || allBirds.some(b => Array.isArray(b.transfers) && b.transfers.some(t => t && t.from === 0))
    );
    const hasPurchase = Boolean(
      milestones.purchase
      || marketLog.some(t => t && t.winner === 0)
      || sales.some(t => t && t.winner === 0)
      || allBirds.some(b => Array.isArray(b.transfers) && b.transfers.some(t => t && t.to === 0 && (t.auction || t.from >= 0)))
    );

    // All-Rounder rosettes (also inspect current-season marks read-only for unmigrated old saves)
    let rosetteCount = 0;
    const rosettedIds = new Set();
    for (let i = 0; i < allBirds.length; i++) {
      const b = allBirds[i];
      if (!Array.isArray(b.rosettes)) continue;
      for (let j = 0; j < b.rosettes.length; j++) {
        if (b.rosettes[j] && b.rosettes[j].owner === 0) {
          rosetteCount++;
          rosettedIds.add(b.id);
        }
      }
    }
    let closeRosetteBird = null;
    if (typeof C.seasonMarks === 'function') {
      try {
        const marks = C.seasonMarks(s);
        for (const [bid, mark] of marks.entries()) {
          if (mark.day && mark.owner === 0 && !rosettedIds.has(bid)) {
            rosetteCount++;
            rosettedIds.add(bid);
          }
          if (!closeRosetteBird && rosterIds.includes(bid) && Array.isArray(mark.days)) {
            const done = mark.days.filter(Boolean).length;
            if (done === 2) {
              const missing = mark.days.findIndex(v => !v);
              const b = birdsObj[bid];
              if (b && missing >= 0) closeRosetteBird = { bird: b, missing };
            }
          }
        }
      } catch {}
    }

    // 5-win streak gold medal
    let bestStreak = Number(milestones.run?.wins) || 0;
    let goldStreaks = 0;
    for (const m of matches) if (m && m.winner === 0) bestStreak = Math.max(bestStreak, Number(m.streak) || 0);
    for (let i = 0; i < ownBirds.length; i++) {
      const b = ownBirds[i];
      if (b.owner === 0) bestStreak = Math.max(bestStreak, Number(b.run) || 0);
      // Wins for a farm it came from, or went to, are not yours.
      if (C.wellTravelled(b)) continue;
      bestStreak = Math.max(bestStreak, Number(b.best) || 0);
      goldStreaks += Number(b.golds) || 0;
    }
    const hasFiveWinGold = Boolean(milestones.band || goldStreaks > 0 || bestStreak >= 5);

    // Upset vs 3+ win streak
    const hasUpset = Boolean(
      milestones.upset
      || matches.some(m => m && m.winner === 0 && (m.stopped || 0) >= 3)
      || replays.some(m => m && m.winner === 0 && (m.stopped || 0) >= 3)
    );

    // Special breeds discovered & legendary crosses
    const discoveredBreeds = new Set();
    for (const k of Object.keys(discoveries)) {
      const n = Number(k);
      if (Number.isInteger(n) && n >= 1 && n <= SPECIAL_BREED_TOTAL) discoveredBreeds.add(n);
    }
    for (let i = 0; i < homebredBirds.length; i++) {
      const br = homebredBirds[i].breed;
      if (Number.isInteger(br) && br >= 1 && br <= SPECIAL_BREED_TOTAL) discoveredBreeds.add(br);
    }
    const specialHatchedCount = discoveredBreeds.size;
    const legendaryHatched = (discoveredBreeds.has(14) ? 1 : 0) + (discoveredBreeds.has(15) ? 1 : 0);

    // Tier titles
    const archivedTitles = archive.filter(r => r && r.title).length;
    const titles = Math.max(Number(o.titles) || 0, archivedTitles, s.seasonReport?.title ? 1 : 0, hasGoldenEgg ? 1 : 0);

    // Raised Here
    const raisedHere = Math.max(
      Number(o.raised) || 0,
      milestones.raised ? 1 : 0,
      honors.filter(h => h && h.farm !== 0 && birdsObj[h.bird]?.breeder === 0).length,
      homebredBirds.filter(b => b.raised).length
    );

    // Farm improvements
    const projectsBuilt = projects.length;
    const totalProjects = Array.isArray(C.projects) && C.projects.length ? C.projects.length : TOTAL_PROJECTS;

    // Rare collector plumage (homebred Lavender Barred)
    const rarePlumageCount = homebredBirds.filter(b => b.mist === 2 && (b.stripe || 0) > 0).length;

    // Wealth rank among all 64 farms
    const myWorth = ownerWorth(s, o);
    const allWorths = s.owners.map(owner => ownerWorth(s, owner));
    let betterWorthCount = 0;
    for (let i = 0; i < allWorths.length; i++) {
      if (allWorths[i] > myWorth) betterWorthCount++;
    }
    const wealthRank = betterWorthCount + 1;
    // On opening day every farm is worth the same, and nobody leads.
    const wealthLead = wealthRank === 1 && allWorths.filter(w => w === myWorth).length === 1 && o.played > 0;

    // Prestige & Hall of Fame
    const prestige = Number(o.prestige) || 0;
    const hallBirds = allBirds.filter(b => b.status === 'retired' && (b.playerOwned || b.breeder === 0));
    const hallCount = hallBirds.length;

    // Chicken Olympics & Harvest Cup & Relay Shield
    const oly = olympicStats(s);
    const cups = Number(o.cups) || 0;
    const shields = Number(o.shields) || 0;

    // --- 5 Graphic Road Stages ---

    const reachedMarket = bestTierIdx <= 2;
    const reachedCounty = bestTierIdx <= 1;
    const reachedCrown = bestTierIdx === 0;
    const inCrownNow = curTierIdx === 0;

    const rawStages = [
      {
        id: 'market',
        label: 'Market',
        short: 'Promote',
        done: reachedMarket,
        detail: reachedMarket
          ? (curTierIdx > 2 ? 'Reached Market earlier — climb back from Backyard.' : hasPromoted ? 'Promoted out of Backyard.' : 'Racing in Market or higher.')
          : `Finish top 2 in ${divName(curDiv)} (currently #${curRank}) to reach Market.`,
        action: reachedMarket ? null : { do: 'league:division', label: 'Standings' }
      },
      {
        id: 'homebred',
        label: 'Hatch',
        short: 'Breed',
        done: homebredCount > 0,
        detail: homebredCount > 0
          ? `${homebredCount} homebred ${homebredCount === 1 ? 'chicken' : 'chickens'} hatched${activeHomebred.length ? ` (${activeHomebred.length} active)` : pastureHomebred.length ? ' (in Pasture)' : ''}.`
          : `Hatch a chick on Day 8 Fair Night (${safeEggCost(o)} coins + 1 free perch). Only homebred birds can win the Golden Egg.`,
        action: homebredCount > 0
          ? (activeHomebred.length ? { do: 'bird:' + activeHomebred[0].id, label: 'Inspect ' + activeHomebred[0].name }
            : pastureHomebred.length ? { do: 'desk:1', label: 'Open Pasture' }
            : { do: 'visit:nest:0', label: 'Open Nest' })
          : { do: 'visit:nest:0', label: 'Plan in Nest' }
      },
      {
        id: 'county',
        label: 'County',
        short: 'County',
        done: reachedCounty,
        detail: reachedCounty
          ? (curTierIdx > 1 ? `Reached County earlier — currently in ${tierName(curDiv)}.` : 'Reached the County tier.')
          : curTierIdx === 2
            ? `Finish top 2 in ${divName(curDiv)} (currently #${curRank}) to reach County.`
            : 'Climb through Market to reach the County tier.',
        action: reachedCounty ? null : { do: 'league:division', label: 'Standings' }
      },
      {
        id: 'crown',
        label: 'Crown',
        short: 'Crown',
        done: reachedCrown && inCrownNow,
        relegated: reachedCrown && !inCrownNow,
        detail: inCrownNow
          ? `Competing in ${divName(curDiv)} (#${curRank}). Finish #1 for the Crown Final.`
          : reachedCrown
            ? `Reached Crown before, now in ${divName(curDiv)} (#${curRank}). Climb back to Crown.`
            : curTierIdx === 1
              ? `Finish top 2 in ${divName(curDiv)} (currently #${curRank}) to reach Crown.`
              : 'Promote from County to enter the Crown grandstand.',
        action: { do: 'league:division', label: inCrownNow ? 'Crown Table' : 'Standings' }
      },
      {
        id: 'golden',
        label: 'Golden Egg',
        short: 'Golden Egg',
        done: hasGoldenEgg,
        detail: hasGoldenEgg
          ? `Earned${milestones.golden ? ` in season ${milestones.golden.season}` : ''}${goldenBird ? ` with ${goldenBird.name}` : ''}! Your dynasty lives on.`
          : inCrownNow && activeHomebred.length > 0
            ? `Finish #1 in ${divName(curDiv)} and win Day 8 with ${activeHomebred[0].name} (homebred).`
            : 'Win the Day 8 Crown Final with a chicken bred on your farm.',
        action: hasGoldenEgg
          ? { do: 'credits', label: 'See Photo' }
          : { do: inCrownNow && !activeHomebred.length ? 'visit:nest:0' : 'league:division', label: inCrownNow && !activeHomebred.length ? 'Breed Heir' : 'Title Race' }
      }
    ];

    let currentIdx = rawStages.findIndex(st => !st.done);
    if (currentIdx < 0) currentIdx = rawStages.length - 1;
    const stages = rawStages.map((st, idx) => ({
      ...st,
      index: idx,
      status: st.done ? 'done' : idx === currentIdx ? 'current' : 'upcoming'
    }));

    // --- 12 Permanent Career Badges ---

    const badges = [
      {
        id: 'first-win',
        name: 'First Ribbon',
        desc: 'Win your first league fixture.',
        earned: careerWins >= 1,
        progress: careerWins >= 1 ? `${careerWins} career ${careerWins === 1 ? 'win' : 'wins'}` : '0 / 1 win',
        action: { do: 'continue', label: 'Race' }
      },
      {
        id: 'promoted',
        name: 'Moving Up',
        desc: mode === 'crown' ? 'Finish top 2 or win a title in Crown.' : 'Earn your first tier promotion.',
        earned: hasPromoted,
        progress: hasPromoted
          ? (milestones.promotion ? `Season ${milestones.promotion.season}, day ${milestones.promotion.day}` : tierName(curDiv))
          : `Now #${curRank} in ${divName(curDiv)}`,
        action: { do: 'league:division', label: 'Standings' }
      },
      {
        id: 'homebred',
        name: 'Fresh Shell',
        desc: 'Hatch your first homebred chicken at Fair Night.',
        earned: homebredCount >= 1,
        progress: homebredCount >= 1 ? `${homebredCount} bred` : '0 / 1 hatched',
        action: { do: 'visit:nest:0', label: 'Nest' }
      },
      {
        id: 'market-hand',
        name: 'Fair Trader',
        desc: 'Win an auction bid or sell a bird at Market.',
        earned: hasSale || hasPurchase,
        progress: hasSale && hasPurchase ? 'Bought & sold' : hasSale ? 'Sold a bird' : hasPurchase ? 'Won auction' : 'Open days 2, 5, 8',
        action: { do: 'visit:market:0', label: 'Market' }
      },
      {
        id: 'all-rounder',
        name: 'Triple Mark',
        desc: 'Win Dash, Forage & Flair heats with one bird in a season.',
        earned: rosetteCount >= 1,
        progress: rosetteCount >= 1 ? `${rosetteCount} ${rosetteCount === 1 ? 'rosette' : 'rosettes'}` : closeRosetteBird ? `${closeRosetteBird.bird.name} needs ${skillName(closeRosetteBird.missing)}` : '0 / 1 rosette',
        action: { do: 'book:0', label: 'Flock' }
      },
      {
        id: 'streak-gold',
        name: 'Five in a Row',
        desc: 'Complete a 5-win streak gold medal.',
        earned: hasFiveWinGold,
        progress: hasFiveWinGold ? (goldStreaks ? `${goldStreaks} gold ${goldStreaks === 1 ? 'medal' : 'medals'}` : '5W gold') : `Best ${Math.min(5, bestStreak)} / 5`,
        action: { do: 'tab:yard', label: 'Farm' }
      },
      {
        id: 'giant-killer',
        name: 'Streak Breaker',
        desc: 'Defeat an opponent riding a 3+ win streak.',
        earned: hasUpset,
        progress: hasUpset ? (milestones.upset ? `Season ${milestones.upset.season}, day ${milestones.upset.day}` : 'Streak broken') : 'Beat a 3W+ runner',
        action: { do: 'league:rivals', label: 'Rivals' }
      },
      {
        id: 'special-hatch',
        name: 'Rare Bloodline',
        desc: 'Hatch any special chicken breed in the Nest.',
        earned: specialHatchedCount >= 1,
        progress: `${specialHatchedCount} / ${SPECIAL_BREED_TOTAL} types`,
        action: { do: 'book:1', label: 'Recipes' }
      },
      {
        id: 'tier-champ',
        name: 'Cup Winner',
        desc: 'Win a Day 8 tier championship final.',
        earned: titles >= 1,
        progress: titles >= 1 ? `${titles} ${titles === 1 ? 'title' : 'titles'}` : 'Finish #1 + win D8',
        action: { do: 'league:division', label: 'Standings' }
      },
      {
        id: 'raised-here',
        name: 'Raised Here',
        desc: 'Have a bird you bred win a tier final for another farm.',
        earned: raisedHere >= 1,
        progress: raisedHere >= 1 ? `${raisedHere} ${raisedHere === 1 ? 'stamp' : 'stamps'}` : 'Sell a homebred star',
        action: { do: 'visit:club:1', label: 'Alumni' }
      },
      {
        id: 'county-builder',
        name: 'Working Homestead',
        desc: 'Build 3 projects in Farm book → Projects.',
        earned: projectsBuilt >= 3,
        progress: `${Math.min(projectsBuilt, totalProjects)} / ${projectsBuilt >= 3 ? totalProjects : 3} built`,
        action: { do: 'book:3', label: 'Projects' }
      },
      {
        id: 'golden-egg',
        name: 'The Golden Egg',
        desc: 'Win the Crown Final with a chicken bred on your farm.',
        earned: hasGoldenEgg,
        progress: hasGoldenEgg ? (goldenBird ? goldenBird.name : 'Earned!') : `Now in ${tierName(curDiv)}`,
        action: hasGoldenEgg ? { do: 'credits', label: 'Photo' } : { do: 'league:division', label: 'Crown' }
      }
    ];

    const earnedCount = badges.filter(b => b.earned).length;
    const totalCount = badges.length;

    // --- 6 Post-Win Dynasty Goals ---

    const postWin = [
      {
        id: 'pw-legendary',
        name: 'Legendary Cross',
        desc: 'Hatch a Celestial Dragon or Eclipse Phoenix.',
        done: legendaryHatched >= 1,
        progress: `${legendaryHatched} / 2 legendaries`,
        action: { do: 'desk:3', label: 'Lineage' }
      },
      {
        id: 'pw-codex',
        name: 'Complete Breed Book',
        desc: `Hatch all ${SPECIAL_BREED_TOTAL} special chicken breeds.`,
        done: specialHatchedCount >= SPECIAL_BREED_TOTAL,
        progress: `${specialHatchedCount} / ${SPECIAL_BREED_TOTAL} discovered`,
        action: { do: 'book:1', label: 'Types' }
      },
      {
        id: 'pw-wealth',
        name: 'Wealth Leader',
        desc: 'Hold #1 on the 64-farm county Wealth table.',
        done: wealthLead,
        progress: `#${wealthRank} of ${s.owners.length} · ${fmtNum(myWorth)} coins`,
        action: { do: 'league:wealth', label: 'Wealth' }
      },
      {
        id: 'pw-plumage',
        name: 'Lavender Barred',
        desc: 'Breed a homebred Lavender Barred collector chick.',
        done: rarePlumageCount >= 1,
        progress: rarePlumageCount >= 1 ? `${rarePlumageCount} bred` : '2 Mist + Barred',
        action: { do: 'visit:nest:0', label: 'Nest' }
      },
      {
        id: 'pw-olympics',
        name: 'Olympic Sweep',
        desc: 'Win a medal in all 5 Chicken Olympics events.',
        done: oly.sportsMedaled >= 5,
        progress: `${oly.sportsMedaled} / 5 events · ${oly.medals} ${oly.medals === 1 ? 'medal' : 'medals'}`,
        action: { do: 'olympics', label: 'Olympics' }
      },
      {
        id: 'pw-hall',
        name: 'Hall of Legends',
        desc: 'Retire 3+ birds to the Hall and reach 150 prestige.',
        done: hallCount >= 3 && prestige >= 150,
        progress: `${hallCount}/3 Hall · ${prestige}/150 prestige`,
        action: { do: 'visit:club:1', label: 'Hall' }
      }
    ];

    // --- Plain-Text Next Objective for summary(s) ---

    // The bottom two leave every tier but the last. The table is final after day 7.
    const goingDown = day === 8 && curRank >= 7 && curTierIdx < TIERS.length - 1;
    const droppedTo = phase === 'recap' && s.seasonReport?.to > s.seasonReport?.div && Math.floor(s.seasonReport.to / 2) > Math.floor(s.seasonReport.div / 2) ? divName(s.seasonReport.to) : '';

    let objTitle = '';
    let objDetail = '';
    let primaryAction = { do: 'continue', label: safePhaseLabel(s) };

    if (hasGoldenEgg) {
      const nextPost = postWin.find(g => !g.done);
      if (nextPost) {
        objTitle = nextPost.name;
        objDetail = `${nextPost.desc} (${nextPost.progress}).`;
        primaryAction = nextPost.action;
      } else {
        objTitle = 'Golden Egg Dynasty Complete';
        objDetail = `All ${postWin.length} dynasty goals complete. ${earnedCount} of ${totalCount} career badges earned.`;
        primaryAction = { do: 'credits', label: 'See Photo' };
      }
    } else if (inCrownNow) {
      const todayFixture = Array.isArray(s.fixtures) && typeof C.matchOf === 'function' ? C.matchOf(s.fixtures, 0) : null;
      const inCrownFinal = day === 8 && todayFixture && todayFixture.rank === 1;
      if (phase === 'recap') {
        objTitle = droppedTo ? `Start Season ${season + 1} in ${droppedTo}` : `Start Season ${season + 1}`;
        objDetail = droppedTo ? 'Your farm goes down this time. Finish in the top 2 to climb back up.' : 'Review the season recap and return to Crown for the Golden Egg.';
        primaryAction = { do: 'continue', label: 'Open Recap' };
      } else if (activeHomebred.length === 0 && pastureHomebred.length > 0) {
        objTitle = 'Bring your homebred racer back';
        objDetail = `Move ${pastureHomebred[0].name} from Pasture to your active flock for Crown.`;
        primaryAction = { do: 'desk:1', label: 'Open Pasture' };
      } else if (activeHomebred.length === 0) {
        if (phase === 'fair') {
          objTitle = 'Hatch a homebred contender';
          objDetail = 'Fair Night is open in Crown. Hatch an egg tonight to pursue the Golden Egg.';
          primaryAction = { do: 'continue', label: 'Open Fair Night' };
        } else {
          const pair = findEligiblePair(s, o);
          objTitle = pair ? 'Breed a homebred contender' : 'Find a breeding pair';
          objDetail = pair
            ? `Keep a perch and ${safeEggCost(o)} coins for Day 8 Fair Night.`
            : 'Crown requires a homebred winner. Recruit a compatible mate at auction.';
          primaryAction = pair ? { do: 'visit:nest:0', label: 'Plan in Nest' } : { do: 'visit:market:0', label: 'Open Market' };
        }
      } else if (inCrownFinal && (phase === 'yard' || phase === 'lineup')) {
        objTitle = 'Win the Crown Final today';
        objDetail = `Field ${activeHomebred[0].name} (homebred) on Day 8 to claim the Golden Egg.`;
        primaryAction = { do: 'continue', label: safePhaseLabel(s) };
      } else if (day < 8) {
        objTitle = curRank === 1 ? `Hold #1 in ${divName(curDiv)}` : `Take #1 in ${divName(curDiv)}`;
        objDetail = `Ranked #${curRank} (Day ${day}/8). Finish #1 and win Day 8 with ${activeHomebred[0].name}.`;
        primaryAction = { do: 'continue', label: safePhaseLabel(s) };
      } else {
        objTitle = 'Close out Crown Fair Day';
        objDetail = `Placed #${curRank} in ${divName(curDiv)}. ` + (goingDown ? `Your farm goes down to ${TIERS[curTierIdx + 1]}. Climb back for another try.` : curRank === 1 ? 'The Golden Egg also needs a homebred to win on Day 8. Stay in Crown and try again.' : 'Stay in Crown and target #1 next season.');
        primaryAction = { do: 'continue', label: safePhaseLabel(s) };
      }
    } else if (phase === 'fair') {
      objTitle = homebredCount === 0 ? 'Hatch your first homebred chick' : `Finish Fair Night (Season ${season})`;
      objDetail = homebredCount === 0
        ? `Pick a pair in the Nest (${safeEggCost(o)} coins). Only homebred birds can win the Golden Egg.`
        : 'Confirm your egg and retirements to launch next season.';
      primaryAction = { do: 'continue', label: 'Open Fair Night' };
    } else if (phase === 'recap') {
      const rep = s.seasonReport;
      const promotedNow = rep && Number.isInteger(rep.div) && Number.isInteger(rep.to) && rep.to < rep.div;
      objTitle = promotedNow || droppedTo ? `Start Season ${season + 1} in ${divName(rep.to)}` : `Start Season ${season + 1}`;
      objDetail = promotedNow ? 'Promotion earned! Open the recap to begin the next tier.' : droppedTo ? 'Your farm goes down this time. Finish in the top 2 to climb back up.' : 'Review your season recap and keep climbing toward Crown.';
      primaryAction = { do: 'continue', label: 'Open Recap' };
    } else {
      const nextTier = TIERS[Math.max(0, curTierIdx - 1)];
      if ((o.played || 0) === 0 && careerWins === 0) {
        objTitle = 'Run your opening race';
        objDetail = `Season ${season} Day ${day} in ${divName(curDiv)}. Finish top 2 to promote to ${nextTier}.`;
      } else if (day === 8) {
        objTitle = curRank <= 2 ? `Seal promotion to ${nextTier}` : `Finish Fair Day in ${divName(curDiv)}`;
        objDetail = curRank <= 2
          ? `Ranked #${curRank} — promotion locked. ${phase === 'yard' || phase === 'lineup' ? 'Race the fair and plan' : 'Plan'} tonight's egg.`
          : goingDown ? `Ranked #${curRank} in ${divName(curDiv)}. Your farm goes down to ${TIERS[curTierIdx + 1]}. Strengthen your flock and climb back in Season ${season + 1}.`
          : `Ranked #${curRank} in ${divName(curDiv)}. Finish Day 8 and strengthen your flock for Season ${season + 1}.`;
      } else if (curRank <= 2) {
        objTitle = `Hold top 2 for ${nextTier}`;
        objDetail = `Ranked #${curRank} in ${divName(curDiv)} (Day ${day}/8). Top 2 promote after Day 7.`;
      } else {
        objTitle = `Climb to top 2 for ${nextTier}`;
        objDetail = `Ranked #${curRank} in ${divName(curDiv)} (Day ${day}/8). Win fixtures to reach the promotion line.`;
      }
      primaryAction = { do: 'continue', label: safePhaseLabel(s) };
    }

    // --- Contextual Next Steps (max 3 crisp, high-signal action cards) ---

    const nextSteps = [];
    const pushStep = step => {
      if (!step || nextSteps.length >= 3) return;
      // No signposts to somewhere that has not opened yet.
      const [act, key] = String(step.do).split(':');
      if (nextSteps.length && C.ui?.s === s && C.ui.shut?.(act, key)) return;
      if (nextSteps.some(x => x.do === step.do && x.title === step.title)) return;
      nextSteps.push(step);
    };

    // 1. Always lead with the immediate primary step
    pushStep({
      tag: hasGoldenEgg ? 'Post-Win Goal' : `Season ${season}, day ${day}`,
      title: objTitle,
      detail: objDetail,
      do: primaryAction.do,
      label: primaryAction.label,
      tone: 'gold'
    });

    // 2. Breeding / roster / economy opportunity
    const spendable = safeSpendable(o);
    const pair = findEligiblePair(s, o);
    const anyDrilled = rosterBirds.some(b => Array.isArray(b.drill) && (b.drill[0] + b.drill[1] + b.drill[2]) > 0);
    const hotRunner = rosterBirds.find(b => (b.run || 0) >= 2);
    const trainable = phase === 'yard' && spendable >= safeDrillCost(o)
      ? rosterBirds.find(b => Array.isArray(b.drill) && (b.drill[0] + b.drill[1] + b.drill[2]) < 3)
      : null;

    // Nothing can be arranged between seasons, so the recap leads on by itself.
    if (phase !== 'recap' && !hasGoldenEgg && homebredCount === 0 && primaryAction.do !== 'visit:nest:0') {
      if (!pair) {
        pushStep({
          tag: 'Breeding',
          title: 'Recruit an unrelated mate',
          detail: 'You need an unrelated Hen & Rooster aged 1–4 to hatch a homebred heir.',
          do: 'visit:market:0',
          label: 'Find egg mates',
          tone: 'green'
        });
      } else if (day >= 6 || phase === 'fair') {
        const survivors = rosterBirds.filter(b => (b.age || 1) < 5 && !b.loan).length;
        const needRoom = survivors >= (o.slots || 3);
        pushStep({
          tag: 'Fair Prep',
          title: needRoom ? 'Free a perch for Fair Night' : 'Save your Fair Night pair',
          detail: needRoom
            ? 'Move an extra racer to Pasture or expand your coop so your chick fits.'
            : `Pair ${pair[0].name} × ${pair[1].name} in the Nest (${safeEggCost(o)} coins).`,
          do: needRoom ? 'desk:1' : 'visit:nest:0',
          label: needRoom ? 'Open Pasture' : 'Open Nest',
          tone: 'green'
        });
      } else if (!anyDrilled && trainable) {
        pushStep({
          tag: 'Breed Recipe',
          title: `Train ${trainable.name} for a special egg`,
          detail: `One drill (${safeDrillCost(o)} coins) equips a Racing Build and unlocks Dragon, Bloom or Frost eggs.`,
          do: 'train:' + trainable.id,
          label: 'Train Reserve',
          tone: 'green'
        });
      }
    }

    // Check newly affordable unlocked farm improvement
    if (nextSteps.length < 3 && Array.isArray(C.projects) && typeof C.installed === 'function' && ['yard', 'sell'].includes(phase)) {
      for (let i = 0; i < C.projects.length; i++) {
        const proj = C.projects[i];
        if (!proj || C.installed(o, i)) continue;
        let ok = false;
        try { ok = typeof proj[4] === 'function' && proj[4](s, o); } catch {}
        if (ok && spendable >= proj[1]) {
          pushStep({
            tag: 'Homestead',
            title: `Build ${proj[0]} (${proj[1]} coins)`,
            detail: proj[3],
            do: 'book:3',
            label: 'Projects',
            tone: 'green'
          });
          break;
        }
      }
    }

    // Active 2+ win streak callout
    if (nextSteps.length < 3 && hotRunner && phase === 'yard') {
      const pot = (C.pots && C.pots[hotRunner.run]) || 0;
      const nextPot = (C.pots && C.pots[hotRunner.run + 1]) || 0;
      pushStep({
        tag: 'Hot Streak',
        title: `${hotRunner.name} has ${hotRunner.run} straight wins`,
        detail: `Bank ${pot} coins before lock or risk the run for ${nextPot} and a 5W gold medal.`,
        do: 'bird:' + hotRunner.id,
        label: 'Inspect Bird',
        tone: 'outline'
      });
    }

    // Close to All-Rounder rosette
    if (nextSteps.length < 3 && closeRosetteBird && day < 8) {
      pushStep({
        tag: 'All-Rounder',
        title: `${closeRosetteBird.bird.name} is 1 heat from a rosette`,
        detail: `Win one ${skillName(closeRosetteBird.missing)} heat this season for the All-Rounder rosette.`,
        do: 'bird:' + closeRosetteBird.bird.id,
        label: 'Inspect Bird',
        tone: 'outline'
      });
    }

    // Season 3 Relay Shield or Olympic events
    if (nextSteps.length < 3 && season >= 3 && phase === 'yard' && day <= 2 && !s.board?.relayDay && spendable >= 55) {
      pushStep({
        tag: 'Season 3+',
        title: 'Relay Shield open through Day 2',
        detail: 'Win with 3 birds and all 3 skills for +8 prestige and a breeding stamp (55 coins).',
        do: 'desk:5',
        label: 'Season Desk',
        tone: 'outline'
      });
    }

    if (nextSteps.length < 3 && phase === 'yard' && (oly.unfinished > 0 || oly.sportsMedaled < 5 && oly.open > 0)) {
      pushStep({
        tag: 'Olympics',
        title: oly.unfinished > 0 ? `Resume ${oly.unfinished} Olympic ${oly.unfinished === 1 ? 'event' : 'events'}` : 'Enter Chicken Olympics',
        detail: oly.unfinished > 0
          ? 'Finish before Day 8 lineup lock to claim prestige and medals.'
          : `${oly.sportsMedaled}/5 events medaled. Costs 1 Pep a bird before lock; league table untouched.`,
        do: 'olympics',
        label: oly.unfinished > 0 ? 'Resume' : 'Olympics',
        tone: 'outline'
      });
    }

    // Standings fallback so there is always a helpful county link
    if (nextSteps.length < 3) {
      pushStep(hasGoldenEgg
        ? {
            tag: 'Dynasty',
            title: 'The Winning Photograph',
            detail: 'See your champion with its family, or start a challenge mode in another slot.',
            do: 'credits',
            label: 'Photo',
            tone: 'outline'
          }
        : {
            tag: 'Standings',
            title: `${divName(curDiv)} · Ranked #${curRank}`,
            detail: `Track promotion lines, tiebreakers and rivals across all 64 farms.`,
            do: 'league:division',
            label: 'Standings',
            tone: 'outline'
          });
    }

    const summary = {
      title: objTitle,
      detail: objDetail,
      earned: earnedCount,
      total: totalCount
    };

    return {
      valid: true,
      stages,
      currentIdx,
      nextSteps,
      badges,
      postWin,
      summary,
      stats: {
        season,
        day,
        phase,
        tier: tierName(curDiv),
        division: divName(curDiv),
        rank: curRank,
        bestTier: TIERS[bestTierIdx],
        hasGoldenEgg,
        homebredCount,
        specialHatchedCount,
        legendaryHatched,
        wealthRank,
        myWorth,
        prestige,
        hallCount,
        projectsBuilt,
        totalProjects,
        cups,
        shields,
        olympicMedals: oly.medals,
        olympicSportsMedaled: oly.sportsMedaled
      }
    };
  }

  // --- Public Summary API ---

  function summary(s) {
    const state = s || ui()?.s || null;
    const res = analyze(state);
    return {
      title: String(res.summary.title),
      detail: String(res.summary.detail),
      earned: res.summary.earned,
      total: res.summary.total
    };
  }

  // --- What rise.js draws: how high the egg is, the flowers and the flock ---

  // Two of your racers watch it come up, a hen and a rooster if you have both,
  // with a chicken you hatched in front. After the win it's the winner's turn.
  function flock(state) {
    const o = state.owners[0];
    const all = state.birds || {};
    const flat = ids => (Array.isArray(ids) ? ids : []).map(id => all[id]).filter(Boolean);
    const birds = [...new Set([...flat(o.roster), ...flat(o.pasture)])];
    const winner = all[o.goldenBird || (o.milestones || state.milestones)?.golden?.bird];
    if (winner) return [winner, ...birds.filter(b => b !== winner)].slice(0, 3);
    const chick = birds.length > 1 ? birds.filter(b => b.breeder === 0).pop() : null;
    const grown = birds.filter(b => b !== chick);
    const first = grown[0];
    const second = grown.find(b => b.sex !== first?.sex) || grown[1];
    const pair = first?.sex === 'R' && second ? [second, first] : [first, second];
    return [...pair, chick || grown.find(b => b !== first && b !== second)].filter(Boolean);
  }

  function sceneOf(data, state) {
    const won = data.stats.hasGoldenEgg;
    return {
      id: [state.seed, state.owners[0].farm].join('|'),
      step: won ? 5 : data.stages.slice(0, 4).filter(st => st.done).length,
      states: data.stages.slice(0, 4).map(st => ({ done: 'done', current: 'now' })[st.status] || 'later'),
      birds: flock(state),
      won
    };
  }

  // --- Dialog HTML Rendering ---

  const restingStep = data => data.stats.hasGoldenEgg ? data.stages.length - 1 : data.currentIdx;

  function renderTabs(data) {
    const postDone = data.postWin.filter(g => g.done).length;
    const tabs = [
      { id: 'road', label: 'Road', meta: `${data.stages.filter(x => x.status === 'done').length}/${data.stages.length}` },
      { id: 'badges', label: 'Badges', meta: `${data.summary.earned}/${data.summary.total}` },
      { id: 'beyond', label: 'Beyond', meta: `${postDone}/${data.postWin.length}` }
    ];
    return `<div class="jrnNav" role="tablist" aria-label="Career journal sections">${tabs.map(t => {
      const active = viewState.tab === t.id;
      return `<button type="button" role="tab" id="jrn-tab-${t.id}" aria-selected="${active}" aria-controls="jrn-panel-${t.id}" tabindex="${active ? '0' : '-1'}" data-journey-tab="${t.id}" class="${active ? 'current' : ''}"><span>${esc(t.label)}</span> <small>${esc(t.meta)}</small></button>`;
    }).join('')}</div>`;
  }

  function renderRoadTab(data) {
    const won = data.stats.hasGoldenEgg;
    const rest = restingStep(data);
    const selIdx = Number.isInteger(viewState.selectedStep) && data.stages[viewState.selectedStep] ? viewState.selectedStep : rest;
    const selected = data.stages[selIdx];
    const [goal, ...others] = data.nextSteps;

    const steps = data.stages.map((st, idx) => {
      const active = idx === selIdx;
      const note = st.status === 'done' ? 'Done' : st.status !== 'current' ? '' : st.relegated ? 'Climb back' : 'You’re here';
      return `<button type="button" class="egStep is-${st.status}${active ? ' is-selected' : ''}${idx === 4 ? ' egSun' : ''}" data-journey-step="${idx}" aria-pressed="${active}" aria-label="${esc(`${st.label}. ${note || 'Still ahead'}. ${st.detail}`)}"><span class="egTag"><b>${esc(st.label)}</b>${note ? `<small>${note}</small>` : ''}</span></button>`;
    }).join('');

    // The step you are on shows what to do next. Any other says what it takes.
    const now = selIdx === data.currentIdx && !won && goal;
    const main = now
      ? { title: goal.title, detail: goal.detail, button: `<button type="button" class="gold" data-do="${esc(goal.do)}">${esc(goal.label)}</button>` }
      : selIdx === 4 && won
        ? { title: 'The Golden Egg is yours', detail: selected.detail, button: `<button type="button" class="gold" data-do="${esc(selected.action.do)}">${esc(selected.action.label)}</button>` }
        : { title: selected.label, detail: selected.detail, button: selected.action ? door(selected.action, 'outline') : '' };
    const side = (won ? [goal, ...others] : others).slice(0, 2).map(step => `<section class="egNext">
        <div><b>${esc(step.title)}</b><span>${esc(step.detail)}</span></div>
        <button type="button" class="outline" data-do="${esc(step.do)}">${esc(step.label)}</button>
      </section>`).join('');

    return `<div id="jrn-panel-road" role="tabpanel" aria-labelledby="jrn-tab-road">
      <div role="group" aria-label="Golden Egg milestones">${steps}</div>
      <div class="egFoot" role="group" aria-label="Next steps">
        <section class="egGoal"><div><b>${esc(main.title)}</b><span>${esc(main.detail)}</span></div>${main.button}</section>
        ${side}
      </div>
    </div>`;
  }

  function renderBadgesTab(data) {
    const earned = data.summary.earned;
    const total = data.summary.total;
    const pct = Math.round((earned / Math.max(1, total)) * 100);
    const filters = [
      { id: 'all', label: `All (${total})` },
      { id: 'earned', label: `Earned (${earned})` },
      { id: 'open', label: `Open (${total - earned})` }
    ];
    const shown = data.badges.filter(b =>
      viewState.filter === 'earned' ? b.earned : viewState.filter === 'open' ? !b.earned : true
    );

    const gridHtml = shown.length
      ? `<div class="jrnBadgeGrid">${shown.map(b => `<article class="jrnBadgeCard ${b.earned ? 'is-earned' : 'is-open'}">
          <div class="jrnBadgeFrame">${badgeArt(b.id, b.earned)}</div>
          <div class="jrnBadgeBody">
            <div class="jrnBadgeTop">
              <strong>${esc(b.name)}</strong>
              <span class="jrnBadgePill">${b.earned ? 'Earned' : 'Open'}</span>
            </div>
            <small class="jrnBadgeDesc">${esc(b.desc)}</small>
            <div class="jrnBadgeFoot">
              <span class="jrnBadgeProg">${esc(b.progress)}</span>
              ${b.action && (!b.earned || b.id === 'golden-egg') ? door(b.action, 'link jrnBadgeLink', ' →') : ''}
            </div>
          </div>
        </article>`).join('')}</div>`
      : `<div class="jrnEmpty"><strong>${viewState.filter === 'earned' ? 'No badges earned yet' : 'Every career badge earned!'}</strong><small>${viewState.filter === 'earned' ? 'Race, breed and climb tiers to fill your badge board.' : 'Explore post-win goals in the Beyond tab.'}</small></div>`;

    return `<div id="jrn-panel-badges" class="jrnPane egSheet" role="tabpanel" aria-labelledby="jrn-tab-badges">
      <div class="jrnMeterBar">
        <div class="jrnMeterHead">
          <strong>Badges · ${earned}/${total}</strong>
          <small>${pct}% complete</small>
        </div>
        <div class="jrnTrack" aria-hidden="true"><i style="width:${pct}%"></i></div>
      </div>
      <div class="jrnFilters" role="group" aria-label="Filter career badges">
        ${filters.map(f => `<button type="button" class="jrnFilterBtn${viewState.filter === f.id ? ' is-active' : ''}" data-journey-filter="${f.id}" aria-pressed="${viewState.filter === f.id}">${esc(f.label)}</button>`).join('')}
      </div>
      ${gridHtml}
    </div>`;
  }

  function renderBeyondTab(data) {
    const doneCount = data.postWin.filter(g => g.done).length;
    const banner = data.stats.hasGoldenEgg
      ? `<div class="jrnCrownBanner is-won">
          <div class="jrnBadgeFrame">${badgeArt('golden-egg', true)}</div>
          <div>
            <strong>Golden Egg Dynasty Active</strong>
            <small>Chase county-wide mastery below, or start Struggling Coop, Ironman or Crown Survival in another slot.</small>
          </div>
        </div>`
      : `<div class="jrnCrownBanner">
          <div class="jrnBadgeFrame">${badgeArt('golden-egg', false)}</div>
          <div>
            <strong>Beyond the Golden Egg</strong>
            <small>Your career continues after winning Crown. Progress toward these ${data.postWin.length} mastery goals counts from Day 1.</small>
          </div>
        </div>`;

    const cards = data.postWin.map(g => `<article class="jrnBadgeCard ${g.done ? 'is-earned' : 'is-open'}">
      <div class="jrnBadgeFrame">${badgeArt(g.id, g.done)}</div>
      <div class="jrnBadgeBody">
        <div class="jrnBadgeTop">
          <strong>${esc(g.name)}</strong>
          <span class="jrnBadgePill">${g.done ? 'Complete' : 'Goal'}</span>
        </div>
        <small class="jrnBadgeDesc">${esc(g.desc)}</small>
        <div class="jrnBadgeFoot">
          <span class="jrnBadgeProg">${esc(g.progress)}</span>
          ${door(g.action, 'link jrnBadgeLink', ' →')}
        </div>
      </div>
    </article>`).join('');

    const footerActions = data.stats.hasGoldenEgg
      ? `<div class="jrnBeyondFoot">
          <button type="button" class="gold" data-do="credits">Winning Photograph</button>
          <button type="button" class="outline" data-do="podium">View Podium</button>
          <button type="button" class="outline" data-do="settings">New Career Mode</button>
        </div>`
      : `<div class="jrnBeyondFoot">
          <button type="button" class="outline" data-do="book:1">Breed Codex (${data.stats.specialHatchedCount}/15)</button>
          <button type="button" class="outline" data-do="olympics">Chicken Olympics</button>
          <button type="button" class="outline" data-do="league:wealth">Wealth #${data.stats.wealthRank}</button>
        </div>`;

    return `<div id="jrn-panel-beyond" class="jrnPane egSheet" role="tabpanel" aria-labelledby="jrn-tab-beyond">
      ${banner}
      <div class="jrnSectionHead">
        <h3>Mastery Goals · ${doneCount} / ${data.postWin.length}</h3>
        <small>Permanent career tracking</small>
      </div>
      <div class="jrnBadgeGrid">${cards}</div>
      ${footerActions}
    </div>`;
  }

  // A button, or the day its place opens.
  function door(action, cls, tail = '') {
    const [act, key] = String(action.do).split(':'), shut = C.ui?.shut?.(act, key);
    return shut ? `<small class="jrnShut">${esc(shut)}</small>` : `<button type="button" class="${cls}" data-do="${esc(action.do)}">${esc(action.label)}${tail}</button>`;
  }

  function renderBody(data) {
    const { season, day } = data.stats;
    const pane = viewState.tab === 'badges'
      ? renderBadgesTab(data)
      : viewState.tab === 'beyond'
        ? renderBeyondTab(data)
        : renderRoadTab(data);
    return `<section class="ctlJourney" data-tab="${viewState.tab}" aria-label="Road to the Golden Egg career journal">
      <canvas class="egScene" aria-hidden="true"></canvas>
      <div class="egTitle" aria-hidden="true"><b>Road to the Golden Egg</b><span>Season ${season}, day ${day}</span></div>
      ${renderTabs(data)}
      ${pane}
    </section>`;
  }

  // --- Internal Dialog Binding (tabs, keyboard arrows, road stops, filters) ---

  function bindDialog(root, state) {
    if (!root || typeof root.querySelector !== 'function') return;
    const shell = root.querySelector('.ctlJourney');
    if (!shell || typeof shell.addEventListener !== 'function') return;
    C.rise?.show(shell, sceneOf(analyze(state), state));

    const refresh = focusSel => {
      const data = analyze(state);
      shell.outerHTML = renderBody(data);
      const nextShell = root.querySelector('.ctlJourney');
      bindDialog(root, state);
      if (focusSel && nextShell && typeof nextShell.querySelector === 'function') {
        const target = nextShell.querySelector(focusSel);
        if (target && typeof target.focus === 'function') {
          try { target.focus({ preventScroll: true }); } catch { target.focus(); }
        }
      }
      const msg = viewState.tab === 'badges'
        ? `Career badges, ${data.summary.earned} of ${data.summary.total} earned`
        : viewState.tab === 'beyond'
          ? `Post-win goals, ${data.postWin.filter(g => g.done).length} of ${data.postWin.length} complete`
          : `Road to the Golden Egg, ${data.summary.title}`;
      try { C.a11y?.announce?.(msg); } catch {}
    };

    shell.addEventListener('click', e => {
      const target = e.target && typeof e.target.closest === 'function' ? e.target : null;
      if (!target) return;

      const tabBtn = target.closest('[data-journey-tab]');
      if (tabBtn) {
        const nextTab = tabBtn.getAttribute('data-journey-tab');
        if (['road', 'badges', 'beyond'].includes(nextTab) && nextTab !== viewState.tab) {
          viewState.tab = nextTab;
          refresh(`[data-journey-tab="${nextTab}"]`);
        }
        return;
      }

      const stepBtn = target.closest('[data-journey-step]');
      if (stepBtn) {
        const idx = Number(stepBtn.getAttribute('data-journey-step'));
        if (Number.isInteger(idx) && idx >= 0 && idx < 5) {
          viewState.selectedStep = idx;
          refresh(`[data-journey-step="${idx}"]`);
        }
        return;
      }

      const filterBtn = target.closest('[data-journey-filter]');
      if (filterBtn) {
        const f = filterBtn.getAttribute('data-journey-filter');
        if (['all', 'earned', 'open'].includes(f) && f !== viewState.filter) {
          viewState.filter = f;
          refresh(`[data-journey-filter="${f}"]`);
        }
      }
    });

    shell.addEventListener('keydown', e => {
      if (!e || !e.target || typeof e.target.closest !== 'function') return;

      const tabBtn = e.target.closest('[data-journey-tab]');
      if (tabBtn) {
        const order = ['road', 'badges', 'beyond'];
        const cur = order.indexOf(tabBtn.getAttribute('data-journey-tab'));
        if (cur < 0) return;

        let next = cur;
        if (e.key === 'ArrowRight') next = (cur + 1) % order.length;
        else if (e.key === 'ArrowLeft') next = (cur + order.length - 1) % order.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = order.length - 1;
        else return;

        if (typeof e.preventDefault === 'function') e.preventDefault();
        viewState.tab = order[next];
        refresh(`[data-journey-tab="${order[next]}"]`);
        return;
      }

      const stepBtn = e.target.closest('[data-journey-step]');
      if (stepBtn) {
        const cur = Number(stepBtn.getAttribute('data-journey-step'));
        if (!Number.isInteger(cur) || cur < 0 || cur > 4) return;

        let next = cur;
        if (e.key === 'ArrowRight') next = (cur + 1) % 5;
        else if (e.key === 'ArrowLeft') next = (cur + 4) % 5;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = 4;
        else return;

        if (typeof e.preventDefault === 'function') e.preventDefault();
        viewState.selectedStep = next;
        refresh(`[data-journey-step="${next}"]`);
      }
    });
  }

  // --- Public Open API ---

  function open(arg) {
    const U = ui();
    const opts = arg && typeof arg === 'object' ? arg : {};
    const state = opts.state || U?.s || null;
    if (!state) return false;

    const reqTab = typeof arg === 'string' ? arg : opts.tab;
    if (reqTab && ['road', 'badges', 'beyond'].includes(reqTab)) {
      viewState.tab = reqTab;
    } else if (!reqTab) {
      viewState.tab = 'road';
    }
    if (opts.filter && ['all', 'earned', 'open'].includes(opts.filter)) {
      viewState.filter = opts.filter;
    } else {
      viewState.filter = 'all';
    }

    const data = analyze(state);
    viewState.selectedStep = null;

    if (!U || typeof U.dialog !== 'function') return data;

    U.dialog('Road to the Golden Egg', renderBody(data));

    const popup = typeof document !== 'undefined' && typeof document.getElementById === 'function'
      ? document.getElementById('popup')
      : null;
    if (popup) bindDialog(popup, state);

    try { C.a11y?.announce?.(`Road to the Golden Egg. ${data.summary.title}. ${data.summary.earned} of ${data.summary.total} badges earned.`); } catch {}
    return data;
  }

  C.journey = {
    open,
    summary,
    analyze,
    badgeArt
  };
})();
