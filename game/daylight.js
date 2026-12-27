// The light at any hour of the person's own day. Pure numbers, so it can be tested without a screen.
// Each key is a moment. What lies between two keys is a blend of both, so nothing ever jumps.
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
const NIGHT = { sun: [.42, .74, .52], sunColour: hex('#9db4e0'), sunPower: .7, haze: hex('#2b3042'), mid: [.05, .066, .125], top: [.016, .024, .06], cloudDark: [.05, .055, .08], cloudLit: [.12, .13, .18], glow: 0, hemiSky: hex('#6d80ab'), hemiGround: hex('#4a4550'), hemiPower: 1.15, env: .8, exposure: 1.7, lamps: 1, windows: .92, stars: 1 };
const EVENING = { sun: [-.78, .34, -.46], sunColour: hex('#ffb878'), sunPower: 4.3, haze: hex('#a88f7c'), mid: [.40, .44, .50], top: [.19, .235, .31], cloudDark: [.47, .44, .45], cloudLit: [1.25, .82, .55], glow: 1, hemiSky: hex('#a9b4c4'), hemiGround: hex('#7b6654'), hemiPower: .95, env: .62, exposure: 1.42, lamps: .8, windows: 1, stars: 0 };
const NOON = { sun: [.12, .92, -.34], sunColour: hex('#fff1dc'), sunPower: 5.2, haze: hex('#c4d0d6'), mid: [.5, .7, .9], top: [.17, .38, .68], cloudDark: [.62, .66, .7], cloudLit: [1.15, 1.14, 1.1], glow: .25, hemiSky: hex('#b7cbe0'), hemiGround: hex('#8a7c6a'), hemiPower: 1.9, env: .95, exposure: 1.62, lamps: 0, windows: .16, stars: 0 };
export const KEYS = [
  [0, NIGHT], [5, NIGHT],
  [6.2, { ...EVENING, sun: [.8, .2, -.42], sunColour: hex('#ffae8c'), sunPower: 1.8, haze: hex('#a9939a'), mid: [.34, .38, .5], top: [.13, .18, .3], cloudLit: [1.1, .72, .62], glow: .8, lamps: .5, windows: .6, stars: .1 }],
  [8.5, { ...NOON, sun: [.76, .46, -.44], sunColour: hex('#ffdcae'), sunPower: 4.2, haze: hex('#c0bdb2'), cloudLit: [1.2, 1.08, .92], glow: .5, exposure: 1.6, windows: .22 }],
  [12.5, NOON],
  [15.8, { ...NOON, sun: [-.62, .66, -.42], sunColour: hex('#ffe2b4'), sunPower: 4.5, haze: hex('#c2b7a5'), glow: .5, exposure: 1.6, windows: .22 }],
  [18, EVENING],
  [19, { ...EVENING, sun: [-.8, .2, -.42], sunColour: hex('#e08a68'), sunPower: .5, haze: hex('#625a6c'), mid: [.2, .21, .32], top: [.06, .08, .17], cloudDark: [.16, .15, .21], cloudLit: [.6, .36, .34], glow: .45, hemiSky: hex('#8290b4'), hemiGround: hex('#5c5258'), hemiPower: .85, exposure: 1.46, lamps: 1, windows: 1, stars: .25 }],
  [20.2, NIGHT], [24, NIGHT],
];
const mix = (a, b, t) => (Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * t) : a + (b - a) * t);
export function lightAt(hour) {
  const h = ((hour % 24) + 24) % 24, i = KEYS.findIndex(([at], n) => h >= at && h < KEYS[n + 1]?.[0]), [a, x] = KEYS[i], [b, y] = KEYS[i + 1], u = (h - a) / (b - a), t = u * u * (3 - 2 * u), out = Object.fromEntries(Object.keys(x).map(k => [k, mix(x[k], y[k], t)]));
  const l = Math.hypot(...out.sun); out.sun = out.sun.map(v => v / l); return out;
}
export const hourOf = d => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; // the device's own time zone
export const partOf = h => (h < 5 ? 'night' : h < 12 ? 'morning' : h < 16.5 ? 'afternoon' : h < 20 ? 'evening' : 'night');
