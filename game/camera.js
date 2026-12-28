// Third-person camera: follows over the shoulder, never goes through a wall.
import * as THREE from 'three';
import { reach, turnTo } from './physics.js';

// On a phone the player stays in the picture. When a wall leaves too little room behind them, the camera goes up, or round, to the
// nearest place that has room, and comes back when there is. [how far round, how far up]
const CLOSE = 1.55, INDOORS = 2.7, ASIDE = []; for (const y of [0, .5, -.5, 1, -1, 1.5, -1.5, 2.2, -2.2, 2.7, -2.7, 3.14]) for (const p of [.14, .45, .75, 1.05, 1.25]) ASIDE.push([y, p]); ASIDE.sort((a, b) => Math.abs(a[0]) * 1.4 + a[1] - Math.abs(b[0]) * 1.4 - b[1]);

const EYES = 1.59; // how high an ordinary person's eyes are; the camera looks higher or lower for someone taller or shorter
export class ChaseCamera {
  constructor(camera, solids) { this.c = camera; this.solids = solids.filter(b => b.y1 - b.y0 > 2 && Math.max(b.x1 - b.x0, b.z1 - b.z0) > 1.8 || b.y1 > 1.2 && Math.max(b.x1 - b.x0, b.z1 - b.z0) > 1 || b.y0 > 1); // trees, lamps and benches never push the camera; parked cars and stalls do
    this.low = solids.filter(b => b.y1 - b.y0 > .7 && Math.max(b.x1 - b.x0, b.z1 - b.z0) > 1.2); // but a parked car should not fill a conversation
    this.yaw = Math.PI; this.pitch = .16; this.dist = 3.9; this.now = 3.9; this.at = new THREE.Vector3(); this.idle = 9; this.shoulder = .42; this.first = true; this.keep = false; this.bend = [0, 0]; this.want = null; this.roof = false; }
  // On a narrow screen a full step to the side would cut you off at the edge.
  #side() { return this.keep ? .28 : this.shoulder; }
  // How far back the camera could be, that far round and up.
  #room(bend, solids) { const yaw = this.yaw + bend[0], pitch = Math.min(1.35, this.pitch + bend[1]), cp = Math.cos(pitch), side = { x: -Math.cos(yaw), y: 0, z: Math.sin(yaw) }, s = Math.max(0, reach(this.at, side, this.#side(), solids, .24) - .02); return reach({ x: this.at.x + side.x * s, y: this.at.y, z: this.at.z + side.z * s }, { x: -Math.sin(yaw) * cp, y: Math.sin(pitch), z: -Math.cos(yaw) * cp }, this.#far(), solids); }
  // Under a roof the camera stays nearer, so it has less far to move when a wall comes up behind you.
  #far() { return this.keep && this.roof ? Math.min(INDOORS, this.dist) : this.dist; }
  #aside(dt) {
    const a = this.at, near = this.solids.filter(b => b.x0 < a.x + 5 && b.x1 > a.x - 5 && b.z0 < a.z + 5 && b.z1 > a.z - 5), least = Math.min(CLOSE, this.dist); this.roof = near.some(b => b.y0 > 2 && b.x0 < a.x && b.x1 > a.x && b.z0 < a.z && b.z1 > a.z);
    if (this.#room([0, 0], near) >= least + (this.want ? .2 : 0)) this.want = null; else if (!this.want || this.#room(this.want, near) < least) { let best = null, spare = null, most = -1; for (const [y, up] of ASIDE) { const q = [y, Math.max(0, up - this.pitch)], r = this.#room(q, near); if (r > most) { most = r; best = q; } if (r < least + .15) continue; if (this.first || this.#room([(q[0] + this.bend[0]) / 2, (q[1] + this.bend[1]) / 2], near) >= 1.2) { spare = q; break; } spare ||= q; } best = spare || best; this.want = best; }
    for (const i of [0, 1]) { const d = (this.want?.[i] || 0) - this.bend[i], most = dt * 4; this.bend[i] += this.first ? d : Math.max(-most, Math.min(most, d * (1 - Math.exp(-dt * 7)))); }
  }
  look(dx, dy) { this.yaw -= dx; this.pitch = Math.max(-.42, Math.min(1.05, this.pitch + dy)); this.idle = 0; }
  zoom(k) { this.dist = Math.max(1.7, Math.min(6.5, this.dist * k)); }
  // The way "forward" points on the ground.
  basis(out, x, y) { const a = this.yaw + this.bend[0]; out.set(Math.sin(a) * y - Math.cos(a) * x, 0, Math.cos(a) * y + Math.sin(a) * x); return out; }
  update(dt, player, calm) {
    this.idle += dt; if (player.moved > .5 && this.idle > .5) { const d = turnTo(this.yaw, player.turn); if (Math.abs(d) < 1.8) this.yaw += d * Math.max(.2, Math.cos(d)) * (1 - Math.exp(-dt * 2)) * Math.min(1, (this.idle - .5) * 1.5); }
    const head = player.p, k = this.first ? 1 : 1 - Math.exp(-dt * 12), y = head.y + 1.42 + ((player.body?.eyes || EYES) - EYES) * .85; this.at.x += (head.x - this.at.x) * (this.first ? 1 : 1 - Math.exp(-dt * 18)); this.at.z += (head.z - this.at.z) * (this.first ? 1 : 1 - Math.exp(-dt * 18)); this.at.y += (y - this.at.y) * k;
    if (this.keep && !this.view && !this.subject && !this.portrait) this.#aside(dt); else this.bend[0] = this.bend[1] = 0;
    const yaw = this.yaw + this.bend[0], pitch = Math.min(1.35, this.pitch + this.bend[1]), cp = Math.cos(pitch), back = new THREE.Vector3(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp), side = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)), room = reach(this.at, side, this.#side(), this.solids, this.keep ? .24 : .15), o = this.at.clone().addScaledVector(side, Math.max(0, room - .02));
    if (this.view) { const v = this.view, s = Math.sin(v.turn), c = Math.cos(v.turn), d = v.go ?? 0; this.c.position.set(v.x + s * d, v.h ?? 2.3, v.z + c * d); this.c.lookAt(v.x + s * (d + 14), v.h ? v.h - .4 : 3.1, v.z + c * (d + 14)); return; }
    if (this.subject) { // both of you, from the side with more room, with the city behind
      const a = player.p, b = this.subject.p, l = Math.max(.6, Math.hypot(b.x - a.x, b.z - a.z)), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, tall = this.c.aspect < 1, M = { x: (a.x + b.x) / 2, y: a.y + 1.35, z: (a.z + b.z) / 2 }, wide = Math.tan(this.c.fov * Math.PI / 360) * this.c.aspect, d = tall ? Math.max(3.3, Math.min(5.6, (l + .9) / 2 / wide)) : 2.75 + Math.max(0, l - 1.3) * .5;
      const way = s => { const x = -dz * s * .86 - dx * .5, z = dx * s * .86 - dz * .5; return { x, z, r: reach(M, { x, y: 0, z }, d, this.solids, .15) }; }; if (!this.side) { const room = s => { const w = way(s); return Math.min(w.r, reach({ ...M, y: a.y + .6 }, { x: w.x, y: 0, z: w.z }, d + .6, this.low, .15)); }; this.side = room(-1) > room(1) + .2 ? -1 : 1; } const w = way(this.side), low = tall ? .19 * w.r : .34; this.c.position.set(M.x + w.x * w.r, M.y + .16, M.z + w.z * w.r); const on = tall ? .7 : 0; /* a narrow screen favours whoever you are talking to */ this.c.lookAt(M.x + (b.x - M.x) * on, M.y - low, M.z + (b.z - M.z) * on); this.now = this.dist; this.at.set(a.x, a.y + 1.42, a.z); return;
    }
    this.side = 0;
    if (this.portrait) { const d = this.portrait === 'side' ? 2.75 : 2.7, y = this.portrait === 'side' ? -.42 : -.95, f = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), p = new THREE.Vector3(player.p.x, player.p.y + 1.42 + y, player.p.z), s = this.portrait === 'side' ? .62 : 0; this.c.position.copy(p).addScaledVector(f, -Math.min(d, reach({ x: p.x, y: 1.2, z: p.z }, { x: -f.x, y: 0, z: -f.z }, d, this.solids, .1))).addScaledVector(side, s); this.c.lookAt(p.x + side.x * s, p.y, p.z + side.z * s); this.now = this.dist; return; }
    let far = reach(o, back, this.#far(), this.solids); if (back.y < 0) far = Math.min(far, (o.y - .3) / -back.y); far = Math.max(this.keep && this.roof ? 1.25 : .55, far);
    if (this.keep && this.roof && !this.first && far < this.now) this.now += (far - this.now) * (1 - Math.exp(-dt * 14)); else this.now = this.first || far < this.now ? far : this.now + (far - this.now) * (1 - Math.exp(-dt * 4)); this.first = false;
    this.c.position.copy(o).addScaledVector(back, this.now); this.c.lookAt(o.x - back.x * 4, o.y - back.y * 4, o.z - back.z * 4);
    const fov = (this.c.aspect < 1 ? 62 : 50) + (calm ? 0 : Math.max(0, player.moved - 2.2) * 1.7); if (Math.abs(fov - this.c.fov) > .02) { this.c.fov += (fov - this.c.fov) * (1 - Math.exp(-dt * 4)); this.c.updateProjectionMatrix(); }
    player.body.group.visible = this.keep || this.now > .75;
  }
}
