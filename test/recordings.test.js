// Real recordings: credited, fetched only when needed, and never the only thing you hear.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { FILES, AIR, CALLS, Recordings, seamless } from '../game/recordings.js';
import { PLACES, Sound } from '../game/sound.js';
const dir = new URL('../public/game/sounds/', import.meta.url), tick = () => new Promise(r => setTimeout(r, 5));
const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime(v) { this.value = v; }, linearRampToValueAtTime() {} });
const audio = () => { const started = [], node = () => ({ gain: param(), pan: param(), playbackRate: param(), connect(n) { return n; }, start(...a) { started.push(a); }, stop() {} }), buffer = (ch, length, sampleRate) => { const d = Array.from({ length: ch }, () => new Float32Array(length)); return { numberOfChannels: ch, length, sampleRate, duration: length / sampleRate, getChannelData: i => d[i] }; }; return { started, currentTime: 1, createBuffer: buffer, createBufferSource: node, createGain: node, createStereoPanner: node, decodeAudioData: async () => buffer(1, 8000, 1000) }; };

test('every recording is there, small, credited and used, and stands in only for a sound the game can make itself', () => {
  const files = readdirSync(dir).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)), credits = readFileSync(new URL('CREDITS.md', dir), 'utf8'); assert.deepEqual(files.sort(), Object.keys(FILES).sort());
  for (const [f, { by, licence, page }] of Object.entries(FILES)) { assert.ok(statSync(new URL(`${f}.mp3`, dir)).size < 400_000, f); assert.ok(by && licence && credits.includes(page) && credits.includes(`${f}.mp3`), f); assert.ok(Object.values(CALLS).some(c => c.file === f) || Object.values(AIR).flat().some(a => a[0] === f), `${f} is never played`); }
  for (const name of Object.keys(CALLS)) assert.equal(typeof Sound.prototype[`_${name}`], 'function', name); for (const place of Object.keys(AIR)) assert.ok(PLACES[place], place);
});
test('a file is asked for once, and the made sound plays until it arrives', async () => {
  let asked = 0; const c = audio(), r = new Recordings(async () => { asked++; return new ArrayBuffer(8); }); assert.equal(r.call(c, {}, 'steel', 1, 0), false); assert.equal(r.call(c, {}, 'steel', 1, 0), false); await tick(); assert.equal(r.call(c, {}, 'steel', 1, 0), true); assert.equal(asked, 1); assert.equal(c.started.length, 1); assert.equal(r.call(c, {}, 'horn', 1, 0), false);
});
test('a file that fails is not asked for again, and nothing breaks', async () => {
  let asked = 0; const c = audio(), r = new Recordings(async () => { asked++; throw new Error('404'); }); for (let i = 0; i < 4; i++) { assert.equal(r.call(c, {}, 'steel', 1, 0), false); await tick(); } assert.equal(asked, 1);
});
test('a loop has no jump where it starts again', () => {
  const c = audio(), b = c.createBuffer(1, 8000, 1000), x = b.getChannelData(0); for (let i = 0; i < 8000; i++) x[i] = Math.sin(i / 90) * .5 + i / 20000; const y = seamless(c, b).getChannelData(0); assert.equal(y.length, 6000); assert.ok(Math.abs(y[0] - y.at(-1)) < .02, `${y[0]} ${y.at(-1)}`);
});
