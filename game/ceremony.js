// Chicken League • ceremony reveals, rival archetypes & simulated dynasty headlines.
// Read-only over saved state; never consumes league RNG keys or mutates U.s.
(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const STYLE_NAMES = ['Tactician', 'Streak chaser', 'Breeder', 'Dealer', 'Collector', 'Thrifty'];
  const SKILL_NAMES = ['Dash', 'Forage', 'Flair'];
  const TIER_NAMES = ['Crown', 'County', 'Market', 'Backyard'];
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

  function scheduleAnim(durationMs, drawFrame, onDone) {
    let cancelled = false;
    let rafId = 0;
    const nowFn = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    const start = nowFn();

    const finish = () => {
      if (cancelled) return;
      cancelled = true;
      if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      drawFrame(1);
      if (onDone) onDone();
    };

    if (durationMs <= 0 || typeof requestAnimationFrame !== 'function') {
      drawFrame(1);
      if (onDone) onDone();
      return finish;
    }

    const tick = now => {
      if (cancelled) return;
      const t = Math.min(1, Math.max(0, (now - start) / durationMs));
      drawFrame(t);
      if (t >= 1) {
        cancelled = true;
        if (onDone) onDone();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    drawFrame(0);
    rafId = requestAnimationFrame(tick);
    return finish;
  }

  // --- Shared pixel drawing helpers ---

  function drawSparkle(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x - r), Math.round(y), Math.round(r * 2 + 1), 2);
    ctx.fillRect(Math.round(x), Math.round(y - r), 2, Math.round(r * 2 + 1));
  }

  function drawBirdSprite(ctx, bird, cx, bottomY, size) {
    if (!C.sprite || !bird) {
      ctx.fillStyle = '#4e2715';
      ctx.font = 'bold 20px Coop, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(bird?.name || '?', cx, bottomY - size * 0.45);
      ctx.textAlign = 'left';
      return;
    }
    try {
      const sp = C.sprite(bird, {
        resolution: 180, span: 78, pivot: 1.0, yaw: 0.44, elevation: 0.16, shadow: true, scarf: true
      });
      if (sp) ctx.drawImage(sp, Math.round(cx - size / 2), Math.round(bottomY - size), size, size);
    } catch { /* fallback omitted */ }
  }

  // --- 1. Interactive Egg-Hatch Reveal ---

  function hatchRibbons(b, s) {
    const out = [];
    if (!b) return out;
    if (b.breed > 0 && s?.discoveries?.[b.breed]?.bird === b.id) {
      out.push({ key: 'discovery', label: 'First Discovery' });
    }
    if ((b.breed || 0) >= 14) {
      out.push({ key: 'legendary', label: 'Legendary Cross' });
    }
    if (Array.isArray(b.parents) && b.parents.some(pid => s?.birds?.[pid]?.transfers?.some(t => t && t.starChick === b.id))) {
      out.push({ key: 'star', label: 'Market Star' });
    }
    if (Array.isArray(b.parents) && b.parents.some(pid => s?.birds?.[pid]?.legacyChick === b.id)) {
      out.push({ key: 'heritage', label: 'Heritage' });
    }
    return out;
  }

  function drawHatchFrame(canvas, bird, t, accent, tint) {
    const W = 360, H = 220;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    // Warm barn backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#3e231c');
    bg.addColorStop(0.62, '#693c23');
    bg.addColorStop(0.63, tint);
    bg.addColorStop(1, '#c89144');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Shimmer rays during reveal
    if (t >= 0.55) {
      const alpha = Math.min(0.45, (t - 0.55) * 1.1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fff5b8';
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + t * 0.6;
        ctx.beginPath();
        ctx.moveTo(W / 2, 118);
        ctx.lineTo(W / 2 + Math.cos(angle - 0.14) * 160, 118 + Math.sin(angle - 0.14) * 160);
        ctx.lineTo(W / 2 + Math.cos(angle + 0.14) * 160, 118 + Math.sin(angle + 0.14) * 160);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Straw nest
    ctx.fillStyle = '#8b5220';
    ctx.fillRect(102, 166, 156, 28);
    ctx.fillStyle = '#d39b3e';
    ctx.fillRect(110, 160, 140, 16);
    ctx.fillStyle = '#f3cd6d';
    for (let x = 116; x < 244; x += 18) ctx.fillRect(x, 158 + (x % 6), 12, 4);

    if (t < 0.6) {
      // Wobbling egg + crack phase
      const wobble = t < 0.38 ? Math.sin(t * Math.PI * 10) * 6 : Math.sin(t * Math.PI * 18) * 9;
      const ex = W / 2 + wobble, ey = 128;
      ctx.fillStyle = '#3c1d12';
      ctx.fillRect(Math.round(ex - 36), Math.round(ey - 44), 72, 86);
      ctx.fillStyle = '#fff6dc';
      ctx.fillRect(Math.round(ex - 32), Math.round(ey - 40), 64, 78);
      ctx.fillStyle = accent;
      ctx.fillRect(Math.round(ex - 18), Math.round(ey - 22), 12, 12);
      ctx.fillRect(Math.round(ex + 10), Math.round(ey - 6), 14, 14);
      ctx.fillRect(Math.round(ex - 10), Math.round(ey + 16), 10, 10);
      if (t >= 0.36) {
        // Zigzag crack line
        ctx.fillStyle = '#3c1d12';
        ctx.fillRect(Math.round(ex - 32), Math.round(ey - 4), 16, 4);
        ctx.fillRect(Math.round(ex - 16), Math.round(ey - 10), 14, 4);
        ctx.fillRect(Math.round(ex - 2), Math.round(ey - 2), 16, 4);
        ctx.fillRect(Math.round(ex + 14), Math.round(ey - 10), 18, 4);
        ctx.fillStyle = '#fff6a0';
        ctx.fillRect(Math.round(ex - 12), Math.round(ey - 5), 24, 3);
      }
    } else {
      // Shell burst + rising chick sprite
      const pop = Math.min(1, (t - 0.6) / 0.25);
      const lift = Math.round((1 - pop) * 18);
      const burst = (t - 0.6) * 110;
      ctx.fillStyle = '#fff6dc';
      ctx.fillRect(Math.round(138 - burst), Math.round(138 - burst * 0.4), 22, 16);
      ctx.fillRect(Math.round(202 + burst), Math.round(134 - burst * 0.35), 22, 16);
      ctx.fillRect(Math.round(156 - burst * 0.5), Math.round(112 - burst * 0.8), 16, 12);
      ctx.fillRect(Math.round(190 + burst * 0.5), Math.round(110 - burst * 0.75), 16, 12);

      drawBirdSprite(ctx, bird, W / 2, 182 - lift, Math.round(118 + pop * 28));

      // Pixel sparkles
      drawSparkle(ctx, 114, 62 + lift * 0.3, 5, '#fff4a6');
      drawSparkle(ctx, 248, 56 + lift * 0.4, 6, '#ffd659');
      drawSparkle(ctx, 180, 32, 4, '#ffffff');
    }
  }

  function hatch(birdInput, opts = {}) {
    const s = opts.state || getState();
    const bird = typeof birdInput === 'object' && birdInput ? birdInput : s?.birds?.[Number(birdInput)];
    if (!bird) return { ok: false, reason: 'missing-bird' };

    const instant = Boolean(opts.instant ?? isInstant());
    const durationMs = instant ? 0 : 2000;
    const ribbons = hatchRibbons(bird, s);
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

    let fanfarePlayed = false;
    const playFanfare = () => {
      if (fanfarePlayed || opts.silent) return;
      fanfarePlayed = true;
      safeStinger('hatch-fanfare');
    };

    if (!opts.silent) {
      safeDuck(1200);
      if (instant) playFanfare();
      else safeStinger('egg-crack');
    }

    if (!hasDomDialog()) {
      return { ...meta, ok: false, reason: 'no-dom' };
    }

    const accent = BREED_ACCENTS[bird.breed || 0] || BREED_ACCENTS[0];
    const tint = BREED_TINTS[bird.breed || 0] || BREED_TINTS[0];
    const ribbonHtml = ribbons.length
      ? `<div class="cerRibbons">${ribbons.map(r => `<span class="cerRibbon cerRibbon-${esc(r.key)}">${esc(r.label)}</span>`).join('')}</div>`
      : '';
    const statsHtml = `<div class="cerStats">${stats.map(st => `<div><b>${st.value}</b><small>${esc(st.name)}</small></div>`).join('')}</div>`;
    const body = `<section class="cerHatch" aria-label="Egg hatch reveal for ${esc(bird.name)}">
      <div class="cerStage"><canvas width="360" height="220" role="img" aria-label="${esc(bird.name)} hatching"></canvas></div>
      <div class="cerInfo">
        <span class="cerBand">${esc(meta.band)} · ${esc(bird.sex === 'H' ? 'Hen' : 'Rooster')}</span>
        <h3>${esc(bird.name)}</h3>
        <small>${esc(meta.breed)}${meta.plume ? ' · ' + esc(meta.plume) : ''}</small>
        ${ribbonHtml}
        ${statsHtml}
      </div>
      <div class="row foot cerActions">
        ${instant ? '' : '<button type="button" class="outline cerSkip">Skip reveal</button>'}
        ${btn('close', 'Welcome to Chicken League', 'gold cerDone')}
      </div>
    </section>`;

    ui().dialog('Egg Hatch · ' + bird.name, body);
    const canvas = document.querySelector('#popup .cerHatch canvas');
    const skipBtn = document.querySelector('#popup .cerSkip');
    let timer = 0;

    if (canvas) {
      const render = t => drawHatchFrame(canvas, bird, t, accent, tint);
      if (instant) {
        render(1);
      } else {
        if (!opts.silent && typeof setTimeout === 'function') {
          timer = setTimeout(playFanfare, 780);
        }
        const finish = scheduleAnim(durationMs, render, () => {
          if (timer) { clearTimeout(timer); timer = 0; }
          playFanfare();
          if (skipBtn) skipBtn.style.display = 'none';
        });
        const doSkip = () => {
          if (timer) { clearTimeout(timer); timer = 0; }
          finish();
        };
        if (skipBtn) skipBtn.onclick = doSkip;
        canvas.onclick = doSkip;
      }
    }
    return meta;
  }

  // --- 2. Podium Celebration (Crown / Golden Egg / Promotion) ---

  function drawPodiumFrame(canvas, heroBird, kind, t) {
    const W = 400, H = 240;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    // Fair-night sky
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#18102b');
    sky.addColorStop(0.58, '#3a2242');
    sky.addColorStop(1, '#26181f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Lantern string
    ctx.fillStyle = '#533528';
    ctx.fillRect(0, 26, W, 3);
    for (let lx = 34; lx < W; lx += 56) {
      const sway = Math.round(Math.sin(t * Math.PI * 2 + lx) * 1.5);
      ctx.fillStyle = '#ffd55e';
      ctx.fillRect(lx + sway - 5, 29, 10, 12);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(lx + sway - 2, 32, 4, 5);
    }

    // Confetti particles
    const colors = ['#ffca39', '#ff6e54', '#56d4ab', '#f4d9ff', '#fff5b8'];
    for (let i = 0; i < 24; i++) {
      const px = (i * 47 + 19) % W;
      const py = (t === 1 ? ((i * 31 + 52) % 165) : ((i * 31 + t * 190) % 180));
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(Math.round(px), Math.round(py), 5, 4);
    }

    // 3-step timber podium
    const step = (x, y, w, h, label) => {
      ctx.fillStyle = '#3c1e14';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#8b4e26';
      ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
      ctx.fillStyle = '#f2c257';
      ctx.fillRect(x + 3, y + 3, w - 6, 5);
      ctx.fillStyle = '#ffe59c';
      ctx.font = 'bold 14px CoopText, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, y + 20);
      ctx.textAlign = 'left';
    };
    step(72, 182, 74, 58, '2');
    step(254, 190, 74, 50, '3');
    step(146, 152, 108, 88, '1');

    // Golden Egg / Trophy emblem on right corner of top step
    ctx.fillStyle = kind === 'golden' ? '#ffca39' : '#e8b648';
    ctx.fillRect(228, 128, 18, 22);
    ctx.fillStyle = '#fff8c4';
    ctx.fillRect(232, 132, 6, 8);

    // Hero bird on center podium
    drawBirdSprite(ctx, heroBird, W / 2, 156, 120);
  }

  function podium(sOpt, reportOpt, opts = {}) {
    const s = getState(sOpt);
    const report = reportOpt || s?.seasonReport || null;
    if (!s || !report) return { ok: false, reason: 'no-report' };

    const me = s.owners?.[0] || { farm: 'Your farm', div: report.div ?? 0, roster: [] };
    const promoted = Number.isInteger(report.div) && Number.isInteger(report.to) && report.to < report.div;
    const isGolden = Boolean(me.golden && ((report.title && (report.div ?? me.div) < 2) || (s.goldenMatch && s.goldenMatch.season === report.season)));
    const kind = isGolden ? 'golden' : report.title ? 'title' : promoted ? 'promotion' : report.ribbon ? 'ribbon' : 'season';
    const stinger = kind === 'golden' ? 'golden-egg' : (kind === 'title' || kind === 'promotion') ? 'promotion-chime' : 'milestone-chime';
    const instant = Boolean(opts.instant ?? isInstant());
    const durationMs = instant ? 0 : 2200;

    const matchRec = report.match && C.recordFor ? C.recordFor(s, report.match) : null;
    const matchBirdId = matchRec ? (matchRec.a === 0 ? matchRec.x : matchRec.y) : null;
    const heroBird = (isGolden && s.birds?.[me.goldenBird]) || s.birds?.[matchBirdId] || s.birds?.[report.chick] || s.birds?.[me.roster?.[0]] || null;

    if (!opts.silent) {
      safeDuck(1500);
      safeStinger(stinger);
    }

    const titleMap = {
      golden: 'Golden Egg Champion!',
      title: `${tierName(report.div)} Cup Champions!`,
      promotion: `Promoted to ${divName(report.to)}!`,
      ribbon: `Fair Ribbon · #${report.rank}`,
      season: `Season ${report.season} Complete`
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
      instant,
      durationMs,
      headline: titleMap[kind]
    };

    if (!hasDomDialog()) return { ...meta, ok: false, reason: 'no-dom' };

    const body = `<section class="cerPodium cerPodium-${esc(kind)}" aria-label="${esc(meta.headline)}">
      <div class="cerStage"><canvas width="400" height="240" role="img" aria-label="Podium celebration"></canvas></div>
      <div class="cerInfo">
        <span class="cerBand">Chicken League · Season ${report.season}</span>
        <h3>${esc(meta.headline)}</h3>
        <small>${esc(me.farm)} · ${report.wins ?? 0}–${Math.max(0, 7 - (report.wins ?? 0))} · #${report.rank ?? 1} in ${esc(divName(report.div))}${promoted ? ' → ' + esc(divName(report.to)) : ''}</small>
      </div>
      <div class="row foot cerActions">
        ${instant ? '' : '<button type="button" class="outline cerSkip">Skip</button>'}
        ${btn('close', 'Continue', 'gold cerDone')}
      </div>
    </section>`;

    ui().dialog(meta.headline, body);
    const canvas = document.querySelector('#popup .cerPodium canvas');
    const skipBtn = document.querySelector('#popup .cerSkip');
    if (canvas) {
      const render = t => drawPodiumFrame(canvas, heroBird, kind, t);
      if (instant) render(1);
      else {
        const finish = scheduleAnim(durationMs, render, () => {
          if (skipBtn) skipBtn.style.display = 'none';
        });
        if (skipBtn) skipBtn.onclick = finish;
        canvas.onclick = finish;
      }
    }
    return meta;
  }

  // --- 3. Auction Hammer Reveal ---

  function hammer(sales, myId = 0, opts = {}) {
    const involved = (Array.isArray(sales) ? sales : []).filter(l =>
      l && (l.seller === myId || (Array.isArray(l.bids) && l.bids.some(b => b && b.owner === myId)))
    );
    if (!involved.length) return false;
    const instant = Boolean(opts.instant ?? isInstant());
    if (instant) return false;

    const s = opts.state || getState();
    const lead = involved.find(l => l.winner >= 0) || involved[0];
    const lotSummary = involved.map(l => ({
      birdId: l.bird,
      name: s?.birds?.[l.bird]?.name || band({ id: l.bird }),
      winner: l.winner,
      price: l.price || 0,
      sold: l.winner >= 0
    }));

    if (!hasDomDialog()) {
      return { ok: false, reason: 'no-dom', count: involved.length, lots: lotSummary };
    }

    const soldAny = lead.winner >= 0;
    let gavelPlayed = false;
    const playGavel = () => {
      if (gavelPlayed || opts.silent || !soldAny) return;
      gavelPlayed = true;
      safeStinger('gavel-sold');
    };

    const leadName = s?.birds?.[lead.bird]?.name || band({ id: lead.bird });
    const winnerName = lead.winner >= 0 ? farmName(s, lead.winner) : 'Unsold';
    const body = `<section class="cerHammer" aria-label="Auction hammer reveal">
      <div class="cerGavelCard">
        <div class="cerGavelCall" role="status">Going once…</div>
        <h3>${esc(leadName)}</h3>
        <div class="cerGavelOutcome">${soldAny ? `${esc(winnerName)} · ${coin(lead.price || 0)}` : 'Reserve not met'}</div>
      </div>
      <div class="cerLotList">
        ${lotSummary.map(l => `<div class="cerLotRow"><span>${esc(l.name)}</span><b>${l.sold ? esc(farmName(s, l.winner)) + ' · ' + coin(l.price) : 'Unsold'}</b></div>`).join('')}
      </div>
      <div class="row foot cerActions">
        <button type="button" class="outline cerSkip">Skip</button>
        ${btn('close', 'View receipts', 'gold cerDone')}
      </div>
    </section>`;

    ui().dialog('Auction Hammer', body);
    const callEl = document.querySelector('#popup .cerGavelCall');
    const outEl = document.querySelector('#popup .cerGavelOutcome');
    const skipBtn = document.querySelector('#popup .cerSkip');
    if (outEl) outEl.style.opacity = '0.15';

    const timers = [];
    const finish = () => {
      while (timers.length) clearTimeout(timers.pop());
      if (callEl) callEl.textContent = soldAny ? 'SOLD!' : 'Passed';
      if (outEl) outEl.style.opacity = '1';
      if (skipBtn) skipBtn.style.display = 'none';
      playGavel();
    };

    if (typeof setTimeout === 'function') {
      timers.push(setTimeout(() => { if (callEl) callEl.textContent = 'Going twice…'; }, 550));
      timers.push(setTimeout(finish, 1150));
    } else {
      finish();
    }
    if (skipBtn) skipBtn.onclick = finish;

    return { ok: true, count: involved.length, lots: lotSummary };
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
      const msg = String(mem.message);
      const tag = mem.season && mem.day ? `S${mem.season} D${mem.day}` : '';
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
      if (!b || b.loan || b.status !== 'active' || !(b.owner > 0) || (b.breed || 0) < 14) continue;
      const o = s.owners[b.owner];
      if (!o) continue;
      push(1, {
        id: `dyn-leg-${s.season}-${b.id}`,
        kind: 'legendary-hatch',
        owner: o.id,
        bird: b.id,
        title: `${o.farm} unveils a ${breedName(b)}`,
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
            text: `After taking the ${tierName(promoMatch.div)} trophy in S${promoMatch.season}, ${o.farm} now races in ${divName(o.div)}.`
          });
        }
      }
      // 4. Multi-title milestone
      if ((o.titles || 0) >= 2) {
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
        text: `${o.farm}'s runner (${band(b)}) is chasing a gold band in ${divName(o.div)}.`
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
