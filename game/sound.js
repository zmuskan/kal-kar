// Everything you hear except voices. Each sound is made here from noise and simple waves, so there is always something to
// hear. Where real recordings exist (recordings.js) they are laid on top once they arrive, and the made ones step back.
import { Recordings, UNDER } from './recordings.js';
const rand = (a, b) => a + Math.random() * (b - a);
const RATE = 22050;

// Three kinds of noise that loop without a seam, and a room full of people talking too far away to make out.
function noise(ctx, kind, seconds = 9) {
  const n = RATE * seconds, fade = RATE / 2, x = new Float32Array(n + fade); let a = 0, b = 0, c = 0;
  for (let i = 0; i < x.length; i++) { const w = Math.random() * 2 - 1; if (kind === 'white') x[i] = w * .5; else if (kind === 'brown') { a = (a + w * .02) / 1.02; x[i] = a * 3.2; } else { a = .997 * a + w * .03; b = .963 * b + w * .08; c = .57 * c + w * .3; x[i] = (a + b + c + w * .05) * .55; } }
  return loop(ctx, x, n, fade);
}
function crowd(ctx, seconds = 14) {
  const n = RATE * seconds, fade = RATE / 2, x = new Float32Array(n + fade);
  for (let who = 0; who < 6; who++) {
    let ph = 0, e = 0, want = 0, left = 0, pitch = rand(105, 230), f = 500, s1 = 0, s2 = 0, rest = rand(0, 1);
    for (let i = 0; i < x.length; i++) {
      if (--left < 0) { left = rand(.09, .24) * RATE; rest = Math.random() < .12 ? 5 : rest - 1; want = rest > 0 ? 0 : rand(.3, 1); f = rand(330, 1100); pitch *= rand(.94, 1.06); pitch = Math.min(240, Math.max(100, pitch)); }
      e += (want - e) * .0016; ph = (ph + pitch / RATE) % 1; const w = 2 * Math.sin(Math.PI * f / RATE), v = (ph * 2 - 1) * e; s1 += w * (v - s1 * .22 - s2); s2 += w * s1; x[i] += s1 * .16;
    }
  }
  return loop(ctx, x, n, fade);
}
function loop(ctx, x, n, fade) { for (let i = 0; i < fade; i++) { const u = i / fade; x[i] = x[i] * Math.sqrt(u) + x[n + i] * Math.sqrt(1 - u); } const b = ctx.createBuffer(1, n, RATE); b.copyToChannel(x.subarray(0, n), 0); return b; }

// What each place sounds like. bed: [noise, filter, Hz, Q, gain, how much it swells]. now: [sound, every a to b seconds, gain, when].
// `when` is day or night, by the light outside; without it a sound belongs to any hour.
const AIR = ['pink', 'lowpass', 380, .3, .05, .1];
const STREET = ['brown', 'lowpass', 150, .3, .07, .5]; // the street, through a wall
export const PLACES = {
  hub: { traffic: 1, bed: [['brown', 'lowpass', 300, .3, .34, .3], ['pink', 'bandpass', 900, .4, .02, .5], ['crowd', 'lowpass', 1400, .3, .05, .5]], now: [['horn', 11, 26, .03], ['auto', 24, 55, .02], ['bird', 8, 20, .03, 'day'], ['crow', 25, 60, .016, 'day'], ['cricket', 5, 12, .008, 'night'], ['bell', 25, 60, .025], ['shutter', 50, 120, .014]] },
  work: { traffic: 1, bed: [['brown', 'lowpass', 280, .3, .3, .3], ['crowd', 'lowpass', 1100, .3, .03, .5]], now: [['horn', 14, 34, .026], ['auto', 28, 65, .02], ['bird', 12, 28, .022, 'day'], ['bell', 35, 80, .018], ['shutter', 45, 110, .014], ['cricket', 7, 16, .006, 'night']] },
  learn: { traffic: 1, bed: [['brown', 'lowpass', 240, .3, .22, .3], ['pink', 'bandpass', 2600, .3, .012, .8], ['crowd', 'lowpass', 1000, .3, .025, .5]], now: [['bird', 5, 13, .04, 'day'], ['leaves', 9, 22, .018], ['cricket', 4, 10, .009, 'night'], ['bell', 30, 75, .02], ['horn', 25, 55, .02]] },
  home: { traffic: 1, bed: [['brown', 'lowpass', 220, .3, .2, .3], ['pink', 'bandpass', 2400, .3, .011, .8], ['crowd', 'lowpass', 900, .3, .02, .6]], now: [['bird', 5, 14, .04, 'day'], ['crow', 20, 50, .018, 'day'], ['cricket', 4, 10, .01, 'night'], ['dog', 45, 110, .014, 'night'], ['cooker', 40, 90, .02], ['steel', 25, 60, .008], ['horn', 22, 50, .02], ['bell', 30, 70, .022]] },
  play: { traffic: .4, bed: [['pink', 'bandpass', 520, .4, .05, .9], ['white', 'bandpass', 4200, .5, .014, .95], ['brown', 'lowpass', 180, .3, .08, .3]], now: [['bird', 2, 6, .055, 'day'], ['koel', 16, 38, .035, 'day'], ['cricket', 2, 5, .012, 'night'], ['leaves', 6, 15, .03]] },
  flat: { bed: [['brown', 'lowpass', 170, .3, .1, .2], ['fan', 'lowpass', 420, .3, .055, 0]], now: [['clock', 1, 1, .012], ['creak', 25, 70, .012], ['tap', 40, 100, .012], ['horn', 40, 90, .007], ['bird', 18, 45, .01, 'day'], ['cricket', 9, 22, .004, 'night']] },
  class: { bed: [AIR, STREET], now: [['page', 7, 17, .05], ['typing', 5, 13, .03], ['chair', 28, 60, .03], ['pen', 9, 24, .014], ['cough', 60, 140, .012]] },
  cowork: { bed: [AIR, STREET, ['crowd', 'lowpass', 800, .3, .035, .5]], now: [['typing', 2, 6, .04], ['click', 6, 16, .02], ['cup', 16, 40, .025], ['chair', 30, 70, .028], ['page', 25, 60, .02]] },
  kirana: { bed: [['pink', 'lowpass', 300, .3, .05, .1], STREET, ['fan', 'lowpass', 300, .3, .03, 0]], now: [['steel', 14, 34, .008], ['page', 16, 40, .02], ['shutter', 60, 140, .008], ['horn', 22, 50, .008]] },
  books: { bed: [AIR, STREET], now: [['page', 5, 14, .045], ['creak', 18, 45, .014], ['clock', 1, 1, .008], ['cough', 70, 150, .01]] },
  cloth: { bed: [AIR, STREET, ['crowd', 'lowpass', 700, .3, .015, .5]], now: [['chair', 25, 60, .02], ['steel', 9, 24, .006], ['page', 14, 34, .018], ['horn', 30, 70, .006]] },
  cafe: { bed: [['crowd', 'lowpass', 1100, .3, .07, .4], ['pink', 'lowpass', 300, .3, .05, .2], STREET], now: [['cup', 4, 11, .035], ['sizzle', 18, 40, .014], ['chair', 22, 50, .025], ['typing', 8, 20, .02], ['page', 20, 50, .02]] },
  gym: { bed: [['pink', 'lowpass', 460, .3, .06, .1], STREET, ['crowd', 'lowpass', 600, .3, .012, .5]], belt: 1, now: [['weight', 5, 13, .06], ['plates', 14, 34, .035], ['puffed', 9, 22, .012], ['squeak', 9, 24, .012]] },
  dhaba: { bed: [['crowd', 'lowpass', 1300, .3, .11, .4], ['white', 'highpass', 5200, .3, .01, .6], ['pink', 'lowpass', 300, .3, .05, .2], ['brown', 'lowpass', 240, .3, .1, .4]], now: [['steel', 3, 9, .022], ['cup', 6, 16, .035], ['sizzle', 12, 30, .022], ['chair', 20, 45, .03], ['horn', 25, 60, .009]] },
};
// Sounds that come from somebody in the room: heard from where one of them really is.
const FROM = { typing: 'type', click: 'type', pen: 'type', puffed: 'move' };
// How loud a sound is `d` metres away, and which side it is on when you look along `yaw`.
export const heard = (from, p, yaw, reach = 5) => { const dx = from.x - p.x, dz = from.z - p.z, d = Math.hypot(dx, dz); return { gain: 1 / (1 + (d / reach) ** 2), pan: Math.max(-.85, Math.min(.85, (dz * Math.sin(yaw) - dx * Math.cos(yaw)) / Math.max(d, 1.5))) }; };
const OUT = ['hub', 'work', 'learn', 'home', 'play'];
// What you are walking on: [filter, Hz, length, snap, thud, thud Hz].
const FLOOR = { stone: ['bandpass', 1500, .055, .5, .32, 92], tar: ['bandpass', 850, .06, .42, .34, 80], wood: ['bandpass', 620, .07, .4, .55, 128], tile: ['bandpass', 2300, .045, .42, .26, 110], rubber: ['lowpass', 480, .07, .7, .4, 72], grass: ['highpass', 2100, .11, .22, .16, 65] };
export const floorAt = (place, y) => ['flat', 'dhaba', 'books', 'cloth', 'cafe'].includes(place) ? 'wood' : place === 'kirana' ? 'tile' : place === 'class' || place === 'cowork' ? 'tile' : place === 'gym' ? 'rubber' : y < .07 ? 'tar' : place === 'play' ? 'grass' : 'stone';
export const LEVELS = { on: true, all: .8, place: .7, effects: .7, voice: 1 };

export class Sound {
  constructor(levels, keep) { this.levels = { ...LEVELS, ...levels }; this.keep = keep; this.next = {}; this.foot = 0; this.cars = 0; this.hush = 1; this.last = -9; this.real = new Recordings(); this.under = 1; }
  get works() { return !!(globalThis.AudioContext || globalThis.webkitAudioContext); }
  now() { return this.clock ? this.clock() : this.ctx.currentTime; }
  // Call this from a click or a tap: browsers allow sound only after one.
  open(ctx) {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume?.().catch(() => {}); return; } if (!ctx && !this.works) return;
    try { this.ctx = ctx || new (globalThis.AudioContext || globalThis.webkitAudioContext)(); } catch { return; } const c = this.ctx; c.resume?.()?.catch?.(() => {});
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.ratio.value = 4; this.out.connect(c.destination); this.bus = {}; for (const k of ['place', 'effects', 'voice']) { this.bus[k] = c.createGain(); this.bus[k].connect(this.out); } this.duck = c.createGain(); this.duck.connect(this.bus.place);
    this.noise = { white: noise(c, 'white'), pink: noise(c, 'pink'), brown: noise(c, 'brown'), crowd: crowd(c) }; this.set({});
  }
  set(o) { Object.assign(this.levels, o); const l = this.levels; if (this.ctx) for (const k of ['place', 'effects', 'voice']) this.bus[k].gain.setTargetAtTime(l.on ? l.all * l[k] : 0, this.now(), .05); this.keep?.({ ...l }); }
  // While a session runs the sound stays awake behind a hidden tab, with the city silent, so that the bell can ring.
  hidden(h) { this.away = h; if (!this.ctx || this.clock) return; if (h && !this.due) this.ctx.suspend(); else this.ctx.resume(); this.bus.place.gain.setTargetAtTime(h || !this.levels.on ? 0 : this.levels.all * this.levels.place, this.now(), .05); }
  // The end-of-session bell is set in advance, on the sound clock, which a browser doesn't slow down. bell(0) calls it off.
  bell(seconds) {
    if (this.belfry) { const b = this.belfry; b.gain.cancelScheduledValues(0); b.gain.value = 0; b.disconnect(); this.belfry = null; } this.due = 0; if (!this.ctx || !(seconds > 0) || !this.levels.on) { if (this.away && this.ctx && !this.clock && !(seconds > 0)) setTimeout(() => this.away && !this.due && this.ctx.suspend(), 4000); return; }
    this.belfry = this.ctx.createGain(); this.belfry.connect(this.bus.effects); this.due = this.now() + seconds; this.$time(this.belfry, seconds);
  }
  // Time is up. If the bell set in advance has not rung, because the device slept or the sound had stopped, it rings now.
  ring() { const rang = this.due && this.now() >= this.due - 1.5; if (!rang) { this.bell(0); this.fx('time'); } this.due = 0; }
  // The street steps back while someone speaks.
  speaking(on) { this.voiced = on; this.#settle(on ? .12 : .6); }
  // And while a focus session is on the screen, so that the city is not a reason to look up.
  focus(on) { if (this.focused === on) return; this.focused = on; this.#settle(1); }
  #settle(slow) { this.duck?.gain.setTargetAtTime((this.voiced ? .3 : 1) * (this.focused ? .4 : 1), this.now(), slow); }

  // Once a frame. Nothing is created here unless a sound is due.
  tick(dt, { place, p, y, phase, moved, cars, yaw = 0, people = [], belt = false, day = true, rain = 0 }) {
    if (!this.ctx) return; if (place !== this.place) this.#enter(place);
    this.#rain(dt, rain, OUT.includes(place)); const b = phase >= .5 ? 1 : 0; if (moved > .3 && b !== this.foot) this.step(floorAt(place, y), moved); this.foot = b;
    const P = PLACES[place]; if (!P || !this.levels.on) return;
    for (const [name, a, z, g, when] of P.now) { const k = this.next[name] ??= rand(a * .4, z * .7); if ((this.next[name] = k - dt) > 0) continue; this.next[name] = rand(a, z); if (when && (when === 'day') !== day) continue; const who = people.filter(q => FROM[name] && q.does === FROM[name]), at = who.length ? heard(who[Math.random() * who.length | 0], p, yaw) : { gain: rand(.6, 1), pan: rand(-.8, .8) }; if (FROM[name] && !who.length) continue; if (!this.real.call(this.ctx, this.duck, name, at.gain, at.pan)) this[`_${name}`](g * at.gain, at.pan); }
    // Other people's footsteps, from where they are, and only the few you could really hear.
    this.near = this.near || new WeakMap(); for (const q of people) if (q.moved > .3) { const f = q.phase >= .5 ? 1 : 0, was = this.near.get(q.body); this.near.set(q.body, f); if (was === undefined || was === f) continue; const h = heard(q, p, yaw, 2.4); if (h.gain > .08) this.step(floorAt(place, q.y), q.moved, h.gain * .55, h.pan); }
    if ((this.look = (this.look || 0) - dt) <= 0) { this.look = 1.5; const under = this.real.settle(this.ctx, this.duck, place, day) ? UNDER : 1; if (under !== this.under) { this.under = under; for (const w of this.layer?.beds || []) w.wait = 0; } }
    // The air of a place is never quite still: every few seconds each part of it settles somewhere a little different.
    for (const w of this.layer?.beds || []) if ((w.wait -= dt) <= 0) { w.wait = rand(5, 14); w.air.gain.setTargetAtTime(rand(.72, 1.18) * this.under, this.now(), rand(1.5, 4)); }
    if (this.layer?.belt && this.layer.on !== belt) { this.layer.on = belt; this.layer.belt.gain.setTargetAtTime(belt ? .11 : .022, this.now(), .5); }
    if (this.engine && (this.cars += dt) > .12) { this.cars = 0; let d = 99, v = 0, near = null; for (const c of cars) { const e = Math.hypot((c.x ?? 999) - p.x, (c.z ?? 999) - p.z); if (e < d) { d = e; v = c.v; near = c; } } this.engine.gain.gain.setTargetAtTime((P.traffic || 0) * .16 * (.45 + Math.min(1, v / 5)) / (1 + d * d / 22), this.now(), .15); this.engine.osc.frequency.setTargetAtTime(24 + v * 5.5, this.now(), .2); if (near) this.engine.side.pan.setTargetAtTime(heard(near, p, yaw).pan, this.now(), .15); }
  }
  // Rain: a wide hiss with a low body under it, and single drops off the awnings. Indoors it is only the low part, through the wall.
  #rain(dt, much, out) {
    if (much < .02 && !this.wet) return; const t = this.now(), c = this.ctx; if (!this.wet) { const all = c.createGain(), cut = c.createBiquadFilter(), sources = []; all.gain.value = 0; cut.type = 'lowpass'; cut.frequency.value = out ? 7000 : 420; for (const [kind, type, f, q, g] of [['white', 'bandpass', 3200, .35, .5], ['pink', 'bandpass', 900, .4, .75], ['brown', 'lowpass', 260, .3, .5]]) { const s = c.createBufferSource(), k = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise[kind]; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; v.gain.value = g; s.connect(k).connect(v).connect(cut); s.start(t, rand(0, 4)); sources.push(s); } cut.connect(all).connect(this.duck); this.wet = { all, cut, sources, was: -1, drop: 0 }; }
    const w = this.wet, key = Math.round(much * 20) + (out ? 0 : 100); if (key !== w.was) { w.was = key; w.all.gain.setTargetAtTime(much * (out ? .16 : .11), t, .9); w.cut.frequency.setTargetAtTime(out ? 7000 : 420, t, .3); }
    if (much < .02) { w.all.gain.setTargetAtTime(0, t, .5); for (const s of w.sources) s.stop(t + 3); this.wet = null; return; } if (out && this.levels.on && (w.drop -= dt) <= 0) { w.drop = rand(.05, .4) / much; this.#note(this.duck, rand(700, 1900), { len: rand(.03, .06), gain: .012 * much, to: rand(300, 600), pan: rand(-.8, .8) }); }
  }
  // Going from place to place: the old one fades and is thrown away, the new one fades in.
  #enter(place) {
    const c = this.ctx, t = this.now(), old = this.layer; if (old) { old.gain.gain.setTargetAtTime(0, t, .28); for (const s of old.sources) s.stop(t + 1.8); } this.place = place; this.next = {}; this.look = 0; this.under = 1; const P = PLACES[place]; if (!P) { this.layer = null; return; }
    const gain = c.createGain(), sources = [], beds = []; gain.gain.setValueAtTime(0, t); gain.gain.setTargetAtTime(1, t, .5); gain.connect(this.duck);
    for (const [kind, type, f, q, g, swell] of P.bed) { const s = c.createBufferSource(), k = c.createBiquadFilter(), v = c.createGain(), air = c.createGain(); s.buffer = this.noise[kind] || this.noise.brown; s.loop = true; s.playbackRate.value = rand(.94, 1.05); k.type = type; k.frequency.value = f; k.Q.value = q; v.gain.value = g; s.connect(k).connect(v).connect(air).connect(gain); beds.push({ air, wait: rand(2, 8) }); s.start(t, rand(0, s.buffer.duration - .1)); sources.push(s); if (swell || kind === 'fan') { const o = c.createOscillator(), d = c.createGain(); o.frequency.value = kind === 'fan' ? 3.1 : rand(.05, .12); d.gain.value = g * (kind === 'fan' ? .35 : swell * .55); o.connect(d).connect(v.gain); o.start(t); sources.push(o); } }
    this.layer = { gain, sources, beds }; this.engine = null;
    // The treadmill by the wall: a low motor and the belt going round. Louder when somebody is on it.
    if (P.belt) { const g = c.createGain(); g.gain.value = 0; g.connect(gain); this.layer.belt = g; const o = c.createOscillator(), k = c.createBiquadFilter(), n = c.createBufferSource(), nk = c.createBiquadFilter(), v = c.createGain(), l = c.createOscillator(), d = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 58; k.type = 'lowpass'; k.frequency.value = 190; o.connect(k).connect(g); n.buffer = this.noise.pink; n.loop = true; nk.type = 'bandpass'; nk.frequency.value = 700; v.gain.value = .6; l.frequency.value = 1.35; d.gain.value = .35; l.connect(d).connect(v.gain); n.connect(nk).connect(v).connect(g); for (const x of [o, n, l]) { x.start(t); sources.push(x); } }
    if (OUT.includes(place)) { const o = c.createOscillator(), n = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(), m = c.createGain(), side = c.createStereoPanner(); o.type = 'sawtooth'; o.frequency.value = 26; n.buffer = this.noise.brown; n.loop = true; m.gain.value = .5; k.type = 'lowpass'; k.frequency.value = 340; g.gain.value = 0; o.connect(k); n.connect(m).connect(k); k.connect(g).connect(side).connect(gain); o.start(t); n.start(t); sources.push(o, n); this.engine = { osc: o, gain: g, side }; }
  }

  // Building blocks: one note, one puff of noise.
  #note(bus, f, { at = 0, len = .3, gain = .1, type = 'sine', to = f, attack = .006, pan = 0 } = {}) { const c = this.ctx, t = this.now() + at, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); p.pan.value = pan; o.connect(g).connect(p).connect(bus); o.start(t); o.stop(t + len + .02); }
  #puff(bus, f, { at = 0, len = .06, gain = .1, type = 'bandpass', q = .8, to = f, kind = 'white', attack = .003, pan = 0 } = {}) { const c = this.ctx, t = this.now() + at, s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = this.noise[kind]; k.type = type; k.Q.value = q; k.frequency.setValueAtTime(f, t); if (to !== f) k.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); p.pan.value = pan; s.connect(k).connect(g).connect(p).connect(bus); s.start(t, rand(0, 4)); s.stop(t + len + .02); }
  // One foot landing, when it lands. Running is heavier; the pace comes from the legs themselves.
  step(floor, speed, far = 1, pan = 0) { const [type, f, len, snap, thud, low] = FLOOR[floor], b = far < 1 ? this.duck : this.bus.effects, v = (.5 + Math.min(1, speed / 5) * .6) * far, r = rand(.88, 1.12); this.#puff(b, f * r, { type, len: len * rand(.9, 1.2), gain: snap * v * .32, q: .7, pan }); this.#note(b, low * r, { len: .075, gain: thud * v * .5, to: low * .6, attack: .003, pan }); if (far === 1) this.steps = (this.steps || 0) + 1; }

  // Walking into something, by what it is made of. A run is a harder knock than a walk.
  bump(kind, speed) { if (!this.ctx || !this.levels.on) return; const b = this.bus.effects, v = Math.min(1, .35 + speed / 7), r = rand(.92, 1.08); if (kind === 'soft') { this.#puff(b, 700 * r, { len: .16, gain: .16 * v, q: .5, to: 380, attack: .015 }); this.#note(b, 74 * r, { len: .1, gain: .1 * v, to: 52 }); } else if (kind === 'person') this.#puff(b, 1500 * r, { len: .14, gain: .07 * v, q: .5, to: 800, attack: .03 }); else if (kind === 'metal') { this.#note(b, 118 * r, { len: .22, gain: .22 * v, to: 92 }); for (const [k, g] of [[1, .035], [2.7, .02]]) this.#note(b, 540 * k * r, { len: .28, gain: g * v }); } else if (kind === 'wood') { this.#puff(b, 420 * r, { len: .06, gain: .3 * v, q: 1.6 }); this.#note(b, 165 * r, { len: .11, gain: .24 * v, to: 118 }); } else { this.#note(b, 82 * r, { len: .16, gain: .42 * v, to: 48, attack: .003 }); this.#puff(b, 260 * r, { len: .09, gain: .26 * v, q: .7 }); } }
  // Now and then.
  _bird(g, pan) { const f = rand(2500, 4300), n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) this.#note(this.duck, f * rand(.92, 1.1), { at: i * rand(.1, .17), len: rand(.06, .12), gain: g, to: f * rand(.8, 1.25), attack: .012, pan }); }
  _koel(g, pan) { for (let i = 0; i < 4; i++) { const f = 950 + i * 70; this.#note(this.duck, f, { at: i * .85, len: .18, gain: g * .7, attack: .03, pan }); this.#note(this.duck, f * 1.05, { at: i * .85 + .2, len: .42, gain: g, to: f * 1.42, attack: .05, pan }); } }
  _horn(g, pan) { const f = rand(330, 460), twice = Math.random() < .5; for (let i = 0; i <= (twice ? 1 : 0); i++) for (const k of [1, 1.26]) this.#note(this.duck, f * k, { at: i * .24, len: .2, gain: g * .5, type: 'triangle', attack: .02, pan }); }
  _bell(g, pan) { for (let i = 0; i < 2; i++) for (const [k, v] of [[1, 1], [2.76, .5]]) this.#note(this.duck, 1850 * k, { at: i * .17, len: .5, gain: g * v, pan }); }
  _cooker(g, pan) { this.#puff(this.duck, 3300, { len: 1.5, gain: g, q: 9, to: 3700, attack: .25, pan }); }
  _clock(g) { this.tock = !this.tock; this.#puff(this.duck, this.tock ? 2600 : 2100, { len: .025, gain: g, q: 3 }); }
  _page(g, pan) { this.#puff(this.duck, 2600, { len: .24, gain: g * .7, q: .5, to: 5200, attack: .09, pan }); this.#puff(this.duck, 1700, { at: .2, len: .13, gain: g * .5, q: .6, attack: .02, pan }); }
  _typing(g, pan) { let at = 0; for (let i = 0, n = 6 + Math.random() * 14 | 0; i < n; i++) { at += Math.random() < .14 ? rand(.25, .5) : rand(.07, .17); this.#puff(this.duck, rand(1700, 3000), { at, len: .028, gain: g * rand(.5, 1), q: 1.4, pan }); } }
  _chair(g, pan) { this.#puff(this.duck, 260, { len: .34, gain: g, q: 5, to: 340, attack: .06, pan }); this.#note(this.duck, 95, { at: .36, len: .09, gain: g, pan }); }
  _cup(g, pan) { for (const [f, v] of [[2150, 1], [3420, .6], [5100, .3]]) this.#note(this.duck, f * rand(.96, 1.05), { len: .16, gain: g * v * .6, pan }); }
  _weight(g, pan) { for (const [f, v] of [[410, 1], [1130, .5], [1890, .3]]) this.#note(this.duck, f * rand(.95, 1.05), { len: .32, gain: g * v * .5, pan }); this.#note(this.duck, 70, { len: .15, gain: g, to: 45, pan }); }
  _squeak(g, pan) { this.#note(this.duck, 1500, { len: .1, gain: g, to: 2100, type: 'triangle', attack: .02, pan }); }

  _auto(g, pan) { const f = rand(26, 34), n = 9 + Math.random() * 8 | 0; for (let i = 0; i < n; i++) this.#note(this.duck, f * 3, { at: i / f * 1.7, len: .05, gain: g * Math.sin(Math.PI * (i + 1) / (n + 1)), type: 'square', to: f * 2, pan }); this.#puff(this.duck, 420, { len: n / f * 1.7 + .3, gain: g * .8, q: .6, to: 260, attack: .1, pan }); }
  _crow(g, pan) { for (let i = 0, n = 2 + Math.random() * 2 | 0; i < n; i++) { const f = rand(520, 620); this.#note(this.duck, f, { at: i * .42, len: .26, gain: g * .6, type: 'sawtooth', to: f * .8, attack: .03, pan }); this.#puff(this.duck, 1500, { at: i * .42, len: .24, gain: g, q: 2.5, to: 1150, attack: .03, pan }); } }
  _cricket(g, pan) { const f = rand(4100, 4700); for (let i = 0, n = 3 + Math.random() * 4 | 0; i < n; i++) for (let j = 0; j < 3; j++) this.#note(this.duck, f, { at: i * .38 + j * .045, len: .035, gain: g, attack: .008, pan }); }
  _dog(g, pan) { for (let i = 0, n = 1 + Math.random() * 3 | 0; i < n; i++) { const f = rand(330, 390), at = i * rand(.32, .45); this.#note(this.duck, f, { at, len: .13, gain: g * .8, type: 'sawtooth', to: f * .55, attack: .012, pan }); this.#puff(this.duck, 800, { at, len: .11, gain: g, q: 1.2, to: 500, attack: .01, pan }); } }
  _leaves(g, pan) { this.#puff(this.duck, 3200, { len: rand(1.6, 3), gain: g, q: .4, to: 4600, attack: .8, pan }); }
  _shutter(g, pan) { for (let i = 0; i < 9; i++) this.#puff(this.duck, rand(900, 1500), { at: i * .06, len: .05, gain: g * rand(.5, 1), q: 3, pan }); this.#note(this.duck, 120, { at: .56, len: .14, gain: g, to: 80, pan }); }
  _creak(g, pan) { this.#puff(this.duck, 480, { len: .3, gain: g, q: 11, to: 620, attack: .1, pan }); }
  _tap(g, pan) { for (let i = 0; i < 3; i++) this.#note(this.duck, rand(900, 1100), { at: i * rand(.55, .8), len: .07, gain: g, to: 1700, pan }); }
  _pen(g, pan) { for (let i = 0, n = 5 + Math.random() * 6 | 0; i < n; i++) this.#puff(this.duck, rand(3200, 4800), { at: i * rand(.12, .16), len: rand(.05, .1), gain: g * rand(.5, 1), q: .9, attack: .02, pan }); }
  _cough(g, pan) { for (let i = 0; i < 2; i++) { this.#puff(this.duck, 720, { at: i * .3, len: .14, gain: g, q: 1.1, to: 430, attack: .008, pan }); this.#note(this.duck, 170, { at: i * .3, len: .1, gain: g * .5, type: 'triangle', to: 120, pan }); } }
  _click(g, pan) { for (let i = 0, n = 1 + Math.random() * 2 | 0; i < n; i++) { const at = i * .16; this.#puff(this.duck, 3400, { at, len: .012, gain: g, q: 2, pan }); this.#puff(this.duck, 2700, { at: at + .07, len: .012, gain: g * .6, q: 2, pan }); } }
  _plates(g, pan) { for (let i = 0; i < 3; i++) for (const [f, v] of [[620, 1], [1490, .4]]) this.#note(this.duck, f * rand(.94, 1.06), { at: i * rand(.1, .16), len: .18, gain: g * v * (1 - i * .25), pan }); }
  _puffed(g, pan) { this.#puff(this.duck, 1100, { len: .34, gain: g, q: .8, to: 700, attack: .1, pan }); }
  _steel(g, pan) { for (let i = 0, n = 1 + Math.random() * 4 | 0; i < n; i++) { const at = i * rand(.09, .24), f = rand(2600, 3900); for (const [k, v] of [[1, 1], [1.53, .6], [2.31, .3]]) this.#note(this.duck, f * k, { at, len: rand(.12, .3), gain: g * v, attack: .002, pan }); } }
  _sizzle(g, pan) { this.#puff(this.duck, 6200, { len: rand(1.6, 3.2), gain: g, q: .5, to: 4300, attack: .06, pan }); }

  // What you do. Wood and strings, never coins and lasers.
  fx(name) { if (!this.ctx || !this.levels.on) return; this.last = this.now(); this[`$${name}`]?.(this.bus.effects); }
  // Any button that has no sound of its own.
  press() { if (this.ctx && this.now() - this.last > .08) this.fx('press'); }
  #pluck(b, f, at, gain = .13) { this.#note(b, f, { at, len: .9, gain, type: 'triangle' }); this.#note(b, f * 2, { at, len: .35, gain: gain * .35 }); this.#puff(b, 2600, { at, len: .012, gain: gain * .5 }); }
  $use(b) { this.#puff(b, 900, { len: .05, gain: .12, q: 1 }); this.#note(b, 190, { len: .07, gain: .1 }); }
  $door(b) { this.#puff(b, 520, { len: .06, gain: .22, q: 2 }); this.#puff(b, 240, { at: .1, len: .5, gain: .12, q: 1.2, to: 420, attack: .12 }); this.#note(b, 82, { at: .52, len: .16, gain: .24, to: 58 }); this.#puff(b, 1300, { at: .53, len: .04, gain: .12 }); }
  $map(b) { this.#puff(b, 1800, { len: .2, gain: .1, q: .5, to: 4200, attack: .06 }); this.#puff(b, 2600, { at: .16, len: .12, gain: .07, q: .5, attack: .03 }); }
  $cue(b) { this.#pluck(b, 587, 0, .06); this.#pluck(b, 740, .09, .06); }
  $accept(b) { this.#pluck(b, 392, 0); this.#pluck(b, 587, .13); }
  $start(b) { this.#pluck(b, 294, 0, .12); this.#puff(b, 500, { at: .02, len: .1, gain: .06, q: 1 }); }
  $done(b) { for (const [i, f] of [392, 494, 587, 784].entries()) this.#pluck(b, f, i * .12, .12); }
  $unlock(b) { for (const [i, f] of [294, 440, 587, 740, 880].entries()) this.#pluck(b, f, i * .2, .075); this.#puff(b, 3000, { len: 1.4, gain: .02, q: .5, to: 6500, attack: .7 }); }
  $time(b, later = 0) { for (const [i, f] of [523, 659, 784].entries()) this.#note(b, f, { at: later + i * .22, len: 1.2, gain: .16, attack: .02 }); }
  $later(b) { this.#pluck(b, 330, 0, .07); this.#pluck(b, 262, .14, .06); }
  // Around the house
  $water(b) { this.#puff(b, 2900, { len: 3.4, gain: .07, q: .4, attack: .15 }); this.#puff(b, 900, { len: 3.4, gain: .05, q: .6, attack: .2 }); }
  $pour(b) { this.#puff(b, 1500, { len: 1.4, gain: .06, q: 1.4, to: 2600, attack: .1 }); this.#note(b, 420, { len: 1.3, gain: .02, to: 760, attack: .1 }); }
  $flush(b) { this.#puff(b, 700, { at: 1.4, len: 2.2, gain: .12, q: .5, to: 300, attack: .3 }); this.#puff(b, 2200, { at: 1.6, len: 2.6, gain: .04, q: .4, attack: .5 }); }
  $brush(b) { for (let i = 0; i < 9; i++) this.#puff(b, 3400, { at: i * .28, len: .16, gain: .03, q: 1, to: i % 2 ? 2600 : 4200, attack: .04 }); }
  $sizzle(b) { this.#puff(b, 6200, { len: 3.2, gain: .035, q: .5, to: 4300, attack: .2 }); this.#puff(b, 340, { len: 3, gain: .03, attack: .2 }); }
  $machine(b) { for (let i = 0; i < 4; i++) this.#puff(b, 160, { at: i * .8, len: .7, gain: .12, q: .8, to: 220, attack: .2 }); }
  $steel(b) { for (let i = 0; i < 3; i++) this.#note(b, rand(1900, 2700), { at: i * rand(.7, 1), len: .16, gain: .014, type: 'triangle' }); }
  $page(b) { this.#puff(b, 2600, { len: .24, gain: .05, q: .5, to: 5200, attack: .09 }); }
  $sit(b) { this._chair(.07, 0); this.#puff(b, 420, { at: .1, len: .12, gain: .09, q: .7 }); }
  $press(b) { this.#puff(b, 1500 * rand(.94, 1.06), { len: .022, gain: .05, q: 1.2 }); this.#note(b, 310, { len: .035, gain: .025 }); }
  $some(b) { this.#pluck(b, 392, 0, .1); this.#pluck(b, 494, .13, .08); }
  $served(b) { for (const [f, at] of [[2900, 0], [3400, .11]]) this.#note(b, f, { at, len: .22, gain: .025 }); this.#note(b, 150, { at: .02, len: .09, gain: .13, to: 95 }); }
  $hello(b) { this.#pluck(b, 494, 0, .05); }
}
