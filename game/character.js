// A person: skeleton, body, clothes, head and hair, all modelled here. Nothing is loaded from a file.
import * as THREE from 'three';
import { SkinBuilder, smooth, ringAt } from './skin.js';
import { blend, clothOf, skinOf, hairOf, eyesOf, METALS, cleanLook, faceOf } from './looks.js';
import { HEAD, headMesh, skull } from './head.js';
import { addHair, addBeard, CLOSE } from './hair.js';
import { Face, faceUV } from './face.js';
import { Motion } from './motion.js';

const FRONT = Math.PI / 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
// Joint positions for the two bodies, standing, in metres. About seven and a half heads tall.
const FRAME = {
  a: { hip: .93, hipX: .082, knee: .5, ankle: .088, spine: 1.03, chest: 1.17, shoulder: 1.394, shoulderX: .147, armX: .135, neck: 1.427, head: 1.462, chin: 1.453, arm: .262, fore: .232, sx: 1 },
  b: { hip: .965, hipX: .086, knee: .52, ankle: .09, spine: 1.07, chest: 1.22, shoulder: 1.468, shoulderX: .178, armX: .167, neck: 1.5, head: 1.532, chin: 1.523, arm: .285, fore: .252, sx: 1.12 },
};
// Nobody is exactly average. `tall` stretches the bones and leaves the head its size; `wide` is across the shoulders and round the middle.
const UP = ['hip', 'knee', 'ankle', 'spine', 'chest', 'shoulder', 'neck', 'head', 'chin', 'arm', 'fore'], ACROSS = ['hipX', 'shoulderX', 'armX'];
// `shape` is the body sliders. Lengths move the joints. Widths go into `m`, and are let out of the skin and the clothes together by the fit functions below.
export const frameOf = (body, { tall = 1, wide = 1 } = {}, shape = {}) => {
  const f = { ...FRAME[body] }, S = n => shape?.[n] || 0, more = Math.max(0, S('weight')), less = Math.max(0, -S('weight')), k = tall * (1 + S('height') * .11), M = S('muscle'); for (const n of UP) f[n] *= k; for (const n of ACROSS) f[n] *= 1 + (wide - 1) * .7; f.sx *= wide;
  const leg = f.hip * .07 * S('legLength'), back = .045 * S('torso'); f.knee += leg * .52; f.hip += leg; for (const [n, q] of [['spine', .3], ['chest', .65], ['shoulder', 1], ['neck', 1], ['head', 1], ['chin', 1]]) f[n] += leg + back * q; f.arm *= 1 + S('armLength') * .08; f.fore *= 1 + S('armLength') * .08;
  const m = f.m = { waist: 1 + .52 * more - .1 * less + .14 * S('waist') - .03 * M, belly: 1 + .26 * more, chest: 1 + .25 * more - .06 * less + .1 * S('chest') + .06 * M, hips: 1 + .29 * more - .07 * less + .13 * S('hips'), arm: 1 + .34 * more - .1 * less + .14 * S('arms') + .15 * M, fore: 1 + .2 * more - .07 * less + .13 * S('forearms') + .1 * M, thigh: 1 + .29 * more - .09 * less + .14 * S('thighs') + .07 * M, calf: 1 + .17 * more - .06 * less + .14 * S('calves') + .08 * M, neck: 1 + .2 * more - .05 * less + .13 * S('neck') + .11 * M };
  const broad = 1 + .05 * more - .02 * less + .09 * S('shoulders') + .05 * M, was = f.armX; f.shoulderX *= broad; f.armX *= broad; f.hipX *= 1 + (m.hips - 1) * .6; f.eyes = f.chin + .1;
  f.away = Math.min(.34, Math.max(0, (Math.max(.158 * m.hips, .118 * m.waist) - .158) * f.sx - (f.armX - was)) / .36); return f;
};
const line = (keys, y) => { if (y >= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (y >= keys[i][0]) { const [a, p] = keys[i - 1], [b, q] = keys[i]; return q + (p - q) * smooth(b, a, y); } return keys.at(-1)[1]; };
// How much wider than the pattern this person is, at every height of the body and along each limb.
const fitTrunk = f => { const m = f.m, low = 1 + (m.hips - 1) * .5, side = [[f.neck + .01, m.neck], [f.shoulder - .01, 1], [f.shoulder - .05, 1], [f.chest + .08, m.chest], [f.chest + .01, m.chest], [f.spine + .02, m.waist], [f.hip + .03, (m.waist + m.hips) / 2], [f.hip - .08, m.hips], [f.knee, low]], deep = side.map(([y, v], i) => [y, i === 5 ? v * m.belly : i === 6 ? v * (1 + (m.belly - 1) * .8) : i === 1 || i === 2 ? 1 + (m.chest - 1) * .5 : v]); return v => { v.x *= line(side, v.y); v.z *= v.z > 0 ? line(deep, v.y) : line(side, v.y); }; };
const fitLimb = keys => v => { const k = line(keys, v.y); v.x *= k; v.z *= k; };
const fitArm = f => fitLimb([[.03, 1 + (f.m.arm - 1) * .4], [-.05, f.m.arm], [-f.arm * .6, f.m.arm], [-f.arm, (f.m.arm + f.m.fore) / 2], [-f.arm - f.fore * .3, f.m.fore], [-f.arm - f.fore, 1 + (f.m.fore - 1) * .45]]);
const fitLeg = f => { const K = f.knee - f.hip, N = f.ankle - f.hip; return fitLimb([[.02, f.m.thigh], [K * .6, f.m.thigh], [K, (f.m.thigh + f.m.calf) / 2], [K - .1, f.m.calf], [N, 1 + (f.m.calf - 1) * .25]]); };
export const someBuild = (r = Math.random) => ({ tall: .94 + r() * .12, wide: .94 + r() * .16 });
export const ARM_REST = .5; // arms are modelled held away from the body, so sleeves and sides do not merge

function skeleton(f) {
  const B = {}, bone = (name, parent, x, y, z = 0) => { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z); B[name] = b; parent?.add(b); return b; };
  bone('hips', null, 0, f.hip); bone('spine', B.hips, 0, f.spine - f.hip); bone('chest', B.spine, 0, f.chest - f.spine); bone('neck', B.chest, 0, f.neck - f.chest, -.012); bone('head', B.neck, 0, f.head - f.neck, .008); bone('hair', B.head, 0, .02, -.05); bone('tips', B.hair, 0, -.13, -.03);
  for (const [s, x] of [['L', 1], ['R', -1]]) {
    bone(`arm${s}`, B.chest, x * f.armX, f.shoulder - .026 - f.chest, -.008).rotation.z = x * ARM_REST; bone(`fore${s}`, B[`arm${s}`], 0, -f.arm); bone(`hand${s}`, B[`fore${s}`], 0, -f.fore);
    bone(`leg${s}`, B.hips, x * f.hipX, 0); bone(`shin${s}`, B[`leg${s}`], 0, f.knee - f.hip); bone(`foot${s}`, B[`shin${s}`], 0, f.ankle - f.knee);
  }
  B.hips.updateMatrixWorld(true); return B;
}

const ramp = (() => { const d = new Uint8Array(64 * 4); for (let i = 0; i < 64; i++) { const v = 118 + 62 * smooth(.3, .42, i / 63) + 75 * smooth(.62, .8, i / 63); d.set([v, v, v, 255], i * 4); } const t = new THREE.DataTexture(d, 64, 1); t.needsUpdate = true; t.minFilter = t.magFilter = THREE.LinearFilter; return t; })();
// Close up, skin, cloth and hair each do something different with light. `kind` is stored in the first texture coordinate: 0 cloth, 1 skin, 2 metal and polished leather.
const NOISE = 'float h1(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float n1(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h1(i), h1(i + vec3(1, 0, 0)), f.x), mix(h1(i + vec3(0, 1, 0)), h1(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h1(i + vec3(0, 0, 1)), h1(i + vec3(1, 0, 1)), f.x), mix(h1(i + vec3(0, 1, 1)), h1(i + vec3(1, 1, 1)), f.x), f.y), f.z); }';
const BASE = 'float rimK = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.5), near = saturate(1.6 - length(vViewPosition) / 2.6), lit = dot(reflectedLight.directDiffuse, vec3(.333)) / max(.004, dot(diffuseColor.rgb, vec3(.333))); vec3 eyeV = normalize(vViewPosition), sky = normalize((viewMatrix * vec4(.25, .85, .45, 0.)).xyz), halfV = normalize(eyeV + sky);';
const SKIN = `{ float edge = exp(-pow((lit - .5) * 2.6, 2.)); outgoingLight += diffuseColor.rgb * vec3(.17, .035, .015) * edge; // light that went in and came out redder
  outgoingLight *= 1. + near * ((n1(vRest * 95.) - .5) * .05 + (n1(vRest * 1150.) - .5) * .07); // uneven tone, then pores
  outgoingLight += vec3(.92, .96, 1.) * (pow(saturate(dot(normal, halfV)), 26.) * .055 + rimK * .05) * (.55 + .45 * lit); }`;
const FABRIC = `{ outgoingLight *= 1. + near * (n1(vRest * vec3(820., 210., 820.)) + n1(vRest * vec3(210., 900., 210.)) - 1.) * .13; outgoingLight += diffuseColor.rgb * rimK * .12; }`;
const SHINE = `{ outgoingLight += (diffuseColor.rgb * .8 + .2) * pow(saturate(dot(normal, halfV)), 34.) * .7; }`;
// A hair is a thin cylinder, so its highlight runs in bands across the lock instead of making a spot.
const STRANDS = `{ float across = vKind.y, id = floor(vKind.x), along = fract(vKind.x), fine = n1(vec3(across * 9. + id * 7.3, id, along * 2.2)), finer = n1(vec3(across * 31. + id * 3.1, id * 2., along * 3.)); vec3 up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz, T = normalize(up - normal * dot(up, normal) + normal * ((fine - .5) * .34 + .03)); float th = dot(T, halfV), th2 = dot(normalize(T + normal * .16), halfV), a = pow(sqrt(max(0., 1. - th * th)), 90.), b = pow(sqrt(max(0., 1. - th2 * th2)), 26.);
  outgoingLight *= .84 + .3 * mix(.5, fine, near * .5 + .5) + near * (finer - .5) * .16; float gloss = step(id, 56.5) + step(58.5, id); outgoingLight *= mix(.6 + .85 * n1(vRest * 240.) * (.55 + .9 * n1(vRest * 95.)), 1., gloss); gloss = mix(.12, 1., gloss); outgoingLight += gloss * (vec3(1., .95, .88) * a * .11 + (diffuseColor.rgb * .8 + .012) * b * .34) * (.35 + .65 * saturate(lit)) * (.5 + .8 * fine); }`;
const rim = (m, kind) => { m.customProgramCacheKey = () => `person ${kind}`; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vKind; varying vec3 vRest;\nvoid main() { vKind = uv; vRest = position;'); s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec2 vKind; varying vec3 vRest; ${NOISE}\nvoid main() {`).replace('#include <opaque_fragment>', `${BASE} outgoingLight += diffuseColor.rgb * (vec3(.2, .205, .23) + vec3(1., .82, .62) * rimK * .7);
${kind === 'face' ? SKIN : kind === 'hair' ? STRANDS : `if (vKind.x > 1.5) ${SHINE} else if (vKind.x > .5) ${SKIN} else ${FABRIC}`}\n#include <opaque_fragment>`); }; return m; };
const toon = (kind, o) => rim(new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, side: THREE.DoubleSide, ...o }), kind);
const outline = w => { const m = new THREE.MeshBasicMaterial({ color: '#1d1518', side: THREE.BackSide }); m.customProgramCacheKey = () => `outline${w}`; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w};`); }; return m; };
const OUT = outline(.0021), OUT_HAIR = outline(.0016);

const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const fold = (amp, k = 26) => (a, v) => amp * (Math.sin(v * k + Math.sin(a * 2) * 1.6) * .6 + Math.sin(a * 5 + v * 9) * .4);

const fitted = fit => { const t = V(1, .088, 0); fit(t); return t.x; }; // how much wider the head is at the ears
// How loose each sleeve is, and how many of the arm's measurements it covers: 9 is the whole arm, 0 is no sleeve.
const SLEEVES = { tee: [.011, 5], oversized: [.027, 6], tank: [0, 0], dress: [.012, 5], sari: [.004, 5], kurta: [.009, 9], nehru: [.009, 9], anarkali: [.009, 9], shirt: [.0115, 9], sherwani: [.013, 9], blazer: [.0145, 9], coat: [.021, 9] };

function build(look, B, f, detail) {
  if (look.top === 'sari') look = { ...look, bottom: 'bare' }; // the sari is the whole outfit
  const b = new SkinBuilder(Object.values(B), detail), [skin, shade] = skinOf(look.skin), M = n => B[n].matrixWorld.clone(), broad = look.body === 'b', x = f.sx;
  const top = clothOf(look.topColour), bottom = clothOf(look.bottomColour), shoe = clothOf(look.shoeColour), inner = clothOf(look.innerColour || (look.topColour === 'cream' ? 'slate' : 'cream')), trunkFit = fitTrunk(f), armFit = fitArm(f), legFit = fitLeg(f), as = (kind, warp, make) => { b.kind = kind; b.warp = warp; b.whole = warp === trunkFit; make(); b.kind = 0; b.warp = null; b.whole = false; };
  const spineW = p => { const a = smooth(f.spine - .07, f.spine + .05, p.y), c = smooth(f.chest - .07, f.chest + .05, p.y); return [['hips', 1 - a], ['spine', a * (1 - c)], ['chest', a * c]]; };

  // Trunk. Each ring: height, half-width, depth in front, depth behind.
  const H = f.hip, C = f.chest, trunk = (g = 0, low = H - .09) => [
    { y: f.neck + .012, z: -.012, rx: .046 * x + g * .4, rf: .046 + g * .4, rb: .047 + g * .4 }, { y: f.neck - .022, z: -.012, rx: .072 * x + g, rf: .052 + g, rb: .058 + g, n: 2.1 },
    { y: f.shoulder + .008, z: -.01, rx: f.shoulderX * .8 + g, rf: .066 + g, rb: .074 + g, n: 2.3 }, { y: f.shoulder - .045, z: -.004, rx: f.shoulderX * .99 + g, rf: .088 + g, rb: .088 + g, n: 2.5 },
    { y: C + (broad ? .13 : .095), z: 0, rx: (broad ? .131 : .13) * x + g, rf: (broad ? .108 : .118) + g, rb: .092 + g, n: 2.5 }, { y: C + .02, z: 0, rx: .117 * x + g, rf: .096 + g, rb: .084 + g, n: 2.4 },
    { y: f.spine + .03, z: 0, rx: (broad ? .111 : .097) * x + g, rf: .085 + g, rb: .072 + g, n: 2.3 }, { y: H + .035, z: -.002, rx: (broad ? .119 : .125) * x + g, rf: .09 + g, rb: .092 + g, n: 2.35 },
    { y: low, z: -.004, rx: (broad ? .15 : .158) * x + g, rf: .098 + g, rb: .114 + g, n: 2.5 }];
  // Neck and collarbones
  as(1, trunkFit, () => b.loft([{ y: f.chin + .03, z: .0, rx: broad ? .052 : .043, rf: .045, rb: .05 }, { y: f.neck + .02, z: -.012, rx: broad ? .054 : .044, rf: .045, rb: .048 }, { y: f.neck - .02, z: -.012, rx: .075, rf: .052, rb: .058 }, { y: f.shoulder - .03, z: 0, rx: .11, rf: .076, rb: .07, n: 2.3 }], { seg: 24, color: p => mix(skin, shade, .1 + .3 * smooth(f.neck - .01, f.chin + .02, p.y)), weights: p => { const n = smooth(f.neck - .03, f.neck + .02, p.y), h = smooth(f.neck + .02, f.chin + .03, p.y); return [['chest', 1 - n], ['neck', n * (1 - h)], ['head', n * h]]; } }));

  // Arms: skin first, then a sleeve over it.
  const A = broad ? 1.18 : 1;
  for (const [s, d] of [['L', 1], ['R', -1]]) {
    const m = M(`arm${s}`), E = -f.arm, W = E - f.fore, limb = p => { const e = smooth(E + .045, E - .045, p.y), w = smooth(W + .02, W - .012, p.y), t = smooth(-.07, .035, p.y) * .75; return [[`arm${s}`, (1 - e) * (1 - t)], [`fore${s}`, e * (1 - w)], [`hand${s}`, e * w], ['chest', (1 - e) * t]]; };
    const armRings = g => [{ y: .034, x: -d * .034, rx: .012 * A + g * .6, rf: .024 * A + g }, { y: .02, x: -d * .02, rx: .03 * A + g * .8, rf: .04 * A + g }, { y: -.012, x: -d * .006, rx: .0415 * A + g, rf: .048 * A + g }, { y: -.065, rx: .042 * A + g, rf: .047 * A + g }, { y: E * .6, rx: .037 * A + g, rf: .041 * A + g }, { y: E, z: -.003, rx: .033 * A + g, rf: .034 * A + g }, { y: E - f.fore * .28, rx: .034 * A + g, rf: .036 * A + g }, { y: E - f.fore * .7, rx: .026 * A + g, rf: .027 * A + g }, { y: W - .004, rx: .0195 * A + g, rf: .024 * A + g }];
    const [loose, cut] = SLEEVES[look.top] || [.0165, 9], short = cut < 9, bare = !cut;
    // What a sleeve hides takes the sleeve's colour. A pixel on the edge of two triangles can catch the layer below, and skin showed there as bright dots.
    const cloth = look.top === 'nehru' || look.top === 'sari' ? inner : top, covered = bare ? 9 : short ? armRings(0)[cut - 1].y + .02 : W + .025;
    as(1, armFit, () => b.loft(armRings(0).slice(bare ? 0 : short ? 3 : 5), { seg: 16, rows: 24, color: p => p.y > covered ? cloth : skin, weights: limb, matrix: m }));
    const sleeve = (g, cut, colour, amp) => { const all = armRings(g); all.splice(cut); b.loft([...all, { ...all.at(-1), y: all.at(-1).y - .004, rx: all.at(-1).rx - .005, rf: all.at(-1).rf - .005 }], { seg: 22, rows: 34, color: colour, weights: limb, matrix: m, bump: (a, v) => fold(amp, 30)(a, v) * smooth(.12, .4, v) }); };
    if (!bare) as(0, armFit, () => {
      sleeve(loose, cut, cloth, short ? .0012 + loose * .06 : .0034); if (short) return;
      const cuff = ['kurta', 'nehru', 'anarkali'].includes(look.top) ? mix(cloth, '#ffffff', .22) : look.top === 'sherwani' ? inner : look.top === 'blazer' || look.top === 'coat' ? mix(cloth, '#15171a', .15) : mix(cloth, '#15171a', .4), g = look.top === 'coat' || look.top === 'blazer' ? .004 : 0;
      b.loft([{ y: W + .042, rx: .033 * A + g, rf: .037 * A + g }, { y: W + .03, rx: .0365 * A + g, rf: .041 * A + g }, { y: W + .004, rx: .034 * A + g, rf: .038 * A + g }, { y: W - .004, rx: .024 * A + g, rf: .029 * A + g }], { seg: 20, color: cuff, weights: limb, matrix: m });
    });
    as(1, null, () => hand(b, M(`hand${s}`), s, d, skin, shade, A));
    leg(b, M(`leg${s}`), s, d, look, f, { bottom, skin, broad, as, legFit });
    foot(b, M(`foot${s}`), s, d, look, shoe, broad, { skin, shade, as });
  }
  b.warp = trunkFit; b.whole = true; clothes(b, look, f, trunk, spineW, { top, inner, bottom, skin, broad, shade, as: (kind, make) => { b.kind = kind; make(); b.kind = 0; } }); b.warp = null; b.whole = false;

  // Ears
  HEAD.makeTranslation(0, f.chin, .008);
  const fitHead = skull(look.features), E = 1 + (look.features?.ears || 0) * .28;
  if (!look.extras.includes('hijab')) for (const d of [-1, 1]) {
    const rot = new THREE.Matrix4().makeRotationY(d * .42).setPosition(d * .0735 * fitted(fitHead), .088, -.008).multiply(new THREE.Matrix4().makeScale(1, E, E));
    as(1, null, () => b.loft([{ y: .03, rx: .002, rf: .005, rb: .009 }, { y: .025, rx: .006, rf: .009, rb: .019 }, { y: .006, rx: .0075, rf: .008, rb: .021 }, { y: -.016, rx: .006, rf: .006, rb: .012 }, { y: -.026, rx: .002, rf: .003, rb: .004 }], { seg: 12, color: p => mix(skin, shade, p.z > -.006 ? .45 : .1), weights: 'head', matrix: HEAD.clone().multiply(rot) }));
  }
  extras(b, look, f, M, { trunkFit, armFit, fitHead });
  return b.merge();
}

function hand(b, m, s, d, skin, shade, A) {
  const w = `hand${s}`, K = A > 1 ? 1.1 : 1; // the palm faces the thigh, so the hand is thin from side to side
  b.loft([{ y: .012, rx: .018 * K, rf: .022 * K }, { y: -.012, rx: .0165 * K, rf: .028 * K, rb: .026 * K, n: 2.3 }, { y: -.045, rx: .0155 * K, rf: .037 * K, rb: .034 * K, n: 2.6 }, { y: -.074, rx: .013 * K, rf: .037 * K, rb: .034 * K, n: 2.7 }, { y: -.082, rx: .008 * K, rf: .031 * K, rb: .029 * K, n: 2.5 }], { seg: 16, color: skin, weights: w, matrix: m });
  [[.0265, .06], [.0085, .068], [-.0095, .064], [-.0265, .05]].forEach(([z, l], i) => b.strand([V(0, -.068, z), V(-d * .003, -.08 - l * .35, z * 1.03), V(-d * .013, -.08 - l * .72, z * .98), V(-d * .028, -.08 - l * .95, z * .92)].map(p => p.multiplyScalar(K)), { width: .0175 * K, depth: .0165 * K, out: (p, o) => o.set(d, 0, 0), rows: 7, taper: t => 1 - .22 * t - smooth(.86, 1, t) * .45, color: p => mix(skin, shade, smooth(-.12, -.15, p.y) * .25), weights: w, matrix: m }));
  b.strand([V(0, -.018, .018), V(-d * .008, -.04, .041), V(-d * .016, -.068, .05), V(-d * .022, -.086, .048)].map(p => p.multiplyScalar(K)), { width: .021 * K, depth: .019 * K, out: (p, o) => o.set(d, 0, .4), rows: 7, taper: t => 1 - .25 * t - smooth(.85, 1, t) * .45, color: skin, weights: w, matrix: m });
}

function leg(b, m, s, d, look, f, { bottom, skin, broad, as, legFit }) {
  const K = f.knee - f.hip, N = f.ankle - f.hip, L = broad ? 1.06 : 1, kind = look.bottom, bare = ['shorts', 'midi', 'skirt', 'bare'].includes(kind);
  const w = p => { const k = smooth(K + .055, K - .055, p.y), a = smooth(N + .03, N - .02, p.y), h = smooth(-.06, .05, p.y) * .85; return [[`leg${s}`, (1 - k) * (1 - h)], [`shin${s}`, k * (1 - a)], [`foot${s}`, k * a], ['hips', (1 - k) * h]]; };
  const rings = (t, k, h) => [{ y: .03, x: -d * .02, z: -.008, rx: .034 * L + t, rf: .05 + t, rb: .06 + t, n: 2.2 }, { y: -.03, x: -d * .01, z: -.006, rx: .056 * L + t, rf: .068 + t, rb: .078 + t, n: 2.2 }, { y: -.11, z: -.006, rx: .07 * L + t, rf: .078 + t, rb: .084 + t, n: 2.15 }, { y: K * .55, z: 0, rx: .059 * L + t, rf: .066 + t, rb: .064 + t }, { y: K + .02, z: .004, rx: .046 * L + k, rf: .05 + k, rb: .046 + k }, { y: K - .07, z: -.004, rx: .045 * L + k, rf: .043 + k, rb: .054 + k }, { y: K - .17, z: -.01, rx: .043 * L + k, rf: .04 + k, rb: .056 + k }, { y: N + .1, z: -.01, rx: .031 * L + h, rf: .034 + h, rb: .04 + h }, { y: N + .025, z: -.004, rx: .032 * L + h, rf: .037 + h, rb: .038 + h }];
  as(1, legFit, () => b.loft([...(bare ? rings(kind === 'shorts' ? -.006 : -.014, -.008, -.004).slice(1, 7) : []), { y: N + .12, z: -.012, rx: .032 * L, rf: .034 * L, rb: .04 }, { y: N + .04, z: -.008, rx: .026 * L, rf: .03, rb: .034 }, { y: N - .02, z: -.004, rx: .027 * L, rf: .034, rb: .034 }], { seg: bare ? 20 : 14, rows: bare ? 40 : 9, color: skin, weights: w, matrix: m }));
  if (bare && kind !== 'shorts') return;
  const [t, k, h] = { jeans: [.012, .012, .014], joggers: [.02, .022, .016], chinos: [.015, .018, .02], cargo: [.022, .026, .022], wide: [.018, .036, .062], salwar: [.034, .044, .014], leggings: [.003, .003, .003], shorts: [.02, .02, .02] }[kind], dark = mix(bottom, '#101114', .28), under = ['kurta', 'sherwani', 'nehru', 'anarkali', 'dress', 'coat'].includes(look.top) ? Math.min(t, -.004) : t - .007, all = [...rings(under, k, h).slice(0, 3), ...rings((t + under) / 2, k, h).slice(3, 4), ...rings(t, k, h).slice(4)], body = kind === 'shorts' ? [...all.slice(0, 4), { y: K + .085, z: .002, rx: .058 * L + t, rf: .062 + t, rb: .06 + t }] : all, end = body.at(-1), slack = { leggings: .15, salwar: 2.1, wide: 1.5 }[kind] || 1;
  as(0, legFit, () => {
    b.loft([...body, { ...end, y: end.y - .005, rx: end.rx * .82, rf: end.rf * .82, rb: end.rb * .82 }], {
      seg: 24, rows: 52, weights: w, matrix: m,
      color: p => { const a = Math.atan2(p.z, p.x * d); return kind === 'shorts' && p.y < end.y + .018 ? dark : (kind === 'jeans' || kind === 'cargo') && Math.abs(a) < .07 ? dark : kind === 'joggers' && Math.abs(a) < .17 ? mix(bottom, '#ffffff', .35) : bottom; },
      bump: (a, v) => slack * (fold(.0032, 34)(a, v)) * (smooth(.42, .5, v) * (1 - smooth(.5, .64, v)) + smooth(.82, .95, v) * 1.7 + .25) + (kind === 'salwar' || kind === 'wide' ? .004 * Math.sin(a * 9) * smooth(.1, .5, v) : 0),
    });
    if (['jeans', 'joggers', 'cargo', 'salwar'].includes(kind)) { const e = kind === 'jeans' ? .017 : kind === 'cargo' ? .02 : .008; b.loft([{ y: N + .062, z: -.007, rx: .031 * L + e, rf: .036 + e, rb: .04 + e }, { y: N + .055, z: -.006, rx: .034 * L + e, rf: .039 + e, rb: .042 + e }, { y: N + .022, z: -.004, rx: .034 * L + e, rf: .039 + e, rb: .041 + e }, { y: N + .016, z: -.004, rx: .029 * L + e, rf: .034 + e, rb: .036 + e }], { seg: 22, color: kind === 'jeans' ? mix(bottom, '#ffffff', .16) : kind === 'salwar' ? mix(bottom, '#ffffff', .25) : dark, weights: w, matrix: m }); }
    if (kind === 'cargo') { const y = K * .62; b.loft([{ y: y + .07, x: d * .072, rx: .012, rf: .045, rb: .045, n: 4 }, { y: y + .064, x: d * .076, rx: .019, rf: .05, rb: .05, n: 4 }, { y: y + .03, x: d * .078, rx: .021, rf: .052, rb: .052, n: 4 }, { y: y - .07, x: d * .072, rx: .02, rf: .05, rb: .05, n: 4 }, { y: y - .076, x: d * .07, rx: .01, rf: .044, rb: .044, n: 4 }], { seg: 20, color: p => p.y > y + .032 ? dark : bottom, weights: w, matrix: m }); }
  });
}

function foot(b, m, s, d, look, shoe, broad, { skin, shade, as }) {
  const w = `foot${s}`, K = broad ? 1.08 : .97, along = new THREE.Matrix4().makeRotationX(FRONT), at = m.clone().multiply(along), H = -.088; // lofted from heel to toe
  const boot = look.shoes === 'boots', loaf = look.shoes === 'loafers', sole = boot ? '#2a2522' : loaf ? '#3a2a22' : '#ece7dc', sh = boot ? .026 : loaf ? .012 : .021;
  // In this turned space y runs along the foot, and front/back depth become down/up.
  const up = (y, rx, h, n = 2.4) => ({ y: y * K, z: -H - sh, rx: rx * K, rf: .004, rb: h, n });
  if (['sandals', 'kolhapuri', 'juttis'].includes(look.shoes)) {
    const jutti = look.shoes === 'juttis', h0 = .012, foot = (y, rx, h, n = 2.4) => ({ y: y * K, z: -H - h0, rx: rx * K, rf: .001, rb: h, n }), flat = (y, rx, g = 0) => ({ y: y * K, z: -H - h0 / 2, rx: rx * K, rf: h0 / 2, rb: h0 / 2 + g, n: 3.2 }), gold = '#c9a04a';
    as(1, null, () => { b.loft([foot(-.062, .012, .03), foot(-.054, .025, .055), foot(-.03, .031, .078), foot(.005, .031, .088), foot(.05, .034, .06), foot(.095, .041, .036), foot(.122, .038, .024), foot(.128, .02, .014)], { seg: 20, rows: 24, weights: w, matrix: at, color: p => mix(skin, shade, .1) }); if (!jutti) for (let i = 0; i < 5; i++) { const x = -d * (.029 - i * .0148) * K, l = [.172, .167, .16, .151, .141][i] * K, t = i ? .0135 : .02; b.strand([V(x * .95, H + h0 + .014, .108 * K), V(x, H + h0 + .012, l - .018), V(x, H + h0 + .008, l)], { width: t, depth: t * .85, out: (p, o) => o.set(0, 1, 0), rows: 6, taper: q => 1 - smooth(.8, 1, q) * .4, color: skin, weights: w, matrix: m }); } });
    b.loft([flat(-.07, .014), flat(-.062, .031), flat(-.03, .037), flat(.03, .035), flat(.095, .046), flat(.14, .043), flat(.17, .03), flat(.181, .01)], { seg: 20, rows: 24, color: jutti ? '#4a3524' : mix(shoe, '#2a1a10', .55), weights: w, matrix: at });
    const strap = (z, wide, lift, across, colour = shoe) => b.strand([V(-across, H + h0, z), V(-across * .82, H + h0 + lift * .72, z), V(0, H + h0 + lift, z), V(across * .82, H + h0 + lift * .72, z), V(across, H + h0, z)], { width: wide, depth: .005, out: (p, o) => o.set(p.x * 1.2, p.y - H - .01, 0), rows: 14, taper: () => 1, color: colour, weights: w, matrix: m });
    if (jutti) { // cut low, with a pointed toe that curls up and gold thread along the edge
      b.loft([foot(-.07, .012, .03), foot(-.062, .029, .046), foot(-.035, .035, .044), foot(.01, .036, .036), foot(.05, .0385, .05), foot(.08, .043, .049), foot(.115, .045, .042), foot(.15, .034, .034), foot(.176, .014, .024), foot(.186, .004, .016)], { seg: 24, rows: 30, weights: w, matrix: at, color: p => { const y = p.y / K, q = -H - p.z - h0; return y > .05 && y < .058 || y < .05 && q > .035 ? gold : y > .07 && Math.sin(p.x * 300) * Math.sin(y * 260) > .55 ? gold : shoe; } });
      b.strand([V(0, H + h0 + .012, .17 * K), V(0, H + h0 + .016, .192 * K), V(0, H + h0 + .034, .198 * K), V(0, H + h0 + .04, .186 * K)], { width: .013, out: (p, o) => o.set(0, 1, .2), rows: 8, color: shoe, weights: w, matrix: m });
    } else if (look.shoes === 'kolhapuri') { strap(.075 * K, .03, .058, .047 * K); strap(.056 * K, .008, .067, .042 * K, mix(shoe, gold, .55)); b.strand([V(-d * .02, H + h0, .15 * K), V(-d * .02, H + h0 + .026, .142 * K), V(-d * .008, H + h0, .15 * K)], { width: .008, depth: .005, out: (p, o) => o.set(0, .4, 1), rows: 8, taper: () => 1, color: shoe, weights: w, matrix: m }); b.strand([V(0, H + h0 + .056, .078 * K), V(-d * .012, H + h0 + .038, .11 * K), V(-d * .016, H + h0 + .024, .142 * K)], { width: .011, depth: .005, out: (p, o) => o.set(0, 1, .3), rows: 8, taper: () => 1, color: shoe, weights: w, matrix: m }); }
    else { strap(.105 * K, .024, .043, .05 * K); strap(.045 * K, .02, .072, .041 * K); b.loft([{ y: .012, z: -.006, rx: .029, rf: .033, rb: .036 }, { y: .01, z: -.006, rx: .032, rf: .036, rb: .039 }, { y: -.006, z: -.006, rx: .033, rf: .038, rb: .04 }, { y: -.009, z: -.006, rx: .03, rf: .035, rb: .037 }], { seg: 18, color: shoe, weights: w, matrix: m }); }
    return;
  }
  b.loft([up(-.068, .012, .03), up(-.06, .029, .06), up(-.035, .036, boot ? .088 : .074), up(.005, .037, boot ? .096 : .08), up(.05, .039, boot ? .078 : .066), up(.095, .046, .053), up(.135, .044, .046), up(.163, .031, .038), up(.176, .012, .02)], { seg: 24, rows: 30, weights: w, matrix: at, color: p => { const y = p.y / K, h = -H - p.z; return boot ? shoe : loaf ? (y > .06 && y < .085 ? mix(shoe, '#000', .35) : shoe) : y > .128 || y < -.045 ? mix(shoe, '#6d6a64', .32) : h > .04 && Math.abs(p.x) > .02 && y > .01 && y < .06 ? mix(shoe, '#33363b', .75) : shoe; } });
  const pad = (y, rx, g = 0) => ({ y: y * K, z: -H - sh / 2, rx: rx * K, rf: sh / 2 + g, rb: sh / 2, n: 3.2 });
  b.loft([pad(-.072, .015), pad(-.066, .033), pad(-.03, .041), pad(.03, .04), pad(.095, .05), pad(.14, .047), pad(.17, .032), pad(.184, .012)], { seg: 20, rows: 24, color: sole, weights: w, matrix: at });
  const c = boot ? .075 : .022; // collar round the ankle
  if (!loaf) b.loft([{ y: c, z: -.006, rx: .034 * K, rf: .038, rb: .04 }, { y: c - .008, z: -.006, rx: .039 * K, rf: .044, rb: .045 }, { y: -.02, z: -.002, rx: .038 * K, rf: .046, rb: .042 }, { y: -.04, z: .004, rx: .035 * K, rf: .05, rb: .046 }], { seg: 20, color: boot ? shoe : mix(shoe, '#33363b', .45), weights: p => { const a = smooth(.0, .06, p.y); return [[w, 1 - a], [`shin${s}`, a]]; }, matrix: m });
  if (!loaf) for (let i = 0; i < 4; i++) { const z = (.018 + i * .017) * K, y = H + sh + (boot ? .088 : .074) - i * .0075; b.strand([V(-.017, y - .007, z), V(0, y + .003, z + .003), V(.017, y - .007, z)], { width: .0055, depth: .004, out: (p, o) => o.set(0, 1, .3), rows: 6, taper: () => 1, color: boot ? '#2a2522' : '#f6f2ea', weights: w, matrix: m }); }
}

function clothes(b, look, f, trunk, w, { top, inner, bottom, skin, broad, shade, as }) {
  // Cloth below the hips follows whichever leg is on that side, and lower down the shins, so it swings with a step. A point can follow four bones at most.
  const drape = p => { const H = f.hip, K = f.knee, l = smooth(H + .02, H - (p.z > 0 ? .13 : .24), p.y), k = smooth(-.13, .13, p.x), s = smooth(H - .28, K - .25, p.y) * .8; return l < 1 ? [['hips', 1 - l], ['legL', l * k], ['legR', l * (1 - k)]] : [['legL', k * (1 - s)], ['legR', (1 - k) * (1 - s)], ['shinL', k * s], ['shinR', (1 - k) * s]]; };
  const flare = (from, hem, wide, color, { pleats = 17, deep = .009, from2 = .128, g = 0, ...rest } = {}) => { const up = { z: -.004, n: 2.4 }, l = t => from + (hem - from) * t; return b.loft([{ ...up, y: from, rx: from2 * f.sx + g, rf: .094 + g, rb: .097 + g }, { ...up, y: l(.13), rx: (from2 + .03) * f.sx + g, rf: .102 + g, rb: .118 + g }, { ...up, y: l(.4), rx: .16 + wide * .5 + g, rf: .115 + wide * .35 + g, rb: .13 + wide * .35 + g }, { ...up, y: l(.7), rx: .17 + wide * .78 + g, rf: .125 + wide * .7 + g, rb: .14 + wide * .7 + g }, { ...up, y: hem, rx: .175 + wide + g, rf: .13 + wide + g, rb: .14 + wide + g }], { seg: 48, rows: 40, caps: false, color, bump: (a, v) => deep * Math.sin(a * pleats) * smooth(.12, .75, v), weights: p => p.y > f.hip + .02 ? w(p) : drape(p), ...rest }); };
  const H = f.hip, dark = mix(top, '#15171a', .4), light = mix(top, '#ffffff', .14), kind = look.top, look0 = top;
  // Seat of the trousers and a belt line, under every top.
  b.loft(trunk(.003).slice(-3).concat([{ y: H - .125, z: -.004, rx: (broad ? .142 : .148) * f.sx, rf: .092, rb: .106, n: 2.5 }, { y: H - .15, z: -.004, rx: .06, rf: .05, rb: .06 }]), { seg: 30, rows: 18, color: p => ['sari', 'dress', 'anarkali'].includes(kind) ? top : ['joggers', 'leggings', 'salwar', 'midi'].includes(look.bottom) ? bottom : p.y > H + .02 && p.y < H + .055 ? '#2a2320' : bottom, weights: w });
  if (look.bottom === 'skirt') { // full length and gathered. The front and back follow whichever leg is on that side.
    const K = f.knee, up = { z: -.004, n: 2.4 }, r = [{ ...up, y: H + .04, rx: (broad ? .124 : .128) * f.sx, rf: .094, rb: .097 }, { ...up, y: H - .06, rx: (broad ? .152 : .16) * f.sx, rf: .1, rb: .116 }, { ...up, y: H - .22, rx: .188 * f.sx, rf: .13, rb: .146 }, { ...up, y: K, rx: .212, rf: .16, rb: .176 }, { ...up, y: f.ankle + .09, rx: .238, rf: .196, rb: .206 }];
    b.loft(r, { seg: 48, rows: 40, caps: false, color: p => p.y < f.ankle + .125 && p.y > f.ankle + .108 ? mix(bottom, '#ffffff', .4) : p.y > H + .02 ? mix(bottom, '#15171a', .3) : bottom, bump: (a, v) => .009 * Math.sin(a * 17) * smooth(.24, .75, v), weights: p => { const l = smooth(H + .02, H - (p.z > 0 ? .13 : .24), p.y), k = smooth(-.13, .13, p.x), s = smooth(H - .28, K - .25, p.y) * .8; return l < 1 ? [['hips', 1 - l], ['legL', l * k], ['legR', l * (1 - k)]] : [['legL', k * (1 - s)], ['legR', (1 - k) * (1 - s)], ['shinL', k * s], ['shinR', (1 - k) * s]]; } }); // a point can follow four bones at most
  }
  if (look.bottom === 'midi') flare(H + .045, f.knee - .09, .055, p => p.y > H + .022 ? mix(bottom, '#15171a', .3) : bottom, { pleats: 12, deep: .006 });
  const shirt = (g, colour, low, neckline = .012, amp = .0016) => { const r = trunk(g, low); r[0] = { ...r[0], y: r[1].y + neckline, rx: r[1].rx * .8, rf: r[1].rf * .92, rb: r[1].rb * .92 }; b.loft([...r, { ...r.at(-1), y: low - .004, rx: r.at(-1).rx - .012, rf: r.at(-1).rf - .012, rb: r.at(-1).rb - .012 }], { seg: 36, rows: 44, color: colour, weights: w, bump: (a, v) => fold(amp, 22)(a, v) * smooth(.4, .7, v) }); };
  const ribbon = (y, z, rx, rf, rb, h, colour, tilt = 0) => b.loft([{ y: y + h, z, rx: rx - .004, rf: rf - .004, rb: rb - .004 }, { y: y + h * .8, z, rx, rf, rb }, { y, z, rx: rx + .003, rf: rf + .004, rb: rb + .003 }, { y: y - h * .2, z, rx: rx - .004, rf: rf - .003, rb: rb - .004 }], { seg: 30, color: colour, weights: 'chest', matrix: new THREE.Matrix4().makeTranslation(0, y, 0).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeTranslation(0, -y, 0)) });
  if (kind === 'tee') { shirt(.013, p => p.y < H - .05 ? dark : top, H - .062); ribbon(f.neck - .02, -.004, .07 * f.sx, .06, .058, .014, dark, .28); }
  if (kind === 'shirt') { // buttons down the front, a soft collar, and the tail worn out
    const front = trunk(.0155, H - .1), at = y => { let v = 0; while (v < 1 && ringAt(front, v).y > y) v += .01; const r = ringAt(front, v); return r.z + r.rf; };
    shirt(.0155, p => p.z > 0 && Math.abs(p.x) < .014 ? light : top, H - .1, .012, .0026); for (let i = 0; i < 6; i++) button(b, 0, f.shoulder - .06 - i * .066, at(f.shoulder - .06 - i * .066) - .002, '#efe8da');
    b.loft([{ y: f.neck + .03, z: -.014, rx: .06 * f.sx, rf: .054, rb: .054 }, { y: f.neck + .022, z: -.014, rx: .067 * f.sx, rf: .062, rb: .06 }, { y: f.neck - .02, z: -.012, rx: .094 * f.sx, rf: .088, rb: .072 }], { seg: 30, from: FRONT + .3, to: FRONT + Math.PI * 2 - .3, color: light, weights: 'chest' });
  }
  if (kind === 'oversized') { shirt(.036, p => p.y < H - .125 ? dark : top, H - .14, .012, .005); ribbon(f.neck - .016, -.004, .074 * f.sx, .063, .06, .017, dark, .26); }
  if (kind === 'tank') { // skin above, two straps over the shoulders
    const r = trunk(0), low = f.shoulder - .085, c = trunk(.0075, H - .06).map((q, i) => i < 8 ? q : { ...q, rx: q.rx + .012, rf: q.rf + .014, rb: q.rb + .012 }), at = ringAt(c, 3.5 / 8); as(1, () => b.loft(r.slice(1, 6), { seg: 30, rows: 18, color: p => mix(skin, shade, .08), weights: w }));
    b.loft([{ ...at, y: low + .004, rx: at.rx - .009, rf: at.rf - .008, rb: at.rb - .008 }, { ...at, y: low }, ...c.slice(4), { ...c.at(-1), y: H - .064, rx: c.at(-1).rx - .012, rf: c.at(-1).rf - .012, rb: c.at(-1).rb - .012 }], { seg: 36, rows: 40, color: p => p.y > low - .012 || p.y < H - .05 ? dark : top, weights: w, bump: (a, v) => fold(.0014, 22)(a, v) * smooth(.35, .7, v) });
    for (const d of [-1, 1]) b.strand([V(d * .078 * f.sx, low - .02, -.085), V(d * .082 * f.sx, f.shoulder - .02, -.084), V(d * .08 * f.sx, f.shoulder + .021, -.018), V(d * .08 * f.sx, f.shoulder - .03, .083), V(d * .076 * f.sx, low - .02, at.rf * .9)], { width: .036, depth: .008, out: (p, o) => o.set(0, p.y > f.shoulder - .01 ? 1 : .15, p.z + .015), rows: 22, taper: () => 1, color: top, weights: 'chest' });
  }
  if (kind === 'dress') { shirt(.0115, top, H - .02, .008); b.loft([{ ...trunk(.0145)[6], y: f.spine + .045 }, { ...trunk(.0165)[6], y: f.spine + .04 }, { ...trunk(.0165)[6], y: f.spine + .018 }, { ...trunk(.0145)[6], y: f.spine + .013 }], { seg: 34, color: inner, weights: w }); flare(f.spine + .02, f.knee - .03, .075, p => p.y < f.knee - .012 ? light : top, { from2: broad ? .118 : .106, pleats: 14, g: .008 }); }
  if (kind === 'anarkali') {
    shirt(.0125, p => p.z > 0 && Math.abs(p.x) < .052 && p.y > f.chest + .03 ? inner : top, H, .01); ribbon(f.neck - .02, -.006, .064 * f.sx, .058, .057, .022, inner, .24); const hem = f.ankle + .2;
    flare(f.spine + .055, hem, .13, p => p.y < hem + .05 && p.y > hem + .012 ? inner : p.y > f.spine + .03 ? inner : Math.abs(Math.sin(Math.atan2(p.z, p.x) * 8.5)) < .045 ? light : top, { from2: broad ? .12 : .108, pleats: 17, deep: .013, g: .01 });
  }
  if (kind === 'sari') { // a fitted blouse, bare at the waist, pleats in front, and the end of the cloth over the left shoulder
    const r = trunk(.007), under = f.chest - .035, edge = '#d7b257'; as(1, () => b.loft(trunk(-.001).slice(4), { seg: 30, rows: 22, color: skin, weights: w }));
    b.loft([{ ...r[1], y: r[1].y - .01, rx: r[1].rx * 1.05 }, ...r.slice(2, 6), { ...ringAt(r, 5.55 / 8), y: under }, { ...ringAt(r, 5.55 / 8), y: under - .003, rx: .098 * f.sx, rf: .08, rb: .066 }], { seg: 34, rows: 30, color: p => p.y < under + .01 ? edge : inner, weights: w });
    flare(H + .055, f.ankle + .02, .05, p => p.y < f.ankle + .055 ? edge : top, { pleats: 24, deep: .006, g: .004 });
    // The end of the cloth: a sheet nine points wide that lies on the body in front and behind, crosses the left shoulder and then hangs free.
    const y = f.shoulder, up = broad ? .02 : .009, U = [-1, -.88, -.85, -.45, 0, .45, .85, .88, 1], m = U.length * 2, rows = Math.round(64 * Math.max(.6, b.detail)), body = trunk(.013), pos = [], idx = [], tints = [], gold = new THREE.Color(edge), P = V(0, 0, 0), T = V(0, 0, 0), S = V(0, 0, 0), O = V(0, 0, 0);
    const line = new THREE.CatmullRomCurve3([V(-.13 * f.sx, H + .035, .05), V(-.08 * f.sx, H + .11, .11), V(.0, f.spine + .11, .13), V(.07 * f.sx, f.chest + .1, .125), V(.1 * f.sx, y - .03 + up, .085), V(.106 * f.sx, y + .026 + up, -.005), V(.106 * f.sx, y - .03 + up, -.112), V(.1 * f.sx, f.chest - .03, -.12), V(.095 * f.sx, H, -.14), V(.095 * f.sx, H - .3, -.19)]);
    const near = h => { let v = 0; while (v < 1 && ringAt(body, v).y > h) v += .02; const r = ringAt(body, v), low = Math.max(0, H + .1 - h); return { ...r, rx: r.rx + low * .3, rf: r.rf + low * .2, rb: r.rb + low * .22 }; };
    for (let j = 0; j <= rows; j++) { const q = j / rows, half = .03 + .045 * smooth(0, .12, q) - .022 * smooth(.3, .5, q) + .02 * smooth(.6, .8, q); line.getPoint(q, P); line.getTangent(q, T); O.set(P.x * .3, P.y > y - .02 ? 1 : .05, P.z).normalize(); S.crossVectors(T, O).normalize();
      for (let i = 0; i < m; i++) { const face = i < U.length, u = face ? U[i] : U[m - 1 - i], x = V(P.x + S.x * u * half, P.y + S.y * u * half, P.z + S.z * u * half), r = near(x.y), k = (Math.abs((x.x - r.x) / r.rx) ** r.n + Math.abs((x.z - r.z) / (x.z > r.z ? r.rf : r.rb)) ** r.n) ** (-1 / r.n), on = smooth(y - .015, y - .085, x.y), out = (face ? .0045 : 0) - .012 * smooth(.05, 0, q) + .003 * Math.sin(u * 9 + q * 7) * smooth(0, .1, 1 - Math.abs(u));
        x.x = r.x + (x.x - r.x) * (1 + (k - 1) * on); x.z = r.z + (x.z - r.z) * (1 + (k - 1) * on); x.y -= Math.max(0, x.x - P.x) * .35 * (1 - on); x.addScaledVector(on > .5 ? V(x.x - r.x, 0, x.z - r.z).normalize() : O, out); pos.push(x.x, x.y, x.z); tints.push(Math.abs(u) > .86 || q > .955 ? gold : top); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < m; i++) { const a = j * m + i, c = j * m + (i + 1) % m; idx.push(a, c, c + m, a, c + m, a + m); }
    b.add(pos, idx, { color: (p, i) => tints[i], weights: p => p.y > H - .02 ? w(p) : drape(p) });
  }
  if (['kurta', 'sherwani', 'nehru'].includes(kind)) {
    const coat = kind === 'sherwani', top = kind === 'nehru' ? inner : look0, light = coat ? inner : mix(top, '#ffffff', .14), flap = trunk(coat ? .019 : .015, H - .1); flap[flap.length - 1] = { ...flap.at(-1), rx: .176 * f.sx, rf: .122, rb: .134 }; flap.push({ y: H - .24, z: -.004, rx: .186 * f.sx, rf: .13, rb: .142, n: 2.5 }, { y: H - .33, z: -.004, rx: .194 * f.sx, rf: .138, rb: .15, n: 2.5 });
    flap[0] = { ...flap[0], y: flap[1].y + .01, rx: flap[1].rx * .8, rf: flap[1].rf * .9, rb: flap[1].rb * .9 };
    b.loft(flap, { seg: 40, rows: 50, caps: false, color: p => kind === 'nehru' && p.y > H && p.y < f.shoulder - .08 ? look0 : p.y < H - .305 ? light : Math.abs(p.x) < .017 && p.z > 0 && p.y > f.chest - .02 ? light : top, weights: p => p.y > H + .02 ? w(p) : drape(p), bump: (a, v) => fold(.004, 8)(a, v) * smooth(.55, .9, v) });
    ribbon(f.neck - .018, -.006, .062 * f.sx, .056, .056, .034, light, .2);
    if (kind !== 'nehru') for (let i = 0; i < 4; i++) button(b, 0, f.chest + .15 - i * .045, (broad ? .124 : .134) - Math.abs(i - 1) * .004 + (coat ? .004 : 0), coat ? '#d2a64c' : '#e9dcc0');
    if (coat) for (let i = 4; i < 8; i++) button(b, 0, f.chest + .15 - i * .045, [.128, .121, .115, .112][i - 4], '#d2a64c');
    if (kind === 'nehru') { // a short waistcoat with a band collar, worn over it
      const v = trunk(.024, H - .035); v[1] = { ...v[1], rx: v[1].rx * .98 }; v[2] = { ...v[2], rx: f.shoulderX * .84 }; v[3] = { ...v[3], rx: f.shoulderX * .93 }; b.loft([...v.slice(1), { ...v.at(-1), y: H - .04, rx: v.at(-1).rx - .014, rf: v.at(-1).rf - .014, rb: v.at(-1).rb - .014 }], { seg: 38, rows: 44, color: p => p.z > 0 && Math.abs(p.x) < .003 ? mix(look0, '#000', .45) : look0, weights: w, bump: (a, q) => fold(.0016, 18)(a, q) * smooth(.4, .7, q) });
      ribbon(f.neck - .016, -.008, .066 * f.sx, .062, .06, .036, mix(look0, '#000', .12), .2); for (let i = 0; i < 5; i++) button(b, .012, f.chest + .15 - i * .062, (broad ? .134 : .143) - Math.abs(i - 1) * .005, '#d8c9a4');
    }
  }
  if (kind === 'hoodie') {
    shirt(.026, top, H - .06, .012, .0042);
    const hem = trunk(.03, H - .07); b.loft([{ ...hem.at(-1), y: H - .045, rx: hem.at(-1).rx + .004 }, { ...hem.at(-1), y: H - .06 }, { ...hem.at(-1), y: H - .092 }, { ...hem.at(-1), y: H - .098, rx: hem.at(-1).rx - .01 }], { seg: 34, color: dark, weights: w });
    // Hood lying on the back, and the thick edge round the neck
    b.loft([{ y: f.neck + .05, z: -.045, rx: .078 * f.sx, rf: .05, rb: .05 }, { y: f.neck + .036, z: -.05, rx: .1 * f.sx, rf: .092, rb: .07 }, { y: f.neck - .01, z: -.05, rx: .115 * f.sx, rf: .115, rb: .09, n: 2.2 }, { y: f.neck - .07, z: -.07, rx: .108 * f.sx, rf: .06, rb: .085 }, { y: f.neck - .14, z: -.085, rx: .06 * f.sx, rf: .03, rb: .045 }], { seg: 32, rows: 22, color: p => p.y > f.neck + .03 ? dark : top, weights: 'chest', bump: fold(.003, 12) });
    for (const d of [-1, 1]) b.strand([V(d * .032, f.neck - .012, .07), V(d * .036, f.neck - .06, .108), V(d * .034, f.chest + .1, .15), V(d * .036, f.chest + .055, .15)], { width: .008, depth: .007, out: (p, o) => o.set(0, 0, 1), rows: 12, taper: () => 1, color: '#e9e4d8', weights: 'chest' });
    b.loft([{ y: H + .125, z: .1, rx: .07, rf: .03, rb: .02, n: 4 }, { y: H + .115, z: .1, rx: .078, rf: .035, rb: .02, n: 4 }, { y: H + .03, z: .102, rx: .112, rf: .03, rb: .02, n: 4 }, { y: H + .02, z: .1, rx: .1, rf: .02, rb: .02, n: 4 }], { seg: 24, color: light, weights: w });
  }
  if (['jacket', 'blazer', 'coat'].includes(kind)) {
    const suit = kind !== 'jacket', long = kind === 'coat', hemY = long ? f.knee + .02 : H - .11;
    shirt(.01, p => Math.abs(Math.atan2(p.x, p.z)) > 1.15 ? top : inner, H - .045); ribbon(f.neck - .022, -.004, .068 * f.sx, .058, .057, .013, mix(inner, '#000', .25), .28);
    const g = trunk(long ? .031 : suit ? .0225 : .027, suit ? H - .1 : H - .035); if (long) g.push({ y: H - .26, z: -.004, rx: .2 * f.sx, rf: .15, rb: .16, n: 2.4 }, { y: hemY, z: -.004, rx: .22 * f.sx, rf: .172, rb: .182, n: 2.4 }); g[0] = { ...g[0], y: g[1].y + .02, rx: g[1].rx * .84, rf: g[1].rf, rb: g[1].rb * .95 };
    for (const d of [0, 1]) { // two halves that meet at the back and stay open in front
      const seg = 30, rows = long ? 60 : 44, from = d ? -FRONT : FRONT, to = d ? FRONT : FRONT * 3;
      b.loft(g, { seg, rows, from: d ? from : from + .3, to: d ? to - .3 : to, weights: p => p.y > H ? w(p) : drape(p), bump: (a, v) => fold(suit ? .0022 : .0036, 20)(a, v) * smooth(.3, .6, v),
        color: p => { const q = Math.abs(Math.atan2(p.x, p.z)); if (suit) { const l = smooth(f.chest - .02, f.shoulder - .06, p.y) * (1 - smooth(f.shoulder - .05, f.shoulder + .02, p.y) * .4); return p.z > 0 && p.y > f.chest - .03 && Math.abs(p.x) < .03 + .052 * l ? mix(top, '#15171a', .24) : p.y < hemY + .012 ? dark : top; } return p.z > 0 && q < .36 && Math.abs(p.x) < .062 ? light : p.y > f.shoulder - .075 && p.y < f.shoulder - .066 ? dark : top; } });
    }
    const hem = g.at(-1); if (!suit) for (const d of [0, 1]) b.loft([{ ...hem, y: H - .028, rx: hem.rx + .004, rf: hem.rf + .004, rb: hem.rb + .004 }, { ...hem, y: H - .04, rx: hem.rx + .001 }, { ...hem, y: H - .082, rx: hem.rx - .008, rf: hem.rf - .006, rb: hem.rb - .008 }], { seg: 26, from: d ? -FRONT : FRONT + .3, to: d ? FRONT - .3 : FRONT * 3, color: p => Math.sin(Math.atan2(p.z, p.x) * 60) > .5 ? dark : mix(dark, '#000', .2), weights: w });
    if (suit) for (const d of [-1, 1]) for (let i = 0; i < (long ? 3 : 2); i++) button(b, d * .07, f.chest - .04 - i * .075, (broad ? .117 : .121) - i * .008 + (long ? .012 : 0), '#1f1c1b');
    // Stand collar, open at the throat; on a suit it lies flat
    b.loft(suit ? [{ y: f.neck + .02, z: -.018, rx: .064 * f.sx, rf: .05, rb: .056 }, { y: f.neck + .024, z: -.02, rx: .071 * f.sx, rf: .058, rb: .064 }, { y: f.neck - .024, z: -.016, rx: .1 * f.sx, rf: .086, rb: .084 }] : [{ y: f.neck + .026, z: -.014, rx: .067 * f.sx, rf: .058, rb: .054 }, { y: f.neck + .014, z: -.014, rx: .073 * f.sx, rf: .066, rb: .06 }, { y: f.neck - .03, z: -.012, rx: .094 * f.sx, rf: .086, rb: .074 }], { seg: 30, from: FRONT + (suit ? .7 : .42), to: FRONT + Math.PI * 2 - (suit ? .7 : .42), color: suit ? mix(top, '#15171a', .24) : dark, weights: 'chest' });
    const on = (x, y) => { let v = 0; while (v < 1 && ringAt(g, v).y > y) v += .01; const r = ringAt(g, v); return V(x, y, r.z + r.rf * Math.max(0, 1 - Math.abs((x - r.x) / r.rx) ** r.n) ** (1 / r.n) + .001); };
    for (const d of [-1, 1]) b.strand([on(d * .085, H + .12), on(d * .1, H + .08), on(d * .112, H + .035)], { width: .009, depth: .006, out: (p, o) => o.set(d * .4, 0, 1), rows: 6, taper: () => 1, color: dark, weights: w });
  }
}
const button = (b, x, y, z, color) => b.loft([{ y: 0, rx: .001 }, { y: .001, rx: .0055 }, { y: .004, rx: .0055 }, { y: .005, rx: .001 }], { seg: 10, rows: 6, color, weights: 'chest', matrix: new THREE.Matrix4().makeRotationX(FRONT).setPosition(x, y, z) });

// The hoop of a hat: rings measured out from the skull, so that every head and every hat agree.
const HEADWEAR = ['cap', 'beanie', 'turban', 'hijab'];
function extras(b, look, f, M, { trunkFit, armFit, fitHead }) {
  const on = e => look.extras.includes(e) && !(HEADWEAR.includes(e) && HEADWEAR.some(h => HEADWEAR.indexOf(h) > HEADWEAR.indexOf(e) && look.extras.includes(h))); // one thing on the head at a time
  const at = (x, y, z) => new THREE.Vector3(x, y, z), flatOut = (p, o) => o.set(0, 0, 1), C = (e, d) => { const v = look.colours?.[e]; return v ? METALS[v] || v : d; }, wear = (kind, warp, make) => { b.kind = kind; b.warp = warp; b.whole = warp === trunkFit; make(); b.kind = 0; b.warp = null; b.whole = false; }, G = HEAD.clone(), head = { weights: 'head', matrix: G };
  const loop = (n, put) => Array.from({ length: n + 1 }, (_, i) => put(i / n * Math.PI * 2));
  if (on('earrings')) wear(2, fitHead, () => { for (const d of [-1, 1]) b.strand(loop(12, a => at(d * .0785, .046 + Math.cos(a) * .017, -.006 + Math.sin(a) * .017)), { width: .0042, depth: .0042, out: (p, o) => o.set(d, 0, 0), rows: 20, taper: () => 1, color: C('earrings', '#c99a3e'), ...head }); });
  if (on('jhumkas')) wear(2, fitHead, () => { for (const d of [-1, 1]) { const c = C('jhumkas', '#c99a3e'), x = d * .08, bell = new THREE.Matrix4().makeTranslation(x, .03, -.005).premultiply(G); b.loft([{ y: .034, rx: .001 }, { y: .031, rx: .007 }, { y: .027, rx: .007 }, { y: .024, rx: .002 }, { y: .012, rx: .002 }], { seg: 10, color: c, weights: 'head', matrix: bell }); b.loft([{ y: .013, rx: .002 }, { y: .008, rx: .01 }, { y: -.004, rx: .0145 }, { y: -.007, rx: .015 }, { y: -.008, rx: .011 }], { seg: 14, color: p => Math.sin(Math.atan2(p.z, p.x) * 8) > .75 ? '#8d2f3a' : c, weights: 'head', matrix: bell }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.loft([{ y: -.007, rx: .001 }, { y: -.011, rx: .0028 }, { y: -.015, rx: .001 }], { seg: 8, rows: 5, color: '#efe6d2', weights: 'head', matrix: bell.clone().multiply(new THREE.Matrix4().makeTranslation(Math.cos(a) * .012, 0, Math.sin(a) * .012)) }); } } });
  if (on('nosepin')) wear(2, fitHead, () => b.loft([{ y: 0, rx: .001 }, { y: .001, rx: .0021 }, { y: .0022, rx: .0014 }, { y: .0026, rx: .0002 }], { seg: 8, rows: 5, color: C('nosepin', '#e3c06a'), weights: 'head', matrix: G.clone().multiply(new THREE.Matrix4().makeRotationX(FRONT).setPosition(.0105 * (1 + .3 * (look.features?.noseWidth || 0)), .0625, .0885)) }));
  if (on('bindi')) wear(0, fitHead, () => b.loft([{ y: 0, rx: .0001 }, { y: .0004, rx: .0034 }, { y: .0012, rx: .0026 }, { y: .0014, rx: .0001 }], { seg: 12, rows: 5, color: C('bindi', '#8f1d2c'), weights: 'head', matrix: G.clone().multiply(new THREE.Matrix4().makeRotationX(FRONT).setPosition(0, .1285, .0818)) }));
  if (on('glasses') || on('sunglasses')) wear(2, fitHead, () => {
    const sun = on('sunglasses'), c = C(sun ? 'sunglasses' : 'glasses', '#1d1b1c'), e = v => Math.sign(v) * Math.abs(v) ** .7;
    for (const d of [-1, 1]) {
      const edge = (a, k = 1) => at(d * .0345 + e(Math.cos(a)) * .0255 * k, .098 + e(Math.sin(a)) * .02 * k, .0905 - Math.abs(d * .0345 + Math.cos(a) * .0255 * k) * .17 + (sun ? .002 : 0));
      b.strand(loop(16, edge), { width: .0034, depth: .0044, out: flatOut, rows: 32, taper: () => 1, color: c, ...head });
      if (sun) { const pos = [d * .0345, .098, .0905 - .0345 * .17 + .004], idx = []; for (let i = 0; i < 24; i++) pos.push(...edge(i / 24 * Math.PI * 2, .96).toArray()); for (let i = 0; i < 24; i++) idx.push(0, 1 + i, 1 + (i + 1) % 24); b.add(pos, idx, { color: '#15161a', ...head }); }
      b.strand([at(d * .06, .103, .081), at(d * .074, .102, .05), at(d * .0775, .1, .0), at(d * .077, .088, -.018)], { width: .004, depth: .003, out: (p, o) => o.set(d, 0, 0), rows: 10, taper: () => 1, color: c, ...head });
    }
    b.strand([at(-.01, .102, .09), at(0, .105, .0945), at(.01, .102, .09)], { width: .0034, out: flatOut, rows: 6, taper: () => 1, color: c, ...head });
  });
  if (on('headphones')) wear(0, trunkFit, () => { // resting round the neck
    const y = f.neck + .006, c = C('headphones', null), pts = []; for (let i = 0; i <= 12; i++) { const a = -FRONT * .2 - i / 12 * Math.PI * .95 * 1.18; pts.push(V(Math.cos(a) * .092, y + .012, -.012 + Math.sin(a) * .085)); }
    b.strand(pts, { width: .014, depth: .01, out: (p, o) => o.set(p.x, 0, p.z), rows: 24, taper: () => 1, color: c || '#d8d2c6', weights: 'chest' });
    for (const d of [-1, 1]) b.loft([{ y: 0, rx: .018 }, { y: .004, rx: .03 }, { y: .02, rx: .031 }, { y: .027, rx: .02 }], { seg: 18, color: p => p.y > .012 ? c || '#4d5a66' : '#26282c', weights: 'chest', matrix: new THREE.Matrix4().makeRotationX(FRONT * .8).setPosition(d * .076, y - .008, .062) });
  });
  if (on('necklace')) wear(2, trunkFit, () => { const c = C('necklace', '#c99a3e'), y = f.neck; b.strand([V(0, y + .004, -.068), V(.062, y + .004, -.03), V(.07, y - .03, .044), V(.036, y - .072, .098), V(0, y - .09, .112), V(-.036, y - .072, .098), V(-.07, y - .03, .044), V(-.062, y + .004, -.03), V(0, y + .004, -.068)], { width: .0042, depth: .0042, out: (p, o) => o.set(p.x, .1, p.z + .01), rows: 44, taper: () => 1, color: c, weights: 'chest' }); b.loft([{ y: .008, rx: .002 }, { y: 0, rx: .008, rf: .004 }, { y: -.012, rx: .006, rf: .004 }, { y: -.018, rx: .001 }], { seg: 12, color: c, weights: 'chest', matrix: new THREE.Matrix4().makeTranslation(0, y - .096, .1155) }); });
  if (on('scarf')) wear(0, trunkFit, () => { const c = C('scarf', '#8d4f38'), band = mix(c, '#ffffff', .22), y = f.neck, col = p => Math.sin(p.y * 210) > .72 ? band : c; b.loft([{ y: y + .05, z: -.01, rx: .064, rf: .06, rb: .06 }, { y: y + .046, z: -.01, rx: .082, rf: .084, rb: .078 }, { y: y + .012, z: -.01, rx: .098, rf: .1, rb: .09 }, { y: y - .022, z: -.008, rx: .1, rf: .098, rb: .088 }, { y: y - .03, z: -.008, rx: .08, rf: .074, rb: .07 }], { seg: 30, rows: 20, color: c, weights: 'chest', bump: (a, v) => .005 * Math.sin(a * 3 + v * 16) }); b.strand([V(.035, y, .088), V(.05, y - .07, .13), V(.052, f.chest + .04, .16), V(.05, f.chest - .06, .158), V(.052, f.chest - .13, .152)], { width: .078, depth: .016, out: flatOut, seg: 8, rows: 40, taper: () => 1, color: col, weights: 'chest' }); });
  if (on('dupatta')) wear(0, trunkFit, () => { // across the front, over both shoulders, with the ends hanging behind
    const g = .02, y = f.shoulder, pts = [V(-.1 * f.sx, f.chest - .28, -.155), V(-.115 * f.sx, f.chest, -.15), V(-.125 * f.sx, y - .04, -.115 - g), V(-.108 * f.sx, y + .035, -.012), V(-.085 * f.sx, y - .06, .108 + g), V(0, y - .135, .137 + g), V(.085 * f.sx, y - .06, .108 + g), V(.108 * f.sx, y + .035, -.012), V(.125 * f.sx, y - .04, -.115 - g), V(.115 * f.sx, f.chest, -.15), V(.1 * f.sx, f.chest - .28, -.155)];
    const cloth = C('dupatta', clothOf(look.shoeColour === look.topColour ? 'ochre' : look.shoeColour)), hem = mix(cloth, '#f2dfae', .6); b.strand(pts, { width: .1, depth: .02, seg: 8, out: (p, o) => o.set(p.x * .7, p.y > y ? 1 : .15, p.z + .015).normalize(), rows: 60, taper: () => 1, color: p => p.y < f.chest - .235 && p.z < 0 ? hem : cloth, weights: p => { const q = smooth(f.chest - .16, f.chest - .02, p.y); return [['chest', q], ['spine', 1 - q]]; } });
  });
  if (on('cap')) wear(0, fitHead, () => {
    const c = C('cap', clothOf(look.topColour === 'charcoal' ? 'rust' : 'charcoal')), wide = CLOSE.includes(look.hair) ? 0 : .008; b.loft([{ y: .262 + wide, z: -.01, rx: .012 }, { y: .258 + wide, z: -.01, rx: .045, rf: .05, rb: .05 }, { y: .235 + wide, z: -.01, rx: .083 + wide, rf: .092 + wide, rb: .092 + wide }, { y: .19, z: -.01, rx: .098 + wide, rf: .108 + wide, rb: .108 + wide }, { y: .166, z: -.01, rx: .1 + wide, rf: .11 + wide, rb: .11 + wide }, { y: .163, z: -.01, rx: .094 + wide, rf: .104 + wide, rb: .104 + wide }], { seg: 30, rows: 18, color: p => p.y < .175 ? mix(c, '#000', .3) : c, ...head });
    b.loft([{ y: .172, z: .055, rx: .088, rf: .115, rb: .01, n: 2.2 }, { y: .168, z: .055, rx: .092, rf: .12, rb: .01, n: 2.2 }, { y: .16, z: .055, rx: .088, rf: .115, rb: .01, n: 2.2 }], { seg: 28, color: mix(c, '#000', .15), ...head });
  });
  if (on('beanie')) wear(0, fitHead, () => { const c = C('beanie', '#6e4a52'), fold = mix(c, '#000', .2); b.loft([{ y: .276, z: -.022, rx: .004 }, { y: .27, z: -.022, rx: .04, rf: .042, rb: .042 }, { y: .245, z: -.016, rx: .08, rf: .085, rb: .088 }, { y: .2, z: -.01, rx: .093, rf: .1, rb: .106 }, { y: .158, z: -.01, rx: .093, rf: .1, rb: .108 }], { seg: 36, rows: 22, color: c, bump: a => .0016 * Math.sin(a * 36), ...head }); b.loft([{ y: .197, z: -.01, rx: .092, rf: .1, rb: .106 }, { y: .193, z: -.01, rx: .099, rf: .107, rb: .113 }, { y: .158, z: -.01, rx: .1, rf: .108, rb: .115 }, { y: .153, z: -.01, rx: .093, rf: .1, rb: .107 }], { seg: 36, color: fold, bump: a => .0018 * Math.sin(a * 36), ...head }); });
  if (on('turban')) wear(0, fitHead, () => { // wound cloth: each turn crosses the last above the forehead
    const c = C('turban', '#b4552d'), deep = mix(c, '#000', .16), pale = mix(c, '#fff', .1); b.loft([{ y: .285, z: -.02, rx: .01 }, { y: .278, z: -.02, rx: .06, rf: .062, rb: .066 }, { y: .24, z: -.014, rx: .098, rf: .1, rb: .108 }, { y: .19, z: -.012, rx: .106, rf: .104, rb: .118 }, { y: .15, z: -.014, rx: .098, rf: .092, rb: .112 }], { seg: 36, rows: 22, color: deep, ...head });
    for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const pts = []; for (let q = 0; q <= 14; q++) { const t = q / 14, a = FRONT + d * t * Math.PI * 1.02, y = THREE.MathUtils.lerp(.168 + i * .0205, .15 + i * .0215, t) + (.03 - i * .003) * Math.exp(-((t * 5) ** 2)), r = .112 - Math.max(0, i - 2) * .0085 + i % 2 * .002; pts.push(at(Math.cos(a) * r, y, Math.sin(a) * r * 1.03 - .013)); } b.strand(pts, { width: .034, depth: .016, out: (p, o) => o.set(p.x, .35 * (i - 1), p.z + .013).normalize(), rows: 34, seg: 7, taper: t => .8 + .2 * Math.sin(Math.PI * t), color: (i + (d > 0)) % 2 ? c : pale, ...head }); }
  });
  if (on('hijab')) { const c = C('hijab', '#4d5a66'), n = f.neck - f.chin, shade = mix(c, '#000', .22);
    wear(0, fitHead, () => { // close round the face, soft over the crown, resting on the shoulders
      const rows = 30, seg = 40, pos = [], idx = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) { const v = j / rows, a = (i / seg - .5) * 2; // v: from the front edge back; a: round the opening, 0 at the top
          const ang = a * Math.PI, ex = Math.sin(ang) * .0725, ey = .1 + Math.cos(ang) * (Math.cos(ang) > 0 ? .083 : .112), ez = .052 - Math.abs(ex) * .32 + (Math.cos(ang) < 0 ? -Math.cos(ang) * .02 : .018 * Math.cos(ang)), back = smooth(0, 1, v), swell = Math.sin(Math.min(1, v * 1.25) * FRONT), bx = Math.sin(ang) * (.0725 + .034 * swell) * (1 - smooth(.55, 1, v) * .99), by = .1 + (ey - .1) * (1 + .3 * swell) * (1 - smooth(.55, 1, v) * .98), bz = THREE.MathUtils.lerp(ez, -.138, back) + .004 * Math.sin(ang * 6 + v * 5) * swell; pos.push(bx, by, bz); }
      for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const q = seg + 1, a = j * q + i, d = a + 1; idx.push(a, d + q, d, a, a + q, d + q); } b.add(pos, idx, { color: p => p.z > .045 ? mix(c, '#000', .1) : c, ...head });
    });
    wear(0, trunkFit, () => b.loft([{ y: f.chin + .015, z: .01, rx: .05, rf: .052, rb: .075 }, { y: f.chin - .004, z: .006, rx: .074, rf: .068, rb: .09 }, { y: f.neck + .008, z: -.004, rx: .094, rf: .088, rb: .096 }, { y: f.neck - .03, z: -.004, rx: .13 * f.sx, rf: .105, rb: .11 }, { y: f.shoulder - .04, z: 0, rx: f.shoulderX * .98, rf: .125, rb: .125, n: 2.3 }, { y: f.chest + .07, z: .004, rx: .148 * f.sx, rf: .148, rb: .128, n: 2.3 }, { y: f.chest + .06, z: .004, rx: .14 * f.sx, rf: .14, rb: .12, n: 2.3 }], { seg: 44, rows: 34, color: p => p.y < f.chest + .074 ? shade : c, bump: (a, v) => .006 * Math.sin(a * 3 + v * 13) * smooth(.05, .3, v), weights: p => { const h = smooth(f.neck - .01, f.chin + .01, p.y); return [['chest', 1 - h], ['head', h]]; } }));
  }
  if (on('hairband')) wear(0, fitHead, () => b.strand(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return at(Math.cos(a) * .099, .1 + Math.sin(a) * .165, .012 - .02 * Math.sin(a)); }), { width: .016, depth: .006, out: (p, o) => o.set(p.x, p.y - .1, 0).normalize(), rows: 30, taper: () => 1, color: C('hairband', '#b4552d'), ...head }));
  if (on('gajra')) wear(0, fitHead, () => { const low = ['bun', 'ponytail', 'halfup'].includes(look.hair), mid = low ? [.2, -.088] : [.1, -.125]; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, big = low ? .058 : .056, x = Math.cos(a) * big, y = mid[0] + Math.sin(a) * big * .75, z = mid[1] - (low ? Math.sin(a) * -.03 : .012); for (const s of [0, 1]) b.loft([{ y: -.007, rx: .002 }, { y: 0, rx: .0075 }, { y: .007, rx: .002 }], { seg: 8, rows: 5, color: s ? C('gajra', '#f4efe2') : '#dfe3c8', weights: 'head', matrix: G.clone().multiply(new THREE.Matrix4().makeTranslation(x + (s - .5) * .007, y, z + (s - .5) * .009)) }); } });
  const cuffs = M('handL'), wrist = v => { const k = f.fore; v.y -= f.arm + k; armFit(v); v.y += f.arm + k; };
  if (on('watch')) wear(2, wrist, () => { const k = f.sx, c = C('watch', '#b98a3c'); b.kind = 0; b.loft([{ y: .034, rx: .026 * k, rf: .03 * k }, { y: .032, rx: .028 * k, rf: .032 * k }, { y: .016, rx: .028 * k, rf: .032 * k }, { y: .014, rx: .026 * k, rf: .03 * k }], { seg: 18, color: '#2a2320', weights: 'foreL', matrix: cuffs }); b.kind = 2; b.warp = null; b.loft([{ y: 0, rx: .017 }, { y: .006, rx: .017 }, { y: .007, rx: .001 }], { seg: 14, color: p => p.y > .005 ? '#e8e0cc' : c, weights: 'foreL', matrix: cuffs.clone().multiply(new THREE.Matrix4().makeRotationZ(-FRONT).setPosition(.027 * k, .025, 0)) }); });
  if (on('bangles')) for (const s of on('watch') ? ['R'] : ['L', 'R']) wear(2, wrist, () => { const c = C('bangles', '#c99a3e'), k = f.sx * (SLEEVES[look.top]?.[1] < 9 ? 1 : 1.32); for (let i = 0; i < 5; i++) b.strand(loop(14, a => V(Math.cos(a) * .0265 * k, .014 + i * .0066 + Math.sin(a * 2 + i) * .001, Math.sin(a) * .031 * k)), { width: .0048, depth: .0036, out: (p, o) => o.set(p.x, 0, p.z), rows: 22, taper: () => 1, color: i % 2 ? mix(c, '#8f1d2c', .75) : c, weights: `fore${s}`, matrix: M(`hand${s}`) }); });
  if (on('tote')) wear(0, trunkFit, () => { const c = C('tote', '#cdbb9b'), y = f.hip + .02, x = -(.2 * f.sx + .02); b.loft([{ y: y + .13, x, z: -.01, rx: .016, rf: .13, rb: .13, n: 4 }, { y: y + .12, x, z: -.01, rx: .026, rf: .135, rb: .135, n: 4 }, { y: y - .1, x, z: -.01, rx: .034, rf: .14, rb: .14, n: 4 }, { y: y - .15, x, z: -.01, rx: .022, rf: .13, rb: .13, n: 4 }], { seg: 24, rows: 18, color: p => p.y > y + .105 ? mix(c, '#000', .2) : c, weights: 'spine' }); for (const z of [-.055, .045]) b.strand([V(x, y + .1, z), V(-.18 * f.sx, f.chest + .02, z * 1.5), V(-f.shoulderX * .86, f.shoulder + .034, z * .3), V(-f.shoulderX * .8, f.shoulder + .036, z * .1)], { width: .02, depth: .006, out: (p, o) => o.set(-1, .5, 0), rows: 18, taper: () => 1, color: mix(c, '#3a2a1c', .5), weights: p => { const q = smooth(f.chest - .1, f.chest + .06, p.y); return [['chest', q], ['spine', 1 - q]]; } }); });
  if (on('backpack')) wear(0, trunkFit, () => {
    const y = f.chest + .06, c = C('backpack', '#5b5d49'); b.loft([{ y: y + .16, z: -.19, rx: .06, rf: .03, rb: .03, n: 3 }, { y: y + .145, z: -.185, rx: .115, rf: .06, rb: .055, n: 3.4 }, { y: y + .02, z: -.19, rx: .135, rf: .072, rb: .085, n: 3.6 }, { y: y - .15, z: -.185, rx: .13, rf: .07, rb: .09, n: 3.6 }, { y: y - .18, z: -.18, rx: .09, rf: .05, rb: .05, n: 3 }], { seg: 30, rows: 24, color: p => p.y > y + .055 && p.y < y + .066 ? '#c8b48c' : p.z < -.262 && p.y < y - .02 ? mix(c, '#000', .16) : c, weights: 'chest' });
    for (const d of [-1, 1]) b.strand([V(d * .075, y + .13, -.13), V(d * .09, f.shoulder + .038, -.02), V(d * .1, f.shoulder - .02, .098), V(d * .115, f.chest + .06, .128), V(d * .15, f.chest - .03, .05), V(d * .12, y - .13, -.13)], { width: .036, depth: .012, out: (p, o) => o.set(p.x * .6, p.y > f.shoulder ? 1 : .1, p.z + .02), rows: 26, taper: () => 1, color: mix(c, '#000', .25), weights: p => { const q = smooth(f.chest - .1, f.chest, p.y); return [['chest', q], ['spine', 1 - q]]; } });
  });
}

export class Character {
  constructor(look, { iris = ['#4a2c1c', '#b07a45'], mark = false, detail = 1, build = {} } = {}) {
    this.group = new THREE.Group(); this.options = { iris, mark }; this.detail = detail; this.build = build; this.speed = 0; this.dress(look);
  }
  dress(look) {
    const l = this.look = cleanLook(look), f = this.frame = frameOf(l.body, this.build, l.shape), fine = this.detail >= .5; this.eyes = f.eyes;
    this.#clear();
    const B = this.bones = skeleton(f), bones = Object.values(B), sk = this.skeleton = new THREE.Skeleton(bones), [skin, shade] = skinOf(l.skin), colours = hairOf(l.hairColour), meshes = [], light = new THREE.Color(skin).r, own = l.eyes && eyesOf(l.eyes), chosen = l.base !== undefined || !!l.features;
    this.face = new Face({ skin, shade, broad: l.body === 'b', browColour: light < .16 ? blend(colours[0].toLowerCase(), '#9a7c6c', .3) : colours[0], shape: faceOf({ ...l, face: look.face }), features: l.features, eyeShape: l.eyeShape, beard: l.beard, freckles: l.freckles, moles: l.moles, lips: chosen, flush: .1 + .24 * light, ...this.options, ...(own ? { iris: own } : {}) }, { gazes: fine, scale: fine ? 5 : 3 });
    const mesh = (g, m, line) => { for (const mat of [m, line]) { if (!mat) continue; const k = new THREE.SkinnedMesh(g, mat); k.bind(sk, new THREE.Matrix4()); k.castShadow = k.receiveShadow = mat === m; k.frustumCulled = false; meshes.push(k); this.group.add(k); } };
    this.group.add(B.hips);
    mesh(build(l, B, f, this.detail), toon('body'), OUT);
    const h = headMesh(l.body === 'b', l.features), hb = new SkinBuilder(bones), uv = [], fit = skull(l.features); hb.warp = fit; for (let i = 0; i < h.uv.length; i += 2) uv.push(...faceUV(h.uv[i], h.uv[i + 1]));
    // Shade the face as one gentle curve, so light never cuts across it.
    hb.add(h.pos, h.idx, { color: '#ffffff', weights: 'head', matrix: HEAD, uv, normal: (v, i) => { const z = h.pos[i * 3 + 2]; if (z > .02) { v.lerp(new THREE.Vector3(h.pos[i * 3] * 5, .12, 1).normalize(), .72).normalize(); } } });
    mesh(hb.merge(), toon('face', { map: this.face.texture }), OUT);
    const hair = new SkinBuilder(bones, this.detail); hair.kind = 'hair'; hair.warp = fit; if (!l.extras.includes('hijab')) addHair(hair, l.hair, colours, f, l); if (l.beard) addBeard(hair, l.beard, colours, l.body === 'b'); if (hair.parts.length) mesh(hair.merge(), toon('hair'), OUT_HAIR);
    this.meshes = meshes; this.motion = new Motion(this); this.ready = this.face.ready;
  }
  #clear() { if (!this.meshes) return; for (const m of this.meshes) { m.geometry.dispose(); if (!m.material.isMeshBasicMaterial) m.material.dispose(); this.group.remove(m); } this.group.remove(this.bones.hips); this.skeleton.dispose(); this.face.dispose(); }
  dispose() { this.#clear(); this.meshes = null; } // for someone who has left for good
  update(dt, t, state) { this.motion.update(dt, t, state); this.face.update(t, state.loud, this.motion.eyes); }
}
