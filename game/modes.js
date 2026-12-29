// Alternate career starts, scarf color picker, and deterministic Daily Cup themes.
// Standard mode leaves C.create() byte-for-byte untouched.
(() => {
'use strict';
const C = globalThis.CTL = globalThis.CTL || {};

function esc(x) {
  return String(x ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// Exact 8 team scarf palettes from game/pixels.js teams[] array (mid, shade, light stops).
const SCARF_COLORS = Object.freeze([
  Object.freeze({ index: 0, name: 'Harbor Teal',  hex: '#0998b7', shade: '#15516c', light: '#38d4d1' }),
  Object.freeze({ index: 1, name: 'Crimson',      hex: '#e63e4e', shade: '#ad173e', light: '#ff7857' }),
  Object.freeze({ index: 2, name: 'Meadow Green', hex: '#21a86b', shade: '#0f6046', light: '#6add8c' }),
  Object.freeze({ index: 3, name: 'Plum',         hex: '#9e44b9', shade: '#692c7a', light: '#d97ef0' }),
  Object.freeze({ index: 4, name: 'Sunset Amber', hex: '#e76f23', shade: '#ad441c', light: '#ffb74c' }),
  Object.freeze({ index: 5, name: 'Cobalt Sky',   hex: '#425fce', shade: '#343984', light: '#6caefa' }),
  Object.freeze({ index: 6, name: 'Berry Rose',   hex: '#d04e7b', shade: '#9b315e', light: '#fa89a0' }),
  Object.freeze({ index: 7, name: 'Seafoam Sage', hex: '#469b93', shade: '#2c6777', light: '#7bcbc0' })
]);

const starts = Object.freeze([
  Object.freeze({
    id: 'standard',
    label: 'Founding Farm',
    short: 'Standard',
    tier: 'Backyard',
    coins: 320,
    noHatchery: false,
    summary: 'Classic Backyard start with 320 coins and Mabel & Barnaby.'
  }),
  Object.freeze({
    id: 'struggling',
    label: 'Struggling Coop',
    short: 'Rebuild',
    tier: 'Market',
    coins: 215,
    noHatchery: false,
    summary: 'Market tier, 215 coins, two age-3 veterans, and a co-op loan bird.'
  }),
  Object.freeze({
    id: 'ironman',
    label: "Breeder's Ironman",
    short: 'Ironman',
    tier: 'Backyard',
    coins: 320,
    noHatchery: true,
    summary: 'Fixed-price Hatchery closed. Grow strictly via auctions and breeding.'
  }),
  Object.freeze({
    id: 'crown',
    label: 'Crown Survival',
    short: 'Crown',
    tier: 'Crown',
    coins: 340,
    noHatchery: false,
    summary: 'Crown tier start with 340 coins and two drilled age-2/1 contenders.'
  })
]);

const START_MAP = Object.freeze(Object.fromEntries(starts.map(m => [m.id, m])));

function getStart(mode) {
  return START_MAP[mode] || START_MAP.standard;
}

function allowsHatchery(s) {
  return !s || s.mode !== 'ironman';
}

// Swap owner 0 with another owner in targetDiv across divisions, schedule, and fixtures
// without touching any RNG keys or breaking division/fixture pairing invariants.
function swapOwnerDiv(s, targetDiv) {
  const me = s.owners[0];
  const oldDiv = me.div;
  if (oldDiv === targetDiv) return;
  const oldIdx = s.divisions[oldDiv].indexOf(0);
  if (oldIdx < 0) return;
  const swapId = s.divisions[targetDiv][oldIdx];
  if (swapId === undefined || swapId === 0) return;

  s.divisions[oldDiv][oldIdx] = swapId;
  s.divisions[targetDiv][oldIdx] = 0;
  me.div = targetDiv;
  s.owners[swapId].div = oldDiv;

  const swapPair = f => {
    if (f.a === 0) f.a = swapId;
    else if (f.a === swapId) f.a = 0;
    if (f.b === 0) f.b = swapId;
    else if (f.b === swapId) f.b = 0;
  };
  for (let d = 0; d < s.schedule.length; d++) {
    const dayList = s.schedule[d];
    for (let i = 0; i < dayList.length; i++) swapPair(dayList[i]);
  }
  // s.fixtures shares object references with s.schedule[0] on day 1; guard against double-swap.
  if (s.fixtures !== s.schedule[0]) {
    for (let i = 0; i < s.fixtures.length; i++) swapPair(s.fixtures[i]);
  }
  suitOpening(s);
  refreshOpeningNews(s);
}

// The division you were moved to may open on a day that suits neither starter.
// Trade that day's course for the first later one that does, for all eight farms.
function suitOpening(s) {
  const div = s.owners[0].div, mine = f => s.owners[f.a].div === div;
  const from = s.schedule.findIndex(day => C.suitsStarter(day.find(mine).course));
  if (from < 1) return;
  const days = [[...s.schedule[0], ...s.fixtures], s.schedule[from]].map(day => day.filter(mine));
  const [opening, later] = days.map(day => day[0].course);
  days[0].forEach(f => { f.course = later; });
  days[1].forEach(f => { f.course = opening; });
}

function refreshOpeningNews(s) {
  if (!Array.isArray(s.news) || typeof C.matchOf !== 'function' || typeof C.opponent !== 'function') return;
  const match = C.matchOf(s.fixtures);
  if (!match) return;
  const r = s.owners[C.opponent(match)];
  const bird = r && s.birds[r.roster[0]];
  const c = C.courses[match.course];
  if (!r || !bird || !c) return;
  const event = s.season + '/1/';
  const wish = s.news.find(n => n.id === event + 'wish');
  if (wish) {
    wish.owner = r.id;
    wish.title = r.farm + ' scout the market';
    wish.text = r.name + ' favors ' + C.skills[r.favorite] + '. The first auction opens after day two.';
  }
  const opener = s.news.find(n => n.id === event + 'opener');
  if (opener) {
    opener.owner = r.id;
    opener.title = s.season === 1 ? 'Opening day at the fair' : 'Season ' + s.season + ' starts in ' + C.division(r.div);
    opener.text = r.farm + ' face ' + s.owners[0].farm + ' in the ' + c.name + '. Watch ' + bird.name + ' with ' + C.total(bird, r.favorite) + ' ' + C.skills[r.favorite] + '.';
  }
}

// Mutates freshly created state s ONLY when mode !== 'standard'.
// Leaves standard careers 100% byte-for-byte identical to C.create().
function applyStart(s, mode) {
  if (!s || !mode || mode === 'standard') return s;
  if (!START_MAP[mode]) return s;

  const me = s.owners[0];
  s.mode = mode;

  if (mode === 'struggling') {
    const targetDiv = 4 + (me.div % 2); // Market A (4) or B (5)
    swapOwnerDiv(s, targetDiv);
    me.coins = 215;
    s.openCoins = 215;
    for (let i = 0; i < me.roster.length; i++) {
      const b = s.birds[me.roster[i]];
      if (b && !b.loan) b.age = 3;
    }
    if (typeof C.spawn === 'function' && me.roster.length < me.slots) {
      C.spawn(s, 0, 'loan', 'mode-struggling-loan');
    }
  } else if (mode === 'ironman') {
    // Same Backyard tier & 320 coins; Hatchery disabled via allowsHatchery(s).
    s.openCoins = me.coins;
  } else if (mode === 'crown') {
    const targetDiv = me.div % 2; // Crown A (0) or B (1)
    swapOwnerDiv(s, targetDiv);
    me.coins = 340;
    s.openCoins = 340;
    // Two competitive age-2/1 starters with legal base stats (2..8, sum 15) and matching drills.
    const hen = me.roster.map(id => s.birds[id]).find(b => b && b.sex === 'H');
    const roo = me.roster.map(id => s.birds[id]).find(b => b && b.sex === 'R');
    if (hen) {
      hen.age = 2;
      hen.base = [7, 4, 4];
      hen.drill = [1, 0, 0];
      delete hen.knack;
      hen.build = 1;
    }
    if (roo) {
      roo.age = 1;
      roo.base = [4, 4, 7];
      roo.drill = [0, 0, 1];
      delete roo.knack;
      roo.build = 3;
    }
  }

  return s;
}

function modeBadge(s) {
  const mode = s && s.mode;
  if (!mode || mode === 'standard' || !START_MAP[mode]) return '';
  const info = START_MAP[mode];
  return `<span class="ctl-mode-badge ctl-mode-${esc(mode)}" title="${esc(info.summary)}">${esc(info.short)}</span>`;
}

// 8-color team scarf radio picker matching game/pixels.js teams[] exactly.
function scarfPicker(owner) {
  const current = ((owner && owner.scarf != null ? owner.scarf : owner && owner.id) || 0) & 7;
  const items = SCARF_COLORS.map(c => {
    const checked = c.index === current ? ' checked' : '';
    const style = `--scarf-main:${c.hex};--scarf-shade:${c.shade};--scarf-light:${c.light}`;
    return `<label class="ctl-scarf-opt" style="${style}" title="${esc(c.name)}">
      <input type="radio" name="scarf" value="${c.index}"${checked} aria-label="${esc(c.name)} scarf">
      <span class="ctl-scarf-swatch" aria-hidden="true"></span>
      <span class="ctl-scarf-name">${esc(c.name)}</span>
    </label>`;
  }).join('');
  return `<fieldset class="ctl-scarf-picker" aria-label="Team scarf color">
    <legend>Team scarf</legend>
    <div class="ctl-scarf-grid">${items}</div>
  </fieldset>`;
}

// Pure deterministic theme label + 1-line tip derived from a Daily Cup's 3 course indices.
// Never touches RNG or CTL1 replay codes.
function cupTheme(courses) {
  const list = Array.isArray(courses) ? courses : [];
  const defs = (C.courses || []);
  const groundCounts = { Dry: 0, Mud: 0, Neutral: 0 };
  const skillCounts = [0, 0, 0];
  let valid = 0;

  for (let i = 0; i < list.length; i++) {
    const c = defs[list[i]];
    if (!c) continue;
    valid++;
    if (groundCounts[c.ground] !== undefined) groundCounts[c.ground]++;
    if (Array.isArray(c.heats)) {
      for (let h = 0; h < c.heats.length; h++) {
        const k = c.heats[h];
        if (k >= 0 && k <= 2) skillCounts[k]++;
      }
    }
  }

  if (!valid) {
    return {
      id: 'gauntlet',
      label: 'County Gauntlet',
      tip: 'Bring a balanced trio ready for mixed turf and all three skills.',
      groundMix: groundCounts,
      skillCounts
    };
  }

  const maxSkill = Math.max(skillCounts[0], skillCounts[1], skillCounts[2]);
  const topSkill = skillCounts.indexOf(maxSkill);
  // One skill has more heats than either of the others.
  const leads = skillCounts.filter(n => n === maxSkill).length === 1;
  const skillTip = (maxSkill >= 5 ? 'Flair decides most heats.' : 'Flair has more heats than any other skill.') + ' Save your best Flair bird for a course that asks for it twice.';

  if (skillCounts[2] >= 5) {
    return {
      id: 'flair-showcase',
      label: 'Flair Showcase',
      tip: skillTip,
      groundMix: groundCounts,
      skillCounts
    };
  }
  if (skillCounts[1] >= 5) {
    return {
      id: 'forage-trial',
      label: 'Forage Circuit',
      tip: 'Forage decides most heats. Keep your best forager fresh for them.',
      groundMix: groundCounts,
      skillCounts
    };
  }
  if (groundCounts.Dry === valid) {
    return {
      id: 'dry-sprint',
      label: 'Dry Sprint',
      tip: 'Dry ground all the way. Check which birds like it before you pick.',
      groundMix: groundCounts,
      skillCounts
    };
  }
  if (groundCounts.Mud === valid) {
    return {
      id: 'mud-classic',
      label: 'Mud Classic',
      tip: 'Mud all the way. Check which birds like it before you pick.',
      groundMix: groundCounts,
      skillCounts
    };
  }
  if (skillCounts[2] >= 4 && topSkill === 2 && leads && groundCounts.Mud >= 1) {
    return {
      id: 'flair-showcase',
      label: 'Flair Showcase',
      tip: skillTip,
      groundMix: groundCounts,
      skillCounts
    };
  }
  if (groundCounts.Neutral >= 2 || (groundCounts.Dry >= 1 && groundCounts.Mud >= 1 && groundCounts.Neutral >= 1)) {
    return {
      id: 'county-gauntlet',
      label: 'County Gauntlet',
      tip: 'The ground changes from race to race. Share the work and match each bird to its course.',
      groundMix: groundCounts,
      skillCounts
    };
  }
  if (groundCounts.Mud >= 2) {
    return {
      id: 'mud-classic',
      label: 'Mud Classic',
      tip: 'Two muddy tracks. Check which birds like mud before you pick.',
      groundMix: groundCounts,
      skillCounts
    };
  }
  if (groundCounts.Dry >= 2 && topSkill === 0 && leads) {
    return {
      id: 'dry-sprint',
      label: 'Dry Sprint',
      tip: 'Fast dry tracks favor Dash. Save the whistle for a close heat.',
      groundMix: groundCounts,
      skillCounts
    };
  }
  if (groundCounts.Dry >= 2 && topSkill === 1 && leads) {
    return {
      id: 'forage-trial',
      label: 'Forage Circuit',
      tip: 'Dry tracks that ask for Forage. Keep your best forager fresh for them.',
      groundMix: groundCounts,
      skillCounts
    };
  }
  return {
    id: 'county-gauntlet',
    label: 'County Gauntlet',
    tip: 'Three different tests. Match each bird to its best ground and skill.',
    groundMix: groundCounts,
    skillCounts
  };
}

C.modes = {
  starts,
  scarfColors: SCARF_COLORS,
  getStart,
  allowsHatchery,
  applyStart,
  modeBadge,
  scarfPicker,
  cupTheme
};
})();
