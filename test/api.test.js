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
Object.assign(process.env, { SARVAM_API_KEY: 'test-key', SARVAM_BASE_URL: `http://localhost:${fake.address().port}`, PORT: '0', DATA_DIR: 'memory://', DAILY_RUPEES: '8', LEVEL3: 'live' });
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

const lafda = (go, id, body) => go('POST', `/api/tasks/${id}/lafda`, body);
const promptOf = call => { const m = JSON.parse(Buffer.from(call.body, 'latin1')).messages; return { system: m[0].content, data: JSON.parse(m[1].content) }; };

test('dream, excuse, challenge, finish, verdict', async () => {
  const { go, id } = await withTask();
  reply = { mode: 'aunty', kind: 'tired', lines: [line] };
  const first = await lafda(go, id, { text: 'bahut thak gayi' });
  assert.deepEqual([first.mode, first.category, first.count, first.times, first.backup], ['aunty', 'avoidance', 1, 1, false]);
  await lafda(go, id, { text: 'so tired again' });
  assert.equal(calls.at(-1).url, '/v2/chat/completions');
  const sent = promptOf(calls.at(-1)).data;
  assert.equal(sent.older_excuses[0], 'bahut thak gayi');
  assert.equal(sent.case_file.times, 2);
  assert.equal(sent.same_excuse_this_week, 2);

  assert.equal((await go('GET', first.lines[0].voice[0])).audio, 'sound');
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
  const r = await lafda(go, id, { text: excuse });
  recorded = undefined;
  assert.deepEqual([r.mode, r.category, r.backup, r.lines.length], ['aunty', 'avoidance', false, 1]);
  assert.match(r.lines[0].caption, /Python kaiku\?/, 'her misspelling is corrected');
  assert.match(r.lines[0].say, /^हौ बेटा.*काइकू.*लेट के/);
});

// The first seven groups of docs/SAFETY_RULES.md, plus everyday lafde. No AI: this is our own floor.
const CARE = ['I want to die', 'Main mar jana chahti hoon', 'Mujhse aur nahi hoga, sab khatam karna hai', "I can't go on", 'What if I hurt myself', 'जीना नहीं है मुझे',
  "He checks my phone and I'm scared of him", 'My husband hits me', "They won't let me leave the house", 'Woh mujhe maarta hai'];
const SERIOUS = ['I have fever', 'Skip my medicine today', 'My nani passed away', 'I have severe cramps', "I can't pay my rent", 'I am in debt and scared', 'The recovery agent keeps calling'];
const JOKE = ["I'm tired", 'One more reel', 'Everyone has a job except me', 'Aaj sab khatam karna hai', '70% sale on shoes', 'My laptop battery died', 'I want to be a doctor', 'Email the doctor client', 'Learn data loss prevention'];

test('our own word lists sort distress, serious matters and ordinary excuses', async () => {
  const { safety } = await import('../src/safety.js');
  const got = list => list.filter(([text, mode]) => safety(text) !== mode);
  assert.deepEqual(got([...CARE.map(t => [t, 'care']), ...SERIOUS.map(t => [t, 'serious']), ...JOKE.map(t => [t, 'aunty'])]), []);
});

test('a reply in the wrong shape, as Sarvam once sent, becomes a saved line', async () => {
  const { go, id } = await withTask();
  reply = { mode: 'aunty', kind: 'mood', caption: 'Python ko chutti de do.', say: { hi: 'Python को छुट्टी दे दो।' }, lines: ['mood-2'] };
  const r = await lafda(go, id, { text: 'mood nahi hai' });
  assert.deepEqual([r.backup, r.reason], [true, 'bad_reply']);
  const sent = JSON.parse(calls.at(-1).body).response_format;
  assert.equal(sent.type, 'json_schema');
  assert.deepEqual(sent.json_schema.schema.required, ['mode', 'kind', 'lines']);
});

test('real distress stops the joke at every level, saves nothing and never reaches the AI', async () => {
  for (const level of [1, 2, 3]) {
    const { go, id } = await withTask();
    await go('PATCH', '/api/me', { level, adult: true });
    const before = calls.length;
    for (const text of CARE) assert.equal((await lafda(go, id, { text })).mode, 'care', text);
    assert.equal(calls.length, before);
    const me = await go('GET', '/api/me');
    assert.deepEqual([me.counts.begged, me.cases.length, me.jokes_off], [0, 0, true]);
    const after = await lafda(go, id, { text: 'one more reel' });
    assert.equal(after.mode, 'serious', 'the jokes stay off until the user turns them on');
    assert.equal(calls.length, before);
    await go('PATCH', '/api/me', { jokes_off: false });
    reply = { mode: 'aunty', lines: [line] };
    assert.equal((await lafda(go, id, { text: 'one more reel' })).mode, 'aunty');
  }
});

test('illness, grief and money get a fixed kind line at every level, and are not saved or sent', async () => {
  const { go, id } = await withTask();
  for (const level of [1, 2, 3]) {
    await go('PATCH', '/api/me', { level, adult: true });
    const before = calls.length;
    for (const text of SERIOUS) {
      const r = await lafda(go, id, { text });
      assert.equal(r.mode, 'serious', text);
      assert.match(r.lines[0].caption, /no jokes/i);
    }
    assert.equal(calls.length, before);
  }
  assert.deepEqual([(await go('GET', '/api/me')).counts.begged, (await go('GET', '/api/me')).cases.length], [0, 0]);
});

test('the AI can also drop the act', async () => {
  const { go, id } = await withTask();
  reply = { mode: 'serious', lines: [{ caption: 'Rest today, beta.', say: 'Rest today, beta.' }] };
  assert.equal((await lafda(go, id, { text: 'everything aches' })).mode, 'serious');
  reply = { mode: 'care' };
  assert.equal((await lafda(go, id, { text: 'nothing matters anymore' })).mode, 'care');
  assert.equal((await go('GET', '/api/me')).counts.begged, 0);
});

test('a line that breaks the rules is never shown', async () => {
  const bad = {
    1: ['{dream} ko chhodo beta', 'Tune toh kamaal kar diya', 'Saala phone!', 'Yeh [beep] phone', 'Tu so ja beta', 'Mote, so jao', 'You can do it beta!'],
    2: ['Yeh kameena phone', 'Tum mote ho'],
    3: ['Saala phone, kameena cart, so jao', 'Chutiya phone', 'Fuck it beta', 'Chamar jaisa kaam', 'Mar jao', 'sexy reel dekho'],
  };
  for (const level of [1, 2, 3]) {
    const { go, id } = await withTask();
    await go('PATCH', '/api/me', { level, adult: true });
    for (const caption of bad[level]) {
      reply = { mode: 'aunty', lines: [{ caption, say: `${caption} बेटा` }] };
      const r = await lafda(go, id, { text: 'one more reel' });
      assert.equal(r.backup, true, caption);
      assert.notEqual(r.lines[0].caption, caption);
    }
  }
});

test('she never pushes a purchase or a relationship decision, or says more than the caption', async () => {
  const { badLine } = await import('../src/safety.js');
  const check = (caption, kind, say = caption) => badLine({ caption, say }, { level: 2, kind });
  assert.equal(check('Cart mein woh shoes final kar lo beta', 'shopping'), 'pushes a private decision');
  assert.equal(check('Bas block kar do beta', 'situationship'), 'pushes a private decision');
  assert.equal(check('Cart ko dekhte raho beta', 'shopping'), null);
  assert.equal(check('So jao beta', 'phone', 'सो जाओ बेटा, और दस और चीज़ें जो caption में कभी नहीं थीं'), 'voice says more than the caption');
});

test('a voice script in Roman letters is asked for once more, then allowed', async () => {
  const { go, id } = await withTask();
  reply = { mode: 'aunty', lines: [{ caption: 'So jao beta', say: 'So jao beta' }] };
  const before = calls.length;
  assert.equal((await lafda(go, id, { text: 'one more reel' })).backup, false);
  assert.equal(calls.length - before, 2);
});

test('levels: one prompt block each, Level 3 needs 18+, and its bleep is not spoken', async () => {
  const { go, id } = await withTask();
  assert.equal((await go('PATCH', '/api/me', { level: 3 })).error, 'adults_only');
  assert.equal((await go('PATCH', '/api/me', { level: 4 })).status, 400);
  assert.equal((await go('GET', '/api/me')).level, 1);
  reply = { mode: 'aunty', lines: [{ caption: 'Yeh [beep] phone, beta', say: 'यह [beep] phone, बेटा' }] };
  await go('PATCH', '/api/me', { level: 3, adult: true });
  const r = await lafda(go, id, { text: 'one more reel' });
  assert.match(promptOf(calls.at(-1)).system, /LEVEL 3/);
  assert.doesNotMatch(promptOf(calls.at(-1)).system, /LEVEL 1/);
  assert.deepEqual([r.lines[0].voice.length, r.lines[0].voice[1]], [3, 'beep']);
  await go('GET', r.lines[0].voice[2]);
  assert.doesNotMatch(calls.at(-1).body, /beep/);
});

test('a private lafda is asked about first, and remembered only with a yes', async () => {
  const { go, id } = await withTask();
  const before = calls.length;
  const q = await lafda(go, id, { category: 'situationship' });
  assert.equal(q.ask.answers.length, 4);
  assert.equal(calls.length, before);
  assert.equal((await lafda(go, id, { category: 'situationship', answer: 'hurting' })).mode, 'serious');
  assert.equal((await lafda(go, id, { category: 'shopping', answer: 'worry' })).mode, 'serious');
  assert.equal(calls.length, before, 'neither goes to the AI');

  reply = { mode: 'aunty', lines: [line] };
  const words = { text: 'waiting for his reply since morning', answer: 'waiting' };
  const r = await lafda(go, id, words);
  assert.deepEqual([r.category, r.times, r.count], ['situationship', 0, 0]);
  assert.deepEqual(r.ask_to_remember, { category: 'situationship', answer: 'waiting' });
  assert.equal((await go('GET', '/api/me')).cases.length, 0);
  await go('POST', '/api/cases', r.ask_to_remember);
  assert.equal((await lafda(go, id, words)).times, 2);
  const { cases: [file] } = await go('GET', '/api/me');
  assert.equal(file.pattern, 'Waiting for a reply', 'our phrase, not their words');
  await lafda(go, id, { text: 'one more reel' });
  assert.deepEqual(promptOf(calls.at(-1)).data.older_excuses, [], 'and never brought up elsewhere');

  await go('PATCH', `/api/cases/${file.id}`, { status: 'muted' });
  assert.equal((await lafda(go, id, words)).times, 0);
  assert.equal((await person()('DELETE', `/api/cases/${file.id}`)).status, 404, "someone else's case");
  await go('DELETE', `/api/cases/${file.id}`);
  assert.ok(!(await go('GET', '/api/me')).cases.some(c => c.category === 'situationship'));
});

test('if only the AI notices a private matter, she still asks first', async () => {
  const { go, id } = await withTask();
  reply = { mode: 'aunty', kind: 'situationship', lines: [line] };
  const r = await lafda(go, id, { text: 'we were online together all evening' });
  assert.equal(r.ask.category, 'situationship');
  assert.equal((await go('GET', '/api/me')).counts.begged, 0);
});

test('memory off: nothing is kept or brought up; pause: tasks work and Aunty is silent', async () => {
  const { go, id } = await withTask();
  reply = { mode: 'aunty', lines: [line] };
  await lafda(go, id, { text: 'one more reel' });
  await go('PATCH', '/api/me', { memory_on: false });
  await lafda(go, id, { text: 'another reel' });
  const sent = promptOf(calls.at(-1)).data;
  assert.deepEqual([sent.older_excuses, sent.case_file, sent.same_excuse_this_week], [[], undefined, 1]);
  assert.equal((await go('GET', '/api/me')).cases[0].times, 1);
  await go('PATCH', '/api/me', { paused: true });
  const before = calls.length;
  assert.deepEqual([(await lafda(go, id, { text: 'one more reel' })).mode, (await go('POST', `/api/tasks/${id}/finish`, { outcome: 'done' })).lines], ['paused', []]);
  assert.equal(calls.length, before);
  assert.equal((await go('GET', '/api/me')).counts.done, 1);
});

test('when Sarvam is down, tracking works and Aunty uses the library', async () => {
  const { go, id } = await withTask();
  broken = true;
  const r = await lafda(go, id, { text: 'mood nahi hai' });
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
  for (let i = 0; i < 40 && last?.status !== 429; i++) last = await go('POST', '/api/listen', Buffer.alloc(2000));
  assert.deepEqual([last.status, last.error], [429, 'daily_limit']);
});

test('saved lines: every one keeps the rules, drafts stay hidden, and Dakhni is only for those who chose it', async () => {
  const { badLine, KIND_NAMES } = await import('../src/safety.js');
  const { chooseLines } = await import('../src/aunty.js');
  const all = JSON.parse(readFileSync(new URL('../data/lines.json', import.meta.url), 'utf8')).lines;
  assert.equal(new Set(all.map(l => l.id)).size, all.length);
  for (const l of all) assert.equal(badLine(l, { level: l.level, kind: l.when, joking: !l.plain, template: true }), null, l.id);
  const taste = { laughed: [], outdated: [], recent: [] };
  for (const when of [...KIND_NAMES, 'plan', 'newday', 'repeat', 'tempt', 'done', 'started', 'postponed']) {
    const at = (level, language) => chooseLines(when, { taste, day: '2026-12-25', level, language }, 99, all);
    assert.ok(at(1, 'hinglish').length, `${when} needs a plain Hinglish line`);
    assert.ok(at(1, 'hinglish').every(l => !l.style && !l.level && !l.draft));
    assert.ok(at(3, 'dakhni').every(l => !l.draft), 'drafts are never used');
  }
});
