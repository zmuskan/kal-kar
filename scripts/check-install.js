// Installs the game in a real Chromium and plays it as an installed app: files kept, no connection, a slow server, a new version, half a deploy.
//   npm run build && PORT=4100 DATA_DIR=memory:// node server.js     (in another terminal)
//   node scripts/check-install.js http://localhost:4100 [install|offline|update|iphone|all] [folder for pictures]
// The installed window needs a screen. On a computer without one: xvfb-run -a node scripts/check-install.js http://localhost:4100 install
// The browser talks to a small server in here that passes everything on, and can go silent, be slow or hand out a newer version.
import http from 'node:http';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { worker } from './build.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const [base = 'http://localhost:4100', part = 'all', shots] = process.argv.slice(2), results = [], errors = []; const check = (name, ok, more = '') => { results.push(!!ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more ? `  (${more})` : ''}`); };
const doing = name => part === 'all' || part === name, sha = s => createHash('sha256').update(s).digest('hex').slice(0, 32), built = readFileSync(new URL('../public/game/sw.js', import.meta.url), 'utf8'), files = JSON.parse(built.match(/FILES = (\[\[.*\]\]);/)[1]);

const net = { up: true, wait: 0, swap: {}, seen: [] };
const front = http.createServer(async (req, res) => {
  const name = req.url.split('?')[0]; net.seen.push(name); if (!net.up) return req.socket.destroy(); if (name === '/api/world' && req.method === 'GET' && net.wait) await new Promise(r => setTimeout(r, net.wait));
  if (name in net.swap) { const [type, body] = net.swap[name]; res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' }); return res.end(body); }
  const up = http.request(`${base}${req.url}`, { method: req.method, headers: req.headers }, r => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }); up.on('error', () => res.destroy()); req.pipe(up);
}).listen(0); await once(front, 'listening'); const site = `http://localhost:${front.address().port}`;

const dir = mkdtempSync(path.join(tmpdir(), 'kk-app-')), context = await chromium.launchPersistentContext(dir, { channel: 'chromium', headless: !process.env.DISPLAY, viewport: { width: 1100, height: 700 }, deviceScaleFactor: shots ? 2 : 1, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await context.addInitScript(() => { if (!localStorage.getItem('kk-notice')) localStorage.setItem('kk-notice', '{"v":1}'); });
const open = async (p, url) => { if (url) await p.goto(`${site}${url}`); await p.waitForFunction(() => window.kk && !document.querySelector('#intro').hidden, null, { timeout: 45000 }); }, watch = p => { p.setDefaultTimeout(15000); p.on('pageerror', e => errors.push(e.message)); return p; }, shot = async (p, name) => { if (!shots) return; await p.evaluate(() => { if (window.kk) { kk.stop(); for (let i = 0; i < 20; i++) kk.tick(1 / 30); kk.draw(); } }).catch(() => {}); await p.screenshot({ path: `${shots}/${name}.jpg`, type: 'jpeg', quality: 86 }).catch(e => console.log(`no picture of ${name}: ${e.message.split('\n')[0]}`)); };
const down = async off => { net.up = !off; await context.setOffline(off); }, PAGE = '/game/?still&quality=low';
const page = watch(await context.newPage());

try {
  await open(page, PAGE); await page.evaluate(() => navigator.serviceWorker.ready);
  // ------ An ordinary visit
  if (doing('install')) { const cdp = await context.newCDPSession(page);
  const m = await cdp.send('Page.getAppManifest'); check('the browser reads the manifest without a complaint', m.url.endsWith('/game/manifest.webmanifest') && !m.errors.length, m.errors.map(e => e.message).join());
  const bad = (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors; check('the browser finds nothing against installing it', !bad.length, bad.map(e => e.errorId).join());
  const kept = await page.evaluate(async () => { const names = await caches.keys(), all = []; for (const n of names) all.push(...(await (await caches.open(n)).keys()).map(r => new URL(r.url).pathname + new URL(r.url).search)); return { names, all }; });
  check('one version is kept, with every file', kept.names.length === 1 && kept.all.length === files.length, `${kept.names} with ${kept.all.length} of ${files.length} files`); check('no answer of the server\u2019s and no address with a code in it is kept', !kept.all.some(u => u.includes('/api') || u.includes('?')));
  const worked = await page.evaluate(async () => { const r = await fetch('/api/up', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } }), w = await (await fetch('/api/world')).json(); return { up: r.status, own: Array.isArray(w.goals) }; }); check('the game still talks to the server', worked.own); await shot(page, 'opening-desktop');

  // ------ The offer, and saying yes or no to it. The browser's own offer only comes after half a minute of real use, so it is played here.
  await page.click('#install'); await page.waitForSelector('.install'); { const text = await page.textContent('.install .steps'); check('the page says how to install, or has the button if the browser has offered', /install icon|Install now/.test(text), text.slice(0, 40)); } await shot(page, 'install-steps-desktop');
  const offer = outcome => page.evaluate(outcome => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.asked = (window.asked || 0) + 1; }; e.userChoice = Promise.resolve({ outcome }); dispatchEvent(e); return e.defaultPrevented; }, outcome);
  check('the browser\u2019s offer is kept for the button', await offer('dismissed') && await page.isVisible('text=Install now')); await shot(page, 'install-now-desktop'); await page.click('text=Install now'); await page.waitForSelector('text=Not installed'); check('saying no leaves everything as it was, and a used offer is not used again', await page.evaluate(() => window.asked) === 1 && !await page.isVisible('text=Install now'));
  await offer('accepted'); await page.click('text=Install now'); await page.evaluate(() => dispatchEvent(new Event('appinstalled'))); check('saying yes ends with where to find it', (await page.textContent('.install .steps')).includes('It is installed')); await page.click('.install .ends button'); check('the panel closes back to the opening screen', await page.isVisible('#enter'));

  // ------ Really installed, in its own window
  let app; try {
    const root = cdp, id = `${site}/game/`; await root.send('PWA.install', { manifestId: id, installUrlOrBundleUrl: id }); await root.send('PWA.changeAppUserSettings', { manifestId: id, displayMode: 'standalone' }); const next = context.waitForEvent('page', { timeout: 20000 }); await root.send('PWA.launch', { manifestId: id }); app = watch(await next); await open(app);
    const s = await app.evaluate(() => ({ alone: matchMedia('(display-mode: standalone)').matches, at: location.pathname, button: document.querySelector('#install').hidden, title: document.title })); check('Chromium installs it and opens it in its own window', s.alone, JSON.stringify(s)); check('it starts at the right address and no longer offers to install', s.at === '/game/' && s.button); await shot(app, 'installed-window'); await app.close();
  } catch (e) { check('Chromium installs it and opens it in its own window', false, e.message.split('\n')[0]); } }

  // ------ No connection
  if (doing('offline')) { await down(true); net.seen.length = 0; await open(page, PAGE); check('it starts without a connection', true); const off = await page.evaluate(() => ({ strip: document.querySelector('#net').textContent, seen: !document.querySelector('#net').hidden, plan: localStorage.getItem('kk-plan') })); check('it says so, and starts no second game', off.seen && /Offline/.test(off.strip) && !off.plan); await shot(page, 'offline-desktop');
  await page.click('#enter'); await page.waitForTimeout(300); check('nobody is greeted as if they were new', !await page.locator('#panels .panel').count());
  const walked = await page.evaluate(async () => { const run = s => { for (let i = 0; i < s * 30; i++) kk.tick(1 / 30); }, s = kk.city.spots.find(s => s.id === 'home-door'); const a = kk.player.p.x; await kk.go2({ x: 400, z: 0, turn: 0 }); run(1); return { from: a, to: kk.player.p.x }; }); check('you can go home', walked.to > 390);
  await page.click('#talk'); check('Zoya says nothing made up: you are told to come back online', /offline/.test(await page.textContent('#note')) && !await page.locator('.talk').count()); await shot(page, 'offline-talk'); const refused = await page.evaluate(async () => { try { return (await fetch('/api/world')).status; } catch { return 'no answer'; } }); check('and nothing pretends to be the server', refused === 'no answer', String(refused)); await page.keyboard.press('Escape');
  const hollow = await page.evaluate(async files => { const out = []; for (const f of files) try { const r = await fetch(f); if (!r.ok) out.push(f); } catch { out.push(f); } return out; }, files.map(([f]) => new URL(f, `${site}/game/`).pathname)); check('every file of the game is there, The Hollow too', !hollow.length, hollow.join());
  await open(page, `${PAGE}&hollow`); await page.click('#enter'); const floors = await page.evaluate(async () => { const tick = async f => { for (let i = 0; i < 400 && !f(); i++) { kk.tick(1 / 30); await new Promise(r => setTimeout(r, 20)); } return f(); }, out = []; const p = kk.city.spots.find(s => /hollow/i.test(s.id || '') || /hollow/i.test(s.label || '')) || { x: 5.6, z: -85 }; await kk.go2({ x: p.x, z: p.z + .6, turn: Math.PI }); for (let i = 0; i < 30; i++) kk.tick(1 / 30); kk.input.used = true; await tick(() => document.querySelector('.hollow-panel')); const warned = !!document.querySelector('.hollow-panel'); document.querySelector('.hollow-panel .main')?.click(); if (!await tick(() => kk.hollow.on && kk.hollow.inside)) return { warned, out: ['not inside'] }; const h = kk.hollow.inside; for (let n = 1; n <= 8; n++) { h.load(n, { x: 31, z: 9, turn: 0 }); if (!await tick(() => h.n === n && !h.moving)) out.push(n); } return { warned, out }; }); check('The Hollow opens without a connection: its warning, then all eight floors', floors.warned && !floors.out.length, JSON.stringify(floors));
  await down(false); await page.waitForSelector('#fresh:not([hidden]) >> text=Try again'); check('back online, it offers to fetch your missions', true); await shot(page, 'back-online');
  await Promise.all([page.waitForEvent('load'), page.click('#fresh >> text=Try again')]); await open(page); check('and then you are online again', await page.evaluate(() => document.querySelector('#net').hidden));

  // ------ A server that is slow to wake
  net.wait = 40000; await page.goto(`${site}${PAGE}`); await page.waitForSelector('text=Walk around offline', { timeout: 60000 }); await shot(page, 'server-waking'); await page.click('text=Walk around offline'); await open(page); check('a sleeping server can be left to wake', await page.evaluate(() => !document.querySelector('#net').hidden)); net.wait = 0; }

  // ------ A new version. First only half of it, as in the middle of a deploy.
  if (doing('update')) { const html = readFileSync(new URL('../public/game/index.html', import.meta.url), 'utf8').replace('<title>KAL KAR</title>', '<title>KAL KAR two</title>'), two = worker(files.map(([f, h]) => [f, f === './' ? sha(html) : h])); await open(page, PAGE); await page.click('#enter'); await page.evaluate(() => { document.querySelector('#panels').innerHTML = ''; document.body.classList.remove('busy'); });
  const look = () => page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update().catch(() => {}); }), names = () => page.evaluate(() => caches.keys()); net.swap['/game/sw.js'] = ['text/javascript', two.text]; await look(); await page.waitForTimeout(2500); check('half a deploy changes nothing', (await names()).length === 1 && await page.evaluate(() => document.querySelector('#fresh').hidden));
  net.swap['/game/'] = ['text/html; charset=utf-8', html]; net.seen.length = 0; await look(); await page.waitForSelector('#fresh:not([hidden]) >> text=Update now'); const got = net.seen.filter(u => files.some(([f]) => new URL(f, `${site}/game/`).pathname === u)); check('a whole one is fetched, only what changed, and you are asked', got.length === 1 && got[0] === '/game/', got.join()); check('nothing reloads by itself while you play', await page.title() === 'KAL KAR'); await shot(page, 'new-version');
  await page.click('#fresh >> text=Later'); check('Later leaves you alone', await page.evaluate(() => document.querySelector('#fresh').hidden && !document.querySelector('#top').hidden));
  // The next time it opens, the change happens while it loads.
  await page.goto(`${site}${PAGE}`); await page.waitForFunction(() => document.title === 'KAL KAR two' && window.kk && !document.querySelector('#intro').hidden, null, { timeout: 45000 }); check('the next start is the new version, with no question', true); check('and it does not go round in circles', await page.evaluate(() => document.querySelector('#fresh').hidden)); check('the old version is kept beside it, and no more', (await names()).length === 2);
  check('the age notice and settings survive the change', await page.evaluate(() => !document.querySelector('#notice') && !!localStorage.getItem('kk-notice'))); }
} catch (e) { check('the whole run', false, e.message.split('\n')[0]); }

// ------ On an iPhone: the words, at its size. This is Chromium saying it is an iPhone, not Safari.
if (doing('iphone')) { const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: shots ? 2 : 1, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }); await phone.addInitScript(() => localStorage.setItem('kk-notice', '{"v":1}')); const p = watch(await phone.newPage());
  try { await open(p, PAGE); await shot(p, 'opening-phone'); await p.tap('#install'); const words = await p.textContent('.install'); check('an iPhone is shown the steps for Safari', words.includes('Add to Home Screen') && words.includes('separate games') && !words.includes('Install now')); const wide = await p.evaluate(() => document.querySelector('.install').scrollWidth <= document.querySelector('.install').clientWidth); check('they fit the screen', wide); await shot(p, 'install-steps-iphone'); await p.tap('.install .ends button'); await p.tap('#enter'); await p.waitForTimeout(300); await p.evaluate(() => { document.querySelector('#panels').innerHTML = ''; }); await phone.setOffline(true); await p.waitForTimeout(200); await shot(p, 'offline-phone'); } catch (e) { check('the iPhone steps', false, e.message.split('\n')[0]); } await browser.close(); }

check('no errors on the page', !errors.length, errors.join(' | ')); await context.close(); front.close(); front.closeAllConnections(); rmSync(dir, { recursive: true, force: true }); console.log(`${results.filter(Boolean).length} of ${results.length}`); process.exit(results.every(Boolean) ? 0 : 1);
