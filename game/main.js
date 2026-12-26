// Starts the game and runs one step per frame. Each part of the game lives in its own file.
import * as THREE from 'three';
import { buildCity, DISTRICTS, START, districtAt, groundAt } from './city.js';
import { materials } from './materials.js';
import { World } from './world.js';
import { Character } from './character.js';
import { Player } from './player.js';
import { ChaseCamera } from './camera.js';
import { Input } from './input.js';
import { PLAYER, ZOYA, cleanLook } from './looks.js';
import { Companion } from './companion.js';
import { HOME_START, inHome } from './home.js';
import { wardrobe, cityMap } from './panels.js';

const $ = s => document.querySelector(s), view = $('#view'), ask = new URLSearchParams(location.search);
const saved = (() => { try { return JSON.parse(localStorage.getItem('kk-world')) || {}; } catch { return {}; } })(), save = o => { Object.assign(saved, o); try { localStorage.setItem('kk-world', JSON.stringify(saved)); } catch { /* private mode: the visit still works */ } };
const phone = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rest = () => new Promise(r => setTimeout(r)), step = async (n, text) => { $('#bar i').style.transform = `scaleX(${n})`; $('#loading p').textContent = text; await rest(); };

function sorry(title, text) { $('#loading').hidden = true; $('#sorry').hidden = false; $('#sorry h2').textContent = title; $('#sorry p').textContent = text; }

async function start() {
  let renderer; const quality = ['low', 'high'].includes(ask.get('quality')) ? ask.get('quality') : saved.quality || (phone || (navigator.deviceMemory || 8) < 4 ? 'low' : 'high'), high = quality === 'high';
  try { renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' }); } catch { return sorry('This browser can\u2019t show the 3D city', 'It needs WebGL 2. Try a recent version of Chrome, Edge, Firefox or Safari, or turn on hardware acceleration in your browser settings.'); }
  view.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; sorry('The city stopped drawing', 'Your device ran out of graphics memory. Reload the page to come back. Your place is saved.'); });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .08, 420); let scale = Math.min(devicePixelRatio, high ? 1.75 : 1.25), running = true;
  const resize = () => { renderer.setPixelRatio(scale); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();

  await step(.15, 'Laying the streets'); const city = buildCity();
  await step(.45, 'Painting the walls'); const mats = materials(high); const meshes = city.kit.build(mats, scene, !high);
  await step(.6, 'Waiting for the evening light'); const world = new World(renderer, scene, quality); world.lamps(city.lamps);
  await step(.75, 'Getting you dressed'); const body = new Character(cleanLook(saved.look || PLAYER), { detail: high ? .8 : .5 }); const zoya = new Character(ZOYA, { iris: ZOYA.iris, mark: true, detail: high ? .8 : .5 }); await Promise.all([body.ready, zoya.ready]); scene.add(body.group, zoya.group);
  const map = { solids: city.solids, ground: (x, z) => groundAt(x, z, city.floors) }, at = saved.at && (Math.max(Math.abs(saved.at.x), Math.abs(saved.at.z)) < 97 || inHome(saved.at.x, saved.at.z)) ? saved.at : START;
  const player = new Player(body, at, map), chase = new ChaseCamera(camera, city.solids); chase.yaw = player.turn; world.inside(inHome(at.x, at.z), meshes); const friend = new Companion(zoya, map); friend.join(player);
  const input = new Input(view, { stick: $('#stick'), runButton: $('#run'), useButton: $('#use'), keys: $('#keys') });
  await step(.9, 'Opening the shutters'); await renderer.compileAsync(scene, camera);

  // Going through a door or across the city: a short fade, then you are both there.
  const go2 = async to => { input.on = false; input.release(); $('#fade').classList.add('on'); await new Promise(r => setTimeout(r, calm ? 0 : 300)); player.p.set(to.x, map.ground(to.x, to.z), to.z); player.turn = to.turn; player.speed = 0; player.face = undefined; chase.yaw = to.turn; chase.pitch = .14; chase.first = true; world.inside(inHome(to.x, to.z), meshes); friend.join(player); $('#fade').classList.remove('on'); input.on = true; };
  const busy = on => { document.body.classList.toggle('busy', on); input.on = !on; input.release(); if (!on) view.focus(); };
  const openMap = () => { if (!input.on) return; busy(true); const d = districtAt(player.p.x, player.p.z), a = d === 'flat' ? { x: -14, z: 51, turn: player.turn, district: 'home' } : { x: player.p.x, z: player.p.z, turn: player.turn, district: d }; cityMap($('#panels'), a, { done: () => busy(false), travel: id => go2(TRAVEL[id]) }); };
  const openWardrobe = () => { busy(true); const before = body.look; player.face = Math.PI * 1.5; const y = chase.yaw; chase.portrait = innerWidth < 700 ? 'low' : 'side'; chase.yaw = Math.PI / 2; chase.pitch = .02; chase.dist = 2.5; wardrobe($('#panels'), before, { change: l => { body.dress(l); player.body.group.visible = true; }, done: l => { body.dress(l || before); if (l) { save({ look: l }); tell('Saved. That is you now.'); } chase.portrait = null; chase.dist = 3.9; chase.yaw = y; busy(false); } }); };
  const tell = text => { $('#note').textContent = text; $('#note').hidden = false; note = 5; }, ACT = { 'home-door': () => go2(HOME_START), leave: () => go2({ x: -6.6, z: 51, turn: Math.PI / 2 }), wardrobe: openWardrobe, 'city-map': openMap };
  $('#map').onclick = openMap; addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.target.closest?.('input,textarea')) openMap(); });

  // The guide shows once, and again whenever it is asked for.
  const guide = $('#guide'); document.body.classList.toggle('touch', phone); const show = on => { guide.hidden = !on; input.on = !on; input.release(); if (on) $('#guide button').focus(); else { save({ guided: true }); view.focus(); } };
  $('#guide button').onclick = () => show(false); $('#help').onclick = () => show(guide.hidden); addEventListener('keydown', e => { if (e.code === 'Escape' && !guide.hidden) show(false); if (e.key === '?') show(guide.hidden); });
  if (document.body.classList.contains('touch') === false) addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });

  let where = '', spot = null, quiet = false, note = 0, clock = 0, last = performance.now(), slow = 0, seen = 0, kept = 0; const go = new THREE.Vector3(), place = $('#place'), prompt = $('#prompt');
  const tick = dt => {
    clock += dt; const i = input.read(dt); if (i.turn[0] || i.turn[1]) chase.look(i.turn[0], i.turn[1]); if (i.wheel !== 1) chase.zoom(i.wheel); chase.basis(go, i.x, i.y); player.update(dt, clock, go, i.run); chase.update(dt, player, calm); friend.update(dt, clock, player, camera.position); if (chase.portrait) zoya.group.visible = false; world.update(clock, player.p); mats.time.value = calm ? 0 : clock;
    const d = districtAt(player.p.x, player.p.z); if (d !== where) { where = d; place.innerHTML = ''; const b = document.createElement('b'); b.textContent = DISTRICTS[d].name; place.append(b, ` ${DISTRICTS[d].hint}`); place.classList.remove('in'); void place.offsetWidth; place.classList.add('in'); }
    const near = city.spots.find(s => Math.hypot(s.x - player.p.x, s.z - player.p.z) < s.r) || null; if (near !== spot || (note > 0) !== quiet) { spot = near; quiet = note > 0; prompt.hidden = !spot || quiet; $('#use').disabled = !spot; document.querySelector('[data-key=KeyE]').disabled = !spot; if (spot) prompt.lastElementChild.textContent = spot.act ? spot.label : `Look at ${spot.label}`; }
    if (i.used && spot && player.interact === 0) { player.interact = 1.1; player.face = Math.atan2(spot.x - player.p.x, spot.z - player.p.z); const act = ACT[spot.id]; if (act) setTimeout(act, calm ? 0 : 420); else tell(NOTES[spot.id]); } if (note > 0 && (note -= dt) <= 0) $('#note').hidden = true;
    if ((kept += dt) > 3) { kept = 0; save({ at: { x: +player.p.x.toFixed(2), z: +player.p.z.toFixed(2), turn: +player.turn.toFixed(2) } }); }
  };
  const frame = now => {
    if (!running) return; requestAnimationFrame(frame); const real = (now - last) / 1000; last = now; if (document.hidden) return; tick(Math.min(.05, real)); renderer.render(scene, camera);
    // If the device struggles, draw fewer pixels before anything else is lost.
    if (real < .5) { seen++; if (real > 1 / 34) slow++; if (seen === 90) { if (slow > 45 && scale > .7) { scale = Math.max(.65, scale * .82); resize(); } seen = slow = 0; } }
  };
  window.kk = { tick, draw: () => renderer.render(scene, camera), stop: () => { running = false; }, player, chase, camera, scene, renderer, input, city, Character, world, friend, go2 }; // for tests
  $('#loading').hidden = true; if (!saved.guided) show(true); else view.focus(); if (!ask.has('still')) requestAnimationFrame(frame);
}
const TRAVEL = { hub: { x: 6, z: 14.4, turn: Math.PI }, home: { x: -5.6, z: 53, turn: Math.PI }, work: { x: 5.6, z: -41, turn: Math.PI }, learn: { x: -66, z: -5.6, turn: -Math.PI / 2 }, play: { x: 49, z: 0, turn: Math.PI / 2 } };
const NOTES = { desk: 'Your desk. Work sessions will start here.', 'studio-door': 'Upar Co-work. Career missions will start here.', 'library-door': 'City Library. Learning missions will start here.', 'park-pond': 'Neem Park. Recreation missions will start here.' };
start().catch(e => { console.error(e); sorry('The city didn\u2019t load', 'Reload the page to try again.'); });
