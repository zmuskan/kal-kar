// Doing ordinary things: goes to where a thing is, does it for a while, and is left a little better for it.
import { ACTIVITIES, activity, choicesAt, tagsOf, drift, feed, lowest, NEEDS, START_NEEDS } from './activities.js';
import { choices, dish } from './daily.js';

export class Life {
  // ctx: player, chase, fixtures, city, sound, root, busy(on), tell(text), room(), calm, saved, save(o), veil(on, text), people()
  constructor(ctx) { Object.assign(this, ctx); const s = this.saved.life || {}; this.needs = drift(s.needs || START_NEEDS, s.at ? (Date.now() - s.at) / 1000 : 0); this.have = s.have && typeof s.have === 'object' ? s.have : {}; this.now = null; this.said = 0; }
  keep() { this.save({ life: { needs: this.needs, have: this.have, at: Date.now() } }); }
  options(anchor, room = this.room()) { return choicesAt(tagsOf(anchor, room === 'flat' && anchor.desk && anchor !== this.city.homeDesk ? 'dining' : anchor === this.city.homeDesk ? 'desk' : room), this.have); }
  // At a fixture: one thing to do starts at once, several are offered.
  use(anchor) { const list = this.options(anchor); if (!list.length) return false; if (list.length === 1) return this.start(list[0].id, anchor); this.#offer('What do you need?', list, anchor); return true; }
  // In a seat you already have.
  seat(anchor, up) { const list = this.options(anchor).slice(0, 5); this.#offer('What now?', list, anchor, [['Get up', () => { this.busy(false); up(); }]]); }
  #offer(title, list, anchor, more = []) { this.busy(true); const low = lowest(this.needs), sorted = low ? [...list].sort((a, b) => (b.gives?.[low] || 0) - (a.gives?.[low] || 0)) : list; choices(this.root, title, low ? `${NEEDS[low].low}?` : 'Take your time.', [...sorted.map(a => [a.label, () => { this.busy(false); this.start(a.id, anchor); }]), ...more], () => this.busy(false)); }

  start(id, anchor) {
    const a = activity(id), p = this.player; if (!a || p.held) return false; if (this.now) this.stop(); const fresh = p.seat !== anchor; if (fresh) p.sit(anchor, a.pose || (anchor.kind === 'stand' ? 'use' : 'sit')); else if (a.pose) p.sit(anchor, a.pose);
    if (a.pose === 'walk') { p.p.x = anchor.x; p.p.z = anchor.z; p.p.y = anchor.floor || 0; } this.now = { a, anchor, t: 0, going: false }; p.held = !a.open; p.interact = 0; if (anchor.shut) this.fixtures.shut = anchor.shut; this.before = { yaw: this.chase.yaw, pitch: this.chase.pitch, dist: this.chase.dist };
    if (fresh || anchor.kind === 'stand') { this.chase.yaw = (anchor.edge?.turn ?? anchor.turn) + (anchor.kind === 'stand' ? .75 : 2.4); this.chase.pitch = .16; this.chase.dist = 2.6; } return true;
  }
  // Ends whatever is going on. Walking away does this too, and costs nothing.
  stop() { const n = this.now; if (!n) return; this.now = null; const p = this.player; p.hold = null; p.held = false; if (n.a.id === 'dine') { delete this.have.order; this.cleared?.(); } this.fixtures.run(n.a.runs === 'washer' ? null : n.a.runs, false); this.fixtures.run('fridge', false); if (this.fixtures.shut === n.anchor.shut) this.fixtures.shut = null; if (n.veiled) this.veil(false); if (n.plate) this.fixtures.plate(null); this.chase.dist = 3.9; }
  #finish() {
    const n = this.now, a = n.a, seat = n.anchor.kind !== 'stand' && !a.veil && a.pose !== 'lie'; this.needs = feed(this.needs, a.gives); if (a.needs) delete this.have[a.needs]; if (a.leaves) this.have[a.leaves] = a.dish || true; this.keep(); this.stop(); this.finished = a.id; if (!seat) this.player.stand(); else if (a.pose) this.player.sit(n.anchor, 'sit'); this.tell(a.done);
  }
  update(dt) {
    this.age = (this.age || 0) + dt; if (this.age > 5) { this.needs = drift(this.needs, this.age); this.age = 0; if ((this.kept = (this.kept || 0) + 5) >= 60) { this.kept = 0; this.keep(); } }
    const n = this.now, p = this.player; if (!n) return; if (p.seat !== n.anchor) return this.stop(); if (p.perch ? !p.perch.settled : n.a.pose !== 'walk') return;
    if (!n.going) { n.going = true; p.hold = n.a.hands || null; this.fixtures.run(n.a.runs, true); if (n.anchor.id === 'fridge') this.fixtures.run('fridge', true); if (n.a.sound) this.sound.fx(n.a.sound); if (n.a.veil) { n.veiled = true; this.veil(true, n.a.veil); } if (n.a.id === 'eat' && n.anchor.desk) { n.plate = true; const kind = this.have.meal; this.fixtures.plate(k => dish(k, kind === true ? 'thali' : kind), n.anchor.desk); } }
    n.t += dt; if (n.a.sound && !n.a.veil && n.t - (n.heard || 0) > 3 && n.t < n.a.seconds - 1.5) { n.heard = n.t; this.sound.fx(n.a.sound); } if (n.t >= n.a.seconds) this.#finish();
  }
  low() { return lowest(this.needs); }
  feel(gives = {}) { this.needs = feed(this.needs, gives); }
}
export { ACTIVITIES };
