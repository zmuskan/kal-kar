// The person you control: speeds up, slows down, turns and slides along walls.
import { slide, turnTo, madeOf } from './physics.js';
import { carry } from './carry.js';
import { Perch, exitsOf } from './anchors.js';
export const WALK = 1.75, RUN = 4.9, RADIUS = .3;

export class Player {
  constructor(character, start, map) { this.body = character; this.map = map; this.p = character.group.position; this.p.set(start.x, map.ground(start.x, start.z), start.z); this.turn = character.group.rotation.y = start.turn; this.speed = 0; this.spin = 0; this.interact = 0; this.talking = 0; this.rest = 0; this.others = null; this.bumped = null; }
  // `held` keeps you in place until your hands are free again.
  // Sitting and lying are walked into: to the seat, round, and down. Changing what you do on the same seat does not start it again.
  sit(seat, pose = 'sit') { if (seat && ['sit', 'type', 'lie', 'use'].includes(pose)) { if (this.perch?.a !== seat || this.rising) this.perch = new Perch(seat, { x: this.p.x, z: this.p.z, turn: this.turn }); } else this.perch = null; this.rising = false; this.seat = seat; this.pose = pose; this.face = undefined; }
  // Straight to a place, on your feet, whatever you were doing.
  place(x, z, turn) { this.perch = this.seat = this.pose = null; this.rising = this.held = false; this.p.set(x, this.map.ground(x, z), z); this.turn = turn; this.speed = this.moved = this.interact = 0; this.face = undefined; }
  exit(s) { for (const q of exitsOf(s)) { const p = slide({ ...q }, 0, 0, RADIUS, this.map.solids, this.p.y); if (Math.hypot(p.x - q.x, p.z - q.z) < .12) return p; } return { x: s.x, z: s.z }; }
  // `now` skips the movement, for when the screen is dark or someone needs you on your feet at once.
  stand(now) {
    const s = this.seat; this.seat = this.pose = null; this.held = false; if (!s) return; const out = this.exit(s); if (this.perch && !now) { this.perch.leave(out); this.rising = true; return; } this.perch = null; this.p.x = out.x; this.p.z = out.z;
  }
  #perched(dt, t) {
    const q = this.perch.step(dt); this.p.x = q.at.x; this.p.z = q.at.z; this.turn = q.at.turn; this.speed = this.moved = 0; this.interact = Math.max(0, this.interact - dt); this.p.y += (this.map.ground(this.p.x, this.p.z) - this.p.y) * Math.min(1, dt * 12); if (q.phase === 'done') { this.perch = null; this.rising = false; }
    if (this.body.bones) carry(this.body, q.settled ? this.hold || null : null); this.body.group.rotation.y = this.turn; this.body.update(dt, t, { speed: q.speed, turning: 0, interact: this.interact > 0 ? 1.1 - this.interact : null, talking: this.talking, pose: q.down > 0 ? (this.pose === 'use' ? 'sit' : this.pose) || (q.flat > 0 ? 'lie' : 'sit') : null, chair: q.a, down: q.down, flat: q.flat, hold: q.settled ? this.hold || null : null, lookAt: this.lookAt });
  }
  // `ask` is where the player wants to go, in world space, with length 0 to 1.
  update(dt, t, ask, run) {
    if (this.perch) { if (Math.hypot(ask.x, ask.z) > .3 && !this.held && !this.rising && this.perch.settled) this.stand(); return this.#perched(dt, t); }
    if (this.seat || this.pose) { if (Math.hypot(ask.x, ask.z) > .3 && !this.held) this.stand(); else { this.speed = this.moved = 0; this.interact = Math.max(0, this.interact - dt); if (this.seat) { const k = 1 - Math.exp(-dt * 9), s = this.seat; this.p.x += (s.x - this.p.x) * k; this.p.z += (s.z - this.p.z) * k; this.turn += turnTo(this.turn, s.turn) * k; } this.body.group.rotation.y = this.turn; this.body.update(dt, t, { speed: this.pose === 'walk' ? 1.5 : 0, turning: 0, interact: this.interact > 0 ? 1.1 - this.interact : null, talking: this.talking, pose: this.pose === 'walk' ? null : this.pose, chair: this.seat, hold: this.hold || null }); return; } }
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
    if (this.body.bones) carry(this.body, this.hold || null); const real = Math.hypot(this.p.x - x, this.p.z - z) / Math.max(dt, .001); this.moved = Math.min(this.speed, real); if (real < this.speed * .35) this.speed = Math.max(real, this.speed - 14 * dt);
    this.p.y += (this.map.ground(this.p.x, this.p.z) - this.p.y) * Math.min(1, dt * 12); this.interact = Math.max(0, this.interact - dt);
    this.body.group.rotation.y = this.turn;
    this.body.update(dt, t, { speed: this.moved, turning: this.spin, interact: this.interact > 0 ? 1.1 - this.interact : null, talking: this.talking, hold: this.hold || null });
  }
}
