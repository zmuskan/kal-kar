// What you are working towards: each goal with its next move. Made to be glanced at, not filled in.
import { el } from './panels.js';
import { NEXT, easier, canEase } from './rules.js';
import { ticket } from './talk.js';
import { TIMES, download } from './remind.js';
const escape = (panel, close) => { const f = e => { if (!panel.isConnected) return removeEventListener('keydown', f); if (e.key === 'Escape') { removeEventListener('keydown', f); close(); } }; addEventListener('keydown', f); };

export function worldPanel(root, world, { act, change, start, take, talk, done }) {
  const panel = el('section', { className: 'panel side world', role: 'dialog', 'aria-label': 'Your world' }), problem = el('p', { className: 'problem', role: 'alert' }), rows = el('div', { className: 'rows' }), close = () => { panel.remove(); done(); }, leave = f => () => { panel.remove(); done(); f(); };
  const tryIt = f => async () => { problem.textContent = ''; try { world = await f(); draw(); } catch (x) { problem.textContent = x.message; } };
  const button = (textContent, onclick, className = '') => el('button', { type: 'button', className, textContent, onclick });
  // Changing a mission is one line and nothing else.
  const rename = (m, box) => { const text = el('input', { type: 'text', maxLength: 90, value: m.title }); text.setAttribute('aria-label', 'The mission in your words'); const form = el('form', { className: 'ask', onsubmit: e => { e.preventDefault(); if (text.value.trim()) tryIt(() => change(m, { ...m, title: text.value.trim() }))(); } }, text, el('button', { type: 'submit', textContent: 'Keep' })); box.replaceWith(form); text.select(); };
  // Two times to choose from. Their phone's calendar does the ringing.
  const remind = (m, box) => { const set = when => () => { download(m, when(Date.now())); problem.textContent = ''; box.replaceWith(el('p', { className: 'soft', textContent: 'Open the file to add it to your calendar. The calendar will remind you.' })); }; box.replaceChildren(button('In an hour', set(TIMES.hour)), button('Tomorrow at 10', set(TIMES.tomorrow))); box.firstChild.focus(); };
  const card = m => { const active = m.status === 'active', acts = el('div', { className: 'quietly' }); if (!active && canEase(m)) acts.append(button('Easier', tryIt(() => change(m, easier(m))))); if (!active) acts.append(button('Change', () => rename(m, acts))); if (NEXT[m.status].includes('postponed')) acts.append(button('Later', tryIt(() => act(m, 'postponed', {}, true)))); if (!active) acts.append(button('Remind me', () => remind(m, acts))); if (!active) acts.append(button('Drop it', tryIt(() => act(m, 'abandoned', {}, true)))); return el('div', { className: 'move' }, ticket(m, ...(active ? [] : [button('Start now', leave(() => start(m)), 'main'), button('Take me there', leave(() => take(m)))])), acts); };
  const draw = () => {
    rows.textContent = ''; if (!world.goals.length) rows.append(el('p', { className: 'soft', textContent: 'Nothing here yet. Tell Zoya what you keep putting off.' }));
    for (const g of world.goals) { const ms = world.missions.filter(m => m.goal_id === g.id), n = ms.filter(m => m.status === 'completed').length, open = ms.filter(m => m.status !== 'completed'), marks = el('span', { className: 'marks', role: 'img', 'aria-label': `${n} done` }, ...Array.from({ length: Math.min(n, 12) }, () => el('i'))); let sure = false; const drop = button('Remove goal', async () => { if (!sure) { sure = true; drop.textContent = 'Remove it? What you finished stays.'; return; } tryIt(() => act(null, 'drop', { goal: g.id }, true))(); }, 'quiet');
      rows.append(el('section', { className: 'goal' }, el('h3', { textContent: g.title }), marks, ...open.slice(0, 2).map(card), ...(open.length ? [] : [button('What\u2019s next?', leave(() => talk(g)), 'next')]), drop)); }
  };
  draw(); panel.append(el('h2', { textContent: 'Your world' }), rows, problem, el('div', { className: 'ends' }, el('button', { type: 'button', textContent: 'Something new', onclick: leave(() => talk()) }), el('button', { type: 'button', textContent: 'Close', onclick: close }))); escape(panel, close); root.append(panel); (panel.querySelector('.main') || panel.querySelector('.ends button')).focus({ preventScroll: true });
}

// Everything that was earned for the flat, to put out or put away.
export function roomPanel(root, items, away, { change, done }) {
  const hidden = new Set(away), panel = el('section', { className: 'panel side world', role: 'dialog', 'aria-label': 'Your flat' }), close = () => { panel.remove(); done([...hidden]); }, rows = el('div', { className: 'rows' }, ...items.map(([id, name]) => el('label', { className: 'field switch' }, el('span', { textContent: name }), el('input', { type: 'checkbox', checked: !hidden.has(id), onchange: e => { if (e.target.checked) hidden.delete(id); else hidden.add(id); change([...hidden]); } }))));
  if (!items.length) rows.append(el('p', { className: 'soft', textContent: 'Finish one mission anywhere in the city and the first thing for your flat arrives.' })); panel.append(el('h2', { textContent: 'Your flat' }), rows, el('div', { className: 'ends' }, el('button', { type: 'button', textContent: 'Done', onclick: close }))); escape(panel, close); root.append(panel); panel.querySelector('input, button').focus({ preventScroll: true });
}

// Why not today? Their words, or one tap. Optional.
export function whyNot(root, m, { act, done }) {
  const text = el('input', { type: 'text', maxLength: 200, placeholder: 'Or in your words' }), close = () => { panel.remove(); done(); }, go = async reason => { try { await act(m, 'postponed', { reason }); panel.remove(); } catch (x) { problem.textContent = x.message; } }, problem = el('p', { className: 'problem', role: 'alert' }); text.setAttribute('aria-label', 'What got in the way');
  const panel = el('form', { className: 'panel centre one', onsubmit: e => { e.preventDefault(); go(text.value.trim()); } }, el('h2', { textContent: 'What got in the way?' }), el('div', { className: 'words picks' }, ...['I\u2019m tired', 'I was on my phone', 'No time today', 'Not in the mood', 'It feels too hard'].map(t => el('button', { type: 'button', textContent: t, onclick: () => go(t) }))), text, problem, el('div', { className: 'ends' }, el('button', { type: 'submit', className: 'main', textContent: 'Later, then' }), el('button', { type: 'button', textContent: 'Keep going', onclick: close }))); escape(panel, close); root.append(panel); text.focus({ preventScroll: true });
}
export function carePanel(root, done) {
  const close = () => { panel.remove(); done(); }, call = (href, a, b) => el('p', {}, el('a', { href, textContent: a }), el('br'), b), panel = el('section', { className: 'panel centre one', role: 'dialog' }, el('h2', { textContent: 'I\u2019m glad you said that' }), el('p', { textContent: 'No jokes now. How you feel matters more than any mission, and you don\u2019t have to carry it alone. Is there someone you trust who you could talk to today?' }), call('tel:14416', 'Tele-MANAS: 14416', 'Free mental health support in India, day and night, in many languages.'), call('tel:112', 'Emergency: 112', 'If you or someone else is in danger right now.'), el('p', { className: 'soft', textContent: 'What you wrote has not been saved. Kal Kar is not a counselling service.' }), el('div', { className: 'ends' }, el('button', { type: 'button', textContent: 'Go back', onclick: close }))); escape(panel, close); root.append(panel); panel.querySelector('a').focus();
}
