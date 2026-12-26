// Aunty's body: which picture layers are showing, where she looks, and where the camera is.
// It never decides anything. machine.js says what to perform.
export const still = matchMedia('(prefers-reduced-motion: reduce)');
const W = 1671, H = 941, BASE = document.documentElement.dataset.aunty || '/aunty/';
const $ = s => document.querySelector(s);
const [FACES, EYES] = await Promise.all([`${BASE}faces.json`, 'art/eyes.json'].map(u => fetch(u).then(r => r.json())));
const her = $('#her'), depth = $('#depth'), plate = $('#plate'), layers = {};

function layer(name) {
  if (layers[name]) return layers[name];
  const eye = EYES[name], [x, y, w, h] = eye || FACES[name] || [0, 0, W, H];
  const img = Object.assign(new Image(), { src: `${eye ? 'art/' : BASE}${name}.webp`, alt: '' });
  img.className = eye ? 'eyes' : name.includes('-') ? 'mouth' : 'face';
  Object.assign(img.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  her.append(img);
  return layers[name] = img;
}
layer('neutral').classList.add('on', 'base');

let face = 'neutral', gaze = 'user', blinking = false;
// In the eyebrow picture her eyes already point at the file; in the others they point at you.
// The -look layer is the same picture with the iris moved the other way.
const looks = { eyebrow: 'user', scolding: 'file', neutral: 'file' };
function draw() {
  for (const [n, el] of Object.entries(layers)) if (el.className.includes('face') && n !== 'neutral') el.classList.toggle('on', n === face);
  for (const f of Object.keys(looks)) if (f === face || layers[`${f}-look`]) layer(`${f}-look`).classList.toggle('on', f === face && looks[f] === gaze);
  for (const [n, el] of Object.entries(layers)) if (n.endsWith('-blink')) el.classList.toggle('on', blinking && n === `${face}-blink`);
}
export function setFace(name, where = 'user') {
  her.classList.toggle('gone', !name);
  if (!name) return;
  if (name !== 'neutral') layer(name);
  if (EYES[`${name}-blink`]) layer(`${name}-blink`);
  if (name !== face) mouth('shut', name);
  face = name; gaze = where; draw();
}
export const look = where => { gaze = where; draw(); };
export const preload = names => names.forEach(n => { layer(n); for (const x of ['-half', '-open']) if (FACES[n + x]) layer(n + x); });

// A blink every few seconds, at a fixed uneven rhythm. She is alive, not random.
const RHYTHM = [3100, 4700, 2600, 5300]; let beat = 0;
(function blink() {
  setTimeout(() => {
    if (!still.matches && !document.hidden && EYES[`${face}-blink`]) { blinking = true; draw(); setTimeout(() => { blinking = false; draw(); }, 115); }
    blink();
  }, RHYTHM[beat++ % RHYTHM.length]);
})();

// Three mouth shapes: shut, half, open. The scolding picture is already open, so its spare layer is the shut one.
const MOUTHS = { scolding: { shut: 'scolding-half' }, laughing: {} };
let shape = '';
export function mouth(to, f = face) {
  if (to === shape && f === face) return;
  shape = to;
  const m = MOUTHS[f] || (FACES[`${f}-half`] ? { half: `${f}-half`, open: `${f}-open` } : {});
  if (m[to]) layer(m[to]);
  for (const [n, el] of Object.entries(layers)) if (el.className.includes('mouth')) el.classList.toggle('on', n === m[to]);
}
// Without sound her mouth follows the vowels of the caption, at reading speed. It is not lip sync.
let mouthing = 0;
export function mouthCaption(text) {
  const mine = ++mouthing;
  if (still.matches) return;
  const steps = (text.toLowerCase().match(/[aeiou]+|[.,!?…]+/g) || []).map(s => /[.,!?…]/.test(s) ? ['shut', 230] : [/a|o/.test(s) ? 'open' : 'half', s.length > 1 ? 150 : 105]);
  (function step(i) {
    if (mine !== mouthing) return;
    if (i >= steps.length * 2) return mouth('shut');
    const [to, ms] = steps[i >> 1];
    mouth(i % 2 ? 'shut' : to);
    setTimeout(step, i % 2 ? 45 : ms, i + 1);
  })(0);
}
export const hushMouth = () => { mouthing++; mouth('shut'); };

// --- the camera ---------------------------------------------------------------
// zoom, the point of the photo to frame, and how far across the screen it goes. Up and down is
// worked out from the space left between the header and her words, so nothing ever covers her mouth.
const WIDE = { room: [1.1, 880, 375, .67], talk: [1.2, 880, 375, .69], file: [1.16, 880, 375, .71], close: [1.42, 880, 370, .66],
  hit1: [1.3, 880, 370, .64], hit2: [1.52, 880, 365, .6], hit3: [1.8, 880, 360, .57], away: [1.25, 300, 260, .4] };
const TALL = { room: [1.1, 885, 375, .5], talk: [1.3, 885, 375, .5], file: [1.2, 885, 375, .5], close: [1.5, 885, 370, .5],
  hit1: [1.35, 885, 370, .5], hit2: [1.6, 885, 365, .5], hit3: [1.95, 885, 360, .5], away: [1.2, 300, 260, .5] };
let shot = 'room', free = () => ({ h: innerHeight, top: 20, bottom: innerHeight });
export const setFree = fn => { free = fn; };
function place(name, share) { // share: how much of the zoom this layer takes. The far wall moves less than she does.
  const w = innerWidth, { h, top, bottom } = free(), [z, fx, fy, sx] = (w >= 900 ? WIDE : TALL)[name];
  const cover = Math.max(w / W, h / H), whole = Math.max(cover, (bottom - top) / 430); // 430 of the photo is hairline to chin
  const hit = name.startsWith('hit'), LIPS = 505; // the lowest point of her open mouth in any picture
  // In a tight space her hair may leave the picture, but her words must stay below her lips.
  const least = hit ? 0 : (h - bottom) / (H - LIPS);
  const s = Math.max(least, cover + (Math.min(cover * z, hit || name === 'close' ? 9 : whole) - cover) * share);
  const mid = (top + bottom) / 2, sy = (hit ? mid : Math.min(mid, bottom - (LIPS - fy) * s)) / h;
  const fit = (v, min) => Math.min(0, Math.max(v, min));
  return `translate(${fit(sx * w - fx * s, w - W * s).toFixed(1)}px, ${fit(sy * h - fy * s, h - H * s).toFixed(1)}px) scale(${s.toFixed(4)})`;
}
export function aim(name = shot, ms = 900) {
  shot = name;
  for (const [el, share] of [[plate, .55], [depth, 1]]) {
    const to = place(name, share), from = getComputedStyle(el).transform;
    el.getAnimations().forEach(a => a.cancel());
    el.style.transform = to;
    if (ms && !still.matches && from !== 'none') el.animate([{ transform: from }, { transform: to }], { duration: ms, easing: 'cubic-bezier(.22,.8,.24,1)' });
  }
  plate.classList.toggle('blur', !['room', 'away'].includes(name));
}
export const lean = () => still.matches || her.animate([{ transform: 'none' }, { transform: 'rotate(-.7deg) scale(1.018)', offset: .3 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' });
addEventListener('resize', () => aim(shot, 0));
