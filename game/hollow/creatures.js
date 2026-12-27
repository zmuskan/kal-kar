// How the things in The Hollow behave. No pictures here: each creature is a small state machine that can be tested by itself.
// None of them attacks, corners or blocks you. If you walk into one, it gives way.
import { turnTo } from '../physics.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rand = (r, a, b) => a + r() * (b - a);
// sound: what it can be heard doing. gap: how near it lets you come before it gives way.
export const KINDS = {
  bearer: { brain: 'wander', speed: .55, gap: 1.5, sound: 'drag', every: [5, 11], caption: 'something heavy being dragged' },
  clerk: { brain: 'listen', speed: 0, gap: .9, sound: 'drawer', every: [1.6, 3.4], caption: 'drawers opening and closing' },
  ticker: { brain: 'ceiling', speed: 1, gap: 0, sound: 'tick', every: [1, 1], caption: 'ticking, overhead', tags: ['spiders'] },
  errand: { brain: 'errand', speed: 0, gap: 3.4, sound: 'sigh', every: [9, 20], caption: 'someone breathing out' },
  later: { brain: 'follow', speed: 1.6, gap: 6, sound: 'step', every: [.62, .62], caption: 'footsteps, just after yours', sneaks: true },
  watcher: { brain: 'watch', speed: 0, gap: 8, sound: 'hush', every: [16, 30], caption: 'the room goes quiet' },
  peeker: { brain: 'corner', speed: 1.5, gap: 5, sound: 'scuff', every: [8, 15], caption: 'something moving round a corner', sneaks: true },
  reader: { brain: 'wander', speed: .7, gap: 2, sound: 'meter', every: [3, 7], caption: 'a meter, counting' }, // the light sinks as it comes near
  folded: { brain: 'fold', speed: 0, gap: 2, sound: 'creak', every: [6, 14], caption: 'something too big for its room, shifting' },
  inwall: { brain: 'inwall', speed: 1.3, gap: 1.4, sound: 'scrape', every: [4, 9], caption: 'something in the wall, keeping pace with you' },
  umbrella: { brain: 'wander', speed: .6, gap: 2, sound: 'wade', every: [1.5, 2.6], caption: 'somebody walking, with rain falling only on them' },
  shade: { brain: 'glide', speed: .8, gap: 5.5, sound: 'gulp', every: [7, 15], caption: 'something passing under the water', tags: ['water'] },
  drowned: { brain: 'watch', speed: 0, gap: 7, sound: 'groan', every: [12, 24], caption: 'a low sound, through the water', tags: ['water'] },
  dummy: { brain: 'still', speed: 1.5, gap: 1.7, sound: 'wood', every: [2, 5], caption: 'wood knocking on tile', tags: ['dolls'], sneaks: true },
};

export class Creature {
  constructor(kind, at, { rnd = Math.random, stops = [], ...o } = {}) { Object.assign(this, { kind, ...KINDS[kind], rnd, stops, home: { ...at }, p: { x: at.x, y: at.y || o.y || 0, z: at.z }, turn: at.turn || 0, goal: at.turn || 0, state: 'idle', shown: 1, moved: 0, path: null, wait: rand(rnd, 1, 5), t: 0, look: 0, due: rand(rnd, 1, 6), ...o }); }
  is(state, wait) { if (state) this.state = state; if (wait !== undefined) this.wait = wait; this.t = 0; }
  // w: { p, speed, noise, yaw, sees(p), looked(p), nav, gentle }. Returns the name of a sound when it makes one.
  update(dt, w) {
    this.t += dt; this.moved = 0; const d = dist(this.p, w.p); this.far = d;
    if (this.state === 'gone') { this.shown = Math.max(0, this.shown - dt * 1.6); if ((this.wait -= dt) <= 0 && this.back) { const h = this.back(w); if (h) { Object.assign(this.p, h); this.turn = this.goal = h.turn ?? this.turn; this.is('idle', rand(this.rnd, 2, 5)); this.path = null; } } return null; }
    this.shown = Math.min(1, this.shown + dt * .8); this[`$${this.brain}`](dt, w, d); this.turn += turnTo(this.turn, this.goal) * (1 - Math.exp(-dt * 3));
    if (d < this.gap * .55 && this.brain !== 'listen' && this.brain !== 'ceiling') this.vanish(18);
    if ((this.due -= dt) <= 0) { this.due = rand(this.rnd, ...this.every); if (this.shown > .5 && this.loud(w)) return this.sound; } return null;
  }
  loud() { return this.brain === 'wander' || this.brain === 'still' || this.brain === 'inwall' || this.brain === 'glide' ? this.moved > 0 : this.brain === 'listen' ? this.state !== 'hush' : this.brain === 'follow' ? this.state === 'walk' || this.state === 'extra' : true; }
  vanish(seconds) { this.is('gone', seconds); this.path = null; }
  face(p) { this.goal = Math.atan2(p.x - this.p.x, p.z - this.p.z); }
  // Along a path, one corner at a time.
  walk(dt, speed) { const q = this.path?.[0]; if (!q) { this.path = null; return true; } const d = dist(this.p, q), s = speed * dt; this.face(q); if (d <= s) { this.p.x = q.x; this.p.z = q.z; this.path.shift(); } else { this.p.x += (q.x - this.p.x) / d * s; this.p.z += (q.z - this.p.z) / d * s; } this.moved = speed; return !this.path.length; }

  // Goes from place to place with its load. When you come near it stops, turns its head, and waits for you to pass.
  $wander(dt, w, d) {
    if (d < 3.6 && w.sees(this.p)) { if (this.state !== 'notice') this.is('notice'); this.look = Math.max(-1.1, Math.min(1.1, turnTo(this.turn, Math.atan2(w.p.x - this.p.x, w.p.z - this.p.z)))); if (d < this.gap) { const a = Math.atan2(this.p.x - w.p.x, this.p.z - w.p.z), n = { x: this.p.x + Math.sin(a) * .4, z: this.p.z + Math.cos(a) * .4 }; if (w.nav.free(n.x, n.z)) { this.p.x += Math.sin(a) * dt * .8; this.p.z += Math.cos(a) * dt * .8; this.moved = .4; } } return; }
    this.look *= Math.exp(-dt * 2); if (this.state === 'notice') { if (this.t > 2.5) this.is('idle', 1); return; }
    if (this.state === 'walk') { if (this.walk(dt, this.speed)) this.is('idle', rand(this.rnd, 3, 9)); return; }
    if ((this.wait -= dt) <= 0) { const to = this.stops[Math.floor(this.rnd() * this.stops.length)]; this.path = to && w.nav.path(this.p, to); this.is(this.path?.length ? 'walk' : 'idle', 4); }
  }
  // Works at a drawer without end. Noise makes every one of them stop at once.
  $listen(dt, w, d) { if (w.noise * 9 > d) { this.is('hush', rand(this.rnd, 2.5, 5)); } if (this.state === 'hush') { this.face0 ??= this.goal; this.look = Math.max(-1.2, Math.min(1.2, turnTo(this.turn, Math.atan2(w.p.x - this.p.x, w.p.z - this.p.z)))); if ((this.wait -= dt) <= 0) this.is('work'); return; } this.look *= Math.exp(-dt * 1.5); this.state = 'work'; }
  // Moves only when the clock moves: one tick, one step, along the ceiling. It keeps away from the space above you.
  $ceiling(dt, w, d) {
    this.beat = (this.beat || 0) + dt; this.step = Math.min(1, (this.step ?? 1) + dt * 7); if (this.from) { const u = this.step; this.p.x = this.from.x + (this.to.x - this.from.x) * u; this.p.z = this.from.z + (this.to.z - this.from.z) * u; } if (this.beat < 1) return; this.beat = 0;
    if (!this.path?.length) { const to = this.stops[Math.floor(this.rnd() * this.stops.length)]; this.path = to && w.nav.path(this.p, to); } const q = this.path?.[0]; if (!q) return; const l = dist(this.p, q), s = Math.min(l, .5), n = { x: this.p.x + (q.x - this.p.x) / (l || 1) * s, z: this.p.z + (q.z - this.p.z) / (l || 1) * s }; if (l <= .5) this.path.shift();
    if (dist(n, w.p) < 2.6 && dist(n, w.p) < d) { this.path = null; this.state = 'idle'; return; } this.from = { x: this.p.x, z: this.p.z }; this.to = n; this.step = 0; this.state = 'walk'; this.face(n); this.moved = .5;
  }
  // Stands in front of something put off. It is gone by the time you get there.
  $errand(dt, w, d) { if (d < this.gap && w.sees(this.p)) { this.vanish(1e9); this.met = true; } else if (d < 9 && w.sees(this.p)) this.look = Math.max(-.8, Math.min(.8, turnTo(this.turn, Math.atan2(w.p.x - this.p.x, w.p.z - this.p.z)))) * Math.min(1, this.t / 4); }
  // Always behind, never closer than its gap. It walks when you walk, and takes one more step after you stop.
  $follow(dt, w, d) {
    const looked = w.looked(this.p); if (looked && d < 5) return this.vanish(25); if (looked) { this.stare = (this.stare || 0) + dt; this.state = 'stand'; this.face(w.p); if (this.stare > 3.5) { this.stare = 0; this.vanish(20); } return; } this.stare = 0;
    if (w.speed > .4) this.last = this.t; const on = w.speed > .4 || this.t - (this.last ?? -9) < .7;
    if (d > this.gap && on) { if (!this.path?.length || this.t > (this.again || 0)) { this.path = w.nav.path(this.p, w.p)?.slice(0, 6); this.again = this.t + 1.2; } if (this.path?.length) { this.walk(dt, Math.min(this.speed, w.speed || 1)); this.state = w.speed > .4 ? 'walk' : 'extra'; return; } } this.state = 'stand'; this.face(w.p); if (d > 26) this.vanish(4);
  }
  // Far away and perfectly still. Look for long enough, or walk towards it, and it isn't there.
  $watch(dt, w, d) { this.face(w.p); this.goal = Math.atan2(w.p.x - this.p.x, w.p.z - this.p.z); if (w.looked(this.p)) this.stare = (this.stare || 0) + dt; if (d < this.gap || this.stare > 6) { this.stare = 0; this.vanish(rand(this.rnd, 14, 30)); } }
  // Leans out, and is round the corner before you can be sure.
  $corner(dt, w, d) { if (this.state === 'flee') { if (this.walk(dt, this.speed)) this.vanish(rand(this.rnd, 14, 26)); return; } this.face(w.p); if ((w.looked(this.p) && (this.stare = (this.stare || 0) + dt) > .9) || d < this.gap) { this.stare = 0; this.path = w.nav.path(this.p, this.hide || this.home) || []; this.is('flee'); } }
  // Folded into a room that was never its size. It only turns its head.
  $fold(dt, w, d) { const near = d < 7 && w.sees(this.p); this.state = near ? 'notice' : 'idle'; const to = near ? Math.max(-.9, Math.min(.9, turnTo(this.turn, Math.atan2(w.p.x - this.p.x, w.p.z - this.p.z)))) : 0; this.look += (to - this.look) * (1 - Math.exp(-dt * .9)); }
  // Behind the plaster. It slides along its stretch of wall to stay level with you, and flattens out when you come close.
  $inwall(dt, w, d) { const k = this.along || 'z', at = this.home[k], [a, b] = this.line || [at - 4, at + 4], to = Math.max(a, Math.min(b, w.p[k])), gap = to - this.p[k]; this.press = Math.max(0, Math.min(1, (this.press || 0) + dt * (d < 6.5 && d > 1.5 ? .5 : -1.4))); if (d < 9 && Math.abs(gap) > .5) { const s = Math.min(Math.abs(gap) - .4, this.speed * dt) * Math.sign(gap); this.p[k] += s; this.moved = Math.abs(s) / dt; this.state = 'walk'; } else this.state = 'idle'; }
  // A shape under the surface, going round and round. It dives long before you reach it, and there is nothing to dive into.
  $glide(dt, w, d) { if (this.hidden?.()) return this.vanish(20); if (d < this.gap * .7) return this.vanish(rand(this.rnd, 8, 16)); if (this.state === 'walk') { if (this.walk(dt, this.speed)) this.is('idle', rand(this.rnd, 0, 2)); return; } if ((this.wait -= dt) <= 0) { const to = this.stops[Math.floor(this.rnd() * this.stops.length)]; this.path = to && w.nav.path(this.p, to); this.is(this.path?.length && this.path.length < 14 ? 'walk' : 'idle', 2); } }
  // Never moves while you can see it. It wants to be a little nearer each time, and stops well short of you.
  $still(dt, w, d) { if (w.looked(this.p) || w.gentle) { this.state = 'still'; return; } if (d < this.gap + .6 || d > 16) return; this.state = 'creep'; if (!this.path?.length) this.path = w.nav.path(this.p, w.p)?.slice(0, 2); if (this.path?.length && dist(this.p, this.home) < (this.leash || 7)) this.walk(dt, this.speed); else { this.path = null; this.face(w.p); } this.face(w.p); this.pose = Math.floor(this.t * 1.3); }
}
// The avatar in the glass. `past` is where you have been: newest last, each { t, x, z, turn, speed }.
export const SELVES = ['true', 'late', 'shadow', 'tall', 'small', 'many', 'away', 'still', 'other', 'absent'];
export function self(mode, past, now, { axis = 'x', out = 0, from } = {}) {
  const you = past.at(-1), back = s => { let q = you; for (let i = past.length - 1; i >= 0; i--) { q = past[i]; if (now - q.t >= s) break; } return q; }, o = { x: you.x, z: you.z, turn: you.turn, speed: you.speed, wide: 1, tall: 1, dark: 0, seen: true };
  if (mode === 'late') Object.assign(o, back(.8)); if (mode === 'shadow') { Object.assign(o, back(.25)); o.dark = 1; } if (mode === 'tall') { o.tall = 1.62; o.wide = .7; } if (mode === 'small') { o.tall = o.wide = .5; } if (mode === 'many') o.crowd = true;
  if (mode === 'away') o.turn = out; // its back is to you, however you stand
  if (mode === 'still' && from) { o.x = from.x; o.z = from.z; o.turn = from.turn; o.speed = 0; } if (mode === 'other' && from) { const k = axis === 'x' ? 'z' : 'x'; o[k] = from[k] - (you[k] - from[k]); o.turn = axis === 'x' ? Math.PI - you.turn : -you.turn; } // it goes the other way along the glass
  if (mode === 'absent') o.seen = false; delete o.t; return o;
}
