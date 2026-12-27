// Zoya walks with you. She keeps to your side, follows your trail round corners, and stops when you stop.
import { slide, reach, turnTo } from './physics.js';

export class Companion {
  constructor(character, map) { this.body = character; this.map = map; this.p = character.group.position; this.turn = 0; this.speed = 0; this.spin = 0; this.trail = []; this.talking = false; this.loud = 0; this.side = 1; this.heading = 0; this.facing = null; } // facing: while you talk, the way she looks
  // Appear beside the player, wherever there is room.
  join(player) {
    this.heading = player.turn; this.trail = []; this.speed = 0;
    for (const [s, f] of [[1.15, .2], [-1.15, .2], [.9, -.8], [-.9, -.8], [0, -1.2]]) { const q = this.#beside(player, s, f), test = slide({ ...q }, 0, 0, .28, this.map.solids, player.p.y); if (Math.hypot(test.x - q.x, test.z - q.z) < .05 && this.#clear(player.p, q)) { this.p.set(q.x, player.p.y, q.z); this.turn = player.turn; if (s) this.side = Math.sign(s); return; } }
    this.p.set(player.p.x, player.p.y, player.p.z);
  }
  #beside(player, s, f) { const a = this.heading; return { x: player.p.x - Math.cos(a) * s + Math.sin(a) * f, z: player.p.z + Math.sin(a) * s + Math.cos(a) * f }; }
  #clear(a, b) { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); return l < .05 || reach({ x: a.x, y: a.y + .7, z: a.z }, { x: dx / l, y: 0, z: dz / l }, l, this.map.solids, .26) >= l - .01; }
  update(dt, t, player, camera) {
    if (this.seat) { const s = this.seat; this.p.x = s.x; this.p.z = s.z; this.turn = s.turn; this.speed = this.moved = 0; this.body.group.rotation.y = s.turn; this.body.group.visible = true; const at = turnTo(this.turn, Math.atan2(player.p.x - s.x, player.p.z - s.z)); this.body.update(dt, t, { talking: this.talking, loud: this.loud, pose: this.typing ? 'type' : 'sit', seat: s.y, lookAt: [this.typing && !this.talking && Math.sin(t * .23) < .85 ? 0 : at, -.05] }); return; }
    // Turning on the spot doesn't send her round to your other side.
    if (player.moved > .15) this.heading += turnTo(this.heading, player.turn) * (1 - Math.exp(-dt * 2.2)); const last = this.trail.at(-1); if (!last || Math.hypot(last.x - player.p.x, last.z - player.p.z) > .5) { this.trail.push({ x: player.p.x, z: player.p.z }); if (this.trail.length > 90) this.trail.shift(); }
    const gap = Math.hypot(player.p.x - this.p.x, player.p.z - this.p.z); if (gap > 16) this.join(player);
    // Choose the side with room, and change only when the current one is blocked.
    let goal = this.#beside(player, this.side * 1.15, .15); if (!this.#clear(player.p, goal)) { const other = this.#beside(player, -this.side * 1.15, .15); if (this.#clear(player.p, other)) { this.side *= -1; goal = other; } else goal = this.#beside(player, 0, -1.25); }
    if (this.#clear(this.p, goal)) this.trail.length = Math.min(this.trail.length, 1); else if (!this.#clear(this.p, player.p)) { let i = this.trail.length - 1; while (i > 0 && !this.#clear(this.p, this.trail[i])) i--; goal = this.trail[i] || goal; }
    const moving = player.moved > .15, dx = goal.x - this.p.x, dz = goal.z - this.p.z, d = Math.hypot(dx, dz), near = gap < 1.75 && gap > .75;
    this.go = moving ? d > .22 : this.go ? d > .3 && !(near && !moving && d < .8) : d > 1.5 || gap < .6;
    if (this.facing != null) this.go = false; const want = this.go ? Math.min(5.6, moving ? player.moved + (d - .3) * 1.5 : Math.min(2.1, .5 + d * 1.3)) : 0; this.speed += Math.max(-10 * dt, Math.min(7 * dt, Math.max(0, want) - this.speed)); if (!this.go && this.speed < .12) this.speed = 0;
    const face = this.speed > .1 && d > .05 ? Math.atan2(dx, dz) : this.facing != null ? this.facing - .22 : Math.atan2(player.p.x - this.p.x, player.p.z - this.p.z), turned = turnTo(this.turn, face) * (1 - Math.exp(-dt * (this.speed > .1 ? 9 : 4))); this.turn += turned; this.spin += (turned / Math.max(dt, .001) - this.spin) * Math.min(1, dt * 10);
    const x = this.p.x, z = this.p.z; slide(this.p, Math.sin(this.turn) * this.speed * dt, Math.cos(this.turn) * this.speed * dt, .28, this.map.solids, this.p.y);
    const ox = this.p.x - player.p.x, oz = this.p.z - player.p.z, o = Math.hypot(ox, oz); if (o < .55 && o > .001) slide(this.p, ox / o * (.55 - o) * Math.min(1, dt * 10), oz / o * (.55 - o) * Math.min(1, dt * 10), .28, this.map.solids, this.p.y);
    this.moved = Math.min(this.speed, Math.hypot(this.p.x - x, this.p.z - z) / Math.max(dt, .001)); if (this.moved < .02) this.moved = 0; this.p.y += (this.map.ground(this.p.x, this.p.z) - this.p.y) * Math.min(1, dt * 12);
    const g = this.body.group; g.rotation.y = this.turn; g.visible = !camera || Math.hypot(camera.x - this.p.x, camera.y - this.p.y - 1.35, camera.z - this.p.z) > .8;
    const at = turnTo(this.turn, this.facing ?? Math.atan2(player.p.x - this.p.x, player.p.z - this.p.z)); this.body.update(dt, t, { speed: this.moved, turning: this.spin, talking: this.talking, loud: this.loud, interact: null, pose: this.pose || null, lookAt: [moving && Math.sin(t * .4) < .4 && !this.talking ? 0 : at, -.06] });
  }
}
