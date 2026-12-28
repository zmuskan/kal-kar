// The people of the city, living their day. lives.js says who they are and where they would be; this file gets them there,
// sits them down, lets them talk to each other, and draws the ones you can see. People elsewhere are only kept track of.
import { Character } from './character.js';
import { seeded } from './kit.js';
import { ROOMS, roomAt, enter } from './rooms.js';
import { beside } from './fares.js';
import { HOME, HOME_START } from './home.js';
import { slide, turnTo, reach } from './physics.js';
import { carry } from './carry.js';
import { Perch, exitsOf } from './anchors.js';
import { Floor } from './ways.js';
import { PEOPLE, HOMES, TAKES, blockAt, choose } from './lives.js';
import { line, talk, partOf } from './dialogue.js';
export { PEOPLE };
const STOPS = [[-6.6, 36, -1.57], [6.2, 30.5, 1.57], [-6.6, 67, -1.57], [6.6, 58.5, 1.57], [-10.5, 14.5, 0], [9, -14.5, 3], [14.8, -3, 1.2], [-14.5, 4, -1.5], [6.6, -46, 1.57], [-6.5, -56, -1.57], [-6.2, -72, -1.57], [6.4, -85, 1.57], [-46, 6.4, 0], [-58, -6.4, 3.1], [-73, 5, -1.57], [47, 0, 1.57], [58, 4, 1.2], [70, 12.5, 3.1], [71, -13, 0], [87, 2, 1.57]].map(([x, z, turn], i) => ({ x, z, turn, shop: i < 4 || (i > 7 && i < 14), park: i > 14 }));
const HI = { morning: ['Good morning!', 'Subah subah!'], afternoon: ['Hello again!', 'Arre, aap!'], evening: ['Aa gaye!', 'Hey, good evening.'], night: ['Still up?', 'Itni raat ko?'] };
const RIDE = { y: .5, kind: 'ride' };
const WET = ['bench', 'parkbench', 'parkwalk', 'walk', 'window', 'papers', 'call']; // what waits until the rain stops
const FAR = .5, SOLO = ['desk', 'mat', 'weights', 'belt', 'shelf']; // how often people out of sight are worked out, in seconds; and what is not interrupted lightly

// The flat is a room too, for anyone you let in.
const sizeOf = id => (id === 'flat' ? HOME : ROOMS[id]), doorIn = id => (id === 'flat' ? HOME_START : enter(id)), doorOut = id => (id === 'flat' ? HOMES.nilgiri : ROOMS[id].out);

export class Crowd {
  constructor(scene, city, ways, ground, { high, calm, zoya, seed = Date.now() % 99991 + 3, hour = 18, day = Math.floor(Date.now() / 864e5), memory = {} }) {
    Object.assign(this, { scene, city, ways, ground, high, calm, hour, day, memory, solids: city.solids.filter(b => b.x0 < 150) }); // the ways are a coarse grid, so the real edges are kept too
    this.stops = STOPS.map(o => { const s = { ...o }; for (let r = 0; !ways.open(s.x, s.z) && r < 40; r++) { s.x += Math.sin(r * 2.4) * .12 * r; s.z += Math.cos(r * 2.4) * .12 * r; } return s; }); this.rnd = seeded(seed); this.taken = new Set(); this.floors = {}; this.recent = []; this.vehicles = []; this.t = 0;
    this.benches = city.seats.filter(s => s.x < 150 && s.kind !== 'stool').map(s => ({ s, x: s.x + Math.sin(s.turn) * .8, z: s.z + Math.cos(s.turn) * .8 })).filter(b => ways.open(b.x, b.z)); this.stools = city.seats.filter(s => s.kind === 'stool');
    const C = ROOMS.class.x, W = ROOMS.cowork.x, G = ROOMS.gym.x, D = ROOMS.dhaba.x, spot = (area, x, z, turn, more) => ({ area, x, z, turn, y: 0, kind: 'stand', ...more });
    this.spots = { shelf: [spot('class', C + 4.72, -1.7, Math.PI / 2), spot('class', C + 4.72, -3.2, Math.PI / 2), spot('class', C + 2.0, 4.1, 0)], notices: [spot('cowork', W - 5.0, 4.2, 0)], coffee: [spot('cowork', W + 1.2, 4.05, 0), spot('cowork', W + 2.1, 4.05, 0)], mat: (city.mats || []).map((m, i) => spot('gym', m.x, m.z, m.turn, { index: i })).filter(m => m.index !== 2), weights: [spot('gym', G + 4.4, -.3, Math.PI), spot('gym', G + 4.3, -2.6, Math.PI)], belt: [spot('gym', G - ROOMS.gym.w / 2 + 1.42, 2.7, Math.PI / 2, { floor: .18 })], rest: [spot('gym', G + 1.2, .6, 2.6), spot('gym', G - 1, 1.6, -.4)], shop: (city.browse || []).map(s => ({ ...s })), order: [spot('dhaba', D + .4, -1.75, Math.PI), spot('dhaba', D - 1.8, -1.75, Math.PI)], papers: city.spots.filter(s => s.id === 'papers').map(s => spot('out', s.x, s.z, Math.atan2(0, s.z > 0 ? 1 : -1))) };
    this.list = PEOPLE.filter((p, i) => high || !p.walk || i % 2).map(p => this.#person(p));
    // A stall's own counter is in the way, so customers stand at the first clear spots beyond it.
    this.hosts = this.list.filter(q => ['Raju', 'Shanta tai', 'Gopal', 'Ramesh'].includes(q.name)).map(q => { const slots = [], [X, Z, T] = q.at; for (const d of [1.25, 1.6, 1.95, 2.3, 2.65]) for (const a of [0, .35, -.35, .7, -.7]) { const x = X + Math.sin(T + a) * d, z = Z + Math.cos(T + a) * d; if (slots.length < 3 && ways.open(x, z) && slots.every(s => Math.hypot(s.x - x, s.z - z) > .8)) slots.push(spot('out', x, z, Math.atan2(X - x, Z - z), { host: q })); } return slots.length ? { q, slots, x: slots[0].x, z: slots[0].z } : null; }).filter(Boolean); const cook = this.list.find(q => q.name === 'Bittu'); for (const s of this.spots.order) s.host = cook; const keeper = { kirana: 'Mohan', books: 'Iqbal', cloth: 'Pooja', cafe: 'Neha' }; for (const s of this.spots.shop) { s.keeper = keeper[s.area]; if (s.host) s.host = this.list.find(q => q.name === s.keeper); }
    // Zoya has her own day too. `off` means she is with you and this leaves her alone.
    const s = this.stops[0]; this.zoya = { ...this.#person({ name: 'Zoya', walk: 1.4, pace: 1.4, talk: .8, rests: 'sip', bonds: { Raju: 'regular', Riya: 'friend', Farida: 'friend' }, day: [[0, 'stroll'], [7, 'chai'], [8, 'stroll'], [16.4, 'chai'], [17.4, 'stroll']] }), zoya: true, body: zoya, ok: true, t: 3, wait: 6, p: { x: s.x, y: ground(s.x, s.z), z: s.z } }; this.list.push(this.zoya);
    // Everyone is already in the middle of something when you arrive.
    for (const q of this.list) if (!q.zoya) this.#settle(q);
  }
  #person(p) { return { ...p, area: 'out', doing: null, legs: [], path: null, step: 1, perch: null, mine: null, spot: null, left: 0, wait: 0, used: new Set(), turn: 0, speed: 0, spin: 0, lag: this.rnd() * FAR, t: this.rnd() * 60, p: { x: 0, y: 0, z: 0 } }; }
  #floor(id) { return this.floors[id] ||= new Floor(this.city.solids, sizeOf(id)); }
  #open(area, x, z) { return area === 'out' ? this.ways.open(x, z) : this.#floor(area).open(x, z); }
  #free(s) { return !this.taken.has(s) && !this.busy?.(s); }
  get walkers() { return this.list.filter(q => q.area === 'out' && !q.off && !q.mine && !q.riding); }
  at(name) { return this.list.find(q => q.name === name); }
  posted(name) { const q = this.at(name); return !!q && q.doing === 'post' && !!q.perch?.settled; }

  // ——— Deciding what to do next ———
  // A real place for an activity, or null if there is no room for it now.
  #spot(q, id, block) {
    const some = l => l[Math.floor(this.rnd() * l.length)] || null, free = l => some(l.filter(s => this.#free(s))), near = (l, r = 48) => l.filter(b => Math.hypot(b.x - q.p.x, b.z - q.p.z) < r), room = id => this.city.seats.filter(s => s.desk && Math.abs(s.x - ROOMS[id].x) < 12), few = (l, most) => (l.filter(s => this.taken.has(s)).length < most ? l : []);
    if (id === 'home') { const h = HOMES[q.home]; return h && { area: 'home', x: h.x, z: h.z, turn: h.turn }; }
    if (id === 'post') return q.post ||= { area: q.area2 || (q.at[0] > 300 ? roomAt(q.at[0], q.at[1]) : 'out'), x: q.at[0], z: q.at[1], turn: q.at[2], y: 0, kind: 'stand' };
    if (id === 'desk') { const r = block === 'work' ? 'cowork' : 'class', l = few(room(r), 8), own = room(r)[q.seat], s = own && l.length && this.#free(own) ? own : free(l); return s && { area: r, seat: s, x: s.x, z: s.z, turn: s.turn }; }
    if (id === 'table') { const s = free(few(room('dhaba'), 5)); return s && { area: 'dhaba', seat: s, x: s.x, z: s.z, turn: s.turn }; }
    if (id === 'cafe') { const s = this.posted('Neha') && free(few(room('cafe'), 5)); return s && { area: 'cafe', seat: s, x: s.x, z: s.z, turn: s.turn }; }
    if (id === 'shop') return free(this.spots.shop.filter(s => s.host !== q && s.keeper !== q.name && this.posted(s.keeper)));
    if (id === 'stool') { const s = free(few(this.stools, 3)); return s && { area: 'out', seat: s, x: s.x, z: s.z, turn: s.turn }; }
    if (id === 'bench' || id === 'parkbench') { const park = b => b.x > 55, l = id === 'parkbench' ? this.benches.filter(park) : near(this.benches), b = some(l.filter(b => this.#free(b.s))); return b && { area: 'out', seat: b.s, x: b.s.x, z: b.s.z, turn: b.s.turn }; }
    if (['cup', 'veg', 'plate', 'gate'].includes(id)) { const name = { cup: 'Raju', veg: 'Shanta tai', plate: 'Gopal', gate: 'Ramesh' }[id], h = this.hosts.find(h => h.q.name === name); return h && h.q !== q && this.posted(name) ? free(h.slots) : null; }
    if (id === 'call') return { area: q.area === 'home' ? 'out' : q.area, x: q.p.x, z: q.p.z, turn: q.turn, here: true };
    if (id === 'walk' || id === 'parkwalk' || id === 'window') return some(this.stops.filter(s => this.#free(s) && (id === 'parkwalk' ? s.park : id === 'window' ? s.shop : true)).map(s => { s.area = 'out'; return s; }));
    if (id === 'order' && !this.posted('Bittu')) return null; return free(this.spots[id] || []);
  }
  #next(q) {
    const block = q.block = blockAt(q, this.hour, this.day); let id = null, spot = null, friend = null;
    // Someone they know is close by and not busy: go over and say something.
    if (!q.zoya && q.area === 'out' && !['post', 'home', 'sleep', 'away', 'work', 'study'].includes(block) && this.rnd() < .35 * q.talk) { friend = this.list.find(o => o !== q && q.bonds[o.name] && o.area === 'out' && !o.off && !o.chat && o.perch?.settled && Math.hypot(o.p.x - q.p.x, o.p.z - q.p.z) < 40); if (friend) for (const a of [0, .7, -.7, 1.4, -1.4]) { const x = friend.p.x + Math.sin(friend.turn + a) * 1.15, z = friend.p.z + Math.cos(friend.turn + a) * 1.15; if (this.ways.open(x, z)) { id = 'visit'; spot = { area: 'out', x, z, turn: Math.atan2(friend.p.x - x, friend.p.z - z), y: 0, kind: 'stand', friend }; break; } } }
    for (let i = 0; i < 6 && !spot; i++) { id = choose(block, this.rnd, q.doing, id2 => !(q.failed === id2 && block !== 'post') && !(this.wet && WET.includes(id2) && this.rnd() < .85)); if (!id) { q.failed = null; break; } spot = this.#spot(q, id, block); }
    if (!spot && this.wet && !q.zoya) { id = 'home'; spot = this.#spot(q, 'home', block); } // nowhere dry to be: go home for a bit
    if (!spot) { id = 'walk'; spot = this.#spot(q, 'walk', block); if (!spot) { q.wait = 3; return; } } this.#go(q, id, spot);
  }
  #go(q, id, spot) {
    q.doing = id; q.spot = spot; q.failed = null; q.tries = 0; const key = spot.seat || (spot.here || spot.area === 'home' || spot.friend ? null : spot); if (key) { this.taken.add(key); q.key = key; }
    const legs = [], from = q.area, to = spot.area; if (from === 'home' && to === 'home') { q.left = this.#time(id); q.legs = []; q.speed = 0; return; }
    if (from === 'home') { const h = HOMES[q.home]; Object.assign(q, { area: 'out', turn: h.turn + Math.PI }); this.#put(q, h.x, h.z); } else if (from !== 'out' && from !== to) legs.push({ to: doorIn(from) }, { jump: 'out', at: doorOut(from) });
    if (to === 'home') legs.push({ to: HOMES[q.home] }, { jump: 'home', at: HOMES[q.home] }); else { if (to !== 'out' && to !== from) legs.push({ to: doorOut(to) }, { jump: to, at: doorIn(to) }); if (!spot.here) legs.push({ to: this.#beside(spot) }); } q.legs = legs; q.path = null;
  }
  // Where to walk to before sitting down or slipping in behind a counter.
  #beside(s) {
    if (s.seat) return exitsOf(s.seat).find(e => this.#open(s.area, e.x, e.z)) || s; if (this.#open(s.area, s.x, s.z)) return s; if (s.via) return s.via; let best = null, d = 1e9; for (let r = .4; r < 3.2; r += .4) for (let a = 0; a < 6.28; a += .4) { const x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r; if (!this.#open(s.area, x, z)) continue; const free = reach({ x, y: .7, z }, { x: (s.x - x) / r, y: 0, z: (s.z - z) / r }, r, this.city.solids, .05) >= r - .05, e = r + (free ? 0 : 5); if (e < d) { d = e; best = { x, z }; } } return s.via = best || s;
  }
  #time(id) { const [a, b] = TAKES[id] || [20, 40]; return a + this.rnd() * (b - a); }
  #put(q, x, z) { q.p.x = x; q.p.z = z; q.p.y = q.area === 'out' ? this.ground(x, z) : 0; }
  // Straight into the middle of an activity, as if they had been at it for a while.
  #settle(q) {
    this.#next(q); const s = q.spot; if (!s) return; q.legs = []; q.path = null; q.area = s.area; const a = s.seat || s; this.#put(q, s.x, s.z); q.turn = s.turn; if (s.friend) { q.doing = 'walk'; s.friend = null; } q.left = this.#time(q.doing) * this.rnd() + 2; if (s.area === 'home') return;
    if (s.seat || s.kind === 'stand') { q.perch = new Perch(a, { x: s.x, z: s.z, turn: s.turn }); q.perch.phase = 'on'; q.perch.down = s.seat ? 1 : 0; q.mine = s.seat || null; this.#begin(q); } else { const e = this.#open(s.area, s.x, s.z) ? s : this.#beside(s); this.#put(q, e.x, e.z); }
  }
  // They have arrived and are comfortable.
  #begin(q) {
    const id = q.doing, s = q.spot; q.pose = id === 'mat' ? ['jack', 'stretch', 'squat'][Math.floor(this.rnd() * 3)] : null; if (s?.floor) q.p.y = s.floor; q.reads = id === 'desk' && (q.hold === 'read' || this.rnd() < .18); q.type = id === 'desk' && !q.reads ? 1 : 0; q.does = q.does || 'Something small'; q.ends = q.left; if (q.type) this.laptop?.(q.mine, true);
    const o = s?.host || s?.friend; if (o && o.area === q.area && !o.chat && !(o.hush > 0) && o.perch?.settled && Math.hypot(o.p.x - q.p.x, o.p.z - q.p.z) < 4) this.#meet(q, o);
  }
  // Puts everything down and gets up. `now` skips the movement.
  #leave(q, now) {
    if (q.type) this.laptop?.(q.mine, false); q.type = 0; q.pose = null; if (!q.perch) { this.#release(q); return; } const s = q.spot, seat = q.mine, out = seat ? exitsOf(seat).find(e => this.#open(q.area, e.x, e.z)) || exitsOf(seat)[0] : { x: q.p.x, z: q.p.z }; if (s?.floor) q.p.y = 0; if (now || !seat) { if (seat) this.#put(q, out.x, out.z); q.perch = null; this.#release(q); return; } q.perch.leave(out);
  }
  #release(q) { if (q.key) this.taken.delete(q.key); q.key = q.mine = q.spot = null; }
  rise(q, now) { if (q.perch) this.#leave(q, now); }

  // ——— Coming to see you ———
  // Somebody you know, who is free now and could come by.
  caller() { const l = this.list.filter(q => !q.zoya && (this.memory[q.name]?.n || 0) >= 2 && !q.chat && (q.perch ? q.perch.settled : q.area === 'home') && ['home', 'stroll', 'park', 'market', 'chai'].includes(blockAt(q, this.hour, this.day))); return l[Math.floor(this.rnd() * l.length)] || null; }
  // They come in through your door, sit on the sofa for a while, and see themselves out.
  visit(q) { const s = this.city.seats.find(s => s.kind === 'sofa' && s.x > 390 && s.x < 410 && this.#free(s)); if (!s) return false; this.#leave(q, true); q.chat = q.path = null; q.legs = []; q.area = 'flat'; this.#put(q, HOME_START.x, HOME_START.z); q.turn = HOME_START.turn; this.#go(q, 'guest', { area: 'flat', seat: s, x: s.x, z: s.z, turn: s.turn }); return true; }

  // ——— Zoya, moved from outside ———
  send(to) { const q = this.zoya; this.#leave(q, true); q.chat = null; q.doing = 'sent'; q.legs = []; q.path = this.ways.find(q.p, to); q.step = 1; q.end = { x: to.x, z: to.z, turn: to.turn || 0 }; q.met = 2; q.wait = 1; }
  stand(p, turn, wait) { const q = this.zoya; this.#leave(q, true); Object.assign(q, { p: { x: p.x, y: p.y, z: p.z }, area: 'out', turn, wait, path: null, end: null, legs: [], doing: null, chat: null }); }

  // ——— Talking ———
  near(p, r = 1.7) { let best = null; for (const q of this.list) { if (!q.ok || q.area === 'home' || q.off || q.riding) continue; const d = Math.hypot(q.p.x - p.x, q.p.z - p.z); if (d < r) { r = d; best = q; } } return best; }
  // Something said to you. They remember that you have met, and roughly when.
  speak(q, you, { serious = false } = {}) {
    const m = this.memory[q.name] || { n: 0, last: 0 }, s = line(q, { hour: this.hour, doing: q.doing, met: m.n, rain: this.rain || 0, seconds: m.last ? (Date.now() - m.last) / 1000 : Infinity, serious }, q.used, this.rnd); q.used.add(s); this.memory[q.name] = { n: Math.min(999, m.n + 1), last: Date.now() }; this.remember?.(this.memory); q.hush = Math.max(3.5, s.length * .07); q.greeted = 150; q.look = you; return s;
  }
  // Two people stop, face each other and take turns.
  #meet(a, b) { const { lines, first } = talk(a, b, { hour: this.hour, rain: this.rain || 0, doing: [a.doing, b.doing] }, this.recent, this.rnd); this.recent.push(lines[0]); if (this.recent.length > 24) this.recent.shift(); const [x, y] = first === a ? [a, b] : [b, a], c = { a: x, b: y, lines, i: -1, wait: .5, tail: 1.2 + this.rnd() * 2 }; x.chat = y.chat = c; for (const q of [a, b]) q.free = 35 + this.rnd() * 60 * (1.4 - q.talk); }
  #chatting(q, dt) {
    const c = q.chat, o = c.a === q ? c.b : c.a; if (o.chat !== c || o.off || o.area !== q.area) { q.chat = null; return; } if (c.a !== q) return; if ((c.wait -= dt) > 0) return; if (++c.i < c.lines.length) { const who = c.i % 2 ? c.b : c.a, s = c.lines[c.i], n = 1.3 + s.length * .062; who.speaking = who.t + n; c.wait = n + .35; this.overheard?.(who, s); return; }
    if (c.i === c.lines.length) { c.wait = c.tail; return; } c.a.chat = c.b.chat = null; for (const p of [c.a, c.b]) if (!p.perch) p.wait = Math.max(p.wait, .3 + this.rnd() * .6);
  }
  #mingle() {
    const can = q => !q.off && !q.riding && q.area !== 'home' && !q.chat && !(q.hush > 0) && !(q.free > 0) && !(q.zoya && q.met) && (!q.perch || q.perch.settled) && !q.perch?.exit, out = this.list.filter(can);
    for (const a of out) for (const b of out) { if (a === b || a.chat || b.chat || a.area !== b.area || Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) > (a.mine && b.mine ? 1.9 : 2.3)) continue; const knows = a.bonds?.[b.name] || b.bonds?.[a.name], busy = SOLO.includes(a.doing) || SOLO.includes(b.doing); if (this.rnd() < (a.talk + b.talk) / 2 * (knows ? .9 : .4) * (busy ? .12 : 1)) this.#meet(a, b); else a.free = 6; }
  }
  // Someone who knows you says hello as you come up.
  #greet(q, dt, you) { q.greeted = Math.max(0, (q.greeted || 0) - dt); if (q.zoya || q.riding || !this.welcome || q.greeted || q.chat || q.hush > 0 || this.hailed > 0 || !this.memory[q.name]?.n || SOLO.includes(q.doing)) return; const d = Math.hypot(you.x - q.p.x, you.z - q.p.z); if (d > 4 || d < 1.2 || Math.abs(turnTo(q.turn, Math.atan2(you.x - q.p.x, you.z - q.p.z))) > 1.1) return; q.greeted = 200; this.hailed = 14; q.waving = 1.5; q.hush = 2.2; const l = HI[partOf(this.hour)]; this.welcome(q, l[Math.floor(this.rnd() * l.length)]); }

  // ——— Time passing ———
  // Bodies are made one at a time, nearest first, so that nothing stutters.
  #make(you, area) { let best = null, d = 42; for (const q of this.list) if (!q.body && q.area === area) { const e = Math.hypot(q.p.x - you.x, q.p.z - you.z); if (e < d) { d = e; best = q; } } if (!best) return; const c = best.body = new Character(best.look, { detail: .3, build: best.build }); c.group.visible = false; c.ready.then(() => { this.scene.add(c.group); best.ok = true; }); for (const m of c.meshes) if (m.material.side === 1 || !m.castShadow) best.line = [...(best.line || []), m]; }
  update(dt, t, you, camera, hour = this.hour) {
    this.hour = hour; this.t += dt; this.wet = (this.rain || 0) > .3; const area = you.x < 300 ? 'out' : roomAt(you.x, you.z) || 'flat'; this.paths = 1; this.hailed = Math.max(0, (this.hailed || 0) - dt);
    if ((this.soon = (this.soon ?? .5) - dt) <= 0) { this.soon = area === 'out' ? .12 : .03; this.#make(you, area); }
    if ((this.seek = (this.seek ?? 2) - dt) <= 0) { this.seek = 1; this.#mingle(); }
    for (const q of this.list) {
      if (q.off) { if (q.perch) this.#leave(q, true); q.chat = null; q.legs = []; q.path = null; continue; }
      const live = q.area === area; let step = dt; if (!live) { if ((q.lag += dt) < FAR) { if (q.ok && q.body.group.visible) q.body.group.visible = false; continue; } step = q.lag; q.lag = 0; }
      q.t += step; for (const k of ['free', 'waving', 'cheer', 'hush']) q[k] = Math.max(0, (q[k] || 0) - step); if (q.chat) this.#chatting(q, step); if (q.type) q.ends = Math.max(0, q.left); if (live) this.#greet(q, step, you); this.#live(q, step, you, live); if (q.ok) this.#draw(q, dt, you, camera, q.area === area);
    }
  }
  // One person, one step: walking, getting settled, doing it, getting up, or wondering what is next.
  #live(q, dt, you, live) {
    if (q.riding) return this.#ride(q, dt);
    if (q.zoya && live) this.#notice(q, dt, you);
    if (q.perch) {
      const was = q.perch.phase, s = q.perch.step(dt); q.p.x = s.at.x; q.p.z = s.at.z; const stand = s.a.kind === 'stand' && s.phase === 'on', o = q.chat ? (q.chat.a === q ? q.chat.b : q.chat.a).p : q.hush > 0 && live ? you : null; q.speed = q.doing === 'belt' && s.phase === 'on' ? 1.5 : s.speed;
      if (stand) { const f = turnTo(q.turn, o && !q.pose && q.doing !== 'belt' ? Math.atan2(o.x - q.p.x, o.z - q.p.z) : s.a.turn) * Math.min(1, dt * 5); q.turn += f; q.spin = f / Math.max(dt, .001); } else { q.spin = 0; q.turn = s.at.turn; } if (!q.spot?.floor) q.p.y += ((q.area === 'out' ? this.ground(q.p.x, q.p.z) : 0) - q.p.y) * Math.min(1, dt * 10); else if (s.phase === 'on') q.p.y = q.spot.floor;
      if (s.phase === 'on' && was !== 'on') this.#begin(q); if (s.phase === 'done') { q.perch = null; this.#release(q); q.wait = .3; return; } if (s.phase !== 'on') return;
      if (q.zoya && live && Math.hypot(you.x - q.p.x, you.z - q.p.z) < 2.6 && q.met !== 2) q.left = Math.min(q.left, 0); if ((q.left -= dt) < 0 && !q.chat && !(q.hush > 0)) { if (q.doing === 'post' && blockAt(q, this.hour, this.day) === 'post') { q.left = this.#time('post'); q.idle = this.rnd() < .4; } else this.#leave(q); } return;
    }
    if (q.area === 'home') { q.speed = 0; if ((q.left -= dt) < 0) this.#next(q); return; }
    if (q.path && !q.path[q.step]) q.path = null; if (q.path) return live && q.area === 'out' ? this.#walk(q, dt, you) : this.#glide(q, dt, you, live);
    if (live && this.#pause(q, dt, you)) return; q.speed = Math.max(0, q.speed - 4 * dt); if (q.speed < .02) q.speed = 0; q.spin *= .8;
    const leg = q.legs[0]; if (leg?.jump) { q.legs.shift(); q.area = leg.jump; this.#put(q, leg.at.x, leg.at.z); q.turn = leg.at.turn ?? q.turn; if (q.area === 'home') { q.left = this.#time('home'); q.doing = 'home'; q.turn = HOMES[q.home].turn; } return; }
    if (leg?.board) { q.legs.shift(); this.#board(q, leg.board); return; }
    // A long way to go: some look for an auto, and stand waiting a while for one to come free before they give up and walk.
    if (leg && q.area === 'out' && !leg.asked && !q.zoya) {
      leg.wait ??= Math.hypot(leg.to.x - q.p.x, leg.to.z - q.p.z) > 40 && this.autos && this.rnd() < (this.wet ? .95 : q.auto ?? .55) ? 30 : 0; leg.next = (leg.next || 0) - dt;
      if (leg.wait > 0 && leg.next <= 0) { leg.next = 2; const c = this.autos.hail(q, leg.to); if (c) { leg.asked = true; q.hailed = c; q.legs.unshift({ to: beside(c), asked: true }, { board: c }); return; } }
      if ((leg.wait -= dt) > 0) return; leg.asked = true;
    }
    if (leg) { if (this.paths-- <= 0) return; q.legs.shift(); const path = q.area === 'out' ? this.ways.find(q.p, leg.to) : this.#floor(q.area).find(q.p, leg.to, live && Math.hypot(leg.to.x - you.x, leg.to.z - you.z) > .6 ? [you] : []); if (!path) return this.#giveUp(q); q.path = path; q.step = 1; q.leg = leg; return; }
    if (q.spot && (q.spot.seat || q.spot.kind === 'stand')) { const s = q.spot; if (s.seat && this.busy?.(s.seat)) return this.#giveUp(q); q.perch = new Perch(s.seat || s, { x: q.p.x, z: q.p.z, turn: q.turn }); q.mine = s.seat || null; q.left = this.#time(q.doing); return; }
    if (q.spot) { q.turn += turnTo(q.turn, q.spot.turn) * Math.min(1, dt * 3); if (!q.timed) { q.timed = true; q.left = this.#time(q.doing); } if ((q.left -= dt) < 0) { q.timed = false; this.#release(q); } return; }
    if (q.end) q.turn += turnTo(q.turn, q.end.turn) * Math.min(1, dt * 3); if ((q.wait -= dt) < 0) { q.end = null; q.timed = false; this.#next(q); }
  }
  // Something will not work out: drop it and think again.
  // Into the auto that was called, if it is still there; otherwise they walk after all.
  #board(q, c) { if (c.called !== q || Math.hypot(c.x - q.p.x, c.z - q.p.z) > 3.5) { this.autos.let(c); q.hailed = null; return; } this.autos.leave(c, q); q.riding = c; q.speed = 0; this.rides = (this.rides || 0) + 1; }
  #ride(q, dt) { const c = q.riding; q.p.x = c.x; q.p.z = c.z; q.turn = c.turn; q.rode = (q.rode || 0) + dt; if (q.rode < 300 && !c.arrived) return; if (q.rode < 300 && (c.arrived -= dt) > 0) return; q.rode = 0; const p = beside(c); q.riding = q.hailed = null; this.autos.let(c); this.#put(q, p.x, p.z); q.p.y = this.ground(p.x, p.z); }
  #giveUp(q) { if (q.hailed) { this.autos?.let(q.hailed); q.hailed = null; } q.failed = q.doing; q.legs = []; q.path = null; this.#release(q); q.wait = .6; }
  // Stops for a conversation, or when you speak to them.
  #pause(q, dt, you) { const o = q.hush > 0 ? you : q.chat ? (q.chat.a === q ? q.chat.b : q.chat.a).p : null; if (!o) return false; q.turn += turnTo(q.turn, Math.atan2(o.x - q.p.x, o.z - q.p.z)) * Math.min(1, dt * 5); q.speed = Math.max(0, q.speed - 4 * dt); return true; }
  // Zoya notices you coming, stops, and turns to you. She waits a little, then gets on with her day.
  #notice(q, dt, you) { const d = Math.hypot(you.x - q.p.x, you.z - q.p.z); if (d > 7) q.met = 0; else if (d < 3.4 && q.met !== 2) { if (!q.met) { q.met = 1; q.stay = 9; q.waving = 1.7; q.chat = null; this.noticed?.(q); } if ((q.stay -= dt) < 0) q.met = 2; else q.hush = Math.max(q.hush, .1); } }
  // Along the line exactly: indoors, and for anyone out of sight.
  #glide(q, dt, you, live) {
    if (live && this.#pause(q, dt, you)) return; let room = dt * q.pace; const n = q.path[q.step];
    if (live) { const a = Math.atan2(n.x - q.p.x, n.z - q.p.z), who = [you, ...this.list.filter(o => o !== q && o.area === q.area && !o.mine).map(o => o.p)].find(o => { const x = o.x - q.p.x, z = o.z - q.p.z, f = x * Math.sin(a) + z * Math.cos(a); return f > 0 && f < .75 && Math.abs(x * Math.cos(a) - z * Math.sin(a)) < .4; }); q.turn += turnTo(q.turn, a) * Math.min(1, dt * 7); if (who) { q.speed = Math.max(0, q.speed - 5 * dt); if ((q.blocked = (q.blocked || 0) + dt) > 1.1) { q.blocked = 0; const end = q.path.at(-1), path = this.#floor(q.area).find(q.p, end, [who]); if (path && ++q.tries < 5) { q.path = path; q.step = 1; } else this.#giveUp(q); } return; } q.speed = Math.min(q.pace, q.speed + 3 * dt); room = dt * q.speed * (Math.abs(turnTo(q.turn, a)) > 1 ? .3 : 1); }
    while (room > 0) { const n = q.path[q.step]; if (!n) break; const d = Math.hypot(n.x - q.p.x, n.z - q.p.z); if (!live) q.turn = Math.atan2(n.x - q.p.x, n.z - q.p.z); if (d > room) { q.p.x += (n.x - q.p.x) / d * room; q.p.z += (n.z - q.p.z) / d * room; room = 0; } else { q.p.x = n.x; q.p.z = n.z; room -= d; if (++q.step >= q.path.length) { q.path = null; q.tries = 0; break; } } } if (q.area === 'out') { q.p.y = this.ground(q.p.x, q.p.z); q.speed = q.pace; }
  }
  // A vehicle that is about to cross in front of someone who has not stepped off the kerb yet.
  #coming(q, x, z) { return this.vehicles.some(c => { if (c.v < .8) return false; const dx = x - c.x, dz = z - c.z, f = dx * Math.sin(c.turn) + dz * Math.cos(c.turn), side = Math.abs(dx * Math.cos(c.turn) - dz * Math.sin(c.turn)); return f > -c.len && f < c.len + 1.5 + c.v * 2 && side < 3; }); }
  // Down the street, round whoever is in the way, stopping at the kerb.
  #walk(q, dt, you) {
    if (this.#pause(q, dt, you)) return; const n = q.path[q.step], pace = q.pace * (this.wet && this.#dry(q) === false ? 1.45 : 1); let want = 0; const ahead = a => Math.atan2(a.x - q.p.x, a.z - q.p.z), to = ahead(n), yours = ahead(you), gap = Math.hypot(you.x - q.p.x, you.z - q.p.z), stop = r => gap < r && Math.abs(turnTo(q.turn, yours)) < .9;
    if (Math.hypot(n.x - q.p.x, n.z - q.p.z) < (Math.hypot(n.x - you.x, n.z - you.z) < .9 ? 1.4 : .5)) { q.tries = 0; q.best = null; if (++q.step >= q.path.length) { q.path = null; q.wait = q.legs.length || q.spot ? 0 : 3 + this.rnd() * 9; } return; }
    // An auto that was called is boarded from wherever they reach it. If it has gone, there is nothing to walk to.
    if (q.hailed && !q.riding && q.legs[0]?.board === q.hailed && (q.hailed.called !== q || Math.hypot(q.hailed.x - q.p.x, q.hailed.z - q.p.z) < 1.7)) { q.path = null; return; }
    // Getting no nearer for a while, such as when a vehicle has parked on the very place: go on to the next corner, or do something else.
    if (q.best?.n !== n) q.best = { n, d: 1e9, t: 0 }; const far = Math.hypot(n.x - q.p.x, n.z - q.p.z); if (far < q.best.d - .3) { q.best.d = far; q.best.t = 0; } else if ((q.best.t += dt) > 12) { q.best = null; if (q.step < q.path.length - 1) q.step++; else return this.#giveUp(q); }
    // Someone standing in the way is waited for, and after a moment walked round, on whichever side is open.
    const free = (a, s) => this.ways.open(q.p.x + Math.sin(a + s * 1.3) * 1.1, q.p.z + Math.cos(a + s * 1.3) * 1.1); if (stop(1.1) && !(q.round > 0) && (q.blocked = (q.blocked || 0) + dt) > 1.2) { q.blocked = 0; q.round = 3; q.tries++; q.way = free(yours, 1) ? 1 : free(yours, -1) ? -1 : 1; } q.round = Math.max(0, (q.round || 0) - dt); if (q.tries > 6) return this.#giveUp(q); // no room to pass: do something else
    want = q.round ? pace * .7 : stop(1.1) ? 0 : pace; const past = q.round && gap < 1.3 && Math.abs(turnTo(to, yours)) < 1.4; let f = turnTo(q.turn, past ? yours + q.way * 1.45 : to);
    const x1 = q.p.x + Math.sin(to) * 1.1, z1 = q.p.z + Math.cos(to) * 1.1, kerb = this.ground(q.p.x, q.p.z) > 0 && this.ground(x1, z1) === 0; if (kerb && (q.kerb || 0) < 9 && this.#coming(q, x1 + Math.sin(to) * 1.2, z1 + Math.cos(to) * 1.2)) { want = 0; q.kerb = (q.kerb || 0) + dt; } else if (!kerb) q.kerb = 0; const cars = this.vehicles.filter(c => Math.hypot(c.x - q.p.x, c.z - q.p.z) < c.len + 1.6).map(c => c.box);
    if (q.skirt > 0) { q.skirt -= dt; f = turnTo(q.turn, q.along); } q.spin = f * 4; q.turn += f * Math.min(1, dt * (q.skirt > 0 ? 8 : 4)); if (Math.abs(f) > 1) want *= .3;
    if (want) for (const o of this.list) if (o !== q && o.area === 'out' && !o.off && !o.mine && Math.hypot(o.p.x - q.p.x, o.p.z - q.p.z) < .8) { if (Math.abs(turnTo(q.turn, ahead(o.p))) < 1.2) q.turn -= dt * 1.6; }
    // The path keeps to clear squares; between them only real edges stop anyone. Someone held against one for a moment picks a new way.
    q.speed += Math.max(-4 * dt, Math.min(3 * dt, want - q.speed)); if (q.speed < .02) q.speed = 0; const ox = q.p.x, oz = q.p.z, dx = Math.sin(q.turn) * q.speed * dt, dz = Math.cos(q.turn) * q.speed * dt; let car = null; const near = gap < 1.5 ? [{ x0: you.x - .25, x1: you.x + .25, z0: you.z - .25, z1: you.z + .25, y0: q.p.y, y1: q.p.y + 1.7, round: true }] : []; slide(q.p, dx, dz, .24, [...this.solids, ...cars, ...near], q.p.y, (nx, nz, b) => { if (cars.includes(b)) car = [nx, nz]; });
    if (car && !(q.skirt > 0)) { const s = Math.sin(to) * car[1] - Math.cos(to) * car[0] >= 0 ? 1 : -1; q.along = Math.atan2(car[1] * s, -car[0] * s); q.skirt = 1.1; } // round the end of a vehicle, along its side
    q.held = want > .5 && Math.hypot(q.p.x - ox, q.p.z - oz) < q.speed * dt * .25 ? (q.held || 0) + dt : 0; if (q.held > 1.5) { q.held = 0; const end = q.path.at(-1), path = ++q.tries < 4 && this.ways.find(q.p, end); if (path) { q.path = path; q.step = 1; } else this.#giveUp(q); }
    q.p.y += (this.ground(q.p.x, q.p.z) - q.p.y) * Math.min(1, dt * 10);
  }

  // ——— What you see ———
  // Two people in three own an umbrella and have it with them. The rest hurry.
  #dry(q) { return (q.own ??= [...q.name].reduce((n, x) => n * 31 + x.charCodeAt(0), 7) % 3) > 0; }
  #hands(q) {
    if (this.rain > .15 && q.area === 'out' && !q.riding && !q.mine && !(q.waving > 0) && q.doing !== 'post' && q.doing !== 'cup' && this.#dry(q)) return 'umbrella';
    if (q.riding) return null;
    if (q.waving > 0) return 'wave'; if (q.cheer > 0) return null; const on = q.perch?.settled, id = q.doing; if (!on) return q.hold === 'bag' || (id === 'veg' && q.perch) ? 'bag' : q.calls && !q.chat && !q.perch && Math.sin(q.t * .06 + q.pace * 40) > .1 ? 'phone' : id === 'call' && !q.path && !q.legs.length ? 'phone' : null;
    if (id === 'post') return q.chat && q.hold === 'sweep' ? null : q.idle ? null : ['serve', 'sweep', 'sip'].includes(q.hold) ? q.hold : null; if (id === 'desk') return q.reads ? 'read' : null; return { shelf: 'read', coffee: 'sip', cup: 'sip', stool: 'sip', table: 'eat', plate: 'eat', weights: 'lift', notices: null, veg: 'bag', papers: 'read' }[id] ?? (['bench', 'parkbench'].includes(id) && !q.chat ? q.rests || null : null);
  }
  #draw(q, dt, you, camera, here) {
    const g = q.body.group, d = Math.hypot(q.p.x - you.x, q.p.z - you.z); g.visible = here && q.area !== 'home' && d < 60 && (!camera || Math.hypot(q.p.x - camera.x, q.p.z - camera.z) > 1.25); if (!g.visible) return;
    if (q.riding) { const c = q.riding, s = Math.sin(c.turn), k = Math.cos(c.turn); g.position.set(c.x - .2 * k - .48 * s, .5, c.z + .2 * s - .48 * k); } else g.position.set(q.p.x, q.p.y, q.p.z); g.rotation.y = q.turn; for (const m of q.line || []) m.visible = d < 9; const hold = this.#hands(q); if (d < 24) carry(q.body, hold); const shade = d < (this.high ? 18 : 7); if (shade !== q.shade) { q.shade = shade; for (const m of q.body.meshes) if (!q.line?.includes(m)) m.castShadow = shade; }
    q.skip = ((q.skip || 0) + 1) % (d > 30 ? 4 : d > 16 ? 2 : 1); q.late = (q.late || 0) + dt; if (q.skip) return;
    const o = q.chat ? (q.chat.a === q ? q.chat.b : q.chat.a).p : you, at = turnTo(q.turn, Math.atan2(o.x - q.p.x, o.z - q.p.z)), care = q.chat || q.hush > 0 || (d < 3.5 && Math.sin(q.t * .5) > .3), s = q.perch, seat = s && s.a.kind !== 'stand', pose = q.riding ? 'sit' : q.cheer > 0 ? 'cheer' : seat ? (s.down > 0 ? (q.type && s.settled ? 'type' : 'sit') : null) : this.calm ? null : q.pose || null;
    q.body.update(Math.min(.1, q.late), q.t, { speed: q.speed, turning: q.spin, talking: (q.hush > 0 && !q.zoya) || q.speaking > q.t || (hold === 'phone' && Math.sin(q.t * .9) > .2), pose, hold, chair: q.riding ? RIDE : seat ? s.a : null, down: seat ? s.down : null, lookAt: [care && Math.abs(at) < 1.6 ? at : 0, 0] }); q.late = 0;
  }
}
