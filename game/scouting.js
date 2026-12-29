// Rival scouting report: authentic public form, roster-grounded course profile,
// past meetings/reunions, and yard matchup comparison. Strictly read-only:
// never mutates game state, never calls league RNG, and never reads private AI plans.
(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const SKILL_NAMES = ['Dash', 'Forage', 'Flair'];
  const STYLE_NAMES = ['Tactician', 'Streak chaser', 'Breeder', 'Dealer', 'Collector', 'Thrifty'];
  const STYLE_NOTES = [
    'Saves course specialists for tomorrow and guards narrow table leads.',
    'Pushes winning streaks and is willing to race tired legs.',
    'Protects an eligible breeding pair and keeps a spare perch ready.',
    'Lists trained surplus stock and looks for auction bargains.',
    'Values rare plumage and storied runners at auction.',
    'Rotates lean, banks streaks early, and guards feed cash.'
  ];
  const QUIRK_NAMES = ['Mudlark', 'Roadrunner', 'Rooter', 'Crumb Counter', 'Splash Queen', 'Sunbather'];
  const TIER_NAMES = ['Crown', 'County', 'Market', 'Backyard'];
  const COURSE_SHORT = [
    'Bean Stall', 'Worm Derby', 'Puddle Parade', 'Cider Cup',
    'Seed Detect.', 'Lantern Revue', 'County Medley'
  ];

  // Matches game/art.js crest palettes so scouting banners & charts share each farm's colors.
  const FARM_PALETTES = Object.freeze([
    Object.freeze({ pri: '#b83a2a', sec: '#8c271b', acc: '#f2bf49', lit: '#fff5d6' }),
    Object.freeze({ pri: '#2f6d4f', sec: '#1f4f38', acc: '#f2c14e', lit: '#fbf3dc' }),
    Object.freeze({ pri: '#2b5d8a', sec: '#1d4163', acc: '#f4c450', lit: '#f6f2e6' }),
    Object.freeze({ pri: '#b56f18', sec: '#8a500d', acc: '#ffd452', lit: '#fff7db' }),
    Object.freeze({ pri: '#6e3b68', sec: '#4e264a', acc: '#efb94d', lit: '#faf0e6' }),
    Object.freeze({ pri: '#247378', sec: '#175257', acc: '#eb7050', lit: '#f7f1e0' }),
    Object.freeze({ pri: '#a64d2b', sec: '#7b341a', acc: '#9ac489', lit: '#fbf4e2' }),
    Object.freeze({ pri: '#3d4c7a', sec: '#283459', acc: '#e88066', lit: '#f9f2e3' })
  ]);

  const TABS = Object.freeze([
    Object.freeze({ id: 'matchup', label: 'Matchup' }),
    Object.freeze({ id: 'patterns', label: 'Form & Habits' }),
    Object.freeze({ id: 'courses', label: 'Courses & series' })
  ]);

  // --- Safe browser + Node helpers ---

  const ui = () => C.ui || {};
  const getState = sOpt => sOpt || ui().s || null;

  function esc(x) {
    if (ui().esc) return ui().esc(x);
    return String(x ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function icon(name, size = 16, cl = '') {
    if (ui().icon) return ui().icon(name, size, cl);
    if (C.hudSymbol) return C.hudSymbol(name, size, cl);
    return '';
  }

  function skillIcon(i, size = 15) {
    if (ui().skillIcon) return ui().skillIcon(i, size);
    return icon(['wind', 'wheat', 'sparkles'][i] || 'star', size, 'skill' + i);
  }

  function skillName(i) {
    return (C.skills && C.skills[i]) || SKILL_NAMES[i] || '';
  }

  function styleName(i) {
    const idx = Number.isInteger(i) && i >= 0 && i < STYLE_NAMES.length ? i : 0;
    return (C.styles && C.styles[idx]) || STYLE_NAMES[idx];
  }

  function quirkName(b) {
    return QUIRK_NAMES[b?.quirk] || 'Classic';
  }

  function breedName(b) {
    const idx = b?.breed || 0;
    return (C.breeds && C.breeds[idx] && C.breeds[idx][0]) || 'Classic';
  }

  function buildName(b) {
    const idx = b?.build || 0;
    return (C.builds && C.builds[idx] && C.builds[idx][0]) || 'Natural';
  }

  function moodName(b) {
    if (typeof C.mood !== 'function') return '';
    const key = C.mood(b);
    return key && C.moods?.[key]?.[0] ? C.moods[key][0] : '';
  }

  function divName(d) {
    if (!Number.isInteger(d) || d < 0) return 'County';
    if (typeof C.division === 'function') return C.division(d);
    const t = TIER_NAMES[Math.floor(d / 2)] || 'Backyard';
    return t + ' ' + (d % 2 ? 'B' : 'A');
  }

  function tierName(d) {
    if (!Number.isInteger(d) || d < 0) return 'County';
    if (typeof C.tier === 'function') return C.tier(d);
    return TIER_NAMES[Math.floor(d / 2)] || 'Backyard';
  }

  function band(b) {
    return 'B' + String(b?.id ?? 0).padStart(3, '0');
  }

  function totalSkill(b, i) {
    if (typeof C.total === 'function') return C.total(b, i);
    return (b?.base?.[i] || 0) + (b?.drill?.[i] || 0);
  }

  function effSkill(b, skillIdx, ground, heatIdx, foe) {
    if (typeof C.skill === 'function') {
      return C.skill(b, skillIdx, ground, heatIdx, -1, -1, foe);
    }
    const q = b?.quirk || 0;
    const mod = ground === 'Neutral' || Math.floor(q / 2) !== skillIdx
      ? 0
      : ((q % 2 === 0) === (ground === 'Mud') ? 1 : -1);
    const tired = (b?.pep ?? 4) < 2 ? -1 : 0;
    return totalSkill(b, skillIdx) + mod + tired;
  }

  function resistsFatigue(b) {
    if (typeof C.resistsFatigue === 'function') return C.resistsFatigue(b);
    return b?.breed === 5 || b?.breed === 15;
  }

  function restingGain(b) {
    if (typeof C.resting === 'function') return C.resting(b);
    return 2 + Number(b?.build === 2 && b?.pep === 0) + Number(b?.breed === 8);
  }

  function quirkDelta(b, ground) {
    const sk = Math.floor((b?.quirk || 0) / 2);
    if (ground === 'Neutral') return { skill: sk, delta: 0 };
    const likesMud = ((b?.quirk || 0) % 2) === 0;
    return { skill: sk, delta: (likesMud === (ground === 'Mud')) ? 1 : -1 };
  }

  function teamPalette(ownerId, ownerOpt) {
    const id = Number(ownerId);
    if (id === 0 && ownerOpt && Number.isInteger(ownerOpt.scarf) && C.modes?.scarfColors?.[ownerOpt.scarf]) {
      const sc = C.modes.scarfColors[ownerOpt.scarf];
      return { pri: sc.hex, sec: sc.shade, acc: sc.light, lit: '#fff8e3' };
    }
    const crestId = id === 0 && ownerOpt && Number.isInteger(ownerOpt.crest) && ownerOpt.crest > 0
      ? ownerOpt.crest
      : (Number.isFinite(id) && id >= 0 ? Math.trunc(id) : 0);
    const norm = ((crestId % 64) + 64) % 64;
    return FARM_PALETTES[(norm * 3) % FARM_PALETTES.length];
  }

  function crestMarkup(s, id) {
    if (id == null || id < 0) return '<span class="crest scCrestFallback" aria-hidden="true">H</span>';
    if (typeof C.crest === 'function') {
      const cid = id === 0 && s?.owners?.[0]?.crest ? s.owners[0].crest : id;
      return `<span class="crest">${C.crest(cid)}</span>`;
    }
    const p = teamPalette(id, s?.owners?.[id]);
    const ch = (s?.owners?.[id]?.farm || '?').slice(0, 1);
    return `<span class="crest scCrestFallback" style="background:${p.pri};border-color:${p.sec};color:${p.lit}" aria-hidden="true">${esc(ch)}</span>`;
  }

  function birdPic(b, flip = false) {
    if (!b) return '<div class="portrait scPortraitFallback" aria-hidden="true">?</div>';
    if (ui().birdPic && typeof C.chicken === 'function') return ui().birdPic(b, flip);
    const tone = b.mist === 2 ? 4 : (b.color || 0);
    return `<div class="portrait tone${tone} scPortraitFallback" aria-hidden="true"><span>${esc((b.name || '?').slice(0, 1))}</span></div>`;
  }

  function pepPips(n) {
    const clamped = Math.max(0, Math.min(4, Number(n) || 0));
    return `<span class="pips" aria-label="${clamped} of 4 Pep">${[0, 1, 2, 3].map(i => `<i class="${i < clamped ? 'lit' : ''}"></i>`).join('')}</span>`;
  }

  function coin(n) {
    if (ui().coin) return ui().coin(n);
    return `<span class="coinval"><span class="coin" aria-hidden="true">¢</span>${n == null ? '' : Number(n).toLocaleString('en-US')}</span>`;
  }

  function btn(action, body, cl = '', disabled = false, title = '', extra = '') {
    const tAttr = title ? ` aria-label="${esc(title)}" title="${esc(title)}"` : '';
    return `<button type="button" data-do="${esc(action)}" class="${esc(cl)}"${disabled ? ' disabled' : ''}${tAttr}${extra}>${body}</button>`;
  }

  function groundIconName(ground) {
    return ground === 'Dry' ? 'sun' : ground === 'Mud' ? 'cloud-rain' : 'star';
  }

  function doubledSkill(course) {
    const heats = course?.heats;
    if (!Array.isArray(heats) || heats.length < 3) return -1;
    if (heats[0] === heats[1] || heats[0] === heats[2]) return heats[0];
    if (heats[1] === heats[2]) return heats[1];
    return -1;
  }

  function signed(n) {
    return n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0';
  }

  function birdNameFromMatch(s, m, side) {
    const bid = side ? m.y : m.x;
    return (Array.isArray(m.names) && m.names[side]) || s?.birds?.[bid]?.name || 'A past bird';
  }

  function farmName(s, id) {
    if (id == null || id < 0) return 'Hatchery';
    return s?.owners?.[id]?.farm || ('Farm #' + id);
  }

  // --- Rival resolution ---

  function findTodayFixture(s) {
    if (!s || !Array.isArray(s.fixtures)) return null;
    if (typeof C.matchOf === 'function') return C.matchOf(s.fixtures, 0) || null;
    return s.fixtures.find(m => m && (m.a === 0 || m.b === 0)) || null;
  }

  function fixtureOpponent(fx, id = 0) {
    if (!fx) return null;
    return fx.a === id ? fx.b : fx.b === id ? fx.a : null;
  }

  function findNextScheduledMeeting(s, oppId) {
    if (!s || !Array.isArray(s.schedule) || !Number.isInteger(oppId) || oppId <= 0) return null;
    const startIdx = Math.max(0, (s.day || 1)); // s.day is 1-based; schedule[s.day] is tomorrow
    for (let d = startIdx; d < s.schedule.length; d++) {
      const round = s.schedule[d];
      if (!Array.isArray(round)) continue;
      const fx = round.find(m => m && ((m.a === 0 && m.b === oppId) || (m.a === oppId && m.b === 0)));
      if (fx) return { day: d + 1, course: fx.course, fixture: fx };
    }
    return null;
  }

  function resolveRival(s, ownerId) {
    if (!s || !Array.isArray(s.owners) || !s.owners.length) {
      return { ok: false, reason: 'no-state', id: null };
    }
    const todayFx = findTodayFixture(s);
    const todayOppId = fixtureOpponent(todayFx, 0);

    const useDefault = ownerId === undefined || ownerId === null || ownerId === '' ||
      Number.isNaN(Number(ownerId)) || Number(ownerId) === 0;

    if (useDefault) {
      if (Number.isInteger(todayOppId) && todayOppId > 0 && s.owners[todayOppId]) {
        return { ok: true, id: todayOppId, defaulted: true, todayFx, todayOppId };
      }
      // Fallback: next scheduled opponent in season schedule, else first simulated farm.
      if (Array.isArray(s.schedule)) {
        for (let d = Math.max(0, (s.day || 1) - 1); d < s.schedule.length; d++) {
          const round = s.schedule[d];
          const fx = Array.isArray(round) ? round.find(m => m && (m.a === 0 || m.b === 0)) : null;
          const opp = fixtureOpponent(fx, 0);
          if (Number.isInteger(opp) && opp > 0 && s.owners[opp]) {
            return { ok: true, id: opp, defaulted: true, todayFx, todayOppId };
          }
        }
      }
      const firstSim = s.owners.find(o => o && o.id > 0);
      if (firstSim) return { ok: true, id: firstSim.id, defaulted: true, todayFx, todayOppId };
      return { ok: false, reason: 'no-rival', id: null, todayFx, todayOppId };
    }

    const parsed = Number(ownerId);
    if (!Number.isInteger(parsed) || parsed <= 0 || !s.owners[parsed]) {
      return { ok: false, reason: 'unknown-rival', id: null, requestedId: ownerId, todayFx, todayOppId };
    }
    return { ok: true, id: parsed, defaulted: false, todayFx, todayOppId };
  }

  // --- Pure read-only scouting analysis ---

  function computeFormAndPatterns(s, rival) {
    const id = rival.id;
    const allMatches = Array.isArray(s.matches) ? s.matches : [];
    const rivalMatches = allMatches
      .filter(m => m && (m.a === id || m.b === id) && Array.isArray(m.heats))
      .sort((a, b) => (a.season - b.season) || (a.day - b.day));

    const recent = [];
    let whistleCount = 0;
    let coastCount = 0;
    let whistleEligibleCount = 0;
    const whistleByHeat = [0, 0, 0];
    const signalsMap = new Map();
    let tiredStarts = 0;
    let energyLogged = 0;
    const usageMap = new Map();
    const groundRec = { Dry: { w: 0, l: 0 }, Mud: { w: 0, l: 0 }, Neutral: { w: 0, l: 0 } };
    const skillRec = [0, 1, 2].map(sk => ({ skill: sk, name: skillName(sk), w: 0, l: 0 }));

    let seasonWins = 0;
    let seasonLosses = 0;
    let seasonHeatsWon = 0;
    let seasonHeatsLost = 0;

    for (const m of rivalMatches) {
      const side = m.a === id ? 0 : 1;
      const oppId = side ? m.a : m.b;
      const won = m.winner === id;
      const scoreFor = side ? (3 - m.score) : m.score;
      const scoreAgainst = 3 - scoreFor;
      const call = side ? m.wb : m.wa;
      const birdId = side ? m.y : m.x;
      const birdName = birdNameFromMatch(s, m, side);
      const course = C.courses?.[m.course] || { name: 'Course', ground: 'Neutral', heats: [0, 1, 2] };

      if (m.season === s.season && m.day <= 7) {
        if (won) seasonWins++;
        else seasonLosses++;
        seasonHeatsWon += scoreFor;
        seasonHeatsLost += scoreAgainst;
      }

      if (call >= 0 && call <= 2) {
        whistleCount++;
        whistleByHeat[call]++;
      } else {
        coastCount++;
      }

      if (Array.isArray(m.energy) && typeof m.energy[side] === 'number') {
        energyLogged++;
        if (m.energy[side] >= 3) whistleEligibleCount++;
        if (m.energy[side] < 2) tiredStarts++;
      } else {
        whistleEligibleCount++;
      }

      // Only read committed public signal logged on a completed match against human.
      if ((m.a === 0 || m.b === 0) && m.rivalSignal > 0 && call >= 0) {
        const sigName = C.signals?.[m.rivalSignal]?.[0] || ('Signal #' + m.rivalSignal);
        signalsMap.set(sigName, (signalsMap.get(sigName) || 0) + 1);
      }

      if (!usageMap.has(birdId)) {
        usageMap.set(birdId, { birdId, name: birdName, starts: 0, wins: 0, active: (rival.roster || []).includes(birdId) });
      }
      const u = usageMap.get(birdId);
      u.starts++;
      if (won) u.wins++;

      const gBucket = groundRec[course.ground];
      if (gBucket) {
        if (won) gBucket.w++;
        else gBucket.l++;
      }
      if (Array.isArray(course.heats)) {
        for (let h = 0; h < Math.min(3, m.heats.length, course.heats.length); h++) {
          const sk = course.heats[h];
          if (skillRec[sk]) {
            if (m.heats[h] === id) skillRec[sk].w++;
            else skillRec[sk].l++;
          }
        }
      }

      recent.push({
        matchId: m.id,
        season: m.season,
        day: m.day,
        course: m.course,
        courseName: course.name,
        courseShort: COURSE_SHORT[m.course] || course.name,
        ground: course.ground,
        won,
        scoreFor,
        scoreAgainst,
        birdId,
        birdName,
        oppId,
        oppFarm: farmName(s, oppId),
        whistled: call >= 0,
        whistleHeat: call,
        isFinal: m.rank === 1,
        watchable: Boolean(m.id && (typeof C.recordFor === 'function' ? C.recordFor(s, m.id) : true))
      });
    }

    const last6 = recent.slice(-6);
    const totalLogged = rivalMatches.length;

    // Streak summary from recent public results
    let streakKind = null;
    let streakLen = 0;
    for (let i = last6.length - 1; i >= 0; i--) {
      if (streakKind === null) {
        streakKind = last6[i].won ? 'W' : 'L';
        streakLen = 1;
      } else if ((last6[i].won ? 'W' : 'L') === streakKind) {
        streakLen++;
      } else {
        break;
      }
    }
    const recentWins = last6.filter(x => x.won).length;
    const recentLosses = last6.length - recentWins;
    const formNote = !last6.length
      ? 'No completed races yet'
      : streakLen >= 2
        ? (streakKind === 'W' ? `Won ${streakLen} straight` : `${streakLen}-match skid`)
        : `Last ${last6.length}: ${recentWins}W–${recentLosses}L`;

    const maxHeatVal = Math.max(...whistleByHeat);
    const topHeats = maxHeatVal > 0
      ? [0, 1, 2].filter(h => whistleByHeat[h] === maxHeatVal)
      : [];
    const favoriteHeat = topHeats.length === 1 ? topHeats[0] : -1;

    const usage = [...usageMap.values()].sort((a, b) => b.starts - a.starts || b.wins - a.wins || a.birdId - b.birdId);
    const signalsObserved = [...signalsMap.entries()].map(([name, count]) => ({ name, count }));

    // Recent public auction activity
    const marketLog = Array.isArray(s.marketLog) ? s.marketLog : [];
    const recentAuctions = marketLog
      .filter(t => t && (t.winner === id || t.seller === id))
      .slice(0, 3)
      .map(t => ({
        birdId: t.bird,
        birdName: t.name || s.birds?.[t.bird]?.name || 'A past bird',
        action: t.winner === id ? 'Bought' : 'Sold',
        price: t.price || 0,
        otherId: t.winner === id ? t.seller : t.winner,
        otherFarm: farmName(s, t.winner === id ? t.seller : t.winner),
        season: t.season,
        day: t.day
      }));

    // Grounded plain-English pattern takeaways (strictly from public history + style)
    const takeaways = [];
    if (totalLogged === 0) {
      takeaways.push(`${styleName(rival.style)} farm favoring ${skillName(rival.favorite)}. Watch their opening lineup on the track.`);
    } else {
      if (whistleCount === 0) {
        takeaways.push(`Coasted in all ${totalLogged} logged ${totalLogged === 1 ? 'race' : 'races'} — rarely spends extra Pep.`);
      } else if (whistleCount * 3 >= totalLogged * 2) {
        const heatTxt = favoriteHeat >= 0 ? `, leaning on Heat ${favoriteHeat + 1}` : '';
        takeaways.push(`Aggressive on the whistle (${whistleCount} of ${totalLogged} races${heatTxt}).`);
      } else {
        const heatTxt = favoriteHeat >= 0 ? ` — favors Heat ${favoriteHeat + 1} when calling` : '';
        takeaways.push(`Selective whistle use (${whistleCount} of ${totalLogged} races${heatTxt}).`);
      }

      if (usage.length === 1 && totalLogged >= 2) {
        takeaways.push(`Leans heavily on ${usage[0].name} (${usage[0].starts} of ${totalLogged} starts).`);
      } else if (usage.length >= 2 && usage[0].starts >= Math.ceil(totalLogged * 0.65) && totalLogged >= 3) {
        takeaways.push(`Rides ${usage[0].name} as lead runner (${usage[0].starts} of ${totalLogged} starts).`);
      } else if (usage.length >= 2 && totalLogged >= 2) {
        takeaways.push(`Rotates actively across ${usage.length} runners to manage Pep.`);
      }

      if (tiredStarts > 0) {
        takeaways.push(`Willing to run fatigued birds (${tiredStarts} tired ${tiredStarts === 1 ? 'start' : 'starts'} logged).`);
      } else if (energyLogged >= 3) {
        takeaways.push('Keeps starters fresh — zero tired outings logged.');
      }

      if (signalsObserved.length) {
        takeaways.push('Observed tier calls: ' + signalsObserved.map(x => `${x.name} (${x.count})`).join(', ') + '.');
      }
    }

    return {
      totalLogged,
      recent: last6,
      seasonWins,
      seasonLosses,
      seasonHeatsWon,
      seasonHeatsLost,
      recentWins,
      recentLosses,
      formNote,
      whistleCount,
      coastCount,
      whistleEligibleCount,
      whistleByHeat,
      favoriteHeat,
      tiredStarts,
      energyLogged,
      usage,
      groundRec,
      skillRec,
      signalsObserved,
      recentAuctions,
      takeaways
    };
  }

  function computeCourseProfile(s, rival, rivalRoster, focusCourseIdx) {
    const courses = Array.isArray(C.courses) ? C.courses : [];
    const rosterCount = rivalRoster.length;

    // Roster skill peaks & averages (base + drill)
    const skillSummary = [0, 1, 2].map(sk => {
      if (!rosterCount) return { skill: sk, name: skillName(sk), peak: 0, avg: 0, leader: null };
      let peak = -1;
      let sum = 0;
      let leader = null;
      for (const b of rivalRoster) {
        const val = totalSkill(b, sk);
        sum += val;
        if (val > peak) {
          peak = val;
          leader = b;
        }
      }
      return {
        skill: sk,
        name: skillName(sk),
        peak,
        avg: Math.round((sum / rosterCount) * 10) / 10,
        leader: leader ? { id: leader.id, name: leader.name } : null
      };
    });

    // Dry vs Mud affinity across actual active roster
    let dryLikes = 0;
    let mudLikes = 0;
    let drySpecial = 0;
    let mudSpecial = 0;
    for (const b of rivalRoster) {
      if ((b.quirk || 0) % 2 === 1) dryLikes++;
      else mudLikes++;
      if (b.breed === 1 || b.breed === 14) drySpecial++;
      if (b.breed === 2 || b.breed === 3 || b.breed === 11) mudSpecial++;
    }
    const dryWeight = dryLikes + drySpecial;
    const mudWeight = mudLikes + mudSpecial;
    const groundLean = !rosterCount
      ? 'No active birds'
      : dryWeight > mudWeight
        ? 'Favors Dry tracks'
        : mudWeight > dryWeight
          ? 'Favors Mud tracks'
          : 'Balanced on Dry & Mud';

    // Score each of the 7 courses directly from rival's actual roster
    const rows = courses.map((course, idx) => {
      let bestRested = null;
      let bestCurrent = null;
      let sumRested = 0;
      let quirkPos = 0;
      let quirkNeg = 0;

      for (const b of rivalRoster) {
        const restedView = b.pep === 4 ? b : { ...b, pep: 4 };
        const rHeats = course.heats.map((sk, h) => effSkill(restedView, sk, course.ground, h));
        const rSum = rHeats[0] + rHeats[1] + rHeats[2];
        const cHeats = course.heats.map((sk, h) => effSkill(b, sk, course.ground, h));
        const cSum = cHeats[0] + cHeats[1] + cHeats[2];
        sumRested += rSum;

        const qd = quirkDelta(b, course.ground).delta;
        if (qd > 0) quirkPos++;
        else if (qd < 0) quirkNeg++;

        if (!bestRested || rSum > bestRested.score || (rSum === bestRested.score && cSum > bestRested.currentScore) || (rSum === bestRested.score && cSum === bestRested.currentScore && b.id < bestRested.birdId)) {
          bestRested = { birdId: b.id, birdName: b.name, score: rSum, currentScore: cSum, heats: rHeats };
        }
        if (!bestCurrent || cSum > bestCurrent.score || (cSum === bestCurrent.score && b.pep > bestCurrent.pep) || (cSum === bestCurrent.score && b.pep === bestCurrent.pep && b.id < bestCurrent.birdId)) {
          bestCurrent = { birdId: b.id, birdName: b.name, score: cSum, pep: b.pep, heats: cHeats };
        }
      }

      const dbl = doubledSkill(course);
      return {
        courseIdx: idx,
        name: course.name,
        shortName: COURSE_SHORT[idx] || course.name,
        ground: course.ground,
        heats: course.heats.slice(),
        doubled: dbl,
        doubledName: dbl >= 0 ? skillName(dbl) : 'All 3',
        bestRestedScore: bestRested ? bestRested.score : 0,
        bestRestedBird: bestRested ? bestRested.birdName : '',
        bestRestedBirdId: bestRested ? bestRested.birdId : null,
        bestCurrentScore: bestCurrent ? bestCurrent.score : 0,
        bestCurrentBird: bestCurrent ? bestCurrent.birdName : '',
        avgRestedScore: rosterCount ? Math.round((sumRested / rosterCount) * 10) / 10 : 0,
        quirkPos,
        quirkNeg,
        isUpcoming: idx === focusCourseIdx,
        isStrongest: false,
        isWeakest: false
      };
    });

    // Identify strongest & weakest among regular courses (0..5), or all if fewer
    const regular = rows.slice(0, Math.min(6, rows.length));
    let strongest = null;
    let weakest = null;
    if (rosterCount && regular.length) {
      const sorted = regular.slice().sort((a, b) =>
        (b.bestRestedScore - a.bestRestedScore) ||
        (b.avgRestedScore - a.avgRestedScore) ||
        (a.courseIdx - b.courseIdx)
      );
      strongest = sorted[0];
      weakest = sorted[sorted.length - 1];
      if (strongest) strongest.isStrongest = true;
      if (weakest && weakest !== strongest) weakest.isWeakest = true;
    }

    return {
      courses: rows,
      strongest,
      weakest,
      skillSummary,
      groundBalance: { dryLikes, mudLikes, drySpecial, mudSpecial, lean: groundLean }
    };
  }

  function computeHistoryAndReunions(s, rival, myRoster, rivalRoster) {
    const id = rival.id;
    const me = s.owners?.[0];
    const ser = typeof C.series === 'function' ? C.series(s, id) : (s.series?.[id] || { wins: 0, losses: 0, flags: 0 });
    const rivalry = rival.rivalry?.[0] || 0;
    const rivalryTier = rivalry >= 60 ? 'Grudge' : rivalry >= 30 ? 'Rival' : 'Calm';

    const meetings = [];
    const seenIds = new Set();
    const allMatches = Array.isArray(s.matches) ? s.matches : [];
    for (const m of allMatches) {
      if (!m || !((m.a === 0 && m.b === id) || (m.a === id && m.b === 0))) continue;
      if (m.id) seenIds.add(m.id);
      const mySide = m.a === 0 ? 0 : 1;
      const myScore = mySide ? (3 - m.score) : m.score;
      const course = C.courses?.[m.course] || { name: 'Course', ground: 'Neutral' };
      meetings.push({
        id: m.id,
        season: m.season,
        day: m.day,
        course: m.course,
        courseName: course.name,
        ground: course.ground,
        won: m.winner === 0,
        myScore,
        rivalScore: 3 - myScore,
        myBird: birdNameFromMatch(s, m, mySide),
        rivalBird: birdNameFromMatch(s, m, 1 - mySide),
        isFinal: m.rank === 1,
        isRematch: false,
        homecoming: Boolean(m.homecoming),
        watchable: Boolean(m.id && (typeof C.recordFor === 'function' ? C.recordFor(s, m.id) : true))
      });
    }
    // Include seasonal exhibition rematch if it was against this rival.
    if (s.runback && s.runback.b === id && !seenIds.has(s.runback.id)) {
      const m = s.runback;
      const course = C.courses?.[m.course] || { name: 'Course', ground: 'Neutral' };
      meetings.push({
        id: m.id || 'runback',
        season: m.season,
        day: m.day,
        course: m.course,
        courseName: course.name,
        ground: course.ground,
        won: m.winner === 0,
        myScore: m.score,
        rivalScore: 3 - m.score,
        myBird: birdNameFromMatch(s, m, 0),
        rivalBird: birdNameFromMatch(s, m, 1),
        isFinal: false,
        isRematch: true,
        homecoming: false,
        watchable: false
      });
    }
    meetings.sort((a, b) => (b.season - a.season) || (b.day - a.day));

    // Former-owner reunions across both farms (active & pasture on player's side, active on rival's side)
    const reunions = [];
    const seenReunion = new Set();
    const checkReunion = (bird, side) => {
      if (!bird || seenReunion.has(bird.id)) return;
      const otherFarmId = side === 'rival' ? 0 : id;
      const transfer = Array.isArray(bird.transfers)
        ? bird.transfers.slice().reverse().find(t => t && (t.from === otherFarmId || (t.to === otherFarmId && bird.owner !== otherFarmId)))
        : null;
      const bredThere = bird.breeder === otherFarmId;
      if (!transfer && !bredThere) return;
      seenReunion.add(bird.id);
      const detail = transfer
        ? (side === 'rival'
          ? `Left your farm for ${transfer.price}¢ in season ${transfer.season}, day ${transfer.day}`
          : `Joined from ${rival.farm} for ${transfer.price}¢ in season ${transfer.season}, day ${transfer.day}`)
        : (side === 'rival'
          ? `Bred on your farm — now races for ${rival.farm}`
          : `Bred at ${rival.farm} — now on your farm`);
      reunions.push({
        birdId: bird.id,
        bird,
        name: bird.name,
        side, // 'rival' = rival currently owns our alum; 'player' = we own their alum
        transfer,
        bredThere,
        detail
      });
    };

    for (const b of rivalRoster) checkReunion(b, 'rival');
    for (const b of myRoster) checkReunion(b, 'player');
    const pastureIds = Array.isArray(me?.pasture) ? me.pasture : [];
    for (const pid of pastureIds) {
      if (s.birds?.[pid]) checkReunion(s.birds[pid], 'player');
    }

    // Memories involving player first, then notable public memories
    const allMems = Array.isArray(rival.memories) ? rival.memories.filter(Boolean) : [];
    const vsMeMemories = allMems.filter(m => m.other === 0).slice(0, 4);
    const otherMemories = vsMeMemories.length ? [] : allMems.slice(0, 3);

    const canRematch = Boolean(
      s.phase === 'yard' &&
      s.runback?.season !== s.season &&
      ser?.last
    );

    return {
      series: { wins: ser.wins || 0, losses: ser.losses || 0, flags: ser.flags || 0, last: ser.last || null },
      rivalry,
      rivalryTier,
      meetings,
      reunions,
      memories: vsMeMemories.length ? vsMeMemories : otherMemories,
      memoriesAboutPlayer: vsMeMemories.length > 0,
      canRematch
    };
  }

  function classifyMatchupBand(heatsAhead, heatsBehind, netDiff) {
    if (heatsAhead >= 2 && netDiff >= 3) return { label: 'Strong edge', tone: 'pos', tier: 2 };
    if (heatsAhead > heatsBehind || (heatsAhead === heatsBehind && netDiff >= 2)) return { label: 'Slight edge', tone: 'pos', tier: 1 };
    if (heatsBehind >= 2 && netDiff <= -3) return { label: 'Tough test', tone: 'neg', tier: -2 };
    if (heatsBehind > heatsAhead || (heatsAhead === heatsBehind && netDiff <= -2)) return { label: 'Uphill', tone: 'neg', tier: -1 };
    return { label: 'Even', tone: 'mid', tier: 0 };
  }

  function classifyOverallFit(avgNet, aheadRatio, hasPool) {
    if (!hasPool) return { label: 'Ready', tone: 'mid' };
    if (avgNet >= 3 && aheadRatio >= 0.55) return { label: 'Strong fit', tone: 'pos' };
    if (avgNet >= 1 || aheadRatio >= 0.5) return { label: 'Good fit', tone: 'pos' };
    if (avgNet <= -3 && aheadRatio <= 0.35) return { label: 'Tough', tone: 'neg' };
    if (avgNet <= -1) return { label: 'Risky', tone: 'neg' };
    return { label: 'Even', tone: 'mid' };
  }

  function birdCourseNotes(b, course, s, seasonMarksMap) {
    const notes = [];
    const qd = quirkDelta(b, course.ground);
    if (qd.delta) {
      notes.push({
        text: `${quirkName(b)} ${qd.delta > 0 ? '+1' : '−1'} ${skillName(qd.skill)}`,
        tone: qd.delta > 0 ? 'pos' : 'neg'
      });
    }
    if (b.breed > 0 && typeof C.signatureActive === 'function') {
      const activeHeats = course.heats.filter((sk, h) => C.signatureActive(b, sk, course.ground, b.pep, h, -1, -1));
      if (activeHeats.length) {
        notes.push({ text: `${breedName(b)} active`, tone: 'pos' });
      }
    }
    if (b.build === 1 && b.pep >= 3 && course.heats.includes(0)) {
      notes.push({ text: 'Sprinter +2 Dash', tone: 'pos' });
    } else if (b.build === 2 && course.heats.includes(1)) {
      notes.push({ text: 'Forager +1', tone: 'pos' });
    } else if (b.build === 3 && course.heats.includes(2)) {
      notes.push({ text: b.run ? 'Showbird +2' : 'Showbird +1', tone: 'pos' });
    }
    if (b.pep < 2 && !resistsFatigue(b)) {
      notes.push({ text: 'Tired −1', tone: 'neg' });
    }
    if (seasonMarksMap && b.owner === 0) {
      const days = seasonMarksMap.get(b.id)?.days || [0, 0, 0];
      const missing = [0, 1, 2].filter(sk => !days[sk]);
      if (missing.length === 1 && course.heats.includes(missing[0])) {
        notes.push({ text: `Rosette needs ${skillName(missing[0])}`, tone: 'gold' });
      }
    }
    return notes;
  }

  function analyze(ownerId, stateOpt, opts = {}) {
    const s = getState(stateOpt);
    const resolved = resolveRival(s, ownerId);
    if (!resolved.ok) {
      return {
        ok: false,
        reason: resolved.reason,
        ownerId: null,
        requestedId: resolved.requestedId ?? ownerId ?? null
      };
    }

    const id = resolved.id;
    const rival = s.owners[id];
    const me = s.owners[0] || { id: 0, farm: 'Your Farm', roster: [], div: rival.div };
    const todayFx = resolved.todayFx;
    const todayOppId = resolved.todayOppId;
    const isTodayOpponent = Boolean(todayFx && todayOppId === id);
    const nextScheduled = isTodayOpponent ? null : findNextScheduledMeeting(s, id);

    // Determine upcoming focus course (never leaks future unscheduled info)
    let focusCourseIdx;
    let courseContext;
    let daysUntil = 0;

    if (Number.isInteger(opts.course) && C.courses?.[opts.course]) {
      focusCourseIdx = opts.course;
      courseContext = isTodayOpponent && opts.course === todayFx.course
        ? (s.day === 8 ? (todayFx.rank === 1 ? 'Today · Tier Final' : 'Today · County Fair') : `Today · Day ${s.day}`)
        : 'Course preview';
    } else if (isTodayOpponent && Number.isInteger(todayFx.course)) {
      focusCourseIdx = todayFx.course;
      courseContext = s.day === 8
        ? (todayFx.rank === 1 ? 'Today · Tier Final' : 'Today · County Fair')
        : `Today · Day ${s.day}`;
      daysUntil = 0;
    } else if (nextScheduled && Number.isInteger(nextScheduled.course)) {
      focusCourseIdx = nextScheduled.course;
      courseContext = `Scheduled · Day ${nextScheduled.day}`;
      daysUntil = Math.max(0, nextScheduled.day - (s.day || 1));
    } else {
      focusCourseIdx = 6; // County Medley neutral benchmark when not scheduled this season
      courseContext = 'Fair benchmark · County Medley';
      daysUntil = 0;
    }

    const focusCourse = C.courses?.[focusCourseIdx] || { name: 'County Medley', ground: 'Neutral', heats: [0, 1, 2], beats: ['Dash', 'Forage', 'Flair'] };

    const rivalRoster = (rival.roster || []).map(bid => s.birds?.[bid]).filter(Boolean);
    const myRoster = (me.roster || []).map(bid => s.birds?.[bid]).filter(Boolean);

    // Publicly revealed starter ONLY during lineup phase after both sides locked in!
    // NEVER read s.lineups during yard phase (no private plan leaks).
    const revealedRivalBirdId = (s.phase === 'lineup' && isTodayOpponent && s.lineups?.[id]?.bird != null)
      ? s.lineups[id].bird
      : null;

    // Division standing rank
    let rank = null;
    if (typeof C.standings === 'function' && Array.isArray(s.divisions?.[rival.div]) && s.divisions[rival.div].includes(id)) {
      const order = C.standings(s, rival.div);
      const pos = order.indexOf(id);
      if (pos >= 0) rank = pos + 1;
    }

    const form = computeFormAndPatterns(s, rival);
    const courseProfile = computeCourseProfile(s, rival, rivalRoster, focusCourseIdx);
    const history = computeHistoryAndReunions(s, rival, myRoster, rivalRoster);
    const seasonMarksMap = typeof C.seasonMarks === 'function' ? C.seasonMarks(s) : null;

    // Build rival active roster cards on the focus course
    const rivalCards = rivalRoster.map(b => {
      const projPep = daysUntil > 0 ? Math.min(4, (b.pep || 0) + restingGain(b) * daysUntil) : (b.pep || 0);
      const view = projPep === b.pep ? b : { ...b, pep: projPep };
      const heatValues = focusCourse.heats.map((sk, h) => effSkill(view, sk, focusCourse.ground, h));
      const courseTotal = heatValues[0] + heatValues[1] + heatValues[2];
      const skillTotals = [0, 1, 2].map(sk => totalSkill(b, sk));
      const skillEffective = [0, 1, 2].map(sk => effSkill(view, sk, focusCourse.ground, -1));
      return {
        bird: b,
        id: b.id,
        name: b.name,
        band: band(b),
        sex: b.sex === 'H' ? 'Hen' : 'Rooster',
        age: b.age,
        pep: b.pep || 0,
        projPep,
        canWhistle: projPep >= 3,
        tired: projPep < 2 && !resistsFatigue(b),
        run: b.run || 0,
        pot: C.pots?.[b.run || 0] || 0,
        quirk: quirkName(b),
        breed: breedName(b),
        build: buildName(b),
        mood: moodName(b),
        loan: Boolean(b.loan),
        skillTotals,
        skillEffective,
        heatValues,
        courseTotal,
        isRevealedStarter: revealedRivalBirdId === b.id,
        isTopCourseFit: false,
        notes: birdCourseNotes(view, focusCourse, s, null)
      };
    }).sort((a, b) =>
      Number(b.isRevealedStarter) - Number(a.isRevealedStarter) ||
      (b.courseTotal - a.courseTotal) ||
      (b.projPep - a.projPep) ||
      (a.id - b.id)
    );
    if (rivalCards.length && revealedRivalBirdId == null) {
      rivalCards[0].isTopCourseFit = true;
    }

    // Build comparison against rival's public roster (or revealed starter in lineup phase)
    const comparePool = revealedRivalBirdId != null
      ? rivalCards.filter(rc => rc.id === revealedRivalBirdId)
      : rivalCards;

    const canPickForToday = Boolean(s.phase === 'yard' && isTodayOpponent);
    const currentPickId = s.phase === 'yard' ? (ui().plan?.bird ?? null) : null;
    const currentDrillId = s.phase === 'yard' ? (ui().plan?.drill?.bird ?? null) : null;
    const bankList = (s.phase === 'yard' && Array.isArray(ui().plan?.bank)) ? ui().plan.bank : [];

    const myComparisons = myRoster.map(b => {
      const banking = bankList.includes(b.id);
      const projPep = daysUntil > 0 ? Math.min(4, (b.pep || 0) + restingGain(b) * daysUntil) : (b.pep || 0);
      const bView = (projPep !== b.pep || banking)
        ? { ...b, pep: projPep, run: banking ? 0 : (b.run || 0) }
        : b;
      const heatValues = focusCourse.heats.map((sk, h) => effSkill(bView, sk, focusCourse.ground, h));
      const courseTotal = heatValues[0] + heatValues[1] + heatValues[2];

      const vsRivals = comparePool.map(rc => {
        const obView = rc.projPep === rc.bird.pep ? rc.bird : { ...rc.bird, pep: rc.projPep };
        const diffs = focusCourse.heats.map((sk, h) =>
          effSkill(bView, sk, focusCourse.ground, h, obView) -
          effSkill(obView, sk, focusCourse.ground, h, bView)
        );
        const ahead = diffs.filter(d => d > 0).length;
        const tied = diffs.filter(d => d === 0).length;
        const behind = diffs.filter(d => d < 0).length;
        const net = diffs[0] + diffs[1] + diffs[2];
        const bandInfo = classifyMatchupBand(ahead, behind, net);
        return {
          rivalBirdId: rc.id,
          rivalBirdName: rc.name,
          diffs,
          ahead,
          tied,
          behind,
          net,
          verdict: bandInfo.label,
          tone: bandInfo.tone,
          tier: bandInfo.tier,
          rivalCanWhistle: rc.canWhistle
        };
      });

      const avgNet = vsRivals.length
        ? Math.round((vsRivals.reduce((sum, x) => sum + x.net, 0) / vsRivals.length) * 10) / 10
        : 0;
      const aheadRatio = vsRivals.length
        ? vsRivals.reduce((sum, x) => sum + x.ahead, 0) / (vsRivals.length * 3)
        : 0.5;
      const fit = classifyOverallFit(avgNet, aheadRatio, vsRivals.length > 0);

      return {
        bird: b,
        id: b.id,
        name: b.name,
        band: band(b),
        sex: b.sex === 'H' ? 'Hen' : 'Rooster',
        age: b.age,
        pep: b.pep || 0,
        projPep,
        canWhistle: projPep >= 3,
        tired: projPep < 2 && !resistsFatigue(b),
        run: b.run || 0,
        pot: C.pots?.[b.run || 0] || 0,
        banking,
        quirk: quirkName(b),
        breed: breedName(b),
        build: buildName(b),
        mood: moodName(b),
        heatValues,
        courseTotal,
        vsRivals,
        avgNet,
        fitLabel: fit.label,
        fitTone: fit.tone,
        isPicked: currentPickId === b.id,
        isDrilling: currentDrillId === b.id,
        isSuggested: false,
        notes: birdCourseNotes(bView, focusCourse, s, seasonMarksMap)
      };
    }).sort((a, b) =>
      (b.avgNet - a.avgNet) ||
      (b.courseTotal - a.courseTotal) ||
      (b.projPep - a.projPep) ||
      (a.id - b.id)
    );
    if (myComparisons.length) myComparisons[0].isSuggested = true;

    const palette = teamPalette(id, rival);
    const playerPalette = teamPalette(0, me);

    return {
      ok: true,
      ownerId: id,
      season: s.season || 1,
      day: s.day || 1,
      phase: s.phase || 'yard',
      isTodayOpponent,
      todayOppId,
      todayOppFarm: todayOppId != null && s.owners[todayOppId] ? s.owners[todayOppId].farm : null,
      canPickForToday,
      daysUntil,
      revealedRivalBirdId,
      rival: {
        id,
        farm: rival.farm,
        name: rival.name,
        div: rival.div,
        division: divName(rival.div),
        tier: tierName(rival.div),
        rank,
        style: rival.style,
        styleName: styleName(rival.style),
        styleNote: STYLE_NOTES[rival.style] || '',
        favorite: rival.favorite,
        favoriteName: skillName(rival.favorite),
        coins: rival.coins || 0,
        prestige: rival.prestige || 0,
        titles: rival.titles || 0,
        wins: rival.wins || 0,
        heats: rival.heats || 0,
        slots: rival.slots || 3,
        rosterCount: rivalRoster.length,
        pinned: Boolean(Array.isArray(s.pins) && s.pins.includes(id))
      },
      player: {
        farm: me.farm || 'Your Farm',
        palette: playerPalette
      },
      palette,
      course: {
        index: focusCourseIdx,
        name: focusCourse.name,
        ground: focusCourse.ground,
        heats: focusCourse.heats.slice(),
        beats: (focusCourse.beats || []).slice(),
        doubled: doubledSkill(focusCourse),
        context: courseContext,
        isFinal: Boolean(isTodayOpponent && todayFx?.rank === 1)
      },
      form,
      courseProfile,
      history,
      rivalCards,
      myComparisons
    };
  }

  // --- Creative pixel-farm SVG & HTML chart renderers ---

  function renderWhistleChart(form, palette) {
    const total = form.totalLogged;
    if (!total) {
      return `<div class="scChartEmpty">
        <svg viewBox="0 0 260 66" class="scSvgChart" shape-rendering="crispEdges" role="img" aria-label="No whistle pattern data recorded yet">
          <rect x="2" y="2" width="256" height="62" fill="#f5e4bc" stroke="#b88243" stroke-width="2"/>
          <rect x="16" y="44" width="228" height="2" fill="#cfa367"/>
          <text x="130" y="34" text-anchor="middle" fill="#6d4525" font-size="12" font-weight="700" font-family="CoopText, system-ui, sans-serif">No public races logged yet</text>
        </svg>
      </div>`;
    }

    const wCount = form.whistleCount;
    const cCount = form.coastCount;
    const barW = 112;
    const wWidth = Math.round((wCount / total) * barW);
    const cWidth = barW - wWidth;

    const heatCounts = form.whistleByHeat;
    const maxH = Math.max(1, ...heatCounts);
    const colBaseY = 68;
    const colMaxH = 38;
    const cols = [0, 1, 2].map(h => {
      const cnt = heatCounts[h];
      const hPx = cnt ? Math.max(6, Math.round((cnt / maxH) * colMaxH)) : 3;
      const x = 152 + h * 34;
      const y = colBaseY - hPx;
      const fill = cnt > 0 ? (h === form.favoriteHeat ? palette.acc : palette.pri) : '#d8c094';
      const stroke = cnt > 0 ? '#42200f' : '#a98553';
      return `<rect x="${x}" y="${y}" width="22" height="${hPx}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>` +
        `<text x="${x + 11}" y="${y - 4}" text-anchor="middle" fill="#3d1e11" font-size="11" font-weight="900" font-family="CoopText, system-ui, sans-serif">${cnt}</text>` +
        `<text x="${x + 11}" y="83" text-anchor="middle" fill="#5e361a" font-size="11" font-weight="800" font-family="CoopText, system-ui, sans-serif">${h + 1}</text>`;
    }).join('');

    const aria = `Public call tendency across ${total} races: whistled ${wCount}, coasted ${cCount}. Whistle targets: Heat 1 ${heatCounts[0]}, Heat 2 ${heatCounts[1]}, Heat 3 ${heatCounts[2]}.`;

    return `<svg viewBox="0 0 264 92" class="scSvgChart" shape-rendering="crispEdges" role="img" aria-label="${esc(aria)}">
      <rect x="1" y="1" width="262" height="90" fill="#fff7e1" stroke="#b88243" stroke-width="2"/>
      <line x1="138" y1="10" x2="138" y2="82" stroke="#dcc08e" stroke-width="2" stroke-dasharray="3 3"/>
      <text x="12" y="20" fill="#4f2818" font-size="11" font-weight="900" font-family="CoopText, system-ui, sans-serif">WHISTLE VS COAST</text>
      <rect x="12" y="30" width="${barW}" height="18" fill="#e6cfa0" stroke="#5a3017" stroke-width="2"/>
      ${wWidth > 0 ? `<rect x="13" y="31" width="${Math.max(1, wWidth - 1)}" height="16" fill="${palette.pri}"/>` : ''}
      ${cWidth > 0 ? `<rect x="${12 + wWidth}" y="31" width="${Math.max(1, cWidth - 1)}" height="16" fill="#d8b982"/>` : ''}
      <rect x="12" y="58" width="9" height="9" fill="${palette.pri}" stroke="#42200f" stroke-width="1"/>
      <text x="25" y="66" fill="#3d1e11" font-size="11" font-weight="800" font-family="CoopText, system-ui, sans-serif">Whistle: ${wCount}</text>
      <rect x="12" y="72" width="9" height="9" fill="#d8b982" stroke="#5a3017" stroke-width="1"/>
      <text x="25" y="80" fill="#5c391f" font-size="11" font-weight="800" font-family="CoopText, system-ui, sans-serif">Coast: ${cCount}</text>
      <text x="150" y="20" fill="#4f2818" font-size="11" font-weight="900" font-family="CoopText, system-ui, sans-serif">WHISTLE HEATS</text>
      <line x1="148" y1="${colBaseY}" x2="252" y2="${colBaseY}" stroke="#7c4724" stroke-width="2"/>
      ${cols}
    </svg>`;
  }

  function renderSkillMiniBars(birdCard, focusCourse) {
    const inCourse = new Set(focusCourse.heats);
    return `<div class="scSkillBars" aria-label="Skills on ${esc(focusCourse.name)}">${[0, 1, 2].map(sk => {
      const val = birdCard.skillEffective[sk];
      const base = birdCard.skillTotals[sk];
      const delta = val - base;
      const pct = Math.max(10, Math.min(100, Math.round((val / 10) * 100)));
      const hot = inCourse.has(sk);
      return `<div class="scSkillBarRow ${hot ? 'is-hot' : ''}">
        <span class="scSkillBarName">${skillIcon(sk, 13)}${esc(skillName(sk).slice(0, 3))}</span>
        <span class="scPixelTrack" aria-hidden="true"><i class="scSkillFill${sk}" style="width:${pct}%"></i></span>
        <b class="scSkillVal">${val}${delta ? `<small class="${delta > 0 ? 'pos' : 'neg'}">${delta > 0 ? '+' + delta : '−' + Math.abs(delta)}</small>` : ''}</b>
      </div>`;
    }).join('')}</div>`;
  }

  function renderDivergingMatchupRow(vs, focusCourse) {
    // Clamp visual bar to +/- 9 total skill diff across 3 heats
    const mag = Math.min(9, Math.abs(vs.net));
    const widthPct = mag ? Math.max(12, Math.round((mag / 9) * 50)) : 0;
    const isPos = vs.net > 0;
    const isNeg = vs.net < 0;
    const heatChips = vs.diffs.map((d, h) =>
      `<span class="scHeatDiff ${d > 0 ? 'pos' : d < 0 ? 'neg' : 'mid'}" title="Heat ${h + 1} ${esc(skillName(focusCourse.heats[h]))}: ${signed(d)} skill">${skillIcon(focusCourse.heats[h], 12)}${signed(d)}</span>`
    ).join('');
    return `<div class="scVsRow">
      <div class="scVsTop">
        <span class="scVsOpp">vs <b>${esc(vs.rivalBirdName)}</b>${vs.rivalCanWhistle ? '' : ' <small>(Coast)</small>'}</span>
        <span class="scEdgeTag is-${vs.tone}">${esc(vs.verdict)}</span>
      </div>
      <div class="scVsViz">
        <div class="scDivergeTrack" aria-hidden="true">
          <span class="scDivergeMid"></span>
          ${isPos ? `<i class="scDivergeFill is-pos" style="left:50%;width:${widthPct}%"></i>` : ''}
          ${isNeg ? `<i class="scDivergeFill is-neg" style="right:50%;width:${widthPct}%"></i>` : ''}
        </div>
        <div class="scHeatDiffs">${heatChips}</div>
      </div>
    </div>`;
  }

  function renderCourseBarChart(courseProfile, rival) {
    if (!rival.rosterCount) {
      return '<p class="scMuted">No active birds on this farm to rate across courses.</p>';
    }
    const maxScore = Math.max(21, ...courseProfile.courses.map(c => c.bestRestedScore));
    const minRef = 6;
    const span = Math.max(1, maxScore - minRef);

    return `<div class="scCourseChart" role="list" aria-label="${esc(rival.farm)} roster strength by course">
      ${courseProfile.courses.map(c => {
        const pct = Math.max(10, Math.min(100, Math.round(((c.bestRestedScore - minRef) / span) * 100)));
        const tag = c.isStrongest
          ? '<span class="scCourseFlag is-strong">Strongest</span>'
          : c.isWeakest
            ? '<span class="scCourseFlag is-weak">Weakest</span>'
            : c.isUpcoming
              ? '<span class="scCourseFlag is-up">Upcoming</span>'
              : '';
        const groundCls = c.ground === 'Dry' ? 'is-dry' : c.ground === 'Mud' ? 'is-mud' : 'is-neutral';
        return `<div class="scCourseRow ${c.isUpcoming ? 'is-upcoming' : ''} ${c.isStrongest ? 'is-strong' : ''} ${c.isWeakest ? 'is-weak' : ''}" role="listitem">
          <div class="scCourseLabel">
            <div class="scCourseNameRow">
              <b>${esc(c.shortName)}</b>
              <span class="scGroundPill ${groundCls}">${icon(groundIconName(c.ground), 12)}${esc(c.ground)}</span>
              ${tag}
            </div>
            <small class="scCourseMeta">${c.heats.map(sk => skillIcon(sk, 12)).join('')} Best: ${esc(c.bestRestedBird)} (${c.bestRestedScore})${c.bestCurrentScore < c.bestRestedScore ? ` · Now ${c.bestCurrentScore}` : ''} · Avg ${c.avgRestedScore}</small>
          </div>
          <div class="scCourseBarWrap" aria-label="${esc(c.name)}: peak ${c.bestRestedScore}, average ${c.avgRestedScore}">
            <span class="scCourseBarTrack"><i style="width:${pct}%"></i></span>
            <b class="scCourseScore">${c.bestRestedScore}</b>
          </div>
        </div>`;
      }).join('')}
    </div>`;
  }

  // --- Tab content renderers ---

  function renderMatchupTab(r, s) {
    const c = r.course;
    const focusNote = c.doubled >= 0
      ? `${skillName(c.doubled)} runs twice`
      : 'All three skills tested once';
    const heatStrip = `<div class="scCourseHeats">${c.heats.map((sk, i) =>
      `<span class="scHeatPill">${skillIcon(sk, 14)}<b>${i + 1}</b> ${esc(skillName(sk))}</span>`
    ).join('')}</div>`;

    // Compact 4-tile intel summary bar so key facts are visible immediately without switching tabs
    const strongestTxt = r.courseProfile.strongest ? r.courseProfile.strongest.shortName : '—';
    const weakestTxt = r.courseProfile.weakest ? r.courseProfile.weakest.shortName : '—';
    const whistleShort = r.form.totalLogged
      ? `${r.form.whistleCount}/${r.form.totalLogged}${r.form.favoriteHeat >= 0 ? ' · Heat ' + (r.form.favoriteHeat + 1) : ''}`
      : r.rival.styleName;
    const h2hShort = r.history.series.wins || r.history.series.losses
      ? `${r.history.series.wins}–${r.history.series.losses}`
      : 'First clash';

    const intelStrip = `<div class="scIntelStrip" aria-label="Scouting highlights">
      <div class="scIntelChip"><small>Recent form</small><b>${esc(r.form.formNote)}</b></div>
      <div class="scIntelChip"><small>${r.form.totalLogged ? 'Whistle rate' : 'Club style'}</small><b>${esc(whistleShort)}</b></div>
      <div class="scIntelChip"><small>Strong / Soft</small><b>${esc(strongestTxt)} / ${esc(weakestTxt)}</b></div>
      <div class="scIntelChip"><small>Head-to-head</small><b>${esc(h2hShort)}</b></div>
    </div>`;

    // Your flock comparison cards
    const pickHelp = r.canPickForToday
      ? 'Compare your flock on today’s course and pick your entrant for the yard.'
      : r.phase === 'lineup' && r.isTodayOpponent
        ? 'Lineup locked — comparing against their revealed starter before you call tactics.'
        : r.daysUntil > 0
          ? `Comparing with projected natural rest for Day ${r.day + r.daysUntil}.`
          : 'Comparing your active flock against their roster on this benchmark course.';

    const myCardsHtml = r.myComparisons.length
      ? `<div class="scMyGrid">${r.myComparisons.map(mc => {
          const tags = mc.notes.map(n => `<span class="scMiniTag is-${n.tone}">${esc(n.text)}</span>`).join('');
          const actionBtn = r.canPickForToday
            ? btn(
                'choose:' + mc.id,
                mc.isPicked ? `${icon('check', 14)} Picked for today` : `Pick ${esc(mc.name)}`,
                mc.isPicked ? 'gold scPickBtn is-picked' : 'green scPickBtn',
                false,
                (mc.isPicked ? 'Currently selected: ' : 'Select for today’s yard lineup: ') + mc.name,
                ` aria-pressed="${mc.isPicked ? 'true' : 'false'}" data-scout-pick="${mc.id}"`
              )
            : btn('bird:' + mc.id, 'Inspect', 'outline scPickBtn', false, 'Inspect ' + mc.name);
          return `<article class="scMyCard ${mc.isPicked ? 'is-picked' : ''} ${mc.isSuggested ? 'is-suggested' : ''}" data-scout-card="${mc.id}">
            <div class="scMyHead">
              <button type="button" class="scBirdLink" data-do="bird:${mc.id}" aria-label="Inspect ${esc(mc.name)}">
                ${birdPic(mc.bird)}
                <span class="scBirdTitle">
                  <strong>${esc(mc.name)}${mc.isSuggested ? ' <span class="scSuggestMark">Top fit</span>' : ''}</strong>
                  <small>${esc(mc.breed)} · ${mc.projPep}/4 Pep${r.daysUntil > 0 ? ' (est.)' : ''} · ${mc.canWhistle ? 'Whistle ready' : 'Coast only'}</small>
                </span>
              </button>
              <span class="scFitBadge is-${mc.fitTone}">${esc(mc.fitLabel)}</span>
            </div>
            <div class="scMyRatings">
              ${mc.heatValues.map((v, i) => `<span class="scMyHeat">${skillIcon(c.heats[i], 13)}<b>${v}</b><span class="visuallyHidden"> in heat ${i + 1}</span></span>`).join('')}
              <span class="scMyTotal"><small>Total</small><b>${mc.courseTotal}</b></span>
            </div>
            ${(tags || mc.run >= 2 || mc.isDrilling) ? `<div class="scTagLine">
              ${mc.isDrilling ? '<span class="scMiniTag is-gold" data-scout-drill>Drilling (picking cancels)</span>' : ''}
              ${mc.run >= 2 ? `<span class="scMiniTag is-gold">${icon('flame', 12)}${mc.run}W · ${mc.pot}¢${mc.banking ? ' (banking)' : ''}</span>` : ''}
              ${tags}
            </div>` : ''}
            <div class="scVsList">${mc.vsRivals.length
              ? mc.vsRivals.map(vs => renderDivergingMatchupRow(vs, c)).join('')
              : '<small class="scMuted">No active rival runners to compare.</small>'}</div>
            <div class="scMyFoot">
              <span class="scPepInline">${pepPips(mc.pep)}</span>
              ${actionBtn}
            </div>
          </article>`;
        }).join('')}</div>`
      : '<p class="scMuted">No active birds on your yard roster.</p>';

    // Rival active flock threat cards
    const rivalCardsHtml = r.rivalCards.length
      ? `<div class="scRivalGrid">${r.rivalCards.map(rc => {
          const badge = rc.isRevealedStarter
            ? '<span class="scThreatTag is-locked">Locked in</span>'
            : rc.isTopCourseFit
              ? '<span class="scThreatTag is-fit">Best public fit</span>'
              : '';
          return `<article class="scRivalCard ${rc.isRevealedStarter ? 'is-locked' : ''} ${rc.isTopCourseFit ? 'is-fit' : ''}">
            <div class="scRivalCardTop">
              <button type="button" class="scBirdLink" data-do="bird:${rc.id}" aria-label="Inspect ${esc(rc.name)}">
                ${birdPic(rc.bird, true)}
                <span class="scBirdTitle">
                  <strong>${esc(rc.name)}</strong>
                  <small>${esc(rc.sex)} · Age ${rc.age}${rc.breed !== 'Classic' ? ' · ' + esc(rc.breed) : ''}</small>
                </span>
              </button>
              ${badge}
            </div>
            <div class="scRivalMeta">
              <span class="scPepInline">${pepPips(rc.pep)} <small>${rc.pep}/4${rc.canWhistle ? ' · Whistle' : ' · Coast'}</small></span>
              ${rc.run >= 2 ? `<span class="scMiniTag is-gold">${icon('flame', 12)}${rc.run}W (${rc.pot}¢)</span>` : ''}
              ${rc.tired ? '<span class="scMiniTag is-neg">Tired −1</span>' : ''}
              <span class="scMiniTag">${esc(rc.quirk)}</span>
              ${rc.build !== 'Natural' ? `<span class="scMiniTag">${esc(rc.build)}</span>` : ''}
              ${rc.mood ? `<span class="scMiniTag">${esc(rc.mood)}</span>` : ''}
            </div>
            ${renderSkillMiniBars(rc, c)}
            <div class="scRivalCourseSum"><span>Three heats together</span><b>${rc.courseTotal}</b></div>
          </article>`;
        }).join('')}</div>`
      : '<p class="scMuted">No active chickens listed on this farm’s roster.</p>';

    const todayShortcut = (!r.isTodayOpponent && r.todayOppId && r.todayOppFarm && r.phase === 'yard')
      ? `<div class="scNoticeRow"><span>Today’s fixture is against <b>${esc(r.todayOppFarm)}</b>.</span>${btn('scout:' + r.todayOppId, 'Scout today’s foe', 'outline')}</div>`
      : '';

    const courseSubtitle = r.phase === 'lineup' && r.isTodayOpponent
      ? `${focusNote} · Rival call stays hidden until raced.`
      : `${focusNote} · Rival lineup stays hidden until lock.`;

    return `${intelStrip}
      ${todayShortcut}
      <section class="scSection" aria-label="Upcoming course comparison">
        <div class="scCourseBanner">
          <div>
            <span class="scEyebrow">${esc(c.context)}${c.isFinal ? ' · Trophy match' : ''}</span>
            <h3>${esc(c.name)}</h3>
            <small>${esc(courseSubtitle)}</small>
          </div>
          <span class="scGroundPill is-${c.ground.toLowerCase()}">${icon(groundIconName(c.ground), 14)}${esc(c.ground)}</span>
        </div>
        ${heatStrip}
        <h4 class="scSubhead">Your flock choices</h4>
        <p class="scHint">${esc(pickHelp)}</p>
        ${myCardsHtml}
      </section>
      <section class="scSection" aria-label="${esc(r.rival.farm)} active roster">
        <div class="scSubheadRow">
          <h4 class="scSubhead">${esc(r.rival.farm)} roster (${r.rivalCards.length}/${r.rival.slots})</h4>
          <small>${r.revealedRivalBirdId != null ? 'Starter revealed' : 'Lineup hidden until lock'}</small>
        </div>
        ${rivalCardsHtml}
      </section>`;
  }

  function renderPatternsTab(r, s) {
    const f = r.form;
    const formTimeline = f.recent.length
      ? `<div class="scFormLog">${f.recent.slice().reverse().map(m => {
          const content = `<span class="scWlBadge ${m.won ? 'is-win' : 'is-loss'}">${m.won ? 'W' : 'L'} ${m.scoreFor}–${m.scoreAgainst}</span>
            <span class="scFormInfo">
              <b>Season ${m.season}, day ${m.day} · ${esc(m.courseShort)}</b>
              <small>${esc(m.birdName)} vs ${esc(m.oppFarm)} · ${m.whistled ? 'Whistled heat ' + (m.whistleHeat + 1) : 'Coasted'}</small>
            </span>`;
          return m.watchable
            ? btn('watch:' + m.matchId, content + icon('circle-play', 16), 'scFormRow', false, `Watch Season ${m.season}, day ${m.day} ${m.courseName}`)
            : `<div class="scFormRow is-static">${content}</div>`;
        }).join('')}</div>`
      : '<p class="scEmptyBox">No completed league matches recorded yet. Recent form updates after each race day.</p>';

    const usageHtml = f.usage.length
      ? `<div class="scUsageList">${f.usage.slice(0, 4).map(u => {
          const pct = f.totalLogged ? Math.round((u.starts / f.totalLogged) * 100) : 0;
          return `<div class="scUsageRow">
            <span class="scUsageName">${esc(u.name)}${u.active ? '' : ' <small>(former)</small>'}</span>
            <span class="scPixelTrack"><i style="width:${Math.max(8, pct)}%"></i></span>
            <b>${u.starts} ${u.starts === 1 ? 'start' : 'starts'} · ${u.wins}W</b>
          </div>`;
        }).join('')}</div>`
      : '<small class="scMuted">Starter rotation will appear once this farm completes matches.</small>';

    const groundSplits = ['Dry', 'Mud', 'Neutral'].map(g => {
      const b = f.groundRec[g];
      const tot = b.w + b.l;
      return `<div class="scSplitCell">
        <span class="scGroundPill is-${g.toLowerCase()}">${icon(groundIconName(g), 12)}${g}</span>
        <b>${tot ? `${b.w}–${b.l}` : '—'}</b>
      </div>`;
    }).join('');

    const marketHtml = f.recentAuctions.length
      ? `<div class="scMarketList">${f.recentAuctions.map(a =>
          `<div class="scMarketRow"><span><b>${esc(a.action)}</b> ${esc(a.birdName)} <small>Season ${a.season}, day ${a.day} · ${esc(a.otherFarm)}</small></span>${coin(a.price)}</div>`
        ).join('')}</div>`
      : '<small class="scMuted">No public auction transactions logged yet.</small>';

    const banterOwner = s?.owners?.[r.ownerId] || r.rival;
    const banterHtml = C.ceremony?.banter
      ? `<div class="scBanterWrap">${C.ceremony.banter(banterOwner, { favorite: r.rival.favorite, formerBird: r.history.reunions[0]?.name })}</div>`
      : '';

    return `<section class="scSection" aria-label="Observed tactical habits">
        <div class="scSubheadRow">
          <h4 class="scSubhead">Observed habits &amp; whistle cadence</h4>
          <small>${f.totalLogged} public ${f.totalLogged === 1 ? 'race' : 'races'}</small>
        </div>
        ${renderWhistleChart(f, r.palette)}
        <ul class="scTakeaways">${f.takeaways.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        <div class="scStyleCard">
          <div>
            <b>${esc(r.rival.styleName)} · Favors ${esc(r.rival.favoriteName)}</b>
            <small>${esc(r.rival.styleNote)}</small>
          </div>
          <div class="scGroundSplits" aria-label="Logged win-loss record by ground">${groundSplits}</div>
        </div>
      </section>
      <section class="scSection" aria-label="Recent form">
        <div class="scSubheadRow">
          <h4 class="scSubhead">Recent public results</h4>
          <small>Season ${r.season}: ${f.seasonWins}W–${f.seasonLosses}L (${f.seasonHeatsWon}–${f.seasonHeatsLost} heats)</small>
        </div>
        ${formTimeline}
      </section>
      <section class="scSection" aria-label="Rotation and auction footprint">
        <h4 class="scSubhead">Starter rotation</h4>
        ${usageHtml}
        <h4 class="scSubhead scSpaceTop">Recent auction moves</h4>
        ${marketHtml}
        ${banterHtml}
      </section>`;
  }

  function renderPeakCompareSvg(r) {
    const rivalPeaks = r.courseProfile.skillSummary;
    const myPeaks = [0, 1, 2].map(sk => {
      if (!r.myComparisons.length) return 0;
      return Math.max(...r.myComparisons.map(mc => totalSkill(mc.bird, sk)));
    });
    const maxVal = Math.max(8, ...myPeaks, ...rivalPeaks.map(x => x.peak));
    const barMax = 118;
    const rows = [0, 1, 2].map(sk => {
      const y = 24 + sk * 22;
      const myV = myPeaks[sk];
      const rvV = rivalPeaks[sk].peak;
      const myW = myV ? Math.max(8, Math.round((myV / maxVal) * barMax)) : 0;
      const rvW = rvV ? Math.max(8, Math.round((rvV / maxVal) * barMax)) : 0;
      return `<text x="6" y="${y + 12}" fill="#422112" font-size="11" font-weight="900" font-family="CoopText, system-ui, sans-serif">${esc(skillName(sk))}</text>` +
        `<rect x="54" y="${y}" width="${barMax}" height="7" fill="#ecd7aa" stroke="#8a5a2b" stroke-width="1"/>` +
        (myW ? `<rect x="55" y="${y + 1}" width="${Math.max(1, myW - 1)}" height="5" fill="${r.player.palette.pri}"/>` : '') +
        `<text x="${54 + barMax + 6}" y="${y + 7}" fill="#2b4e1f" font-size="10" font-weight="900" font-family="CoopText, system-ui, sans-serif">${myV}</text>` +
        `<rect x="54" y="${y + 9}" width="${barMax}" height="7" fill="#ecd7aa" stroke="#8a5a2b" stroke-width="1"/>` +
        (rvW ? `<rect x="55" y="${y + 10}" width="${Math.max(1, rvW - 1)}" height="5" fill="${r.palette.pri}"/>` : '') +
        `<text x="${54 + barMax + 6}" y="${y + 16}" fill="#5e2414" font-size="10" font-weight="900" font-family="CoopText, system-ui, sans-serif">${rvV}</text>`;
    }).join('');
    const aria = `Peak flock skills comparison: You vs ${r.rival.farm}. Dash ${myPeaks[0]} vs ${rivalPeaks[0].peak}, Forage ${myPeaks[1]} vs ${rivalPeaks[1].peak}, Flair ${myPeaks[2]} vs ${rivalPeaks[2].peak}.`;
    return `<svg viewBox="0 0 264 94" class="scSvgChart" shape-rendering="crispEdges" role="img" aria-label="${esc(aria)}">
      <rect x="1" y="1" width="262" height="92" fill="#fff7e1" stroke="#b88243" stroke-width="2"/>
      <rect x="54" y="8" width="8" height="8" fill="${r.player.palette.pri}" stroke="#3d1e11" stroke-width="1"/>
      <text x="66" y="15" fill="#3d1e11" font-size="10" font-weight="800" font-family="CoopText, system-ui, sans-serif">You (peak)</text>
      <rect x="142" y="8" width="8" height="8" fill="${r.palette.pri}" stroke="#3d1e11" stroke-width="1"/>
      <text x="154" y="15" fill="#3d1e11" font-size="10" font-weight="800" font-family="CoopText, system-ui, sans-serif">${esc(r.rival.farm.slice(0, 16))}</text>
      ${rows}
    </svg>`;
  }

  function renderCoursesAndHistoryTab(r) {
    const cp = r.courseProfile;
    const h = r.history;
    const gb = cp.groundBalance;

    const skillPeaks = cp.skillSummary.map(sk =>
      `<div class="scPeakCell">
        <span>${skillIcon(sk.skill, 15)} ${esc(sk.name)}</span>
        <b>Peak ${sk.peak}</b>
        <small>${sk.leader ? esc(sk.leader.name) : '—'} · Avg ${sk.avg}</small>
      </div>`
    ).join('');

    const meetingsHtml = h.meetings.length
      ? `<div class="scFormLog">${h.meetings.slice(0, 6).map(m => {
          const tag = m.isFinal ? ' · Final' : m.isRematch ? ' · Rematch' : m.homecoming ? ' · Reunion' : '';
          const body = `<span class="scWlBadge ${m.won ? 'is-win' : 'is-loss'}">${m.won ? 'W' : 'L'} ${m.myScore}–${m.rivalScore}</span>
            <span class="scFormInfo">
              <b>Season ${m.season}, day ${m.day} · ${esc(m.courseName)}${tag}</b>
              <small>${esc(m.myBird)} vs ${esc(m.rivalBird)}</small>
            </span>`;
          return m.watchable
            ? btn('watch:' + m.id, body + icon('circle-play', 16), 'scFormRow', false, `Watch meeting Season ${m.season}, day ${m.day}`)
            : `<div class="scFormRow is-static">${body}</div>`;
        }).join('')}</div>`
      : '<p class="scEmptyBox">First meeting — no head-to-head races on record yet.</p>';

    const reunionDetails = h.reunions.length
      ? `<div class="scReunionList">${h.reunions.map(re =>
          `<div class="scReunionRow">
            ${birdPic(re.bird, re.side === 'rival')}
            <div class="scReunionBody">
              <b>${esc(re.name)}</b>
              <small>${esc(re.detail)}</small>
            </div>
            ${btn('bird:' + re.birdId, 'Inspect', 'outline')}
          </div>`
        ).join('')}</div>`
      : '';

    const memHtml = h.memories.length
      ? `<div class="scMemList">${h.memories.map(m =>
          `<div class="scMemRow"><span>Season ${m.season}, day ${m.day} · ${esc(m.message)}</span><b>+${m.points}</b></div>`
        ).join('')}</div>`
      : '<small class="scMuted">No grudges or notable memories logged yet.</small>';

    return `<section class="scSection" aria-label="Course strengths and weaknesses">
        <div class="scSubheadRow">
          <h4 class="scSubhead">Course strengths &amp; weaknesses</h4>
          <small>Grounded in current active roster (rested, three heats together)</small>
        </div>
        ${renderCourseBarChart(cp, r.rival)}
        <div class="scTerrainBar">
          <span><b>Terrain lean:</b> ${esc(gb.lean)}</span>
          <small>Dry-favoring: ${gb.dryLikes}${gb.drySpecial ? ` (+${gb.drySpecial} breed)` : ''} · Mud-favoring: ${gb.mudLikes}${gb.mudSpecial ? ` (+${gb.mudSpecial} breed)` : ''}</small>
        </div>
        ${renderPeakCompareSvg(r)}
        <div class="scPeakGrid">${skillPeaks}</div>
      </section>
      <section class="scSection" aria-label="Head-to-head and rivalry">
        <div class="scSubheadRow">
          <h4 class="scSubhead">Past meetings &amp; rivalry</h4>
          <b>Series ${h.series.wins}–${h.series.losses}${h.series.flags ? ` · ${h.series.flags} pennant${h.series.flags === 1 ? '' : 's'}` : ''}</b>
        </div>
        <div class="scRivalryBox">
          <div class="scRivalryHead">
            <span>Rivalry intensity · <b>${esc(h.rivalryTier)}</b></span>
            <b>${h.rivalry} / 100</b>
          </div>
          <div class="scRivalryMeter" role="img" aria-label="Rivalry score ${h.rivalry} out of 100. Rival threshold at 30, grudge threshold at 60.">
            <i style="width:${Math.min(100, h.rivalry)}%"></i>
            <span class="scTick" style="left:30%" title="Rival (30)"></span>
            <span class="scTick is-grudge" style="left:60%" title="Grudge (60)"></span>
          </div>
          <small>30+ Rival · 60+ Grudge (saves top counter for your fixture)</small>
        </div>
        ${reunionDetails}
        ${meetingsHtml}
        <h4 class="scSubhead scSpaceTop">${h.memoriesAboutPlayer ? 'Rival memories of your farm' : 'Recent rival memories'}</h4>
        ${memHtml}
      </section>`;
  }

  function renderPanelBody(report, state, tabId) {
    if (tabId === 'patterns') return renderPatternsTab(report, state);
    if (tabId === 'courses') return renderCoursesAndHistoryTab(report);
    if (tabId === 'all') {
      return renderMatchupTab(report, state) +
        renderPatternsTab(report, state) +
        renderCoursesAndHistoryTab(report);
    }
    return renderMatchupTab(report, state);
  }

  function renderEmptyState(res) {
    const msg = res.reason === 'unknown-rival'
      ? 'That farm is not in this league.'
      : 'Start or load a career to scout rival farms.';
    return `<section class="scoutReport scEmptyState" aria-label="Rival scouting report">
      <div class="scEmptyBox">
        <h3>No scouting report available</h3>
        <p>${esc(msg)}</p>
      </div>
      <div class="row foot">${btn('close', 'Close', 'outline')}</div>
    </section>`;
  }

  function render(ownerOrReport, stateOpt, opts = {}) {
    const s = getState(stateOpt);
    const report = (ownerOrReport && typeof ownerOrReport === 'object' && 'ok' in ownerOrReport)
      ? ownerOrReport
      : analyze(ownerOrReport, s, opts);

    if (!report.ok) return renderEmptyState(report);

    const activeTab = TABS.some(t => t.id === opts.tab) || opts.tab === 'all' ? opts.tab : 'matchup';
    const r = report.rival;
    const p = report.palette;
    const mp = report.player.palette;
    const styleBadge = C.ceremony?.archetypeBadge ? C.ceremony.archetypeBadge(r.style) : '';

    // Compact recent W/L form strip right inside the team-colored header
    const formPips = report.form.recent.length
      ? report.form.recent.map(m => `<span class="scFormPip ${m.won ? 'is-win' : 'is-loss'}" title="Season ${m.season}, day ${m.day} · ${esc(m.courseName)} (${m.won ? 'W' : 'L'} ${m.scoreFor}–${m.scoreAgainst})">${m.won ? 'W' : 'L'}</span>`).join('')
      : '<span class="scFormPip is-none">Day ' + report.day + '</span>';

    const reunionBanner = report.history.reunions.length
      ? `<div class="scReunionAlert" role="note">
          ${icon('heart-handshake', 17)}
          <span><b>Reunion watch:</b> ${report.history.reunions.map(x => `${esc(x.name)} (${esc(x.detail)})`).join(' · ')}</span>
        </div>`
      : '';

    const tabBar = activeTab === 'all'
      ? ''
      : `<div class="scoutTabs" role="tablist" aria-label="Scouting sections">
          ${TABS.map(t => {
            const sel = t.id === activeTab;
            return `<button type="button" role="tab" id="sc-tab-${t.id}" class="${sel ? 'current' : ''}" aria-selected="${sel ? 'true' : 'false'}" aria-controls="sc-panel" tabindex="${sel ? '0' : '-1'}" data-scout-tab="${t.id}">${esc(t.label)}</button>`;
          }).join('')}
        </div>`;

    const styleVars = `--team-pri:${p.pri};--team-sec:${p.sec};--team-acc:${p.acc};--team-lit:${p.lit};--me-pri:${mp.pri};--me-sec:${mp.sec}`;
    const goYardBtn = (report.canPickForToday && ui().tab && ui().tab !== 'yard')
      ? btn('tab:yard', 'Open Yard ' + icon('arrow-right', 15), 'gold')
      : btn('close', report.canPickForToday ? 'Back to Yard' : 'Done', 'gold');

    return `<section class="scoutReport" style="${styleVars}" data-scout-owner="${r.id}" aria-label="Scouting report for ${esc(r.farm)}">
      <header class="scMasthead">
        <div class="scMastTop">
          <div class="scMastId">
            ${crestMarkup(s, r.id)}
            <div class="scMastText">
              <div class="scMastNameRow">
                <h3>${esc(r.farm)}</h3>
                ${r.pinned ? `<span class="scPinBadge" title="Pinned farm">${icon('pin', 12)}</span>` : ''}
              </div>
              <small>${esc(r.name)} · ${esc(r.division)}${r.rank ? ' #' + r.rank : ''} · ${r.wins}W–${report.form.seasonLosses}L</small>
            </div>
          </div>
          <div class="scMastRight">
            <span class="scStylePill">${styleBadge}${esc(r.styleName)}</span>
            <div class="scFormPips" aria-label="Recent results">${formPips}</div>
          </div>
        </div>
        <div class="scMastStats">
          <span>${coin(r.coins)}</span>
          <span>${icon('star', 13)} ${r.prestige} prestige</span>
          <span>${icon('trophy', 13)} ${r.titles} ${r.titles === 1 ? 'title' : 'titles'}</span>
          <span>Favors <b>${esc(r.favoriteName)}</b></span>
          ${report.history.rivalry >= 30 ? `<span class="scRivalChip">${icon('flame', 13)} ${esc(report.history.rivalryTier)} ${report.history.rivalry}</span>` : ''}
        </div>
      </header>
      ${reunionBanner}
      ${tabBar}
      <div id="sc-panel" class="scPanel" role="tabpanel"${activeTab !== 'all' ? ` aria-labelledby="sc-tab-${activeTab}"` : ''}>
        ${renderPanelBody(report, s, activeTab)}
      </div>
      <footer class="row foot scFooter">
        <div class="row compact">
          ${btn('owner:' + r.id, 'Farm sheet', 'outline')}
          ${report.history.canRematch ? btn('challenge:' + r.id, 'Rematch', 'outline') : ''}
        </div>
        ${goYardBtn}
      </footer>
    </section>`;
  }

  // --- Interactive dialog controller (local view state only, zero career mutation) ---

  function bindReportInteractions(root, report, state, customCourse = null) {
    if (!root || typeof root.querySelector !== 'function') return;
    const panel = root.querySelector('#sc-panel');
    const tabButtons = Array.from(root.querySelectorAll('[data-scout-tab]'));

    function activateTab(tabId, moveFocus = false) {
      if (!panel || !TABS.some(t => t.id === tabId)) return;
      for (const tb of tabButtons) {
        const isSel = tb.dataset.scoutTab === tabId;
        tb.classList.toggle('current', isSel);
        tb.setAttribute('aria-selected', String(isSel));
        tb.setAttribute('tabindex', isSel ? '0' : '-1');
        if (isSel && moveFocus && typeof tb.focus === 'function') tb.focus();
      }
      panel.setAttribute('aria-labelledby', 'sc-tab-' + tabId);
      // Re-analyze read-only in case player picked a different bird via choose:ID
      const fresh = analyze(report.ownerId, state, customCourse != null ? { course: customCourse } : {});
      panel.innerHTML = renderPanelBody(fresh.ok ? fresh : report, state, tabId);
    }

    function syncPickedCards() {
      const pickedId = ui().plan?.bird;
      const drillId = ui().plan?.drill?.bird ?? null;
      const cards = Array.from(root.querySelectorAll('[data-scout-card]'));
      for (const card of cards) {
        const cid = Number(card.dataset.scoutCard);
        const isPicked = cid === pickedId;
        card.classList.toggle('is-picked', isPicked);
        if (cid !== drillId) {
          const drillTag = card.querySelector('[data-scout-drill]');
          if (drillTag) drillTag.remove();
        }
        const pickBtn = card.querySelector('[data-scout-pick]');
        if (pickBtn) {
          pickBtn.classList.toggle('gold', isPicked);
          pickBtn.classList.toggle('green', !isPicked);
          pickBtn.classList.toggle('is-picked', isPicked);
          pickBtn.setAttribute('aria-pressed', String(isPicked));
          const birdObj = state?.birds?.[cid];
          const bName = birdObj ? birdObj.name : '';
          const tip = (isPicked ? 'Currently selected: ' : 'Select for today’s yard lineup: ') + bName;
          pickBtn.title = tip;
          pickBtn.setAttribute('aria-label', tip);
          pickBtn.innerHTML = isPicked ? `${icon('check', 14)} Picked for today` : `Pick ${esc(bName)}`;
        }
      }
      const pickedBird = state?.birds?.[pickedId];
      if (pickedBird) C.a11y?.announce?.(`Selected ${pickedBird.name} for today’s yard lineup`);
    }

    // The delegated game handler owns the pick. A microtask from this
    // inner listener could run before the click reaches document.
    root.syncPickedCards=syncPickedCards;
    root.addEventListener('click', e => {
      const tabBtn = e.target?.closest?.('[data-scout-tab]');
      if (tabBtn) {
        activateTab(tabBtn.dataset.scoutTab, false);
        return;
      }
    });

    const tabList = root.querySelector('[role="tablist"]');
    if (tabList) {
      tabList.addEventListener('keydown', e => {
        const idx = tabButtons.indexOf(e.target?.closest?.('[data-scout-tab]'));
        if (idx < 0) return;
        let next = -1;
        if (e.key === 'ArrowRight') next = (idx + 1) % tabButtons.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + tabButtons.length) % tabButtons.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabButtons.length - 1;
        if (next >= 0) {
          e.preventDefault();
          activateTab(tabButtons[next].dataset.scoutTab, true);
        }
      });
    }
  }

  function open(ownerId, opts = {}) {
    const s = getState(opts.state);
    const customCourse = Number.isInteger(opts.course) && C.courses?.[opts.course] ? opts.course : null;
    const report = analyze(ownerId, s, opts);
    const html = render(report, s, opts);
    const title = report.ok ? `Scouting · ${report.rival.farm}` : 'Rival Scouting';

    if (typeof ui().dialog === 'function') {
      ui().dialog(title, html);
      if (typeof document !== 'undefined' && typeof document.querySelector === 'function') {
        const root = document.querySelector('#popup .scoutReport');
        if (root && report.ok) bindReportInteractions(root, report, s, customCourse);
      }
      return { ok: report.ok, ownerId: report.ownerId, report, html, opened: true };
    }
    return { ok: report.ok, ownerId: report.ownerId, report, html, opened: false };
  }

  C.scouting = {
    open,
    analyze,
    render,
    resolveRival,
    teamPalette,
    tabs: TABS
  };
})();
