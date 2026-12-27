// Sound, Zoya's voice and language, and what she remembers. One panel, opened from the "?" button.
import { el } from './panels.js';
import { api } from './api.js';
import { patternList } from './patternview.js';

export function optionsPanel(root, { sound, settings, world, set, controls, done }) {
  const W = world(), problem = el('p', { className: 'problem', role: 'alert' }), close = () => { removeEventListener('keydown', esc); panel.remove(); done(); }, esc = e => { if (e.key === 'Escape') close(); };
  const block = (title, ...kids) => el('section', { className: 'goal' }, el('h3', { textContent: title }), ...kids), row = (name, input) => el('label', { className: 'field' }, el('span', { textContent: name }), input);
  const slide = (name, key, after) => row(name, el('input', { type: 'range', min: 0, max: 100, value: Math.round(sound.levels[key] * 100), oninput: e => sound.set({ [key]: e.target.value / 100 }), onchange: () => after?.() }));
  const tick = (name, checked, onchange) => el('label', { className: 'field switch' }, el('span', { textContent: name }), el('input', { type: 'checkbox', checked, onchange: e => onchange(e.target.checked) }));
  const pick = (name, now, list, save) => { const s = el('select', { onchange: () => save(s.value) }, ...list.map(([value, textContent]) => el('option', { value, textContent }))); s.value = now; return row(name, s); };
  const save = o => { set(o); api('PATCH', '/api/world', o).catch(x => { problem.textContent = x.message; }); };
  const memory = el('section', { className: 'goal' }), remember = async () => {
    let m; try { m = await api('GET', '/api/memory'); } catch (x) { memory.replaceChildren(el('h3', { textContent: 'What Zoya remembers' }), el('p', { className: 'soft', textContent: x.message })); return; }
    const lines = [...m.goals.map(g => `Working on: ${g}`), ...m.finished.map(t => `Finished: ${t}`), ...m.excuses.map(x => `Put off ${x.about}: \u201C${x.said}\u201D`), ...(m.chat.length ? [`${m.chat.length} ${m.chat.length === 1 ? 'thing' : 'things'} you said in this chat`] : [])]; let sure = false;
    const all = el('button', { type: 'button', className: 'quiet', textContent: 'Delete everything of mine', onclick: async () => { if (!sure) { sure = true; all.textContent = 'Delete goals, missions and city? Tap again.'; return; } try { await api('DELETE', '/api/me'); localStorage.removeItem('kk-world'); location.reload(); } catch (x) { problem.textContent = x.message; } } });
    memory.replaceChildren(el('h3', { textContent: 'What Zoya remembers' }), lines.length ? el('ul', { className: 'plain' }, ...lines.map(textContent => el('li', { textContent }))) : el('p', { className: 'soft', textContent: 'Nothing yet.' }), tick('Let her use it', m.on, async on => { try { await api('PATCH', '/api/me', { memory_on: on }); remember(); } catch (x) { problem.textContent = x.message; } }), el('button', { type: 'button', className: 'next', textContent: 'Forget my excuses and this chat', onclick: async () => { try { await api('DELETE', '/api/memory'); remember(); } catch (x) { problem.textContent = x.message; } } }), all);
  };
  const panel = el('section', { className: 'panel side world options', role: 'dialog', 'aria-label': 'Settings and controls' }, el('h2', { textContent: 'Settings' }), el('div', { className: 'rows' },
    block('Sound', ...(sound.works ? [tick('Sound on', sound.levels.on, on => { sound.open(); sound.set({ on }); }), slide('Everything', 'all'), slide('Surroundings', 'place'), slide('Effects', 'effects', () => sound.fx('accept')), slide('Voice', 'voice')] : [el('p', { className: 'soft', textContent: 'This browser can\u2019t make the city\u2019s sounds. Everything else works.' })])),
    block('Zoya', ...(W.voice ? [tick('Speak her replies aloud', !!settings.voice, on => { settings.voice = on; settings.keep(); }), pick('Her voice', W.speaker || 'shalini', [['shalini', 'Shalini'], ['sanchita', 'Sanchita']], speaker => save({ speaker }))] : []), pick('Language', W.lang, [['en', 'English'], ['hi', 'Hinglish']], lang => save({ lang })), pick('Manner', W.tone, [['gentle', 'Gentle'], ['dry', 'Dry'], ['blunt', 'Blunt']], tone => save({ tone })), el('p', { className: 'soft', textContent: W.voice ? 'Her words are always on screen. The voice is AI, made by Sarvam.' : 'Her words are always on screen.' })),
    ...(W.local ? [] : [patternList({ set: plans => { W.plans = plans; } }), memory]), block('Controls', controls)), problem, el('div', { className: 'ends' }, el('button', { type: 'button', className: 'main', textContent: 'Done', onclick: close })));
  if (!W.local) remember(); addEventListener('keydown', esc); root.append(panel); panel.querySelector('input,select').focus({ preventScroll: true });
}
