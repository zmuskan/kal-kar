// Always knowing where you are: a small map that turns with you, and marks on the ground to follow.
import * as THREE from 'three';
import { long, side } from './ways.js';
import { groundAt } from './city.js';
const PX = 3, HALF = 104, SPAN = 46; // pixels a metre on the painted map; metres across the small one

function paint(solids, marks) {
  const c = document.createElement('canvas'); c.width = c.height = HALF * 2 * PX; const g = c.getContext('2d'), rect = (x0, z0, x1, z1, colour) => { g.fillStyle = colour; g.fillRect((x0 + HALF) * PX, (z0 + HALF) * PX, (x1 - x0) * PX, (z1 - z0) * PX); };
  rect(-HALF, -HALF, HALF, HALF, '#4b4a47'); for (const [x0, z0, x1, z1] of [[-8, -98, 8, 98], [-88, -8, 45, 8], [-28, -28, 28, 28], [-86, -20, -72, 20]]) rect(x0, z0, x1, z1, '#8d867a'); rect(45, -30, 98, 30, '#5f6b49'); for (const [x0, z0, x1, z1] of [[-3.6, -92, 3.6, 92], [-92, -3.6, 45, 3.6], [-24, -24, 24, 24]]) rect(x0, z0, x1, z1, '#5b5c5e'); rect(-17, -17, 17, 17, '#a1998b'); g.strokeStyle = '#a3906f'; g.lineWidth = 7; g.beginPath(); g.arc((72 + HALF) * PX, HALF * PX, 28, 0, 7); g.stroke(); g.fillStyle = '#7f9296'; g.beginPath(); g.arc((72 + HALF) * PX, HALF * PX, 20, 0, 7); g.fill();
  for (const b of solids) if (b.y1 > 3.4 && b.y0 < 1 && b.x0 < 150 && (b.x1 - b.x0) * (b.z1 - b.z0) > 5) rect(b.x0, b.z0, b.x1, b.z1, '#33353a'); return c;
}
export class Compass {
  constructor(root, scene, ways, solids) {
    this.ways = ways; this.root = root; this.c = root.querySelector('canvas'); this.text = root.querySelector('p'); this.map = paint(solids); this.to = null; this.path = null; this.wait = 0;
    const s = new THREE.Shape([[-.3, -.2], [0, .06], [.3, -.2], [.3, .02], [0, .3], [-.3, .02]].map(p => new THREE.Vector2(...p))), geo = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(Math.PI);
    this.marks = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#f3dfae', transparent: true, opacity: .92, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), 26); this.marks.count = 0; this.marks.frustumCulled = false; this.marks.renderOrder = 3; scene.add(this.marks); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion();
  }
  go(to) { this.to = to; this.path = null; this.wait = 0; this.text.textContent = ''; if (!to) this.marks.count = 0; }
  // `others` are people to show: { x, z, colour }.
  update(dt, t, p, yaw, places, others, indoors) {
    this.root.hidden = indoors; this.marks.visible = !indoors; if (indoors) return;
    if (this.to && Math.hypot(this.to.x - p.x, this.to.z - p.z) < (this.to.r || 2.2)) { const at = this.to; this.go(null); this.arrived?.(at); }
    if (this.to && (this.wait -= dt) <= 0) { this.wait = .6; this.path = this.ways.find(p, this.to); if (this.path) this.path.push({ x: this.to.x, z: this.to.z }); this.#lay(p); if (this.path) { let next = this.path[1]; for (let i = 1; i < this.path.length && Math.hypot(next.x - p.x, next.z - p.z) < 3; i++) next = this.path[i]; this.text.textContent = `${this.to.name}: ${Math.round(long(this.path))} m. ${side(yaw, p, next)}`; } }
    this.#draw(p, yaw, places, others);
  }
  #lay(p) { // one mark every metre and a half, for the next stretch of the walk
    let n = 0, left = 1.6, a = this.path?.[0]; if (this.path) for (let i = 1; i < this.path.length && n < 26; i++) { const b = this.path[i], d = Math.hypot(b.x - a.x, b.z - a.z), turn = Math.atan2(b.x - a.x, b.z - a.z); this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn); while (left < d && n < 26) { const x = a.x + (b.x - a.x) * left / d, z = a.z + (b.z - a.z) * left / d, k = 1 - n / 40; this.m.compose(new THREE.Vector3(x, groundAt(x, z) + .035, z), this.q, new THREE.Vector3(k, 1, k)); this.marks.setMatrixAt(n++, this.m); left += 1.5; } left -= d; a = b; }
    this.marks.count = n; this.marks.instanceMatrix.needsUpdate = true;
  }
  #draw(p, yaw, places, others) {
    const c = this.c, d = Math.min(2, devicePixelRatio || 1), S = c.clientWidth || 168; if (c.width !== S * d) c.width = c.height = S * d; const g = c.getContext('2d'), k = S / SPAN; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, 7); g.clip(); g.fillStyle = '#3a3a39'; g.fillRect(0, 0, S, S);
    g.translate(S / 2, S * .58); g.rotate(yaw + Math.PI); g.scale(k, k); g.translate(-p.x, -p.z); g.drawImage(this.map, -HALF, -HALF, HALF * 2, HALF * 2);
    if (this.path) { g.strokeStyle = '#f3dfae'; g.lineWidth = 1.3; g.lineJoin = g.lineCap = 'round'; g.beginPath(); this.path.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q.x, q.z)); g.stroke(); } g.restore();
    // Dots stay on the edge when the place is further away, so you always know the direction.
    const put = (x, z, r, fill, edge, label) => { const dx = x - p.x, dz = z - p.z, a = yaw + Math.PI; let u = (dx * Math.cos(a) - dz * Math.sin(a)) * k, v = (dx * Math.sin(a) + dz * Math.cos(a)) * k + S * .08; const l = Math.hypot(u, v), R = S / 2 - r - 3; if (l > R) { if (!edge) return; u *= R / l; v *= R / l; } g.beginPath(); g.arc(S / 2 + u, S / 2 + v, r, 0, 7); g.fillStyle = fill; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#1d1f21'; g.stroke(); if (label) { g.fillStyle = '#1d1f21'; g.font = `700 ${r * 1.5}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, S / 2 + u, S / 2 + v + .5); } };
    for (const q of places) put(q.x, q.z, 3.4, '#ece5d8', false); for (const q of others) put(q.x, q.z, 4.5, q.colour, true); if (this.to) put(this.to.x, this.to.z, 6, '#d9794f', true); put(p.x, p.z - 1e4, 7.5, '#ece5d8', true, 'N');
    g.save(); g.translate(S / 2, S * .58); g.fillStyle = '#ece5d8'; g.strokeStyle = '#1d1f21'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.4); g.lineTo(-6.5, 7); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
}
