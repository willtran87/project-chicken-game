// Chicken League • ceremony reveals, rival archetypes & simulated dynasty headlines.
// Read-only over saved state; never consumes league RNG keys or mutates U.s.
(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const STYLE_NAMES = ['Tactician', 'Streak chaser', 'Breeder', 'Dealer', 'Collector', 'Thrifty'];
  const SKILL_NAMES = ['Dash', 'Forage', 'Flair'];
  const TIER_NAMES = ['Crown', 'County', 'Market', 'Backyard'];
  // --- Safe browser + Node helpers ---

  const ui = () => C.ui || {};
  const getState = sOpt => sOpt || ui().s || null;

  function esc(x) {
    if (ui().esc) return ui().esc(x);
    return String(x ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function isCalm() {
    if (ui().prefs?.calm) return true;
    if (typeof document !== 'undefined' && document.body?.classList?.contains?.('calm')) return true;
    try {
      if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    } catch { /* ignore */ }
    return false;
  }

  function isInstant() {
    return isCalm() || Boolean(ui().prefs?.instant);
  }

  function safeStinger(kind) {
    try { C.soundscape?.stinger?.(kind); } catch { /* audio optional */ }
  }

  function safeDuck(ms) {
    try { C.score?.duck?.(ms); } catch { /* score duck optional */ }
  }

  function band(b) {
    return ui().band ? ui().band(b) : ('B' + String(b?.id ?? 0).padStart(3, '0'));
  }

  function breedName(b) {
    const id = b?.breed || 0;
    return (C.breeds && C.breeds[id] ? C.breeds[id][0] : 'Classic');
  }

  function plumeName(b) {
    const id = b?.breed || 0;
    return (id && C.plumes?.[id]?.[b?.plume || 0]) || '';
  }

  function totalSkill(b, i) {
    if (C.total) return C.total(b, i);
    return (b?.base?.[i] || 0) + (b?.drill?.[i] || 0);
  }

  function skillName(i) {
    return (C.skills && C.skills[i]) || SKILL_NAMES[i] || 'Dash';
  }

  function tierName(div) {
    if (C.tier) return C.tier(div);
    return TIER_NAMES[Math.floor((div || 0) / 2)] || 'County';
  }

  function divName(div) {
    if (C.division) return C.division(div);
    return tierName(div) + ' ' + ((div || 0) % 2 ? 'B' : 'A');
  }

  function styleName(style) {
    const idx = Number.isInteger(style) && style >= 0 && style < STYLE_NAMES.length ? style : 0;
    return (C.styles && C.styles[idx]) || STYLE_NAMES[idx];
  }

  function farmName(s, id) {
    if (id == null || id < 0) return 'Hatchery';
    return s?.owners?.[id]?.farm || ('Farm #' + id);
  }

  function coin(n) {
    if (ui().coin) return ui().coin(n);
    return `<span class="coinval"><span class="coin" aria-hidden="true">¢</span>${n == null ? '' : Number(n).toLocaleString('en-US')}</span>`;
  }

  function btn(action, body, cl = '', disabled = false, title = '') {
    if (ui().btn) return ui().btn(action, body, cl, disabled, title);
    const tAttr = title ? ` aria-label="${esc(title)}" title="${esc(title)}"` : '';
    return `<button type="button" data-do="${esc(action)}" class="${esc(cl)}"${disabled ? ' disabled' : ''}${tAttr}>${body}</button>`;
  }

  function hasDomDialog() {
    return typeof document !== 'undefined' && typeof document.createElement === 'function' && typeof ui().dialog === 'function';
  }

  function scheduleAnim(durationMs, drawFrame, onDone, present) {
    let cancelled = false;
    let rafId = 0;
    let elapsed = 0;
    let last = 0;
    const nowFn = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    const isHidden = () => typeof document !== 'undefined' && Boolean(document.hidden);

    const stop = () => {
      cancelled = true;
      if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      rafId = 0;
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', onVis);
      }
    };

    const finish = () => {
      if (cancelled) return;
      stop();
      drawFrame(1);
      if (onDone) onDone();
    };

    function onVis() {
      if (cancelled) return;
      if (present && !present()) { stop(); return; }
      if (isHidden()) {
        if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
        rafId = 0;
        last = 0;
      } else if (!rafId) {
        last = nowFn();
        rafId = requestAnimationFrame(tick);
      }
    }

    if (durationMs <= 0 || typeof requestAnimationFrame !== 'function') {
      drawFrame(1);
      if (onDone) onDone();
      return finish;
    }

    function tick(now) {
      rafId = 0;
      if (cancelled || (present && !present())) { stop(); return; }
      if (isHidden()) { last = 0; return; }
      const ts = typeof now === 'number' ? now : nowFn();
      if (last) elapsed += Math.max(0, ts - last);
      last = ts;
      const t = Math.min(1, Math.max(0, elapsed / durationMs));
      drawFrame(t);
      if (t >= 1) {
        stop();
        if (onDone) onDone();
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', onVis);
    }
    drawFrame(0);
    if (!isHidden()) {
      last = nowFn();
      rafId = requestAnimationFrame(tick);
    }
    return finish;
  }

  // --- 1. Hold the egg to the light, and hatch it ---

  function hatchRibbons(b, s, opts = {}) {
    const out = [];
    if (!b) return out;
    if (opts.discovery || (b.breed > 0 && s?.discoveries?.[b.breed]?.bird === b.id)) {
      out.push({ key: 'discovery', label: 'First Discovery' });
    }
    if (opts.legendary || (b.breed || 0) >= 14) {
      out.push({ key: 'legendary', label: 'Legendary Cross' });
    }
    if (opts.marketStar || (Array.isArray(b.parents) && b.parents.some(pid => s?.birds?.[pid]?.transfers?.some(t => t && t.starChick === b.id)))) {
      out.push({ key: 'star', label: 'Market Star' });
    }
    if (opts.heritage || (Array.isArray(b.parents) && b.parents.some(pid => s?.birds?.[pid]?.legacyChick === b.id))) {
      out.push({ key: 'heritage', label: 'Heritage' });
    }
    return out;
  }

  const inDialog = el => el.isConnected !== false && (!el.closest || !!el.closest('dialog[open]'));

  // Press anywhere and keep pressing. Space and Enter hold it too, and a screen
  // reader's single activation holds it to the end.
  function holdable(button, hold) {
    const press = on => { button.classList.toggle('held', on); hold(on); };
    const key = e => e.key === ' ' || e.key === 'Enter';
    button.onpointerdown = e => {
      if (e.button) return;
      try { button.setPointerCapture(e.pointerId); } catch { /* the press still counts */ }
      press(true);
    };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = () => press(false);
    // Safari takes the focus off a button as it is pressed. Only a key needs the focus to stay.
    let keyed = false;
    button.onkeydown = e => { if (key(e)) { e.preventDefault(); if (!e.repeat) { keyed = true; press(true); } } };
    button.onkeyup = e => { if (key(e)) { e.preventDefault(); keyed = false; press(false); } };
    button.onblur = () => { if (keyed) { keyed = false; press(false); } };
    button.onclick = e => { if (e.detail === 0) press(true); };
    button.oncontextmenu = e => e.preventDefault();
  }

  // `opts.next` shows how the season ended. Without it, the chick is met alone.
  function hatch(birdInput, opts = {}) {
    const s = opts.state || getState();
    const bird = typeof birdInput === 'object' && birdInput ? birdInput : s?.birds?.[Number(birdInput)];
    if (!bird) return { ok: false, reason: 'missing-bird' };

    const instant = Boolean(opts.instant ?? isInstant());
    const durationMs = instant ? 0 : (C.hatchArt?.duration ?? 2000);
    const ribbons = hatchRibbons(bird, s, opts);
    const stats = [0, 1, 2].map(i => ({ name: skillName(i), value: totalSkill(bird, i) }));
    const meta = {
      ok: true,
      birdId: bird.id,
      name: bird.name,
      band: band(bird),
      breed: breedName(bird),
      plume: plumeName(bird),
      ribbons,
      stats,
      instant,
      durationMs
    };

    if (!hasDomDialog()) return { ...meta, ok: false, reason: 'no-dom' };

    const best = stats.reduce((a, b) => b.value > a.value ? b : a);
    const hen = bird.sex === 'H';
    const kind = (meta.plume ? meta.plume + ' ' : '') + meta.breed + (hen ? ' hen' : ' rooster');
    const ribbonHtml = ribbons.length
      ? `<p class="cerRibbons">${ribbons.map(r => `<span class="cerRibbon">${esc(r.label)}</span>`).join('')}</p>`
      : '';
    const body = `<section class="finale cerHatch" data-stage="${instant ? 'met' : 'egg'}">
      <canvas class="finScene" role="img" aria-label="An egg on a lamp in a dark barn, with the flock looking on"></canvas>
      ${instant ? '' : '<button type="button" class="finHold"><span>Hold to look inside</span></button>'}
      <div class="finMeet"${instant ? '' : ' hidden'}>
        ${ribbonHtml}
        <h3 style="--long:${Math.max(5, String(bird.name).length)}">${esc(bird.name)}</h3>
        <p class="finBest">${hen ? 'She' : 'He'}’s best at ${esc(best.name)}</p>
        <p class="finTraits"><span>${esc(kind)}</span>${stats.map(st => `<span>${esc(st.name)} <b>${st.value}</b></span>`).join('')}</p>
      </div>
      <div class="finWay">
        ${instant ? '' : '<button type="button" class="finQuiet cerSkip">Skip</button>'}
        <button type="button" class="gold cerDone"${opts.next ? '' : ' data-do="close"'}${instant ? '' : ' hidden'}>${opts.next ? 'See your season' : 'Done'}</button>
      </div>
    </section>`;

    ui().dialog(instant ? bird.name : 'A new egg', body);
    const find = sel => document.querySelector('#popup .cerHatch ' + sel);
    const canvas = find('canvas'), skipBtn = find('.cerSkip'), holdBtn = find('.finHold'), done = find('.cerDone');
    if (!canvas) return meta;
    const section = canvas.closest?.('.cerHatch');
    const special = !!(bird.breed && C.signatureAudio);
    const present = () => inDialog(canvas);
    if (done && opts.next) done.onclick = opts.next;
    let scene, played = false, met = false;

    // Nothing gives the chick away until the shell breaks.
    function meet() {
      if (met) return;
      met = true;
      const meetEl = find('.finMeet'), title = document.querySelector('#popup #dialog-title');
      if (section) section.dataset.stage = 'met';
      if (meetEl) meetEl.hidden = false;
      if (title) title.textContent = bird.name;
      canvas.setAttribute?.('aria-label', `${bird.name}, a ${kind}, standing in the broken shell. The barn is bright and the flock is cheering.`);
      if (!instant) C.a11y?.announce?.(`${bird.name} hatched. ${hen ? 'She' : 'He'}’s best at ${best.name}.`);
    }
    function chime() {
      if (special || played || opts.silent) return;
      played = true;
      safeStinger('hatch-fanfare');
    }
    function finished() {
      scene?.done();
      if (skipBtn) { skipBtn.textContent = 'Hatch again'; skipBtn.onclick = begin; }
      if (done?.hidden) {
        done.hidden = false;
        done.focus?.({ preventScroll: true });
      }
    }
    function begin() {
      played = false;
      if (holdBtn && !holdBtn.hidden) { const held = document.activeElement === holdBtn; holdBtn.hidden = true; if (held) skipBtn?.focus?.({ preventScroll: true }); }
      if (!opts.silent) {
        if (!special || (!ui().prefs?.mute && ui().prefs?.birds !== 0)) safeDuck(durationMs);
        if (special) C.signatureAudio.preview(bird.breed, 'hatch', 0);
        else safeStinger('egg-crack');
      }
      if (section && !met) section.dataset.stage = 'hatching';
      if (skipBtn) skipBtn.textContent = 'Skip';
      const finish = scheduleAnim(durationMs, t => {
        if (!present()) return;
        scene?.at(t * durationMs / 1000);
        if (t * durationMs >= 800) { meet(); chime(); }
      }, finished, present);
      if (skipBtn) skipBtn.onclick = () => {
        if (special) C.signatureAudio.stop('preview');
        finish();
      };
    }

    try {
      scene = C.finale?.hatch(canvas, {
        state: s, bird, still: instant, full: begin,
        spied: () => { if (!opts.silent) safeStinger('pet-chirp'); }
      });
    } catch { /* the words and the sound can stand alone */ }
    if (instant) {
      meet();
      if (!opts.silent) {
        if (!special || (!ui().prefs?.mute && ui().prefs?.birds !== 0)) safeDuck(1200);
        if (special) C.signatureAudio.preview(bird.breed, 'hatch', .8);
        chime();
      }
      done?.focus?.({ preventScroll: true });
      return meta;
    }
    if (!scene || !holdBtn) { begin(); return meta; }
    const label = holdBtn.querySelector('span');
    holdable(holdBtn, on => {
      scene.hold(on);
      label.textContent = on ? 'Keep holding' : 'Hold to look inside';
    });
    holdBtn.focus({ preventScroll: true });
    if (skipBtn) skipBtn.onclick = () => {
      holdBtn.hidden = true;
      scene.at(durationMs / 1000);
      meet();
      if (!opts.silent && special) {
        if (!ui().prefs?.mute && ui().prefs?.birds !== 0) safeDuck(1200);
        C.signatureAudio.preview(bird.breed, 'hatch', .8);
      }
      chime(); finished();
    };
    return meta;
  }

  // --- 2. How the season ended (Golden Egg / title / promotion / the rest) ---

  const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const count = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);

  function podium(sOpt, reportOpt, opts = {}) {
    const s = getState(sOpt);
    const report = reportOpt || s?.seasonReport || null;
    if (!s || !report) return { ok: false, reason: 'no-report' };

    const me = s.owners?.[0] || { farm: 'Your farm', div: report.div ?? 0, roster: [] };
    const moved = Number.isInteger(report.div) && Number.isInteger(report.to) ? report.div - report.to : 0;
    const promoted = moved > 0;
    // The Golden Egg is won once. A later Crown title is a title like any other.
    const isGolden = Boolean(me.golden && (s.goldenMatch?.season ?? s.milestones?.golden?.season) === report.season);
    const kind = isGolden ? 'golden' : report.title ? 'title' : promoted ? 'promotion' : report.ribbon ? 'ribbon' : 'season';
    const stinger = kind === 'golden' ? 'golden-egg' : (kind === 'title' || kind === 'promotion') ? 'promotion-chime' : 'milestone-chime';
    const instant = Boolean(opts.instant ?? isInstant());

    const best = C.pull?.birdOfSeason?.(s, report.season) || null;
    const matchRec = report.match && C.recordFor ? C.recordFor(s, report.match) : null;
    const matchBirdId = matchRec ? (matchRec.a === 0 ? matchRec.x : matchRec.y) : null;
    const heroBird = (isGolden && s.birds?.[me.goldenBird]) || s.birds?.[best?.id] || s.birds?.[matchBirdId] || s.birds?.[report.chick] || s.birds?.[me.roster?.[0]] || null;

    const wins = report.wins ?? 0, losses = Math.max(0, 7 - wins);
    // The crown is for a season worth one: a prize, a climb, or more wins than losses.
    const crown = kind !== 'season' && kind !== 'ribbon' || moved >= 0 && wins > losses;
    // A league's letter stays with its name.
    const league = div => divName(div).replace(/ (\w)$/, '\u00a0$1');
    const titleMap = {
      golden: 'Golden Egg champions',
      title: `${tierName(report.div)} champions`,
      promotion: `Up to ${league(report.to)}`,
      ribbon: 'Fair ribbon winners',
      season: report.rank ? `${ordinal(report.rank)} in ${league(report.div)}` : `Season ${report.season} is over`
    };
    const meta = {
      ok: true,
      kind,
      stinger,
      season: report.season,
      div: report.div,
      to: report.to,
      rank: report.rank,
      wins: report.wins,
      birdId: heroBird?.id ?? null,
      crown,
      instant,
      headline: titleMap[kind]
    };

    if (!opts.silent) {
      safeDuck(1500);
      safeStinger(stinger);
    }
    if (!hasDomDialog()) return { ...meta, ok: false, reason: 'no-dom' };

    const star = heroBird && best?.id === heroBird.id && best.starts > 0
      ? `${heroBird.name} ${best.wins === best.starts && best.starts > 1 ? 'never lost a race' : best.wins ? `won ${best.wins} of ${count(best.starts, 'race')}` : `ran ${count(best.starts, 'race')}`}.`
      : isGolden && heroBird ? `${heroBird.name} won the Golden Egg.` : '';
    const next = !Number.isInteger(report.to) ? ''
      : kind === 'promotion' ? `You finished ${ordinal(report.rank ?? 1)} in ${league(report.div)}.`
      : `Next season, you ${moved ? 'race' : 'stay'} in ${league(report.to)}.`;
    // Starting the next season belongs to the recap this one came from.
    const fresh = s.phase === 'recap' && s.seasonReport === report;
    const body = `<section class="finale cerPodium cerPodium-${esc(kind)}">
      <canvas class="finScene" role="img" aria-label="${esc(heroBird ? `${heroBird.name}’s shadow fills the barn wall${crown ? ', wearing a crown' : ''}.` : 'A lamp lights the barn wall.')}"></canvas>
      <div class="finStory">
        <h3>${esc(meta.headline)}</h3>
        <p class="finRecord">${count(wins, 'win')}, ${count(losses, 'loss', 'losses')}</p>
        ${star ? `<p>${esc(star)}</p>` : ''}${next ? `<p>${esc(next)}</p>` : ''}
        <div class="finGo">
          ${fresh ? btn('season', `Start season ${report.season + 1}`, 'gold primary cerDone') + (isGolden ? btn('credits', 'Winning photograph', 'finQuiet') : '') + btn('close', 'See the full recap', 'finQuiet') : btn('close', 'Done', 'gold primary cerDone')}
        </div>
      </div>
    </section>`;

    ui().dialog(meta.headline, body);
    const canvas = document.querySelector('#popup .cerPodium canvas');
    if (canvas) {
      const flock = (me.roster || []).map(id => s.birds[id]).filter(Boolean);
      try {
        C.finale?.close(canvas, { still: instant, best: heroBird, flock, chick: s.birds[report.chick] || null, crown, golden: isGolden, glad: crown || kind === 'ribbon' });
      } catch { /* the words stand alone */ }
      document.querySelector('#popup .cerPodium .cerDone')?.focus?.({ preventScroll: true });
    }
    return meta;
  }

  // --- 3. How the bidding ended. The last lantern lit takes the bird home. ---

  const few = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  function saleStory(s, lot, myId) {
    const b = s?.birds?.[lot.bird], name = b?.name || band({ id: lot.bird }), bids = lot.bids || [];
    const mine = bids.find(v => v.owner === myId), next = bids[1];
    if (!(lot.winner >= 0)) {
      return { name, title: `Nobody bid on ${name}`, line: `You asked for ${lot.reserve}, so ${b?.sex === 'H' ? 'she' : 'he'}’s coming home with you`,
        scene: `${name} is back with your flock beside a lit lantern.` };
    }
    const buyer = farmName(s, lot.winner), price = lot.price || 0, tied = bids[0]?.max === next?.max;
    if (lot.winner === myId) {
      const close = bids.filter(v => v.owner !== myId && v.max === next?.max), who = close.length > 1 ? `${few[close.length] || close.length} farms` : farmName(s, next?.owner);
      return { name, title: `${name} is yours`, price, scene: `${name} wears your scarf beside the last lit lantern. Your flock is cheering.`,
        line: !next ? 'Nobody else bid' : tied ? `${who} matched you, and the draw went your way` : `${who} stopped at ${next.max}` };
    }
    if (lot.seller === myId) {
      const fee = lot.fee || 0;
      return { name, title: `${buyer} bought ${name}`, price: price - fee, scene: `${name} stands with ${buyer} beside the last lit lantern.`,
        line: fee ? `The price was ${price} and the auction took ${fee}` : '' };
    }
    return { name, title: `${buyer} took ${name}`, price, scene: `Your lantern is out. ${name} stands with ${buyer} beside the last lit one.`,
      line: mine && mine.max >= bids[0].max ? 'You both bid that much, and the draw went their way' : mine ? `You stopped at ${mine.max}` : '' };
  }

  // Farm names stand over the lights that are left. Any that would touch move up a row.
  function nameLights(box, spots, you, state) {
    if (!box?.replaceChildren) return;
    const wide = box.clientWidth, set = [];
    // Left of the bird on the bale or right of it, never across its face.
    const label = (text, x, y, cls = '', from = 0, to = wide) => {
      const el = document.createElement('span');
      el.textContent = text;
      if (cls) el.className = cls;
      box.append(el);
      const w = el.offsetWidth, h = el.offsetHeight, left = Math.max(6, Math.min(wide - w - 6, Math.max(from, Math.min(to - w, x - w / 2))));
      let top = y - h;
      for (let i = 0; i < 8; i++) {
        const hit = set.find(r => left < r.left + r.w + 8 && r.left < left + w + 8 && top < r.top + r.h && r.top < top + h);
        if (!hit) break;
        top = hit.top - h;
      }
      el.style.left = Math.round(left) + 'px';
      el.style.top = Math.round(top) + 'px';
      set.push({ left, top, w, h });
    };
    box.replaceChildren();
    if (you) {
      const out = state.out.has(state.myId ?? 0);
      label(out ? 'You’re out' : 'You', you.x, you.y, out ? 'out' : 'you');
    }
    const lit = spots.filter(r => !state.out.has(r.owner));
    // A full ring has no room for names. They come up as it empties.
    if (lit.length <= 4) lit.sort((a, b) => b.y - a.y).forEach(r => label(farmName(state.s, r.owner), r.x, r.y, '', r.from, r.to));
  }

  function hammer(sales, myId = 0, opts = {}) {
    const involved = (Array.isArray(sales) ? sales : []).filter(l =>
      l && (l.seller === myId || (Array.isArray(l.bids) && l.bids.some(b => b && b.owner === myId)))
    );
    if (!involved.length || (opts.instant ?? ui().prefs?.instant)) return false;
    // Your own bird goes first, then the one you came for.
    involved.sort((a, b) => Number(b.seller === myId) - Number(a.seller === myId));

    const s = opts.state || getState(), still = isCalm();
    const tales = involved.map(l => saleStory(s, l, myId));
    const lots = involved.map((l, i) => ({ birdId: l.bird, name: tales[i].name, winner: l.winner, price: l.price || 0, sold: l.winner >= 0 }));
    if (!hasDomDialog()) return { ok: false, reason: 'no-dom', count: involved.length, lots };

    const show = i => {
      const lot = involved[i], tale = tales[i], next = tales[i + 1], sold = lot.winner >= 0;
      ui().dialog(still ? tale.title : `Bidding on ${tale.name}`, `<section class="finale sale cerHammer" data-stage="${still ? 'over' : 'bidding'}">
        <canvas class="finScene" role="img" aria-label="${esc(still ? tale.scene : `${tale.name} stands on a hay bale in a dark tent, inside a ring of lanterns.`)}"></canvas>
        ${still ? '' : `<p class="saleWait" aria-hidden="true">Bidding on ${esc(tale.name)}</p><div class="saleNames" aria-hidden="true"></div><p class="saleBid" aria-hidden="true">${coin(lot.reserve)}</p>`}
        <div class="saleStory"${still ? '' : ' hidden'} style="--long:${Math.max(12, tale.title.length)}">
          <h3>${esc(tale.title).replace(/\S*-\S*/g, '<span class="nb">$&</span>')}</h3>
          ${tale.price == null ? '' : `<p class="salePrice">${coin(tale.price)}</p>`}
          ${tale.line ? `<p class="saleLine">${esc(tale.line)}</p>` : ''}
          ${next ? `<button type="button" class="gold cerDone">Next up: ${esc(next.name)}</button>` : btn('close', 'See all sales', 'gold cerDone')}
        </div>
        ${still ? '' : `<div class="finWay">${btn('close', 'Skip', 'finQuiet cerSkip')}</div>`}
      </section>`);
      const find = sel => document.querySelector('#popup .cerHammer ' + sel);
      const canvas = find('canvas'), box = find('.saleNames'), bid = find('.saleBid'), wait = find('.saleWait'), done = find('.cerDone'), lights = { s, myId, out: new Set() };
      let spots = [], you = null, called = false;
      if (done && next) done.onclick = () => show(i + 1);
      const sound = (kind, duck) => { if (!opts.silent) { if (duck) safeDuck(duck); safeStinger(kind); } };
      // Nothing gives the result away until the last light swells.
      const over = () => {
        if (called) return;
        called = true;
        const section = canvas?.closest?.('.cerHammer'), story = find('.saleStory'), way = find('.finWay'), title = document.querySelector('#popup #dialog-title');
        if (section) section.dataset.stage = 'over';
        for (const el of [box, bid, way, wait]) if (el) el.hidden = true;
        if (story) story.hidden = false;
        if (title) title.textContent = tale.title;
        canvas?.setAttribute?.('aria-label', tale.scene);
        if (sold) sound('gavel-sold', 1200);
        if (!still) C.a11y?.announce?.(`${tale.title}. ${tale.price == null ? '' : tale.price + ' coins. '}${tale.line}${tale.line ? '.' : ''}`);
        done?.focus?.({ preventScroll: true });
      };
      let scene = null;
      try {
        scene = canvas && C.sale?.open(canvas, {
          state: s, lot, myId, still, end: over,
          price: (n, step) => { if (bid) bid.innerHTML = coin(n); if (step) sound('bid-tick'); },
          out: (owners, seen) => { lights.out = new Set(owners); nameLights(box, spots, you, lights); if (seen) sound('lamp-out'); },
          place: (at, mine) => { spots = at; you = mine; nameLights(box, spots, you, lights); }
        });
      } catch { /* the words and the sound can stand alone */ }
      if (still || !scene) over();
      else find('.cerSkip')?.focus?.({ preventScroll: true });
    };
    show(0);
    return { ok: true, count: involved.length, lots };
  }

  // --- 4. Rival Archetype Pixel Badges & Contextual Banter ---

  function archetypeBadge(style) {
    const idx = Number.isInteger(style) && style >= 0 && style < 6 ? style : 0;
    const label = styleName(idx);
    const arts = [
      // 0 Tactician: brass whistle / crosshair
      '<rect x="2" y="6" width="8" height="6" fill="#d9a13b"/><rect x="10" y="7" width="4" height="3" fill="#ffda6b"/><rect x="4" y="4" width="4" height="2" fill="#8b4d20"/><rect x="4" y="8" width="2" height="2" fill="#3a1c12"/>',
      // 1 Streak chaser: flame
      '<path d="M7 1h2v3h2v3h2v5h-2v2H5v-2H3V8h2V5h2V1z" fill="#e64a22"/><path d="M7 5h2v3h2v4H9v1H7v-1H5V9h2V5z" fill="#ffcb3b"/>',
      // 2 Breeder: speckled egg
      '<path d="M6 2h4v2h2v3h1v4h-1v2h-2v1H6v-1H4v-2H3V7h1V4h2V2z" fill="#f7eed4"/><rect x="5" y="6" width="2" height="2" fill="#2e8b7d"/><rect x="9" y="8" width="2" height="2" fill="#2e8b7d"/><rect x="7" y="11" width="2" height="1" fill="#c98e46"/>',
      // 3 Dealer: gavel
      '<rect x="3" y="3" width="6" height="4" fill="#c47e2d"/><rect x="4" y="4" width="4" height="1" fill="#ffe184"/><rect x="6" y="7" width="2" height="6" fill="#6b341b"/><rect x="9" y="11" width="5" height="2" fill="#8c4b22"/>',
      // 4 Collector: lavender prism gem
      '<path d="M8 1l5 5-5 9-5-9 5-5z" fill="#9a64c7"/><path d="M8 2l3 4-3 6-3-6 3-4z" fill="#e0c2ff"/><rect x="7" y="4" width="2" height="2" fill="#ffffff"/>',
      // 5 Thrifty: emerald coin purse
      '<rect x="5" y="3" width="6" height="2" fill="#c7902a"/><rect x="3" y="5" width="10" height="8" fill="#2b7a4b"/><rect x="4" y="6" width="8" height="6" fill="#4aa86d"/><rect x="7" y="7" width="2" height="4" fill="#ffda59"/>'
    ];
    return `<svg class="cerArchetype cerStyle${idx}" viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>${arts[idx]}</svg>`;
  }

  function banter(owner, context = {}) {
    if (!owner) return '';
    const idx = Number.isInteger(owner.style) && owner.style >= 0 && owner.style < 6 ? owner.style : 0;
    const style = styleName(idx);
    const fav = skillName(owner.favorite);
    const meId = context.meId ?? 0;
    const mem = Array.isArray(owner.memories)
      ? (owner.memories.find(x => x && x.other === meId && x.message) || owner.memories.find(x => x && x.message))
      : null;

    let quote = '';
    let source = style;
    if (context.formerBird) {
      const fb = String(context.formerBird);
      const templates = [
        `I studied every habit of ${fb}. Let us see who reads the track better today.`,
        `Remember ${fb}? We are running hard from gate one.`,
        `Good to see ${fb} again — our breeding barn keeps notes.`,
        `${fb} taught us what fair market value looks like.`,
        `You will not forget the colors ${fb} wore last time.`,
        `We kept feed lean and saved our best answer for ${fb}.`
      ];
      quote = templates[idx];
      source = `${style} · Reunion`;
    } else if (mem) {
      const msg = String(mem.message).replace(/^Runback/, 'Rematch');
      const tag = mem.season && mem.day ? `Season ${mem.season}, day ${mem.day}` : '';
      quote = `${msg}${tag ? ' (' + tag + ')' : ''} — we have not forgotten.`;
      source = `${style} · Memory`;
    } else {
      const templates = [
        `I keep my sharpest ${fav} runner waiting for the right course.`,
        `Momentum wins flags. Watch our ${fav} speed today.`,
        `We build lines for ${fav} depth season after season.`,
        `Everything has a price, and today ${fav} trades high.`,
        `Good plumage turns heads; ${fav} wins the ribbon.`,
        `No wasted grain here — just honest ${fav} racing.`
      ];
      quote = templates[idx];
    }

    return `<div class="cerBanter cerStyle${idx}">
      <div class="cerBanterBadge">${archetypeBadge(idx)}</div>
      <div class="cerBanterBody">
        <div class="cerBanterHead"><strong>${esc(owner.name || 'Rival')}</strong><span>${esc(owner.farm || '')}</span></div>
        <p>“${esc(quote)}”</p>
        <small>${esc(source)}</small>
      </div>
    </div>`;
  }

  // --- 5. Simulated Dynasty Headlines ---

  function dynastyHeadlines(sOpt) {
    const s = getState(sOpt);
    if (!s || !Array.isArray(s.owners)) return [];
    const stories = [];
    const seen = new Set();
    const push = (prio, entry) => {
      if (seen.has(entry.id)) return;
      seen.add(entry.id);
      stories.push({ prio, entry: { season: s.season, day: s.day, bird: null, ...entry } });
    };

    // 1. Legendary cross hatched by simulated farm (breed >= 14)
    for (const b of Object.values(s.birds || {})) {
      if (!b || b.loan || b.status !== 'active' || !(b.owner > 0) || b.breeder !== b.owner || (b.breed || 0) < 14) continue;
      const o = s.owners[b.owner];
      if (!o) continue;
      push(1, {
        id: `dyn-leg-${s.season}-${b.id}`,
        kind: 'legendary-hatch',
        owner: o.id,
        bird: b.id,
        title: `${o.farm} unveils ${/^[AEIOU]/.test(breedName(b)) ? 'an' : 'a'} ${breedName(b)}`,
        text: `${b.name} (${band(b)}) brings a rare ${breedName(b)} bloodline to ${divName(o.div)}.`
      });
    }

    // 2. Rival promoted to Crown (from prior season County/lower final win) or leading Crown
    for (const o of s.owners) {
      if (!o || !o.id) continue;
      if (o.div < 2) {
        const promoMatch = (s.matches || []).find(m =>
          m && m.season === s.season - 1 && m.rank === 1 && m.winner === o.id && m.div >= 2
        );
        if (promoMatch) {
          push(2, {
            id: `dyn-promo-${s.season}-${o.id}`,
            kind: 'crown-promo',
            owner: o.id,
            bird: promoMatch.winner === promoMatch.a ? promoMatch.x : promoMatch.y,
            title: `${o.farm} climbs into Crown`,
            text: `After taking the ${tierName(promoMatch.div)} trophy in season ${promoMatch.season}, ${o.farm} now races in ${divName(o.div)}.`
          });
        }
      }
      // 4. Multi-title milestone, while the last final is still news
      if ((o.titles || 0) >= 2 && (s.matches || []).some(m => m && m.rank === 1 && m.winner === o.id && m.season >= s.season - 1)) {
        push(4, {
          id: `dyn-title-${s.season}-${o.id}-${o.titles}`,
          kind: 'title-milestone',
          owner: o.id,
          title: `${o.farm} reaches ${o.titles} titles`,
          text: `${o.name}'s barn now boasts ${o.titles} league trophies and ${o.prestige || 0} prestige in Chicken League.`
        });
      }
    }

    // 3. Simulated bird on a 4+ win streak
    for (const b of Object.values(s.birds || {})) {
      if (!b || b.status !== 'active' || !(b.owner > 0) || (b.run || 0) < 4) continue;
      const o = s.owners[b.owner];
      if (!o) continue;
      push(3, {
        id: `dyn-streak-${s.season}-${b.id}-${b.run}`,
        kind: 'hot-streak',
        owner: o.id,
        bird: b.id,
        title: `${b.name} hits ${b.run} straight wins`,
        text: `${o.farm}'s runner (${band(b)}) is chasing a gold medal in ${divName(o.div)}.`
      });
    }

    return stories
      .sort((a, b) => a.prio - b.prio || a.entry.owner - b.entry.owner || a.entry.id.localeCompare(b.entry.id))
      .slice(0, 8)
      .map(x => x.entry);
  }

  C.ceremony = {
    hatch,
    podium,
    hammer,
    archetypeBadge,
    banter,
    dynastyHeadlines
  };
})();
