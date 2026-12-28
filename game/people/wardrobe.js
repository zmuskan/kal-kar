// Which models and pictures each choice in the character creator is made of.
const mh = (name, picture, more) => ({ file: `clothing/cloth_${name}_01_v001.glb`, picture: `outfit_${picture}`, bumps: `outfit_${picture}_normal`, ...more });
const own = (name, weave, more) => ({ file: `clothing/cloth_${name}_01_v001.glb`, picture: `weave_${weave}`, bumps: `weave_${weave}_normal`, wrap: true, tile: 4, ...more });
const hair = (id, more) => ({ file: `hair/mh_${id}.glb`, picture: `hair_${id}`, ...more });
const shoe = (n, more) => ({ file: `clothing/mh_shoes0${n}.glb`, picture: `outfit_shoes0${n}`, rough: .6, bumps: [1, 4].includes(n) ? `outfit_shoes0${n}_normal` : null, ...more });
const made = id => ({ file: `hair/hair_${id}_01_v001.glb`, picture: `hair_${id}_01_v001` });
export const HAIRS = {
  boxbraids: made('boxbraids'), locs: made('locs'), longcurls: made('curls'), curls: hair('short01'),
  long: hair('long01'), bob: hair('toigo_curled_under_bob'), ponytail: hair('ponytail01'), textured: hair('culturalibre_hair_02'), swept: hair('short02'), crop: hair('short04'), bun: hair('elvs_reverse_french_braid_bun'), braid: hair('elvs_french_braid_variation'), wavy: { file: 'hair/hair_wavy_01_v001.glb', picture: 'hair_long01' }, layered: hair('culturalibre_hair_01'), fringe: hair('toigo_curled_under_bob_with_bangs'), halfup: hair('braid01'), lowbun: hair('elvs_double_mh_braid'), pixie: hair('short01'), afro: hair('afro01'),
};
const ind = (name, more) => ({ file: `clothing/cloth_${name}_01_v001.glb`, picture: `cloth_${name}_01_v001`, bumps: `cloth_${name}_01_v001_n`, ...more }); // trims: the colours of borders and buttons; 'second' is the player's second colour
export const TOPS = {
  kurta: ind('kurta', { trims: ['#efe6d2'] }), sherwani: ind('sherwani', { trims: ['#c9a24a', 'second'] }), sari: ind('sari', { alone: true, trims: ['#c79a3c', 'second'], sheen: .45 }),
  tee: mh('tee', 'male_casualsuit06'), shirt: mh('shirt', 'male_casualsuit01'), jacket: mh('jacket', 'male_casualsuit05'), blazer: mh('blazer', 'toigo_suit_with_jacket_and_bowtie', { bumps: null }), coat: mh('coat', 'toigo_suit_with_jacket_and_bowtie', { bumps: null }), dress: mh('dress', 'toigo_halter_dress_midi', { alone: true, bumps: null }),
  tank: own('tank', 'knit'), oversized: mh('oversized', 'male_casualsuit06'), hoodie: own('hoodie', 'knit', { sheen: .4 }),
};
export const BOTTOMS = { salwar: ind('salwar'), jeans: mh('jeans', 'male_casualsuit01'), chinos: mh('chinos', 'toigo_suit_with_jacket_and_bowtie', { bumps: null }), shorts: mh('shorts', 'female_casualsuit02'), leggings: mh('leggings', 'female_sportsuit01'), joggers: own('joggers', 'knit'), wide: own('wide', 'twill'), cargo: own('cargo', 'twill'), skirt: own('skirt', 'plain'), midi: own('midi', 'plain') };
export const SHOES = { sneakers: shoe(5), boots: shoe(1), loafers: shoe(4) };
// Choices that have no model of their own yet. The nearest finished piece is worn in their place.
const STAND_IN = { nehru: 'blazer', anarkali: 'kurta', sandals: 'loafers', kolhapuri: 'loafers', juttis: 'loafers', coils: 'afro', puffs: 'afro', twists: 'boxbraids', cornrows: 'braid' };
for (const [all, names] of [[TOPS, ['nehru', 'anarkali']], [SHOES, ['sandals', 'kolhapuri', 'juttis']], [HAIRS, ['coils', 'puffs', 'twists', 'cornrows']]]) for (const n of names) all[n] ??= all[STAND_IN[n]];
// Everything else a person can wear. `crown` is how high above the eyes a hat sits, in front and behind: the hair above that line is tucked away.
const acc = (id, more) => ({ file: `accessories/acc_${id}_01_v001.glb`, picture: null, ...more }), METAL = { metal: .75, rough: .3, sheen: 0 }, cloth = weave => ({ picture: `weave_${weave}`, bumps: `weave_${weave}_normal`, wrap: true, tile: 3 });
export const EXTRA = {
  dupatta: ind('dupatta', { dye: '#b4552d', trims: ['#d9b45c'], sheen: .4 }), turban: ind('turban', { dye: '#a8452e', crown: [.0, -.03] }), hijab: ind('hijab', { dye: '#5d6b74' }),
  glasses: acc('glasses', { dye: '#1d1b1c', rough: .35, sheen: 0 }), sunglasses: acc('sunglasses', { dye: '#1d1b1c', rough: .12, sheen: 0 }), earrings: acc('earrings', { dye: '#c99a3e', ...METAL }), jhumkas: acc('jhumkas', { dye: '#c99a3e', ...METAL }), nosepin: acc('nosepin', { dye: '#e3c06a', ...METAL }), bindi: acc('bindi', { dye: '#8f1d2c', rough: .6 }),
  beanie: acc('beanie', { dye: '#6e4a52', crown: [.066, .004], ...cloth('knit') }), cap: acc('cap', { dye: '#33363b', crown: [.05, .012], ...cloth('twill') }), hairband: acc('hairband', { dye: '#b4552d', rough: .5 }), gajra: acc('gajra', { dye: '#f4efe2', rough: .8 }), necklace: acc('necklace', { dye: '#c99a3e', ...METAL }), headphones: acc('headphones', { dye: '#4a4d52', rough: .45, sheen: 0 }),
  scarf: acc('scarf', { dye: '#8d4f38', ...cloth('knit') }), watch: acc('watch', { dye: '#b98a3c', rough: .35, metal: .4, sheen: 0 }), bangles: acc('bangles', { dye: '#c99a3e', ...METAL }), backpack: acc('backpack', { dye: '#5b5d49', ...cloth('twill') }), tote: acc('tote', { dye: '#cdbb9b', ...cloth('plain') }),
};
// Some things aren't worn together: a sari has its own drape, and a hijab covers the hair and lies where a dupatta would.
const worn = (e, look) => EXTRA[e] && !(e === 'dupatta' && (look.top === 'sari' || look.extras.includes('hijab'))) && !(e === 'turban' && look.extras.includes('hijab'));
export function dressing(look) {
  if (look.face?.pieces) return look.face.pieces; const out = [], top = TOPS[look.top], add = (kind, colour, p) => { if (p) out.push({ kind, colour, ...p }); };
  if (!look.extras?.includes('hijab')) add('hair', 'hair', HAIRS[look.hair]); add('top', 'topColour', top); if (!top?.alone) add('bottom', 'bottomColour', BOTTOMS[look.bottom]); add('shoes', 'shoeColour', SHOES[look.shoes]); for (const e of look.extras || []) if (worn(e, look)) out.push({ kind: 'extra', name: e, colour: look.colours?.[e] || EXTRA[e].dye, ...EXTRA[e] }); return out;
}
