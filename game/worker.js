// The service worker's source. scripts/build.js fills in VERSION and FILES and writes public/game/sw.js.
// It keeps the game's own files on the device, one whole version at a time, so an installed game opens at once and never mixes an
// old page with new code. It never touches /api, so nothing a player says, saves or does is kept here.
const VERSION = '__VERSION__', FILES = __FILES__; // FILES: [address, first half of its SHA-256]
const PREFIX = 'kal-kar-', NAME = PREFIX + VERSION, HOME = new URL('./', self.location).pathname, at = f => new URL(f, self.location).pathname;
const PAGES = [HOME, `${HOME}index.html`], OWN = new Set(FILES.map(([f]) => at(f))), LOOSE = { ignoreSearch: true, ignoreVary: true };

const sum = async r => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
const right = async (r, hash) => !!r && r.ok && !r.redirected && await sum(r.clone()) === hash;

// Every file has to be exactly the one this version was built with. If a server in the middle of a deploy hands out something else, or the
// connection drops, the whole version is thrown away and the browser tries again later. The version already here goes on working.
async function fill() {
  const cache = await caches.open(NAME);
  try {
    await Promise.all(FILES.map(async ([f, hash]) => {
      const had = await caches.match(at(f), LOOSE); if (await right(had, hash)) return cache.put(at(f), had);
      const got = await fetch(at(f), { cache: 'no-cache', credentials: 'omit' }); if (!await right(got, hash)) throw new Error(`${f} is not from version ${VERSION}`); return cache.put(at(f), got);
    }));
  } catch (e) { await caches.delete(NAME); throw e; }
}
// The version before this one stays, for another tab that is still playing it and may yet need one of its parts.
async function tidy() {
  const old = (await caches.keys()).filter(k => k.startsWith(PREFIX) && k !== NAME); await Promise.all(old.slice(0, -1).map(k => caches.delete(k))); await self.clients.claim();
}
async function give(request, path) {
  const mine = await (await caches.open(NAME)).match(path, LOOSE); if (mine) return mine;
  return (path !== HOME && await caches.match(path, LOOSE)) || fetch(request);
}

self.addEventListener('install', e => e.waitUntil(fill()));
self.addEventListener('activate', e => e.waitUntil(tidy()));
self.addEventListener('message', e => { if (e.data === 'switch') self.skipWaiting(); }); // sent by the page, once it is ready to reload
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url); if (r.method !== 'GET' || url.origin !== self.location.origin) return;
  if (r.mode === 'navigate') { if (PAGES.includes(url.pathname)) e.respondWith(give(r, HOME)); return; }
  if (OWN.has(url.pathname) || (url.pathname.startsWith(`${HOME}part-`) && url.pathname.endsWith('.js'))) e.respondWith(give(r, url.pathname));
});
// "Time's up", from a focus session.
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => (l[0] ? l[0].focus() : self.clients.openWindow('./')))); });
