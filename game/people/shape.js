// From the choices someone made to the measurements of one body: how much of each named shape, where every point ends up, and where the joints are.
export const PEOPLE = 'characters/char_base_v001.glb';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Each slider and the shape it moves, by name. A name the model does not have is reported by check(), never guessed.
const BODY = { neck: ['Body_Neck', 1.3], shoulders: ['Body_Shoulders', 1], chest: ['Body_Chest', 1], torso: ['Body_Torso', 1], waist: ['Body_Waist', 1], hips: ['Body_Hips', 1], armLength: ['Body_ArmLength', 1], arms: ['Body_UpperArms', 1.3], forearms: ['Body_Forearms', 1.2], legLength: ['Body_LegLength', .8], thighs: ['Body_Thighs', 1.3], calves: ['Body_Calves', 1.2] };
const FACE = { width: ['Face_Width', .8], forehead: ['Face_Forehead', .7], cheekbones: ['Face_Cheekbones', 1.3], cheeks: ['Face_Cheeks', 1.2], jaw: ['Face_Jaw', .9], chin: ['Face_Chin', .8], eyeSize: ['Face_EyeSize', 1.8], eyeTilt: ['Face_EyeTilt', 2], eyeGap: ['Face_EyeGap', 1.4], eyeHeight: ['Face_EyeHeight', 1.2], browHeight: ['Face_BrowHeight', .8], browTilt: ['Face_BrowTilt', .8], noseBridge: ['Face_NoseBridge', 1.8], noseWidth: ['Face_NoseWidth', 1.4], noseLength: ['Face_NoseLength', 1.2], noseTip: ['Face_NoseTip', 1], lipFull: ['Face_LipFull', 1.5], lipWidth: ['Face_LipWidth', 1.3], ears: ['Face_Ears', 1.2] };
const LIDS = { round: { Face_EyeOpen_Up: 1.3 }, hooded: { Face_Hooded: 1, Face_EyeOpen_Down: .4 }, monolid: { Face_Monolid: 1 }, narrow: { Face_EyeOpen_Down: 1.3 } };
// Six different faces to start from. The sliders work on top of whichever one is chosen.
export const FACES = [
  { Face_Oval: .5, Face_NoseBridge_Up: .4, Face_Caucasian: .4, Face_LipFull_Up: .4 },
  { Face_Round: .55, Face_Asian: .35, Face_EyeSize_Up: .8, Face_NoseWidth_Up: .3 },
  { Face_Diamond: .4, Face_African: .3, Face_LipFull_Up: .7, Face_Cheekbones_Up: .8 },
  { Face_Rectangular: .4, Face_NoseHump_Up: .7, Face_BrowHeight_Down: .3, Face_NoseLength_Up: .3, Face_Caucasian: .3 },
  { Face_Square: .4, Face_NoseWidth_Up: .6, Face_African: .15, Face_EyeGap_Up: .4, Face_LipWidth_Up: .3 },
  { Face_Triangular: .5, Face_EyeTilt_Up: .8, Face_NoseTip_Up: .4, Face_Asian: .2, Face_LipWidth_Up: .3 },
];
// The average the models start from is a tired one. These make it rested: a woman's face softer, a man's leaner.
const REST = { a: { Face_Jaw_Down: .55, Face_Width_Down: .35, Face_EyeSize_Up: .5, Face_LipFull_Up: .5, Face_NoseWidth_Down: .45, Face_NoseLength_Down: .3, Face_Cheeks_Up: .3, Face_BrowTilt_Up: .8, Face_BrowHeight_Up: .7 }, b: { Face_Width_Down: .35, Face_EyeSize_Up: .4, Face_Chin_Up: .15 } };

export function weightsOf(look, build = {}, base = 0, more = null) {
  const W = {}, add = (n, v) => { if (v) W[n] = (W[n] || 0) + v; }, man = look.body === 'b', K = man ? '_M' : '_F', S = look.shape || {}, F = look.features || {};
  const side = (n, v) => add(`${n}_${v > 0 ? 'Up' : 'Down'}`, Math.abs(v)), both = (n, v) => add(/^Face_(African|Asian|Caucasian)$/.test(n) ? n + K : n, v);
  if (man) { add('Body_Male', 1); side('Body_Shoulders', -.45); } const heavy = (S.weight || 0) + ((build.wide || 1) - 1) * 2.6, strong = (S.muscle || 0) + (man ? .1 : 0);
  add((heavy > 0 ? 'Body_Heavy' : 'Body_Light') + K, clamp(Math.abs(heavy), 0, 1.3)); add((strong > 0 ? 'Body_Strong' : 'Body_Soft') + K, clamp(Math.abs(strong), 0, 1));
  const tall = (S.height || 0) * .17 + ((build.tall || 1) - 1) * 1.65; add(tall > 0 ? 'Body_Tall' : 'Body_Short', Math.abs(tall) / (tall > 0 ? .721 : .368));
  if (build.old) add('Body_Old' + K, build.old);
  for (const [k, [n, g]] of Object.entries(BODY)) if (S[k]) side(n, S[k] * g); for (const [k, [n, g]] of Object.entries(FACE)) if (F[k]) side(n, F[k] * g); if (F.uneven) add('Face_Uneven', F.uneven);
  for (const o of [FACES[base % FACES.length], REST[man ? 'b' : 'a']]) for (const [n, v] of Object.entries(o)) both(n, v); for (const [n, v] of Object.entries(LIDS[look.eyeShape] || {})) add(n, v); for (const [n, v] of Object.entries(more || {})) both(n, v); return W;
}

// The body once, by point number: the parts of the file repeat a point wherever two pieces of texture meet.
export function prepare(m) {
  if (m.points) return m; const N = 1 + Math.max(...m.parts.map(p => p.vid.reduce((a, b) => Math.max(a, b), 0))), P = m.points = new Float32Array(N * 3), first = new Int32Array(N).fill(-1); m.shapes = {};
  for (const p of m.parts) for (let i = 0; i < p.count; i++) { const v = p.vid[i]; if (first[v] < 0) { first[v] = i; P.set(p.pos.subarray(i * 3, i * 3 + 3), v * 3); } }
  const seen = new Uint32Array(N); let turn = 0; for (const n of Object.keys(m.parts[0].shapes)) { turn++; const at = [], v = []; for (const p of m.parts) { const s = p.shapes[n]; for (let q = 0; q < s.at.length; q++) { const id = p.vid[s.at[q]]; if (seen[id] === turn) continue; seen[id] = turn; at.push(id); v.push(s.v[q * 3], s.v[q * 3 + 1], s.v[q * 3 + 2]); } } m.shapes[n] = { at: Uint16Array.from(at), v: Float32Array.from(v) }; }
  m.skin = m.parts.filter(p => p.name !== 'helper'); for (const p of m.parts) p.shapes = null; m.missing = check(m.shapes); if (m.missing.length) console.error('Shapes missing from the person model:', m.missing.join(', ')); return m;
}
export const check = shapes => { const want = new Set(['Body_Male', 'Body_Tall', 'Body_Short', 'Face_Uneven', 'Expr_BlinkL', 'Expr_BlinkR', 'Expr_MouthOpen']); for (const k of ['F', 'M']) for (const n of ['Heavy', 'Light', 'Strong', 'Soft', 'Old']) want.add(`Body_${n}_${k}`); for (const [n] of [...Object.values(BODY), ...Object.values(FACE)]) { want.add(`${n}_Up`); want.add(`${n}_Down`); } for (const o of [...FACES, ...Object.values(LIDS)]) for (const n in o) if (/^Face_(African|Asian|Caucasian)$/.test(n)) { want.add(`${n}_F`); want.add(`${n}_M`); } else want.add(n); return [...want].filter(n => !shapes[n]); };

export function pointsFor(m, W) { const P = m.points.slice(); for (const [n, w] of Object.entries(W)) { const s = m.shapes[n]; if (!s || !w) continue; for (let q = 0; q < s.at.length; q++) { const i = s.at[q] * 3; P[i] += s.v[q * 3] * w; P[i + 1] += s.v[q * 3 + 1] * w; P[i + 2] += s.v[q * 3 + 2] * w; } }
  const low = lowest(m, P); if (Math.abs(low) > 1e-5) for (let i = 1; i < P.length; i += 3) P[i] -= low; return P; }
const lowest = (m, P) => { let y = 9; const feet = m.joints.indexOf('footL'), toes = m.joints.indexOf('toeL'); m.sole ??= m.skin.flatMap(p => { const out = []; for (let i = 0; i < p.count; i++) if (p.joints[i * 4] === feet || p.joints[i * 4] === toes) out.push(p.vid[i]); return out; }); for (const v of m.sole) y = Math.min(y, P[v * 3 + 1]); return y; };
export const middle = (P, ids) => { const o = [0, 0, 0]; for (const i of ids) for (let k = 0; k < 3; k++) o[k] += P[i * 3 + k] / ids.length; return o; };

// Nobody in the street is exactly the same height or build.
export const someBuild = (r = Math.random) => ({ tall: .94 + r() * .12, wide: .94 + r() * .16 });
