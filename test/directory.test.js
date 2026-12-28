// The City Directory and the Player Manual say only what is true of the city.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCity } from '../game/city.js';
import { Ways } from '../game/ways.js';
import { ROOMS } from '../game/rooms.js';
import { HOMES, PEOPLE } from '../game/lives.js';
import { isOpen, HOURS } from '../game/hours.js';
import { directory, directoryPage, statusOf, hoursOf, addressOf, hourText, KINDS } from '../game/directory.js';
import { PLACES } from '../game/places.js';
import { CHAPTERS, markdown } from '../game/manual.js';
import { advisoryPage } from '../game/advice.js';
const city = buildCity(), ways = new Ways(city.solids), all = directory(city), { places, shut } = all, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('every door, stall and home in the city is in the directory once, and nothing else is', () => {
  for (const s of city.spots.filter(s => s.x < 300 && s.act)) assert.equal(places.filter(p => far(p, s) < .01 || p.can.includes(s.label) && p.id !== 'nilgiri').length, s.id === 'auto' ? 4 : 1, s.id);
  for (const id of Object.keys(ROOMS)) assert.equal(places.filter(p => p.enter && far(p, ROOMS[id].out) < 2.5).length, 1, id); for (const h of Object.values(HOMES)) assert.equal(places.filter(p => p.name === h.name).length, 1, h.name);
  assert.equal(new Set(places.map(p => p.name)).size, places.length); assert.equal(new Set(places.map(p => p.id)).size, places.length); for (const p of places) { assert.ok(KINDS.includes(p.kind), p.kind); assert.ok(p.name && p.what && p.address, p.name); assert.ok(p.can.length || p.kind === 'Homes', p.name); }
  // A shop front is either a way in or named as scenery, never both.
  assert.equal(shut.length + places.filter(p => p.front).length, city.kit.shutters.length); { const h = places.filter(p => p.name === 'The Hollow'), door = city.spots.find(s => s.id === 'hollow-door'); assert.equal(h.length, 1, 'anybody can look up The Hollow'); assert.ok(Math.hypot(h[0].x - door.x, h[0].z - door.z) < door.r, 'and Go now puts you within reach of its door'); assert.match(h[0].what, /optional horror.*warns you/i); assert.equal(PLACES.filter(p => p.id === 'hollow').length, 1, 'and it is on the map'); }
});
test('a new stall shows up in the directory by itself', () => { const more = { ...city, spots: [...city.spots, { id: 'juice', district: 'home', x: 6, z: 52, r: 1, label: 'Have a juice', act: true }] }; const p = directory(more).places.find(p => p.id === 'juice'); assert.equal(p.name, 'Have a juice'); assert.equal(p.address, '25 Nilgiri Lane'); });
test('addresses are on the right street, and no two working places share one', () => {
  const seen = new Set(); for (const p of places) { assert.match(p.address, /^(\d+ (Nilgiri Lane|Studio Row|Library Street|Neem Park Road|The Square)|Neem Park|Centre of The Square)$/); assert.ok(!seen.has(p.address), p.address); seen.add(p.address); }
  assert.match(addressOf(-6.9, 35.6), /^\d*[02468] Nilgiri Lane$/); assert.match(addressOf(6.9, 35.6), /^\d*[13579] Nilgiri Lane$/); assert.match(addressOf(6.9, -40), /^\d*[02468] Studio Row$/);
});
test('every place can be walked to from your door, and stands where its marker says', () => { for (const p of places) { const path = ways.find({ x: -6.6, z: 51 }, p); assert.ok(path, p.name); assert.ok(far(path.at(-1), p) < 1.6, `${p.name}: the way ends ${far(path.at(-1), p).toFixed(1)} m short`); assert.ok(!city.solids.some(b => b.y1 > .5 && b.y0 < 1 && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1), `${p.name} is inside something`); } });
test('hours and opening are the ones the shutters keep, and an absent keeper is said', () => {
  for (const p of places.filter(p => p.front)) for (let h = 0; h < 24; h += .5) assert.equal(statusOf(p, h).open, isOpen(p.front.sign, h, p.front.n), `${p.name} at ${h}`);
  const k = places.find(p => p.name === 'Daily Kirana'), raju = places.find(p => p.id === 'chai'); assert.equal(hoursOf(k), `${hourText(HOURS['DAILY KIRANA'][0])} to ${hourText(HOURS['DAILY KIRANA'][1])}`); assert.match(statusOf(k, 12, () => false).text, /Mohan is not at the counter/); assert.equal(statusOf(raju, 12, () => false).open, false); assert.equal(statusOf(raju, 12, () => true).open, true); assert.match(hoursOf(raju), /6 am to 1:30 pm/); assert.deepEqual([hourText(0), hourText(12), hourText(13.6), hourText(23.999)], ['12 am', '12 pm', '1:36 pm', '12 am']);
  assert.equal(places.flatMap(p => p.lives || []).length, PEOPLE.length);
});
test('the two pages in docs are the same as the game', () => { const read = n => readFileSync(new URL(`../docs/${n}`, import.meta.url), 'utf8'), say = 'run "npm run docs"'; assert.equal(read('PLAYER_MANUAL.md'), markdown(), say); assert.equal(read('CONTENT_ADVISORY.md'), advisoryPage(), say); assert.equal(read('CITY_DIRECTORY.md'), directoryPage(all), say); });
test('the manual names keys and buttons that exist', () => {
  const src = ['main', 'talk', 'plan', 'options', 'friends', 'input', 'daily', 'meet'].map(n => readFileSync(new URL(`../game/${n}.js`, import.meta.url), 'utf8')).join('\n') + readFileSync(new URL('../public/game/index.html', import.meta.url), 'utf8'), words = JSON.stringify(CHAPTERS);
  for (const k of CHAPTERS.find(c => c.id === 'controls').parts.flatMap(p => p.keys || []).flatMap(([k]) => (Array.isArray(k) ? k : []))) assert.ok(k === 'Shift' || k === '?' ? src.includes(`'${k}'`) || src.includes(k) : k === 'Esc' || k === 'Enter' || src.includes(`Key${k}`), k);
  for (const b of ['Let\\u2019s go', 'Make it easier', 'Begin it with me', 'Not today', 'Start now', 'Take me there', 'Drop it', 'Remind me', 'Did some', 'Not now', 'Start a group', 'Invite a friend', 'Join them', 'Talk with voice', 'Delete everything of mine']) { assert.ok(words.includes(JSON.parse(`"${b}"`)), `manual: ${b}`); assert.ok(src.includes(b), `game: ${b}`); }
  assert.equal(CHAPTERS.find(c => c.id === 'hollow').live, true); assert.ok(!words.includes('TODO'));
});
