// How a body uses furniture. Every seat and bed in the city is one of these kinds, so nothing is animated chair by chair.
// An anchor is { x, z, y, turn, kind, desk, floor }: where the hips go, how high the surface is, and which way you face.
import { turnTo } from './physics.js';
const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// recline: how far the back leans. tuck: how far the feet are drawn in under the knees. spread: how far the knees fall apart.
export const KINDS = {
  chair: { recline: .05, tuck: .1, spread: .05 }, desk: { recline: -.06, tuck: .14, spread: .04 }, bench: { recline: .12, tuck: -.05, spread: .07 },
  stool: { recline: -.03, tuck: .16, spread: .1 }, sofa: { recline: .33, tuck: -.12, spread: .08 }, edge: { recline: .02, tuck: .06, spread: .05 }, ride: { recline: .02, tuck: .1, spread: .1 },
  stand: { recline: 0, tuck: 0, spread: 0, stand: true }, bed: { recline: 0, tuck: 0, spread: .02, lie: true },
};
export const kindOf = a => KINDS[a?.kind] || KINDS[a?.desk ? 'desk' : 'chair'];
export const UNDER = .098; // from the hip joint down to what you are sitting on

// Where the hip, knee and ankle end up on a surface `y` high, so that the soles rest on the floor. Heights are from the floor, z is forward.
export function seated(frame, y, { tuck = .1 } = {}, floor = 0) {
  const thigh = frame.hip - frame.knee, shin = frame.knee - frame.ankle, hip = y + UNDER * (frame.hip / .93) * (frame.m ? (frame.m.thigh + frame.m.hips) / 2 : 1), ankle = floor + frame.ankle;
  const kneeY = Math.min(hip + thigh * .55, ankle + shin * Math.cos(tuck)), drop = Math.max(-thigh, Math.min(thigh, hip - kneeY)), kneeZ = Math.sqrt(thigh * thigh - drop * drop);
  return { hip, knee: { y: hip - drop, z: kneeZ }, ankle: { y: ankle, z: kneeZ - shin * Math.sin(tuck) } };
}

const spot = (a, forward, right) => ({ x: a.x + Math.sin(a.turn) * forward + Math.cos(a.turn) * right, z: a.z + Math.cos(a.turn) * forward - Math.sin(a.turn) * right });
// Where the feet are while you lower yourself. In front of a free seat; beside a chair that has a table in front of it.
export function stanceOf(a, from) {
  if (kindOf(a).stand) return { x: a.x, z: a.z, turn: a.turn }; if (a.edge) return { ...spot(a.edge, .36, 0), turn: a.edge.turn };
  if (!a.desk && !a.side) return { ...spot(a, .36, 0), turn: a.turn };
  const r = a.side || (Math.hypot(from.x - spot(a, 0, .5).x, from.z - spot(a, 0, .5).z) < Math.hypot(from.x - spot(a, 0, -.5).x, from.z - spot(a, 0, -.5).z) ? 1 : -1); return { ...spot(a, .06, r * .48), turn: a.turn };
}
// Places to step off to, best first.
export const exitsOf = a => a.edge ? [spot(a.edge, .62, 0)] : a.out ? [a.out] : kindOf(a).stand ? [a] : [...(a.desk ? [] : [[.62, 0]]), [0, .62], [0, -.62], [-.62, 0], [.62, 0], [0, .95], [0, -.95], [.95, 0]].map(([f, r]) => spot(a, f, r));

// Getting on and off something: walk to it, turn round, lower yourself; later the same thing backwards.
export class Perch {
  constructor(anchor, from) { this.a = anchor; this.at = { x: from.x, z: from.z, turn: from.turn }; this.stance = stanceOf(anchor, from); this.phase = 'go'; this.down = 0; this.flat = 0; this.speed = 0; this.time = 0; }
  get settled() { return this.phase === 'on'; }
  leave(exit) { this.exit = exit || this.stance; if (this.phase === 'go' || kindOf(this.a).stand) { this.phase = 'done'; return; } this.phase = 'up'; }
  #walk(to, dt, face) {
    const dx = to.x - this.at.x, dz = to.z - this.at.z, d = Math.hypot(dx, dz), k = 1 - Math.exp(-dt * 10), step = Math.min(d, dt * (this.time > 1 ? 4 : 1.5)); this.speed = d > .03 ? Math.min(1.3, step / Math.max(dt, .001)) : 0;
    if (d > .001) { this.at.x += dx / d * step; this.at.z += dz / d * step; } const front = face ?? this.stance.turn, want = d > .35 && face === undefined ? Math.atan2(dx, dz) : front; this.at.turn += turnTo(this.at.turn, want) * k; return d - step < .02 && Math.abs(turnTo(this.at.turn, front)) < .12;
  }
  step(dt) {
    const a = this.a, s = this.stance, { lie, stand } = kindOf(a); this.time += dt; this.speed = 0;
    if (this.phase === 'go') { if (this.#walk(s, dt, undefined) || this.time > 2.2) { this.phase = stand ? 'on' : 'down'; this.from = { ...this.at }; this.time = 0; } }
    else if (this.phase === 'down') { this.down = Math.min(1, this.down + dt / .95); if (this.down === 1) { this.flat = lie ? Math.min(1, this.flat + dt / 1.5) : 0; if (!lie || this.flat === 1) this.phase = 'on'; } }
    else if (this.phase === 'up') { this.from = s; if (this.flat > 0) this.flat = Math.max(0, this.flat - dt / 1.4); else if ((this.down = Math.max(0, this.down - dt / .8)) === 0) { this.phase = 'leave'; this.time = 0; } }
    else if (this.phase === 'leave') { if (this.#walk(this.exit, dt, this.at.turn) || this.time > .8) { this.at.x = this.exit.x; this.at.z = this.exit.z; this.phase = 'done'; } }
    if (['down', 'on', 'up'].includes(this.phase) && !stand) { // the feet stay put: the hips travel back exactly as far as they sink
      const e = smooth(this.down), f = this.from || s, sit = a.edge || a, u = smooth(this.flat), mid = lie && a.edge ? { x: sit.x + (a.x - sit.x) * u, z: sit.z + (a.z - sit.z) * u } : a; this.at.x = f.x + (mid.x - f.x) * e; this.at.z = f.z + (mid.z - f.z) * e;
      const face = lie && a.edge ? a.edge.turn + turnTo(a.edge.turn, a.turn) * u : a.turn; this.at.turn += turnTo(this.at.turn, face) * (lie && this.flat > 0 ? 1 : 1 - Math.exp(-dt * 12));
    }
    return this;
  }
}
