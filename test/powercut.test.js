// The optional challenge: off by default, repaired only by recorded work, and never at the cost of anything earned.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { lightAt } from '../game/daylight.js';
import { dimmed, newsOf, statusOf } from '../game/powercut.js';
import { LINES, darkness } from '../game/rules.js';

Object.assign(process.env, { SARVAM_API_KEY: '', PORT: '0', DATA_DIR: 'memory://', LINE_SECONDS: '1', EARN_SECONDS: '0' });
const { server } = await import('../server.js');
if (!server.listening) await once(server, 'listening');
const host = `http://localhost:${server.address().port}`; after(() => { server.close(); setTimeout(() => process.exit(), 50).unref(); });
const player = async () => { const r = await fetch(`${host}/api/world`), cookie = r.headers.get('set-cookie').split(';')[0]; return async (method, path, body) => { const x = await fetch(host + path, { method, headers: { cookie, 'content-type': 'application/json', origin: host }, body: body && JSON.stringify(body) }); return { status: x.status, ...await x.json().catch(() => ({})) }; }; };
const work = async (go, title, ms) => { const w = await go('POST', '/api/quick', { title, minutes: 10, district: 'home', place: 'flat' }), m = w.missions.find(x => x.title === title); await new Promise(r => setTimeout(r, ms)); return go('PATCH', `/api/missions/${m.id}`, { to: 'completed' }); };

test('it is off for everyone until they choose it, and only yes or no is accepted', async () => {
  const go = await player(); assert.equal((await go('GET', '/api/world')).challenge, null); assert.equal((await go('PATCH', '/api/world', { challenge: 'yes' })).status, 400); await go('PATCH', '/api/world', { challenge: true }); assert.deepEqual((await go('GET', '/api/world')).challenge, { lit: 0, of: LINES });
});
test('recorded work brings lines back, quick taps do not, and stopping keeps everything', async () => {
  const go = await player(); await work(go, 'Wash the dishes', 1100); await go('PATCH', '/api/world', { challenge: true }); assert.equal((await go('GET', '/api/world')).challenge.lit, 0, 'work from before does not count');
  assert.equal((await work(go, 'Open one bill', 0)).challenge.lit, 0); const w = await work(go, 'Clear my desk', 1200); assert.equal(w.challenge.lit, 1); await go('PATCH', '/api/world', { challenge: true }); assert.equal((await go('GET', '/api/world')).challenge.lit, 1, 'choosing it twice must not start again');
  await go('PATCH', '/api/world', { challenge: false }); const end = await go('GET', '/api/world'); assert.equal(end.challenge, null); assert.deepEqual(end.unlocks, w.unlocks); assert.ok(end.unlocks.length); assert.equal(end.missions.filter(m => m.status === 'completed').length, 3);
});
test('the city is darker the fewer lines are back, at every hour, and never black', () => {
  assert.equal(darkness(null), 0); assert.equal(darkness({ lit: 0 }), 1); assert.equal(darkness({ lit: LINES }), 0);
  for (let h = 0; h < 24; h += .5) { const l = lightAt(h), sum = d => { const x = dimmed(l, d); return x.lamps + x.windows + x.sunPower + x.hemiPower + x.exposure; }; assert.equal(dimmed(l, 0), l); for (let n = 1; n <= LINES; n++) assert.ok(sum(n / LINES) < sum((n - 1) / LINES), `hour ${h}`); const x = dimmed(l, 1); assert.ok(x.exposure > 1.1 && x.hemiPower > .55, `too dark at ${h}`); for (const k of ['mid', 'top', 'cloudLit']) x[k].forEach((v, i) => assert.ok(v <= l[k][i] + 1e-9, `${k} got brighter at ${h}`)); }
});
test('it speaks only when a line comes back, and never of loss', () => {
  assert.equal(newsOf(null, { lit: 1 }), null); assert.equal(newsOf({ lit: 1 }, { lit: 1 }), null); assert.equal(newsOf({ lit: 2 }, null), null); assert.match(newsOf({ lit: 0 }, { lit: 1 }), /4 more/); assert.match(newsOf({ lit: 3 }, { lit: 4 }), /One more/); assert.match(newsOf({ lit: 4 }, { lit: 5 }), /last line/); for (let lit = 0; lit <= LINES; lit++) assert.doesNotMatch(statusOf({ lit }), /lost|fail|lazy|only/i);
});
