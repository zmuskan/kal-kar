// How a body moves. Feet are placed first, then the knees and hips are solved to reach them, so the feet do not slide.
import { smooth, lerp } from './skin.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const GAIT = { // reach of one step on the ground, share of time the foot is down, lift of the foot in the air
  walk: { reach: .66, down: .6, lift: .075, drop: .022, bob: .013, lean: .035, arm: .42, elbow: -.32, twist: .09 },
  run: { reach: .82, down: .36, lift: .27, drop: .062, bob: .036, lean: .2, arm: .85, elbow: -1.5, twist: .16 },
};
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

export class Motion {
  constructor(c) { this.c = c; this.p = 0; this.go = 0; this.run = 0; this.turn = 0; this.talk = 0; this.act = 0; this.sway = [0, 0]; this.look = [0, 0]; this.y0 = c.frame.hip; }
  // speed in m/s, turning in rad/s. talking: true while speaking. interact: seconds since a hand was reached out, or null.
  update(dt, t, { speed = 0, turning = 0, talking = false, interact = null, lookAt = [0, 0], sit = false }) {
    const B = this.c.bones, f = this.c.frame, k = f.hip / .93;
    this.go = damp(this.go, clamp(speed / 1.2, 0, 1), 11, dt); this.run = damp(this.run, smooth(2.4, 4.2, speed), 8, dt); this.turn = damp(this.turn, clamp(turning, -4, 4), 7, dt); this.talk = damp(this.talk, talking ? 1 : 0, 6, dt);
    const go = this.go, r = this.run, g = Object.fromEntries(Object.keys(GAIT.walk).map(n => [n, lerp(GAIT.walk[n], GAIT.run[n], r)]));
    if (speed > .05) this.p = (this.p + speed * dt / (g.reach * k / g.down)) % 1; // one full cycle covers exactly the ground the feet do
    const p = this.p, still = 1 - go, breath = Math.sin(t * 1.7), shift = Math.sin(t * .55);
    const hipDrop = go * (g.drop + g.bob * Math.cos(p * TAU * 2 + (r > .5 ? 2.2 : .3))) + still * .006 * (1 + breath * .3);
    B.hips.position.set(go * .018 * Math.sin(p * TAU) * (1 - r * .6) + still * shift * .012, f.hip - hipDrop, 0);
    const lean = go * g.lean, pelvis = go * g.twist * Math.sin(p * TAU + 1.2);
    B.hips.rotation.set(lean * .35, pelvis * .8, go * .035 * Math.sin(p * TAU) + still * shift * .018 - this.turn * .012 * go);
    B.spine.rotation.set(lean * .4 + still * .01 * breath, -pelvis * .7, -B.hips.rotation.z * .8 - this.turn * .018 * go);
    B.chest.rotation.set(lean * .25 + breath * .012 * (1 + r), -pelvis * 1.1, -this.turn * .02 * go);
    this.#leg('L', p, g, go, k, f); this.#leg('R', (p + .5) % 1, g, go, k, f);
    // Arms swing against the legs.
    const gest = this.talk, w = Math.sin(t * 2.3), w2 = Math.sin(t * 3.1 + 1);
    for (const [s, d, q] of [['L', 1, 0], ['R', -1, .5]]) {
      const c = Math.cos((p + q) * TAU + .35), a = B[`arm${s}`], e = B[`fore${s}`], h = B[`hand${s}`];
      a.rotation.set(go * (g.arm * c + r * .18) + still * (.03 + .015 * breath), 0, d * (lerp(.13, .1, go) + r * .1 + .012 * breath * still));
      e.rotation.set(lerp(-.22, g.elbow + go * .22 * (c - .2) * (1 - r * .3), go), 0, 0); h.rotation.set(-.08, 0, d * -.05);
      if (gest > .01 && still > .4) { const m = gest * still * (s === 'R' ? 1 : .55); a.rotation.x += m * (-.32 - .1 * w); a.rotation.z += m * d * .1; e.rotation.x += m * (-1.1 - .28 * (s === 'R' ? w : w2)); e.rotation.y += m * d * -.35; h.rotation.x += m * .3 * w2; h.rotation.y += m * d * .9; }
    }
    if (interact !== null) { const m = smooth(0, .22, interact) * (1 - smooth(.55, .95, interact)); B.armR.rotation.x = lerp(B.armR.rotation.x, -1.25, m); B.armR.rotation.z = lerp(B.armR.rotation.z, -.06, m); B.foreR.rotation.x = lerp(B.foreR.rotation.x, -.42, m); B.handR.rotation.x = lerp(B.handR.rotation.x, -.25, m); B.chest.rotation.y += m * .16; B.spine.rotation.x += m * .07; }
    // The head stays level while the body moves, and turns towards whatever has its attention.
    this.look[0] = damp(this.look[0], clamp(lookAt[0], -1.05, 1.05), 6, dt); this.look[1] = damp(this.look[1], clamp(lookAt[1], -.4, .4), 6, dt);
    const calm = still * (1 - Math.min(1, Math.abs(this.look[0]) * 5)), y = this.look[0] + calm * .16 * Math.sin(t * .37) * smooth(.2, .8, Math.abs(Math.sin(t * .19)));
    B.neck.rotation.set(-lean * .35 + this.look[1] * .4, y * .4, 0); B.head.rotation.set(-lean * .55 + this.look[1] * .6 + gest * .045 * w2, y * .6 + this.turn * .06 * go, gest * .035 * w + this.turn * .015);
    // Long hair trails behind the movement.
    this.sway[0] = damp(this.sway[0], go * (.1 + r * .42) + .05 * go * Math.sin(p * TAU * 2), 5, dt); this.sway[1] = damp(this.sway[1], -this.turn * .07 + .03 * Math.sin(p * TAU) * go, 4, dt);
    B.hair.rotation.set(this.sway[0] + .012 * breath, 0, this.sway[1]);
    if (sit) for (const s of ['L', 'R']) { B[`leg${s}`].rotation.x = -1.5; B[`shin${s}`].rotation.x = 1.45; B[`foot${s}`].rotation.x = .05; }
    this.phase = p;
  }
  #leg(s, p, g, go, k, f) {
    const B = this.c.bones, d = s === 'L' ? 1 : -1, reach = g.reach * k / 2, r = this.run; let z, y = 0, pitch;
    if (p < g.down) { const u = p / g.down; z = lerp(reach, -reach, u) + r * -.04; pitch = -.32 * (1 - r) * (1 - smooth(0, .16, u)) + (.62 + r * .2) * smooth(.62, 1, u); }
    else { const u = (p - g.down) / (1 - g.down), e = u * u * (3 - 2 * u); z = lerp(-reach, reach, e) + r * (-.04 - .1 * Math.sin(Math.PI * u)); y = g.lift * Math.sin(Math.PI * Math.min(1, u * (r > .5 ? 1.05 : 1))) ** 1.1 * k; pitch = lerp(.62 + r * .35, -.32 * (1 - r), smooth(0, .85, u)); }
    y += Math.max(0, Math.sin(pitch)) * .125; // up on the toes
    z = lerp(d * .012, z, go); y = lerp(0, y, go); pitch *= go;
    const L1 = f.hip - f.knee, L2 = f.knee - f.ankle, lean = B.hips.rotation.x, dy = f.ankle + y - B.hips.position.y, D = clamp(Math.hypot(z, dy), .3, (L1 + L2) * .9995);
    const knee = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1)), a = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
    const thigh = -(Math.atan2(z, -dy) + a);
    B[`leg${s}`].rotation.set(thigh - lean, d * .06 * (1 - go), d * .02 * (1 - go) - B.hips.rotation.z); B[`shin${s}`].rotation.set(knee, 0, 0); B[`foot${s}`].rotation.set(pitch - thigh - knee, d * .1 * (1 - go), 0);
  }
}
