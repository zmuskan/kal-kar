// Light, sky and air, following the clock on the person's own device.
import * as THREE from 'three';
import { lightAt, hourOf } from './daylight.js';
import { dimmed } from './powercut.js';
import { windowsLit, weatherAt, WEATHER } from './hours.js';

// A film-like finish: soft highlights, then a little more contrast and colour.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { vec3 c = AgXToneMapping( color ); c = pow( max( c, 0. ), vec3( 1.32 ) ) * 1.1; float l = dot( c, vec3( .2126, .7152, .0722 ) ); return clamp( mix( vec3( l ), c, 1.02 ), 0., 1. ); }');

// The colour of the lamps in each place, so a gym does not feel like a cafe.
export const LAMPS = { flat: '#ffc890', class: '#ffe6c6', cowork: '#f3eee4', gym: '#dde8ff', kirana: '#ecf6e4', books: '#ffc78c', cloth: '#ffe4d6', cafe: '#ffb878', dhaba: '#ffd29a' };
const COLOURS = ['mid', 'top', 'cloudDark', 'cloudLit'], v3 = () => ({ value: new THREE.Vector3() });
function sky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: v3(), haze: { value: new THREE.Color() }, uT: { value: 0 }, glow: { value: 1 }, stars: { value: 0 }, mid: v3(), top: v3(), cloudDark: v3(), cloudLit: v3() },
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 sun, haze, mid, top, cloudDark, cloudLit; uniform float uT, glow, stars; varying vec3 d;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*n(p); p = p*2.03+7.1; a *= .5; } return s; }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.), s = max(dot(v, sun), 0.);
        vec3 c = mix(haze, mid, smoothstep(.0, .34, y)); c = mix(c, top, smoothstep(.25, 1., y));
        c += glow * vec3(1., .55, .25) * (pow(s, 5.) * .26 + pow(s, 42.) * .6) + mix(vec3(.75,.82,1.) * 1.1, vec3(1.,.8,.55) * 6., smoothstep(0., .2, glow)) * smoothstep(.9994, .9997, s);
        if (stars > .01 && v.y > .02) { vec2 g = vec2(atan(v.z, v.x) * 60., v.y * 80.), f = fract(g) - .5; float b = h(floor(g)); c += stars * smoothstep(.02, .3, v.y) * step(.965, b) * smoothstep(.16, .0, length(f)) * vec3(.7,.78,.95) * (b - .955) * 22.; }
        vec2 q = v.xz / (v.y + .16) * 1.15; float k = fbm(q * vec2(1., 2.1) + uT * .004), e = smoothstep(.5, .78, k) * smoothstep(.02, .22, v.y);
        c = mix(c, mix(cloudDark, cloudLit, pow(s, 2.) * .8 + .12), e * .62);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m); s.scale.setScalar(10); s.frustumCulled = false; s.renderOrder = -1; return s;
}

// Cloud takes the sun away and greys the sky; the rest of the light carries on.
const overcast = (l, { cloud, mist }) => { const c = Math.max(cloud, mist * .6); if (!c) return l; const o = { ...l }, day = Math.min(1, l.sunPower / 4), grey = [.42, .44, .46].map(v => v * (.15 + .85 * day)), to = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k); for (const k of ['mid', 'top', 'cloudLit', 'cloudDark']) o[k] = to(l[k], grey, c * .8); o.haze = to(l.haze, [.56, .58, .6].map(v => v * (.3 + .7 * day)), c * .7); o.sunPower *= 1 - c * .8; o.glow *= 1 - c; o.stars *= 1 - c; o.hemiPower *= 1 + c * .15 * day; return o; };
export class World {
  constructor(renderer, scene, quality, { mats, hour, weather } = {}) {
    this.renderer = renderer; this.mats = mats; this.fixed = hour; this.asked = weather; // `hour` holds the clock still, for tests and pictures
    this.scene = scene; this.quality = quality; const high = quality !== 'low'; this.reach = high ? 62 : 36;
    renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1.42; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    this.sky = sky(); scene.add(this.sky); scene.fog = new THREE.FogExp2('#a88f7c', .0044);
    const env = new THREE.Scene(), dome = sky(); dome.material.toneMapped = false; env.add(dome); const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4c4640' })); floor.position.y = -.6; env.add(floor);
    this.env = env; this.dome = dome; this.floor = floor; this.hemi = new THREE.HemisphereLight('#a9b4c4', '#7b6654', .95); scene.add(this.hemi);
    const s = this.sun = new THREE.DirectionalLight('#ffb878', 4.3), r = high ? 38 : 24; s.castShadow = true; s.shadow.mapSize.setScalar(high ? (quality === 'high' ? 3072 : 2048) : 1024); s.shadow.normalBias = .035; s.shadow.bias = -.0004; s.shadow.radius = 3; Object.assign(s.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 190 }); scene.add(s, s.target); this.texel = r * 2 / s.shadow.mapSize.x;
    // Only the nearest lamps are real lights. The rest are a glow and a pool painted on the ground.
    this.bulbs = Array.from({ length: high ? 4 : 2 }, () => { const l = new THREE.PointLight('#ffb468', 0, 13, 1.6); scene.add(l); return l; });
    if (mats) this.base = { lit: mats.lit.color.clone(), far: mats.far.emissive.clone(), pool: mats.pool.color.clone(), sign: mats.sign.emissiveIntensity }; this.light(hour ?? hourOf(new Date()));
  }
  // Sets everything that depends on the hour. It touches nothing but light, so walking and missions carry on.
  light(hour) {
    this.hour = hour; const day = new Date(), air = this.weather = this.asked || (this.fixed != null ? WEATHER.clear : weatherAt(Math.floor((day - day.getTimezoneOffset() * 6e4) / 864e5), hour, day.getMonth())), l = this.now = dimmed(overcast(lightAt(hour), air), this.dark || 0), u = this.sky.material.uniforms, scene = this.scene, on = this.indoors ? 1 : l.windows; for (const w of [u, this.dome.material.uniforms]) { w.sun.value.set(...l.sun); w.haze.value.setRGB(...l.haze, THREE.SRGBColorSpace); w.glow.value = l.glow; w.stars.value = l.stars; for (const k of COLOURS) w[k].value.set(...l[k]); }
    scene.fog.color.setRGB(...l.haze, THREE.SRGBColorSpace); this.sun.color.setRGB(...l.sunColour, THREE.SRGBColorSpace); this.sun.intensity = l.sunPower; this.hemi.color.setRGB(...l.hemiSky, THREE.SRGBColorSpace); this.hemi.groundColor.setRGB(...l.hemiGround, THREE.SRGBColorSpace);
    // Rooms have their own lamps, so they stay as bright at midnight as at noon.
    this.hemi.intensity = this.indoors ? .95 : l.hemiPower; if (this.indoors) { this.hemi.color.set('#a9b4c4'); this.hemi.groundColor.set('#7b6654'); } scene.environmentIntensity = this.indoors ? .62 : l.env; this.renderer.toneMappingExposure = this.indoors ? 1.42 * (1 - .22 * (this.dark || 0)) : l.exposure;
    scene.fog.density = this.indoors ? .0015 : .0044 + air.mist * .02 + air.rain * .008; if (this.mats) { this.mats.share.value = this.indoors ? 2 : windowsLit(hour) >= 1 ? 2 : windowsLit(hour); this.mats.rain.uWet.value = this.indoors ? 0 : Math.min(1, air.rain * 1.25); if (this.quality === 'low') { this.mats.ground.roughness = .86 - air.rain * .46; this.mats.paving.roughness = .92 - air.rain * .4; } }
    if (this.base) { const m = this.mats, day = this.dayGlass ??= new THREE.Color('#16202a'); m.lit.color.copy(day).lerp(this.base.lit, on); m.far.emissive.copy(this.base.far).multiplyScalar(.25 + .75 * l.windows); m.pool.color.copy(this.base.pool).multiplyScalar((this.indoors ? 1 : this.quality === 'low' ? l.lamps : 2.4 * l.lamps ** 1.7)); m.sign.emissiveIntensity = this.base.sign * (this.indoors ? 1 : .3 + .7 * l.lamps); m.glow.color.setScalar(this.indoors ? 1 : .45 + .55 * l.lamps); }
    this.halo?.material.color.set('#c08a55').multiplyScalar(l.lamps);
    // The reflections are redrawn only when the light has really moved: about every ten minutes, or on going in or out.
    const key = `${Math.round(hour * 6)},${Math.round(air.cloud * 4)},${this.dark || 0}`; if (key === this.drawn) return; this.drawn = key; this.floor.material.color.set('#4c4640').multiplyScalar(.25 + .75 * Math.min(1, l.sunPower / 4)); const p = new THREE.PMREMGenerator(this.renderer), old = this.lit; this.lit = p.fromScene(this.env, .02); scene.environment = this.lit.texture; old?.dispose(); p.dispose();
  }
  // How the picture is finished, for this hour, this weather, and in here or out there. See film.js.
  look(calm) {
    const l = this.now, night = this.indoors ? 0 : Math.min(1, l.stars + (1 - Math.min(1, l.sunPower / 1.4)) * .5), gold = this.indoors ? 0 : l.glow, wet = this.indoors ? 0 : this.weather.rain, o = this.view ??= { lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1], haze: { colour: [0, 0, 0], amount: 0, height: 5 }, shafts: { sun: l.sun, colour: [1, .8, .55], amount: 0 } };
    if (this.indoors) { o.lift = [.004, .003, .002]; const c = this.tone ??= new THREE.Color(); c.set(LAMPS[this.room] || '#ffc890'); const m = (c.r + c.g + c.b) / 3; o.gain[0] = 1 + (c.r / m - 1) * .07; o.gain[1] = 1 + (c.g / m - 1) * .07; o.gain[2] = 1 + (c.b / m - 1) * .07; o.gamma = [1, 1, 1]; } else { o.lift = [.004 + gold * .006, .004, .006 + night * .003]; o.gain = [1 + gold * .03 - night * .05, 1, 1 - gold * .05 + night * .015]; }
    o.bloom = this.indoors ? .16 : .1 + night * .16 + wet * .08; o.threshold = this.indoors ? 1.7 : 2.2 - night * 1.1; o.saturation = (this.indoors ? 1.03 : 1.05) - wet * .1 - night * .16; o.contrast = 1.04; o.vignette = .22; o.grain = calm ? 0 : .1; o.ao = 1;
    const f = this.scene.fog.color; o.haze.colour[0] = f.r; o.haze.colour[1] = f.g; o.haze.colour[2] = f.b; o.haze.amount = this.indoors ? 0 : .0016 + this.weather.mist * .012 + wet * .003; o.shafts.sun = l.sun; o.shafts.amount = this.indoors ? 0 : gold * .55 * (1 - this.weather.cloud * .8); return o;
  }
  // The power cut: 1 is every line out, 0 is none.
  power(dark) { if (dark === (this.dark || 0)) return; this.dark = dark; this.light(this.fixed ?? hourOf(new Date())); }
  lamps(list) {
    this.list = list; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,214,150,1)'); q.addColorStop(.2, 'rgba(255,186,110,.42)'); q.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    const geo = new THREE.BufferGeometry().setFromPoints(list), m = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 2.1, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: '#c08a55' }); this.halo = new THREE.Points(geo, m); this.scene.add(this.halo); m.color.multiplyScalar(this.now.lamps);
  }
  // Indoors only the room is drawn; outdoors only the city.
  inside(room, meshes) { this.meshes = meshes; const on = !!room, z = room === 'flat' ? 'room|' : `room-${room}|`; for (const m of meshes) m.visible = on ? m.name.startsWith(z) : !m.name.startsWith('room'); this.indoors = on; this.room = room; for (const b of this.bulbs) b.color.set(on ? LAMPS[room] || '#ffb468' : '#ffb468'); if (this.halo) this.halo.visible = !on; this.light(this.fixed ?? hourOf(new Date())); }
  update(t, focus) {
    if (this.fixed == null && (t - (this.told || 0) > 5 || t < this.told)) { this.told = t; this.light(hourOf(new Date())); }
    (this.dir ??= new THREE.Vector3()).set(...this.now.sun); this.sky.material.uniforms.uT.value = t; if (this.mats) this.mats.rain.uTime.value = t % 600; const s = this.sun, k = this.texel * 8, x = Math.round(focus.x / k) * k, z = Math.round(focus.z / k) * k; s.target.position.set(x, 0, z); s.position.set(x, 0, z).addScaledVector(this.dir, 95);
    // Small things a long way off are not worth drawing.
    if (!this.indoors && this.meshes && (this.pass = (this.pass || 0) + 1) % 20 === 1) for (const m of this.meshes) if (m.userData.small) { const b = m.geometry.boundingSphere; if (b) m.visible = Math.hypot(b.center.x - focus.x, b.center.z - focus.z) - b.radius < this.reach && !m.name.startsWith('room'); }
    if (this.list) { const near = this.list.map(p => [p.distanceToSquared(focus), p]).sort((a, b) => a[0] - b[0]); this.bulbs.forEach((l, i) => { const [d, p] = near[i]; l.position.copy(p); l.intensity = (this.indoors ? 9 : 34 * this.now.lamps) * THREE.MathUtils.clamp(1.6 - Math.sqrt(d) / 20, 0, 1); }); }
  }
}
