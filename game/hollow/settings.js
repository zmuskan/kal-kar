// What the player allows in The Hollow, and what they have found there. Kept in this browser only and never sent anywhere.
import { FLOORS } from './floors.js';

// Each theme is a tag. Anything on any floor that carries a tag is left out when that theme is off.
export const THEMES = { spiders: 'Spider-like creatures', insects: 'Insects', holes: 'Clustered holes', dark: 'Deep darkness', heights: 'Long drops', dolls: 'Dummies and lifelike figures', giants: 'Enormous figures', unknown: 'Spaces with no visible end', selves: 'Distorted versions of you', closed: 'Tight spaces', water: 'Flooding and deep water', eyes: 'Eyes, and being stared at', slime: 'Sticky, wet floors', jumps: 'Jump scares', blood: 'Blood' };
export const DEFAULTS = { level: 1, creatures: 'all', guide: 'all', quiet: false, flicker: true, captions: true, still: false, bright: .5, off: [], skip: [], volume: { all: .8, ambience: .7, effects: .7, creatures: .7 } };
const pick = (v, list, or) => list.includes(v) ? v : or, unit = (v, or) => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : or;
export function clean(s) {
  const o = s && typeof s === 'object' ? s : {}, v = o.volume || {};
  return { level: pick(o.level, [0, 1, 2], 1), creatures: pick(o.creatures, ['all', 'few', 'none'], 'all'), guide: pick(o.guide, ['all', 'rare', 'off'], 'all'), quiet: o.quiet === true, flicker: o.flicker !== false, captions: o.captions !== false, still: o.still === true, bright: unit(o.bright, .5), off: Object.keys(THEMES).filter(k => Array.isArray(o.off) && o.off.includes(k)), skip: FLOORS.slice(1).map(f => f.n).filter(n => Array.isArray(o.skip) && o.skip.includes(n)), volume: Object.fromEntries(Object.entries(DEFAULTS.volume).map(([k, d]) => [k, unit(v[k], d)])) };
}
export const allows = (s, tags) => [tags || []].flat().every(t => !s.off.includes(t));
// How many of `n` creatures to make. Gentle also leaves out the ones that follow or creep.
export const howMany = (s, n) => s.creatures === 'none' ? 0 : s.creatures === 'few' ? Math.ceil(n / 3) : s.level === 0 ? Math.ceil(n * .6) : n;
// The brightness slider: half as bright at one end, twice at the other, untouched in the middle.
export const lightness = s => 2 ** ((s.bright - .5) * 2);
export const sneaks = s => s.level > 0 && s.creatures !== 'none';

const FRESH = () => ({ reached: [], memories: [], done: [], brought: null, visits: 0, ending: 0 });
export function recall(store) {
  let o = {}; try { o = JSON.parse(store?.getItem('kk-hollow')) || {}; } catch { /* a private window, or something unreadable */ }
  const words = l => Array.isArray(l) ? [...new Set(l.filter(x => typeof x === 'string' && x.length < 40))].slice(0, 200) : [], m = o.memory || {}, known = !!o.settings;
  const memory = { ...FRESH(), reached: FLOORS.map(f => f.n).filter(n => Array.isArray(m.reached) && m.reached.includes(n)), memories: words(m.memories), done: words(m.done), brought: typeof m.brought === 'string' ? m.brought.slice(0, 90) : null, visits: Number(m.visits) || 0, ending: Number(m.ending) > 0 ? 1 : 0 };
  return { settings: clean(o.settings), memory, known, save() { try { store?.setItem('kk-hollow', JSON.stringify({ settings: this.settings, memory: this.memory })); } catch { /* this visit still works */ } }, forget() { Object.assign(memory, FRESH()); this.save(); } };
}
