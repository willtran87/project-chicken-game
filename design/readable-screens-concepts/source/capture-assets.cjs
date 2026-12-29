// Captures clean 1280x800 game backdrops and real 3D bird portraits/icons from a local static server.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..', '..');
const outDir = path.join(__dirname, 'assets');
fs.mkdirSync(outDir, { recursive: true });

function resolveSafePath(reqUrl) {
  let u;
  try {
    u = decodeURIComponent(String(reqUrl || '/').split('?')[0]);
  } catch {
    return { status: 400 };
  }
  if (u.includes('\0')) return { status: 400 };
  const relReq = (u === '/' ? 'index.html' : u).replace(/^[/\\]+/, '');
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
  const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.json': 'application/json' };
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
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(20000);
    await page.goto(url + '#/play');
    await page.waitForFunction(() => window.CTL?.ui?.s && !CTL.ui.busy && document.querySelector('#terrain')?.width > 0);
    await page.waitForTimeout(450);

    // 1. Clean Yard backdrop (hide HUD, ticket, dock, yard tools, coach; keep pasture birds visible!)
    await page.evaluate(() => {
      for (const sel of ['.gameHud', '.ticket', '.yardTools', '.yardCoach', '.gameDock', '.mapPrompt']) {
        document.querySelectorAll(sel).forEach(el => { el.dataset.prevVis = el.style.visibility; el.style.visibility = 'hidden'; });
      }
    });
    await page.screenshot({ path: path.join(outDir, 'yard-bg.png') });
    await page.evaluate(() => {
      for (const sel of ['.gameHud', '.ticket', '.yardTools', '.yardCoach', '.gameDock', '.mapPrompt']) {
        document.querySelectorAll(sel).forEach(el => { el.style.visibility = el.dataset.prevVis || ''; });
      }
    });

    // 2. Clean Market backdrop
    await page.goto(url + '#/market');
    await page.waitForFunction(() => window.CTL?.ui?.s && !CTL.ui.busy && CTL.ui.tab === 'market');
    await page.waitForTimeout(550);
    await page.evaluate(() => {
      for (const sel of ['.gameHud', '#counter', '.villageBar', '.gameDock', '.mapPrompt']) {
        document.querySelectorAll(sel).forEach(el => { el.dataset.prevVis = el.style.visibility; el.style.visibility = 'hidden'; });
      }
      document.querySelectorAll('#objects .siteSign, #objects .landmark, #objects .mapPin, #objects .visitor').forEach(el => {
        el.dataset.prevVis = el.style.visibility; el.style.visibility = 'hidden';
      });
    });
    await page.screenshot({ path: path.join(outDir, 'market-bg.png') });

    // 3. Clean County/Track backdrop (go to league or match background)
    await page.goto(url + '#/play');
    await page.waitForFunction(() => window.CTL?.ui?.s && !CTL.ui.busy);
    await page.locator('[data-do="lock"]:visible').first().click();
    await page.waitForFunction(() => CTL.ui.s.phase === 'lineup' && !CTL.ui.busy);
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      for (const sel of ['.gameHud', 'main.frame', '.gameDock', '.mapPrompt']) {
        document.querySelectorAll(sel).forEach(el => { el.dataset.prevVis = el.style.visibility; el.style.visibility = 'hidden'; });
      }
      document.querySelectorAll('#objects button').forEach(el => {
        el.dataset.prevVis = el.style.visibility; el.style.visibility = 'hidden';
      });
    });
    await page.screenshot({ path: path.join(outDir, 'track-bg.png') });

    // 4. Extract real chicken portraits (data URLs) + real pixel SVG icons + coin data URL
    const exported = await page.evaluate(() => {
      const C = CTL, U = C.ui, s = U.s;
      const mabel = s.birds[1];
      const barnaby = s.birds[2];
      // Find a nice rival hen/rooster and 3 varied market birds (including a Dragon or Frost if available, else synthetic look)
      const all = Object.values(s.birds).filter(b => b && b.id > 2);
      const dahlia = all.find(b => b.sex === 'F' && b.colour !== mabel.colour) || all[0];
      const pip = { ...mabel, id: 901, name: 'Pip', breed: 1, plume: 0, sex: 'F', base: [7, 4, 4], drill: [1, 0, 0], scarf: 3 };
      const sorrel = { ...barnaby, id: 902, name: 'Sorrel', breed: 2, plume: 1, sex: 'M', base: [4, 7, 4], drill: [0, 1, 0], scarf: 5 };
      const velvet = { ...dahlia, id: 903, name: 'Velvet', breed: 3, plume: 0, sex: 'F', base: [4, 5, 6], drill: [0, 0, 1], scarf: 6 };

      const getImg = b => {
        const div = document.createElement('div');
        div.innerHTML = C.chicken(b);
        const img = div.querySelector('img');
        return img ? img.src : '';
      };

      const style = getComputedStyle(document.documentElement);
      const moneyBg = style.getPropertyValue('--money').trim();
      const moneyMatch = moneyBg.match(/url\(["']?(data:[^"')]+)["']?\)/);

      return {
        birds: {
          mabel: getImg(mabel),
          barnaby: getImg(barnaby),
          dahlia: getImg(dahlia),
          pip: getImg(pip),
          sorrel: getImg(sorrel),
          velvet: getImg(velvet),
        },
        icons: {
          dash: U.skillIcon(0, 22),
          forage: U.skillIcon(1, 22),
          flair: U.skillIcon(2, 22),
          sun: U.icon('sun', 20),
          cloud: U.icon('cloud-rain', 20),
          whistle: U.icon('megaphone', 20),
          trophy: U.icon('trophy', 20),
          book: U.icon('book-open', 20),
          map: U.icon('map', 20),
          sparkles: U.icon('sparkles', 20),
          check: U.icon('check', 18),
          coin: moneyMatch ? moneyMatch[1] : '',
        }
      };
    });

    for (const [name, dataUrl] of Object.entries(exported.birds)) {
      if (dataUrl && dataUrl.startsWith('data:image/png;base64,')) {
        fs.writeFileSync(path.join(outDir, `bird-${name}.png`), Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64'));
      }
    }
    if (exported.icons.coin && exported.icons.coin.startsWith('data:image/png;base64,')) {
      fs.writeFileSync(path.join(outDir, 'coin.png'), Buffer.from(exported.icons.coin.slice('data:image/png;base64,'.length), 'base64'));
    }
    fs.writeFileSync(path.join(outDir, 'icons.json'), JSON.stringify(exported.icons, null, 2));
    console.log('CAPTURED_OK', Object.keys(exported.birds).length, 'birds');
  } finally {
    await browser.close();
    srv.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
