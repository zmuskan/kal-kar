// Autos, cars and scooters that are on their way somewhere. Each has a destination, follows its lane, obeys the lights,
// keeps its distance, stops for people, pulls in, waits, and then thinks of somewhere else to go.
import * as THREE from 'three';
import { Roads, lights, POSTS } from './roads.js';
import { turnTo } from './physics.js';
import { seeded } from './kit.js';
const REST = { auto: [6, 16], car: [30, 90], scooter: [12, 45], gate: [5, 9] }, BRAKE = 3.2, STOP = 7;

export class Traffic {
  // models: { group, len, wide, fast, kind }. len and wide are half sizes. Bodies are pushed on to `solids` so nobody walks through them.
  constructor(scene, models, solids, { seed = Date.now() % 9973 + 1, head = 45 } = {}) {
    this.roads = new Roads(); this.rnd = seeded(seed); this.t = this.rnd() * 100; this.held = new Map(); this.arrivals = 0; const bays = this.roads.bays.filter(b => b.kind === 'bay'); if (models.length >= bays.length) throw new Error('More vehicles than places to stop'); for (let i = bays.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [bays[i], bays[j]] = [bays[j], bays[i]]; }
    this.cars = models.map((m, i) => { scene.add(m.group); const box = { x0: 0, x1: 0, z0: 0, z1: 0, y0: 0, y1: 1.6 }; solids.push(box); const b = bays[i]; b.taken = i; return { kind: 'auto', ...m, id: i, box, v: 0, x: b.x, z: b.z, turn: b.turn, bay: b, to: null, route: null, step: 0, s: 0, rest: 1 + this.rnd() * 18, state: 'parked', waiting: 0, been: [] }; });
    // The city was already moving before you looked.
    for (let i = 0; i < head * 10; i++) this.#move(.1, [], 12); this.#show(0, true);
  }
  // Somewhere that is free, on another street if possible, and not where it has just been.
  #plan(c) {
    if (c.want) { const to = c.want, route = this.roads.route(c.bay.id, to.id, () => 0); if (route) { c.want = null; Object.assign(c, { to, route, step: 0, s: 0, state: 'leaving', long: route.reduce((n, e) => n + e.long, 0), gone: 0 }); return; } to.taken = null; c.want = null; }
    const free = this.roads.bays.filter(b => b.taken === null && b !== c.bay && !(b.kind === 'gate' && c.kind === 'car')), score = b => this.rnd() + (b.street !== c.bay.street ? .8 : 0) - (c.been.includes(b.id) ? .9 : 0); if (!free.length) { c.rest = 5; return; }
    const to = free.map(b => [score(b), b]).sort((a, b) => b[0] - a[0])[0][1], busy = e => this.cars.reduce((n, o) => n + (o !== c && o.route?.[o.step] === e ? 5 : 0), 0), route = this.roads.route(c.bay.id, to.id, busy); if (!route) { c.rest = 5; return; } to.taken = c.id; Object.assign(c, { to, route, step: 0, s: 0, state: 'leaving', long: route.reduce((n, e) => n + e.long, 0), gone: 0 });
  }
  // The point `d` metres further along the route, or null past the end of it.
  #ahead(c, d) { let i = c.step, s = c.s + d; while (s > c.route[i].long) { s -= c.route[i].long; if (++i >= c.route.length) return null; } return this.roads.point(c.route[i], s); }
  #behind(c, d) { let i = c.step, s = c.s - d; while (s < 0) { if (--i < 0) return this.roads.point(c.route[0], 0); s += c.route[i].long; } return this.roads.point(c.route[i], s); }
  progress(c) { return c.route ? Math.min(1, c.gone / c.long) : 1; }
  #inside(c) { return [c.kind === 'scooter' ? [0] : [-.62, 0, .62]].flat().map(k => [c.x + Math.sin(c.turn) * c.len * k, c.z + Math.cos(c.turn) * c.len * k]); }
  // How far it is safe to go: whoever is on the line ahead, vehicle or person, in the metres that matter at this speed.
  #room(c, people) {
    const look = 3 + c.v * .7 + c.v * c.v / (2 * BRAKE); let room = Infinity; c.by = null; const near = this.cars.filter(o => o !== c && Math.hypot(o.x - c.x, o.z - c.z) < look + 6), folk = people.filter(p => Math.hypot(p.x - c.x, p.z - c.z) < look + 4);
    if (!near.length && !folk.length) return room; const discs = near.flatMap(o => this.#inside(o).map(([x, z]) => ({ x, z, r: c.wide + o.wide + .04, gap: 1, o }))); for (const p of folk) discs.push({ x: p.x, z: p.z, r: c.wide + (Math.max(Math.abs(p.x), Math.abs(p.z)) > 17 && this.#onRoad(p) ? .75 : .32), gap: 1.5, o: p });
    const nose = c.len; let last = null; for (let d = c.state === 'leaving' ? .3 : 0; d < look + nose; d += .4) { const p = this.#ahead(c, d) || last; if (!p) break; if (p === last && d > nose) break; last = p; const front = d - nose; for (const q of discs) { const x = q.x - p[0], z = q.z - p[1]; if (x * x + z * z < q.r * q.r) { if (d < nose * .5 && x * Math.sin(c.turn) + z * Math.cos(c.turn) < 0) continue; /* beside or behind us already */ const g = Math.max(0, front) - q.gap; if (g < room) { room = g; c.by = q.o; } } } if (room < Infinity) break; }
    return room;
  }
  #onRoad(p) { const a = Math.abs(p.x), b = Math.abs(p.z), m = Math.max(a, b); return (m > 17 && m < 24) || (Math.min(a, b) < 3.6 && m >= 24 && m < 92); }
  // At the line: go only on green, when nobody who is already crossing is in the way and there is space on the far side.
  #gate(c, room) {
    const e = c.route[c.step], next = c.route[c.step + 1]; if (next?.solo && !e.solo && this.cars.some(o => o !== c && o.route?.[o.step].solo && o.route[o.step].street === next.street)) return Math.min(room, Math.max(0, e.long - c.s - c.len - 2.6)); if (!next?.junction || this.held.get(c.id)?.move === next) return room; const left = e.long - c.s - c.len - .35, stop = c.v * c.v / (2 * BRAKE); if (left > stop + 5) return room; const say = lights(next.junction, this.t)[next.phase];
    if (say === 'green' && left < stop + 3 && this.#clear(c, next)) { this.held.set(c.id, { move: next, junction: next.junction }); c.waiting = 0; return room; } if (left < -1.2) return room; c.light = say; if (c.v < .3) c.waiting += this.dt; return Math.min(room, left);
  }
  #clear(c, move) {
    for (const [id, h] of this.held) if (id !== c.id && move.against.has(h.move)) return false; // someone is crossing
    for (const o of this.cars) { if (o === c || !o.route) continue; const e = o.route[o.step]; if (e === c.route[c.step + 2] && o.s < c.len + o.len + 2.4 && o.v < 1.5) return false; if (o.waiting > 9 && o.waiting > c.waiting + 3 && !this.held.has(o.id)) { const m = o.route[o.step + 1]; if (m && move.against.has(m) && lights(m.junction, this.t)[m.phase] === 'green' && c.route[c.step].long - c.s > c.len + 1) return false; } } return true;
  }
  // Pulling out: wait for a gap in the lane.
  #gap(c) { const lane = c.route[1], out = this.roads.point(c.route[0], c.route[0].long), start = [c.x, c.z]; for (const o of this.cars) { if (o === c || !o.route || o.state === 'parked') continue; const h = [Math.sin(o.turn), Math.cos(o.turn)], dx = out[0] - o.x, dz = out[1] - o.z, f = dx * h[0] + dz * h[1], side = Math.abs(dx * h[1] - dz * h[0]), me = [start[0] - o.x, start[1] - o.z], past = me[0] * h[0] + me[1] * h[1]; if (side < 1.4 && f > -4 && past < 5 + o.v * 3.2 && past > -8 && lane) return false; } return true; }
  #move(dt, people, hour) {
    this.t += dt; this.dt = dt; const night = hour >= 23 || hour < 5.5;
    for (const c of this.cars) {
      if (c.state === 'parked') { c.v = 0; c.turn += turnTo(c.turn, c.bay.turn) * Math.min(1, dt * 4); if ((c.rest -= dt) > 0) continue; if (night && c.id > 1 && !c.want) { c.rest = 25; continue; } this.#plan(c); if (c.state === 'parked') continue; }
      if (c.state === 'leaving') { if (c.s === 0 && !this.#gap(c)) { c.v = 0; continue; } if (c.step > 0) { c.state = 'driving'; if (c.bay) { c.bay.taken = null; c.been = [c.bay.id, ...c.been].slice(0, 3); c.bay = null; } } }
      const e = c.route[c.step]; let want = Math.min(c.fast, e.slow ?? 99); c.light = null;
      // Slow for the bend ahead: the sharper it is, the slower.
      for (const d of [1.5, 3.5, 6]) { const a = this.#ahead(c, d), b = this.#ahead(c, d + 1.2), z = this.#ahead(c, Math.max(0, d - 1.2)); if (!a || !b) break; const k = Math.abs(turnTo(Math.atan2(a[0] - z[0], a[1] - z[1]), Math.atan2(b[0] - a[0], b[1] - a[1]))) / 1.2; if (k > .04) want = Math.min(want, Math.max(1.8, Math.sqrt(1.5 / k)) + d * .15); }
      const next = c.route[c.step + 1]; if (next?.slow && e.long - c.s < 5) want = Math.min(want, next.slow + (e.long - c.s) * .5);
      let room = this.#gate(c, this.#room(c, people)); if (c.step >= c.route.length - 2) { const left = c.route.slice(c.step).reduce((n, x) => n + x.long, 0) - c.s; want = Math.min(want, Math.sqrt(2 * 1.1 * Math.max(0, left)) + .12); }
      if (room < Infinity) want = room <= 0 ? 0 : Math.min(want, Math.sqrt(2 * BRAKE * .7 * room)); const hard = room < c.v * c.v / (2 * BRAKE); c.v += Math.max(-(hard ? STOP : BRAKE) * dt, Math.min((c.kind === 'scooter' ? 2.6 : 1.9) * dt, want - c.v)); if (c.v < .02) c.v = 0; c.stuck = c.v < .1 && !c.light ? (c.stuck || 0) + dt : 0;
      let go = c.v * dt; c.s += go; c.gone += go; while (c.s >= c.route[c.step].long) { if (c.step === c.route.length - 1) { this.#arrive(c); break; } c.s -= c.route[c.step].long; c.step++; } if (c.state === 'parked') continue;
      const h = this.held.get(c.id); if (h) { const now = c.route[c.step]; if (now !== h.move && now.from === h.move.to && c.s > c.len + .2) this.held.delete(c.id); }
      const p = this.roads.point(c.route[c.step], c.s), f = this.#ahead(c, c.len * .65) || p, r = this.#behind(c, c.len * .65); c.x = p[0]; c.z = p[1]; if (Math.hypot(f[0] - r[0], f[1] - r[1]) > .3) c.turn += turnTo(c.turn, Math.atan2(f[0] - r[0], f[1] - r[1])) * Math.min(1, dt * 14 * Math.min(1, c.v));
    }
  }
  #arrive(c) { const b = c.to; this.arrivals++; Object.assign(c, { bay: b, to: null, route: null, state: 'parked', v: 0, x: b.x, z: b.z }); this.held.delete(c.id); const [a, z] = REST[b.kind === 'gate' ? 'gate' : c.kind] || REST.auto; c.rest = a + this.rnd() * (z - a); this.stopped?.(c, b); }
  update(dt, t, people, show, hour = 12) { if (show) this.#move(Math.min(dt, .1), people, hour); else if ((this.late = (this.late || 0) + dt) > .1) { this.#move(Math.min(this.late, .1), [], hour); this.late = 0; } if (show || this.shown) this.#show(t, show, dt); this.shown = show; }
  #show(t, show, dt = 0) {
    for (const c of this.cars) {
      const g = c.group; g.visible = show && c.look?.ready !== false; const turned = dt ? turnTo(c.was ?? c.turn, c.turn) / dt : 0; c.was = c.turn; if (dt && show) c.look?.move(dt, c.v, turned, { parked: c.state === 'parked', braking: c.v < .1 || c.v < (c.before ?? 0) - dt * .4 }); c.before = c.v; g.position.set(c.x, Math.sin(t * 31 + c.id) * .004 * Math.min(1, c.v), c.z); g.rotation.set(0, c.turn, Math.sin(t * 2.1 + c.id) * .008 * Math.min(1, c.v) + (c.look?.tilt ?? 0)); const w = Math.abs(Math.sin(c.turn)) * c.len + Math.abs(Math.cos(c.turn)) * c.wide, d = Math.abs(Math.cos(c.turn)) * c.len + Math.abs(Math.sin(c.turn)) * c.wide; Object.assign(c.box, { x0: c.x - w, x1: c.x + w, z0: c.z - d, z1: c.z + d });
      if (c.rider) { c.rider.group.visible = g.visible; if (show && dt) c.rider.update(dt, t, { pose: 'sit', chair: { y: c.sits, kind: 'ride', bars: c.bars } }); }
    }
    this.lamps?.(this.t, show);
  }
}

// The coloured lamps on the signal posts: one mesh for all of them, repainted when a light changes.
export function signalLamps(scene) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), POSTS.length * 3), at = new THREE.Matrix4(), on = { red: new THREE.Color(2.4, .25, .16), amber: new THREE.Color(2.4, 1.2, .2), green: new THREE.Color(.25, 1.9, .7) }, off = { red: new THREE.Color(.13, .03, .03), amber: new THREE.Color(.13, .09, .03), green: new THREE.Color(.03, .11, .06) }, names = ['red', 'amber', 'green']; let was = '';
  POSTS.forEach((p, i) => names.forEach((n, j) => { m.setMatrixAt(i * 3 + j, at.makeTranslation(p.x + Math.sin(p.turn) * .1, 2.98 - j * .21, p.z + Math.cos(p.turn) * .1)); m.setColorAt(i * 3 + j, off[n]); })); m.computeBoundingSphere(); scene.add(m);
  return (t, show) => { m.visible = show; const now = POSTS.map(p => lights(p.junction, t)[p.phase]), key = now.join(); if (key === was) return; was = key; now.forEach((c, i) => names.forEach((n, j) => m.setColorAt(i * 3 + j, (n === c ? on : off)[n]))); m.instanceColor.needsUpdate = true; };
}
