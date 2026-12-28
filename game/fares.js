// People who take autos. Someone comes out of a door, walks to an auto that is waiting, gets in, and gets out where it stops.
import { HOMES } from './lives.js';
import { turnTo } from './physics.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const beside = c => ({ x: c.x + Math.cos(c.turn) * 1.5, z: c.z - Math.sin(c.turn) * 1.5 }); // on the kerb side: everyone drives on the left

export class Fares {
  // `dress(i)` gives a body for passenger i, or null where nothing is drawn. `ground` is the height underfoot.
  constructor(traffic, ways, ground, { count = 2, dress = () => null, change = () => {}, rnd = Math.random } = {}) {
    Object.assign(this, { traffic, ways, ground, change, rnd, trips: 0 }); this.list = Array.from({ length: count }, (_, i) => ({ id: i, state: 'home', left: 4 + i * 25, p: { x: 0, y: 0, z: 0 }, turn: 0, speed: 0, body: dress(i) })); traffic.stopped = c => { if (c.guest) { c.arrived = 1.5; c.rest = Math.max(c.rest, 6); } const f = c.fare; if (f) { f.state = 'paying'; f.left = 1.6; c.rest = Math.max(c.rest, 6); } };
  }
  // ——— For the neighbours, who do their own walking ———
  // An auto that is waiting close to `q`, with a free place to stop near `to`. Both are kept for them. Null if walking is as quick.
  hail(q, to) {
    const near = this.traffic.cars.filter(c => this.#idle(c) && far(c, q.p) < 36).sort((a, b) => far(a, q.p) - far(b, q.p))[0]; if (!near) return null;
    const bay = this.traffic.roads.bays.filter(b => b.taken === null && b !== near.bay && far(b, to) < 34).sort((a, b) => far(a, to) - far(b, to))[0]; if (!bay || far(near, to) - far(bay, to) < 20) return null;
    bay.taken = near.id; Object.assign(near, { called: q, want: bay, arrived: 0, rest: Math.max(near.rest, 4), patience: 80 }); return near;
  }
  leave(c, q) { c.called = null; c.guest = q; c.rest = 1.4; }
  let(c) { if (c.want && c.state === 'parked' && c.want !== c.bay) c.want.taken = null; c.called = c.guest = c.want = null; c.arrived = 0; }
  #idle(c) { return c.kind === 'auto' && c.state === 'parked' && c.rest > 2 && !c.fare && !c.called && !c.guest; }
  dots() { return this.list.filter(f => f.state === 'walk' || f.state === 'off').map(f => f.p); }
  #call(f) {
    const autos = this.traffic.cars.filter(c => this.#idle(c)), all = Object.values(HOMES); let best = null; for (const c of autos) for (const h of all) { const d = far(c, h); if (d < 34 && (!best || d < best.d)) best = { c, h, d }; }
    f.left = 6; if (!best) return; const { c, h } = best, path = this.ways.find(h, beside(c)); if (!path) return; c.called = f; Object.assign(f, { state: 'walk', c, path: [...path.slice(1), beside(c)], left: 60, turn: h.turn }); Object.assign(f.p, { x: h.x, z: h.z });
  }
  #walk(f, dt) { const w = f.path[0]; if (!w) { f.speed = 0; return true; } const d = far(f.p, w), a = Math.atan2(w.x - f.p.x, w.z - f.p.z); if (d < .3) { f.path.shift(); return !f.path.length; } f.turn += turnTo(f.turn, a) * Math.min(1, dt * 7); f.speed = 1.4; f.p.x += (w.x - f.p.x) / d * Math.min(d, 1.4 * dt); f.p.z += (w.z - f.p.z) / d * Math.min(d, 1.4 * dt); return false; }
  update(dt, t, hour, show) {
    for (const c of this.traffic.cars) if (c.called && c.want) { c.rest = Math.max(c.rest, 2.5); if ((c.patience -= dt) < 0) this.let(c); }
    for (const f of this.list) {
      f.left -= dt; const c = f.c;
      if (f.state === 'home') { if (f.left < 0 && hour > 6 && hour < 23.5) this.#call(f); }
      else if (f.state === 'walk') { c.rest = Math.max(c.rest, 2.5); if (this.#walk(f, dt)) { c.fare = f; c.called = null; f.state = 'ride'; f.bay = c.bay; c.rest = 1.5; } else if (f.left < 0) { c.called = null; f.state = 'home'; f.left = 10; } }
      else if (f.state === 'paying') { if (f.left < 0) { const at = beside(c); Object.assign(f.p, at); c.fare = null; this.trips++; const door = Object.values(HOMES).sort((a, b) => far(a, at) - far(b, at))[Math.floor(this.rnd() * 2)], path = this.ways.find(at, door); f.path = path ? path.slice(1) : []; f.state = 'off'; f.left = 90; } }
      else if (f.state === 'off') { if (this.#walk(f, dt) || f.left < 0) { f.state = 'home'; f.speed = 0; f.left = 15 + this.rnd() * 30; this.change(f); } }
      this.#show(f, dt, t, show);
    }
  }
  #show(f, dt, t, show) {
    const b = f.body; if (!b) return; const g = b.group, inside = f.state === 'ride' || f.state === 'paying', home = inside ? f.c.group : this.scene; g.visible = show && f.state !== 'home'; if (home && g.parent !== home) home.add(g); if (!g.visible) return;
    if (inside) { g.position.set(-.2, .5, -.48); g.rotation.y = 0; b.update(dt, t, { pose: 'sit', chair: { y: .5, kind: 'ride' } }); } else { f.p.y = this.ground(f.p.x, f.p.z); g.position.set(f.p.x, f.p.y, f.p.z); g.rotation.y = f.turn; b.update(dt, t, { speed: f.speed }); }
  }
}
