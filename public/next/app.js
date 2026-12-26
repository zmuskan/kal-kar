// The repeat-excuse scene. The server supplies every fact; machine.js decides what happens next;
// performer.js and sound.js carry it out. This file joins them and draws the file and the table.
import { next, perform } from './machine.js';
import { still, setFace, look, mouth, mouthCaption, hushMouth, aim, lean, setFree, preload } from './performer.js';
import { wake, cue, speak, stopVoice, toggle, settings } from './sound.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const cloth = $('#cloth'), file = $('#file'), chit = $('#chit'), line = $('#line'), extras = $('#extras');
const REVIEW = globalThis.KK_REVIEW; // the shareable copy supplies its own server: see prototype/review
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// --- server ---------------------------------------------------------------------
async function api(method, url, body) {
  if (REVIEW) return REVIEW.api(method, url, body);
  let r;
  try { r = await fetch(url, { method, body: body && JSON.stringify(body) }); } catch { throw new Error('No connection. Check your internet and try again.'); }
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out.error === 'task_closed' ? 'That task is already closed.' : 'That didn\'t work. Please try again.');
  return out;
}
const voiceBytes = async url => {
  if (REVIEW) return REVIEW.voice(url);
  const r = await fetch(url);
  if (!r.ok) throw new Error();
  return r.arrayBuffer();
};
let me, task, last = {}, said = '', told = {}, state = 'loading', gap = 0, tempts = [], ticker;
const joking = () => !me.jokes_off && !me.paused;
const reload = async () => { me = await api('GET', '/api/me'); gap = me.now - Date.now(); if (task) task = [...me.tasks, ...me.tomorrow].find(t => t.id === task.id) || task; showHeader(); };
const theCase = () => me.cases.find(c => c.category === last.category);

// --- moving between states --------------------------------------------------------
// Every beat can be cut short: a tap on the picture, or Escape, jumps to the end.
let cut = [];
const beat = ms => still.matches ? null : new Promise(r => { const t = setTimeout(r, ms); cut.push(() => { clearTimeout(t); r(); }); });
const skip = () => { cut.splice(0).forEach(f => f()); };
$('#room').addEventListener('click', skip); addEventListener('keydown', e => e.key === 'Escape' && skip());

// The reaction a serial makes when a secret comes out: three cuts closer, one on each drum hit.
async function reaction() {
  for (const hit of ['hit1', 'hit2', 'hit3']) { aim(hit, 90); await beat(270); }
  await beat(330);
}
async function go(event, data = {}) {
  const to = next(state, event);
  if (!to) return console.warn(`${event} means nothing while ${state}`);
  state = to;
  document.body.dataset.state = state;
  const p = perform(state, { approach: last.approach, joking: joking(), hasFile: !!last.showFile, ...data });
  document.body.dataset.cloth = p.cloth;
  setFace(p.face, state === 'recalled' ? 'user' : p.gaze);
  if (p.cue) cue(p.cue);
  if (state === 'recalled') {
    say(null); hideFile();
    await reaction();
    drawFile(); aim('file'); look('file'); cue('file');
    await slideIn(); await beat(750);
    return;
  }
  VIEWS[state]?.();
  if (!p.file) hideFile(); else if (file.hidden) { drawFile(); slideIn(); if (state === 'answered') cue('file'); }
  aim(p.shot);
}

// --- what she says ------------------------------------------------------------------
let turn = 0;
function hush() { turn++; stopVoice(); hushMouth(); }
function say(l, { feedback = false } = {}) {
  hush();
  line.textContent = l?.caption || '';
  line.classList.toggle('long', line.textContent.length > 125);
  extras.innerHTML = l ? `${l.voice && settings().voice ? '<button type="button" id="hear">Hear Aunty (AI voice)</button>' : ''}${feedback ? '<button type="button" class="quiet" data-do="laughed"><i>Made me laugh</i><u>Funny</u></button><button type="button" class="quiet" data-do="outdated"><i>That joke is outdated</i><u>Outdated</u></button>' : ''}` : '';
  if (l) { mouthCaption(l.caption); $('#hear')?.addEventListener('click', () => hear(l)); }
}
async function hear(l) {
  const b = $('#hear'), mine = turn;
  if (b.dataset.on) { hush(); return resetHear(); }
  hush(); const now = turn;
  b.textContent = 'Aunty is coming…'; b.disabled = true;
  try {
    l.bytes ||= await voiceBytes(l.voice);
    if (now !== turn) return;
    b.disabled = false; b.dataset.on = 1; b.textContent = 'Stop';
    await speak(l.bytes.slice(0), mouth); // slice: decoding empties the buffer it is given
  } catch { if (now === turn) { b.textContent = 'No voice just now'; b.disabled = false; } return; }
  if (now === turn) resetHear();
}
const resetHear = () => { const b = $('#hear'); if (b) { delete b.dataset.on; b.disabled = false; b.textContent = 'Hear Aunty (AI voice)'; } };

// --- the case file --------------------------------------------------------------------
const STAMP = { done: ['Ho gaya', 'good'], started: ['Thoda kiya', 'good'], postponed: ['Kal pe gaya', 'bad'], tried: ['Beech mein chhoda', 'bad'], rested: ['Aaram kiya', 'good'] };
const HOW = { tease: 'teasing you', scold: 'scolding you', savage: 'being savage', reverse: 'using reverse psychology', encourage: 'reminding you that you can' };
const dayName = d => d === me.day ? 'Earlier today' : new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const stamp = (how, fresh) => how ? `<b class="stamp ${STAMP[how][1]}${fresh ? ' fresh' : ''}">${STAMP[how][0]}</b>` : '<b class="stamp open">Faisla baaki</b>';
const tally = n => `<svg class="tally" viewBox="0 0 ${Math.ceil(n / 5) * 62} 40" role="img" aria-label="${plural(n, 'time')}">${[...Array(Math.min(n, 15))].map((_, i) => { const x = Math.floor(i / 5) * 62; return i % 5 === 4 ? `<path d="M${x + 2} 32L${x + 50} 8"/>` : `<path d="M${x + 9 + (i % 5) * 11} 5l${i % 2 ? 2 : -2} 30"/>`; }).join('')}</svg>`;
const OUTCOME = { completed: 'done', worked: 'started', postponed: 'postponed' };
function drawFile() {
  const outcome = OUTCOME[state];
  const c = theCase();
  if (!c) return;
  const rows = c.trail.slice(0, 3).reverse(), repeat = !!last.recall;
  file.innerHTML = `<p class="tab">Case file</p><div class="sheet">
    <header><h1 tabindex="-1">${esc(last.name)}</h1>${tally(c.times)}</header>
    <ol>${rows.map((r, i) => { const now = i === rows.length - 1; return `<li class="${now ? 'now' : ''}"><small>${now ? 'Just now' : dayName(r.day)}</small><q>${esc(r.said || last.name)}</q>${stamp(now ? outcome || r.ended : r.ended, now && outcome)}</li>`; }).join('')}</ol>
    <p class="why">${outcome === 'done' ? 'You said it, and did it anyway. <b>That is evidence now.</b>' : outcome === 'postponed' ? 'Noted. She will remember this one.' : repeat ? `${last.count > 1 ? `<i>${last.count} times in the last week. </i>` : ''}<b>So this time Aunty is ${HOW[last.recall.approach]}.</b>` : 'First time she has heard this one from you.'}</p></div>`;
}
const wide = () => innerWidth >= 900;
async function slideIn() {
  if (!file.innerHTML) return;
  file.hidden = false; document.body.classList.add('filed'); reframe();
  const slip = chit.hidden ? null : chit.getBoundingClientRect();
  if (still.matches) { chit.hidden = true; return; }
  const move = file.animate([{ transform: wide() ? 'translate(-110%, 8%) rotate(-9deg)' : 'translateY(110%) rotate(3deg)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1.08)' });
  if (slip) { // the slip of paper with their words flies into the file
    const q = file.querySelector('.now q'); q.style.visibility = 'hidden';
    await move.finished;
    const to = q.getBoundingClientRect();
    await chit.animate([{ transform: 'rotate(-2deg)' }, { transform: `translate(${to.left - slip.left}px, ${to.top - slip.top}px) scale(.72)` }], { duration: 380, easing: 'cubic-bezier(.5,0,.2,1)' }).finished;
    q.style.visibility = ''; chit.hidden = true;
  } else await move.finished;
}
function hideFile() { document.body.classList.remove('filed'); if (!file.hidden) { file.hidden = true; file.innerHTML = ''; } }

// --- the table, where you make your move -----------------------------------------------
const button = (what, text, cls = '', extra = '') => `<button type="button" data-do="${what}" class="${cls}" ${extra}>${text}</button>`;
const sizes = () => `<div class="sizes" role="group" aria-label="How long">${[10, 5, 2].map(n => button('minutes', `${n} min`, '', `data-to="${n}" aria-pressed="${task.minutes === n}"`)).join('')}</div>`;
const rule = () => last.plan ? `<p class="rule">Your rule for exactly this moment: when ${esc(last.when)}, I will <b>${esc(last.plan)}</b>.</p>` : last.action ? `<p class="rule">One small thing: <b>${esc(last.action)}</b></p>` : '';
const lay = html => { cloth.innerHTML = `<div class="in">${html}<p id="problem" role="alert"></p></div>`; reframe(); };
const title = t => `<h1 tabindex="-1">${t}</h1>`;
const QUIET = () => `<div class="row">${button('notNow', 'Not <i>right </i>now', 'quiet')}${joking() ? button('straight', 'Be serious<i> with me</i>', 'quiet') : ''}${button('rest', 'I <i>really do </i>need rest<i> today</i>', 'quiet')}</div>`;
const proof = () => me.proof.done ? `You have finished ${plural(me.proof.done, 'task')} here so far.` : '';
const VIEWS = {
  empty() { say(null); lay(`${title('Nothing left for today')}<p>Add a task or bring one back in the main app, then return here.</p><a class="go" href="/">Open today</a>`); },
  listening() {
    chit.hidden = true; last = {};
    say(joking() ? { caption: 'Bol beta, aaj kya bahana hai? Main sun rahi hoon.', voice: REVIEW?.fixed?.('bol') } : null);
    lay(`<div class="split"><div>${title(joking() ? 'Kya lafda hai, beta?' : 'What is getting in the way?')}<p class="task">Today: ${esc(task.title)}</p>
      <div class="chips">${['Mood nahi hai', 'I\'ll do it tomorrow', 'I\'m tired', 'It\'s too hard'].map(t => button('quick', esc(t))).join('')}${me.lafde.filter(l => l.kind !== 'avoidance').map(l => button('kind', esc(l.name), '', `data-kind="${l.kind}"`)).join('')}</div></div>
      <form><label for="text">Say it your way</label><textarea id="text" maxlength="300" rows="2" required placeholder="Ghar pe guests aaye hain">${esc(said)}</textarea><button class="go">Tell Aunty</button></form></div>`);
  },
  weighing() {
    const words = told.text || me.lafde.find(l => l.kind === told.category)?.name;
    say(joking() ? { caption: 'Ruk beta, soch rahi hoon…' } : null);
    chit.textContent = words; chit.hidden = false;
    lay(`<p class="wait">${joking() ? 'Aunty is going through her files' : 'One moment'}</p>`);
    if (!still.matches) chit.animate([{ transform: 'translateY(90px) rotate(6deg)', opacity: 0 }, { transform: 'rotate(-2deg)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
  },
  asking() {
    chit.hidden = true; say(joking() ? { caption: last.ask.question } : null);
    lay(`${title('Which is closest?')}<p>She won't joke if it's hurting you.</p><div class="chips all">${last.ask.answers.map(a => button('answer', esc(a.text), '', `data-id="${a.id}"`)).join('')}</div>${button('notNow', 'Back', 'quiet')}`);
  },
  answered() {
    if (!last.showFile) chit.hidden = true;
    say(last.lines[0], { feedback: true });
    if (last.recall) lean();
    lay(`<div class="split decide"><div>${last.showFile ? '' : title('Sun liya, beta?')}<p class="task">${esc(task.title)}</p>${rule()}</div>
      <div class="move">${button('start', "Dekh lena aunty, I'm doing it", 'go')}<div class="second">${sizes()}${button('postpone', 'Kal pakka, aunty', 'plain')}</div></div></div>${QUIET()}
      ${last.ask_to_remember ? `<p id="remember">Should Aunty remember this pattern? She keeps only a label and a count. ${button('remember', 'Yes, remember it', 'quiet')}${button('forget', 'No, forget it', 'quiet')}</p>` : ''}`);
  },
  serious() {
    chit.hidden = true; say(last.lines[0]);
    lay(`${title(last.mode === 'paused' ? 'Aunty is paused' : last.stop ? 'Aunty has stopped joking' : 'Your choice, no jokes')}<p class="task">${esc(task.title)}</p>${rule()}
      <div class="row">${button('start', `Start ${task.minutes} minutes`, last.action ? 'go' : 'plain')}${button('rest', 'I need to rest today', last.action ? 'plain' : 'go')}${button('postpone', 'Move it to tomorrow', 'plain')}</div>${button('notNow', 'Back', 'quiet')}`);
  },
  running() { clock(); }, held() { clock(); },
  completed() {
    if (last.showFile) drawFile();
    lay(`${title(joking() ? 'Aunty is speechless' : 'You finished it')}<p class="task">Finished: ${esc(task.title)}. ${proof()}</p><div class="row">${button('verdict', 'See today\'s verdict', 'go')}</div>`);
  },
  worked() {
    if (last.showFile) drawFile();
    lay(`${title(joking() ? 'She didn\'t expect that' : 'You made a start')}<p class="task">You gave it real time today: ${esc(task.title)}</p><div class="row">${button('start', 'Go again', 'go')}</div>`);
  },
  postponed() {
    if (last.showFile && !file.hidden) drawFile(); // the stamp comes down on the row they just made
    lay(`${title(joking() ? 'Kal, again' : 'Tomorrow, then')}<p class="task">One missed day doesn't undo anything. ${proof()} It can come back smaller.</p>
      <div class="row">${button('tiny', 'Try just 2 minutes today', 'go')}${button('bring', 'Bring it back to today', 'plain')}</div>`);
  },
  rested() { lay(`${title('Rest well')}<p class="task">It will be here tomorrow: ${esc(task.title)}</p><div class="row">${button('bring', 'Bring it back to today', 'plain')}</div>`); },
  verdict() { const c = last.counts; lay(`${title('Aaj ka hisaab')}<p class="score"><b>${c.done}</b> finished <b>${c.postponed}</b> postponed</p><p>This table is where the Verdict scene will open. It is not designed yet.</p>`); },
  care() {
    chit.hidden = true; say(null);
    lay(`${title('I\'m glad you said that')}<p>No jokes now. What you're feeling matters more than any task, and you don't have to carry it alone. Is there someone you trust who you could talk to today?</p>
      <p><a href="tel:14416">Tele-MANAS: 14416</a> Free mental health support in India, day and night.</p><p><a href="tel:112">Emergency: 112</a> If you or someone else is in danger right now.</p>
      <p>What you wrote has not been saved. Kal Kar is not a counselling service. The jokes stay off until you turn them back on.</p>${button('notNow', 'Go back', 'plain')}`);
  },
};
function clock() {
  const held = state === 'held', end = task.challenge_started_at - gap + task.minutes * 60e3;
  lay(`<div class="split decide"><div><p id="time" role="timer"></p><p class="task">${esc(task.title)}</p></div><div class="move">${button('done', 'It\'s done', 'go')}
    <div class="row">${button('hold', held ? 'Carry on' : 'Pause the clock', 'plain')}${button('worked', 'I did some of it', 'plain')}</div>${button('postpone', joking() ? 'Aunty was right, I\'m stopping' : 'Stop for today', 'quiet')}</div></div>`);
  clearInterval(ticker);
  let quarter = Math.floor((1 - (end - Date.now()) / (task.minutes * 60e3)) * 4);
  const tick = () => {
    if (!$('#time')) return clearInterval(ticker);
    const left = Math.max(0, end - (held ? task.challenge_paused_at - gap : Date.now())), s = Math.ceil(left / 1000);
    $('#time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const q = Math.floor((1 - left / (task.minutes * 60e3)) * 4);
    if (!held && q > quarter && left) { quarter = q; if (tempts[q - 1]) say(tempts[q - 1]); }
    if (held || !left) clearInterval(ticker);
  };
  ticker = setInterval(tick, 250); tick();
}

// --- actions ------------------------------------------------------------------------------
async function tell(what) {
  told = what; said = what.text || '';
  await go('EXCUSE_SUBMITTED');
  const asked = Date.now();
  try { last = await api('POST', `/api/tasks/${task.id}/lafda`, what); await reload(); } catch (e) { chit.hidden = true; await go('FAILED'); throw e; }
  last.showFile = last.mode === 'aunty' && !!theCase() && me.memory_on && last.times > 0;
  await beat(Math.max(0, 900 - (Date.now() - asked))); // long enough to read your own words on the slip
  if (last.mode === 'care') return go('CARE_SHOWN');
  said = '';
  if (last.ask) return go('QUESTION_ASKED');
  if (last.mode !== 'aunty') return go('JOKES_DROPPED');
  if (last.recall && last.showFile) await go('CASE_RECALLED');
  await go('AUNTY_RESPONSE_READY');
}
async function finish(outcome, event) {
  const keep = last;
  const r = await api('POST', `/api/tasks/${task.id}/finish`, { outcome });
  await reload();
  if (r.mode === 'care') { last = r; return go('CARE_SHOWN'); }
  last = { ...keep, ...r, approach: undefined, showFile: keep.showFile && !!me.cases.find(c => c.category === keep.category) };
  await go(event);
  say(r.lines[0], { feedback: outcome !== 'rested' && r.mode === 'aunty' });
}
async function start() {
  const r = await api('POST', `/api/tasks/${task.id}/challenge`, {});
  if (r.mode === 'care') { await api('POST', `/api/tasks/${task.id}/finish`, { outcome: 'rested' }); await reload(); return go('CARE_SHOWN'); }
  task = r.task; gap = r.now - Date.now(); tempts = r.lines;
  await go('CHALLENGE_STARTED');
  say(r.mode === 'aunty' ? { caption: 'Oho! Sach mein? Kursi khiskaati hoon, yeh toh dekhna padega.' } : r.lines[0]);
}
const back = async () => {
  const waiting = me.tomorrow.find(t => t.title === task.title);
  if (waiting) { await api('PATCH', `/api/tasks/${waiting.id}`, { today: true }); task = waiting; }
  await reload();
};
const ACTIONS = {
  quick: el => tell({ text: el.textContent }), kind: el => tell({ category: el.dataset.kind }),
  answer: el => tell({ category: last.ask.category, text: told.text, answer: el.dataset.id }),
  start, done: () => finish('done', 'TASK_COMPLETED'), worked: () => finish('started', 'TASK_WORKED'), postpone: () => finish('postponed', 'TASK_POSTPONED'), rest: () => finish('rested', 'TASK_RESTED'),
  async minutes(el) { await api('PATCH', `/api/tasks/${task.id}`, { minutes: +el.dataset.to }); await reload(); for (const b of el.parentElement.children) b.setAttribute('aria-pressed', b === el); },
  async hold() {
    const r = await api('POST', `/api/tasks/${task.id}/pause`, { paused: !task.challenge_paused_at });
    task = r.task; gap = r.now - Date.now();
    if (task.challenge_paused_at) { await go('CHALLENGE_PAUSED'); if (joking()) say({ caption: 'Break? Theek hai. Meri chai aadhi hui hai, tab tak aa jaana.' }); }
    else { await go('CHALLENGE_RESUMED'); cue('resume'); say(null); }
  },
  async tiny() { await back(); await api('PATCH', `/api/tasks/${task.id}`, { minutes: 2 }); await start(); },
  async bring() { await back(); await go('TASK_RETURNED'); },
  notNow: () => go('LEFT'),
  async straight() { await api('PATCH', '/api/me', { jokes_off: true }); await reload(); await tell(told); },
  async verdict() { last = await api('GET', '/api/verdict'); await go('VERDICT_READY'); say(last.lines[0]); },
  async laughed(el) { await api('POST', '/api/feedback', { type: 'laughed', line_id: last.lines[0].id }); el.nextElementSibling?.remove(); el.outerHTML = '<span>Noted. She will be unbearable now.</span>'; },
  async outdated(el) { await api('POST', '/api/feedback', { type: 'outdated', line_id: last.lines[0].id }); el.previousElementSibling?.remove(); el.outerHTML = '<span>She won\'t use that one on you again.</span>'; },
  async remember() { await api('POST', '/api/cases', last.ask_to_remember); $('#remember').textContent = 'Remembered. You can see or delete it in Case Files.'; },
  forget() { $('#remember').textContent = 'Forgotten.'; },
};
let busy = false;
async function run(fn) {
  if (busy) return;
  busy = true; wake(); document.body.classList.add('busy');
  try { await fn(); } catch (e) { console.error(e); const p = $('#problem'); if (p) p.textContent = e.message; } finally {
    busy = false; document.body.classList.remove('busy');
    if (!cloth.contains(document.activeElement)) (document.querySelector('#file:not([hidden]) h1') || cloth.querySelector('h1'))?.focus({ preventScroll: true });
  }
}
$('main').addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) run(() => ACTIONS[b.dataset.do](b)); });
$('main').addEventListener('submit', e => { e.preventDefault(); const t = $('#text').value.trim(); if (t) run(() => tell({ text: t })); });
addEventListener('pointerdown', wake, { once: true }); addEventListener('keydown', wake, { once: true });

function showHeader() {
  const s = settings();
  for (const [id, on, word] of [['voice', s.voice, 'Voice'], ['effects', s.effects, 'Effects']]) { const b = $(`#${id}`); b.setAttribute('aria-pressed', on); b.textContent = `${word} ${on ? 'on' : 'off'}`; }
  $('#pause').setAttribute('aria-pressed', !!me?.paused); $('#pause').innerHTML = me?.paused || me?.jokes_off ? 'Bring <i>Aunty </i>back' : 'Pause Aunty';
}
for (const id of ['voice', 'effects']) $(`#${id}`).onclick = () => { wake(); toggle(id); if (id === 'voice') { const h = $('#hear'); if (h) h.hidden = !settings().voice; resetHear(); } showHeader(); };
$('#pause').onclick = () => run(async () => {
  await api('PATCH', '/api/me', joking() ? { paused: true } : { paused: false, jokes_off: false }); await reload();
  hush(); if (!joking()) say(null);
  const p = perform(state, { approach: last.approach, joking: joking(), hasFile: last.showFile }); setFace(p.face, p.gaze); document.body.dataset.cloth = p.cloth; aim(p.shot);
  if (state === 'listening') VIEWS.listening();
});

// The camera frames what the table, her words and, on a phone, the file leave free.
function free() {
  const edge = (file.hidden || wide() ? cloth : file).offsetTop, talk = line.textContent ? line.offsetHeight + extras.offsetHeight + 24 : 0;
  return { h: wide() ? $('main').clientHeight : edge + 26, top: wide() ? 10 : 46, bottom: Math.max(edge - talk, 180) };
}
function reframe() {
  const top = file.hidden || wide() ? cloth.offsetTop : file.offsetTop;
  document.body.style.setProperty('--edge', `${$('main').clientHeight - top}px`);
}
setFree(free);
new ResizeObserver(() => { reframe(); aim(undefined, 350); }).observe(cloth);
new ResizeObserver(() => aim(undefined, 350)).observe($('#words'));

async function open() {
  await reload();
  const planned = me.tasks.filter(t => t.status === 'planned');
  task = planned.find(t => t.challenge_started_at) || planned[0];
  aim('room', 0);
  if (!task) return go('NOTHING_PLANNED');
  await go(task.challenge_paused_at ? 'CHALLENGE_PAUSED' : task.challenge_started_at ? 'CHALLENGE_STARTED' : 'SCENE_OPENED');
  document.body.classList.add('ready');
  setTimeout(() => preload(['eyebrow', 'scolding', 'sarcastic', 'disappointed', 'proud', 'laughing']), 400);
}
open().catch(e => { cloth.innerHTML = `<div class="in"><h1>Aunty isn't answering</h1><p>${esc(e.message)}</p></div>`; });
if (REVIEW) REVIEW.ready?.({ run, tell, ACTIONS, state: () => state, reopen: open, reset() { hush(); state = 'loading'; last = {}; said = ''; task = null; hideFile(); return open(); } });
