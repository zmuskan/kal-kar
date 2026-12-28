// Every place in the city that works, with its address. Nothing here is a list typed by hand: the places are read from the doors,
// stalls and homes the city is built from, so a new shop or a moved door shows up by itself. The few words below only name the stalls.
import { DISTRICTS, districtAt } from './city.js';
import { ROOMS } from './rooms.js';
import { HOLLOW, DOORSTEP } from './hollow/gate.js';
import { HOMES, PEOPLE } from './lives.js';
import { HOURS, isOpen } from './hours.js';
import { GOODS, FOOD } from './menu.js';
import { choicesAt, tagsOf } from './activities.js';

const PI = Math.PI, GROUND = 28, STREETS = { home: 'Nilgiri Lane', work: 'Studio Row', learn: 'Library Street', play: 'Neem Park Road' }; // as on the street signs
export const KINDS = ['Food and drink', 'Shops', 'Work and study', 'Fitness', 'Services', 'Parks and squares', 'Homes', 'Horror'];
const ROOM_KIND = { flat: 'Homes', kirana: 'Shops', gym: 'Fitness', dhaba: 'Food and drink' }, BY_KIND = { shop: 'Shops', cafe: 'Food and drink', food: 'Food and drink', desk: 'Work and study', gym: 'Fitness' };
// Stalls and street furniture have a label but no name of their own. `host` runs it, `join` means it is part of another place.
const OUTSIDE = {
  chai: { name: 'Raju\u2019s chai stall', kind: 'Food and drink', host: 'Raju', what: 'Cutting chai, and stools to drink it on' },
  puri: { name: 'Gopal\u2019s pani puri', kind: 'Food and drink', host: 'Gopal', what: 'A plate at the park gate' },
  veg: { name: 'Shanta tai\u2019s vegetable cart', kind: 'Shops', host: 'Shanta tai', what: 'Fresh vegetables to cook at home' },
  auto: { name: 'Auto stand', kind: 'Services', what: 'Opens the map. Go now takes you straight there' }, papers: { name: 'Newspaper stand', kind: 'Services', what: 'Offers one small real task about reading' }, letterbox: { name: 'Letterbox', kind: 'Services', what: 'Offers one small real task about a reply you owe' },
  'park-pond': { name: 'Neem Park', kind: 'Parks and squares', what: 'Paths, a pond, benches and people to meet', join: ['birds'], seats: 'play' }, 'city-map': { name: 'The Square', kind: 'Parks and squares', what: 'Where every street starts, with benches and the city map', seats: 'hub' },
};
const WHAT = { class: 'Quiet desks in the City Library', cowork: 'Desks to work at, and a noticeboard', gym: 'Mats, a treadmill and dumbbells', dhaba: 'Sit-down meals', kirana: 'Groceries', books: 'Second-hand books to read', cloth: 'Clothes to try on', cafe: 'Coffee and tables' };

// A number on a street, counted from The Square: odd on the left as you walk away from it, even on the right. Around The Square, 1 to 56 clockwise from the north-west corner.
export function addressOf(x, z) {
  const d = districtAt(x, z), a = Math.abs(x), b = Math.abs(z);
  if (d === 'hub') { if (Math.max(a, b) < 24) return 'Centre of The Square'; const [side, along] = b >= a ? (z < 0 ? [0, x] : [2, -x]) : (x > 0 ? [1, z] : [3, -z]); return `${side * 14 + Math.min(14, Math.max(1, Math.floor((along + GROUND) / 4) + 1))} The Square`; }
  if (d === 'play' && x > 45) return 'Neem Park'; const far = Math.max(a, b), right = { home: x < 0, work: x > 0, learn: z < 0, play: z > 0 }[d]; return `${Math.floor((far - GROUND) / 2) * 2 + (right ? 2 : 1)} ${STREETS[d]}`;
}
export const hourText = h => { const m = Math.round(((h % 24) + 24) % 24 * 60) % 1440, n = Math.floor(m / 60), r = m % 60; return `${n % 12 || 12}${r ? `:${String(r).padStart(2, '0')}` : ''} ${n < 12 ? 'am' : 'pm'}`; };
// The hours somebody keeps at their own stall or counter, from the day written for them in lives.js.
export const shifts = person => { const d = person.day; return d.flatMap(([h, b], i) => (b === 'post' ? [[h, d[i + 1]?.[0] ?? 24]] : [])); };
const near = h => hourText(Math.round(h * 4) / 4), spans = list => `about ${list.map(([a, b]) => `${near(a)} to ${near(b)}`).join(', then ')}`, lower = s => s[0].toLowerCase() + s.slice(1);

// Standing at a stall, you look at it: away from the middle of the street.
const facing = ({ x, z }) => { const d = districtAt(x, z); return d === 'hub' ? PI : d === 'play' && x > 45 ? PI / 2 : d === 'home' || d === 'work' ? Math.atan2(Math.sign(x), 0) : Math.atan2(0, Math.sign(z)); };

// `shutters` are the shop fronts, each with its sign and its door.
export function directory(city) {
  const out = [], far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), fronts = city.kit.shutters.map((s, n) => ({ sign: s.sign, x: s.door.x, z: s.door.z, n })), used = new Set(), outside = city.spots.filter(s => s.x < 300 && s.act);
  const add = o => out.push({ hosts: [], hours: null, can: [], enter: false, buy: false, r: 1.5, ...o, address: addressOf(o.x, o.z) }), sits = id => city.seats.filter(s => districtAt(s.x, s.z) === id);
  // Things to do in a seat there, leaving out what needs something you must be carrying.
  const seated = id => { const l = sits(id); if (!l.length) return []; const all = new Set(l.flatMap(s => choicesAt(tagsOf(s, id)).filter(a => !a.needs).map(a => lower(a.label)))); return [`Sit down${all.size ? `, then ${[...all].join(', ')}` : ''}`]; };
  const door = (s, id) => { const front = fronts.find(f => far(f, s) < .6), inside = city.spots.filter(q => q.district === id && !q.id.startsWith('out-') && q.id !== 'leave'), sold = GOODS[id]?.map(g => g[0]) || (id === 'dhaba' ? FOOD.dhaba.map(f => f[0]) : null); if (front) used.add(front.n); return { id, enter: true, buy: !!sold, front, hours: front ? HOURS[front.sign] : null, hosts: PEOPLE.filter(p => p.at && far({ x: p.at[0], z: 0 }, { x: ROOMS[id]?.x ?? 400, z: 0 }) < 12), can: [...inside.map(q => q.label), ...(sold ? [`On offer: ${sold.map(lower).join(', ')}`] : []), ...seated(id)] }; };
  for (const s of outside) {
    if (s.id === 'home-door') { add({ ...door(s, 'flat'), id: 'nilgiri', name: HOMES.nilgiri.name, what: 'Your flat is here', kind: 'Homes', x: s.x, z: s.z, r: s.r, turn: -PI / 2, home: 'nilgiri' }); continue; }
    if (s.id === 'hollow-door') { if (HOLLOW) add({ id: 'hollow', name: 'The Hollow', kind: 'Horror', what: 'Optional horror building. It warns you before you go in, and you can leave at any moment', enter: true, can: [s.label], x: DOORSTEP.x, z: DOORSTEP.z, r: s.r, turn: PI / 2 }); continue; }
    const id = Object.keys(ROOMS).find(k => far(ROOMS[k].out, s) < 2.5); if (id && s.label.startsWith('Go in')) { const { out: o, name, kind } = ROOMS[id]; add({ ...door(s, id), name, what: WHAT[id] || ROOMS[id].hint, kind: ROOM_KIND[id] || BY_KIND[kind] || 'Services', x: s.x, z: s.z, r: s.r, turn: o.turn + PI }); continue; }
    if (Object.values(OUTSIDE).some(o => o.join?.includes(s.id)) || s.id.startsWith('corner-')) continue; const o = OUTSIDE[s.id] || { name: s.label, kind: 'Services', what: '' }, host = PEOPLE.find(p => p.name === o.host), more = outside.filter(q => o.join?.includes(q.id)), same = outside.filter(q => q.id === s.id).length > 1;
    add({ id: same ? `${s.id}-${s.district}` : s.id, name: same ? `${o.name}, ${STREETS[s.district] || DISTRICTS[s.district].name}` : o.name, kind: o.kind, what: o.what, buy: !!host, hosts: host ? [host] : [], hours: null, can: [s, ...more].map(q => q.label).concat(o.seats ? seated(o.seats) : []), x: s.x, z: s.z, r: s.r, turn: facing(s) });
  }
  for (const [id, h] of Object.entries(HOMES)) if (id !== 'nilgiri') add({ id, name: h.name, kind: 'Homes', what: 'Neighbours live here. You cannot go in, but you can meet them on their way in and out', x: h.x, z: h.z, turn: h.turn + PI, home: id });
  for (const p of out) if (p.home) p.lives = PEOPLE.filter(q => q.home === p.home).map(q => q.name);
  out.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.name.localeCompare(b.name));
  // Shop fronts with a sign, a lit window and a shutter, but no door that opens. Named for honesty, and never sold as somewhere to go.
  const shut = fronts.filter(f => !used.has(f.n)).map(f => ({ name: f.sign[0] + f.sign.slice(1).toLowerCase().replace(/(?<= )[a-z]/g, c => c.toUpperCase()), address: addressOf(f.x, f.z) }));
  return { places: out, shut };
}
// Whether somewhere can be used at this hour, and why. `posted(name)` says if somebody is really at their counter now.
export function statusOf(p, hour, posted = () => true) {
  const open = !p.front || isOpen(p.front.sign, hour, p.front.n), away = p.hosts.filter(h => !posted(h.name)).map(h => h.name); if (!open) return { open: false, text: `Shut now, opens at about ${hourText(p.hours[0])}` };
  if (p.kind === 'Homes' && !p.enter) return { open: null, text: 'Private' }; if (away.length && !p.front) return { open: false, text: `${away[0]} is away just now` }; return { open: true, text: away.length ? `Open, but ${away[0]} is not at the counter` : 'Open now' };
}
export const hoursOf = p => (p.kind === 'Homes' && !p.enter ? 'Private homes' : p.hours && p.hours[1] - p.hours[0] < 24 ? `${hourText(p.hours[0])} to ${hourText(p.hours[1])}` : !p.enter && p.hosts[0] ? spans(shifts(p.hosts[0])) : 'Open at every hour');
export const staffOf = p => (p.hosts.length && p.enter ? p.hosts.map(h => `${h.name}, ${spans(shifts(h))}`).join('. ') : '');
// The same list as a page to read outside the game.
export function directoryPage({ places, shut }) {
  const cell = t => String(t).replace(/\|/g, '\\|');
  return `<!-- Written by "npm run docs" from the city itself. Don't change it by hand. -->\n# KAL KAR City Directory\n\n${places.length} places work today. In the game, open **Map** and press **All places and addresses** for the same list with live opening, a map and the way there.\n\nThe game has no street numbers on its doors. These are counted from where each door stands: along a street from The Square, odd on the left and even on the right, and around The Square clockwise from its north-west corner. Shops open and shut up to 15 minutes either side of the hours shown, and people keep their own hours to within about 20 minutes. Nothing costs money.\n\n${KINDS.filter(k => places.some(p => p.kind === k)).map(k => `## ${k}\n\n| Place | Address | Hours | Can you go in? | What you can do |\n| --- | --- | --- | --- | --- |\n${places.filter(p => p.kind === k).map(p => `| **${cell(p.name)}**<br>${cell(p.what)} | ${p.address} | ${hoursOf(p)}${staffOf(p) ? `<br>At the counter: ${staffOf(p)}` : ''} | ${p.enter ? 'Yes' : p.kind === 'Homes' ? 'No' : 'Outdoors'} | ${cell(p.can.join('. ')) || 'Meet the neighbours outside'}${p.lives ? `<br>Home of ${p.lives.join(', ')}` : ''} |`).join('\n')}`).join('\n\n')}\n\n## Shop fronts you can't go in to yet\n\nThese ${shut.length} have a sign and a shutter that follows their hours, but no door that opens. The game does not offer them as places to go.\n\n${shut.map(s => `- ${s.name}, ${s.address}`).join('\n')}\n`;
}
