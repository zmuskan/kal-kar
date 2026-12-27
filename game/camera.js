// Third-person camera: follows over the shoulder, never goes through a wall.
import * as THREE from 'three';
import { reach, turnTo } from './physics.js';

export class ChaseCamera {
  constructor(camera, solids) { this.c = camera; this.solids = solids.filter(b => b.y1 - b.y0 > 2 && Math.max(b.x1 - b.x0, b.z1 - b.z0) > 1.8 || b.y1 > 1.2 && Math.max(b.x1 - b.x0, b.z1 - b.z0) > 1 || b.y0 > 1); // trees, lamps and benches never push the camera; parked cars and stalls do
    this.low = solids.filter(b => b.y1 - b.y0 > .7 && Math.max(b.x1 - b.x0, b.z1 - b.z0) > 1.2); // but a parked car should not fill a conversation
    this.yaw = Math.PI; this.pitch = .16; this.dist = 3.9; this.now = 3.9; this.at = new THREE.Vector3(); this.idle = 9; this.shoulder = .42; this.first = true; }
  look(dx, dy) { this.yaw -= dx; this.pitch = Math.max(-.42, Math.min(1.05, this.pitch + dy)); this.idle = 0; }
  zoom(k) { this.dist = Math.max(1.7, Math.min(6.5, this.dist * k)); }
  // The way "forward" points on the ground.
  basis(out, x, y) { out.set(Math.sin(this.yaw) * y - Math.cos(this.yaw) * x, 0, Math.cos(this.yaw) * y + Math.sin(this.yaw) * x); return out; }
  update(dt, player, calm) {
    this.idle += dt; if (player.moved > .5 && this.idle > .5) { const d = turnTo(this.yaw, player.turn); if (Math.abs(d) < 1.8) this.yaw += d * Math.max(.2, Math.cos(d)) * (1 - Math.exp(-dt * 2)) * Math.min(1, (this.idle - .5) * 1.5); }
    const head = player.p, k = this.first ? 1 : 1 - Math.exp(-dt * 12), y = head.y + 1.42; this.at.x += (head.x - this.at.x) * (this.first ? 1 : 1 - Math.exp(-dt * 18)); this.at.z += (head.z - this.at.z) * (this.first ? 1 : 1 - Math.exp(-dt * 18)); this.at.y += (y - this.at.y) * k;
    const cp = Math.cos(this.pitch), back = new THREE.Vector3(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp), side = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw)), room = reach(this.at, side, this.shoulder, this.solids, .15), o = this.at.clone().addScaledVector(side, Math.max(0, room - .02));
    if (this.view) { const v = this.view, s = Math.sin(v.turn), c = Math.cos(v.turn), d = v.go ?? 0; this.c.position.set(v.x + s * d, v.h ?? 2.3, v.z + c * d); this.c.lookAt(v.x + s * (d + 14), v.h ? v.h - .4 : 3.1, v.z + c * (d + 14)); return; }
    if (this.subject) { // both of you, from the side with more room, with the city behind
      const a = player.p, b = this.subject.p, l = Math.max(.6, Math.hypot(b.x - a.x, b.z - a.z)), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, tall = this.c.aspect < 1, M = { x: (a.x + b.x) / 2, y: a.y + 1.35, z: (a.z + b.z) / 2 }, wide = Math.tan(this.c.fov * Math.PI / 360) * this.c.aspect, d = tall ? Math.max(3.3, Math.min(5.6, (l + .9) / 2 / wide)) : 2.75 + Math.max(0, l - 1.3) * .5;
      const way = s => { const x = -dz * s * .86 - dx * .5, z = dx * s * .86 - dz * .5; return { x, z, r: reach(M, { x, y: 0, z }, d, this.solids, .15) }; }; if (!this.side) { const room = s => { const w = way(s); return Math.min(w.r, reach({ ...M, y: a.y + .6 }, { x: w.x, y: 0, z: w.z }, d + .6, this.low, .15)); }; this.side = room(-1) > room(1) + .2 ? -1 : 1; } const w = way(this.side), low = tall ? .19 * w.r : .34; this.c.position.set(M.x + w.x * w.r, M.y + .16, M.z + w.z * w.r); const on = tall ? .7 : 0; /* a narrow screen favours whoever you are talking to */ this.c.lookAt(M.x + (b.x - M.x) * on, M.y - low, M.z + (b.z - M.z) * on); this.now = this.dist; this.at.set(a.x, a.y + 1.42, a.z); return;
    }
    this.side = 0;
    if (this.portrait) { const d = this.portrait === 'side' ? 2.75 : 2.7, y = this.portrait === 'side' ? -.42 : -.95, f = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), p = new THREE.Vector3(player.p.x, player.p.y + 1.42 + y, player.p.z), s = this.portrait === 'side' ? .62 : 0; this.c.position.copy(p).addScaledVector(f, -Math.min(d, reach({ x: p.x, y: 1.2, z: p.z }, { x: -f.x, y: 0, z: -f.z }, d, this.solids, .1))).addScaledVector(side, s); this.c.lookAt(p.x + side.x * s, p.y, p.z + side.z * s); this.now = this.dist; return; }
    let far = reach(o, back, this.dist, this.solids); if (back.y < 0) far = Math.min(far, (o.y - .3) / -back.y); far = Math.max(.55, far);
    this.now = this.first || far < this.now ? far : this.now + (far - this.now) * (1 - Math.exp(-dt * 4)); this.first = false;
    this.c.position.copy(o).addScaledVector(back, this.now); this.c.lookAt(o.x - back.x * 4, o.y - back.y * 4, o.z - back.z * 4);
    const fov = (this.c.aspect < 1 ? 62 : 50) + (calm ? 0 : Math.max(0, player.moved - 2.2) * 1.7); if (Math.abs(fov - this.c.fov) > .02) { this.c.fov += (fov - this.c.fov) * (1 - Math.exp(-dt * 4)); this.c.updateProjectionMatrix(); }
    player.body.group.visible = this.now > .75;
  }
}
