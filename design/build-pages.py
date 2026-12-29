"""Build a static Pages archive from the runtime only. Run with Python 3."""
from hashlib import sha256
import json
import sys
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
entries = [root / 'index.html', root / '.nojekyll']
entries.extend(sorted(p for p in (root / 'game').iterdir() if p.suffix in {'.js', '.css'} and p.is_file()))
# Bundle the generated county, original typefaces, opening track and seal used in play. Older reference
# artwork, fonts and their notices stay together in the project.
entries.extend(root / 'assets' / name for name in ('county.png', 'landmarks.png', 'isles.png', 'cover.png', 'spectators.png', 'mark.svg', 'coop.woff2', 'coop-text.woff2', 'coop-bold.woff2', 'first-flight.mp3'))
# Package all 15 hour-lit county, landmark roof and island WebP sheets for on-demand SW caching.
scene_sheets = {
    f'assets/{kind}-{hour}.webp'
    for kind in ('county', 'landmarks', 'isles')
    for hour in ('dawn', 'gold', 'dusk', 'rain', 'night')
}
entries.extend(root / name for name in sorted(scene_sheets))
# Keep each location's music and ambience in the same offline cache as the game.
for scene in ('title', 'yard', 'match', 'race', 'market', 'nest', 'league', 'club', 'grounds'):
    entries.extend(root / 'assets' / f'{kind}-{scene}.mp3' for kind in ('music', 'ambience'))
# Media-only browsers use the same sounds rendered by the preview exporters.
entries.extend(sorted((root / 'assets').glob('music-game-*.mp3')))
entries.extend(sorted((root / 'assets' / 'olympics').glob('*.mp3')))
for breed in range(1, 16):
    entries.extend(root / 'assets' / f'{kind}-{breed}.mp3' for kind in ('power', 'footstep', 'hatch'))
payload = {p.relative_to(root).as_posix(): p.read_bytes() for p in entries}

# Strip developer notes that have a line to themselves, and the indentation of
# styles. Line numbers in scripts, inline notes and directives stay as they are,
# and a script with an attribution notice is left whole. A note inside a template
# would be text for the player, so nothing is taken between two backticks.
def compact_script(source):
    if any(marker in source for marker in (b'\\\n', b'\\\r', b'\xe2\x80\xa8', b'\xe2\x80\xa9')):
        return source
    if re.search(rb'copyright|licen[cs]e|@preserve', source, re.I):
        return source
    lines, quoted = [], False
    for line in source.split(b'\n'):
        if not quoted and re.match(rb'[ \t]*//(?![#@])', line):
            lines.append(b'')
            continue
        if len(re.findall(rb'(?<!\\)`', line)) % 2:
            quoted = not quoted
        lines.append(line)
    # Backticks that don't pair up mean the count can't be trusted.
    return source if quoted else b'\n'.join(lines)

def compact_style(source):
    if re.search(rb'copyright|licen[cs]e|@preserve', source, re.I):
        return source
    bare = re.sub(rb'/\*.*?\*/', b'', source, flags=re.S)
    return re.sub(rb'\s*\n\s*', b'\n', bare).strip() + b'\n'

for name in payload:
    if name.endswith('.js'):
        payload[name] = compact_script(payload[name])
    elif name.endswith('.css'):
        payload[name] = compact_style(payload[name])

manifest = {
    'name': 'Chicken League',
    'short_name': 'Chicken League',
    'start_url': './',
    'display': 'standalone',
    'background_color': '#181023',
    'theme_color': '#39251d',
    'icons': [
        {
            'src': './assets/mark.svg',
            'type': 'image/svg+xml',
            'sizes': 'any',
        }
    ],
}
payload['manifest.webmanifest'] = (json.dumps(manifest, indent=2) + '\n').encode('utf-8')

# Version the terrain, runtime scripts/styles, manifest, and service worker cache together.
# A stale background would put the buttons in the wrong place after a change to the model.
# A verified lossless encoding reduces the first terrain request. Always
# fall back to the source if the county artist has exported a newer map.
terrain = 'assets/county.png'
packed_map = root / 'design' / 'county-lossless.webp'
if (sha256(payload[terrain]).hexdigest() == '7b139c8bd821c2fbfc77e24beca9fd81ca9d33e0d5d402405b3ac3b1a8f33593'
        and packed_map.exists()
        and sha256(packed_map.read_bytes()).hexdigest() == '5f3f9ae6c3a466e80dafde3dab9ead76475d1a7fdc445b014f71630885c33356'):
    del payload[terrain]
    terrain = 'assets/county.webp'
    payload[terrain] = packed_map.read_bytes()
else:
    print('The map has changed, so this package ships the larger PNG. Save assets/county.png as'
          ' design/county-lossless.webp (lossless) and put both hashes in build-pages.py.', file=sys.stderr)
version = sha256(b'pages-bundles-v2\0' + b''.join(payload[k] for k in sorted(payload))).hexdigest()[:12]
vb = version.encode('ascii')

# Inject manifest link and service worker registration into the packaged index.html ONLY.
html = payload['index.html']
html = re.sub(rb'(\./game/[\w.-]+\.(?:js|css))"', rb'\1?v=' + vb + b'"', html)
manifest_tag = b'<link rel="manifest" href="./manifest.webmanifest">\n'
sw_tag = (
    b"<script>if('serviceWorker' in navigator&&location.protocol.startsWith('http'))"
    b"navigator.serviceWorker.register('./sw.js').catch(()=>{})</script>\n"
)
if b'rel="manifest"' not in html:
    if b'</head>' not in html:
        raise ValueError('index.html missing </head>')
    html = html.replace(b'</head>', manifest_tag + b'</head>', 1)
if b"serviceWorker.register('./sw.js')" not in html:
    if b'</body>' not in html:
        raise ValueError('index.html missing </body>')
    html = html.replace(b'</body>', sw_tag + b'</body>', 1)
payload['index.html'] = html

for file in ('index.html', 'game/county.js', 'game/county.css'):
    payload[file] = payload[file].replace(b'assets/county.png', terrain.encode() + b'?v=' + vb)
for file, name in (('ambience', 'spectators'), ('ambience', 'landmarks'), ('county', 'isles'), ('county-life', 'cover')):
    file, name = f'game/{file}.js', f'assets/{name}.png'.encode()
    payload[file] = payload[file].replace(name, name + b'?v=' + vb)

# Version all hour-lit and noon county/landmarks/isles sheets resolved by daylight.js,
# and route noon county to the lossless WebP when packed.
daylight = payload['game/daylight.js']
stamp_old = b"const stamp='';"
if stamp_old not in daylight:
    raise ValueError('game/daylight.js missing expected stamp declaration')
daylight = daylight.replace(stamp_old, b"const stamp='?v=" + vb + b"';", 1)
if terrain == 'assets/county.webp':
    sheet_old = b"const sheet=(name,hour)=>'./assets/'+name+(hour==='noon'?'.png':'-'+hour+'.webp')+stamp;"
    sheet_new = b"const sheet=(name,hour)=>'./assets/'+name+(hour==='noon'?(name==='county'?'.webp':'.png'):'-'+hour+'.webp')+stamp;"
    if sheet_old not in daylight:
        raise ValueError('game/daylight.js missing expected sheet() helper')
    daylight = daylight.replace(sheet_old, sheet_new, 1)
payload['game/daylight.js'] = daylight

# Preserve the order of classic deferred scripts and the CSS cascade. Only
# the Pages build is bundled. Relative CSS URLs still resolve under game/.
def bundle(pattern, name, tag, separator):
    files = [f.decode() for f in re.findall(pattern, payload['index.html'])]
    if not files or len(files) != len(set(files)):
        raise ValueError(f'Missing or duplicate inputs for {name}')
    payload[name] = separator.join(b'/* ' + f.encode() + b' */\n' + payload.pop(f) for f in files)
    page = re.sub(pattern, b'', payload['index.html'])
    payload['index.html'] = page.replace(b'</head>', tag + b'\n</head>', 1)

foley = b'./game/olympic-foley.js?v=' + vb
payload['index.html'] = payload['index.html'].replace(
    b'<script src="' + foley + b'" defer></script>',
    b'<meta name="league-foley" content="' + foley + b'">')
bundle(rb'<link rel="stylesheet" href="\./(game/[\w.-]+\.css)\?v=\w+">\s*',
       'game/league.css', b'<link rel="stylesheet" href="./game/league.css?v=' + vb + b'">', b'\n')
bundle(rb'<script src="\./(game/[\w.-]+\.js)\?v=\w+" defer></script>\s*',
       'game/league.js', b'<script src="./game/league.js?v=' + vb + b'" defer></script>', b'\n;\n')

# Three-tier offline caching:
# - CORE_ASSETS: precached eagerly on install (HTML, JS, CSS, fonts, noon base sheets, mark.svg, manifest).
# - SCENE_ASSETS: 15 alternate-hour WebP sheets, cached on-demand in fetch under a dedicated scoped store.
# - AUDIO_ASSETS: all MP3 files, cached on-demand in fetch and warmable via { type: 'CACHE_AUDIO' }.
# Skip .nojekyll (hidden dotfile may 404 on static hosts) and sw.js (never pin SW update script).
html_text = payload['index.html'].decode('utf-8')
versioned_game = set(re.findall(r'(\./game/[\w.-]+\.(?:js|css)\?v=' + re.escape(version) + r')', html_text))
core_assets = ['./']
scene_assets = []
audio_assets = []
for name in sorted(payload):
    if name in {'.nojekyll', 'sw.js'}:
        continue
    if name == 'index.html':
        url = './index.html'
    elif name in scene_sheets or name in (terrain, 'assets/landmarks.png', 'assets/isles.png', 'assets/cover.png', 'assets/spectators.png'):
        url = f'./{name}?v={version}'
    elif name.startswith('game/') and f'./{name}?v={version}' in versioned_game:
        url = f'./{name}?v={version}'
    else:
        url = f'./{name}'
    if name.lower().endswith('.mp3'):
        audio_assets.append(url)
    elif name in scene_sheets:
        scene_assets.append(url)
    else:
        core_assets.append(url)

sw_source = f"""/* Chicken League offline service worker (build {version}) */
'use strict';
const CACHE = 'ctl-pages-{version}';
const SCOPE = new URL(self.registration.scope);
const STORE = SCOPE.pathname + ':' + CACHE;
const SCENE_STORE = STORE + ':scenes';
const CORE_ASSETS = {json.dumps(core_assets, indent=2)};
const SCENE_ASSETS = {json.dumps(scene_assets, indent=2)};
const AUDIO_ASSETS = {json.dumps(audio_assets, indent=2)};
const MEDIA = new Set(AUDIO_ASSETS.map(path => new URL(path, SCOPE).href));
const SCENES = new Set(SCENE_ASSETS.map(path => new URL(path, SCOPE).href));
const FILES = new Set(CORE_ASSETS.map(path => new URL(path, SCOPE).href));

self.addEventListener('install', event => {{
  // Let existing games finish with the assets they opened. An update
  // activates once all tabs still using the previous version have closed.
  event.waitUntil(caches.open(STORE).then(cache => cache.addAll(CORE_ASSETS)));
}});

self.addEventListener('activate', event => {{
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith(SCOPE.pathname + ':ctl-pages-') && key !== STORE && key !== SCENE_STORE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
}});

self.addEventListener('message', event => {{
  if (!event.data || event.data.type !== 'CACHE_AUDIO') return;
  event.waitUntil((async () => {{
    const cache = await caches.open(STORE);
    let cached = 0;
    for (const asset of AUDIO_ASSETS) {{
      try {{
        const hit = await cache.match(asset);
        if (hit) {{
          cached++;
          continue;
        }}
        const res = await fetch(asset);
        if (res && res.status === 200) {{
          await cache.put(asset, res.clone());
          cached++;
        }}
      }} catch (_) {{}}
    }}
    const msg = {{ type: 'AUDIO_CACHED', cached, total: AUDIO_ASSETS.length }};
    if (event.source && typeof event.source.postMessage === 'function') {{
      event.source.postMessage(msg);
    }} else {{
      const clients = await self.clients.matchAll({{ type: 'window' }});
      for (const client of clients) client.postMessage(msg);
    }}
  }})());
}});

const WARMING_AUDIO = new Map();

// Media elements can request individual byte ranges while offline.
async function partialAudio(hit, range) {{
  if (hit.status && hit.status !== 200) return hit;
  const parts = /^bytes=([0-9]*)-([0-9]*)$/.exec(String(range || '').trim());
  if (!parts || !(parts[1] || parts[2])) return hit;
  const buf = await hit.arrayBuffer();
  const total = buf.byteLength;
  const first = parts[1] ? Number(parts[1]) : Math.max(0, total - Number(parts[2]));
  const last = parts[1] && parts[2] ? Math.min(total - 1, Number(parts[2])) : total - 1;
  if (first >= total || first > last) {{
    return new Response(null, {{status: 416, headers: {{'Content-Range': 'bytes */' + total}}}});
  }}
  const type = (hit.headers && hit.headers.get('content-type')) || 'audio/mpeg';
  return new Response(buf.slice(first, last + 1), {{status: 206, headers: {{
    'Content-Type': type,
    'Accept-Ranges': 'bytes',
    'Content-Length': String(last - first + 1),
    'Content-Range': 'bytes ' + first + '-' + last + '/' + total
  }}}});
}}

// Cache the full HTTP 200 audio file in the background when <audio> streams via Range/206.
function warmAudio(cache, href) {{
  if (WARMING_AUDIO.has(href)) return WARMING_AUDIO.get(href);
  const job = (async () => {{
    try {{
      if (await cache.match(href)) return;
      const full = await fetch(typeof Request === 'function' ? new Request(href) : href);
      if (full && full.status === 200 && full.type === 'basic') {{
        await cache.put(href, full);
      }}
    }} catch (_) {{}} finally {{
      WARMING_AUDIO.delete(href);
    }}
  }})();
  WARMING_AUDIO.set(href, job);
  return job;
}}

self.addEventListener('fetch', event => {{
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin) return;
  const entry = req.mode === 'navigate' &&
    (url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname + 'index.html');
  const audio = MEDIA.has(url.href);
  const scene = SCENES.has(url.href);
  if (!entry && !audio && !scene && !FILES.has(url.href)) return;
  let write;
  const response = (async () => {{
    const cache = await caches.open(scene ? SCENE_STORE : STORE).catch(() => null);
    const cacheKey = entry ? './' : (audio ? url.href : req);
    const hit = cache && await cache.match(cacheKey);
    const hasRange = !!(req.headers && req.headers.has && req.headers.has('range'));
    if (hit) return audio && hasRange ? partialAudio(hit, req.headers.get('range')) : hit;
    const res = await fetch(req);
    if (cache && (audio || scene)) {{
      if (res.status === 200 && res.type === 'basic') {{
        write = cache.put(cacheKey, res.clone()).catch(() => {{}});
      }} else if (audio && (hasRange || res.status === 206)) {{
        write = warmAudio(cache, url.href);
      }}
    }}
    return res;
  }})();
  event.respondWith(response);
  if (audio || scene) event.waitUntil(response.then(() => write, () => {{}}));
}});
"""
payload['sw.js'] = sw_source.encode('utf-8')

# Validate all relative references including manifest.webmanifest and sw.js.
for file, data in payload.items():
    if file.endswith(('.html', '.css', '.js')):
        text = data.decode('utf-8')
        for ref in re.findall(r'''(?:src=["']|href=["']|url\(\s*["']?)([.][^)"'\s]+)''', text):
            raw = ref.split('?')[0].split('#')[0]
            base = (root / file).parent if file.endswith('.css') else root
            target = (base / raw).resolve().relative_to(root).as_posix()
            if target not in payload:
                raise ValueError(f'Missing {ref} referenced in {file}')
        for ref in re.findall(r"""serviceWorker\.register\(\s*['"]([.][^'"]+)['"]""", text):
            raw = ref.split('?')[0].split('#')[0]
            target = (root / raw).resolve().relative_to(root).as_posix()
            if target not in payload:
                raise ValueError(f'Missing {ref} registered in {file}')
    elif file == 'manifest.webmanifest':
        m = json.loads(data.decode('utf-8'))
        start = m.get('start_url', '')
        if start not in ('./', './index.html'):
            target = (root / start.split('?')[0].split('#')[0]).resolve().relative_to(root).as_posix()
            if target not in payload:
                raise ValueError(f'Missing {start} referenced in {file}')
        for icon in m.get('icons', []):
            src = icon.get('src', '')
            target = (root / src.split('?')[0].split('#')[0]).resolve().relative_to(root).as_posix()
            if target not in payload:
                raise ValueError(f'Missing {src} referenced in {file}')

# Validate three-tier SW coverage strictly.
def strip_asset(asset_url):
    raw = asset_url.split('?')[0].split('#')[0]
    return raw[2:] if raw.startswith('./') else raw

if any(strip_asset(a).lower().endswith('.mp3') for a in core_assets):
    raise ValueError('CORE_ASSETS must not contain MP3 files')
if any(strip_asset(a) in scene_sheets for a in core_assets):
    raise ValueError('CORE_ASSETS must not contain alternate-hour scene sheets')
if any(strip_asset(a) not in scene_sheets or f'?v={version}' not in a for a in scene_assets):
    raise ValueError('SCENE_ASSETS must contain only versioned alternate-hour scene sheets')
if len(scene_assets) != len(scene_sheets):
    raise ValueError(f'SCENE_ASSETS count mismatch: {len(scene_assets)} != {len(scene_sheets)}')
if any(not strip_asset(a).lower().endswith('.mp3') for a in audio_assets):
    raise ValueError('AUDIO_ASSETS must contain only MP3 files')
if (
    (set(core_assets) & set(scene_assets))
    or (set(core_assets) & set(audio_assets))
    or (set(scene_assets) & set(audio_assets))
):
    raise ValueError('CORE_ASSETS, SCENE_ASSETS and AUDIO_ASSETS must be pairwise disjoint')
covered_targets = set()
for asset_url in core_assets + scene_assets + audio_assets:
    if asset_url == './':
        continue
    raw = asset_url.split('?')[0].split('#')[0]
    target = (root / raw).resolve().relative_to(root).as_posix()
    if target not in payload:
        raise ValueError(f'Missing {asset_url} listed in sw.js')
    covered_targets.add(target)
expected_targets = set(payload) - {'.nojekyll', 'sw.js'}
if covered_targets != expected_targets:
    missing = sorted(expected_targets - covered_targets)
    extra = sorted(covered_targets - expected_targets)
    raise ValueError(f'SW asset coverage mismatch: missing={missing}, extra={extra}')

archive = root / 'Chicken-League-Pages.zip'
with ZipFile(archive, 'w', compression=ZIP_DEFLATED, compresslevel=9) as bundle:
    for name in sorted(payload):
        info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
        info.compress_type = ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        bundle.writestr(info, payload[name])
with ZipFile(archive) as bundle:
    if (
        bundle.testzip()
        or set(bundle.namelist()) != set(payload)
        or any(bundle.read(name) != data for name, data in payload.items())
    ):
        raise ValueError('Bundle verification failed')
print(f'Verified {len(payload)} files, {sum(map(len, payload.values()))} bytes, {archive.stat().st_size} compressed, build {version}')
