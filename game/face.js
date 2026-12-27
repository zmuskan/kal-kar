// The painted part of the face. The same eye and mouth drawings as the illustrated cast, laid onto the modelled head.
import * as THREE from 'three';
import { EYES, MOUTHS, FACES } from '../prototype/companion/rig.js';

export const PX = .00122, CHIN = 267; // one drawing unit in metres, and the height of the chin in the drawing
const BOX = { x: 120, y: 70, w: 160, h: 205 }, SCALE = 5;
export const faceUV = (x, y) => [((x / PX + 200) - BOX.x) / BOX.w, 1 - ((CHIN - y / PX) - BOX.y) / BOX.h];

const image = inner => new Promise((ok, no) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = no;
  i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}" width="${BOX.w * SCALE}" height="${BOX.h * SCALE}">${inner}</svg>`);
});

export class Face {
  constructor(look) {
    const c = document.createElement('canvas'); c.width = BOX.w * SCALE; c.height = BOX.h * SCALE; this.c = c; this.g = c.getContext('2d');
    this.look = look; this.texture = new THREE.CanvasTexture(c); this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 8;
    this.mood = 'neutral'; this.lids = null; this.mouth = null; this.art = {}; this.g.fillStyle = look.skin; this.g.fillRect(0, 0, c.width, c.height);
    this.ready = this.#load();
  }
  async #load() {
    const l = this.look, c = { build: l.broad ? 'broad' : 'slim', iris: l.iris[0], glow: l.iris[1], shade: l.shade }, id = 'f';
    const defs = `<defs><linearGradient id="f-iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d0d14"/><stop offset=".55" stop-color="${c.iris}"/><stop offset="1" stop-color="${c.glow}"/></linearGradient><clipPath id="f-eye"><path d="M-18 1C-13-11 5-16 17-2C17 5 11 11 1 12C-9 12-15 8-18 1Z"/></clipPath><clipPath id="f-half"><path d="M-18 2C-10-5 6-6 17-1C17 5 11 11 1 12C-9 12-15 8-18 2Z"/></clipPath></defs>`;
    const F = { tilt: 0, eye: 1, gap: 0, brow: 1, ...l.shape }, w = (l.broad ? .9 : 1.02) * F.eye, h = (l.broad ? .82 : .97) * F.eye, L = 170 - F.gap, R = 230 + F.gap, jobs = [];
    const put = (k, inner) => jobs.push(image(inner).then(i => { this.art[k] = i; }));
    for (const [k, f] of Object.entries(EYES)) put(`eye-${k}`, `${defs}${[[L, 1], [R, -1]].map(([x, d]) => `<g transform="translate(${x} 186) scale(${d * w} ${h}) rotate(${-F.tilt})">${f(c, id)}${F.wing && k !== 'shut' ? `<path d="M-17 0L-27-6L-18-5Z" fill="#1d0d14"/>` : ''}</g>`).join('')}`);
    for (const [k, f] of Object.entries(MOUTHS)) put(`mouth-${k}`, `<g transform="translate(200 238) scale(.86)">${f(c)}</g>`);
    const brow = l.broad ? 'M-22 4C-13-8 6-9 18-1L17 3C5-3-9-1-22 4Z' : 'M-20 3C-12-6 5-7 17-1C5-3-9-1-20 3Z';
    for (const [k, f] of Object.entries(FACES)) put(`brow-${k}`, f.brows.map(([y, r], i) => `<g transform="translate(${i ? R : L} ${160 + y * .8}) scale(${i ? -1 : 1} ${F.brow}) rotate(${r})"><path d="${brow}" fill="${l.browColour}"/></g>`).join(''));
    put('base', `<defs><radialGradient id="b"><stop offset="0" stop-color="#d9574a" stop-opacity=".34"/><stop offset="1" stop-color="#d9574a" stop-opacity="0"/></radialGradient><radialGradient id="s"><stop offset="0" stop-color="${l.shade}" stop-opacity=".42"/><stop offset="1" stop-color="${l.shade}" stop-opacity="0"/></radialGradient></defs>
      <rect x="120" y="70" width="160" height="205" fill="${l.skin}"/><ellipse cx="170" cy="178" rx="27" ry="20" fill="url(#s)"/><ellipse cx="230" cy="178" rx="27" ry="20" fill="url(#s)"/>
      <ellipse cx="158" cy="211" rx="19" ry="12" fill="url(#b)"/><ellipse cx="242" cy="211" rx="19" ry="12" fill="url(#b)"/><ellipse cx="200" cy="249" rx="12" ry="5" fill="url(#s)"/>
      <path d="M194 219C197 222 203 222 206 219" fill="none" stroke="${l.shade}" stroke-width="2" stroke-linecap="round"/><path d="M197 200C196 206 195 211 194 216" fill="none" stroke="${l.shade}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/><ellipse cx="203" cy="209" rx="2.4" ry="5" fill="#fff" opacity=".2"/>${F.freckles ? [[151, 206], [158, 203], [165, 207], [156, 210], [236, 207], [243, 203], [249, 206], [243, 210], [196, 206], [205, 205]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1" fill="${l.shade}" opacity=".7"/>`).join('') : ''}${F.dot ? '<circle cx="180" cy="203" r="1.5" fill="#4d251a"/>' : ''}${l.mark ? '<circle cx="221" cy="247" r="1.6" fill="#4d251a"/>' : ''}`);
    await Promise.all(jobs); this.whole = true; this.paint(true);
  }
  paint(force) {
    const f = FACES[this.mood], key = `${this.mood} ${this.lids || f.eyes[0]} ${this.mouth || f.mouth}`;
    if (!this.whole || (!force && key === this.key)) return; this.key = key;
    for (const k of ['base', `eye-${this.lids || f.eyes[0]}`, `mouth-${this.mouth || f.mouth}`, `brow-${this.mood}`]) this.g.drawImage(this.art[k], 0, 0, this.c.width, this.c.height);
    this.texture.needsUpdate = true;
  }
  set(mood) { if (FACES[mood]) { this.mood = mood; this.paint(); } }
  // Blinks by itself; opens the mouth with the loudness of whatever is being said, from 0 to 1.
  update(t, loud = 0) {
    this.next ??= t + 2; const b = t - this.next;
    this.lids = b < 0 || FACES[this.mood].eyes[0] === 'happy' ? null : b < .05 ? 'half' : b < .13 ? 'shut' : b < .18 ? 'half' : (this.next = t + 2 + Math.random() * 4, null);
    this.mouth = loud > .5 ? 'talk2' : loud > .14 ? 'talk1' : null; this.paint();
  }
  dispose() { this.texture.dispose(); }
}
