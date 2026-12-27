// The focus screen: the real task in front, the city dimmed behind it. It says how long is left and stays out of the way.
// The clock never decides that someone worked. They do, at the end or when they come back.
import { el } from './panels.js';
import { MODES, clockText, spent, targetOf, leftOf, absence, notWorked, awayText, titleFor } from './focus.js';

const NAME = document.title, KEY = 'kk-seen';
const seenAt = id => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s?.id === id ? s.at : 0; } catch { return 0; } }, keep = (id, at) => { try { if (id) localStorage.setItem(KEY, JSON.stringify({ id, at })); else localStorage.removeItem(KEY); } catch { /* private mode: only a reload in the middle is affected */ } };

export class Focus {
  // ctx: life(), current(), api, set(world), end(how), busy(on), tell, sound, saved, save, help(task), pack()
  constructor(root, ctx) {
    Object.assign(this, { root, ...ctx, m: null, open: false, asking: false, rung: null, seen: Date.now(), working: false }); const b = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className }), $ = {};
    $.modes = el('div', { className: 'modes', role: 'group', ariaLabel: 'Length' }, ...MODES.map(n => b(`${n} min`, () => this.length(n * 60)))); $.title = el('h2'); $.step = el('p', { className: 'step' }); $.time = el('p', { className: 'time', role: 'timer' }); $.bar = el('i'); $.word = el('p', { className: 'word', role: 'status' }); $.main = el('div', { className: 'ends wrap' });
    $.helper = b('Help me begin', () => this.help(this.m), 'quiet'); $.bell = b('', () => { this.save({ bell: this.saved.bell === false }); this.arm(); this.draw(); }, 'quiet'); $.note = b('', () => this.notify(), 'quiet'); $.city = b('Show the city', () => this.hide(), 'quiet');
    this.$ = $; this.b = b; this.box = el('section', { id: 'focus', hidden: true, role: 'region', ariaLabel: 'Focus' }, el('div', { className: 'in' }, $.modes, $.title, $.step, $.time, el('div', { className: 'track', ariaHidden: 'true' }, $.bar), $.word, $.main), el('footer', {}, $.helper, $.bell, $.note, $.city)); root.append(this.box);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.beat(); }); addEventListener('pageshow', () => this.beat()); addEventListener('pagehide', () => this.m && keep(this.m.id, this.seen));
    try { this.worker = new Worker(new URL('clock.js', document.baseURI)); this.worker.onmessage = () => this.beat(); this.worker.onerror = () => { this.timer ??= setInterval(() => this.beat(), 1000); }; } catch { this.timer = setInterval(() => this.beat(), 1000); }
  }
  get left() { return leftOf(this.m, this.life().at, Date.now()); }
  // Shown when a mission starts, and again when you come back to one that was running.
  show(back) {
    const m = this.current(); if (!m) return; const fresh = this.m?.id !== m.id; this.m = m; this.open = true; this.paused = false; if (fresh) { this.rung = null; this.ending = false; this.seen = back ? seenAt(m.id) || this.life().at - m.seconds * 1000 : Date.now(); }
    this.box.hidden = false; document.body.classList.add('focusing'); this.busy(true); this.arm(); this.beat(); this.$.main.querySelector('button')?.focus({ preventScroll: true });
  }
  hide() { this.open = false; this.box.hidden = true; document.body.classList.remove('focusing'); if (this.paused) { this.m = null; keep(); this.pack(); } this.busy(false); }
  // The mission has moved on, here or somewhere else.
  clear() { this.m = null; this.ending = this.asking = this.paused = false; keep(); this.sound.bell(0); document.title = NAME; if (this.open) this.hide(); }
  // Takes the mission's latest numbers whenever the world is refreshed.
  sync() {
    const m = this.current(); if (m && this.m?.id !== m.id && !this.open) { this.m = m; this.rung = null; this.ending = false; this.seen = Date.now(); this.paused = false; } else if (m && this.m?.id === m.id) { this.m = m; if (this.paused) this.paused = false; }
    if (!m && this.m && !this.paused && !this.working) this.clear();
  }
  arm() { this.sound.bell(this.m && !this.paused && this.saved.bell !== false ? this.left : 0); }
  async run(job) { if (this.working) return; this.working = true; this.$.word.textContent = ''; try { await job(); } catch (x) { this.$.word.textContent = x.message; } finally { this.working = false; this.sync(); if (this.m) { this.arm(); this.draw(); } } }
  length(target) { return this.run(async () => { this.set(await this.api('POST', `/api/missions/${this.m.id}/time`, { target })); this.m = this.life().missions.find(x => x.id === this.m.id) || this.m; this.rung = null; this.ending = false; }); }
  more(min) { return this.length(Math.round(Math.max(targetOf(this.m), spent(this.m, this.life().at, Date.now()))) + min * 60); }
  pause() { return this.run(async () => { this.paused = true; this.set(await this.api('PATCH', `/api/missions/${this.m.id}`, { to: 'paused' })); this.m = this.life().missions.find(x => x.id === this.m.id) || this.m; keep(); }); }
  resume() { return this.run(async () => { this.set(await this.api('PATCH', `/api/missions/${this.m.id}`, { to: 'active' })); this.paused = false; this.m = this.current(); this.seen = Date.now(); this.ending = false; }); }
  // Done, some of it, or not now. This is the only thing that gets recorded.
  finish(how) { return this.run(async () => { const m = this.m; if (this.paused && how === 'some') { this.set(await this.api('PATCH', `/api/missions/${m.id}`, { to: 'active' })); } this.paused = false; this.sound.bell(0); this.open = false; this.box.hidden = true; document.body.classList.remove('focusing'); this.busy(false); this.end(how, m); }); }
  async notify() {
    if (!('Notification' in window)) return; if (this.saved.notify && Notification.permission === 'granted') { this.save({ notify: false }); return this.draw(); }
    const ok = await Notification.requestPermission().catch(() => 'denied'); this.save({ notify: ok === 'granted' }); if (ok === 'granted') navigator.serviceWorker?.register('sw.js').catch(() => {}); else this.$.word.textContent = 'Your browser is blocking notifications for this page. You can allow them in its site settings.'; this.draw();
  }
  async call() {
    if (!this.saved.notify || !document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return; const o = { body: 'How did it go? Come and say.', tag: 'kk-time' };
    try { const r = await navigator.serviceWorker?.getRegistration(); if (r?.active) await r.showNotification('Time’s up', o); else new Notification('Time’s up', o); } catch { /* the title and the bell still say so */ }
  }
  // Once a second, and the moment the page is seen again.
  beat() {
    const m = this.m; if (!m) return; const now = Date.now(); if (this.paused) { document.title = titleFor(0, true); return; } const left = this.left; document.title = titleFor(left);
    if (left <= 0 && this.rung !== m.id) { this.rung = m.id; this.ending = true; if (this.saved.bell !== false) this.sound.ring(); this.call(); if (!this.open && !document.hidden) this.show(); }
    if (document.hidden) return; const gone = absence(this.seen, now); this.seen = now; if (now - (this.kept || 0) > 5000) { this.kept = now; keep(m.id, now); } if (gone && !this.asking) { this.asking = Math.min(gone, Math.round(spent(m, this.life().at, now))); if (!this.open) this.show(); } if (this.open) this.draw();
  }
  draw() {
    const { $, b, m } = this; if (!m) return; const left = this.left, s = spent(m, this.life().at, Date.now()), state = this.paused ? 'paused' : this.asking ? 'asking' : this.ending ? 'ending' : 'on';
    $.title.textContent = m.title; $.step.textContent = m.first_step ? `First: ${m.first_step}` : ''; $.step.hidden = !m.first_step || s > 180 || state !== 'on'; $.time.textContent = left > 0 ? clockText(left) : '0:00'; $.bar.style.transform = `scaleX(${Math.min(1, s / targetOf(m)).toFixed(3)})`; $.modes.hidden = !(s < 60 && ['on', 'paused'].includes(state)); for (const [i, n] of MODES.entries()) $.modes.children[i].ariaPressed = String(targetOf(m) === n * 60);
    $.bell.textContent = this.saved.bell === false ? 'Bell at the end: off' : 'Bell at the end: on'; $.note.hidden = !('Notification' in window); $.note.textContent = this.saved.notify && window.Notification?.permission === 'granted' ? 'Notification: on' : 'Notify me at the end'; $.helper.hidden = state === 'asking' || state === 'ending'; this.box.dataset.state = state;
    const key = `${state}${m.id}${left > 0}`; if (key === this.key && $.main.childElementCount) return; this.key = key; const had = $.main.contains(document.activeElement);
    const outcome = [b('Done', () => this.finish('completed'), 'main'), b('Did some', () => this.finish('some')), b('Not now', () => this.finish('postponed'))];
    if (state === 'asking') { const answer = how => () => this.run(async () => { const away = this.asking, off = notWorked(away, how); if (off) { this.set(await this.api('POST', `/api/missions/${m.id}/away`, { seconds: off })); this.m = this.current() || this.m; } this.asking = false; this.ending = this.left <= 0; if (!this.ending) this.rung = null; }); $.word.textContent = `You were away for ${awayText(this.asking)}. Were you on this? Any answer is fine.`; $.main.replaceChildren(b('Yes', answer('all'), 'main'), b('Some of it', answer('some')), b('No', answer('none'))); }
    else if (state === 'ending') { $.word.textContent = left > 0 ? 'How did it go?' : 'Time’s up. How did it go?'; $.main.replaceChildren(...outcome, left > 0 ? b('Keep going', () => { this.ending = false; this.draw(); }) : b('5 more minutes', () => this.more(5))); }
    else if (state === 'paused') { $.word.textContent = 'Paused. The clock has stopped.'; $.main.replaceChildren(b('Carry on', () => this.resume(), 'main'), b('Finish', () => { $.main.replaceChildren(...outcome); })); }
    else { $.word.textContent = ''; $.main.replaceChildren(b('Pause', () => this.pause()), b('5 more minutes', () => this.more(5)), b('Finish', () => { this.ending = true; this.draw(); })); }
    if (had) $.main.querySelector('button').focus({ preventScroll: true });
  }
}
// "Focus" on its own: name the thing, pick a length, begin.
export function focusPanel(root, { waiting, start, done }) {
  const text = el('input', { type: 'text', maxLength: 90, autocomplete: 'off', placeholder: 'What will you work on?', value: waiting?.title || '' }), problem = el('p', { className: 'problem', role: 'alert' }), close = () => { removeEventListener('keydown', esc); box.remove(); done(); }, esc = e => { if (e.key === 'Escape') close(); }; text.setAttribute('aria-label', 'What will you work on?'); let going = false;
  const go = min => async () => { const title = text.value.trim(); if (!title) { problem.textContent = 'Name the thing first. A few words will do.'; return text.focus(); } if (going) return; going = true; try { const ok = await start(waiting && title === waiting.title ? { mission: waiting } : { title }, min); if (ok !== false) close(); } catch (x) { problem.textContent = x.message; } going = false; };
  const box = el('form', { className: 'panel low rescue', role: 'dialog', ariaLabel: 'Focus', onsubmit: e => { e.preventDefault(); go(10)(); } }, el('h2', { textContent: 'Focus on one thing' }), el('div', { className: 'ask' }, text), problem, el('div', { className: 'ends' }, ...MODES.map(n => el('button', { type: 'button', className: n === 10 ? 'main' : '', textContent: n === 2 ? 'Just 2 min' : `${n} min`, onclick: go(n) }))), el('button', { type: 'button', className: 'quiet', textContent: 'Not now', onclick: close })); addEventListener('keydown', esc); root.append(box); text.focus({ preventScroll: true });
}
