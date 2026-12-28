// The power cut: an optional challenge for people who ask for something harder. The city goes dark, and each finished
// mission of ten recorded minutes or more brings one line back. Nothing earned is ever touched, there is no deadline
// and no counting of days, and switching it off brings the light back at once. Pure rules first, then the one small panel.
import { el } from './panels.js';
export { LINES, LINE_SECONDS, darkness } from './rules.js';
import { LINES, darkness } from './rules.js';

const mixTo = (c, to, k) => c.map((v, i) => v + (to[i] - v) * k), cut = (v, k) => v * (1 - k);
// Cloud over the sun, most lamps and windows out. The street stays easy to read, only quieter.
export function dimmed(l, d) {
  if (!d) return l; return { ...l, sunPower: cut(l.sunPower, .62 * d), glow: cut(l.glow, .9 * d), hemiPower: cut(l.hemiPower, .3 * d), env: cut(l.env, .35 * d), exposure: cut(l.exposure, .14 * d), lamps: cut(l.lamps, .82 * d), windows: cut(l.windows, .88 * d),
    haze: mixTo(l.haze, mixTo(l.haze, [.23, .25, .31], .72), d), sunColour: mixTo(l.sunColour, [.66, .71, .8], .6 * d), mid: mixTo(l.mid, [.13, .15, .2].map((v, i) => Math.min(v, l.mid[i])), .75 * d), top: mixTo(l.top, [.05, .065, .1].map((v, i) => Math.min(v, l.top[i])), .75 * d), cloudDark: mixTo(l.cloudDark, [.1, .11, .14].map((v, i) => Math.min(v, l.cloudDark[i])), .7 * d), cloudLit: mixTo(l.cloudLit, [.24, .26, .32].map((v, i) => Math.min(v, l.cloudLit[i])), .75 * d) };
}
// What to say when the number of lines has changed, or nothing.
export function newsOf(before, now) {
  if (!before || !now || now.lit <= before.lit) return null; const left = LINES - now.lit;
  return left ? `One line is back. ${left === 1 ? 'One more' : `${left} more`} and the whole city has power.` : 'That was the last line. You brought the whole city back.';
}
export const statusOf = c => c.lit >= LINES ? 'The whole city has power again, and that was you.' : `${c.lit} of ${LINES} lines are back.`;

// Settings: what it is, how far along it is, and the switch. Off is as easy as on.
export function powerBlock({ now, change }) {
  const box = el('section', { className: 'goal' }), draw = () => {
    const c = now(), on = !!c, go = el('button', { type: 'button', className: 'next', textContent: on ? c.lit >= LINES ? 'Finish the challenge' : 'Turn it off and light the city' : 'Start the power cut', onclick: async () => { go.disabled = true; problem.textContent = ''; try { await change(!on); draw(); } catch (x) { problem.textContent = x.message; go.disabled = false; } } }), problem = el('p', { className: 'problem', role: 'alert' });
    box.replaceChildren(el('h3', { textContent: 'Challenge: power cut' }), el('p', { className: 'soft', textContent: on ? `${statusOf(c)} Any mission of ten recorded minutes or more brings one back.` : `Optional, for days when you want something harder. The city goes dark. ${LINES} missions of ten minutes or more bring the power back.` }), el('p', { className: 'soft', textContent: 'No deadline. You keep everything you\u2019ve earned, and you can stop whenever you like.' }), problem, go);
  }; draw(); return box;
}
