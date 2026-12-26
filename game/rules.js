// The rules of missions, shared by the server and the page, so both always agree.
// From each state, the states a mission may go to. Completed and abandoned are final.
export const NEXT = { proposed: ['accepted', 'abandoned'], accepted: ['active', 'postponed', 'abandoned'], active: ['paused', 'completed', 'postponed', 'abandoned'], paused: ['active', 'completed', 'postponed', 'abandoned'], postponed: ['accepted', 'active', 'abandoned'], completed: [], abandoned: [] };
// What the city gains in each district, after this many completed missions there.
export const REWARDS = { home: [[1, 'home-lights'], [3, 'home-garden']], work: [[1, 'work-banners'], [3, 'work-garden']], learn: [[1, 'learn-lamps'], [3, 'learn-garden']], play: [[1, 'play-fountain'], [3, 'play-lanterns']] };
export const MAX_OPEN = 3;
export const OPEN = ['accepted', 'active', 'paused'];
