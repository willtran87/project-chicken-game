"""Build a static Pages archive from the runtime only. Run with Python 3."""
from hashlib import sha256
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
entries = [root / 'index.html', root / '.nojekyll']
entries.extend(sorted(p for p in (root / 'game').iterdir() if p.suffix in {'.js', '.css'} and p.is_file()))
# Bundle the generated county, original typefaces, opening track and seal used in play. Older reference
# artwork, fonts and their notices stay together in the project.
entries.extend(root / 'assets' / name for name in ('county.png', 'spectators.png', 'mark.svg', 'coop.woff2', 'coop-text.woff2', 'coop-bold.woff2', 'first-flight.mp3'))
# Keep each location's music and ambience in the same offline cache as the game.
for scene in ('title', 'yard', 'match', 'race', 'market', 'nest', 'league', 'club'):
    entries.extend(root / 'assets' / f'{kind}-{scene}.mp3' for kind in ('music', 'ambience'))
# Media-only browsers use the same sounds rendered by export-signatures.cjs.
for breed in range(1, 16):
    entries.extend(root / 'assets' / f'{kind}-{breed}.mp3' for kind in ('power', 'footstep', 'hatch'))
payload = {p.relative_to(root).as_posix(): p.read_bytes() for p in entries}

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
version = sha256(b''.join(payload[k] for k in sorted(payload))).hexdigest()[:12]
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
    payload[file] = payload[file].replace(b'assets/county.png', b'assets/county.png?v=' + vb)
payload['game/ambience.js'] = payload['game/ambience.js'].replace(b'assets/spectators.png', b'assets/spectators.png?v=' + vb)

# Two-tier offline caching:
# - CORE_ASSETS: precached eagerly on install (HTML, JS, CSS, fonts, county.png, mark.svg, manifest).
# - AUDIO_ASSETS: all MP3 files, cached on-demand in fetch and warmable via { type: 'CACHE_AUDIO' }.
# Skip .nojekyll (hidden dotfile may 404 on static hosts) and sw.js (never pin SW update script).
html_text = payload['index.html'].decode('utf-8')
versioned_game = set(re.findall(r'(\./game/[\w.-]+\.(?:js|css)\?v=' + re.escape(version) + r')', html_text))
core_assets = ['./']
audio_assets = []
for name in sorted(payload):
    if name in {'.nojekyll', 'sw.js'}:
        continue
    if name == 'index.html':
        url = './index.html'
    elif name in ('assets/county.png', 'assets/spectators.png'):
        url = f'./{name}?v={version}'
    elif name.startswith('game/') and f'./{name}?v={version}' in versioned_game:
        url = f'./{name}?v={version}'
    else:
        url = f'./{name}'
    if name.lower().endswith('.mp3'):
        audio_assets.append(url)
    else:
        core_assets.append(url)

sw_source = f"""/* Chicken League offline service worker (build {version}) */
'use strict';
const CACHE = 'ctl-pages-{version}';
const CORE_ASSETS = {json.dumps(core_assets, indent=2)};
const AUDIO_ASSETS = {json.dumps(audio_assets, indent=2)};

self.addEventListener('install', event => {{
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
}});

self.addEventListener('activate', event => {{
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('ctl-pages-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
}});

self.addEventListener('message', event => {{
  if (!event.data || event.data.type !== 'CACHE_AUDIO') return;
  event.waitUntil((async () => {{
    const cache = await caches.open(CACHE);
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

self.addEventListener('fetch', event => {{
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {{
    event.respondWith(
      caches.match('./', {{ ignoreSearch: true }})
        .then(hit => hit || caches.match('./index.html', {{ ignoreSearch: true }}))
        .then(hit => hit || fetch(req).catch(() => caches.match('./')))
    );
    return;
  }}
  event.respondWith(
    caches.match(req).then(hit => {{
      if (hit) return hit;
      return fetch(req).then(res => {{
        if (res && res.status === 200 && res.type === 'basic') {{
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {{}});
        }}
        return res;
      }});
    }})
  );
}});
"""
payload['sw.js'] = sw_source.encode('utf-8')

# Validate all relative references including manifest.webmanifest and sw.js.
for file, data in payload.items():
    if file.endswith(('.html', '.css', '.js')):
        text = data.decode('utf-8')
        for ref in re.findall(r'(?:src="|href="|url\()([.][^)" \']+)', text):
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

# Validate two-tier SW coverage strictly.
if any(a.split('?')[0].lower().endswith('.mp3') for a in core_assets):
    raise ValueError('CORE_ASSETS must not contain MP3 files')
if any(not a.split('?')[0].lower().endswith('.mp3') for a in audio_assets):
    raise ValueError('AUDIO_ASSETS must contain only MP3 files')
if set(core_assets) & set(audio_assets):
    raise ValueError('CORE_ASSETS and AUDIO_ASSETS must be disjoint')
covered_targets = set()
for asset_url in core_assets + audio_assets:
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
