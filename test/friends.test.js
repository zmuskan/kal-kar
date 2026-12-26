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
