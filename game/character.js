// A person: skeleton, body, clothes, head and hair, all modelled here. Nothing is loaded from a file.
import * as THREE from 'three';
import { SkinBuilder, smooth, ringAt } from './skin.js';
import { SKINS, HAIR_COLOURS, CLOTH, cleanLook, faceOf } from './looks.js';
import { HEAD, headMesh } from './head.js';
import { addHair } from './hair.js';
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
export const frameOf = (body, { tall = 1, wide = 1 } = {}) => { const f = { ...FRAME[body] }; for (const n of UP) f[n] *= tall; for (const n of ACROSS) f[n] *= 1 + (wide - 1) * .7; f.sx *= wide; return f; };
export const someBuild = (r = Math.random) => ({ tall: .94 + r() * .12, wide: .94 + r() * .16 });
export const ARM_REST = .5; // arms are modelled held away from the body, so sleeves and sides do not merge

function skeleton(f) {
  const B = {}, bone = (name, parent, x, y, z = 0) => { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z); B[name] = b; parent?.add(b); return b; };
  bone('hips', null, 0, f.hip); bone('spine', B.hips, 0, f.spine - f.hip); bone('chest', B.spine, 0, f.chest - f.spine); bone('neck', B.chest, 0, f.neck - f.chest, -.012); bone('head', B.neck, 0, f.head - f.neck, .008); bone('hair', B.head, 0, .02, -.05);
  for (const [s, x] of [['L', 1], ['R', -1]]) {
    bone(`arm${s}`, B.chest, x * f.armX, f.shoulder - .026 - f.chest, -.008).rotation.z = x * ARM_REST; bone(`fore${s}`, B[`arm${s}`], 0, -f.arm); bone(`hand${s}`, B[`fore${s}`], 0, -f.fore);
    bone(`leg${s}`, B.hips, x * f.hipX, 0); bone(`shin${s}`, B[`leg${s}`], 0, f.knee - f.hip); bone(`foot${s}`, B[`shin${s}`], 0, f.ankle - f.knee);
  }
  B.hips.updateMatrixWorld(true); return B;
}

const ramp = (() => { const d = new Uint8Array(64 * 4); for (let i = 0; i < 64; i++) { const v = 118 + 62 * smooth(.3, .42, i / 63) + 75 * smooth(.62, .8, i / 63); d.set([v, v, v, 255], i * 4); } const t = new THREE.DataTexture(d, 64, 1); t.needsUpdate = true; t.minFilter = t.magFilter = THREE.LinearFilter; return t; })();
const rim = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rimK = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.5); outgoingLight += diffuseColor.rgb * (vec3(.2, .205, .23) + vec3(1., .82, .62) * rimK * .7);\n#include <opaque_fragment>'); }; return m; };
const toon = o => rim(new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, side: THREE.DoubleSide, ...o }));
const outline = w => { const m = new THREE.MeshBasicMaterial({ color: '#1d1518', side: THREE.BackSide }); m.customProgramCacheKey = () => `outline${w}`; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w};`); }; return m; };
const OUT = outline(.0021), OUT_HAIR = outline(.0016);

const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const fold = (amp, k = 26) => (a, v) => amp * (Math.sin(v * k + Math.sin(a * 2) * 1.6) * .6 + Math.sin(a * 5 + v * 9) * .4);

function build(look, B, f, detail) {
  const b = new SkinBuilder(Object.values(B), detail), [skin, shade] = SKINS[look.skin], M = n => B[n].matrixWorld.clone(), broad = look.body === 'b', x = f.sx;
  const top = CLOTH[look.topColour], bottom = CLOTH[look.bottomColour], shoe = CLOTH[look.shoeColour], inner = CLOTH[look.innerColour || (look.topColour === 'cream' ? 'slate' : 'cream')];
  const spineW = p => { const a = smooth(f.spine - .07, f.spine + .05, p.y), c = smooth(f.chest - .07, f.chest + .05, p.y); return [['hips', 1 - a], ['spine', a * (1 - c)], ['chest', a * c]]; };

  // Trunk. Each ring: height, half-width, depth in front, depth behind.
  const H = f.hip, C = f.chest, trunk = (g = 0, low = H - .09) => [
    { y: f.neck + .012, z: -.012, rx: .046 * x + g * .4, rf: .046 + g * .4, rb: .047 + g * .4 }, { y: f.neck - .022, z: -.012, rx: .072 * x + g, rf: .052 + g, rb: .058 + g, n: 2.1 },
    { y: f.shoulder + .008, z: -.01, rx: f.shoulderX * .8 + g, rf: .066 + g, rb: .074 + g, n: 2.3 }, { y: f.shoulder - .045, z: -.004, rx: f.shoulderX * .99 + g, rf: .088 + g, rb: .088 + g, n: 2.5 },
    { y: C + (broad ? .13 : .095), z: 0, rx: (broad ? .131 : .13) * x + g, rf: (broad ? .108 : .118) + g, rb: .092 + g, n: 2.5 }, { y: C + .02, z: 0, rx: .117 * x + g, rf: .096 + g, rb: .084 + g, n: 2.4 },
    { y: f.spine + .03, z: 0, rx: (broad ? .111 : .097) * x + g, rf: .085 + g, rb: .072 + g, n: 2.3 }, { y: H + .035, z: -.002, rx: (broad ? .119 : .125) * x + g, rf: .09 + g, rb: .092 + g, n: 2.35 },
    { y: low, z: -.004, rx: (broad ? .15 : .158) * x + g, rf: .098 + g, rb: .114 + g, n: 2.5 }];
  // Neck and collarbones
  b.loft([{ y: f.chin + .03, z: .0, rx: broad ? .052 : .043, rf: .045, rb: .05 }, { y: f.neck + .02, z: -.012, rx: broad ? .054 : .044, rf: .045, rb: .048 }, { y: f.neck - .02, z: -.012, rx: .075, rf: .052, rb: .058 }, { y: f.shoulder - .03, z: 0, rx: .11, rf: .076, rb: .07, n: 2.3 }], { seg: 24, color: p => mix(skin, shade, p.y > f.neck + .01 ? .55 : .12), weights: p => { const n = smooth(f.neck - .03, f.neck + .02, p.y), h = smooth(f.neck + .02, f.chin + .03, p.y); return [['chest', 1 - n], ['neck', n * (1 - h)], ['head', n * h]]; } });

  // Arms: skin first, then a sleeve over it.
  const A = broad ? 1.18 : 1;
  for (const [s, d] of [['L', 1], ['R', -1]]) {
    const m = M(`arm${s}`), E = -f.arm, W = E - f.fore, limb = p => { const e = smooth(E + .045, E - .045, p.y), w = smooth(W + .02, W - .012, p.y), t = smooth(-.07, .035, p.y) * .75; return [[`arm${s}`, (1 - e) * (1 - t)], [`fore${s}`, e * (1 - w)], [`hand${s}`, e * w], ['chest', (1 - e) * t]]; };
    const armRings = g => [{ y: .034, x: -d * .034, rx: .012 * A + g * .6, rf: .024 * A + g }, { y: .02, x: -d * .02, rx: .03 * A + g * .8, rf: .04 * A + g }, { y: -.012, x: -d * .006, rx: .0415 * A + g, rf: .048 * A + g }, { y: -.065, rx: .042 * A + g, rf: .047 * A + g }, { y: E * .6, rx: .037 * A + g, rf: .041 * A + g }, { y: E, z: -.003, rx: .033 * A + g, rf: .034 * A + g }, { y: E - f.fore * .28, rx: .034 * A + g, rf: .036 * A + g }, { y: E - f.fore * .7, rx: .026 * A + g, rf: .027 * A + g }, { y: W - .004, rx: .0195 * A + g, rf: .024 * A + g }];
    b.loft(armRings(0).slice(look.top === 'tee' ? 3 : 5), { seg: 16, rows: 24, color: skin, weights: limb, matrix: m });
    const sleeve = (g, cut, colour, amp) => { const all = armRings(g); all.splice(cut); b.loft([...all, { ...all.at(-1), y: all.at(-1).y - .004, rx: all.at(-1).rx - .005, rf: all.at(-1).rf - .005 }], { seg: 22, rows: 34, color: colour, weights: limb, matrix: m, bump: (a, v) => fold(amp, 30)(a, v) * smooth(.12, .4, v) }); };
    if (look.top === 'tee') sleeve(.011, 5, top, .0012);
    else {
      sleeve({ kurta: .009, shirt: .0115 }[look.top] || .0165, 9, top, .0034);
      const cuff = look.top === 'kurta' ? mix(top, '#ffffff', .22) : mix(top, '#15171a', .4);
      b.loft([{ y: W + .042, rx: .033 * A, rf: .037 * A }, { y: W + .03, rx: .0365 * A, rf: .041 * A }, { y: W + .004, rx: .034 * A, rf: .038 * A }, { y: W - .004, rx: .024 * A, rf: .029 * A }], { seg: 20, color: cuff, weights: limb, matrix: m });
    }
    hand(b, M(`hand${s}`), s, d, skin, shade, A);
    leg(b, M(`leg${s}`), s, d, look, f, { bottom, skin, broad });
    foot(b, M(`foot${s}`), s, d, look, shoe, broad);
  }
  clothes(b, look, f, trunk, spineW, { top, inner, bottom, skin, broad });

  // Ears
  HEAD.makeTranslation(0, f.chin, .008);
  for (const d of [-1, 1]) {
    const rot = new THREE.Matrix4().makeRotationY(d * .42).setPosition(d * .0735, .088, -.008);
    b.loft([{ y: .03, rx: .002, rf: .005, rb: .009 }, { y: .025, rx: .006, rf: .009, rb: .019 }, { y: .006, rx: .0075, rf: .008, rb: .021 }, { y: -.016, rx: .006, rf: .006, rb: .012 }, { y: -.026, rx: .002, rf: .003, rb: .004 }], { seg: 12, color: p => mix(skin, shade, p.z > -.006 ? .45 : .1), weights: 'head', matrix: HEAD.clone().multiply(rot) });
  }
  extras(b, look, f, M);
  return b.merge();
}

function hand(b, m, s, d, skin, shade, A) {
  const w = `hand${s}`, K = A > 1 ? 1.1 : 1; // the palm faces the thigh, so the hand is thin from side to side
  b.loft([{ y: .012, rx: .018 * K, rf: .022 * K }, { y: -.012, rx: .0165 * K, rf: .028 * K, rb: .026 * K, n: 2.3 }, { y: -.045, rx: .0155 * K, rf: .037 * K, rb: .034 * K, n: 2.6 }, { y: -.074, rx: .013 * K, rf: .037 * K, rb: .034 * K, n: 2.7 }, { y: -.082, rx: .008 * K, rf: .031 * K, rb: .029 * K, n: 2.5 }], { seg: 16, color: skin, weights: w, matrix: m });
  [[.0265, .06], [.0085, .068], [-.0095, .064], [-.0265, .05]].forEach(([z, l], i) => b.strand([V(0, -.068, z), V(-d * .003, -.08 - l * .35, z * 1.03), V(-d * .013, -.08 - l * .72, z * .98), V(-d * .028, -.08 - l * .95, z * .92)].map(p => p.multiplyScalar(K)), { width: .0175 * K, depth: .0165 * K, out: (p, o) => o.set(d, 0, 0), rows: 7, taper: t => 1 - .22 * t - smooth(.86, 1, t) * .45, color: p => mix(skin, shade, smooth(-.12, -.15, p.y) * .25), weights: w, matrix: m }));
  b.strand([V(0, -.018, .018), V(-d * .008, -.04, .041), V(-d * .016, -.068, .05), V(-d * .022, -.086, .048)].map(p => p.multiplyScalar(K)), { width: .021 * K, depth: .019 * K, out: (p, o) => o.set(d, 0, .4), rows: 7, taper: t => 1 - .25 * t - smooth(.85, 1, t) * .45, color: skin, weights: w, matrix: m });
}

function leg(b, m, s, d, look, f, { bottom, skin, broad }) {
  const K = f.knee - f.hip, N = f.ankle - f.hip, L = broad ? 1.06 : 1;
  const w = p => { const k = smooth(K + .055, K - .055, p.y), a = smooth(N + .03, N - .02, p.y), h = smooth(-.06, .05, p.y) * .85; return [[`leg${s}`, (1 - k) * (1 - h)], [`shin${s}`, k * (1 - a)], [`foot${s}`, k * a], ['hips', (1 - k) * h]]; };
  b.loft([{ y: N + .12, z: -.012, rx: .032 * L, rf: .034 * L, rb: .04 }, { y: N + .04, z: -.008, rx: .026 * L, rf: .03, rb: .034 }, { y: N - .02, z: -.004, rx: .027 * L, rf: .034, rb: .034 }], { seg: 14, color: skin, weights: w, matrix: m });
  const wide = { jeans: [.012, .012, .014], joggers: [.02, .022, .016], chinos: [.015, .018, .02], skirt: [-.004, -.002, 0] }[look.bottom], [t, k, h] = wide, dark = mix(bottom, '#101114', .28);
  const rings = [{ y: .03, x: -d * .02, z: -.008, rx: .034 * L + t, rf: .05 + t, rb: .06 + t, n: 2.2 }, { y: -.03, x: -d * .01, z: -.006, rx: .056 * L + t, rf: .068 + t, rb: .078 + t, n: 2.2 }, { y: -.11, z: -.006, rx: .07 * L + t, rf: .078 + t, rb: .084 + t, n: 2.15 }, { y: K * .55, z: 0, rx: .059 * L + t, rf: .066 + t, rb: .064 + t }, { y: K + .02, z: .004, rx: .046 * L + k, rf: .05 + k, rb: .046 + k }, { y: K - .07, z: -.004, rx: .045 * L + k, rf: .043 + k, rb: .054 + k }, { y: K - .17, z: -.01, rx: .043 * L + k, rf: .04 + k, rb: .056 + k }, { y: N + .1, z: -.01, rx: .031 * L + h, rf: .034 + h, rb: .04 + h }, { y: N + .025, z: -.004, rx: .032 * L + h, rf: .037 + h, rb: .038 + h }];
  b.loft([...rings, { ...rings.at(-1), y: N + .02, rx: .026 * L + h * .6, rf: .03 + h * .6, rb: .032 + h * .6 }], {
    seg: 24, rows: 52, weights: w, matrix: m,
    color: p => { const a = Math.atan2(p.z, p.x * d); return look.bottom === 'jeans' && Math.abs(a) < .07 ? dark : look.bottom === 'joggers' && Math.abs(a) < .17 ? mix(bottom, '#ffffff', .35) : bottom; },
    bump: (a, v) => (fold(.0032, 34)(a, v)) * (smooth(.42, .5, v) * (1 - smooth(.5, .64, v)) + smooth(.82, .95, v) * 1.7 + .25),
  });
  if (look.bottom !== 'chinos' && look.bottom !== 'skirt') { const e = look.bottom === 'jeans' ? .017 : .008; b.loft([{ y: N + .062, z: -.007, rx: .031 * L + e, rf: .036 + e, rb: .04 + e }, { y: N + .055, z: -.006, rx: .034 * L + e, rf: .039 + e, rb: .042 + e }, { y: N + .022, z: -.004, rx: .034 * L + e, rf: .039 + e, rb: .041 + e }, { y: N + .016, z: -.004, rx: .029 * L + e, rf: .034 + e, rb: .036 + e }], { seg: 22, color: look.bottom === 'jeans' ? mix(bottom, '#ffffff', .16) : dark, weights: w, matrix: m }); }
}

function foot(b, m, s, d, look, shoe, broad) {
  const w = `foot${s}`, K = broad ? 1.08 : .97, along = new THREE.Matrix4().makeRotationX(FRONT), at = m.clone().multiply(along), H = -.088; // lofted from heel to toe
  const boot = look.shoes === 'boots', loaf = look.shoes === 'loafers', sole = boot ? '#2a2522' : loaf ? '#3a2a22' : '#ece7dc', sh = boot ? .026 : loaf ? .012 : .021;
  // In this turned space y runs along the foot, and front/back depth become down/up.
  const up = (y, rx, h, n = 2.4) => ({ y: y * K, z: -H - sh, rx: rx * K, rf: .004, rb: h, n });
  b.loft([up(-.068, .012, .03), up(-.06, .029, .06), up(-.035, .036, boot ? .088 : .074), up(.005, .037, boot ? .096 : .08), up(.05, .039, boot ? .078 : .066), up(.095, .046, .053), up(.135, .044, .046), up(.163, .031, .038), up(.176, .012, .02)], { seg: 24, rows: 30, weights: w, matrix: at, color: p => { const y = p.y / K, h = -H - p.z; return boot ? shoe : loaf ? (y > .06 && y < .085 ? mix(shoe, '#000', .35) : shoe) : y > .128 || y < -.045 ? mix(shoe, '#6d6a64', .32) : h > .04 && Math.abs(p.x) > .02 && y > .01 && y < .06 ? mix(shoe, '#33363b', .75) : shoe; } });
  const pad = (y, rx, g = 0) => ({ y: y * K, z: -H - sh / 2, rx: rx * K, rf: sh / 2 + g, rb: sh / 2, n: 3.2 });
  b.loft([pad(-.072, .015), pad(-.066, .033), pad(-.03, .041), pad(.03, .04), pad(.095, .05), pad(.14, .047), pad(.17, .032), pad(.184, .012)], { seg: 20, rows: 24, color: sole, weights: w, matrix: at });
  const c = boot ? .075 : .022; // collar round the ankle
  if (!loaf) b.loft([{ y: c, z: -.006, rx: .034 * K, rf: .038, rb: .04 }, { y: c - .008, z: -.006, rx: .039 * K, rf: .044, rb: .045 }, { y: -.02, z: -.002, rx: .038 * K, rf: .046, rb: .042 }, { y: -.04, z: .004, rx: .035 * K, rf: .05, rb: .046 }], { seg: 20, color: boot ? shoe : mix(shoe, '#33363b', .45), weights: p => { const a = smooth(.0, .06, p.y); return [[w, 1 - a], [`shin${s}`, a]]; }, matrix: m });
  if (!loaf) for (let i = 0; i < 4; i++) { const z = (.018 + i * .017) * K, y = H + sh + (boot ? .088 : .074) - i * .0075; b.strand([V(-.017, y - .007, z), V(0, y + .003, z + .003), V(.017, y - .007, z)], { width: .0055, depth: .004, out: (p, o) => o.set(0, 1, .3), rows: 6, taper: () => 1, color: boot ? '#2a2522' : '#f6f2ea', weights: w, matrix: m }); }
}

function clothes(b, look, f, trunk, w, { top, inner, bottom, skin, broad }) {
  const H = f.hip, dark = mix(top, '#15171a', .4), light = mix(top, '#ffffff', .14), kind = look.top;
  // Seat of the trousers and a belt line, under every top.
  b.loft(trunk(.003).slice(-3).concat([{ y: H - .125, z: -.004, rx: (broad ? .142 : .148) * f.sx, rf: .092, rb: .106, n: 2.5 }, { y: H - .15, z: -.004, rx: .06, rf: .05, rb: .06 }]), { seg: 30, rows: 18, color: p => p.y > H + .02 && p.y < H + .055 ? '#2a2320' : bottom, weights: p => { const v = w(p); return v; } });
  if (look.bottom === 'skirt') { // full length and gathered. The front and back follow whichever leg is on that side.
    const K = f.knee, up = { z: -.004, n: 2.4 }, r = [{ ...up, y: H + .04, rx: (broad ? .124 : .128) * f.sx, rf: .094, rb: .097 }, { ...up, y: H - .06, rx: (broad ? .152 : .16) * f.sx, rf: .1, rb: .116 }, { ...up, y: H - .22, rx: .188 * f.sx, rf: .13, rb: .146 }, { ...up, y: K, rx: .212, rf: .16, rb: .176 }, { ...up, y: f.ankle + .09, rx: .238, rf: .196, rb: .206 }];
    b.loft(r, { seg: 48, rows: 40, caps: false, color: p => p.y < f.ankle + .125 && p.y > f.ankle + .108 ? mix(bottom, '#ffffff', .4) : p.y > H + .02 ? mix(bottom, '#15171a', .3) : bottom, bump: (a, v) => .009 * Math.sin(a * 17) * smooth(.24, .75, v), weights: p => { const l = smooth(H - .02, H - .28, p.y), k = smooth(-.13, .13, p.x), s = smooth(H - .28, K - .25, p.y) * .8; return l < 1 ? [['hips', 1 - l], ['legL', l * k], ['legR', l * (1 - k)]] : [['legL', k * (1 - s)], ['legR', (1 - k) * (1 - s)], ['shinL', k * s], ['shinR', (1 - k) * s]]; } }); // a point can follow four bones at most
  }
  const shirt = (g, colour, low, neckline = .012, amp = .0016) => { const r = trunk(g, low); r[0] = { ...r[0], y: r[1].y + neckline, rx: r[1].rx * .8, rf: r[1].rf * .92, rb: r[1].rb * .92 }; b.loft([...r, { ...r.at(-1), y: low - .004, rx: r.at(-1).rx - .012, rf: r.at(-1).rf - .012, rb: r.at(-1).rb - .012 }], { seg: 36, rows: 44, color: colour, weights: w, bump: (a, v) => fold(amp, 22)(a, v) * smooth(.4, .7, v) }); };
  const ribbon = (y, z, rx, rf, rb, h, colour, tilt = 0) => b.loft([{ y: y + h, z, rx: rx - .004, rf: rf - .004, rb: rb - .004 }, { y: y + h * .8, z, rx, rf, rb }, { y, z, rx: rx + .003, rf: rf + .004, rb: rb + .003 }, { y: y - h * .2, z, rx: rx - .004, rf: rf - .003, rb: rb - .004 }], { seg: 30, color: colour, weights: 'chest', matrix: new THREE.Matrix4().makeTranslation(0, y, 0).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeTranslation(0, -y, 0)) });
  if (kind === 'tee') { shirt(.013, p => p.y < H - .05 ? dark : top, H - .062); ribbon(f.neck - .02, -.004, .07 * f.sx, .06, .058, .014, dark, .28); }
  if (kind === 'shirt') { // buttons down the front, a soft collar, and the tail worn out
    const front = trunk(.0155, H - .1), at = y => { let v = 0; while (v < 1 && ringAt(front, v).y > y) v += .01; const r = ringAt(front, v); return r.z + r.rf; };
    shirt(.0155, p => p.z > 0 && Math.abs(p.x) < .014 ? light : top, H - .1, .012, .0026); for (let i = 0; i < 6; i++) button(b, 0, f.shoulder - .06 - i * .066, at(f.shoulder - .06 - i * .066) - .002, '#efe8da');
    b.loft([{ y: f.neck + .03, z: -.014, rx: .06 * f.sx, rf: .054, rb: .054 }, { y: f.neck + .022, z: -.014, rx: .067 * f.sx, rf: .062, rb: .06 }, { y: f.neck - .02, z: -.012, rx: .094 * f.sx, rf: .088, rb: .072 }], { seg: 30, from: FRONT + .3, to: FRONT + Math.PI * 2 - .3, color: light, weights: 'chest' });
  }
  if (kind === 'kurta') {
    const flap = trunk(.015, H - .1); flap[flap.length - 1] = { ...flap.at(-1), rx: .176 * f.sx, rf: .122, rb: .134 }; flap.push({ y: H - .24, z: -.004, rx: .186 * f.sx, rf: .13, rb: .142, n: 2.5 }, { y: H - .33, z: -.004, rx: .194 * f.sx, rf: .138, rb: .15, n: 2.5 });
    flap[0] = { ...flap[0], y: flap[1].y + .01, rx: flap[1].rx * .8, rf: flap[1].rf * .9, rb: flap[1].rb * .9 };
    b.loft(flap, { seg: 40, rows: 50, caps: false, color: p => p.y < H - .305 ? light : Math.abs(p.x) < .017 && p.z > 0 && p.y > f.chest - .02 ? light : top, weights: p => { const l = smooth(H - .04, H - .33, p.y) * .62, k = smooth(-.05, .05, p.x), q = w(p); return [['hips', q[0][1] * (1 - l)], q[1][1] + q[2][1] > .01 ? ['chest', q[1][1] + q[2][1]] : ['legL', q[0][1] * l * k], ['legR', q[1][1] + q[2][1] > .01 ? 0 : q[0][1] * l * (1 - k)]]; }, bump: (a, v) => fold(.004, 8)(a, v) * smooth(.55, .9, v) });
    ribbon(f.neck - .018, -.006, .062 * f.sx, .056, .056, .034, light, .2);
    for (let i = 0; i < 4; i++) button(b, 0, f.chest + .15 - i * .045, (broad ? .124 : .134) - Math.abs(i - 1) * .004, '#e9dcc0');
  }
  if (kind === 'hoodie') {
    shirt(.026, top, H - .06, .012, .0042);
    const hem = trunk(.03, H - .07); b.loft([{ ...hem.at(-1), y: H - .045, rx: hem.at(-1).rx + .004 }, { ...hem.at(-1), y: H - .06 }, { ...hem.at(-1), y: H - .092 }, { ...hem.at(-1), y: H - .098, rx: hem.at(-1).rx - .01 }], { seg: 34, color: dark, weights: w });
    // Hood lying on the back, and the thick edge round the neck
    b.loft([{ y: f.neck + .05, z: -.045, rx: .078 * f.sx, rf: .05, rb: .05 }, { y: f.neck + .036, z: -.05, rx: .1 * f.sx, rf: .092, rb: .07 }, { y: f.neck - .01, z: -.05, rx: .115 * f.sx, rf: .115, rb: .09, n: 2.2 }, { y: f.neck - .07, z: -.07, rx: .108 * f.sx, rf: .06, rb: .085 }, { y: f.neck - .14, z: -.085, rx: .06 * f.sx, rf: .03, rb: .045 }], { seg: 32, rows: 22, color: p => p.y > f.neck + .03 ? dark : top, weights: 'chest', bump: fold(.003, 12) });
    for (const d of [-1, 1]) b.strand([V(d * .032, f.neck - .012, .07), V(d * .036, f.neck - .06, .108), V(d * .034, f.chest + .1, .15), V(d * .036, f.chest + .055, .15)], { width: .008, depth: .007, out: (p, o) => o.set(0, 0, 1), rows: 12, taper: () => 1, color: '#e9e4d8', weights: 'chest' });
    b.loft([{ y: H + .125, z: .1, rx: .07, rf: .03, rb: .02, n: 4 }, { y: H + .115, z: .1, rx: .078, rf: .035, rb: .02, n: 4 }, { y: H + .03, z: .102, rx: .112, rf: .03, rb: .02, n: 4 }, { y: H + .02, z: .1, rx: .1, rf: .02, rb: .02, n: 4 }], { seg: 24, color: light, weights: w });
  }
  if (kind === 'jacket') {
    shirt(.01, inner, H - .045); ribbon(f.neck - .022, -.004, .068 * f.sx, .058, .057, .013, mix(inner, '#000', .25), .28);
    const g = trunk(.027, H - .035), gap = v => .2 + .1 * smooth(.2, 0, v) + .1 * smooth(.6, 1, v); g[0] = { ...g[0], y: g[1].y + .02, rx: g[1].rx * .84, rf: g[1].rf, rb: g[1].rb * .95 };
    for (const d of [0, 1]) { // two halves that meet at the back and stay open in front
      const seg = 30, rows = 44, from = d ? -FRONT : FRONT, to = d ? FRONT : FRONT * 3;
      b.loft(g, { seg, rows, from: d ? from : from + .3, to: d ? to - .3 : to, weights: w, bump: (a, v) => fold(.0036, 20)(a, v) * smooth(.3, .6, v),
        color: p => { const q = Math.abs(Math.atan2(p.x, p.z)); return p.z > 0 && q < .36 && Math.abs(p.x) < .062 ? light : p.y > f.shoulder - .075 && p.y < f.shoulder - .066 ? dark : top; } });
    }
    const hem = g.at(-1); for (const d of [0, 1]) b.loft([{ ...hem, y: H - .028, rx: hem.rx + .004, rf: hem.rf + .004, rb: hem.rb + .004 }, { ...hem, y: H - .04, rx: hem.rx + .001 }, { ...hem, y: H - .082, rx: hem.rx - .008, rf: hem.rf - .006, rb: hem.rb - .008 }], { seg: 26, from: d ? -FRONT : FRONT + .3, to: d ? FRONT - .3 : FRONT * 3, color: p => Math.sin(Math.atan2(p.z, p.x) * 60) > .5 ? dark : mix(dark, '#000', .2), weights: w });
    // Stand collar, open at the throat
    b.loft([{ y: f.neck + .026, z: -.014, rx: .067 * f.sx, rf: .058, rb: .054 }, { y: f.neck + .014, z: -.014, rx: .073 * f.sx, rf: .066, rb: .06 }, { y: f.neck - .03, z: -.012, rx: .094 * f.sx, rf: .086, rb: .074 }], { seg: 30, from: FRONT + .42, to: FRONT + Math.PI * 2 - .42, color: dark, weights: 'chest' });
    const on = (x, y) => { let v = 0; while (v < 1 && ringAt(g, v).y > y) v += .01; const r = ringAt(g, v); return V(x, y, r.z + r.rf * Math.max(0, 1 - Math.abs((x - r.x) / r.rx) ** r.n) ** (1 / r.n) + .001); };
    for (const d of [-1, 1]) b.strand([on(d * .085, H + .12), on(d * .1, H + .08), on(d * .112, H + .035)], { width: .009, depth: .006, out: (p, o) => o.set(d * .4, 0, 1), rows: 6, taper: () => 1, color: dark, weights: w });
  }
}
const button = (b, x, y, z, color) => b.loft([{ y: 0, rx: .001 }, { y: .001, rx: .0055 }, { y: .004, rx: .0055 }, { y: .005, rx: .001 }], { seg: 10, rows: 6, color, weights: 'chest', matrix: new THREE.Matrix4().makeRotationX(FRONT).setPosition(x, y, z) });

function extras(b, look, f, M) {
  const on = e => look.extras.includes(e), at = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(HEAD), flatOut = (p, o) => o.set(0, 0, 1);
  if (on('earrings')) for (const d of [-1, 1]) { const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; pts.push(at(d * .0785, .046 + Math.cos(a) * .017, -.006 + Math.sin(a) * .017)); } b.strand(pts, { width: .0042, depth: .0042, out: (p, o) => o.set(d, 0, 0), rows: 20, taper: () => 1, color: '#c99a3e', weights: 'head' }); }
  if (on('glasses')) {
    for (const d of [-1, 1]) {
      const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, e = v => Math.sign(v) * Math.abs(v) ** .7; pts.push(at(d * .0345 + e(Math.cos(a)) * .0255, .098 + e(Math.sin(a)) * .02, .0905 - Math.abs(d * .0345 + Math.cos(a) * .0255) * .17)); }
      b.strand(pts, { width: .0034, depth: .0044, out: flatOut, rows: 32, taper: () => 1, color: '#1d1b1c', weights: 'head' });
      b.strand([at(d * .06, .103, .081), at(d * .074, .102, .05), at(d * .0775, .1, .0), at(d * .077, .088, -.018)], { width: .004, depth: .003, out: (p, o) => o.set(d, 0, 0), rows: 10, taper: () => 1, color: '#1d1b1c', weights: 'head' });
    }
    b.strand([at(-.01, .102, .09), at(0, .105, .0945), at(.01, .102, .09)], { width: .0034, out: flatOut, rows: 6, taper: () => 1, color: '#1d1b1c', weights: 'head' });
  }
  if (on('headphones')) { // resting round the neck
    const y = f.neck + .006, pts = []; for (let i = 0; i <= 12; i++) { const a = -FRONT * .2 - i / 12 * Math.PI * .95 * 1.18; pts.push(V(Math.cos(a) * .092, y + .012, -.012 + Math.sin(a) * .085)); }
    b.strand(pts, { width: .014, depth: .01, out: (p, o) => o.set(p.x, 0, p.z), rows: 24, taper: () => 1, color: '#d8d2c6', weights: 'chest' });
    for (const d of [-1, 1]) b.loft([{ y: 0, rx: .018 }, { y: .004, rx: .03 }, { y: .02, rx: .031 }, { y: .027, rx: .02 }], { seg: 18, color: p => p.y > .012 ? '#4d5a66' : '#26282c', weights: 'chest', matrix: new THREE.Matrix4().makeRotationX(FRONT * .8).setPosition(d * .076, y - .008, .062) });
  }
  if (on('dupatta')) { // across the front, over both shoulders, with the ends hanging behind
    const g = .02, y = f.shoulder, pts = [V(-.1 * f.sx, f.chest - .28, -.155), V(-.115 * f.sx, f.chest, -.15), V(-.125 * f.sx, y - .04, -.115 - g), V(-.108 * f.sx, y + .035, -.012), V(-.085 * f.sx, y - .06, .108 + g), V(0, y - .135, .137 + g), V(.085 * f.sx, y - .06, .108 + g), V(.108 * f.sx, y + .035, -.012), V(.125 * f.sx, y - .04, -.115 - g), V(.115 * f.sx, f.chest, -.15), V(.1 * f.sx, f.chest - .28, -.155)];
    const cloth = CLOTH[look.shoeColour === look.topColour ? 'ochre' : look.shoeColour], hem = mix(cloth, '#f2dfae', .6); b.strand(pts, { width: .1, depth: .02, seg: 8, out: (p, o) => o.set(p.x * .7, p.y > y ? 1 : .15, p.z + .015).normalize(), rows: 60, taper: () => 1, color: p => p.y < f.chest - .235 && p.z < 0 ? hem : cloth, weights: p => { const q = smooth(f.chest - .16, f.chest - .02, p.y); return [['chest', q], ['spine', 1 - q]]; } });
  }
  if (on('cap')) {
    const c = CLOTH[look.topColour === 'charcoal' ? 'rust' : 'charcoal'], G = HEAD.clone(), wide = look.hair === 'buzz' || look.hair === 'crop' ? 0 : .008; b.loft([{ y: .262 + wide, z: -.01, rx: .012 }, { y: .258 + wide, z: -.01, rx: .045, rf: .05, rb: .05 }, { y: .235 + wide, z: -.01, rx: .083 + wide, rf: .092 + wide, rb: .092 + wide }, { y: .19, z: -.01, rx: .098 + wide, rf: .108 + wide, rb: .108 + wide }, { y: .166, z: -.01, rx: .1 + wide, rf: .11 + wide, rb: .11 + wide }, { y: .163, z: -.01, rx: .094 + wide, rf: .104 + wide, rb: .104 + wide }], { seg: 30, rows: 18, color: p => p.y < .175 ? mix(c, '#000', .3) : c, weights: 'head', matrix: G });
    b.loft([{ y: .172, z: .055, rx: .088, rf: .115, rb: .01, n: 2.2 }, { y: .168, z: .055, rx: .092, rf: .12, rb: .01, n: 2.2 }, { y: .16, z: .055, rx: .088, rf: .115, rb: .01, n: 2.2 }], { seg: 28, color: mix(c, '#000', .15), weights: 'head', matrix: G });
  }
  if (on('watch')) { const m = M('handL'), k = f.sx; b.loft([{ y: .034, rx: .026 * k, rf: .03 * k }, { y: .032, rx: .028 * k, rf: .032 * k }, { y: .016, rx: .028 * k, rf: .032 * k }, { y: .014, rx: .026 * k, rf: .03 * k }], { seg: 18, color: '#2a2320', weights: 'foreL', matrix: m }); b.loft([{ y: 0, rx: .017 }, { y: .006, rx: .017 }, { y: .007, rx: .001 }], { seg: 14, color: p => p.y > .005 ? '#e8e0cc' : '#b98a3c', weights: 'foreL', matrix: m.clone().multiply(new THREE.Matrix4().makeRotationZ(-FRONT).setPosition(.027 * k, .025, 0)) }); }
  if (on('backpack')) {
    const y = f.chest + .06; b.loft([{ y: y + .16, z: -.19, rx: .06, rf: .03, rb: .03, n: 3 }, { y: y + .145, z: -.185, rx: .115, rf: .06, rb: .055, n: 3.4 }, { y: y + .02, z: -.19, rx: .135, rf: .072, rb: .085, n: 3.6 }, { y: y - .15, z: -.185, rx: .13, rf: .07, rb: .09, n: 3.6 }, { y: y - .18, z: -.18, rx: .09, rf: .05, rb: .05, n: 3 }], { seg: 30, rows: 24, color: p => p.y > y + .055 && p.y < y + .066 ? '#c8b48c' : p.z < -.262 && p.y < y - .02 ? '#4e5140' : '#5b5d49', weights: 'chest' });
    for (const d of [-1, 1]) b.strand([V(d * .075, y + .13, -.13), V(d * .09, f.shoulder + .038, -.02), V(d * .1, f.shoulder - .02, .098), V(d * .115, f.chest + .06, .128), V(d * .15, f.chest - .03, .05), V(d * .12, y - .13, -.13)], { width: .036, depth: .012, out: (p, o) => o.set(p.x * .6, p.y > f.shoulder ? 1 : .1, p.z + .02), rows: 26, taper: () => 1, color: '#46483a', weights: p => { const q = smooth(f.chest - .1, f.chest, p.y); return [['chest', q], ['spine', 1 - q]]; } });
  }
}

export class Character {
  constructor(look, { iris = ['#4a2c1c', '#b07a45'], mark = false, detail = 1, build = {} } = {}) {
    this.group = new THREE.Group(); this.options = { iris, mark }; this.detail = detail; this.build = build; this.speed = 0; this.dress(look);
  }
  dress(look) {
    const keep = this.look?.innerColour, l = this.look = { ...cleanLook(look), innerColour: look.innerColour || keep }, f = this.frame = frameOf(l.body, this.build);
    this.#clear();
    const B = this.bones = skeleton(f), bones = Object.values(B), sk = this.skeleton = new THREE.Skeleton(bones), [skin, shade] = SKINS[l.skin], colours = HAIR_COLOURS[l.hairColour], meshes = [];
    this.face = new Face({ skin, shade, broad: l.body === 'b', browColour: colours[0], shape: faceOf({ ...l, face: look.face }), ...this.options });
    const mesh = (g, m, line) => { for (const mat of [m, line]) { if (!mat) continue; const k = new THREE.SkinnedMesh(g, mat); k.bind(sk, new THREE.Matrix4()); k.castShadow = mat === m; k.receiveShadow = mat === m; k.frustumCulled = false; meshes.push(k); this.group.add(k); } };
    this.group.add(B.hips);
    mesh(build(l, B, f, this.detail), toon(), OUT);
    const h = headMesh(l.body === 'b'), hb = new SkinBuilder(bones), uv = []; for (let i = 0; i < h.uv.length; i += 2) uv.push(...faceUV(h.uv[i], h.uv[i + 1]));
    // Shade the face as one gentle curve, so light never cuts across it.
    hb.add(h.pos, h.idx, { color: '#ffffff', weights: 'head', matrix: HEAD, uv, normal: (v, i) => { const z = h.pos[i * 3 + 2]; if (z > .02) { v.lerp(new THREE.Vector3(h.pos[i * 3] * 5, .12, 1).normalize(), .72).normalize(); } } });
    mesh(hb.merge(), toon({ map: this.face.texture }), OUT);
    const hair = new SkinBuilder(bones, this.detail); addHair(hair, l.hair, colours, f); mesh(hair.merge(), toon(), OUT_HAIR);
    this.meshes = meshes; this.motion = new Motion(this); this.ready = this.face.ready;
  }
  #clear() { if (!this.meshes) return; for (const m of this.meshes) { m.geometry.dispose(); if (!m.material.isMeshBasicMaterial) m.material.dispose(); this.group.remove(m); } this.group.remove(this.bones.hips); this.skeleton.dispose(); this.face.dispose(); }
  dispose() { this.#clear(); this.meshes = null; } // for someone who has left for good
  update(dt, t, state) { this.motion.update(dt, t, state); this.face.update(t, state.loud); }
}
