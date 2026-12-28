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
  weaver: { brain: 'skitter', speed: 2.1, gap: 0, sound: 'scuff', every: [3, 7], caption: 'something light and quick, overhead', tags: ['spiders'] },
  colossus: { brain: 'fold', speed: 0, gap: 0, sound: 'groan', every: [16, 34], caption: 'something enormous, breathing out', tags: ['giants'] },
  // Floor 7
  witness: { brain: 'observe', speed: 1.35, gap: 4.4, sound: 'wetstep', every: [4, 9], caption: 'something tall, stepping when you step' },
  wanting: { brain: 'pace', speed: .32, gap: 2.2, sound: 'grasp', every: [4, 8], caption: 'many hands, closing on nothing' },
  guest: { brain: 'elsewhere', speed: 0, gap: 4.2, sound: 'hush', every: [14, 26], caption: 'cloth, settling' },
  passenger: { brain: 'pace', speed: .85, gap: 2.4, sound: 'step', every: [1.1, 1.1], caption: 'slow footsteps, and a suitcase' },
  furnace: { brain: 'pace', speed: .6, gap: 3.4, sound: 'iron', every: [2.1, 2.1], caption: 'iron feet' },
  almost: { brain: 'replay', speed: 1.4, gap: 1.6, sound: 'step', every: [.7, 1.3], caption: 'your own footsteps, a little late', tags: ['selves'] },
  // Floor 8
  collector: { brain: 'pace', speed: .38, gap: 3.2, sound: 'tock', every: [1, 1], caption: 'hundreds of clocks, walking' },
  mother: { brain: 'nearer', speed: 0, gap: 6, sound: 'hum', every: [12, 24], caption: 'somebody humming, with no mouth' },
  bent: { brain: 'nearer', speed: 0, gap: 4.6, sound: 'gasp', every: [9, 18], caption: 'a breath through a lot of hair', tags: ['selves'] },
  twin: { brain: 'observe', speed: 1.5, gap: 5, sound: 'laugh', every: [14, 28], caption: 'a laugh with your timing', tags: ['selves'] },
  choir: { brain: 'rise', speed: 0, gap: 3.4, sound: 'choir', every: [7, 15], caption: 'singing, under the water', tags: ['water'] },
  wallarm: { brain: 'fixed', speed: 0, gap: 0, sound: 'scrape', every: [6, 12], caption: 'fingers on plaster' },
  unfinished: { brain: 'fixed', speed: 0, gap: 0, sound: 'splinter', every: [7, 14], caption: 'wood, bending' },
  steps: { brain: 'fixed', speed: 0, gap: 0, sound: 'creak', every: [5, 12], caption: 'stairs, with nobody on them' },
  door: { brain: 'fixed', speed: 0, gap: 0, sound: 'chew', every: [6, 13], caption: 'a door frame, being eaten' },
  above: { brain: 'fixed', speed: 0, gap: 0, sound: 'groan', every: [12, 24], caption: 'something enormous, looking down' },
  endless: { brain: 'elsewhere', speed: 0, gap: 5, sound: 'hush', every: [16, 30], caption: 'the room you left goes quiet' },
  clockless: { brain: 'jerk', speed: 1.5, gap: 2.6, sound: 'joints', every: [2.4, 5], caption: 'joints, out of time', tags: ['dolls'] },
  forgotten: { brain: 'pace', speed: .7, gap: 1.8, sound: 'sigh', every: [8, 18], caption: 'several people, breathing out' },
  dummy: { brain: 'still', speed: 1.5, gap: 1.7, sound: 'wood', every: [2, 5], caption: 'wood knocking on tile', tags: ['dolls'], sneaks: true },
};

export class Creature {
  constructor(kind, at, { rnd = Math.random, stops = [], ...o } = {}) { Object.assign(this, { kind, ...KINDS[kind], rnd, stops, home: { ...at }, p: { x: at.x, y: at.y || o.y || 0, z: at.z }, turn: at.turn || 0, goal: at.turn || 0, state: 'idle', shown: 1, moved: 0, path: null, wait: rand(rnd, 1, 5), t: 0, look: 0, due: rand(rnd, 1, 6), ...o }); }
  is(state, wait) { if (state) this.state = state; if (wait !== undefined) this.wait = wait; this.t = 0; }
  // w: { p, speed, noise, yaw, sees(p), looked(p), nav, gentle }. Returns the name of a sound when it makes one.
  update(dt, w) {
    this.t += dt; this.moved = 0; const d = dist(this.p, w.p); this.far = d;
    if (this.state === 'gone') { this.shown = Math.max(0, this.shown - dt * 1.6); if ((this.wait -= dt) <= 0 && this.back) { const h = this.back(w); if (h) { Object.assign(this.p, h); this.turn = this.goal = h.turn ?? this.turn; this.is('idle', rand(this.rnd, 2, 5)); this.path = null; } } return null; }
    this.shown = Math.min(1, this.shown + dt * .8); if (this.stares) this.#gaze(dt, w, d); if (!(this.held > 0 && ['pace', 'jerk', 'wander'].includes(this.brain))) this[`$${this.brain}`](dt, w, d); this.turn += turnTo(this.turn, this.goal) * (1 - Math.exp(-dt * 3));
    if (d < this.gap * .55 && this.brain !== 'listen' && this.brain !== 'ceiling' && this.brain !== 'fixed') this.vanish(18);
    if ((this.due -= dt) <= 0) { this.due = rand(this.rnd, ...this.every); if (this.shown > .5 && !(this.held > 0) && this.loud(w)) return this.sound; } return null;
  }
  loud() { return this.brain === 'pace' && this.speed > .5 || this.brain === 'wander' || this.brain === 'still' || this.brain === 'inwall' || this.brain === 'glide' ? this.moved > 0 : this.brain === 'listen' ? this.state !== 'hush' : this.brain === 'follow' ? this.state === 'walk' || this.state === 'extra' : true; }
  vanish(seconds) { this.is('gone', seconds); this.path = null; }
  face(p) { this.goal = Math.atan2(p.x - this.p.x, p.z - this.p.z); }
  // Along a path, one corner at a time.
  walk(dt, speed) { const q = this.path?.[0]; if (!q) { this.path = null; return true; } const d = dist(this.p, q), s = speed * dt; this.face(q); if (d <= s) { this.p.x = q.x; this.p.z = q.z; this.path.shift(); } else { this.p.x += (q.x - this.p.x) / d * s; this.p.z += (q.z - this.p.z) / d * s; } this.moved = speed; return !this.path.length; }

  // It has seen you. Everything stops, one after another, and every head comes round: further than a head should. Then it goes back to what it was doing, and keeps glancing.
  #gaze(dt, w, d) { const sees = d < 23 && w.sees(this.p); if (sees && !this.known) { this.known = true; this.late = this.lag ?? rand(this.rnd, .1, 1.2); this.held = rand(this.rnd, 4, 7); this.woke = true; } if (!sees && d > 26) this.known = false; if (this.known && this.late > 0) this.late -= dt; else if (this.held > 0) this.held -= dt; else this.peek = (this.peek ?? 4) - dt; if (this.peek < -2.2) this.peek = rand(this.rnd, 3, 9); const want = sees && !(this.late > 0) && (this.held > 0 || d < 7 || this.peek < 0) ? 1 : 0; this.fix = (this.fix || 0) + (want - (this.fix || 0)) * (1 - Math.exp(-dt * 3.2)); const to = Math.max(-2.7, Math.min(2.7, turnTo(this.turn, Math.atan2(w.p.x - this.p.x, w.p.z - this.p.z)))); this.look += ((this.fix > .08 ? to : 0) - this.look) * (1 - Math.exp(-dt * 5)); this.eye = { y: Math.atan2((this.tall || 2.6) - 1.5, Math.max(1.2, d)) }; }
  // Slowly from place to place. It waits if you are in the way.
  $pace(dt, w, d) { if (d < this.gap && w.sees(this.p)) { this.state = 'notice'; return; } if (this.state === 'walk' || this.state === 'notice' && this.path?.length) { this.state = 'walk'; if (this.walk(dt, this.speed)) { this.is('idle', rand(this.rnd, 1.5, 5)); this.legs = (this.legs || 0) + 1; } return; } if ((this.wait -= dt) <= 0) { const far = this.stops.filter(q => dist(q, this.p) > 1.5), to = far[Math.floor(this.rnd() * far.length)]; this.path = to && w.nav.path(this.p, to); this.is(this.path?.length ? 'walk' : 'idle', 3); } }
  // On its way somewhere you have not been yet. It would like to get there first.
  $ahead(dt, w, d) { for (const q of this.stops) if (dist(q, w.p) < 5) q.been = true; const all = this.stops, left = all.filter(q => !q.been); if (!left.length) return this.vanish(1e9); this.stops = left; this.$pace(dt, w, d); this.stops = all; }
  // Along a passage, into a room, and gone. After a while it goes by again.
  $file(dt, w, d) { const n = this.legs || 0; this.$pace(dt, w, d); if ((this.legs || 0) > n) this.vanish(rand(this.rnd, 7, 15)); }
  // The same, but in fits: a burst, then a stop in the middle of a step.
  $jerk(dt, w, d) { if (w.noise * 12 > d) this.heard = 2.4; if ((this.heard = (this.heard || 0) - dt) > 0) { this.state = 'hush'; this.face(w.p); return; } /* it heard you run */ this.tic = (this.tic ?? .5) - dt; if (this.tic < -rand(this.rnd, .3, .5)) this.tic = rand(this.rnd, .4, 1.6); if (this.tic > 0) return; this.$pace(dt, w, d); }
  // Keeps you in sight and its distance: it comes when you go, and backs off when you come.
  $observe(dt, w, d) { this.face(w.p); if (d < this.gap) { const a = Math.atan2(this.p.x - w.p.x, this.p.z - w.p.z), x = this.p.x + Math.sin(a) * .5, z = this.p.z + Math.cos(a) * .5; if (w.nav.free(x, z)) { this.p.x += Math.sin(a) * dt * 1.6; this.p.z += Math.cos(a) * dt * 1.6; this.moved = 1.2; } this.state = 'back'; return; } if (d > this.gap + 3 && d < 24 && w.speed > .3 && (!this.room || this.room(w.p))) { if (!this.path?.length || this.t > (this.again || 0)) { this.path = w.nav.path(this.p, w.p)?.slice(0, 5); this.again = this.t + 1.3; } if (this.path?.length) { this.walk(dt, this.speed); this.face(w.p); this.state = 'walk'; return; } } this.state = 'stand'; }
  // There, until you go to it. Then it is at the far end, as if it always had been.
  $elsewhere(dt, w, d) { this.face(w.p); if (d < this.gap && w.sees(this.p)) this.vanish(rand(this.rnd, .8, 2)); }
  // Never seen to move. Each time you look away it is standing somewhere nearer.
  $nearer(dt, w, d) { if (w.looked(this.p)) { this.seen = true; this.state = 'still'; return; } this.face(w.p); if (!this.seen || (this.off = (this.off || 0) + dt) < 1.6) return; this.off = 0; this.seen = false; const best = this.stops.filter(q => !w.looked(q) && dist(q, w.p) > this.gap && dist(q, w.p) < dist(this.p, w.p)).sort((a, b) => dist(b, w.p) - dist(a, w.p))[0]; if (best && !w.gentle) { this.p.x = best.x; this.p.z = best.z; this.state = 'came'; } else if (d < this.gap) { Object.assign(this.p, { x: this.home.x, z: this.home.z }); } }
  // Does what you did, where you did it, two seconds ago. Turn round and you will see how you walk.
  $replay(dt, w, d) { const l = this.trail ??= []; if (!this.room || this.room(w.p)) l.push({ t: this.t, x: w.p.x, z: w.p.z }); else { l.length = 0; if (this.state !== 'wait') { this.state = 'wait'; this.shown = 0; } return; } const late = this.late2 ?? 2.6; while (l.length > 2 && l[1].t < this.t - late) l.shift(); const q = l[0]; if (this.t - q.t < late * .9) { this.shown = 0; return; } const e = dist(q, this.p); if (e > 3) { this.p.x = q.x; this.p.z = q.z; } if (dist(q, w.p) < this.gap && e < 3) { this.face(w.p); this.state = 'stand'; return; } if (e > .01 && e <= 3) { this.goal = Math.atan2(q.x - this.p.x, q.z - this.p.z); this.moved = Math.min(4, e / dt); this.p.x = q.x; this.p.z = q.z; this.state = 'walk'; } else this.state = 'stand'; }
  // Up out of the water, a long look, and down again.
  $rise(dt, w, d) { const want = d < this.gap ? 0 : this.fix > .3 || Math.sin(this.t * .23 + this.home.x) > -.2 ? 1 : 0; this.up = (this.up || 0) + (want - (this.up || 0)) * (1 - Math.exp(-dt * .9)); this.lift = -1.5 + 1.25 * this.up; this.face(w.p); }
  $fixed() { this.state = 'fixed'; }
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
  $fold(dt, w, d) { const near = d < (this.kind === 'colossus' ? 13 : 7) && w.sees(this.p); this.state = near ? 'notice' : 'idle'; const to = near ? Math.max(-.9, Math.min(.9, turnTo(this.turn, Math.atan2(w.p.x - this.p.x, w.p.z - this.p.z)))) : 0; this.look += (to - this.look) * (1 - Math.exp(-dt * .9)); }
  // Behind the plaster. It slides along its stretch of wall to stay level with you, and flattens out when you come close.
  $inwall(dt, w, d) { const k = this.along || 'z', at = this.home[k], [a, b] = this.line || [at - 4, at + 4], to = Math.max(a, Math.min(b, w.p[k])), gap = to - this.p[k]; this.press = Math.max(0, Math.min(1, (this.press || 0) + dt * (d < 6.5 && d > 1.5 ? .5 : -1.4))); if (d < 9 && Math.abs(gap) > .5) { const s = Math.min(Math.abs(gap) - .4, this.speed * dt) * Math.sign(gap); this.p[k] += s; this.moved = Math.abs(s) / dt; this.state = 'walk'; } else this.state = 'idle'; }
  // A shape under the surface, going round and round. It dives long before you reach it, and there is nothing to dive into.
  $glide(dt, w, d) { if (this.hidden?.()) return this.vanish(20); if (d < this.gap * .7) return this.vanish(rand(this.rnd, 8, 16)); if (this.state === 'walk') { if (this.walk(dt, this.speed)) this.is('idle', rand(this.rnd, 0, 2)); return; } if ((this.wait -= dt) <= 0) { const to = this.stops[Math.floor(this.rnd() * this.stops.length)]; this.path = to && w.nav.path(this.p, to); this.is(this.path?.length && this.path.length < 14 ? 'walk' : 'idle', 2); } }
  // A dash across the ceiling, then nothing for so long that you start to doubt it. It never stops over you.
  $skitter(dt, w, d) { if (this.state === 'walk') { if ((this.wait -= dt) <= 0 || this.walk(dt, this.speed) || dist(this.p, w.p) < 2.6 && dist(this.p, w.p) < d) { this.path = null; this.is('idle', rand(this.rnd, 1.5, 6)); } return; } if ((this.wait -= dt * (d < 3 ? 3 : 1)) > 0) return; const far = this.stops.filter(q => dist(q, w.p) > 3.4), to = far[Math.floor(this.rnd() * far.length)]; this.path = to && w.nav.path(this.p, to); this.is(this.path?.length ? 'walk' : 'idle', rand(this.rnd, .6, 1.6)); }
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
