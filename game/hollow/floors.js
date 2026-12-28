// The eight floors, as plain data. `built` floors can be visited; the rest are named on the lift and stay shut.
export const OPEN = true; // the building stands in the city for everyone, with its warning at the door. false takes it away, and `?hollow` in the address then previews it.
export const FLOORS = [
  { n: 0, id: 'ground', name: 'Ground floor', hint: 'The way out is here', built: true },
  { n: 1, id: 'delayed', name: 'The Floor of Delayed Things', hint: 'Unfinished work, clocks, paper', built: true },
  { n: 2, id: 'mirrors', name: 'The Mirror Floor', hint: 'Reflections that are not quite you', built: true },
  { n: 3, id: 'scarcity', name: 'The Floor of Scarcity', hint: 'Money, and never enough of it', built: true },
  { n: 4, id: 'crowd', name: 'The Floor of Crowded Loneliness', hint: 'A party you can\u2019t join', built: true },
  { n: 5, id: 'confined', name: 'The Floor of Confinement', hint: 'Narrow passages, low ceilings', built: true },
  { n: 6, id: 'drowning', name: 'The Drowning Floor', hint: 'Dark water', built: true },
  { n: 7, id: 'emotions', name: 'The Floor of Human Emotions', hint: 'Jealousy, grief, shame, anger, dread', built: true },
  { n: 8, id: 'creatures', name: 'The Creatures\u2019 Floor', hint: 'Everything that was left behind', built: true },
];
// A place with no button on the lift: you reach it through a door on Floor 7, and it is loaded by itself like any floor.
export const ANNEX = { n: 9, of: 7, id: 'doors', name: 'The Corridor of Doors', hint: 'Phobias, each one optional' };
// The last part of The Hollow has a button of its own on the lift, open from the first visit. The long way there is the great door on Floor 8.
export const THRONES = { id: 'thrones', name: 'The King and the Queen', hint: 'Go straight to the Imperial Court and the ending' };
export const floorAt = n => n === ANNEX.n ? ANNEX : FLOORS[n];
export const button = n => n === ANNEX.n ? ANNEX.of : n; // the floor it counts as
// A floor can be chosen once you have been on it, or once every floor below it is reached or skipped.
export function openFloors(memory, settings) {
  const out = [0]; for (const f of FLOORS.slice(1)) { if (!f.built) continue; const below = FLOORS.slice(1, f.n).every(b => memory.reached.includes(b.n) || settings.skip.includes(b.n)); if (!settings.skip.includes(f.n) && (below || memory.reached.includes(f.n))) out.push(f.n); } return out;
}
// The next floor the stairs lead to in one direction, going past skipped ones. Null where the stairs end.
export function nextFloor(n, way, settings) { if (n === ANNEX.n) { if (way < 0) return ANNEX.of; n = ANNEX.of; } for (let k = n + way; k >= 0 && k < FLOORS.length; k += way) if (FLOORS[k].built && !settings.skip.includes(k)) return k; return null; }
