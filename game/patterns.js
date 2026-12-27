// What keeps getting in the way, counted from the person's own records and worded without blame.
import { BLOCKERS } from './blockers.js';
export const DAYS = 14, ASK_AGAIN = 3; // days to look back, and days before a plan is offered again
// Two taps in the same sitting are one time, not two.
export function timesOf(moments, gap = 10 * 60e3) { let last = -Infinity, n = 0; for (const t of moments.map(Number).sort((a, b) => a - b)) { if (t - last >= gap) { n++; last = t; } } return n; }
const NAME = { phone: ['Your phone came up', 'Phone beech mein aaya'], overwhelm: ['“Too much at once” came up', '“Bahut zyada hai” wali baat aayi'], perfect: ['Wanting it perfect came up', 'Perfect karne wali baat aayi'], fear: ['Worry about it going badly came up', 'Kharab hone ka darr aaya'], confused: ['Not understanding it came up', 'Samajh na aane wali baat aayi'], start: ['Not knowing where to start came up', '“Kahan se shuru karun” wali baat aayi'], bored: ['Boredom came up', 'Boring lagne wali baat aayi'], tired: ['Being tired came up', 'Thakaan beech mein aayi'] };
const often = (n, hi) => (n === 1 ? (hi ? 'ek baar' : 'once') : n === 2 ? (hi ? 'do baar' : 'twice') : hi ? `${n} baar` : `${n} times`);
export const noteFor = (kind, times, lang = 'en') => (lang === 'hi' ? `${NAME[kind][1]}, pichhle do hafte mein ${often(times, true)}.` : `${NAME[kind][0]} ${often(times)} in the last two weeks.`);
export const planFor = (kind, lang = 'en') => { const [when, then] = BLOCKERS[kind].plan[lang === 'hi' ? 'hi' : 'en']; return { when, then }; };
