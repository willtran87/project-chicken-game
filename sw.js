/* Chicken League offline service worker (build de8dbafb82e7) */
'use strict';
const CACHE = 'ctl-pages-de8dbafb82e7';
const SCOPE = new URL(self.registration.scope);
const STORE = SCOPE.pathname + ':' + CACHE;
const SCENE_STORE = STORE + ':scenes';
const CORE_ASSETS = [
  "./",
  "./assets/coop-bold.woff2",
  "./assets/coop-text.woff2",
  "./assets/coop.woff2",
  "./assets/county.webp?v=de8dbafb82e7",
  "./assets/cover.png?v=de8dbafb82e7",
  "./assets/isles.png?v=de8dbafb82e7",
  "./assets/landmarks.png?v=de8dbafb82e7",
  "./assets/mark.svg",
  "./assets/spectators.png?v=de8dbafb82e7",
  "./game/league.css?v=de8dbafb82e7",
  "./game/league.js?v=de8dbafb82e7",
  "./game/olympic-foley.js?v=de8dbafb82e7",
  "./index.html",
  "./manifest.webmanifest"
];
const SCENE_ASSETS = [
  "./assets/county-dawn.webp?v=de8dbafb82e7",
  "./assets/county-dusk.webp?v=de8dbafb82e7",
  "./assets/county-gold.webp?v=de8dbafb82e7",
  "./assets/county-night.webp?v=de8dbafb82e7",
  "./assets/county-rain.webp?v=de8dbafb82e7",
  "./assets/isles-dawn.webp?v=de8dbafb82e7",
  "./assets/isles-dusk.webp?v=de8dbafb82e7",
  "./assets/isles-gold.webp?v=de8dbafb82e7",
  "./assets/isles-night.webp?v=de8dbafb82e7",
  "./assets/isles-rain.webp?v=de8dbafb82e7",
  "./assets/landmarks-dawn.webp?v=de8dbafb82e7",
  "./assets/landmarks-dusk.webp?v=de8dbafb82e7",
  "./assets/landmarks-gold.webp?v=de8dbafb82e7",
  "./assets/landmarks-night.webp?v=de8dbafb82e7",
  "./assets/landmarks-rain.webp?v=de8dbafb82e7"
];
const AUDIO_ASSETS = [
  "./assets/ambience-club.mp3",
  "./assets/ambience-grounds.mp3",
  "./assets/ambience-league.mp3",
  "./assets/ambience-market.mp3",
  "./assets/ambience-match.mp3",
  "./assets/ambience-nest.mp3",
  "./assets/ambience-race.mp3",
  "./assets/ambience-title.mp3",
  "./assets/ambience-yard.mp3",
  "./assets/first-flight.mp3",
  "./assets/footstep-1.mp3",
  "./assets/footstep-10.mp3",
  "./assets/footstep-11.mp3",
  "./assets/footstep-12.mp3",
  "./assets/footstep-13.mp3",
  "./assets/footstep-14.mp3",
  "./assets/footstep-15.mp3",
  "./assets/footstep-2.mp3",
  "./assets/footstep-3.mp3",
  "./assets/footstep-4.mp3",
  "./assets/footstep-5.mp3",
  "./assets/footstep-6.mp3",
  "./assets/footstep-7.mp3",
  "./assets/footstep-8.mp3",
  "./assets/footstep-9.mp3",
  "./assets/hatch-1.mp3",
  "./assets/hatch-10.mp3",
  "./assets/hatch-11.mp3",
  "./assets/hatch-12.mp3",
  "./assets/hatch-13.mp3",
  "./assets/hatch-14.mp3",
  "./assets/hatch-15.mp3",
  "./assets/hatch-2.mp3",
  "./assets/hatch-3.mp3",
  "./assets/hatch-4.mp3",
  "./assets/hatch-5.mp3",
  "./assets/hatch-6.mp3",
  "./assets/hatch-7.mp3",
  "./assets/hatch-8.mp3",
  "./assets/hatch-9.mp3",
  "./assets/music-club.mp3",
  "./assets/music-game-carry.mp3",
  "./assets/music-game-open.mp3",
  "./assets/music-game-run-flight.mp3",
  "./assets/music-game-run-obstacles.mp3",
  "./assets/music-game-run-relayRace.mp3",
  "./assets/music-game-run-tug.mp3",
  "./assets/music-game-run-worms.mp3",
  "./assets/music-game-tally.mp3",
  "./assets/music-game-wait-0.mp3",
  "./assets/music-game-wait-1.mp3",
  "./assets/music-game-wait-2.mp3",
  "./assets/music-game-win.mp3",
  "./assets/music-grounds.mp3",
  "./assets/music-league.mp3",
  "./assets/music-market.mp3",
  "./assets/music-match.mp3",
  "./assets/music-nest.mp3",
  "./assets/music-race.mp3",
  "./assets/music-title.mp3",
  "./assets/music-yard.mp3",
  "./assets/olympics/air.mp3",
  "./assets/olympics/applause.mp3",
  "./assets/olympics/brush.mp3",
  "./assets/olympics/buck.mp3",
  "./assets/olympics/cheer.mp3",
  "./assets/olympics/cluck.mp3",
  "./assets/olympics/creak.mp3",
  "./assets/olympics/flap.mp3",
  "./assets/olympics/flurry.mp3",
  "./assets/olympics/flutter.mp3",
  "./assets/olympics/grounds-flight.mp3",
  "./assets/olympics/grounds-obstacles.mp3",
  "./assets/olympics/grounds-relayRace.mp3",
  "./assets/olympics/grounds-tug.mp3",
  "./assets/olympics/grounds-worms.mp3",
  "./assets/olympics/hay.mp3",
  "./assets/olympics/knock.mp3",
  "./assets/olympics/murmur.mp3",
  "./assets/olympics/pop.mp3",
  "./assets/olympics/scratch.mp3",
  "./assets/olympics/scuff.mp3",
  "./assets/olympics/skid.mp3",
  "./assets/olympics/slosh.mp3",
  "./assets/olympics/splash.mp3",
  "./assets/olympics/squawk.mp3",
  "./assets/olympics/squelch.mp3",
  "./assets/olympics/step.mp3",
  "./assets/olympics/stick.mp3",
  "./assets/olympics/stone.mp3",
  "./assets/olympics/strain.mp3",
  "./assets/olympics/tap.mp3",
  "./assets/olympics/thump.mp3",
  "./assets/olympics/twang.mp3",
  "./assets/olympics/whistle.mp3",
  "./assets/olympics/wind.mp3",
  "./assets/power-1.mp3",
  "./assets/power-10.mp3",
  "./assets/power-11.mp3",
  "./assets/power-12.mp3",
  "./assets/power-13.mp3",
  "./assets/power-14.mp3",
  "./assets/power-15.mp3",
  "./assets/power-2.mp3",
  "./assets/power-3.mp3",
  "./assets/power-4.mp3",
  "./assets/power-5.mp3",
  "./assets/power-6.mp3",
  "./assets/power-7.mp3",
  "./assets/power-8.mp3",
  "./assets/power-9.mp3"
];
const MEDIA = new Set(AUDIO_ASSETS.map(path => new URL(path, SCOPE).href));
const SCENES = new Set(SCENE_ASSETS.map(path => new URL(path, SCOPE).href));
const FILES = new Set(CORE_ASSETS.map(path => new URL(path, SCOPE).href));

self.addEventListener('install', event => {
  // Let existing games finish with the assets they opened. An update
  // activates once all tabs still using the previous version have closed.
  event.waitUntil(caches.open(STORE).then(cache => cache.addAll(CORE_ASSETS)));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith(SCOPE.pathname + ':ctl-pages-') && key !== STORE && key !== SCENE_STORE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (!event.data || event.data.type !== 'CACHE_AUDIO') return;
  event.waitUntil((async () => {
    const cache = await caches.open(STORE);
    let cached = 0;
    for (const asset of AUDIO_ASSETS) {
      try {
        const hit = await cache.match(asset);
        if (hit) {
          cached++;
          continue;
        }
        const res = await fetch(asset);
        if (res && res.status === 200) {
          await cache.put(asset, res.clone());
          cached++;
        }
      } catch (_) {}
    }
    const msg = { type: 'AUDIO_CACHED', cached, total: AUDIO_ASSETS.length };
    if (event.source && typeof event.source.postMessage === 'function') {
      event.source.postMessage(msg);
    } else {
      const clients = await self.clients.matchAll({ type: 'window' });
      for (const client of clients) client.postMessage(msg);
    }
  })());
});

const WARMING_AUDIO = new Map();

// Media elements can request individual byte ranges while offline.
async function partialAudio(hit, range) {
  if (hit.status && hit.status !== 200) return hit;
  const parts = /^bytes=([0-9]*)-([0-9]*)$/.exec(String(range || '').trim());
  if (!parts || !(parts[1] || parts[2])) return hit;
  const buf = await hit.arrayBuffer();
  const total = buf.byteLength;
  const first = parts[1] ? Number(parts[1]) : Math.max(0, total - Number(parts[2]));
  const last = parts[1] && parts[2] ? Math.min(total - 1, Number(parts[2])) : total - 1;
  if (first >= total || first > last) {
    return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + total}});
  }
  const type = (hit.headers && hit.headers.get('content-type')) || 'audio/mpeg';
  return new Response(buf.slice(first, last + 1), {status: 206, headers: {
    'Content-Type': type,
    'Accept-Ranges': 'bytes',
    'Content-Length': String(last - first + 1),
    'Content-Range': 'bytes ' + first + '-' + last + '/' + total
  }});
}

// Cache the full HTTP 200 audio file in the background when <audio> streams via Range/206.
function warmAudio(cache, href) {
  if (WARMING_AUDIO.has(href)) return WARMING_AUDIO.get(href);
  const job = (async () => {
    try {
      if (await cache.match(href)) return;
      const full = await fetch(typeof Request === 'function' ? new Request(href) : href);
      if (full && full.status === 200 && full.type === 'basic') {
        await cache.put(href, full);
      }
    } catch (_) {} finally {
      WARMING_AUDIO.delete(href);
    }
  })();
  WARMING_AUDIO.set(href, job);
  return job;
}

self.addEventListener('fetch', event => {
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
  const response = (async () => {
    const cache = await caches.open(scene ? SCENE_STORE : STORE).catch(() => null);
    const cacheKey = entry ? './' : (audio ? url.href : req);
    const hit = cache && await cache.match(cacheKey);
    const hasRange = !!(req.headers && req.headers.has && req.headers.has('range'));
    if (hit) return audio && hasRange ? partialAudio(hit, req.headers.get('range')) : hit;
    const res = await fetch(req);
    if (cache && (audio || scene)) {
      if (res.status === 200 && res.type === 'basic') {
        write = cache.put(cacheKey, res.clone()).catch(() => {});
      } else if (audio && (hasRange || res.status === 206)) {
        write = warmAudio(cache, url.href);
      }
    }
    return res;
  })();
  event.respondWith(response);
  if (audio || scene) event.waitUntil(response.then(() => write, () => {}));
});
