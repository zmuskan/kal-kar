const $ = s => document.querySelector(s);
const panel = $('#panel'), photo = $('#photo'), caption = $('#caption');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const FAST = new URLSearchParams(location.search).has('fast'); // a 40-second timer, for filming a demo
const lengthOf = t => FAST ? 40_000 : (t?.minutes || 10) * 60_000;
const still = matchMedia('(prefers-reduced-motion: reduce)');

let me, clockGap = 0, view, task, last = {}, tempts = [], ticker, heard = '';

// --- server -----------------------------------------------------------------
const PROBLEMS = {
  daily_limit: 'Aunty has talked enough for today. Her voice is back tomorrow; your tasks still work.',
  visitor_limit: 'You have used today\'s share of Aunty\'s voice. Your tasks still work.',
  task_closed: 'That task is already closed.', too_many_dreams: 'Twelve dreams is the most for now. Remove one first.', too_many_tasks: 'That is enough for one day. Finish or remove something first.',
  level3_off: 'Besharam Aunty isn\'t open yet.', adults_only: 'Besharam Aunty is only for people who are 18 or older.',
  no_audio: 'I couldn\'t hear anything. Try again, a little closer to the phone.',
};
async function api(method, url, body) {
  let r;
  try {
    r = await fetch(url, { method, body: body === undefined ? undefined : body instanceof Blob ? body : JSON.stringify(body) });
  } catch { throw new Error('No connection. Check your internet and try again.'); }
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(PROBLEMS[out.error] || 'That didn\'t work. Please try again.');
  return out;
}
const reload = async () => { me = await api('GET', '/api/me'); clockGap = me.now - Date.now(); $('#tone').textContent = me.paused ? 'Aunty is paused' : me.jokes_off ? 'Serious mode' : LEVELS[me.level][0]; };
const LEVELS = { 1: ['Sanskaari Aunty', 'Mild taunts, light sarcasm and a kind word now and then.'], 2: ['Taana Specialist', 'Direct scolding and savage, clever sarcasm.'], 3: ['Besharam Aunty', 'Her boldest and most dramatic. No vulgar language. 18 and over.'] };
const joking = () => !me.jokes_off && !me.paused;

// --- Aunty ------------------------------------------------------------------
// Seven expressions. Each one is set by something that really
// happened: see docs/FRONTEND_EXPERIENCE.md for the full table.
const APPROACH_MOOD = { tease: 'sarcastic', scold: 'angry', savage: 'laughing', reverse: 'sarcastic', encourage: 'proud' };
// Aunty is one still photo with her face laid over it, so the room never moves when her
// expression does. faces.json says where each piece goes: see docs/DESIGN_SYSTEM.md.
const FACES = await fetch('/aunty/faces.json').then(r => r.json()).catch(() => ({}));
const FACE_OF = { suspicious: 'eyebrow', angry: 'scolding', idle: 'neutral', calm: 'neutral' };
const faceOf = m => FACE_OF[m] || m;
const layers = {};
function layer(name) {
  if (layers[name]) return layers[name];
  const [x, y, width, height] = FACES[name] || [0, 0, 1672, 941]; // the entrance is a whole picture
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'image');
  for (const [k, v] of Object.entries({ href: `/aunty/${name}.webp`, x, y, width, height, class: name.includes('-') ? 'mouth' : name === 'entrance' ? 'whole' : 'face' })) el.setAttribute(k, v);
  $('#her').append(el);
  return layers[name] = el;
}
let feeling = 'idle', later;
function mood(m, then, wait = 1100) {
  clearTimeout(later);
  feeling = m; photo.dataset.mood = m;
  const name = faceOf(m);
  if (FACES[name]) layer(name);
  for (const [n, el] of Object.entries(layers)) if (n !== 'entrance') el.classList.toggle('on', n === name);
  if (then) later = setTimeout(() => mood(then), wait);
}
// She talks by swapping her mouth between shut, half open and open. A laugh is already open.
let mouthing, mouthEnd;
function talk(on, forMs) {
  clearInterval(mouthing); clearTimeout(mouthEnd);
  for (const [n, el] of Object.entries(layers)) if (n.includes('-')) el.classList.remove('on');
  photo.classList.toggle('talk', on);
  if (!on || still.matches) return;
  let last = '';
  mouthing = setInterval(() => {
    const face = faceOf(feeling), next = ['', 'half', 'open', 'half'].filter(x => x !== last)[Math.floor(Math.random() * 3)];
    for (const [n, el] of Object.entries(layers)) if (n.includes('-')) el.classList.toggle('on', n === `${face}-${next}`);
    if (next && FACES[`${face}-${next}`]) layer(`${face}-${next}`).classList.add('on');
    last = next;
  }, 125);
  if (forMs) mouthEnd = setTimeout(() => talk(false), forMs);
}
// The camera: what it must keep in view, as centre x, centre y, width, height.
const SHOTS = { room: [870, 470, 1040, 900], talk: [880, 400, 800, 740], close: [880, 330, 620, 560], short: [880, 455, 900, 640], away: [240, 250, 460, 440] };
let shot = 'room', frame;
function aim(name = shot, cut) {
  shot = name;
  const box = $('#scene').getBoundingClientRect();
  if (!box.width) return;
  const [x, y, w, h] = SHOTS[name], ratio = box.height / box.width, W = Math.min(Math.max(w, h / ratio), 1671, 941 / ratio), H = W * ratio;
  const fit = (v, size, max) => Math.min(Math.max(v, 0), max - size);
  const to = [fit(x - W / 2, W, 1671), fit(y - H / 2, H, 941), W, H], from = photo.getAttribute('viewBox').split(' ').map(Number);
  cancelAnimationFrame(frame);
  if (cut || still.matches) return photo.setAttribute('viewBox', to.join(' '));
  const start = performance.now();
  const step = now => {
    const p = Math.min((now - start) / 750, 1), e = 1 - (1 - p) ** 3;
    photo.setAttribute('viewBox', to.map((v, i) => from[i] + (v - from[i]) * e).join(' '));
    if (p < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}
new ResizeObserver(() => aim(shot, true)).observe($('#scene'));
// Her answer: a raised eyebrow first if she has heard this one before.
const answer = r => r.mode !== 'aunty' ? mood('calm') : r.recall ? mood('suspicious', APPROACH_MOOD[r.approach] || 'sarcastic') : mood(APPROACH_MOOD[r.approach] || 'sarcastic');
const player = new Audio();
let muted = false, turn = 0;
try { muted = localStorage.kkMuted === '1'; } catch {}
// Phones only allow sound that began with a touch, so wake the player on the first one.
addEventListener('pointerdown', () => { player.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; player.play().catch(() => {}); }, { once: true });
const hush = () => { turn++; player.pause(); globalThis.speechSynthesis?.cancel(); talk(false); caption.classList.remove('wait'); };

// She never speaks out loud by herself: every line is a subtitle, and her voice waits for
// a tap on "Hear Aunty". That tap is also the only thing that spends Sarvam credits on voice.
let line = null;
const phoneVoice = () => globalThis.speechSynthesis?.getVoices().find(v => v.lang.replace('_', '-') === 'hi-IN');
function showHear(state) {
  const b = $('#hear'), can = line && !muted && (line.voice || (!me?.voice && phoneVoice()));
  b.hidden = !can;
  b.disabled = state === 'loading';
  b.dataset.state = state || '';
  b.textContent = state === 'loading' ? 'Aunty is coming…' : state === 'playing' ? 'Stop' : state || `Hear Aunty (${line?.voice ? 'AI' : 'phone'} voice)`;
}
function say(next, m) {
  hush();
  if (m) mood(m);
  line = next || null;
  caption.textContent = line?.caption || '';
  caption.classList.toggle('long', caption.textContent.length > 110);
  showHear();
  if (line) talk(true, Math.min(900 + caption.textContent.length * 55, 9000)); // she mouths the subtitle
}
async function hear() {
  if ($('#hear').dataset.state === 'playing') { hush(); return showHear(); }
  hush();
  const mine = turn, now = line, live = () => mine === turn;
  const stop = () => { if (live()) { talk(false); showHear(); } }, start = () => { if (live()) { talk(true); showHear('playing'); } };
  showHear('loading');
  if (!now.voice) {
    const u = new SpeechSynthesisUtterance(now.say || now.caption);
    Object.assign(u, { voice: phoneVoice(), lang: 'hi-IN', pitch: 0.9, onstart: start, onend: stop, onerror: stop });
    return speechSynthesis.speak(u);
  }
  try {
    if (!now.sound) {
      const res = await fetch(now.voice);
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error);
      now.sound = URL.createObjectURL(await res.blob());
    }
    if (!live()) return;
    Object.assign(player, { src: now.sound, onplaying: start, onended: stop, onerror: stop });
    await player.play();
  } catch (e) {
    if (live()) showHear(/_limit$/.test(e.message) ? 'Voice is resting today' : 'No voice just now. Try again');
  }
}
$('#hear').onclick = hear;
const WAITING = ['Ruk beta, soch rahi hoon…', 'One moment…'];
const think = () => { hush(); line = null; showHear(); caption.textContent = me?.paused ? '' : WAITING[joking() ? 0 : 1]; if (me?.paused) return; caption.classList.add('wait'); if (joking()) mood('suspicious'); };
$('#mute').onclick = () => { muted = !muted; try { localStorage.kkMuted = muted ? '1' : ''; } catch {} hush(); showMute(); showHear(); };
const showMute = () => { $('#mute').textContent = muted ? 'Voice off' : 'Voice on'; $('#mute').setAttribute('aria-pressed', !muted); };

// --- the clock ------------------------------------------------------------------
const TICKS = [...Array(12)].map((_, i) => `<path d="M0-64V-${i % 3 ? 59 : 53}" stroke-width="${i % 3 ? 3 : 6}" transform="rotate(${i * 30})"/>`).join('');
const wedge = f => { const a = Math.min(f, .9999) * 2 * Math.PI; return f > 0 ? `M0 0V-72A72 72 0 ${a > Math.PI ? 1 : 0} 1 ${72 * Math.sin(a)} ${-72 * Math.cos(a)}Z` : ''; };
function drawClock(left, length) {
  const turnBy = (id, deg) => $(id)?.setAttribute('transform', `rotate(${deg})`);
  $('#bigArc')?.setAttribute('d', wedge(left / length)); turnBy('#bigMinute', left / length * 360); turnBy('#bigSecond', -Math.ceil(left / 1000) * 6);
}

// --- views --------------------------------------------------------------------
const micButton = '<button type="button" class="mic" data-do="mic">Speak it</button>';
const dreamOf = t => me.dreams.find(d => d.id === t.dream_id);
const nav = on => me.dreams.length || me.tasks.length ? `<nav aria-label="Main">${[['today', 'Today'], ['dreams', 'Dreams'], ['cases', 'Case Files'], ['verdict', 'Verdict']]
  .map(([v, n]) => `<button type="button" data-do="nav" data-to="${v}" ${v === on ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</nav>` : '';
const noVoice = () => me.live ? '' : '<p class="note">Aunty is using her saved lines. Her own words start once a Sarvam key is added.</p>';
const backupNote = r => r?.backup && me.live ? `<p class="note">${esc(PROBLEMS[r.reason] || 'Aunty\'s line to Sarvam dropped, so this is one of her saved lines.')}</p>` : '';
const jokes = r => r?.mode === 'aunty' && r.lines[0] ? `<div class="row"><button type="button" class="text" data-do="laughed">That made me laugh</button><button type="button" class="text" data-do="outdated">Aunty, that joke is outdated</button></div>` : '';

const remember = () => last.ask_to_remember ? `<div class="note" id="remember"><p>Should Aunty remember this pattern? She keeps only a short label and a count, never what you wrote.</p>
  <div class="row"><button type="button" data-do="remember">Yes, remember it</button><button type="button" class="text" data-do="forget">No, forget it</button></div></div>` : '';

// What she remembers about this excuse, and how that changed her answer.
const HOW = { tease: 'teasing you', scold: 'scolding you', savage: 'being savage', reverse: 'using reverse psychology', encourage: 'reminding you that you can' };
const ENDED = { done: 'finished the task anyway', started: 'worked on it', postponed: 'postponed the task', tried: 'started, then stopped and postponed it', rested: 'took the day to rest' };
const nice = day => new Date(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const dayName = day => day === me.day ? 'earlier today' : `on ${nice(day)}`;
const recall = r => r ? `<div class="file" id="recall"><p>Last time, ${dayName(r.day)}, ${r.said ? `you said “${esc(r.said)}” and` : 'you had this same excuse and you'} ${ENDED[r.ended]}.</p>${last.count > 1 ? `<p>${last.count} times in the last week.</p>` : ''}${r.approach ? `<p><b>So this time Aunty is ${HOW[r.approach]}.</b></p>` : ''}</div>`
  : last.count > 1 ? `<div class="file"><p>You have given her this kind of excuse ${last.count} times in the last week.</p></div>` : '';
const lafdaName = kind => me.lafde.find(l => l.kind === kind);
const ruleOf = kind => me.plans.find(p => p.category === kind);
const rule = (kind, then) => `<p class="rule">When <b>${esc(lafdaName(kind).when)}</b>, I will <b>${esc(then)}</b>.</p>`;
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
// Proof, not praise: only what the database says really happened.
const proof = () => me.proof.done ? `You have finished ${plural(me.proof.done, 'task')} here so far.` : me.proof.tried ? `You have started ${plural(me.proof.tried, 'challenge')} here so far. Starting counts.` : '';
const week = () => me.week.some(d => d.done || d.tried) ? `<div class="stack"><h3>Your last 7 days</h3><ol class="week">${me.week.map(d => `<li class="${d.done ? 'done' : d.tried ? 'tried' : ''}"><i aria-hidden="true">${d.done || ''}</i><small>${new Date(d.day).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' })}</small><span class="sr">${d.done ? `${d.done} finished` : d.tried ? 'tried' : 'nothing yet'}</span></li>`).join('')}</ol><p class="small">Filled: finished something. Half: gave it a try. An empty day is only an empty day.</p></div>` : '';
const size = t => `<div class="seg" role="group" aria-label="Length of the challenge"><span>Make it smaller:</span>${[10, 5, 2].map(n => `<button type="button" data-do="minutes" data-id="${t.id}" data-to="${n}" aria-pressed="${t.minutes === n}">${n} min</button>`).join('')}</div>`;

// Which thing in the house each screen is. The CSS changes the material; the camera follows.
const SETS = { today: 'today', welcome: 'title', lafda: 'talk', ask: 'talk', beg: 'talk', challenge: 'clock', dreams: 'diary', woop: 'diary', cases: 'board', verdict: 'ledger', edit: 'calm', tone: 'calm', adult: 'calm', care: 'calm' };
const CAMERA = { talk: 'talk', clock: 'close', win: 'talk', restart: 'talk', diary: 'short', board: 'short', ledger: 'short' };

const views = {
  welcome: () => `
    <h1 tabindex="-1">What do you want from your life?</h1>
    <p class="lead">Tell Aunty one dream. She says she is 45. She has heard fifty years of excuses, and yours have met their match.</p>
    <form data-do="dream"><div><label for="text">Your dream</label>
      <textarea id="text" maxlength="300" required placeholder="I want to become an AI engineer in six months"></textarea></div>
      <div class="row"><button class="go">Tell Aunty</button>${micButton}</div><p class="note" id="problem"></p></form>
    ${noVoice()}<p class="small">Aunty is an AI character. What you type or say is processed by Sarvam AI. She is not a counselling service.</p>${nav()}`,

  today() {
    const open = me.tasks.filter(t => t.status === 'planned'), closed = me.tasks.filter(t => t.status !== 'planned');
    const one = open.find(t => t.id === chosen) || open[0], active = me.dreams.filter(d => d.status === 'active');
    const label = { done: 'Finished', postponed: 'Moved to tomorrow', rested: 'You rested. That counts as looking after yourself.' };
    const slipped = one?.times_moved && !closed.some(t => t.status === 'done');
    return `${one ? `<section class="one"><p class="small">${esc([dreamOf(one)?.short && `For: ${dreamOf(one).short}`, 'Just this, today'].filter(Boolean).join('. '))}</p><h1 tabindex="-1" class="task">${esc(one.title)}</h1>
      ${slipped ? `<p class="note" id="restart">It slipped once before. That is one day, not who you are. ${proof()} ${one.minutes > 2 ? 'Start again with just 2 minutes if that is easier.' : ''}</p>` : ''}
      <button type="button" class="go" data-do="start" data-id="${one.id}">Start ${one.minutes} minutes</button>
      <button type="button" data-do="lafda" data-id="${one.id}">Something's in the way</button>${size(one)}
      <div class="row"><button type="button" class="text" data-do="done" data-id="${one.id}">Already done</button><button type="button" class="text" data-do="edit" data-id="${one.id}">Change it</button><button type="button" class="text" data-do="drop" data-id="${one.id}">Remove</button></div></section>`
      : `<h1 tabindex="-1">${closed.length ? 'Nothing left for today' : 'Pick something small'}</h1>`}
    ${backupNote(last)}${week()}
    ${open.length > 1 || closed.length ? `<ul class="tasks">${open.filter(t => t !== one).map(t => `<li><b>${esc(t.title)}</b><div><button type="button" class="text" data-do="choose" data-id="${t.id}">Do this one instead</button></div></li>`).join('')}
      ${closed.map(t => `<li class="closed"><b>${esc(t.title)}</b><small>${label[t.status]}</small></li>`).join('')}</ul>` : ''}
    ${me.tomorrow.length ? `<div class="stack"><h2>Waiting for kal</h2><ul class="tasks">${me.tomorrow.map(t => `<li class="closed"><b>${esc(t.title)}</b><button type="button" data-do="pull" data-id="${t.id}">Do it today instead</button></li>`).join('')}</ul></div>` : ''}
    ${active.length ? `<div class="row">${active.map(d => `<button type="button" data-do="next" data-id="${d.id}">Next small task for ${esc(d.short)}</button>`).join('')}</div>` : ''}
    <form data-do="add"><div><label for="text">Add your own task</label><input id="text" maxlength="140" required placeholder="Apply to one internship" autocomplete="off"></div>
      <div class="row"><button>Add task</button></div><p class="note" id="problem"></p></form>
    ${nav('today')}`;
  },

  edit: () => `<h1 tabindex="-1">Change this task</h1><form data-do="rename"><div><label for="text">Task</label><input id="text" maxlength="140" required value="${esc(task.title)}" autocomplete="off"></div>
    <div class="row"><button class="go">Save</button><button type="button" data-do="nav" data-to="today">Cancel</button></div><p class="note" id="problem"></p></form>`,

  lafda: () => `
    <h1 tabindex="-1">${joking() ? 'Kya lafda hai, beta?' : 'What is getting in the way?'}</h1><p class="lead">${esc(task.title)}</p>
    <form data-do="tell"><div class="quick">${['I\'m tired', 'I\'ll do it tomorrow', 'Mood nahi hai', 'It\'s too hard'].map(x => `<button type="button" data-do="quick">${esc(x)}</button>`).join('')}
      ${me.lafde.filter(l => l.kind !== 'avoidance').map(l => `<button type="button" data-do="category" data-kind="${l.kind}">${esc(l.name)}</button>`).join('')}</div>
      <div><label for="text">Or say it your way</label><textarea id="text" maxlength="300" required placeholder="Ghar pe guests aaye hain"></textarea></div>
      <div class="row"><button class="go">Tell Aunty</button>${micButton}</div><p class="note" id="problem"></p></form>
    <button type="button" class="text" data-do="nav" data-to="today">Back</button>`,

  ask: () => `
    <h1 tabindex="-1">${joking() ? esc(last.ask.question) : 'Which is closest?'}</h1><p class="lead">Tap the closest one. She won't joke if it's hurting you.</p>
    <div class="stack">${last.ask.answers.map(a => `<button type="button" data-do="answer" data-id="${a.id}">${esc(a.text)}</button>`).join('')}</div>
    <button type="button" class="text" data-do="nav" data-to="today">Back</button>`,

  beg() {
    const mine = last.plan ? `<div><p class="small">You made this rule for exactly this moment:</p>${rule(last.category, last.plan)}</div>` : last.action ? `<p class="rule"><b>One small thing:</b> ${esc(last.action)}</p>` : '';
    const bubble = told?.text || lafdaName(told?.category)?.name;
    const start = text => `<button type="button" class="go" data-do="start" data-id="${task.id}">${text}</button>`;
    if (last.mode !== 'aunty') return `
    <h1 tabindex="-1">${last.mode === 'paused' ? 'Aunty is paused' : last.stop || !me.jokes_off ? 'Aunty has stopped joking' : 'Your choice, no jokes'}</h1><p class="lead">${esc(task.title)}</p>${mine}
    <div class="stack">${last.action ? start(`Start ${task.minutes} minutes`) : ''}<button type="button" class="${last.action ? '' : 'go'}" data-do="rest" data-id="${task.id}">I need to rest today</button>
    ${last.action ? `<button type="button" data-do="giveup" data-id="${task.id}">Move it to tomorrow</button>` : `<button type="button" data-do="start" data-id="${task.id}">I'm okay to do it now</button>`}</div>${remember()}`;
    return `${bubble ? `<p class="said">${esc(bubble)}</p>` : ''}
    <h1 tabindex="-1">Sun liya, beta?</h1>${recall(last.recall)}${backupNote(last)}${mine}<p class="lead">${esc(task.title)}</p>
    <div class="stack">${start("Dekh lena aunty, I'm doing it")}
    <button type="button" data-do="giveup" data-id="${task.id}">Kal pakka, aunty</button>${size(task)}</div>
    <div class="row"><button type="button" class="text" data-do="notNow">Not right now</button><button type="button" class="text" data-do="straight">Be serious with me</button><button type="button" class="text" data-do="rest" data-id="${task.id}">I really do need rest today</button></div>
    ${remember()}${jokes(last)}`;
  },

  challenge: () => `
    <h1 tabindex="-1">${esc(task.title)}</h1>
    <svg id="big" viewBox="-92 -92 184 184" aria-hidden="true"><circle r="90" fill="#6d0d35"/><circle r="82" fill="#ffc53d"/><circle r="74" fill="#fffaf0"/><path id="bigArc" fill="#e2487f"/><g stroke="#33111f" stroke-linecap="round">${TICKS}</g><path id="bigMinute" d="M0 12V-56" stroke="#33111f" stroke-width="6" stroke-linecap="round"/><path id="bigSecond" d="M0 16V-64" stroke="#d3203f" stroke-width="2.500" stroke-linecap="round"/><circle r="7" fill="#d3203f"/></svg>
    <p class="time" id="time" role="timer"></p>
    <p class="lead" id="cheer">${FAST ? `Demo speed: 40 seconds in place of ${task.minutes} minutes.` : joking() && !tempts.calm ? 'Aunty doesn\'t think you\'ll last.' : 'Only until the clock runs out. Stop whenever you need to.'}</p>
    <div class="stack"><button type="button" class="go" data-do="done" data-id="${task.id}">It's done</button>
    <div class="row"><button type="button" data-do="hold" id="hold">Pause the clock</button><button type="button" data-do="worked" data-id="${task.id}">I did some of it</button></div>
    <button type="button" class="text" data-do="giveup" data-id="${task.id}">${joking() ? 'Aunty was right, I\'m stopping' : 'Stop for today'}</button></div>`,

  result() {
    const o = last.outcome, fun = last.mode === 'aunty', kind = told && lafdaName(told.kind);
    const title = (fun ? { done: 'Aunty is speechless', started: 'She didn\'t expect that', postponed: 'Kal, again', rested: 'Rest well' } : { done: 'You finished it', started: 'You made a start', postponed: 'Tomorrow, then', rested: 'Rest well' })[o];
    const what = { done: 'Finished:', started: 'You gave it real time today:', postponed: 'Moved to tomorrow:', rested: 'It will be here tomorrow:' }[o];
    const again = o === 'postponed' && me.tomorrow.find(t => t.title === task.title);
    return `${o === 'done' ? `<p class="petals" aria-hidden="true">${[...Array(18)].map((_, i) => `<i style="left:${(i * 37) % 100}%;--x:${(i * 53) % 120 - 60}px;animation-delay:${(i % 7) * .22}s"></i>`).join('')}</p>` : ''}
    <h1 tabindex="-1">${title}</h1><p class="lead">${what} ${esc(task.title)}</p>
    ${last.beaten ? `<div class="file" id="beaten"><p>${last.beaten.said ? `You said “${esc(last.beaten.said)}” and did it anyway.` : 'You had an excuse, and did it anyway.'} <b>That is evidence now.</b></p></div>` : ''}
    ${['done', 'started'].includes(o) && proof() ? `<p class="note">${proof()}</p>` : ''}${o === 'postponed' ? `<p class="note">One missed day doesn't undo anything. ${proof()} It can come back smaller.</p>` : ''}${backupNote(last)}
    <div class="stack">${o === 'started' ? `<button type="button" class="go" data-do="start" data-id="${task.id}">Go again</button>` : o === 'done' ? '<button type="button" class="go" data-do="nav" data-to="verdict">See today\'s verdict</button>' : again ? `<button type="button" class="go" data-do="tiny" data-id="${again.id}">Try just 2 minutes today</button>` : ''}
    ${o !== 'rested' && kind && !ruleOf(kind.kind) ? '<button type="button" data-do="planFor">Make a plan for next time</button>' : ''}
    <button type="button" data-do="nav" data-to="today">Back to today</button></div>${jokes(last)}`;
  },

  verdict() {
    const c = last.counts, fun = last.mode === 'aunty';
    if (!c?.planned) return `<h1 tabindex="-1">Aaj ka hisaab</h1><p class="lead">No tasks today yet, so there is nothing to add up.</p>${week()}${nav('verdict')}`;
    const mark = { done: 'Finished', postponed: 'Kal', rested: 'Rested', planned: 'Still open' };
    return `<h1 tabindex="-1">Aaj ka hisaab</h1>
    ${fun ? `<p class="stamp ${c.done ? 'good' : ''}">${c.done > c.postponed ? 'Shabaash' : c.done ? 'Chalega' : c.postponed ? 'Kal phir' : 'Dekhte hain'}</p>` : ''}
    <div class="score"><div><strong>${c.done}</strong>finished</div><div><strong>${c.postponed}</strong>postponed</div></div>
    <ul class="accounts">${me.tasks.map(t => `<li><span>${esc(t.title)}</span><b>${mark[t.status]}</b></li>`).join('')}</ul>
    ${c.begged ? `<p>You gave her excuses for <b>${plural(c.begged, 'task')}</b> so far, and started <b>${c.defied}</b> of them anyway.</p>` : ''}
    ${week()}${backupNote(last)}${fun ? '<div class="row"><button type="button" class="go" data-do="share">Share her verdict</button></div>' : ''}<p class="note" id="problem"></p>${jokes(last)}${nav('verdict')}`;
  },

  // Wish, outcome, obstacle, plan. The wish is the dream they just gave.
  woop() {
    const d = me.dreams.find(x => x.id === view.dream), picked = view.kind || 'phone';
    return `<h1 tabindex="-1">${d ? 'Now be honest, beta' : 'A plan for next time'}</h1><p class="lead">${d ? `You want <b>${esc(d.short)}</b>. A dream gets further when you know what will get in its way.` : 'Decide now, so you don\'t have to decide in the moment.'}</p>
    <form data-do="woop" class="woop">${d ? `<div><label for="outcome">What would be the best thing about getting there?</label><input id="outcome" maxlength="120" placeholder="My own salary, my own rules" autocomplete="off"></div>` : ''}
      <fieldset><legend>What usually gets in the way?</legend><div class="pick">${me.lafde.map(l => `<label><input type="radio" name="kind" value="${l.kind}" ${l.kind === picked ? 'checked' : ''}><span>${esc(l.name)}</span></label>`).join('')}</div></fieldset>
      <div><label for="then" id="when">When ${esc(lafdaName(picked).when)}, I will</label><textarea id="then" maxlength="140" required>${esc(ruleOf(picked)?.then_do || lafdaName(picked).then)}</textarea></div>
      <button class="go">Write it in the diary</button><p class="note" id="problem"></p></form>
    <button type="button" class="text" data-do="nav" data-to="${d ? 'dreams' : 'today'}">Skip this</button>`;
  },

  dreams: () => `
    <h1 tabindex="-1">Dream diary</h1>${last.fresh && last.backup ? '<p class="note">This is a simple starter roadmap, because Sarvam wasn\'t available to write yours. Change any step below.</p>' : ''}
    ${me.dreams.map(d => `<section class="dream"><h2>${esc(d.short)}</h2><dl class="wish"><dt>Wish</dt><dd>${esc(d.text)}${d.status !== 'active' ? ` (${d.status})` : ''}</dd>${d.outcome ? `<dt>Because</dt><dd>${esc(d.outcome)}</dd>` : ''}</dl>
      ${view.editing === d.id ? `<form data-do="saveDream" data-id="${d.id}"><div><label for="short">Short name</label><input id="short" maxlength="60" required value="${esc(d.short)}"></div>
        ${d.milestones.map((m, i) => `<div><label for="m${i}">Step ${i + 1}: ${esc(m.when)}</label><input id="m${i}" data-m-id="${m.id}" maxlength="100" required value="${esc(m.title)}"></div>`).join('')}
        <div class="row"><button class="go">Save</button><button type="button" data-do="editDream" data-id="">Cancel</button></div><p class="note" id="problem"></p></form>` : `
      <div class="path">${d.milestones.map(m => `<label><input type="checkbox" data-do="tick" data-id="${m.id}" ${m.done ? 'checked' : ''}><span>${esc(m.title)}<small>${esc(m.when)}</small></span></label>`).join('')}</div>
      <div class="row"><button type="button" class="text" data-do="editDream" data-id="${d.id}">Edit</button>
        <button type="button" class="text" data-do="status" data-id="${d.id}" data-to="${d.status === 'active' ? 'paused' : 'active'}">${d.status === 'active' ? 'Pause' : 'Make active'}</button>
        ${d.status !== 'achieved' ? `<button type="button" class="text" data-do="status" data-id="${d.id}" data-to="achieved">I achieved it</button>` : ''}
        <button type="button" class="text" data-do="sure" data-what="dropDream" data-id="${d.id}">Remove</button></div>`}</section>`).join('')}
    ${me.plans.length || me.dreams.length ? `<section class="stack"><h2>When life gets in the way</h2>${me.plans.map(p => `<div>${rule(p.category, p.then_do)}<div class="row"><button type="button" class="text" data-do="planFor" data-kind="${p.category}">Change it</button><button type="button" class="text" data-do="sure" data-what="dropPlan" data-id="${p.id}">Remove</button></div></div>`).join('')}<div class="row"><button type="button" data-do="planFor">Add a plan</button></div></section>` : ''}
    <div class="row"><button type="button" class="${last.fresh ? '' : 'go'}" data-do="nav" data-to="welcome">Add another dream</button>${last.fresh ? '<button type="button" class="go" data-do="nav" data-to="today">See today\'s task</button>' : ''}</div>
    ${nav('dreams')}`,

  cases: () => `
    <h1 tabindex="-1">Aunty's Case Files</h1><p class="lead">This is everything she remembers about what gets in your way.</p>
    ${me.memory_on ? '' : '<p class="note">Memory is off. She is not adding to these or bringing them up.</p>'}
    ${me.cases.length ? `<ul class="board">${me.cases.map(c => { const name = lafdaName(c.category)?.name || c.category; return `<li class="pin ${c.status}"><header><h2>${esc(name)}</h2><strong>${c.times}×</strong></header>
      <p class="small">${esc([c.pattern !== name && c.pattern, `last on ${nice(c.last_day)}`, c.status === 'muted' && 'muted'].filter(Boolean).join('. '))}</p>
      ${c.done || c.started || c.postponed ? `<p>Afterwards you ${esc([c.done && `finished ${c.done}`, c.started && `made a start on ${c.started}`, c.postponed && `postponed ${c.postponed}`].filter(Boolean).join(', '))}.</p>` : ''}
      ${c.trail.length ? `<ol class="trail">${c.trail.map(e => `<li class="${e.ended || ''}">${e.said ? `<q>${esc(e.said)}</q><br>` : ''}<small>${nice(e.day)}: you ${ENDED[e.ended] || 'have not decided yet'}</small></li>`).join('')}</ol>` : ''}
      ${ruleOf(c.category) ? rule(c.category, ruleOf(c.category).then_do) : ''}
      <div class="row"><button type="button" class="text" data-do="muteCase" data-id="${c.id}" data-to="${c.status === 'muted' ? 'active' : 'muted'}">${c.status === 'muted' ? 'Unmute' : 'Mute'}</button><button type="button" class="text" data-do="sure" data-what="dropCase" data-id="${c.id}">Forget this</button></div></li>`; }).join('')}</ul>` : '<p>Nothing yet. She opens a file when you tell her what is in the way.</p>'}
    <p class="small">For everyday excuses she also keeps your words, so she can bring them up, along with whether you did the task and how she answered. For relationships and money she keeps only a label and a count, and only if you say yes. Illness and distress are never kept.</p>
    <button type="button" data-do="set" data-key="memory_on" data-to="${!me.memory_on}">${me.memory_on ? 'Turn memory off' : 'Turn memory on'}</button>
    <button type="button" class="text" data-do="sure" data-what="wipe">Delete everything I've told Aunty</button>${nav('cases')}`,

  tone: () => `
    <h1 tabindex="-1">How should Aunty behave?</h1>
    ${me.jokes_off ? '<p class="note">The jokes are off. Choose a level to turn them back on.</p>' : ''}
    <div class="stack">${Object.entries(LEVELS).map(([n, [name, what]]) => { const on = joking() && me.level === +n, shut = n === '3' && !me.level3; return `<button type="button" class="level" data-do="level" data-to="${n}" aria-pressed="${on}" ${shut ? 'disabled' : ''}><b>${name}</b><small>${what}${shut ? ' Not open yet.' : ''}</small></button>`; }).join('')}</div>
    <div class="row"><button type="button" data-do="set" data-key="jokes_off" data-to="${!me.jokes_off}">${me.jokes_off ? 'Turn the jokes back on' : 'Be serious with me'}</button>
      <button type="button" data-do="set" data-key="paused" data-to="${!me.paused}">${me.paused ? 'Bring Aunty back' : 'Pause Aunty'}</button></div>
    <div><label for="language">Aunty speaks</label><select id="language" data-do="language">${me.languages.map(l => `<option value="${l.id}" ${l.id === me.language ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></div>
    <p class="note" id="problem"></p>
    <p class="small">The limits are the same at every level: she teases habits, never you. Aunty is an AI character, and what you type or say is processed by Sarvam AI. She is not a counselling service.</p>
    <button type="button" class="go" data-do="nav" data-to="today">Done</button>`,

  adult: () => `
    <h1 tabindex="-1">Besharam Aunty is for adults</h1>
    <p>She is loud, dramatic and savage about your habits. She doesn't use vulgar language, and she never insults you. You can switch her back at any time from the button at the top.</p>
    <div class="stack"><button type="button" class="go" data-do="adultYes">I'm 18 or older, bring her</button><button type="button" data-do="openTone">Go back</button></div>`,

  care: () => `
    <h1 tabindex="-1">I'm glad you said that</h1>
    <p>No jokes now. What you're feeling matters more than any task, and you don't have to carry it alone. Is there someone you trust who you could talk to today?</p>
    <ul class="stack calls"><li><a href="tel:14416">Tele-MANAS: 14416</a><br>Free mental health support in India, day and night, in many languages.</li>
    <li><a href="tel:112">Emergency: 112</a><br>If you or someone else is in danger right now.</li></ul>
    <p class="small">What you wrote has not been saved. Kal Kar is not a counselling service. The jokes are off now, and stay off until you turn them back on.</p>
    <button type="button" data-do="nav" data-to="today">Go back</button>`,
};

let chosen;
function show(name, opts = {}) {
  clearInterval(ticker);
  if (name === 'today' && !me.dreams.length && !me.tasks.length && !me.tomorrow.length) name = 'welcome';
  view = Object.assign(new String(name), opts);
  const set = SETS[name] || { done: 'win', started: 'win', postponed: 'restart' }[last.outcome] || 'calm';
  document.body.dataset.set = set;
  panel.classList.toggle('still', !!opts.quiet);
  panel.innerHTML = views[name]();
  aim(name === 'care' ? 'away' : CAMERA[set] || 'room');
  if (name === 'welcome') layer('entrance');
  layers.entrance?.classList.toggle('on', name === 'welcome');
  if (!opts.quiet) { panel.scrollTop = 0; if (innerWidth < 900) scrollTo(0, 0); panel.querySelector('h1')?.focus({ preventScroll: true }); }
}
const care = async () => { say(null, 'calm'); show('care'); await reload(); };
const react = (r, m) => { say(r.lines[0]); if (m) mood(r.mode === 'aunty' ? m : 'calm'); else answer(r); };

// --- the 10 minutes -------------------------------------------------------------
function runChallenge() {
  show('challenge');
  const length = lengthOf(task), end = task.challenge_started_at - clockGap + length;
  const held = task.challenge_paused_at && task.challenge_paused_at - clockGap;
  if (held) { $('#hold').textContent = 'Carry on'; $('#cheer').textContent = 'The clock is stopped. Carry on when you are ready.'; }
  let said = Math.floor((1 - (end - Date.now()) / length) * 4), over = false;
  const tick = () => {
    const left = Math.max(0, end - (held || Date.now())), s = Math.ceil(left / 1000);
    $('#time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    drawClock(left, length);
    if (held) return clearInterval(ticker);
    const quarter = Math.floor((1 - left / length) * 4);
    if (quarter > said && left) { said = quarter; if (tempts[quarter - 1]) say(tempts[quarter - 1], tempts.calm ? 'calm' : ['sarcastic', 'suspicious', 'laughing'][quarter - 1]); }
    if (!left && !over) {
      over = true; clearInterval(ticker);
      $('#cheer').textContent = 'Time\'s up. You kept going the whole way.'; $('#hold').hidden = true;
      if (!tempts.calm) say({ caption: 'Hey bhagwan! Poora time tik gaye?', say: 'हे भगवान! पूरा time टिक गए?' }, 'proud');
    }
  };
  ticker = setInterval(tick, 250); tick();
}

// --- speaking ---------------------------------------------------------------------
let recorder;
async function mic(button) {
  if (recorder) return recorder.stop();
  if (!me.live) throw new Error('Speaking needs the Sarvam key. You can type for now.');
  if (!navigator.mediaDevices || !globalThis.MediaRecorder) throw new Error('This browser can\'t record. You can type instead.');
  hush();
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { throw new Error('Aunty can\'t hear you. Allow the microphone, or type instead.'); }
  const parts = [], type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t));
  recorder = new MediaRecorder(stream, type ? { mimeType: type } : {});
  const limit = setTimeout(() => recorder?.stop(), 25_000); // Saaras takes up to 30 seconds
  recorder.ondataavailable = e => parts.push(e.data);
  recorder.onstop = () => {
    clearTimeout(limit);
    stream.getTracks().forEach(t => t.stop());
    const blob = new Blob(parts, { type: recorder.mimeType });
    recorder = null;
    button.classList.remove('on');
    busy(button, async () => {
      const { text } = await api('POST', '/api/listen', blob);
      if (!text) throw new Error(PROBLEMS.no_audio);
      const box = $('#text');
      if (box) { box.value = text; box.focus(); }
    }, 'Listening back…');
  };
  recorder.start();
  button.classList.add('on');
  button.textContent = 'Stop recording';
}

// --- share image --------------------------------------------------------------------
async function shareImage() {
  const W = 1080, H = 1350, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
  await Promise.all(['72px "Yatra One"', '600 40px Mukta', '40px Mukta'].map(f => document.fonts.load(f)));
  const picture = async (name, [x, y, w, h]) => { const img = new Image(); img.src = `/aunty/${name}.webp`; await img.decode(); g.drawImage(img, (x - 375) * 1.09, (y + 30) * 1.09, w * 1.09, h * 1.09); };
  await picture('neutral', [0, 0, 1671, 941]);
  if (FACES[faceOf(feeling)]) await picture(faceOf(feeling), FACES[faceOf(feeling)]);
  g.textAlign = 'center';
  g.fillStyle = '#7d1040'; g.fillRect(0, 960, W, H - 960);
  g.fillStyle = '#fff';
  const words = heard.split(' '); let size = 50, rows;
  do { g.font = `600 ${size}px Mukta`; rows = ['']; for (const w of words) { const t = `${rows.at(-1)} ${w}`.trim(); if (g.measureText(t).width > 940) rows.push(w); else rows[rows.length - 1] = t; } size -= 4; } while (rows.length > 4 && size > 26);
  rows.forEach((r, i) => g.fillText(r, W / 2, 1036 + i * (size + 4) * 1.25));
  const n = last.counts;
  g.fillStyle = '#ffc53d'; g.font = '58px "Yatra One"'; g.fillText(`${n.done} finished, ${n.postponed} postponed`, W / 2, 1284);
  g.fillStyle = '#ffd9e6'; g.font = '30px Mukta'; g.fillText('Kal Kar: your excuses have met their match.', W / 2, 1328);
  const file = new File([await new Promise(r => c.toBlob(r, 'image/png'))], 'aunty-verdict.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') throw new Error('Sharing didn\'t work on this phone.'); });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// --- actions ------------------------------------------------------------------------
async function busy(el, fn, label) {
  const old = el?.textContent, buttons = [...panel.querySelectorAll('button')].filter(b => !b.disabled);
  buttons.forEach(b => b.disabled = true);
  if (label && el) el.textContent = label;
  const box = $('#problem'); if (box) box.textContent = '';
  const before = caption.textContent;
  try { await fn(); } catch (e) {
    if (!(e instanceof Error)) throw e;
    if (WAITING.includes(caption.textContent)) caption.textContent = before;
    let p = $('#problem');
    if (!p) { panel.insertAdjacentHTML('beforeend', '<p class="note" id="problem"></p>'); p = $('#problem'); }
    p.textContent = e.message; p.setAttribute('role', 'alert'); p.scrollIntoView({ block: 'nearest' });
  } finally {
    buttons.forEach(b => b.disabled = false);
    if (label && el?.isConnected) el.textContent = el.classList.contains('mic') ? 'Speak it' : old;
  }
}
const pick = id => { task = [...me.tasks, ...me.tomorrow].find(t => t.id === id) || task; };
async function finish(id, outcome, m) {
  pick(id); think();
  last = { ...await api('POST', `/api/tasks/${id}/finish`, { outcome }), outcome };
  tempts = [];
  react(last, m); if (outcome === 'done' && last.mode === 'aunty') mood('suspicious', 'laughing', 1500);
  await reload(); pick(id); show('result');
}
let told;
async function tell(what) {
  told = what; think();
  last = await api('POST', `/api/tasks/${task.id}/lafda`, what);
  if (last.mode === 'care') return care();
  if (last.ask) { say(null, joking() ? 'idle' : 'calm'); return show('ask'); }
  told.kind = last.category;
  react(last); await reload(); pick(task.id); show('beg');
}

const actions = {
  mic: el => mic(el),
  async nav(el) {
    const to = el.dataset.to;
    if (to === 'today' && view == 'tone') { await reload(); if (resume()) return; }
    if (to === 'verdict') { think(); last = await api('GET', '/api/verdict'); heard = last.lines[0]?.caption || ''; say(last.lines[0], last.mode !== 'aunty' ? 'calm' : last.counts.done && last.counts.done >= last.counts.postponed ? 'proud' : last.counts.postponed ? 'disappointed' : 'suspicious'); await reload(); }
    else { last = {}; await reload(); say(null, joking() ? 'idle' : 'calm'); }
    show(to);
  },
  async dream() {
    think();
    const r = await api('POST', '/api/dreams', { text: $('#text').value });
    if (r.mode === 'care') return care();
    last = { ...r, fresh: true };
    await reload(); react(r, 'sarcastic'); show('woop', { dream: r.id });
  },
  async next(el) {
    think();
    const r = await api('POST', `/api/dreams/${el.dataset.id}/next-task`, {});
    if (r.mode === 'care') return care();
    last = r; await reload(); react(r, 'sarcastic'); show('today');
  },
  async add() {
    const r = await api('POST', '/api/tasks', { title: $('#text').value });
    if (r.mode === 'care') return care();
    await reload(); show('today');
  },
  choose(el) { chosen = el.dataset.id; show('today'); },
  async minutes(el) { await api('PATCH', `/api/tasks/${el.dataset.id}`, { minutes: +el.dataset.to }); await reload(); pick(el.dataset.id); const key = view == 'beg' ? 'beg' : 'today'; show(key, { quiet: true }); panel.querySelector('.seg [aria-pressed=true]')?.focus(); },
  async tiny(el) { await api('PATCH', `/api/tasks/${el.dataset.id}`, { minutes: 2 }); await api('PATCH', `/api/tasks/${el.dataset.id}`, { today: true }); await reload(); return actions.start(el); },
  notNow() { say(null, joking() ? 'idle' : 'calm'); last = {}; show('today'); },
  async straight() { await api('PATCH', '/api/me', { jokes_off: true }); await reload(); return tell(told); },
  async hold() {
    const { task: t, now } = await api('POST', `/api/tasks/${task.id}/pause`, { paused: !task.challenge_paused_at });
    task = t; clockGap = now - Date.now();
    if (!tempts.calm) say(t.challenge_paused_at ? { caption: 'Break? Theek hai. Meri chai aadhi hui hai, tab tak aa jaana.', say: 'Break? ठीक है। मेरी चाय आधी हुई है, तब तक आ जाना।' } : null, t.challenge_paused_at ? 'suspicious' : 'sarcastic');
    runChallenge();
  },
  planFor(el) { show('woop', { kind: el.dataset.kind || told?.kind || 'phone' }); },
  async woop(el) {
    const kind = el.querySelector('[name=kind]:checked').value, outcome = $('#outcome')?.value;
    if ((await api('POST', '/api/plans', { category: kind, then: $('#then').value })).mode === 'care') return care();
    if (outcome) await api('PATCH', `/api/dreams/${view.dream}`, { outcome });
    await reload(); mood(joking() ? 'proud' : 'calm'); show('dreams');
  },
  async dropPlan(el) { await api('DELETE', `/api/plans/${el.dataset.id}`); await reload(); show('dreams', { quiet: true }); },
  edit(el) { pick(el.dataset.id); show('edit'); },
  async rename() { await api('PATCH', `/api/tasks/${task.id}`, { title: $('#text').value }); await reload(); show('today'); },
  async drop(el) { await api('DELETE', `/api/tasks/${el.dataset.id}`); await reload(); show('today'); },
  async pull(el) { await api('PATCH', `/api/tasks/${el.dataset.id}`, { today: true }); await reload(); show('today'); },
  lafda(el) { pick(el.dataset.id); say(joking() ? { caption: 'Bol beta, aaj kya bahana hai? Main sun rahi hoon.', say: 'बोल बेटा, आज क्या बहाना है? मैं सुन रही हूँ।' } : null, joking() ? 'idle' : 'calm'); show('lafda'); },
  category: el => tell({ category: el.dataset.kind }),
  answer: el => tell({ category: last.ask.category, text: told.text, answer: el.dataset.id }),
  quick: el => tell({ text: el.textContent }),
  tell: () => tell({ text: $('#text').value }),
  async start(el) {
    pick(el.dataset.id); think();
    const r = await api('POST', `/api/tasks/${el.dataset.id}/challenge`, {});
    if (r.mode === 'care') { await api('POST', `/api/tasks/${el.dataset.id}/finish`, { outcome: 'rested' }); return care(); }
    task = r.task; clockGap = r.now - Date.now();
    tempts = r.lines; tempts.calm = r.mode !== 'aunty';
    say(tempts.calm ? r.lines[0] : { caption: 'Oho! Sach mein? Kursi khiskaati hoon, yeh toh dekhna padega.', say: 'ओहो! सच में? कुर्सी खिसकाती हूँ, यह तो देखना पड़ेगा।' }, tempts.calm ? 'calm' : 'suspicious');
    runChallenge();
  },
  done: el => finish(el.dataset.id, 'done', 'laughing'),
  worked: el => finish(el.dataset.id, 'started', 'proud'),
  giveup: el => finish(el.dataset.id, 'postponed', 'disappointed'),
  rest: el => finish(el.dataset.id, 'rested', 'calm'),
  async laughed(el) { await api('POST', '/api/feedback', { type: 'laughed', line_id: last.lines[0].id }); el.parentElement.innerHTML = '<p class="small">Noted. Aunty will be unbearable now.</p>'; mood('laughing', 'sarcastic', 2600); },
  async outdated(el) {
    await api('POST', '/api/feedback', { type: 'outdated', line_id: last.lines[0].id });
    el.parentElement.innerHTML = '<p class="small">She won\'t use that one on you again.</p>';
    say({ caption: 'Outdated? Main? Paintaalis ki umar mein koi outdated hota hai? Abhi toh jawaani hai.', say: 'Outdated? मैं? पैंतालीस की उमर में कोई outdated होता है? अभी तो जवानी है।' }, 'angry');
  },
  share: () => shareImage(),
  editDream(el) { show('dreams', { editing: el.dataset.id, quiet: true }); $('#short')?.focus(); },
  async saveDream(el) {
    await api('PATCH', `/api/dreams/${el.dataset.id}`, { short: $('#short').value });
    for (const i of el.querySelectorAll('[data-m-id]')) await api('PATCH', `/api/milestones/${i.dataset.mId}`, { title: i.value });
    await reload(); show('dreams', { quiet: true });
  },
  async status(el) { await api('PATCH', `/api/dreams/${el.dataset.id}`, { status: el.dataset.to }); await reload(); show('dreams', { quiet: true }); },
  sure(el) { el.textContent = 'Tap again to delete'; el.dataset.do = el.dataset.what; },
  async dropDream(el) { await api('DELETE', `/api/dreams/${el.dataset.id}`); last = {}; await reload(); show(me.dreams.length ? 'dreams' : 'today'); },
  async remember() { await api('POST', '/api/cases', last.ask_to_remember); $('#remember').innerHTML = '<p>Remembered. You can see or delete it in Case Files.</p>'; },
  forget() { $('#remember').innerHTML = '<p>Forgotten.</p>'; },
  async muteCase(el) { await api('PATCH', `/api/cases/${el.dataset.id}`, { status: el.dataset.to }); await reload(); show('cases', { quiet: true }); },
  async dropCase(el) { await api('DELETE', `/api/cases/${el.dataset.id}`); await reload(); show('cases', { quiet: true }); },
  openTone() { say(null, joking() ? 'idle' : 'calm'); show('tone'); },
  async level(el) {
    if (el.dataset.to === '3' && !me.adult) return show('adult');
    await api('PATCH', '/api/me', { level: +el.dataset.to, jokes_off: false, paused: false }); await reload(); actions.openTone();
  },
  async adultYes() { await api('PATCH', '/api/me', { level: 3, adult: true, jokes_off: false, paused: false }); await reload(); actions.openTone(); },
  async set(el) {
    await api('PATCH', '/api/me', { [el.dataset.key]: el.dataset.to === 'true' }); await reload();
    if (view == 'tone') actions.openTone(); else show(String(view), { quiet: true });
  },
  async wipe() { await api('DELETE', '/api/me'); location.reload(); },
};
const WAIT = { dream: 'Asking Aunty…', tell: 'Asking Aunty…', next: 'Thinking…', share: 'Making the picture…' };
panel.addEventListener('click', e => {
  const el = e.target.closest('button[data-do]');
  if (el) busy(el, async () => actions[el.dataset.do](el), WAIT[el.dataset.do]);
});
panel.addEventListener('submit', e => { e.preventDefault(); const f = e.target; busy(f.querySelector('button:not([type])'), async () => actions[f.dataset.do](f), WAIT[f.dataset.do]); });
panel.addEventListener('change', e => {
  const el = e.target;
  if (el.name === 'kind') {
    const suggested = me.lafde.map(l => ruleOf(l.kind)?.then_do || l.then), l = lafdaName(el.value);
    $('#when').textContent = `When ${l.when}, I will`;
    if (!$('#then').value.trim() || suggested.includes($('#then').value)) $('#then').value = ruleOf(l.kind)?.then_do || l.then;
  }
  if (el.dataset.do === 'tick') busy(null, async () => { await api('PATCH', `/api/milestones/${el.dataset.id}`, { done: el.checked }); await reload(); });
  if (el.dataset.do === 'language') busy(null, async () => { await api('PATCH', '/api/me', { language: el.value }); await reload(); });
});
// Always within reach: how sharp she is, serious mode and pause. A running timer keeps running.
$('#tone').onclick = async () => { if (!me) return; clearInterval(ticker); await reload().catch(() => {}); actions.openTone(); };
$('#panel').addEventListener('click', e => { if (e.target.closest('[data-retry]')) location.reload(); });

function resume() {
  const running = me.tasks.find(t => t.status === 'planned' && t.challenge_started_at);
  if (!running) return false;
  task = running; tempts.calm ||= !joking(); mood(tempts.calm ? 'calm' : 'suspicious'); runChallenge();
  return true;
}
showMute(); mood('idle');
setTimeout(() => Object.keys(FACES).forEach(layer), 1500); // fetch her other faces early, so none pops in late
// The curtain opens once a visit. Any touch or key skips it, and reduced motion never sees it.
try {
  if (!sessionStorage.kkSeen && !still.matches) {
    sessionStorage.kkSeen = '1'; document.body.classList.add('open');
    const shut = () => document.body.classList.remove('open');
    setTimeout(shut, 2700); addEventListener('pointerdown', shut, { once: true }); addEventListener('keydown', shut, { once: true });
  }
} catch {}
try {
  await reload();
  if (!resume()) { mood(joking() ? 'idle' : 'calm'); show('today'); }
  if (joking() && !me.tasks.some(t => t.challenge_started_at)) mood('suspicious', 'idle', 3200);
} catch (e) { panel.innerHTML = `<h1>Aunty isn't answering</h1><p class="lead">${esc(e.message)}</p><button type="button" data-retry>Try again</button>`; }
