// One floor while it is being laid out: walls, furniture, things to use, creatures, sounds. It needs no screen, so the tests can walk it.
import { Maker } from './make.js';
import { allows, howMany, sneaks } from './settings.js';
import { seeded } from '../kit.js';
import { KINDS } from './creatures.js';

const BLANK = { add: () => [0, 0, 1, 1], label: () => [0, 0, 1, 1], clock: () => [0, 0, 1, 1], calendar: () => [0, 0, 1, 1] };
export class Stage {
  constructor(n, plan, { settings, memory, high = true, atlas = BLANK, seed = 1, bend, life } = {}) { Object.assign(this, { n, plan, settings, memory, high, atlas, life }); this.k = new Maker(plan, { seed: seed * 101 + n, bend }); this.k.n = n; this.k.pools = n > 0; this.rnd = seeded(n * 71 + 9); this.k.solids = plan.walls(); this.solids = this.k.solids; this.uses = []; this.things = []; this.layers = []; this.hands = []; this.loops = []; this.beasts = []; this.people = []; this.glass = []; this.zones = []; this.each = []; this.eyes = []; this.heads = []; this.drips = []; this.stares = n > 6 && n < 9 && allows(settings, 'eyes'); }
  allows(tags) { return allows(this.settings, tags); }
  // Something you can press E at. Coordinates are in the plan.
  use(id, x, z, r, label, act, o = {}) { const u = { id, x, z, r, label, act, ...o }; this.uses.push(u); return u; }
  // Something small worth keeping. It glints until you have looked at it.
  found(id, x, z, r, label, y = .82, o = {}) { return this.use(`memory-${id}`, x, z, r, label, h => h.collect(id), { glint: { x, y, z }, memory: id, ...o }); }
  // A thing that moves or can be taken away. `solid` is what it blocks until it is moved.
  thing(id, at, draw, { turn = 0, solid, tick } = {}) { const t = { id, at, draw, turn, tick, group: null }; if (solid) { t.solid = { x0: at.x - solid[0] / 2, x1: at.x + solid[0] / 2, z0: at.z - solid[1] / 2, z1: at.z + solid[1] / 2, y0: 0, y1: solid[2] ?? 3, kind: solid[3] || 'wood' }; this.solids.push(t.solid); } this.things.push(t); return t; }
  free(t) { const i = this.solids.indexOf(t.solid); if (i >= 0) this.solids.splice(i, 1); }
  // Furniture that is only there some of the time.
  layer(id, draw, shown = true) { const k = new Maker(this.plan, { seed: 33 + this.layers.length, bend: this.k.bend }); k.lamps = this.k.lamps; k.pools = this.k.pools; const l = { id, k, shown, group: null, solids: k.solids }; k.zone = id; draw(k); if (shown) this.solids.push(...k.solids); this.layers.push(l); return l; }
  show(l, on) { if (l.shown === on) return; l.shown = on; if (l.group) l.group.visible = on; if (on) this.solids.push(...l.solids); else for (const s of l.solids) { const i = this.solids.indexOf(s); if (i >= 0) this.solids.splice(i, 1); } }
  // A clock on a wall. speed 1 keeps time, 0 has stopped, anything else is wrong in its own way.
  clock(x, y, z, turn, { size = .3, speed = 1, at, face, tilt = 0, wall = true, id } = {}) { const q = this.rnd, f = face ?? (q() * 12 | 0), h = { id, x, y, z, turn, tilt, size, speed, at: at ?? q() * 43200, face: f, beat: q() }; const s = size / 2; this.k.within(x, y, z, turn, () => { if (wall) { this.k.box('wood', 0, -s * 1.12, .02, size * 1.12, size * 1.12, .05, ['#4a3423', '#2b241d', '#6b4a2e'][f % 3]); this.k.quad('sign', [-s, -s, .048], [s, -s, .048], [s, s, .048], [-s, s, .048], '#ffffff', { uv: this.atlas.clock(f) }); } }); this.hands.push(h); return h; }
  loop(name, x, y, z, gain, words, tags) { if (this.allows(tags)) this.loops.push({ name, x, y, z, gain, words }); }
  // Creatures, if the player allows them. Fewer of them in the gentler settings; none that creep when creeping is off.
  beast(kind, spots, o = {}) { const list = [spots].flat(); if (!this.allows(o.tags) || !this.allows(KINDS[kind]?.tags) || (o.sneaks && !sneaks(this.settings))) return []; const n = howMany(this.settings, list.length), made = list.slice(0, n).map(at => ({ kind, at, ...o, ...(this.stares && { stares: true }) })); this.beasts.push(...made); return made; }
  // Somebody who lives here. Not a creature: they are who they are at every setting, and you can talk to them.
  person(id, look, at, { name, lines }, { stand, reach = 1.7, say } = {}) { const q = { id, name, look, at, talk: 0 }; let n = 0; this.people.push(q); const box = { y0: 0, y1: 1.7, kind: 'soft' }, put = () => { box.x0 = q.at.x - .22; box.x1 = q.at.x + .22; box.z0 = q.at.z - .22; box.z1 = q.at.z + .22; }; put(); this.solids.push(box); const u = stand || { x: at.x + Math.sin(at.turn) * .9, z: at.z + Math.cos(at.turn) * .9 }; const spot = this.use(`talk-${id}`, u.x, u.z, reach, `Talk to ${name}`, h => { q.talk = 4; h.fx('murmur', { at: q.at, gain: .02 }); say?.(h); h.note(name, `\u201C${lines[n++ % lines.length]}\u201D`); }); q.move = to => { q.at = to; put(); spot.x = to.x + Math.sin(to.turn) * -.9; spot.z = to.z + Math.cos(to.turn) * -.9; }; return q; }
  // An eye in the wall, or in a picture, that finds you.
  eye(x, y, z, turn, r = .06, o = {}) { if (this.allows('eyes') && this.settings.creatures !== 'none') this.eyes.push({ at: { x, y, z }, turn, r, ...o }); }
  // Many heads at once (see horrors.js). The setting for fewer creatures thins them out.
  crowd(list, o = {}) { if (!this.allows(o.tags)) return null; const n = howMany(this.settings, list.length); if (!n) return null; const q = { list: list.filter((_, i) => Math.floor(i * n / list.length) !== Math.floor((i - 1) * n / list.length) || !i), ...o }; this.heads.push(q); return q; }
  mirror(axis, at, out, panels) { this.glass.push({ axis, at, out, panels }); return panels; }
  // A place that does something when you walk into it.
  zone(x0, z0, x1, z1, enter) { this.zones.push({ x0, z0, x1, z1, enter, inside: false }); }
  tick(f) { this.each.push(f); }
}
