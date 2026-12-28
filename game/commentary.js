// Chicken League • deterministic trait-aware race commentary & auction banter.
// Pure & read-only; never consumes league RNG keys or mutates saved state.
(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const QUIRKS = ['Mudlark', 'Roadrunner', 'Rooter', 'Crumb Counter', 'Splash Queen', 'Sunbather'];
  const SKILLS = ['Dash', 'Forage', 'Flair'];
  const STYLES = ['Tactician', 'Streak chaser', 'Breeder', 'Dealer', 'Collector', 'Thrifty'];
  const SIGNATURES = [
    '', 'Afterburn', 'Wildflower Trail', 'Ice Spires', 'Chain Lightning', 'Rebirth',
    'Spirit Train', 'Overdrive', 'Riptide', 'Refraction', 'Night Flight', 'Spore Sprint',
    'Star Map', 'Double Take', 'Comet Tail', 'Totality'
  ];
  const SIGNAL_NAMES = ['Whistle', 'Sprint', 'Pace', 'Focus', 'Counter', 'Signature'];

  function esc(x) {
    if (C.ui?.esc) return C.ui.esc(x);
    return String(x ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function hash32(...parts) {
    const str = JSON.stringify(parts);
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    }
    return h >>> 0;
  }

  function pick(list, seedHash, salt) {
    return list[hash32(seedHash, salt) % list.length];
  }

  function skillName(i) {
    return C.skills?.[i] || SKILLS[i] || 'Dash';
  }

  function sigName(bird) {
    const id = bird?.breed || 0;
    if (id < 1 || id > 15) return '';
    return C.signatures?.[id] || SIGNATURES[id] || '';
  }

  function moodOf(bird) {
    if (!bird) return '';
    if (C.mood) return C.mood(bird);
    const log = bird.habits || '';
    let lead = '', most = 1;
    for (let i = log.length - 1; i >= 0; i--) {
      const n = log.split(log[i]).length - 1;
      if (n > most) { most = n; lead = log[i]; }
    }
    return lead;
  }

  function quirkDetail(bird, skill, ground) {
    if (!bird || !Number.isInteger(bird.quirk) || bird.quirk < 0 || bird.quirk > 5) return null;
    if (ground !== 'Dry' && ground !== 'Mud') return null;
    if (Math.floor(bird.quirk / 2) !== skill) return null;
    const bonus = (bird.quirk % 2 === 0) === (ground === 'Mud');
    return { name: QUIRKS[bird.quirk], bonus };
  }

  function buildDetail(bird, skill) {
    if (!bird || !bird.build) return null;
    const pep = bird.pep ?? 4;
    if (bird.build === 1 && skill === 0 && pep >= 3) return 'Sprinter';
    if (bird.build === 2 && skill === 1) return 'Forager';
    if (bird.build === 3 && skill === 2) return 'Showbird';
    return null;
  }

  function moodDetail(bird, skill, called) {
    const m = moodOf(bird);
    if (m === 'W' && called) return 'Bold';
    if (m === 'C' && !called) return 'Patient';
    if (m === 'D' && skill === 1 && (bird?.pep ?? 4) === 4) return 'Curious';
    return null;
  }

  function activeSignalIndex(heat, callIdx, sigIdx) {
    if (callIdx !== heat) return -1;
    return Number.isInteger(sigIdx) && sigIdx >= 0 && sigIdx < SIGNAL_NAMES.length ? sigIdx : 0;
  }

  const matched = ctx => 'Counter +' + (C.callRules?.[ctx.rules || C.RULES]?.counter[0] ?? 9);

  function signalLabel(sigIdx, rivalCalledSameHeat) {
    if (sigIdx < 0) return '';
    if (sigIdx === 4 && rivalCalledSameHeat) return matched({});
    return C.signals?.[sigIdx]?.[0] || SIGNAL_NAMES[sigIdx] || 'Whistle';
  }

  function beat(ctx = {}) {
    const heat = Number.isInteger(ctx.heat) ? ctx.heat : 0;
    const skill = Number.isInteger(ctx.skill) ? ctx.skill : 0;
    const ground = ctx.ground || 'Neutral';
    const beatLabel = ctx.beatLabel || `Heat ${heat + 1}`;
    const a = ctx.a || {};
    const b = ctx.b || {};
    const winnerLane = ctx.winnerLane === 1 ? 1 : 0;
    const winBird = winnerLane ? b : a;
    const loseBird = winnerLane ? a : b;
    const nameA = a.name || 'Lane 1';
    const nameB = b.name || 'Lane 2';
    const winName = winnerLane ? nameB : nameA;
    const loseName = winnerLane ? nameA : nameB;

    const sigAName = ctx.sigA ? sigName(a) : '';
    const sigBName = ctx.sigB ? sigName(b) : '';
    const effSigB = ctx.rivalSignal != null && ctx.rivalSignal > 0 ? ctx.rivalSignal : ctx.signalB;
    const callA = Number.isInteger(ctx.callA) ? ctx.callA : -1;
    const callB = Number.isInteger(ctx.callB) ? ctx.callB : -1;
    const actA = activeSignalIndex(heat, callA, ctx.signalA);
    const actB = activeSignalIndex(heat, callB, effSigB);

    const h = hash32(ctx.seed ?? 0, heat, ctx.roll ?? 0, nameA, nameB, winnerLane, ground, skill);
    const parts = [];

    // 1. Lead action: dual signature collision, matched Counter, single signature, or beat label
    if (sigAName && sigBName) {
      parts.push(`${esc(sigAName)} collides with ${esc(sigBName)} on ${esc(beatLabel)}!`);
    } else if (actA === 4 && actB >= 0) {
      parts.push(`${esc(nameA)} lands ${matched(ctx)} against ${esc(nameB)}'s ${esc(signalLabel(actB, true))} on ${esc(beatLabel)}!`);
    } else if (actB === 4 && actA >= 0) {
      parts.push(`${esc(nameB)} lands ${matched(ctx)} against ${esc(nameA)}'s ${esc(signalLabel(actA, true))} on ${esc(beatLabel)}!`);
    } else if (sigAName) {
      parts.push(`${esc(nameA)} ignites ${esc(sigAName)} through ${esc(beatLabel)}!`);
    } else if (sigBName) {
      parts.push(`${esc(nameB)} ignites ${esc(sigBName)} through ${esc(beatLabel)}!`);
    } else if (actA > 0) {
      parts.push(`${esc(nameA)} calls ${esc(signalLabel(actA, actB >= 0))} on ${esc(beatLabel)}.`);
    } else if (actB > 0) {
      parts.push(`${esc(nameB)} calls ${esc(signalLabel(actB, actA >= 0))} on ${esc(beatLabel)}.`);
    } else {
      const opener = pick([
        `${esc(beatLabel)} (${esc(skillName(skill))})`,
        `Through ${esc(beatLabel)}`,
        `Into ${esc(beatLabel)}`
      ], h, 'open');
      parts.push(`${opener}, ${esc(winName)} takes the edge over ${esc(loseName)}.`);
    }

    // 2. Grounded trait clauses (strictly real matching traits only!)
    const clauses = [];
    for (const [bird, nm, called] of [[winBird, winName, winnerLane ? actB >= 0 : actA >= 0], [loseBird, loseName, winnerLane ? actA >= 0 : actB >= 0]]) {
      const q = quirkDetail(bird, skill, ground);
      if (q) {
        clauses.push(q.bonus
          ? `${esc(nm)}'s ${esc(q.name)} loves the ${esc(ground.toLowerCase())}`
          : `${esc(nm)}'s ${esc(q.name)} fights the ${esc(ground.toLowerCase())}`);
      }
      const bd = buildDetail(bird, skill);
      if (bd) clauses.push(`${esc(bd)} ${esc(nm)} leans into ${esc(skillName(skill))}`);
      const md = moodDetail(bird, skill, called);
      if (md) clauses.push(`${esc(md)} tempo from ${esc(nm)}`);
    }

    if (clauses.length) {
      parts.push(clauses.slice(0, 2).join('; ') + '.');
    }

    // 3. Ensure winner is clear when lead line was a clash/call
    if (sigAName || sigBName || actA > 0 || actB > 0) {
      parts.push(`${esc(winName)} claims the heat.`);
    }

    return parts.join(' ');
  }

  function outbidBanter(lot, rivalOwner, myMax) {
    const o = rivalOwner || { name: 'Rival', farm: 'County barn', style: 0 };
    const idx = Number.isInteger(o.style) && o.style >= 0 && o.style < STYLES.length ? o.style : 0;
    const price = Math.max(0, Number(lot?.price || 0));
    const maxVal = Math.max(0, Number(myMax || 0));
    const margin = Math.max(0, price - maxVal);
    const birdLabel = lot?.name || lot?.birdName || (lot?.bird != null ? 'B' + String(lot.bird).padStart(3, '0') : 'the lot');
    const marginText = margin > 0 ? `${margin} over your ${maxVal} cap` : `holding at ${price} coins`;

    const lines = [
      `Planned down to the last coin — ${birdLabel} clears at ${price} (${marginText}).`,
      `Had to keep the momentum rolling! Took ${birdLabel} for ${price} (${marginText}).`,
      `Worth every coin for our breeding barn — ${birdLabel} sells at ${price} (${marginText}).`,
      `Sharp bidding! ${birdLabel} books to our ledger at ${price} (${marginText}).`,
      `Could not pass up those colors — ${birdLabel} goes for ${price} (${marginText}).`,
      `Priced tight and fair: ${birdLabel} settles at ${price} (${marginText}).`
    ];
    const speaker = `${esc(o.name || 'Rival')} (${esc(o.farm || STYLES[idx])})`;
    return `${speaker}: “${esc(lines[idx])}”`;
  }

  C.commentary = {
    beat,
    outbidBanter
  };
})();
