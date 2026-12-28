// What can be seen from where you are. Walls on these floors go all the way up, so anything in a part of the floor no straight
// line reaches need not be drawn. This only ever skips drawing: everything out of sight goes on living its own life.
import * as THREE from 'three';
const RAYS = 720, EDGE = 1.6, box = new THREE.Box3(), one = new THREE.Box3(), M = new THREE.Matrix4(), ball = new THREE.Sphere(), view = new THREE.Frustum();

export class Sight {
  constructor(plan) { this.plan = plan; this.lit = new Uint8Array(plan.w * plan.d); this.still = []; this.at = { x: 1e9, z: 1e9 }; this.hidden = []; }
  // Things that never move: remembered with the patch of floor they stand over.
  add(root) {
    root.updateMatrixWorld(true); root.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry.attributes.position) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); box.makeEmpty();
      if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); box.union(one.copy(g.boundingBox).applyMatrix4(M)); } else box.copy(g.boundingBox); box.applyMatrix4(o.matrixWorld); if (box.isEmpty()) return;
      const f = [box.min.x - EDGE, box.min.z - EDGE, box.max.x + EDGE, box.max.z + EDGE]; if (this.#floor(f)) this.still.push({ o, f, seen: true });
    });
  }
  // Is any of it over a room at all? Views out of windows are not, and are always drawn.
  #floor([a, b, c, d]) { const P = this.plan; for (let z = Math.floor(b + EDGE); z <= d - EDGE; z++) for (let x = Math.floor(a + EDGE); x <= c - EDGE; x++) if (x < 0 || z < 0 || x >= P.w || z >= P.d) return false; return true; }
  // Marks every square a straight line reaches from here.
  look(x, z) {
    if (Math.hypot(x - this.at.x, z - this.at.z) < .12) return false; this.at.x = x; this.at.z = z; const P = this.plan, L = this.lit, far = P.w + P.d; L.fill(0);
    for (const [ox, oz] of [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]]) { const X = x + ox, Z = z + oz; if (!P.at(X, Z)) continue; for (let i = 0; i < RAYS / (ox || oz ? 2 : 1); i++) { const a = i * Math.PI * (ox || oz ? 4 : 2) / RAYS, dx = Math.sin(a) * .45, dz = Math.cos(a) * .45; let u = X, v = Z, pane = false; for (let l = 0; l < far; l += .45) { const r = P.at(u, v); if (r) { L[Math.floor(v) * P.w + Math.floor(u)] = 1; pane ||= r.wall === 'panes'; } else if (!pane) break; /* a house of glass: you see out of it, and into it */ u += dx; v += dz; } } }
    for (const s of this.still) s.seen = this.over(...s.f); return true;
  }
  over(x0, z0, x1, z1) { const P = this.plan, a = Math.max(0, Math.floor(x0)), b = Math.max(0, Math.floor(z0)), c = Math.min(P.w - 1, Math.floor(x1)), d = Math.min(P.d - 1, Math.floor(z1)); for (let z = b; z <= d; z++) for (let x = a; x <= c; x++) if (this.lit[z * P.w + x]) return true; return false; }
  // Puts away what cannot be seen; `movers` are { o, x, z, r }. Always followed by show().
  hide(movers = [], camera = null) { if (camera) view.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, M.copy(camera.matrixWorld).invert()), camera.coordinateSystem); const put = o => { if (o.visible) { o.visible = false; this.hidden.push(o); } }; if (!this.plan.at(this.at.x, this.at.z)) return; for (const s of this.still) if (!s.seen) put(s.o); for (const m of movers) { const far = Math.hypot(m.x - this.at.x, m.z - this.at.z); /* close by, one behind you may still throw its shadow into view */ if (!this.over(m.x - m.r, m.z - m.r, m.x + m.r, m.z + m.r) || camera && far > 7 + m.r && !view.intersectsSphere(ball.set(ball.center.set(m.x, m.y ?? 1.5, m.z), m.r + 2.5))) put(m.o); } }
  show() { for (const o of this.hidden) o.visible = true; this.hidden.length = 0; }
}
