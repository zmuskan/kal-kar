import { draw, Rig } from './rig.js';
import { murmur, hush } from './voices.js';

export const SIZES = [.7, 1, 1.3];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const area = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));

// Chooses where a dropped companion should rest: against the nearer edge, as close as possible to where it was
// dropped, and clear of everything the person needs to press. `keep` is a list of {l,t,r,b} boxes.
export function restingPlace({ x, y, w, h, W, H, keep, pad = 8, top = 0, bottom = 0 }) {
  const near = x + w / 2 < W / 2 ? 'left' : 'right', all = [];
  for (const side of ['left', 'right']) {
    const l = side === 'left' ? pad : W - w - pad, max = Math.max(top, H - bottom - h);
    const ys = [clamp(y, top, max)]; for (let i = 0; i <= 24; i++) ys.push(top + (max - top) * i / 24);
    for (const t of ys) {
      const hit = keep.reduce((s, k) => s + area({ l, t, r: l + w, b: t + h }, k), 0);
      all.push({ side, x: l, y: t, hit, cost: hit * 50 + Math.abs(t - y) + (side === near ? 0 : W * .6) });
    }
  }
  return all.sort((a, b) => a.cost - b.cost)[0];
}

export class Companion {
  constructor(el, { load, save, onSerious, volume }) {
    this.el = el; this.save = save; this.volume = volume;
    Object.assign(this, { side: 'right', yf: 1, size: 1, mode: 'full' }, load());
    el.innerHTML = `<div class="who" tabindex="0" role="group"><div class="art"></div></div>
      <div class="plate"><b></b><button class="mute" aria-label="Voice"></button><button class="more" aria-label="Move, resize or hide" aria-expanded="false"><i></i><i></i><i></i></button></div>
      <div class="says" role="status" aria-live="polite"><p></p><button class="shut" aria-label="Close caption">&times;</button></div>
      <div class="menu" hidden><button data-do="side">Other side</button><button data-do="up">Up</button><button data-do="down">Down</button><button data-do="big">Bigger</button><button data-do="small">Smaller</button><button data-do="mini">Minimise</button><button data-do="hide">Hide</button><button data-do="serious">Be serious</button></div>`;
    const q = s => el.querySelector(s);
    this.who = q('.who'); this.art = q('.art'); this.says = q('.says'); this.menu = q('.menu'); this.moreBtn = q('.more'); this.muteBtn = q('.mute');
    this.#drag();
    this.moreBtn.onclick = () => this.#open(this.menu.hidden);
    q('.shut').onclick = () => { this.says.classList.remove('on'); hush(); };
    this.muteBtn.onclick = () => { this.volume.on = !this.volume.on; if (!this.volume.on) hush(); else this.say(this.text, this.rig.face); this.#mute(); this.save(this.state()); };
    this.menu.onclick = e => {
      const d = e.target.dataset.do; if (!d) return;
      if (d === 'side') this.side = this.side === 'left' ? 'right' : 'left';
      if (d === 'up' || d === 'down') this.yf = clamp(this.yf + (d === 'up' ? -.2 : .2), 0, 1);
      if (d === 'big' || d === 'small') this.#size(d === 'big' ? 1 : -1);
      if (d === 'mini' || d === 'hide') { this.#open(false); this.setMode(d === 'mini' ? 'mini' : 'hidden'); return; }
      if (d === 'serious') { this.#open(false); onSerious(); return; }
      this.place();
    };
    addEventListener('keydown', e => { if (e.key === 'Escape' && !this.menu.hidden) { this.#open(false); this.moreBtn.focus(); } });
    addEventListener('pointerdown', e => { if (!el.contains(e.target)) this.#open(false); });
    addEventListener('resize', () => this.place(false));
    this.who.onkeydown = e => {
      const k = e.key; if (!/^(Arrow|Enter| |\+|=|-)/.test(k)) return; e.preventDefault();
      if (k === 'ArrowLeft') this.side = 'left'; if (k === 'ArrowRight') this.side = 'right';
      if (k === 'ArrowUp') this.yf = clamp(this.yf - .1, 0, 1); if (k === 'ArrowDown') this.yf = clamp(this.yf + .1, 0, 1);
      if (k === '+' || k === '=') this.#size(1); if (k === '-') this.#size(-1);
      if (k === 'Enter' || k === ' ') this.#tap();
      this.place();
    };
  }
  state() { const { side, yf, size, mode } = this; return { side, yf, size, mode, voiceOn: this.volume.on }; }
  // Shrinks to a corner for as long as a page needs the room, without changing what the person chose.
  peek(on) { this.peeking = on; if (on) { hush(); this.says.classList.remove('on'); } this.el.dataset.mode = on && this.mode === 'full' ? 'mini' : this.mode; this.#open(false); this.place(false); }
  #mute() { this.muteBtn.setAttribute('aria-pressed', this.volume.on); this.muteBtn.setAttribute('aria-label', this.volume.on ? 'Turn voice off' : 'Turn voice on'); }
  #open(on) { this.menu.hidden = !on; this.moreBtn.setAttribute('aria-expanded', on); this.el.classList.toggle('menu-open', on); }
  #size(by) { const i = SIZES.indexOf(this.size); this.size = SIZES[clamp(i + by, 0, SIZES.length - 1)]; }
  wear(c, voice) {
    this.rig?.destroy(); this.char = c; this.voice = voice;
    this.art.innerHTML = draw(c); this.rig = new Rig(this.art.firstChild);
    this.el.querySelector('b').textContent = c.name; this.#mute();
    this.who.setAttribute('aria-label', `${c.name}, your companion. Arrow keys move, plus and minus resize, Enter repeats the last line.`);
    this.setMode(this.mode, false);
  }
  setMode(m, tell = true) {
    this.mode = m; this.el.dataset.mode = this.peeking && m === 'full' ? 'mini' : m; if (m !== 'full') { hush(); this.says.classList.remove('on'); }
    this.place(tell); if (tell) dispatchEvent(new CustomEvent('companion', { detail: m }));
  }
  #tap() { if (this.mode === 'mini') this.setMode('full'); else { this.rig.hop(); this.say(this.text, this.rig.face); } }
  say(text, face) {
    if (!text) return; this.text = text; this.rig.set(face); hush(); if (this.mode !== 'full') return;
    this.says.querySelector('p').textContent = text; this.says.classList.remove('on'); void this.says.offsetWidth; this.says.classList.add('on');
    clearTimeout(this.fade); if (this.peeking) this.fade = setTimeout(() => this.says.classList.remove('on'), 6000);
    this.place(false);
    if (this.volume.on) murmur(text, this.voice, this.volume.level, l => this.rig.speak(l), () => this.rig.hush());
  }
  #drag() {
    let from;
    this.who.onpointerdown = e => { if (e.button) return; const r = this.el.getBoundingClientRect(); from = { px: e.clientX, py: e.clientY, x: r.left, y: r.top, moved: false }; this.who.setPointerCapture(e.pointerId); };
    this.who.onpointermove = e => {
      if (!from) { return; }
      const dx = e.clientX - from.px, dy = e.clientY - from.py;
      if (!from.moved && Math.hypot(dx, dy) < 7) return;
      if (!from.moved) { from.moved = true; this.el.classList.add('held'); this.#open(false); }
      this.#at(from.x + dx, from.y + dy);
      this.art.style.rotate = `${clamp((e.movementX || 0) * .9, -9, 9)}deg`;
    };
    const end = e => {
      if (!from) return; const f = from; from = null; this.el.classList.remove('held'); this.art.style.rotate = '';
      if (!f.moved) { if (e.type === 'pointerup') this.#tap(); return; }
      const r = this.el.getBoundingClientRect(), { top, room } = this.#bounds(r.height);
      this.side = r.left + r.width / 2 < innerWidth / 2 ? 'left' : 'right'; this.yf = clamp((r.top - top) / Math.max(1, room), 0, 1); this.place();
    };
    this.who.onpointerup = end; this.who.onpointercancel = end;
  }
  #at(x, y) { this.el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; }
  #bounds(h) { const css = getComputedStyle(document.documentElement), top = parseFloat(css.getPropertyValue('--top')), bottom = parseFloat(css.getPropertyValue('--foot')); return { top, bottom, room: innerHeight - bottom - h - top }; }
  place(store = true) {
    if (this.mode === 'hidden') { if (store) this.save(this.state()); return; }
    this.el.style.setProperty('--size', this.size);
    const w = this.el.offsetWidth, h = this.el.offsetHeight, { top, bottom, room } = this.#bounds(h);
    const keep = [...document.querySelectorAll('[data-keep]')].filter(k => k.offsetParent).map(k => { const r = k.getBoundingClientRect(); return { l: r.left - 6, t: r.top - 6, r: r.right + 6, b: r.bottom + 6 }; });
    const spot = restingPlace({ x: this.side === 'left' ? 0 : innerWidth - w, y: top + this.yf * Math.max(0, room), w, h, W: innerWidth, H: innerHeight, keep, top, bottom });
    this.el.dataset.side = spot.side; this.el.dataset.high = spot.y < 190 ? 'yes' : 'no'; this.#at(spot.x, spot.y);
    if (store) this.save(this.state());
  }
}
