// Everything that is said and done in the Court, as plain lists. Nothing here knows how it is drawn.
// A step: who says what, or what happens; `cam` cuts to a view; `wait` holds. `mood` is how the court stands (see courtiers.js).
export const PACE = .062; // seconds for every letter somebody has to read
export const DOOR = [
  { cam: 'doorstep', wait: 1.6 }, { who: 'child', say: 'Well. You finally made it.', look: 'you', hold: .8 }, { do: 'lookdoor', wait: 1.6 }, { who: 'child', say: 'They have been waiting for you.', hold: .8 },
  { cam: 'doorup', do: 'open', wait: 6.5, cap: 'an enormous door, opening' }, { cam: 'throughdoor', do: 'lead', wait: 4 },
];
export const RITUAL = [
  { cam: 'altar', mood: 'ritual', wait: 5, cap: 'a slow chant, in no language' }, { cam: 'hooded', wait: 4.2 }, { cam: 'balcony', do: 'hushcrowd', wait: 3.4, cap: 'every balcony goes quiet' },
  { cam: 'blade', do: 'raise', wait: 5, unless: 'gentle', cap: 'chains, being lifted' }, { cam: 'childface', do: 'childlooks', wait: 2.6 }, { who: 'child', say: 'Don\u2019t look away. Watch what he does.', hold: .3 },
  { cam: 'kinghand', do: 'hand', mood: 'halt', wait: 4.6, cap: 'stone, moving over stone' }, { cam: 'frozen', wait: 3.4, cap: 'nobody in the hall moves' }, { do: 'lower', wait: 2.2 }, { cam: 'released', do: 'release', wait: 4.4, cap: 'two of them help the hooded one down' }, { do: 'childgoes', cam: 'childgoes', wait: 3.6 },
];
export const COURT = [
  { cam: 'climb', do: 'climb', mood: 'child', wait: 5.4, cap: 'small footsteps, on very large stairs' }, { cam: 'notice', do: 'notice', wait: 4 }, { cam: 'atking', do: 'mount', wait: 3.4 }, { cam: 'lift', do: 'lift', mood: 'king', wait: 7.4, cap: 'the throne groans; dust comes down' }, { cam: 'lap', do: 'sit', mood: 'child', wait: 4.4 }, { cam: 'shocked', wait: 2.8 }, { cam: 'queenlooks', do: 'queenlooks', wait: 3.4 },
  { cam: 'smile', do: 'smile', wait: 2.6 }, { who: 'child', say: 'You kept asking me where we were going.', hold: 1.8 }, { who: 'child', say: 'I told you. Home.', hold: 1.4 },
  { cam: 'kingrise', mood: 'king', do: 'lean', who: 'king', say: 'Look at what you have walked through.', hold: 1.6 },
  { cam: 'queenfar', mood: 'queen', do: 'unlean', who: 'queen', say: 'Every floor is a part of a life.', hold: .5 }, { who: 'queen', say: 'Some built by fear. Some by grief. Some by comparison. Some by the things left unfinished.', hold: .6 }, { cam: 'lap', who: 'child', say: 'And some by waiting.', hold: 1.2 },
  { cam: 'kingface', mood: 'king', who: 'king', say: 'You have seen what grows in the rooms people refuse to enter.', hold: .5 }, { who: 'king', say: 'You have walked through the weight of things left unfinished.', hold: .5 }, { cam: 'small', who: 'king', say: 'Time does not stop because you are afraid.', hold: 1.4 },
  { cam: 'queenface', mood: 'queen', who: 'queen', say: 'Not every person walks the same road.', hold: .4 }, { who: 'queen', say: 'Some carry grief. Some carry hunger. Some carry responsibilities you cannot see.', hold: .5 }, { who: 'queen', say: 'Do not mistake their silence for laziness.', hold: 1 },
  { cam: 'kinghands', mood: 'king', who: 'king', say: 'But do not mistake endless waiting for living.', hold: 1.2 }, { cam: 'lap', who: 'child', say: 'Some doors only open when you move.', hold: .9 },
  { cam: 'kingrise', mood: 'king', do: 'lean', who: 'king', say: 'You have spent so long imagining the worst thing that could happen that you forgot to discover what might happen if you tried.', hold: 1 },
  { cam: 'pool', mood: 'queen', do: 'unlean', who: 'queen', say: 'Your life is not a performance for the people watching you.', hold: .7 }, { cam: 'queenface', who: 'queen', say: 'Nor is it a race against the lives reflected in another person\u2019s mirror.', hold: 1 },
  { cam: 'kingface', mood: 'king', who: 'king', say: 'You cannot control every storm. You cannot undo every loss.', hold: .5 }, { who: 'king', say: 'But you can decide whether you take the next step.', do: 'kingsmile', hold: 1.6 },
  { cam: 'smile', mood: 'child', do: 'unsmile', who: 'child', say: 'And tomorrow is not a place. It is another chance that has to be reached.', hold: 1.4 },
  { cam: 'down', do: 'setdown', mood: 'king', wait: 6.6 }, { cam: 'greatdoor', do: 'opendoor', wait: 6, cap: 'behind the thrones, a door as tall as the hall begins to open' },
  { cam: 'facetoface', do: 'come', mood: 'child', wait: 4.6 }, { who: 'child', say: 'You thought I was showing you where you would end up.', hold: .8 }, { do: 'turnback', wait: 1.8 }, { who: 'child', say: 'But I was showing you what you don\u2019t have to stay in.', hold: 1.4 },
  { cam: 'point', do: 'point', mood: 'queen', wait: 4.4 }, { cam: 'bedroom', wait: 5.4, cap: 'your own room, with the light on' }, { cam: 'kingrise', mood: 'king', who: 'king', say: 'Remember this place, if you must. But do not build your home here.', hold: 1.6 },
  { cam: 'last', do: 'lookyou', mood: 'child', who: 'child', say: 'Come on. You\u2019re going to be late.', hold: 1.2 }, { cam: 'queenlast', do: 'out', wait: 3.4, cap: 'every light goes out' }, { do: 'black', wait: 2.4 },
];
export const NAMES = { child: 'The Little Guide', king: 'The King', queen: 'The Queen' };
export const lasts = s => s.say ? Math.max(1.8, .7 + s.say.length * PACE) + (s.hold || 0) : s.wait || 0;
// Works through a list. `begin` hears of every step as it starts; skipping still tells it which ones had to happen.
export class Film {
  constructor(steps, { has = {}, begin, done }) { this.steps = steps.filter(s => !has[s.unless]); this.begin = begin; this.done = done; this.i = -1; this.left = 0; this.t = 0; this.over = false; this.cut = 0; }
  get length() { return this.steps.reduce((n, s) => n + lasts(s), 0); }
  tick(dt) { if (this.over) return; this.t += dt; this.cut += dt; this.left -= dt; while (this.left <= 0) { if (++this.i >= this.steps.length) return this.#end(); const s = this.steps[this.i]; this.left += lasts(s); if (s.cam) { this.cam = s.cam; this.cut = 0; let n = 0; for (let j = this.i; j < this.steps.length && (j === this.i || !this.steps[j].cam); j++) n += lasts(this.steps[j]); this.span = n; } this.begin(s); if (this.over) return; } }
  skip() { if (this.over) return; this.over = true; this.done(true); }
  #end() { this.over = true; this.done(false); }
}
// Somebody who has switched off what the Court is made of is offered the way round it.
export const clashes = s => [...(s.off.includes('giants') ? ['enormous figures'] : []), ...(s.off.includes('eyes') ? ['being stared at'] : []), ...(s.off.includes('dolls') ? ['lifelike figures'] : []), ...(s.off.includes('unknown') ? ['spaces with no visible end'] : []), ...(s.creatures === 'none' ? ['creatures'] : []), ...(s.guide === 'off' ? ['the Little Guide'] : [])];
