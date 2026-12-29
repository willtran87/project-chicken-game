(() => {
  'use strict';
  const C = globalThis.CTL || (globalThis.CTL = {});

  const QUIRKS = [
    'Mudlark',
    'Roadrunner',
    'Rooter',
    'Crumb Counter',
    'Splash Queen',
    'Sunbather'
  ];

  // 19 symmetric basic shapes (stats 3..7, sum 15) within the legal 2..8 domain;
  // breeding one-point transfers unlock the 2 and 8 extremes across generations.
  const BASIC_SHAPES = [];
  for (let d = 3; d <= 7; d++) {
    for (let f = 3; f <= 7; f++) {
      const fl = 15 - d - f;
      if (fl >= 3 && fl <= 7) BASIC_SHAPES.push([d, f, fl]);
    }
  }

  // 200 distinct original bird names (100 hens, 100 roosters); excludes Mabel/Barnaby.
  const HEN_NAMES = [
    'Pip', 'Plum', 'Pickle', 'Clover', 'Marigold', 'Peaches', 'Poppy', 'Daffodil', 'Nutmeg', 'Juniper',
    'Maple', 'Saffron', 'Thistle', 'Hazel', 'Ginger', 'Honey', 'Daisy', 'Buttercup', 'Olive', 'Rosie',
    'Tilly', 'Dotty', 'Gertie', 'Winnie', 'Maisie', 'Betty', 'Myrtle', 'Pearl', 'Ruby', 'Opal',
    'Coral', 'Fern', 'Willow', 'Ivy', 'Tansy', 'Posy', 'Flora', 'Wren', 'Lark', 'Robin',
    'Sparrow', 'Dove', 'Magpie', 'Starling', 'Linnet', 'Bramble', 'Brioche', 'Crumpet', 'Scone', 'Tartlet',
    'Muffin', 'Biscuit', 'Waffle', 'Cobbler', 'Strudel', 'Custard', 'Treacle', 'Toffee', 'Praline', 'Nougat',
    'Apricot', 'Quince', 'Cherry', 'Berry', 'Currant', 'Raisin', 'Figgy', 'Marmalade', 'Clementine', 'Tangerine',
    'Pomelo', 'Meadow', 'Heather', 'Sorrel', 'Fennel', 'Sage', 'Thyme', 'Rosemary', 'Marjoram', 'Chamomile',
    'Lilac', 'Violet', 'Pansy', 'Peony', 'Dahlia', 'Zinnia', 'Aster', 'Primrose', 'Bluebell', 'Cowslip',
    'Nettle', 'Acorn', 'Pecan', 'Chestnut', 'Walnut', 'Penny', 'Flossie', 'Hattie', 'Peggy', 'Bessie'
  ];

  const ROOSTER_NAMES = [
    'Kipper', 'Turnip', 'Sprout', 'Cheddar', 'Mustard', 'Peppercorn', 'Dumpling', 'Puddles', 'Barnacle', 'Colonel',
    'Major', 'Captain', 'Admiral', 'Brigadier', 'Sheriff', 'Mayor', 'Judge', 'Squire', 'Baron', 'Duke',
    'Earl', 'Hector', 'Rupert', 'Jasper', 'Otis', 'Milo', 'Percy', 'Reggie', 'Alfie', 'Archie',
    'Walter', 'Edgar', 'Arthur', 'Cedric', 'Oswald', 'Horace', 'Wilbur', 'Bertie', 'Monty', 'Wallace',
    'Baxter', 'Rufus', 'Bruno', 'Roscoe', 'Chester', 'Buster', 'Scooter', 'Ziggy', 'Banjo', 'Kazoo',
    'Fiddle', 'Bugle', 'Trumpet', 'Piccolo', 'Tango', 'Rumba', 'Polka', 'Jig', 'Waltz', 'Caper',
    'Radish', 'Parsnip', 'Rutabaga', 'Shallot', 'Leek', 'Garlic', 'Anise', 'Cardamom', 'Allspice', 'Paprika',
    'Curry', 'Chutney', 'Relish', 'Malt', 'Pretzel', 'Bagel', 'Croissant', 'Popover', 'Flapjack', 'Pancake',
    'Porridge', 'Oatmeal', 'Barley', 'Millet', 'Buckwheat', 'Rye', 'Cider', 'Crouton', 'Noodle', 'Ravioli',
    'Gnocchi', 'Spud', 'Tater', 'Cobble', 'Pebble', 'Flint', 'Slate', 'Rusty', 'Copper', 'Brass'
  ];

  const VALID_KINDS = new Set(['hen', 'rooster', 'lotHen', 'lotRooster', 'loan']);

  function assertState(s) {
    if (!s || typeof s !== 'object' || !s.birds || typeof s.birds !== 'object' || !Array.isArray(s.owners)) {
      throw new Error('Invalid game state');
    }
  }

  function assertOwner(s, o) {
    assertState(s);
    if (!o || typeof o !== 'object' || !Number.isInteger(o.id) || o.id < 0 || !Array.isArray(o.roster)) {
      throw new Error('Invalid owner');
    }
    if (s.owners[o.id] && s.owners[o.id] !== o) {
      throw new Error('Owner does not match state');
    }
  }

  function nextBandId(s) {
    if (!Number.isInteger(s.nextBand) || s.nextBand < 1) {
      throw new Error('Invalid nextBand counter');
    }
    const id = s.nextBand;
    if (Object.prototype.hasOwnProperty.call(s.birds, id)) {
      throw new Error('Band id already allocated: ' + id);
    }
    s.nextBand = id + 1;
    return id;
  }

  function validBase(base) {
    if (!Array.isArray(base) || base.length !== 3) return false;
    let sum = 0;
    for (let i = 0; i < 3; i++) {
      const v = base[i];
      if (!Number.isInteger(v) || v < 2 || v > 8) return false;
      sum += v;
    }
    return sum === 15;
  }

  function legalMoves(base) {
    const moves = [];
    for (let from = 0; from < 3; from++) {
      if (base[from] <= 2) continue;
      for (let to = 0; to < 3; to++) {
        if (from === to || base[to] >= 8) continue;
        moves.push([from, to]);
      }
    }
    return moves;
  }

  function passToken(s, count, ...keys) {
    if (count <= 0) return 0;
    if (count >= 2) return 1;
    return C.int(s, 2, ...keys);
  }

  function pickName(s, sex, ownerId, tag, key, id) {
    const pool = sex === 'H' ? HEN_NAMES : ROOSTER_NAMES;
    const len = pool.length;
    const start = C.int(s, len, 'name', tag, ownerId, key, id);

    // Scan only rosters, pastures and current lots, so this stays quick in a long career.
    const activeNames = new Set();
    const owners = s.owners;
    const kept = o => o && o.roster ? o.roster.concat(o.pasture || []) : [];
    for (let i = 0; i < owners.length; i++) {
      const r = kept(owners[i]);
      for (let j = 0; j < r.length; j++) {
        const b = s.birds[r[j]];
        if (b) activeNames.add(b.name);
      }
    }
    if (Array.isArray(s.lots)) {
      for (let i = 0; i < s.lots.length; i++) {
        const b = s.birds[s.lots[i].bird];
        if (b) activeNames.add(b.name);
      }
    }
    for (let step = 0; step < len; step++) {
      const name = pool[(start + step) % len];
      if (!activeNames.has(name)) return name;
    }

    // The whole league can use up every name, but one farm never repeats its own.
    if (ownerId >= 0 && owners[ownerId] && Array.isArray(owners[ownerId].roster)) {
      const ownNames = new Set();
      const r = kept(owners[ownerId]);
      for (let j = 0; j < r.length; j++) {
        const b = s.birds[r[j]];
        if (b) ownNames.add(b.name);
      }
      for (let step = 0; step < len; step++) {
        const name = pool[(start + step) % len];
        if (!ownNames.has(name)) return name;
      }
    }
    return pool[start];
  }

  function makeBird(spec) {
    return {
      id: spec.id,
      name: spec.name,
      owner: spec.owner,
      breeder: spec.breeder,
      parents: spec.parents,
      age: spec.age,
      sex: spec.sex,
      base: spec.base,
      drill: [0, 0, 0],
      quirk: spec.quirk,
      pep: 4,
      run: 0,
      best: 0,
      wins: 0,
      starts: 0,
      titles: 0,
      color: spec.color,
      mist: spec.mist,
      stripe: spec.stripe,
      comb: spec.comb,
      tail: spec.tail,
      loan: spec.loan,
      bought: 0,
      status: spec.status,
      transfers: [],
      // A founder's own talent: +1 in one skill. Chicks don't inherit it.
      ...(spec.knack === undefined ? {} : { knack: spec.knack })
    };
  }

  function spawn(s, ownerId, kind, key) {
    assertState(s);
    if (!Number.isInteger(ownerId) || ownerId < -1) {
      throw new Error('Invalid ownerId');
    }
    if (!VALID_KINDS.has(kind)) {
      throw new Error('Invalid spawn kind: ' + kind);
    }
    if (ownerId >= 0) {
      const owner = s.owners[ownerId];
      if (!owner || !Array.isArray(owner.roster)) {
        throw new Error('Owner not found: ' + ownerId);
      }
    }

    const k = key === undefined ? '' : key;
    const id = nextBandId(s);
    let bird;

    if (ownerId === 0 && kind === 'hen') {
      bird = makeBird({
        id,
        name: 'Mabel',
        owner: 0,
        breeder: -1,
        parents: [],
        age: 2,
        sex: 'H',
        base: [7, 5, 3],
        knack: 0,
        quirk: 0,
        color: 0,
        mist: 1,
        stripe: 1,
        comb: 0,
        tail: 0,
        loan: false,
        status: 'active'
      });
    } else if (ownerId === 0 && kind === 'rooster') {
      bird = makeBird({
        id,
        name: 'Barnaby',
        owner: 0,
        breeder: -1,
        parents: [],
        age: 1,
        sex: 'R',
        base: [3, 5, 7],
        knack: 2,
        quirk: 5,
        color: 2,
        mist: 1,
        stripe: 0,
        comb: 1,
        tail: 1,
        loan: false,
        status: 'active'
      });
    } else if (kind === 'hen' || kind === 'rooster') {
      const sex = kind === 'hen' ? 'H' : 'R';
      const shape = BASIC_SHAPES[C.int(s, BASIC_SHAPES.length, 'spawn', kind, ownerId, k, id, 'base')];
      bird = makeBird({
        id,
        name: pickName(s, sex, ownerId, kind, k, id),
        owner: ownerId,
        breeder: -1,
        parents: [],
        age: kind === 'hen' ? 2 : 1,
        sex,
        base: [shape[0], shape[1], shape[2]],
        quirk: C.int(s, 6, 'spawn', kind, ownerId, k, id, 'quirk'),
        color: C.int(s, 4, 'spawn', kind, ownerId, k, id, 'color'),
        mist: 1,
        stripe: kind === 'hen' ? 1 : 0,
        comb: C.int(s, 3, 'spawn', kind, ownerId, k, id, 'comb'),
        tail: C.int(s, 3, 'spawn', kind, ownerId, k, id, 'tail'),
        loan: false,
        status: ownerId >= 0 ? 'active' : 'lot'
      });
    } else if (kind === 'lotHen' || kind === 'lotRooster') {
      const sex = kind === 'lotHen' ? 'H' : 'R';
      const shape = BASIC_SHAPES[C.int(s, BASIC_SHAPES.length, 'spawn', kind, ownerId, k, id, 'base')];
      const mist = (C.int(s, 4, 'spawn', kind, ownerId, k, id, 'mist0') === 0 ? 1 : 0)
        + (C.int(s, 4, 'spawn', kind, ownerId, k, id, 'mist1') === 0 ? 1 : 0);
      const stripe = (C.int(s, 10, 'spawn', kind, ownerId, k, id, 'stripe0') < 3 ? 1 : 0)
        + (C.int(s, 10, 'spawn', kind, ownerId, k, id, 'stripe1') < 3 ? 1 : 0);
      bird = makeBird({
        id,
        name: pickName(s, sex, ownerId, kind, k, id),
        owner: ownerId,
        breeder: -1,
        parents: [],
        age: 1 + C.int(s, 2, 'spawn', kind, ownerId, k, id, 'age'),
        sex,
        base: [shape[0], shape[1], shape[2]],
        quirk: C.int(s, 6, 'spawn', kind, ownerId, k, id, 'quirk'),
        color: C.int(s, 4, 'spawn', kind, ownerId, k, id, 'color'),
        mist,
        stripe,
        comb: C.int(s, 3, 'spawn', kind, ownerId, k, id, 'comb'),
        tail: C.int(s, 3, 'spawn', kind, ownerId, k, id, 'tail'),
        loan: false,
        status: 'lot'
      });
    } else {
      const sex = C.int(s, 2, 'spawn', kind, ownerId, k, id, 'sex') === 0 ? 'H' : 'R';
      bird = makeBird({
        id,
        name: pickName(s, sex, ownerId, kind, k, id),
        owner: ownerId,
        breeder: -1,
        parents: [],
        age: 1,
        sex,
        base: [5, 5, 5],
        quirk: C.int(s, 6, 'spawn', kind, ownerId, k, id, 'quirk'),
        color: C.int(s, 4, 'spawn', kind, ownerId, k, id, 'color'),
        mist: 0,
        stripe: 0,
        comb: C.int(s, 3, 'spawn', kind, ownerId, k, id, 'comb'),
        tail: C.int(s, 3, 'spawn', kind, ownerId, k, id, 'tail'),
        loan: true,
        status: ownerId >= 0 ? 'active' : 'lot'
      });
    }

    if(ownerId<0&&C.int(s,8,'special-lot',id)===0){
      bird.breed=1+C.int(s,3,'stock-type',id);
      bird.plume=C.int(s,C.plumes[bird.breed].length,'stock-plume',id);
    }
    s.birds[id] = bird;
    if (ownerId >= 0) {
      s.owners[ownerId].roster.push(id);
    }
    return bird;
  }

  function offspringOptions(mother, father) {
    if (!mother || !father || !validBase(mother.base) || !validBase(father.base)) {
      throw new Error('Invalid parent base stats');
    }
    const map = new Map();
    const bases = [mother.base, father.base];
    for (let p = 0; p < 2; p++) {
      const src = bases[p];
      const moves = legalMoves(src);
      const weight = 0.5 / moves.length;
      for (let i = 0; i < moves.length; i++) {
        const child = [src[0], src[1], src[2]];
        child[moves[i][0]] -= 1;
        child[moves[i][1]] += 1;
        const key = child[0] + ',' + child[1] + ',' + child[2];
        const prev = map.get(key);
        if (prev) {
          prev.chance += weight;
        } else {
          map.set(key, { base: child, chance: weight });
        }
      }
    }
    const out = Array.from(map.values());
    out.sort((a, b) => (b.chance - a.chance)
      || (b.base[0] - a.base[0])
      || (b.base[1] - a.base[1])
      || (b.base[2] - a.base[2]));
    return out;
  }

  function validateRetireList(s, o, retireIds) {
    const set = new Set();
    if (retireIds === undefined || retireIds === null) {
      return { error: '', set };
    }
    if (!Array.isArray(retireIds)) {
      return { error: 'Invalid retire list', set };
    }
    const rosterSet = new Set(o.roster);
    for (let i = 0; i < retireIds.length; i++) {
      const id = retireIds[i];
      if (!Number.isInteger(id) || !rosterSet.has(id)) {
        return { error: 'Retiring bird must be on your roster', set };
      }
      const b = s.birds[id];
      if (!b || b.status !== 'active' || b.owner !== o.id) {
        return { error: 'Retiring bird is not active', set };
      }
      if (b.loan) {
        return { error: 'Loan birds cannot retire', set };
      }
      if (b.age < 3) {
        return { error: 'Only birds aged 3 or older can retire', set };
      }
      set.add(id);
    }
    return { error: '', set };
  }

  // How many will need a perch once the egg hatches. The old and the retiring
  // leave, and a loan goes home when two birds are left without it.
  function afterHatch(s, o, retiring) {
    const stay = o.roster.map(id => s.birds[id]).filter(b => b && b.age < 5 && !retiring.has(b.id));
    return stay.length + 1 - (stay.length >= 2 && stay.some(b => b.loan) ? 1 : 0);
  }

  function pairError(s, o, motherId, fatherId, retireIds = []) {
    assertOwner(s, o);
    if (!Number.isInteger(motherId) || !Number.isInteger(fatherId)) {
      return 'Select both a hen and a rooster';
    }
    if (motherId === fatherId) {
      return 'Parents must be two different birds';
    }
    const mother = s.birds[motherId];
    const father = s.birds[fatherId];
    if (!mother || (!C.legacy(s,o,mother)&&(mother.status !== 'active' || mother.owner !== o.id || !o.roster.includes(motherId)))) {
      return 'Mother must be an active bird on your roster';
    }
    if (!father || (!C.legacy(s,o,father)&&(father.status !== 'active' || father.owner !== o.id || !o.roster.includes(fatherId)))) {
      return 'Father must be an active bird on your roster';
    }
    if (mother.sex !== 'H') {
      return 'Mother must be a hen';
    }
    if (father.sex !== 'R') {
      return 'Father must be a rooster';
    }
    if (mother.loan || father.loan) {
      return 'Loan birds cannot breed';
    }
    if (!C.parentOnFarm(s,o,mother)||!C.parentOnFarm(s,o,father)) {
      return 'Parents must be aged 1 to 4';
    }

    const mp = Array.isArray(mother.parents) ? mother.parents : [];
    const fp = Array.isArray(father.parents) ? father.parents : [];
    if (mp.includes(fatherId) || fp.includes(motherId)) {
      return 'Cannot pair a parent with its offspring';
    }
    for (let i = 0; i < mp.length; i++) {
      if (fp.includes(mp[i])) {
        return 'Cannot pair birds that share a parent';
      }
    }

    const ret = validateRetireList(s, o, retireIds);
    if (ret.error) return ret.error;

    const postHatchCount = C.afterHatch(s, o, ret.set);
    if (postHatchCount > o.slots) {
      return 'No free perch for egg';
    }
    const projectedCount = Math.max(2, postHatchCount);
    if (C.spendable(o, projectedCount) < C.eggPrice(s,o,motherId,fatherId)) {
      return 'Not enough spendable coins for egg';
    }
    return '';
  }

  function returnLoan(s, o) {
    assertOwner(s, o);
    if (o.roster.length < 3) return null;
    let target = null;
    let targetIdx = -1;
    for (let i = 0; i < o.roster.length; i++) {
      const b = s.birds[o.roster[i]];
      if (!b || !b.loan || b.status !== 'active' || b.owner !== o.id) continue;
      if (!target || b.age > target.age || (b.age === target.age && b.id < target.id)) {
        target = b;
        targetIdx = i;
      }
    }
    if (!target) return null;
    if (target.run >= 1) C.bank(s, o, target);
    target.run = 0;
    o.roster.splice(targetIdx, 1);
    target.owner = -1;
    target.status = 'rehomed';
    return target;
  }

  function rollFlock(s, o, opts = {}) {
    assertOwner(s, o);
    const plan = opts && typeof opts === 'object' ? opts : {};
    const pair = plan.pair == null ? null : plan.pair;
    const retireIds = plan.retire == null ? [] : plan.retire;

    const ret = validateRetireList(s, o, retireIds);
    if (ret.error) throw new Error(ret.error);

    let mother = null;
    let father = null;
    if (pair !== null) {
      if (!Array.isArray(pair) || pair.length !== 2) {
        throw new Error('Pair must be [motherId, fatherId]');
      }
      const err = pairError(s, o, pair[0], pair[1], retireIds);
      if (err) throw new Error(err);
      mother = s.birds[pair[0]];
      father = s.birds[pair[1]];
    }

    const star=pair?C.starParent(s,o,mother.id,father.id):null;
    if (pair !== null) {
      if(plan.breed!=null&&!C.eggTypes(mother,father).includes(plan.breed))throw Error('Egg type unavailable');
      const price=C.eggPrice(s,o,mother.id,father.id);
      C.money(s,o,-price,star?'Egg · Market Star':price===C.eggCost(o)?'Egg':'Heritage egg · Hall pairing');
    }

    const retired = [];
    const kept = [];
    for (let i = 0; i < o.roster.length; i++) {
      const id = o.roster[i];
      const b = s.birds[id];
      if (!b) continue;
      if (b.age >= 5 || ret.set.has(id)) {
        if (b.run >= 1) C.bank(s, o, b);
        b.run = 0;
        b.owner = -1;
        b.status = b.loan ? 'rehomed' : 'retired';
        if (!b.loan) retired.push(id);
      } else {
        kept.push(id);
      }
    }
    o.roster.length = 0;
    for (let i = 0; i < kept.length; i++) {
      o.roster.push(kept[i]);
    }

    for (let i = 0; i < o.roster.length; i++) {
      const b = s.birds[o.roster[i]];
      b.age += 1;
      b.pep = 4;
    }

    let chickId = null;
    if (mother && father) {
      chickId = nextBandId(s);
      const srcBase = C.int(s, 2, 'hatch', o.id, chickId, 'baseParent') === 0
        ? mother.base
        : father.base;
      const moves = legalMoves(srcBase);
      const move = moves[C.int(s, moves.length, 'hatch', o.id, chickId, 'baseMove')];
      const base = [srcBase[0], srcBase[1], srcBase[2]];
      base[move[0]] -= 1;
      base[move[1]] += 1;

      const qRoll = C.int(s, 20, 'hatch', o.id, chickId, 'quirkRoll');
      const quirk = qRoll < 9
        ? mother.quirk
        : qRoll < 18
          ? father.quirk
          : C.int(s, 6, 'hatch', o.id, chickId, 'quirkRand');

      const sex = (!o.id && C.board(s).sex) || (C.int(s, 2, 'hatch', o.id, chickId, 'sex') === 0 ? 'H' : 'R');
      const color = C.int(s, 2, 'hatch', o.id, chickId, 'color') === 0
        ? mother.color
        : father.color;
      const mist = passToken(s, mother.mist, 'hatch', o.id, chickId, 'mistM')
        + passToken(s, father.mist, 'hatch', o.id, chickId, 'mistF');
      const stripe = passToken(s, mother.stripe, 'hatch', o.id, chickId, 'stripeM')
        + passToken(s, father.stripe, 'hatch', o.id, chickId, 'stripeF');
      const combFromMother = C.int(s, 2, 'hatch', o.id, chickId, 'comb') === 0;
      const comb = combFromMother ? mother.comb : father.comb;
      const tail = combFromMother ? father.tail : mother.tail;

      const chick = makeBird({
        id: chickId,
        name: pickName(s, sex, o.id, 'chick', '', chickId),
        owner: o.id,
        breeder: o.id,
        parents: [mother.id, father.id],
        age: 1,
        sex,
        base,
        quirk,
        color,
        mist,
        stripe,
        comb,
        tail,
        loan: false,
        status: 'active'
      });
      const types=C.eggTypes(mother,father);
      // Prefer a newly achieved cross. Repeatedly propagating an already
      // legendary parent would eventually crowd out every other lineage.
      const cross=types.find(n=>n>=14&&n!==mother.breed&&n!==father.breed);
      const advanced=types.filter(n=>[4,6,10,12].includes(n));
      const pool=advanced.length&&C.int(s,5,'breeder-choice',o.id,chickId)===0?advanced:
        C.int(s,4,'heir',o.id,chickId)===0?types:types.filter(n=>n<14);
      const type=o.id?(cross||pool[C.int(s,pool.length,'egg-type',o.id,chickId)]):(plan.breed||0);
      if(type){
      chick.breed=type;
      if(o.id)chick.plume=C.int(s,C.plumes[type].length,'hatch-plume',chickId);
    }
      if(!o.id)C.applyGenes(s,mother,father,chick);
      C.rememberHatch(s,chick);
      s.birds[chickId] = chick;
      if(star){
        const lastTransfer=s.birds[star]?.transfers?.at(-1);
        if(lastTransfer)lastTransfer.starChick=chickId;
        o.prestige+=5;
      }
      o.roster.push(chickId);
      returnLoan(s, o);
    }

    const loans = [];
    let loanSeq = 0;
    while (o.roster.length < 2) {
      const loanBird = spawn(s, o.id, 'loan', 'gap-' + o.id + '-' + (loanSeq++));
      loans.push(loanBird.id);
    }

    return { chick: chickId, retired, loans, ...(star?{star}:{}) };
  }

  function rehome(s, o, birdId) {
    assertOwner(s, o);
    if (!Number.isInteger(birdId)) {
      throw new Error('Invalid bird id');
    }
    const idx = o.roster.indexOf(birdId);
    if (idx === -1) {
      throw new Error('Bird is not on owner roster');
    }
    const b = s.birds[birdId];
    if (!b || b.status !== 'active' || b.owner !== o.id) {
      throw new Error('Bird cannot be rehomed');
    }
    if (o.roster.length <= 2) {
      throw new Error('Must keep at least two birds');
    }
    if (b.run >= 1) C.bank(s, o, b);
    b.run = 0;
    o.roster.splice(idx, 1);
    b.owner = -1;
    b.status = 'rehomed';
    // Its wins stay in your records, however it left.
    if (!o.id && !b.loan) b.playerOwned = true;
    return b;
  }

  Object.assign(C, {
    quirks: QUIRKS.slice(),
    spawn,
    offspringOptions,
    pairError,
    afterHatch,
    rollFlock,
    rehome,
    returnLoan
  });
})();
