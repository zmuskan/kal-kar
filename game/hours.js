// What the hour and the season do to the town: which shops are open, how many windows are lit, and the weather.
// Pure numbers, like daylight.js, so all of it can be tested without a screen.
export const HOURS = {
  'DAILY KIRANA': [7, 22.5], 'CHAI ADDA': [6.5, 23], 'SLOW COFFEE': [8, 23], 'FRAME HOUSE': [10, 20.5], 'KAGAZ BOOKS': [10, 21], 'BLOOM FLORIST': [8, 21], 'THREAD & FIT': [10, 21], 'WASH & FOLD': [8, 20], 'FIXIT ELECTRONICS': [10.5, 20.5],
  'MITHAI GHAR': [8, 22.5], 'BARTAN BHANDAR': [10, 20], 'CHASHMA POINT': [10.5, 20.5], 'MASTERJI TAILORS': [10, 20], 'PATANG STATIONERY': [8, 20.5], 'TAALA CHAABI': [9.5, 19.5], 'RANG HARDWARE': [9, 20], 'SUR MUSIC': [11, 20.5], 'CHAPPAL CORNER': [10, 21], 'NAANKHATAI BAKERY': [7, 21.5], 'COPY & PRINT': [8.5, 20.5], 'GHADI WALA': [10.5, 20], 'CYCLE DOCTOR': [8, 19.5], 'SAREE MAHAL': [10.5, 21], 'KULFI CORNER': [11, 23.5], 'KHILONA TOYS': [10, 21], 'MOBILE HOSPITAL': [10.5, 21.5], 'NEW LOOK SALON': [9, 21], 'MASALA MANDI': [8, 20.5], 'DIYA LIGHTS': [10, 20.5],
  // These never shut, because you can walk in to two of them at any hour and somebody always needs the third.
  'DUM FITNESS': [0, 24], 'SWAD DHABA': [0, 24], 'NIGHT PHARMACY': [0, 24],
};
const mix = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, ease = v => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
// `n` tells two branches of one shop apart: each keeper is up to a quarter of an hour early or late.
export function isOpen(sign, hour, n = 0) { const [a, b] = HOURS[sign] || [9, 21]; if (b - a >= 24) return true; const h = ((hour % 24) + 24) % 24; return h >= a + (mix(n * 3 + 1) - .5) * .5 && h < b + (mix(n * 3 + 2) - .5) * .5; }

// The share of the lit windows that are still on. Everyone is in by evening, and they go to bed one at a time.
const LIT = [[0, .34], [1, .2], [2.5, .1], [4.5, .1], [5.5, .24], [6.5, .5], [8, .4], [16, .45], [18, 1], [21.5, 1], [22.5, .74], [23.3, .5], [24, .34]];
export function windowsLit(hour) { const h = ((hour % 24) + 24) % 24; for (let i = 1; i < LIT.length; i++) if (h <= LIT[i][0]) { const [a, x] = LIT[i - 1], [b, y] = LIT[i]; return x + (y - x) * (h - a) / (b - a); } return LIT[0][1]; }

/* The weather changes every few hours and slides from one to the next. Rain belongs mostly to the monsoon, mist to winter mornings.
   Both numbers run from 0 to 1. `day` is any count of days and `month` is 0 to 11. */
const spell = (n, month) => { const r = mix(n * 1.37 + 5), wet = month >= 5 && month <= 8 ? .38 : .06; return r < wet ? { cloud: 1, rain: .45 + mix(n + 40) * .55 } : r < wet + .2 ? { cloud: .5 + mix(n + 90) * .4, rain: 0 } : { cloud: 0, rain: 0 }; };
export function weatherAt(day, hour, month) {
  const u = day * 6 + hour / 4, n = Math.floor(u), f = ease((u - n - .85) / .15), a = spell(n, month), b = spell(n + 1, month), cold = month === 11 || month <= 1, up = ease((hour - 4) / 1.5) * (1 - ease((hour - 7.5) / 2));
  return { cloud: a.cloud + (b.cloud - a.cloud) * f, rain: a.rain + (b.rain - a.rain) * f, mist: cold && mix(day + 700) < .6 ? up : 0 };
}
export const WEATHER = { clear: { cloud: 0, rain: 0, mist: 0 }, cloudy: { cloud: .8, rain: 0, mist: 0 }, rain: { cloud: 1, rain: 1, mist: 0 }, mist: { cloud: .2, rain: 0, mist: 1 } };
