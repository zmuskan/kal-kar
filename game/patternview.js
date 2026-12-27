// "This has come up twice": one offer of a plan, and the list where every pattern can be read, reworded, switched off or forgotten.
import { el } from './panels.js';
import { api } from './api.js';
const button = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className });

export function planPanel(root, p, { hindi, done, tell, set }) {
  const text = el('input', { type: 'text', maxLength: 160, value: p.then }), problem = el('p', { className: 'problem', role: 'alert' }), close = () => { removeEventListener('keydown', esc); box.remove(); done(); }, esc = e => { if (e.key === 'Escape') close(); }; text.setAttribute('aria-label', 'Your plan');
  const send = (o, say) => async () => { try { const r = await api('POST', '/api/patterns', { kind: p.kind, ...o() }); if (r.mode) throw new Error('That one can’t be saved. Change the words and try again.'); set(r.plans); close(); if (say) tell(say); } catch (x) { problem.textContent = x.message; } };
  const box = el('form', { className: 'panel low rescue', role: 'dialog', ariaLabel: 'A plan', onsubmit: e => { e.preventDefault(); send(() => ({ then_do: text.value.trim() || p.then }), hindi ? 'Plan rakh liya. Settings mein badal sakte ho.' : 'Plan kept. You can change it in Settings.')(); } }, el('p', { className: 'soft', textContent: p.note }), el('h2', { textContent: `${p.when},` }), el('div', { className: 'ask' }, text), problem,
    el('div', { className: 'ends' }, el('button', { type: 'submit', className: 'main', textContent: hindi ? 'Yeh plan rakho' : 'Keep this plan' }), button(hindi ? 'Abhi nahi' : 'Not now', close)), button(hindi ? 'Yeh sahi nahi hai, ginna band karo' : 'That’s not right. Stop counting it', send(() => ({ off: true }), hindi ? 'Theek hai, ab nahi ginenge.' : 'Okay. It won’t be counted or brought up.'), 'quiet')); addEventListener('keydown', esc); root.append(box); box.querySelector('.main').focus({ preventScroll: true });
}

// For the settings panel.
export function patternList({ set }) {
  const box = el('section', { className: 'goal patterns' }), problem = el('p', { className: 'problem', role: 'alert' }); const field = (name, value, placeholder, key, kind) => { const i = el('input', { type: 'text', maxLength: 160, value: value || '', placeholder: placeholder || '', onchange: () => save({ kind, [key]: i.value.trim() }) }); return el('label', { className: 'field' }, el('span', { textContent: name }), i); };
  const save = async o => { problem.textContent = ''; try { const r = await api('POST', '/api/patterns', o); if (r.mode) throw new Error('That one can’t be saved. Change the words and try again.'); set(r.plans); draw(r.patterns); } catch (x) { problem.textContent = x.message; } };
  const draw = list => box.replaceChildren(el('h3', { textContent: 'What gets in your way' }), ...(list.length ? list.map(p => el('div', { className: `pattern${p.off ? ' off' : ''}` }, el('p', { textContent: p.when }), field('What I noticed', p.note, p.when, 'note', p.kind), field('My plan', p.plan, p.then, 'then_do', p.kind), el('div', { className: 'pair' }, button(p.off ? 'Use this again' : 'Leave this alone', () => save({ kind: p.kind, off: !p.off })), button('Forget it', () => save({ kind: p.kind, forget: true }))))) : [el('p', { className: 'soft', textContent: 'Nothing yet. When the same thing comes up twice, you’ll be offered a small plan for it.' })]), problem);
  api('GET', '/api/patterns').then(r => draw(r.patterns), x => box.replaceChildren(el('h3', { textContent: 'What gets in your way' }), el('p', { className: 'soft', textContent: x.message }))); return box;
}
