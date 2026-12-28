(() => {
  'use strict';
  const C = globalThis.CTL || (globalThis.CTL = {});

  const BID_FACTORS = [95, 105, 100, 85, 105, 80]; // 0:tactician,1:chaser,2:breeder,3:dealer,4:collector,5:thrifty
  const SKILL_NAMES = ['Dash', 'Forage', 'Flair'];
  const STYLE_TACTICIAN = 0;
  const STYLE_CHASER = 1;
  const STYLE_BREEDER = 2;
  const STYLE_DEALER = 3;
  const STYLE_COLLECTOR = 4;
  const STYLE_THRIFTY = 5;
  const BENCHMARK_OPPS = [
    { id: -1, base: [5, 5, 5], drill: [0, 0, 0], quirk: 0, pep: 4, run: 0, age: 2, sex: 'H' },
    { id: -2, base: [5, 5, 5], drill: [0, 0, 0], quirk: 1, pep: 4, run: 0, age: 2, sex: 'R' }
  ];

  // --- Shared Pure Helpers ---

  function windowMark(s) {
    return (s.season | 0) * 100 + (s.day | 0);
  }

  function ownerById(s, id) {
    if (!s || !Array.isArray(s.owners) || id < 0) return null;
    if (s.owners[id] && s.owners[id].id === id) return s.owners[id];
    for (let i = 0; i < s.owners.length; i++) {
      if (s.owners[i] && s.owners[i].id === id) return s.owners[i];
    }
    return null;
  }

  function sortedOwners(s) {
    return s.owners.filter(Boolean).slice().sort((a, b) => a.id - b.id);
  }

  function drillSum(b) {
    const d = Array.isArray(b.drill) ? b.drill : [0, 0, 0];
    return (d[0] | 0) + (d[1] | 0) + (d[2] | 0);
  }

  function effectiveSkill(b, k) {
    const base = Array.isArray(b.base) ? (b.base[k] | 0) : 5;
    const drill = Array.isArray(b.drill) ? (b.drill[k] | 0) : 0;
    return base + drill;
  }

  function markingKey(b) {
    const plumage = b.mist === 2 ? 4 : (b.color | 0);
    const pattern = (b.stripe | 0) > 0 ? 1 : 0;
    return plumage * 2 + pattern;
  }

  function hasAnyLoan(s, o) {
    if (!o || !Array.isArray(o.roster)) return false;
    for (let i = 0; i < o.roster.length; i++) {
      const b = s.birds[o.roster[i]];
      if (b && b.loan) return true;
    }
    return false;
  }

  function hasReplaceableLoan(s, o) {
    return Array.isArray(o.roster) && o.roster.length >= 2 && hasAnyLoan(s, o);
  }

  function projectedBuyRoster(s, o) {
    const count = o.roster.length;
    if (hasReplaceableLoan(s, o)) {
      // Buying a permanent bird lifts count to >=3, immediately returning oldest loan
      return count <= o.slots ? count : -1;
    }
    return count < o.slots ? count + 1 : -1;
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

  function canMate(a, b) {
    if (!a || !b) return false;
    if (a.loan || b.loan) return false;
    if (a.sex === b.sex) return false;
    if (a.age < 1 || a.age > 4 || b.age < 1 || b.age > 4) return false;
    return !areRelated(a, b);
  }

  function rosterBirds(s, o, excludeBirdId) {
    const out = [];
    for (let i = 0; i < o.roster.length; i++) {
      const id = o.roster[i];
      if (id === excludeBirdId) continue;
      const b = s.birds[id];
      if (b) out.push(b);
    }
    return out;
  }

  function hasValidPair(s, o, excludeBirdId) {
    const birds = rosterBirds(s, o, excludeBirdId);
    for (let i = 0; i < birds.length; i++) {
      for (let j = i + 1; j < birds.length; j++) {
        if (canMate(birds[i], birds[j])) return true;
      }
    }
    return false;
  }

  function canPairWithRoster(s, o, candidateBird) {
    if (!candidateBird || candidateBird.loan || candidateBird.age < 1 || candidateBird.age > 4) {
      return false;
    }
    for (let i = 0; i < o.roster.length; i++) {
      const b = s.birds[o.roster[i]];
      if (b && canMate(b, candidateBird)) return true;
    }
    return false;
  }

  function runPayout(b) {
    const pots = Array.isArray(C.pots) ? C.pots : [0, 0, 18, 32, 56, 96];
    const r = Math.min(Math.max(0, b.run | 0), pots.length - 1);
    return pots[r] || 0;
  }

  function ceil5Pct(v, pct) {
    return Math.floor((v * pct + 499) / 500) * 5;
  }

  function floor5Pct(v, pct) {
    return Math.floor((v * pct) / 500) * 5;
  }

  // --- Public Contract Functions: Pricing, Cap, Expansion ---

  function value(bird) {
    if (!bird || typeof bird !== 'object') {
      throw new Error('Invalid bird');
    }
    const ageTerm = Math.max(0, 5 - (bird.age | 0)) * 10;
    const drillTerm = drillSum(bird) * 15;
    const bestTerm = Math.min(Math.max(0, bird.best | 0), 5) * 5;
    const rareTerm = bird.mist === 2 && (bird.stripe | 0) > 0 ? 20 : 0;
    const family = bird.breed>=14?30:bird.breed>=9?15:bird.breed?5:0;
    return 90 + ageTerm + drillTerm + bestTerm + rareTerm + family;
  }

  function reserves(bird) {
    const v = value(bird);
    return [ceil5Pct(v, 50), floor5Pct(v, 125)];
  }

  function maxBid(s, o) {
    if (!s || !o || !Array.isArray(o.roster)) {
      throw new Error('Invalid state or owner');
    }
    const projected = projectedBuyRoster(s, o);
    if (projected < 0) return 0;
    const avail = C.spendable(o, projected);
    const cap = Math.floor(avail / 5) * 5;
    return cap > 0 ? cap : 0;
  }

  function expandCost(slots) {
    if (slots === 3) return 105;
    if (slots === 4) return 155;
    return 0;
  }

  function expand(s, o) {
    if (!s || !o || !Array.isArray(o.roster)) {
      throw new Error('Invalid state or owner');
    }
    if (o.slots >= 5) {
      throw new Error('Coop is already at maximum capacity');
    }
    const cost = expandCost(o.slots);
    if (!cost) {
      throw new Error('Invalid coop slot count');
    }
    const mark = windowMark(s);
    const key = o.id !== undefined ? o.id : 0;
    if (s.expanded && s.expanded[key] === mark) {
      throw new Error('Already expanded in this market window');
    }
    const avail = C.spendable(o, o.roster.length);
    if (avail < cost) {
      throw new Error('Insufficient spendable coins to expand coop');
    }
    C.money(s, o, -cost, `Expand coop to ${o.slots + 1} perches`);
    o.slots += 1;
    if (!s.expanded || typeof s.expanded !== 'object') {
      s.expanded = {};
    }
    s.expanded[key] = mark;
    return o.slots;
  }

  // --- Matchup Projection Helpers (Read-Only) ---

  function freshView(b) {
    return Object.assign({}, b, { pep: 4, run: 0 });
  }

  function majorityPct(chancesArr) {
    const raw = C.majority(chancesArr);
    return raw <= 1 ? raw * 100 : raw;
  }

  function birdWinPctOnCourse(s, bird, courseIdx, oppId) {
    const bFresh = freshView(bird);
    let oppBirds = null;
    if (oppId >= 0) {
      const opp = ownerById(s, oppId);
      if (opp && Array.isArray(opp.roster) && opp.roster.length > 0) {
        oppBirds = [];
        for (let i = 0; i < opp.roster.length; i++) {
          const ob = s.birds[opp.roster[i]];
          if (ob) oppBirds.push(freshView(ob));
        }
      }
    }
    if (!oppBirds || oppBirds.length === 0) {
      oppBirds = BENCHMARK_OPPS;
    }
    let total = 0;
    for (let i = 0; i < oppBirds.length; i++) {
      total += majorityPct(C.chances(bFresh, oppBirds[i], courseIdx, -1, -1));
    }
    return total / oppBirds.length;
  }

  function generalBirdRating(s, bird) {
    let total = 0;
    for (let c = 0; c < 6; c++) {
      total += birdWinPctOnCourse(s, bird, c, -1);
    }
    return total / 6;
  }

  function getNextTwoCourses(s, o) {
    const out = [];
    if (!Array.isArray(s.schedule)) return out;
    for (let offset = 1; offset <= 2; offset++) {
      const d = (s.day | 0) + offset;
      if (d >= 1 && d <= 7 && Array.isArray(s.schedule[d - 1])) {
        const dayFix = s.schedule[d - 1];
        for (let i = 0; i < dayFix.length; i++) {
          const f = dayFix[i];
          if (!f) continue;
          if (f.a === o.id) {
            out.push({ course: f.course, oppId: f.b });
            break;
          }
          if (f.b === o.id) {
            out.push({ course: f.course, oppId: f.a });
            break;
          }
        }
      } else if (d === 8) {
        out.push({ course: 6, oppId: -1 });
      }
    }
    return out;
  }

  function birdBeatOwner(s, birdId, buyerId) {
    const matches = s.matches;
    if (!Array.isArray(matches) || matches.length === 0) return false;
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      if (!m) continue;
      const ownerA = m.a !== undefined ? m.a : (Array.isArray(m.seats) ? m.seats[0] : -1);
      const ownerB = m.b !== undefined ? m.b : (Array.isArray(m.seats) ? m.seats[1] : -1);
      if (ownerA !== buyerId && ownerB !== buyerId) continue;
      const birdA = m.x;
      const birdB = m.y;
      const oppIsA = ownerB === buyerId;
      const oppBird = oppIsA ? birdA : birdB;
      if (oppBird !== birdId) continue;
      const oppOwner = oppIsA ? ownerA : ownerB;
      if (
        m.winner === oppOwner ||
        m.winBird === birdId ||
        (oppIsA && m.winner === 'a') ||
        (!oppIsA && m.winner === 'b') ||
        m.winnerSide === (oppIsA ? 0 : 1)
      ) {
        return true;
      }
    }
    return false;
  }

  // --- Listing Validation & Execution ---

  function canAffordListingFee(s, o, bird) {
    const projectedCoins = o.coins + runPayout(bird);
    return projectedCoins - 2 * C.bill(o.roster.length,o) >= 5;
  }

  function isBirdListable(s, o, bird) {
    if (!bird || bird.owner !== o.id || bird.status !== 'active') return false;
    if (!o.roster.includes(bird.id)) return false;
    if (o.roster.length < 3) return false;
    if (bird.loan) return false;
    if (bird.age < 1 || bird.age > 4) return false;
    if (bird.bought === s.season) return false;
    return true;
  }

  function validateListing(s, o, listing) {
    if (!listing || typeof listing !== 'object' || !Number.isInteger(listing.bird)) {
      throw new Error('Invalid listing object');
    }
    const bird = s.birds[listing.bird];
    if (!bird || bird.owner !== o.id || !o.roster.includes(bird.id) || bird.status !== 'active') {
      throw new Error('Listing bird is not an active bird owned by this farm');
    }
    if (o.roster.length < 3) {
      throw new Error('Must keep at least two entrants to list a bird');
    }
    if (bird.loan) {
      throw new Error('Loan birds cannot be listed');
    }
    if (bird.age < 1 || bird.age > 4) {
      throw new Error('Only birds aged 1 to 4 can be listed');
    }
    if (bird.bought === s.season) {
      throw new Error('Birds purchased this season cannot be listed');
    }
    const reserve = listing.reserve;
    if (!Number.isInteger(reserve) || reserve % 5 !== 0) {
      throw new Error('Reserve price must be a whole multiple of 5');
    }
    const [minR, maxR] = reserves(bird);
    if (reserve < minR || reserve > maxR) {
      throw new Error(`Reserve must be between ${minR} and ${maxR}`);
    }
    if (!canAffordListingFee(s, o, bird)) {
      throw new Error('Insufficient spendable coins for 5-coin listing fee');
    }
  }

  function commitListing(s, o, listing) {
    const bird = s.birds[listing.bird];
    if (bird.run >= 1) {
      C.bank(s, o, bird);
    }
    C.money(s, o, -5, `List ${bird.name} (#${bird.id})`);
  }

  function canListAny(s, o) {
    if (o.roster.length < 3) return false;
    for (let i = 0; i < o.roster.length; i++) {
      const b = s.birds[o.roster[i]];
      if (isBirdListable(s, o, b) && canAffordListingFee(s, o, b)) {
        return true;
      }
    }
    return false;
  }

  // --- AI Welfare (Rehoming), Expansion & Listing ---

  function pickWeakestRehome(s, o, excludeAge5) {
    const upcoming = getNextTwoCourses(s, o);
    const hadPair = hasValidPair(s, o);
    const candidates = [];
    for (let i = 0; i < o.roster.length; i++) {
      const b = s.birds[o.roster[i]];
      if (!b || b.loan) continue;
      if (excludeAge5 && b.age >= 5) continue;
      let score;
      if (upcoming.length > 0) {
        score = 0;
        for (let c = 0; c < upcoming.length; c++) {
          score += birdWinPctOnCourse(s, b, upcoming[c].course, upcoming[c].oppId);
        }
        score /= upcoming.length;
      } else {
        score = generalBirdRating(s, b);
      }
      // Prefer keeping breeding pairs intact and keeping younger higher-value birds
      const breaksPair = hadPair && !hasValidPair(s, o, b.id) ? 1 : 0;
      const agePenalty = b.age >= 5 ? -12 : (b.age === 4 ? -4 : 0);
      candidates.push({
        id: b.id,
        breaksPair,
        rank: score + agePenalty + (b.run >= 2 ? 3 : 0),
        val: value(b),
        age: b.age
      });
    }
    if (candidates.length === 0) return -1;
    candidates.sort((a, b) => {
      if (a.breaksPair !== b.breaksPair) return a.breaksPair - b.breaksPair;
      if (Math.abs(a.rank - b.rank) > 1e-6) return a.rank - b.rank;
      if (a.val !== b.val) return a.val - b.val;
      if (a.age !== b.age) return b.age - a.age;
      return a.id - b.id;
    });
    return candidates[0].id;
  }

  function aiWelfarePrepare(s, o) {
    // Return any stray cooperative loan when >= 3 birds are present
    while (o.roster.length >= 3 && hasAnyLoan(s, o)) {
      const prevLen = o.roster.length;
      C.returnLoan(s, o);
      if (o.roster.length >= prevLen) break;
    }

    if ((s.day | 0) < 8) {
      // Days 2 & 5: active feed days remain; prevent cash-poor rosters from spiraling into relief
      while (o.roster.length >= 3) {
        const twoDayFeed = 2 * C.bill(o.roster.length);
        const listable = canListAny(s, o);
        const severelyOverstaffed = o.roster.length >= 4 && o.coins < 2 * C.bill(o.roster.length - 1);
        const illiquidUnableToList = o.coins < twoDayFeed && !listable;
        if (!illiquidUnableToList && !severelyOverstaffed) break;
        const victimId = pickWeakestRehome(s, o, false);
        if (victimId < 0) break;
        C.rehome(s, o, victimId);
      }
    } else {
      // Day 8: age-5 birds retire automatically at fair night; only rehome surplus <5 if broke & unlistable
      while (o.roster.length >= 3) {
        let survivors = 0;
        for (let i = 0; i < o.roster.length; i++) {
          const b = s.birds[o.roster[i]];
          if (b && b.age < 5) survivors += 1;
        }
        if (survivors < 3) break;
        if (o.coins >= 2 * C.bill(survivors) || canListAny(s, o)) break;
        const victimId = pickWeakestRehome(s, o, true);
        if (victimId < 0) break;
        C.rehome(s, o, victimId);
      }
    }
  }

  function shouldAiExpand(s, o) {
    if (o.slots >= 5) return false;
    const cost = expandCost(o.slots);
    if (!cost) return false;
    const mark = windowMark(s);
    if (s.expanded && s.expanded[o.id] === mark) return false;
    const avail = C.spendable(o, o.roster.length);
    if (avail < cost) return false;

    const isDay8 = (s.day | 0) === 8;
    const pairReady = hasValidPair(s, o);
    const eggReserve = pairReady ? 60 : 0;

    let permanentOccupied = 0;
    for (let i = 0; i < o.roster.length; i++) {
      const b = s.birds[o.roster[i]];
      if (!b || b.loan) continue;
      if (isDay8 && b.age >= 5) continue;
      permanentOccupied += 1;
    }

    // Thrifty owners prefer a lean 2-bird rotation; only expand if avoiding heavy county dues
    if (o.style === STYLE_THRIFTY) {
      return isDay8 && o.slots === 3 && permanentOccupied >= 3 && pairReady && o.coins >= 500 + cost;
    }

    // Day 8: expand if full coop needs a spare perch to hatch an egg tonight
    if (isDay8 && permanentOccupied >= o.slots && pairReady) {
      if (o.slots === 3 && avail >= cost + 60) return true;
      if (o.slots === 4) {
        const extra = (o.style === STYLE_BREEDER || o.style === STYLE_COLLECTOR || o.style === STYLE_DEALER) ? 60 : 120;
        if (avail >= cost + extra) return true;
      }
    }

    // Day 8 wealth deployment: invest excess cash above the 500-coin county dues threshold
    if (isDay8 && permanentOccupied >= o.slots - 1 && avail >= cost + eggReserve) {
      if (o.slots === 3 && o.coins >= 520) return true;
      if (o.slots === 4 && o.coins >= 660 && (o.style === STYLE_BREEDER || o.style === STYLE_DEALER || o.style === STYLE_COLLECTOR)) {
        return true;
      }
    }

    // Mid-season expansion (Days 2 & 5): expand when full and able to still buy a recruit afterward
    if (!isDay8 && permanentOccupied >= o.slots) {
      const buyBuffer = (o.style === STYLE_DEALER || o.style === STYLE_COLLECTOR || o.style === STYLE_BREEDER) ? 105 : 125;
      if (o.slots === 3 && avail >= cost + buyBuffer) return true;
      if (o.slots === 4 && avail >= cost + buyBuffer + 50 && (o.style === STYLE_DEALER || o.style === STYLE_COLLECTOR)) {
        return true;
      }
    }

    return false;
  }

  function chooseAiListing(s, o) {
    if (o.roster.length < 3) return null;
    const upcoming = getNextTwoCourses(s, o);
    const isDay8 = (s.day | 0) === 8;
    const allBirds = rosterBirds(s, o, -1);

    // Compute per-bird projected scores on upcoming courses (or general 6-course rating on Day 8)
    const courseBest = upcoming.map(() => -1);
    const birdScores = new Map();

    for (let i = 0; i < allBirds.length; i++) {
      const b = allBirds[i];
      if (upcoming.length > 0) {
        const sc = [];
        let sum = 0;
        for (let c = 0; c < upcoming.length; c++) {
          const pct = birdWinPctOnCourse(s, b, upcoming[c].course, upcoming[c].oppId);
          sc.push(pct);
          sum += pct;
          if (pct > courseBest[c]) courseBest[c] = pct;
        }
        birdScores.set(b.id, { sc, avg: sum / upcoming.length });
      } else {
        const avg = generalBirdRating(s, b);
        birdScores.set(b.id, { sc: [avg], avg });
      }
    }

    // Identify top 2 birds overall (for dealer/day-8 checks)
    const rankedAll = allBirds.slice().sort((a, b) => {
      const da = birdScores.get(a.id).avg;
      const db = birdScores.get(b.id).avg;
      if (Math.abs(db - da) > 1e-6) return db - da;
      return a.id - b.id;
    });
    const topTwoIds = new Set(rankedAll.slice(0, 2).map(b => b.id));
    const bestGeneral = rankedAll.length > 0 ? birdScores.get(rankedAll[0].id).avg : 50;
    const secondGeneral = rankedAll.length > 1 ? birdScores.get(rankedAll[1].id).avg : bestGeneral;

    const cashBelowThreeDays = o.coins < 3 * C.bill(o.roster.length);
    const hadPair = hasValidPair(s, o);

    // Gather eligible listable candidates
    const candidates = [];
    for (let i = 0; i < allBirds.length; i++) {
      const b = allBirds[i];
      if (!isBirdListable(s, o, b)) continue;
      if (!canAffordListingFee(s, o, b)) continue;

      const info = birdScores.get(b.id);
      let minGap = 0;
      if (upcoming.length > 0) {
        minGap = Infinity;
        for (let c = 0; c < upcoming.length; c++) {
          const gap = courseBest[c] - info.sc[c];
          if (gap < minGap) minGap = gap;
        }
      } else {
        minGap = Math.max(0, secondGeneral - info.avg);
      }

      const breaksPair = hadPair && !hasValidPair(s, o, b.id);
      candidates.push({
        bird: b,
        avg: info.avg,
        minGap,
        inTopTwo: topTwoIds.has(b.id),
        breaksPair,
        val: value(b)
      });
    }

    if (candidates.length === 0) return null;

    // Select lowest projected contributor (preferring not to break breeder pairs or active chaser streaks)
    candidates.sort((a, b) => {
      // Breeders protect their only breeding pair unless cash-strapped
      if (o.style === STYLE_BREEDER && !cashBelowThreeDays && a.breaksPair !== b.breaksPair) {
        return a.breaksPair ? 1 : -1;
      }
      // Chasers protect an active 3+ win streak unless cash-strapped
      if (o.style === STYLE_CHASER && !cashBelowThreeDays) {
        const aHot = a.bird.run >= 3 ? 1 : 0;
        const bHot = b.bird.run >= 3 ? 1 : 0;
        if (aHot !== bHot) return aHot - bHot;
      }
      // Dealers prefer listing trained surplus birds that aren't in their top two
      if (o.style === STYLE_DEALER && !cashBelowThreeDays) {
        const aDeal = (!a.inTopTwo && (drillSum(a.bird) > 0 || a.bird.best >= 2)) ? 1 : 0;
        const bDeal = (!b.inTopTwo && (drillSum(b.bird) > 0 || b.bird.best >= 2)) ? 1 : 0;
        if (aDeal !== bDeal) return bDeal - aDeal;
      }
      if (Math.abs(a.avg - b.avg) > 1e-6) return a.avg - b.avg;
      if (Math.abs(b.minGap - a.minGap) > 1e-6) return b.minGap - a.minGap;
      if (a.bird.age !== b.bird.age) return b.bird.age - a.bird.age;
      return a.bird.id - b.bird.id;
    });

    const pick = candidates[0];

    // Decide whether to list per §09 policy
    let shouldList = false;

    if (cashBelowThreeDays) {
      shouldList = true;
    } else if (upcoming.length > 0 && pick.minGap >= 8) {
      // Trails both best fits by >= 8 percentage points
      shouldList = true;
    } else if (o.style === STYLE_DEALER && !pick.inTopTwo) {
      // Dealers list surplus birds when their best pair stays intact
      if (o.roster.length >= 4 || drillSum(pick.bird) > 0 || pick.bird.best >= 2 || pick.minGap >= 4) {
        shouldList = true;
      }
    } else if (o.style === STYLE_THRIFTY && !pick.inTopTwo) {
      // Thrifty owners prefer a 2-bird rotation and trim surplus
      if (o.roster.length >= 4 || pick.minGap >= 4 || o.coins < 4 * C.bill(o.roster.length)) {
        shouldList = true;
      }
    } else if (isDay8) {
      // Day 8 roster trimming: shed weak surplus, full-coop excess before fair night egg
      const survivors = allBirds.filter(b => !b.loan && b.age < 5).length;
      if (o.roster.length >= 4 && !pick.inTopTwo && !pick.breaksPair) {
        shouldList = true;
      } else if (survivors >= o.slots && hadPair && !pick.breaksPair && !pick.inTopTwo) {
        shouldList = true;
      } else if (!pick.inTopTwo && bestGeneral - pick.avg >= 6 && !pick.breaksPair) {
        shouldList = true;
      }
    } else if (o.roster.length >= 4 && !pick.inTopTwo && pick.minGap >= 5) {
      // 4+ bird stables trim clear surplus to stay solvent
      shouldList = true;
    }

    // Protect breeder's only pair and chaser's 3+ streak when not cash-poor
    if (shouldList && !cashBelowThreeDays) {
      if (o.style === STYLE_BREEDER && pick.breaksPair) shouldList = false;
      if (o.style === STYLE_CHASER && pick.bird.run >= 3) shouldList = false;
    }

    if (!shouldList) return null;

    // Match the hatchery's pricing for a bird that failed to sell in the previous window.
    const v = pick.val;
    const [minR, maxR] = reserves(pick.bird);
    const distressed = o.coins < 2 * C.bill(o.roster.length) + 15;
    const repeated = s.sales.some(lot => lot.seller === o.id && lot.bird === pick.bird.id && lot.winner < 0);
    const targetPct = distressed || repeated ? 75 : 90;
    const reserve = Math.max(minR, Math.min(maxR, ceil5Pct(v, targetPct)));

    return { bird: pick.bird.id, reserve };
  }

  // --- Public Contract Function: catalogue ---

  function catalogue(s, humanListing) {
    if (!s || !Array.isArray(s.owners) || !s.birds) {
      throw new Error('Invalid state');
    }
    const human = ownerById(s, 0);
    if (!human) {
      throw new Error('Human owner not found');
    }

    // Validate human listing completely BEFORE mutating any world state
    if (humanListing !== null && humanListing !== undefined) {
      validateListing(s, human, humanListing);
    }

    // Process all simulated owners independently of humanListing (deterministic ID order)
    const aiLots = [];
    const owners = sortedOwners(s);
    for (let i = 0; i < owners.length; i++) {
      const o = owners[i];
      if (o.id === 0) continue;

      aiWelfarePrepare(s, o);

      if (shouldAiExpand(s, o)) {
        expand(s, o);
      }

      const aiListing = chooseAiListing(s, o);
      if (aiListing) {
        commitListing(s, o, aiListing);
        aiLots.push({ bird: aiListing.bird, seller: o.id, reserve: aiListing.reserve });
      }
    }

    // Commit human listing if submitted
    const lots = [];
    if (humanListing !== null && humanListing !== undefined) {
      commitListing(s, human, humanListing);
      lots.push({ bird: humanListing.bird, seller: 0, reserve: humanListing.reserve });
    }
    for (let i = 0; i < aiLots.length; i++) {
      lots.push(aiLots[i]);
    }

    // Fill catalogue to 12 lots with alternating-sex hatchery supply (75% of V rounded up to 5)
    let hatchIdx = 0;
    while (lots.length < 12) {
      const isHen = (((s.season | 0) + (s.day | 0) + hatchIdx) & 1) === 0;
      const kind = isHen ? 'lotHen' : 'lotRooster';
      const b = C.spawn(s, -1, kind, `market-${hatchIdx}`);
      b.owner = -1;
      b.status = 'lot';
      const v = value(b);
      const [minR, maxR] = reserves(b);
      const reserve = Math.max(minR, Math.min(maxR, ceil5Pct(v, 75)));
      lots.push({ bird: b.id, seller: -1, reserve });
      hatchIdx += 1;
    }

    s.lots = lots;
    return s.lots;
  }

  // --- AI Bidding Policy (§08 & §09) ---

  function plannedEggBudget(s, o) {
    // Loan recovery always takes priority over saving for an egg
    if (hasAnyLoan(s, o)) return 0;
    if (!hasValidPair(s, o)) return 0;

    const d = s.day | 0;
    if (d === 8) return 60;
    if (d === 5) {
      if (o.style === STYLE_BREEDER) return 60;
      return o.coins < 260 ? 30 : 0;
    }
    if (d === 2 && o.style === STYLE_BREEDER) return 30;
    return 0;
  }

  function bestRosterSkills(s, o) {
    const best = [0, 0, 0];
    let hasPermanent = false;
    for (let i = 0; i < o.roster.length; i++) {
      const b = s.birds[o.roster[i]];
      if (!b) continue;
      if (!b.loan) hasPermanent = true;
    }
    for (let i = 0; i < o.roster.length; i++) {
      const b = s.birds[o.roster[i]];
      if (!b) continue;
      if (hasPermanent && b.loan) continue;
      for (let k = 0; k < 3; k++) {
        const eff = effectiveSkill(b, k);
        if (eff > best[k]) best[k] = eff;
      }
    }
    return best;
  }

  function rosterMarkingSet(s, o) {
    const set = new Set();
    for (let i = 0; i < o.roster.length; i++) {
      const b = s.birds[o.roster[i]];
      if (b && !b.loan) set.add(markingKey(b));
    }
    return set;
  }

  function chooseAiBid(s, o) {
    const legalCap = maxBid(s, o);
    if (legalCap <= 0) return null;

    const hasLoan = hasReplaceableLoan(s, o);
    const projected = projectedBuyRoster(s, o);
    const eggReserve = plannedEggBudget(s, o);
    const budgetCap = Math.floor(Math.max(0, legalCap - eggReserve) / 5) * 5;
    if (budgetCap <= 0) return null;

    const style = o.style >= 0 && o.style < BID_FACTORS.length ? o.style : 0;
    const bidFactor = BID_FACTORS[style];
    const hasPair = hasValidPair(s, o);
    const bestSkills = bestRosterSkills(s, o);
    const ownedMarkings = style === STYLE_COLLECTOR ? rosterMarkingSet(s, o) : null;
    const favSkill = o.favorite >= 0 && o.favorite <= 2 ? o.favorite : 0;

    // Roster appetite: avoid over-buying into unprofitable 4-5 bird feed burn
    const nonLoanCount = o.roster.filter(id => s.birds[id] && !s.birds[id].loan).length;

    let bestChoice = null;

    for (let i = 0; i < s.lots.length; i++) {
      const lot = s.lots[i];
      if (!lot || lot.seller === o.id) continue;
      if (budgetCap < lot.reserve) continue;

      const b = s.birds[lot.bird];
      if (!b) continue;

      const v = value(b);
      const reasons = [];

      // 1. Missing breeding sex (+20) vs needed specialist (+15), whichever is larger
      let breedBonus = 0;
      let breedTag = '';
      if (!hasPair && canPairWithRoster(s, o, b)) {
        breedBonus = 20;
        breedTag = b.sex === 'H' ? 'Needs breeding hen' : 'Needs breeding rooster';
      }

      let specBonus = 0;
      let specTag = '';
      let bestGain = 0;
      let bestSkillIdx = -1;
      for (let k = 0; k < 3; k++) {
        const eff = effectiveSkill(b, k);
        const gain = eff - bestSkills[k];
        if (eff >= 6 && gain > 0) {
          if (
            gain > bestGain ||
            (gain === bestGain && k === favSkill) ||
            (gain === bestGain && bestSkillIdx !== favSkill && eff > effectiveSkill(b, bestSkillIdx))
          ) {
            bestGain = gain;
            bestSkillIdx = k;
          }
        }
      }
      if (bestSkillIdx >= 0) {
        specBonus = 15;
        specTag = `Needs ${SKILL_NAMES[bestSkillIdx]}`;
      } else if (hasLoan) {
        specBonus = 15;
        specTag = 'Replaces loan';
      }

      let needBonus = 0;
      if (breedBonus >= specBonus && breedBonus > 0) {
        needBonus = breedBonus;
        reasons.push(breedTag);
      } else if (specBonus > 0) {
        needBonus = specBonus;
        reasons.push(specTag);
      }

      // 2. Collector bonus (+15 for a new visible marking)
      let collectorBonus = 0;
      if (style === STYLE_COLLECTOR && ownedMarkings && !ownedMarkings.has(markingKey(b))) {
        collectorBonus = 15;
        if (b.mist === 2 && (b.stripe | 0) > 0) {
          reasons.push('Rare lavender barred');
        } else if (b.mist === 2) {
          reasons.push('New lavender plumage');
        } else if ((b.stripe | 0) > 0) {
          reasons.push('New barred marking');
        } else {
          reasons.push('New plumage');
        }
      }

      // 3. Rivalry with published seller (+5 if bird previously beat the buyer)
      let rivalBonus = 0;
      if (
        lot.seller >= 0 &&
        o.rivalry &&
        (o.rivalry[lot.seller] | 0) >= 30 &&
        birdBeatOwner(s, b.id, o.id)
      ) {
        rivalBonus = 5;
        reasons.push('Rival bird');
      }

      // 4. Seeded -5, 0, or +5 valuation variation
      const jitter = (C.int(s, 3, 'bid-var', o.id, lot.bird) - 1) * 5;

      // Combine in hundredths and round down to multiple of 5
      // Loan holders actively rebuild. Collectors and breeders pay for missing bloodlines.
      const newLine=b.breed&&!o.roster.some(id=>s.birds[id].breed===b.breed);
      const bloodline=newLine&&(style===STYLE_COLLECTOR||style===STYLE_BREEDER)?10:0;
      if(bloodline)reasons.push('New bloodline');
      const rebuild=hasLoan?(nonLoanCount?10:20):0;
      const raw100 = v * bidFactor + (needBonus + collectorBonus + rivalBonus + jitter + bloodline + rebuild) * 100;
      const valuation = Math.floor(raw100 / 500) * 5;
      // On fair day a bid for a missing parent must leave room for the egg and tomorrow's feed.
      const eggHold = s.day===8 && breedBonus && !hasLoan && projected<o.slots;
      const pairCap = eggHold ? Math.max(0,Math.floor((C.spendable(o,projected+1)-60)/5)*5) : budgetCap;
      const bidMax = Math.min(valuation, budgetCap, pairCap);

      if (bidMax < lot.reserve) continue;

      const surplus = bidMax - lot.reserve;
      const trueSurplus = valuation - lot.reserve;

      // Require positive surplus unless desperately replacing a cooperative loan at reserve
      if (trueSurplus <= 0 && !hasLoan) continue;

      // Style & roster-size prudence checks (skip unprofitable over-expansion)
      if (!hasLoan) {
        if (style === STYLE_THRIFTY && nonLoanCount >= 2) {
          if (nonLoanCount >= 3 && (surplus < 30 || o.coins < 480)) continue;
          if (nonLoanCount === 2 && (surplus < 20 || o.coins - bidMax < 3 * C.bill(projected))) continue;
        } else if (nonLoanCount >= 3) {
          if (o.coins - bidMax < 3 * C.bill(projected)) continue;
          const styleHungry =
            style === STYLE_DEALER ||
            (style === STYLE_COLLECTOR && collectorBonus > 0) ||
            (style === STYLE_BREEDER && breedBonus > 0);
          if (!styleHungry && surplus < 15) continue;
        }
      }

      // Lot selection score: primarily surplus, with authentic style preferences for public history & needs
      // Farms have different shortlists, including affordable second choices.
      // Preference only affects which lot to pursue, never the clearing price.
      const preference=C.int(s,hasLoan?101:81,'shortlist',o.id,b.id);
      let selectionScore = Math.min(surplus,24) + preference + (b.base[favSkill]>=6?5:0);
      if (lot.seller >= 0 && (b.best >= 2 || b.titles > 0 || drillSum(b) > 0)) {
        if (style === STYLE_COLLECTOR || style === STYLE_CHASER) {
          selectionScore += 10;
        } else if (style === STYLE_TACTICIAN && specBonus > 0) {
          selectionScore += 6;
        }
      }
      if (breedBonus > 0 && style === STYLE_BREEDER) {
        selectionScore += 8;
      }
      if (rivalBonus > 0) {
        selectionScore += 6;
      }
      if (hasLoan && specBonus > 0) {
        selectionScore += 4;
      }

      const tieKey = C.int(s, 10000, 'lot-pick', o.id, lot.bird);

      if (reasons.length === 0) {
        if (style === STYLE_DEALER) {
          reasons.push('Dealer bargain');
        } else if (style === STYLE_CHASER && b.best >= 2) {
          reasons.push('Streak upside');
        } else if (drillSum(b) > 0) {
          reasons.push('Trained value');
        } else if (lot.seller >= 0 && b.wins > 0) {
          reasons.push('Proven winner');
        } else {
          reasons.push('Value fit');
        }
      }

      if (
        !bestChoice ||
        selectionScore > bestChoice.selectionScore ||
        (selectionScore === bestChoice.selectionScore && trueSurplus > bestChoice.trueSurplus) ||
        (selectionScore === bestChoice.selectionScore && trueSurplus === bestChoice.trueSurplus && tieKey > bestChoice.tieKey)
      ) {
        bestChoice = {
          bird: lot.bird,
          max: bidMax,
          reason: reasons.join(', '),
          selectionScore,
          trueSurplus,
          tieKey
        };
      }
    }

    if (!bestChoice) return null;
    return {
      bird: bestChoice.bird,
      max: bestChoice.max,
      reason: bestChoice.reason
    };
  }

  // --- Sealed Bid Sorting & Clearing (§08) ---

  function sortLotBids(s, lotBird, rawBids) {
    if (rawBids.length <= 1) return rawBids.slice();
    const byMax = new Map();
    for (let i = 0; i < rawBids.length; i++) {
      const item = rawBids[i];
      if (!byMax.has(item.max)) byMax.set(item.max, []);
      byMax.get(item.max).push(item);
    }
    const maxLevels = Array.from(byMax.keys()).sort((a, b) => b - a);
    const ordered = [];
    for (let m = 0; m < maxLevels.length; m++) {
      const lvl = maxLevels[m];
      // Sort by owner ID first so tie-break draw is strictly independent of submission order
      const group = byMax.get(lvl).slice().sort((a, b) => a.owner - b.owner);
      for (let i = group.length - 1; i > 0; i--) {
        const j = C.int(s, i + 1, 'lot-tie', lotBird, lvl, i);
        const tmp = group[i];
        group[i] = group[j];
        group[j] = tmp;
      }
      for (let i = 0; i < group.length; i++) {
        ordered.push(group[i]);
      }
    }
    return ordered;
  }

  function validateHumanBid(s, human, bid) {
    if (!bid || typeof bid !== 'object') {
      throw new Error('Invalid bid object');
    }
    const lot = s.lots.find(l => l && l.bird === bid.bird);
    if (!lot) {
      throw new Error('Bid lot does not exist in the current catalogue');
    }
    if (lot.seller === human.id) {
      throw new Error('Cannot bid on your own lot');
    }
    if (!Number.isInteger(bid.max) || bid.max <= 0 || bid.max % 5 !== 0) {
      throw new Error('Bid maximum must be a positive multiple of 5');
    }
    if (bid.max < lot.reserve) {
      throw new Error(`Bid must meet the reserve of ${lot.reserve}`);
    }
    const cap = maxBid(s, human);
    if (cap <= 0 || bid.max > cap) {
      throw new Error(`Bid exceeds maximum legal bid of ${cap}`);
    }
  }

  function pruneStaleHatcheryBirds(s, receipts) {
    const keep = new Set();
    for (let i = 0; i < receipts.length; i++) {
      keep.add(receipts[i].bird);
    }
    const keys = Object.keys(s.birds);
    for (let i = 0; i < keys.length; i++) {
      const b = s.birds[keys[i]];
      if (
        b &&
        b.owner === -1 &&
        b.status === 'lot' &&
        !keep.has(b.id) &&
        (b.starts | 0) === 0 &&
        (!Array.isArray(b.transfers) || b.transfers.length === 0)
      ) {
        delete s.birds[keys[i]];
      }
    }
  }

  // --- Public Contract Function: settle ---

  function settle(s, humanBid) {
    if (!s || !Array.isArray(s.owners) || !s.birds) {
      throw new Error('Invalid state');
    }
    if (!Array.isArray(s.lots) || s.lots.length === 0) {
      throw new Error('No active lots to settle');
    }
    const human = ownerById(s, 0);
    if (!human) {
      throw new Error('Human owner not found');
    }

    // Validate human bid strictly BEFORE any simulation or mutation
    if (humanBid !== null && humanBid !== undefined) {
      validateHumanBid(s, human, humanBid);
    }

    // Prepare per-lot bid buckets
    const bidsByLot = new Map();
    const lotMap = new Map();
    for (let i = 0; i < s.lots.length; i++) {
      const lot = s.lots[i];
      if (!lot || !s.birds[lot.bird]) {
        throw new Error('Catalogue contains an invalid lot');
      }
      if (lotMap.has(lot.bird)) {
        throw new Error('Duplicate bird in catalogue');
      }
      if (lot.seller >= 0 && s.birds[lot.bird].owner !== lot.seller) {
        throw new Error('Lot seller no longer owns listed bird');
      }
      bidsByLot.set(lot.bird, []);
      lotMap.set(lot.bird, lot);
    }

    // Compute all simulated owners' sealed maximums independently of humanBid
    const owners = sortedOwners(s);
    for (let i = 0; i < owners.length; i++) {
      const o = owners[i];
      if (o.id === 0) continue;
      const simBid = chooseAiBid(s, o);
      if (!simBid) continue;
      const lot = lotMap.get(simBid.bird);
      if (!lot || lot.seller === o.id) continue;
      const cap = maxBid(s, o);
      if (
        Number.isInteger(simBid.max) &&
        simBid.max > 0 &&
        simBid.max % 5 === 0 &&
        simBid.max >= lot.reserve &&
        simBid.max <= cap
      ) {
        bidsByLot.get(simBid.bird).push({
          owner: o.id,
          max: simBid.max,
          reason: simBid.reason
        });
      }
    }

    // Add human bid after all simulated bids are frozen
    if (humanBid !== null && humanBid !== undefined) {
      bidsByLot.get(humanBid.bird).push({
        owner: human.id,
        max: humanBid.max,
        reason: 'Your bid'
      });
    }

    // Clear every lot and build receipts
    const receipts = [];
    const sold = [];
    for (let i = 0; i < s.lots.length; i++) {
      const lot = s.lots[i];
      const ordered = sortLotBids(s, lot.bird, bidsByLot.get(lot.bird) || []);
      if (ordered.length === 0) {
        receipts.push({
          bird: lot.bird,
          seller: lot.seller,
          reserve: lot.reserve,
          bids: [],
          winner: -1,
          price: 0,
          fee: 0
        });
        continue;
      }
      const winner = ordered[0].owner;
      const price = ordered.length === 1 ? lot.reserve : Math.min(ordered[0].max, ordered[1].max + 5);
      const fee = lot.seller >= 0 ? Math.ceil(price / 10) : 0;
      const receipt = {
        bird: lot.bird,
        seller: lot.seller,
        reserve: lot.reserve,
        bids: ordered,
        winner,
        price,
        fee
      };
      receipts.push(receipt);
      sold.push(receipt);
    }

    // Settle all sales together: Step 1 - payments and seller removals
    for (let i = 0; i < sold.length; i++) {
      const r = sold[i];
      const b = s.birds[r.bird];
      const buyer = ownerById(s, r.winner);
      C.money(s, buyer, -r.price, `Bought ${b.name} (#${b.id})`);
      if (r.seller >= 0) {
        const seller = ownerById(s, r.seller);
        C.money(s, seller, r.price - r.fee, `Sold ${b.name} (#${b.id})`);
        const idx = seller.roster.indexOf(r.bird);
        if (idx >= 0) seller.roster.splice(idx, 1);
      }
    }

    // Step 2 - transfer birds to buyers and return any replaceable loan
    for (let i = 0; i < sold.length; i++) {
      const r = sold[i];
      const b = s.birds[r.bird];
      const buyer = ownerById(s, r.winner);
      b.owner = buyer.id;
      b.status = 'active';
      b.bought = s.season;
      if (!Array.isArray(b.transfers)) b.transfers = [];
      b.transfers.push({
        from: r.seller,
        to: buyer.id,
        price: r.price,
        season: s.season,
        day: s.day
      });
      buyer.roster.push(b.id);
      if (buyer.roster.length >= 3 && hasAnyLoan(s, buyer)) {
        C.returnLoan(s, buyer);
      }
    }

    // Step 3 - record runner-up rivalry (+10 toward winner per §09)
    for (let i = 0; i < sold.length; i++) {
      const r = sold[i];
      if (r.bids.length >= 2) {
        const b = s.birds[r.bird];
        const winnerOwner = ownerById(s, r.winner);
        const runnerUpId = r.bids[1].owner;
        C.grudge(
          s,
          runnerUpId,
          r.winner,
          10,
          `Outbid by ${winnerOwner.farm} for ${b.name} (#${b.id}) at ${r.price}c`, b.id
        );
      }
    }

    // Store receipts for latest window, close catalogue, and keep unsold hatchery references alive
    for(const sale of receipts){
      sale.id=[s.season,s.day,sale.bird].join('/');
      sale.day=s.day;sale.season=s.season;
    }
    s.sales = receipts;
    s.lots = [];
    pruneStaleHatcheryBirds(s, receipts);

    return receipts;
  }

  // Scout only public information. The player's listing may sell in this same window.
  function activeMates(s, candidate) {
    const listed=s.lots.find(l=>l.seller===0)?.bird;
    return rosterBirds(s,s.owners[0],listed).filter(b=>b.status==='active'&&canMate(b,candidate));
  }
  function farmHasPair(s) {
    return s.owners[0].roster.some(id=>!s.lots.some(l=>l.seller===0&&l.bird===id)&&activeMates(s,s.birds[id]).length);
  }
  function marketPair(s,b,target=null) {
    let pick=null;
    const recipes=new Set();
    for(const mate of activeMates(s,b)){
      const types=C.eggTypes(b,mate);
      for(const type of types)recipes.add(type);
      if(target!=null&&!types.includes(target))continue;
      const fresh=types.filter(t=>t&&!s.discoveries?.[t]);
      const breed=target??fresh.at(-1)??types.at(-1);
      const score=Number(!!fresh.length)*35+fresh.length*3+breed+Math.min(5-b.age,5-mate.age)*5+
        Number(!!C.marketEntry(s,mate)?.won)*10;
      if(!pick||score>pick.score)pick={score,mate:mate.id,pair:b.sex==='H'?[b.id,mate.id]:[mate.id,b.id],breed,fresh};
    }
    return pick&&{...pick,recipes:[...recipes].sort((a,b)=>a-b)};
  }
  function pairLots(s,target=null){
    const cap=maxBid(s,s.owners[0]);
    return s.lots.filter(l=>l.seller!==0).map(l=>{
      const b=s.birds[l.bird],pick=marketPair(s,b,target);
      return pick&&{...l,...pick,score:pick.score+value(b)-l.reserve+(4-b.age)*8};
    }).filter(Boolean).sort((a,b)=>Number(a.reserve>cap)-Number(b.reserve>cap)||b.score-a.score||a.bird-b.bird);
  }

  Object.assign(C, {
    farmHasPair,marketPair,pairLots,
    value,
    reserves,
    maxBid,
    expand,
    catalogue,
    settle
  });
})();
