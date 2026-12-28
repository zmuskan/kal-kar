// The Little Guide: one very small boy on every floor. He is always a little way ahead. He never explains, never touches you,
// never stands in your way, and is only ever gone when you could not have seen him go.
import * as THREE from 'three';
import { turnTo } from '../physics.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ease = t => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
// What he says. `any` is for every floor; the rest belongs to one.
export const LINES = {
  meet: ['You\u2019re late again.', 'I thought you\u2019d never come.', 'There you are.', 'You took the slow way.'],
  any: ['This way. Don\u2019t take that door.', 'You heard that too, didn\u2019t you?', 'They don\u2019t like being watched.', 'Don\u2019t look behind you yet.', 'We have been here before.', 'Mind the floor. It minds you.', 'Keep up. I\u2019m only small.', 'I counted your steps. You missed one.'],
  warn: ['Hush.', 'It\u2019s seen you.', 'Stand still. It only wants to look.', 'Oh. That one.', 'Don\u2019t scream. It copies.'], after: ['It does that.', 'All done. This way.', 'You kept your eyes open. Nobody does.', 'It liked you.'],
  0: ['The lift knows the way. I know a better one.'], 1: ['It\u2019s nearly time. It\u2019s always nearly time.', 'I was going to be ten.'], 2: ['That one isn\u2019t me.', 'I went in before you did. Look.'], 3: ['The queue doesn\u2019t move. I\u2019ve checked.', 'I saved you some. It was only a little.'], 4: ['They can\u2019t see me either.', 'Wave. Go on. See?'], 5: ['It was wider yesterday.', 'I still fit.'], 6: ['It\u2019s only wet if you go in.', 'They sing better underneath.'],
  7: ['This one is yours, I think.', 'I don\u2019t have one of these. Can I hold it?', 'It sticks because it likes you.'], 8: ['I don\u2019t think this floor wants us to leave.', 'Which one is me?', 'I used to have a favourite. It\u2019s behind you.'], 9: ['You can say no to a door. I never could.'],
};
// How he looks back, in turn. It starts out as good manners.
export const LOOKS = ['kind', 'blood', 'round', 'tilt', 'backwards', 'grin', 'wave', 'choke'];
// Where he likes to wait. Floor 3: by the queue and in rooms with nothing in them. Floor 4: in among people, none of whom notice.
// Floor 5: at the far end of a passage. Floor 6: on something dry with water round it. Everywhere else, wherever the way leads.
export function haunts(n, { plan, nav, water = null, queue = [], groups = [] }) {
  const out = [], put = (x, z, turn) => { if (nav.free(x, z) && !HOME.test(plan.at(x, z)?.id || '') && !out.some(q => dist(q, { x, z }) < 1.6)) out.push({ x, z, turn }); }, each = go => { for (let j = 0; j < plan.d; j++) for (let i = 0; i < plan.w; i++) if (nav.free(i + .5, j + .5)) go(i + .5, j + .5); };
  if (n === 3) for (const q of queue) for (const [a, b] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) { const s = nav.near(q.x + a, q.z + b, 1); if (s && dist(s, q) > .8) { put(s.x, s.z); break; } }
  if (n === 4) for (const g of groups) if (g.kind !== 'walk') for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + .4, r = (g.r || .55 + (g.n || 4) * .13) + 1, s = nav.near(g.x + Math.sin(a) * r, g.z + Math.cos(a) * r, 1); if (s) { put(s.x, s.z); break; } }
  if (n === 5) each((x, z) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (nav.free(x - a, z - b) || nav.free(x + 2 * b, z + 2 * a) && nav.free(x - 2 * b, z - 2 * a)) continue; let l = 0; while (l < 24 && nav.free(x + a * (l + 1), z + b * (l + 1))) l++; if (l >= 6) return put(x, z); } });
  if (n === 6 && water) each((x, z) => { if (water.depth({ x, z }) > .02) return; let wet = 0; for (let k = 0; k < 8; k++) { const q = { x: x + Math.sin(k * Math.PI / 4) * 1.5, z: z + Math.cos(k * Math.PI / 4) * 1.5 }; if (plan.at(q.x, q.z) && water.depth(q) > .06) wet++; } if (wet > 2) put(x, z); });
  return out;
}
const HOME = /^(lift|liftdoor|lobby|landing|stairway|up|down)$/;

export class Guide {
  // often: 'all', 'rare' or 'off'. gentle and blood say which of his looks he may use.
  constructor({ n = 1, often = 'all', gentle = false, blood = true, rnd = Math.random, places = [] } = {}) { Object.assign(this, { n, often, rnd, places, p: { x: 0, y: 0, z: 0 }, turn: 0, state: 'away', wait: often === 'rare' ? 25 : 2.5, t: 0, moved: 0, met: false, turns: 0, spoken: {}, been: [] }); this.looks = LOOKS.filter(k => (!gentle || ['kind', 'wave', 'tilt'].includes(k)) && (blood || !['blood', 'choke'].includes(k))); this.pose = { mood: [0, 0, 0], yaw: 0, nod: 0, tilt: 0 }; this.yaw = 0; }
  get here() { return this.state !== 'away'; }
  is(s) { this.state = s; this.t = 0; }
  line(k) { const l = LINES[k]; if (!l) return null; const i = (this.spoken[k] ?? Math.floor(this.rnd() * l.length)) % l.length; this.spoken[k] = i + 1; return l[i]; }
  // Somewhere on the way to something you have not looked at yet: far enough off, and not where you could watch him arrive.
  ahead(w, { from = 7, to = 17, shown = false } = {}) {
    const goals = this.places.filter(q => !q.done?.()).map(q => ({ q, path: w.nav.path(w.p, q) })).filter(g => g.path?.length); if (!goals.length) return null; const long = pts => { let l = 0, a = w.p; for (const b of pts) { l += dist(a, b); a = b; } return l; }; for (const g of goals) g.l = long(g.path); goals.sort((a, b) => a.l - b.l); const goal = goals.find(g => g.l > from && !this.been.includes(g.q)) || goals.find(g => g.l > from); if (!goal) return null;
    const spots = []; let a = { x: w.p.x, z: w.p.z }, l = 0; for (const b of goal.path) { const d = dist(a, b); for (let s = 0; s < d; s += 1) { const x = a.x + (b.x - a.x) * s / d, z = a.z + (b.z - a.z) * s / d; spots.push({ x, z, l: l + s }); } l += d; a = b; }
    const good = spots.filter(q => q.l >= from && q.l <= to && w.nav.free(q.x, q.z) && !HOME.test(w.room?.(q) || '') && !(w.wet?.(q) > .03) && dist(q, w.p) > 5 && (shown ? w.looked(q) : !w.looked(q))), at = good.at(-1) || null; if (at) this.goal = goal.q; return at;
  }
  // One of his own places, if there is one a sensible walk away and out of sight.
  haunt(w) {
    if (!w.haunts?.length || this.rnd() > .75) return null; const ok = w.haunts.filter(q => q !== this.last && dist(q, w.p) > 5 && dist(q, w.p) < 24 && w.nav.free(q.x, q.z) && !(w.wet?.(q) > .03) && !w.looked(q)).sort((a, b) => dist(a, w.p) - dist(b, w.p));
    for (const q of ok.slice(0, 6)) { const path = w.nav.path(w.p, q); if (!path?.length) continue; let l = 0, a = w.p; for (const b of path) { l += dist(a, b); a = b; } if (l < 30) return this.last = q; } return null;
  }
  put(q, w) { this.p.x = q.x; this.p.z = q.z; this.turn = Math.atan2(w.p.x - q.x, w.p.z - q.z); this.yaw = 0; this.path = null; this.seen = 0; this.look = null; }
  gone(seconds) { this.is('away'); this.moved = 0; this.wait = seconds * (this.often === 'rare' ? 4 : 1); this.near = false; }
  // Something is coming. He knows first. Returns true if he is where you can see him do it.
  warn(w) { if (!this.here || this.state === 'glass' || !w.sees(this.p) || dist(this.p, w.p) > 18) return false; this.is('warn'); this.path = null; this.away = this.turn + (this.rnd() > .5 ? 1.9 : -1.9); this.said = false; return true; }
  // It is over, and nobody was looking at the room: he can be anywhere sensible.
  after(w) { if (this.often === 'off') return false; if (this.here && this.state !== 'glass' && w.looked(this.p)) { this.path = null; this.is('beckon'); return true; } /* you can see him already */ const q = this.ahead(w, { from: 6, to: 16, shown: true }) || this.ahead(w, { from: 6, to: 16 }); if (!q) { this.gone(3); return false; } this.put(q, w); this.is('beckon'); return true; }
  // Returns what happened, as { say, sound, dim }. w: p, yaw, speed, nav, sees, looked, room(q), wet(q), glass (somewhere you could see him behind you), lift (he may stand in it).
  update(dt, w) {
    if (this.often === 'off') return null; this.t += dt; this.moved = 0; const d = dist(this.p, w.p), seen = this.here && w.looked(this.p), out = {}, to = Math.atan2(w.p.x - this.p.x, w.p.z - this.p.z), say = k => { const s = this.line(k); if (s) { out.say = s; out.sound = 'whisper'; } };
    if (this.state === 'away') {
      if ((this.steps = (this.steps ?? 5) - dt) < 0) { this.steps = 5 + this.rnd() * 9; if (this.rnd() > .4) { out.sound = 'patter'; out.from = this.goal && w.nav.path(w.p, this.goal)?.[0]; } } // heard, and not there
      if ((this.wait -= dt) > 0 || w.busy) return out.sound ? out : null; if (w.glass && !this.mirrored && (this.n === 2 || this.rnd() < .5)) { this.mirrored = true; this.is('glass'); return null; } if (w.lift && this.turns > 1 && this.rnd() < .3) { this.put(w.lift, w); this.is('lift'); return null; }
      const q = this.haunt(w) || this.ahead(w); if (!q) { this.wait = 2; return null; } this.put(q, w); this.is('stand'); return null;
    }
    if (this.state === 'glass') { this.p.x = w.p.x - Math.sin(w.face ?? w.yaw) * 1.1 + Math.cos(w.face ?? w.yaw) * .55; this.p.z = w.p.z - Math.cos(w.face ?? w.yaw) * 1.1 - Math.sin(w.face ?? w.yaw) * .55; this.turn = w.face ?? w.yaw; if (!w.glass && this.t > 1 || this.t > 9) this.gone(2); this.#hold(dt, 'kind', to); return null; }
    if (seen) this.seen += dt; this.hid = seen ? 0 : (this.hid || 0) + dt; this.lost = w.sees(this.p) ? 0 : (this.lost || 0) + dt; const deep = this.n === 8 ? 1 : 0;
    if (this.state === 'stand' || this.state === 'lift' || this.state === 'beckon') {
      this.turn += turnTo(this.turn, to) * (1 - Math.exp(-dt * 2)); if (this.state === 'beckon') { this.#hold(dt, this.t > .6 ? 'beckon' : 'kind', to); if (this.t > 1.2 && !this.told && seen) { this.told = true; say('after'); } } else this.#hold(dt, (this.n === 7 || this.n === 9) && this.turns % 2 ? 'copy' : this.n === 1 && this.t % 9 < 4 ? 'watch' : deep && this.t % 11 > 8 ? 'grin' : this.t % 13 > 10.5 ? 'beckon' : 'kind', to); if (this.n === 1 && Math.floor(this.t) !== Math.floor(this.t - dt) && d < 12) out.sound ||= 'watchtick';
      if (this.look === 'copy') { this.moved = w.speed || 0; this.pose.yaw = -turnTo(this.mark ??= w.yaw, w.yaw) * .6; if (Math.abs(this.pose.yaw) > .9) this.mark = w.yaw; } /* whatever you do, he does, the way a mirror would */ if (seen && this.seen > .7 && !this.near) { this.near = true; if (d < 14) say(!this.met ? 'meet' : this.rnd() < .6 ? this.n : 'any'); this.met = true; } if (d < 4.6 && w.sees(this.p) || seen && this.t > 14) { this.told = false; this.#leave(w); } else if (this.lost > .4 && this.t > 22 || this.hid > .4 && this.t > 30) this.gone(1.5); return out.say || out.sound ? out : null;
    }
    if (this.state === 'warn') { // he stops, looks at it, and is not there when the light comes back
      const u = this.t; this.yaw = ease(u / .9) * turnTo(this.turn, this.away); this.pose = { mood: [0, u > .9 ? 1 : 0, ease((u - .5) / .5)], yaw: this.yaw, nod: .06, tilt: 0 }; if (u > .75 && !this.said) { this.said = true; say('warn'); } if (u > 1.35) out.dim = ease((u - 1.35) / .25); if (u > 1.7) { out.sound = 'bell'; out.at = { ...this.p }; out.dim = 1; this.gone(1e9); } return out;
    }
    if (this.state === 'leave') {
      if (!this.path?.length) { this.#hold(dt, this.look2 || 'grin', to); const end = d < 1.6 ? 1 : 5; if (this.hid > .4) return this.#vanish(); if (this.t > end) { this.fade = (this.fade || 0) + dt; out.dim = ease(this.fade / .3); if (this.fade > .5) return { ...this.#vanish(), dim: 1 }; } else this.fade = 0; return out.dim ? out : null; }
      // Off he goes; every so often he turns round to see whether you are coming.
      const e = this.act; if (e) { e.t += dt; this.#show(e, dt, to); if (e.t > e.len) { this.act = null; this.next = 1.4 + this.rnd() * 1.5; } if (e.k !== 'backwards') return e.k === 'blood' && e.t > .5 && !e.spat ? (e.spat = true, { spit: 1, sound: 'spit' }) : e.k === 'choke' && e.t > .8 && !e.spat ? (e.spat = true, { spit: 2, sound: 'spit' }) : e.k === 'round' && !e.spat && e.t > .4 ? (e.spat = true, { sound: 'neck' }) : null; } else { this.pose = { mood: [deep, deep, 0], yaw: this.yaw *= Math.exp(-dt * 6), nod: 0, tilt: 0 }; if ((this.next = (this.next ?? .8) - dt) < 0 && d < 15 && w.sees(this.p)) { const k = this.looks[this.turns++ % this.looks.length]; this.act = { k, t: 0, len: { kind: 2, blood: 2.6, round: 2.8, tilt: 2.2, backwards: 2.6, grin: 2.4, wave: 2.2, choke: 3 }[k] }; } }
      const back = this.act?.k === 'backwards', q = this.path[0], l = dist(this.p, q), v = (back ? .75 : d < 3 ? 2.6 : 1.45) * dt, go = Math.atan2(q.x - this.p.x, q.z - this.p.z); this.turn += turnTo(this.turn, back ? go + Math.PI : go) * (1 - Math.exp(-dt * (back ? 5 : 8))); if (d < 1.4 && Math.hypot(this.p.x + (q.x - this.p.x) / (l || 1) * v - w.p.x, this.p.z + (q.z - this.p.z) / (l || 1) * v - w.p.z) < d) { this.path = null; this.t = 0; return null; } /* never through you */ if (l <= v) { this.p.x = q.x; this.p.z = q.z; this.path.shift(); } else { this.p.x += (q.x - this.p.x) / l * v; this.p.z += (q.z - this.p.z) / l * v; } this.moved = v / dt; if ((this.foot = (this.foot || 0) + v) > .34) { this.foot = 0; out.sound = 'patter1'; }
      if (this.t > 1.5 && this.lost > .35 || this.t > 4 && this.hid > .5 && d > 5) return this.#vanish(); return out.sound ? out : null;
    } return null;
  }
  #vanish() { const at = { ...this.p }; this.fade = 0; if (this.goal) this.been.push(this.goal); if (this.been.length > 5) this.been.shift(); this.gone(1.5 + this.rnd() * 5); return { sound: 'bell', at }; }
  // Onwards, along the way he was pointing out; if that is behind you, to anywhere further from you.
  #leave(w) { const ways = [this.goal, ...this.places].filter(Boolean).map(q => ({ q, path: w.nav.path(this.p, q) })).filter(g => g.path?.length && !g.path.slice(0, 4).some(q => dist(q, w.p) < 1.9) && dist(g.q, this.p) > 3), pick = ways[0]; this.path = pick?.path || null; if (pick) this.goal = pick.q; this.look2 = this.looks.includes('grin') && this.turns % 3 === 2 ? 'grin' : 'kind'; this.act = null; this.next = .9; this.fade = 0; this.is('leave'); }
  #hold(dt, k, to) { this.look = k; this.#show({ k, t: this.t, len: 99, hold: true }, dt, to); }
  // One look, at one moment.
  #show({ k, t, len, hold }, dt, to) {
    const back = turnTo(this.turn, to), at = hold ? 1 : ease(t / .55) * ease((len - t) / .4), P = { mood: [0, 0, 0], yaw: 0, nod: 0, tilt: 0 }; let want = back * at; const max = k === 'round' ? 9 : 2.9; want = Math.max(-max, Math.min(max, want)); if (k === 'round') want = back * ease(t / .4) + (back >= 0 ? 1 : -1) * 6.28319 * ease((t - .5) / 1.7) * (t < len ? 1 : 0); this.yaw = k === 'round' ? want : this.yaw + (want - this.yaw) * (1 - Math.exp(-dt * 7)); P.yaw = this.yaw; if (k === 'round' && t > len - .05) this.yaw = 0;
    if (k === 'copy') P.mood = [0, 0, 0]; if (k === 'kind') P.tilt = .1 * at; if (k === 'wave' || k === 'beckon') { P.tilt = .16; const w = Math.sin(t * (k === 'wave' ? 7 : 4.4)); P.right = k === 'wave' ? [-.22 + .05 * w, 1.02, .1] : [-.12, .82 + .05 * w, .27 - .05 * w]; } if (k === 'watch') { P.yaw = 0; P.nod = .5; P.right = [-.02, .63, .2]; this.yaw = 0; } if (k === 'tilt') { P.tilt = 1.35 * at; P.mood = [0, 1, at]; } if (k === 'grin') { P.mood = [1, 3, at]; P.nod = -.12 * at; P.tilt = .3 * at; } if (k === 'round') { P.mood = [0, 1, ease(t)]; } if (k === 'backwards') { P.mood = [0, 1, .5 + .5 * Math.sin(t * 2)]; P.tilt = .2; }
    if (k === 'blood') { P.mood = [0, 2, ease((t - .3) / .25)]; P.nod = .22 * ease((t - .3) / .2); } if (k === 'choke') { P.mood = [2, 3, ease((t - 1.4) / .4)]; P.nod = -.55 * ease(t / .6) + .8 * ease((t - .75) / .15); P.left = [.04, .8, .12]; P.right = [-.04, .8, .12]; } this.pose = P;
  }
}
// What comes out of his mouth: thick drops that fall, and stay on the floor for a while.
export class Spit {
  constructor(n = 60) { this.list = Array.from({ length: n }, () => ({ t: 99, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 1, down: false })); this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#3a0605', roughness: .1 }), n); this.mesh.frustumCulled = false; this.mesh.userData.own = true; this.i = 0; this.live = false; }
  from(at, turn, much = 1) { for (let k = 0; k < 26 * much; k++) { const q = this.list[this.i = (this.i + 1) % this.list.length], a = turn + (Math.random() - .5) * .7, v = .5 + Math.random() * 1.3; q.t = -Math.random() * .5 * much; q.p.copy(at); q.v.set(Math.sin(a) * v, .5 + Math.random() * .7, Math.cos(a) * v); q.s = .005 + Math.random() * .011; q.down = false; } this.live = true; }
  update(dt, ground = 0) { if (!this.live) return; const M = new THREE.Matrix4(); let any = false; this.list.forEach((q, i) => { q.t += dt; if (q.t < 0 || q.t > 14) { this.mesh.setMatrixAt(i, M.makeScale(0, 0, 0)); any ||= q.t < 0; return; } any = true; if (!q.down) { q.v.y -= 9 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < ground + .01) { q.p.y = ground + .008; q.down = true; } } const k = q.down ? Math.min(1, (14 - q.t) / 3) : 1; this.mesh.setMatrixAt(i, M.makeScale(q.s * (q.down ? 3.4 : 1) * k, q.s * (q.down ? .3 : 1.9) * k, q.s * (q.down ? 3 : 1) * k).setPosition(q.p)); }); this.mesh.instanceMatrix.needsUpdate = true; this.live = any; }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); this.mesh.removeFromParent(); }
}
