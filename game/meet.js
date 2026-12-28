// Zoya's welcome. She says who she is, asks what to call you, shows you how to move, and leaves you with one thing to start.
// Every part can be skipped, and Settings brings it back where it stopped. The words are written here, so it costs nothing.
import { el } from './panels.js';

// How far they got is one number: 1 to 4 is a part in progress, 5 to 8 is the same part put off, and 9 is done.
export const DONE = 9, putOff = part => part + 4, partOf = n => (n > 0 && n < DONE ? (n > 4 ? n - 4 : n) : 1), waits = n => n > 4 && n < DONE;
export const SAYS = {
  en: {
    hi: 'Hey, I\u2019m Zoya. I live on this street, and I\u2019m the friend who asks \u201Cso, did you start?\u201D What should I call you?', name: 'Your name, or what friends call you', keep: 'That\u2019s me', none: 'Skip',
    deal: n => `${n ? `${n}. Okay, noted.` : 'No name. Very mysterious.'} So: tell me what you keep pushing to tomorrow, the way you\u2019d tell a friend. I\u2019ll cut it down to one small thing you can really do today.`,
    warm: 'You do it out there, for real. When you come back and record it, this city grows. Walking around won\u2019t do it, and neither will I.', tell: 'Tell Zoya one thing', show: 'Show me the controls', later: 'Look around first',
    coach: 'Try it out', walk: ['Walk: arrow keys or W A S D. Hold Shift to run.', 'Walk: slide the circle on the left. Tap Run to go faster.'], look: ['Look around: drag with the mouse.', 'Look around: slide your finger on the city.'], use: ['Go up to someone or something and press E.', 'Go up to someone or something. A button on the right names what you can do. Tap it.'], enough: 'Got it',
    last: n => `See, easy${n ? `, ${n}` : ''}. Now the real bit: one thing you\u2019ve been avoiding. Ready when you are.`, pals: 'It\u2019s easier with company, too. Friends join with a link, and they never see your goals.', invite: 'Invite a friend',
    first: 'Press Start now at the top. Do it for real, then come back and press Finish.',
  },
  hi: {
    hi: 'Hey, main Zoya. Isi gali mein rehti hoon, aur main woh dost hoon jo poochti hai \u201Cshuru kiya?\u201D Tumhe kya bulaun?', name: 'Tumhara naam, ya jo dost bulate hain', keep: 'Haan, yahi', none: 'Rehne do',
    deal: n => `${n ? `${n}. Theek, yaad rahega.` : 'Naam nahi bataya. Kaafi mysterious.'} Toh suno: kya hai jo roz kal pe daal dete ho? Waise hi batao jaise dost ko batate ho. Main usme se ek chhoti cheez nikaal dungi jo aaj sach mein ho jaye.`,
    warm: 'Kaam tum asli duniya mein karoge. Wapas aake record karoge, tab yeh sheher badhega. Sirf ghoomne se nahi, aur mere bolne se bhi nahi.', tell: 'Zoya ko batao', show: 'Controls dikhao', later: 'Pehle ghoomte hain',
    coach: 'Karke dekho', walk: ['Chalna: arrow keys ya W A S D. Bhaagne ke liye Shift dabaye rakho.', 'Chalna: left wala gola khiskao. Tez jaane ke liye Run.'], look: ['Aas paas dekhna: mouse se drag karo.', 'Aas paas dekhna: sheher par ungli ghumao.'], use: ['Kisi ke paas jao aur E dabao.', 'Kisi ke paas jao. Right side par button aayega, jaise Talk ya Sit. Use dabao.'], enough: 'Samajh liya',
    last: n => `Dekha, aasaan tha${n ? `, ${n}` : ''}. Ab asli baat: ek cheez jo taal rahe ho. Jab ready ho, batao.`, pals: 'Saath mein aur aasaan hota hai. Dost link se aa jaate hain, aur tumhare goals unhe nahi dikhte.', invite: 'Dost ko bulao',
    first: 'Upar Start now dabao. Kaam sach mein karo, phir wapas aake Finish dabao.',
  },
};
export const firstTime = lang => (SAYS[lang] || SAYS.en).first;

// The parts where she stands in front of you: 1 her name and yours, 2 how this works, 4 after the controls.
export function meetBox(root, { lang, name, part, saveName, step, say, done }) {
  const T = SAYS[lang] || SAYS.en, line = el('p', { className: 'line', role: 'status' }), soft = el('p', { className: 'soft', hidden: true }), slot = el('div', { className: 'meets' }), field = el('div', { className: 'ask' }), problem = el('p', { className: 'problem', role: 'alert' }); let now = part, open = true;
  const box = el('form', { className: 'talk meet', role: 'dialog', ariaLabel: 'Meet Zoya', onsubmit: e => { e.preventDefault(); slot.querySelector('.main')?.click(); } }, el('header', {}, el('b', { textContent: 'Zoya' })), line, soft, field, problem, slot);
  const close = how => { if (!open) return; open = false; removeEventListener('keydown', esc); box.remove(); done(how); }, leave = () => { step(now === 4 ? DONE : putOff(now)); close('later'); }, esc = e => { if (e.key === 'Escape') leave(); };
  const button = (textContent, onclick, main) => el('button', { type: 'button', className: main ? 'main' : '', textContent, onclick });
  const draw = () => {
    problem.textContent = ''; field.replaceChildren(); soft.hidden = now === 1; if (now === 1) {
      line.textContent = T.hi; const text = el('input', { type: 'text', maxLength: 20, value: name || '', placeholder: T.name, autocomplete: 'nickname', enterKeyHint: 'done' }); text.setAttribute('aria-label', T.name); field.append(text);
      slot.replaceChildren(button(T.keep, async () => { const v = text.value.trim(); if (!v) return text.focus(); try { name = await saveName(v); next(2); } catch (x) { problem.textContent = x.message; } }, true), button(T.none, () => next(2))); return;
    }
    const end = how => () => { step(DONE); close(how); }, two = now === 2; line.textContent = two ? T.deal(name) : T.last(name); soft.textContent = two ? T.warm : T.pals;
    slot.replaceChildren(button(T.tell, end('talk'), true), two ? button(T.show, () => { step(3); close('controls'); }) : button(T.invite, end('friends')), button(T.later, two ? leave : end('later')));
    slot.querySelector('.main').focus({ preventScroll: true });
  };
  const next = n => { now = n; step(n); draw(); say(line.textContent); }; addEventListener('keydown', esc); root.append(box); draw(); step(now); say(line.textContent);
}

// Part 3: a small card while you try the controls yourself. Each line is ticked when you have done it.
export class Coach {
  constructor(root, { lang, touch, done }) {
    const T = SAYS[lang] || SAYS.en; this.done = done; this.far = 0; this.seen = 0; this.left = new Set(['walk', 'look', 'use']); this.rows = Object.fromEntries([...this.left].map(k => [k, el('li', { textContent: T[k][touch ? 1 : 0] })]));
    this.box = el('section', { id: 'coach', ariaLabel: T.coach }, el('b', { textContent: T.coach }), el('ul', {}, ...Object.values(this.rows)), el('button', { type: 'button', textContent: T.enough, onclick: () => this.#end() })); root.append(this.box);
  }
  // What the player really did in this frame: metres walked and how far they turned the view.
  tick(metres, turned) { this.far += metres; this.seen += Math.abs(turned); if (this.far > 2) this.did('walk'); if (this.seen > .5) this.did('look'); }
  // True when this was the last one, so that the press that finished it does nothing else.
  did(what) { if (!this.left.delete(what)) return false; this.rows[what].className = 'yes'; if (this.left.size) return false; clearTimeout(this.wait); this.wait = setTimeout(() => this.#end(), 700); return true; }
  #end() { if (!this.box.isConnected) return; clearTimeout(this.wait); this.box.remove(); this.done(); }
}
