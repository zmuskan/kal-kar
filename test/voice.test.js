// Zoya's voice and yours, against a stand-in for Sarvam. Nothing here spends a credit.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { bones, sameWords, sentences } from '../src/aloud.js';
import { cutOff, whyNoMic, clock } from '../game/hearing.js';

const calls = []; let reply, fail = [];
const fake = http.createServer(async (req, res) => {
  const parts = []; for await (const c of req) parts.push(c); const body = Buffer.concat(parts).toString();
  if (body.includes('You sort messages')) return res.end(JSON.stringify({ choices: [{ message: { content: '{"kind":"ordinary"}' } }] }));
  calls.push({ url: req.url, body }); if (fail.length) { res.writeHead(fail.shift()); return res.end(JSON.stringify({ error: { code: 'some_code', message: `could not read: ${body}` } })); }
  res.end(JSON.stringify(req.url === '/speech-to-text' ? { transcript: 'mujhe assignment shuru karna hai' } : req.url === '/text-to-speech' ? { audios: [Buffer.from(JSON.parse(body).text).toString('base64')] } : { choices: [{ message: { content: JSON.stringify(reply) } }] }));
}).listen(0);
await once(fake, 'listening');
const dir = mkdtempSync(path.join(tmpdir(), 'kk-voice-')), env = { SARVAM_API_KEY: 'test-key', SARVAM_BASE_URL: `http://localhost:${fake.address().port}`, DAILY_RUPEES: '1000', VISITOR_RUPEES: '500', VOICE: 'on' };
let child, log = '';
async function boot() {
  child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url), env: { ...process.env, ...env, PORT: '0', DATA_DIR: dir } }); child.stderr.on('data', d => { log += d; });
  for await (const d of child.stdout) { const m = /localhost:(\d+)/.exec(d); if (m) { child.stdout.resume(); return `http://localhost:${m[1]}`; } }
}
const stop = async () => { child.kill(); await once(child, 'exit'); };
let base = await boot(); after(async () => { await stop(); fake.close(); rmSync(dir, { recursive: true, force: true }); });
function person() { let cookie = ''; return async (method, url, body) => { const r = await fetch(base + url, { method, headers: { cookie }, body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body) }); cookie ||= r.headers.get('set-cookie')?.split(';')[0] || ''; return r.headers.get('content-type') === 'audio/mpeg' ? { audio: await r.text() } : { status: r.status, ...await r.json() }; }; }
const move = { goal: 'Finish my assignment', why: '', place: 'class', title: 'Open the file', first_step: 'Open the laptop', done_when: 'The file is open', minutes: 2, easier: 'Find the file', send_off: 'Go on then.' };

test('the spoken line has to be the line on the screen', () => {
  assert.equal(bones('Phone door rakho'), bones('फ़ोन दूर रखो'));
  for (const [a, b] of [['Kal wala tum bahut busy hai, usko chhod do. Abhi bas file kholo.', 'कल वाला तुम बहुत busy है, उसको छोड़ दो। अभी बस file खोलो।'], ['Zyada mat socho, 2 minute kaafi hai.', 'ज़्यादा मत सोचो, दो मिनट काफ़ी है।'], ['Main yahin hoon, darr lagna normal hai.', 'मैं यहीं हूँ, डर लगना normal है।']]) assert.ok(sameWords(a, b), a);
  for (const [a, b] of [['Bas file kholo.', 'बस पूरी assignment आज ही ख़त्म करो।'], ['Zyada mat socho, bas shuru karo.', 'ज़्यादा सोचो, बस शुरू करो।'], ['Bas file kholo.', 'Bas file kholo.'], ['Bas file kholo.', undefined]]) assert.ok(!sameWords(a, b), String(b));
});
test('a line is cut into whole sentences, and tiny ones stay together', () => {
  const four = sentences('Fair. That was too big. Forget writing it. Just find the file, and stop there.'); assert.ok(four.length < 4 && four[0].startsWith('Fair. That was too big.'));
  const long = 'Yes, that one is a proper monster of a chapter. We only need the first page of it today. Open the book and read one heading.'; assert.equal(sentences(long).length, 3); assert.equal(sentences(long).join(' '), long);
  assert.equal(sentences('Haan. Chalo.').length, 1); assert.equal(sentences('एक बहुत लंबा वाक्य है ये वाला। दूसरा भी काफ़ी लंबा वाक्य है।').length, 2);
});
test('silence and slips of the finger are never sent, and every microphone problem says what to do', () => {
  assert.match(cutOff({ seconds: .2, peak: .5 }), /too short/); assert.match(cutOff({ seconds: 4, peak: .0005 }), /silence/); assert.equal(cutOff({ seconds: 4, peak: .1 }), null); assert.equal(whyNoMic(), null); assert.equal(clock(7.9), '0:07');
  for (const x of [{ secure: false }, { devices: undefined, recorder: undefined, error: undefined, secure: false }, { recorder: null }, { error: 'NotAllowedError' }, { error: 'NotFoundError' }, { error: 'NotReadableError' }, { error: 'Odd' }]) assert.match(whyNoMic(x), /type instead/i);
});
test('in Hinglish she reads Roman letters on screen and speaks from Devanagari, a sentence at a time', async () => {
  const go = person(); await go('PATCH', '/api/world', { lang: 'hi', speaker: 'ishita' }); reply = { say: 'Poora assignment bhool jao abhi ke liye. Bas file kholo aur title padho.', aloud: 'पूरा assignment भूल जाओ अभी के लिए। बस file खोलो और title पढ़ो।', mood: 'encouraging', ready: true, move };
  const r = await go('POST', '/api/talk', { text: 'assignment nahi ho raha' }); assert.equal(r.say, reply.say); assert.equal(r.aloud, undefined); assert.equal(r.voice.length, 2); const first = await go('GET', r.voice[0]); assert.equal(first.audio, 'पूरा assignment भूल जाओ अभी के लिए।');
  const sent = JSON.parse(calls.at(-1).body); assert.deepEqual([sent.speaker, sent.language_code, sent.model, sent.speech_sample_rate], ['ishita_enhi_companion', 'hi-IN', 'bulbul:v4-flash', 24000]);
  reply = { ...reply, say: 'Poora assignment bhool jao abhi ke liye. Sirf title padho aur ruk jao.', aloud: 'कुछ और ही बात है ये, सुनो ज़रा ध्यान से।' }; const odd = await go('POST', '/api/talk', { text: 'phir bhi nahi ho raha' }); assert.equal((await go('GET', odd.voice[0])).audio, 'Poora assignment bhool jao abhi ke liye.', 'words that are not on screen are never spoken');
});
test('in English no second script is asked for', async () => { const go = person(); reply = { say: 'Forget the essay. Find the file.', mood: 'teasing', ready: true, move }; await go('POST', '/api/talk', { text: 'my essay' }); assert.doesNotMatch(calls.at(-1).body, /aloud/); });
test('nothing is spoken, or paid for, until it is asked for, and the same line is paid for once', async () => {
  const go = person(); reply = { say: 'One tab, one line, then you may complain.', mood: 'teasing', ready: true, move }; const n = calls.length, r = await go('POST', '/api/talk', { text: 'my report' }); const spoken = () => calls.slice(n).filter(c => c.url === '/text-to-speech').length;
  assert.equal(spoken(), 0); await go('GET', r.voice[0]); await go('GET', r.voice[0]); assert.equal(spoken(), 1);
});
test('all four voices can be tried, and nothing else', async () => {
  const go = person(), w = await go('GET', '/api/world'); assert.deepEqual(w.voices, ['shalini', 'sanchita', 'ishita', 'simran']);
  for (const speaker of w.voices) { const r = await go('POST', '/api/voices', { speaker }); assert.match((await go('GET', r.voice[0])).audio, /Zoya/); } assert.equal((await go('POST', '/api/voices', { speaker: 'constructor' })).error, 'bad_setting');
});
test('Saaras is told the names to expect, and is asked once more after a slip', async () => {
  const go = person(); fail = [503]; const n = calls.length, r = await go('POST', '/api/listen', Buffer.alloc(9000)); assert.equal(r.text, 'mujhe assignment shuru karna hai'); assert.equal(calls.length - n, 2); assert.match(calls.at(-1).body, /name="keyterms"[^[]*\["Zoya"/); assert.match(calls.at(-1).body, /saaras:v4/);
  fail = [500, 500]; assert.equal((await go('POST', '/api/listen', Buffer.alloc(9000))).error, 'sarvam_error'); fail = [400]; const m = calls.length; assert.equal((await go('POST', '/api/listen', Buffer.alloc(9000))).error, 'sarvam_error'); assert.equal(calls.length - m, 1, 'a refusal is not repeated');
  fail = [402]; assert.equal((await go('POST', '/api/listen', Buffer.alloc(9000))).error, 'no_credit');
});
test('what people say never reaches the log, and the timings hold only numbers', async () => {
  const go = person(); fail = [500, 500]; await go('POST', '/api/talk', { text: 'my secret essay about oranges' }); assert.match(log, /some_code/); assert.doesNotMatch(log, /oranges|could not read/);
  const { since_restart: t } = await go('GET', '/api/health'); assert.ok(t.hearing.retried >= 1 && t.hearing.failed >= 3 && t.speaking.calls > 0 && Number.isFinite(t.thinking.middle_ms)); assert.doesNotMatch(JSON.stringify(t), /essay|orange/);
});
test('she remembers the conversation after a restart, unless memory is off or it was deleted', async () => {
  const a = person(), b = person(), c = person(); reply = { say: 'Then we open the thesis and nothing else.', mood: 'teasing', ready: true, move }; for (const go of [a, b, c]) await go('POST', '/api/talk', { text: 'I keep avoiding my thesis' });
  await b('PATCH', '/api/me', { memory_on: false }); await c('DELETE', '/api/memory'); await stop(); base = await boot();
  assert.deepEqual((await a('GET', '/api/memory')).chat, ['I keep avoiding my thesis']); assert.deepEqual((await b('GET', '/api/memory')).chat, []); assert.deepEqual((await c('GET', '/api/memory')).chat, []);
  await a('POST', '/api/talk', { text: 'okay, now what' }); assert.match(calls.at(-1).body, /avoiding my thesis/);
});
test('she does not repeat herself, bring back a refused move, or claim work nobody recorded', async () => {
  const { fresh, madeUp } = await import('../src/guide.js'), data = { said_so_far: [{ you: 'Open the file.', offered: 'Open the file', turned_down: true }] };
  assert.equal(fresh({ say: 'open the file' }, '', data), false); assert.equal(fresh({ say: 'Try this.', ready: true, move: { title: 'Open the file!' } }, '', data), false); assert.equal(fresh({ say: 'Then read one line.', ready: true, move: { title: 'Read one line' } }, '', data), true); assert.equal(fresh({ say: 'What? Why? When?' }, '', {}), false);
  assert.ok(madeUp('You finished the essay, look at you.', 'my essay', {})); assert.ok(madeUp('Tumne toh essay khatam kar liya!', 'essay', {})); assert.ok(!madeUp('You finished it. Good.', 'I finished my essay', {})); assert.ok(!madeUp('You finished two pages.', '', { finished_lately: ['Read two pages'] })); assert.ok(!madeUp('Once you have opened it, stop.', 'essay', {}));
  const go = person(); reply = { say: 'What is it about, roughly?', mood: 'listening', ready: false, move: { ...move, goal: '', title: '' } }; await go('POST', '/api/talk', { text: 'ugh, that thing, I am scared I will fail' });
  reply = { say: 'Then only the title of the essay.', mood: 'teasing', ready: true, move }; await go('POST', '/api/talk', { text: 'the history essay' }); let sent = JSON.parse(JSON.parse(calls.at(-1).body).messages[1].content); assert.equal(sent.you_already_asked, true); assert.ok(sent.what_is_in_the_way, 'the reason given a moment ago still counts');
  reply = { say: 'Fine, just find your notes.', mood: 'teasing', ready: true, move: { ...move, title: 'Find my notes' } }; await go('POST', '/api/talk', { text: 'something else', turned_down: true }); sent = JSON.parse(JSON.parse(calls.at(-1).body).messages[1].content); assert.equal(sent.said_so_far.at(-1).turned_down, true); assert.equal(sent.you_already_asked, undefined);
});
