// The character: what may be saved, that old looks stay as they were, and that every choice builds a whole body.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cleanLook, cleanWardrobe, skinAt, skinOf, hairOf, eyesOf, HAIR, TOPS, BOTTOMS, SHOES, EXTRAS, BEARDS, SHAPE, FEATURES, PLAYER } from '../game/looks.js';
import { frameOf } from '../game/character.js';
import { seated } from '../game/anchors.js';
import { headMesh, skull, HEAD } from '../game/head.js';
import { addHair, addBeard } from '../game/hair.js';
import { SkinBuilder } from '../game/skin.js';
import { voiceFor, access, FREE, LATER } from '../src/access.js';

const OLD = { body: 'a', skin: 'cocoa', hair: 'braid', hairColour: 'wine', top: 'kurta', topColour: 'plum', bottom: 'skirt', bottomColour: 'cream', shoes: 'loafers', shoeColour: 'rust', extras: ['glasses', 'dupatta'] };
test('a look saved before the creator existed comes back exactly as it was', () => { assert.deepEqual(cleanLook(OLD), OLD); assert.deepEqual(cleanLook(PLAYER), PLAYER); });
test('a new look survives being saved, and nonsense in it does not', () => {
  const l = cleanLook({ ...OLD, skin: '#8A5C40', hairColour: '#112233', shape: { height: 1, weight: -.333333, wings: 1, waist: 9 }, features: { jaw: .5, chin: 'x' }, eyes: 'green', eyeShape: 'monolid', beard: 'full', freckles: .456, moles: ['chin', 'nose'], base: 3, tint: { way: 'ombre', colour: '#ff0000', amount: 7 }, hairSize: { length: .5 }, extras: ['necklace'], colours: { necklace: 'silver', watch: 'gold' }, secret: 'no' });
  assert.deepEqual(cleanLook(JSON.parse(JSON.stringify(l))), l); assert.equal(l.skin, '#8a5c40'); assert.deepEqual(l.shape, { height: 1, weight: -.33, waist: 1 }); assert.deepEqual(l.features, { jaw: .5 }); assert.deepEqual(l.moles, ['chin']); assert.equal(l.tint.amount, 1); assert.deepEqual(l.colours, { necklace: 'silver' }); assert.ok(!('secret' in l));
  for (const bad of [null, 5, 'x', { shape: 'x', features: [], tint: 4, colours: 3, base: 99, skin: '#12', extras: 'no' }]) assert.deepEqual(cleanLook(bad), PLAYER);
});
test('skin runs smoothly from very fair to very deep', () => { let last = 999; for (let i = 0; i <= 40; i++) { const c = skinAt(i / 40), n = parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5), 16); assert.match(c, /^#[0-9a-f]{6}$/); assert.ok(n < last && last - n < 60 || last === 999, c); last = n; } assert.equal(skinOf('honey').length, 2); assert.equal(hairOf('#445566')[0], '#445566'); assert.equal(eyesOf(undefined), null); });
test('a wardrobe holds clothes and colours, never a face or a body', () => {
  const w = cleanWardrobe({ outfits: [{ name: '  <b>Office</b> ', wear: { ...OLD, shape: { weight: 1 } } }, null, ...Array(20).fill({ wear: {} })], colours: ['#AABBCC', '#aabbcc', 'red'] });
  assert.equal(w.outfits.length, 11); assert.equal(w.outfits[0].name, 'bOffice/b'); assert.deepEqual(Object.keys(w.outfits[0].wear).sort(), ['bottom', 'bottomColour', 'extras', 'shoeColour', 'shoes', 'top', 'topColour']); assert.deepEqual(w.colours, ['#aabbcc']); assert.deepEqual(cleanWardrobe(null), { outfits: [], colours: [] });
});
test('the sliders change the body in the right places, and it can still sit down', () => {
  for (const body of ['a', 'b']) {
    const f = s => frameOf(body, {}, s), plain = f({}); assert.ok(f({ height: 1 }).head - f({ height: -1 }).head > .3); assert.ok(f({ legLength: 1 }).hip > plain.hip); assert.equal(f({ torso: 1 }).hip, plain.hip); assert.ok(f({ torso: 1 }).shoulder > plain.shoulder); assert.ok(f({ armLength: 1 }).arm > plain.arm); assert.ok(f({ shoulders: 1 }).armX > plain.armX); assert.ok(f({ weight: 1 }).away > 0 && plain.away === 0);
    for (const s of [{}, ...SHAPE.flatMap(n => [{ [n]: 1 }, { [n]: -1 }]), { height: -1, weight: 1, legLength: -1 }, { height: 1, legLength: 1, torso: 1 }]) { const q = f(s); assert.ok(0 < q.ankle && q.ankle < q.knee && q.knee < q.hip && q.hip < q.spine && q.spine < q.chest && q.chest < q.shoulder && q.shoulder < q.neck && q.neck < q.head && q.eyes > q.head, JSON.stringify(s)); const k = seated(q, .45); assert.ok(k.hip > .45 && k.hip < .7 && k.knee.z > 0 && Math.abs(k.ankle.y - q.ankle) < 1e-9); }
  }
});
test('hair, ears and hats follow the head, whatever its shape', () => { for (const n of FEATURES) for (const v of [-1, 1]) { const m = headMesh(true, { [n]: v }), fit = skull({ [n]: v }), p = new THREE.Vector3(.07, .09, 0); fit(p); assert.ok(m.pos.every(Number.isFinite)); assert.ok(p.x > .055 && p.x < .085, n); } });
test('every hairstyle and beard builds, in every size, parting and tint', () => {
  const names = ['head', 'hair', 'tips'].map(name => Object.assign(new THREE.Bone(), { name })), f = { chin: 1.46, neck: 1.42, shoulderX: .14 }; HEAD.makeTranslation(0, 1.46, 0);
  for (const s of HAIR) for (const look of [{ part: 'left', hairSize: { length: 1, volume: 1 }, tint: { way: 'highlights', colour: 'teal', amount: .5 } }, { extras: ['beanie'], hairSize: { length: -1 } }]) { const b = new SkinBuilder(names, .5); b.kind = 'hair'; addHair(b, s, ['#222222', '#444444'], f, look); const g = b.merge(); for (const k of ['position', 'color', 'uv', 'skinWeight']) assert.ok([...g.attributes[k].array].every(Number.isFinite), `${s} ${k}`); g.computeBoundingBox(); if (look.extras) assert.ok(g.boundingBox.max.y < 1.46 + .262, `${s} fits under a hat`); }
  for (const s of BEARDS) { const b = new SkinBuilder(names, .5); b.kind = 'hair'; addBeard(b, s, ['#222222', '#444444'], true); assert.equal(b.parts.length > 0, !['none', 'stubble'].includes(s)); }
  assert.ok(TOPS.length >= 14 && BOTTOMS.length >= 10 && SHOES.length >= 6 && EXTRAS.length >= 20);
});
test('voice is silent in a browser unless it is switched on for everyone', () => { for (const VOICE of [undefined, '', 'off', 'app', 'yes']) assert.equal(voiceFor({ VOICE }), false); assert.equal(voiceFor({ VOICE: 'app' }, 'app'), true); assert.equal(voiceFor({ VOICE: 'on' }), true); assert.equal(voiceFor({}, 'app'), false); });
test('everything in the game is free, and nothing else can be used yet', async () => {
  const none = access(async () => []), some = access(async () => [{ feature: 'extra_rooms', yes: 1 }]), env = access(async (q, u, f) => (f === 'extra_rooms' || !f ? [{ feature: 'extra_rooms', yes: 1 }] : []), { FEATURES: 'extra_rooms, extra_wardrobe, free_money' });
  for (const f of FREE) assert.equal(await none.can('u', f), true); for (const f of LATER) assert.equal(await some.can('u', f), false, `${f} is off`); assert.deepEqual(await some.list('u'), FREE); assert.equal(await env.can('u', 'extra_rooms'), true); assert.equal(await env.can('u', 'extra_wardrobe'), false); assert.equal(await env.can('u', 'free_money'), false);
});
