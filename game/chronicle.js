// Chicken League • self-contained print-friendly offline Dynasty Chronicle exporter.
// Pure & read-only; zero external dependencies, zero network calls, zero state mutation.
(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const TIERS = ['Crown', 'County', 'Market', 'Backyard'];
  const COLORS = ['Buff', 'Gold', 'Black', 'White'];

  const ui = () => C.ui || {};
  const getState = sOpt => sOpt || ui().s || null;

  function esc(x) {
    return String(x ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function slugify(name) {
    const clean = String(name || 'farm').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    return clean || 'farm';
  }

  function band(id) {
    return 'B' + String(id ?? 0).padStart(3, '0');
  }

  function divName(div) {
    if (C.division) return C.division(div);
    return (TIERS[Math.floor((div || 0) / 2)] || 'County') + ' ' + ((div || 0) % 2 ? 'B' : 'A');
  }

  function breedName(b) {
    return C.breeds?.[b?.breed || 0]?.[0] || 'Classic';
  }

  function farmName(s, id) {
    if (id == null || id < 0) return 'Hatchery';
    return s?.owners?.[id]?.farm || ('Farm #' + id);
  }

  function fallbackRecords(s) {
    const ledger = s?.ledger || [];
    let income = 0, upkeep = 0, spend = 0;
    for (const row of ledger) {
      if (!row || !row.delta) continue;
      if (row.delta > 0) income += row.delta;
      else if (/^(Coop & feed|County dues)$/.test(row.reason || '')) upkeep += -row.delta;
      else spend += -row.delta;
    }
    let bestStreak = { birdName: '—', wins: 0 };
    for (const b of Object.values(s?.birds || {})) {
      if (b && !C.wellTravelled?.(b) && (b.best || 0) > bestStreak.wins) bestStreak = { birdName: b.name, wins: b.best };
    }
    const topSale = (s?.marketLog || []).slice().sort((a, b) => (b.price || 0) - (a.price || 0))[0] || null;
    return {
      fastestGoldenEgg: s?.goldenMatch?.season != null ? { season: s.goldenMatch.season } : null,
      longestStreak: bestStreak.wins ? bestStreak : null,
      highestSale: topSale ? { ...topSale, birdName: topSale.birdName ?? topSale.name } : null,
      finances: { income, upkeep, spend, net: income - upkeep - spend }
    };
  }

  function renderLineage(s, birdId, maxGen = 3) {
    const root = s?.birds?.[birdId];
    if (!root) return '<p class="muted">No champion recorded yet.</p>';
    const rows = [];
    const seen = new Set();
    function walk(id, gen, label) {
      if (gen > maxGen || id == null) return;
      const b = s.birds?.[id];
      if (!b) {
        rows.push(`<li class="g${gen}"><strong>${esc(label)}</strong>: ${esc(band(id))} <em>(archived)</em></li>`);
        return;
      }
      if (seen.has(id)) {
        rows.push(`<li class="g${gen}"><strong>${esc(label)}</strong>: ${esc(b.name)} (${esc(band(b.id))}) <em>(listed above)</em></li>`);
        return;
      }
      seen.add(id);
      const col = b.mist === 2 ? 'Lavender' : (COLORS[b.color] || 'Buff');
      rows.push(`<li class="g${gen}"><strong>${esc(label)}</strong>: ${esc(b.name)} (${esc(band(b.id))}) · ${esc(breedName(b))} · ${esc(col)}${b.stripe ? ' Barred' : ''} · ${b.wins || 0}W/${Math.max(0, (b.starts || 0) - (b.wins || 0))}L</li>`);
      if (gen < maxGen && Array.isArray(b.parents)) {
        b.parents.slice(0, 2).forEach((pid, i) => walk(pid, gen + 1, gen === 0 ? (i ? 'Sire' : 'Dam') : 'Ancestor'));
      }
      seen.delete(id);
    }
    walk(root.id, 0, 'Champion');
    return `<ul class="lineage">${rows.join('')}</ul>`;
  }

  function buildHtml(sOpt) {
    const s = getState(sOpt);
    if (!s || !s.owners?.[0]) return '';
    const me = s.owners[0];
    const rec = C.plannerUI?.computeRecords ? C.plannerUI.computeRecords(s) : fallbackRecords(s);
    const fin = rec.finances || { income: 0, upkeep: 0, spend: 0, net: 0 };
    const archive = Array.isArray(s.archive) ? s.archive.slice().sort((a, b) => a.season - b.season) : [];
    const hall = Object.values(s.birds || {})
      .filter(b => b && b.status === 'retired' && (b.playerOwned || b.breeder === 0))
      .sort((a, b) => (b.titles || 0) - (a.titles || 0) || (b.wins || 0) - (a.wins || 0) || a.id - b.id);
    const rosettes = Object.values(s.birds || {})
      .reduce((n, b) => n + (Array.isArray(b?.rosettes) ? b.rosettes.filter(r => r && r.owner === 0).length : 0), 0);
    const honors = (s.honors || []).filter(h => h && (h.farm === 0 || s.birds?.[h.bird]?.breeder === 0));
    const rivals = Object.entries(s.series || {})
      .filter(([, r]) => r && r.last)
      .map(([id, r]) => ({ id: Number(id), ...r }))
      .sort((a, b) => (b.wins + b.losses) - (a.wins + a.losses))
      .slice(0, 10);
    const crestSvg = C.crest ? C.crest(me.crest || 0) : '';
    const modeLabel = s.mode && s.mode !== 'standard' ? s.mode.charAt(0).toUpperCase() + s.mode.slice(1) : 'Standard';
    const trophies = [
      ['First Win', me.career > 0],
      ['Tier Title', me.titles > 0],
      ['Raised Here', me.raised > 0],
      ['Golden Egg', Boolean(me.golden)]
    ];

    const timelineRows = archive.length
      ? archive.map(r => `<tr>
          <td>S${esc(r.season)}</td>
          <td>${esc(divName(r.div))}</td>
          <td>#${esc(r.rank)}</td>
          <td>${esc(r.wins)}–${esc(Math.max(0, 7 - (r.wins || 0)))}</td>
          <td>${r.title ? 'Champion' : r.to < r.div ? 'Promoted → ' + esc(divName(r.to)) : r.to > r.div ? 'Relegated → ' + esc(divName(r.to)) : r.ribbon ? 'Fair Ribbon' : 'Finished'}</td>
        </tr>`).join('')
      : '<tr><td colspan="5">Season 1 is underway. Complete a season to record history.</td></tr>';

    const hallRows = hall.length
      ? hall.map(b => `<tr>
          <td>${esc(b.name)} (${esc(band(b.id))})</td>
          <td>${esc(breedName(b))}</td>
          <td>${b.wins || 0}–${Math.max(0, (b.starts || 0) - (b.wins || 0))}</td>
          <td>${b.titles || 0}</td>
          <td>${b.rosettes?.length || 0}</td>
        </tr>`).join('')
      : '<tr><td colspan="5">No retirees in the Hall of Fame yet.</td></tr>';

    const alumniHtml = honors.length
      ? `<ul>${honors.map(h => `<li>S${esc(h.season)} · <strong>${esc(s.birds?.[h.bird]?.name || band(h.bird))}</strong> — Raised at ${esc(farmName(s, s.birds?.[h.bird]?.breeder))}, won for ${esc(farmName(s, h.farm))}</li>`).join('')}</ul>`
      : '<p class="muted">No Raised Here trophies recorded yet.</p>';

    const rivalHtml = rivals.length
      ? `<table><thead><tr><th>Rival</th><th>Series</th><th>Pennants</th><th>Last Meeting</th></tr></thead><tbody>${rivals.map(r =>
        `<tr><td>${esc(farmName(s, r.id))}</td><td>${esc(r.wins)}–${esc(r.losses)}</td><td>${esc(r.flags || 0)}</td><td>S${esc(r.last.season)} D${esc(r.last.day)} (${esc(r.last.score)}–${esc(3 - r.last.score)})</td></tr>`
      ).join('')}</tbody></table>`
      : '<p class="muted">No head-to-head series recorded yet.</p>';

    const goldenSection = me.golden && me.goldenBird && s.birds?.[me.goldenBird]
      ? `<section class="card"><h2>Golden Egg Champion</h2>${renderLineage(s, me.goldenBird, 3)}</section>`
      : `<section class="card"><h2>Golden Egg Quest</h2><p class="muted">Win the Crown Final with a chicken bred at ${esc(me.farm)} to enshrine its lineage here.</p></section>`;

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Chicken League — ${esc(me.farm)} Dynasty Chronicle</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;padding:24px;font:15px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;background:#f5ebd2;color:#3b2013}
  main{max-width:860px;margin:auto;display:grid;gap:16px}
  header{display:flex;align-items:center;gap:14px;background:#5f301b;color:#fff4d1;padding:18px 22px;border:4px solid #c99242}
  header svg{width:56px;height:56px;flex:none}
  header h1{margin:0;font-size:28px;line-height:1.1}
  header p{margin:4px 0 0;color:#ffe296;font-size:14px}
  .card{background:#fff8e4;border:2px solid #c9934c;padding:14px 18px;break-inside:avoid}
  h2{margin:0 0 8px;font-size:19px;color:#682f15;border-bottom:2px solid #e6cb95;padding-bottom:4px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px}
  .stat{background:#f7e8c2;border:1px solid #d4a664;padding:8px 10px}
  .stat small{display:block;color:#734222;font-size:12px;text-transform:uppercase}
  .stat b{font-size:19px;color:#3b1e10}
  .trophies{display:flex;flex-wrap:wrap;gap:8px}
  .pill{padding:4px 10px;border:1px solid #9e6b36;font-weight:700;font-size:13px;background:#efe2c4;color:#6c553b}
  .pill.on{background:#ffca39;color:#3c1d10;border-color:#683615}
  table{width:100%;border-collapse:collapse;font-size:14px}
  th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e2ca98}
  th{color:#723c1b;background:#f4e3bc}
  .lineage{list-style:none;padding:0;margin:0;display:grid;gap:4px}
  .lineage li{padding:4px 8px;background:#f8ebcb;border-left:4px solid #8c5323}
  .lineage .g1{margin-left:18px;border-left-color:#26786a}
  .lineage .g2{margin-left:36px;border-left-color:#535cb5}
  .lineage .g3{margin-left:54px;border-left-color:#9b234b}
  .muted{color:#6f4a2b;margin:0}
  footer{text-align:center;font-size:12px;color:#704726;padding:8px 0}
  @media print{
    body{background:#fff;padding:0;color:#22130b}
    header{background:#4f2818;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .card{border-color:#999;box-shadow:none}
  }
</style>
</head>
<body>
<main>
  <header>
    ${crestSvg}
    <div>
      <h1>${esc(me.farm)}</h1>
      <p>Chicken League — Dynasty Chronicle · Season ${esc(s.season)} · ${esc(divName(me.div))} · ${esc(modeLabel)} Mode</p>
    </div>
  </header>

  <section class="card">
    <h2>Trophy Cabinet &amp; Milestones</h2>
    <div class="trophies">${trophies.map(([label, ok]) => `<span class="pill ${ok ? 'on' : ''}">${ok ? '★ ' : ''}${esc(label)}</span>`).join('')}</div>
    <div class="grid" style="margin-top:10px">
      <div class="stat"><small>Prestige</small><b>${esc(me.prestige || 0)}</b></div>
      <div class="stat"><small>Career Wins</small><b>${esc(me.career || 0)} / ${esc(me.played || 0)}</b></div>
      <div class="stat"><small>Tier Titles</small><b>${esc(me.titles || 0)}</b></div>
      <div class="stat"><small>Harvest Cups</small><b>${esc(me.cups || 0)}</b></div>
      <div class="stat"><small>Relay Shields</small><b>${esc(me.shields || 0)}</b></div>
      <div class="stat"><small>Rosettes</small><b>${esc(rosettes)}</b></div>
    </div>
  </section>

  <section class="card">
    <h2>Hall of Records</h2>
    <div class="grid">
      <div class="stat"><small>Longest Streak</small><b>${rec.longestStreak ? esc(rec.longestStreak.birdName + ' (' + (rec.longestStreak.wins ?? rec.longestStreak.streak) + 'W)') : '—'}</b></div>
      <div class="stat"><small>Fastest Golden Egg</small><b>${(rec.fastestGoldenEgg?.season ?? rec.goldenSeason) != null ? 'Season ' + esc(rec.fastestGoldenEgg?.season ?? rec.goldenSeason) : 'Open'}</b></div>
      <div class="stat"><small>Highest Sale</small><b>${rec.highestSale ? esc(rec.highestSale.price) + ' coins (' + esc(rec.highestSale.birdName ?? rec.highestSale.name) + ')' : '—'}</b></div>
      <div class="stat"><small>${(s.ledger || []).length >= 160 ? 'Last 160 Ledger Entries' : 'Career Ledger'}</small><b>+${esc(fin.income)} / −${esc(fin.upkeep + fin.spend)}</b></div>
    </div>
  </section>

  ${goldenSection}

  <section class="card">
    <h2>Season-by-Season Timeline</h2>
    <table><thead><tr><th>Season</th><th>Division</th><th>Rank</th><th>Record</th><th>Outcome</th></tr></thead><tbody>${timelineRows}</tbody></table>
  </section>

  <section class="card">
    <h2>Hall of Fame Retirees</h2>
    <table><thead><tr><th>Chicken</th><th>Type</th><th>W–L</th><th>Titles</th><th>Rosettes</th></tr></thead><tbody>${hallRows}</tbody></table>
  </section>

  <section class="card">
    <h2>Raised Here Alumni</h2>
    ${alumniHtml}
  </section>

  <section class="card">
    <h2>Notable Rivals &amp; Series</h2>
    ${rivalHtml}
  </section>

  <footer>Chicken League — Offline Dynasty Chronicle · Generated from Season ${esc(s.season)}, Day ${esc(s.day)} · Seed ${esc(s.seed)}</footer>
</main>
</body>
</html>`;
  }

  function download(sOpt) {
    const s = getState(sOpt);
    if (!s || !s.owners?.[0]) return { ok: false, reason: 'no-state', filename: 'chicken-league-chronicle.html', html: '' };
    const filename = `chicken-league-chronicle-${slugify(s.owners[0].farm)}.html`;
    const html = buildHtml(s);

    if (typeof document === 'undefined' || !document.createElement || typeof Blob === 'undefined') {
      return { ok: false, reason: 'no-dom', filename, html };
    }

    const triggerDownload = () => {
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    };

    if (typeof ui().dialog === 'function') {
      ui().dialog('Dynasty Chronicle', `<div class="chrExport">
        <p>Export a self-contained, print-friendly offline HTML keepsake of <strong>${esc(s.owners[0].farm)}</strong>.</p>
        <small>${esc(filename)} · Zero external dependencies</small>
        <div class="row foot" style="justify-content:center;gap:10px;margin-top:14px">
          <button type="button" class="gold chrDownloadBtn">Download HTML</button>
          <button type="button" data-do="close" class="outline">Close</button>
        </div>
      </div>`);
      const btnEl = document.querySelector('#popup .chrDownloadBtn');
      if (btnEl) btnEl.onclick = triggerDownload;
    } else {
      triggerDownload();
    }

    return { ok: true, filename, html };
  }

  C.chronicle = {
    buildHtml,
    download
  };
})();
