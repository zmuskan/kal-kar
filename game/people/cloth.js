// Fits a piece to a body and joins up the parts of a person: positions, normals and the bones that carry them.
import * as THREE from 'three';

export function fit(part, extras, P, P0) {
  const out = new Float32Array(part.count * 3), { ref, share, off } = part, k = extras.fit.scale.map(([a, b], i) => Math.abs(P[a * 3 + i] - P[b * 3 + i]) / Math.abs(P0[a * 3 + i] - P0[b * 3 + i]));
  for (let i = 0; i < out.length; i += 3) for (let c = 0; c < 3; c++) out[i + c] = P[ref[i] * 3 + c] * share[i] + P[ref[i + 1] * 3 + c] * share[i + 1] + P[ref[i + 2] * 3 + c] * share[i + 2] + off[i + c] * k[c]; return out;
}
export function follow(part, shape, N) { const d = new Float32Array(N * 3), { ref, share } = part, out = new Float32Array(part.count * 3); for (let q = 0; q < shape.at.length; q++) d.set(shape.v.subarray(q * 3, q * 3 + 3), shape.at[q] * 3); for (let i = 0; i < out.length; i += 3) for (let c = 0; c < 3; c++) out[i + c] = d[ref[i] * 3 + c] * share[i] + d[ref[i + 1] * 3 + c] * share[i + 1] + d[ref[i + 2] * 3 + c] * share[i + 2]; return out; }

export function normals(pos, faces, ids) { // `ids` says which points share a normal
  const n = new Float32Array((ids ? Math.max(pos.length / 3, ids.length) : pos.length / 3) * 3), sum = new Float32Array(n.length);
  for (let q = 0; q < faces.length; q += 3) { const a = faces[q] * 3, b = faces[q + 1] * 3, c = faces[q + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const v of [faces[q], faces[q + 1], faces[q + 2]]) { const i = (ids ? ids[v] : v) * 3; sum[i] += x; sum[i + 1] += y; sum[i + 2] += z; } }
  for (let v = 0; v < n.length / 3; v++) { const i = (ids ? ids[v] ?? v : v) * 3, l = Math.hypot(sum[i], sum[i + 1], sum[i + 2]) || 1; n[v * 3] = sum[i] / l; n[v * 3 + 1] = sum[i + 1] / l; n[v * 3 + 2] = sum[i + 2] / l; } return n;
}

// Parts are collected as plain arrays, then joined into one geometry with only the points that are used.
export function join(parts, morphs = 0) {
  let count = 0, faces = 0; for (const p of parts) { const map = p.map = new Int32Array(p.pos.length / 3).fill(-1); let n = 0; for (const i of p.index) if (map[i] < 0) map[i] = n++; p.n = n; p.at = count; count += n; faces += p.index.length; }
  const g = new THREE.BufferGeometry(), pos = new Float32Array(count * 3), nor = new Int8Array(count * 4), uv = new Float32Array(count * 2), sk = new Uint8Array(count * 4), sw = new Uint8Array(count * 4), col = parts.some(p => p.colour) ? new Uint8Array(count * 4).fill(255) : null, idx = count < 65536 ? new Uint16Array(faces) : new Uint32Array(faces), M = Array.from({ length: morphs }, () => new Float32Array(count * 3)); let f = 0;
  for (const p of parts) {
    const { map, at } = p; for (let i = 0; i < map.length; i++) { if (map[i] < 0) continue; const o = at + map[i]; for (let k = 0; k < 3; k++) { pos[o * 3 + k] = p.pos[i * 3 + k]; nor[o * 4 + k] = p.normal[i * 3 + k] * 127; } uv[o * 2] = p.uv[i * 2]; uv[o * 2 + 1] = p.uv[i * 2 + 1]; for (let k = 0; k < 4; k++) { sk[o * 4 + k] = p.bones ? p.bones[p.joints[i * 4 + k]] : p.joints[i * 4 + k]; sw[o * 4 + k] = p.weights[i * 4 + k]; if (col && p.colour) col[o * 4 + k] = p.colour[i * 4 + k]; } for (let q = 0; q < morphs; q++) if (p.morphs) for (let k = 0; k < 3; k++) M[q][o * 3 + k] = p.morphs[q][i * 3 + k]; }
    for (const i of p.index) idx[f++] = at + map[i];
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(sk, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  if (morphs) { g.morphAttributes.position = M.map(m => new THREE.BufferAttribute(m, 3)); g.morphTargetsRelative = true; } g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.3); return g;
}
