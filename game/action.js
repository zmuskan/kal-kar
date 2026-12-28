// The one thing in reach. E, the button under your right thumb, the E drawn on screen and a gamepad's A all end up here, so
// they can only ever do the same thing. The city, The Hollow and its last floor each say what is in reach; this shows it.
const DOES = /^(answer|arrange|ask|breathe|buy|check|choose|climb|cook|cover|drink|eat|find|go|have|hold|join|knock|lean|leave|let|look|move|open|order|part the|pat|pick|post|pour|press|pull|push|put|read|ring|say|sit|stand|start|stop|sweep|switch|take|try|turn|use|walk|watch|water|wind|wipe|work|write)\b/i;
// Labels that name a thing where the action is not simply to look at it.
const ALSO = [[/^Go in to (.+)$/i, 'Enter'], [/^Go out$/i, 'Exit'], [/^Go back out to (.+)$/i, 'Exit'], [/^Let (.+) in$/i, 'Open door'], [/^(?:Talk to|Say hello to) (.+)$/i, 'Talk'], [/^Sit down$/i, 'Sit'], [/^Get up$/i, 'Stand up'], [/^Something to do, or get up$/i, 'Stand up', 'or something to do here'], [/^Enough$/i, 'Stop'], [/^Choose a floor$/i, 'Use elevator', 'Choose a floor'], [/^The great door$/i, 'Open great door', ''], [/^Start: (.+)$/i, 'Start'], [/^Missions at (.+)$/i, 'Missions'], [/^Order something$/i, 'Order'], [/^Behind this door: (.+)$/i, 'Open door'], [/^(The (?:narrow way|drowned stairs) .+|Trial room .+)$/i, 'Go in'], [/^Open: (.+)$/i, 'Open'], [/^(The suitcase .+)$/i, 'Open'], [/^(Books, and arranging your flat)$/i, 'Open bookshelf', 'Books, and arranging your flat'], [/^(You aren\u2019t in this one)$/i, 'Step through'], [/^(.*(?:behind this shelf|worn a path in the floor))$/i, 'Push'], [/^(One more|Open another)$/i, 'Open'], [/^(The (?:stage )?door\b.*|A door\b(?! handle).*|This handle .*|The Corridor of Doors)$/i, 'Open door']];
// What the button says: a few words for the action, and under them what it is done to.
export function wordsFor({ label = 'Use', do: say, of } = {}) {
  if (say) return [say, of ?? label]; for (const [r, a, b] of ALSO) { const m = label.match(r); if (m) return [a, b ?? m[1] ?? '']; }
  if (!DOES.test(label)) return ['Look', label]; if (label.length <= 20) return [label, '']; const [first, ...rest] = label.split(' '); return [first, rest.join(' ')];
}

export class Action {
  constructor({ prompt, button, cap }) { Object.assign(this, { prompt, button, cap, at: null, shown: '', wait: false, held: false }); this.clear(); }
  // Nothing can be asked for between the moment something begins and the moment it is over.
  hold(on) { this.held = on; this.offer(this.at, { quiet: this.quiet, wait: this.held }); }
  // What is in reach now, or null. `quiet` keeps the line of text away while a message is showing. `wait` is true for the moment after an action.
  offer(target, { quiet = false, wait = false } = {}) {
    const label = target ? typeof target.label === 'function' ? target.label() : target.label : '', now = target ? `${label}|${target.do || ''}|${quiet}` : ''; this.at = target || null; this.quiet = quiet; wait ||= this.held;
    if (this.wait !== wait) { this.wait = wait; this.button.classList.toggle('wait', wait); this.button.setAttribute('aria-disabled', wait); }
    if (now === this.shown) return; this.shown = now; this.prompt.hidden = !target || quiet; this.button.hidden = this.button.disabled = !target; if (this.cap) this.cap.disabled = !target; if (!target) return;
    const [does, what] = wordsFor({ ...target, label }), [b, s] = this.button.children; this.prompt.lastElementChild.textContent = label; b.textContent = does; s.textContent = what; this.button.setAttribute('aria-label', what ? `${does}: ${what}` : does);
  }
  clear() { this.shown = null; this.offer(null); }
  // The target, once, when it has been asked for and can be used. Otherwise null.
  take(asked) { return asked && this.at && !this.wait && !this.held ? this.at : null; }
}

// A button under a thumb. It answers when the finger lands: a browser gives no click to a second finger, nor to one that rolls a
// little, and calls a rolling thumb a scroll. The click that may follow is kept back. A mouse, a key or a screen reader sends only a click.
export function thumb(b, act) {
  let when = -1e9; b.dataset.thumb = ''; const can = () => !b.disabled && b.getAttribute('aria-disabled') !== 'true';
  b.addEventListener('touchstart', e => e.cancelable && e.preventDefault(), { passive: false }); b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; when = performance.now(); e.preventDefault(); e.stopPropagation(); b.classList.add('hit'); try { b.setPointerCapture(e.pointerId); } catch { /* the finger has gone already */ } if (can()) act(); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => b.classList.remove('hit'));
  b.addEventListener('click', () => { if (performance.now() - when > 700 && can()) act(); });
}
