// A face that moves. Every expression is a mixture of named shapes on the model, eased in and out; the eyes turn in their sockets and the lids follow them.
import { image } from './library.js';
import * as THREE from 'three';
import { blend } from '../looks.js';
export const FULL = ['Expr_BlinkL', 'Expr_BlinkR', 'Expr_SquintL', 'Expr_SquintR', 'Expr_WideL', 'Expr_WideR', 'Expr_BrowUpL', 'Expr_BrowUpR', 'Expr_BrowDownL', 'Expr_BrowDownR', 'Expr_BrowInnerL', 'Expr_BrowInnerR', 'Expr_Smile', 'Expr_Frown', 'Expr_MouthOpen', 'Expr_Part', 'Expr_Pucker', 'Expr_Press'];
export const FEW = [['Expr_BlinkL', 'Expr_BlinkR'], ['Expr_MouthOpen'], ['Expr_Smile']]; // for people further off
const both = (n, v) => ({ [`${n}L`]: v, [`${n}R`]: v }), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const MOODS = {
  neutral: { Smile: .26, ...both('BrowInner', .3), ...both('BrowUp', .12) }, listening: { ...both('BrowInner', .55), ...both('BrowUp', .3), Smile: .2 }, thinking: { BrowUpL: .55, BrowDownR: .4, Press: .3 }, teasing: { BrowUpR: .7, Smile: .42, ...both('Squint', .3) }, laughing: { Smile: .95, MouthOpen: .34, ...both('Squint', .55), ...both('BrowUp', .35) },
  proud: { Smile: .62, Part: .2, ...both('BrowUp', .3) }, disappointed: { Frown: .55, ...both('BrowInner', .8), BlinkL: .22, BlinkR: .22 }, encouraging: { Smile: .5, ...both('BrowInner', .3) }, serious: { ...both('BrowDown', .5), Press: .2 },
};
export class Face {
  constructor() { this.mood = 'neutral'; this.now = Object.fromEntries(FULL.map(n => [n, 0])); this.meshes = []; this.bones = null; this.at = null; this.look = [0, 0]; this.lids = null; this.mouth = null; }
  set(mood) { if (MOODS[mood]) this.mood = mood; }
  // Blinks by itself, glances away now and then, and opens the mouth with the loudness of whatever is being said, from 0 to 1. `eyes` is right and down, in small units.
  update(t, loud = 0, eyes = null) {
    const dt = clamp(t - (this.at ?? t), 0, .1), N = this.now, M = MOODS[this.mood]; this.at = t;
    this.glance ??= t + 1.5; if (t > this.glance) { const away = !this.off && Math.random() < .55; this.off = away ? [(Math.random() - .5) * .34, (Math.random() - .5) * .14] : null; this.glance = t + (away ? .5 + Math.random() * .9 : 1.6 + Math.random() * 2.8); }
    this.next ??= t + 1 + Math.random() * 3; const b = t - this.next, shut = b < 0 ? 0 : b < .07 ? b / .07 : b < .11 ? 1 : b < .24 ? 1 - (b - .11) / .13 : (this.next = t + 2 + Math.random() * 4, 0);
    const say = Math.min(1, loud * 1.5), wob = say > .05 ? .5 + .5 * Math.sin(t * 17 + Math.sin(t * 7) * 2) : 0;
    for (const n of FULL) { const k = n.slice(5); let to = M[k] || 0; if (k === 'MouthOpen') to = Math.max(to * (1 - say), say * (.16 + .34 * wob)); if (k === 'Pucker') to += say * .3 * (1 - wob); if (k === 'Smile' && say > .05) to *= .7; N[n] += (to - N[n]) * (1 - Math.exp(-(/MouthOpen|Pucker/.test(k) ? 26 : 9) * dt)); }
    const want = [clamp((eyes?.[0] || 0) * .07 + (this.off?.[0] || 0), -.5, .5), clamp((eyes?.[1] || 0) * .05 + (this.off?.[1] || 0), -.3, .3)]; for (const i of [0, 1]) this.look[i] += (want[i] - this.look[i]) * (1 - Math.exp(-28 * dt));
    if (this.bones) for (const s of ['L', 'R']) this.bones[`eye${s}`].rotation.set(this.look[1], this.look[0], 0);
    const lid = clamp(this.look[1] * .9, -.1, .3); for (const m of this.meshes) { const I = m.morphTargetInfluences; if (!I) continue; if (I.length === FEW.length) { I[0] = Math.max(shut, N.Expr_BlinkL); I[1] = N.Expr_MouthOpen; I[2] = N.Expr_Smile; } else FULL.forEach((n, i) => { I[i] = /Blink/.test(n) ? clamp(Math.max(shut, N[n] + lid * (1 - shut)), 0, 1) : /Wide/.test(n) ? N[n] + Math.max(0, -this.look[1]) : N[n]; }); }
  }
  dispose() {}
}

// The picture for the small parts: eyes in the colour chosen, brows and lashes in the colour of the hair.
const made = new Map(); export function faceSheet({ iris, brow, browId, big }) {
  const key = [iris, brow, browId, big].join(); if (made.has(key)) return made.get(key); const S = big ? 512 : 256, c = Object.assign(document.createElement('canvas'), { width: S * 2, height: S }), g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4;
  // Plain eyes until the pictures arrive, so that nobody is seen without any.
  g.fillStyle = '#d9d4cd'; g.fillRect(0, 0, S, S); for (const [x, y] of [[.7055, .2985], [.2925, .707]]) for (const [r, colour] of [[.118, iris], [.05, '#120d0c']]) { g.fillStyle = colour; g.beginPath(); g.arc(x * S, y * S, r * S, 0, 7); g.fill(); }
  t.userData.ready = Promise.all([image('eyes'), image(`brow_${browId}`), image('lash_01'), image('teeth')]).then(([e, b, l, th]) => {
    g.drawImage(e, 0, 0, S, S); for (const [x, y] of [[.7055, .2985], [.2925, .707]]) { const r = .12 * S, X = x * S, Y = y * S; const q = document.createElement('canvas'); q.width = q.height = Math.ceil(r * 2); const p = q.getContext('2d'); p.beginPath(); p.arc(r, r, r * .985, 0, 7); p.clip(); p.filter = 'grayscale(1) brightness(1.35) contrast(1.2)'; p.drawImage(e, (x - .12) * e.width, (y - .12) * e.height, .24 * e.width, .24 * e.height, 0, 0, r * 2, r * 2); p.filter = 'none'; p.globalCompositeOperation = 'multiply'; p.fillStyle = iris; p.fillRect(0, 0, r * 2, r * 2); g.drawImage(q, X - r, Y - r); }
    const h = S / 2, tinted = (i, colour, x, y, w) => { const q = document.createElement('canvas'); q.width = q.height = w; const p = q.getContext('2d'); p.drawImage(i, 0, 0, w, w); p.globalCompositeOperation = 'source-atop'; p.globalAlpha = .82; p.fillStyle = colour; p.fillRect(0, 0, w, w); g.drawImage(q, x, y); }; tinted(b, brow, S, 0, h); tinted(l, blend('#120d0c', brow, .25), S + h, 0, h); g.drawImage(th, S, h, h, h); t.needsUpdate = true;
  }); if (made.size > 40) { const [k, old] = made.entries().next().value; made.delete(k); old.dispose(); } made.set(key, t); return t;
}
// Where each small part keeps its picture on that sheet: left edge, top edge, size.
export const PLACE = { eyes: [0, 0, .5, 1], brow: [.5, 0, .25, .5], lash: [.75, 0, .25, .5], teeth: [.5, .5, .25, .5] };
