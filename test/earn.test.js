// The server's own check, with the real limits: finishing at once is recorded and unlocks nothing.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
Object.assign(process.env, { SARVAM_API_KEY: '', PORT: '0', DATA_DIR: 'memory://', EARN_SECONDS: '1', EARN_A_DAY: '2' });
const { server } = await import('../server.js'); if (!server.listening) await once(server, 'listening'); const base = `http://localhost:${server.address().port}`; after(() => { server.close(); setTimeout(() => process.exit(), 50).unref(); });
let cookie = ''; const go = async (method, url, body) => { const r = await fetch(base + url, { method, headers: { cookie }, body: body && JSON.stringify(body) }); cookie ||= r.headers.get('set-cookie').split(';')[0]; return r.json(); };
const finish = async (title, wait) => { const w = await go('POST', '/api/quick', { title, minutes: 5, district: 'learn' }); if (wait) await new Promise(r => setTimeout(r, wait)); return go('PATCH', `/api/missions/${w.missions.find(m => m.status === 'active').id}`, { to: 'completed' }); };
test('a burst of finished missions doesn’t unlock the city, and nothing recorded is lost', async () => {
  let w = await finish('Tap one'); assert.deepEqual([w.slow, w.fresh, w.unlocks, w.progress], ['quick', [], [], {}]); w = await finish('Read a page', 1300); assert.deepEqual([w.slow, w.progress.learn], [undefined, 1]); assert.ok(w.fresh.includes('learn-lamps'));
  await finish('Read two', 1300); w = await finish('Read three', 1300); assert.deepEqual([w.slow, w.progress.learn, w.fresh], ['enough_today', 2, []]); assert.equal(w.missions.filter(m => m.status === 'completed').length, 4); assert.ok(w.unlocks.includes('learn-lamps'), 'what was earned stays');
});
