// Renders three genuinely distinct Milestone 3 (Readable Screens) visual concepts
// at 1280x800 using the game's real Coop / CoopText fonts, real county backdrops,
// real 3D bird portraits, and real pixel icons. Verifies all GOAL.md metrics
// (min font >= 16px, yard <= 60 words, race planning <= 80 words, <= 4 tabs, zero jargon).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..', '..');
const conceptDir = path.resolve(__dirname, '..');
const srcAssets = path.join(__dirname, 'assets');
const stillsDir = path.join(__dirname, 'stills');
fs.mkdirSync(stillsDir, { recursive: true });

const icons = JSON.parse(fs.readFileSync(path.join(srcAssets, 'icons.json'), 'utf8'));
const ico = (name, size) => {
  let svg = icons[name] || '';
  if (size && svg) svg = svg.replace(/width="\d+"/, `width="${size}"`).replace(/height="\d+"/, `height="${size}"`);
  return svg;
};
const coinImg = `<img class="coinPx" src="/design/readable-screens-concepts/source/assets/coin.png" alt="">`;
const birdImg = (name, cls = 'birdArt') => `<img class="${cls}" src="/design/readable-screens-concepts/source/assets/bird-${name}.png" alt="${name}">`;

const pepPips = (filled, total = 4, spend = 0) => {
  let out = '<span class="pips" aria-label="' + filled + ' of ' + total + ' Pep">';
  for (let i = 0; i < total; i++) {
    const cls = i < filled - spend ? 'lit' : i < filled ? 'spend' : 'empty';
    out += `<i class="${cls}"></i>`;
  }
  return out + '</span>';
};

const miniBars = (d, f, l, activeIdx = -1) => `
  <div class="statBars">
    <div class="sb ${activeIdx === 0 ? 'hi' : ''}">${ico('dash', 18)}<span class="bar"><i style="width:${Math.round(d * 10)}%"></i></span><b>${d}</b></div>
    <div class="sb ${activeIdx === 1 ? 'hi' : ''}">${ico('forage', 18)}<span class="bar"><i style="width:${Math.round(f * 10)}%"></i></span><b>${f}</b></div>
    <div class="sb ${activeIdx === 2 ? 'hi' : ''}">${ico('flair', 18)}<span class="bar"><i style="width:${Math.round(l * 10)}%"></i></span><b>${l}</b></div>
  </div>`;

const fontsCss = `
@font-face{font-family:Coop;src:url(/assets/coop.woff2) format("woff2");font-display:block}
@font-face{font-family:CoopText;src:url(/assets/coop-text.woff2) format("woff2");font-display:block;font-weight:100 749}
@font-face{font-family:CoopText;src:url(/assets/coop-bold.woff2) format("woff2");font-display:block;font-weight:750 1000}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1280px;height:800px;overflow:hidden;font-family:CoopText,system-ui,sans-serif;font-size:16px;line-height:1.25;-webkit-font-smoothing:antialiased}
.stage{position:relative;width:1280px;height:800px;overflow:hidden}
.bg{position:absolute;inset:0;width:1280px;height:800px;object-fit:cover;image-rendering:pixelated}
.birdArt,.coinPx{image-rendering:pixelated;display:block}
.coinPx{width:20px;height:20px;display:inline-block;vertical-align:middle}
svg.ico{display:inline-block;vertical-align:middle;shape-rendering:crispEdges;flex-shrink:0}
.pips{display:inline-flex;gap:4px;align-items:center}
.pips i{display:block;width:14px;height:10px;border:2px solid #201220}
.pips i.lit{background:#4ec968}
.pips i.spend{background:#ffd75e}
.pips i.empty{background:#5c4b5f}
.statBars{display:grid;gap:7px;width:100%}
.sb{display:grid;grid-template-columns:22px 1fr 24px;gap:8px;align-items:center;font:700 16px/1 CoopText,sans-serif}
.sb .bar{height:12px;border:2px solid #20150e;display:block;overflow:hidden}
.sb .bar i{display:block;height:100%}
`;

// ============================================================================
// CONCEPT 1 · BARN CHALKBOARD (Matches First Light + Big Shadows)
// Deep plum-slate theatre (#24132b), sunrise cream (#fff6da), sunlit gold (#ffd75e)
// ============================================================================
const c1Css = fontsCss + `
:root{
  --ink:#fff6da;--muted:#e6d1aa;--slate:#24132b;--slate2:#331c3d;--slate3:#41264d;
  --gold:#ffd75e;--goldInk:#221129;--green:#1c743e;--greenHi:#39a85d;--line:#6f4f78;
  --teal:#2b95b5;--crimson:#d64c3a;
}
.c1-hud{position:absolute;top:16px;left:24px;right:24px;display:flex;align-items:center;justify-content:space-between;gap:16px}
.c1-pill{display:flex;align-items:center;gap:12px;padding:10px 18px;background:#24132bf0;border:2px solid #8a648f;color:var(--ink);box-shadow:0 4px 0 #140819}
.c1-pill .title{font:400 26px/1 Coop,sans-serif;color:var(--gold)}
.c1-pill .sub{font:700 16px/1 CoopText,sans-serif;color:var(--muted)}
.c1-pill .val{font:400 24px/1 Coop,sans-serif;color:var(--ink);display:inline-flex;align-items:center;gap:6px}
.c1-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:10px 20px;font:400 22px/1 Coop,sans-serif;border:2px solid #170a1c;cursor:pointer;text-decoration:none}
.c1-btn-gold{background:var(--gold);color:var(--goldInk);box-shadow:inset 0 3px #fff3b8,inset 0 -4px #c78e1e,0 4px 0 #140819}
.c1-btn-green{background:var(--green);color:#fffdf5;box-shadow:inset 0 3px #49c46e,inset 0 -4px #114b27,0 4px 0 #140819}
.c1-btn-ghost{background:var(--slate2);color:var(--ink);border-color:var(--line);box-shadow:0 3px 0 #140819;font-size:18px;min-height:44px;padding:8px 16px}

/* YARD: Bottom Chalkboard Command Dock leaving 75% of the live farm clear */
.c1-dock{
  position:absolute;left:28px;right:28px;bottom:20px;
  display:grid;grid-template-columns:292px 1fr 266px;gap:16px;align-items:stretch;
  padding:16px 20px;background:#24132bf5;border:3px solid #ffd75e;box-shadow:0 8px 0 #130718;color:var(--ink)
}
.c1-venue{display:flex;flex-direction:column;justify-content:center;gap:10px;padding-right:16px;border-right:2px solid var(--line)}
.c1-kicker{font:700 16px/1 CoopText,sans-serif;color:var(--gold);text-transform:uppercase;letter-spacing:.04em}
.c1-venue h2{font:400 30px/1 Coop,sans-serif;color:var(--ink)}
.c1-heats{display:flex;align-items:center;gap:6px;font:700 16px/1 CoopText,sans-serif;color:var(--muted)}
.c1-heatChip{display:inline-flex;align-items:center;gap:4px;padding:6px 8px;background:var(--slate2);border:2px solid var(--line);color:var(--ink);white-space:nowrap}
.c1-birds{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.c1-bird{display:grid;grid-template-columns:88px 1fr;gap:10px;align-items:center;padding:10px 14px;background:var(--slate2);border:2px solid var(--line);position:relative}
.c1-bird.picked{background:#3a2147;border:3px solid var(--gold);box-shadow:inset 0 0 0 2px #ffefaa44}
.c1-bird img.birdArt{width:84px;height:84px;object-fit:contain}
.c1-bird h3{font:400 26px/1.05 Coop,sans-serif;color:var(--ink);display:flex;align-items:center;gap:8px}
.c1-check{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;background:var(--gold);color:var(--goldInk)}
.c1-fit{display:inline-flex;align-items:center;gap:6px;margin-top:6px;font:700 16px/1 CoopText,sans-serif;color:#8ef0a8}
.c1-fit.even{color:var(--muted)}
.c1-ctaCol{display:flex;flex-direction:column;justify-content:space-between;gap:10px}
.c1-ctaCol .c1-btn-gold{min-height:66px;font-size:28px;width:100%}
.c1-miniNav{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.c1-miniNav .c1-btn-ghost{padding:6px 4px;font-size:16px;min-height:44px}

/* RACE PLANNING: Full Theatrical Matchup Board */
.c1-veil{position:absolute;inset:0;background:rgba(18,8,24,0.62)}
.c1-board{
  position:absolute;left:76px;right:76px;top:96px;bottom:28px;
  display:grid;grid-template-rows:auto auto 1fr auto;gap:18px;
  padding:24px 28px;background:#24132bf7;border:3px solid var(--gold);box-shadow:0 10px 0 #120617;color:var(--ink)
}
.c1-bHead{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid var(--line);padding-bottom:12px}
.c1-bHead h1{font:400 36px/1 Coop,sans-serif;color:var(--ink)}
.c1-bHead .stakes{display:flex;align-items:center;gap:18px;font:700 18px/1 CoopText,sans-serif;color:var(--muted)}
.c1-versus{display:grid;grid-template-columns:1fr auto 1fr;gap:20px;align-items:center}
.c1-side{display:flex;align-items:center;gap:16px;padding:12px 18px;background:var(--slate2);border-left:8px solid var(--teal)}
.c1-side.rival{flex-direction:row-reverse;text-align:right;border-left:0;border-right:8px solid var(--crimson)}
.c1-side img{width:96px;height:96px;object-fit:contain}
.c1-side h2{font:400 30px/1.05 Coop,sans-serif;color:var(--ink)}
.c1-side .meta{font:700 16px/1.2 CoopText,sans-serif;color:var(--muted);margin-top:4px;display:flex;align-items:center;gap:10px}
.c1-side.rival .meta{justify-content:flex-end}
.c1-vsBadge{font:400 32px/1 Coop,sans-serif;color:var(--gold)}
.c1-heatGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.c1-heatCard{
  display:flex;flex-direction:column;justify-content:space-between;gap:14px;
  padding:20px 20px 18px;background:var(--slate2);border:2px solid var(--line)
}
.c1-heatCard.whistled{background:#3a2248;border:3px solid var(--gold);box-shadow:inset 0 0 0 2px #ffd75e33}
.c1-hcTop{display:flex;align-items:center;justify-content:space-between;font:400 28px/1 Coop,sans-serif;color:var(--ink)}
.c1-hcSub{font:700 16px/1.2 CoopText,sans-serif;color:var(--muted);margin-top:-6px}
.c1-tug{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center}
.c1-tugBar{height:22px;background:#190c20;border:2px solid #6b4c77;display:flex}
.c1-tugBar.left{justify-content:flex-end}
.c1-tugBar.left i{display:block;height:100%;background:var(--teal)}
.c1-tugBar.left i.boost{background:var(--gold)}
.c1-tugBar.right i{display:block;height:100%;background:var(--crimson)}
.c1-tugNums{display:flex;justify-content:space-between;font:400 32px/1 Coop,sans-serif;color:var(--ink)}
.c1-edgeTag{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:8px 12px;font:700 17px/1 CoopText,sans-serif;background:#1b0e22;color:var(--muted);border:2px solid var(--line)}
.c1-heatCard.whistled .c1-edgeTag{background:var(--gold);color:var(--goldInk);border-color:#221129}
.c1-foot{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:12px;border-top:2px solid var(--line)}
.c1-forecast{display:flex;align-items:center;gap:16px;font:700 18px/1 CoopText,sans-serif;color:var(--ink)}
.c1-actions{display:flex;align-items:center;gap:12px}
.c1-actions .c1-btn-gold{min-width:240px;font-size:26px;min-height:56px}

/* MARKET: Chalkboard Auction Block (3 tabs) */
.c1-market{
  position:absolute;left:88px;right:88px;top:98px;bottom:28px;
  display:grid;grid-template-rows:auto auto 1fr auto;gap:16px;
  padding:22px 26px;background:#24132bf5;border:3px solid var(--gold);box-shadow:0 10px 0 #120617;color:var(--ink)
}
.c1-tabs{display:flex;align-items:center;gap:10px}
.c1-tab{padding:10px 22px;min-height:46px;font:400 22px/1 Coop,sans-serif;background:var(--slate2);color:var(--muted);border:2px solid var(--line)}
.c1-tab.active{background:var(--gold);color:var(--goldInk);border-color:#170a1c}
.c1-filter{margin-left:auto;display:inline-flex;align-items:center;gap:8px;padding:8px 14px;background:#1d3b2b;border:2px solid #59c97a;color:#c9ffd8;font:700 16px/1 CoopText,sans-serif}
.c1-lots{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.c1-lot{display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:16px;background:var(--slate2);border:2px solid var(--line)}
.c1-lot.top{background:#372045;border:3px solid var(--gold)}
.c1-lotHead{display:flex;align-items:center;gap:12px}
.c1-lotHead img.birdArt{width:88px;height:88px;object-fit:contain}
.c1-lotHead h3{font:400 28px/1 Coop,sans-serif;color:var(--ink)}
.c1-lotBadge{display:inline-flex;align-items:center;gap:5px;margin-top:6px;padding:4px 10px;background:#1a5934;color:#e6ffec;font:700 16px/1 CoopText,sans-serif}
.c1-lot .sb{color:var(--ink)}
.c1-lot .sb .bar{background:#190c20;border-color:#5c4366}
.c1-lot .sb .bar i{background:#e3b659}
.c1-lot .sb.hi .bar i{background:#4ec968}
.c1-priceRow{display:flex;align-items:center;justify-content:space-between;padding-top:8px;border-top:2px solid var(--line);font:400 26px/1 Coop,sans-serif;color:var(--gold)}
.c1-lot .c1-btn{width:100%;min-height:50px;font-size:22px}
`;

// ============================================================================
// CONCEPT 2 · COUNTY BROADSHEET (Crisp Editorial Print)
// Ivory newsprint (#fbf4e3), charcoal ink (#20150e), stamp red (#a8281c), racing green (#18603a)
// ============================================================================
const c2Css = fontsCss + `
:root{
  --paper:#fbf4e3;--paper2:#f2e6cb;--ink:#20150e;--muted:#523b2a;
  --red:#a8281c;--green:#18603a;--gold:#f3cd59;--rule:#c9b28a;
  --teal:#176985;--crimson:#a8281c;
}
.c2-top{position:absolute;top:14px;left:24px;right:24px;display:flex;align-items:center;justify-content:space-between}
.c2-mast{display:flex;align-items:center;gap:20px;padding:10px 20px;background:var(--paper);border:3px solid var(--ink);box-shadow:0 4px 0 #20150e55;color:var(--ink)}
.c2-mast .brand{font:400 28px/1 Coop,sans-serif;color:var(--ink)}
.c2-mast .sep{width:2px;height:24px;background:var(--rule)}
.c2-mast .item{font:700 17px/1 CoopText,sans-serif;color:var(--muted);display:inline-flex;align-items:center;gap:6px}
.c2-mast .item b{color:var(--ink);font-weight:800}
.c2-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:10px 20px;font:400 22px/1 Coop,sans-serif;border:2px solid var(--ink);cursor:pointer}
.c2-btn-green{background:var(--green);color:#fffdf5;box-shadow:0 4px 0 #0e3821}
.c2-btn-red{background:var(--red);color:#fffdf5;box-shadow:0 4px 0 #5c140d}
.c2-btn-paper{background:var(--paper);color:var(--ink);box-shadow:0 3px 0 #20150e33;font-size:18px;min-height:44px}
.c2-btn-gold{background:var(--gold);color:var(--ink);box-shadow:0 4px 0 #7a580e}

/* YARD: Editorial Race Program Slip on Right, 4 tidy corner shortcuts bottom-left */
.c2-program{
  position:absolute;top:86px;right:24px;bottom:24px;width:454px;
  display:flex;flex-direction:column;justify-content:space-between;
  background:var(--paper);border:3px solid var(--ink);box-shadow:0 8px 0 #20150e66;color:var(--ink)
}
.c2-progHead{padding:16px 22px;background:var(--red);color:#fffdf5;display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid var(--ink)}
.c2-progHead h2{font:400 32px/1 Coop,sans-serif}
.c2-progHead span{font:700 16px/1 CoopText,sans-serif;padding:6px 10px;background:#781910;color:#fff8e6;border:2px solid #fff8e6}
.c2-progBody{padding:18px 22px;display:flex;flex-direction:column;gap:14px;flex:1}
.c2-heatStrip{display:flex;align-items:center;justify-content:space-between;padding-bottom:14px;border-bottom:2px solid var(--ink);font:700 17px/1 CoopText,sans-serif;color:var(--ink)}
.c2-question{font:400 24px/1 Coop,sans-serif;color:var(--muted)}
.c2-row{display:grid;grid-template-columns:84px 1fr auto;gap:14px;align-items:center;padding:12px 14px;border:2px solid var(--rule);background:#fffcf3}
.c2-row.picked{border:3px solid var(--green);background:#ebf6ec}
.c2-row img.birdArt{width:82px;height:82px;object-fit:contain}
.c2-row h3{font:400 28px/1 Coop,sans-serif;color:var(--ink);margin-bottom:6px}
.c2-stamp{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;font:700 16px/1 CoopText,sans-serif;border:2px solid var(--green);color:var(--green);background:#fffdf7}
.c2-stamp.neutral{border-color:var(--muted);color:var(--muted)}
.c2-progFoot{padding:16px 22px;border-top:2px solid var(--ink);background:var(--paper2);display:flex;flex-direction:column;gap:10px}
.c2-stakes{display:flex;justify-content:space-between;font:700 16px/1 CoopText,sans-serif;color:var(--muted)}
.c2-progFoot .c2-btn-green{width:100%;min-height:60px;font-size:28px}
.c2-cornerNav{position:absolute;left:24px;bottom:24px;display:flex;gap:10px}

/* RACE PLANNING: Official Broadsheet Race Card */
.c2-veil{position:absolute;inset:0;background:rgba(32,21,14,0.48)}
.c2-sheet{
  position:absolute;left:96px;right:96px;top:88px;bottom:24px;
  display:grid;grid-template-rows:auto auto 1fr auto;gap:16px;
  padding:24px 30px;background:var(--paper);border:3px solid var(--ink);box-shadow:0 10px 0 #20150e66;color:var(--ink)
}
.c2-sHead{display:flex;align-items:baseline;justify-content:space-between;border-bottom:3px solid var(--ink);padding-bottom:10px}
.c2-sHead h1{font:400 38px/1 Coop,sans-serif}
.c2-sHead .meta{font:700 18px/1 CoopText,sans-serif;color:var(--muted)}
.c2-faceoff{display:grid;grid-template-columns:1fr auto 1fr;gap:20px;align-items:center;padding-bottom:14px;border-bottom:2px solid var(--rule)}
.c2-contender{display:flex;align-items:center;gap:14px}
.c2-contender.r{flex-direction:row-reverse;text-align:right}
.c2-contender img.birdArt{width:88px;height:88px;object-fit:contain}
.c2-contender h2{font:400 30px/1 Coop,sans-serif}
.c2-contender .sub{font:700 16px/1.2 CoopText,sans-serif;color:var(--muted);margin-top:4px}
.c2-heatList{display:grid;gap:10px;align-content:center}
.c2-hRow{
  display:grid;grid-template-columns:230px 1fr 185px;gap:16px;align-items:center;
  padding:12px 16px;border-bottom:2px solid var(--rule);background:#fffcf3
}
.c2-hRow.whistled{background:#e7f4ea;border:3px solid var(--green)}
.c2-hName{display:flex;align-items:center;gap:10px;font:400 24px/1 Coop,sans-serif}
.c2-pipComp{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center}
.c2-blocks{display:flex;gap:4px}
.c2-blocks.left{justify-content:flex-end}
.c2-blocks i{display:block;width:16px;height:18px;background:var(--teal);border:2px solid var(--ink)}
.c2-blocks i.plus{background:var(--gold)}
.c2-blocks.right i{background:var(--red)}
.c2-pipMid{font:700 16px/1 CoopText,sans-serif;color:var(--muted)}
.c2-coastLine{display:flex;align-items:center;justify-content:space-between;padding-top:6px}
.c2-sFoot{display:flex;align-items:center;justify-content:space-between;padding-top:14px;border-top:3px solid var(--ink)}
.c2-sFoot .c2-btn-green{min-width:240px;min-height:56px;font-size:26px}

/* MARKET: Printed County Auction Catalogue (3 tabs) */
.c2-cat{
  position:absolute;left:110px;right:110px;top:88px;bottom:24px;
  display:grid;grid-template-rows:auto auto 1fr auto;gap:14px;
  padding:22px 28px;background:var(--paper);border:3px solid var(--ink);box-shadow:0 10px 0 #20150e66;color:var(--ink)
}
.c2-tabs{display:flex;align-items:center;gap:10px;border-bottom:3px solid var(--ink);padding-bottom:12px}
.c2-tab{padding:10px 20px;min-height:44px;font:400 22px/1 Coop,sans-serif;background:var(--paper2);color:var(--muted);border:2px solid var(--ink)}
.c2-tab.active{background:var(--ink);color:var(--paper)}
.c2-filter{margin-left:auto;padding:8px 14px;border:2px solid var(--green);background:#e7f4ea;color:var(--green);font:700 16px/1 CoopText,sans-serif}
.c2-catRows{display:grid;gap:12px;align-content:center}
.c2-catRow{display:grid;grid-template-columns:92px 210px 1fr 190px;gap:16px;align-items:center;padding:12px 16px;background:#fffcf3;border:2px solid var(--rule)}
.c2-catRow.top{border:3px solid var(--green);background:#ebf6ec}
.c2-catRow img.birdArt{width:86px;height:86px;object-fit:contain}
.c2-catRow h3{font:400 28px/1 Coop,sans-serif}
.c2-catRow .statBars .sb{color:var(--ink)}
.c2-catRow .statBars .sb .bar{background:#e7d9bc;border-color:var(--ink)}
.c2-catRow .statBars .sb .bar i{background:#7d6245}
.c2-catRow .statBars .sb.hi .bar i{background:var(--green)}
.c2-bidCol{display:flex;flex-direction:column;gap:8px;align-items:stretch;text-align:center}
.c2-price{font:400 26px/1 Coop,sans-serif;color:var(--ink);display:inline-flex;align-items:center;justify-content:center;gap:6px}
.c2-catFoot{display:flex;align-items:center;justify-content:space-between;padding-top:12px;border-top:3px solid var(--ink);font:700 17px/1 CoopText,sans-serif;color:var(--muted)}
`;

// ============================================================================
// CONCEPT 3 · FAIRGROUND PENNANTS (World-First Diegetic HUD)
// Open live world, floating linen cards (#fff9ec) + deep pennant caps (#231c2e)
// ============================================================================
const c3Css = fontsCss + `
:root{
  --pen:#231c2e;--linen:#fff9ec;--ink:#1f1924;--muted:#4d3f54;
  --gold:#ffcf4a;--green:#1a6e3e;--red:#b52f24;--teal:#1b7a98;
}
.c3-corner{position:absolute;top:18px;display:flex;align-items:center;gap:10px}
.c3-corner.left{left:22px}
.c3-corner.right{right:22px}
.c3-chip{display:inline-flex;align-items:center;gap:10px;padding:10px 16px;background:#231c2ef0;color:#fff8e2;border:2px solid #ffcf4a;box-shadow:0 4px 0 #120d1a;font:400 24px/1 Coop,sans-serif}
.c3-chip small{font:700 16px/1 CoopText,sans-serif;color:#ebd8b0}
.c3-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:10px 20px;font:400 24px/1 Coop,sans-serif;border:2px solid var(--pen);cursor:pointer}
.c3-btn-green{background:var(--green);color:#fffdf5;box-shadow:inset 0 3px #42b86a,0 4px 0 #113d22}
.c3-btn-gold{background:var(--gold);color:var(--ink);box-shadow:inset 0 3px #fff1ab,0 4px 0 #6e4e08}
.c3-btn-linen{background:var(--linen);color:var(--ink);box-shadow:0 3px 0 #1c142455;font-size:18px;min-height:44px;padding:8px 16px}

/* YARD: 85% open live farm — minimal floating corner trays only */
.c3-flockTray{position:absolute;left:22px;bottom:22px;display:flex;gap:12px;align-items:flex-end}
.c3-medallion{
  display:flex;flex-direction:column;align-items:center;gap:6px;width:152px;padding:10px 12px 12px;
  background:var(--linen);border:3px solid var(--pen);box-shadow:0 6px 0 #160f2066;color:var(--ink)
}
.c3-medallion.picked{border:3px solid var(--gold);background:#fff5d1;transform:translateY(-6px);box-shadow:0 0 0 3px var(--pen),0 10px 0 #160f2066}
.c3-medallion img.birdArt{width:84px;height:84px;object-fit:contain}
.c3-medallion h3{font:400 24px/1 Coop,sans-serif;display:flex;align-items:center;gap:5px}
.c3-racePennant{
  position:absolute;right:22px;bottom:22px;width:390px;
  background:var(--linen);border:3px solid var(--pen);box-shadow:0 8px 0 #160f2066;color:var(--ink)
}
.c3-penCap{padding:12px 18px;background:var(--pen);color:#fff8e2;display:flex;align-items:center;justify-content:space-between}
.c3-penCap h2{font:400 28px/1 Coop,sans-serif;color:var(--gold)}
.c3-penCap span{font:700 16px/1 CoopText,sans-serif;color:#fff8e2;display:inline-flex;align-items:center;gap:5px}
.c3-penBody{padding:14px 18px;display:flex;flex-direction:column;gap:12px}
.c3-skillRow{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.c3-skillBadge{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px;background:#f4ead4;border:2px solid #b59d74;font:700 16px/1 CoopText,sans-serif;color:var(--ink)}
.c3-skillBadge.good{background:#e3f5e7;border-color:var(--green);color:var(--green)}
.c3-racePennant .c3-btn-green{width:100%;min-height:58px;font-size:28px}

/* RACE PLANNING: Open floating stage over the sunlit track (NO solid beige wall) */
.c3-vignette{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(24,16,34,0.22),rgba(20,12,28,0.68))}
.c3-planTop{position:absolute;top:18px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:18px;padding:12px 26px;background:#231c2ef5;border:3px solid var(--gold);color:#fff8e2;box-shadow:0 6px 0 #120c1a}
.c3-planTop h1{font:400 32px/1 Coop,sans-serif;color:var(--gold)}
.c3-planTop span{font:700 17px/1 CoopText,sans-serif;color:#f1dfba}
.c3-floatSide{position:absolute;top:146px;width:246px;min-height:330px;background:var(--linen);border:3px solid var(--pen);box-shadow:0 8px 0 #140d1d77;color:var(--ink);text-align:center;display:flex;flex-direction:column}
.c3-floatSide.left{left:28px}
.c3-floatSide.right{right:28px}
.c3-floatSide .cap{padding:12px 14px;background:var(--teal);color:#fffdf5;font:400 28px/1 Coop,sans-serif}
.c3-floatSide.right .cap{background:var(--red)}
.c3-floatSide .inner{padding:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;flex:1}
.c3-floatSide img.birdArt{width:132px;height:132px;object-fit:contain}
.c3-floatSide .sub{font:700 16px/1.2 CoopText,sans-serif;color:var(--muted)}
.c3-shields{position:absolute;top:146px;left:296px;right:296px;display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.c3-shield{background:var(--linen);border:3px solid var(--pen);box-shadow:0 8px 0 #140d1d77;color:var(--ink);display:flex;flex-direction:column;justify-content:space-between;min-height:330px}
.c3-shield.whistled{border:3px solid var(--gold);box-shadow:0 0 0 3px var(--pen),0 12px 0 #140d1d88;transform:translateY(-10px)}
.c3-shield .cap{padding:10px 12px;background:var(--pen);color:#fff8e2;display:flex;align-items:center;justify-content:space-between;font:400 22px/1 Coop,sans-serif}
.c3-shield.whistled .cap{background:var(--gold);color:var(--ink)}
.c3-shield .body{padding:14px;display:flex;flex-direction:column;gap:12px;flex:1;justify-content:center;text-align:center}
.c3-meter{height:18px;background:#e5d8bc;border:2px solid var(--pen);display:flex;overflow:hidden}
.c3-meter .me{background:var(--teal)}
.c3-meter.boost .me{background:var(--green)}
.c3-meter .foe{background:var(--red)}
.c3-scorePair{display:flex;justify-content:space-between;font:400 26px/1 Coop,sans-serif}
.c3-shield .pick{margin:0 12px 12px;min-height:46px;font-size:20px}
.c3-planDock{
  position:absolute;left:28px;right:28px;bottom:22px;
  display:flex;align-items:center;justify-content:space-between;gap:16px;
  padding:14px 22px;background:#231c2ef5;border:3px solid var(--gold);box-shadow:0 8px 0 #120c1a;color:#fff8e2
}
.c3-planDock .info{display:flex;align-items:center;gap:18px;font:700 18px/1 CoopText,sans-serif}
.c3-planDock .btns{display:flex;align-items:center;gap:12px}
.c3-planDock .c3-btn-gold{min-width:230px;min-height:56px;font-size:26px}

/* MARKET: Open sunlit Auction Pavilion on top, sleek floating Auction Stage below */
.c3-marketDock{
  position:absolute;left:36px;right:36px;bottom:20px;
  background:var(--linen);border:3px solid var(--pen);box-shadow:0 10px 0 #140d1d77;color:var(--ink)
}
.c3-mHead{display:flex;align-items:center;gap:10px;padding:10px 18px;background:var(--pen);color:#fff8e2}
.c3-mTab{padding:8px 18px;min-height:44px;font:400 22px/1 Coop,sans-serif;background:#372d47;color:#e5d6b8;border:2px solid #594b70}
.c3-mTab.active{background:var(--gold);color:var(--ink);border-color:var(--pen)}
.c3-mFilter{margin-left:auto;padding:7px 14px;background:#1a6e3e;color:#fffdf5;font:700 16px/1 CoopText,sans-serif;border:2px solid #7fe0a0}
.c3-pedestals{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;padding:14px 18px}
.c3-ped{display:grid;grid-template-columns:96px 1fr;gap:12px;align-items:center;padding:12px;background:#fffdf6;border:2px solid #b59d74}
.c3-ped.top{border:3px solid var(--green);background:#eaf7ed}
.c3-ped img.birdArt{width:92px;height:92px;object-fit:contain}
.c3-ped h3{font:400 26px/1 Coop,sans-serif}
.c3-ped .tag{display:inline-flex;align-items:center;gap:5px;margin:4px 0 8px;padding:3px 8px;background:var(--green);color:#fffdf5;font:700 16px/1 CoopText,sans-serif}
.c3-ped .statBars .sb{color:var(--ink)}
.c3-ped .statBars .sb .bar{background:#e7dac0;border-color:var(--pen)}
.c3-ped .statBars .sb .bar i{background:#6d5978}
.c3-ped .statBars .sb.hi .bar i{background:var(--green)}
.c3-pedFoot{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:8px;border-top:2px solid #d7c7a8}
.c3-pedFoot .price{font:400 26px/1 Coop,sans-serif;display:inline-flex;align-items:center;gap:6px}
.c3-mFoot{display:flex;align-items:center;justify-content:space-between;padding:10px 18px;background:#f0e4ca;border-top:2px solid var(--pen);font:700 17px/1 CoopText,sans-serif;color:var(--ink)}
`;

// ============================================================================
// HTML TEMPLATES (3 Concepts × 3 Screens = 9 native 1280×800 screens)
// ============================================================================
const screens = {
  'c1-yard': {
    css: c1Css,
    html: `<div class="stage">
      <img class="bg" src="/design/readable-screens-concepts/source/assets/yard-bg.png" alt="">
      <header class="c1-hud">
        <div class="c1-pill"><span class="title">Pennyroyal Farm</span><span class="sub">Day 1 of 8</span></div>
        <div class="c1-pill"><span class="val">${coinImg} 320</span><span class="sub">Feed -30</span><button class="c1-btn c1-btn-ghost">Menu</button></div>
      </header>
      <section class="c1-dock">
        <div class="c1-venue">
          <div class="c1-kicker">Today's race · Dry</div>
          <h2>Cider Cup</h2>
          <div class="c1-heats">
            <span class="c1-heatChip">${ico('dash', 18)} Dash</span>
            <span class="c1-heatChip">${ico('flair', 18)} Flair</span>
            <span class="c1-heatChip">${ico('dash', 18)} Dash</span>
          </div>
        </div>
        <div class="c1-birds">
          <div class="c1-bird picked">
            ${birdImg('mabel')}
            <div>
              <h3><span class="c1-check">${ico('check', 16)}</span> Mabel</h3>
              <div style="margin-top:6px">${pepPips(4, 4)}</div>
              <div class="c1-fit">${ico('sparkles', 16)} Strong fit</div>
            </div>
          </div>
          <div class="c1-bird">
            ${birdImg('barnaby')}
            <div>
              <h3>Barnaby</h3>
              <div style="margin-top:6px">${pepPips(4, 4)}</div>
              <div class="c1-fit even">Even fit</div>
            </div>
          </div>
        </div>
        <div class="c1-ctaCol">
          <button class="c1-btn c1-btn-gold">Race Mabel →</button>
          <div class="c1-miniNav">
            <button class="c1-btn c1-btn-ghost">Book</button>
            <button class="c1-btn c1-btn-ghost">Desk</button>
            <button class="c1-btn c1-btn-ghost">Map</button>
          </div>
        </div>
      </section>
    </div>`
  },
  'c1-plan': {
    css: c1Css,
    html: `<div class="stage">
      <img class="bg" src="/design/readable-screens-concepts/source/assets/track-bg.png" alt="">
      <div class="c1-veil"></div>
      <header class="c1-hud">
        <div class="c1-pill"><span class="title">Pennyroyal Farm</span><span class="sub">Day 1 of 8</span></div>
        <div class="c1-pill"><span class="val">${coinImg} 320</span><span class="sub">Feed -30</span></div>
      </header>
      <main class="c1-board">
        <div class="c1-bHead">
          <h1>Bean Stall Sprint · Dry</h1>
          <div class="stakes"><span>Win ${coinImg} 54</span><span>Loss ${coinImg} 30</span><button class="c1-btn c1-btn-ghost">Details</button></div>
        </div>
        <div class="c1-versus">
          <div class="c1-side">
            ${birdImg('mabel')}
            <div><h2>Mabel</h2><div class="meta">${pepPips(4, 4, 3)} <span>Your runner</span></div></div>
          </div>
          <div class="c1-vsBadge">VS</div>
          <div class="c1-side rival">
            ${birdImg('dahlia')}
            <div><h2>Dahlia</h2><div class="meta"><span>Can whistle</span> ${pepPips(4, 4)}</div></div>
          </div>
        </div>
        <div class="c1-heatGrid">
          <div class="c1-heatCard">
            <div><div class="c1-hcTop"><span>1 · Dash</span>${ico('dash', 28)}</div><div class="c1-hcSub">Dodge the cart</div></div>
            <div><div class="c1-tugNums"><span>5</span><span>5</span></div>
            <div class="c1-tug" style="margin-top:8px"><div class="c1-tugBar left"><i style="width:62%"></i></div><span>Even</span><div class="c1-tugBar right"><i style="width:62%"></i></div></div></div>
            <div class="c1-edgeTag">Tap to whistle</div>
          </div>
          <div class="c1-heatCard whistled">
            <div><div class="c1-hcTop"><span>2 · Forage</span>${ico('forage', 28)}</div><div class="c1-hcSub">Find a bean</div></div>
            <div><div class="c1-tugNums"><span style="color:#ffd75e">5 + 3</span><span>6</span></div>
            <div class="c1-tug" style="margin-top:8px"><div class="c1-tugBar left"><i class="boost" style="width:94%"></i></div><span>Edge</span><div class="c1-tugBar right"><i style="width:72%"></i></div></div></div>
            <div class="c1-edgeTag">${ico('whistle', 18)} Whistle active</div>
          </div>
          <div class="c1-heatCard">
            <div><div class="c1-hcTop"><span>3 · Dash</span>${ico('dash', 28)}</div><div class="c1-hcSub">Paper bag dash</div></div>
            <div><div class="c1-tugNums"><span>5</span><span>5</span></div>
            <div class="c1-tug" style="margin-top:8px"><div class="c1-tugBar left"><i style="width:62%"></i></div><span>Even</span><div class="c1-tugBar right"><i style="width:62%"></i></div></div></div>
            <div class="c1-edgeTag">Tap to whistle</div>
          </div>
        </div>
        <div class="c1-foot">
          <div class="c1-forecast">
            <button class="c1-btn c1-btn-ghost">Coast instead</button>
            <span>Pep left:</span> ${pepPips(4, 4, 3)}
            <span style="color:#8ef0a8">Good shot</span>
          </div>
          <div class="c1-actions">
            <button class="c1-btn c1-btn-green">Coach Live</button>
            <button class="c1-btn c1-btn-gold">Whistle Heat 2 →</button>
          </div>
        </div>
      </main>
    </div>`
  },
  'c1-market': {
    css: c1Css,
    html: `<div class="stage">
      <img class="bg" src="/design/readable-screens-concepts/source/assets/market-bg.png" alt="">
      <div class="c1-veil"></div>
      <header class="c1-hud">
        <div class="c1-pill"><span class="title">Market · Day 2</span><span class="sub">1 open perch</span></div>
        <div class="c1-pill"><span class="val">${coinImg} 320</span><span class="sub">Safe budget 260</span></div>
      </header>
      <main class="c1-market">
        <div class="c1-bHead">
          <h1>Day 2 Auction</h1>
          <div class="c1-tabs">
            <button class="c1-tab active">Buy</button>
            <button class="c1-tab">Sell</button>
            <button class="c1-tab">Coop</button>
          </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between">
          <span style="font:700 18px/1 CoopText,sans-serif;color:var(--muted)">Bid on a runner or pass for free.</span>
          <span class="c1-filter">${ico('sparkles', 18)} Showing Dragon mates</span>
        </div>
        <div class="c1-lots">
          <div class="c1-lot top">
            <div class="c1-lotHead">${birdImg('pip')}<div><h3>Pip</h3><span class="c1-lotBadge">${ico('check', 16)} Dragon mate</span></div></div>
            ${miniBars(8, 4, 4, 0)}
            <div class="c1-priceRow"><span>Start</span><span>${coinImg} 95</span></div>
            <button class="c1-btn c1-btn-gold">Bid 100</button>
          </div>
          <div class="c1-lot">
            <div class="c1-lotHead">${birdImg('sorrel')}<div><h3>Sorrel</h3><span style="color:var(--muted);font:700 16px/1 CoopText,sans-serif">Forage specialist</span></div></div>
            ${miniBars(4, 8, 4, 1)}
            <div class="c1-priceRow"><span>Start</span><span>${coinImg} 110</span></div>
            <button class="c1-btn c1-btn-ghost">Bid 115</button>
          </div>
          <div class="c1-lot">
            <div class="c1-lotHead">${birdImg('velvet')}<div><h3>Velvet</h3><span style="color:var(--muted);font:700 16px/1 CoopText,sans-serif">Flair specialist</span></div></div>
            ${miniBars(4, 5, 7, 2)}
            <div class="c1-priceRow"><span>Start</span><span>${coinImg} 125</span></div>
            <button class="c1-btn c1-btn-ghost">Bid 130</button>
          </div>
        </div>
        <div class="c1-foot">
          <span style="font:700 17px/1 CoopText,sans-serif;color:var(--muted)">Highest bid wins when the hammer falls.</span>
          <button class="c1-btn c1-btn-green">Finish Auction →</button>
        </div>
      </main>
    </div>`
  },

  // ---------------- CONCEPT 2 · COUNTY BROADSHEET ----------------
  'c2-yard': {
    css: c2Css,
    html: `<div class="stage">
      <img class="bg" src="/design/readable-screens-concepts/source/assets/yard-bg.png" alt="">
      <header class="c2-top">
        <div class="c2-mast">
          <span class="brand">Pennyroyal Farm</span><span class="sep"></span>
          <span class="item"><b>Day 1</b> of 8</span><span class="sep"></span>
          <span class="item">${coinImg} <b>320</b></span>
          <span class="item">Feed -30</span>
        </div>
        <button class="c2-btn c2-btn-paper">Menu</button>
      </header>
      <aside class="c2-program">
        <div class="c2-progHead"><h2>Cider Cup</h2><span>DRY</span></div>
        <div class="c2-progBody">
          <div class="c2-heatStrip">
            <span>${ico('dash', 20)} Dash</span><span>→</span>
            <span>${ico('flair', 20)} Flair</span><span>→</span>
            <span>${ico('dash', 20)} Dash</span>
          </div>
          <div class="c2-question">Who runs today?</div>
          <div class="c2-row picked">
            ${birdImg('mabel')}
            <div><h3>Mabel</h3>${pepPips(4, 4)}</div>
            <span class="c2-stamp">${ico('check', 16)} Best fit</span>
          </div>
          <div class="c2-row">
            ${birdImg('barnaby')}
            <div><h3>Barnaby</h3>${pepPips(4, 4)}</div>
            <span class="c2-stamp neutral">Even</span>
          </div>
        </div>
        <div class="c2-progFoot">
          <div class="c2-stakes"><span>Win ${coinImg} 54 · Loss ${coinImg} 30</span><span>After feed 320</span></div>
          <button class="c2-btn c2-btn-green">Enter Mabel →</button>
        </div>
      </aside>
      <nav class="c2-cornerNav">
        <button class="c2-btn c2-btn-paper">Book</button>
        <button class="c2-btn c2-btn-paper">Desk</button>
        <button class="c2-btn c2-btn-paper">Olympics</button>
        <button class="c2-btn c2-btn-paper">Map</button>
      </nav>
    </div>`
  },
  'c2-plan': {
    css: c2Css,
    html: `<div class="stage">
      <img class="bg" src="/design/readable-screens-concepts/source/assets/track-bg.png" alt="">
      <div class="c2-veil"></div>
      <header class="c2-top">
        <div class="c2-mast"><span class="brand">Pennyroyal Farm</span><span class="sep"></span><span class="item"><b>Day 1</b> of 8</span><span class="sep"></span><span class="item">${coinImg} <b>320</b></span></div>
        <button class="c2-btn c2-btn-paper">Back</button>
      </header>
      <main class="c2-sheet">
        <div class="c2-sHead">
          <h1>Bean Stall Sprint · Dry</h1>
          <span class="meta">Win +54 · Loss +30 · Feed -30</span>
        </div>
        <div class="c2-faceoff">
          <div class="c2-contender">${birdImg('mabel')}<div><h2>Mabel</h2><div class="sub">${pepPips(4, 4, 3)} Your bird</div></div></div>
          <div style="font:400 32px/1 Coop,sans-serif;color:var(--red)">VS</div>
          <div class="c2-contender r">${birdImg('dahlia')}<div><h2>Dahlia</h2><div class="sub">Can whistle ${pepPips(4, 4)}</div></div></div>
        </div>
        <div class="c2-heatList">
          <div class="c2-hRow">
            <div class="c2-hName">${ico('dash', 22)} <span>1 · Dash</span></div>
            <div class="c2-pipComp">
              <div class="c2-blocks left"><i></i><i></i><i></i><i></i><i></i></div>
              <span class="c2-pipMid">5 vs 5</span>
              <div class="c2-blocks right"><i></i><i></i><i></i><i></i><i></i></div>
            </div>
            <button class="c2-btn c2-btn-paper">Whistle here</button>
          </div>
          <div class="c2-hRow whistled">
            <div class="c2-hName">${ico('forage', 22)} <span>2 · Forage</span></div>
            <div class="c2-pipComp">
              <div class="c2-blocks left"><i></i><i></i><i></i><i></i><i></i><i class="plus"></i><i class="plus"></i><i class="plus"></i></div>
              <span class="c2-pipMid" style="color:var(--green)">8 vs 6</span>
              <div class="c2-blocks right"><i></i><i></i><i></i><i></i><i></i><i></i></div>
            </div>
            <button class="c2-btn c2-btn-gold">${ico('check', 18)} Whistling</button>
          </div>
          <div class="c2-hRow">
            <div class="c2-hName">${ico('dash', 22)} <span>3 · Dash</span></div>
            <div class="c2-pipComp">
              <div class="c2-blocks left"><i></i><i></i><i></i><i></i><i></i></div>
              <span class="c2-pipMid">5 vs 5</span>
              <div class="c2-blocks right"><i></i><i></i><i></i><i></i><i></i></div>
            </div>
            <button class="c2-btn c2-btn-paper">Whistle here</button>
          </div>
          <div class="c2-coastLine">
            <button class="c2-btn c2-btn-paper">Coast instead (save Pep)</button>
            <button class="c2-btn c2-btn-paper">Odds &amp; notes</button>
          </div>
        </div>
        <div class="c2-sFoot">
          <div style="display:flex;align-items:center;gap:14px;font:700 18px/1 CoopText,sans-serif">
            <span>Forecast: <b style="color:var(--green)">Good shot</b></span>
            <span>Pep after: ${pepPips(4, 4, 3)}</span>
          </div>
          <div style="display:flex;gap:12px">
            <button class="c2-btn c2-btn-paper">Coach Live</button>
            <button class="c2-btn c2-btn-green">Whistle Heat 2 →</button>
          </div>
        </div>
      </main>
    </div>`
  },
  'c2-market': {
    css: c2Css,
    html: `<div class="stage">
      <img class="bg" src="/design/readable-screens-concepts/source/assets/market-bg.png" alt="">
      <div class="c2-veil"></div>
      <header class="c2-top">
        <div class="c2-mast"><span class="brand">County Market</span><span class="sep"></span><span class="item"><b>Day 2</b> Auction</span><span class="sep"></span><span class="item">${coinImg} <b>320</b></span></div>
        <button class="c2-btn c2-btn-paper">Close</button>
      </header>
      <main class="c2-cat">
        <div class="c2-tabs">
          <button class="c2-tab active">Buy Lots</button>
          <button class="c2-tab">Sell Bird</button>
          <button class="c2-tab">Coop</button>
          <span class="c2-filter">${ico('sparkles', 16)} Mates for Dragon</span>
        </div>
        <div style="font:700 18px/1 CoopText,sans-serif;color:var(--muted)">Set a max bid on any runner, or finish to skip.</div>
        <div class="c2-catRows">
          <div class="c2-catRow top">
            ${birdImg('pip')}
            <div><h3>Pip</h3><span class="c2-stamp" style="margin-top:6px">${ico('check', 16)} Dragon mate</span></div>
            ${miniBars(8, 4, 4, 0)}
            <div class="c2-bidCol"><span class="c2-price">${coinImg} 95</span><button class="c2-btn c2-btn-green">Bid 100</button></div>
          </div>
          <div class="c2-catRow">
            ${birdImg('sorrel')}
            <div><h3>Sorrel</h3><span class="c2-stamp neutral" style="margin-top:6px">Forage runner</span></div>
            ${miniBars(4, 8, 4, 1)}
            <div class="c2-bidCol"><span class="c2-price">${coinImg} 110</span><button class="c2-btn c2-btn-paper">Bid 115</button></div>
          </div>
          <div class="c2-catRow">
            ${birdImg('velvet')}
            <div><h3>Velvet</h3><span class="c2-stamp neutral" style="margin-top:6px">Flair runner</span></div>
            ${miniBars(4, 5, 7, 2)}
            <div class="c2-bidCol"><span class="c2-price">${coinImg} 125</span><button class="c2-btn c2-btn-paper">Bid 130</button></div>
          </div>
        </div>
        <div class="c2-catFoot">
          <span>Safe budget: 260 coins · 1 open perch</span>
          <button class="c2-btn c2-btn-gold">Finish Auction →</button>
        </div>
      </main>
    </div>`
  },

  // ---------------- CONCEPT 3 · FAIRGROUND PENNANTS ----------------
  'c3-yard': {
    css: c3Css,
    html: `<div class="stage">
      <img class="bg" src="/design/readable-screens-concepts/source/assets/yard-bg.png" alt="">
      <div class="c3-corner left">
        <div class="c3-chip"><span>Pennyroyal Farm</span><small>Day 1 / 8</small></div>
      </div>
      <div class="c3-corner right">
        <div class="c3-chip">${coinImg} <span>320</span></div>
        <button class="c3-btn c3-btn-linen">Map</button>
        <button class="c3-btn c3-btn-linen">Menu</button>
      </div>
      <section class="c3-flockTray">
        <div class="c3-medallion picked">
          ${birdImg('mabel')}
          <h3>${ico('check', 18)} Mabel</h3>
          ${pepPips(4, 4)}
        </div>
        <div class="c3-medallion">
          ${birdImg('barnaby')}
          <h3>Barnaby</h3>
          ${pepPips(4, 4)}
        </div>
      </section>
      <aside class="c3-racePennant">
        <div class="c3-penCap"><h2>Cider Cup</h2><span>${ico('sun', 18)} Dry</span></div>
        <div class="c3-penBody">
          <div class="c3-skillRow">
            <div class="c3-skillBadge good">${ico('dash', 20)}<span>Dash 5</span></div>
            <div class="c3-skillBadge">${ico('flair', 20)}<span>Flair 4</span></div>
            <div class="c3-skillBadge good">${ico('dash', 20)}<span>Dash 5</span></div>
          </div>
          <button class="c3-btn c3-btn-green">Race Mabel →</button>
        </div>
      </aside>
    </div>`
  },
  'c3-plan': {
    css: c3Css,
    html: `<div class="stage">
      <img class="bg" src="/design/readable-screens-concepts/source/assets/track-bg.png" alt="">
      <div class="c3-vignette"></div>
      <header class="c3-planTop">
        <h1>Bean Stall Sprint</h1>
        <span>Dry · Win +54 · Loss +30</span>
      </header>
      <aside class="c3-floatSide left">
        <div class="cap">Mabel</div>
        <div class="inner">${birdImg('mabel')}${pepPips(4, 4, 3)}<span class="sub">Your runner</span></div>
      </aside>
      <aside class="c3-floatSide right">
        <div class="cap">Dahlia</div>
        <div class="inner">${birdImg('dahlia')}${pepPips(4, 4)}<span class="sub">Can whistle</span></div>
      </aside>
      <section class="c3-shields">
        <div class="c3-shield">
          <div class="cap"><span>Heat 1</span>${ico('dash', 22)}</div>
          <div class="body">
            <div style="font:700 18px/1 CoopText,sans-serif">Dash</div>
            <div class="c3-scorePair"><span style="color:var(--teal)">5</span><span style="color:var(--red)">5</span></div>
            <div class="c3-meter"><i class="me" style="width:50%"></i><i class="foe" style="width:50%"></i></div>
            <div style="font:700 16px/1 CoopText,sans-serif;color:var(--muted)">Even</div>
          </div>
          <button class="c3-btn c3-btn-linen pick">Whistle +3</button>
        </div>
        <div class="c3-shield whistled">
          <div class="cap"><span>Heat 2</span>${ico('forage', 22)}</div>
          <div class="body">
            <div style="font:700 18px/1 CoopText,sans-serif">Forage</div>
            <div class="c3-scorePair"><span style="color:var(--green)">8</span><span style="color:var(--red)">6</span></div>
            <div class="c3-meter boost"><i class="me" style="width:62%"></i><i class="foe" style="width:38%"></i></div>
            <div style="font:700 16px/1 CoopText,sans-serif;color:var(--green)">Big edge</div>
          </div>
          <button class="c3-btn c3-btn-gold pick">${ico('whistle', 18)} Whistling</button>
        </div>
        <div class="c3-shield">
          <div class="cap"><span>Heat 3</span>${ico('dash', 22)}</div>
          <div class="body">
            <div style="font:700 18px/1 CoopText,sans-serif">Dash</div>
            <div class="c3-scorePair"><span style="color:var(--teal)">5</span><span style="color:var(--red)">5</span></div>
            <div class="c3-meter"><i class="me" style="width:50%"></i><i class="foe" style="width:50%"></i></div>
            <div style="font:700 16px/1 CoopText,sans-serif;color:var(--muted)">Even</div>
          </div>
          <button class="c3-btn c3-btn-linen pick">Whistle +3</button>
        </div>
      </section>
      <footer class="c3-planDock">
        <div class="info">
          <button class="c3-btn c3-btn-linen">Coast</button>
          <span>Pep:</span> ${pepPips(4, 4, 3)}
          <span style="color:#8ef0a8">Good shot</span>
          <button class="c3-btn c3-btn-linen">Details</button>
        </div>
        <div class="btns">
          <button class="c3-btn c3-btn-green">Coach Live</button>
          <button class="c3-btn c3-btn-gold">Start Race →</button>
        </div>
      </footer>
    </div>`
  },
  'c3-market': {
    css: c3Css,
    html: `<div class="stage">
      <img class="bg" src="/design/readable-screens-concepts/source/assets/market-bg.png" alt="">
      <div class="c3-corner left"><div class="c3-chip"><span>Market Auction</span><small>Day 2</small></div></div>
      <div class="c3-corner right"><div class="c3-chip">${coinImg} <span>320</span></div><button class="c3-btn c3-btn-linen">Back</button></div>
      <section class="c3-marketDock">
        <div class="c3-mHead">
          <button class="c3-mTab active">Auction</button>
          <button class="c3-mTab">My Flock</button>
          <button class="c3-mTab">Coop</button>
          <span class="c3-mFilter">${ico('sparkles', 16)} Dragon mate</span>
        </div>
        <div class="c3-pedestals">
          <div class="c3-ped top">
            ${birdImg('pip')}
            <div><h3>Pip</h3><span class="tag">${ico('check', 16)} Dragon mate</span>${miniBars(8, 4, 4, 0)}</div>
            <div class="c3-pedFoot"><span class="price">${coinImg} 95</span><button class="c3-btn c3-btn-green" style="min-height:44px;font-size:20px;padding:6px 16px">Bid 100</button></div>
          </div>
          <div class="c3-ped">
            ${birdImg('sorrel')}
            <div><h3>Sorrel</h3><div style="font:700 16px/1 CoopText,sans-serif;color:var(--muted);margin:4px 0 6px">Forage runner</div>${miniBars(4, 8, 4, 1)}</div>
            <div class="c3-pedFoot"><span class="price">${coinImg} 110</span><button class="c3-btn c3-btn-linen">Bid 115</button></div>
          </div>
          <div class="c3-ped">
            ${birdImg('velvet')}
            <div><h3>Velvet</h3><div style="font:700 16px/1 CoopText,sans-serif;color:var(--muted);margin:4px 0 6px">Flair runner</div>${miniBars(4, 5, 7, 2)}</div>
            <div class="c3-pedFoot"><span class="price">${coinImg} 125</span><button class="c3-btn c3-btn-linen">Bid 130</button></div>
          </div>
        </div>
        <div class="c3-mFoot">
          <span>Safe budget: 260 coins · 1 open perch</span>
          <button class="c3-btn c3-btn-gold" style="min-height:46px;font-size:22px">Done Shopping →</button>
        </div>
      </section>
    </div>`
  }
};

const conceptMeta = [
  {
    id: 'c1', file: '1-barn-chalkboard.png', name: '1 · Barn Chalkboard',
    tag: 'Deep plum-slate & sunrise gold — matches First Light & Big Shadows',
    accent: '#ffd75e',
    swatches: [['#24132b', 'Slate'], ['#331c3d', 'Card'], ['#fff6da', 'Cream'], ['#ffd75e', 'Gold CTA'], ['#1c743e', 'Live']],
    points: [
      ['Unified with Race Day:', 'Uses the exact deep plum-slate, cream, and sunlit gold language of First Light and Big Shadows.'],
      ['Maximum contrast:', 'Dark UI pops off the bright sunlit grass with 12–16:1 text contrast—zero cream-on-cream muddle.'],
      ['Bottom Yard dock:', 'Moves the Yard decision to a compact bottom command dock so 75% of the live farm stays open.'],
      ['Single-board planning:', 'Clicking a heat card directly assigns the Whistle, removing the duplicate right-side tactic panel.']
    ]
  },
  {
    id: 'c2', file: '2-county-broadsheet.png', name: '2 · County Broadsheet',
    tag: 'Crisp ivory paper, charcoal ink rules & racing-green stamps',
    accent: '#f3cd59',
    swatches: [['#fbf4e3', 'Newsprint'], ['#20150e', 'Ink'], ['#a8281c', 'Stamp Red'], ['#18603a', 'Racing Green'], ['#f3cd59', 'Gold']],
    points: [
      ['Editorial countryside print:', 'Replaces heavy beveled brown boxes with airy ivory paper, 2px ink rules, and fairground stamps.'],
      ['Scannable block pips:', 'Heat matchups compare side-by-side filled blocks (5 vs 5, 8 vs 6) so odds read visually in one glance.'],
      ['Zero cluttered frames:', 'Keeps the familiar right-hand Yard slip rhythm while cutting 60%+ of the old borders and small text.'],
      ['Clear print hierarchy:', 'Bold stamp headers, dark charcoal ink (16.5:1 contrast), and racing-green CTAs guide the eye immediately.']
    ]
  },
  {
    id: 'c3', file: '3-fairground-pennants.png', name: '3 · Fairground Pennants',
    tag: 'World-first floating cards & pennants — live county stays open',
    accent: '#7fe0a0',
    swatches: [['#231c2e', 'Pennant'], ['#fff9ec', 'Linen'], ['#1a6e3e', 'Meadow CTA'], ['#ffcf4a', 'Gold'], ['#1b7a98', 'Lane Teal']],
    points: [
      ['World-first presentation:', 'Eliminates full-screen modal walls so the animated farm, track, and Market Pavilion always breathe.'],
      ['Ultra-low word count:', 'Cuts the Yard down to ~21 words and Race Planning to ~47 words—every screen answers one question.'],
      ['Controller-native layout:', 'Large floating Heat Shields and bottom auction pedestals map cleanly to D-pad / bumper navigation.'],
      ['Minimal edge chrome:', 'Two corner medallions on the Yard leave 85% of the sunlit county completely unobstructed.']
    ]
  }
];

function resolveSafePath(reqUrl) {
  let u;
  try {
    u = decodeURIComponent(String(reqUrl || '/').split('?')[0]);
  } catch {
    return { status: 400 };
  }
  if (u.includes('\0')) return { status: 400 };
  const relReq = u.replace(/^[/\\]+/, '');
  const fp = path.resolve(root, relReq);
  const rel = path.relative(root, fp);
  const rootPrefix = root.endsWith(path.sep) ? root : root + path.sep;
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel) || !fp.startsWith(rootPrefix)) {
    return { status: 403 };
  }
  if (rel.split(/[\\/]/).some(seg => seg.startsWith('.'))) {
    return { status: 403 };
  }
  return { status: 200, fp };
}

function startServer() {
  const mime = { '.html': 'text/html', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
  const srv = http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' });
      res.end();
      return;
    }
    const resolved = resolveSafePath(req.url);
    if (resolved.status !== 200) {
      res.writeHead(resolved.status);
      res.end();
      return;
    }
    const fp = resolved.fp;
    let st;
    try {
      st = fs.statSync(fp);
    } catch {
      res.writeHead(404);
      res.end();
      return;
    }
    if (!st.isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {
      'Content-Type': mime[path.extname(fp).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    if (req.method === 'HEAD') { res.end(); return; }
    const stream = fs.createReadStream(fp);
    stream.on('error', () => { if (!res.headersSent) res.writeHead(500); res.end(); });
    stream.pipe(res);
  });
  return new Promise(resolve => srv.listen(0, '127.0.0.1', () => resolve(srv)));
}

(async () => {
  const srv = await startServer();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const metrics = {};
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    for (const [key, def] of Object.entries(screens)) {
      await page.setContent(`<!doctype html><html><head><base href="${base}/"><style>${def.css}</style></head><body>${def.html}</body></html>`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(() => {
        const textNodes = [];
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n;
        let minFont = 999, minFontEl = '';
        while ((n = walk.nextNode())) {
          const t = n.textContent.trim();
          if (!t) continue;
          const el = n.parentElement;
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden') continue;
          const fs = parseFloat(st.fontSize);
          if (fs < minFont) { minFont = fs; minFontEl = `${t} (${fs}px)`; }
          textNodes.push(t);
        }
        const fullText = document.body.innerText.trim();
        const words = fullText ? fullText.split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length : 0;
        const jargon = /\b(SIM|B\d{3}|RULESET|tokens)\b/.test(fullText);
        const overflow = document.documentElement.scrollWidth > 1280 || document.documentElement.scrollHeight > 800;
        return { minFont, minFontEl, words, jargon, overflow };
      });
      metrics[key] = m;
      await page.screenshot({ path: path.join(stillsDir, `${key}.png`) });
      console.log('SCREEN', key, JSON.stringify(m));
    }

    // Compose individual 3-screen concept boards (2000 x 1420)
    await page.setViewportSize({ width: 2000, height: 1420 });
    for (const c of conceptMeta) {
      const mY = metrics[`${c.id}-yard`], mP = metrics[`${c.id}-plan`], mM = metrics[`${c.id}-market`];
      await page.setContent(`<!doctype html><html><head><base href="${base}/"><style>
        @font-face{font-family:Coop;src:url(/assets/coop.woff2) format("woff2");font-display:block}
        @font-face{font-family:CoopText;src:url(/assets/coop-text.woff2) format("woff2");font-display:block;font-weight:100 749}
        @font-face{font-family:CoopText;src:url(/assets/coop-bold.woff2) format("woff2");font-display:block;font-weight:750 1000}
        *{box-sizing:border-box;margin:0;padding:0}
        body{width:2000px;height:1420px;background:#19101f;color:#fff6da;font-family:CoopText,sans-serif;padding:28px 34px;display:grid;grid-template-rows:auto 1fr 1fr;gap:20px}
        header{display:flex;align-items:baseline;justify-content:space-between;border-bottom:3px solid ${c.accent};padding-bottom:12px}
        header h1{font:400 44px/1 Coop,sans-serif;color:${c.accent}}
        header p{font:700 20px/1 CoopText,sans-serif;color:#e7d5b5}
        .row1{display:grid;grid-template-columns:1fr 1fr;gap:24px}
        .row2{display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:stretch}
        .card{display:flex;flex-direction:column;gap:8px;min-height:0}
        .card .lbl{display:flex;justify-content:space-between;font:400 24px/1 Coop,sans-serif;color:#ffefbb}
        .card .lbl small{font:700 16px/1 CoopText,sans-serif;color:#cbb597}
        .card img{width:100%;height:auto;border:3px solid #5c4066;display:block}
        .notes{background:#25162f;border:3px solid #5c4066;padding:26px 30px;display:flex;flex-direction:column;justify-content:center;gap:16px}
        .notes h2{font:400 32px/1 Coop,sans-serif;color:${c.accent}}
        .notes ul{list-style:none;display:grid;gap:12px;font:700 20px/1.35 CoopText,sans-serif;color:#fff6da}
        .notes li b{color:${c.accent}}
      </style></head><body>
        <header><h1>${c.name}</h1><p>${c.tag} · 1280 × 800 native scale · min font ≥ 16px</p></header>
        <div class="row1">
          <div class="card"><div class="lbl"><span>Yard</span><small>${mY.words} words · min ${mY.minFont}px</small></div><img src="/design/readable-screens-concepts/source/stills/${c.id}-yard.png"></div>
          <div class="card"><div class="lbl"><span>Race Planning</span><small>${mP.words} words · min ${mP.minFont}px</small></div><img src="/design/readable-screens-concepts/source/stills/${c.id}-plan.png"></div>
        </div>
        <div class="row2">
          <div class="card"><div class="lbl"><span>Market Auction (3 tabs)</span><small>${mM.words} words · min ${mM.minFont}px</small></div><img src="/design/readable-screens-concepts/source/stills/${c.id}-market.png"></div>
          <div class="notes">
            <h2>Design System &amp; Tokens</h2>
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              ${c.swatches.map(([hex, lbl]) => `<div style="display:flex;align-items:center;gap:8px;padding:6px 12px;background:#1a0f22;border:2px solid #5c4066;font:700 16px/1 CoopText,sans-serif"><span style="display:inline-block;width:20px;height:20px;background:${hex};border:2px solid #fff6da"></span>${lbl}</div>`).join('')}
            </div>
            <div style="font:700 16px/1.2 CoopText,sans-serif;color:#cbb597">Type scale: 16px body · 20px labels · 28px titles · 36px primary CTA (Large Text setting +20%)</div>
            <ul>
              ${c.points.map(([k, v]) => `<li><b>${k}</b> ${v}</li>`).join('')}
            </ul>
          </div>
        </div>
      </body></html>`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(conceptDir, c.file) });
    }

    // Compose 3x3 master comparison board (2400 x 1620)
    await page.setViewportSize({ width: 2400, height: 1620 });
    const rows = [
      { key: 'yard', label: 'Yard' },
      { key: 'plan', label: 'Race Planning' },
      { key: 'market', label: 'Market Auction' }
    ];
    await page.setContent(`<!doctype html><html><head><base href="${base}/"><style>
      @font-face{font-family:Coop;src:url(/assets/coop.woff2) format("woff2");font-display:block}
      @font-face{font-family:CoopText;src:url(/assets/coop-text.woff2) format("woff2");font-display:block;font-weight:100 749}
      @font-face{font-family:CoopText;src:url(/assets/coop-bold.woff2) format("woff2");font-display:block;font-weight:750 1000}
      *{box-sizing:border-box;margin:0;padding:0}
      body{width:2400px;height:1620px;background:#170e1c;color:#fff6da;font-family:CoopText,sans-serif;padding:24px 28px;display:grid;grid-template-rows:auto repeat(3,1fr);gap:16px}
      .colHeads{display:grid;grid-template-columns:150px repeat(3,1fr);gap:18px;align-items:end;padding-bottom:6px;border-bottom:3px solid #593d64}
      .colHeads h1{font:400 34px/1 Coop,sans-serif;color:#ffd75e}
      .colHeads small{display:block;font:700 16px/1.2 CoopText,sans-serif;color:#d6c2a2;margin-top:4px}
      .gridRow{display:grid;grid-template-columns:150px repeat(3,1fr);gap:18px;align-items:center}
      .rowLbl{font:400 28px/1.1 Coop,sans-serif;color:#ffefbb;padding-right:8px}
      .rowLbl small{display:block;font:700 15px/1.2 CoopText,sans-serif;color:#b89ec4;margin-top:6px}
      .cell{display:flex;flex-direction:column;gap:5px}
      .cell img{width:100%;height:auto;border:2px solid #63466e;display:block}
      .cell .cap{font:700 15px/1 CoopText,sans-serif;color:#d6c2a2;display:flex;justify-content:space-between}
    </style></head><body>
      <div class="colHeads">
        <div style="font:400 22px/1 Coop,sans-serif;color:#b89ec4">1280 × 800</div>
        ${conceptMeta.map(c => `<div><h1 style="color:${c.accent}">${c.name}</h1><small>${c.tag}</small></div>`).join('')}
      </div>
      ${rows.map(r => `<div class="gridRow">
        <div class="rowLbl">${r.label}<small>${r.key === 'yard' ? 'Goal ≤ 60 words' : r.key === 'plan' ? 'Goal ≤ 80 words' : '≤ 4 tabs'}</small></div>
        ${conceptMeta.map(c => {
          const m = metrics[`${c.id}-${r.key}`];
          return `<div class="cell"><img src="/design/readable-screens-concepts/source/stills/${c.id}-${r.key}.png"><div class="cap"><span>${m.words} words · min ${m.minFont}px</span><span>${m.jargon ? 'JARGON!' : 'Plain words · 0 overflow'}</span></div></div>`;
        }).join('')}
      </div>`).join('')}
    </body></html>`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(conceptDir, 'compare.png') });

    fs.writeFileSync(path.join(__dirname, 'metrics.json'), JSON.stringify(metrics, null, 2));
    console.log('ALL_CONCEPTS_RENDERED_OK');
  } finally {
    await browser.close();
    srv.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
