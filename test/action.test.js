// The action button: the words on it, and that every way of asking ends in the same place, once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Action, thumb, wordsFor } from '../game/action.js';

const node = (kids = []) => { const on = {}, a = {}, set = new Set(); return { hidden: false, disabled: false, textContent: '', dataset: {}, children: kids, lastElementChild: kids.at(-1), on, setAttribute: (k, v) => { a[k] = String(v); }, getAttribute: k => a[k] ?? null, classList: { add: c => set.add(c), remove: c => set.delete(c), toggle: (c, v) => (v ? set.add(c) : set.delete(c)), contains: c => set.has(c) }, addEventListener: (n, f) => { (on[n] ||= []).push(f); }, setPointerCapture() {}, fire(n, e = {}) { const ev = { pointerType: 'touch', pointerId: 1, cancelable: true, preventDefault() { ev.stopped = true; }, stopPropagation() {}, ...e }; for (const f of on[n] || []) f(ev); return ev; } }; };
const make = () => { const prompt = node([node(), node()]), button = node([node(), node()]), cap = node(); return { prompt, button, cap, action: new Action({ prompt, button, cap }) }; };

test('the button says the action, and then what it is done to', () => {
  for (const [label, does, what] of [['Go in to Swad Dhaba', 'Enter', 'Swad Dhaba'], ['Go out', 'Exit', ''], ['Say hello to Raju', 'Talk', 'Raju'], ['Talk to Zoya', 'Talk', 'Zoya'], ['Sit down', 'Sit', ''], ['Get up', 'Stand up', ''], ['Choose a floor', 'Use elevator', 'Choose a floor'], ['The great door', 'Open great door', ''], ['Behind this door: heights', 'Open door', 'heights'], ['Cook something', 'Cook something', ''], ['A tin boat', 'Look', 'A tin boat'], ['Part of a letter', 'Look', 'Part of a letter'], ['Take a book off the shelf', 'Take', 'a book off the shelf']]) assert.deepEqual(wordsFor({ label }), [does, what], label);
  assert.deepEqual(wordsFor({ label: 'Go in to Daily Kirana', do: 'Enter shop', of: 'Daily Kirana' }), ['Enter shop', 'Daily Kirana']);
});
test('it is there only when something is in reach, and changes with it', () => {
  const { prompt, button, cap, action } = make(); assert.ok(button.hidden && prompt.hidden && cap.disabled); action.offer({ label: 'Sit down' }); assert.ok(!button.hidden && !button.disabled && !prompt.hidden && !cap.disabled); assert.equal(button.children[0].textContent, 'Sit');
  action.offer({ label: 'Talk to Zoya' }); assert.equal(button.getAttribute('aria-label'), 'Talk: Zoya'); assert.equal(prompt.lastElementChild.textContent, 'Talk to Zoya'); action.offer({ label: 'Talk to Zoya' }, { quiet: true }); assert.ok(prompt.hidden && !button.hidden, 'a message may hide the line, never the button'); action.offer(null); assert.ok(button.hidden && button.disabled);
});
test('it gives the target once asked for, and not while busy or with nothing there', () => {
  const { button, action } = make(), seat = { label: 'Sit down' }; assert.equal(action.take(true), null); action.offer(seat); assert.equal(action.take(false), null); assert.equal(action.take(true), seat); action.offer(seat, { wait: true }); assert.equal(action.take(true), null); assert.equal(button.getAttribute('aria-disabled'), 'true'); action.offer(seat); assert.equal(action.take(true), seat); action.clear(); assert.equal(action.take(true), null);
});
test('one finger is one action, whatever the browser sends after it, and a click alone works too', () => {
  const b = node(); let n = 0; thumb(b, () => n++); assert.ok(b.fire('touchstart').stopped, 'the browser is asked not to make a click of its own'); b.fire('pointerdown'); b.fire('pointerup'); b.fire('click'); assert.equal(n, 1); b.fire('pointerdown', { isPrimary: false }); b.fire('pointercancel'); assert.equal(n, 2, 'a cancelled finger has already been heard');
  const m = node(); let k = 0; thumb(m, () => k++); m.fire('pointerdown', { pointerType: 'mouse' }); m.fire('click', { pointerType: 'mouse' }); assert.equal(k, 1); m.disabled = true; m.fire('pointerdown'); m.fire('click'); m.disabled = false; m.setAttribute('aria-disabled', 'true'); m.fire('pointerdown'); assert.equal(k, 1);
});
