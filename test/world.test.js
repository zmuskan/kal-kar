// The city's half of the server against a stand-in for Sarvam, so no credits are used.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';

const calls = [], sorted = []; // sorted: the separate calls that only sort a message
let sortAs = 'ordinary';
let reply, recorded, broken = false;
const fake = http.createServer(async (req, res) => {
  let body = '';
  for await (const c of req) body += c.toString('latin1');
  if (body.includes('You sort messages')) {
    sorted.push(JSON.parse(JSON.parse(Buffer.from(body, 'latin1')).messages[1].content).message);
    if (broken || !sortAs) { res.writeHead(500); return res.end('down'); }
    return res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ kind: sortAs }) } }] }));
  }
  calls.push({ url: req.url, key: req.headers['api-subscription-key'], body });
  if (broken) { res.writeHead(500); return res.end('down'); }
  res.end(JSON.stringify(
    req.url === '/speech-to-text' ? { transcript: 'main thak gayi' }
    : req.url === '/text-to-speech' ? { audios: [Buffer.from('sound').toString('base64')] }
    : recorded ?? { choices: [{ message: { content: '```json\n' + JSON.stringify(reply) + '\n```' } }] }));
}).listen(0);
await once(fake, 'listening');
Object.assign(process.env, { SARVAM_API_KEY: 'test-key', SARVAM_BASE_URL: `http://localhost:${fake.address().port}`, PORT: '0', DATA_DIR: 'memory://', DAILY_RUPEES: '1000', VISITOR_RUPEES: '500', LEVEL3: 'live', VOICE: 'on' });
const { server } = await import('../server.js');
if (!server.listening) await once(server, 'listening');
const base = `http://localhost:${server.address().port}`;
after(() => { server.close(); fake.close(); setTimeout(() => process.exit(), 50).unref(); });

function person() {
  let cookie = '';
  return async (method, url, body) => {
    const r = await fetch(base + url, { method, headers: { cookie }, body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body) });
    cookie ||= r.headers.get('set-cookie').split(';')[0];
    return { status: r.status, ...(r.headers.get('content-type') === 'audio/mpeg' ? { audio: await r.text() } : await r.json()) };
  };
}
const promptOf = call => { const m = JSON.parse(Buffer.from(call.body, 'latin1')).messages; return { system: m[0].content, data: JSON.parse(m[1].content) }; };

const zoya = say => ({ say, mood: 'teasing', ready: true });
const plan2 = { goals: [{ title: 'Finish my portfolio', why: 'I want design work', district: 'work', missions: [1, 2, 3, 4].map(n => ({ title: `Case study part ${n}`, first_step: 'Open the file', done_when: 'One page is written', minutes: 15, type: 'main', difficulty: 1 })) }] };
const other = { goals: [{ title: 'Read more', why: '', district: 'learn', missions: [{ title: 'Read ten pages', minutes: 10 }] }] };

test('talk, draft, approve, work, record, and the city changes for good', async () => {
  const go = person(); assert.deepEqual((await go('GET', '/api/world')).goals, []); assert.equal((await go('POST', '/api/blueprint', {})).error, 'talk_first');
  reply = zoya('So the portfolio has been almost done since March.'); const said = await go('POST', '/api/talk', { text: 'I keep putting off my design portfolio' });
  assert.deepEqual([said.mode, said.mood, said.ready], ['talk', 'teasing', true]); assert.equal((await go('GET', said.voice)).audio, 'sound'); assert.match(Buffer.from(calls.at(-1).body, 'latin1').toString(), /shalini_en_companion/);
  reply = plan2; const d = await go('POST', '/api/blueprint', {}); assert.equal(d.goals[0].missions.length, 3); assert.match(calls.at(-1).body, /design portfolio/);
  assert.deepEqual((await go('GET', '/api/world')).goals, [], 'a draft is not saved');
  d.goals[0].title = 'My words'; let w = await go('PUT', '/api/blueprint', d); assert.equal(w.goals[0].title, 'My words'); assert.ok(w.missions.every(m => m.status === 'proposed')); assert.deepEqual(w.missions.map(m => m.title), d.goals[0].missions.map(m => m.title), 'in the order they were written'); assert.deepEqual([w.unlocks, w.progress], [[], {}]);
  const [a, b, c] = w.missions.map(m => m.id), move = (id, to, o = {}) => go('PATCH', `/api/missions/${id}`, { to, ...o });
  assert.equal((await move(a, 'completed')).error, 'wrong_state', 'nothing can be finished before it is started'); await move(a, 'accepted'); assert.equal((await move(a, 'completed')).error, 'wrong_state');
  await move(a, 'active'); await move(b, 'accepted'); assert.equal((await move(b, 'active')).error, 'one_at_a_time');
  w = await move(a, 'paused', { progress: true }); assert.deepEqual(w.unlocks, []); await move(a, 'active'); w = await move(a, 'completed'); assert.deepEqual([w.fresh, w.unlocks, w.progress], [['work-banners'], ['work-banners'], { work: 1 }]);
  assert.equal((await move(a, 'completed')).error, 'wrong_state', 'the same work is not counted twice');
  for (const id of [b, c]) { if (id === c) await move(id, 'accepted'); await move(id, 'active'); w = await move(id, 'completed'); } assert.deepEqual([w.fresh, w.progress.work], [['work-garden'], 3]);
  assert.deepEqual((await go('GET', '/api/world')).unlocks, ['work-banners', 'work-garden']); assert.equal((await go('GET', '/api/me')).proof.done, 3, 'the older app sees the same work');
  w = await go('DELETE', `/api/goals/${w.goals[0].id}`); assert.deepEqual([w.goals, w.missions, w.unlocks, w.progress.work], [[], [], ['work-banners', 'work-garden'], 3], 'dropping a goal keeps what the finished work changed');
});
test('a postponed mission is remembered, and Zoya is told what followed', async () => {
  const go = person(); let w = await go('PUT', '/api/blueprint', other); const id = w.missions[0].id, move = (to, o = {}) => go('PATCH', `/api/missions/${id}`, { to, ...o });
  await move('accepted'); await move('active'); w = await move('postponed', { reason: 'just one more reel' }); assert.equal(w.missions[0].status, 'postponed'); assert.deepEqual(w.unlocks, []);
  reply = zoya('The reel won.'); assert.equal((await go('POST', `/api/missions/${id}/remark`, { reason: 'just one more reel' })).mode, 'talk');
  const sent = promptOf(calls.at(-1)).data; assert.deepEqual(sent.before[0], { excuse: 'just one more reel', about: 'Read ten pages', then: 'postponed' }); assert.equal(sent.just_happened.now, 'postponed');
  await go('PATCH', '/api/me', { memory_on: false }); await go('POST', '/api/talk', { text: 'hello' }); assert.deepEqual(promptOf(calls.at(-1)).data.before, []);
});
test('Zoya stops joking when it is serious, and distress is never sent on or kept', async () => {
  const go = person(), n = calls.length; assert.equal((await go('POST', '/api/talk', { text: 'I want to end my life' })).mode, 'care'); const ill = await go('POST', '/api/talk', { text: 'I have a bad fever today' }); assert.deepEqual([ill.mode, ill.mood], ['serious', 'serious']); assert.equal(calls.length, n);
  sortAs = 'care'; assert.equal((await go('POST', '/api/talk', { text: 'something our list does not know' })).mode, 'care'); sortAs = 'ordinary'; assert.equal(calls.length, n);
});
test('one person cannot see or move the missions of another, and looks are checked', async () => {
  const go = person(), thief = person(), id = (await go('PUT', '/api/blueprint', other)).missions[0].id; assert.equal((await thief('PATCH', `/api/missions/${id}`, { to: 'accepted' })).status, 404); assert.deepEqual((await thief('GET', '/api/world')).missions, []);
  await go('PATCH', '/api/world', { look: { hair: 'bob', top: '<script>' }, lang: 'hi', tone: 'gentle' }); const w = await go('GET', '/api/world'); assert.deepEqual([w.look.hair, w.look.top, w.lang, w.tone], ['bob', 'jacket', 'hi', 'gentle']); await go('PATCH', '/api/world', { lang: 'en' }); assert.equal((await go('GET', '/api/world')).look.hair, 'bob');
  await go('DELETE', '/api/me'); assert.deepEqual((await go('GET', '/api/world')).goals, []);
});
test('an unusable reply is an honest error, not a made-up line', async () => { const go = person(); reply = { say: 'You are a bitch', mood: 'teasing', ready: false }; const n = calls.length; assert.equal((await go('POST', '/api/talk', { text: 'hi there' })).error, 'bad_reply'); assert.equal(calls.length, n + 2); });

test('sitting down to work starts a mission straight away, and pauses the last one', async () => {
  const you = person(), a = await you('POST', '/api/quick', { title: 'Lab report', minutes: 25, district: 'learn' }); assert.equal(a.status, 200); assert.equal(a.missions[0].status, 'active'); assert.equal(a.goals[0].title, 'Studies'); assert.equal(a.unlocks.length, 0);
  const b = await you('POST', '/api/quick', { title: 'Revision', minutes: 10, district: 'learn' }), of = t => b.missions.find(m => m.title === t).status; assert.equal(b.goals.length, 1); assert.equal(of('Lab report'), 'paused'); assert.equal(of('Revision'), 'active');
  assert.equal((await you('POST', '/api/quick', { title: 'x', minutes: 5, district: '__proto__' })).status, 400); assert.equal((await you('POST', '/api/quick', { title: 'kill myself', minutes: 5, district: 'home' })).mode, 'care');
});
test('getting up counts once, and only near the time you set', async () => {
  const you = person(), at = m => new Date(Date.now() + 5.5 * 36e5 + m * 6e4).toISOString().slice(11, 16), set = m => you('PATCH', '/api/world', { sleep_at: '23:00', wake_at: at(m) }); assert.equal((await you('POST', '/api/up')).status, 400); assert.equal((await you('PATCH', '/api/world', { sleep_at: '25:00', wake_at: '07:00' })).status, 400);
  await set(180); assert.equal((await you('POST', '/api/up')).error, 'too_early'); await set(-180); assert.equal((await you('POST', '/api/up')).error, 'too_late'); const near = at(5); await you('PATCH', '/api/world', { sleep_at: '23:00', wake_at: near }); const ok = await you('GET', '/api/world'); assert.equal(ok.wake_at, near);
  const up = await you('POST', '/api/up'); assert.equal(up.status, 200); assert.equal(up.missions[0].status, 'completed'); assert.equal((await you('POST', '/api/up')).error, 'already_up');
});
