// Third-person camera: follows over the shoulder, never goes through a wall.
import * as THREE from 'three';
import { reach, turnTo } from './physics.js';

export class ChaseCamera {
  constructor(camera, solids) { this.c = camera; this.solids = solids; this.yaw = Math.PI; this.pitch = .16; this.dist = 3.9; this.now = 3.9; this.at = new THREE.Vector3(); this.idle = 9; this.shoulder = .42; this.first = true; }
  look(dx, dy) { this.yaw -= dx; this.pitch = Math.max(-.42, Math.min(1.05, this.pitch + dy)); this.idle = 0; }
  zoom(k) { this.dist = Math.max(1.7, Math.min(6.5, this.dist * k)); }
  // The way "forward" points on the ground.
  basis(out, x, y) { out.set(Math.sin(this.yaw) * y - Math.cos(this.yaw) * x, 0, Math.cos(this.yaw) * y + Math.sin(this.yaw) * x); return out; }
  update(dt, player, calm) {
    this.idle += dt; if (player.moved > .5 && this.idle > 1.6) { const d = turnTo(this.yaw, player.turn); if (Math.abs(d) < 2.4) this.yaw += d * (1 - Math.exp(-dt * .9)) * Math.min(1, this.idle - 1.6); }
    const head = player.p, k = this.first ? 1 : 1 - Math.exp(-dt * 12), y = head.y + 1.42; this.at.x += (head.x - this.at.x) * (this.first ? 1 : 1 - Math.exp(-dt * 18)); this.at.z += (head.z - this.at.z) * (this.first ? 1 : 1 - Math.exp(-dt * 18)); this.at.y += (y - this.at.y) * k;
    const cp = Math.cos(this.pitch), back = new THREE.Vector3(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp), side = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw)), room = reach(this.at, side, this.shoulder, this.solids, .15), o = this.at.clone().addScaledVector(side, Math.max(0, room - .02));
    let far = reach(o, back, this.dist, this.solids); if (back.y < 0) far = Math.min(far, (o.y - .3) / -back.y); far = Math.max(.55, far);
    this.now = this.first || far < this.now ? far : this.now + (far - this.now) * (1 - Math.exp(-dt * 4)); this.first = false;
    this.c.position.copy(o).addScaledVector(back, this.now); this.c.lookAt(o.x - back.x * 4, o.y - back.y * 4, o.z - back.z * 4);
    const fov = (this.c.aspect < 1 ? 62 : 50) + (calm ? 0 : Math.max(0, player.moved - 2.2) * 1.7); if (Math.abs(fov - this.c.fov) > .02) { this.c.fov += (fov - this.c.fov) * (1 - Math.exp(-dt * 4)); this.c.updateProjectionMatrix(); }
    player.body.group.visible = this.now > .75;
  }
}
