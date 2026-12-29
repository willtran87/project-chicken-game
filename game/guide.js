// Contextual Season-1 coaching, one-time milestones, and target-breed tracking.
// All dismissal & tracking preferences live strictly in U.prefs (localStorage).
// Never mutates career state U.s and never touches C.int RNG keys.
(() => {
'use strict';
const C = globalThis.CTL = globalThis.CTL || {};

function ui() { return C.ui || null; }
function esc(x) {
  return String(x ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
function getPrefs() {
  const U = ui();
  return U && U.prefs ? U.prefs : null;
}
function savePrefs() {
  const U = ui();
  if (U && typeof U.savePrefs === 'function') U.savePrefs();
}
function skillName(i) {
  return (C.skills && C.skills[i]) || ['Dash', 'Forage', 'Flair'][i] || '';
}
function breedInfo(id) {
  return C.breeds && C.breeds[id] ? C.breeds[id] : null;
}
// A note is news to every farm once.
function forFarm(key) {
  const farm = thisFarm();
  return farm ? farm + ':' + key : key;
}
function isDismissed(key) {
  const p = getPrefs();
  if (!p || !p.milestoneOff) return false;
  // Notes put away before farms were told apart stay away everywhere.
  const names = [key, forFarm(key)];
  if (Array.isArray(p.milestoneOff)) return names.some(k => p.milestoneOff.includes(k));
  if (typeof p.milestoneOff === 'object') return names.some(k => p.milestoneOff[k]);
  return false;
}
function dismissMilestone(key) {
  const p = getPrefs();
  if (!p || !key) return false;
  key = forFarm(key);
  if (Array.isArray(p.milestoneOff)) {
    p.milestoneOff = p.milestoneOff.slice(-90);
    if (!p.milestoneOff.includes(key)) p.milestoneOff.push(key);
  } else if (p.milestoneOff && typeof p.milestoneOff === 'object') {
    p.milestoneOff[key] = true;
  } else {
    p.milestoneOff = [key];
  }
  savePrefs();
  return true;
}
function dismissGuide() {
  const p = getPrefs();
  if (!p) return false;
  p.guideOff = true;
  savePrefs();
  return true;
}

// A pin belongs to the farm it was made on. Preferences are shared by every slot.
function thisFarm() {
  const U = ui();
  return U && U.s ? U.slot + '/' + U.s.seed : null;
}
function tracked() {
  const p = getPrefs(), farm = thisFarm();
  if (!p || (farm && p.trackedFor && p.trackedFor !== farm)) return null;
  const id = p.trackedBreed;
  const max = C.breeds ? C.breeds.length - 1 : 15;
  return Number.isInteger(id) && id >= 1 && id <= max ? id : null;
}
function setTracked(breedId) {
  const max = C.breeds ? C.breeds.length - 1 : 15;
  const val = Number.isInteger(breedId) && breedId >= 1 && breedId <= max ? breedId : null;
  const p = getPrefs();
  if (p) {
    p.trackedBreed = val;
    p.trackedFor = val && thisFarm();
    savePrefs();
  }
  return val;
}

function doubledSkillFor(s) {
  if (!s || !Array.isArray(s.fixtures) || typeof C.matchOf !== 'function' || !Array.isArray(C.courses)) {
    return null;
  }
  const f = C.matchOf(s.fixtures);
  const c = f && C.courses[f.course];
  if (!c || !Array.isArray(c.heats)) return null;
  const counts = [0, 0, 0];
  for (let i = 0; i < c.heats.length; i++) counts[c.heats[i]]++;
  const idx = counts.findIndex(n => n >= 2);
  return idx >= 0 ? { skill: idx, name: skillName(idx), course: c.name, ground: c.ground } : { skill: -1, name: '', course: c.name, ground: c.ground };
}

function coachStep(s) {
  const d = s.day;
  const phase = s.phase;
  const dbl = doubledSkillFor(s);
  const courseNote = dbl && dbl.skill >= 0
    ? `${dbl.course} runs two ${dbl.name} heats (${dbl.ground}).`
    : dbl ? `${dbl.course} tests all three skills.` : '';

  if (d === 1) {
    if (phase === 'lineup') {
      return {
        tag: 'Day 1 · Live Call',
        title: 'Pick your opening whistle',
        body: 'Whistle a heat (+6) if you want the edge for 3 Pep, or Coast to save stamina for Day 2.'
      };
    }
    if (phase === 'results') {
      return {
        tag: 'Day 1 · Post-Match',
        title: 'Check the heat breakdown',
        body: 'See which heat decided the match, then advance to Day 2 for the first auction.'
      };
    }
    return {
      tag: 'Day 1 · First Race',
      title: dbl && dbl.skill >= 0 ? `Two ${dbl.name} heats` : 'Pick a rested bird',
      body: `${courseNote} Select a bird to see its starting skill for each heat. Keep 3 Pep for a whistle. You can also drill a reserve to unlock a Build and start a breed recipe.`
    };
  }
  if (d === 2) {
    if (phase === 'sell' || phase === 'bid' || phase === 'receipt') {
      return {
        tag: 'Day 2 · First Auction',
        title: 'Check egg mates before you bid',
        body: 'The first market is open! Keep two days of feed in reserve and sort by Egg mates to find birds that open new breeding lines.'
      };
    }
    if (phase === 'lineup') {
      return {
        tag: 'Day 2 · Hold & Counter',
        title: 'Hold to read the rival call',
        body: 'With 3+ Pep you can Hold a heat first, watch whether your rival whistles, and answer with Counter (+9 on a match).'
      };
    }
    return {
      tag: 'Day 2 · Auction Day',
      title: 'Plan for live calls and egg mates',
      body: 'Save 3+ Pep for live Hold/Counter decisions today. After results, the County Auction opens with its first lots.'
    };
  }
  if (d >= 3 && d <= 7) {
    if (phase === 'sell' || phase === 'bid' || phase === 'receipt') {
      return {
        tag: `Day ${d} · Market`,
        title: 'Upgrade or bank feed coin',
        body: 'Spot a missing breed lineage or sell an extra bird while keeping at least two days of feed coin safe.'
      };
    }
    if (d === 7) {
      return {
        tag: 'Day 7 · Fair Eve',
        title: 'Prepare your Fair Night pair',
        body: 'Check Farm book → Types and pin a breed target. Tomorrow brings the Day 8 finale, final auction, and Fair Night egg.'
      };
    }
    return {
      tag: `Day ${d} · Mid-Season`,
      title: 'Chase All-Rounder & Desk shifts',
      body: 'Win one heat each in Dash, Forage, and Flair for an All-Rounder rosette. Assign a reserve on Farm desk → Today for extra coin or care.'
    };
  }
  // Day 8
  if (phase === 'fair') {
    return {
      tag: 'Day 8 · Fair Night',
      title: 'Hatch your next generation',
      body: 'Pick your hen and rooster pair and choose an unlocked special egg type. Retiring age-3+ birds frees perches for the chick.'
    };
  }
  if (phase === 'recap') {
    return {
      tag: 'Day 8 · Season Recap',
      title: s.seasonReport?.chick ? 'Open Season 2 with your new chick' : 'On to Season 2',
      body: 'Review promotion, titles and earnings, then begin the next county season.'
    };
  }
  return {
    tag: 'Day 8 · Fair Day',
    title: 'Fair Night plans',
    body: (['yard', 'lineup'].includes(phase) ? 'Race the County Medley finale, browse' : 'Browse')+' the Day 8 auction, and set your pairing tonight to hatch a Season 2 chick.'
  };
}

function banner(s) {
  if (!s || s.season > 1) return '';
  const p = getPrefs();
  if (p && p.guideOff) return '';
  const step = coachStep(s);
  const trackId = tracked();
  const trackNote = trackId && breedInfo(trackId)
    ? (() => {
        const need = neededSkills(s, trackId);
        const label = breedInfo(trackId)[0];
        const msg = need.length ? drillText(trackId, need) : 'Skill recipe ready';
        return `<div class="ctl-guide-track"><span>Pinned: <b>${esc(label)}</b> · ${esc(msg)}</span></div>`;
      })()
    : '';
  return `<details class="ctl-guide-card" aria-label="Season 1 Coach">
    <summary class="ctl-guide-head">
      <span class="ctl-guide-tag">${esc(step.tag)}</span>
      <strong class="ctl-guide-title">${esc(step.title)}</strong>
      <span class="ctl-guide-chevron" aria-hidden="true">▾</span>
    </summary>
    <div class="ctl-guide-body">
      <p>${esc(step.body)}</p>
      ${trackNote}
      <div class="ctl-guide-actions">
        <button type="button" class="link" data-do="journey">Road to the Golden Egg</button>
        <button type="button" class="ctl-guide-dismiss" data-do="guideDismiss">Hide coach</button>
      </div>
    </div>
  </details>`;
}

function flockBirds(s) {
  const o = s && s.owners && s.owners[0];
  if (!o || !s.birds) return [];
  const ids = [...(o.roster || []), ...(o.pasture || [])];
  const seen = new Set();
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    if (seen.has(id)) continue;
    seen.add(id);
    const b = s.birds[id];
    if (b && !b.loan && b.age >= 1 && b.age <= 4) out.push(b);
  }
  return out;
}

function areRelated(a, b) {
  if (!a || !b || a.id === b.id) return true;
  const pa = Array.isArray(a.parents) ? a.parents : [];
  const pb = Array.isArray(b.parents) ? b.parents : [];
  if (pa.includes(b.id) || pb.includes(a.id)) return true;
  return pa.some(id => id > 0 && pb.includes(id));
}

function eligiblePairs(s) {
  const pool = flockBirds(s);
  const hens = pool.filter(b => b.sex === 'H');
  const roos = pool.filter(b => b.sex === 'R');
  const pairs = [];
  for (let i = 0; i < hens.length; i++) {
    for (let j = 0; j < roos.length; j++) {
      if (!areRelated(hens[i], roos[j])) pairs.push([hens[i], roos[j]]);
    }
  }
  return pairs;
}

function advancedUnlockedBreed(s) {
  if (!s || typeof C.eggTypes !== 'function') return null;
  const found = new Set();
  const pairs = eligiblePairs(s);
  for (let i = 0; i < pairs.length; i++) {
    const types = C.eggTypes(pairs[i][0], pairs[i][1]);
    for (let j = 0; j < types.length; j++) {
      // What you have hatched before is no news.
      if (types[j] >= 4 && breedInfo(types[j]) && !s.discoveries?.[types[j]]) found.add(types[j]);
    }
  }
  const sorted = [...found].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; i++) {
    const id = sorted[i];
    if (!isDismissed('breed-' + id)) return id;
  }
  return null;
}

function milestoneBanner(s) {
  if (!s) return '';
  if (s.season >= 3 && s.season <= 4 && !isDismissed('season3-desk')) {
    return `<aside class="ctl-milestone" role="status" aria-label="Season 3 unlocked">
      <div class="ctl-milestone-copy">
        <span class="ctl-milestone-tag">Season 3 Unlocked</span>
        <strong>Season investments are open at the Farm desk</strong>
        <p>${s.season === 3 && s.day <= 2 ? 'Enter the <b>Relay Shield</b> by Day 2, heal' : 'Enter the <b>Relay Shield</b> on Day 1 or 2 of a season, heal'} tired racers at the <b>Sports clinic</b>, or breed a retiree with a <b>Heritage egg</b>.</p>
      </div>
      <div class="ctl-milestone-actions">
        <button type="button" class="ctl-guide-btn" data-do="desk:5">Open Season investments</button>
        <button type="button" class="ctl-guide-dismiss" data-do="milestoneDismiss:season3-desk">Got it</button>
      </div>
    </aside>`;
  }
  const adv = advancedUnlockedBreed(s);
  if (adv != null) {
    const info = breedInfo(adv);
    const key = 'breed-' + adv;
    return `<aside class="ctl-milestone ctl-milestone-breed" role="status" aria-label="Advanced breed unlocked">
      <div class="ctl-milestone-copy">
        <span class="ctl-milestone-tag">New Recipe Unlocked</span>
        <strong>${esc(info[0])} egg is now available!</strong>
        <p>${esc(info[1])}</p>
      </div>
      <div class="ctl-milestone-actions">
        ${trackControl(adv)}
        <button type="button" class="ctl-guide-dismiss" data-do="milestoneDismiss:${key}">Got it</button>
      </div>
    </aside>`;
  }
  return '';
}

function missingForPair(a, b, breedId) {
  const d = [0, 1, 2].map(i => (a?.drill?.[i] || 0) + (b?.drill?.[i] || 0));
  const hasAny = n => (a && a.breed === n) || (b && b.breed === n);
  const pairReady = typeof C.eggTypes === 'function' && a && b && C.eggTypes(a, b).includes(breedId);
  if (pairReady) return [];

  switch (breedId) {
    case 1: return d[0] ? [] : [0];
    case 2: return d[1] ? [] : [1];
    case 3: return d[2] ? [] : [2];
    case 4: {
      const trained = d.filter(Boolean).length;
      if (trained >= 2) return [];
      return [0, 1, 2].filter(i => !d[i]);
    }
    case 5: return []; // Special parent + All-Rounder rosette
    case 6: return [0, 2].filter(i => !d[i]);
    case 7: {
      const maxD = Math.max(d[0], d[1], d[2]);
      if (maxD >= 2) return [];
      if (maxD === 1) return [0, 1, 2].filter(i => d[i] === 1);
      return [0, 1, 2];
    }
    case 8: return [1, 2].filter(i => !d[i]);
    case 9: return d[2] ? [] : [2];
    case 10: return d[0] ? [] : [0];
    case 11: return d[1] ? [] : [1];
    case 12: return []; // Storm parent + All-Rounder rosette
    case 13: return []; // Two distinct special parents
    case 14: return [0, 1, 2].filter(i => !d[i]);
    case 15: return []; // Phoenix + Vampire + All-Rounder rosette
    default: return [];
  }
}

// Storm takes any two skills and Clockwork the same skill twice, so for those
// the list holds choices. Every other recipe needs all of its list.
function drillText(breedId, need) {
  const either = need.map(skillName).join(' or ');
  if (breedId === 4) return need.length > 2 ? 'Drill any two skills' : `Drill ${either}`;
  if (breedId === 7) return need.length > 2 ? 'Drill one skill twice' : `Drill ${either} again`;
  return `Drill ${need.map(skillName).join(' + ')}`;
}

function breedParentFilter(breedId) {
  switch (breedId) {
    case 4: return b => !!b.breed;
    case 9: return b => b.breed === 3;
    case 10: return b => b.breed === 6;
    case 11: return b => b.breed === 2;
    case 14: return b => b.breed === 1 || b.breed === 12;
    default: return null;
  }
}

// Returns array of drill skill indices (0..2) that progress the player's current flock
// toward unlocking breedId's recipe (matching game/dynasty.js eggTypes/breeds).
function neededSkills(s, breedId) {
  if (!Number.isInteger(breedId) || breedId < 1 || breedId >= (C.breeds ? C.breeds.length : 16)) {
    return [];
  }
  if ([5, 12, 13, 15].includes(breedId)) return [];
  if (!s || !s.owners || !s.owners[0] || !s.birds) {
    return missingForPair({ drill: [0, 0, 0] }, { drill: [0, 0, 0] }, breedId);
  }
  const pairs = eligiblePairs(s);
  if (!pairs.length) {
    const pool = flockBirds(s);
    if (pool.length === 0) return missingForPair({ drill: [0, 0, 0] }, { drill: [0, 0, 0] }, breedId);
    const agg = [0, 0, 0];
    let hasBreed = false;
    for (const b of pool) {
      for (let i = 0; i < 3; i++) agg[i] += (b.drill?.[i] || 0);
      if (b.breed) hasBreed = true;
    }
    return missingForPair({ drill: agg, breed: hasBreed ? pool.find(b => b.breed).breed : 0 }, { drill: [0, 0, 0] }, breedId);
  }
  // If any eligible pair already unlocks this breed, no further drill is needed.
  for (let i = 0; i < pairs.length; i++) {
    if (typeof C.eggTypes === 'function' && C.eggTypes(pairs[i][0], pairs[i][1]).includes(breedId)) {
      return [];
    }
  }
  // Prefer pairs that already satisfy parent breed requirements (if applicable).
  const reqParent = breedParentFilter(breedId);
  const preferred = reqParent
    ? pairs.filter(([a, b]) => reqParent(a) || reqParent(b))
    : pairs;
  const candidates = preferred.length ? preferred : pairs;

  let best = null;
  for (let i = 0; i < candidates.length; i++) {
    const miss = missingForPair(candidates[i][0], candidates[i][1], breedId);
    if (best === null || miss.length < best.length) {
      best = miss;
      if (best.length === 0) return [];
    }
  }
  return best || [];
}

function trackControl(breedId) {
  const max = C.breeds ? C.breeds.length - 1 : 15;
  if (!Number.isInteger(breedId) || breedId < 1 || breedId > max) return '';
  const active = tracked() === breedId;
  const name = breedInfo(breedId)?.[0] || `Breed #${breedId}`;
  return `<button type="button" class="ctl-track-btn${active ? ' is-tracked' : ''}" data-do="trackBreed:${breedId}" aria-pressed="${active}" aria-label="${active ? 'Unpin' : 'Pin'} ${esc(name)} target">${active ? '★ Pinned' : '☆ Pin'}</button>`;
}

C.guide = {
  banner,
  milestoneBanner,
  tracked,
  setTracked,
  neededSkills,
  drillText,
  trackControl,
  dismissGuide,
  dismissMilestone
};
})();
