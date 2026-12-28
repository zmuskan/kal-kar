// The rules of missions, shared by the server and the page, so both always agree.
// From each state, the states a mission may go to. Completed and abandoned are final.
export const NEXT = { proposed: ['accepted', 'abandoned'], accepted: ['active', 'postponed', 'abandoned'], active: ['paused', 'completed', 'postponed', 'abandoned'], paused: ['active', 'completed', 'postponed', 'abandoned'], postponed: ['accepted', 'active', 'abandoned'], completed: [], abandoned: [] };
// Where a mission is started, and the part of the city it belongs to.
export const PLACE = { flat: 'home', gym: 'home', cowork: 'work', class: 'learn', park: 'play' };
export const HOUSE = { home: 'flat', work: 'cowork', learn: 'class', play: 'park' };
export const MINUTES = [2, 5, 10, 15, 25, 45];
// What recorded work adds, after this many completed missions there. `gym` is counted on its own; `all` counts everything and furnishes the flat.
export const REWARDS = { all: [[1, 'flat-plant'], [2, 'flat-poster'], [4, 'flat-lights'], [6, 'flat-chair'], [9, 'flat-shelf']], gym: [[1, 'gym-bag'], [3, 'gym-rack']], home: [[1, 'home-lights'], [3, 'home-garden'], [5, 'home-corner']], work: [[1, 'work-banners'], [3, 'work-garden'], [5, 'cowork-wall'], [7, 'work-corner']], learn: [[1, 'learn-lamps'], [2, 'flat-desk'], [3, 'learn-garden'], [5, 'class-nook'], [7, 'learn-corner']], play: [[1, 'play-fountain'], [3, 'play-lanterns'], [5, 'play-corner']] };
export const earned = progress => { const n = { ...progress, all: Object.values(progress).reduce((a, b) => a + b, 0) }; return ['home', 'work', 'learn', 'play', 'gym', 'all'].flatMap(k => REWARDS[k].filter(([at]) => (n[k] || 0) >= at).map(r => r[1])); };
// A smaller version of a move: its first step on its own, and then just two minutes of it.
export const easier = m => ({ ...m, title: m.easier || m.first_step || m.title, first_step: '', easier: '', done_when: '', minutes: m.minutes > 5 && (m.easier || m.first_step) ? 5 : 2 });
export const canEase = m => m.minutes > 2;
export const MAX_OPEN = 3;
export const OPEN = ['accepted', 'active', 'paused'];
// A finished mission is always recorded. It adds to the city only after a minute on the clock, and a few times a day,
// so that the city shows real days and not quick taps. Nothing is ever taken away.
export const EARN_SECONDS = 60, EARN_A_DAY = 4;
export const counts = (seconds, today, least = EARN_SECONDS, most = EARN_A_DAY) => seconds >= least && today < most;
// The power cut (powercut.js): how many lines there are, the recorded time that repairs one, and how dark it still is.
export const LINES = 5, LINE_SECONDS = 600;
export const darkness = challenge => (challenge ? 1 - Math.min(LINES, challenge.lit) / LINES : 0);
// What Zoya calls someone: letters of any script, with the marks that belong in names.
export const cleanName = v => { const s = typeof v === 'string' ? v.normalize('NFC').replace(/\s+/g, ' ').trim() : ''; return s.length <= 20 && /^[\p{L}\p{M}][\p{L}\p{M}\p{N} .'\u2019-]*$/u.test(s) ? s : ''; };
// The next thing each part of the city has coming, and how many more missions there bring it.
export const ahead = progress => { const n = { ...progress, all: Object.values(progress).reduce((a, b) => a + b, 0) }; return Object.fromEntries(Object.entries(REWARDS).map(([k, list]) => { const next = list.find(([at]) => (n[k] || 0) < at); return [k, next && { item: next[1], more: next[0] - (n[k] || 0) }]; }).filter(([, v]) => v)); };
