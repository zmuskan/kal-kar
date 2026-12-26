import { CAST } from './cast.js';
import { draw, Rig, FACES } from './rig.js';
import { VOICES } from './voices.js';
import { lineFor } from './lines.js';
import { Companion } from './companion.js';

const KEY = 'kalkar-companion-1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const saved = read();
const store = part => { Object.assign(saved, part); try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private window: nothing is remembered */ } };
const pick = { char: 'zoya', voice: 'shalini', lang: 'en', tone: 'sarcastic', ...saved.pick };
const volume = { on: saved.place?.voiceOn ?? false, level: .5 };
const $ = s => document.querySelector(s), view = $('#view');
const hero = () => CAST.find(c => c.id === pick.char) || CAST[0], voice = () => VOICES.find(v => v.id === pick.voice) || VOICES[0];

// Sample data. The counts are plain numbers the app keeps; no model ever writes them.
const RUN = 24; // seconds this preview takes to play ten minutes
const fresh = () => ({ at: 'today', task: { title: 'Open the assignment file', small: 'Type one bad line in the file', pushes: 3 }, tiny: false, left: 0,
  kal: [{ t: 'Reply to the internship mail', n: 2 }, { t: 'Leg day', n: 6 }, { t: 'Learn SQL joins', n: 4 }], next: 'Reply to the internship mail' });
let s = fresh(), tick, sheet = [];

const pal = new Companion($('#companion'), { load: () => saved.place || {}, save: place => store({ place }), volume, onSerious: () => { s.serious = true; talk('serious', 'serious'); } });
const talk = (moment, face, n = s.task.pushes) => pal.say(lineFor(s.serious ? 'serious' : moment, { ...pick, male: hero().build === 'broad', n }), s.serious ? 'serious' : face);

const share = () => s.at === 'run' ? 46 * (s.left / RUN) : s.at === 'ask' ? 0 : s.at === 'won' ? 14 : s.at === 'caught' ? 52 : Math.min(50, 28 + s.kal.length * 4);
const paint = () => { document.documentElement.style.setProperty('--kal', share()); };

const words = { en: { do: 'Do 10 minutes', push: 'Push it to kal', small: 'Make it smaller', still: 'Still kal', keep: 'Keep it today', done: 'Finished it', part: 'Got partway', no: "Didn't happen", stop: 'Stop here', next: 'Next one', again: 'Play it again' },
  hi: { do: '10 minute, abhi', push: 'Kal pe daal do', small: 'Chhota kar do', still: 'Nahi, kal hi', keep: 'Aaj hi rakho', done: 'Ho gaya', part: 'Aadha hua', no: 'Nahi hua', stop: 'Yahin rok do', next: 'Agla kaam', again: 'Phir se' } };
const W = k => words[pick.lang][k];
const pile = () => `<section class="kal" aria-label="Kal, where postponed things go"><h2>KAL</h2><ul>${s.kal.map((k, i) => `<li style="--i:${i}"><span>${k.t}</span><b>${k.n}<small>${k.n === 1 ? 'time' : 'times'}</small></b></li>`).join('')}</ul></section>`;
const acts = list => `<div class="acts" data-keep>${list.map(([a, k], i) => `<button data-act="${a}" class="${i ? '' : 'main'}">${W(k)}</button>`).join('')}</div>`;

const SCREENS = {
  today: () => `<div class="slab" data-keep tabindex="-1"><h1>${s.tiny ? s.task.small : s.task.title}</h1><p>${s.task.pushes ? `Moved to kal ${s.task.pushes} times so far` : 'Never moved. Clean record.'}</p></div>
    ${acts([['run', 'do'], ['push', 'push']])}<p class="hint">You can also drag the task into kal.</p>`,
  caught: () => `<div class="slab over" data-keep><h1>${s.tiny ? s.task.small : s.task.title}</h1><p>This would be push number ${s.task.pushes}</p></div>
    ${acts([['run', 'do'], ['small', 'small'], ['keep', 'keep'], ['still', 'still']])}`,
  run: () => `<div class="run" data-keep><output id="clock">10:00</output><h1>${s.tiny ? s.task.small : s.task.title}</h1></div>${acts([['ask', 'stop']])}<p class="hint">Kal shrinks as you work. This preview plays ten minutes in ${RUN} seconds.</p>`,
  ask: () => `<div class="slab" data-keep><h1>So, how did it go?</h1><p>${s.tiny ? s.task.small : s.task.title}</p></div>${acts([['done', 'done'], ['part', 'part'], ['no', 'no']])}`,
  won: () => `<div class="slab" data-keep><h1>${s.result === 'done' ? 'Kept in today' : 'You started it'}</h1><p>${s.result === 'done' ? `After ${s.task.pushes} pushes, it finally happened` : 'The rest can be its own small piece'}</p></div>${acts([['again', 'again']])}`,
};

function today() {
  pal.peek(false);
  document.body.dataset.at = s.at;
  view.innerHTML = `<div class="stage"><section class="aaj" aria-label="Today"><h2>AAJ</h2><div class="now">${SCREENS[s.at]()}</div></section>${pile()}</div>`;
  paint(); if (s.at === 'today') grab(view.querySelector('.slab'));
  if (s.at === 'run') clock();
  requestAnimationFrame(() => pal.place(false));
}
const go = (at, moment, face) => { clearInterval(tick); s.at = at; const typing = document.activeElement?.dataset?.act; today(); if (typing) view.querySelector('.acts button')?.focus({ preventScroll: true }); if (moment) talk(moment, face); };
function clock() {
  const o = $('#clock'), end = performance.now() + s.left * 1000;
  const show = () => { s.left = Math.max(0, (end - performance.now()) / 1000); const t = Math.ceil(s.left / RUN * 600); o.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; paint(); if (!s.left) go('ask', null); };
  tick = setInterval(show, 200); show();
}
const ACT = {
  push() { s.task.pushes++; go('caught', s.task.pushes > 1 ? 'caught' : 'first', 'teasing'); pal.rig.hop(); },
  run() { if (s.at === 'caught') s.task.pushes--; s.left = RUN; go('run', 'start', 'encouraging'); },
  small() { s.task.pushes--; s.tiny = true; go('today', 'smaller', 'encouraging'); },
  keep() { s.task.pushes--; go('today', 'hello', 'listening'); },
  still() { s.kal.push({ t: s.task.title, n: s.task.pushes }); const k = s.kal.shift(); s.task = { title: k.t, small: 'Write just the first sentence', pushes: k.n }; s.tiny = false; go('today', 'moved', 'disappointed'); },
  ask() { go('ask', null); pal.rig.set('listening'); },
  done() { s.result = 'done'; go('won', 'done', 'proud'); pal.rig.hop(); },
  part() { s.result = 'part'; go('won', 'partway', 'encouraging'); },
  no() { s.tiny = true; go('today', 'stopped', 'encouraging'); },
  again() { s = fresh(); go('today', 'hello', 'neutral'); },
};
view.addEventListener('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a) ACT[a](); });

// Dragging the task itself. Letting go over kal counts as pushing it.
function grab(el) {
  let p; const over = e => { const r = view.querySelector('.kal').getBoundingClientRect(); return e.clientX > r.left + r.width * .12 && e.clientY > r.top + (innerWidth < 800 ? 30 : 0); };
  el.onpointerdown = e => { if (e.button) return; p = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); };
  el.onpointermove = e => { if (!p) return; el.classList.add('held'); el.style.translate = `${e.clientX - p[0]}px ${e.clientY - p[1]}px`; const on = over(e); if (on !== s.hover) { s.hover = on; pal.rig.set(on ? 'teasing' : 'listening'); } const r = pal.el.getBoundingClientRect(); pal.rig.gaze(Math.sign(e.clientX - r.left - r.width / 2) * 5, Math.sign(e.clientY - r.top - r.height / 3) * 3); };
  const end = e => { if (!p) return; p = null; s.hover = false; if (e.type === 'pointerup' && over(e)) return ACT.push(); el.classList.remove('held'); el.style.translate = ''; pal.rig.set('neutral'); };
  el.onpointerup = end; el.onpointercancel = end;
}

const radio = (name, list, now) => `<fieldset class="opts" id="${name}">${list.map(([v, l, d]) => `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${v === now ? 'checked' : ''}><span><b>${l}</b>${d ? `<small>${d}</small>` : ''}</span></label>`).join('')}</fieldset>`;
function companionPage() {
  clearInterval(tick); if (s.at === 'run') s = fresh();
  pal.peek(true); // the chosen character is already big on this page, so the companion shrinks to a corner
  document.body.dataset.at = 'cast';
  const c = hero();
  view.innerHTML = `<div class="cast">
    <h1>Who's calling you out?</h1>
    <div class="line-up" role="radiogroup" aria-label="Choose your companion">${CAST.map(k => `<button role="radio" aria-checked="${k.id === c.id}" data-char="${k.id}" style="--c:${k.colour};--on:${k.on}">${draw(k, { crop: '50 20 300 400' })}<span class="tag"><b>${k.name}, ${k.age}</b><i>${k.line}</i></span></button>`).join('')}</div>
    <section class="moods"><h2>${c.name}'s expressions</h2><div class="faces">${Object.entries(FACES).map(([k, f]) => `<button data-face="${k}">${draw(c, { crop: '92 36 216 244' })}<span>${f.label}</span></button>`).join('')}</div></section>
    <section class="setup"><div><h2>How ${c.name} talks</h2>${radio('lang', [['en', 'English', 'Like your group chat'], ['hi', 'Hindi', 'Hinglish, the way you speak']], pick.lang)}${radio('tone', [['playful', 'Playful'], ['sarcastic', 'Sarcastic'], ['savage', 'Savage']], pick.tone)}</div>
      <div><h2>Whose voice</h2><p>Any voice works with any character. For now you hear a placeholder murmur, not Sarvam.</p>${radio('voice', VOICES.map(v => [v.id, v.name, v.about + (v.sarvam.en && v.sarvam.hi ? '' : v.sarvam.en ? '. English only' : '. Hindi only')]), pick.voice)}<button class="hear" data-hear>Hear ${c.name}</button></div></section></div>`;
  sheet.forEach(r => r.destroy()); sheet = [];
  view.querySelectorAll('.line-up svg').forEach(v => sheet.push(new Rig(v)));
  view.querySelectorAll('.faces svg').forEach((v, i) => { const r = new Rig(v, { alive: false }); r.set(Object.keys(FACES)[i]); sheet.push(r); });
  requestAnimationFrame(() => pal.place(false));
}
const wear = () => { const c = hero(), r = document.documentElement.style; r.setProperty('--c', c.colour); r.setProperty('--on', c.on); r.setProperty('--deep', c.ink); pal.wear(c, voice()); $('#bring').textContent = `Bring back ${c.name}`; };
view.addEventListener('click', e => {
  const c = e.target.closest('[data-char]')?.dataset.char, f = e.target.closest('[data-face]')?.dataset.face;
  if (c && c !== pick.char) { const x = view.querySelector('.line-up').scrollLeft; pick.char = c; pick.voice = hero().voice; store({ pick }); wear(); companionPage(); view.querySelector('.line-up').scrollLeft = x; view.querySelector(`[data-char=${c}]`).focus({ preventScroll: true }); talk('hello', 'teasing'); pal.rig.hop(); }
  if (e.target.closest('[data-hear]')) { const was = volume.on; volume.on = true; talk('hello', 'teasing'); volume.on = was; }
  if (f && f in FACES) pal.rig.set(f);
});
view.addEventListener('change', e => { if (!(e.target.name in pick)) return; pick[e.target.name] = e.target.value; store({ pick }); pal.voice = voice(); talk('hello', 'teasing'); });

addEventListener('companion', e => { $('#bring').hidden = e.detail !== 'hidden'; if (e.detail === 'hidden') $('#bring').focus(); });
$('#bring').onclick = () => { pal.setMode('full'); pal.place(); talk('hello', 'teasing'); pal.who.focus(); };
const route = () => { const cast = location.hash === '#companion'; document.querySelectorAll('nav a').forEach(a => a.hash === (cast ? '#companion' : '#today') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); sheet.forEach(r => r.destroy()); sheet = []; cast ? companionPage() : today(); scrollTo(0, 0); };
addEventListener('hashchange', route);
wear(); $('#bring').hidden = pal.mode !== 'hidden'; route(); document.fonts.ready.then(() => { pal.place(false); const v = volume.on; volume.on = false; talk('hello', 'neutral'); volume.on = v; });
