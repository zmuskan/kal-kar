// The person you control: speeds up, slows down, turns and slides along walls.
import { slide, turnTo } from './physics.js';
export const WALK = 1.75, RUN = 4.9, RADIUS = .3;

export class Player {
  constructor(character, start, map) { this.body = character; this.map = map; this.p = character.group.position; this.p.set(start.x, map.ground(start.x, start.z), start.z); this.turn = character.group.rotation.y = start.turn; this.speed = 0; this.spin = 0; this.interact = 0; this.talking = 0; }
  // `ask` is where the player wants to go, in world space, with length 0 to 1.
  update(dt, t, ask, run) {
    const want = Math.hypot(ask.x, ask.z), goal = this.interact > 0 ? 0 : want < .05 ? 0 : run ? RUN : WALK * Math.max(.45, Math.min(1, want));
    const rate = goal > this.speed ? 7 : 11; this.speed += Math.max(-rate * dt, Math.min(rate * dt, goal - this.speed));
    let turned = 0;
    if (goal > 0) { const d = turnTo(this.turn, Math.atan2(ask.x, ask.z)), k = 1 - Math.exp(-dt * (this.speed > 3 ? 8 : 11)); turned = d * k; this.turn += turned; if (Math.abs(d) > 2) this.speed *= 1 - 4 * dt; }
    else if (this.face !== undefined) { turned = turnTo(this.turn, this.face) * (1 - Math.exp(-dt * 7)); this.turn += turned; if (Math.abs(turned) < .001) this.face = undefined; }
    this.spin += (turned / Math.max(dt, .001) - this.spin) * Math.min(1, dt * 10);
    const x = this.p.x, z = this.p.z; slide(this.p, Math.sin(this.turn) * this.speed * dt, Math.cos(this.turn) * this.speed * dt, RADIUS, this.map.solids, this.p.y);
    const real = Math.hypot(this.p.x - x, this.p.z - z) / Math.max(dt, .001); this.moved = Math.min(this.speed, real); if (real < this.speed * .35) this.speed = Math.max(real, this.speed - 14 * dt);
    this.p.y += (this.map.ground(this.p.x, this.p.z) - this.p.y) * Math.min(1, dt * 12); this.interact = Math.max(0, this.interact - dt);
    this.body.group.rotation.y = this.turn;
    this.body.update(dt, t, { speed: this.moved, turning: this.spin, interact: this.interact > 0 ? 1.1 - this.interact : null, talking: this.talking });
  }
}
