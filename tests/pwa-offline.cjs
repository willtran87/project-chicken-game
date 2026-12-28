// Run: node tests/pwa-offline.cjs
// Verifies Chicken-League-Pages.zip two-tier offline service worker, manifest, syntax,
// exact versioned asset coverage, and CACHE_AUDIO / AUDIO_CACHED messaging contract.
'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const zipPath = path.join(root, 'Chicken-League-Pages.zip');
assert.ok(fs.existsSync(zipPath), `Missing archive: ${zipPath}`);

function readZipSummary() {
  const py = [
    'import json, sys, zipfile',
    'p = sys.argv[1]',
    'with zipfile.ZipFile(p) as z:',
    '    bad = z.testzip()',
    '    names = z.namelist()',
    '    out = {',
    '        "bad": bad,',
    '        "names": names,',
    '        "index": z.read("index.html").decode("utf-8"),',
    '        "manifest": z.read("manifest.webmanifest").decode("utf-8"),',
    '        "sw": z.read("sw.js").decode("utf-8"),',
    '        "runtime": z.read("game/league.js").decode("utf-8"),',
    '        "styles": z.read("game/league.css").decode("utf-8"),',
    '    }',
    'print(json.dumps(out))',
  ].join('\n');
  for (const bin of ['python', 'python3']) {
    try {
      const raw = execFileSync(bin, ['-', zipPath], { input: py, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
      return JSON.parse(raw);
    } catch (err) {
      if (err && err.code === 'ENOENT') continue;
      throw err;
    }
  }
  throw new Error('Python interpreter not found');
}

const zip = readZipSummary();
assert.equal(zip.bad, null, `ZIP integrity check failed on entry: ${zip.bad}`);

const nameSet = new Set(zip.names);
for (const req of ['index.html', '.nojekyll', 'manifest.webmanifest', 'sw.js']) {
  assert.ok(nameSet.has(req), `ZIP missing required file: ${req}`);
}

// 1. Validate manifest.webmanifest branding & icon ref
const manifest = JSON.parse(zip.manifest);
assert.equal(manifest.name, 'Chicken League', 'manifest name must be "Chicken League"');
assert.equal(manifest.short_name, 'Chicken League', 'manifest short_name must be "Chicken League"');
assert.equal(manifest.start_url, './', 'manifest start_url must be "./"');
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 1, 'manifest must define icon');
for (const icon of manifest.icons) {
  const target = icon.src.replace(/^\.\//, '').split('?')[0].split('#')[0];
  assert.ok(nameSet.has(target), `manifest icon missing from ZIP: ${icon.src}`);
}

// 2. Validate packaged index.html manifest link & http-only SW registration
assert.ok(zip.index.includes('<link rel="manifest" href="./manifest.webmanifest">'), 'packaged index.html missing manifest link');
assert.ok(zip.index.includes("location.protocol.startsWith('http')") && zip.index.includes("serviceWorker.register('./sw.js')"), 'packaged index.html missing http-guarded SW registration');

// 3. Check the bundled order against the source and syntax across file boundaries.
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const [ext, text] of [['js', zip.runtime], ['css', zip.styles]]) {
  const expected = [...source.matchAll(/(?:src|href)="\.\/(game\/[\w.-]+\.(?:js|css))"/g)]
    .map(m => m[1]).filter(f => f.endsWith('.' + ext) && f !== 'game/olympic-foley.js');
  const actual = [...text.matchAll(/^\/\* (game\/[\w.-]+) \*\/$/gm)].map(m => m[1]);
  assert.deepEqual(actual, expected, 'Preserve source order in packaged ' + ext);
}
assert.ok(!zip.runtime.includes('globalThis.CTL.olympicFoley={'), 'Keep sample data outside the launch bundle');
const bank = zip.index.match(/<meta name="league-foley" content="([^"]+)">/);
assert.ok(bank && /^\.\/game\/olympic-foley\.js\?v=/.test(bank[1]));
const tmpFile = path.join(os.tmpdir(), `ctl-sw-check-${process.pid}.js`);
try {
  for (const script of [zip.sw, zip.runtime]) {
    fs.writeFileSync(tmpFile, script, 'utf8');
    execFileSync(process.execPath, ['--check', tmpFile], { stdio: 'pipe' });
  }
} finally {
  if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
}

// 4. Parse CACHE, CORE_ASSETS, AUDIO_ASSETS and validate strict two-tier coverage
const cacheMatch = zip.sw.match(/const CACHE = '(ctl-pages-[0-9a-f]{12})';/);
assert.ok(cacheMatch, 'sw.js missing versioned CACHE name ctl-pages-<12hex>');
const cacheName = cacheMatch[1];
const storeName = '/league/:' + cacheName;

const coreMatch = zip.sw.match(/const CORE_ASSETS = (\[[\s\S]*?\]);/);
const audioMatch = zip.sw.match(/const AUDIO_ASSETS = (\[[\s\S]*?\]);/);
assert.ok(coreMatch, 'sw.js missing CORE_ASSETS array');
assert.ok(audioMatch, 'sw.js missing AUDIO_ASSETS array');
assert.ok(zip.sw.includes('CACHE_AUDIO'), 'sw.js missing CACHE_AUDIO handler');
assert.ok(zip.sw.includes('AUDIO_CACHED'), 'sw.js missing AUDIO_CACHED reply');
assert.ok(zip.sw.includes('event.source') && zip.sw.includes('postMessage'), 'sw.js missing source.postMessage reply');

const coreAssets = JSON.parse(coreMatch[1]);
const audioAssets = JSON.parse(audioMatch[1]);
const coreSet = new Set(coreAssets);
const audioSet = new Set(audioAssets);

assert.equal(coreSet.size, coreAssets.length, 'CORE_ASSETS contains duplicates');
assert.equal(audioSet.size, audioAssets.length, 'AUDIO_ASSETS contains duplicates');
assert.ok(coreSet.has('./'), 'CORE_ASSETS must include "./"');
assert.ok(coreSet.has('./index.html'), 'CORE_ASSETS must include "./index.html"');
assert.ok(coreSet.has('./manifest.webmanifest'), 'CORE_ASSETS must include "./manifest.webmanifest"');
assert.ok(coreSet.has(bank[1]), 'The deferred bank must be available offline');

// Zero MP3s in CORE_ASSETS, only MP3s in AUDIO_ASSETS
for (const a of coreAssets) {
  assert.ok(!a.split('?')[0].toLowerCase().endsWith('.mp3'), `CORE_ASSETS must not include MP3: ${a}`);
  assert.ok(a !== './.nojekyll' && a !== './sw.js', `CORE_ASSETS must exclude ${a}`);
}
for (const a of audioAssets) {
  assert.ok(a.split('?')[0].toLowerCase().endsWith('.mp3'), `AUDIO_ASSETS must only include MP3: ${a}`);
  assert.ok(!coreSet.has(a), `Asset duplicated in CORE_ASSETS and AUDIO_ASSETS: ${a}`);
}

const stripUrl = u => u.replace(/^\.\//, '').split('?')[0].split('#')[0];
const covered = new Set();
for (const a of [...coreAssets, ...audioAssets]) {
  if (a === './') continue;
  const target = stripUrl(a);
  assert.ok(nameSet.has(target), `sw.js lists missing file: ${a} -> ${target}`);
  covered.add(target);
}

const expectedFiles = new Set(zip.names.filter(n => n !== '.nojekyll' && n !== 'sw.js'));
const missingFromSw = [...expectedFiles].filter(n => !covered.has(n));
const extraInSw = [...covered].filter(n => !expectedFiles.has(n));
assert.deepEqual(missingFromSw, [], `Files missing from CORE_ASSETS U AUDIO_ASSETS: ${missingFromSw.join(', ')}`);
assert.deepEqual(extraInSw, [], `Unexpected extra files in sw.js: ${extraInSw.join(', ')}`);

const zipMp3s = zip.names.filter(n => n.toLowerCase().endsWith('.mp3')).sort();
const swMp3s = audioAssets.map(stripUrl).sort();
assert.deepEqual(swMp3s, zipMp3s, 'AUDIO_ASSETS must contain every MP3 file in the ZIP');

// 5. Verify every relative ref in packaged index.html matches exact URL in CORE_ASSETS or AUDIO_ASSETS
const allExact = new Set([...coreAssets, ...audioAssets]);
const indexRefs = [...zip.index.matchAll(/(?:src|href)="(\.[^"]+)"/g)].map(m => m[1]);
assert.ok(indexRefs.length > 0, 'Expected relative refs in packaged index.html');
for (const ref of indexRefs) {
  assert.ok(allExact.has(ref), `Packaged index.html ref not matched verbatim in sw.js: ${ref}`);
}

// 6. Verify CACHE_AUDIO message handler behavior in a lightweight VM sandbox
async function testCacheAudioMessage() {
  const listeners = {};
  const stored = new Map();
  const broadcasted = [];
  let fetched = 0;

  const mockCache = {
    addAll: async list => { for (const k of list) stored.set(k, { status: 200 }); },
    match: async req => stored.get(typeof req === 'string' ? req : req.url) || null,
    put: async (req, res) => { stored.set(typeof req === 'string' ? req : req.url, res); },
  };
  const sandbox = {
    URL,
    Promise,
    caches: {
      open: async name => { assert.equal(name, storeName); return mockCache; },
      keys: async () => [storeName, '/league/:ctl-pages-000000000000', '/other/:ctl-pages-000000000000', 'other-cache'],
      delete: async key => key === 'ctl-pages-000000000000',
      match: async req => mockCache.match(req),
    },
    fetch: async () => {
      fetched++;
      return { status: 200, ok: true, type: 'basic', clone() { return this; } };
    },
    self: {
      registration: { scope: 'https://example.test/league/' },
      location: { origin: 'https://example.test' },
      addEventListener: (type, fn) => { listeners[type] = fn; },
      skipWaiting: async () => { throw Error('An update must wait for open games'); },
      clients: {
        claim: async () => {},
        matchAll: async () => [{ postMessage: msg => broadcasted.push(JSON.parse(JSON.stringify(msg))) }],
      },
    },
  };
  vm.runInNewContext(zip.sw, sandbox, { filename: 'sw.js' });

  for (const type of ['install', 'activate', 'fetch', 'message']) {
    assert.equal(typeof listeners[type], 'function', `sw.js missing ${type} listener`);
  }

  // Test install only precaches CORE_ASSETS (zero MP3s)
  let installP;
  listeners.install({ waitUntil: p => { installP = p; } });
  await installP;
  assert.equal(stored.size, coreAssets.length, 'install must precache exactly CORE_ASSETS');
  for (const key of stored.keys()) {
    assert.ok(!key.toLowerCase().endsWith('.mp3'), `install must not precache MP3: ${key}`);
  }

  // Test activate cleans old ctl-pages-* caches only
  let activateP;
  const deleted = [];
  sandbox.caches.delete = async key => { deleted.push(key); return true; };
  listeners.activate({ waitUntil: p => { activateP = p; } });
  await activateP;
  assert.deepEqual(deleted, ['/league/:ctl-pages-000000000000'], 'activate must respect the game scope');

  // Test CACHE_AUDIO with event.source
  const sourceReplies = [];
  let msgP1;
  listeners.message({
    data: { type: 'CACHE_AUDIO' },
    source: { postMessage: msg => sourceReplies.push(JSON.parse(JSON.stringify(msg))) },
    waitUntil: p => { msgP1 = p; },
  });
  await msgP1;
  assert.equal(fetched, audioAssets.length, 'CACHE_AUDIO should fetch every uncached MP3 once');
  assert.deepEqual(sourceReplies, [{ type: 'AUDIO_CACHED', cached: audioAssets.length, total: audioAssets.length }]);

  // Test CACHE_AUDIO second run hits cache (0 new fetches) and broadcasts when source is absent
  let msgP2;
  listeners.message({
    data: { type: 'CACHE_AUDIO' },
    source: null,
    waitUntil: p => { msgP2 = p; },
  });
  await msgP2;
  assert.equal(fetched, audioAssets.length, 'Second CACHE_AUDIO must reuse cached MP3s without refetching');
  assert.deepEqual(broadcasted, [{ type: 'AUDIO_CACHED', cached: audioAssets.length, total: audioAssets.length }]);
}

testCacheAudioMessage().then(() => {
  console.log('PASS pwa-offline:', JSON.stringify({
    zipFiles: zip.names.length,
    cache: cacheName,
    coreAssets: coreAssets.length,
    audioAssets: audioAssets.length,
    indexRefsMatched: indexRefs.length,
    manifestName: manifest.name,
  }));
}).catch(err => {
  console.error(err);
  process.exitCode = 1;
});
