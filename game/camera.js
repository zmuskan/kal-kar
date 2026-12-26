// Third-person camera: follows over the shoulder, never goes through a wall.
import * as THREE from 'three';
import { reach, turnTo } from './physics.js';

export class ChaseCamera {
  constructor(camera, solids) { this.c = camera; this.solids = solids.filter(b => b.y1 - b.y0 > 2 && Math.max(b.x1 - b.x0, b.z1 - b.z0) > 1.8 || b.y0 > 1); // trees, lamps and benches never push the camera
    this.yaw = Math.PI; this.pitch = .16; this.dist = 3.9; this.now = 3.9; this.at = new THREE.Vector3(); this.idle = 9; this.shoulder = .42; this.first = true; }
  look(dx, dy) { this.yaw -= dx; this.pitch = Math.max(-.42, Math.min(1.05, this.pitch + dy)); this.idle = 0; }
  zoom(k) { this.dist = Math.max(1.7, Math.min(6.5, this.dist * k)); }
  // The way "forward" points on the ground.
  basis(out, x, y) { out.set(Math.sin(this.yaw) * y - Math.cos(this.yaw) * x, 0, Math.cos(this.yaw) * y + Math.sin(this.yaw) * x); return out; }
  update(dt, player, calm) {
    this.idle += dt; if (player.moved > .5 && this.idle > .5) { const d = turnTo(this.yaw, player.turn); if (Math.abs(d) < 1.8) this.yaw += d * Math.max(.2, Math.cos(d)) * (1 - Math.exp(-dt * 2)) * Math.min(1, (this.idle - .5) * 1.5); }
    const head = player.p, k = this.first ? 1 : 1 - Math.exp(-dt * 12), y = head.y + 1.42; this.at.x += (head.x - this.at.x) * (this.first ? 1 : 1 - Math.exp(-dt * 18)); this.at.z += (head.z - this.at.z) * (this.first ? 1 : 1 - Math.exp(-dt * 18)); this.at.y += (y - this.at.y) * k;
    const cp = Math.cos(this.pitch), back = new THREE.Vector3(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp), side = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw)), room = reach(this.at, side, this.shoulder, this.solids, .15), o = this.at.clone().addScaledVector(side, Math.max(0, room - .02));
    if (this.subject) { const o = this.subject.p, a = this.subjectYaw, d = innerWidth < 700 ? 2.1 : 1.75, x = -Math.sin(a) * d, z = -Math.cos(a) * d, r = reach({ x: o.x, y: o.y + 1.4, z: o.z }, { x: x / d, y: 0, z: z / d }, d, this.solids, .12), low = innerWidth < 700 ? .28 : .2; this.c.position.set(o.x + x * r / d, o.y + 1.44, o.z + z * r / d); this.c.lookAt(o.x, o.y + 1.42 - low, o.z); this.now = this.dist; this.at.set(player.p.x, player.p.y + 1.42, player.p.z); return; }
    if (this.portrait) { const d = this.portrait === 'side' ? 2.75 : 2.7, y = this.portrait === 'side' ? -.42 : -.95, f = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), p = new THREE.Vector3(player.p.x, player.p.y + 1.42 + y, player.p.z), s = this.portrait === 'side' ? .62 : 0; this.c.position.copy(p).addScaledVector(f, -Math.min(d, reach({ x: p.x, y: 1.2, z: p.z }, { x: -f.x, y: 0, z: -f.z }, d, this.solids, .1))).addScaledVector(side, s); this.c.lookAt(p.x + side.x * s, p.y, p.z + side.z * s); this.now = this.dist; return; }
    let far = reach(o, back, this.dist, this.solids); if (back.y < 0) far = Math.min(far, (o.y - .3) / -back.y); far = Math.max(.55, far);
    this.now = this.first || far < this.now ? far : this.now + (far - this.now) * (1 - Math.exp(-dt * 4)); this.first = false;
    this.c.position.copy(o).addScaledVector(back, this.now); this.c.lookAt(o.x - back.x * 4, o.y - back.y * 4, o.z - back.z * 4);
    const fov = (this.c.aspect < 1 ? 62 : 50) + (calm ? 0 : Math.max(0, player.moved - 2.2) * 1.7); if (Math.abs(fov - this.c.fov) > .02) { this.c.fov += (fov - this.c.fov) * (1 - Math.exp(-dt * 4)); this.c.updateProjectionMatrix(); }
    player.body.group.visible = this.now > .75;
  }
}
