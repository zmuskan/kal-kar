// The things people put off, done for real: study, work, chores, exercise, sleep. You sit down, the clock runs, you pack up.
import * as THREE from 'three';
import { api } from './api.js';
import { el } from './panels.js';
import { Kit } from './kit.js';
import { Board, ROOMS, laptop, enter } from './rooms.js';
import { HOME, HOME_START } from './home.js';

export const IDEAS = {
  learn: ['Assignment', 'Revision', 'Read a chapter', 'Practice questions', 'Lab report', 'Watch the lecture'], work: ['Reply to emails', 'Job applications', 'Update my CV', 'Presentation', 'Portfolio', 'Invoices'],
  home: ['Laundry', 'Wash the dishes', 'Clean my room', 'Pay the bills', 'Call home', 'Paperwork'], gym: ['Stretching', 'Squats', 'Jumping jacks', 'Walk'],
};
const POSE = { Stretching: 'stretch', Squats: 'squat', 'Jumping jacks': 'jack', Walk: 'walk' }, TIMES = [5, 10, 15, 25, 45];
const escape = (panel, close) => { const f = e => { if (!panel.isConnected) return removeEventListener('keydown', f); if (e.key === 'Escape') { removeEventListener('keydown', f); close(); } }; addEventListener('keydown', f); };
const chime = volume => { try { const c = new AudioContext(), t = c.currentTime; [523, 659, 784].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .22); g.gain.linearRampToValueAtTime(.16 * volume, t + i * .22 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .22 + 1.2); o.connect(g).connect(c.destination); o.start(t + i * .22); o.stop(t + i * .22 + 1.3); }); setTimeout(() => c.close(), 2600); } catch { /* the message on screen is enough */ } };

function startPanel(root, { title, area, missions, begin, done }) {
  const gym = area === 'gym', text = el('input', { type: 'text', maxLength: 90, placeholder: gym ? 'Or something else' : 'Or in your words' }), problem = el('p', { className: 'problem', role: 'alert' }), close = () => { panel.remove(); done(); }; text.setAttribute('aria-label', 'What you will do'); let pick = null, minutes = gym ? 5 : 25;
  const group = (items, choose, first) => { const wrap = el('div', { className: 'words picks' }), all = items.map(([label, value]) => el('button', { type: 'button', textContent: label, onclick: e => { all.forEach(b => b.setAttribute('aria-pressed', b === e.target)); choose(value); } })); all.forEach((b, i) => b.setAttribute('aria-pressed', items[i][1] === first)); wrap.append(...all); wrap.clear = () => all.forEach(b => b.setAttribute('aria-pressed', false)); return wrap; };
  const time = group(TIMES.map(n => [`${n} min`, n]), n => { minutes = n; }, minutes), ideas = group([...missions.map(m => [m.title, { mission: m }]), ...IDEAS[area].map(t => [t, { title: t }])], v => { pick = v; text.value = ''; if (v.mission) { minutes = v.mission.minutes; [...time.children].forEach(b => b.setAttribute('aria-pressed', b.textContent === `${minutes} min`)); } }); text.oninput = () => { pick = null; ideas.clear(); };
  const panel = el('form', { className: 'panel centre one', onsubmit: async e => { e.preventDefault(); const p = pick || (text.value.trim() && { title: text.value.trim() }); if (!p) { problem.textContent = 'Choose one thing first.'; return; } try { const ok = await begin(p, minutes); if (ok !== false) panel.remove(); } catch (x) { problem.textContent = x.message; } } }, el('h2', { textContent: title }), ideas, text, el('h3', { textContent: 'For how long?' }), time, ...(gym ? [el('p', { className: 'soft', textContent: 'Go at your own pace, and stop if anything hurts.' })] : []), problem, el('div', { className: 'ends' }, el('button', { type: 'submit', className: 'main', textContent: gym ? 'Start moving' : 'Start' }), el('button', { type: 'button', textContent: 'Not yet', onclick: close }))); escape(panel, close); root.append(panel); ideas.querySelector('button').focus({ preventScroll: true });
}
const choices = (root, title, text, buttons, done) => { const close = () => { panel.remove(); done?.(); }, panel = el('section', { className: 'panel centre one', role: 'dialog' }, el('h2', { textContent: title }), el('p', { textContent: text }), el('div', { className: 'ends wrap' }, ...buttons.map(([t, f, main]) => el('button', { type: 'button', className: main ? 'main' : '', textContent: t, onclick: () => { panel.remove(); f ? f() : done?.(); } })))); escape(panel, close); root.append(panel); panel.querySelector('button').focus({ preventScroll: true }); return panel; };

const FOOD = { dhaba: [['Masala dosa', 'dosa'], ['Thali', 'thali'], ['Poha', 'bowl'], ['Rajma chawal', 'thali'], ['Filter coffee', 'cup'], ['Lassi', 'cup']] };
function dish(k, kind) { if (kind === 'cup') { k.turned('metal', 0, 0, 0, [[.001, 0], [.055, 0], [.06, .01], [.034, .012], [.04, .085], [.036, .085], [.001, .07]], '#a9a59a', 14); k.turned('trim', 0, .072, 0, [[.001, .002], [.036, 0]], '#8a5a34', 14); return; } if (kind === 'bowl') { k.turned('metal', 0, 0, 0, [[.001, 0], [.06, 0], [.1, .05], [.095, .05], [.001, .02]], '#a9a59a', 16); k.turned('trim', 0, .035, 0, [[.001, .03], [.05, .024], [.09, 0]], '#d0a848', 16); return; } k.turned('metal', 0, 0, 0, [[.001, 0], [.17, 0], [.185, .016], [.18, .016], [.165, .005], [.001, .005]], '#b3afa4', 28); if (kind === 'dosa') { k.within(-.01, .035, .01, .5, () => k.geo('trim', new THREE.CylinderGeometry(.032, .032, .31, 14).rotateZ(Math.PI / 2), '#c58a45')); k.turned('trim', .09, .006, -.08, [[.001, .02], [.03, .02], [.035, .03], [.028, 0]], '#e4dccd', 12); return; } [['#c98a3c', 0], ['#7a4a2b', 1.2], ['#6f7a42', 2.4], ['#e4dccd', 3.6]].forEach(([c, a]) => { k.turned('metal', Math.cos(a) * .11, .006, Math.sin(a) * .11, [[.001, 0], [.034, 0], [.04, .03], [.036, .03], [.001, .02]], '#a9a59a', 12); k.turned('trim', Math.cos(a) * .11, .028, Math.sin(a) * .11, [[.001, .004], [.034, 0]], c, 12); }); k.turned('trim', 0, .008, 0, [[.001, .025], [.04, .018], [.055, 0]], '#efe6d2', 14); }

export class Daily {
  constructor(ctx) {
    Object.assign(this, ctx); this.extra = {}; this.kitGroup = draw => { const k = new Kit(), g = new THREE.Group(); draw(k); for (const m of k.build(this.mats, g)) m.castShadow = false; this.scene.add(g); return g; };
    this.laptops = new Map(); this.boards = Object.fromEntries(Object.entries(this.city.boards).map(([id, at]) => [id, new Board(this.scene, at)])); for (const q of this.crowd.list) if (q.type) this.#open(q.mine);
  }
  #open(seat) { if (!seat?.desk || this.laptops.has(seat)) return; const g = this.kitGroup(k => laptop(k)); g.position.set(seat.desk.x, seat.desk.y, seat.desk.z); g.rotation.y = seat.turn + Math.PI; this.laptops.set(seat, g); }
  #shut(seat) { const g = this.laptops.get(seat); if (g) { this.scene.remove(g); this.laptops.delete(seat); } }
  free(id) { const r = ROOMS[id]; return this.city.seats.filter(s => s !== this.seat && Math.abs(s.x - r.x) < 12 && !this.crowd.taken.has(s) && !this.friends.sits(s)); }
  get room() { return this.where(); }

  // Sit down first, then say what you came to do.
  sit(seat) { this.player.sit(seat); this.player.interact = 0; if (seat.desk && ROOMS[this.room]?.kind === 'desk') this.ask(ROOMS[this.room].area, seat); }
  seatNear(id) { const list = this.free(id).filter(s => s.desk), p = this.player.p; return list.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; }
  ask(area, seat) {
    if (this.current()) { if (seat) { this.seat = seat; this.#settle(); } return; } this.busy(true); const kind = area === 'gym' ? 'home' : area, open = area === 'gym' ? [] : this.life().missions.filter(m => m.district === kind && ['proposed', 'accepted', 'paused', 'postponed'].includes(m.status)).slice(0, 4);
    startPanel(this.root, { title: area === 'gym' ? 'What will you do?' : 'What are you here to do?', area, missions: open, done: () => { this.busy(false); if (this.player.seat) this.player.stand(); },
      begin: async (p, minutes) => { let w; if (p.mission) { if (p.mission.status === 'proposed') await api('PATCH', `/api/missions/${p.mission.id}`, { to: 'accepted' }); w = await api('PATCH', `/api/missions/${p.mission.id}`, { to: 'active' }); } else w = await api('POST', '/api/quick', { title: p.title, minutes, district: kind }); if (w.mode === 'care') { this.busy(false); this.root.lastElementChild?.remove(); this.care(); return false; } this.set(w); this.busy(false); this.seat = seat; this.pose = area === 'gym' ? POSE[p.title] || 'stretch' : null; this.#settle(); this.tell(area === 'gym' ? 'Move with your character. The clock is running.' : 'Do the real thing now. Your place here is kept.'); } });
  }
  #settle() {
    const p = this.player; if (this.pose) { const g = ROOMS.gym, walk = this.pose === 'walk', m = this.city.mats[2]; this.at = walk ? { x: g.x - g.w / 2 + 1.42, z: 1.0, turn: Math.PI / 2, y: 0 } : { x: m.x, z: m.z, turn: m.turn, y: 0 }; p.sit(this.at, this.pose); p.p.y = walk ? .18 : .02; p.held = true; this.chase.yaw = this.at.turn + 2.5; this.chase.pitch = .08; this.chase.dist = 4; return; }
    if (!this.seat) return; p.sit(this.seat, 'type'); p.held = true; this.#open(this.seat); this.friends.busy = true; this.chase.dist = 2.7; this.chase.pitch = .3; this.chase.yaw = this.seat.turn + .35;
    // Zoya takes the nearest free desk and gets on with her own work.
    const s = this.seatNear(this.room); if (s && s !== this.seat) { this.zoyaSits(s); this.#open(s); this.zoyaSeat = s; }
  }
  // Everything goes back in the bag.
  pack() { const was = this.seat || this.pose; this.#shut(this.seat); if (this.zoyaSeat) { this.#shut(this.zoyaSeat); this.zoyaSits(null); this.zoyaSeat = null; } this.seat = this.pose = null; this.friends.busy = false; this.player.stand(); this.chase.dist = 3.9; this.chase.pitch = .16; return was; }
  after(m, to) { // called once an outcome is recorded
    const was = this.pack(); if (!was || !['completed', 'paused'].includes(to) || this.room === 'flat' || !this.room) return; this.busy(true);
    choices(this.root, to === 'completed' ? 'Done. Laptop away.' : 'That counts.', to === 'completed' ? `${m.title} is finished and recorded.` : `What you did on ${m.title} is recorded. The rest will keep.`, [['Go home', () => { this.busy(false); this.go(HOME_START); }, true], ['Get some food', () => { this.busy(false); this.go(enter('dhaba')); }], ['Stay a while', null]], () => this.busy(false));
  }
  left(m) { return m.minutes * 60 + (this.extra[m.id] || 0) - m.seconds - (performance.now() - this.life().at) / 1000; }
  // When the time is up, ask how it went. Nothing is recorded until you answer.
  check() {
    const m = this.current(); if (!m || this.left(m) > 0 || this.rung === m.id || !this.input.on) return; this.rung = m.id; chime(this.settings.volume ?? .8); this.busy(true);
    choices(this.root, 'Time\u2019s up', `How did ${m.title} go?`, [['I finished', () => { this.busy(false); this.end('completed'); }, true], ['Did some of it', () => { this.busy(false); this.end('some'); }], ['10 more minutes', () => { this.extra[m.id] = (this.extra[m.id] || 0) + 600 - this.left(m); this.rung = null; this.busy(false); }]], () => { this.busy(false); });
  }

  eat() {
    this.busy(true); choices(this.root, 'What will you have?', 'It\u2019s on the house. Real food still needs a real kitchen.', FOOD.dhaba.map(([name, kind]) => [name, () => { this.busy(false); const s = this.player.seat || this.seatNear('dhaba'); if (!s) return this.tell('Every chair is taken. Try again in a minute.'); this.player.sit(s); if (this.plate) this.scene.remove(this.plate); this.plate = this.kitGroup(k => dish(k, kind)); this.plate.position.set(s.desk.x, s.desk.y + .005, s.desk.z); this.tell(`${name}. Eat slowly, then get back to it.`); }]), () => this.busy(false));
  }
  // Bed: the two times are yours to set, and getting up is recorded only near the time you chose.
  bed() {
    const w = this.life(), a = el('input', { type: 'time', value: w.sleep_at || '23:00', required: true }), b = el('input', { type: 'time', value: w.wake_at || '07:00', required: true }), problem = el('p', { className: 'problem', role: 'alert' }), close = () => { panel.remove(); this.busy(false); }, save = async () => { this.set({ ...await api('PATCH', '/api/world', { sleep_at: a.value, wake_at: b.value }), ok: undefined }, { sleep_at: a.value, wake_at: b.value }); };
    this.busy(true); const panel = el('form', { className: 'panel centre one', onsubmit: async e => { e.preventDefault(); try { await save(); panel.remove(); this.night(); } catch (x) { problem.textContent = x.message; } } }, el('h2', { textContent: 'Sleep and wake-up' }), el('label', { className: 'field' }, el('span', { textContent: 'In bed by' }), a), el('label', { className: 'field' }, el('span', { textContent: 'Wake up at' }), b), el('p', { className: 'soft', textContent: 'If you leave this page open, it rings at your wake-up time. It can\u2019t ring when it\u2019s closed, so set your phone alarm too.' }), problem, el('div', { className: 'ends wrap' }, el('button', { type: 'submit', className: 'main', textContent: 'Good night' }), ...(w.wake_at ? [el('button', { type: 'button', textContent: 'I\u2019m up', onclick: () => this.up(problem, close) })] : []), el('button', { type: 'button', textContent: 'Save times', onclick: async () => { try { await save(); close(); this.tell(`Saved. Wake-up is ${b.value}.`); } catch (x) { problem.textContent = x.message; } } }), el('button', { type: 'button', textContent: 'Close', onclick: close }))); escape(panel, close); this.root.append(panel); a.focus({ preventScroll: true });
  }
  async up(problem, close) { try { const w = await api('POST', '/api/up', {}); this.set(w); close(); this.tell(`Up on time. That\u2019s recorded.`); this.celebrate(w); } catch (x) { problem.textContent = x.message; } }
  night() {
    const at = this.life().wake_at, clock = el('b'), problem = el('p', { role: 'alert' }); let rang = false; const now = () => new Date().toTimeString().slice(0, 5), tick = () => { clock.textContent = now(); if (!rang && now() === at) { rang = true; let n = 0; this.ring = setInterval(() => { chime(1); if (++n > 20) clearInterval(this.ring); }, 3000); } }, close = () => { clearInterval(timer); clearInterval(this.ring); night.remove(); this.busy(false); }, timer = setInterval(tick, 1000);
    const night = el('section', { className: 'night', role: 'dialog', 'aria-label': 'Sleeping' }, clock, el('p', { textContent: `Wake-up is ${at}. Put the phone down.` }), problem, el('div', { className: 'ends' }, el('button', { type: 'button', textContent: 'I\u2019m up', onclick: () => this.up(problem, close) }), el('button', { type: 'button', textContent: 'Get out of bed', onclick: close }))); this.busy(true); document.body.append(night); tick(); night.querySelector('button').focus();
  }

  // Once a second: the board in the room you are in.
  boardRows(you) {
    const id = this.room; for (const [k, b] of Object.entries(this.boards)) b.mesh.visible = k === id; if (!this.boards[id]) return; const m = this.current(), f = s => s > 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : 'time up', here = this.crowd.list.filter(q => q.type && Math.abs(q.p.x - ROOMS[id].x) < 12);
    const rows = [...(m && this.seat ? [[you || 'You', m.title, f(this.left(m))]] : []), ...this.friends.working(id).map(p => [p.name, p.doing, f((p.ends - Date.now()) / 1000)]), ...here.map(q => [q.name, q.does, f(q.ends)])]; this.boards[id].show(m && this.seat ? 'Working now' : 'Working now. Take any empty desk.', rows);
  }
}
