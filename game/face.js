// The painted part of the face. The same eye and mouth drawings as the illustrated cast, laid onto the modelled head.
import * as THREE from 'three';
import { EYES, MOUTHS, FACES } from '../prototype/companion/rig.js';
import { blend } from './looks.js';

export const PX = .00122, CHIN = 267; // one drawing unit in metres, and the height of the chin in the drawing
const BOX = { x: 120, y: 70, w: 160, h: 205 };
export const faceUV = (x, y) => [((x / PX + 200) - BOX.x) / BOX.w, 1 - ((CHIN - y / PX) - BOX.y) / BOX.h];

const EYE = 'M-18 1C-13-11 5-16 17-2C17 5 11 11 1 12C-9 12-15 8-18 1Z', seeded = n => () => (n = n * 16807 % 2147483647) / 2147483647;
// Short facial hair is painted on the skin. Anything longer is grown in hair.js.
const stubble = l => { if (!l.beard || l.beard === 'none') return ''; const r = seeded(9), n = [], where = { moustache: [178, 222, 224, 235], goatee: [180, 222, 220, 266] }[l.beard] || [136, 224, 264, 268], [x0, y0, x1, y1] = where; for (let i = 0; i < 900; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), side = Math.abs(x - 200), mouth = side < 15 && y > 233 && y < 245, high = y < 226 + Math.max(0, side - 26) * -.5 && side < 38 || y < 222 && side > 38 && side < 48; if (!mouth && !high) n.push(`M${x.toFixed(1)} ${y.toFixed(1)}l${(r() - .5).toFixed(1)} 1.6`); } return `<path d="${n.join('')}" stroke="${l.browColour}" stroke-width=".9" opacity="${l.beard === 'stubble' ? .5 : .75}" fill="none"/>`; };

const image = (inner, SCALE = 5) => new Promise((ok, no) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = no;
  i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}" width="${BOX.w * SCALE}" height="${BOX.h * SCALE}">${inner}</svg>`);
});

export class Face {
  constructor(look, { gazes = false, scale = 5 } = {}) {
    this.gazes = gazes; this.gaze = [0, 0]; const SCALE = this.scale = scale;
    const c = document.createElement('canvas'); c.width = BOX.w * SCALE; c.height = BOX.h * SCALE; this.c = c; this.g = c.getContext('2d');
    this.look = look; this.texture = new THREE.CanvasTexture(c); this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 8;
    this.mood = 'neutral'; this.lids = null; this.mouth = null; this.art = {}; this.g.fillStyle = look.skin; this.g.fillRect(0, 0, c.width, c.height);
    this.ready = this.#load();
  }
  async #load() {
    const SCALE = this.scale;
    const l = this.look, X = l.features || {}, c = { build: l.broad ? 'broad' : 'slim', iris: l.iris[0], glow: l.iris[1], shade: l.shade }, id = 'f';
    const defs = `<defs><linearGradient id="f-iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d0d14"/><stop offset=".55" stop-color="${c.iris}"/><stop offset="1" stop-color="${c.glow}"/></linearGradient><clipPath id="f-eye"><path d="${EYE}"/></clipPath><clipPath id="f-half"><path d="M-18 2C-10-5 6-6 17-1C17 5 11 11 1 12C-9 12-15 8-18 2Z"/></clipPath></defs>`;
    const F = { tilt: 0, eye: 1, gap: 0, brow: 1, ...l.shape }, kind = l.eyeShape || 'almond', size = F.eye * (1 + (X.eyeSize || 0) * .13), tall = { round: 1.12, hooded: .86, monolid: .8, narrow: .7 }[kind] || 1, tilt = F.tilt - (X.eyeTilt || 0) * 8, gap = F.gap + (X.eyeGap || 0) * 2.6, up = (X.eyeHeight || 0) * 3.2, odd = (X.uneven || 0) * 1.5;
    const w = (l.broad ? .9 : 1.02) * size, h = (l.broad ? .82 : .97) * size * tall, L = 170 - gap, R = 230 + gap, EY = 186 - up, jobs = [];
    // The fold above the eye is what tells these shapes apart: none for a monolid, low and heavy for a hooded eye.
    const lid = (k, art) => kind === 'monolid' ? art.replace(/<path d="M-1[45]-1[37][^>]*opacity="\.7"\/>/, '') : kind === 'hooded' ? art.replace(/<path d="M-1[45]-1[37][^>]*opacity="\.7"\/>/, `<path d="M-20-6C-10-16 9-15 18-4L18-8C10-22-10-23-21-11Z" fill="${l.skin}"/><path d="M-21-7C-10-17 9-16 19-4" stroke="${l.shade}" stroke-width="1.6" fill="none"/>`) : art;
    const place = ([x, d], y = 0) => `translate(${x} ${EY + y + (d < 0 ? odd : 0)}) scale(${d * w} ${h}) rotate(${-tilt})`, both = f => [[L, 1], [R, -1]].map(q => `<g transform="${place(q)}">${f(q)}</g>`).join('');
    const put = (k, inner) => jobs.push(image(inner, SCALE).then(i => { this.art[k] = i; }));
    for (const [k, f] of Object.entries(EYES)) { if (k === 'open' && this.gazes) continue; put(`eye-${k}`, defs + both(() => lid(k, f(c, id)) + (F.wing && k !== 'shut' ? '<path d="M-17 0L-27-6L-18-5Z" fill="#1d0d14"/>' : ''))); }
    if (this.gazes) { // the open eye in three layers, so that the iris can look about behind the lids
      const art = lid('open', EYES.open(c, id)), a = art.indexOf('<g clip-path'), b = art.indexOf('<g data-part="iris">'), z = art.indexOf('</g></g>', b) + 8, veil = art.slice(a, b) + '</g>', iris = art.slice(b, z - 4);
      put('white', defs + both(() => art.slice(0, a))); put('iris', defs + both(() => `<g transform="rotate(${tilt})">${iris}</g>`)); put('eye-open', defs + both(() => veil + art.slice(z) + (F.wing ? '<path d="M-17 0L-27-6L-18-5Z" fill="#1d0d14"/>' : '')));
      this.holes = [[L, 1], [R, -1]].map(([x, d]) => new DOMMatrix([SCALE, 0, 0, SCALE, 0, 0]).translate(x - BOX.x, EY + (d < 0 ? odd : 0) - BOX.y).scale(d * w, h).rotate(-tilt));
    }
    // Lips: a soft colour under the drawn line. Fuller ones are taller, wider ones are wider.
    const LW = .86 * (1 + (X.lipWidth || 0) * .2), LF = 1 + (X.lipFull || 0) * .55, rose = blend(l.skin, '#a8434a', .36), under = blend(l.skin, '#b4545a', .27), my = 238 + (X.lipFull || 0) * -1;
    const lips = closed => X.lipFull === undefined && !l.lips ? '' : closed ? `<path d="M-12 .5C-7-${3.4 * LF} -2.500-${4.4 * LF} 0-${2.7 * LF}C2.500-${4.4 * LF} 7-${3.4 * LF} 12 .5C5 2-5 2-12 .5Z" fill="${rose}"/><path d="M-11 1C-7 ${6.2 * LF} 7 ${6.2 * LF} 11 1C5 2.500-5 2.500-11 1Z" fill="${under}"/>` : '';
    for (const [k, f] of Object.entries(MOUTHS)) { const open = ['grin', 'laugh', 'talk1', 'talk2'].includes(k); put(`mouth-${k}`, `<g transform="translate(200 ${my}) scale(${LW} ${.86 * (open ? .85 + .15 * LF : 1)}) rotate(${odd * 1.4})">${lips(!open)}${open && lips(true) ? f(c).replace('stroke="#', `stroke="${rose}" data-a="#`) : f(c)}</g>`); }
    const thick = F.brow * (1 + (X.browThick || 0) * .5), brow = l.broad ? 'M-22 4C-13-8 6-9 18-1L17 3C5-3-9-1-22 4Z' : 'M-20 3C-12-6 5-7 17-1C5-3-9-1-20 3Z';
    for (const [k, f] of Object.entries(FACES)) put(`brow-${k}`, f.brows.map(([y, r], i) => `<g transform="translate(${i ? R : L} ${160 + y * .8 - up * .8 - (X.browHeight || 0) * 5 + (i ? odd * 1.6 : 0)}) scale(${i ? -1 : 1} ${thick}) rotate(${r + (X.browTilt || 0) * 9})"><path d="${brow}" fill="${l.browColour}"/></g>`).join(''));
    const nw = 1 + (X.noseWidth || 0) * .42, ny = (X.noseLength || 0) * 4, r = seeded(31), spots = l.freckles ? Array.from({ length: Math.round(18 + l.freckles * 60) }, () => { const a = (r() - .5) * 2, across = 200 + Math.sign(a) * Math.abs(a) ** .8 * 58, y = 206 + (r() + r() - 1) * 13 - Math.abs(a) * 2; return `<circle cx="${across.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.55 + r() * .75).toFixed(2)}" fill="${l.shade}" opacity="${(.3 + l.freckles * .3 + r() * .2).toFixed(2)}"/>`; }).join('') : '';
    const MARKS = { 'left cheek': [236, 215], 'right cheek': [163, 217], 'above the lip': [213, 229], chin: [209, 254], 'beside the eye': [255, 193] }, moles = (l.moles || []).map(m => `<circle cx="${MARKS[m][0]}" cy="${MARKS[m][1]}" r="1.7" fill="#3a1d14"/>`).join('');
    put('base', `<defs><radialGradient id="b"><stop offset="0" stop-color="#d9574a" stop-opacity="${l.flush}"/><stop offset="1" stop-color="#d9574a" stop-opacity="0"/></radialGradient><radialGradient id="s"><stop offset="0" stop-color="${l.shade}" stop-opacity=".42"/><stop offset="1" stop-color="${l.shade}" stop-opacity="0"/></radialGradient></defs>
      <rect x="120" y="70" width="160" height="205" fill="${l.skin}"/><ellipse cx="${L}" cy="${178 - up}" rx="27" ry="20" fill="url(#s)"/><ellipse cx="${R}" cy="${178 - up}" rx="27" ry="20" fill="url(#s)"/>
      <ellipse cx="158" cy="211" rx="19" ry="12" fill="url(#b)"/><ellipse cx="242" cy="211" rx="19" ry="12" fill="url(#b)"/><ellipse cx="200" cy="249" rx="12" ry="5" fill="url(#s)"/>
      <g transform="translate(200 ${210 + ny}) scale(${nw} 1) translate(-200 -210)"><path d="M194 219C197 222 203 222 206 219" fill="none" stroke="${l.shade}" stroke-width="2" stroke-linecap="round"/><path d="M197 200C196 206 195 211 194 216" fill="none" stroke="${l.shade}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/><ellipse cx="203" cy="209" rx="2.4" ry="5" fill="#fff" opacity=".2"/></g>${spots}${moles}${F.freckles && l.freckles === undefined && !l.lips ? [[151, 206], [158, 203], [165, 207], [156, 210], [236, 207], [243, 203], [249, 206], [243, 210], [196, 206], [205, 205]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1" fill="${l.shade}" opacity=".7"/>`).join('') : ''}${F.dot && !l.lips ? '<circle cx="180" cy="203" r="1.5" fill="#4d251a"/>' : ''}${l.mark ? '<circle cx="221" cy="247" r="1.6" fill="#4d251a"/>' : ''}${stubble(l)}`);
    await Promise.all(jobs); this.whole = true; this.paint(true);
  }
  paint(force) {
    const SCALE = this.scale;
    const f = FACES[this.mood], eye = this.lids || f.eyes[0], look = this.gazes && eye === 'open', key = `${this.mood} ${eye} ${this.mouth || f.mouth} ${look ? this.gaze : ''}`, g = this.g, all = [this.c.width, this.c.height];
    if (!this.whole || (!force && key === this.key)) return; this.key = key;
    g.drawImage(this.art.base, 0, 0, ...all);
    if (look) { g.drawImage(this.art.white, 0, 0, ...all); g.save(); const hole = new Path2D(); for (const m of this.holes) hole.addPath(new Path2D(EYE), m); g.clip(hole); g.drawImage(this.art.iris, this.gaze[0] * SCALE, this.gaze[1] * SCALE, ...all); g.restore(); }
    for (const k of [`eye-${eye}`, `mouth-${this.mouth || f.mouth}`, `brow-${this.mood}`]) g.drawImage(this.art[k], 0, 0, ...all);
    this.texture.needsUpdate = true;
  }
  set(mood) { if (FACES[mood]) { this.mood = mood; this.paint(); } }
  // Blinks by itself; opens the mouth with the loudness of whatever is being said, from 0 to 1.
  // `eyes` is where they look inside their sockets: right and down, in drawing units. `calm` people hold a gaze; everyone glances away.
  update(t, loud = 0, eyes = null) {
    if (this.gazes) { this.glance ??= t + 1.5; if (t > this.glance) { const away = !this.off && Math.random() < .55; this.off = away ? [(Math.random() - .5) * 6, (Math.random() - .5) * 2.4] : null; this.glance = t + (away ? .5 + Math.random() * .9 : 1.6 + Math.random() * 3); } const to = this.off || eyes || [0, 0], lim = (v, m) => Math.round(Math.min(m, Math.max(-m, v)) * 2) / 2; this.gaze = [lim(to[0], 4.5), lim(to[1], 2.5)]; }
    this.next ??= t + 2; const b = t - this.next;
    this.lids = b < 0 || FACES[this.mood].eyes[0] === 'happy' ? null : b < .05 ? 'half' : b < .13 ? 'shut' : b < .18 ? 'half' : (this.next = t + 2 + Math.random() * 4, null);
    this.mouth = loud > .5 ? 'talk2' : loud > .14 ? 'talk1' : null; this.paint();
  }
  dispose() { this.texture.dispose(); }
}
