// The age and content notice before the first visit, and the page about safety that can be opened again at any time.
import { el } from './panels.js';
import { ADVISORY, CONFIRM, SUPPORT, SUPPORT_NOTE, GROUPS, CONTACT, HOLLOW_WARNING, reach, tel } from './advice.js';

const KEY = 'kk-notice', VERSION = 1; // raise VERSION when the advisory changes enough that everybody should see it again
export const agreed = store => { try { return JSON.parse(store.getItem(KEY))?.v === VERSION; } catch { return false; } };
export const agree = store => { try { store.setItem(KEY, JSON.stringify({ v: VERSION })); } catch { /* private window: it asks again next time */ } };

const words = open => [...ADVISORY.short.map(textContent => el('p', { textContent })), el('details', { open }, el('summary', { textContent: 'What it contains' }), el('ul', {}, ...ADVISORY.themes.map(textContent => el('li', { textContent })))), ...ADVISORY.after.map(textContent => el('p', { textContent }))];
const support = () => [...SUPPORT.map(s => el('p', {}, el('b', { textContent: `${s.name}: ` }), ...s.numbers.flatMap((n, i) => [i ? ' or ' : '', el('a', { href: tel(n), textContent: n })]), el('br'), s.text, ' ', el('a', { href: s.url, target: '_blank', rel: 'noopener', textContent: 'Official page' }))), el('p', { className: 'soft', textContent: SUPPORT_NOTE })];

// Nothing behind this can be reached until it is answered. Leaving takes you to a plain page and keeps nothing.
export function askAge(root, store, done) {
  const page = el('section', { id: 'notice', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'notice-name' }), trap = e => { if (e.key !== 'Tab') return; const all = [...page.querySelectorAll('button,a,summary')].filter(x => x.offsetParent), a = document.activeElement; if (e.shiftKey ? a === all[0] : a === all.at(-1)) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); } };
  const ask = () => { page.replaceChildren(el('div', {}, el('h1', { id: 'notice-name', textContent: ADVISORY.title }), el('p', { className: 'age', textContent: ADVISORY.age }), ...words(false), el('p', { className: 'say', textContent: CONFIRM.text }), el('div', { className: 'ends' }, el('button', { type: 'button', className: 'main', textContent: CONFIRM.yes, onclick: () => { agree(store); removeEventListener('keydown', trap, true); page.remove(); document.body.classList.remove('noticed'); done(); } }), el('button', { type: 'button', textContent: CONFIRM.no, onclick: left })), el('p', { className: 'soft', textContent: `${CONFIRM.soft} ${ADVISORY.own}` }))); page.scrollTop = 0; page.querySelector('.main').focus({ preventScroll: true }); };
  const left = () => { page.replaceChildren(el('div', {}, el('h1', { id: 'notice-name', textContent: 'You\u2019ve left KAL KAR' }), el('p', { textContent: 'You can close this page now.' }), ...support(), el('div', { className: 'ends' }, el('button', { type: 'button', textContent: 'Read the notice again', onclick: ask })))); page.scrollTop = 0; page.querySelector('.ends button').focus({ preventScroll: true }); };
  addEventListener('keydown', trap, true); document.body.classList.add('noticed'); root.append(page); ask();
}

// Safety and comfort, opened from Settings, the opening screen or the manual. `still` and `hollow` are left out where they don't apply.
export function safetyPanel(root, { still, hollow, sound, done }) {
  const close = go => { removeEventListener('keydown', esc, true); panel.remove(); done(); go?.(); }, esc = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }, block = (title, ...kids) => el('section', { className: 'goal' }, el('h3', { textContent: title }), ...kids);
  const later = el('p', { className: 'soft', role: 'status' }), panel = el('section', { className: 'panel side wide world options safety', role: 'dialog', 'aria-label': 'Comfort and safety' }, el('h2', { textContent: 'Comfort and safety' }), el('div', { className: 'rows' },
    block('Comfort', ...(still ? [el('label', { className: 'field switch' }, el('span', { textContent: 'Less movement' }), el('input', { type: 'checkbox', checked: still.on, onchange: e => { still.set(e.target.checked); later.textContent = 'This takes effect when you next open the page.'; } })), later] : []), ...(sound ? [el('button', { type: 'button', className: 'next', textContent: 'Sound and volumes', onclick: () => close(sound) })] : []), ...(hollow ? [el('button', { type: 'button', className: 'next', textContent: 'Comfort settings for The Hollow', onclick: () => close(hollow) }), el('p', { className: 'soft', textContent: `In The Hollow you can also: ${HOLLOW_WARNING.can.map(x => x[0].toLowerCase() + x.slice(1).replace(/\.$/, '')).join('; ')}.` })] : []), el('p', { className: 'soft', textContent: 'You can pause a focus session, close any panel with Escape or its button, and leave at any time.' })),
    block(`Content advisory: ${ADVISORY.age.replace(/^R/, 'r')}`, ...words(false), el('p', { className: 'soft', textContent: ADVISORY.own })), block('If you need to talk to someone', ...support()), block('Playing with friends', el('ul', { className: 'plain' }, ...GROUPS.map(textContent => el('li', { textContent })))),
    block('Reporting a problem', el('p', {}, CONTACT?.email ? el('a', { href: `mailto:${CONTACT.email}`, textContent: reach() }) : CONTACT?.url ? el('a', { href: CONTACT.url, target: '_blank', rel: 'noopener', textContent: reach() }) : reach()))), el('div', { className: 'ends' }, el('button', { type: 'button', className: 'main', textContent: 'Done', onclick: () => close() })));
  addEventListener('keydown', esc, true); root.append(panel); panel.querySelector('input,button,summary').focus({ preventScroll: true }); return { close };
}
// The Hollow's comfort settings, from the city. They are the same ones as inside, and are kept in the same place.
export async function hollowComfort(root, done) {
  try { const [{ Words }, { recall }] = await Promise.all([import('./hollow/ui.js'), import('./hollow/settings.js')]), keep = recall(localStorage), w = new Words(root, { only: true }); w.comfort({ settings: keep.settings, memory: keep.memory, first: false, change: s => { keep.settings = s; }, forget: () => keep.forget() }, s => { if (s) keep.settings = s; keep.save(); w.remove(); done(); }); } catch (e) { console.error(e); done(); }
}
