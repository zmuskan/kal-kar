const $ = s => document.querySelector(s);
const panel = $('#panel'), room = $('#room'), caption = $('#caption');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const FAST = new URLSearchParams(location.search).has('fast'); // a 40-second timer, for filming a demo
const LENGTH = FAST ? 40_000 : 600_000;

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
function mood(m) {
  for (const el of room.querySelectorAll('[data-m]')) el.setAttribute('display', el.dataset.m.split(' ').includes(m) ? 'inline' : 'none');
  room.classList.remove('drama');
  if (m === 'sad') { void room.getBoundingClientRect(); room.classList.add('drama'); }
}
const player = new Audio();
let muted = false, turn = 0;
try { muted = localStorage.kkMuted === '1'; } catch {}
// Phones only allow sound that began with a touch, so wake the player on the first one.
addEventListener('pointerdown', () => { player.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; player.play().catch(() => {}); }, { once: true });
const hush = () => { turn++; player.pause(); globalThis.speechSynthesis?.cancel(); room.classList.remove('talk'); };

function say(line, m) {
  hush();
  if (m) mood(m);
  caption.textContent = line?.caption || '';
  caption.classList.toggle('long', caption.textContent.length > 110);
  if (!line || muted) return;
  const mine = turn, stop = () => mine === turn && room.classList.remove('talk'), start = () => mine === turn && room.classList.add('talk');
  if (line.voice) {
    player.src = line.voice;
    player.onplaying = start;
    player.onended = player.onerror = stop;
    player.play().catch(stop);
  } else if (!me?.voice && globalThis.speechSynthesis) {
    const v = speechSynthesis.getVoices().find(x => x.lang.replace('_', '-') === 'hi-IN');
    if (!v) return;
    const u = new SpeechSynthesisUtterance(line.say || line.caption);
    Object.assign(u, { voice: v, lang: 'hi-IN', pitch: 0.9, onstart: start, onend: stop, onerror: stop });
    speechSynthesis.speak(u);
  }
}
const WAITING = ['Ruk beta, soch rahi hoon…', 'One moment…'];
const think = () => { hush(); caption.textContent = me?.paused ? '' : WAITING[joking() ? 0 : 1]; };
$('#mute').onclick = () => { muted = !muted; try { localStorage.kkMuted = muted ? '1' : ''; } catch {} if (muted) hush(); showMute(); };
const showMute = () => { $('#mute').textContent = muted ? 'Sound off' : 'Sound on'; $('#mute').setAttribute('aria-pressed', muted); };

// --- the wall clock -----------------------------------------------------------
$('#ticks').innerHTML = [...Array(12)].map((_, i) => `<path d="M0-64V-${i % 3 ? 59 : 53}" stroke-width="${i % 3 ? 3 : 6}" transform="rotate(${i * 30})"/>`).join('');
function drawClock(left) {
  const now = new Date(), turnBy = (id, deg) => $(id).setAttribute('transform', `rotate(${deg})`);
  if (left == null) {
    $('#arc').setAttribute('d', '');
    $('#hour').setAttribute('display', 'inline');
    turnBy('#hour', (now.getHours() % 12) * 30 + now.getMinutes() / 2);
    return turnBy('#minute', now.getMinutes() * 6);
  }
  const f = Math.min(left / LENGTH, .9999), a = f * 2 * Math.PI;
  $('#hour').setAttribute('display', 'none');
  turnBy('#minute', f * 360);
  $('#arc').setAttribute('d', f > 0 ? `M0 0V-72A72 72 0 ${a > Math.PI ? 1 : 0} 1 ${72 * Math.sin(a)} ${-72 * Math.cos(a)}Z` : '');
}
setInterval(() => view !== 'challenge' && drawClock(), 20_000);

// --- views --------------------------------------------------------------------
const micButton = '<button type="button" class="mic" data-do="mic">Speak it</button>';
const dreamOf = t => me.dreams.find(d => d.id === t.dream_id);
const nav = on => me.dreams.length || me.tasks.length ? `<nav aria-label="Main">${[['today', 'Today'], ['dreams', 'My dreams'], ['cases', 'Case Files'], ['verdict', 'Verdict']]
  .map(([v, n]) => `<button type="button" data-do="nav" data-to="${v}" ${v === on ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</nav>` : '';
const noVoice = () => me.live ? '' : '<p class="note">Aunty is using her saved lines. Her own words start once a Sarvam key is added.</p>';
const backupNote = r => r?.backup && me.live ? `<p class="note">${esc(PROBLEMS[r.reason] || 'Aunty\'s line to Sarvam dropped, so this is one of her saved lines.')}</p>` : '';
const jokes = r => r?.mode === 'aunty' && r.lines[0] ? `<div class="row"><button type="button" class="text" data-do="laughed">That made me laugh</button><button type="button" class="text" data-do="outdated">Aunty, that joke is outdated</button></div>` : '';

const remember = () => last.ask_to_remember ? `<div class="note" id="remember"><p>Should Aunty remember this pattern? She keeps only a short label and a count, never what you wrote.</p>
  <div class="row"><button type="button" data-do="remember">Yes, remember it</button><button type="button" class="text" data-do="forget">No, forget it</button></div></div>` : '';

// What she remembers about this excuse, and how that changed her answer.
const HOW = { tease: 'teasing you', scold: 'scolding you', savage: 'being savage', reverse: 'using reverse psychology', encourage: 'reminding you that you can' };
const ENDED = { done: 'finished the task anyway', started: 'worked on it for 10 minutes', postponed: 'postponed the task', tried: 'started, then stopped and postponed it' };
const dayName = day => day === me.day ? 'earlier today' : `on ${new Date(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' })}`;
const recall = r => r ? `<div class="note" id="recall"><p><b>From your case file</b></p>
  <p>Last time, ${dayName(r.day)}, ${r.said ? `you said “${esc(r.said)}” and` : 'you had this same excuse and you'} ${ENDED[r.ended]}.${r.approach ? ` So this time Aunty is ${HOW[r.approach]}.` : ''}</p></div>` : '';

const views = {
  welcome: () => `
    <h1 tabindex="-1">What do you want from your life?</h1>
    <p class="lead">Tell Aunty one dream. She is 75, will tell you she is 45, has heard every excuse, and she will want to know what you are doing about it today.</p>
    <form data-do="dream"><div><label for="text">Your dream</label>
      <textarea id="text" maxlength="300" required placeholder="I want to become an AI engineer in six months"></textarea></div>
      <div class="row"><button class="go">Tell Aunty</button>${micButton}</div><p class="note" id="problem"></p></form>
    ${noVoice()}<p class="small">Aunty is an AI character. What you type or say is processed by Sarvam AI. She is not a counselling service.</p>${nav()}`,

  today() {
    const open = me.tasks.filter(t => t.status === 'planned'), closed = me.tasks.filter(t => t.status !== 'planned');
    const active = me.dreams.filter(d => d.status === 'active');
    const label = { done: joking() ? 'Finished. Aunty has no taunt left.' : 'Finished.', postponed: joking() ? 'Postponed. Aunty has noted it.' : 'Moved to tomorrow.', rested: 'You rested. That counts as looking after yourself.' };
    return `
    <h1 tabindex="-1">${open.length ? 'Just this, today' : closed.length ? 'Nothing left for today' : 'Pick something small'}</h1>
    ${backupNote(last)}
    <ul class="tasks">${open.map(t => `<li><div><b>${esc(t.title)}</b><br><small>${esc([dreamOf(t)?.short, t.times_moved && `postponed ${t.times_moved} ${t.times_moved > 1 ? 'times' : 'time'}`].filter(Boolean).join(', '))}</small></div>
      <div class="row"><button type="button" class="go" data-do="lafda" data-id="${t.id}">Something's in the way</button><button type="button" data-do="start" data-id="${t.id}">Start 10 minutes</button></div>
      <div class="row"><button type="button" class="text" data-do="done" data-id="${t.id}">Already done</button><button type="button" class="text" data-do="edit" data-id="${t.id}">Change it</button><button type="button" class="text" data-do="drop" data-id="${t.id}">Remove</button></div></li>`).join('')}
      ${closed.map(t => `<li class="closed"><div><b>${esc(t.title)}</b><br><small>${label[t.status]}</small></div></li>`).join('')}</ul>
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
    const action = last.action ? `<p class="action"><b>One small thing:</b> ${esc(last.action)}</p>` : '';
    const start = text => `<button type="button" class="go" data-do="start" data-id="${task.id}">${text}</button>`;
    if (last.mode !== 'aunty') return `
    <h1 tabindex="-1">${last.mode === 'paused' ? 'Aunty is paused' : last.stop || !me.jokes_off ? 'Aunty has stopped joking' : 'Your choice, no jokes'}</h1><p class="lead">${esc(task.title)}</p>${action}
    <div class="stack">${last.action ? start('Start 10 minutes') : ''}<button type="button" class="${last.action ? '' : 'go'}" data-do="rest" data-id="${task.id}">I need to rest today</button>
    ${last.action ? `<button type="button" data-do="giveup" data-id="${task.id}">Move it to tomorrow</button>` : `<button type="button" data-do="start" data-id="${task.id}">I'm okay to do it now</button>`}</div>${remember()}`;
    return `
    <h1 tabindex="-1">Sun liya, beta?</h1><p class="lead">${esc(task.title)}</p>
    ${last.count > 1 ? `<p>You have given her this kind of excuse ${last.count} times in the last week.</p>` : ''}${recall(last.recall)}${backupNote(last)}${action}
    <div class="stack">${start("Dekh lena aunty, I'm doing it")}
    <button type="button" data-do="giveup" data-id="${task.id}">Kal pakka, aunty</button></div>
    ${remember()}${jokes(last)}<button type="button" class="text" data-do="rest" data-id="${task.id}">I really do need rest today</button>`;
  },

  challenge: () => `
    <h1 tabindex="-1">${esc(task.title)}</h1><p class="time" id="time" role="timer"></p>
    <p class="lead" id="cheer">${FAST ? 'Demo speed: 40 seconds in place of 10 minutes.' : joking() && !tempts.calm ? 'Only until the clock runs out. Aunty doesn\'t think you\'ll last.' : 'Only until the clock runs out. Stop whenever you need to.'}</p>
    <div class="stack"><button type="button" class="go" data-do="done" data-id="${task.id}">It's done</button>
    <button type="button" data-do="worked" data-id="${task.id}" id="worked" hidden>I started, but there's more to do</button>
    <button type="button" class="text" data-do="giveup" data-id="${task.id}">${joking() ? 'Aunty was right, I\'m stopping' : 'Stop for today'}</button></div>`,

  result: () => `
    <h1 tabindex="-1">${(last.mode === 'aunty' ? { done: 'Aunty is speechless', started: 'She didn\'t expect that', postponed: 'Kal, again', rested: 'Rest well' } : { done: 'You finished it', started: 'You made a start', postponed: 'Tomorrow, then', rested: 'Rest well' })[last.outcome]}</h1>
    <p class="lead">${{ done: 'Finished:', started: 'You gave it real time today:', postponed: 'Moved to tomorrow:', rested: 'It will be here tomorrow:' }[last.outcome]} ${esc(task.title)}</p>${last.beaten ? `<p class="note" id="beaten">${last.beaten.said ? `You said “${esc(last.beaten.said)}” and did it anyway.` : 'You had an excuse, and did it anyway.'} That is in your case file now.</p>` : ''}${backupNote(last)}
    <div class="stack">${last.outcome === 'started' ? `<button type="button" class="go" data-do="start" data-id="${task.id}">10 more minutes</button>` : `<button type="button" class="go" data-do="nav" data-to="verdict">See today's verdict</button>`}
    <button type="button" data-do="nav" data-to="today">Back to today</button></div>${jokes(last)}`,

  verdict() {
    const c = last.counts;
    if (!c?.planned) return `<h1 tabindex="-1">Aaj ka hisaab</h1><p class="lead">No tasks today yet, so there is nothing to judge.</p>${nav('verdict')}`;
    return `<h1 tabindex="-1">Aaj ka hisaab</h1>
    <div class="score"><div><strong>${c.postponed}</strong>postponed.${last.mode === 'aunty' ? '<br>Aunty has noted it.' : ''}</div><div><strong>${c.done}</strong>finished.${last.mode === 'aunty' ? '<br>Aunty has no taunt left.' : ''}</div></div>
    ${c.open || c.rested ? `<p>${[c.open && `${c.open} still open today`, c.rested && `${c.rested} set aside so you could rest`].filter(Boolean).join(', ')}.</p>` : ''}
    ${c.begged ? `<p>You gave her excuses for <b>${c.begged}</b> ${c.begged > 1 ? 'tasks' : 'task'} so far, and started <b>${c.defied}</b> of them after hearing her.</p>` : ''}
    ${backupNote(last)}${last.mode === 'aunty' ? '<div class="row"><button type="button" class="go" data-do="share">Share her verdict</button></div>' : ''}<p class="note" id="problem"></p>${jokes(last)}${nav('verdict')}`;
  },

  dreams: () => `
    <h1 tabindex="-1">My dreams</h1>${last.fresh && last.backup ? '<p class="note">This is a simple starter roadmap, because Sarvam wasn\'t available to write yours. Change any step below.</p>' : ''}
    ${me.dreams.map(d => `<section class="dream"><div><h2>${esc(d.short)}</h2><p class="small">${esc(d.text)}${d.status !== 'active' ? ` (${d.status})` : ''}</p></div>
      ${view.editing === d.id ? `<form data-do="saveDream" data-id="${d.id}"><div><label for="short">Short name</label><input id="short" maxlength="60" required value="${esc(d.short)}"></div>
        ${d.milestones.map((m, i) => `<div><label for="m${i}">Step ${i + 1}: ${esc(m.when)}</label><input id="m${i}" data-m-id="${m.id}" maxlength="100" required value="${esc(m.title)}"></div>`).join('')}
        <div class="row"><button class="go">Save</button><button type="button" data-do="editDream" data-id="">Cancel</button></div><p class="note" id="problem"></p></form>` : `
      <div>${d.milestones.map(m => `<label><input type="checkbox" data-do="tick" data-id="${m.id}" ${m.done ? 'checked' : ''}><span>${esc(m.title)}<small>${esc(m.when)}</small></span></label>`).join('')}</div>
      <div class="row"><button type="button" class="text" data-do="editDream" data-id="${d.id}">Edit</button>
        <button type="button" class="text" data-do="status" data-id="${d.id}" data-to="${d.status === 'active' ? 'paused' : 'active'}">${d.status === 'active' ? 'Pause' : 'Make active'}</button>
        ${d.status !== 'achieved' ? `<button type="button" class="text" data-do="status" data-id="${d.id}" data-to="achieved">I achieved it</button>` : ''}
        <button type="button" class="text" data-do="sure" data-what="dropDream" data-id="${d.id}">Remove</button></div>`}</section>`).join('')}
    <div class="row"><button type="button" class="${last.fresh ? '' : 'go'}" data-do="nav" data-to="welcome">Add another dream</button>${last.fresh ? '<button type="button" class="go" data-do="nav" data-to="today">See today\'s task</button>' : ''}</div>
    ${nav('dreams')}`,

  cases: () => `
    <h1 tabindex="-1">Aunty's Case Files</h1><p class="lead">This is everything she remembers about what gets in your way.</p>
    ${me.memory_on ? '' : '<p class="note">Memory is off. She is not adding to these or bringing them up.</p>'}
    ${me.cases.length ? `<ul class="tasks">${me.cases.map(c => { const name = me.lafde.find(l => l.kind === c.category)?.name || c.category; return `<li><div><b>${esc(name)}</b><br><small>${esc([c.pattern !== name && c.pattern, `${c.times} ${c.times > 1 ? 'times' : 'time'}, last on ${new Date(c.last_day).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' })}`, c.status === 'muted' && 'muted'].filter(Boolean).join('. '))}${c.done || c.started || c.postponed ? `<br>Afterwards you ${esc([c.done && `finished ${c.done}`, c.started && `made a start on ${c.started}`, c.postponed && `postponed ${c.postponed}`].filter(Boolean).join(', '))}.` : ''}</small></div>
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

function show(name, opts = {}) {
  clearInterval(ticker);
  view = Object.assign(new String(name), opts);
  if (name === 'today' && !me.dreams.length && !me.tasks.length && !me.tomorrow.length) name = 'welcome';
  panel.innerHTML = views[name]();
  if (name !== 'challenge') drawClock();
  if (!opts.quiet) { panel.scrollTop = 0; if (innerWidth < 900) scrollTo(0, 0); panel.querySelector('h1')?.focus({ preventScroll: true }); }
}
const care = async () => { say(null, 'calm'); show('care'); await reload(); };
const react = (r, m) => say(r.lines[0], r.mode === 'aunty' ? m : 'calm');

// --- the 10 minutes -------------------------------------------------------------
function runChallenge() {
  show('challenge');
  const end = task.challenge_started_at - clockGap + LENGTH;
  let said = Math.floor((1 - (end - Date.now()) / LENGTH) * 4), over = false;
  const tick = () => {
    const left = Math.max(0, end - Date.now()), s = Math.ceil(left / 1000);
    $('#time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    drawClock(left);
    const quarter = Math.floor((1 - left / LENGTH) * 4);
    if (quarter > said && left) { said = quarter; if (tempts[quarter - 1]) say(tempts[quarter - 1], tempts.calm ? 'calm' : 'beg'); }
    if (!left && !over) {
      over = true; clearInterval(ticker);
      $('#cheer').textContent = 'Time\'s up. You kept going the whole way.';
      $('#worked').hidden = false;
      if (!tempts.calm) say({ caption: 'Hey bhagwan! Poore das minute kaam kiya?', say: 'हे भगवान! पूरे दस मिनट काम किया?' }, 'sad');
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
  const copy = room.cloneNode(true);
  copy.setAttribute('width', 1080); copy.setAttribute('height', 1026); copy.removeAttribute('class');
  const labels = ['calTop', 'calKal', 'sharma'].map(id => copy.querySelector('#' + id));
  labels.forEach(l => l.remove()); // an SVG image can't use our fonts, so these are drawn below
  const img = new Image();
  img.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  await img.decode();
  g.drawImage(img, 0, 0, 1080, 1026);
  g.textAlign = 'center';
  const put = (text, x, y, font, colour, rot = 0) => { g.save(); g.translate(x * 1.35, y * 1.35); g.rotate(rot * Math.PI / 180); g.font = font; g.fillStyle = colour; g.fillText(text, 0, 0); g.restore(); };
  put('Aaj nahi', 153, 126, '600 25px Mukta', '#fff', -2); put('Kal', 156, 222, '97px "Yatra One"', '#d3203f', -2); put('Sharma ji ka beta', 397, 176, '600 17px Mukta', '#fff', 1.5);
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
  react(last, m); await reload(); pick(id); show('result');
}
let told;
async function tell(what) {
  told = what; think();
  last = await api('POST', `/api/tasks/${task.id}/lafda`, what);
  if (last.mode === 'care') return care();
  if (last.ask) { say(null, joking() ? 'idle' : 'calm'); return show('ask'); }
  react(last, 'beg'); show('beg');
}

const actions = {
  mic: el => mic(el),
  async nav(el) {
    const to = el.dataset.to;
    if (to === 'today' && view == 'tone') { await reload(); if (resume()) return; }
    if (to === 'verdict') { think(); last = await api('GET', '/api/verdict'); heard = last.lines[0]?.caption || ''; say(last.lines[0], last.mode !== 'aunty' ? 'calm' : last.counts.done > last.counts.postponed ? 'sad' : 'proud'); }
    else { last = {}; await reload(); say(null, joking() ? 'idle' : 'calm'); }
    show(to);
  },
  async dream() {
    think();
    const r = await api('POST', '/api/dreams', { text: $('#text').value });
    if (r.mode === 'care') return care();
    last = { ...r, fresh: true };
    await reload(); react(r, 'beg'); show('dreams');
  },
  async next(el) {
    think();
    const r = await api('POST', `/api/dreams/${el.dataset.id}/next-task`, {});
    if (r.mode === 'care') return care();
    last = r; await reload(); react(r, 'beg'); show('today');
  },
  async add() {
    const r = await api('POST', '/api/tasks', { title: $('#text').value });
    if (r.mode === 'care') return care();
    await reload(); show('today');
  },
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
    say(tempts.calm ? r.lines[0] : { caption: 'Oho! Das minute? Chashma pehen leti hoon, yeh toh dekhna padega.', say: 'ओहो! दस मिनट? चश्मा पहन लेती हूँ, यह तो देखना पड़ेगा।' }, tempts.calm ? 'calm' : 'beg');
    runChallenge();
  },
  done: el => finish(el.dataset.id, 'done', 'sad'),
  worked: el => finish(el.dataset.id, 'started', 'beg'),
  giveup: el => finish(el.dataset.id, 'postponed', 'proud'),
  rest: el => finish(el.dataset.id, 'rested', 'calm'),
  async laughed(el) { await api('POST', '/api/feedback', { type: 'laughed', line_id: last.lines[0].id }); el.parentElement.innerHTML = '<p class="small">Noted. Aunty will be unbearable now.</p>'; },
  async outdated(el) {
    await api('POST', '/api/feedback', { type: 'outdated', line_id: last.lines[0].id });
    el.parentElement.innerHTML = '<p class="small">She won\'t use that one on you again.</p>';
    say({ caption: 'Outdated? Main? Paintaalis ki umar mein koi outdated hota hai? Abhi toh jawaani hai.', say: 'Outdated? मैं? पैंतालीस की उमर में कोई outdated होता है? अभी तो जवानी है।' }, 'sad');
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
  if (el.dataset.do === 'tick') busy(null, async () => { await api('PATCH', `/api/milestones/${el.dataset.id}`, { done: el.checked }); await reload(); });
  if (el.dataset.do === 'language') busy(null, async () => { await api('PATCH', '/api/me', { language: el.value }); await reload(); });
});
// Always within reach: how sharp she is, serious mode and pause. A running timer keeps running.
$('#tone').onclick = async () => { if (!me) return; clearInterval(ticker); await reload().catch(() => {}); actions.openTone(); };
$('#panel').addEventListener('click', e => { if (e.target.closest('[data-retry]')) location.reload(); });

function resume() {
  const running = me.tasks.find(t => t.status === 'planned' && t.challenge_started_at);
  if (!running) return false;
  task = running; tempts.calm ||= !joking(); mood(tempts.calm ? 'calm' : 'beg'); runChallenge();
  return true;
}
showMute(); mood('idle'); drawClock();
try {
  await reload();
  if (!resume()) { mood(joking() ? 'idle' : 'calm'); show('today'); }
} catch (e) { panel.innerHTML = `<h1>Aunty isn't answering</h1><p class="lead">${esc(e.message)}</p><button type="button" data-retry>Try again</button>`; }
