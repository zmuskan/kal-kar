// The people of the city. Some have a place of their own; the others walk from one thing to the next.
import { Character } from './character.js';
import { seeded } from './kit.js';
import { ROOMS } from './rooms.js';
import { slide, turnTo } from './physics.js';
import { carry } from './carry.js';
const L = (body, skin, hair, hairColour, top, topColour, bottom, bottomColour, shoes = 'loafers', shoeColour = 'charcoal', extras = []) => ({ body, skin, hair, hairColour, top, topColour, bottom, bottomColour, shoes, shoeColour, extras });
const C = ROOMS.class.x, W = ROOMS.cowork.x, G = ROOMS.gym.x, D = ROOMS.dhaba.x;
// Short lines written for this city. They are passing remarks; only Zoya holds a conversation.
export const PEOPLE = [
  { name: 'Raju', look: L('b', 'cocoa', 'crop', 'black', 'kurta', 'cream', 'chinos', 'stone'), at: [7.75, 36, -Math.PI / 2], says: ['Ek cutting, garam garam.', 'Kaam khatam karke aao, chai free nahi hai par mood free hai.', 'Aaj bhi deadline? Do cutting lagegi.'], hold: 'serve' },
  { name: 'Farida', look: L('a', 'wheat', 'bun', 'black', 'kurta', 'plum', 'chinos', 'cream', 'loafers', 'ochre', ['dupatta', 'earrings']), at: [5.6, 36.9, Math.PI * .75], says: ['I came for one chai. That was forty minutes ago.', 'Pehle chai, phir assignment. Is baar pakka.'], talk: 1, hold: 'sip' },
  { name: 'Imran', look: L('b', 'honey', 'swept', 'espresso', 'tee', 'olive', 'jeans', 'navy', 'sneakers', 'cream'), at: [5.3, 35.2, Math.PI * .25], says: ['Laptop khola tha. Phir band kar diya.', 'Study hall mein baith ke ho jaata hai, ghar pe nahi.'], talk: 2, hold: 'sip' },
  { name: 'Shanta tai', look: L('a', 'bronze', 'ponytail', 'ash', 'kurta', 'rust', 'chinos', 'plum'), at: [-6.55, 70, Math.PI / 2], says: ['Bhindi taazi hai. Tum bhi taaza ho jao, subah utho.', 'Tamatar teen din se sasta hai. Le jao, khud pakao.'] },
  { name: 'Ramesh', look: L('b', 'cocoa', 'crop', 'ash', 'shirt', 'slate', 'chinos', 'charcoal', 'boots', 'charcoal', ['cap']), at: [-7.35, 53, Math.PI / 2], says: ['Der raat tak jaagna band karo. Gate pe sab dikhta hai.', 'Good evening. Lift theek hai aaj.'], hold: 'sweep' },
  { name: 'Salim', look: L('b', 'bronze', 'curls', 'black', 'tee', 'sand', 'chinos', 'olive'), at: [4.75, 31, -2.2], says: ['Library? Park? Baitho, meter se chalenge.', 'Traffic nahi hai aaj. Bahana bhi nahi hai.'], hold: 'sip' },
  { name: 'Pooja', look: L('a', 'bronze', 'long', 'espresso', 'shirt', 'sage', 'skirt', 'rust', 'sneakers', 'cream', ['watch']), at: [40.1, 6.7, Math.PI], says: ['Ek plate aur, phir workout.', 'Teekha zyada, please.'], talk: 1, hold: 'eat' },
  { name: 'Gopal', look: L('b', 'cocoa', 'swept', 'black', 'kurta', 'sand', 'chinos', 'stone'), at: [42.3, 5.6, -Math.PI / 2], says: ['Ek plate pani puri, ek mission. Fair deal.', 'Aur ek? Bas aakhri.'], hold: 'serve' },
  // Work rooms: people who are already at it
  { name: 'Ananya', look: L('a', 'honey', 'ponytail', 'black', 'kurta', 'ochre', 'jeans', 'navy', 'sneakers', 'cream', ['glasses']), seat: [C, 1], type: 1, does: 'Chemistry notes', mins: 25, says: ['Shh. Eleven minutes left on my timer.', 'I hate this chapter too. We go together.'] },
  { name: 'Dev', look: L('b', 'wheat', 'textured', 'chestnut', 'hoodie', 'slate', 'joggers', 'charcoal', 'sneakers', 'rust', ['headphones']), seat: [C, 6], type: 1, does: 'Lab report', mins: 45, says: ['Three lines written. It counts.', 'Phone bag mein hai. Pehli baar.'] },
  { name: 'Meher', look: L('a', 'wheat', 'bob', 'wine', 'tee', 'cream', 'jeans', 'charcoal', 'boots', 'rust', ['earrings']), seat: [C, 8], type: 1, does: 'Mock test', mins: 45, says: ['Mock test. Pray for me, silently.'] },
  { name: 'Arjun', look: L('b', 'bronze', 'crop', 'black', 'jacket', 'olive', 'chinos', 'sand'), seat: [W, 2], type: 1, does: 'Job applications', mins: 25, says: ['Application number four. The first one took a week to start.'] },
  { name: 'Nisha', look: L('a', 'cocoa', 'curls', 'black', 'jacket', 'stone', 'jeans', 'navy', 'boots', 'charcoal', ['glasses']), seat: [W, 5], type: 1, does: 'Inbox to zero', mins: 15, says: ['Reply to the scary email first. Then breathe.'] },
  { name: 'Kabir', look: L('b', 'honey', 'swept', 'ash', 'kurta', 'navy', 'jeans', 'charcoal', 'sneakers', 'stone'), seat: [W, 11], type: 1, does: 'Invoices', mins: 25, says: ['Invoices. The most avoided file on this laptop.'] },
  { name: 'Tara', look: L('a', 'bronze', 'ponytail', 'espresso', 'tee', 'rust', 'joggers', 'charcoal', 'sneakers', 'cream'), at: [G - 3.6, -1.6, Math.PI], pose: 'jack', says: ['Five minutes. That was the whole deal.', 'Came for five. Staying for ten.'] },
  { name: 'Vikram', look: L('b', 'cocoa', 'buzz', 'black', 'tee', 'charcoal', 'joggers', 'olive', 'sneakers', 'cream', ['watch']), at: [G + 2.55, -1.6, Math.PI], hold: 'lift', says: ['Form first. Numbers later.', 'Shoes pehen lo, aadha kaam ho gaya.'] },
  { name: 'Bittu', look: L('b', 'honey', 'textured', 'black', 'kurta', 'rust', 'chinos', 'cream'), at: [D - .9, -3.3, 0], says: ['Aaj ki thali: dal, bhindi, do roti.', 'Baitho. Khana aa raha hai.'], hold: 'serve' },
  { name: 'Lata', look: L('a', 'honey', 'long', 'ash', 'kurta', 'sage', 'chinos', 'stone', 'loafers', 'rust', ['earrings']), seat: [D, 0], says: ['Bill baad mein, pehle khana.'], talk: 1, hold: 'eat' }, { name: 'Joseph', look: L('b', 'bronze', 'swept', 'ash', 'jacket', 'navy', 'chinos', 'sand', 'loafers', 'rust', ['glasses']), seat: [D, 1], says: ['We come every Saturday. No phones on the table.'], talk: 2, hold: 'eat' },
  { name: 'Sana', look: L('a', 'honey', 'braid', 'black', 'shirt', 'sage', 'jeans', 'navy', 'loafers', 'rust', ['glasses']), seat: [C, 3], hold: 'read', says: ['Do page padhe. Phone ghar pe hai.', 'I read the ending first. Then I had a reason to start.'] },
  // Walkers
  { name: 'Riya', look: L('a', 'wheat', 'braid', 'chestnut', 'jacket', 'sage', 'jeans', 'navy', 'sneakers', 'cream', ['backpack']), walk: 1.45, says: ['Library ja rahi hoon. Actually ja rahi hoon.'], rests: 'read' }, { name: 'Harpreet', look: L('b', 'wheat', 'swept', 'black', 'tee', 'navy', 'jeans', 'charcoal', 'sneakers', 'cream'), walk: 1.6, says: ['Evening walk. Doctor nahi, main khud bola.'], rests: 'sip' },
  { name: 'Sunita', look: L('a', 'cocoa', 'bun', 'ash', 'kurta', 'ochre', 'chinos', 'rust', 'loafers', 'cream', ['dupatta']), walk: 1.15, says: ['Sabzi leni thi. Yaad bhi tha!'], hold: 'bag' }, { name: 'Zaid', look: L('b', 'honey', 'textured', 'chestnut', 'hoodie', 'plum', 'joggers', 'charcoal', 'sneakers', 'stone', ['headphones']), walk: 1.5, says: ['Kal se. Matlab, aaj se.'], calls: 1, rests: 'phone' },
  { name: 'Leela', look: L('a', 'deep', 'bob', 'black', 'kurta', 'slate', 'jeans', 'charcoal', 'sneakers', 'cream', ['earrings']), walk: 1.35, says: ['I walk home the long way when I finish something.'], rests: 'read' }, { name: 'Omkar', look: L('b', 'cocoa', 'crop', 'espresso', 'jacket', 'sand', 'chinos', 'olive', 'boots', 'rust', ['backpack']), walk: 1.55, says: ['Teen assignment, ek raat. Mat karna aisa.'], calls: 1, rests: 'sip' },
];
const STOPS = [[-6.6, 36, -1.57], [6.2, 30.5, 1.57], [-6.6, 67, -1.57], [6.6, 58.5, 1.57], [-10.5, 14.5, 0], [9, -14.5, 3], [14.8, -3, 1.2], [-14.5, 4, -1.5], [6.6, -46, 1.57], [-6.5, -56, -1.57], [-6.2, -72, -1.57], [6.4, -85, 1.57], [-46, 6.4, 0], [-58, -6.4, 3.1], [-73, 5, -1.57], [47, 0, 1.57], [58, 4, 1.2], [70, 12.5, 3.1], [71, -13, 0], [87, 2, 1.57]].map(([x, z, turn]) => ({ x, z, turn }));

// What two people say when they stop for each other. Anyone near enough can overhear.
export const CHATS = [['Form bhar diya?', 'Khola toh hai. Aadha.'], ['You look awake today.', 'Slept at eleven. Try it.'], ['Kahan bhaage ja rahe ho?', 'Library. Is baar sach mein.'], ['Gym chal rahe ho?', 'Paanch minute. Bas paanch.'], ['Did you call them back?', 'I did. It took two minutes. I avoided it for a week.'], ['Chai?', 'Pehle ek kaam, phir chai.'], ['How is the report going?', 'It has a title now.'], ['Ghar pe sab theek?', 'Sab theek. Tum batao.']];
const SHOP = { Raju: [['Ek cutting dena.', 'Abhi lo. Garam hai.']], 'Shanta tai': [['Aadha kilo tamatar.', 'Dhaniya free mein le jao.']], Ramesh: [['Parcel aaya kya?', 'Aaya hai. Table pe rakha hai.']], Gopal: [['Ek plate, kam teekha.', 'Kam teekha matlab kitna?']] };

export class Crowd {
  constructor(scene, city, ways, ground, { high, calm, zoya, seed = Date.now() % 99991 + 3 }) {
    Object.assign(this, { scene, ways, ground, high, calm, solids: city.solids.filter(b => b.x0 < 150) }); // the ways are a coarse grid, so the real edges are kept too
    for (const s of STOPS) for (let r = 0; !ways.open(s.x, s.z) && r < 40; r++) { s.x += Math.sin(r * 2.4) * .12 * r; s.z += Math.cos(r * 2.4) * .12 * r; } this.rnd = seeded(seed); this.list = []; const taken = this.taken = new Set();
    const seats = x => city.seats.filter(s => Math.abs(s.x - x) < 12), chosen = high ? PEOPLE : PEOPLE.filter((p, i) => !p.walk || i % 2);
    for (const p of chosen) { const q = { ...p, said: 0, turn: 0, speed: 0, spin: 0, t: this.rnd() * 60, p: { x: 0, y: 0, z: 0 }, mine: null }; if (p.seat) { q.mine = seats(p.seat[0])[p.seat[1]]; taken.add(q.mine); q.p = { x: q.mine.x, y: 0, z: q.mine.z }; q.turn = q.mine.turn; q.pose = p.type ? 'type' : 'sit'; q.ends = p.mins * 60 * (.25 + this.rnd() * .7); } else if (p.at) { q.p = { x: p.at[0], y: ground(p.at[0], p.at[1]), z: p.at[1] }; q.turn = q.home = p.at[2]; } else { const s = STOPS[Math.floor(this.rnd() * STOPS.length)]; q.p = { x: s.x, y: ground(s.x, s.z), z: s.z }; q.wait = this.rnd() * 4; } this.list.push(q); }
    // Zoya has her own evening too. `off` means she is with you and this leaves her alone.
    const s = STOPS[0]; this.zoya = { name: 'Zoya', zoya: true, says: [], said: 0, walk: 1.4, body: zoya, ok: true, turn: 0, speed: 0, spin: 0, t: 3, wait: 6, p: { x: s.x, y: ground(s.x, s.z), z: s.z } }; this.list.push(this.zoya);
    // Benches in the open that can be walked up to, and people who stand somewhere and can be visited.
    this.benches = city.seats.filter(s => s.x < 150).map(s => ({ s, x: s.x + Math.sin(s.turn) * .8, z: s.z + Math.cos(s.turn) * .8 })).filter(b => ways.open(b.x, b.z));
    // A stall's own counter is in the way, so a customer stands at the first clear spot beyond it.
    this.hosts = this.list.filter(q => SHOP[q.name]).map(q => { for (const d of [1.25, 1.6, 1.95, 2.3, 2.65]) for (const a of [0, .35, -.35, .7, -.7]) { const x = q.p.x + Math.sin(q.turn + a) * d, z = q.p.z + Math.cos(q.turn + a) * d; if (ways.open(x, z)) return { q, x, z }; } return null; }).filter(Boolean);
  }
  // Bodies are made one at a time, nearest first, so that nothing stutters.
  #make(you) { let best = null, d = 42; for (const q of this.list) if (!q.body) { const e = Math.hypot(q.p.x - you.x, q.p.z - you.z); if (e < d) { d = e; best = q; } } if (!best) return; const c = best.body = new Character(best.look, { detail: .3 }); c.group.visible = false; c.ready.then(() => { this.scene.add(c.group); best.ok = true; }); for (const m of c.meshes) if (m.material.side === 1 || !m.castShadow) best.line = [...(best.line || []), m]; }
  near(p, r = 1.7) { let best = null; for (const q of this.list) { if (!q.ok) continue; const d = Math.hypot(q.p.x - p.x, q.p.z - p.z); if (d < r) { r = d; best = q; } } return best; }
  // Gets up from a bench, back to the spot they sat down from.
  rise(q, now) { if (!q.back) return; q.resting = 0; if (!now) return; q.p.x = q.back.x; q.p.z = q.back.z; this.taken.delete(q.mine); q.mine = q.back = q.pose = null; q.wait = 1; }
  // Two people stop, face each other and take turns. `lines` is what they say first.
  #meet(a, b, lines) { const long = 7 + this.rnd() * 6; for (const [q, o, i] of [[a, b, 0], [b, a, 1]]) { q.chat = { with: o, left: long, turn: i, lines, said: false }; q.free = 50 + this.rnd() * 40; } }
  #chatting(q, dt) {
    const c = q.chat; c.left -= dt; c.t = (c.t || 0) + dt; const mine = Math.floor(c.t / 2.6) % 2 === c.turn; if (mine) q.speaking = q.t + .1; if (mine && !c.said) { c.said = true; this.overheard?.(q, c.lines[c.turn]); }
    if (c.left < 0) { q.chat = null; q.wait = Math.max(q.wait || 0, .4 + this.rnd()); }
  }
  // Zoya sets off for a place of her own accord.
  send(to) { const q = this.zoya; this.rise(q, true); q.chat = null; q.path = this.ways.find(q.p, to); q.step = 1; q.end = { x: to.x, z: to.z, turn: to.turn || 0 }; q.met = 2; q.wait = 1; }
  // A passing word. Everyone goes through all their lines before repeating one.
  speak(q, you) { const s = q.says[q.said++ % q.says.length]; q.hush = 3.5; if (!q.mine && !(q.pose)) q.look = you; return s; }
  update(dt, t, you, camera) {
    if ((this.next = (this.next ?? .5) - dt) <= 0) { this.next = you.x > 300 ? .03 : .12; this.#make(you); }
    // Now and then two walkers who pass close by know each other.
    if ((this.seek = (this.seek ?? 2) - dt) <= 0) { this.seek = 1; const out = this.list.filter(q => q.walk && !q.off && !q.chat && !q.mine && !(q.hush > 0) && !(q.free > 0) && !(q.zoya && q.met)); for (const a of out) for (const b of out) if (a !== b && !a.chat && !b.chat && Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) < 2.2) this.#meet(a, b, CHATS[Math.floor(this.rnd() * CHATS.length)]); }
    for (const q of this.list) {
      if (q.off) { if (q.back) this.rise(q, true); q.chat = null; continue; } q.free = Math.max(0, (q.free || 0) - dt); q.waving = Math.max(0, (q.waving || 0) - dt); if (q.chat) this.#chatting(q, dt); q.t += dt; q.cheer = Math.max(0, (q.cheer || 0) - dt); q.hush = Math.max(0, (q.hush || 0) - dt); if (q.type && (q.ends -= dt) < 0) q.ends = q.mins * 60;
      const d = Math.hypot(q.p.x - you.x, q.p.z - you.z), seen = d < 60; if (q.walk && you.x < 300) this.#walk(q, dt, you); if (!q.ok) continue; const g = q.body.group; g.visible = seen && (!camera || Math.hypot(q.p.x - camera.x, q.p.z - camera.z) > 1.25); if (!g.visible) continue;
      if (!q.walk && !q.mine && !q.pose) { const c = q.chat?.with.p, face = q.hush > 0 ? Math.atan2(you.x - q.p.x, you.z - q.p.z) : c ? Math.atan2(c.x - q.p.x, c.z - q.p.z) : q.home; q.spin = turnTo(q.turn, face) * Math.min(1, dt * 5); q.turn += q.spin; q.spin /= Math.max(dt, .001); }
      g.position.set(q.p.x, q.p.y, q.p.z); g.rotation.y = q.turn; for (const m of q.line || []) m.visible = d < 9; const hold = q.waving > 0 ? 'wave' : q.cheer > 0 ? null : q.back ? q.pose === 'sit' ? q.rests || null : null : q.chat && q.hold !== 'bag' ? null : q.calls && !q.chat && Math.sin(q.t * .06 + q.walk * 40) > .1 ? 'phone' : q.hold || null; if (d < 24) carry(q.body, hold); const shade = d < (this.high ? 18 : 7); if (shade !== q.shade) { q.shade = shade; for (const m of q.body.meshes) if (!q.line?.includes(m)) m.castShadow = shade; } q.skip = ((q.skip || 0) + 1) % (d > 30 ? 4 : d > 16 ? 2 : 1); q.left = (q.left || 0) + dt; if (q.skip) continue;
      const at = turnTo(q.turn, Math.atan2(you.x - q.p.x, you.z - q.p.z)), care = q.hush > 0 || (d < 3.5 && Math.sin(q.t * .5) > .3); q.body.update(Math.min(.1, q.left), q.t, { speed: q.speed, turning: q.spin, talking: (q.hush > 0 && !q.zoya) || q.speaking > q.t || (hold === 'phone' && Math.sin(q.t * .9) > .2) || (q.talk && Math.sin(q.t * .7 + q.talk * 3) > .25), pose: q.cheer > 0 ? 'cheer' : this.calm && q.pose !== 'type' && q.pose !== 'sit' ? null : q.pose || null, hold, chair: q.mine, lookAt: [care && Math.abs(at) < 1.6 ? at : 0, 0] }); q.left = 0;
    }
  }
  #walk(q, dt, you) {
    // On a bench: sits for a while, then gets up the way they came. A friend on the same bench is someone to talk to.
    if (q.back) {
      q.speed = 0; q.resting -= dt; if (q.zoya && Math.hypot(you.x - q.p.x, you.z - q.p.z) < 2.6) q.resting = Math.min(q.resting, 0); const down = q.resting > 0, to = down ? q.mine : q.back, k = 1 - Math.exp(-dt * 5), f = turnTo(q.turn, q.mine.turn); q.turn += f * k; if (down && Math.abs(f) > .9) return; q.p.x += (to.x - q.p.x) * k; q.p.z += (to.z - q.p.z) * k; const left = Math.hypot(to.x - q.p.x, to.z - q.p.z); q.pose = down && left < .55 ? 'sit' : null; if (!down && left < .06) this.rise(q, true); return;
    }
    // Zoya notices you coming, stops, and turns to you. She waits a little, then gets on with her evening.
    if (q.zoya) { const d = Math.hypot(you.x - q.p.x, you.z - q.p.z); if (d > 7) q.met = 0; else if (d < 3.4 && q.met !== 2) { if (!q.met) { q.met = 1; q.stay = 9; q.waving = 1.7; q.chat = null; this.noticed?.(q); } if ((q.stay -= dt) < 0) q.met = 2; else { q.hush = Math.max(q.hush, .1); } } }
    const stop = r => Math.hypot(you.x - q.p.x, you.z - q.p.z) < r && Math.abs(turnTo(q.turn, Math.atan2(you.x - q.p.x, you.z - q.p.z))) < .9; let want = 0;
    if (q.hush > 0) { const f = turnTo(q.turn, Math.atan2(you.x - q.p.x, you.z - q.p.z)); q.turn += f * Math.min(1, dt * 5); }
    else if (q.chat) { const o = q.chat.with.p; q.turn += turnTo(q.turn, Math.atan2(o.x - q.p.x, o.z - q.p.z)) * Math.min(1, dt * 4); }
    else if (q.path) { const n = q.path[q.step]; if (Math.hypot(n.x - q.p.x, n.z - q.p.z) < (Math.hypot(n.x - you.x, n.z - you.z) < .9 ? 1.4 : .5)) { q.tries = 0; if (++q.step >= q.path.length) { q.path = null; q.wait = 3 + this.rnd() * 9; const b = q.bench, h = q.host; q.bench = q.host = null; if (b && !this.taken.has(b.s) && Math.hypot(b.s.x - you.x, b.s.z - you.z) > .8) { this.taken.add(b.s); q.mine = b.s; q.back = { x: q.p.x, z: q.p.z }; q.resting = 14 + this.rnd() * 26; q.path = null; return; } if (h && !h.chat && !(h.hush > 0)) { const l = SHOP[h.name]; this.#meet(q, h, l[Math.floor(this.rnd() * l.length)]); return; } } } else { 
      // Someone standing in the way is waited for, and after a moment walked round, on whichever side is open.
      const you2 = Math.atan2(you.x - q.p.x, you.z - q.p.z); if (stop(1.1) && !(q.round > 0) && (q.blocked = (q.blocked || 0) + dt) > 1.2) { q.blocked = 0; q.round = 3; q.tries = (q.tries || 0) + 1; const free = s => this.ways.open(q.p.x + Math.sin(you2 + s * 1.3) * 1.1, q.p.z + Math.cos(you2 + s * 1.3) * 1.1); q.way = free(1) ? 1 : free(-1) ? -1 : 1; }
      q.round = Math.max(0, (q.round || 0) - dt); if (q.tries > 3) { q.tries = 0; q.path = null; q.wait = .5; } // no room to pass: go somewhere else
      want = q.round ? q.walk * .7 : stop(1.1) ? 0 : q.walk; const past = q.round && Math.hypot(you.x - q.p.x, you.z - q.p.z) < 1.3 && Math.abs(turnTo(Math.atan2(n.x - q.p.x, n.z - q.p.z), you2)) < 1.4; const f = turnTo(q.turn, past ? you2 + q.way * 1.45 : Math.atan2(n.x - q.p.x, n.z - q.p.z)); q.spin = f * 4; q.turn += f * Math.min(1, dt * 4); if (Math.abs(f) > 1) want *= .3; } }
    else if ((q.wait -= dt) < 0) { let s = STOPS[Math.floor(this.rnd() * STOPS.length)]; q.bench = q.host = null; const what = this.rnd(), close = l => l.filter(b => Math.hypot(b.x - q.p.x, b.z - q.p.z) < 45), some = l => l[Math.floor(this.rnd() * l.length)];
      if (what < .38) { const b = some(close(this.benches).filter(b => !this.taken.has(b.s))); if (b) { q.bench = b; s = { x: b.x, z: b.z, turn: b.s.turn }; } } else if (what < .6 && !q.zoya) { const h = some(close(this.hosts)); if (h) { q.host = h.q; s = { x: h.x, z: h.z, turn: Math.atan2(h.q.p.x - h.x, h.q.p.z - h.z) }; } }
      q.path = this.ways.find(q.p, s); q.step = 1; q.end = s; if (!q.path || q.path.length < 2) { q.path = null; q.wait = 1; } }
    else if (q.end) q.turn += turnTo(q.turn, q.end.turn) * Math.min(1, dt * 3);
    if (want && (q.stuck = 0) === 0) for (const o of this.list) if (o !== q && o.walk && Math.hypot(o.p.x - q.p.x, o.p.z - q.p.z) < .8) { const a = Math.atan2(o.p.x - q.p.x, o.p.z - q.p.z); if (Math.abs(turnTo(q.turn, a)) < 1.2) q.turn -= dt * 1.6; }
    // The path keeps to clear squares; between them only real edges stop anyone. Someone held against one for a moment picks a new place to go.
    q.speed += Math.max(-4 * dt, Math.min(3 * dt, want - q.speed)); if (q.speed < .02) { q.speed = 0; q.spin *= .8; } const x = q.p.x + Math.sin(q.turn) * q.speed * dt, z = q.p.z + Math.cos(q.turn) * q.speed * dt; { const ox = q.p.x, oz = q.p.z; slide(q.p, x - ox, z - oz, .24, Math.hypot(you.x - ox, you.z - oz) < 1.5 ? [...this.solids, { x0: you.x - .25, x1: you.x + .25, z0: you.z - .25, z1: you.z + .25, y0: q.p.y, y1: q.p.y + 1.7, round: true }] : this.solids, q.p.y); q.held = want > .5 && Math.hypot(q.p.x - ox, q.p.z - oz) < q.speed * dt * .25 ? (q.held || 0) + dt : 0; if (q.held > 1.5) { q.held = 0; q.path = null; q.wait = .5; } }
    q.p.y += (this.ground(q.p.x, q.p.z) - q.p.y) * Math.min(1, dt * 10);
  }
}

// Autos and scooters that drive on the left, go round the square, and stop for anyone in front of them.
const LANE = .85, R = 20.5;
const LOOP = (() => { const out = [], arm = (t, far) => { const s = Math.sin(t), c = Math.cos(t), w = (x, z) => out.push([x * c + z * s, -x * s + z * c]); w(R, R); w(R * .6, R); w(3, R); w(LANE, 24); w(LANE, 30); for (let z = 40; z < far; z += 10) w(LANE, z); w(LANE, far); w(LANE * .75, far + 1.4); w(0, far + 2); w(-LANE * .75, far + 1.4); w(-LANE, far); for (let z = far - 10; z > 30; z -= 10) w(-LANE, z); w(-LANE, 27); w(-LANE - 1.4, 22.4); w(-5, R); w(-R * .7, R); }; arm(0, 86); arm(-Math.PI / 2, 66); arm(Math.PI, 86); arm(Math.PI / 2, 39); return out; })();
export class Traffic {
  constructor(scene, models, solids) { const at = [0]; LOOP.forEach((p, i) => { const n = LOOP[(i + 1) % LOOP.length]; at.push(at[i] + Math.hypot(n[0] - p[0], n[1] - p[1])); }); this.at = at; this.long = at.at(-1); this.cars = models.map((m, i) => { scene.add(m.group); const box = { x0: 0, x1: 0, z0: 0, z1: 0, y0: 0, y1: 1.6 }; solids.push(box); return { ...m, box, s: this.long * (i + .3) / models.length, v: 0, turn: null }; }); }
  #point(s) { s = (s % this.long + this.long) % this.long; let i = 1; while (this.at[i] < s) i++; const a = LOOP[i - 1], b = LOOP[i % LOOP.length], u = (s - this.at[i - 1]) / (this.at[i] - this.at[i - 1]); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }
  update(dt, t, people, show) {
    for (const c of this.cars) { const [x, z] = this.#point(c.s), [u, v] = this.#point(c.s + 1.6), [m, n] = this.#point(c.s + 5), turn = Math.atan2(u - x, v - z), bend = Math.abs(turnTo(turn, Math.atan2(m - u, n - v))); c.turn = c.turn === null ? turn : c.turn + turnTo(c.turn, turn) * Math.min(1, dt * 7); let want = bend > .4 ? 2.2 : c.fast;
      const block = (px, pz, w) => { const dx = px - x, dz = pz - z, f = dx * Math.sin(c.turn) + dz * Math.cos(c.turn), side = Math.abs(dx * Math.cos(c.turn) - dz * Math.sin(c.turn)); if (f > 0 && f < 2.6 + c.v * 1.1 && side < w) want = f < 2.9 ? 0 : Math.min(want, 1.2); }; for (const p of people) block(p.x, p.z, 1.35); for (const o of this.cars) if (o !== c) block(o.x ?? 1e4, o.z ?? 1e4, .8);
      c.v += Math.max(-9 * dt, Math.min(2.2 * dt, want - c.v)); c.s += Math.max(0, c.v) * dt; c.x = x; c.z = z; const g = c.group; g.visible = show; g.position.set(x, Math.sin(t * 31) * .004 * Math.min(1, c.v), z); g.rotation.set(0, c.turn, Math.sin(t * 2.1 + c.s) * .008); const w = Math.abs(Math.sin(c.turn)) * c.len + Math.abs(Math.cos(c.turn)) * c.wide, d = Math.abs(Math.cos(c.turn)) * c.len + Math.abs(Math.sin(c.turn)) * c.wide; Object.assign(c.box, { x0: x - w, x1: x + w, z0: z - d, z1: z + d }); if (c.rider) { c.rider.group.visible = show; c.rider.update(dt, t, { pose: 'sit', chair: { y: c.sits, kind: 'ride' } }); } }
  }
}
