// How a body moves. Feet are placed first, then the knees and hips are solved to reach them, so the feet do not slide.
import { smooth, lerp } from './skin.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const GAIT = { // reach of one step on the ground, share of time the foot is down, lift of the foot in the air
  walk: { reach: .66, down: .6, lift: .075, drop: .022, bob: .013, lean: .035, arm: .42, elbow: -.32, twist: .09 },
  run: { reach: .82, down: .36, lift: .27, drop: .062, bob: .036, lean: .2, arm: .85, elbow: -1.5, twist: .16 },
};
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

export class Motion {
  constructor(c) { this.c = c; const l = c.look || {}; this.own = [...`${l.hair}${l.top}${l.topColour}${l.skin}`].reduce((n, x) => (n * 31 + x.charCodeAt(0)) % 997, 7); this.idle = 0; this.p = 0; this.go = 0; this.run = 0; this.turn = 0; this.talk = 0; this.act = 0; this.pose = {}; this.does = {}; this.sway = [0, 0]; this.look = [0, 0]; this.y0 = c.frame.hip; }
  // speed in m/s, turning in rad/s. talking: true while speaking. interact: seconds since a hand was reached out, or null.
  update(dt, t, { speed = 0, turning = 0, talking = false, interact = null, lookAt = [0, 0], pose = null, seat = .45, hold: hands = null }) {
    const B = this.c.bones, f = this.c.frame, k = f.hip / .93; t += this.own * .37; // nobody breathes in step with anybody else
    this.go = damp(this.go, clamp(speed / 1.2, 0, 1), 11, dt); this.run = damp(this.run, smooth(2.4, 4.2, speed), 8, dt); this.turn = damp(this.turn, clamp(turning, -4, 4), 7, dt); this.talk = damp(this.talk, talking ? 1 : 0, 6, dt);
    const go = this.go, r = this.run, g = Object.fromEntries(Object.keys(GAIT.walk).map(n => [n, lerp(GAIT.walk[n], GAIT.run[n], r)]));
    if (speed > .05) this.p = (this.p + speed * dt / (g.reach * k / g.down)) % 1; // one full cycle covers exactly the ground the feet do
    const p = this.p, still = 1 - go, breath = Math.sin(t * 1.7), shift = Math.sin(t * .55);
    const hipDrop = go * (g.drop + g.bob * Math.cos(p * TAU * 2 + (r > .5 ? 2.2 : .3))) + still * .006 * (1 + breath * .3);
    const lean1 = smooth(-.35, .35, Math.sin(t * .23)) * 2 - 1; // the weight rests on one leg, then the other
    B.hips.position.set(still * lean1 * .02 + go * .018 * Math.sin(p * TAU) * (1 - r * .6) + still * shift * .012, f.hip - hipDrop, 0);
    // Poses blend in and out: sit, type, squat, jack, stretch. The hips go first, and the knees follow.
    const P = this.pose, want = pose === 'type' ? ['sit', 'type'] : pose ? [pose] : []; for (const n of ['sit', 'type', 'squat', 'jack', 'stretch', 'cheer']) P[n] = damp(P[n] || 0, want.includes(n) ? 1 : 0, 6, dt);
    const dip = P.squat * (.5 - .5 * Math.cos(t * 2.3)), jack = P.jack * (.5 - .5 * Math.cos(t * 5.2)); B.hips.position.y -= dip * .36 * k; B.hips.position.z = -dip * .16; B.hips.position.y = lerp(B.hips.position.y, seat + .085, P.sit); B.hips.position.y += P.jack * .07 * Math.abs(Math.sin(t * 2.6)) + P.cheer * .035 * Math.abs(Math.sin(t * 4.5));
    const lean = go * g.lean, pelvis = go * g.twist * Math.sin(p * TAU + 1.2);
    B.hips.rotation.set(lean * .35, pelvis * .8, go * .035 * Math.sin(p * TAU) + still * (shift * .012 + lean1 * .038) - this.turn * .012 * go);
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
    // Standing about: a hand on the hip, both hands in the pockets or one of them, for a while at a time. Each person has a favourite.
    this.idle = damp(this.idle, still > .95 && !talking && !pose && interact === null ? 1 : 0, 2.5, dt); const hold = this.idle * smooth(.15, .4, Math.sin(t * .31 + 1)); if (hold > .01) {
      const set = (s, d, ax, ay, az, fx, fy, fz) => { const a = B[`arm${s}`].rotation, e = B[`fore${s}`].rotation; a.x = lerp(a.x, ax, hold); a.y = lerp(a.y, d * ay, hold); a.z = lerp(a.z, d * az, hold); e.x = lerp(e.x, fx, hold); e.y = lerp(e.y, d * fy, hold); e.z = lerp(e.z, d * fz, hold); }, side = lean1 > 0 ? ['L', 1] : ['R', -1], habit = this.own % 3;
      if (habit === 0) set(...side, .28, 0, .62, -1.1, 0, -1.25); else if (habit === 1) { set('L', 1, .2, 0, .24, -.5, 0, -.16); set('R', -1, .2, 0, .24, -.5, 0, -.16); } else set(...side, .2, 0, .24, -.5, 0, -.16);
    }
    if (interact !== null) { const m = smooth(0, .22, interact) * (1 - smooth(.55, .95, interact)); B.armR.rotation.x = lerp(B.armR.rotation.x, -1.25, m); B.armR.rotation.z = lerp(B.armR.rotation.z, -.06, m); B.foreR.rotation.x = lerp(B.foreR.rotation.x, -.42, m); B.handR.rotation.x = lerp(B.handR.rotation.x, -.25, m); B.chest.rotation.y += m * .16; B.spine.rotation.x += m * .07; }
    // The head stays level while the body moves, and turns towards whatever has its attention.
    this.look[0] = damp(this.look[0], clamp(lookAt[0], -1.05, 1.05), 6, dt); this.look[1] = damp(this.look[1], clamp(lookAt[1], -.4, .4), 6, dt);
    const calm = still * (1 - Math.min(1, Math.abs(this.look[0]) * 5)), y = this.look[0] + calm * .16 * Math.sin(t * .37) * smooth(.2, .8, Math.abs(Math.sin(t * .19)));
    B.neck.rotation.set(-lean * .35 + this.look[1] * .4, y * .4, 0); B.head.rotation.set(-lean * .55 + this.look[1] * .6 + gest * .045 * w2, y * .6 + this.turn * .06 * go, gest * .035 * w + this.turn * .015);
    // Long hair trails behind the movement.
    this.sway[0] = damp(this.sway[0], go * (.1 + r * .42) + .05 * go * Math.sin(p * TAU * 2), 5, dt); this.sway[1] = damp(this.sway[1], -this.turn * .07 + .03 * Math.sin(p * TAU) * go, 4, dt);
    B.hair.rotation.set(this.sway[0] + .012 * breath, 0, this.sway[1]);
    if (P.sit > .01) { const q = P.sit * (1 - P.type), ty = P.type; for (const [s, d] of [['L', 1], ['R', -1]]) { const set = (b, x, z, m) => { B[b + s].rotation.x = lerp(B[b + s].rotation.x, x, m); if (z !== null) B[b + s].rotation.z = lerp(B[b + s].rotation.z, z, m); }; set('leg', -1.52, d * .05, P.sit); set('shin', 1.5, null, P.sit); set('foot', .02, null, P.sit); set('arm', -.5, d * .1, q * (1 - gest)); set('fore', -.72, null, q * (1 - gest)); set('arm', -.62, d * .08, ty); set('fore', -.98 + .02 * Math.sin(t * 9 + d), null, ty); set('hand', .1 + .07 * Math.sin(t * 13 + d * 2), null, ty); } B.spine.rotation.x += ty * .1; B.head.rotation.x += ty * .16; }
    if (dip > .001 || P.squat > .01) { B.spine.rotation.x += dip * .42; B.head.rotation.x -= dip * .3; for (const s of ['L', 'R']) { B[`arm${s}`].rotation.x = lerp(B[`arm${s}`].rotation.x, -1.35 * dip, P.squat); B[`fore${s}`].rotation.x = lerp(B[`fore${s}`].rotation.x, -.15, P.squat); } }
    if (P.jack > .01) for (const [s, d] of [['L', 1], ['R', -1]]) { B[`arm${s}`].rotation.x = lerp(B[`arm${s}`].rotation.x, 0, P.jack); B[`arm${s}`].rotation.z = lerp(B[`arm${s}`].rotation.z, d * 2.55, jack); B[`leg${s}`].rotation.z += d * .3 * jack; B[`fore${s}`].rotation.x = lerp(B[`fore${s}`].rotation.x, -.12, P.jack); }
    if (P.cheer > .01) for (const [s, d] of [['L', 1], ['R', -1]]) { const w = Math.sin(t * 9 + (d > 0 ? 0 : 1.2)) * .12; B[`arm${s}`].rotation.x = lerp(B[`arm${s}`].rotation.x, -.25, P.cheer); B[`arm${s}`].rotation.z = lerp(B[`arm${s}`].rotation.z, d * (2.5 + w), P.cheer); B[`fore${s}`].rotation.x = lerp(B[`fore${s}`].rotation.x, -.55 + w, P.cheer); } if (P.cheer > .01) B.chest.rotation.x -= P.cheer * .09;
    if (P.stretch > .01) { const m = P.stretch, c = t * .55 % 3, bend = Math.sin(Math.min(1, c % 1) * Math.PI) ** .8 * m, kind = Math.floor(c); for (const [s, d] of [['L', 1], ['R', -1]]) { B[`arm${s}`].rotation.x = lerp(B[`arm${s}`].rotation.x, kind === 2 ? -2.2 * bend : 0, m); B[`arm${s}`].rotation.z = lerp(B[`arm${s}`].rotation.z, kind === 2 ? .05 * d : d * 2.8, m); B[`fore${s}`].rotation.x = lerp(B[`fore${s}`].rotation.x, -.08, m); } if (kind === 2) { B.spine.rotation.x += bend * .75; B.chest.rotation.x += bend * .5; } else { const q = (kind ? 1 : -1) * bend; B.spine.rotation.z += q * .28; B.chest.rotation.z += q * .22; } }
    this.#hands(dt, t, hands);
    this.phase = p;
  }
  // What the hands are doing, on top of standing, sitting or walking: x forward is negative, and so is a bent elbow.
  #hands(dt, t, hold) {
    const B = this.c.bones, D = this.does; if (hold) D[hold] ??= 0;
    for (const n in D) {
      const m = D[n] = damp(D[n], n === hold ? 1 : 0, 5, dt); if (m < .01) { if (n !== hold) delete D[n]; continue; }
      const to = (b, x, y, z) => { const r = B[b].rotation; if (x !== null) r.x = lerp(r.x, x, m); if (y !== null) r.y = lerp(r.y, y, m); if (z !== null) r.z = lerp(r.z, z, m); }, s = Math.sin;
      if (n === 'sip') { const up = smooth(.55, .85, s(t * .8)); to('armR', lerp(-.28, -.72, up), 0, -.12); to('foreR', lerp(-1.25, -2.12, up), .45 * up, 0); to('handR', lerp(-.05, .25, up), 0, 0); B.head.rotation.x -= m * up * .1; }
      if (n === 'phone') { to('armR', -.62, 0, -.38); to('foreR', -2.3, .3, -.1); to('handR', 0, 0, .1); B.head.rotation.z -= m * .09; }
      if (n === 'read') { to('armR', -.42, .1, .02); to('foreR', -1.32, .3, 0); to('handR', .2, 0, 0); to('armL', -.42, -.1, -.02); to('foreL', -1.32 - .5 * smooth(.96, 1, s(t * .45)), -.3, 0); B.head.rotation.x += m * .3; }
      if (n === 'lift') for (const [k, d, w] of [['L', 1, 0], ['R', -1, Math.PI]]) { const up = .5 + .5 * s(t * 2 + w); to(`arm${k}`, -.06 - .14 * up, 0, d * .12); to(`fore${k}`, lerp(-.2, -2.15, up), 0, 0); to(`hand${k}`, -.1, 0, 0); }
      if (n === 'sweep') { const w = s(t * 2.4); to('armR', -.62, 0, .12); to('foreR', -.72, .25, 0); to('armL', -.8, 0, -.2); to('foreL', -.95, -.5, 0); B.chest.rotation.y += m * w * .3; B.spine.rotation.x += m * .16; B.head.rotation.x += m * .14; }
      if (n === 'bag') { to('armL', null, 0, .07); to('foreL', -.08, 0, 0); B.armL.rotation.x = lerp(B.armL.rotation.x, B.armL.rotation.x * .4, m); }
      if (n === 'serve') { const w = t * 2.6; to('armR', -.62 + .08 * s(w), .1 * Math.cos(w), -.1); to('foreR', -.92 + .07 * s(w), .12 * Math.cos(w), 0); B.head.rotation.x += m * .18; }
      if (n === 'wave') { to('armR', -.25, 0, -2.35); to('foreR', -.35, 0, -.28 * s(t * 9)); to('handR', 0, 0, -.2 * s(t * 9)); }
      if (n === 'eat') { const up = smooth(.35, .8, s(t * 1.5)); to('armR', lerp(-.5, -.75, up), 0, -.1); to('foreR', lerp(-.95, -2.1, up), .4 * up, 0); B.head.rotation.x += m * (.16 - up * .12); }
    }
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
