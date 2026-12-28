// Everything that can be chosen about a person's appearance, as data. The server checks choices against these names.
export const SKINS = { porcelain: ['#f0c9ab', '#c98e72'], wheat: ['#dda47c', '#b0714f'], honey: ['#c98a63', '#9d5f3f'], bronze: ['#a57150', '#784b36'], cocoa: ['#7c5140', '#543529'], deep: ['#5b4034', '#3c2821'] };
export const HAIR_COLOURS = { black: ['#2a242c', '#3f3743'], espresso: ['#372a26', '#544038'], chestnut: ['#5f3d2e', '#835843'], teal: ['#2b2731', '#2f7f80'], wine: ['#54232f', '#853945'], ash: ['#6f6a66', '#99928b'] };
export const HAIR = ['long', 'bob', 'ponytail', 'textured', 'swept', 'crop', 'curls', 'bun', 'braid', 'buzz', 'wavy', 'layered', 'fringe', 'longcurls', 'halfup', 'lowbun', 'pixie', 'afro', 'coils', 'puffs', 'locs', 'twists', 'boxbraids', 'cornrows', 'shaved'];
export const TOPS = ['tee', 'hoodie', 'jacket', 'kurta', 'shirt', 'oversized', 'tank', 'blazer', 'coat', 'dress', 'anarkali', 'sherwani', 'nehru', 'sari'];
export const BOTTOMS = ['jeans', 'joggers', 'chinos', 'skirt', 'shorts', 'cargo', 'wide', 'salwar', 'leggings', 'midi'];
export const SHOES = ['sneakers', 'boots', 'loafers', 'sandals', 'kolhapuri', 'juttis'];
export const EXTRAS = ['glasses', 'earrings', 'headphones', 'backpack', 'dupatta', 'cap', 'watch', 'sunglasses', 'necklace', 'bangles', 'bindi', 'nosepin', 'jhumkas', 'scarf', 'tote', 'beanie', 'turban', 'hijab', 'hairband', 'gajra'];
export const BEARDS = ['none', 'stubble', 'moustache', 'goatee', 'short', 'full'];
export const EYE_SHAPES = ['almond', 'round', 'hooded', 'monolid', 'narrow'];
export const MOLES = ['left cheek', 'right cheek', 'above the lip', 'chin', 'beside the eye'];
export const TINTS = ['none', 'ends', 'ombre', 'highlights', 'lowlights', 'roots', 'halves'];
export const PARTS = ['left', 'centre', 'right'];
// Sliders, each from -1 to 1. Nothing here says who someone is, only how the drawing is shaped.
export const SHAPE = ['height', 'weight', 'muscle', 'neck', 'shoulders', 'chest', 'torso', 'waist', 'hips', 'armLength', 'arms', 'forearms', 'legLength', 'thighs', 'calves'];
export const FEATURES = ['width', 'forehead', 'cheekbones', 'cheeks', 'jaw', 'chin', 'eyeSize', 'eyeTilt', 'eyeGap', 'eyeHeight', 'browHeight', 'browThick', 'browTilt', 'noseBridge', 'noseWidth', 'noseLength', 'noseTip', 'lipFull', 'lipWidth', 'ears', 'uneven'];
export const EYES = { brown: '#7a4a2a', dark: '#4a2c1c', hazel: '#8a6a34', amber: '#a8702c', green: '#4f7a4c', grey: '#73808a', blue: '#3f6d98', violet: '#6c528e' };
export const METALS = { gold: '#c99a3e', silver: '#b9bcc2', black: '#1d1b1c', rose: '#c07f6a' };
export const CLOTH = { charcoal: '#33363b', slate: '#4d5a66', stone: '#a79f92', sand: '#cdbb9b', sage: '#7e8b72', olive: '#5b5d43', rust: '#8d4f38', ochre: '#b98a3c', cream: '#e4dccd', navy: '#232e3f', plum: '#523643' };
export const BODIES = ['a', 'b'];

export const PLAYER = { body: 'b', skin: 'honey', hair: 'textured', hairColour: 'espresso', top: 'jacket', topColour: 'slate', bottom: 'chinos', bottomColour: 'charcoal', shoes: 'sneakers', shoeColour: 'cream', extras: [] };
// Someone new gets clothes of their own, so that friends don’t all arrive as twins.
export const newLook = (r = Math.random) => { const one = a => a[Math.floor(r() * a.length)], dark = ['charcoal', 'navy', 'olive']; return { body: one(BODIES), skin: one(['wheat', 'honey', 'bronze', 'cocoa']), hair: one(HAIR), hairColour: one(['black', 'espresso', 'chestnut', 'wine']), top: one(TOPS), topColour: one(['slate', 'sage', 'rust', 'ochre', 'cream', 'plum', 'stone']), bottom: one(BOTTOMS), bottomColour: one(dark), shoes: one(SHOES), shoeColour: one(['cream', 'charcoal', 'rust']), extras: r() < .4 ? [one(EXTRAS)] : [] }; };
export const ZOYA = { body: 'a', skin: 'honey', hair: 'layered', hairColour: 'teal', top: 'jacket', topColour: 'ochre', innerColour: 'navy', bottom: 'jeans', bottomColour: 'charcoal', shoes: 'boots', shoeColour: 'rust', extras: ['earrings'], iris: ['#6b3a1f', '#e09a4a'] };
// What makes one face different from the next: eye tilt, size and spacing, brows, lids and small marks. It comes from the
// build and skin already chosen, so a person keeps their face when they change clothes or hair.
const FACES = [{ tilt: 0, eye: 1, gap: 0, brow: 1 }, { tilt: -6, eye: 1.05, gap: .8, brow: .86, wing: 1 }, { tilt: 4, eye: .95, gap: -.8, brow: 1.25, freckles: 1 }, { tilt: -3, eye: .93, gap: .4, brow: 1.4 }, { tilt: 5, eye: 1.07, gap: 0, brow: .8, freckles: 1 }, { tilt: -7, eye: .97, gap: -.5, brow: 1.1, wing: 1, dot: 1 }];
export const FACE_COUNT = FACES.length, baseOf = l => l.base ?? Math.max(0, Object.keys(SKINS).indexOf(l.skin) * 5 + (l.body === 'b' ? 3 : 0)) % FACES.length;
export const faceOf = l => ({ ...FACES[baseOf(l)], ...(l.face || {}) });
const HEX = /^#[0-9a-f]{6}$/i, pick = (list, v, d) => (Array.isArray(list) ? list.includes(v) : typeof v === 'string' && Object.hasOwn(list, v)) ? v : d, tint = (list, v, d) => typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : pick(list, v, d);
const parts = n => [1, 3, 5].map(i => parseInt(n.slice(i, i + 2), 16)), hex = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
export const blend = (a, b, t) => { const p = parts(a), q = parts(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
// Skin on one smooth line from very fair to very deep. `warm` runs from cool (-1) to warm (1).
const SKIN_LINE = ['#fae0cf', '#f0c9ab', '#dda47c', '#c98a63', '#a57150', '#7f5541', '#5c4135', '#44312a', '#31241f'];
export const skinAt = (deep, warm = 0) => { const f = Math.min(.9999, Math.max(0, deep)) * (SKIN_LINE.length - 1), i = Math.floor(f), c = parts(blend(SKIN_LINE[i], SKIN_LINE[i + 1], f - i)), k = c[0] / 255; return hex([c[0] + warm * 3 * k, c[1] + warm * 3 * k, c[2] - warm * 17 * k]); };
// A colour as chosen, by name or as #rrggbb, with the darker or lighter one that goes with it.
export const skinOf = v => { if (Object.hasOwn(SKINS, v)) return SKINS[v]; if (!HEX.test(v)) return SKINS.honey; const [r, g, b] = parts(v), k = r / 255; return [v, hex([r * (.58 + .26 * k), g * (.54 + .17 * k), b * (.55 + .11 * k)])]; };
export const hairOf = v => Object.hasOwn(HAIR_COLOURS, v) ? HAIR_COLOURS[v] : HEX.test(v) ? [v, blend(v, '#ffffff', .16)] : HAIR_COLOURS.espresso;
export const clothOf = v => Object.hasOwn(CLOTH, v) ? CLOTH[v] : HEX.test(v) ? v : CLOTH.slate;
export const eyesOf = v => { const c = Object.hasOwn(EYES, v) ? EYES[v] : HEX.test(v) ? v : null; return c && [blend(c, '#140a08', .4), blend(c, '#ffe2b0', .3)]; };
const sliders = (names, o) => { const out = {}; if (o && typeof o === 'object') for (const n of names) { const v = Math.round(Math.min(1, Math.max(-1, +o[n] || 0)) * 100) / 100; if (v) out[n] = v; } return Object.keys(out).length ? out : null; };
// Anything unknown or missing falls back to the default, so a bad save can never break the game. The first eleven choices are as
// old as the game. The rest are left out when they are not used, so a look saved long ago reads, and looks, exactly as it did.
export const cleanLook = (l = {}, d = PLAYER) => {
  const o = {
    body: pick(BODIES, l?.body, d.body), skin: tint(SKINS, l?.skin, d.skin), hair: pick(HAIR, l?.hair, d.hair), hairColour: tint(HAIR_COLOURS, l?.hairColour, d.hairColour),
    top: pick(TOPS, l?.top, d.top), topColour: tint(CLOTH, l?.topColour, d.topColour), bottom: pick(BOTTOMS, l?.bottom, d.bottom), bottomColour: tint(CLOTH, l?.bottomColour, d.bottomColour),
    shoes: pick(SHOES, l?.shoes, d.shoes), shoeColour: tint(CLOTH, l?.shoeColour, d.shoeColour), extras: EXTRAS.filter(e => Array.isArray(l?.extras) ? l.extras.includes(e) : d.extras.includes(e)),
  }, some = (k, v) => { if (v !== null && v !== undefined && v !== false) o[k] = v; };
  some('shape', sliders(SHAPE, l?.shape)); some('features', sliders(FEATURES, l?.features)); some('eyes', tint(EYES, l?.eyes, null)); some('eyeShape', pick(EYE_SHAPES.slice(1), l?.eyeShape, null)); some('beard', pick(BEARDS.slice(1), l?.beard, null));
  if (+l?.freckles > 0) o.freckles = Math.round(Math.min(1, +l.freckles) * 100) / 100; if (Array.isArray(l?.moles)) { const m = MOLES.filter(x => l.moles.includes(x)); if (m.length) o.moles = m; }
  if (Number.isInteger(l?.base) && l.base >= 0 && l.base < FACES.length) o.base = l.base; // which face the sliders start from
  some('part', pick(PARTS.filter(p => p !== 'right'), l?.part, null)); some('hairSize', sliders(['length', 'volume'], l?.hairSize)); const way = pick(TINTS.slice(1), l?.tint?.way, null); if (way) o.tint = { way, colour: tint(HAIR_COLOURS, l.tint.colour, 'chestnut'), amount: Math.round(Math.min(1, Math.max(.1, +l.tint.amount || .5)) * 100) / 100 };
  some('innerColour', tint(CLOTH, l?.innerColour, null)); const c = {}; for (const e of o.extras) { const v = tint(METALS, l?.colours?.[e], null); if (v) c[e] = v; } if (Object.keys(c).length) o.colours = c;
  return o;
};
// What a saved outfit holds, and what a person has kept: outfits and colours. It is theirs alone and is never sent to friends.
export const WORN = ['top', 'topColour', 'innerColour', 'bottom', 'bottomColour', 'shoes', 'shoeColour', 'extras', 'colours'];
export const cleanWardrobe = w => ({
  outfits: (Array.isArray(w?.outfits) ? w.outfits : []).slice(0, 12).filter(o => o && typeof o === 'object').map((o, i) => { const l = cleanLook(o.wear || {}); return { name: String(o.name ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24) || `Outfit ${i + 1}`, wear: Object.fromEntries(WORN.filter(k => l[k] !== undefined).map(k => [k, l[k]])) }; }),
  colours: [...new Set((Array.isArray(w?.colours) ? w.colours : []).filter(c => typeof c === 'string' && HEX.test(c)).map(c => c.toLowerCase()))].slice(-16),
});
