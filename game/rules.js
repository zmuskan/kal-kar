// The rules of missions, shared by the server and the page, so both always agree.
// From each state, the states a mission may go to. Completed and abandoned are final.
export const NEXT = { proposed: ['accepted', 'abandoned'], accepted: ['active', 'postponed', 'abandoned'], active: ['paused', 'completed', 'postponed', 'abandoned'], paused: ['active', 'completed', 'postponed', 'abandoned'], postponed: ['accepted', 'active', 'abandoned'], completed: [], abandoned: [] };
// Where a mission is started, and the part of the city it belongs to.
export const PLACE = { flat: 'home', gym: 'home', cowork: 'work', class: 'learn', park: 'play' };
export const HOUSE = { home: 'flat', work: 'cowork', learn: 'class', play: 'park' };
export const MINUTES = [2, 5, 10, 15, 25, 45];
// What recorded work adds, after this many completed missions there. `gym` is counted on its own; `all` counts everything and furnishes the flat.
export const REWARDS = { all: [[1, 'flat-plant'], [2, 'flat-poster'], [4, 'flat-lights'], [6, 'flat-chair'], [9, 'flat-shelf']], gym: [[1, 'gym-bag'], [3, 'gym-rack']], home: [[1, 'home-lights'], [3, 'home-garden']], work: [[1, 'work-banners'], [3, 'work-garden'], [5, 'cowork-wall']], learn: [[1, 'learn-lamps'], [2, 'flat-desk'], [3, 'learn-garden'], [5, 'class-nook']], play: [[1, 'play-fountain'], [3, 'play-lanterns']] };
export const earned = progress => { const n = { ...progress, all: Object.values(progress).reduce((a, b) => a + b, 0) }; return ['home', 'work', 'learn', 'play', 'gym', 'all'].flatMap(k => REWARDS[k].filter(([at]) => (n[k] || 0) >= at).map(r => r[1])); };
// A smaller version of a move: its first step on its own, and then just two minutes of it.
export const easier = m => ({ ...m, title: m.easier || m.first_step || m.title, first_step: '', easier: '', done_when: '', minutes: m.minutes > 5 && (m.easier || m.first_step) ? 5 : 2 });
export const canEase = m => m.minutes > 2;
export const MAX_OPEN = 3;
export const OPEN = ['accepted', 'active', 'paused'];
