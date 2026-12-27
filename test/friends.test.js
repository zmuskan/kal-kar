// Being online together: real sockets against the real server, with no Sarvam key.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { WebSocket } from 'ws';

Object.assign(process.env, { SARVAM_API_KEY: '', PORT: '0', DATA_DIR: 'memory://', GROUP_WAIT_MS: '300' });
const { server } = await import('../server.js');
if (!server.listening) await once(server, 'listening');
const host = `localhost:${server.address().port}`, open = [];
after(() => { for (const w of open) w.ws.terminate(); server.close(); setTimeout(() => process.exit(), 50).unref(); });
const connect = async (origin = `http://${host}`) => { const ws = new WebSocket(`ws://${host}/api/friends`, { origin }), got = [], waits = []; ws.on('message', (d, binary) => { got.push(binary ? d : JSON.parse(d)); for (const w of [...waits]) w(); }); await once(ws, 'open'); const c = { ws, got, send: o => ws.send(Buffer.isBuffer(o) ? o : JSON.stringify(o)), until: async f => { const at = Date.now(); for (;;) { const m = got.find(f); if (m) { got.splice(got.indexOf(m), 1); return m; } if (Date.now() - at > 3000) assert.fail(`never came: ${f}`); await new Promise(r => { waits.push(r); setTimeout(r, 100); }); } } }; open.push(c); return c; };
const join = async (name, code) => { const c = await connect(); c.send({ t: 'join', name, code }); c.in = await c.until(m => m.t === 'in' || m.t === 'no'); return c; };

test('a dropped line can come back to the same group, and an empty group is cleared away', async () => {
  const a = await join('Asha'), code = a.in.code; a.ws.terminate(); await new Promise(r => setTimeout(r, 80)); const again = await join('Asha', code); assert.equal(again.in.t, 'in'); assert.equal(again.in.code, code); again.ws.close(); await new Promise(r => setTimeout(r, 600)); assert.equal((await join('Asha', code)).in.why, 'no_group');
});
test('someone whose line broke takes back their own place, even in a full group, and nobody else can', async () => {
  const a = await join('Asha'), all = [a]; for (let i = 2; i <= 8; i++) all.push(await join(`P${i}`, a.in.code)); assert.equal((await join('Nine', a.in.code)).in.why, 'full'); const was = all[3], again = await connect(); again.send({ t: 'join', name: 'P4', code: a.in.code, key: was.in.key }); const back = await again.until(m => m.t === 'in' || m.t === 'no'); assert.equal(back.t, 'in'); assert.equal(back.you, was.in.you); assert.equal(back.all.length, 7); assert.notEqual(back.key, was.in.key);
  await a.until(m => m.t === 'gone' && m.id === was.in.you); await a.until(m => m.t === 'new' && m.who.name === 'P4' && m.who.id === was.in.you); await new Promise(r => setTimeout(r, 60)); assert.ok(!a.got.some(m => m.t === 'gone'), 'they left twice');
  const thief = await connect(); thief.send({ t: 'join', name: 'X', code: a.in.code, key: 'guess' }); assert.equal((await thief.until(m => m.t === 'in' || m.t === 'no')).why, 'full'); assert.ok(!JSON.stringify([back.all, a.got]).includes('key')); for (const p of [...all, again]) p.ws.close();
});
test('friends with the code see each other move, chat and work; others do not', async () => {
  const a = await join('Asha'), b = await join('Bilal', a.in.code.toLowerCase()), stranger = await join('Someone'); assert.match(a.in.code, /^[A-Z2-9]{6}$/); assert.equal(b.in.all[0].name, 'Asha'); assert.equal((await a.until(m => m.t === 'new')).who.name, 'Bilal'); assert.notEqual(stranger.in.code, a.in.code);
  a.send({ t: 'at', p: [441, 0, 2, 9e9, 1.4, 2, .45] }); const at = await b.until(m => m.t === 'at'); assert.deepEqual(at.p, [441, 0, 2, 50, 1.4, 2, .45]); a.send({ t: 'say', text: '  Padhna\n shuru? ' }); assert.equal((await b.until(m => m.t === 'say')).text, 'Padhna shuru?'); a.send({ t: 'doing', doing: 'Assignment', ends: Date.now() + 6e5 }); assert.equal((await b.until(m => m.t === 'doing')).doing, 'Assignment');
  a.ws.close(); await b.until(m => m.t === 'gone'); assert.equal(stranger.got.length, 0);
});
test('voice reaches the group only while your mic is on', async () => {
  const a = await join('Asha'), b = await join('Bilal', a.in.code); a.send(Buffer.alloc(800, 128)); a.send({ t: 'mic', on: true }); await b.until(m => m.t === 'mic'); assert.equal(b.got.filter(Buffer.isBuffer).length, 0); a.send(Buffer.alloc(800, 200)); const v = await b.until(Buffer.isBuffer); assert.equal(v.length, 801); assert.equal(v[0], a.in.you);
  a.send(Buffer.alloc(2000)); a.send({ t: 'mic', on: false }); await b.until(m => m.t === 'mic' && !m.on); assert.equal(b.got.filter(Buffer.isBuffer).length, 0);
});
test('eight people at most, no wrong codes, and no page but ours', async () => {
  const a = await join('One'); for (let i = 2; i <= 8; i++) assert.equal((await join(`P${i}`, a.in.code)).in.t, 'in'); assert.equal((await join('Nine', a.in.code)).in.why, 'full'); assert.equal((await join('Lost', 'ZZZZZZ')).in.why, 'no_group'); assert.equal((await join('   ')).in.why, 'bad_name');
  await assert.rejects(connect('https://elsewhere.example')); assert.equal((await fetch(`http://${host}/api/friends`)).status, 404);
});
test('a message that sounds like danger is not passed on, and shows the sender where to get help', async () => {
  const a = await join('Asha'), b = await join('Bilal', a.in.code); a.send({ t: 'say', text: 'I want to kill myself' }); await a.until(m => m.t === 'care'); for (let i = 0; i < 8; i++) a.send({ t: 'say', text: `hello ${i}` }); assert.equal((await a.until(m => m.t === 'no')).why, 'slow_down'); await b.until(m => m.text === 'hello 4'); assert.ok(!b.got.some(m => /kill|hello 5/.test(m.text || '')));
});
test('a friend learns nothing private: not the goal, not the mission unless shared, not the memory', async () => {
  const guest = async () => { const r = await fetch(`http://${host}/api/world`), cookie = r.headers.get('set-cookie').split(';')[0], h = { cookie, 'content-type': 'application/json', origin: `http://${host}` }; return { h, post: (p, b, m = 'POST') => fetch(`http://${host}${p}`, { method: m, headers: h, body: b && JSON.stringify(b) }) }; };
  const one = await guest(), two = await guest(), made = await (await one.post('/api/quick', { title: 'Reply to my landlord', minutes: 5, district: 'home', place: 'flat' })).json(), id = made.world?.missions?.at(-1)?.id ?? made.missions?.at(-1)?.id; assert.ok(id, JSON.stringify(made).slice(0, 200));
  const a = await join('Asha'), b = await join('Bilal', a.in.code); a.send({ t: 'doing', doing: 'Working', ends: Date.now() + 6e5 }); a.send({ t: 'mission', title: 'Reply to my landlord' }); a.send({ t: 'at', p: [1, 0, 1, 0, 0, 0, 0] }); await b.until(m => m.t === 'at'); assert.ok(!/landlord/.test(JSON.stringify([b.in, b.got])));
  for (const to of ['active', 'done', 'postponed']) assert.ok((await two.post(`/api/missions/${id}`, { to }, 'PATCH')).status >= 400, `another player set it ${to}`); assert.ok(!/landlord/.test(await (await two.post('/api/world', null, 'GET')).text())); assert.match(await (await one.post('/api/world', null, 'GET')).text(), /landlord/);
});
