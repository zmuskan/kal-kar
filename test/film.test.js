import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TIERS, NEUTRAL, lookOf, between, Film } from '../game/film.js';
import { aged, wetness, NOISE } from '../game/surface.js';
import { behind } from '../game/reflect.js';
import { World, LAMPS } from '../game/world.js';
import { lightAt } from '../game/daylight.js';
import { WEATHER } from '../game/hours.js';
import { ROOMS } from '../game/rooms.js';

test('a look fills in what it leaves out, and one look turns in to another', () => {
  assert.deepEqual(lookOf({}), NEUTRAL); assert.equal(lookOf({ bloom: .4 }).bloom, .4); assert.equal(lookOf({ bloom: .4 }).saturation, 1);
  const a = { exposure: 1, gain: [1, 1, 1] }, b = { exposure: 2, gain: [2, 1, 0] }; assert.equal(between(a, b, .5).exposure, 1.5); assert.deepEqual(between(a, b, .5).gain, [1.5, 1, .5]); assert.deepEqual(between(a, b, 0), lookOf(a)); assert.deepEqual(between(a, b, 1), lookOf(b));
});

test('a phone is asked for no extra passes, and draws straight to the screen', () => {
  assert.equal(TIERS.low.passes, false); assert.ok(TIERS.high.ao > TIERS.standard.ao); assert.equal(TIERS.standard.shafts, 0);
  let drawn = 0; const renderer = { extensions: { has: () => true }, render: () => drawn++, setRenderTarget: () => assert.fail('no targets on a phone') }, film = new Film(renderer, { tier: 'low' }); assert.equal(film.on, false); film.render({}, {}, { bloom: 1 }); assert.equal(drawn, 1);
  const old = new Film({ extensions: { has: () => false } }, { tier: 'high' }); assert.equal(old.on, false, 'a graphics card that can not hold bright light does without');
});

test('ageing a material puts all of its code in, and only what was asked for', () => {
  const build = o => { const s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }, m = aged({}, o); m.onBeforeCompile(s); return { ...s, key: m.customProgramCacheKey() }; }, rain = wetness();
  const wall = build({ grime: .3, runs: .5, fallen: 1, cracks: .5, wet: 'wall', rain }), road = build({ wet: 'ground', rain }), plain = build({ vary: .1 });
  assert.ok(wall.fragmentShader.includes(NOISE)); assert.match(wall.fragmentShader, /brick/); assert.match(wall.fragmentShader, /raised\(-vViewPosition/); assert.equal(wall.uniforms.uWet, rain.uWet, 'one rain for everything'); assert.match(road.fragmentShader, /texture2D\(tMirror/); assert.doesNotMatch(wall.fragmentShader, /texture2D\(tMirror/); assert.doesNotMatch(plain.fragmentShader, /uWet|brick|warped\(vW/); assert.equal(new Set([wall.key, road.key, plain.key]).size, 3);
  for (const s of [wall, road, plain]) { const open = (s.fragmentShader.match(/{/g) || []).length, shut = (s.fragmentShader.match(/}/g) || []).length; assert.equal(open, shut); assert.doesNotMatch(s.fragmentShader, /undefined|NaN/); }
});

test('the eye behind a mirror is as far behind as you are in front, and the wet road looks up from below', () => {
  const cam = new THREE.PerspectiveCamera(50, 1.5, .08, 420), eye = new THREE.PerspectiveCamera(); cam.position.set(1, 1.6, 3); cam.lookAt(0, 1.5, 0); cam.updateMatrixWorld();
  behind(eye, cam, new THREE.Vector3(0, 1.5, 0), new THREE.Vector3(0, 0, 1)); assert.ok(Math.abs(eye.position.z + 3) < 1e-6 && Math.abs(eye.position.x - 1) < 1e-6 && Math.abs(eye.position.y - 1.6) < 1e-6);
  behind(eye, cam, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0)); assert.ok(Math.abs(eye.position.y + 1.6) < 1e-6 && Math.abs(eye.position.x - 1) < 1e-6);
});

test('every hour, weather and room has a finish made of real numbers', () => {
  const w = Object.create(World.prototype); w.scene = { fog: { color: new THREE.Color('#888') } }; const ok = l => { for (const k of ['bloom', 'threshold', 'saturation', 'contrast', 'vignette', 'grain', 'ao']) assert.ok(Number.isFinite(l[k]) && l[k] >= 0, k); for (const k of ['lift', 'gamma', 'gain']) assert.ok(l[k].every(Number.isFinite), k); assert.ok(l.saturation > .6 && l.saturation < 1.3 && l.haze.amount >= 0 && l.haze.amount < .05); };
  for (let h = 0; h < 24; h += .5) for (const air of Object.values(WEATHER)) { w.now = lightAt(h); w.weather = air; w.indoors = false; ok(w.look(false)); }
  for (const room of ['flat', ...Object.keys(ROOMS)]) { assert.ok(LAMPS[room], `lamps for ${room}`); w.indoors = true; w.room = room; ok(w.look(false)); } assert.equal(w.look(true).grain, 0, 'no moving grain when less movement is asked for');
});
