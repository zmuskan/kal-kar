// The shape of the skull and jaw, measured from the chin up, in metres.
import * as THREE from 'three';
import { ringAt, ringPoint } from './skin.js';

export const HEAD = new THREE.Matrix4(); // where the chin sits in the body; set by the character before it adds a head
const S = [
  { y: 0, z: .056, rx: .008, rf: .016, rb: .016 }, { y: .006, z: .05, rx: .021, rf: .028, rb: .028, n: 2.1 }, { y: .02, z: .036, rx: .038, rf: .045, rb: .046, n: 2.2 },
  { y: .042, z: .02, rx: .0535, rf: .0635, rb: .07, n: 2.25 }, { y: .068, z: .008, rx: .064, rf: .0755, rb: .084, n: 2.3 }, { y: .098, z: 0, rx: .0705, rf: .0805, rb: .096, n: 2.3 },
  { y: .13, z: -.003, rx: .0745, rf: .085, rb: .1, n: 2.25 }, { y: .162, z: -.005, rx: .0745, rf: .083, rb: .101, n: 2.15 }, { y: .192, z: -.007, rx: .0665, rf: .073, rb: .09, n: 2.05 },
  { y: .215, z: -.01, rx: .051, rf: .055, rb: .068, n: 2 }, { y: .23, z: -.012, rx: .03, rf: .032, rb: .038, n: 2 }, { y: .2365, z: -.012, rx: .003, rf: .003, rb: .003, n: 2 },
];
// Rings are not evenly spaced, so find the right one for a height first.
export function headRing(y) { let i = 0; while (i < S.length - 2 && S[i + 1].y < y) i++; return ringAt(S, (i + Math.min(1, Math.max(0, (y - S[i].y) / (S[i + 1].y - S[i].y)))) / (S.length - 1)); }
export function onHead(a, y, off, out = new THREE.Vector3()) {
  const r = headRing(Math.min(.2364, y)); ringPoint(r, a, out);
  const up = Math.max(0, (y - .16) / .08), l = Math.hypot(out.x, out.z + .01) || 1; // push outwards along the skull, more upwards near the crown
  out.x += out.x / l * off; out.z += (out.z + .01) / l * off; out.y = y + off * up * up * .9; return out;
}
const bell = (x, w) => Math.exp(-(x * x) / (w * w));
// What the face sliders do to the skull. Hair, ears, hats and glasses go through the same function, so they always fit.
export const skull = (F = {}) => { const w = (F.width || 0) * .06, jaw = (F.jaw || 0) * .11, bone = (F.cheekbones || 0) * .055, brow = (F.forehead || 0) * .06, full = (F.cheeks || 0) * .06, chin = (F.chin || 0) * .1; return v => { const on = Math.min(1, Math.max(0, (v.y + .06) / .06)); v.x *= 1 + w + on * (jaw * bell(v.y - .03, .032) + bone * bell(v.y - .088, .022) + full * bell(v.y - .058, .026) + brow * bell(v.y - .165, .045) + chin * bell(v.y, .02)); }; };
export function headMesh(broad, F = {}) {
  const nose = .0145 * (1 + .22 * (F.noseTip || 0)), wide = .0085 * (1 + .42 * (F.noseWidth || 0)), low = .063 - .005 * (F.noseLength || 0), bridge = .0075 * (1 + .75 * (F.noseBridge || 0)), lips = .0022 * (1 + .9 * (F.lipFull || 0)), eyes = .0052 * (1 - .25 * (F.cheeks || 0)), gap = .034 + (F.eyeGap || 0) * .0022, lift = (F.eyeHeight || 0) * .004;
  const pos = [], uv = [], idx = [], rows = 46, seg = 56, p = new THREE.Vector3(), jaw = broad ? 1.09 : 1;
  for (let j = 0; j <= rows; j++) for (let i = 0; i < seg; i++) {
    const y = .2365 * (j / rows), a = i / seg * Math.PI * 2; ringPoint(headRing(y), a, p);
    p.x *= 1 + (jaw - 1) * Math.max(0, 1 - y / .1); if (broad && y < .03) p.x *= 1.12;
    if (p.z > .02) {
      const e = Math.abs(p.x) - gap;
      p.z += nose * bell(p.x, wide) * bell(y - low, .0095) + bridge * bell(p.x, .008) * Math.max(0, Math.min(1, (y - .06) / .01)) * bell(y - .066, .032); // nose, then bridge
      p.z -= eyes * bell(e, .021) * bell(y - .101 - lift, .015);                                                 // eye sockets
      p.z += .0045 * (F.chin || 0) * bell(p.x, .02) * bell(y - .008, .014); p.z += lips * bell(p.x, .017) * bell(y - .035, .007) - .003 * bell(p.x, .02) * bell(y - .0225, .005); // lips and the dip under them
      p.z += (.0022 + .0026 * (F.cheekbones || 0)) * bell(e + .004, .02) * bell(y - .073, .013);                                           // cheeks
    }
    pos.push(p.x, p.y, p.z); uv.push(p.x, p.y);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const k = (i + 1) % seg, a = j * seg + i, d = j * seg + k; idx.push(a, d + seg, d, a, a + seg, d + seg); }
  return { pos, uv, idx };
}
