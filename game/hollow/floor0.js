// The ground floor. Everything here is ordinary. It takes a minute to notice what is wrong with it.
import { Plan } from './plan.js';
import { core, stairs, tube, bulb, sheet, litter, pile, desk, chair, cupboard, door, fan, blades, cobweb, wire } from './props.js';
import { tint } from '../kit.js';
import { NOTES } from './stories.js';

export function plan() {
  const P = new Plan(48, 46), a = { wall: 'wall' }; core(P, { h: 2.9, down: false, look: a });
  // The hall is widest and highest at the street end, so the lift looks much further away than it is.
  P.room('vestibule', 26, 35, 36, 43, { h: 4.3, ...a }); P.room('hall1', 28, 27, 34, 35, { h: 3.9, ...a }); P.room('hall2', 29, 19, 33, 27, { h: 3.3, ...a }); P.room('hall3', 29, 11, 33, 19, { h: 2.8, ...a });
  P.room('cabin', 21, 28, 26, 33, { h: 2.6, ...a }); P.room('cabindoor', 26, 30, 28, 31, { h: 2.1, ...a }); P.room('society', 36, 20, 43, 27, { h: 2.9, ...a }); P.room('societydoor', 33, 23, 36, 24, { h: 2.1, ...a });
  return P;
}
export const START = { x: 31, z: 40.6, turn: Math.PI };
export function furnish(s) {
  const { k, atlas } = s, r = k.rnd; k.shell(); stairs(k, s.plan); k.at(0, 0); k.zone = 'near';
  const warm = '#ffca8c', green = '#bcd2ae'; for (const [x, z, b] of [[31, 39, 0], [31, 31, 0], [31, 23, 1], [31, 14.5, 0]]) tube(k, x, s.plan.at(x, z).h, z, { turn: Math.PI / 2, colour: z > 26 ? '#f1e2bd' : green, power: z > 26 ? 1.5 : 1.05, blink: !!b, reach: 9 }); bulb(k, 23.5, 2.6, 30.5, { drop: .5, colour: warm, power: 1.5 }); bulb(k, 39.5, 2.9, 23.5, { drop: .7, colour: warm, power: 1.3 }); tube(k, 34, 2.9, 8, { colour: green }); tube(k, 21.5, 4.4, 9.5, { colour: green, blink: true, hang: .8 });
  // The street door, always open to you
  k.within(31, 0, 42.97, Math.PI, () => { k.box('wood', 0, 0, .02, 2.4, 2.7, .08, '#3b2c20', { skip: 'bu' }); for (const d of [-1, 1]) { k.box('wood', d * .56, .02, .07, 1.06, 2.5, .06, '#6a4a33'); k.box('glow', d * .56, 1.15, .1, .7, 1.1, .01, '#8d99a0'); for (const m of [-.12, .12]) k.box('wood', d * .56 + m, 1.12, .106, .03, 1.16, .02, '#3b2c20'); } k.quad('sign', [-.5, 2.74, .06], [.5, 2.74, .06], [.5, 2.99, .06], [-.5, 2.99, .06], '#fff', { uv: atlas.label('STREET', { paper: '#2d5a3e', ink: '#e9f0dc', size: 60 }) }); }); k.lamp(31, 1.9, 42.2, '#9fb2c4', 1.2, 6);
  s.use('street', 31, 42, 1.5, 'Go back out to the street', h => h.leave());
  // Letterboxes, notices, a row of names
  k.within(29.02, 0, 23.5, Math.PI / 2, () => { for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { k.box('metal', -1.4 + i * .4, 1 + j * .3, .08, .37, .27, .16, tint('#7c8a78', .7 + r() * .4)); k.box('black', -1.4 + i * .4, 1.17 + j * .3, .162, .22, .02, .004, '#000'); if (r() > .5) for (let n = 0; n < 3; n++) k.box('plain', -1.4 + i * .4 + (r() - .5) * .1, 1.15 + j * .3, .19, .16, .05, .1, '#cfc4a2'); } });
  const board = (x, z, turn) => k.within(x, 0, z, turn, () => { k.box('wood', 0, 1, .03, 1.7, 1.1, .05, '#4a3627'); k.box('cloth', 0, 1.05, .06, 1.6, 1, .01, '#7d8a70'); }); board(32.98, 16.5, -Math.PI / 2);
  const pinned = (kk, words) => kk.within(32.92, 0, 16.5, -Math.PI / 2, () => { words.forEach((t, i) => { const x = -.52 + (i % 3) * .52, y = 1.1 + (i / 3 | 0) * .5; kk.quad('sign', [x - .23, y, .075], [x + .23, y + .01, .075], [x + .22, y + .42, .078], [x - .24, y + .41, .076], '#fff', { uv: atlas.label(t, { w: 200, h: 180, size: 27, seed: i }) }); }); });
  const A = s.layer('noticesA', q => pinned(q, ['LIFT REPAIR TOMORROW', 'WATER 6 TO 7 AM', 'LOST: ONE KEY', 'SOCIETY MEETING', 'RENT DUE 1st', 'NO CRICKET'])), B = s.layer('noticesB', q => pinned(q, ['TOMORROW', '\u0915\u0932', 'TOMORROW', 'TOMORROW', '\u0915\u0932', 'TOMORROW']), false);
  s.use('notices', 32.2, 16.5, 1.3, 'Read the notices', h => h.note(...(B.shown ? NOTES.notice2 : NOTES.notice)));
  // Once you have been as far as the lift, the hall behind you is not quite the hall you came through.
  let been = false; const chairs = s.layer('chairs', q => { for (let i = 0; i < 5; i++) chair(q, 29.6, 20.2 + i * 1.5, Math.PI / 2); }), turned = s.layer('chairsturned', q => { for (let i = 0; i < 5; i++) chair(q, 29.6, 20.2 + i * 1.5, i === 3 ? Math.PI / 2 : -Math.PI / 2); }, false);
  s.tick((dt, h) => { if (h.p.z < 10) been = true; if (been && h.p.z < 10 && !B.shown) { s.show(A, false); s.show(B, true); s.show(chairs, false); s.show(turned, true); } });
  // The watchman's cabin
  desk(k, 23, 28.75, 0); chair(k, 23.2, 29.9, Math.PI); k.turned('brass', 22.7, .765, 28.9, [[.001, 0], [.04, 0], [.045, .09], [.04, .09], [.035, .02], [.001, .02]], '#b9a27a', 14); k.box('plain', 23.3, .765, 28.8, .34, .02, .46, '#7a3428'); cupboard(k, 21.4, 31.6, Math.PI / 2); s.found('tea', 22.7, 28.9, .9, 'Look at the tea'); s.use('register', 23.7, 29.4, 1, 'Read the register', h => h.note(...NOTES.register)); k.within(25.97, 1.7, 29, -Math.PI / 2, () => k.quad('sign', [-.2, 0, .01], [.2, 0, .01], [.2, .52, .01], [-.2, .52, .01], '#fff', { uv: atlas.calendar(1) }));
  // The society office: here, and only here, you can choose to bring something of your own upstairs
  desk(k, 39.5, 22, 0, { w: 1.6 }); chair(k, 39.5, 21.2, 0); cupboard(k, 42.7, 24, -Math.PI / 2); cupboard(k, 42.7, 25, -Math.PI / 2); for (let i = 0; i < 5; i++) pile(k, 37 + r() * 1.5, 26.4, .5 + r() * .8); k.box('metal', 39.5, .765, 22.05, .5, .2, .34, '#5e6a5c'); k.box('black', 39.5, .967, 22.05, .3, .004, .04, '#000'); s.use('bring', 39.5, 23, 1.2, 'A box marked \u201CSomething of yours\u201D', h => h.bring());
  s.clock(39.5, 2.1, 20.03, 0, { size: .42, speed: 0, at: 36600, face: 0 }); s.clock(31, 3.35, 27.12 + 7.8, Math.PI, { size: .5, speed: 1, face: 2 });
  for (const [x, z] of [[33.2, 34.4], [28.7, 28], [35.3, 42.4]]) pile(k, x, z, .3 + r() * .5); litter(k, 28, 12, 34, 42, 40); litter(k, 26, 5, 37, 11, 30); wire(k, [[29.05, 3.2, 26.8], [29.05, 2.6, 22], [29.05, 2.7, 19.2]]); for (const [x, y, z, t] of [[26.05, 4.2, 35.1, 0], [35.95, 4.2, 35.1, Math.PI], [29.05, 2.75, 11.1, 0]]) cobweb(k, x, y, z, t); fan(k, 31, 4.3, 41);
  s.thing('fan', { x: 31, y: 3.62, z: 41 }, blades(31, 3.62, 41), { tick: (g, dt) => { g.rotation.y += dt * 1.1; } }); s.loop('fan', 31, 3.6, 41, .05); s.loop('tube', 31, 2.8, 23, .008);
  s.beast('watcher', [{ x: 31, z: 6.2 }], { gap: 13, once: true }); // it stands by the lift, and is gone before you reach the letterboxes
}
