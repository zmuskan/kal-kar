// The things in the flat that move: doors, taps, the stove, the fridge, the fan, the television and the bed cover.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { HOME, DOORS } from './home.js';
const STEEL = '#b4b5b1', PI = Math.PI;

export class Fixtures {
  constructor(scene, mats, city) {
    this.city = city; this.all = []; this.on = {}; this.shut = null;
    const made = (draw, x, y, z, turn = 0, room = 'flat') => { const k = new Kit(), g = new THREE.Group(); draw(k); for (const m of k.build(mats, g)) { m.castShadow = false; m.receiveShadow = true; } g.position.set(x, y, z); g.rotation.y = turn; g.userData.room = room; g.visible = false; scene.add(g); this.all.push(g); return g; };
    this.made = made; const X = HOME.x, Z = HOME.z;
    this.doors = Object.entries(DOORS).map(([id, d]) => ({ id, x: X + d.x, z: Z + d.z, u: 0, g: made(k => { k.box('wood', 0, .01, d.w / 2, .045, 2.07, d.w - .02, '#7a5a42'); for (const y of [.18, 1.12]) for (const s of [-1, 1]) k.box('wood', s * .024, y, d.w / 2, .012, .78, d.w - .3, '#8f6d52'); for (const s of [-1, 1]) k.box('metal', s * .045, 1.0, d.w - .09, .05, .03, .11, '#c9a562'); }, X + d.x, 0, Z + d.z - d.w / 2) }));
    this.fan = made(k => { k.turned('metal', 0, -.02, 0, [[.001, 0], [.11, .01], [.12, .06], [.05, .1], [.001, .1]], '#6a4a37', 18); for (let i = 0; i < 3; i++) k.within(0, .03, 0, i * PI * 2 / 3, () => k.slab('wood', [[.1, 0], [.72, 0], [.72, .012], [.1, .012]], 0, .13, '#8a6a4c', .003)); }, X + .5, HOME.h - .36, Z + .35); made(k => k.tube('metal', [[0, 0, 0], [0, .3, 0]], .014, '#6a4a37', 6, 2), X + .5, HOME.h - .3, Z + .35);
    const f = city.fridge; this.fridge = [[1.02, .68, .42], [.06, .94, .6]].map(([y, h]) => made(k => { k.box('trim', .345, 0, 0, .69, h, .045, '#a04a3c'); k.box('metal', .62, h * .3, .04, .025, h * .4, .03, STEEL); }, f.x, y, f.z - .355, f.turn)); this.fridge.forEach((g, i) => { g.position.set(f.x, i ? .05 : 1.02, f.z + .7 - .355 - .345); });
    const stream = (x, y0, y1, z, r = .009) => made(k => k.tube('water', [[0, y0, 0], [0, y1, 0]], r, '#dfe9ea', 6, 2), X + x, 0, Z + z); mats.water ??= new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .55, roughness: .15 });
    this.basin = stream(-3.35, .83, 1.05, 4.12); this.tap = stream(4.6, .88, 1.11, -4.06);
    const s = city.stove; this.flame = made(k => { for (let i = 0; i < 12; i++) k.within(0, 0, 0, i * PI / 6, () => k.turned('glow', .06, -.02, 0, [[.007, 0], [.008, .012], [.001, .03]], new THREE.Color(.35, .75, 2.4), 6)); }, s.x, s.y, s.z); this.pan = made(k => { k.turned('metal', 0, 0, 0, [[.001, .004], [.1, .004], [.135, .05], [.128, .05], [.095, .012], [.001, .01]], '#33363a', 22); k.turned('trim', 0, .012, 0, [[.001, .022], [.06, .02], [.11, .004]], '#d0a848', 18); k.tube('wood', [[-.13, .04, 0], [-.32, .07, 0]], .012, '#5a4334', 6, 3); }, s.x, s.y + .01, s.z);
    this.puffs = Array.from({ length: 5 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#d8d4cc', transparent: true, opacity: 0, depthWrite: false, map: soft() })); m.visible = false; scene.add(m); return m; });
    const bed = (up) => made(k => { const o = up ? [[-.84, .3], [-.83, .5], [-.3, .52], [.02, .62], [.2, .73], [.5, .73], [.68, .6], [.83, .5], [.84, .3]] : [[-.84, .32], [-.83, .5], [-.4, .515], [.4, .515], [.83, .5], [.84, .32]]; k.within(up ? .3 : .42, 0, 0, PI / 2, () => k.slab('cloth', o.map(([a, b]) => [-a, b]).reverse(), 0, up ? 1.5 : 1.22, '#6d7762', .035)); if (!up) k.slab('cloth', [[-.28, .5], [-.1, .5], [-.1, .55], [-.28, .55]], 0, 1.62, '#8a937c', .02); }, X - 5.08, 0, Z - 2.2); this.cover = bed(false); this.over = bed(true);
    // the television is one small picture, painted again a few times a second and only while it is on
    const c = this.canvas = document.createElement('canvas'); c.width = 160; c.height = 90; this.picture = new THREE.CanvasTexture(c); this.picture.colorSpace = THREE.SRGBColorSpace; const tv = city.tv; this.screen = new THREE.Mesh(new THREE.PlaneGeometry(tv.w, tv.h), new THREE.MeshBasicMaterial({ map: this.picture })); this.screen.position.set(tv.x + .003, tv.y, tv.z); this.screen.rotation.y = tv.turn; this.screen.visible = false; scene.add(this.screen);
    this.plates = new Map();
  }
  // A plate in front of someone. Asking again replaces it; `null` clears it.
  plate(draw, at) { const old = this.plates.get('you'); if (old) { old.removeFromParent(); this.all.splice(this.all.indexOf(old), 1); old.traverse(m => m.geometry?.dispose()); this.plates.delete('you'); } if (draw) { const g = this.made(draw, at.x, at.y + .005, at.z); g.visible = this.room === 'flat'; this.plates.set('you', g); } }
  show(room) { this.room = room; for (const g of this.all) g.visible = g.userData.room === room; for (const m of this.puffs) m.visible = false; this.screen.visible = false; this.update(0, 0, []); }
  run(what, on) { if (what) this.on[what] = on; }
  // Doors open for whoever comes near and swing shut behind them. While `shut` names a door, it stays closed.
  update(dt, t, people) {
    if (this.room !== 'flat') return; const on = this.on;
    for (const d of this.doors) { const near = this.shut !== d.id && people.some(p => Math.hypot(p.x - d.x, p.z - d.z) < 1.75); d.u += ((near ? 1 : 0) - d.u) * (1 - Math.exp(-dt * (near ? 9 : 3.5))); d.g.rotation.y = -d.u * 1.62; }
    this.fan.rotation.y = t * 5.5 % (PI * 2); this.fridge.forEach((g, i) => { g.userData.u = (g.userData.u || 0) + ((on.fridge && !i ? 1 : 0) - (g.userData.u || 0)) * (1 - Math.exp(-dt * 5)); g.rotation.y = this.city.fridge.turn - g.userData.u * 1.5; });
    this.basin.visible = !!on.water; this.tap.visible = !!on.tap; this.flame.visible = this.pan.visible = !!on.stove; this.over.visible = !!on.duvet; this.cover.visible = !on.duvet; this.screen.visible = !!on.tv;
    this.puffs.forEach((m, i) => { m.visible = !!on.stove; if (!m.visible) return; const u = (t * .45 + i / 5) % 1, s = this.city.stove; m.position.set(s.x + Math.sin(i * 2.1 + t) * .04, s.y + .1 + u * .75, s.z + Math.cos(i * 1.7 + t * .8) * .04); m.scale.setScalar(.12 + u * .3); m.material.opacity = .28 * Math.sin(Math.PI * u); });
    if (on.tv && t - (this.painted ?? -1) > .14) { this.painted = t; this.#paint(t); }
  }
  // An old cricket match, more or less.
  #paint(t) { const g = this.canvas.getContext('2d'), cut = Math.floor(t / 4) % 3; g.fillStyle = cut === 1 ? '#7fa0b4' : '#5d7a45'; g.fillRect(0, 0, 160, 90); if (cut === 0) { g.fillStyle = '#c8b283'; g.fillRect(66, 20, 28, 70); const u = t % 2 / 2; for (const [x, y, c] of [[80, 24, '#e8e4da'], [76, 74, '#d9c04a'], [30, 40, '#e8e4da'], [128, 54, '#e8e4da']]) { g.fillStyle = c; g.fillRect(x - 3, y - 8, 6, 12); g.fillStyle = '#5a3a28'; g.fillRect(x - 2, y - 12, 4, 4); } g.fillStyle = '#a02c20'; g.fillRect(79 - u * 2, 28 + u * 42, 3, 3); } else if (cut === 1) { for (let i = 0; i < 90; i++) { g.fillStyle = ['#c98a3c', '#e8e4da', '#4d6f8a', '#a4452f'][(i * 7 + Math.floor(t * 3)) % 4]; g.fillRect(i * 13 % 160, 40 + (i % 9) * 5 + Math.sin(t * 6 + i) * 1.5, 7, 6); } } else { g.fillStyle = '#5a3a28'; g.fillRect(64, 22, 32, 34); g.fillStyle = '#2f5a8a'; g.fillRect(52, 56, 56, 34); g.fillStyle = '#1f3a5a'; g.fillRect(60, 14, 40, 12); } g.fillStyle = '#17222e'; g.fillRect(0, 78, 160, 12); g.fillStyle = '#f2efe6'; g.font = '8px sans-serif'; g.fillText(`IND ${212 + Math.floor(t / 9) % 60}/4`, 6, 87); this.picture.needsUpdate = true; }
}
let puff; function soft() { if (puff) return puff; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); return puff = new THREE.CanvasTexture(c); }
