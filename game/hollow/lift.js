// The lift and the stairs: the same on every floor, always in the same place, and never locked against you.
import { bulb } from './props.js';
import { FLOORS, button, nextFloor } from './floors.js';

export function lift(s, h) {
  const { k, atlas } = s; k.zone = 'lift'; k.at(0, 0); k.lamp(31, 2.1, 3, '#e8d6a8', 1.5, 4.5); k.quad('glow', [30.6, 2.48, 2.7], [31.4, 2.48, 2.7], [31.4, 2.48, 3.3], [30.6, 2.48, 3.3], '#efe0b4');
  k.box('wood', 31, .95, 2.06, 1.7, .05, .05, '#6a4a30'); k.box('metal', 31.86, 1, 3, .04, .74, .3, '#8a8570'); for (let i = 0; i < 9; i++) k.box(FLOORS[i].built ? 'glow' : 'plain', 31.83, 1.07 + (i / 2 | 0) * .125, 2.93 + (i % 2) * .13, .02, .06, .06, FLOORS[i].built ? '#e8c27a' : '#3b372c');
  k.within(31, 0, 5.02, 0, () => { for (const d of [-1, 1]) k.box('metal', d * 1.1, 0, .02, .2, 2.4, .1, '#6b6a5a'); k.box('metal', 0, 2.3, .02, 2.4, .2, .1, '#6b6a5a'); k.box('black', 0, 2.36, .08, .5, .12, .01, '#000'); k.quad('sign', [-.12, 2.36, .09], [.12, 2.36, .09], [.12, 2.48, .09], [-.12, 2.48, .09], '#fff', { uv: atlas.label(s.n ? String(button(s.n)) : 'G', { w: 96, h: 48, size: 44, paper: '#120a04', ink: '#ff9b3d' }) }); });
  for (const d of [-1, 1]) s.thing(`lift${d}`, { x: 31 + d * .5, z: 4.55 }, q => { q.box('metal', 31 + d * .5, .01, 4.55, 1, 2.27, .05, '#8b8a78'); q.box('metal', 31 + d * .5, .5, 4.585, .7, .9, .015, '#77765f'); q.box('metal', 31 + d * .5, 1.55, 4.585, .7, .5, .015, '#77765f'); }, { tick: g => { g.position.x = 31 + d * (.5 + h.doors * .93); } });
  s.use('lift', 31, 2.9, 1.15, 'Choose a floor', x => x.panel());
  for (const [way, x] of [[-1, 20], [1, 23]]) { const r = s.plan.rooms.find(q => q.id === (way < 0 ? 'down' : 'up')); if (!r) continue; const to = nextFloor(s.n, way, s.settings); k.within(x, 0, 8.02, 0, () => k.quad('sign', [-.9, 2.62, 0], [.9, 2.62, 0], [.9, 2.98, 0], [-.9, 2.98, 0], '#fff', { uv: atlas.label(to === null ? 'SHUT' : to ? `${way < 0 ? 'DOWN' : 'UP'} TO ${to}` : 'DOWN AND OUT', { paper: '#2b2a20', ink: '#d9c897', size: 44, w: 400, h: 80 }) }));
    if (to === null) { k.solid(x, 7.6, 2, .2, 3); for (let i = 0; i < 15; i++) k.box('metal', x - .98 + i * .14, 0, 7.6, .025, 2.5, .025, '#3c3a30'); for (const y of [.3, 1.2, 2.3]) k.box('metal', x, y, 7.6, 2, .04, .03, '#3c3a30'); s.use('shut', x, 8.6, 1, 'These stairs are shut', q => q.say('The floors above aren\u2019t finished yet.')); } else s.zone(x - 1, 0, x + 1, .9, q => q.climb(to, way)); }
  bulb(k, 21.5, 4.4, 10.4, { drop: 1.3, colour: '#ffbf7a', power: .7 });
}
