// "Later": the person's own street as it could look, with them in it. It is a picture of where this goes, never a score.
import { el } from './panels.js';
import { REWARDS, ahead } from './rules.js';
import { NEWS } from './changes.js';
// What each thing is called before it exists.
export const NAMES = { 'home-lights': 'lights across Nilgiri Lane', 'home-garden': 'flowers outside your building', 'home-corner': 'a table to work at on Nilgiri Lane', 'work-banners': 'banners on Studio Row', 'work-garden': 'a garden on Studio Row', 'work-corner': 'a table to work at on Studio Row', 'cowork-wall': 'a green wall in the co-working space', 'learn-lamps': 'lanterns on the library steps', 'learn-garden': 'flowers outside the library', 'learn-corner': 'a reading table outside the library', 'class-nook': 'a reading corner in the study hall', 'play-fountain': 'the fountain in Neem Park', 'play-lanterns': 'lanterns in Neem Park', 'play-corner': 'a table under the trees in Neem Park', 'gym-bag': 'a punching bag in the gym', 'gym-rack': 'a barbell rack in the gym', 'flat-plant': 'a plant for your flat', 'flat-poster': 'a poster for your flat', 'flat-lights': 'string lights in your flat', 'flat-desk': 'a proper screen on your desk', 'flat-chair': 'an armchair in your flat', 'flat-shelf': 'a shelf for what you finished' };
export const STREET = { home: 'Nilgiri Lane', work: 'Studio Row', learn: 'Library Street', play: 'Neem Park' };
// Everything the street will have one day, and where to stand to see it.
export const outdoors = d => REWARDS[d].map(r => r[1]).filter(x => NEWS[x][0] === d);
const missions = n => (n === 1 ? 'One more mission' : `${n} more missions`);
export const nextLine = (progress, d) => { const n = ahead(progress)[d]; return n ? `${missions(n.more)} there brings ${NAMES[n.item]}.`.replace('missions there brings', 'missions there bring') : 'Everything here has arrived.'; };
// The words under the picture. Only their own goal and their own reason are quoted.
export const futureLines = (life, d) => { const g = life.goals.find(x => x.district === d), done = life.missions.filter(m => m.status === 'completed' && (m.district === d)).length; return { title: `${STREET[d]}, later`, why: g ? (g.why ? `You wanted this because: “${g.why}”` : `This is where “${g.title}” is heading.`) : 'Nothing started here yet, and that is fine.', so: `${done ? `${done === 1 ? 'One mission' : `${done} missions`} finished here so far. ` : ''}${nextLine(life.progress, d)}` }; };

export function futurePanel(root, { life, first, look, done }) {
  const order = ['home', 'work', 'learn', 'play'], box = el('section', { className: 'panel low future', role: 'dialog', ariaLabel: 'Later' }), title = el('h2'), why = el('p'), so = el('p', { className: 'soft' }); let i = Math.max(0, order.indexOf(first)), busy = false;
  const close = () => { removeEventListener('keydown', esc); box.remove(); done(); }, esc = e => { if (e.key === 'Escape') close(); }, show = async () => { if (busy) return; busy = true; const t = futureLines(life, order[i]); title.textContent = t.title; why.textContent = t.why; so.textContent = t.so; await look(order[i]); busy = false; };
  const next = el('button', { type: 'button', textContent: 'Another street', onclick: () => { if (busy) return; i = (i + 1) % 4; show(); } }), back = el('button', { type: 'button', className: 'main', textContent: 'Back to now', onclick: () => { if (!busy) close(); } }); box.append(title, why, so, el('div', { className: 'ends' }, back, next)); addEventListener('keydown', esc); root.append(box); back.focus({ preventScroll: true }); show();
}
