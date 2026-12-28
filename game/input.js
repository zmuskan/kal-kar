// Keyboard, mouse, touch and gamepad, turned into one small set of wishes.
import { Action, thumb } from './action.js';
const KEYS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

// Phones send no click for a second finger, so while one thumb was walking, every button pressed with the other did nothing. Nor do
// they send one to a finger that rolls a little, or that a slow moment makes look like a long press. The game's own buttons
// therefore answer when the finger lifts, and the browser's click is kept back. In a panel, which scrolls, only a second finger
// is helped, and the rest is left to the browser. So are the buttons that answer by themselves (see action.js).
export function secondFinger(doc = document) {
  const at = new Map(), own = new Map(); let gave = null, when = -1e9; const button = e => { const b = e.target.closest?.('button'); return b && !('thumb' in b.dataset) ? b : null; }, bar = b => b?.closest('#top, #quick, #mute, #next, #now, #hollow-top');
  doc.addEventListener('touchstart', e => { const b = button(e); if (bar(b)) for (const t of e.changedTouches) own.set(t.identifier, [b, t.clientX, t.clientY]); }, { capture: true, passive: true });
  doc.addEventListener('touchcancel', e => { for (const t of e.changedTouches) own.delete(t.identifier); }, true);
  doc.addEventListener('touchend', e => { for (const t of e.changedTouches) { const [b, x, y] = own.get(t.identifier) || []; if (!own.delete(t.identifier)) continue; if (e.cancelable) e.preventDefault(); if (!b.disabled && Math.hypot(t.clientX - x, t.clientY - y) < 24) b.click(); } }, { capture: true, passive: false });
  doc.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !e.isPrimary && button(e) && !bar(button(e))) at.set(e.pointerId, [button(e), e.clientX, e.clientY]); }, true);
  doc.addEventListener('pointercancel', e => at.delete(e.pointerId), true);
  doc.addEventListener('pointerup', e => { const [b, x, y] = at.get(e.pointerId) || []; at.delete(e.pointerId); if (!b || b.disabled || Math.hypot(e.clientX - x, e.clientY - y) > 24) return; gave = b; when = performance.now(); b.click(); }, true);
  doc.addEventListener('click', e => { if (e.isTrusted && gave && button(e) === gave && performance.now() - when < 500) { gave = null; e.stopPropagation(); e.preventDefault(); } }, true); // should a browser send its own after all
}

export class Input {
  constructor(view, { stick, runButton, useButton, keys, prompt }) {
    const use = () => { if (this.on) this.used = true; }; // the only way to ask for the thing in reach, whatever was pressed
    this.caps = new Map([...keys.querySelectorAll('[data-key]')].map(b => [b.dataset.key, b]));
    this.down = new Set(); this.x = this.y = 0; this.run = false; this.used = false; this.turn = [0, 0]; this.wheel = 1; this.pad = { x: 0, y: 0 }; this.touch = false; this.on = true; this.steer = 0; this.runButton = runButton;
    const typing = e => e.target.closest?.('input,textarea,select,[contenteditable],dialog');
    addEventListener('keydown', e => { if (typing(e) || !this.on) return; if (KEYS[e.code]) { this.down.add(e.code); e.preventDefault(); } if (e.code.startsWith('Shift')) this.down.add('Shift'); if (e.code === 'KeyQ' || e.code === 'KeyR') { if (e.ctrlKey || e.metaKey) return; this.down.add(e.code); } if (e.code === 'KeyE' && !e.repeat) use(); });
    addEventListener('keyup', e => this.down.delete(e.code.startsWith('Shift') ? 'Shift' : e.code)); addEventListener('blur', () => this.release()); document.addEventListener('visibilitychange', () => this.release());
    // The same keys, drawn on screen. Hold one to move; Run stays on until you press it again.
    for (const [code, b] of this.caps) {
      if (code === 'Shift') { b.addEventListener('click', () => { this.run = !this.run; }); continue; } if (code === 'KeyE') { b.addEventListener('click', use); continue; }
      const up = () => this.down.delete(code); b.addEventListener('pointerdown', e => { if (!this.on) return; e.preventDefault(); b.setPointerCapture(e.pointerId); this.down.add(code); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up);
      b.addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); this.down.add(code); } }); b.addEventListener('keyup', e => { if (e.code === 'Enter' || e.code === 'Space') up(); }); b.addEventListener('blur', up);
    }
    // Drag to look. On a computer, a click also holds the mouse so you can look without dragging.
    const drag = this.drag = new Map();
    view.addEventListener('pointerdown', e => { if (!this.on) return; view.setPointerCapture(e.pointerId); drag.set(e.pointerId, [e.clientX, e.clientY]); this.touch = e.pointerType !== 'mouse'; });
    view.addEventListener('pointermove', e => { const s = e.pointerType === 'mouse' ? .0042 : .0062; if (document.pointerLockElement === view) { this.turn[0] += e.movementX * .0026; this.turn[1] += e.movementY * .0022; return; } const p = drag.get(e.pointerId); if (!p) return; if (drag.size > 1) { const [a, b] = [...drag.values()], before = Math.hypot(a[0] - b[0], a[1] - b[1]); p[0] = e.clientX; p[1] = e.clientY; const now = Math.hypot(a[0] - b[0], a[1] - b[1]); this.wheel *= before / Math.max(1, now); return; } this.turn[0] += (e.clientX - p[0]) * s; this.turn[1] += (e.clientY - p[1]) * s * .8; p[0] = e.clientX; p[1] = e.clientY; });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) view.addEventListener(n, e => drag.delete(e.pointerId));
    view.addEventListener('dblclick', () => this.on && !this.touch && view.requestPointerLock?.()?.catch?.(() => {})); view.addEventListener('wheel', e => { e.preventDefault(); this.wheel *= Math.exp(e.deltaY * .0011); }, { passive: false });
    // Thumb stick. A thumb that stayed down while you went through a door carries on when it next moves.
    let id = null; const knob = stick.firstElementChild, move = e => { const r = stick.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * .8), y = (e.clientY - r.top - R) / (R * .8); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.pad = { x, y: -y }; knob.style.transform = `translate(${x * R * .55}px,${y * R * .55}px)`; };
    stick.addEventListener('pointerdown', e => { if (!this.on || (id !== null && stick.hasPointerCapture(id))) return; id = e.pointerId; stick.setPointerCapture(id); move(e); e.preventDefault(); }); stick.addEventListener('pointermove', e => { if (id === null && this.on && stick.hasPointerCapture(e.pointerId)) id = e.pointerId; if (e.pointerId === id) move(e); }); this.dropStick = () => { id = null; this.pad = { x: 0, y: 0 }; knob.style.transform = ''; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(n, e => e.pointerId === id && this.dropStick());
    thumb(runButton, () => { this.run = !this.run; }); thumb(useButton, use); this.action = new Action({ prompt, button: useButton, cap: this.caps.get('KeyE') });
  }
  release() { this.used = false; this.down.clear(); this.steer = 0; this.drag?.clear(); this.dropStick(); }
  read(dt = 0) {
    let x = this.pad.x, y = this.pad.y, keyX = 0; for (const c of this.down) if (KEYS[c]) { keyX += KEYS[c][0]; y += KEYS[c][1]; }
    // Left and right turn you, so forward is always the way you are looking. With the mouse held (double-click), they step sideways.
    const held = typeof document !== 'undefined' && document.pointerLockElement; if (held) { x += keyX; keyX = 0; } this.steer += (Math.sign(keyX) - this.steer) * (1 - Math.exp(-dt * 10)); if (Math.abs(this.steer) < .01) this.steer = 0; this.turn[0] += this.steer * dt * 1.8;
    const g = navigator.getGamepads?.().find?.(Boolean), dead = v => Math.abs(v) < .16 ? 0 : v; let run = this.down.has('Shift') || this.run;
    if (g) { x += dead(g.axes[0] || 0); y -= dead(g.axes[1] || 0); this.turn[0] += dead(g.axes[2] || 0) * .035; this.turn[1] += dead(g.axes[3] || 0) * .025; run ||= g.buttons[7]?.pressed || g.buttons[10]?.pressed; const a = g.buttons[0]?.pressed; if (a && !this.held) use(); this.held = a; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    this.turn[0] += ((this.down.has('KeyR') ? 1 : 0) - (this.down.has('KeyQ') ? 1 : 0)) * dt * 2;
    const lit = { KeyW: ['KeyW', 'ArrowUp'], KeyA: ['KeyA', 'ArrowLeft'], KeyS: ['KeyS', 'ArrowDown'], KeyD: ['KeyD', 'ArrowRight'], KeyQ: ['KeyQ'], KeyR: ['KeyR'] }; for (const [code, b] of this.caps) if (lit[code]) b.classList.toggle('on', lit[code].some(c => this.down.has(c))); this.caps.get('Shift').classList.toggle('on', run); this.caps.get('Shift').setAttribute('aria-pressed', this.run); this.runButton.setAttribute('aria-pressed', this.run);
    const out = { x, y, run, steer: this.steer, turn: this.turn, wheel: this.wheel, used: this.used }; this.turn = [0, 0]; this.wheel = 1; this.used = false; return this.on ? out : { ...out, x: 0, y: 0, used: false, steer: 0 };
  }
}
