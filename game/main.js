// Starts the game and runs one step per frame. Each part of the game lives in its own file.
import * as THREE from 'three';
import { buildCity, DISTRICTS, START, districtAt, groundAt } from './city.js';
import { materials } from './materials.js';
import { World } from './world.js';
import { Character } from './character.js';
import { Player } from './player.js';
import { ChaseCamera } from './camera.js';
import { Input } from './input.js';
import { PLAYER, ZOYA, cleanLook, newLook } from './looks.js';
import { Companion } from './companion.js';
import { HOME_START } from './home.js';
import { wardrobe, cityMap } from './panels.js';
import { api, connect } from './api.js';
import { talkBox } from './talk.js';
import { play } from './voice.js';
import { draftPanel, planPanel, whyNot, carePanel } from './plan.js';
import { Ways } from './ways.js';
import { Compass } from './compass.js';
import { PLACES } from './places.js';
import { ROOMS, roomAt, enter } from './rooms.js';
import { Crowd, Traffic } from './crowd.js';
import { Daily } from './daily.js';
import { Friends, Bubbles, friendsPanel, colourOf } from './friends.js';
import { Kit } from './kit.js';
import { auto, scooter } from './street.js';
import { Changes, NEWS } from './changes.js';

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

  await step(.1, 'Laying the streets'); await Promise.race([Promise.all([document.fonts.load('600 40px Mukta', '\u091a'), document.fonts.load('600 40px Mukta', 'A')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {}); const city = buildCity();
  await step(.45, 'Painting the walls'); const mats = materials(high); const meshes = city.kit.build(mats, scene, !high, 40);
  await step(.6, 'Waiting for the evening light'); const world = new World(renderer, scene, quality); world.lamps(city.lamps);
  await step(.75, 'Getting you dressed'); let life = await connect(); const body = new Character(cleanLook(life.look || saved.look || PLAYER), { detail: high ? .8 : .5 }); const zoya = new Character(ZOYA, { iris: ZOYA.iris, mark: true, detail: high ? .8 : .5 }); await Promise.all([body.ready, zoya.ready]); scene.add(body.group, zoya.group);
  const map = { solids: city.solids, ground: (x, z) => groundAt(x, z, city.floors) }, at = saved.at && (Math.max(Math.abs(saved.at.x), Math.abs(saved.at.z)) < 97 || roomAt(saved.at.x, saved.at.z)) ? saved.at : START;
  const player = new Player(body, at, map), chase = new ChaseCamera(camera, city.solids); chase.yaw = player.turn; world.inside(roomAt(at.x, at.z), meshes); const friend = new Companion(zoya, map); const changes = new Changes(scene, mats, city); changes.show(life.unlocks, life.progress, !!roomAt(at.x, at.z));
  const ways = new Ways(city.solids), compass = new Compass($('#compass'), scene, ways, city.solids); compass.arrived = p => tell(`You\u2019re at ${p.name}.`);
  const input = new Input(view, { stick: $('#stick'), runButton: $('#run'), useButton: $('#use'), keys: $('#keys') });
  await step(.9, 'Opening the shutters'); await renderer.compileAsync(scene, camera);

  // Going through a door or across the city: a short fade, then you are both there.
  const go2 = async to => { input.on = false; input.release(); $('#fade').classList.add('on'); await new Promise(r => setTimeout(r, calm ? 0 : 300)); if (player.seat || player.pose) player.stand(); player.p.set(to.x, map.ground(to.x, to.z), to.z); player.turn = to.turn; player.speed = 0; player.face = undefined; chase.yaw = to.turn; chase.pitch = .14; chase.first = true; world.inside(roomAt(to.x, to.z), meshes); changes.show(life.unlocks, life.progress, !!roomAt(to.x, to.z)); alone(); $('#fade').classList.remove('on'); input.on = true; };
  const busy = on => { document.body.classList.toggle('busy', on); input.on = !on; input.release(); if (!on) view.focus(); };
  // Two steps from a door, looking at it.
  const stand = p => { const x = Math.abs(p.x) > Math.abs(p.z), a = x ? 'x' : 'z', b = x ? 'z' : 'x', q = { x: p.x, z: p.z }; if (Math.abs(p[b]) > 4) q[b] -= Math.sign(p[b]) * 1.7; else q[a] -= Math.sign(p[a]) * 2.4; return { ...q, turn: Math.atan2(p.x - q.x, p.z - q.z) }; };
  const openMap = () => { if (!input.on) return; busy(true); const d = districtAt(player.p.x, player.p.z), inside = d === 'flat' ? OUT : ROOMS[d]?.out, a = inside ? { x: inside.x, z: inside.z, turn: inside.turn } : { x: player.p.x, z: player.p.z, turn: player.turn, district: d }; cityMap($('#panels'), a, { places: PLACES, people: friends.dots().filter(f => f.x < 300), route: compass.path, done: () => busy(false), way: p => { compass.go(p && { ...p }); if (p) tell(`Follow the marks to ${p.name}.`); if (p && inside) go2(inside); }, travel: p => { compass.go(null); go2(stand(p)); } }); };
  const openWardrobe = () => { busy(true); const before = body.look; player.face = Math.PI * 1.5; const y = chase.yaw; chase.portrait = innerWidth < 700 ? 'low' : 'side'; chase.yaw = Math.PI / 2; chase.pitch = .02; chase.dist = 2.5; wardrobe($('#panels'), before, { change: l => { body.dress(l); player.body.group.visible = true; }, done: l => { body.dress(l || before); if (l) { save({ look: l }); if (!life.local) api('PATCH', '/api/world', { look: l }).catch(() => {}); tell('Saved. That is you now.'); } chase.portrait = null; chase.dist = 3.9; chase.yaw = y; busy(false); } }); };
  const tell = text => { $('#note').textContent = text; $('#note').hidden = false; note = 5; }, ACT = { 'home-door': () => go2(HOME_START), leave: () => go2(OUT), wardrobe: openWardrobe, 'city-map': openMap, desk: () => openPlan(), 'studio-door': () => go2(enter('cowork')), 'library-door': () => go2(enter('class')), 'gym-door': () => go2(enter('gym')), 'dhaba-door': () => go2(enter('dhaba')), 'park-pond': () => openPlan('play'), auto: openMap, order: () => daily.eat(), workout: () => daily.ask('gym'), bed: () => daily.bed(), chai: () => treat('Raju', 'Cutting chai. Do minute, phir wapas kaam.'), puri: () => treat('Gopal', 'Ek plate, teekha normal.') };
  for (const id of Object.keys(ROOMS)) { ACT[`out-${id}`] = () => go2(ROOMS[id].out); ACT[`work-${id}`] = () => { const s = daily.seatNear(id); if (s) daily.sit(s); else tell('Every desk is taken. Try again in a minute.'); }; } ACT.desk = () => { const s = city.seats.find(q => roomAt(q.x, q.z) === 'flat'); if (s) player.sit(s); daily.ask('home'); };
  const treat = (name, text) => { const q = crowd.list.find(x => x.name === name); if (q) { crowd.speak(q, player.p); bubbles.say(name, text); bubbles.put(name, q); } };
  const settings = { voice: !!saved.voice, volume: saved.volume ?? .8, keep: () => save({ voice: settings.voice, volume: settings.volume }) }, root = $('#panels'), care = () => { busy(true); carePanel(root, () => busy(false)); };
  // Friends, neighbours and traffic
  const bubbles = new Bubbles($('#bubbles')), friends = new Friends(scene, bubbles, { detail: high ? .5 : .35, on: { note: text => tell(text), lost: text => tell(text), care: () => care() } }); friends.roomOf = (x, z) => roomAt(x, z);
  const crowd = new Crowd(scene, city, ways, map.ground, { high, calm, zoya }), model = (draw, o) => { const k = new Kit(), group = new THREE.Group(); draw(k); k.build(mats, group); return { group, ...o }; };
  const traffic = new Traffic(scene, [model(k => auto(k, false), { len: 1.3, wide: .7, fast: 5.2 }), model(k => scooter(k, '#4d5a66', false), { len: .9, wide: .35, fast: 6 }), model(k => auto(k, false), { len: 1.3, wide: .7, fast: 4.6 }), ...(high ? [model(k => scooter(k, '#7a4a3a', false), { len: .9, wide: .35, fast: 5.4 }), model(k => auto(k, false), { len: 1.3, wide: .7, fast: 5 })] : [])], city.solids);
  for (const [i, c] of traffic.cars.entries()) { const bike = c.len < 1, who = new Character({ body: i % 2 ? 'a' : 'b', hair: ['crop', 'ponytail', 'swept', 'bob', 'textured'][i], skin: ['cocoa', 'wheat', 'bronze', 'honey', 'cocoa'][i], top: i % 2 ? 'kurta' : 'tee', topColour: ['sand', 'plum', 'stone', 'sage', 'ochre'][i], bottomColour: 'charcoal' }, { detail: .25 }); for (const m of who.meshes) m.castShadow = false; who.group.position.set(0, bike ? .28 : .5, bike ? -.05 : .12); c.group.add(who.group); c.rider = who; c.sits = .5; }
  // You control one person: yourself. Zoya walks about on her own until you talk to her or sit down to work.
  const alone = () => { const q = crowd.zoya; if (friend.seat || !q.off) return; q.off = false; if (friend.p.x < 300 && ways.open(friend.p.x, friend.p.z)) { q.p = { x: friend.p.x, y: friend.p.y, z: friend.p.z }; q.turn = friend.turn; } q.path = null; q.wait = 1.5; }, together = () => { crowd.zoya.off = true; friend.heading = player.turn; };
  const daily = new Daily({ scene, mats, city, crowd, friends, player, chase, input, root, settings, life: () => life, set: (w, add) => { life = add ? { ...life, ...add } : { ...w, at: performance.now() }; hud(); }, busy: on => busy(on), tell: text => tell(text), care: () => care(), go: to => go2(to), where: () => roomAt(player.p.x, player.p.z), current: () => current(), end: how => finish(how), celebrate: w => { zoya.face.set('proud'); changes.show(w.unlocks, w.progress, true); const n = w.fresh?.[0]; if (n) tell(NEWS[n][1]); }, zoyaSits: s => { if (s) { together(); friend.p.y = map.ground(s.x, s.z); } friend.seat = s; friend.typing = !!s; if (!s) alone(); } });
  const openFriends = () => { if (!input.on) return; busy(true); friendsPanel(root, friends, { name: saved.name, look: () => { if (!life.look && !saved.look) { const l = cleanLook(newLook()); body.dress(l); save({ look: l }); saved.look = l; api('PATCH', '/api/world', { look: l }).catch(() => {}); } return body.look; }, link: ask.get('with') || '', keep: { name: name => save({ name }), redraw: () => friendBar(), goTo: f => { const [x, , z] = f.to; go2({ x: x - Math.sin(f.turn) * -1.2, z: z + Math.cos(f.turn) * 1.2, turn: f.turn + Math.PI }); } }, done: () => busy(false) }); };
  const friendBar = () => { $('#friends').textContent = friends.code ? `Friends (${friends.count + 1})` : 'Friends'; $('#voice').hidden = $('#chat').hidden = !friends.code; $('#voice').textContent = friends.mic ? 'Mic on' : 'Mic off'; $('#voice').setAttribute('aria-pressed', friends.mic); };
  $('#friends').onclick = openFriends; $('#voice').onclick = async () => { try { await friends.talk(); } catch (x) { tell(x.message); } friendBar(); view.focus(); }; $('#chat').onsubmit = e => { e.preventDefault(); const i = $('#chat input'); if (i.value.trim()) friends.say(i.value.trim()); i.value = ''; i.blur(); view.focus(); };
  // Zoya's words without a voice still move her mouth, for as long as they take to read.
  const mouth = say => { friend.talking = true; clearTimeout(mouth.t); mouth.t = setTimeout(() => { friend.talking = false; }, Math.min(6000, say.split(/\s+/).length * 230)); };
  const openTalk = first => { if (!input.on || player.held) return player.held ? tell('She\u2019s working too. Talk when the time is up.') : undefined; busy(true); const q = crowd.zoya; together(); friend.p.set(q.p.x, q.p.y, q.p.z); friend.turn = q.turn; if (player.p.x > 300 || Math.hypot(q.p.x - player.p.x, q.p.z - player.p.z) > 5) friend.join(player); player.face = Math.atan2(friend.p.x - player.p.x, friend.p.z - player.p.z); chase.subject = friend; chase.subjectYaw = Math.atan2(friend.p.x - player.p.x, friend.p.z - player.p.z) + .42; friend.facing = chase.subjectYaw + Math.PI; friend.speed = 0; player.body.group.visible = false; const box = talkBox(root, { world: () => life, friend, say: mouth, settings, care, plan: openDraft, done: () => { chase.subject = friend.facing = null; chase.first = true; busy(false); alone(); } }); if (first) box.hear(first); };
  const openDraft = goals => { busy(true); draftPanel(root, goals, { care, done: () => busy(false), saved: w => { life = w; busy(false); openPlan(); } }); };
  const openPlan = only => { if (!input.on) return; busy(true); planPanel(root, life, { only, act, done: () => busy(false), talk: () => openTalk(), write: d => openDraft([{ title: '', why: '', district: d || 'work', missions: [{ title: '' }] }]) }); };
  const act = async (m, to, extra = {}, stay) => {
    const w = to === 'drop' ? await api('DELETE', `/api/goals/${extra.goal}`) : await api('PATCH', `/api/missions/${m.id}`, { to, ...extra }); if (w.mode === 'care') { busy(false); care(); return life; } life = { ...w, at: performance.now() }; hud(); if (stay) return life; busy(false); changes.show(life.unlocks, life.progress, !!roomAt(player.p.x, player.p.z)); if (['completed', 'paused', 'postponed'].includes(to)) daily.after(m, to);
    if (to === 'active') tell(m.first_step ? `First: ${m.first_step}` : 'Your time has started.'); if (to === 'completed') { zoya.face.set('proud'); setTimeout(() => zoya.face.set('neutral'), 7000); } const news = life.fresh?.[0]; if (news) { tell(NEWS[news][1]); note = 9; } else if (to === 'completed') tell('Recorded. A light went on in the Square.');
    if (life.serious) tell('Rest is fine. This will wait.'); else if (life.live && ['completed', 'postponed'].includes(to)) api('POST', `/api/missions/${m.id}/remark`, { reason: extra.reason }).then(r => { if (r.mode === 'care') return care(); if (!input.on) return; zoya.face.set(r.mood); if (settings.voice && r.voice) play(r.voice, settings.volume, v => { friend.loud = v; friend.talking = v > 0; }).catch(() => mouth(r.say)); else mouth(r.say); $('#note').textContent = `Zoya: ${r.say}`; $('#note').hidden = false; note = 9; }).catch(() => {}); return life;
  };
  const current = () => life.missions.find(x => x.status === 'active'), clockText = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; life.at = performance.now();
  const hud = () => { const m = current(); document.body.classList.toggle('working', !!m); $('#now').hidden = !m; if (!m) return; const s = m.seconds + (performance.now() - life.at) / 1000, left = daily.left(m); $('#now b').textContent = m.title; $('#now span').textContent = left > 0 ? `${clockText(left)} left` : `${Math.floor(s / 60)} min worked`; }; hud(); let told = ''; setInterval(() => { hud(); daily.check(); daily.boardRows(friends.name); friendBar(); const m = current(), w = m && daily.seat ? `${m.title} ${Math.round(daily.left(m) / 30)}` : ''; if (w !== told) { told = w; friends.send(w ? { t: 'doing', doing: m.title, ends: Date.now() + daily.left(m) * 1000 } : { t: 'doing', doing: '' }); } }, 1000);
  const finish = async to => { const m = current(); if (!to || !m) return; if (to === 'postponed') { busy(true); return whyNot(root, m, { act, done: () => busy(false) }); } try { await act(m, to === 'some' ? 'paused' : to, to === 'some' ? { progress: true } : {}); if (to === 'some') tell('Recorded. Carry on whenever you like.'); } catch (x) { tell(x.message); } }; $('#now').onclick = e => finish(e.target.dataset.end);
  $('#plan').onclick = () => openPlan(); $('#talk').onclick = () => openTalk(); addEventListener('keydown', e => { if (!input.on || e.ctrlKey || e.metaKey || e.target.closest?.('input,textarea,select')) return; if (e.code === 'KeyJ') openPlan(); if (e.code === 'KeyF') openFriends(); if (e.code === 'KeyV' && friends.code) $('#voice').click(); if (e.code === 'Enter' && friends.code && e.target === view) { e.preventDefault(); $('#chat input').focus(); } if (e.code === 'KeyT') { e.preventDefault(); openTalk(); } });
  $('#map').onclick = openMap; addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.target.closest?.('input,textarea')) openMap(); });

  // The guide shows once, and again whenever it is asked for.
  const guide = $('#guide'); document.body.classList.toggle('touch', phone); const show = on => { guide.hidden = !on; input.on = !on; input.release(); if (on) $('#guide button').focus(); else { save({ guided: true }); view.focus(); if (ask.get('with') && !friends.code && !asked) { asked = true; openFriends(); } } }; let asked = false;
  $('#guide button').onclick = () => show(false); $('#help').onclick = () => show(guide.hidden); addEventListener('keydown', e => { if (e.code === 'Escape' && !guide.hidden) show(false); if (e.key === '?') show(guide.hidden); });
  if (document.body.classList.contains('touch') === false) addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });

  let where = '', spot = null, quiet = false, note = 0, clock = 0, last = performance.now(), slow = 0, seen = 0, kept = 0; const go = new THREE.Vector3(), spare = new THREE.Vector3(), place = $('#place'), prompt = $('#prompt');
  // What E would do here: stand up, use a place, sit, or say hello.
  const find = () => { const p = player.p; if (player.held || !input.on) return null; if (player.seat) return { id: 'stand', act: true, label: roomAt(p.x, p.z) === 'dhaba' ? 'Get up' : 'Stand up', now: () => player.stand() }; const s = city.spots.find(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r); if (s) return s;
    const who = crowd.near(p, 1.8); if (who) return { id: 'hello', who, act: true, label: who.zoya ? 'Talk to Zoya' : `Say hello to ${who.name}`, now: () => { if (who.zoya) return openTalk(); player.face = Math.atan2(who.p.x - p.x, who.p.z - p.z); bubbles.put(who.name, who); bubbles.say(who.name, crowd.speak(who, p)); } };
    let seat = null, d = 1.15; for (const q of city.seats) { const e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d && !crowd.taken.has(q) && !friends.sits(q)) { d = e; seat = q; } } return seat && { id: `seat${seat.x},${seat.z}`, act: true, label: seat.desk && ROOMS[roomAt(p.x, p.z)]?.kind === 'desk' ? 'Take this desk' : 'Sit down', now: () => daily.sit(seat) }; };
  const tick = dt => {
    clock += dt; const i = input.read(dt); if (i.turn[0] || i.turn[1]) chase.look(i.turn[0], i.turn[1]); if (i.wheel !== 1) chase.zoom(i.wheel); chase.basis(go, i.x, i.y); if (i.steer && !i.x && !i.y) player.face = chase.yaw; player.update(dt, clock, go, i.run); chase.update(dt, player, calm); if (crowd.zoya.off) friend.update(dt, clock, player, camera.position); else { friend.p.x = crowd.zoya.p.x; friend.p.z = crowd.zoya.p.z; } crowd.update(dt, clock, player.p, camera.position); traffic.update(dt, clock, [player.p, ...crowd.list.filter(q => q.walk).map(q => q.p), ...friends.dots()], player.p.x < 300); friends.update(dt, clock, player, camera.position, performance.now()); bubbles.put('me', player); bubbles.update(camera, spare); if (chase.portrait) zoya.group.visible = false; if (chase.subject) { zoya.group.visible = true; body.group.visible = false; } world.update(clock, player.p); mats.time.value = calm ? 0 : clock;
    const d = districtAt(player.p.x, player.p.z); if (d !== where) { where = d; place.innerHTML = ''; const b = document.createElement('b'); b.textContent = DISTRICTS[d].name; place.append(b, ` ${DISTRICTS[d].hint}`); place.classList.remove('in'); void place.offsetWidth; place.classList.add('in'); }
    compass.update(dt, clock, player.p, chase.yaw, PLACES, [{ x: friend.p.x, z: friend.p.z, colour: '#5fb3ae' }, ...friends.dots()], player.p.x > 300); const near = find(); if (near?.id !== spot?.id || near?.who !== spot?.who || (note > 0) !== quiet) { spot = near; quiet = note > 0; prompt.hidden = !spot || quiet; $('#use').disabled = !spot; document.querySelector('[data-key=KeyE]').disabled = !spot; if (spot) prompt.lastElementChild.textContent = spot.act ? spot.label : `Missions at ${spot.label}`; }
    if (i.used && spot && player.interact === 0) { const s = spot; if (s.now) s.now(); else { player.interact = 1.1; player.face = Math.atan2(s.x - player.p.x, s.z - player.p.z); setTimeout(() => ACT[s.id](), calm ? 0 : 420); } } if (note > 0 && (note -= dt) <= 0) $('#note').hidden = true;
    if ((kept += dt) > 3 && !player.seat && !player.pose) { kept = 0; save({ at: { x: +player.p.x.toFixed(2), z: +player.p.z.toFixed(2), turn: +player.turn.toFixed(2) } }); }
  };
  const frame = now => {
    if (!running) return; requestAnimationFrame(frame); const real = (now - last) / 1000; last = now; if (document.hidden) return; tick(Math.min(.05, real)); renderer.shadowMap.needsUpdate = ++drawn % (high ? 2 : 3) === 0; renderer.render(scene, camera);
    // If the device struggles, draw fewer pixels before anything else is lost.
    if (real < .5) { seen++; if (real > 1 / 34) slow++; if (seen === 90) { if (slow > 45 && scale > .7) { scale = Math.max(.65, scale * .82); resize(); } seen = slow = 0; } }
  };
  let drawn = 0; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; window.kk = { tick, draw: () => { renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); }, stop: () => { running = false; }, player, chase, camera, scene, renderer, input, city, Character, world, friend, go2, changes, compass, ways, crowd, traffic, daily, friends, tell, life: () => life }; // for tests
  $('#loading').hidden = true; if (!saved.guided) show(true); else show(false); if (!ask.has('still')) requestAnimationFrame(frame);
}
const OUT = { x: -6.6, z: 51, turn: Math.PI / 2 };
start().catch(e => { console.error(e); sorry('The city didn\u2019t load', 'Reload the page to try again.'); });
