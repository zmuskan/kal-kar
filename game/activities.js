// Everything a person can do that is not a mission: washing, cooking, eating, reading, resting. One list, used by you and by the neighbours.
// To add an activity, add a line here. `at` names a thing in the flat, or a kind of seat, or a room. Nothing else has to change.
//   hands: what the body does (see motion.js). seconds: how long. veil: words shown over a dark screen, for what stays private.
//   gives: which needs it answers. needs and leaves: things you must have, and what you have afterwards. sound: heard while it goes on.
export const ACTIVITIES = [
  { id: 'wash-hands', label: 'Wash your hands', at: ['basin', 'sink'], hands: 'wash', seconds: 5, sound: 'water', runs: 'water', gives: { hygiene: .15 }, done: 'Clean hands.' },
  { id: 'wash-face', label: 'Wash your face', at: ['basin'], hands: 'face', seconds: 6, sound: 'water', runs: 'water', gives: { hygiene: .25, energy: .05 }, done: 'Better. You look awake.' },
  { id: 'brush', label: 'Brush your teeth', at: ['basin'], hands: 'brush', seconds: 9, sound: 'brush', gives: { hygiene: .25 }, done: 'Done. Two minutes in real life, remember.' },
  { id: 'toilet', label: 'Use the toilet', at: ['toilet'], seconds: 4, veil: 'A moment to yourself', sound: 'flush', gives: { hygiene: -.05 }, done: 'Wash your hands before you go.' },
  { id: 'shower', label: 'Have a shower', at: ['shower'], seconds: 5, veil: 'Hot water, for once', sound: 'water', gives: { hygiene: 1, energy: .15 }, done: 'Fresh.' },
  { id: 'laundry', label: 'Start the washing', at: ['laundry'], hands: 'load', seconds: 6, runs: 'washer', sound: 'machine', gives: { hygiene: .05 }, done: 'One load going round. It will not walk itself to the line.' },
  { id: 'water', label: 'Drink some water', at: ['water', 'fridge'], hands: 'drink', seconds: 5, sound: 'pour', gives: { thirst: .7 }, done: 'Your head was probably just thirsty.' },
  { id: 'cook', label: 'Make dal and rice', at: ['stove'], hands: 'cook', seconds: 11, runs: 'stove', sound: 'sizzle', without: 'meal', leaves: 'meal', dish: 'thali', gives: { hunger: .02 }, done: 'Food is ready. Sit at the table and eat it warm.' },
  { id: 'sabzi', label: 'Cook the fresh vegetables', at: ['stove'], hands: 'cook', seconds: 12, runs: 'stove', sound: 'sizzle', needs: 'veg', without: 'meal', leaves: 'meal', dish: 'thali', gives: { hunger: .02, fun: .1 }, done: 'Bhindi, from the cart to the pan. Eat it warm.' },
  { id: 'poha', label: 'Make quick poha', at: ['stove'], hands: 'cook', seconds: 7, runs: 'stove', sound: 'sizzle', without: 'meal', leaves: 'meal', dish: 'bowl', gives: { hunger: .02 }, done: 'Poha is ready. Take it to the table.' },
  { id: 'chai-home', label: 'Make chai', at: ['stove'], hands: 'cook', seconds: 7, runs: 'stove', sound: 'sizzle', leaves: 'chai', done: 'Adrak wali. Sit somewhere and drink it.' },
  { id: 'eat', label: 'Eat what you made', at: ['dining', 'sofa'], hands: 'eat', seconds: 12, needs: 'meal', leaves: 'dishes', sound: 'steel', gives: { hunger: .8, fun: .05 }, done: 'You cooked and you ate. The plate goes in the sink.' },
  { id: 'snack', label: 'Have some fruit', at: ['fridge'], hands: 'eat', seconds: 6, gives: { hunger: .3 }, done: 'A banana counts as a decision.' },
  { id: 'chai-sip', label: 'Drink your chai', at: ['dining', 'sofa', 'desk', 'stool', 'bench'], hands: 'sip', seconds: 11, needs: 'chai', gives: { thirst: .3, energy: .15, fun: .1 }, done: 'Good chai.' },
  { id: 'dishes', label: 'Wash the dishes', at: ['sink'], hands: 'wash', seconds: 8, needs: 'dishes', sound: 'water', runs: 'tap', gives: { fun: .02 }, done: 'Sink empty. Rare sight.' },
  { id: 'watch', label: 'Watch television', at: ['sofa'], seconds: 30, runs: 'tv', gives: { fun: .5, energy: .05 }, done: 'One episode. Let it end there.', open: true },
  { id: 'read', label: 'Read a book', at: ['sofa', 'bench', 'edge', 'dining', 'class', 'books', 'cafe'], hands: 'read', seconds: 25, sound: 'page', gives: { fun: .35, energy: .05 }, done: 'A few pages further.', open: true },
  { id: 'phone', label: 'Look at your phone', at: ['sofa', 'bench', 'dining', 'edge', 'chair', 'cafe'], hands: 'phone', seconds: 20, gives: { fun: .12, social: .1 }, done: 'That was twenty seconds. It never is.', open: true },
  { id: 'rest', label: 'Just sit for a while', at: ['sofa', 'bench', 'stool', 'chair', 'edge'], seconds: 20, gives: { energy: .2 }, done: 'Nothing got done, and nothing had to.', open: true },
  { id: 'laptop', label: 'Use the laptop', at: ['desk'], pose: 'type', seconds: 30, gives: { fun: .1 }, done: 'Closed the last tab.', open: true },
  { id: 'sweep', label: 'Sweep the floor', at: ['broom'], hands: 'sweep', seconds: 10, gives: { fun: .02 }, done: 'Clean floor. You will notice it tomorrow.' },
  { id: 'dine', label: 'Eat', at: ['dhaba'], hands: 'eat', seconds: 16, needs: 'order', sound: 'steel', gives: { hunger: .9, thirst: .2, social: .1 }, done: 'Plate empty. Bittu saw, and approves.', open: true },
  { id: 'treadmill', label: 'Walk on the treadmill', at: ['belt'], pose: 'walk', seconds: 30, sound: 'machine', gives: { fun: .1, energy: -.1, hygiene: -.1 }, done: 'Half a minute of walking to nowhere. It counts here.', open: true },
  { id: 'dumbbells', label: 'Lift something light', at: ['rack'], hands: 'lift', seconds: 14, gives: { fun: .1, energy: -.08, hygiene: -.08 }, done: 'One set. Vikram nodded.', open: true },
  { id: 'coffee', label: 'Drink your coffee', at: ['cafe', 'bench', 'sofa', 'dining', 'desk'], hands: 'sip', seconds: 14, needs: 'coffee', gives: { thirst: .25, energy: .3, fun: .1 }, done: 'Cup empty. The table is still yours.' },
  { id: 'biscuits', label: 'Have the biscuits', at: ['dining', 'sofa', 'bench', 'stool', 'edge'], hands: 'eat', seconds: 8, needs: 'biscuits', gives: { hunger: .3, fun: .1 }, done: 'You said two. It was the packet.' },
  { id: 'khichdi', label: 'Make khichdi with what you bought', at: ['stove'], hands: 'cook', seconds: 12, runs: 'stove', sound: 'sizzle', needs: 'staples', without: 'meal', leaves: 'meal', dish: 'bowl', gives: { hunger: .02, fun: .08 }, done: 'One pot, no drama. Eat it warm.' },
  { id: 'browse', label: 'Read the first page', at: ['bookshelf'], hands: 'read', seconds: 12, sound: 'page', gives: { fun: .2 }, done: 'One page. Iqbal pretends not to notice.', open: true },
  { id: 'nap', label: 'Lie down for a bit', at: ['bed'], pose: 'lie', seconds: 16, runs: 'duvet', gives: { energy: .5 }, done: 'Up again.', open: true },
];
const BY_ID = new Map(ACTIVITIES.map(a => [a.id, a]));
export const activity = id => BY_ID.get(id);
// What a seat counts as: its kind, and the room it is in. A chair at the dining table is both a chair and `dining`.
export const tagsOf = (seat, room) => [seat.id, seat.kind || 'chair', room].filter(Boolean);
export function choicesAt(tags, have = {}) { return ACTIVITIES.filter(a => a.at.some(t => tags.includes(t)) && (!a.needs || have[a.needs]) && (!a.without || !have[a.without])); }

// How you are. Each runs from 0 to 1 and drifts down over the hours. None of them can stop you, cost you anything or be lost by staying away.
export const NEEDS = { hunger: { hours: 6, low: 'Hungry', word: 'Food' }, thirst: { hours: 4, low: 'Thirsty', word: 'Water' }, hygiene: { hours: 14, low: 'Could use a wash', word: 'Freshness' }, energy: { hours: 15, low: 'Tired', word: 'Energy' }, social: { hours: 20, low: 'Could use some company', word: 'Company' }, fun: { hours: 10, low: 'Could use a break', word: 'Fun' } };
export const START_NEEDS = Object.fromEntries(Object.keys(NEEDS).map(n => [n, .75]));
const FLOOR = .35, AWAY = 15 * 60; // coming back after any absence, nothing is ever found lower than this
export function drift(needs, seconds) {
  const away = seconds > AWAY, out = {}; for (const n in NEEDS) { const v = Number.isFinite(needs?.[n]) ? Math.min(1, Math.max(0, needs[n])) : START_NEEDS[n], next = v - Math.max(0, seconds) / 3600 / NEEDS[n].hours; out[n] = away ? Math.max(Math.min(v, FLOOR), next) : Math.max(0, next); } return out;
}
export const feed = (needs, gives = {}) => { const out = { ...needs }; for (const n in gives) out[n] = Math.min(1, Math.max(0, (out[n] ?? START_NEEDS[n]) + gives[n])); return out; };
// The one thing worth mentioning, or nothing at all.
export const lowest = needs => { const [n, v] = Object.entries(needs).sort((a, b) => a[1] - b[1])[0]; return v < .3 ? n : null; };
