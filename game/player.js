// The person you control: speeds up, slows down, turns and slides along walls.
import { slide, turnTo, madeOf } from './physics.js';
export const WALK = 1.75, RUN = 4.9, RADIUS = .3;

export class Player {
  constructor(character, start, map) { this.body = character; this.map = map; this.p = character.group.position; this.p.set(start.x, map.ground(start.x, start.z), start.z); this.turn = character.group.rotation.y = start.turn; this.speed = 0; this.spin = 0; this.interact = 0; this.talking = 0; this.rest = 0; this.others = null; this.bumped = null; }
  // `held` keeps you in place until your hands are free again.
  sit(seat, pose = 'sit') { this.seat = seat; this.pose = pose; this.face = undefined; }
  stand() { const s = this.seat; this.seat = this.pose = null; this.held = false; if (!s) return; for (const [f, r] of [[.0, .62], [0, -.62], [.62, 0], [-.62, 0], [0, .95], [0, -.95]]) { const x = s.x + Math.sin(s.turn) * f + Math.cos(s.turn) * r, z = s.z + Math.cos(s.turn) * f - Math.sin(s.turn) * r, q = slide({ x, z }, 0, 0, RADIUS, this.map.solids, this.p.y); if (Math.hypot(q.x - x, q.z - z) < .12) { this.p.x = q.x; this.p.z = q.z; return; } } }
  // `ask` is where the player wants to go, in world space, with length 0 to 1.
  update(dt, t, ask, run) {
    if (this.seat || this.pose) { if (Math.hypot(ask.x, ask.z) > .3 && !this.held) this.stand(); else { this.speed = this.moved = 0; this.interact = Math.max(0, this.interact - dt); if (this.seat) { const k = 1 - Math.exp(-dt * 9), s = this.seat; this.p.x += (s.x - this.p.x) * k; this.p.z += (s.z - this.p.z) * k; this.turn += turnTo(this.turn, s.turn) * k; } this.body.group.rotation.y = this.turn; this.body.update(dt, t, { speed: this.pose === 'walk' ? 1.5 : 0, turning: 0, interact: this.interact > 0 ? 1.1 - this.interact : null, talking: this.talking, pose: this.pose === 'walk' ? null : this.pose, seat: this.seat?.y }); return; } }
    const want = Math.hypot(ask.x, ask.z), goal = this.interact > 0 ? 0 : want < .05 ? 0 : run ? RUN : WALK * Math.max(.45, Math.min(1, want));
    const rate = goal > this.speed ? 7 : 11; this.speed += Math.max(-rate * dt, Math.min(rate * dt, goal - this.speed));
    let turned = 0;
    if (goal > 0) { const d = turnTo(this.turn, Math.atan2(ask.x, ask.z)), k = 1 - Math.exp(-dt * (this.speed > 3 ? 8 : 11)); turned = d * k; this.turn += turned; if (Math.abs(d) > 2) this.speed *= 1 - 4 * dt; }
    else if (this.face !== undefined) { turned = turnTo(this.turn, this.face) * (1 - Math.exp(-dt * 7)); this.turn += turned; if (Math.abs(turned) < .001) this.face = undefined; }
    this.spin += (turned / Math.max(dt, .001) - this.spin) * Math.min(1, dt * 10);
    const x = this.p.x, z = this.p.z, vx = Math.sin(this.turn) * this.speed, vz = Math.cos(this.turn) * this.speed; let into = 0, what = null; const touched = (nx, nz, b) => { const v = -(vx * nx + vz * nz); if (v > into) { into = v; what = b; } };
    // People give way a little: you go round them, never through them. Then everything that does not move has the last word.
    const near = this.others?.(); slide(this.p, vx * dt, vz * dt, RADIUS, this.map.solids, this.p.y, touched); if (near?.length) { slide(this.p, 0, 0, RADIUS, near, this.p.y, touched); slide(this.p, 0, 0, RADIUS, this.map.solids, this.p.y); }
    // One bump when you walk into something, and silence for as long as you keep leaning on it.
    this.rest = Math.max(0, this.rest - dt); if (what && into > .35) { if (!this.rest && into > 1) this.bumped?.(madeOf(what), into); this.rest = .45; }
    const real = Math.hypot(this.p.x - x, this.p.z - z) / Math.max(dt, .001); this.moved = Math.min(this.speed, real); if (real < this.speed * .35) this.speed = Math.max(real, this.speed - 14 * dt);
    this.p.y += (this.map.ground(this.p.x, this.p.z) - this.p.y) * Math.min(1, dt * 12); this.interact = Math.max(0, this.interact - dt);
    this.body.group.rotation.y = this.turn;
    this.body.update(dt, t, { speed: this.moved, turning: this.spin, interact: this.interact > 0 ? 1.1 - this.interact : null, talking: this.talking });
  }
}
