// The arithmetic of a focus session, with no screen and no clock of its own, so that it can be tested.
export const MODES = [2, 10, 25], MOST = 4 * 3600;
export const AWAY = 5 * 60; // seconds out of sight before it is worth asking whether that was work
export const clockText = s => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
// m.seconds is what the server had counted at the moment `at`. The wall clock carries on through sleep and hidden tabs.
export const spent = (m, at, now) => m.seconds + (m.status === 'active' ? Math.max(0, now - at) / 1000 : 0);
export const targetOf = m => m.target || m.minutes * 60;
export const leftOf = (m, at, now) => targetOf(m) - spent(m, at, now);
// How long the page was out of sight or asleep, if long enough to ask about.
export const absence = (seen, now) => { const s = Math.round((now - seen) / 1000); return s >= AWAY ? s : 0; };
// What to take off the clock for each answer. "Some of it" is taken as half, and is never called exact.
export const notWorked = (away, answer) => (answer === 'none' ? away : answer === 'some' ? Math.round(away / 2) : 0);
export const awayText = s => { const m = Math.round(s / 60); return m < 60 ? `${m} minutes` : m < 90 ? 'about an hour' : `about ${Math.round(m / 60)} hours`; };
export const titleFor = (left, paused) => (paused ? 'Paused · Kal Kar' : left > 0 ? `${clockText(left)} · Kal Kar` : 'Time’s up · Kal Kar');
