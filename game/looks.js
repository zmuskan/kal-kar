// Everything that can be chosen about a person's appearance, as data. The server checks choices against these names.
export const SKINS = { porcelain: ['#f0c9ab', '#c98e72'], wheat: ['#dda47c', '#b0714f'], honey: ['#c98a63', '#9d5f3f'], bronze: ['#a86c48', '#7a462e'], cocoa: ['#7d4c33', '#53301f'], deep: ['#5a3526', '#3a2018'] };
export const HAIR_COLOURS = { black: ['#2a242c', '#3f3743'], espresso: ['#372a26', '#544038'], chestnut: ['#6d4330', '#94603f'], teal: ['#2b2731', '#2f7f80'], wine: ['#54232f', '#853945'], ash: ['#6f6a66', '#99928b'] };
export const HAIR = ['long', 'bob', 'ponytail', 'textured', 'swept', 'crop', 'curls', 'bun', 'braid', 'buzz'];
export const TOPS = ['tee', 'hoodie', 'jacket', 'kurta', 'shirt'];
export const BOTTOMS = ['jeans', 'joggers', 'chinos', 'skirt'];
export const SHOES = ['sneakers', 'boots', 'loafers'];
export const EXTRAS = ['glasses', 'earrings', 'headphones', 'backpack', 'dupatta', 'cap', 'watch'];
export const CLOTH = { charcoal: '#33363b', slate: '#4d5a66', stone: '#a79f92', sand: '#cdbb9b', sage: '#7e8b72', olive: '#5b5d43', rust: '#8d4f38', ochre: '#b98a3c', cream: '#e4dccd', navy: '#232e3f', plum: '#523643' };
export const BODIES = ['a', 'b'];

export const PLAYER = { body: 'b', skin: 'honey', hair: 'textured', hairColour: 'espresso', top: 'jacket', topColour: 'slate', bottom: 'chinos', bottomColour: 'charcoal', shoes: 'sneakers', shoeColour: 'cream', extras: [] };
// Someone new gets clothes of their own, so that friends don’t all arrive as twins.
export const newLook = (r = Math.random) => { const one = a => a[Math.floor(r() * a.length)], dark = ['charcoal', 'navy', 'olive']; return { body: one(BODIES), skin: one(['wheat', 'honey', 'bronze', 'cocoa']), hair: one(HAIR), hairColour: one(['black', 'espresso', 'chestnut', 'wine']), top: one(TOPS), topColour: one(['slate', 'sage', 'rust', 'ochre', 'cream', 'plum', 'stone']), bottom: one(BOTTOMS), bottomColour: one(dark), shoes: one(SHOES), shoeColour: one(['cream', 'charcoal', 'rust']), extras: r() < .4 ? [one(EXTRAS)] : [] }; };
export const ZOYA = { body: 'a', skin: 'honey', hair: 'long', hairColour: 'teal', top: 'jacket', topColour: 'ochre', innerColour: 'navy', bottom: 'jeans', bottomColour: 'charcoal', shoes: 'boots', shoeColour: 'rust', extras: ['earrings'], iris: ['#6b3a1f', '#e09a4a'] };
// What makes one face different from the next: eye tilt, size and spacing, brows, lids and small marks. It comes from the
// build and skin already chosen, so a person keeps their face when they change clothes or hair.
const FACES = [{ tilt: 0, eye: 1, gap: 0, brow: 1 }, { tilt: -6, eye: 1.05, gap: .8, brow: .86, wing: 1 }, { tilt: 4, eye: .95, gap: -.8, brow: 1.25, freckles: 1 }, { tilt: -3, eye: .93, gap: .4, brow: 1.4 }, { tilt: 5, eye: 1.07, gap: 0, brow: .8, freckles: 1 }, { tilt: -7, eye: .97, gap: -.5, brow: 1.1, wing: 1, dot: 1 }];
export const faceOf = l => ({ ...FACES[(Object.keys(SKINS).indexOf(l.skin) * 5 + (l.body === 'b' ? 3 : 0)) % FACES.length], ...(l.face || {}) });
const pick = (list, v, d) => (Array.isArray(list) ? list.includes(v) : typeof v === 'string' && Object.hasOwn(list, v)) ? v : d;
// Anything unknown or missing falls back to the default, so a bad save can never break the game.
export const cleanLook = (l = {}, d = PLAYER) => ({
  body: pick(BODIES, l?.body, d.body), skin: pick(SKINS, l?.skin, d.skin), hair: pick(HAIR, l?.hair, d.hair), hairColour: pick(HAIR_COLOURS, l?.hairColour, d.hairColour),
  top: pick(TOPS, l?.top, d.top), topColour: pick(CLOTH, l?.topColour, d.topColour), bottom: pick(BOTTOMS, l?.bottom, d.bottom), bottomColour: pick(CLOTH, l?.bottomColour, d.bottomColour),
  shoes: pick(SHOES, l?.shoes, d.shoes), shoeColour: pick(CLOTH, l?.shoeColour, d.shoeColour), extras: EXTRAS.filter(e => Array.isArray(l?.extras) ? l.extras.includes(e) : d.extras.includes(e)),
});
