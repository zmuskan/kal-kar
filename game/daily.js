// The things people put off, done for real: study, work, chores, exercise, sleep. You sit down, the clock runs, you pack up.
import * as THREE from 'three';
import { api } from './api.js';
import { el } from './panels.js';
import { Kit } from './kit.js';
import { Board, ROOMS, laptop } from './rooms.js';
import { PLACE } from './rules.js';
import { OFFERS } from './starters.js';
import { HOME, HOME_START } from './home.js';

const poseOf = title => /squat/i.test(title) ? 'squat' : /jack/i.test(title) ? 'jack' : /walk|run|treadmill/i.test(title) ? 'walk' : 'stretch', TIMES = [5, 10, 15, 25, 45];
const escape = (panel, close) => { const f = e => { if (!panel.isConnected) return removeEventListener('keydown', f); if (e.key === 'Escape') { removeEventListener('keydown', f); close(); } }; addEventListener('keydown', f); };
const chime = volume => { try { const c = new AudioContext(), t = c.currentTime; [523, 659, 784].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .22); g.gain.linearRampToValueAtTime(.16 * volume, t + i * .22 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .22 + 1.2); o.connect(g).connect(c.destination); o.start(t + i * .22); o.stop(t + i * .22 + 1.3); }); setTimeout(() => c.close(), 2600); } catch { /* the message on screen is enough */ } };

// A place offers a few small things. One tap starts one; the time is a button, not a question.
let turnOf = 0;
function offerPanel(root, { ask, list, missions, begin, done }) {
  const problem = el('p', { className: 'problem', role: 'alert' }), text = el('input', { type: 'text', maxLength: 90, placeholder: 'Something else', autocomplete: 'off' }), close = () => { panel.remove(); done(); }; text.setAttribute('aria-label', 'Something else'); let minutes = 10;
  const go = p => async () => { try { const ok = await begin(p); if (ok !== false) panel.remove(); } catch (x) { problem.textContent = x.message; } }, time = el('button', { type: 'button', textContent: '10 min', onclick: () => { minutes = TIMES[(TIMES.indexOf(minutes) + 1) % TIMES.length]; time.textContent = `${minutes} min`; } }); time.setAttribute('aria-label', 'Change the time');
  const from = turnOf++ * 3 % list.length, few = [...list.slice(from), ...list.slice(0, from)].slice(0, Math.max(2, 4 - missions.length)), row = (title, mins, p) => el('button', { type: 'button', className: 'choice', onclick: go(p) }, el('span', { textContent: title }), el('i', { textContent: `${mins} min` }));
  const panel = el('form', { className: 'panel low', onsubmit: e => { e.preventDefault(); if (text.value.trim()) go({ title: text.value.trim(), minutes })(); } }, el('h2', { textContent: ask }), ...missions.map(m => row(m.title, m.minutes, { mission: m })), ...few.map(([title, m]) => row(title, m, { title, minutes: m })), el('div', { className: 'ask' }, text, time, el('button', { type: 'submit', textContent: 'Go' })), problem, el('button', { type: 'button', className: 'quiet', textContent: 'Not now', onclick: close })); escape(panel, close); root.append(panel); panel.querySelector('.choice').focus({ preventScroll: true });
}
export const choices = (root, title, text, buttons, done) => { const close = () => { panel.remove(); done?.(); }, panel = el('section', { className: 'panel low', role: 'dialog' }, el('h2', { textContent: title }), el('p', { textContent: text }), el('div', { className: 'ends wrap' }, ...buttons.map(([t, f, main]) => el('button', { type: 'button', className: main ? 'main' : '', textContent: t, onclick: () => { panel.remove(); f ? f() : done?.(); } })))); escape(panel, close); root.append(panel); panel.querySelector('button').focus({ preventScroll: true }); return panel; };

const FOOD = { dhaba: [['Masala dosa', 'dosa'], ['Thali', 'thali'], ['Poha', 'bowl'], ['Rajma chawal', 'thali'], ['Filter coffee', 'cup'], ['Lassi', 'cup']] };
function dish(k, kind) { if (kind === 'cup') { k.turned('metal', 0, 0, 0, [[.001, 0], [.055, 0], [.06, .01], [.034, .012], [.04, .085], [.036, .085], [.001, .07]], '#a9a59a', 14); k.turned('trim', 0, .072, 0, [[.001, .002], [.036, 0]], '#8a5a34', 14); return; } if (kind === 'bowl') { k.turned('metal', 0, 0, 0, [[.001, 0], [.06, 0], [.1, .05], [.095, .05], [.001, .02]], '#a9a59a', 16); k.turned('trim', 0, .035, 0, [[.001, .03], [.05, .024], [.09, 0]], '#d0a848', 16); return; } k.turned('metal', 0, 0, 0, [[.001, 0], [.17, 0], [.185, .016], [.18, .016], [.165, .005], [.001, .005]], '#b3afa4', 28); if (kind === 'dosa') { k.within(-.01, .035, .01, .5, () => k.geo('trim', new THREE.CylinderGeometry(.032, .032, .31, 14).rotateZ(Math.PI / 2), '#c58a45')); k.turned('trim', .09, .006, -.08, [[.001, .02], [.03, .02], [.035, .03], [.028, 0]], '#e4dccd', 12); return; } [['#c98a3c', 0], ['#7a4a2b', 1.2], ['#6f7a42', 2.4], ['#e4dccd', 3.6]].forEach(([c, a]) => { k.turned('metal', Math.cos(a) * .11, .006, Math.sin(a) * .11, [[.001, 0], [.034, 0], [.04, .03], [.036, .03], [.001, .02]], '#a9a59a', 12); k.turned('trim', Math.cos(a) * .11, .028, Math.sin(a) * .11, [[.001, .004], [.034, 0]], c, 12); }); k.turned('trim', 0, .008, 0, [[.001, .025], [.04, .018], [.055, 0]], '#efe6d2', 14); }

export class Daily {
  constructor(ctx) {
    Object.assign(this, ctx); this.extra = {}; this.kitGroup = draw => { const k = new Kit(), g = new THREE.Group(); draw(k); for (const m of k.build(this.mats, g)) m.castShadow = false; this.scene.add(g); return g; };
    this.laptops = new Map(); this.boards = Object.fromEntries(Object.entries(this.city.boards).map(([id, at]) => [id, new Board(this.scene, at)])); for (const q of this.crowd.list) if (q.type) this.#open(q.mine);
  }
  #open(seat) { if (!seat?.desk || this.laptops.has(seat)) return; const g = this.kitGroup(k => laptop(k)); g.position.set(seat.desk.x, seat.desk.y, seat.desk.z); g.rotation.y = seat.turn + Math.PI; this.laptops.set(seat, g); }
  #shut(seat) { const g = this.laptops.get(seat); if (g) { this.scene.remove(g); this.laptops.delete(seat); } }
  free(id) { const r = ROOMS[id] || HOME; return this.city.seats.filter(s => s !== this.seat && Math.abs(s.x - r.x) < 12 && !this.crowd.taken.has(s) && !this.friends.sits(s)); }
  get room() { return this.where(); }

  // The mission that is waiting to be started in this place, if there is one.
  waiting(place = this.room || 'park') { return this.life().missions.findLast(m => m.place === place && ['accepted', 'paused'].includes(m.status)); }
  // Sit down first. If this is where your next move is, it starts; otherwise the place offers something small.
  sit(seat) { this.player.sit(seat); this.player.interact = 0; if (seat.desk && ROOMS[this.room]?.kind === 'desk') this.ask(this.room, seat); }
  seatNear(id) { const list = this.free(id).filter(s => s.desk), p = this.player.p; return list.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; }
  async ask(offer, seat) {
    const o = OFFERS[offer], place = o.place || offer; if (this.current()) { if (seat) { this.seat = seat; this.#settle(); } return; } const m = offer === place && this.waiting(place); if (m) { try { await this.begin({ mission: m }, place, seat); } catch (x) { this.tell(x.message); } return; }
    this.busy(true); offerPanel(this.root, { ask: o.ask, list: o.list, missions: this.life().missions.filter(x => x.place === place && x.status === 'postponed').slice(-1), done: () => { this.busy(false); if (this.player.seat) this.player.stand(); }, begin: async p => { const ok = await this.begin(p, place, seat); this.busy(false); return ok; } });
  }
  // Starts the clock on a mission, wherever you are. At a desk the laptop opens; at the gym you begin to move.
  async begin(p, place = p.mission?.place, seat = null) {
    let w; if (p.mission) { if (p.mission.status === 'proposed') await api('PATCH', `/api/missions/${p.mission.id}`, { to: 'accepted' }); w = await api('PATCH', `/api/missions/${p.mission.id}`, { to: 'active' }); } else w = await api('POST', '/api/quick', { title: p.title, minutes: p.minutes, district: PLACE[place], place }); if (w.mode === 'care') { this.root.lastElementChild?.remove(); this.care(); return false; } this.set(w); const m = this.current();
    if (!seat && this.room === place && ROOMS[place]?.kind === 'desk') seat = this.player.seat || this.seatNear(place); if (!seat && this.room === 'flat' && place === 'flat') seat = this.city.seats.find(s => Math.hypot(s.x - HOME.x, s.z - HOME.z) < 6); this.seat = seat; this.pose = place === 'gym' && this.room === 'gym' ? poseOf(m.title) : null; this.#settle(); this.tell(m.first_step ? `Next move: ${m.first_step}.` : this.pose ? 'Move with your character. Stop if anything hurts.' : 'Your time has started. Do the real thing now.');
  }
  #settle() {
    const p = this.player; if (this.pose) { const g = ROOMS.gym, walk = this.pose === 'walk', m = this.city.mats[2]; this.at = walk ? { x: g.x - g.w / 2 + 1.42, z: 1.0, turn: Math.PI / 2, y: 0 } : { x: m.x, z: m.z, turn: m.turn, y: 0 }; p.sit(this.at, this.pose); p.p.y = walk ? .18 : .02; p.held = true; this.chase.yaw = this.at.turn + 2.5; this.chase.pitch = .08; this.chase.dist = 4; return; }
    if (!this.seat) return; p.sit(this.seat, 'type'); p.held = true; this.#open(this.seat); this.friends.busy = true; this.chase.dist = 2.7; this.chase.pitch = .3; this.chase.yaw = this.seat.turn + .35;
    // Zoya takes the nearest free desk and gets on with her own work.
    const s = this.seatNear(this.room); if (s && s !== this.seat) { this.zoyaSits(s); this.#open(s); this.zoyaSeat = s; }
  }
  // Everything goes back in the bag.
  pack() { const was = this.seat || this.pose; this.#shut(this.seat); if (this.zoyaSeat) { this.#shut(this.zoyaSeat); this.zoyaSits(null); this.zoyaSeat = null; } this.seat = this.pose = null; this.friends.busy = false; this.player.stand(); this.chase.dist = 3.9; this.chase.pitch = .16; return was; }
  // Said once an outcome is recorded and everything is put away. Zoya's own words replace the plain ones when they arrive.
  after(m, to, was, remark) {
    if (!was || !this.room) return false; this.busy(true); const shown = choices(this.root, to === 'completed' ? 'That\u2019s done.' : 'That counts.', to === 'completed' ? `${m.title}. Recorded.` : `You worked on ${m.title}. The rest will keep.`, [['What\u2019s next?', () => { this.busy(false); this.talk(); }, true], ['Stay a while', null], ...(this.room === 'flat' ? [] : [['Go home', () => { this.busy(false); this.go(HOME_START); }]])], () => this.busy(false)); remark?.then(r => { if (r?.say && shown.isConnected) shown.querySelector('p').textContent = `Zoya: ${r.say}`; }); return true;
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
