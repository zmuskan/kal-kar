// The character rig. Each character is data (cast.js); this file turns it into layered SVG and moves the layers.
// Layers, back to front: hair behind, body, neck, head (face, eyes, brows, mouth), hair in front, extras.
// Finished artwork can replace any layer later without touching the app: the app only calls draw() and Rig.

const INK = '#2b1620';

// Drawn for the eye on the left of the picture; the other one is mirrored.
export const EYES = {
  open: (c, id) => `
    <path d="M-18 1C-13-11 5-16 17-2C17 5 11 11 1 12C-9 12-15 8-18 1Z" fill="#fffaf4"/>
    <g clip-path="url(#${id}-eye)"><path d="M-20-14H20V-3C8-9-8-9-20 0Z" fill="#b99aa0" opacity=".55"/>
      <g data-part="iris"><ellipse cx="0" cy="-1.5" rx="10" ry="12.5" fill="url(#${id}-iris)"/><ellipse cx="0" cy="-1.5" rx="10" ry="12.5" fill="none" stroke="${INK}" stroke-width="1.4"/>
        <path d="M-7 3C-4 10 4 10 7 3C4 6-4 6-7 3Z" fill="${c.glow}" opacity=".9"/><ellipse cx="0" cy="-2" rx="4.2" ry="6" fill="#170b12"/>
        <path d="M-6 6L-4 3M-2 8.500L-1.500 5M3 8L2.500 5M6.500 5L4.500 3" stroke="${c.glow}" stroke-width=".8" opacity=".8"/>
        <ellipse cx="-3.600" cy="-6.500" rx="3.200" ry="3.800" fill="#fff"/><circle cx="4.200" cy="3.600" r="1.600" fill="#fff" opacity=".9"/></g></g>
    <path d="${c.build === 'broad' ? 'M18-1C9-11-7-12-18 1L-21-2C-13-17 9-17 18-1Z' : 'M18-1C9-12-7-13-16 0L-24-3C-22-5-20-7-19-9L-22-10C-12-21 9-20 18-1Z'}" fill="${INK}"/>
    <path d="M-14-17C-5-23 8-21 15-13" stroke="${INK}" stroke-width="1.3" fill="none" opacity=".7"/>
    <path d="M-13 9.500C-6 14 5 14 12 8" stroke="${INK}" stroke-width="1.500" fill="none" opacity=".75"/>`,
  half: (c, id) => `
    <path d="M-18 2C-10-5 6-6 17-1C17 5 11 11 1 12C-9 12-15 8-18 2Z" fill="#fffaf4"/>
    <g clip-path="url(#${id}-half)"><g data-part="iris"><ellipse cx="0" cy="-1" rx="10" ry="12.500" fill="url(#${id}-iris)" stroke="${INK}" stroke-width="1.400"/>
      <path d="M-7 4C-4 10 4 10 7 4C4 7-4 7-7 4Z" fill="${c.glow}" opacity=".9"/><ellipse cx="0" cy="-1" rx="4.200" ry="6" fill="#170b12"/><circle cx="-3.500" cy="-1" r="2.300" fill="#fff"/><circle cx="4" cy="5" r="1.300" fill="#fff" opacity=".9"/></g></g>
    <path d="M18-1C7-8-8-7-16 1L-24 0L-21-6C-11-13 8-13 18-1Z" fill="${INK}"/>
    <path d="M-15-13C-6-18 8-17 15-10" stroke="${INK}" stroke-width="1.300" fill="none" opacity=".7"/>
    <path d="M-13 9.500C-6 14 5 14 12 8" stroke="${INK}" stroke-width="1.500" fill="none" opacity=".75"/>`,
  shut: () => `<path d="M17 3C7 11-8 11-17 4L-23 5L-20 1C-9 7 7 7 17 3Z" fill="${INK}"/><path d="M-14-8C-5-12 7-12 14-7" stroke="${INK}" stroke-width="1.200" fill="none" opacity=".5"/>`,
  happy: () => `<path d="M17 6C9-7-7-8-17 5L-24 4C-13-14 11-14 17 6Z" fill="${INK}"/><path d="M-12-15C-4-19 7-18 13-13" stroke="${INK}" stroke-width="1.200" fill="none" opacity=".5"/>`,
};

const line = (d, w = 2) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const mouth = (d, tongue = '', teeth = '') => `<path d="${d}" fill="#7b1f2f" stroke="${INK}" stroke-width="1.900" stroke-linejoin="round"/>${tongue && `<path d="${tongue}" fill="#ea7d82"/>`}${teeth && `<path d="${teeth}" fill="#fffaf4"/>`}`;
const lip = c => `<path d="M-6 7C-3 9 3 9 6 7" fill="none" stroke="${c.shade}" stroke-width="2" stroke-linecap="round"/>`;
// Centred on 0,0 at the middle of the lips.
export const MOUTHS = {
  rest: c => line('M-11-0C-5 2 5 2 11-1') + lip(c),
  smirk: c => line('M-11 2C-3 4 7 2 14-5M14-5L17-7') + lip(c),
  smile: c => line('M-15-3C-8 5 8 5 15-3M-17-5L-14-3M17-5L14-3') + lip(c),
  small: c => line('M-6 1C-2-1 2-1 7 2') + lip(c),
  frown: c => line('M-12 4C-6-2 6-2 12 3') + lip(c),
  flat: c => line('M-10 1H10') + lip(c),
  grin: () => mouth('M-18-5C-8-1 8-1 18-6C16 9 6 13 0 13C-8 13-16 8-18-5Z', 'M-10 8C-4 4 5 4 10 7C6 12-5 12-10 8Z', 'M-17-4C-8 0 8 0 17-5L15 1C6 4-8 4-15 1Z'),
  laugh: () => mouth('M-19-7C-8-3 8-3 19-8C18 11 8 19 0 19C-9 19-18 11-19-7Z', 'M-11 12C-5 6 6 6 11 11C6 18-6 18-11 12Z', 'M-18-6C-8-2 8-2 18-7L16-1C6 2-8 2-16-1Z'),
  talk1: () => mouth('M-10-1C-4-3 4-3 10-1C8 5 4 7 0 7C-4 7-8 5-10-1Z', 'M-5 5C-2 3 3 3 5 5C2 7-2 7-5 5Z'),
  talk2: () => mouth('M-13-4C-5-6 6-6 13-4C12 8 6 14 0 14C-6 14-12 8-13-4Z', 'M-8 9C-3 5 4 5 8 9C4 14-4 14-8 9Z', 'M-12-3.500C-5-5 6-5 12-3.500L11 0C5 1-5 1-11 0Z'),
};

// brows: [lift, tilt] for the left and right brow. Positive tilt drops the inner end (sterner).
export const FACES = {
  neutral:     { label: 'Neutral', eyes: ['open', 'open'], mouth: 'rest', brows: [[0, 0], [0, 0]], tilt: 0, look: [0, 0] },
  listening:   { label: 'Listening', eyes: ['open', 'open'], mouth: 'small', brows: [[-4, -4], [-4, -4]], tilt: 5, look: [0, 0] },
  thinking:    { label: 'Thinking', eyes: ['open', 'open'], mouth: 'small', brows: [[2, 5], [-5, -3]], tilt: -5, look: [4, -5] },
  teasing:     { label: 'Teasing', eyes: ['half', 'half'], mouth: 'smirk', brows: [[2, 6], [-9, -5]], tilt: 5, look: [2, 0] },
  laughing:    { label: 'Laughing', eyes: ['happy', 'happy'], mouth: 'laugh', brows: [[-6, -5], [-6, -5]], tilt: -6, look: [0, 0], blush: 1 },
  proud:       { label: 'Proud', eyes: ['open', 'open'], mouth: 'grin', brows: [[-5, -3], [-5, -3]], tilt: 3, look: [0, 0], blush: 1 },
  disappointed:{ label: 'Let down', eyes: ['half', 'half'], mouth: 'frown', brows: [[-1, -10], [-1, -10]], tilt: -4, look: [-3, 2] },
  encouraging: { label: 'On your side', eyes: ['open', 'open'], mouth: 'smile', brows: [[-3, -5], [-3, -5]], tilt: 4, look: [0, 0] },
  serious:     { label: 'Serious', eyes: ['open', 'open'], mouth: 'flat', brows: [[1, 2], [1, 2]], tilt: 0, look: [0, 0] },
};

let n = 0;
export function draw(c, { crop = '0 0 400 520', title = '' } = {}) {
  const id = `k${++n}`, m = c.build === 'broad';
  const eye = (side, x) => `<g data-eye="${side}" transform="translate(${x} 186)${side ? ' scale(-1 1)' : ''} scale(${c.eye || 1} ${c.eyeH || c.eye || 1})">${Object.entries(EYES).map(([k, f]) => `<g data-lid="${k}"${k === 'open' ? '' : ' display="none"'}>${f(c, id)}</g>`).join('')}</g>`;
  const brow = (side, x) => `<g transform="translate(${x} 160)${side ? ' scale(-1 1)' : ''}"><path data-brow="${side}" style="transform-box:fill-box;transform-origin:center;transition:transform .22s" d="${c.brow || 'M-21 3C-12-7 5-8 18-1C5-3-9-1-21 3Z'}" fill="${c.hair.line || INK}"/></g>`;
  const face = c.face || 'M139 168C139 204 146 226 165 245C179 259 191 267 200 267C209 267 221 259 235 245C254 226 261 204 261 168C261 112 238 92 200 92C162 92 139 112 139 168Z';
  return `<svg class="rig" viewBox="${crop}" ${title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"'}>
  <defs>
    <linearGradient id="${id}-iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d0d14"/><stop offset=".55" stop-color="${c.iris}"/><stop offset="1" stop-color="${c.glow}"/></linearGradient>
    <linearGradient id="${id}-hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.hair.base}"/><stop offset="1" stop-color="${c.hair.end || c.hair.base}"/></linearGradient>
    <clipPath id="${id}-eye"><path d="M-18 1C-13-11 5-16 17-2C17 5 11 11 1 12C-9 12-15 8-18 1Z"/></clipPath>
    <clipPath id="${id}-half"><path d="M-18 2C-10-5 6-6 17-1C17 5 11 11 1 12C-9 12-15 8-18 2Z"/></clipPath>
    <clipPath id="${id}-face"><path d="${face}"/></clipPath>
    <clipPath id="${id}-neck"><path d="${m ? 'M170 236V296C160 308 140 312 124 318L200 372L276 318C260 312 240 308 230 296V236Z' : 'M178 238V294C170 306 150 311 136 318L200 372L264 318C250 311 230 306 222 294V238Z'}"/></clipPath>
  </defs>
  <g data-part="all">
    <g data-part="hairback" fill="url(#${id}-hair)" stroke="${INK}" stroke-width="2.400" stroke-linejoin="round">${c.hair.back(c, id)}</g>
    <g data-part="body">
      <g stroke="${INK}" stroke-width="2.400" stroke-linejoin="round" stroke-linecap="round"><path d="${m ? 'M170 236V296C160 308 140 312 124 318L200 372L276 318C260 312 240 308 230 296V236Z' : 'M178 238V294C170 306 150 311 136 318L200 372L264 318C250 311 230 306 222 294V238Z'}" fill="${c.skin}"/></g>
      <g clip-path="url(#${id}-neck)"><path d="M160 230H240V262C228 286 206 296 192 292C176 288 166 268 160 250Z" fill="${c.shade}"/><path d="M182 330L198 340M218 330L203 340M196 344V350" stroke="${c.shade}" stroke-width="2.200" stroke-linecap="round"/></g>
      <g stroke="${INK}" stroke-width="2.400" stroke-linejoin="round" stroke-linecap="round">${c.outfit}</g>
    </g>
    <g data-part="head" style="transform-origin:200px 262px;transition:transform .35s cubic-bezier(.3,1.500,.5,1)">
      <g fill="${c.skin}" stroke="${INK}" stroke-width="2.300"><path d="M141 176C131 168 126 178 130 192C133 206 141 212 146 208"/><path d="M259 176C269 168 274 178 270 192C267 206 259 212 254 208"/></g>
      <path d="M135 184C139 186 141 193 140 199M265 184C261 186 259 193 260 199" stroke="${c.shade}" stroke-width="2.200" fill="none"/>
      ${c.ears || ''}
      <path d="${face}" fill="${c.skin}"/>
      <g clip-path="url(#${id}-face)">
        <path d="${c.hair.shadow || 'M130 90H270V170C258 160 250 150 240 152C228 146 216 158 200 150C184 158 172 146 160 152C150 150 142 162 130 172Z'}" fill="${c.shade}" opacity=".75"/>
        <path d="M262 168C260 210 244 236 214 258C228 236 246 214 248 176Z" fill="${c.shade}" opacity=".7"/>
        <g data-part="blush" opacity=".45"><ellipse cx="160" cy="212" rx="15" ry="8" fill="${c.blush}"/><ellipse cx="240" cy="212" rx="15" ry="8" fill="${c.blush}"/><path d="M152 215L156 208M159 216L163 209M166 215L170 208M231 215L235 208M238 216L242 209M245 215L249 208" stroke="${c.lineSkin}" stroke-width="1.100"/></g>
        ${c.marks || ''}
      </g>
      <path d="${face}" fill="none" stroke="${INK}" stroke-width="2.400"/>
      <path d="M203 200C206 208 208 213 206 217C203 220 199 220 196 218" fill="none" stroke="${c.lineSkin}" stroke-width="1.900" stroke-linecap="round"/><path d="M206 217C202 215 199 217 196 218L200 221Z" fill="${c.shade}"/><path d="M197 196L196 205" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".35"/>
      ${eye(0, 171)}${eye(1, 229)}
      <path d="M160 202C165 205 172 206 178 204M240 202C235 205 228 206 222 204" stroke="${c.shade}" stroke-width="1.500" fill="none"/>
      <g transform="translate(200 238)">${Object.entries(MOUTHS).map(([k, f]) => `<g data-mouth="${k}"${k === 'rest' ? '' : ' display="none"'}>${f(c)}</g>`).join('')}</g>
      ${c.beard || ''}
      <g data-part="hairfront" style="transform-origin:200px 90px" fill="url(#${id}-hair)" stroke="${INK}" stroke-width="2.300" stroke-linejoin="round" stroke-linecap="round">${c.hair.front(c, id)}</g>
      ${brow(0, 170)}${brow(1, 230)}
      ${c.extra || ''}
    </g>
  </g></svg>`;
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Moves one drawn character. Call destroy() when the drawing is replaced.
export class Rig {
  constructor(svg, { alive = true } = {}) {
    this.svg = svg; this.timers = new Set(); this.loops = []; this.look = [0, 0];
    this.set('neutral');
    if (alive && !calm()) { this.#breathe(); this.#blinkSoon(); this.#glanceSoon(); }
  }
  part(p) { return this.svg.querySelectorAll(`[data-part="${p}"]`); }
  #later(ms, f) { const t = setTimeout(() => { this.timers.delete(t); f(); }, ms); this.timers.add(t); }
  #breathe() {
    const loop = (el, frames, ms) => el && this.loops.push(el.animate(frames, { duration: ms, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }));
    loop(this.part('body')[0], [{ transform: 'translateY(0)' }, { transform: 'translateY(2.5px)' }], 2100);
    loop(this.part('hairback')[0], [{ transform: 'translate(0,0) skewX(-.5deg)' }, { transform: 'translate(0,2px) skewX(.7deg)' }], 2600);
    loop(this.part('hairfront')[0], [{ transform: 'skewX(-.35deg)' }, { transform: 'skewX(.45deg)' }], 2400);
  }
  #blinkSoon() { this.#later(2200 + Math.random() * 3200, () => { this.blink(); this.#blinkSoon(); }); }
  blink() {
    if (this.lids.some(l => l === 'shut' || l === 'happy')) return;
    this.#lids(['half', 'half']); this.#later(50, () => this.#lids(['shut', 'shut'])); this.#later(140, () => this.#lids(['half', 'half'])); this.#later(190, () => this.#lids(this.lids));
  }
  #glanceSoon() {
    this.#later(3500 + Math.random() * 4000, () => {
      if (this.face === 'neutral') { this.gaze((Math.random() - .5) * 10, (Math.random() - .5) * 5); this.#later(900, () => this.gaze(...FACES[this.face].look)); }
      this.#glanceSoon();
    });
  }
  #lids(l) { this.svg.querySelectorAll('[data-eye]').forEach((e, i) => e.querySelectorAll('[data-lid]').forEach(g => { g.dataset.lid === l[i] ? g.removeAttribute('display') : g.setAttribute('display', 'none'); })); }
  gaze(x, y) { this.svg.querySelectorAll('[data-eye]').forEach((e, i) => e.querySelectorAll('[data-part=iris]').forEach(g => { g.style.transition = 'transform .16s'; g.style.transform = `translate(${i ? -x : x}px,${y}px)`; })); }
  #mouth(k) { this.svg.querySelectorAll('[data-mouth]').forEach(g => g.dataset.mouth === k ? g.removeAttribute('display') : g.setAttribute('display', 'none')); }
  set(name) {
    const f = FACES[name] || FACES.neutral; this.face = FACES[name] ? name : 'neutral'; this.lids = f.eyes;
    this.svg.dataset.face = this.face;
    this.#lids(f.eyes); this.#mouth(f.mouth); this.gaze(...f.look);
    f.brows.forEach(([y, r], i) => { this.svg.querySelector(`[data-brow="${i}"]`).style.transform = `translateY(${y}px) rotate(${r}deg)`; });
    this.part('head')[0].style.transform = `rotate(${f.tilt}deg)`;
    this.part('blush')[0].style.opacity = f.blush ? .85 : .4;
  }
  // 0 to 1, measured from the sound being played. Loudness only: this is not lip-reading of the words.
  speak(level) {
    const k = level > .5 ? 'talk2' : level > .16 ? 'talk1' : FACES[this.face].mouth === 'laugh' ? 'grin' : FACES[this.face].mouth;
    if (k !== this.said) { this.#mouth(k); this.said = k; }
  }
  hush() { this.said = null; this.#mouth(FACES[this.face].mouth); }
  hop() { if (!calm()) this.part('all')[0].animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }], { duration: 340, easing: 'cubic-bezier(.3,1.6,.6,1)' }); }
  destroy() { this.timers.forEach(clearTimeout); this.timers.clear(); this.loops.forEach(a => a.cancel()); }
}
