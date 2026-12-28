// Every surface in the city. The pictures are painted here on canvases; no image files are loaded.
import * as THREE from 'three';
import { seeded } from './kit.js';
import { aged, reliefOf, wetness } from './surface.js';

export const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
export const texture = (c, metres, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (metres) t.repeat.set(1 / metres[0], 1 / metres[1]); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const speckle = (g, w, h, r, n, light, dark, size = 1.6, a = .1) => { for (let i = 0; i < n; i++) { g.fillStyle = r() > .5 ? light : dark; g.globalAlpha = r() * a; const s = r() * size + .4; g.fillRect(r() * w, r() * h, s, s); } g.globalAlpha = 1; };
const grey = v => `rgb(${v},${v},${v})`;

function brick(g, w, h) { const r = seeded(5); g.fillStyle = grey(176); g.fillRect(0, 0, w, h); const rows = 12, cols = 4, bh = h / rows, bw = w / cols; for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) { g.fillStyle = grey(205 + Math.floor(r() * 46)); g.fillRect((i + (j % 2) * .5) * bw + 2, j * bh + 2, bw - 4, bh - 4); } speckle(g, w, h, r, 9000, '#fff', '#555'); }
// Long shallow arcs, left by the hand that spread it.
function trowel(g, w, h, r) { g.lineCap = 'round'; for (let i = 0; i < 130; i++) { const x = r() * w, y = r() * h, s = 30 + r() * 60, a = r() * 6.28; g.strokeStyle = r() > .5 ? '#fff' : '#a9a6a0'; g.globalAlpha = .05 + r() * .09; g.lineWidth = 1 + r() * 5; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.beginPath(); g.arc(x + ox, y + oy, s, a, a + .5 + r() * .5); g.stroke(); } } g.globalAlpha = 1; }
function plaster(g, w, h) { const r = seeded(9); g.fillStyle = grey(236); g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, s = 30 + r() * 90, q = g.createRadialGradient(x, y, 0, x, y, s); const d = r() > .5; q.addColorStop(0, d ? 'rgba(150,146,140,.1)' : 'rgba(255,255,255,.14)'); q.addColorStop(1, 'rgba(200,200,200,0)'); g.fillStyle = q; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.setTransform(1, 0, 0, 1, ox, oy); g.fillRect(x - s, y - s, s * 2, s * 2); } g.setTransform(1, 0, 0, 1, 0, 0); } trowel(g, w, h, r); speckle(g, w, h, r, 16000, '#fff', '#777', 2, .16); }
function stone(g, w, h) { const r = seeded(12); g.fillStyle = grey(150); g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) { const v = 214 + Math.floor(r() * 34); g.fillStyle = grey(v); g.fillRect((i + (j % 2) * .5) * w / 2 + 1.5, j * h / 4 + 1.5, w / 2 - 3, h / 4 - 3); } speckle(g, w, h, r, 15000, '#fff', '#666', 2.4, .18); }
function paving(g, w, h) { const r = seeded(21); g.fillStyle = grey(120); g.fillRect(0, 0, w, h); const k = 4, s = w / k; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { g.fillStyle = grey(196 + Math.floor(r() * 44)); g.fillRect(i * s + 1.6, j * s + 1.6, s - 3.2, s - 3.2); } for (let i = 0; i < 9; i++) { g.fillStyle = grey(158); const x = Math.floor(r() * k) * s + (r() > .5 ? 2 : s - 2), y = Math.floor(r() * k) * s + (r() > .5 ? 2 : s - 2), c = 1.5 + r() * 4; g.beginPath(); for (let q = 0; q < 6; q++) g.lineTo(x + Math.cos(q) * c * (.5 + r()), y + Math.sin(q) * c * (.5 + r())); g.fill(); } speckle(g, w, h, r, 14000, '#fff', '#444', 2, .2); }
function asphalt(g, w, h) { const r = seeded(33); g.fillStyle = grey(208); g.fillRect(0, 0, w, h); speckle(g, w, h, r, 42000, '#fff', '#222', 2, .3); g.strokeStyle = 'rgba(40,40,42,.5)'; for (let i = 0; i < 5; i++) { let x = r() * w, y = r() * h; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 14; j++) g.lineTo(x += (r() - .5) * 34, y += r() * 18); g.stroke(); } }
// Glazed tiles, eight to a side, with pale grout that has gone grey in the corners.
function tiles(g, w, h) { const r = seeded(27), k = 8, s = w / k; g.fillStyle = grey(150); g.fillRect(0, 0, w, h); speckle(g, w, h, r, 6000, '#ddd', '#555', 3, .4); for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const v = 226 + Math.floor(r() * 22), x = i * s + 1.6, y = j * s + 1.6, q = g.createLinearGradient(x, y, x + s, y + s); q.addColorStop(0, grey(v + 6)); q.addColorStop(1, grey(v - 7)); g.fillStyle = q; g.beginPath(); g.roundRect(x, y, s - 3.2, s - 3.2, 3); g.fill(); } }
// Cloth, close up: threads over and under.
function weave(g, w, h) { const r = seeded(37), k = 32, s = w / k; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const over = (i + j) % 2, v = 214 + r() * 34, q = over ? g.createLinearGradient(i * s, 0, (i + 1) * s, 0) : g.createLinearGradient(0, j * s, 0, (j + 1) * s); q.addColorStop(0, grey(Math.floor(v * .74))); q.addColorStop(.5, grey(Math.floor(v))); q.addColorStop(1, grey(Math.floor(v * .74))); g.fillStyle = q; g.fillRect(i * s, j * s, s, s); } }
// Polished stone: flecks for granite, and veins that wander for marble.
function granite(g, w, h) { const r = seeded(45); g.fillStyle = grey(196); g.fillRect(0, 0, w, h); speckle(g, w, h, r, 26000, '#fff', '#111', 3.4, .6); }
function marble(g, w, h) { const r = seeded(47); g.fillStyle = grey(240); g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { let x = r() * w, y = r() * h, a = .7 + r() * .5; g.strokeStyle = r() > .4 ? '#8d8a86' : '#b8a68c'; g.globalAlpha = .1 + r() * .3; for (let q = 0; q < 60; q++) { g.lineWidth = .6 + r() * 2.6; g.beginPath(); g.moveTo(x, y); a += (r() - .5) * .5; const X = x + Math.cos(a) * 12, Y = y + Math.sin(a) * 12; g.lineTo(X, Y); g.stroke(); x = (X + w) % w; y = (Y + h) % h; } } g.globalAlpha = 1; }
function wood(g, w, h) { const r = seeded(41); for (let i = 0; i < 6; i++) { g.fillStyle = grey(190 + Math.floor(r() * 50)); g.fillRect(i * w / 6, 0, w / 6 - 2, h); g.globalAlpha = .2; for (let k = 0; k < 9; k++) { g.fillStyle = r() > .5 ? '#fff' : '#555'; g.fillRect((i + r()) * w / 6, 0, 1.2, h); } g.globalAlpha = 1; } }
function grass(g, w, h) { const r = seeded(52); g.fillStyle = grey(190); g.fillRect(0, 0, w, h); for (let i = 0; i < 15000; i++) { const x = r() * w, y = r() * h; g.strokeStyle = grey(130 + Math.floor(r() * 120)); g.globalAlpha = .5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 5, y - 3 - r() * 6); g.stroke(); } g.globalAlpha = 1; }

// Leaves on a clear background, for the tree crowns.
function leaves(g, w) { const r = seeded(63); g.clearRect(0, 0, w, w); for (let i = 0; i < 74; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * w * .4, x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d, s = w * (.045 + r() * .035); g.save(); g.translate(x, y); g.rotate(a + (r() - .5) * 2); g.fillStyle = grey(150 + Math.floor(r() * 105)); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .62, s, 0); g.quadraticCurveTo(0, s * .62, -s, 0); g.fill(); g.strokeStyle = 'rgba(70,70,70,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore(); } }

// Rooms seen through lit windows: 4 across, 2 down.
function rooms(g, w, h) {
  const r = seeded(71), tw = w / 4, th = h / 2;
  for (let k = 0; k < 8; k++) {
    g.save(); g.translate((k % 4) * tw, Math.floor(k / 4) * th); g.beginPath(); g.rect(0, 0, tw, th); g.clip();
    const cold = k === 5, q = g.createRadialGradient(tw * (.3 + r() * .4), th * .22, 4, tw * .5, th * .4, th * .95); q.addColorStop(0, cold ? '#e9efe8' : '#ffe9bf'); q.addColorStop(.4, cold ? '#aebdb8' : '#efb876'); q.addColorStop(1, cold ? '#50625f' : '#8a5230'); g.fillStyle = q; g.fillRect(0, 0, tw, th);
    g.fillStyle = 'rgba(70,40,26,.5)';
    if (k % 3 === 0) { for (let s = 0; s < 3; s++) { g.fillRect(tw * .55, th * (.35 + s * .17), tw * .36, 4); for (let b = 0; b < 7; b++) g.fillRect(tw * (.56 + b * .047), th * (.35 + s * .17) - 18 - r() * 12, tw * .034, 30); } }
    if (k % 3 === 1) { g.fillRect(tw * .1, th * .66, tw * .55, th * .34); g.fillRect(tw * .28, th * .34, tw * .24, th * .19); }
    if (k % 3 === 2) { g.beginPath(); g.moveTo(tw * .5, 0); g.lineTo(tw * .5, th * .2); g.lineTo(tw * .38, th * .32); g.lineTo(tw * .62, th * .32); g.lineTo(tw * .5, th * .2); g.fill(); }
    if (k === 2 || k === 7) { g.fillStyle = 'rgba(56,60,40,.75)'; for (let i = 0; i < 9; i++) { g.save(); g.translate(tw * .24, th * .98); g.rotate((i - 4) * .26); g.beginPath(); g.ellipse(0, -th * .24, tw * .035, th * .22, 0, 0, 7); g.fill(); g.restore(); } }
    if (k % 2 === 0) for (const s of [0, 1]) { const cw = tw * (.16 + r() * .14); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? 'rgba(236,206,164,.94)' : 'rgba(206,168,122,.94)'; g.fillRect(s ? tw - cw + i * cw / 6 : i * cw / 6, 0, cw / 6 + 1, th); } }
    g.restore();
  }
}

export const SIGNS = ['NILGIRI RESIDENCY', 'CHAI ADDA', 'KAGAZ BOOKS', 'DAILY KIRANA', 'THREAD & FIT', 'FIXIT ELECTRONICS', 'STUDIO NINE', 'CITY LIBRARY', 'NEEM PARK', 'SLOW COFFEE', 'WASH & FOLD', 'FRAME HOUSE', 'BLOOM FLORIST', 'NIGHT PHARMACY', 'UPAR CO-WORK', 'KAL KAR', 'SWAD DHABA', 'DUM FITNESS', 'RAJU CHAI', 'PANI PURI', 'TAAZA SABZI', 'AUTO STAND', 'NILGIRI LANE', 'STUDIO ROW', 'LIBRARY STREET', 'NEEM PARK ROAD', 'POSTER MAT LAGAO', 'PHONE ANDAR, KAAM BAHAR', 'EK EK KARKE', 'THALI  DOSA  CHAI', 'BAS PAANCH MINUTE', 'STUDY HALL',
  'MITHAI GHAR', 'BARTAN BHANDAR', 'CHASHMA POINT', 'MASTERJI TAILORS', 'PATANG STATIONERY', 'TAALA CHAABI', 'RANG HARDWARE', 'SUR MUSIC', 'CHAPPAL CORNER', 'NAANKHATAI BAKERY', 'COPY & PRINT', 'GHADI WALA', 'CYCLE DOCTOR', 'SAREE MAHAL', 'KULFI CORNER', 'KHILONA TOYS', 'MOBILE HOSPITAL', 'NEW LOOK SALON', 'MASALA MANDI', 'DIYA LIGHTS'];
const HINDI = { 'SWAD DHABA': 'स्वाद ढाबा', 'RAJU CHAI': 'राजू चाय', 'PANI PURI': 'पानी पूरी', 'TAAZA SABZI': 'ताज़ा सब्ज़ी', 'CHAI ADDA': 'चाय अड्डा', 'DAILY KIRANA': 'डेली किराना', 'AUTO STAND': 'ऑटो स्टैंड', 'NILGIRI LANE': 'नीलगिरि लेन', 'POSTER MAT LAGAO': 'पोस्टर मत लगाओ',
  'MITHAI GHAR': 'मिठाई घर', 'BARTAN BHANDAR': 'बर्तन भंडार', 'CHASHMA POINT': 'चश्मा पॉइंट', 'MASTERJI TAILORS': 'मास्टरजी टेलर्स', 'TAALA CHAABI': 'ताला चाबी', 'CHAPPAL CORNER': 'चप्पल कॉर्नर', 'GHADI WALA': 'घड़ीवाला', 'SAREE MAHAL': 'साड़ी महल', 'KULFI CORNER': 'कुल्फी कॉर्नर', 'MASALA MANDI': 'मसाला मंडी' };
const SIGN_LOOK = [['#3a3a38', '#ead9b8'], ['#5a2f24', '#f2dfc0'], ['#39443c', '#efe6d2'], ['#caa35e', '#2c2622'], ['#33383f', '#dcd6c8'], ['#2b3037', '#b9d0cc'], ['#1f2226', '#efe9dd'], ['#6b6458', '#f4ecdb'], ['#3b4634', '#e9e2c6'], ['#2d2a28', '#e6c79a'], ['#7b8781', '#f6f2e6'], ['#4a3a31', '#ecdcc2'], ['#5b6450', '#f3ecd8'], ['#2f4a44', '#e8f1e4'], ['#24282c', '#e8b98a'], ['#22252a', '#f0dcb8'], ['#6a2f22', '#f3dcae'], ['#23282b', '#d9c07a'], ['#7a4a2b', '#f4e6c8'], ['#34504a', '#f1e6cf'], ['#4c5a35', '#f0e8cc'], ['#2f3a33', '#e2c65c'], ['#2c3f4c', '#efe9dd'], ['#2c3f4c', '#efe9dd'], ['#2c3f4c', '#efe9dd'], ['#2c3f4c', '#efe9dd'], ['#c9bda5', '#7a3527'], ['#39443c', '#efe6d2'], ['#4d5a66', '#efe6d2'], ['#2a2624', '#f0d9a4'], ['#8a5a44', '#f4e8d2'], ['#3f3a33', '#efe0c2'],
  ['#7a2f2a', '#f6dfa8'], ['#33424a', '#dfe3e0'], ['#ece4d2', '#2f4a5a'], ['#4b3448', '#f0dcc4'], ['#2f5a63', '#f4e7b8'], ['#c08a32', '#231f1b'], ['#8c3b26', '#f3ead6'], ['#241f26', '#d9a862'], ['#5b6b3c', '#f4ead0'], ['#d9c39a', '#6b3322'], ['#e6e3da', '#2c3238'], ['#26343a', '#d8c089'], ['#b5532f', '#f7ecd6'], ['#6b2440', '#efc879'], ['#4f8078', '#f8f0dc'], ['#c99a3a', '#5a2a22'], ['#1f4350', '#e6efe9'], ['#2a2a2c', '#dba89a'], ['#9a4a1e', '#f8e3b0'], ['#33291f', '#f5cf7e']];
const ROWS = Math.ceil(SIGNS.length / 2), FONT = '"Mukta", "Avenir Next", "Segoe UI", "Nirmala UI", "Kohinoor Devanagari", Arial, sans-serif';
function signs(g, w, h) { SIGNS.forEach((s, i) => { const x = (i % 2) * w / 2, y = Math.floor(i / 2) * h / ROWS, cw = w / 2, ch = h / ROWS, hi = HINDI[s], fit = (text, z, at) => { do g.font = `600 ${z -= 2}px ${FONT}`; while (g.measureText(text).width > cw - 70); g.fillText(text, x + cw / 2, y + ch * at); }; g.fillStyle = SIGN_LOOK[i][0]; g.fillRect(x, y, cw, ch); g.strokeStyle = SIGN_LOOK[i][1]; g.globalAlpha = .35; g.lineWidth = 3; g.strokeRect(x + 9, y + 9, cw - 18, ch - 18); g.globalAlpha = 1; g.fillStyle = SIGN_LOOK[i][1]; g.textAlign = 'center'; g.textBaseline = 'middle'; if (hi) { fit(hi, 58, .4); fit(s, 34, .76); } else fit(s, 66, .53); }); }
export const signUV = name => { const i = SIGNS.indexOf(name), x = (i % 2) / 2, y = 1 - Math.floor(i / 2) / ROWS; return [x + .003, y - .976 / ROWS, x + .497, y - .024 / ROWS]; };
export const roomUV = k => { const x = (k % 4) / 4, y = 1 - Math.floor((k % 8) / 4) / 2; return [x + .004, y - .495, x + .246, y - .005]; };

// Distant towers: windows on a wall, some of them lit.
function tower(g, w, h) { const r = seeded(88); g.fillStyle = '#8f8c88'; g.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = 0; i < 12; i++) { const q = r(); g.fillStyle = q > .74 ? (q > .88 ? '#d9b98a' : '#a98f70') : '#74736f'; g.fillRect(i * w / 12 + 5, j * h / 16 + 7, w / 12 - 10, h / 16 - 13); } }

// Colour comes from the thing itself, so one material does for every shop front and every shelf.
export function materials(high = true) {
  const S = high ? 512 : 256, std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, ...o }), rain = wetness();
  // On a phone a surface is its picture. Elsewhere it also has a grain that catches the light, taken from the same picture.
  const pair = (draw, metres, relief) => { const c = canvas(S, S, draw), o = { map: texture(c, metres) }; if (high) { o.normalMap = texture(reliefOf(c, relief), metres, false); } return o; };
  const old = (m, o, plain = o) => aged(m, { ...(high ? o : { vary: plain.vary, grime: plain.grime }), rain });
  const time = { value: 0 };
  const leaf = std({ map: texture(canvas(256, 256, leaves)), alphaTest: .45, side: THREE.DoubleSide, roughness: .85, envMapIntensity: .5 });
  leaf.onBeforeCompile = s => {
    s.uniforms.uT = time;
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vec3 o = instanceMatrix[3].xyz;
#else
vec3 o = vec3(0.);
#endif
float sway = smoothstep(1.4, 5., position.y); transformed.x += sin(uT * .9 + o.x + position.y) * .05 * sway + sin(uT * 2.7 + position.x * 3. + o.z) * .016 * sway; transformed.z += cos(uT * .8 + o.z + position.x) * .04 * sway;`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  // A window's own colour picks how late its people stay up, so the city goes dark one flat at a time.
  const share = { value: 2 }, lit = new THREE.MeshBasicMaterial({ vertexColors: true, color: '#d9cdc0', map: texture(canvas(1024, 768, rooms)) }); lit.onBeforeCompile = s => { s.uniforms.uShare = share; s.fragmentShader = 'uniform float uShare;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .016, .024), smoothstep(uShare - .015, uShare + .015, fract(vColor.r * 91.7)));'); };
  return {
    time, share, rain,
    plaster: old(std(pair(plaster, [3, 3], 2.2)), { vary: .18, grime: .34, grain: .5, runs: .5, fallen: 1, cracks: .8, wet: 'wall' }), brick: old(std(pair(brick, [1, 1], 2.6)), { vary: .24, grime: .34, grain: .5, runs: .4, wet: 'wall' }), stone: old(std(pair(stone, [1.8, 1.8], 2.2)), { vary: .18, grime: .28, grain: .6, runs: .45, cracks: .4, wet: 'wall' }), trim: old(std({ roughness: .78 }), { vary: .06 }),
    ground: old(std({ ...pair(asphalt, [5, 5], 1.6), roughness: .86 }), { vary: .3, grain: .4, wet: 'ground' }), paving: old(std(pair(paving, [2, 2], 2)), { vary: .22, grain: .6, wet: 'ground' }), grass: old(std(pair(grass, [3, 3], 2.4)), { vary: .3 }),
    paint: old(std({ roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { vary: .3, wet: 'ground' }),
    wood: old(std({ ...pair(wood, [.9, .9], 1.5), roughness: .72 }), { vary: .16, grime: .1, grain: .7 }), metal: old(std({ roughness: .4, metalness: .6 }), { vary: .1, rust: .7, wet: 'wall' }), paintwork: std({ roughness: .2, metalness: .3, envMapIntensity: 1.35 }), rubber: std({ roughness: .7 }), cloth: old(std({ ...pair(weave, [.16, .16], 1.1), side: THREE.DoubleSide }), { vary: .08 }),
    tile: old(std({ ...pair(tiles, [1.2, 1.2], 1.6), roughness: .16 }), { vary: .05, grain: .9 }), granite: std({ map: texture(canvas(S, S, granite), [.7, .7]), roughness: .16 }), marble: std({ map: texture(canvas(S, S, marble), [1.6, 1.6]), roughness: .12 }), laminate: old(std({ ...pair(wood, [1.7, 1.7], .3), roughness: .34 }), { vary: .06, grain: .3 }),
    glass: std({ roughness: .08, metalness: .75, envMapIntensity: 1.25 }), lit, glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    sign: std({ map: texture(canvas(1024, 128 * ROWS, signs)), emissiveMap: texture(canvas(1024, 128 * ROWS, signs)), emissive: '#ffffff', emissiveIntensity: .42, roughness: .6 }),
    far: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#5f564e', map: texture(canvas(512, 512, tower), [36, 52]) }), leaf, pool: new THREE.MeshBasicMaterial({ vertexColors: true, map: texture(canvas(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#888'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); })), transparent: true, fog: false, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), bark: std({ roughness: 1 }),
  };
}
