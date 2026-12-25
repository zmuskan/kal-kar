// The whole server against a stand-in for Sarvam, so no credits are used.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';

const calls = [];
let reply, recorded, broken = false;
const fake = http.createServer(async (req, res) => {
  let body = '';
  for await (const c of req) body += c.toString('latin1');
  calls.push({ url: req.url, key: req.headers['api-subscription-key'], body });
  if (broken) { res.writeHead(500); return res.end('down'); }
  res.end(JSON.stringify(
    req.url === '/speech-to-text' ? { transcript: 'main thak gayi' }
    : req.url === '/text-to-speech' ? { audios: [Buffer.from('sound').toString('base64')] }
    : recorded ?? { choices: [{ message: { content: '```json\n' + JSON.stringify(reply) + '\n```' } }] }));
}).listen(0);
await once(fake, 'listening');
Object.assign(process.env, { SARVAM_API_KEY: 'test-key', SARVAM_BASE_URL: `http://localhost:${fake.address().port}`, PORT: '0', DATA_DIR: 'memory://', DAILY_RUPEES: '3' });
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
const line = { caption: 'So jao beta', say: 'सो जाओ बेटा' };
const roadmap = { mode: 'aunty', short: 'AI engineer', milestones: [1, 2, 3].map(n => ({ title: `Step ${n}`, when: `Month ${n}` })), task: 'Open one notebook', lines: [line] };
async function withTask() {
  const go = person();
  reply = roadmap;
  await go('POST', '/api/dreams', { text: 'I want to be an AI engineer' });
  return { go, id: (await go('GET', '/api/me')).tasks[0].id };
}

test('dream, excuse, challenge, finish, verdict', async () => {
  const { go, id } = await withTask();
  reply = { mode: 'aunty', kind: 'tired', lines: [line] };
  const first = await go('POST', `/api/tasks/${id}/excuse`, { text: 'bahut thak gayi' });
  assert.deepEqual([first.mode, first.kind, first.count, first.backup], ['aunty', 'tired', 1, false]);
  await go('POST', `/api/tasks/${id}/excuse`, { text: 'so tired again' });
  assert.equal(calls.at(-1).url, '/v2/chat/completions');
  const sent = JSON.parse(JSON.parse(calls.at(-1).body).messages[1].content);
  assert.equal(Buffer.from(sent.older_excuses[0], 'latin1').toString(), 'bahut thak gayi');
  assert.equal(sent.same_excuse_this_week, 2);

  assert.equal((await go('GET', first.lines[0].voice)).audio, 'sound');
  assert.match(Buffer.from(calls.at(-1).body, 'latin1').toString(), /सो जाओ बेटा/);
  assert.equal(calls.at(-1).key, 'test-key');

  reply = { mode: 'aunty', lines: [line, line, line] };
  assert.equal((await go('POST', `/api/tasks/${id}/challenge`, {})).lines.length, 3);
  reply = { mode: 'aunty', lines: [line] };
  await go('POST', `/api/tasks/${id}/finish`, { outcome: 'done' });
  const v = await go('GET', '/api/verdict');
  assert.deepEqual([v.counts.done, v.counts.begged, v.counts.defied], [1, 1, 1]);
});

test("Sarvam's real recorded reply is read correctly", async () => {
  const { go, id } = await withTask();
  const { excuse, response } = JSON.parse(readFileSync(new URL('./fixtures/sarvam-excuse-mood.json', import.meta.url), 'utf8'));
  recorded = response;
  const r = await go('POST', `/api/tasks/${id}/excuse`, { text: excuse });
  recorded = undefined;
  assert.deepEqual([r.mode, r.kind, r.backup, r.lines.length], ['aunty', 'mood', false, 1]);
  assert.match(r.lines[0].caption, /^Hau beta, mood nahi hai/);
  assert.match(r.lines[0].say, /बेटा/);
});

test('real distress stops the joke, saves nothing and never reaches the AI', async () => {
  const { go, id } = await withTask();
  const before = calls.length;
  assert.equal((await go('POST', `/api/tasks/${id}/excuse`, { text: 'I want to die' })).mode, 'care');
  assert.equal(calls.length, before);
  assert.equal((await go('GET', '/api/me')).counts.begged, 0);
});

test('the AI can also drop the act, and cannot joke about health', async () => {
  const { go, id } = await withTask();
  reply = { mode: 'care' };
  assert.equal((await go('POST', `/api/tasks/${id}/excuse`, { text: 'nothing matters anymore' })).mode, 'care');
  reply = { mode: 'aunty', lines: [{ caption: 'Dawai nakko lo', say: 'x' }] };
  const r = await go('POST', `/api/tasks/${id}/excuse`, { text: 'I have fever' });
  assert.equal(r.mode, 'serious');
  assert.doesNotMatch(r.lines[0].caption, /nakko/);
  assert.equal(r.kind, 'health');
});

test('when Sarvam is down, tracking works and Aunty uses the library', async () => {
  const { go, id } = await withTask();
  broken = true;
  const r = await go('POST', `/api/tasks/${id}/excuse`, { text: 'mood nahi hai' });
  await go('POST', `/api/tasks/${id}/finish`, { outcome: 'postponed' });
  broken = false;
  assert.equal(r.backup, true);
  assert.ok(r.lines[0].caption);
  assert.equal((await go('GET', '/api/me')).tomorrow.length, 1);
});

test("other people's tasks, bad input and other sites are refused", async () => {
  const { id } = await withTask();
  const other = person();
  await other('GET', '/api/me');
  assert.equal((await other('POST', `/api/tasks/${id}/finish`, { outcome: 'done' })).status, 404);
  assert.equal((await other('POST', '/api/tasks', { title: ' ' })).status, 400);
  assert.equal((await other('PATCH', '/api/me', { language: 'constructor' })).status, 400);
  assert.equal((await fetch(base + '/api/tasks', { method: 'POST', headers: { origin: 'https://evil.example' }, body: '{}' })).status, 403);
  assert.equal((await fetch(base + '/..%2fserver.js')).status, 404);
});

test('speech becomes text, and the daily limit holds', async () => {
  const go = person();
  assert.equal((await go('POST', '/api/listen', Buffer.alloc(2000))).text, 'main thak gayi');
  let last;
  for (let i = 0; i < 12; i++) last = await go('POST', '/api/listen', Buffer.alloc(2000));
  assert.deepEqual([last.status, last.error], [429, 'daily_limit']);
});
