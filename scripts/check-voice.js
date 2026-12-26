// PAUSED: do not run this until muskan approves the test lines (docs/first-prototype/VOICE.md). It refuses unless VOICE=on.
// Real voice check through the app's own code: Bulbul speaks saved lines, then
// Saaras writes down what it heard. Two Sarvam calls for each line.
// node scripts/check-voice.js <folder for the MP3s> <line id> [<line id> ...]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { speak, listen } from '../src/sarvam.js';

const [folder, ...ids] = process.argv.slice(2);
if (!folder || !ids.length) { console.error('Usage: node scripts/check-voice.js <folder> <line id> ...'); process.exit(1); }
const { lines } = JSON.parse(readFileSync(new URL('../data/lines.json', import.meta.url), 'utf8'));
mkdirSync(folder, { recursive: true });
await Promise.all(ids.map(async id => {
  const line = lines.find(l => l.id === id);
  if (!line || /[{[]/.test(line.say)) return console.error(`${id}: no such line, or it has a blank to fill`);
  try {
    let t = performance.now();
    const audio = await speak('check', line.say, 'hinglish'), spoke = Math.round(performance.now() - t);
    writeFileSync(`${folder}/${id}.mp3`, audio);
    t = performance.now();
    const heard = await listen('check', audio, 'audio/mpeg');
    console.log(`${id}\n  asked: ${line.caption}\n  heard: ${heard}\n  Bulbul ${spoke} ms, ${audio.length} bytes, ${line.say.length} characters. Saaras ${Math.round(performance.now() - t)} ms`);
  } catch (e) { console.error(`${id}: ${e.code || e}`); process.exitCode = 1; }
}));
