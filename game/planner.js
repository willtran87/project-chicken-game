(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const STYLE = Object.freeze({
    TACTICIAN: 0,
    CHASER: 1,
    BREEDER: 2,
    DEALER: 3,
    COLLECTOR: 4,
    THRIFTY: 5,
  });

  const EGG_COST = 60;
  const DRILL_COST = 20;
  const EPS = 1e-9;

  // Ground-symmetric 5/5/5 benchmark pool (one of each quirk 0..5) used only
  // when an opponent's roster is unavailable.
  const NEUTRAL_OPP_POOL = Object.freeze(
    [0, 1, 2, 3, 4, 5].map((quirk) =>
      Object.freeze({
        id: -(quirk + 1),
        base: Object.freeze([5, 5, 5]),
        drill: Object.freeze([0, 0, 0]),
        quirk,
        pep: 4,
        run: 0,
        age: 2,
        sex: quirk % 2 === 0 ? 'H' : 'R',
        mist: 0,
        stripe: 0,
        color: 0,
        best: 0,
        loan: false,
      })
    )
  );

  // 63 simulated owners (IDs 1..63): [name, farm, style, risk, favorite]
  // Exact GDD style counts: 12 tacticians (0), 11 chasers (1), 10 breeders (2),
  // 10 dealers (3), 10 collectors (4), 10 thrifty (5).
  // Favorites balanced: 21 Dash (0), 21 Forage (1), 21 Flair (2).
  const IDENTITIES = Object.freeze([
    ['Moss', 'Turnip Athletic', 0, 40, 0],
    ['Kit', 'Red Comb Club', 1, 85, 2],
    ['June', 'Bellweather', 2, 45, 1],
    ['Basil', 'Five Barrows', 3, 55, 1],
    ['Nell Button', 'Velvet Spur', 4, 50, 2],
    ['Finch', 'Spare Change', 5, 20, 0],

    ['Clara Pimm', 'Chalkboard Yard', 0, 38, 1],
    ['Rocco Flare', 'Lantern Dashers', 1, 88, 0],
    ['Hattie Clover', 'Warm Straw Nest', 2, 43, 2],
    ['Milo Penn', 'Gavel & Grain', 3, 58, 0],
    ['Cedric Plume', 'Lavender Lane', 4, 52, 0],
    ['Ethel Copper', 'Two-Perch Patch', 5, 18, 1],

    ['Arthur Loom', 'Clockwork Coop', 0, 42, 2],
    ['Roxy Sparks', 'Wildfire Perch', 1, 82, 1],
    ['Silas Orchard', 'Appleblossom Hatch', 2, 47, 0],
    ['Vera Tally', 'Market Square Roost', 3, 52, 2],
    ['Iris Thimble', 'Painted Plume', 4, 48, 1],
    ['Burt Tuppence', 'Tin Can Coop', 5, 16, 2],

    ['Margo Vance', "Surveyor's Roost", 0, 36, 0],
    ['Dante Bell', 'Double or Cluck', 1, 90, 0],
    ['Winnie Brood', 'Speckled Shell', 2, 41, 1],
    ['Felix Crumb', 'Crossroads Trading', 3, 59, 1],
    ['Alistair Shawl', 'Curio Coop', 4, 54, 2],
    ['Agnes Darning', 'Mended Fence', 5, 22, 0],

    ['Gideon Pike', 'Millpond United', 0, 44, 1],
    ['Ruby Hawthorn', 'Bunting Blitz', 1, 84, 2],
    ['Enoch Mallow', 'Hearthstone Fowl', 2, 49, 2],
    ['Lydia Croft', 'Silver Scale Coops', 3, 51, 0],
    ['Maud Trinket', 'Blue Bunting Barn', 4, 46, 0],
    ['Percy Farthing', 'Half-Scoop Feed', 5, 20, 1],

    ['Sybil Crane', 'Checkered Fence', 0, 39, 2],
    ['Bram Colt', 'Gallop & Grit', 1, 87, 0],
    ['Flora Dell', 'Cloverfield Line', 2, 44, 0],
    ['Samson Cart', 'Wagonwheel Poultry', 3, 57, 2],
    ['Edwin Locket', 'Moonfeather Hall', 4, 53, 1],
    ['Millie Jar', 'Rainy Day Roost', 5, 24, 2],

    ['Hector Bramble', 'Alderbrook Sporting', 0, 41, 0],
    ['Zelda Rook', 'Tin Horn Flyers', 1, 81, 1],
    ['Amos Barley', 'Golden Yolk Acre', 2, 46, 1],
    ['Greer Cobble', 'Fairground Exchange', 3, 53, 1],
    ['Estelle Lace', 'Porcelain Perch', 4, 47, 2],
    ['Neddy Thatch', 'Lean-To Poultry', 5, 17, 0],

    ['Nora Tiller', 'Compass Meadow', 0, 37, 1],
    ['Toby Buck', 'Brass Band Runners', 1, 89, 2],
    ['Greta Reed', 'Willowbranch Stud', 2, 42, 2],
    ['Jasper Weigh', 'Turnstile Barn', 3, 56, 0],
    ['Thaddeus Wren', 'Rosette Gallery', 4, 55, 0],
    ['Ruthie Pinch', 'Last Kernel Yard', 5, 23, 1],

    ['Otis Fenn', 'Ledger & Latch', 0, 43, 2],
    ['Lola Swift', 'Ciderhouse Rockets', 1, 83, 0],
    ['Caleb Thistle', 'Quiet Hollow Hatchery', 2, 48, 0],
    ['Polly Brass', 'Three-Bell Auction', 3, 54, 2],
    ['Ophelia Patch', 'Calico Run', 4, 45, 1],
    ['Edgar Twine', 'Baling Wire Club', 5, 15, 2],

    ['Beatrice Gale', 'Windvane Club', 0, 35, 0],
    ['Casper Flint', 'High-Wire Hens', 1, 86, 1],
    ['Doris Hearth', 'Peep & Pedigree', 2, 45, 1],
    ['Orson Kettle', 'Tollgate Yards', 3, 55, 1],
    ['Giles Cameo', 'Silver Band House', 4, 50, 2],
    ['Cora Sift', 'Oatmeal Acres', 5, 25, 0],

    ['Walter Mercer', 'Stonewall Eleven', 0, 45, 1],
    ['Patsy Banner', 'Grandstand Glory', 1, 80, 2],
    ['Tessa Quail', 'Plumb Line Poultry', 0, 40, 2],
  ]);

  function identity(id) {
    if (!Number.isInteger(id) || id < 1 || id > IDENTITIES.length) {
      throw new RangeError(`Invalid simulated owner id: ${id}`);
    }
    const [name, farm, style, risk, favorite] = IDENTITIES[id - 1];
    return { name, farm, style, risk, favorite };
  }

  function validCourseIndex(courseIndex) {
    return (
      Number.isInteger(courseIndex) &&
      courseIndex >= 0 &&
      Array.isArray(C.courses) &&
      courseIndex < C.courses.length
    );
  }

  function sortedRosterBirds(s, o) {
    if (!s || !o || !Array.isArray(o.roster) || !s.birds) {
      throw new Error('Invalid state or owner');
    }
    const ids = o.roster.slice().sort((a, b) => a - b);
    const out = [];
    for (let i = 0; i < ids.length; i++) {
      const bird = s.birds[ids[i]];
      if (bird && (!bird.status || bird.status === 'active')) {
        out.push(bird);
      }
    }
    if (!out.length) {
      for (let i = 0; i < ids.length; i++) {
        const bird = s.birds[ids[i]];
        if (bird) out.push(bird);
      }
    }
    return out;
  }

  function opponentBirds(s, opp) {
    if (!opp || !Array.isArray(opp.roster) || !s.birds) return NEUTRAL_OPP_POOL;
    const list = sortedRosterBirds(s, opp);
    return list.length ? list : NEUTRAL_OPP_POOL;
  }

  function freshView(bird) {
    const pep = Math.min(4, (bird.pep || 0) + C.resting(bird));
    return pep === bird.pep ? bird : { ...bird, pep };
  }

  function bankedView(bird) {
    return bird.run ? { ...bird, run: 0 } : bird;
  }

  function skillTotal(bird, skill) {
    return (bird.base[skill] || 0) + (bird.drill[skill] || 0) + Number(bird.knack === skill);
  }

  function drillSum(bird) {
    return (bird.drill[0] || 0) + (bird.drill[1] || 0) + (bird.drill[2] || 0);
  }

  function doubledSkill(courseIndex) {
    if (!validCourseIndex(courseIndex)) return -1;
    const heats = C.courses[courseIndex].heats;
    if (!heats || heats.length < 3) return -1;
    if (heats[0] === heats[1] || heats[0] === heats[2]) return heats[0];
    if (heats[1] === heats[2]) return heats[1];
    return -1;
  }

  function isSpecialistIn(bird, skill) {
    const s0 = skillTotal(bird, 0);
    const s1 = skillTotal(bird, 1);
    const s2 = skillTotal(bird, 2);
    const target = skill === 0 ? s0 : skill === 1 ? s1 : s2;
    const max = Math.max(s0, s1, s2);
    const min = Math.min(s0, s1, s2);
    return target === max && max > min;
  }

  function isLavenderBarred(bird) {
    return bird.mist === 2 && bird.stripe > 0;
  }

  function hasNotablePlumage(bird) {
    return bird.mist === 2 || bird.stripe > 0;
  }

  function rivalryOf(o, otherId) {
    if (!o || !o.rivalry || otherId == null || otherId < 0) return 0;
    return o.rivalry[otherId] || 0;
  }

  function estimateCoastWin(bird, oppList, courseIndex) {
    let total = 0;
    for (let i = 0; i < oppList.length; i++) {
      total += C.majority(C.chances(bird, oppList[i], courseIndex, -1, -1));
    }
    return total / oppList.length;
  }

  function findTomorrowOpponent(s, o) {
    if (!s || !o || !Array.isArray(s.owners)) return null;
    if (s.day >= 1 && s.day < 7 && Array.isArray(s.schedule)) {
      const round = s.schedule[s.day];
      if (Array.isArray(round)) {
        for (let i = 0; i < round.length; i++) {
          const fx = round[i];
          if (fx && fx.a === o.id) return s.owners[fx.b] || null;
          if (fx && fx.b === o.id) return s.owners[fx.a] || null;
        }
      }
    }
    if (
      s.day === 7 &&
      typeof C.standings === 'function' &&
      Array.isArray(s.divisions) &&
      Number.isInteger(o.div) &&
      s.divisions[o.div] &&
      s.divisions[o.div ^ 1]
    ) {
      const myOrder = C.standings(s, o.div);
      const otherOrder = C.standings(s, o.div ^ 1);
      const rank = myOrder.indexOf(o.id);
      if (rank >= 0 && rank < otherOrder.length) {
        return s.owners[otherOrder[rank]] || null;
      }
    }
    return null;
  }

  function tomorrowAnalysis(birds, tomorrowOppBirds, tomorrowIndex, viewFn) {
    const scores = Object.create(null);
    if (!validCourseIndex(tomorrowIndex) || birds.length < 2) {
      return { bestId: -1, secondId: -1, lead: 0, scores };
    }
    const ownView = typeof viewFn === 'function' ? viewFn : freshView;
    const freshOpp = tomorrowOppBirds.map(freshView);
    let bestId = -1;
    let bestScore = -Infinity;
    let secondId = -1;
    let secondScore = -Infinity;
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const sc = estimateCoastWin(ownView(b), freshOpp, tomorrowIndex);
      scores[b.id] = sc;
      if (sc > bestScore) {
        secondId = bestId;
        secondScore = bestScore;
        bestId = b.id;
        bestScore = sc;
      } else if (sc > secondScore) {
        secondId = b.id;
        secondScore = sc;
      }
    }
    const lead = bestScore - secondScore;
    const hasUniqueBest = lead > EPS;
    return {
      bestId: hasUniqueBest ? bestId : -1,
      secondId: hasUniqueBest ? secondId : -1,
      lead: hasUniqueBest ? lead : 0,
      scores,
    };
  }

  function isTightTableRace(s, o) {
    if (
      !s ||
      !o ||
      s.day < 4 ||
      s.day > 7 ||
      typeof C.standings !== 'function' ||
      !Array.isArray(s.divisions) ||
      !Array.isArray(s.owners) ||
      !Number.isInteger(o.div) ||
      !s.divisions[o.div]
    ) {
      return false;
    }
    const order = C.standings(s, o.div);
    const rank = order.indexOf(o.id);
    if (rank < 0 || order.length < 8) return false;
    const myWins = o.wins || 0;
    const promoEdge = (s.owners[order[1]]?.wins || 0) - (s.owners[order[2]]?.wins || 0);
    const relEdge = (s.owners[order[5]]?.wins || 0) - (s.owners[order[6]]?.wins || 0);
    if (
      o.div >= 2 &&
      rank <= 3 &&
      promoEdge <= 1 &&
      Math.abs(myWins - (s.owners[order[1]]?.wins || 0)) <= 1
    ) {
      return true;
    }
    if (
      o.div < 6 &&
      rank >= 4 &&
      relEdge <= 1 &&
      Math.abs(myWins - (s.owners[order[5]]?.wins || 0)) <= 1
    ) {
      return true;
    }
    if (rank <= 1 && (s.owners[order[0]]?.wins || 0) - (s.owners[order[1]]?.wins || 0) <= 1) {
      return true;
    }
    return false;
  }

  function upcomingDoubledWeights(s, o, tomorrowIndex) {
    const weights = [0, 0, 0];
    if (validCourseIndex(tomorrowIndex)) {
      const sk = doubledSkill(tomorrowIndex);
      if (sk >= 0) weights[sk] += 4;
    }
    if (s.day >= 1 && s.day < 7 && Array.isArray(s.schedule)) {
      for (let d = s.day + 1; d < 7 && d < s.schedule.length; d++) {
        const round = s.schedule[d];
        if (!Array.isArray(round)) continue;
        for (let i = 0; i < round.length; i++) {
          const fx = round[i];
          if (fx && (fx.a === o.id || fx.b === o.id)) {
            const sk = doubledSkill(fx.course);
            if (sk >= 0) weights[sk] += d === s.day + 1 ? 2 : 1;
            break;
          }
        }
      }
    }
    return weights;
  }

  function hasPotentialBreedingPair(birds) {
    const hens = [];
    const roosters = [];
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      if (b.loan || b.age < 1 || b.age > 4) continue;
      if (b.sex === 'H') hens.push(b);
      else if (b.sex === 'R') roosters.push(b);
    }
    for (let h = 0; h < hens.length; h++) {
      for (let r = 0; r < roosters.length; r++) {
        if (!areBirdsRelated(hens[h], roosters[r])) return true;
      }
    }
    return false;
  }

  function chooseDrill(s, o, birds, chosenId, tomorrowInfo, tomorrowIndex) {
    // GDD: Regular days only; attempt on days 1 and 4, and day 6 for tacticians.
    if (s.day < 1 || s.day > 7) return null;
    const isDrillDay =
      s.day === 1 || s.day === 4 || (o.style === STYLE.TACTICIAN && s.day === 6);
    if (!isDrillDay) return null;

    if (C.spendable(o) < DRILL_COST) return null;

    const bill = C.bill(o.roster.length);
    const wantsEgg =
      o.style === STYLE.BREEDER ||
      hasPotentialBreedingPair(birds) ||
      o.roster.length < o.slots;
    const plannedEgg = wantsEgg ? EGG_COST : 0;
    const thriftyBuffer = o.style === STYLE.THRIFTY ? 40 : 0;
    if (o.coins - DRILL_COST < 3 * bill + plannedEgg + thriftyBuffer) {
      return null;
    }

    const doubledWeights = upcomingDoubledWeights(s, o, tomorrowIndex);
    let bestBirdId = -1;
    let bestSkill = -1;
    let bestScore = -Infinity;
    let bestTie = -1;

    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      if (b.id === chosenId || b.loan) continue;
      if (drillSum(b) >= 3) continue;
      if (b.age >= 5 && s.day >= 4) continue;

      const needsRestTomorrow = b.id === tomorrowInfo.bestId && b.pep < 3;
      if (b.pep <= 1 && (needsRestTomorrow || birds.length <= 2)) continue;

      let birdBaseScore = (5 - b.age) * 1.5;
      if (b.pep <= 1) birdBaseScore -= 10;
      else if (b.pep === 2) birdBaseScore -= needsRestTomorrow ? 8 : 3;
      else if (b.pep === 4) birdBaseScore += 1.5;

      if (o.style === STYLE.TACTICIAN && needsRestTomorrow) birdBaseScore -= 6;
      if (o.style === STYLE.CHASER && b.run >= 1) birdBaseScore += 2.5;
      if (o.style === STYLE.BREEDER && b.age <= 2) birdBaseScore += 2;
      if (o.style === STYLE.DEALER && b.age <= 3) birdBaseScore += 3;
      if (o.style === STYLE.COLLECTOR) {
        if (isLavenderBarred(b)) birdBaseScore += 3.5;
        else if (hasNotablePlumage(b) || b.best >= 2) birdBaseScore += 1.5;
      }

      const quirkSkill = Math.floor((b.quirk || 0) / 2);

      for (let sk = 0; sk < 3; sk++) {
        if ((b.drill[sk] || 0) >= 2) continue;
        const level = skillTotal(b, sk);
        if (level >= 10) continue;

        const doubledBoost =
          doubledWeights[sk] * (o.style === STYLE.TACTICIAN ? 4 : 3);
        let score = birdBaseScore + doubledBoost + level * 1.4;
        if (quirkSkill === sk) score += 2;
        if (sk === o.favorite) score += 1.5;
        if (b.drill[sk] === 1 && level >= 6) score += 1;

        const tie = C.int(s, 1000000, 'aiMorning', 'drillTie', o.id, b.id, sk);
        if (
          score > bestScore + EPS ||
          (Math.abs(score - bestScore) <= EPS && tie > bestTie)
        ) {
          bestScore = score;
          bestTie = tie;
          bestBirdId = b.id;
          bestSkill = sk;
        }
      }
    }

    if (bestBirdId < 0 || bestScore < 0) return null;
    return { bird: bestBirdId, skill: bestSkill };
  }

  function aiMorning(s, o, opp, courseIndex, tomorrowIndexOrNull) {
    if (!validCourseIndex(courseIndex)) {
      throw new RangeError(`Invalid course index: ${courseIndex}`);
    }
    const birds = sortedRosterBirds(s, o);
    if (!birds.length) {
      throw new Error(`Owner ${o.id} has no active birds`);
    }

    const oppList = opponentBirds(s, opp);
    const hasTomorrow = validCourseIndex(tomorrowIndexOrNull);
    const tomorrowOpp = hasTomorrow ? findTomorrowOpponent(s, o) : null;
    const tomorrowOppList = hasTomorrow ? opponentBirds(s, tomorrowOpp) : [];
    const todayDoubled = doubledSkill(courseIndex);
    const todayRivalry = opp ? rivalryOf(o, opp.id) : 0;
    const tomorrowRivalry = tomorrowOpp ? rivalryOf(o, tomorrowOpp.id) : 0;
    const tightRace = o.style === STYLE.TACTICIAN && isTightTableRace(s, o);

    // Seeded candidate noise (-2..+2) and tie key computed once per candidate.
    const noise = Object.create(null);
    const tieKey = Object.create(null);
    for (let i = 0; i < birds.length; i++) {
      const id = birds[i].id;
      noise[id] = C.int(s, 5, 'aiMorning', 'noise', o.id, id) - 2;
      tieKey[id] = C.int(s, 1000000, 'aiMorning', 'tie', o.id, id);
    }

    function evaluateCandidates(list) {
      const todayEst = Object.create(null);
      const tm = hasTomorrow
        ? tomorrowAnalysis(list, tomorrowOppList, tomorrowIndexOrNull)
        : { bestId: -1, secondId: -1, lead: 0, scores: Object.create(null) };
      const hasFreshOption = list.some((b) => b.pep >= 2);

      let bestBird = list[0];
      let bestScore = -Infinity;
      let bestTie = -1;

      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        const est = estimateCoastWin(b, oppList, courseIndex);
        todayEst[b.id] = est;

        let score = est;

        // Active streak preference for risk >= 65 (GDD baseline +4; chasers extra eager on headline runs).
        if (o.risk >= 65 && b.run >= 1) {
          score += 4;
          if (o.style === STYLE.CHASER && b.run >= 2) score += 2;
        }

        // Preserve tomorrow's unique best entrant when playing today leaves < 3 Pep.
        if (hasTomorrow && b.id === tm.bestId && Math.max(0, b.pep - 2) < 3) {
          const leadGate = o.style === STYLE.TACTICIAN ? 6 : 8;
          let tomorrowPen = 0;
          if (tm.lead >= leadGate) {
            tomorrowPen += o.style === STYLE.TACTICIAN ? 8 : 6;
            if (tomorrowRivalry >= 60) tomorrowPen += 4;
          } else if (tomorrowRivalry >= 60 && tm.lead >= 4) {
            tomorrowPen += 4;
          }

          if (tomorrowPen > 0) {
            if (o.style === STYLE.CHASER) tomorrowPen *= 0.5;
            if (todayRivalry >= 60 || tightRace) tomorrowPen *= 0.5;
            score -= tomorrowPen;
          }
        }

        // Favorite skill bonus on a doubled course.
        if (
          todayDoubled >= 0 &&
          todayDoubled === o.favorite &&
          isSpecialistIn(b, o.favorite)
        ) {
          score += 3;
        }

        // Distinct personality touches.
        if (o.style === STYLE.COLLECTOR) {
          if (isLavenderBarred(b)) score += 2;
          else if (hasNotablePlumage(b) || b.best >= 3) score += 1;
        } else if (o.style === STYLE.THRIFTY && b.pep <= 1 && hasFreshOption) {
          score -= 3;
        } else if (o.style === STYLE.CHASER && (s.day === 8 || todayRivalry >= 30) && b.best >= 2) {
          score += 1.5;
        }

        score += tightRace ? Math.trunc(noise[b.id] / 2) : noise[b.id];

        const tie = tieKey[b.id];
        if (
          score > bestScore + EPS ||
          (Math.abs(score - bestScore) <= EPS && tie > bestTie)
        ) {
          bestBird = b;
          bestScore = score;
          bestTie = tie;
        }
      }

      return { bestBird, todayEst, tm };
    }

    // Pass 1: Snapshot evaluation for banking + initial selection.
    const pass1 = evaluateCandidates(birds);
    const bill = C.bill(o.roster.length);
    const lowCash = o.coins < 3 * bill;
    const criticalCash = o.coins < 2 * bill;
    const bankSet = new Set();

    function shouldBankStarter(bird, estWinPct) {
      if (!bird || bird.run < 2) return false;
      if (bird.run >= C.pots.length - 1) {
        return (C.pots[C.pots.length - 1] || 0) > 0;
      }
      const curPot = C.pots[bird.run];
      const nextPot = C.pots[bird.run + 1];
      if (!(curPot > 0 && nextPot > 0)) return false;
      const threshold =
        curPot / nextPot + (50 - o.risk) / 500 + (lowCash ? 0.06 : 0);
      return estWinPct / 100 < threshold;
    }

    const starter = pass1.bestBird;
    if (shouldBankStarter(starter, pass1.todayEst[starter.id])) {
      bankSet.add(starter.id);
    }

    // Benched streak holders normally hold their run unless cash is urgently tight.
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      if (b.id === starter.id || b.run < 2 || b.run >= C.pots.length - 1) continue;
      if (criticalCash || (o.style === STYLE.THRIFTY && lowCash)) {
        bankSet.add(b.id);
      }
    }

    // Pass 2: Recompute candidates once after planned banks; honor announced banks even if choice shifts.
    let chosenId = starter.id;
    let finalTomorrow = pass1.tm;
    let postBankBirds = birds;
    if (bankSet.size > 0) {
      postBankBirds = birds.map((b) => (bankSet.has(b.id) ? bankedView(b) : b));
      const pass2 = evaluateCandidates(postBankBirds);
      chosenId = pass2.bestBird.id;
      finalTomorrow = pass2.tm;
      if (
        chosenId !== starter.id &&
        !bankSet.has(chosenId) &&
        shouldBankStarter(pass2.bestBird, pass1.todayEst[chosenId])
      ) {
        bankSet.add(chosenId);
        postBankBirds = birds.map((b) => (bankSet.has(b.id) ? bankedView(b) : b));
      }
    }

    const drill = chooseDrill(
      s,
      o,
      postBankBirds,
      chosenId,
      finalTomorrow,
      tomorrowIndexOrNull
    );
    const bank = Array.from(bankSet).sort((a, b) => a - b);

    return { bird: chosenId, bank, drill };
  }

  function aiWhistle(s, o, bird, opposingBird, courseIndex, tomorrowIndexOrNull, rules = C.RULES) {
    if (!s || !o || !bird || !opposingBird || !validCourseIndex(courseIndex)) {
      throw new Error('Invalid arguments to aiWhistle');
    }
    // Legal requirement: a bird needs at least 3 Pep at reveal to whistle.
    if ((bird.pep || 0) < 3) return -1;
    // Backyard farms are still learning. Nine times in ten they forget to whistle.
    if (o.div > 5 && C.int(s, 10, 'forgot whistle', o.id) < 9) return -1;

    const oppTactics = (opposingBird.pep || 0) >= 3 ? [-1, 0, 1, 2] : [-1];
    const hasTomorrow = validCourseIndex(tomorrowIndexOrNull);
    const todayRivalry =
      opposingBird.owner != null && opposingBird.owner >= 0
        ? rivalryOf(o, opposingBird.owner)
        : 0;

    let needsTomorrow = false;
    let tomorrowRivalry = 0;
    let isTomorrowBest = false;

    if (hasTomorrow && Array.isArray(o.roster) && s.birds) {
      const birds = sortedRosterBirds(s, o);
      if (birds.length) {
        const myDrillId =
          Array.isArray(s.lineups) && s.lineups[o.id] ? s.lineups[o.id].drill : null;
        const tomorrowOpp = findTomorrowOpponent(s, o);
        tomorrowRivalry = tomorrowOpp ? rivalryOf(o, tomorrowOpp.id) : 0;
        const tm = tomorrowAnalysis(
          birds,
          opponentBirds(s, tomorrowOpp),
          tomorrowIndexOrNull,
          (b) => (b.id === myDrillId ? b : freshView(b))
        );
        const others = birds.filter((b) => b.id !== bird.id);
        const allOthersTiredTomorrow =
          !others.length ||
          others.every((b) => {
            const tomPep =
              b.id === myDrillId ? (b.pep || 0) : Math.min(4, (b.pep || 0) + C.resting(b));
            return tomPep < 2;
          });
        isTomorrowBest = tm.bestId === bird.id;
        needsTomorrow =
          allOthersTiredTomorrow ||
          (isTomorrowBest && (tm.lead >= 3 || birds.length <= 2));
      }
    }

    let bestTactic = -1;
    let bestScore = -Infinity;
    let bestTie = -1;

    for (let tactic = -1; tactic <= 2; tactic++) {
      let winSum = 0;
      let heatLossSum = 0;
      for (let i = 0; i < oppTactics.length; i++) {
        const probs = C.chances(bird, opposingBird, courseIndex, tactic, oppTactics[i], 0, 0, rules);
        winSum += C.majority(probs);
        if (tactic >= 0) heatLossSum += 100 - probs[tactic];
      }

      const avgWin = winSum / oppTactics.length;
      let score = avgWin;

      if (tactic >= 0) {
        const avgHeatLoss = heatLossSum / oppTactics.length;
        let penalty = 0;

        if (needsTomorrow) {
          let tomorrowPen = o.style === STYLE.TACTICIAN ? 5 : 4;
          if (tomorrowRivalry >= 60 && isTomorrowBest) tomorrowPen += 2;
          if (todayRivalry >= 60) tomorrowPen *= 0.5;
          penalty += tomorrowPen;
        }
        if (avgHeatLoss > 50) {
          penalty += 2;
        }

        // Aggressive owners (risk >= 65) discount penalties by half; thrifty owners value Pep tightly.
        if (o.risk >= 65) penalty *= 0.5;
        else if (o.style === STYLE.THRIFTY) penalty *= 1.25;

        let bonus = 0;
        if (o.style === STYLE.CHASER && bird.run >= 2) bonus += 2;
        if (o.style === STYLE.COLLECTOR && (isLavenderBarred(bird) || bird.best >= 3)) {
          bonus += 1.5;
        }
        if (todayRivalry >= 60) bonus += 1.5;

        // Preserve a second start when the bench cannot cover tomorrow.
        // An extra day off or the fair removes this incentive.
        if(hasTomorrow&&Array.isArray(o.roster)&&s.birds){
          const thin=!o.roster.some(id=>id!==bird.id&&(s.birds[id]?.pep||0)>=2);
          if(needsTomorrow)penalty+=thin?4.5:3;
          else if(thin)penalty+=3;
          if(C.mood(bird)==='C')penalty+=1.2;
          if(bird.pep===3)penalty+=1.1;
        }
        score = avgWin - penalty + bonus;
      }

      const tie = C.int(s, 1000000, 'aiWhistle', 'tie', o.id, bird.id, tactic + 1);
      if (
        score > bestScore + EPS ||
        (Math.abs(score - bestScore) <= EPS && tie > bestTie)
      ) {
        bestScore = score;
        bestTie = tie;
        bestTactic = tactic;
      }
    }

    return bestTactic;
  }

  function scorePairPlan(o, mother, father, retireIds, birds) {
    const retireSet = new Set(retireIds);
    const survivors = [];
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      if (b.age < 5 && !retireSet.has(b.id)) survivors.push(b);
    }

    const remainingPerm = survivors.filter((b) => !b.loan);
    const rosterMax = [0, 0, 0];
    let hasMudQuirk = false;
    let hasDryQuirk = false;
    const existingPlumage = {
      hasLavBar: false,
      hasLav: false,
      hasBarred: false,
    };
    for (let i = 0; i < remainingPerm.length; i++) {
      const b = remainingPerm[i];
      for (let sk = 0; sk < 3; sk++) {
        const lv = skillTotal(b, sk);
        if (lv > rosterMax[sk]) rosterMax[sk] = lv;
      }
      if ((b.quirk || 0) % 2 === 0) hasMudQuirk = true;
      else hasDryQuirk = true;
      if (b.mist === 2) existingPlumage.hasLav = true;
      if (b.stripe > 0) existingPlumage.hasBarred = true;
      if (isLavenderBarred(b)) existingPlumage.hasLavBar = true;
    }

    // Evaluate expected offspring base skill coverage.
    const options =
      typeof C.offspringOptions === 'function'
        ? C.offspringOptions(mother, father)
        : [{ base: mother.base, chance: 0.5 }, { base: father.base, chance: 0.5 }];

    let skillScore = 0;
    for (let i = 0; i < options.length; i++) {
      const opt = options[i];
      const base = opt.base;
      const ch = opt.chance;
      let optScore = 0;
      for (let sk = 0; sk < 3; sk++) {
        const gap = Math.max(0, base[sk] - rosterMax[sk]);
        const needWeight =
          rosterMax[sk] <= 4 ? 5 : rosterMax[sk] === 5 ? 3.5 : rosterMax[sk] === 6 ? 2 : 0.8;
        optScore += gap * needWeight;
        if (rosterMax[sk] <= 5 && base[sk] >= 6) optScore += 1.5;
      }
      const peak = Math.max(base[0], base[1], base[2]);
      if (peak >= 7) optScore += 3;
      else if (peak === 6) optScore += 1.5;
      if (base[o.favorite] >= 6) optScore += 1.2;
      skillScore += optScore * ch;
    }

    if (o.style === STYLE.TACTICIAN) skillScore *= 1.3;

    // Ground quirk balance from parents (45% each).
    let quirkScore = 0;
    const mMud = (mother.quirk || 0) % 2 === 0;
    const fMud = (father.quirk || 0) % 2 === 0;
    if (!hasMudQuirk && (mMud || fMud)) quirkScore += mMud && fMud ? 2 : 1.2;
    if (!hasDryQuirk && (!mMud || !fMud)) quirkScore += !mMud && !fMud ? 2 : 1.2;

    // Plumage / pattern inheritance odds per GDD §06.
    const pLav = ((mother.mist || 0) / 2) * ((father.mist || 0) / 2);
    const pBarred =
      1 - ((2 - (mother.stripe || 0)) / 2) * ((2 - (father.stripe || 0)) / 2);
    const pLavBar = pLav * pBarred;

    let patternScore =
      pLavBar * (existingPlumage.hasLavBar ? 1.2 : 2.8) +
      pLav * (existingPlumage.hasLav ? 0.4 : 1.3) +
      pBarred * (existingPlumage.hasBarred ? 0.25 : 0.9) +
      (mother.color !== father.color ? 0.35 : 0);

    const patternWeight =
      o.style === STYLE.COLLECTOR
        ? 8
        : o.style === STYLE.BREEDER
        ? 4
        : o.style === STYLE.DEALER
        ? 3
        : 1;
    patternScore *= patternWeight;

    // Lineage & personality flair.
    const possible=C.eggTypes(mother,father);
    let lineageScore = possible.some(n=>n>=14&&n!==mother.breed&&n!==father.breed)?12:
      possible.includes(12)||possible.includes(10)?4:0;
    if (o.style === STYLE.CHASER) {
      if ((mother.best || 0) >= 3) lineageScore += 1.5;
      if ((father.best || 0) >= 3) lineageScore += 1.5;
    } else if (o.style === STYLE.COLLECTOR) {
      if ((mother.titles || 0) > 0 || (father.titles || 0) > 0) lineageScore += 1.5;
    } else if (o.style === STYLE.BREEDER) {
      if (mother.age <= 3 && father.age <= 3) lineageScore += 1;
    }

    // Cost of any voluntary retirement required to make space.
    let retirePenalty = 0;
    for (let i = 0; i < retireIds.length; i++) {
      const r = birds.find((b) => b.id === retireIds[i]);
      if (!r) continue;
      if (r.age === 4) {
        retirePenalty += 3 + drillSum(r) * 1.5 + ((r.best || 0) >= 3 ? 2 : 0);
      } else {
        retirePenalty += 9 + drillSum(r) * 2 + ((r.best || 0) >= 3 ? 3 : 0);
      }
    }

    return skillScore + quirkScore + patternScore + lineageScore - retirePenalty;
  }

  function isBreedingAffordable(o, birds, retireIds) {
    const retireSet = new Set(retireIds);
    let survivorCount = 0;
    let hasLoan = false;
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      if (b.age < 5 && !retireSet.has(b.id)) {
        survivorCount++;
        if (b.loan) hasLoan = true;
      }
    }

    const replaceableLoan = hasLoan && survivorCount >= 2;
    const nextCount = Math.max(2, survivorCount + (replaceableLoan ? 0 : 1));
    const nextBill = C.bill(nextCount);
    const afterEgg = o.coins - EGG_COST;

    if (afterEgg < 2 * nextBill) return false;
    // Essential rebuild (would drop below 2 or can replace a loan) or above county-dues threshold (500).
    if (survivorCount < 2 || replaceableLoan || o.coins >= 500) return true;

    if (o.style === STYLE.THRIFTY) {
      if (nextCount >= 4) return afterEgg >= 4 * nextBill + 100;
      return afterEgg >= 3 * nextBill + 60;
    }
    if (nextCount >= 5) return afterEgg >= 3 * nextBill;
    if (o.style === STYLE.BREEDER) return true;
    if (o.style === STYLE.DEALER) return afterEgg >= 2 * nextBill + 20;
    if (o.style === STYLE.COLLECTOR) return afterEgg >= 2 * nextBill + 15;
    if (nextCount >= 4) return afterEgg >= 3 * nextBill;
    return afterEgg >= 2 * nextBill + 25;
  }

  function chooseDistressRetirement(o, birds) {
    const survivors = birds.filter((b) => b.age < 5);
    const nonLoanSurvivors = survivors.filter((b) => !b.loan);
    if (nonLoanSurvivors.length < 3) return [];

    const billAfter = C.bill(Math.max(2, survivors.length));
    const needsTrim =
      (survivors.length >= 4 && o.coins < 3 * billAfter) ||
      (o.style === STYLE.THRIFTY && survivors.length >= 3 && o.coins < 3 * billAfter);
    if (!needsTrim) return [];

    const age4 = nonLoanSurvivors.filter((b) => b.age === 4);
    if (!age4.length) return [];

    let henCount = 0;
    let roosterCount = 0;
    for (let i = 0; i < nonLoanSurvivors.length; i++) {
      if (nonLoanSurvivors[i].sex === 'H') henCount++;
      else if (nonLoanSurvivors[i].sex === 'R') roosterCount++;
    }

    let worst = null;
    let worstVal = Infinity;
    for (let i = 0; i < age4.length; i++) {
      const b = age4[i];
      let val =
        drillSum(b) * 10 +
        Math.max(skillTotal(b, 0), skillTotal(b, 1), skillTotal(b, 2)) * 4 +
        (b.best || 0) * 3;
      if (isLavenderBarred(b)) val += 15;
      // Avoid breaking the farm's only remaining pair of a sex.
      if ((b.sex === 'H' && henCount <= 1) || (b.sex === 'R' && roosterCount <= 1)) {
        val += 20;
      }
      if (val < worstVal) {
        worstVal = val;
        worst = b;
      }
    }

    return worst ? [worst.id] : [];
  }

  function areBirdsRelated(mother, father) {
    const mp = Array.isArray(mother.parents) ? mother.parents : [];
    const fp = Array.isArray(father.parents) ? father.parents : [];
    if (mp.includes(father.id) || fp.includes(mother.id)) return true;
    for (let i = 0; i < mp.length; i++) {
      if (fp.includes(mp[i])) return true;
    }
    return false;
  }

  function isPairLegal(s, o, mother, father, birds, retireIds) {
    if (typeof C.pairError === 'function') {
      return C.pairError(s, o, mother.id, father.id, retireIds) === '';
    }
    if (
      mother.loan ||
      father.loan ||
      mother.sex !== 'H' ||
      father.sex !== 'R' ||
      mother.age < 1 ||
      mother.age > 4 ||
      father.age < 1 ||
      father.age > 4 ||
      areBirdsRelated(mother, father)
    ) {
      return false;
    }
    const retireSet = new Set(retireIds);
    for (let i = 0; i < retireIds.length; i++) {
      const r = birds.find((b) => b.id === retireIds[i]);
      if (!r || r.age < 3) return false;
    }
    let survivors = 0;
    let hasLoan = false;
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      if (b.age < 5 && !retireSet.has(b.id)) {
        survivors++;
        if (b.loan) hasLoan = true;
      }
    }
    const replaceableLoan = hasLoan && survivors >= 2;
    const occupied = survivors + (replaceableLoan ? 0 : 1);
    return occupied <= o.slots && o.coins - EGG_COST >= 2 * C.bill(Math.max(2, occupied));
  }

  function aiFair(s, o) {
    const birds = sortedRosterBirds(s, o);
    if (!birds.length) return { pair: null, retire: [] };

    const hens = [];
    const roosters = [];
    const age4Retirees = [];
    const age3Retirees = [];

    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      if (b.loan) continue;
      if (b.age === 4) age4Retirees.push(b);
      else if (b.age === 3) age3Retirees.push(b);

      if (b.age >= 1 && b.age <= 4) {
        if (b.sex === 'H') hens.push(b);
        else if (b.sex === 'R') roosters.push(b);
      }
    }

    let bestPlan = null;
    let bestScore = -Infinity;
    let bestTie = -1;

    function considerPlan(mother, father, retireIds, isAge3Retire) {
      if (!isBreedingAffordable(o, birds, retireIds)) return false;

      const score = scorePairPlan(o, mother, father, retireIds, birds);
      if (isAge3Retire && score < 12) return false;

      const tie = C.int(
        s,
        1000000,
        'aiFair',
        'pairTie',
        o.id,
        mother.id,
        father.id,
        retireIds[0] || 0
      );
      if (
        score > bestScore + EPS ||
        (Math.abs(score - bestScore) <= EPS && tie > bestTie)
      ) {
        bestScore = score;
        bestTie = tie;
        bestPlan = { pair: [mother.id, father.id], retire: retireIds.slice() };
      }
      return true;
    }

    for (let h = 0; h < hens.length; h++) {
      const mother = hens[h];
      for (let r = 0; r < roosters.length; r++) {
        const father = roosters[r];

        if (
          isPairLegal(s, o, mother, father, birds, []) &&
          considerPlan(mother, father, [], false)
        ) {
          continue;
        }

        let foundAge4 = false;
        for (let k = 0; k < age4Retirees.length; k++) {
          const ret = [age4Retirees[k].id];
          if (
            isPairLegal(s, o, mother, father, birds, ret) &&
            considerPlan(mother, father, ret, false)
          ) {
            foundAge4 = true;
          }
        }

        if (
          !foundAge4 &&
          (o.style === STYLE.BREEDER || o.style === STYLE.COLLECTOR)
        ) {
          for (let k = 0; k < age3Retirees.length; k++) {
            const ret = [age3Retirees[k].id];
            if (isPairLegal(s, o, mother, father, birds, ret)) {
              considerPlan(mother, father, ret, true);
            }
          }
        }
      }
    }

    if (bestPlan) return bestPlan;
    return { pair: null, retire: chooseDistressRetirement(o, birds) };
  }

  // Pure tier-scaled coaching signal selector for County (div 2-3) and Crown (div 0-1) AI rivals.
  // Backyard (6-7) and Market (4-5) owners always return 0 (standard Whistle).
  // Never reads uncommitted human orders or future rolls.
  function aiSignal(s, o, bird, oppBird, courseIndex, whHeat, _tomorrowIndexOrNull) {
    if (!Number.isInteger(whHeat) || whHeat < 0 || whHeat > 2) return 0;
    if (!o || !Number.isInteger(o.div) || o.div >= 4) return 0;
    if (!bird || !oppBird) return 0;
    if (!validCourseIndex(courseIndex)) return 0;
    if (typeof C.canSignal !== 'function') return 0;

    const course = C.courses[courseIndex];
    const ground = course.ground;
    const heatSkill = course.heats[whHeat];
    if (heatSkill === undefined) return 0;

    const effA = C.skill(bird, heatSkill, ground, whHeat, whHeat, -1, oppBird);
    const effB = C.skill(oppBird, heatSkill, ground, whHeat, -1, whHeat, bird);
    const diff = effA - effB;

    // 1. Crown special-breed owners: trigger Signature (5) on high-leverage heats when not already active.
    if (
      o.div <= 1 &&
      bird.pep === 4 &&
      (bird.breed || 0) >= 1 &&
      C.canSignal(bird, whHeat, 5) &&
      typeof C.signatureActive === 'function' &&
      !C.signatureActive(bird, heatSkill, ground, bird.pep, whHeat, whHeat, -1, oppBird) &&
      (Math.abs(diff) <= 3 || s.day === 8 || (bird.run || 0) >= 2)
    ) {
      return 5;
    }

    // 2. Tacticians: Counter (4) in Crown when rival can whistle & heat is close; else Focus (3) before close next heat.
    if (o.style === STYLE.TACTICIAN) {
      if (
        o.div <= 1 &&
        (oppBird.pep || 0) >= 3 &&
        C.canSignal(bird, whHeat, 4) &&
        Math.abs(diff) <= 2 &&
        C.int(s, 100, 'ai-sig', o.id, whHeat) < 65
      ) {
        return 4;
      }
      if (whHeat < 2 && C.canSignal(bird, whHeat, 3)) {
        const nextSkill = course.heats[whHeat + 1];
        const nextA = C.skill(bird, nextSkill, ground, whHeat + 1, whHeat, -1, oppBird);
        const nextB = C.skill(oppBird, nextSkill, ground, whHeat + 1, -1, whHeat, bird);
        if (Math.abs(nextA - nextB) <= 2) return 3;
      }
    }

    // 3. Streak Chasers: Sprint (1) at full Pep on decisive heats, streaks, or Fair Day.
    if (
      o.style === STYLE.CHASER &&
      bird.pep === 4 &&
      C.canSignal(bird, whHeat, 1) &&
      (whHeat === 2 || (bird.run || 0) >= 2 || s.day === 8)
    ) {
      return 1;
    }

    // 4. Pace: thrifty farms, or a tired bird that is already ahead, take the cheap edge and save Pep.
    if (s.day < 8 && (o.style === STYLE.THRIFTY || bird.pep === 3 && diff > 0) && C.canSignal(bird, whHeat, 2)) return 2;

    return 0;
  }

  Object.assign(C, {
    identity,
    aiMorning,
    aiWhistle,
    aiFair,
    aiSignal,
  });
})();
