// "I'm stuck scrolling": move your body once, then two minutes of one real thing. Nothing here needs Sarvam.
import { el } from './panels.js';
import { easier } from './rules.js';

const T = {
  en: { plan: 'Your plan:', h1: 'Good catch. Move first.', p1: 'Do one of these now, away from the screen. Then come back and tap it.', moves: ['I put the phone out of reach', 'I stood up', 'I moved to another spot'], onPhone: 'On your phone right now? Close the other app, stand up, and leave this page open.', h2: 'Now two minutes of this.', own: 'Or type what you were meant to do', go: 'Start two minutes', other: 'Something else', not: 'Not now', rest: 'Not now is fine. You stopped scrolling, and that was the hard part.', words: 'What were you meant to be doing?' },
  hi: { plan: 'Tumhara plan:', h1: 'Pakad liya. Pehle hilo.', p1: 'Inme se ek abhi karo, screen se door. Phir wapas aa ke tap karo.', moves: ['Phone door rakh diya', 'Khade ho gaye', 'Jagah badal li'], onPhone: 'Abhi phone pe ho? Doosra app band karo, khade ho jao, aur yeh page khula rakho.', h2: 'Ab iske do minute.', own: 'Ya likho kya karna tha', go: 'Do minute shuru', other: 'Kuch aur', not: 'Abhi nahi', rest: 'Koi baat nahi. Scroll ruk gaya, wahi mushkil tha.', words: 'Kya karna tha?' },
};
// Always something real, and never the phone. Used when there is no waiting mission and no task was named.
const SMALL = { en: [['Drink a glass of water, then write the one thing you were avoiding', 'Walk to the water'], ['Clear three things off your desk', 'Pick up the nearest one'], ['Open the thing you were avoiding and only look', 'Open it']], hi: [['Ek glass paani piyo, phir likho kya taal rahe the', 'Paani tak jao'], ['Desk se teen cheezein hatao', 'Sabse paas wali uthao'], ['Jo taal rahe the use kholo, bas dekho', 'Kholo']] };
let turn = 0;

// `task` is what they named, if anything; `waiting` is a mission they already took. Either is cut to two minutes.
export function twoMinutes(task, waiting, lang = 'en') {
  const from = task || waiting; if (from) { const e = from.minutes > 2 ? { ...easier({ ...from }), minutes: 2 } : from; return { ...e, place: from.place, goal: from.goal }; }
  const [title, first_step] = SMALL[lang][turn++ % 3]; return { title, first_step, minutes: 2, place: 'flat' };
}
export function rescuePanel(root, { lang, task, waiting, plan, start, moved, done, tell }) {
  const L = T[lang] || T.en, box = el('section', { className: 'panel low rescue', role: 'dialog', 'aria-label': L.h1 }), problem = el('p', { className: 'problem', role: 'alert' });
  let open = true; const close = () => { if (!open) return; open = false; removeEventListener('keydown', esc); box.remove(); done(); }, esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const not = say => el('button', { type: 'button', className: 'quiet', textContent: L.not, onclick: () => { close(); if (say) tell(L.rest); } });
  const second = () => {
    let m = twoMinutes(task, waiting, lang); const title = el('h3'), step = el('p', { className: 'for' }), text = el('input', { type: 'text', maxLength: 90, autocomplete: 'off', placeholder: L.own }); text.setAttribute('aria-label', L.words);
    const draw = () => { title.textContent = m.title; step.textContent = m.first_step || ''; }, go = el('button', { type: 'submit', className: 'main', textContent: L.go });
    const form = el('form', { onsubmit: async e => { e.preventDefault(); if (go.disabled) return; go.disabled = true; problem.textContent = ''; try { const own = text.value.trim(), ok = await start(own ? { title: own, minutes: 2, place: 'flat' } : m); if (ok !== false) close(); } catch (x) { problem.textContent = x.message; go.disabled = false; } } },
      el('div', { className: 'ticket' }, el('div', { className: 'stub' }, el('b', { textContent: '2' }), 'min'), el('div', { className: 'about' }, title, step)), el('div', { className: 'ask' }, text), problem,
      el('div', { className: 'ends' }, go, el('button', { type: 'button', textContent: L.other, onclick: () => { task = waiting = null; m = twoMinutes(null, null, lang); draw(); } })), not(true));
    draw(); box.replaceChildren(el('h2', { textContent: L.h2 }), form); go.focus({ preventScroll: true });
  };
  box.append(el('h2', { textContent: L.h1 }), ...(plan ? [el('p', { className: 'quote', textContent: `${L.plan} ${plan}` })] : []), el('p', { textContent: L.p1 }), el('div', { className: 'big3' }, ...L.moves.map((textContent, i) => el('button', { type: 'button', textContent, onclick: () => { moved?.(i); second(); } }))), el('p', { className: 'soft', textContent: L.onPhone }), not(false));
  addEventListener('keydown', esc); root.append(box); box.querySelector('button').focus({ preventScroll: true });
}
