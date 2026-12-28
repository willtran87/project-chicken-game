// Story, lineage, awards & trading-card helpers. Read-only over saved state;
// never consumes league RNG keys or adds required save fields.
(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const QUIRKS = ['Mudlark', 'Roadrunner', 'Rooter', 'Crumb Counter', 'Splash Queen', 'Sunbather'];
  const QUIRK_NOTES = [
    '+1 Dash mud / −1 dry',
    '+1 Dash dry / −1 mud',
    '+1 Forage mud / −1 dry',
    '+1 Forage dry / −1 mud',
    '+1 Flair mud / −1 dry',
    '+1 Flair dry / −1 mud'
  ];
  const COLORS = ['Buff', 'Gold', 'Black', 'White'];
  const BREED_ACCENTS = [
    '#8c5b2b', '#157c72', '#b64463', '#318aac', '#4c4998', '#bf4924',
    '#527f9c', '#966034', '#157f91', '#895bb5', '#9b234b', '#a7461e',
    '#535cb5', '#27716c', '#684991', '#633858'
  ];
  const BREED_TINTS = [
    '#fff1c8', '#d0eed2', '#ffe0cb', '#d9f2ef', '#e3e3ff', '#ffe49d',
    '#d3f6ec', '#ffe3ac', '#c4edf2', '#f4ddff', '#ffcfd3', '#ffe0bf',
    '#e0e6ff', '#fbe8bb', '#eedafe', '#ffdbb1'
  ];
  // Matches game/art.js crest palettes so synchronous canvas crests never taint.
  const CREST_PALETTES = [
    { pri: '#b83a2a', sec: '#8c271b', acc: '#f2bf49', lit: '#fff5d6' },
    { pri: '#2f6d4f', sec: '#1f4f38', acc: '#f2c14e', lit: '#fbf3dc' },
    { pri: '#2b5d8a', sec: '#1d4163', acc: '#f4c450', lit: '#f6f2e6' },
    { pri: '#b56f18', sec: '#8a500d', acc: '#ffd452', lit: '#fff7db' },
    { pri: '#6e3b68', sec: '#4e264a', acc: '#efb94d', lit: '#faf0e6' },
    { pri: '#247378', sec: '#175257', acc: '#eb7050', lit: '#f7f1e0' },
    { pri: '#a64d2b', sec: '#7b341a', acc: '#9ac489', lit: '#fbf4e2' },
    { pri: '#3d4c7a', sec: '#283459', acc: '#e88066', lit: '#f9f2e3' }
  ];

  // --- Safe browser + Node helpers ---

  function ui() { return C.ui || {}; }
  function getState(sOpt) { return sOpt || ui().s || null; }

  function esc(x) {
    if (ui().esc) return ui().esc(x);
    return String(x ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function padBand(id) {
    return 'B' + String(id ?? 0).padStart(3, '0');
  }

  function band(b) {
    return ui().band ? ui().band(b) : padBand(b?.id);
  }

  function sexLabel(b) {
    return b?.sex === 'H' ? 'Hen' : 'Rooster';
  }

  function qname(b) {
    return QUIRKS[b?.quirk] || 'Classic';
  }

  function colorName(b) {
    return b?.mist === 2 ? 'Lavender' : (COLORS[b?.color] || 'Buff');
  }

  function breedName(b) {
    const id = b?.breed || 0;
    return (C.breeds && C.breeds[id] ? C.breeds[id][0] : 'Classic');
  }

  function plumeName(b) {
    const id = b?.breed || 0;
    if (!id || !C.plumes?.[id]) return '';
    return C.plumes[id][b?.plume || 0] || '';
  }

  function buildName(b) {
    const id = b?.build || 0;
    return (C.builds && C.builds[id] ? C.builds[id][0] : 'Natural');
  }

  function totalSkill(b, i) {
    if (C.total) return C.total(b, i);
    return ((b?.base?.[i] || 0) + (b?.drill?.[i] || 0));
  }

  function skillName(i) {
    return (C.skills && C.skills[i]) || ['Dash', 'Forage', 'Flair'][i] || '';
  }

  function majorityPct(p) {
    if (!Array.isArray(p) || p.length !== 3) return 50;
    if (C.majority) return C.majority(p);
    const [a, b, c] = p;
    return ((a * b + a * c + b * c) * 100 - 2 * a * b * c) / 10000;
  }

  function coin(n) {
    if (ui().coin) return ui().coin(n);
    const txt = n == null ? '' : Number(n).toLocaleString('en-US');
    return `<span class="coinval"><span class="coin" aria-hidden="true">¢</span>${txt}</span>`;
  }

  function icon(name, size = 16) {
    if (ui().icon) return ui().icon(name, size);
    if (C.hudSymbol) return C.hudSymbol(name, size);
    return '';
  }

  function btn(action, body, cl = '', disabled = false, title = '') {
    if (ui().btn) return ui().btn(action, body, cl, disabled, title);
    const tAttr = title ? ` aria-label="${esc(title)}" title="${esc(title)}"` : '';
    return `<button type="button" data-do="${esc(action)}" class="${esc(cl)}"${disabled ? ' disabled' : ''}${tAttr}>${body}</button>`;
  }

  function farmNameRaw(s, id) {
    if (id == null || id < 0) return 'Hatchery';
    return s?.owners?.[id]?.farm || ('Farm #' + id);
  }

  function oname(s, id) {
    return esc(farmNameRaw(s, id));
  }

  function farmLink(s, id) {
    if (id == null || id < 0) return '<span class="ctlFarmPlain">Hatchery</span>';
    const simTag = id > 0 ? ' <span class="sim">SIM</span>' : '';
    return btn('owner:' + id, oname(s, id) + simTag, 'link ctlFarmLink');
  }

  function crest(s, id) {
    if (id == null || id < 0) return '<span class="crest ctlCrestFallback" aria-hidden="true">H</span>';
    if (ui().crest && ui().s === s) return ui().crest(id);
    if (C.crest) {
      const cid = id === 0 && s?.owners?.[0]?.crest ? s.owners[0].crest : id;
      return `<span class="crest">${C.crest(cid)}</span>`;
    }
    const p = CREST_PALETTES[Math.abs(id) % CREST_PALETTES.length];
    return `<span class="crest ctlCrestFallback" style="background:${p.pri};border-color:${p.sec};color:${p.lit}" aria-hidden="true">${esc(farmNameRaw(s, id).slice(0, 1))}</span>`;
  }

  function birdPic(b, flip = false) {
    if (!b) return '<div class="portrait ctlPortraitFallback" aria-hidden="true">?</div>';
    if (ui().birdPic && C.chicken) return ui().birdPic(b, flip);
    const tone = b.mist === 2 ? 4 : (b.color || 0);
    const accent = BREED_ACCENTS[b.breed || 0] || BREED_ACCENTS[0];
    return `<div class="portrait tone${tone} ctlPortraitFallback" style="--accent:${accent}" aria-hidden="true"><span>${esc((b.name || '?').slice(0, 1))}</span></div>`;
  }

  function ownershipIds(b) {
    if (!b) return [];
    const seq = [];
    const push = id => {
      if (id == null || !Number.isInteger(id)) return;
      if (seq[seq.length - 1] !== id) seq.push(id);
    };
    if (b.breeder != null) push(b.breeder);
    if (Array.isArray(b.transfers)) {
      for (const t of b.transfers) {
        if (!t) continue;
        push(t.from);
        push(t.to);
      }
    }
    if (b.status === 'active' && b.owner != null && b.owner >= 0) push(b.owner);
    else if (b.owner != null && b.owner >= 0) push(b.owner);
    return seq;
  }

  function ownershipTrail(b, s) {
    const ids = ownershipIds(b);
    if (!ids.length) return b?.loan ? 'County co-op' : 'Founding stock';
    return ids.map(id => {
      if (id < 0) return b?.loan ? 'County co-op' : 'Hatchery';
      return farmNameRaw(s, id);
    }).join(' → ');
  }

  function lastKnownFarm(b) {
    if (!b) return -1;
    if (b.status === 'active' && b.owner >= 0) return b.owner;
    if (Array.isArray(b.transfers)) {
      for (let i = b.transfers.length - 1; i >= 0; i--) {
        const to = b.transfers[i]?.to;
        if (Number.isInteger(to) && to >= 0) return to;
      }
    }
    return Number.isInteger(b.breeder) && b.breeder >= 0 ? b.breeder : -1;
  }

  function isHeritageBird(b, s) {
    if (!b) return false;
    if (b.legacyChick != null) return true;
    if (Array.isArray(b.parents)) {
      for (const pid of b.parents) {
        const parent = s?.birds?.[pid];
        if (parent && parent.legacyChick === b.id) return true;
      }
    }
    return false;
  }

  function isMarketStar(b) {
    return Array.isArray(b?.transfers) && b.transfers.some(t => t && t.auction && (t.won || t.starChick));
  }

  function isCrownBird(b, s) {
    if (!b) return false;
    if (s?.owners?.some(o => o && o.goldenBird === b.id)) return true;
    if ((b.titles || 0) > 0 && b.finish && b.finish.place <= 16) return true;
    if ((b.titles || 0) > 0 && b.status === 'active' && s?.owners?.[b.owner]?.div < 2) return true;
    return false;
  }

  function birdTags(b, s) {
    if (!b) return [];
    const tags = [];
    if (s?.owners?.some(o => o && o.goldenBird === b.id)) tags.push({ key: 'golden', label: 'Golden Egg' });
    if (isHeritageBird(b, s)) tags.push({ key: 'heritage', label: 'Heritage' });
    if (isMarketStar(b)) tags.push({ key: 'star', label: 'Market Star' });
    if (isCrownBird(b, s)) tags.push({ key: 'crown', label: 'Crown' });
    if (b.raised) tags.push({ key: 'raised', label: 'Raised Here' });
    if (b.loan) tags.push({ key: 'loan', label: 'Loan' });
    else if (!Array.isArray(b.parents) || !b.parents.length) tags.push({ key: 'founder', label: 'Founder' });
    return tags;
  }

  function renderTags(tags) {
    if (!tags.length) return '';
    return `<div class="ctlTagRow">${tags.map(t => `<span class="ctlTag ctlTag-${esc(t.key)}">${esc(t.label)}</span>`).join('')}</div>`;
  }

  function renderColorBadges(b) {
    const bId = b.breed || 0;
    const pName = plumeName(b);
    const breedText = pName ? `${breedName(b)} · ${pName}` : breedName(b);
    const colText = colorName(b) + (b.stripe ? ' Barred' : '');
    return `<div class="ctlBadgeRow">` +
      `<span class="ctlBadge ctlBreedBadge breed${bId}" style="--accent:${BREED_ACCENTS[bId] || BREED_ACCENTS[0]};--tint:${BREED_TINTS[bId] || BREED_TINTS[0]}">${esc(breedText)}</span>` +
      `<span class="ctlBadge ctlColorBadge">${esc(colText)}</span>` +
      `</div>`;
  }

  // --- 1. Interactive multi-generation visual pedigree tree ---

  function buildAncestorTree(s, birdId, maxGen = 3) {
    const seen = new Set();
    function visit(id, gen, role) {
      if (id == null) return null;
      const b = s?.birds?.[id];
      if (!b) return { kind: 'missing', id, gen, role };
      if (seen.has(id)) return { kind: 'cycle', id, name: b.name, gen, role };
      seen.add(id);
      const parents = [];
      if (gen < maxGen && Array.isArray(b.parents) && b.parents.length) {
        const roles = gen === 0 ? ['Dam', 'Sire'] : ['Ancestor', 'Ancestor'];
        b.parents.slice(0, 2).forEach((pid, idx) => {
          const child = visit(pid, gen + 1, roles[idx] || 'Ancestor');
          if (child) parents.push(child);
        });
      }
      seen.delete(id);
      return { kind: 'bird', bird: b, gen, role, parents };
    }
    return visit(birdId, 0, 'Subject');
  }

  function renderPedigreeNode(node, s, compact = false) {
    if (!node) return '';
    if (node.kind === 'missing') {
      return `<div class="ctlPedNode ctlPedMissing">
        <span class="ctlPedRole">${esc(node.role)}</span>
        <strong class="ctlPedBand">${esc(padBand(node.id))}</strong>
        <small>Archived ancestor</small>
      </div>`;
    }
    if (node.kind === 'cycle') {
      return `<div class="ctlPedNode ctlPedMissing">
        <span class="ctlPedRole">${esc(node.role)}</span>
        <strong>${esc(node.name || padBand(node.id))}</strong>
        <small>${esc(padBand(node.id))} · Listed above</small>
      </div>`;
    }
    const b = node.bird;
    const tags = birdTags(b, s);
    const losses = Math.max(0, (b.starts || 0) - (b.wins || 0));
    const statusText = b.status && b.status !== 'active' ? ` · ${b.status}` : '';
    const trail = ownershipTrail(b, s);
    const hasLineage = Array.isArray(b.parents) && b.parents.length > 0;
    const btnBody = `${birdPic(b)}<span class="ctlPedMeta">
      <span class="ctlPedTop"><span class="ctlPedRole">${esc(node.role)}</span><span class="ctlPedBand">${esc(band(b))}</span></span>
      <strong class="ctlPedName">${esc(b.name)}</strong>
      <small>${esc(sexLabel(b))} · Age ${b.age ?? '?'}${esc(statusText)}</small>
    </span>`;
    return `<article class="ctlPedNode ${compact ? 'ctlPedCompact' : 'ctlPedSubject'} breed${b.breed || 0}" style="--accent:${BREED_ACCENTS[b.breed || 0] || BREED_ACCENTS[0]}">
      ${btn('bird:' + b.id, btnBody, 'ctlPedBtn', false, 'Inspect ' + b.name + ' (' + band(b) + ')')}
      ${renderColorBadges(b)}
      ${renderTags(tags)}
      <div class="ctlPedStats">
        <span>${totalSkill(b, 0)}/${totalSkill(b, 1)}/${totalSkill(b, 2)}</span>
        <span>${b.wins || 0}W–${losses}L${b.titles ? ' · ' + b.titles + 'T' : ''}</span>
      </div>
      <small class="ctlPedTrail" title="${esc(trail)}">${esc(trail)}</small>
      ${!compact && !hasLineage ? `<small class="ctlPedOrigin">${b.loan ? 'County cooperative loan bird' : 'Founding or hatchery stock — no recorded parents'}</small>` : ''}
    </article>`;
  }

  function renderPedigreeLevels(rootNode, s) {
    const levels = [[rootNode]];
    let frontier = rootNode.parents || [];
    let gen = 1;
    while (frontier.length && gen <= 3) {
      levels.push(frontier);
      const next = [];
      for (const n of frontier) {
        if (n.kind === 'bird' && n.parents && n.parents.length) {
          next.push(...n.parents);
        }
      }
      frontier = next;
      gen++;
    }
    const genLabels = ['Subject', 'Parents (Gen 1)', 'Grandparents (Gen 2)', 'Great-Grandparents (Gen 3)'];
    return `<div class="ctlPedTree">${levels.map((nodes, idx) =>
      `<div class="ctlPedGen ctlPedGen${idx}">
        <h4 class="ctlPedGenTitle">${esc(genLabels[idx] || ('Generation ' + idx))}</h4>
        <div class="ctlPedRow">${nodes.map(n => renderPedigreeNode(n, s, idx > 0)).join('')}</div>
      </div>`
    ).join('')}</div>`;
  }

  function pedigree(birdId, sOpt) {
    const s = getState(sOpt);
    const id = Number(birdId);
    const root = s?.birds?.[id];
    if (!root) {
      return `<section class="ctlPedigree" aria-label="Pedigree">
        <div class="ctlStoryEmpty"><h3>Pedigree unavailable</h3><p>No bird record found for ${esc(padBand(birdId))}.</p></div>
      </section>`;
    }
    const tree = buildAncestorTree(s, id, 3);
    const offspring = Object.values(s.birds)
      .filter(x => x && x.id !== id && Array.isArray(x.parents) && x.parents.includes(id))
      .sort((a, b) => a.id - b.id);

    const offspringHtml = offspring.length
      ? `<div class="ctlPedOffspring">
          <h4>Direct Offspring (${offspring.length})</h4>
          <div class="ctlPedRow">${offspring.map(x => renderPedigreeNode({ kind: 'bird', bird: x, gen: -1, role: 'Offspring', parents: [] }, s, true)).join('')}</div>
        </div>`
      : `<div class="ctlPedOffspring ctlPedOffspringEmpty">
          <h4>Direct Offspring</h4>
          <p class="ctlStoryMuted">No recorded offspring yet.</p>
        </div>`;

    return `<section class="ctlPedigree" aria-label="Pedigree tree for ${esc(root.name)}">
      <div class="ctlSectionHead">
        <h3>${icon('feather', 18)} Pedigree · ${esc(root.name)} <span class="ctlPedBand">${esc(band(root))}</span></h3>
        <small>Up to 3 ancestor generations &amp; direct offspring</small>
      </div>
      ${renderPedigreeLevels(tree, s)}
      ${offspringHtml}
    </section>`;
  }

  // --- 2. Pre-match drama marquee banner ---

  function findReunionTransfer(birdA, birdB, farmA, farmB) {
    const check = (b, other) => {
      if (!b || other < 0) return null;
      if (Array.isArray(b.transfers)) {
        for (let i = b.transfers.length - 1; i >= 0; i--) {
          const t = b.transfers[i];
          if (t && (t.from === other || (t.to === other && b.owner !== other))) {
            return { bird: b, transfer: t, otherFarm: other };
          }
        }
      }
      if (b.breeder === other) return { bird: b, transfer: null, otherFarm: other };
      return null;
    };
    return check(birdA, farmB) || check(birdB, farmA);
  }

  function findQuote(s, ctx) {
    const { farmA, farmB, birdA, birdB, rivalId, meId, reunion, isFinal, streakBird } = ctx;
    const rivalOwner = rivalId >= 0 ? s?.owners?.[rivalId] : null;
    const meOwner = meId >= 0 ? s?.owners?.[meId] : null;

    if (reunion) {
      const b = reunion.bird;
      const t = reunion.transfer;
      const fromName = farmNameRaw(s, reunion.otherFarm);
      if (t) {
        return {
          text: `${b.name} left ${fromName} for ${t.price} coins in S${t.season} D${t.day}.`,
          source: 'Transfer log',
          speaker: rivalOwner
        };
      }
      return {
        text: `${b.name} was bred at ${fromName} and now faces familiar colors.`,
        source: 'Breeder record',
        speaker: rivalOwner
      };
    }

    if (rivalOwner && Array.isArray(rivalOwner.memories)) {
      const mem = rivalOwner.memories.find(x => x && x.other === meId && x.message);
      if (mem) {
        return {
          text: `“${mem.message}” (S${mem.season} D${mem.day})`,
          source: 'Rival memory',
          speaker: rivalOwner
        };
      }
    }
    if (meOwner && Array.isArray(meOwner.memories)) {
      const mem = meOwner.memories.find(x => x && x.other === rivalId && x.message);
      if (mem) {
        return {
          text: `“${mem.message}” (S${mem.season} D${mem.day})`,
          source: 'Rival memory',
          speaker: rivalOwner
        };
      }
    }

    const ser = (farmA === 0 || farmB === 0) ? s?.series?.[rivalId] : null;
    if (ser && ser.last) {
      const l = ser.last;
      return {
        text: `Series ${ser.wins}–${ser.losses}. Last met S${l.season} D${l.day} vs ${l.star} (${l.score}–${3 - l.score}).`,
        source: 'Head-to-head series',
        speaker: rivalOwner
      };
    }

    if (streakBird) {
      return {
        text: `${streakBird.name} puts a ${streakBird.run}-win streak on the line.`,
        source: 'Active streak',
        speaker: rivalOwner
      };
    }

    if (isFinal) {
      const tName = C.tier && rivalOwner ? C.tier(rivalOwner.div) : 'Tier';
      return {
        text: `${farmNameRaw(s, farmA)} and ${farmNameRaw(s, farmB)} meet for the ${tName} trophy.`,
        source: 'Day-8 Final',
        speaker: rivalOwner
      };
    }

    const _unused = [birdA, birdB];
    void _unused;
    return null;
  }

  function marquee(m, birdA, birdB, sOpt) {
    const s = getState(sOpt);
    if (!m || !s) return '';
    const farmA = Number.isInteger(m.a) ? m.a : (birdA?.owner ?? -1);
    const farmB = Number.isInteger(m.b) ? m.b : (birdB?.owner ?? -1);
    if (farmA < 0 || farmB < 0 || farmA === farmB) return '';

    const oa = s.owners?.[farmA];
    const ob = s.owners?.[farmB];
    const rivalry = Math.max(ob?.rivalry?.[farmA] || 0, oa?.rivalry?.[farmB] || 0);
    const isGrudge = rivalry >= 60;
    const reunion = findReunionTransfer(birdA, birdB, farmA, farmB);
    const isFinal = m.rank === 1;
    const runA = birdA?.run || 0;
    const runB = birdB?.run || 0;
    const streakBird = runA >= 3 && runA >= runB ? birdA : (runB >= 3 ? birdB : null);

    if (!isGrudge && !reunion && !isFinal && !streakBird) return '';

    const badges = [];
    if (isFinal) badges.push({ key: 'final', label: 'Tier Final' });
    if (isGrudge) badges.push({ key: 'grudge', label: `Grudge · ${rivalry}` });
    if (reunion) badges.push({ key: 'reunion', label: 'Former-Owner Reunion' });
    if (streakBird) badges.push({ key: 'streak', label: `${streakBird.run}-Win Streak at Risk` });

    const meId = farmB === 0 ? 0 : farmA;
    const rivalId = farmB === 0 ? farmA : farmB;
    const quote = findQuote(s, { farmA, farmB, birdA, birdB, rivalId, meId, reunion, isFinal, streakBird });
    const headline = isFinal
      ? 'Championship Showdown'
      : isGrudge
        ? 'Heated Grudge Match'
        : reunion
          ? 'Homecoming Reunion'
          : 'Streak on the Line';

    return `<aside class="ctlMarquee ${isFinal ? 'ctlMarqueeFinal' : ''}" role="note" aria-label="${esc(headline)}">
      <div class="ctlMarqueeHead">
        <span class="ctlMarqueeKicker">${icon(isFinal ? 'crown' : 'flame', 15)} ${esc(headline)}</span>
        <div class="ctlTagRow">${badges.map(b => `<span class="ctlTag ctlTag-${b.key}">${esc(b.label)}</span>`).join('')}</div>
      </div>
      ${quote ? `<div class="ctlMarqueeQuote">
        ${quote.speaker ? crest(s, quote.speaker.id) : ''}
        <div>
          <p>${esc(quote.text)}</p>
          <small>${quote.speaker ? esc(quote.speaker.name) + ' · ' + esc(quote.speaker.farm) + ' · ' : ''}${esc(quote.source)}</small>
        </div>
      </div>` : ''}
    </aside>`;
  }

  // --- 3. Enhanced Daily Cluck front page + Alumni Watch ---

  function alumniList(s) {
    if (!s?.birds) return [];
    const list = [];
    for (const b of Object.values(s.birds)) {
      if (!b || b.loan) continue;
      const ours = b.breeder === 0 || b.playerOwned || (Array.isArray(b.transfers) && b.transfers.some(t => t && t.from === 0));
      if (!ours) continue;
      const activeElsewhere = b.status === 'active' && b.owner > 0;
      const homeFarm = lastKnownFarm(b);
      const retiredElsewhere = b.status === 'retired' && homeFarm > 0;
      if (activeElsewhere || retiredElsewhere) {
        list.push({ bird: b, active: activeElsewhere, farmId: activeElsewhere ? b.owner : homeFarm });
      }
    }
    return list.sort((a, b) =>
      Number(b.active) - Number(a.active) ||
      (b.bird.titles || 0) - (a.bird.titles || 0) ||
      (b.bird.wins || 0) - (a.bird.wins || 0) ||
      a.bird.id - b.bird.id
    );
  }

  function renderNewsRow(n, s) {
    if (ui().story && ui().s === s) return ui().story(n);
    const match = n.match && C.recordFor ? C.recordFor(s, n.match) : null;
    const ownerOk = Number.isInteger(n.owner) && n.owner >= 0 && s?.owners?.[n.owner];
    const action = match ? 'watch:' + match.id : (n.bird && s?.birds?.[n.bird] ? 'bird:' + n.bird : ownerOk ? 'owner:' + n.owner : 'league:paper');
    const starred = s?.savedNews?.some(t => t.id === n.id);
    const body = `<span class="newscrest">${crest(s, n.owner ?? -1)}</span><span><b>${esc(n.title)}</b>${n.owner ? ' <span class="sim">SIM</span>' : ''}<small>S${n.season} · D${n.day} · ${esc(n.text)}</small></span>${icon('chevron-right', 16)}`;
    return `<div class="storyRow">${btn(action, body, 'story')}${n.id ? btn('story:' + n.id, icon('star', 16), 'ib ' + (starred ? 'starred' : ''), false, starred ? 'Unstar story' : 'Save story') : ''}</div>`;
  }

  function frontPage(news, sOpt) {
    const s = getState(sOpt);
    const items = Array.isArray(news) ? news : (s?.news || []);
    const lead = items[0] || null;
    const rest = items.slice(1);
    const alumni = alumniList(s);

    let leadHtml = '';
    if (lead) {
      const leadBird = lead.bird && s?.birds?.[lead.bird] ? s.birds[lead.bird] : null;
      // A farm story that names one of its racers can print that bird's picture.
      const pictured = leadBird || (s?.owners?.[lead.owner]?.roster || []).map(id => s.birds?.[id])
        .find(b => b?.name && new RegExp('(?<![\\p{L}\\p{N}])' + b.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'u').test(lead.text || ''));
      const match = lead.match && C.recordFor ? C.recordFor(s, lead.match) : null;
      const ownerOk = Number.isInteger(lead.owner) && lead.owner >= 0 && s?.owners?.[lead.owner];
      const action = match ? 'watch:' + match.id : (leadBird ? 'bird:' + leadBird.id : ownerOk ? 'owner:' + lead.owner : 'league:paper');
      const starred = s?.savedNews?.some(t => t.id === lead.id);
      leadHtml = `<article class="ctlLeadStory">
        <div class="ctlLeadMedia">
          ${pictured ? `<div class="ctlLeadPortrait">${birdPic(pictured)}</div>` : ''}
          <div class="ctlLeadCrest">${crest(s, lead.owner ?? -1)}</div>
        </div>
        <div class="ctlLeadBody">
          <div class="ctlLeadKicker"><span>Lead Story</span><span>S${lead.season} · D${lead.day}</span></div>
          <h3>${esc(lead.title)}</h3>
          <p>${esc(lead.text)}</p>
          <div class="ctlLeadActions">
            ${btn(action, (match ? 'Watch replay' : leadBird ? 'Open profile' : 'Visit farm') + ' ' + icon('arrow-right', 15), 'gold')}
            ${lead.id ? btn('story:' + lead.id, icon('star', 16) + (starred ? ' Saved' : ' Save'), 'outline ' + (starred ? 'starred' : ''), false, starred ? 'Unstar story' : 'Save story') : ''}
          </div>
        </div>
      </article>`;
    } else {
      leadHtml = `<div class="ctlStoryEmpty"><p>The presses are warming up. Play a matchday to fill the front page.</p></div>`;
    }

    const alumniHtml = `<section class="ctlAlumni" aria-label="Alumni Watch">
      <div class="ctlSectionHead">
        <h4>${icon('eye', 16)} Alumni Watch</h4>
        <small>${alumni.length ? `${alumni.length} tracked across the county` : 'No graduates on other farms yet'}</small>
      </div>
      ${alumni.length
        ? `<div class="ctlAlumniGrid">${alumni.slice(0, 6).map(({ bird: b, active, farmId }) => {
          const losses = Math.max(0, (b.starts || 0) - (b.wins || 0));
          return `<div class="ctlAlumniRow ${active ? '' : 'ctlAlumniRetired'}">
            ${btn('bird:' + b.id, `${birdPic(b)}<span class="ctlAlumniInfo"><strong>${esc(b.name)}</strong><small>${esc(band(b))} · ${esc(breedName(b))} · ${b.wins || 0}W–${losses}L${b.titles ? ' · ' + b.titles + 'T' : ''}</small></span>`, 'ctlAlumniBird')}
            <div class="ctlAlumniFarm">
              <span class="ctlTag ${active ? 'ctlTag-active' : 'ctlTag-retired'}">${active ? 'Racing' : 'Retired'}</span>
              <span class="ctlAlumniOwner">${crest(s, farmId)}${farmLink(s, farmId)}</span>
            </div>
          </div>`;
        }).join('')}</div>${alumni.length > 6 ? `<small class="ctlStoryMuted">Showing top 6 of ${alumni.length} alumni.</small>` : ''}`
        : `<p class="ctlStoryMuted">Sell or trade a homebred chicken to follow its next chapter across the county.</p>`}
    </section>`;

    return `<section class="ctlFrontPage" aria-label="The Daily Cluck">
      ${leadHtml}
      ${rest.length ? `<div class="ctlMoreStories">${rest.map(n => renderNewsRow(n, s)).join('')}</div>` : ''}
      ${alumniHtml}
    </section>`;
  }

  // --- 4. Season Almanac / Awards card ---

  function computeAlmanac(s) {
    if (!s) return null;
    const season = s.phase === 'recap' ? (s.seasonReport?.season ?? s.season) : s.season;
    const seasonMatches = (s.matches || []).filter(m => m && m.season === season);

    // 1. County MVP (wins, heats won, titles)
    const birdStats = new Map();
    const ensureBird = (id, fallbackName) => {
      if (!birdStats.has(id)) {
        birdStats.set(id, { id, name: s.birds?.[id]?.name || fallbackName || padBand(id), wins: 0, heats: 0, starts: 0, titles: 0 });
      }
      return birdStats.get(id);
    };
    let biggestUpset = null;
    const titlesByOwner = new Map();

    for (const m of seasonMatches) {
      const aStat = ensureBird(m.x, m.names?.[0]);
      const bStat = ensureBird(m.y, m.names?.[1]);
      aStat.starts++;
      bStat.starts++;
      if (m.winner === m.a) aStat.wins++;
      else bStat.wins++;
      if (Array.isArray(m.heats)) {
        for (const hWin of m.heats) {
          if (hWin === m.a) aStat.heats++;
          else bStat.heats++;
        }
      }
      if (m.rank === 1) {
        if (m.winner === m.a) aStat.titles++;
        else bStat.titles++;
        titlesByOwner.set(m.winner, (titlesByOwner.get(m.winner) || 0) + 1);
      }
      if (Array.isArray(m.p) && m.p.length === 3) {
        const chance = majorityPct(m.p);
        const odds = Math.round((m.winner === m.a ? chance : 100 - chance) * 10) / 10;
        const winBirdId = m.winner === m.a ? m.x : m.y;
        const winBirdName = s.birds?.[winBirdId]?.name || (m.winner === m.a ? m.names?.[0] : m.names?.[1]) || padBand(winBirdId);
        const loserOwner = m.winner === m.a ? m.b : m.a;
        if (!biggestUpset || odds < biggestUpset.odds) {
          biggestUpset = { birdId: winBirdId, birdName: winBirdName, winner: m.winner, other: loserOwner, odds, season: m.season, day: m.day, matchId: m.id };
        }
      }
    }

    // Also inspect recorded b.upset entries for the season (in case match compacted)
    for (const b of Object.values(s.birds || {})) {
      const u = b?.upset;
      if (!u || u.season !== season) continue;
      if (!biggestUpset || u.odds < biggestUpset.odds) {
        biggestUpset = { birdId: b.id, birdName: b.name, winner: b.owner, other: u.other, odds: u.odds, season: u.season, day: u.day, matchId: u.match };
      }
    }

    const mvp = [...birdStats.values()].sort((a, b) =>
      b.wins - a.wins || b.heats - a.heats || b.titles - a.titles || a.id - b.id
    )[0] || null;

    // 3. Record Auction Sale from s.marketLog
    const seasonSales = (s.marketLog || []).filter(x => x && x.season === season);
    const recordSale = seasonSales.slice().sort((a, b) =>
      (b.price || 0) - (a.price || 0) || (b.day || 0) - (a.day || 0)
    )[0] || null;

    // 4. Top Breeder by hatches/titles in season
    if (!titlesByOwner.size && s.seasonReport?.season === season && Array.isArray(s.seasonReport.champions)) {
      for (const cid of s.seasonReport.champions) {
        if (Number.isInteger(cid) && cid >= 0) {
          titlesByOwner.set(cid, (titlesByOwner.get(cid) || 0) + 1);
        }
      }
    }
    const hatchesByOwner = new Map();
    const canReadHatches = s.phase === 'recap' || season === s.season - 1;
    if (canReadHatches) {
      for (const b of Object.values(s.birds || {})) {
        if (!b || b.loan || !Array.isArray(b.parents) || b.parents.length < 2) continue;
        if (b.breeder >= 0 && b.age === 1) {
          hatchesByOwner.set(b.breeder, (hatchesByOwner.get(b.breeder) || 0) + 1);
        }
      }
    }
    const breederIds = new Set([...titlesByOwner.keys(), ...hatchesByOwner.keys()]);
    const topBreeder = [...breederIds].map(id => ({
      ownerId: id,
      hatches: hatchesByOwner.get(id) || 0,
      titles: titlesByOwner.get(id) || 0
    })).sort((a, b) =>
      (b.titles * 2 + b.hatches) - (a.titles * 2 + a.hatches) ||
      b.titles - a.titles ||
      b.hatches - a.hatches ||
      ((s.owners?.[b.ownerId]?.prestige || 0) - (s.owners?.[a.ownerId]?.prestige || 0)) ||
      a.ownerId - b.ownerId
    )[0] || null;

    return { season, mvp, biggestUpset, recordSale, topBreeder };
  }

  function almanac(sOpt) {
    const s = getState(sOpt);
    if (!s) return '<section class="ctlAlmanac"><p class="ctlStoryEmpty">No season data available.</p></section>';
    const data = computeAlmanac(s);
    const mvpBird = data.mvp ? s.birds?.[data.mvp.id] : null;
    const upsetBird = data.biggestUpset ? s.birds?.[data.biggestUpset.birdId] : null;
    const saleBird = data.recordSale ? s.birds?.[data.recordSale.bird] : null;

    const mvpHtml = data.mvp
      ? `<div class="ctlAwardCard">
          <div class="ctlAwardHead">${icon('trophy', 17)}<span>County MVP</span></div>
          <div class="ctlAwardBody">
            ${mvpBird ? birdPic(mvpBird) : ''}
            <div>
              ${mvpBird ? btn('bird:' + mvpBird.id, esc(mvpBird.name), 'link ctlAwardName') : `<strong>${esc(data.mvp.name)}</strong>`}
              <small>${data.mvp.wins}W · ${data.mvp.heats} heats · ${data.mvp.starts} starts${data.mvp.titles ? ' · Champion' : ''}</small>
            </div>
          </div>
        </div>`
      : `<div class="ctlAwardCard ctlAwardEmpty">
          <div class="ctlAwardHead">${icon('trophy', 17)}<span>County MVP</span></div>
          <small>Awaiting opening day results.</small>
        </div>`;

    const upsetHtml = data.biggestUpset
      ? `<div class="ctlAwardCard">
          <div class="ctlAwardHead">${icon('flame', 17)}<span>Biggest Upset</span></div>
          <div class="ctlAwardBody">
            ${upsetBird ? birdPic(upsetBird) : ''}
            <div>
              ${upsetBird ? btn('bird:' + upsetBird.id, esc(upsetBird.name), 'link ctlAwardName') : `<strong>${esc(data.biggestUpset.birdName)}</strong>`}
              <small>${esc(String(data.biggestUpset.odds))}% odds vs ${oname(s, data.biggestUpset.other)} · S${data.biggestUpset.season} D${data.biggestUpset.day}</small>
            </div>
          </div>
        </div>`
      : `<div class="ctlAwardCard ctlAwardEmpty">
          <div class="ctlAwardHead">${icon('flame', 17)}<span>Biggest Upset</span></div>
          <small>No upsets recorded yet this season.</small>
        </div>`;

    const saleHtml = data.recordSale
      ? `<div class="ctlAwardCard">
          <div class="ctlAwardHead">${icon('gavel', 17)}<span>Record Auction Sale</span></div>
          <div class="ctlAwardBody">
            ${saleBird ? birdPic(saleBird) : crest(s, data.recordSale.winner)}
            <div>
              ${saleBird ? btn('bird:' + saleBird.id, esc(saleBird.name), 'link ctlAwardName') : `<strong>${esc(data.recordSale.name)}</strong>`}
              <small>${coin(data.recordSale.price)} · ${oname(s, data.recordSale.seller)} → ${oname(s, data.recordSale.winner)} · S${data.recordSale.season} D${data.recordSale.day}</small>
            </div>
          </div>
        </div>`
      : `<div class="ctlAwardCard ctlAwardEmpty">
          <div class="ctlAwardHead">${icon('gavel', 17)}<span>Record Auction Sale</span></div>
          <small>No auction sales yet. First gavel falls on Day 2.</small>
        </div>`;

    const breederHtml = data.topBreeder
      ? `<div class="ctlAwardCard">
          <div class="ctlAwardHead">${icon('award', 17)}<span>Top Breeder</span></div>
          <div class="ctlAwardBody">
            ${crest(s, data.topBreeder.ownerId)}
            <div>
              ${farmLink(s, data.topBreeder.ownerId)}
              <small>${data.topBreeder.hatches} hatch${data.topBreeder.hatches === 1 ? '' : 'es'} · ${data.topBreeder.titles} title${data.topBreeder.titles === 1 ? '' : 's'}</small>
            </div>
          </div>
        </div>`
      : `<div class="ctlAwardCard ctlAwardEmpty">
          <div class="ctlAwardHead">${icon('award', 17)}<span>Top Breeder</span></div>
          <small>Titles and hatches crown a breeder at Fair Night.</small>
        </div>`;

    return `<section class="ctlAlmanac" aria-label="Season ${data.season} Almanac Awards">
      <div class="ctlSectionHead">
        <h3>${icon('medal', 18)} Season ${data.season} Almanac</h3>
        <small>County honors from recorded results, auctions &amp; hatches</small>
      </div>
      <div class="ctlAwardGrid">${mvpHtml}${upsetHtml}${saleHtml}${breederHtml}</div>
    </section>`;
  }

  // --- 5. Champion Trading Card PNG exporter (540x760) ---

  function cardData(birdId, sOpt) {
    const s = getState(sOpt);
    const id = Number(birdId);
    const b = s?.birds?.[id];
    if (!b) return null;
    const ownerId = b.status === 'active' && b.owner >= 0 ? b.owner : lastKnownFarm(b);
    const parents = (b.parents || []).map(pid => {
      const p = s.birds?.[pid];
      return p ? `${p.name} (${band(p)})` : `${padBand(pid)} (Archived)`;
    });
    return {
      id: b.id,
      band: band(b),
      name: b.name,
      sex: sexLabel(b),
      age: b.age ?? 1,
      status: b.status || 'active',
      breedId: b.breed || 0,
      breed: breedName(b),
      plume: plumeName(b),
      color: colorName(b) + (b.stripe ? ' Barred' : ''),
      stats: [0, 1, 2].map(i => ({
        name: skillName(i),
        total: totalSkill(b, i),
        base: b.base?.[i] || 0,
        drill: b.drill?.[i] || 0
      })),
      quirk: qname(b),
      quirkNote: QUIRK_NOTES[b.quirk] || '',
      build: buildName(b),
      rosettes: Array.isArray(b.rosettes) ? b.rosettes.slice() : [],
      titles: b.titles || 0,
      wins: b.wins || 0,
      starts: b.starts || 0,
      losses: Math.max(0, (b.starts || 0) - (b.wins || 0)),
      bestStreak: b.best || 0,
      golds: b.golds || 0,
      parents,
      ownerId,
      farm: farmNameRaw(s, ownerId),
      season: s.season || 1,
      tags: birdTags(b, s),
      filename: `chicken-card-${band(b)}.png`
    };
  }

  function drawPixelCrest(ctx, x, y, size, ownerId) {
    const p = ownerId >= 0 ? CREST_PALETTES[ownerId % CREST_PALETTES.length] : { pri: '#754025', sec: '#4f2818', acc: '#ffca39', lit: '#fff5d6' };
    const u = Math.max(1, Math.floor(size / 12));
    const ox = x, oy = y;
    const fill = (c, gx, gy, gw, gh) => {
      ctx.fillStyle = c;
      ctx.fillRect(ox + gx * u, oy + gy * u, gw * u, gh * u);
    };
    fill('#2b1712', 1, 0, 10, 8);
    fill('#2b1712', 2, 8, 8, 2);
    fill('#2b1712', 3, 10, 6, 1);
    fill('#2b1712', 5, 11, 2, 1);
    fill(p.pri, 2, 1, 4, 7);
    fill(p.sec, 6, 1, 4, 7);
    fill(p.pri, 3, 8, 3, 2);
    fill(p.sec, 6, 8, 3, 2);
    fill(p.pri, 4, 10, 2, 1);
    fill(p.sec, 6, 10, 2, 1);
    fill(p.acc, 5, 3, 2, 4);
    fill(p.lit, 4, 4, 4, 1);
    fill(p.lit, 2, 1, 1, 5);
  }

  function fitText(ctx, text, maxW) {
    const str = String(text ?? '');
    if (ctx.measureText(str).width <= maxW) return str;
    let out = str;
    while (out.length > 1 && ctx.measureText(out + '…').width > maxW) out = out.slice(0, -1);
    return out + '…';
  }

  function drawCardCanvas(canvas, info, bird) {
    const W = 540, H = 760;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.imageSmoothingEnabled = false;

    const accent = BREED_ACCENTS[info.breedId] || BREED_ACCENTS[0];
    const tint = BREED_TINTS[info.breedId] || BREED_TINTS[0];

    // Outer wood & brass card frame
    ctx.fillStyle = '#331814';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c88332';
    ctx.fillRect(6, 6, W - 12, H - 12);
    ctx.fillStyle = '#ffdd82';
    ctx.fillRect(10, 10, W - 20, 4);
    ctx.fillRect(10, 10, 4, H - 20);
    ctx.fillStyle = '#7e3b1b';
    ctx.fillRect(10, H - 14, W - 20, 4);
    ctx.fillRect(W - 14, 10, 4, H - 20);
    ctx.fillStyle = '#5a2d1b';
    ctx.fillRect(16, 16, W - 32, H - 32);

    // Parchment body
    const bg = ctx.createLinearGradient(0, 22, 0, H - 22);
    bg.addColorStop(0, '#fff7de');
    bg.addColorStop(0.55, tint);
    bg.addColorStop(1, '#f4d9a2');
    ctx.fillStyle = bg;
    ctx.fillRect(22, 22, W - 44, H - 44);

    // Subtle brass corner rivets
    for (const [rx, ry] of [[12, 12], [W - 22, 12], [12, H - 22], [W - 22, H - 22]]) {
      ctx.fillStyle = '#3a1b14';
      ctx.fillRect(rx, ry, 10, 10);
      ctx.fillStyle = '#ffd966';
      ctx.fillRect(rx + 2, ry + 2, 6, 6);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(rx + 2, ry + 2, 2, 2);
    }

    // Header oak bar
    ctx.fillStyle = '#68351e';
    ctx.fillRect(30, 30, W - 60, 72);
    ctx.fillStyle = '#e8a751';
    ctx.fillRect(30, 100, W - 60, 3);
    ctx.fillStyle = '#431f14';
    ctx.fillRect(30, 103, W - 60, 2);

    drawPixelCrest(ctx, 42, 42, 48, info.ownerId);

    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffdf7c';
    ctx.font = 'bold 16px CoopText, system-ui, sans-serif';
    ctx.fillText(info.band + ' · ' + info.sex.toUpperCase() + ' · AGE ' + info.age, 102, 40);

    ctx.fillStyle = '#fff8dc';
    ctx.font = 'bold 30px Coop, CoopText, system-ui, sans-serif';
    ctx.fillText(fitText(ctx, info.name, 330), 102, 60);

    if (info.titles > 0) {
      ctx.fillStyle = '#ffca39';
      ctx.fillRect(W - 96, 44, 54, 40);
      ctx.fillStyle = '#4a2415';
      ctx.fillRect(W - 94, 46, 50, 36);
      ctx.fillStyle = '#ffe072';
      ctx.textAlign = 'center';
      ctx.font = 'bold 18px CoopText, system-ui, sans-serif';
      ctx.fillText(info.titles + 'T', W - 69, 55);
      ctx.textAlign = 'left';
    }

    // Portrait stage
    const sx = 34, sy = 116, sw = W - 68, sh = 278;
    ctx.fillStyle = '#4b2718';
    ctx.fillRect(sx - 4, sy - 4, sw + 8, sh + 8);
    ctx.fillStyle = accent;
    ctx.fillRect(sx - 2, sy - 2, sw + 4, sh + 4);
    const sky = ctx.createLinearGradient(0, sy, 0, sy + sh);
    sky.addColorStop(0, '#8dd4e8');
    sky.addColorStop(0.64, '#dff4d7');
    sky.addColorStop(0.65, '#6cb247');
    sky.addColorStop(1, '#3e8431');
    ctx.fillStyle = sky;
    ctx.fillRect(sx, sy, sw, sh);

    // Pixel grass tufts
    ctx.fillStyle = '#539e38';
    for (let gx = sx + 12; gx < sx + sw - 12; gx += 38) {
      ctx.fillRect(gx, sy + 196 + ((gx * 7) % 50), 10, 4);
      ctx.fillRect(gx + 4, sy + 192 + ((gx * 7) % 50), 4, 4);
    }

    // Render 3D SDF bird sprite directly onto stage
    if (C.sprite && bird) {
      try {
        const sp = C.sprite(bird, {
          resolution: 220, span: 78, pivot: 1.0, yaw: 0.45, elevation: 0.16, shadow: true, scarf: true
        });
        if (sp) {
          ctx.drawImage(sp, Math.round(sx + (sw - 248) / 2), Math.round(sy + 14), 248, 248);
        }
      } catch {
        ctx.fillStyle = '#4f2818';
        ctx.font = 'bold 28px Coop, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(info.name, W / 2, sy + 120);
        ctx.textAlign = 'left';
      }
    }

    // Breed & plume ribbon
    ctx.fillStyle = accent;
    ctx.fillRect(34, 404, W - 68, 34);
    ctx.fillStyle = '#fff9e6';
    ctx.font = 'bold 16px CoopText, system-ui, sans-serif';
    const breedBanner = [info.breed, info.plume, info.color].filter(Boolean).join(' · ');
    ctx.fillText(fitText(ctx, breedBanner, W - 96), 46, 413);

    // Tag pills
    let tx = 34;
    const ty = 446;
    if (info.tags.length) {
      ctx.font = 'bold 12px CoopText, system-ui, sans-serif';
      for (const t of info.tags.slice(0, 4)) {
        const tw = Math.ceil(ctx.measureText(t.label.toUpperCase()).width) + 16;
        if (tx + tw > W - 34) break;
        ctx.fillStyle = t.key === 'golden' ? '#ffca39' : t.key === 'crown' ? '#7a3b1b' : '#356642';
        ctx.fillRect(tx, ty, tw, 22);
        ctx.fillStyle = t.key === 'golden' ? '#3a1c12' : '#fff7dc';
        ctx.fillText(t.label.toUpperCase(), tx + 8, ty + 5);
        tx += tw + 6;
      }
    }

    // Stat bars (Dash / Forage / Flair)
    const statY = info.tags.length ? 478 : 454;
    ctx.fillStyle = '#fff7e2';
    ctx.fillRect(34, statY, W - 68, 92);
    ctx.strokeStyle = '#c9944e';
    ctx.lineWidth = 2;
    ctx.strokeRect(35, statY + 1, W - 70, 90);
    const barColors = ['#2689b8', '#c68218', '#8351b8'];
    info.stats.forEach((st, i) => {
      const ry = statY + 12 + i * 26;
      ctx.fillStyle = '#4e2a17';
      ctx.font = 'bold 15px CoopText, system-ui, sans-serif';
      ctx.fillText(st.name.toUpperCase(), 48, ry);
      ctx.fillStyle = '#e7d2a7';
      ctx.fillRect(140, ry + 2, 260, 14);
      const frac = Math.min(1, st.total / 12);
      ctx.fillStyle = barColors[i];
      ctx.fillRect(140, ry + 2, Math.round(260 * frac), 14);
      ctx.fillStyle = '#3b2013';
      ctx.textAlign = 'right';
      ctx.fillText(`${st.total} (${st.base}+${st.drill})`, W - 46, ry);
      ctx.textAlign = 'left';
    });

    // Record / Quirk / Build / Rosettes grid
    const boxY = statY + 102;
    const colW = (W - 78) / 2;
    const drawBox = (bx, by, bw, bh, titleText, line1, line2) => {
      ctx.fillStyle = '#fff6dc';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#c9944e';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
      ctx.fillStyle = '#8b471f';
      ctx.font = 'bold 12px CoopText, system-ui, sans-serif';
      ctx.fillText(titleText.toUpperCase(), bx + 10, by + 8);
      ctx.fillStyle = '#3c1e12';
      ctx.font = 'bold 16px CoopText, system-ui, sans-serif';
      ctx.fillText(fitText(ctx, line1, bw - 20), bx + 10, by + 25);
      if (line2) {
        ctx.fillStyle = '#6c4223';
        ctx.font = 'bold 12px CoopText, system-ui, sans-serif';
        ctx.fillText(fitText(ctx, line2, bw - 20), bx + 10, by + 46);
      }
    };

    drawBox(34, boxY, colW, 66, 'Quirk & Build', info.quirk + ' · ' + info.build, info.quirkNote);
    drawBox(44 + colW, boxY, colW, 66, 'Record & Rosettes',
      `${info.wins}W – ${info.losses}L · Best ${info.bestStreak}W`,
      `${info.rosettes.length} rosette${info.rosettes.length === 1 ? '' : 's'} · ${info.golds} gold medal${info.golds === 1 ? '' : 's'}`);

    // Parents line
    const parY = boxY + 76;
    const parText = info.parents.length ? info.parents.join('  ×  ') : (bird?.loan ? 'County co-op stock' : 'Founding / Hatchery stock');
    ctx.fillStyle = '#f5dfb2';
    ctx.fillRect(34, parY, W - 68, 36);
    ctx.strokeStyle = '#c9944e';
    ctx.strokeRect(35, parY + 1, W - 70, 34);
    ctx.fillStyle = '#733818';
    ctx.font = 'bold 12px CoopText, system-ui, sans-serif';
    ctx.fillText('PARENTS', 44, parY + 12);
    ctx.fillStyle = '#3c1e12';
    ctx.font = 'bold 14px CoopText, system-ui, sans-serif';
    ctx.fillText(fitText(ctx, parText, W - 150), 116, parY + 11);

    // Footer bar
    ctx.fillStyle = '#4e2617';
    ctx.fillRect(30, H - 56, W - 60, 26);
    ctx.fillStyle = '#ffe59c';
    ctx.font = 'bold 13px CoopText, system-ui, sans-serif';
    ctx.fillText(fitText(ctx, info.farm, 250), 42, H - 49);
    ctx.textAlign = 'right';
    ctx.fillText('CHICKEN LEAGUE · S' + info.season, W - 42, H - 49);
    ctx.textAlign = 'left';
    return true;
  }

  function downloadCanvas(canvas, filename) {
    const trigger = url => {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
    if (canvas.toBlob) {
      canvas.toBlob(blob => {
        if (!blob) {
          trigger(canvas.toDataURL('image/png'));
          return;
        }
        const url = URL.createObjectURL(blob);
        trigger(url);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      }, 'image/png');
    } else {
      trigger(canvas.toDataURL('image/png'));
    }
  }

  function exportCard(birdId, sOpt) {
    const s = getState(sOpt);
    const id = Number(birdId);
    const info = cardData(id, s);
    if (!info) return { ok: false, reason: 'missing-bird', width: 540, height: 760, filename: `chicken-card-${padBand(id)}.png` };

    if (typeof document === 'undefined' || !document.createElement || !ui().dialog) {
      return { ok: false, reason: 'no-dom', width: 540, height: 760, filename: info.filename, cardData: info };
    }

    const canvas = document.createElement('canvas');
    drawCardCanvas(canvas, info, s.birds[id]);

    ui().dialog('Champion Card · ' + info.name, `<section class="ctlCardDialog">
      <div class="ctlCardPreviewWrap"></div>
      <div class="row foot ctlCardActions">
        <button type="button" class="gold ctlDownloadCard">${icon('award', 17)} Download PNG</button>
        ${btn('close', 'Close', 'outline')}
      </div>
      <small class="ctlStoryMuted">${esc(info.filename)} · 540 × 760 pixel card</small>
    </section>`);

    const wrap = document.querySelector('#popup .ctlCardPreviewWrap');
    const dl = document.querySelector('#popup .ctlDownloadCard');
    if (wrap) {
      canvas.className = 'ctlCardCanvas';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `Trading card for ${info.name}, ${info.band}`);
      wrap.appendChild(canvas);
    }
    if (dl) {
      dl.onclick = () => downloadCanvas(canvas, info.filename);
    }
    return { ok: true, width: 540, height: 760, filename: info.filename, cardData: info };
  }

  C.story = {
    pedigree,
    marquee,
    frontPage,
    almanac,
    exportCard,
    cardData
  };
})();
