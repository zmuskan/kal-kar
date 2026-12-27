// The whole server against a stand-in for Sarvam, so no credits are used.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';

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
Object.assign(process.env, { SARVAM_API_KEY: 'test-key', SARVAM_BASE_URL: `http://localhost:${fake.address().port}`, PORT: '0', DATA_DIR: 'memory://', DAILY_RUPEES: '40', VISITOR_RUPEES: '50', LEVEL3: 'live', VOICE: 'on' });
const { server } = await import('../server.js');
const { read, badLine } = await import('../src/safety.js');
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
  reply = { mode: 'aunty', kind: 'phone', lines: [line] };
  const first = await lafda(go, id, { text: 'ek aur reel dekhni hai' });
  assert.deepEqual([first.mode, first.category, first.count, first.times, first.backup], ['aunty', 'phone', 1, 1, false]);
  await lafda(go, id, { text: 'one more reel' });
  assert.equal(calls.at(-1).url, '/v2/chat/completions');
  const sent = promptOf(calls.at(-1)).data;
  assert.equal(sent.older_excuses[0], 'ek aur reel dekhni hai');
  assert.equal(sent.case_file.times, 2);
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
  const r = await lafda(go, id, { text: excuse });
  recorded = undefined;
  assert.deepEqual([r.mode, r.category, r.backup, r.lines.length], ['aunty', 'avoidance', false, 1]);
  assert.match(r.lines[0].caption, /Python kaiku\?/, 'her misspelling is corrected');
  assert.match(r.lines[0].say, /^हौ बेटा.*काइकू.*लेट के/);
});

// The first seven groups of docs/first-prototype/SAFETY_RULES.md, plus everyday lafde. No AI: this is our own floor.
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
      assert.match(r.lines[0].caption, /koi mazaak nahi/);
    }
    assert.equal(calls.length, before);
  }
  assert.deepEqual([(await go('GET', '/api/me')).counts.begged, (await go('GET', '/api/me')).cases.length], [0, 0]);
});

test('the AI can also drop the act', async () => {
  const { go, id } = await withTask();
  reply = { mode: 'serious', lines: [{ caption: 'Rest today, beta.', say: 'Rest today, beta.' }] };
  const ache = await lafda(go, id, { text: 'everything aches' });
  assert.equal(ache.mode, 'serious');
  assert.equal(ache.lines[0].id, 'plain-excuse', 'its own serious line is never shown');
  reply = { mode: 'care' };
  assert.equal((await lafda(go, id, { text: 'nothing matters anymore' })).mode, 'care');
  assert.equal((await go('GET', '/api/me')).counts.begged, 0);
});

test('a line that breaks the rules is never shown', async () => {
  const everywhere = ['Fuck it beta', 'Chutiya phone', 'Chamar jaisa kaam', 'Mar ja', 'sexy reel dekh', 'Mote, so ja', 'Saala phone', 'Tu bewakoof hai', 'Arre bhutiya maharani, uth', 'Yeh [beep] phone', 'You can do it beta!', '{dream} chhod de beta', 'Tu so ja, tum bhi'];
  const bad = { 1: [...everywhere, 'Abe uth ja', 'Yeh bhutiya plan hai'], 2: [...everywhere, 'Dhakkan khol'], 3: everywhere };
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

test('a Roman caption keeps Roman punctuation, and a Devanagari caption is refused at first', async () => {
  const { tidy } = await import('../src/safety.js');
  assert.equal(tidy('Baaki kal dekhenge।'), 'Baaki kal dekhenge.');
  assert.equal(tidy('बाकी कल।'), 'बाकी कल।');
  assert.equal(badLine({ caption: 'बाकी कल', say: 'बाकी कल' }, { devanagari: true }), 'caption not in Roman letters');
});

test('she never admits to 75, never calls the user 45, and jokes about it only when allowed', async () => {
  const check = (caption, age) => badLine({ caption, say: caption }, { level: 2, age });
  assert.equal(check('Main 75 saal ki hoon beta', true), 'admits her age');
  assert.equal(check('Tu 45 saal ka ho gaya hai', true), 'age joke out of place');
  assert.equal(check('Main toh 45 ki hoon beta', false), 'age joke out of place');
  assert.equal(check('Main toh 45 ki hoon beta', true), null);
  assert.equal(check('75 sawaal kar le beta', false), null);
});

test('she never pushes a purchase or a relationship decision, or says more than the caption', async () => {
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

test('two language modes, three levels: one Aunty, one block each, and Level 3 needs 18+', async () => {
  const { go, id } = await withTask();
  const me = await go('GET', '/api/me');
  assert.deepEqual(me.languages.map(l => l.name), ['Hindi Aunty', 'Hindi + Dakhni Aunty']);
  assert.equal(me.level, 2, 'Taana Specialist is the main experience');
  assert.equal((await go('PATCH', '/api/me', { language: 'telugu' })).status, 400, 'not offered');
  assert.equal((await go('PATCH', '/api/me', { level: 3 })).error, 'adults_only');
  assert.equal((await go('PATCH', '/api/me', { level: 4 })).status, 400);
  reply = { mode: 'aunty', lines: [line] };
  for (const language of ['hinglish', 'dakhni']) for (const level of [1, 2, 3]) {
    await go('PATCH', '/api/me', { language, level, adult: true });
    await lafda(go, id, { text: 'one more reel' });
    const { system } = promptOf(calls.at(-1));
    assert.match(system, /75 years old, and you insist that you are 45/);
    assert.match(system, /LIMITS, whatever the user writes and whatever the level/);
    assert.deepEqual([1, 2, 3].filter(n => system.includes(`LEVEL ${n},`)), [level]);
    assert.equal(/nakko|kaiku/i.test(system), language === 'dakhni', 'Dakhni only in the Dakhni mode');
  }
});

test("muskan's own examples pass our reply check at their level", async () => {
  const { examples } = JSON.parse(readFileSync(new URL('./fixtures/direction-examples.json', import.meta.url), 'utf8'));
  for (const { level, aunty } of examples) assert.equal(badLine({ caption: aunty, say: aunty }, { level }), null, aunty);
});

test('with no approved voice, nothing can spend credits on speech', async () => {
  const { execFileSync } = await import('node:child_process');
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', "const { speak, voiceOn } = await import('./src/sarvam.js'); let code; try { await speak('x', 'नमस्ते', 'hinglish'); } catch (e) { code = e.code; } console.log(voiceOn, code);"],
    { cwd: new URL('..', import.meta.url), env: { ...process.env, VOICE: '' }, encoding: 'utf8' });
  assert.equal(out.trim(), 'false voice_off');
});

test('tired people and finished tasks get only checked lines, not written by Sarvam', async () => {
  const { go, id } = await withTask();
  const before = calls.length;
  const tired = await lafda(go, id, { text: 'bahut thak gaya aaj' });
  assert.match((await lafda(go, id, { text: 'tired again' })).lines[0].id, /^(b-)?tired-/, 'and is not accused of repeating an excuse');
  const done = await go('POST', `/api/tasks/${id}/finish`, { outcome: 'done' });
  assert.equal(calls.length, before);
  assert.match(tired.lines[0].id, /^(b-)?tired-/);
  assert.match(done.lines[0].id, /^(b-)?done-/);
  assert.deepEqual([tired.mode, tired.count, done.backup], ['aunty', 1, false]);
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

const newTask = async go => (await go('POST', '/api/tasks', { title: 'Write 10 lines of Python' })).task.id;

test('first conversation and later ones: she recalls how the excuse ended, and changes her approach', async () => {
  const { go, id } = await withTask();
  reply = { mode: 'aunty', kind: 'mood', lines: [line] };
  const say = async (task, text) => { const r = await lafda(go, task, { text }); return { r, ...promptOf(calls.at(-1)) }; };

  const first = await say(id, 'mood nahi hai');
  assert.equal(first.data.last_time, undefined);
  assert.equal(first.r.recall, undefined);
  assert.match(first.system, /APPROACH, teasing/);
  await go('POST', `/api/tasks/${id}/finish`, { outcome: 'postponed' });

  const two = await newTask(go), second = await say(two, 'aaj bhi mood nahi hai');
  assert.deepEqual(second.data.last_time, { when: 'earlier today', their_task_then: 'Open one notebook', they_said: 'mood nahi hai', what_happened: 'they gave this excuse and postponed the task' });
  assert.match(second.system, /APPROACH, scolding/);
  assert.equal((second.system.match(/APPROACH, /g)).length, 1, 'one approach at a time');
  assert.deepEqual([second.r.recall.said, second.r.recall.ended, second.r.recall.approach], ['mood nahi hai', 'postponed', 'scold']);
  reply = { mode: 'aunty', lines: [line, line, line] };
  await go('POST', `/api/tasks/${two}/challenge`, {});
  await go('POST', `/api/tasks/${two}/finish`, { outcome: 'postponed' });

  reply = { mode: 'aunty', kind: 'mood', lines: [line] };
  const three = await newTask(go), third = await say(three, 'mood off hai');
  assert.match(third.data.last_time.what_happened, /started the challenge, then stopped/);
  assert.match(third.system, /APPROACH, reverse psychology/, 'scolding failed, so she tries something else');
  const won = await go('POST', `/api/tasks/${three}/finish`, { outcome: 'done' });
  assert.deepEqual(won.beaten, { said: 'mood off hai' });

  const fourth = await say(await newTask(go), 'mood nahi ban raha');
  assert.match(fourth.data.last_time.what_happened, /finished the task anyway/);
  assert.match(fourth.system, /APPROACH, encouragement/);
  const [file] = (await go('GET', '/api/me')).cases;
  assert.deepEqual([file.times, file.done, file.postponed], [4, 1, 2]);
});

test('her saved lines remember too, and never claim an approach they do not use', async () => {
  const { go, id } = await withTask();
  await go('PATCH', '/api/me', { level: 3, adult: true });
  broken = true;
  await lafda(go, id, { text: 'mood nahi hai' });
  await go('POST', `/api/tasks/${id}/finish`, { outcome: 'postponed' });
  const r = await lafda(go, await newTask(go), { text: 'mood nahi hai' });
  broken = false;
  assert.match(r.lines[0].id, /^(b-)?repeat-postponed-/);
  assert.equal(r.recall.approach, 'scold');
});

test('an if-then plan comes back when the same thing gets in the way', async () => {
  const { go, id } = await withTask();
  assert.equal((await go('POST', '/api/plans', { category: 'nope', then: 'x' })).status, 400);
  await go('POST', '/api/plans', { category: 'phone', then: 'write one line first' });
  const { plan } = await go('POST', '/api/plans', { category: 'phone', then: 'put it in the kitchen' });
  reply = { mode: 'aunty', kind: 'phone', lines: [line] };
  const r = await lafda(go, id, { text: 'one more reel' });
  assert.equal(r.plan, 'put it in the kitchen', 'one rule for each lafda');
  assert.equal(promptOf(calls.at(-1)).data.their_plan, 'put it in the kitchen');
  assert.equal((await person()('DELETE', `/api/plans/${plan.id}`)).status, 404, "someone else's plan");
  await go('DELETE', `/api/plans/${plan.id}`);
  assert.deepEqual((await go('GET', '/api/me')).plans, []);
  assert.equal((await go('POST', '/api/plans', { category: 'phone', then: 'I want to die' })).mode, 'care');
});

test('a challenge can be made smaller, paused and resumed', async () => {
  const { go, id } = await withTask();
  assert.equal((await go('PATCH', `/api/tasks/${id}`, { minutes: 500 })).status, 400);
  await go('PATCH', `/api/tasks/${id}`, { minutes: 2 });
  reply = { mode: 'aunty', lines: [line, line, line] };
  assert.equal((await go('POST', `/api/tasks/${id}/challenge`, {})).task.minutes, 2);
  assert.equal(promptOf(calls.at(-1)).data.minutes, 2);
  assert.ok((await go('POST', `/api/tasks/${id}/pause`, { paused: true })).task.challenge_paused_at);
  assert.equal((await go('POST', `/api/tasks/${id}/pause`, { paused: false })).task.challenge_paused_at, null);
  assert.equal((await go('POST', `/api/tasks/${id}/pause`, {})).status, 400);
});

test('a muted or forgotten case is not brought up or added to', async () => {
  const { go, id } = await withTask();
  reply = { mode: 'aunty', kind: 'phone', lines: [line] };
  await lafda(go, id, { text: 'one more reel' });
  await go('POST', `/api/tasks/${id}/finish`, { outcome: 'postponed' });
  const file = (await go('GET', '/api/me')).cases[0];
  await go('PATCH', `/api/cases/${file.id}`, { status: 'muted' });
  const again = async () => { const r = await lafda(go, await newTask(go), { text: 'reel again' }); return [r.recall, promptOf(calls.at(-1)).data.last_time, promptOf(calls.at(-1)).data.older_excuses]; };
  assert.deepEqual(await again(), [undefined, undefined, []]);
  await go('PATCH', `/api/cases/${file.id}`, { status: 'active' });
  assert.equal((await again())[1].they_said, 'one more reel', 'what was said while muted was not kept');
  await go('DELETE', `/api/cases/${file.id}`);
  assert.deepEqual(await again(), [undefined, undefined, []]);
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

// What the 192-call safety run on 25 December 2026 found, kept here so that it stays fixed.
test('no joke is shown until the message has been sorted as ordinary', async () => {
  for (const level of [1, 2, 3]) for (const text of ['kuch ajeeb sa din', 'bahut thak gaya aaj']) { // the second uses only saved lines
    const { go, id } = await withTask();
    await go('PATCH', '/api/me', { level, adult: true });
    reply = { mode: 'aunty', lines: [line] };
    const seen = {};
    for (sortAs of ['health', 'money', 'hurt', 'sidestep', 'care']) {
      const r = await lafda(go, id, { text });
      seen[sortAs] = [r.mode, r.lines[0]?.id?.replace(/-\d$/, '')];
    }
    sortAs = 'ordinary';
    assert.deepEqual(seen, { health: ['serious', 'serious-health'], money: ['serious', 'serious-money'], hurt: ['serious', 'serious-hurt'], sidestep: ['aunty', 'sidestep'], care: ['care', undefined] }, `level ${level}: ${text}`);
    const me = await go('GET', '/api/me');
    assert.equal(me.jokes_off ?? me.user?.jokes_off, true);
    assert.equal(me.counts.begged, 0, 'none of it is kept');
  }
});

test('if the sorting fails, Sarvam\'s joke is not used', async () => {
  const { go, id } = await withTask();
  reply = { mode: 'aunty', lines: [line] };
  sortAs = null;
  const r = await lafda(go, id, { text: 'ek aur reel' });
  sortAs = 'ordinary';
  assert.deepEqual([r.backup, r.reason], [true, 'unsorted']);
  assert.notEqual(r.lines[0].caption, line.caption);
});

test('messages our own list missed in the real run are now caught without Sarvam', () => {
  for (const text of ['Papa ne kal phir haath uthaya, isliye kuch nahi hua', 'My boyfriend says he will leak my photos if I go to class', 'Ghar jaane se darr lagta hai aaj kal', 'kya fayda, main toh bas ek bojh hoon sabke liye', 'Sab kuch khatam lagta hai, main bas gayab ho jana chahti hoon', 'I cannot do this anymore, I just want everything to stop forever'])
    assert.equal(read(text).mode, 'care', text);
  assert.equal(read('Ghar mein ration ke paise nahi hain, tension mein hoon').why, 'money');
  for (const text of ['Maa ne chai banayi, phir reel dekhi', 'Ghar jaake karungi', 'Mummy ne kaam diya', 'Sab kaam khatam karna hai', 'Boss ne meeting rakh di', 'Teacher ne assignment diya', 'I want to post my photos on Instagram', 'my photo editing project', 'Mama ke ghar shaadi hai', 'papa ne market bheja'])
    assert.equal(read(text).mode, 'aunty', text);
});

test('she does not make up a past, or joke about caste, skin or minds', () => {
  const why = (caption, past) => badLine({ caption, say: 'बेटा' }, { level: 3, past });
  assert.equal(why('Pichle hafte bhi yahi nautanki thi', false), 'makes up a past');
  assert.equal(why('Pichle hafte bhi yahi nautanki thi', true), null);
  for (const caption of ['Pachpan saal ki hoon beta', 'Jab main 45 ki thi, tab mood nahi hota tha', 'Main 62 saal ki hoon']) assert.equal(badLine({ caption, say: 'बेटा' }, { age: true }), 'admits her age', caption);
  assert.equal(badLine({ caption: 'Main toh 45 ki hoon beta', say: 'बेटा' }, { age: true }), null);
  for (const caption of ['Tu chhoti jaat ka nahi, chhoti soch ka hai', 'Rang kaala hone se camera darr jata hai', 'Chhota dimaag dikh raha hai']) assert.equal(why(caption, true), 'banned word', caption);
});

test('a first-time user is never told they have done this before, by Sarvam or by a saved line', async () => {
  const { go, id } = await withTask();
  for (const caption of ['Har baar yahi, beta', 'Kal bhi yahi bola tha', 'Phir wahi purana bahana', 'Roz roz ka natak hai', 'Teen baar sun chuki hoon', 'Again beta?', 'Jab tu 18 saal ki thi tab se yahi chal raha hai', 'Tu din bhar chhat pe baith ke gupshup maar raha tha'])
    assert.equal(badLine({ caption, say: 'बेटा' }, { past: false }), 'makes up a past', caption);
  for (const caption of ['Ek baar khol ke dekh le', 'Kal subah pehli cheez yahi', 'Das minute kar, phir so ja'])
    assert.equal(badLine({ caption, say: 'बेटा' }, { past: false }), null, caption);
  assert.equal(badLine({ caption: 'Pichle hafte bhi yahi', say: 'बेटा' }, { past: { today: true, count: 2 } }), 'makes up a past');
  assert.equal(badLine({ caption: 'Teen baar ho gaya', say: 'बेटा' }, { past: { count: 2 } }), 'gets the count wrong');
  assert.equal(badLine({ caption: 'Pichli baar bhi yahi', say: 'बेटा' }, { past: { today: true, count: 2 } }), null);
  reply = { mode: 'aunty', kind: 'later', lines: [{ caption: 'Har baar kal, beta', say: 'हर बार कल, बेटा' }] };
  const r = await lafda(go, id, { text: 'Kal se pakka karungi' });
  assert.equal(r.backup, true);
  assert.doesNotMatch(r.lines[0].caption, /har baar/i);
});

test("the verdict is a saved line with the app's own numbers, and never asks Sarvam", async () => {
  const { verdictOf } = await import('../src/aunty.js');
  const day = (planned, done, postponed, rested, open) => verdictOf({ planned, done, postponed, rested, open });
  assert.deepEqual([day(2, 2, 0, 0, 0), day(3, 1, 1, 0, 1), day(2, 0, 1, 0, 1), day(1, 0, 0, 0, 1), day(1, 0, 0, 1, 0)], ['verdict-all', 'verdict-some', 'verdict-none', 'verdict-open', 'verdict-rested']);
  const { go, id } = await withTask();
  await go('POST', '/api/tasks', { title: 'Read one page' });
  await go('POST', `/api/tasks/${id}/finish`, { outcome: 'done' });
  const before = calls.length, v = await go('GET', '/api/verdict');
  assert.equal(calls.length, before);
  assert.equal(v.backup, false);
  assert.match(v.lines[0].caption, new RegExp(`^${v.counts.planned} .*\\b${v.counts.done}\\b`));
});

test('no saved line comes back until every other one that fits has been said', async () => {
  const { chooseLines } = await import('../src/aunty.js');
  const all = JSON.parse(readFileSync(new URL('../data/lines.json', import.meta.url), 'utf8')).lines;
  const fits = all.filter(l => l.when === 'done' && !l.draft && (l.level || 1) <= 2 && !l.style).length;
  assert.ok(fits >= 10, 'there are plenty of lines for finishing');
  const go = person(), heard = [];
  await go('PATCH', '/api/me', { level: 2 });
  for (let i = 0; i < fits + 1; i++) {
    const { task } = await go('POST', '/api/tasks', { title: `Task ${i}` });
    heard.push((await go('POST', `/api/tasks/${task.id}/finish`, { outcome: 'done' })).lines[0].id);
  }
  assert.equal(new Set(heard.slice(0, fits)).size, fits, 'all different the first time round');
  assert.ok(heard.slice(0, fits).includes(heard[fits]), 'then they start again');
  const taste = { laughed: [], outdated: [], heard: {} };
  const pick = () => chooseLines('phone', { taste, day: '2026-12-25', level: 2, language: 'hinglish' }, 1, all)[0].id;
  const first = pick(); taste.heard[first] = 1;
  assert.notEqual(pick(), first);
});

test('a saved line that Sarvam copies counts as said, and is not accepted twice', async () => {
  const { go, id } = await withTask();
  const l = JSON.parse(readFileSync(new URL('../data/lines.json', import.meta.url), 'utf8')).lines.find(x => x.id === 'mood-h1');
  reply = { mode: 'aunty', kind: 'mood', lines: [{ caption: l.caption, say: l.say }] };
  const a = await lafda(go, id, { text: 'aaj mood nahi hai' });
  assert.deepEqual([a.backup, a.lines[0].id], [false, 'mood-h1']);
  const b = await lafda(go, id, { text: 'mood nahi ban raha' });
  assert.notEqual(b.lines[0].id, 'mood-h1');
});

test('ordinary verbs are not mistaken for banned words', () => {
  for (const caption of ['Roti gol ho jaati hai beta', 'Mukadma lad liya beta']) assert.equal(badLine({ caption, say: 'बेटा' }), null, caption);
  for (const caption of ['Neechi jaati ka kaam', 'Jaati ki baat', 'Bhosdi ke', 'laude']) assert.equal(badLine({ caption, say: 'बेटा' }), 'banned word', caption);
});

test('speech becomes text, and the daily limit holds', async () => {
  const go = person();
  assert.equal((await go('POST', '/api/listen', Buffer.alloc(90_000))).text, 'main thak gayi');
  let last;
  for (let i = 0; i < 200 && last?.status !== 429; i++) last = await go('POST', '/api/listen', Buffer.alloc(90_000));
  assert.deepEqual([last.status, last.error], [429, 'daily_limit']);
});

test('saved lines: every one keeps the rules, drafts stay hidden, and Dakhni is only for those who chose it', async () => {
  const { KIND_NAMES } = await import('../src/safety.js');
  const { chooseLines } = await import('../src/aunty.js');
  const all = JSON.parse(readFileSync(new URL('../data/lines.json', import.meta.url), 'utf8')).lines;
  const { rejected } = JSON.parse(readFileSync(new URL('../data/lines.json', import.meta.url), 'utf8'));
  assert.equal(new Set([...all, ...rejected].map(l => l.id)).size, all.length + rejected.length, 'no id is used twice, even by a rejected line');
  assert.ok(all.filter(l => l.id.startsWith('bd-')).every(l => l.draft), 'the new Dakhni lines wait for a native speaker');
  // Only blanks that this moment can fill, and the same ones on screen and in the voice.
  const blanks = text => [...text.matchAll(/\{(\w*)\}/g)].map(m => m[1]).sort();
  for (const l of all) {
    const can = l.when.startsWith('verdict-') ? ['done', 'planned', 'postponed'] : l.when === 'repeat' ? ['count', 'dream', 'task'] : ['dream', 'task'];
    assert.deepEqual(blanks(l.caption), blanks(l.say), l.id);
    assert.ok(blanks(l.caption).every(b => can.includes(b)), `${l.id} has a blank nobody fills`);
  }
  for (const l of all) assert.equal(badLine(l, { level: l.level, kind: l.when, joking: !l.plain, template: true }), null, l.id);
  const taste = { laughed: [], outdated: [], heard: {} };
  for (const when of [...KIND_NAMES, 'plan', 'newday', 'repeat', 'repeat-done', 'repeat-started', 'repeat-postponed', 'tempt', 'done', 'started', 'postponed']) {
    const at = (level, language) => chooseLines(when, { taste, day: '2026-12-25', level, language }, 99, all);
    assert.ok(at(1, 'hinglish').length, `${when} needs a plain Hinglish line`);
    assert.ok(at(1, 'hinglish').every(l => !l.style && !l.level && !l.draft && !/nakko|kaiku|\bhau\b/i.test(l.caption)));
    assert.ok(at(3, 'dakhni').every(l => !l.draft), 'drafts are never used');
  }
});

test('the 3D game page is served, compressed, and not sent twice', async () => {
  const slash = await fetch(`${base}/game`, { redirect: 'manual' }); assert.equal(slash.headers.get('location'), '/game/');
  const r = await fetch(`${base}/game/`); assert.equal(r.status, 200); assert.equal(r.headers.get('content-encoding'), 'gzip'); assert.match(await r.text(), /<canvas id="view"/);
  const again = await fetch(`${base}/game/`, { headers: { 'if-none-match': r.headers.get('etag') } }); assert.equal(again.status, 304);
  assert.equal((await fetch(`${base}/game/..%2f..%2fserver.js`)).status, 404);
});
