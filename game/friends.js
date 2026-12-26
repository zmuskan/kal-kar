// Friends in the same city: their characters, what they say, what they are working on, and their voices.
import { Character } from './character.js';
import { turnTo } from './physics.js';
import { el } from './panels.js';
export const POSES = [null, 'sit', 'type', 'squat', 'jack', 'stretch', 'walk', 'cheer'];
const WHY = { bad_name: 'Choose another name.', no_group: 'No group has that code. Check it with your friend.', full: 'That group already has eight people.', slow_down: 'Too fast. Wait a few seconds.', not_sent: 'Kal Kar won\u2019t send that one.', offline: 'Playing together needs the real server. It doesn\u2019t work on this preview page.', lost: 'The connection dropped. Join again with the same code.' };
const COLOURS = ['#d9a24f', '#7fb0c9', '#c98aa0', '#9db46f', '#b79ad0', '#d98a63', '#7cc0a4', '#cfc6a0'];
export const colourOf = id => COLOURS[(id - 1) % 8];
const wave = new Float32Array(256); for (let i = 0; i < 256; i++) { const m = Math.max(-1, Math.min(1, (i - 128) / 127)); wave[i] = Math.sign(m) * (Math.exp(Math.abs(m) * Math.log(256)) - 1) / 255; }

export class Friends {
  constructor(scene, bubbles, { detail, on }) { Object.assign(this, { scene, bubbles, detail, on }); this.all = new Map(); this.code = null; this.log = []; this.sent = 0; this.busy = false; this.mic = false; this.volume = .9; }
  get count() { return this.all.size; }
  sits(s) { for (const f of this.all.values()) if (Math.hypot(f.to[0] - s.x, f.to[2] - s.z) < .35) return true; return false; }
  working(room) { return [...this.all.values()].filter(f => f.doing && this.roomOf(f.to[0], f.to[2]) === room); }
  dots() { return [...this.all.values()].map(f => ({ x: f.to[0], z: f.to[2], colour: colourOf(f.id), name: f.name })); }
  join(name, look, code) {
    return new Promise((ok, no) => {
      let ws; try { ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/friends`); } catch { return no(new Error(WHY.offline)); } ws.binaryType = 'arraybuffer'; this.name = name; let open = false;
      ws.onopen = () => { open = true; ws.send(JSON.stringify({ t: 'join', name, look, code: code || undefined })); }; ws.onerror = () => { if (!open) no(new Error(WHY.offline)); };
      ws.onclose = () => { if (this.ws !== ws) return no(new Error(WHY.lost)); const old = this.code; this.#clear(); this.#back(name, look, old); };
      ws.onmessage = e => { if (typeof e.data !== 'string') return this.#sound(new Uint8Array(e.data)); const b = JSON.parse(e.data); if (b.t === 'no') { if (this.ws !== ws) { no(new Error(WHY[b.why] || WHY.lost)); ws.close(); } else this.on.note?.(WHY[b.why]); return; } if (b.t === 'in') { this.ws = ws; this.code = b.code; this.id = b.you; for (const w of b.all) this.#add(w); this.on.change?.(); return ok(b.code); } this.#hear(b); };
    });
  }
  // The line dropped without anyone leaving: try the same group again a few times before giving up.
  async #back(name, look, code) {
    this.on.note?.('The connection dropped. Joining your friends again\u2026'); for (const s of [1, 2, 4, 8, 15]) { await new Promise(r => setTimeout(r, s * 1000)); if (this.code) return; try { await this.join(name, look, code); this.on.note?.('You\u2019re back with your friends.'); return; } catch (e) { if (e.message === WHY.no_group || e.message === WHY.full) break; } } this.on.lost?.(WHY.lost);
  }
  leave() { const ws = this.ws; this.ws = null; ws?.close(); this.#clear(); }
  #clear() { this.ws = null; this.code = null; this.mute(); for (const f of [...this.all.values()]) this.#drop(f); this.log = []; this.on.change?.(); }
  #drop(f) { this.all.delete(f.id); f.gone = true; if (f.body) this.scene.remove(f.body.group); this.bubbles.drop(`f${f.id}`); }
  #add(w) { const f = { ...w, to: w.at, p: { x: w.at[0], y: w.at[1], z: w.at[2] }, turn: w.at[3], speed: 0, t: Math.random() * 9, loud: 0 }; this.all.set(w.id, f); f.body = new Character(w.look, { detail: this.detail }); f.body.ready.then(() => { if (!f.gone) this.scene.add(f.body.group); }); return f; }
  #hear(b) {
    if (b.t === 'new') { const f = this.#add(b.who); this.on.note?.(`${f.name} is here.`); return this.on.change?.(); } if (b.t === 'care') return this.on.care?.(); if (b.t === 'say') { const mine = b.id === this.id, name = mine ? this.name : this.all.get(b.id)?.name; if (!name) return; if (this.all.get(b.id)?.quiet) return; this.log.push([name, b.text, b.id]); this.log.splice(0, this.log.length - 40); this.bubbles.say(mine ? 'me' : `f${b.id}`, b.text); return this.on.chat?.(); }
    const f = this.all.get(b.id); if (!f) return; if (b.t === 'gone') { this.#drop(f); this.on.note?.(`${f.name} has left.`); this.on.change?.(); } else if (b.t === 'at') { f.to = b.p; f.fresh = 0; } else if (b.t === 'look') f.body.dress(b.look); else if (b.t === 'mic') { f.mic = b.on; this.on.change?.(); } else if (b.t === 'doing') { f.doing = b.doing; f.ends = b.ends; this.on.change?.(); }
  }
  send(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o)); }
  say(text) { this.send({ t: 'say', text }); }
  update(dt, t, player, camera, now) {
    if (this.ws && now - this.sent > 90) { const pose = Math.max(0, POSES.indexOf(player.pose || null)), p = [+player.p.x.toFixed(2), +player.p.y.toFixed(2), +player.p.z.toFixed(2), +player.turn.toFixed(2), +(player.moved || 0).toFixed(2), pose, player.seat?.y ?? 0], key = p.join(); if (key !== this.key || now - this.sent > 2000) { this.key = key; this.sent = now; this.send({ t: 'at', p }); } }
    for (const f of this.all.values()) {
      f.t += dt; f.fresh = (f.fresh || 0) + dt; const [x, y, z, turn, speed, pose, seat] = f.to, ahead = Math.min(.15, f.fresh) * speed, X = x + Math.sin(turn) * ahead, Z = z + Math.cos(turn) * ahead, d = Math.hypot(X - f.p.x, Z - f.p.z); const k = d > 6 ? 1 : 1 - Math.exp(-dt * 9); f.p.x += (X - f.p.x) * k; f.p.y += (y - f.p.y) * k; f.p.z += (Z - f.p.z) * k; const turned = turnTo(f.turn, turn) * k; f.turn += turned; f.speed += (speed - f.speed) * Math.min(1, dt * 10);
      const g = f.body.group; g.position.set(f.p.x, f.p.y, f.p.z); g.rotation.y = f.turn; const far = Math.hypot(f.p.x - player.p.x, f.p.z - player.p.z); g.visible = far < 80 && Math.hypot(f.p.x - camera.x, f.p.z - camera.z) > .6; this.bubbles.put(`f${f.id}`, g.visible ? f : null, f.name + (f.loud > .02 ? ' \u25CF' : ''), colourOf(f.id)); if (!g.visible) continue;
      const name = POSES[pose], at = turnTo(f.turn, Math.atan2(player.p.x - f.p.x, player.p.z - f.p.z)); f.loud *= Math.exp(-dt * 6); f.body.update(dt, f.t, { speed: name === 'walk' ? 1.5 : f.speed, turning: turned / Math.max(dt, .001), pose: name === 'walk' ? null : name, seat: seat || .45, talking: f.loud > .02, loud: Math.min(1, f.loud * 6), lookAt: [far < 5 && Math.abs(at) < 1.4 && name !== 'type' ? at : 0, 0] });
    }
  }
  // Voice goes through the game's own server, so friends never see each other's address, and it works on any network.
  async talk() {
    if (this.mic) return this.mute(); if (!navigator.mediaDevices || !globalThis.AudioWorkletNode) throw new Error('This browser can\u2019t send voice. Type instead.'); let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch { throw new Error('Allow the microphone, or type instead.'); }
    if (!this.ws) { s.getTracks().forEach(t => t.stop()); return; } const c = this.#audio(); if (!this.module) this.module = c.audioWorklet.addModule('mic.js'); await this.module; this.stream = s; const src = this.src = c.createMediaStreamSource(s), node = this.node = new AudioWorkletNode(c, 'mic', { numberOfOutputs: 0 }); let hold = 0;
    node.port.onmessage = e => { if (e.data.loud > .012) hold = 5; if (hold-- > 0 && this.ws?.readyState === 1 && this.ws.bufferedAmount < 30_000) this.ws.send(e.data.data); }; src.connect(node); this.mic = true; this.send({ t: 'mic', on: true }); this.on.change?.();
  }
  mute() { if (!this.mic) return; this.mic = false; this.src?.disconnect(); this.node?.port.close(); this.stream?.getTracks().forEach(t => t.stop()); this.send({ t: 'mic', on: false }); this.on.change?.(); }
  // Friends' voices use the same audio and the same voice slider as Zoya's.
  #audio() { this.sound.open(); return this.sound.ctx; }
  #sound(b) {
    const f = this.all.get(b[0]); if (!f || f.quiet) return; const c = this.#audio(), n = b.length - 1, a = c.createBuffer(1, n, 8000), d = a.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) { d[i] = wave[b[i + 1]]; p += d[i] * d[i]; } f.loud = Math.max(f.loud, Math.sqrt(p / n)); f.heard = (f.heard || 0) + 1;
    const s = c.createBufferSource(); s.buffer = a; if (!f.gain) { f.gain = c.createGain(); f.gain.connect(this.sound.bus.voice); f.gain.gain.value = 1.5; } s.connect(f.gain); const now = c.currentTime; if (!f.next || f.next < now + .02 || f.next > now + .8) f.next = now + .16; s.start(f.next); f.next += n / 8000;
  }
}

// Names and words above people's heads.
export class Bubbles {
  constructor(root) { this.root = root; this.all = new Map(); }
  #get(id) { let b = this.all.get(id); if (!b) { const say = el('p'), tag = el('b'), box = el('div', { className: 'bubble' }, say, tag); this.root.append(box); say.hidden = true; b = { box, say, tag, until: 0 }; this.all.set(id, b); } return b; }
  say(id, text, seconds = Math.min(9, 3 + text.length * .06)) { const b = this.#get(id); b.say.textContent = text; b.say.hidden = false; b.until = performance.now() + seconds * 1000; }
  put(id, who, name = '', colour = '') { if (!who && !this.all.has(id)) return; const b = this.#get(id); b.who = who; if (b.name !== name) { b.name = name; b.tag.textContent = name; } b.tag.style.color = colour; }
  drop(id) { this.all.get(id)?.box.remove(); this.all.delete(id); }
  update(camera, v) { const now = performance.now(); for (const [id, b] of this.all) { if (b.until && now > b.until) { b.until = 0; b.say.hidden = true; if (!b.name) { this.drop(id); continue; } } if (!b.who || (!b.name && !b.until)) { b.box.hidden = true; continue; } const p = b.who.p; v.set(p.x, p.y + (b.who.low ? 1.45 : 1.86), p.z).project(camera); const off = v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.2; b.box.hidden = off; if (!off) b.box.style.transform = `translate(${Math.min(innerWidth - b.box.offsetWidth / 2 - 8, Math.max(b.box.offsetWidth / 2 + 8, (v.x + 1) / 2 * innerWidth)).toFixed(1)}px, ${((1 - v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -100%)`; } }
}

// Making or joining a group, the chat, and who is here.
export function friendsPanel(root, friends, { name, look, link, keep, done }) {
  const panel = el('section', { className: 'panel side wide', role: 'dialog', 'aria-label': 'Friends' }), problem = el('p', { className: 'problem', role: 'alert' }), body = el('div', { className: 'rows' }), close = () => { panel.remove(); friends.on.change = friends.on.chat = null; keep.redraw(); done(); };
  const go = async code => { const n = who.value.trim(); if (!n) { problem.textContent = 'Write the name your friends will see.'; return who.focus(); } problem.textContent = 'Joining…'; try { await friends.join(n, look(), code); keep.name(n); problem.textContent = ''; draw(); } catch (x) { problem.textContent = x.message; } }, who = el('input', { type: 'text', maxLength: 20, value: name || '', placeholder: 'Your name', autocomplete: 'off' }); who.setAttribute('aria-label', 'Your name');
  const draw = () => {
    body.textContent = ''; if (!friends.code) { const code = el('input', { type: 'text', maxLength: 7, value: link || '', placeholder: 'Code', autocomplete: 'off', autocapitalize: 'characters' }); code.setAttribute('aria-label', 'Group code'); body.append(el('p', { className: 'soft', textContent: 'Walk, study and work out in the same city. Up to eight people.' }), el('label', { className: 'field' }, el('span', { textContent: 'Name' }), who), el('label', { className: 'field' }, el('span', { textContent: 'Friend\u2019s code' }), code), el('div', { className: 'ends' }, el('button', { type: 'button', className: link ? 'main' : '', textContent: 'Join them', onclick: () => code.value.trim() ? go(code.value.trim()) : (problem.textContent = 'Type the code your friend sent you.') }), el('button', { type: 'button', className: link ? '' : 'main', textContent: 'Start a group', onclick: () => go() })), el('p', { className: 'soft', textContent: 'Only people with the code can join. Share it with people you know. Messages and voice are not saved. Your goals, missions and talks with Zoya stay private.' })); return; }
    const url = `${location.origin}${location.pathname}?with=${friends.code}`, log = el('div', { className: 'log', role: 'log' }), text = el('input', { type: 'text', maxLength: 200, placeholder: 'Message', autocomplete: 'off' }); text.setAttribute('aria-label', 'Message to your group'); const fill = () => { log.textContent = ''; for (const [n, t, id] of friends.log) { const b = el('b', { textContent: n }); b.style.color = id === friends.id ? '' : colourOf(id); log.append(el('p', {}, b, ` ${t}`)); } log.scrollTop = 1e6; }; friends.on.chat = fill;
    body.append(el('p', {}, 'Group code ', el('b', { className: 'code', textContent: friends.code })), el('div', { className: 'pair' }, el('button', { type: 'button', textContent: 'Copy invite link', onclick: async e => { try { await navigator.clipboard.writeText(url); e.target.textContent = 'Copied'; } catch { problem.textContent = url; } } }), el('button', { type: 'button', className: friends.mic ? 'main' : '', textContent: friends.mic ? 'Mute my mic' : 'Talk with voice', onclick: async () => { try { await friends.talk(); draw(); } catch (x) { problem.textContent = x.message; } } })),
      el('label', { className: 'field switch' }, el('span', { textContent: 'Show friends the name of my mission' }), el('input', { type: 'checkbox', checked: keep.shares(), onchange: e => keep.share(e.target.checked) })), el('ul', { className: 'who' }, el('li', {}, el('b', { textContent: `${friends.name} (you)` }), el('span', { className: 'soft', textContent: friends.mic ? 'Mic on' : 'Mic off' })), ...[...friends.all.values()].map(f => { const b = el('b', { textContent: f.name }); b.style.color = colourOf(f.id); return el('li', {}, b, el('span', { className: 'soft', textContent: f.doing || (f.mic ? 'Mic on' : 'In the city') }), el('button', { type: 'button', textContent: 'Go to', onclick: () => { close(); keep.goTo(f); } }), el('button', { type: 'button', textContent: f.quiet ? 'Unmute' : 'Mute', onclick: () => { f.quiet = !f.quiet; draw(); } })); })), log, el('form', { className: 'ask', onsubmit: e => { e.preventDefault(); if (text.value.trim()) friends.say(text.value.trim()); text.value = ''; } }, text, el('button', { type: 'submit', textContent: 'Send' }))); fill();
  };
  friends.on.change = () => panel.isConnected && draw(); draw(); const ends = el('div', { className: 'ends' }, el('button', { type: 'button', textContent: 'Leave the group', onclick: () => { friends.leave(); draw(); } }), el('button', { type: 'button', textContent: 'Close', onclick: () => close() })); panel.append(el('h2', { textContent: 'Friends' }), body, problem, ends); const esc = e => { if (!panel.isConnected) return removeEventListener('keydown', esc); if (e.key === 'Escape') { removeEventListener('keydown', esc); close(); } }; addEventListener('keydown', esc); root.append(panel); (friends.code ? panel.querySelector('.ask input') : who).focus({ preventScroll: true });
}
