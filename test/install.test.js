// The installed game: what is kept on the device, what never is, and how one version replaces another.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { createHash, webcrypto } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { listFiles, worker } from '../scripts/build.js';
import { wayTo, STEPS } from '../game/install.js';
import { connect, api } from '../game/api.js';

const at = f => new URL(`../public/game/${f}`, import.meta.url), manifest = JSON.parse(readFileSync(at('manifest.webmanifest'), 'utf8')), page = readFileSync(at('index.html'), 'utf8');
const sizeOf = f => { const b = readFileSync(at(f)); assert.equal(b.toString('latin1', 1, 4), 'PNG'); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };

test('the manifest has what a browser needs, and every icon is the size it says', () => {
  assert.equal(manifest.name, 'KAL KAR'); assert.ok(manifest.short_name.length <= 12); assert.equal(manifest.display, 'standalone'); assert.equal(manifest.start_url, '/game/'); assert.ok(manifest.start_url.startsWith(manifest.scope)); assert.match(manifest.theme_color, /^#\w{6}$/); assert.ok(page.includes(`name="theme-color" content="${manifest.theme_color}"`)); assert.match(manifest.background_color, /^#\w{6}$/);
  for (const purpose of ['any', 'maskable']) assert.deepEqual(manifest.icons.filter(i => i.purpose === purpose).map(i => i.sizes), ['192x192', '512x512']); for (const i of manifest.icons) assert.equal(sizeOf(i.src), i.sizes);
  assert.equal(sizeOf(page.match(/rel="apple-touch-icon" href="([^"]+)"/)[1]), '180x180'); assert.ok(page.includes('rel="manifest" href="manifest.webmanifest"')); assert.ok(page.indexOf('early.js') < page.indexOf('game.js'), 'an early offer to install is caught');
});
test('the list of kept files is the game and nothing else, and any change makes a new version', () => {
  const files = listFiles([]), names = files.map(([f]) => f); for (const f of ['./', 'style.css', 'early.js', 'mic.js', 'clock.js', 'hollow-faces.webp', 'manifest.webmanifest', '../fonts/mukta-400.woff2']) assert.ok(names.includes(f), f); assert.ok(!names.some(f => f === 'sw.js' || f.startsWith('part-') || f.includes('api') || f.endsWith('.md'))); for (const f of names) assert.ok(existsSync(at(f === './' ? 'index.html' : f)), f);
  const a = worker([['./', 'a']]), b = worker([['./', 'b']]); assert.notEqual(a.version, b.version); assert.equal(a.version, worker([['./', 'a']]).version); assert.ok(!a.text.includes('__')); new vm.Script(a.text);
});
test('each browser is told a way that exists there', () => {
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1', mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', chrome = 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/143.0 Safari/537.36', droid = 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36';
  assert.equal(wayTo({ ua: iphone, touch: 5 }), 'ios'); assert.equal(wayTo({ ua: mac, touch: 5 }), 'ios', 'an iPad says it is a Mac'); assert.equal(wayTo({ ua: mac }), 'mac'); assert.equal(wayTo({ ua: chrome }), 'chromium'); assert.equal(wayTo({ ua: droid, touch: 5 }), 'android'); assert.equal(wayTo({ ua: droid, offer: true }), 'offer'); assert.equal(wayTo({ ua: iphone, app: true }), 'installed'); assert.equal(wayTo({ ua: 'Mozilla/5.0 (X11; Linux) Gecko Firefox/140.0' }), 'none'); assert.ok(STEPS.ios.some(s => s.includes('Add to Home Screen')));
});

// ------ The worker itself, with a pretend server and a pretend cache
const ORIGIN = 'https://kal-kar.test', sha = s => createHash('sha256').update(s).digest('hex').slice(0, 32), stores = new Map();
const key = (u, loose) => { const x = new URL(u, ORIGIN); return x.pathname + (loose ? '' : x.search); };
const store = name => stores.get(name) || stores.set(name, { all: new Map(), async match(u, o) { return this.all.get(key(u.url || u, o?.ignoreSearch))?.clone(); }, async put(u, r) { this.all.set(key(u), r.clone()); } }).get(name);
const caches = { open: async n => store(n), keys: async () => [...stores.keys()], delete: async n => stores.delete(n), match: async (u, o) => { for (const s of stores.values()) { const r = await s.match(u, o); if (r) return r; } } };
function run(site, server) { // `site` is what this version was built from, `server` what the network answers
  const on = {}, asked = [], self = { location: new URL(`${ORIGIN}/game/sw.js`), addEventListener: (n, f) => { on[n] = f; }, skipWaiting: () => { self.skipped = true; }, clients: { claim: async () => {} } };
  const fetch = async u => { const p = key(u.url || u); asked.push(p); if (!server) throw new TypeError('offline'); return p in server ? new Response(server[p]) : new Response('no', { status: 404 }); };
  vm.runInNewContext(worker(Object.entries(site).map(([f, body]) => [f, sha(body)])).text, { self, caches, fetch, URL, Response, crypto: webcrypto, Uint8Array });
  const send = async name => { let p; on[name]({ waitUntil: x => { p = x; } }); await p; }, get = async (url, o = {}) => { let p; on.fetch({ request: { url: new URL(url, ORIGIN).href, method: 'GET', mode: 'cors', ...o }, respondWith: x => { p = x; } }); return p ? (await p).text() : null; };
  return { send, get, asked, self, message: data => { let p; on.message({ data, waitUntil: x => { p = x; } }); return p; } };
}
const v1 = { './': 'page 1', 'game.js': 'code 1', 'part-a-1.js': 'a1', 'three.js': 'same' }, v2 = { './': 'page 2', 'game.js': 'code 2', 'part-a-2.js': 'a2', 'three.js': 'same' }, v3 = { ...v2, 'game.js': 'code 3' }, serve = v => Object.fromEntries(Object.entries(v).map(([f, b]) => [key(`${ORIGIN}/game/${f === './' ? '' : f}`), b]));

test('versions replace each other whole, and nothing private is touched', async () => {
  const one = run(v1, serve(v1)); await one.send('install'); await one.send('activate'); assert.equal(stores.size, 1);
  for (const url of ['/api/world', '/api/voice/x', '/api/health', '/aunty/', '/app.js']) assert.equal(await one.get(url), null, `${url} is left to the network`);
  assert.equal(await one.get('/api/world', { mode: 'navigate' }), null); assert.equal(await one.get('/game/', { method: 'POST' }), null); assert.equal(await one.get('https://elsewhere.test/game/game.js'), null);
  const off = run(v1, null); assert.equal(await off.get('/game/?with=ABC123', { mode: 'navigate' }), 'page 1'); assert.equal(await off.get('/game/game.js'), 'code 1'); assert.ok(![...stores.values()].some(s => [...s.all.keys()].some(k => k.includes('/api') || k.includes('?'))));

  // Half of a deploy: the new worker with the old code behind it. Nothing changes until everything fits.
  const torn = run(v2, { ...serve(v2), '/game/game.js': 'code 1' }); await assert.rejects(torn.send('install')); assert.equal(stores.size, 1); assert.equal(await off.get('/game/game.js'), 'code 1');
  const two = run(v2, serve(v2)); await two.send('install'); assert.ok(!two.asked.includes('/game/three.js'), 'a file that did not change is not fetched again'); assert.equal(await off.get('/game/', { mode: 'navigate' }), 'page 1', 'the old version goes on until the change'); assert.ok(!two.self.skipped, 'and nothing changes by itself'); two.message('switch'); assert.ok(two.self.skipped);
  await two.send('activate'); assert.equal(await two.get('/game/', { mode: 'navigate' }), 'page 2'); assert.equal(await two.get('/game/game.js'), 'code 2'); assert.equal(await two.get('/game/part-a-1.js'), 'a1', 'another tab still playing the old version finds its parts');
  const three = run(v3, serve(v3)); await three.send('install'); await three.send('activate'); assert.equal(stores.size, 2, 'only the last two versions are kept'); assert.equal(await three.get('/game/game.js'), 'code 3');
});
test('without a connection the city opens empty-handed, takes no missions, and new clothes are sent later', async () => {
  const real = globalThis.fetch, box = new Map(); globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: k => box.delete(k) };
  try {
    globalThis.fetch = async () => { throw new TypeError('offline'); }; const w = await connect({ kept: true }); assert.ok(w.away && !w.local); assert.deepEqual([w.goals, w.missions, w.live], [[], [], false]);
    await assert.rejects(api('POST', '/api/move', { title: 'x' }), /offline/); await assert.rejects(api('PATCH', '/api/world', { lang: 'hi' }), /offline/); assert.equal(box.has('kk-plan'), false, 'no second, separate game is started'); await api('PATCH', '/api/world', { look: { hair: 'bob' }, wardrobe: { outfits: [] } }); assert.ok(box.has('kk-later'));
  } finally { globalThis.fetch = real; }
});
test('a page answered by something else than the game counts as no connection, but trouble with the records is said', async () => {
  const real = globalThis.fetch, fresh = await import('../game/api.js?again'); try { globalThis.fetch = async () => new Response('<html>Sign in to the wifi</html>', { headers: { 'content-type': 'text/html' } }); assert.ok((await fresh.connect({ kept: true })).away);
    const other = await import('../game/api.js?records'); globalThis.fetch = async () => new Response('{"error":"server_error"}', { status: 500, headers: { 'content-type': 'application/json' } }); await assert.rejects(other.connect({ kept: true }), /records/);
    // Back online: what was chosen offline wins over the older look on the server, and is sent once.
    globalThis.localStorage.setItem('kk-later', '{"look":{"hair":"bob"}}'); const back = await import('../game/api.js?back'), sent = []; globalThis.fetch = async (url, o = {}) => { if (o.method === 'PATCH') sent.push(JSON.parse(o.body)); return new Response(o.method ? '{"ok":true}' : '{"goals":[],"look":{"hair":"crop"}}', { headers: { 'content-type': 'application/json' } }); };
    assert.equal((await back.connect({ kept: true })).look.hair, 'bob'); await new Promise(r => setTimeout(r, 20)); assert.deepEqual(sent, [{ look: { hair: 'bob' } }]); assert.equal(globalThis.localStorage.getItem('kk-later'), null);
  } finally { globalThis.fetch = real; delete globalThis.localStorage; }
});
test('models are kept when they are used, an installed game keeps them all, and a wrong one is never kept', async () => {
  stores.clear(); const a = { ...v1, 'assets/people.glb': 'people', 'assets/sofa.glb': 'sofa', 'assets/car.glb': 'car' }, one = run(a, { ...serve(a), '/game/assets/car.glb': 'another version' }), kept = () => [...stores.values()].flatMap(s => [...s.all.keys()]).filter(k => k.includes('assets')).sort();
  await one.send('install'); await one.send('activate'); assert.deepEqual(kept(), [], 'opening the page does not fetch every model'); assert.equal(await one.get('/game/assets/people.glb'), 'people'); assert.deepEqual(kept(), ['/game/assets/people.glb']);
  assert.equal(await one.get('/game/assets/car.glb'), 'another version'); await one.message({ keep: ['/game/assets/car.glb', '/api/world'] }); assert.equal(kept().length, 1); await one.message('everything'); assert.deepEqual(kept(), ['/game/assets/people.glb', '/game/assets/sofa.glb']);
  assert.equal(await run(a, null).get('/game/assets/sofa.glb'), 'sofa', 'without a connection'); const b = { ...a, 'assets/people.glb': 'people 2' }, two = run(b, serve(b)); await two.send('install'); assert.ok(!two.asked.includes('/game/assets/sofa.glb')); assert.equal(await two.get('/game/assets/people.glb'), 'people 2', 'a changed model is the new one');
});
