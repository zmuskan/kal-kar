// The skeleton of one person, made to measure. The bones have the names and the axes the movement code already uses: every bone hangs
// along its own -y, a knee and an elbow bend about x, and an arm at rest beside the body has no rotation at all.
import * as THREE from 'three';
import { middle } from './shape.js';
const V = a => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'little'];
const between = (a, b) => Q().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());

export function rigFor(m, P) {
  const J = {}, info = m.extras.joints; for (const n of m.joints) J[n] = V(middle(P, info[n])); J.eyeL = V(middle(P, info.eyeL)); J.eyeR = V(middle(P, info.eyeR)); const ends = Object.fromEntries(Object.entries(info.ends).map(([n, ids]) => [n, V(middle(P, ids))]));
  const B = {}, bind = {}, world = {}, make = (name, parent, at, turn) => {
    const b = new THREE.Bone(); b.name = name; world[name] = { at, turn }; const p = parent && world[parent]; if (p) { const back = p.turn.clone().invert(); b.position.copy(at).sub(p.at).applyQuaternion(back); b.quaternion.copy(back).multiply(turn); B[parent].add(b); } else b.position.copy(at);
    bind[name] = new THREE.Matrix4().compose(at, turn, new THREE.Vector3(1, 1, 1)).invert(); b.userData.rest = b.quaternion.clone(); B[name] = b; return b;
  }, flat = Q();
  make('hips', null, J.hips, flat); make('spine', 'hips', J.spine, flat); make('chest', 'spine', J.chest, flat); make('neck', 'chest', J.neck, flat); make('head', 'neck', J.head, flat);
  const nape = V([0, J.head.y + .01, J.head.z - .07]); make('hair', 'head', nape, flat); make('tips', 'hair', nape.clone().add(V([0, -.14, -.02])), flat); make('eyeL', 'head', J.eyeL, flat); make('eyeR', 'head', J.eyeR, flat);
  for (const s of ['L', 'R']) {
    const a = J[`arm${s}`], e = J[`fore${s}`], h = J[`hand${s}`], knuckle = J[`middle1${s}`]; make(`clav${s}`, 'chest', J[`clav${s}`], flat);
    const ra = between(DOWN, e.clone().sub(a)), rf = between(e.clone().sub(a), h.clone().sub(e)).multiply(ra); make(`arm${s}`, 'chest', a, ra); make(`fore${s}`, `arm${s}`, e, rf);
    // The hand's z runs from the little finger to the first, so that something held upright stands upright.
    const y = h.clone().sub(knuckle).normalize(), z = J[`index1${s}`].clone().sub(J[`little1${s}`]); z.addScaledVector(y, -z.dot(y)).normalize(); const x = y.clone().cross(z); const rh = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); make(`hand${s}`, `fore${s}`, h, rh);
    for (const f of FINGERS) for (let j = 1; j <= 3; j++) { const at = J[`${f}${j}${s}`], next = j < 3 ? J[`${f}${j + 1}${s}`] : ends[`${f}${s}`], up = world[j > 1 ? `${f}${j - 1}${s}` : `hand${s}`].turn, dir = DOWN.clone().applyQuaternion(up); make(`${f}${j}${s}`, j > 1 ? `${f}${j - 1}${s}` : `hand${s}`, at, between(dir, next.clone().sub(at)).multiply(up)); }
    const l = J[`leg${s}`], k = J[`shin${s}`], f = J[`foot${s}`], rl = between(DOWN, k.clone().sub(l)), rk = between(k.clone().sub(l), f.clone().sub(k)).multiply(rl); make(`leg${s}`, 'hips', l, rl); make(`shin${s}`, `leg${s}`, k, rk); make(`foot${s}`, `shin${s}`, f, flat); make(`toe${s}`, `foot${s}`, J[`toe${s}`], flat);
  }
  const bones = Object.values(B), f = { hip: J.hips.y, hipX: Math.abs(J.legL.x), knee: J.hips.y - J.legL.distanceTo(J.shinL), ankle: 0, spine: J.spine.y, chest: J.chest.y, shoulder: J.armL.y + .026, shoulderX: Math.abs(J.armL.x) + .02, armX: Math.abs(J.armL.x), neck: J.neck.y, head: J.head.y, eyes: J.eyeL.y, eyeZ: J.eyeL.z, chin: J.eyeL.y - .1, arm: J.armL.distanceTo(J.foreL), fore: J.foreL.distanceTo(J.handL), sx: 1, m: { hips: 1, thigh: 1 } }; f.ankle = f.knee - J.shinL.distanceTo(J.footL); f.sole = J.footL.y - f.ankle;
  // How far the arms must hang out to clear the hips.
  let wide = 0; for (let i = 0; i < 13380 * 3; i += 3) if (Math.abs(P[i + 1] - J.hips.y) < .12 && Math.abs(P[i]) < .32) wide = Math.max(wide, P[i]); f.away = clamp((wide + .045 - f.armX) / .5 - .13, -.02, .34); f.m.hips = f.m.thigh = wide / .17;
  return { B, bones, inverses: bones.map(b => bind[b.name]), index: Object.fromEntries(bones.map((b, i) => [b.name, i])), f, J };
}

// Relaxed fingers, and fingers closed round something. `d` is 1 for the left hand.
const REST = [[.05, .15, .2], [.18, .3, .2], [.24, .36, .24], [.3, .4, .26], [.34, .42, .28]], FIST = [[.3, .5, .6], [1.05, 1.25, .8], [1.15, 1.3, .8], [1.2, 1.3, .8], [1.25, 1.3, .8]], T = Q(), AXIS = new THREE.Vector3(0, 0, 1), HINGE = new THREE.Vector3(1, 0, 0);
export function curl(B, s, grip, spread = 0) { const d = s === 'L' ? 1 : -1; FINGERS.forEach((n, i) => { for (let j = 0; j < 3; j++) { const b = B[`${n}${j + 1}${s}`]; b.quaternion.copy(b.userData.rest).multiply(T.setFromAxisAngle(i ? AXIS : HINGE, (i ? -d : -1) * (REST[i][j] + (FIST[i][j] - REST[i][j]) * grip) * (i ? 1 : .6))); if (!j && spread) b.quaternion.multiply(T.setFromAxisAngle(HINGE, (i - 2) * spread)); } }); }

// What the movement code does not know about: collarbones that rise with the arm, and toes that stay on the ground as the heel lifts.
const E = new THREE.Vector3(), W = Q();
export function settle(c) {
  const B = c.bones; for (const [s, d] of [['L', 1], ['R', -1]]) {
    const a = B[`arm${s}`], up = clamp(E.copy(DOWN).applyQuaternion(a.quaternion).y + .55, 0, 1.4), k = B[`clav${s}`]; k.rotation.set(0, 0, d * (up * .3 - .14 * (1 - up))); a.position.copy(c.armAt[s]); a.position.y += up * .035 + (c.breathing || 0); a.position.x -= d * up * .012;
    W.copy(B.hips.quaternion).multiply(B[`leg${s}`].quaternion).multiply(B[`shin${s}`].quaternion).multiply(B[`foot${s}`].quaternion); const down = Math.asin(clamp(-E.set(0, 0, 1).applyQuaternion(W).y, -1, 1)); B[`toe${s}`].rotation.x = c.pose?.lie > .5 ? 0 : -clamp(down, 0, .75);
  }
}
