// What hangs in the air: steam over the chai, dust in the light from a window, and headlights on the road ahead of a car.
// The graphics card moves every speck, so each place costs one draw, and only where you can see it.
import * as THREE from 'three';
const VERT = `attribute vec4 seed; uniform float t, size, tall, spread; uniform vec2 screen; uniform int kind; varying float a;
void main() { vec3 p; float u = fract(seed.x + t * (kind == 0 ? .22 + seed.y * .1 : .012 + seed.y * .01)); if (kind == 0) { p = vec3(sin(seed.z * 6.3 + t * .7 + u * 3.) * spread * (.25 + u), u * tall, cos(seed.w * 6.3 + t * .6 + u * 2.6) * spread * (.25 + u)); a = sin(3.1416 * u) * .16; } else { p = vec3((seed.y - .5) * spread * 2. + sin(t * .11 + seed.w * 9.) * .3, fract(seed.z + sin(t * .07 + seed.x * 20.) * .06) * tall, (seed.x - .5) * spread * 2. + cos(t * .09 + seed.y * 9.) * .3); a = .55 * (.3 + .7 * abs(sin(t * .5 + seed.w * 30.))); }
  vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = min(size * (kind == 0 ? .35 + u * 1.3 : .5 + seed.w) * screen.y * projectionMatrix[1][1] * .5 / -v.z, 220.); a *= smoothstep(.25, 1., -v.z); }`;
const FRAG = `uniform vec3 colour; uniform float much; varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; float k = smoothstep(1., 0., d); gl_FragColor = vec4(colour, a * k * k * much);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export class Air {
  // places: [{ kind: 'steam' | 'dust', x, y, z, spread, tall, room, when }]. `when` says whether it is there now.
  constructor(scene, places, cars, { many = 1 } = {}) {
    this.t = { value: 0 }; this.screen = { value: new THREE.Vector2(1, 1) };
    this.list = places.map(o => { const dust = o.kind === 'dust', n = Math.round((dust ? 70 : 16) * many), s = new Float32Array(n * 4).map(() => Math.random()), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, o.tall / 2, 0), o.tall + o.spread * 2); const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, uniforms: { t: this.t, screen: this.screen, kind: { value: dust ? 1 : 0 }, size: { value: o.size || (dust ? .011 : .3) }, tall: { value: o.tall }, spread: { value: o.spread }, much: { value: 1 }, colour: { value: new THREE.Color(dust ? '#ffe2b0' : '#d8d6d0') } } })); m.position.set(o.x, o.y, o.z); m.renderOrder = 3; m.visible = false; scene.add(m); return { ...o, m }; });
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), img = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const v = 1 - y / 128, u = (x / 63 - .5) * 2, w = .3 + v * .7, e = Math.max(0, 1 - (u / w) ** 2), k = 255 * e * e * Math.min(1, (1 - v) * 1.6) * Math.min(1, v * 9); img.data.set([k, k, k, 255], (y * 64 + x) * 4); } g.putImageData(img, 0, 0);
    this.cars = cars; const plane = new THREE.PlaneGeometry(3.6, 8).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, 4); this.beams = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#ffd9a0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), cars.length); this.beams.frustumCulled = false; this.beams.visible = false; scene.add(this.beams); this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
  }
  update(t, room, { lamps = 0, screen } = {}) {
    this.t.value = t % 3000; if (screen) this.screen.value.copy(screen); for (const o of this.list) { const k = (o.room || null) === (room || null) ? Number(o.when ? o.when() : 1) : 0; o.m.visible = k > .02; if (o.m.visible) o.m.material.uniforms.much.value = k; }
    this.beams.visible = !room && lamps > .25; if (!this.beams.visible) return; this.beams.material.color.set('#ffd9a0').multiplyScalar(.42 * lamps); const o = this.o; this.cars.forEach((c, i) => { const on = c.state !== 'parked'; o.position.set(c.x + Math.sin(c.turn) * c.len, .035, c.z + Math.cos(c.turn) * c.len); o.rotation.y = c.turn; o.scale.setScalar(on ? c.kind === 'scooter' ? .7 : 1 : 1e-4); o.updateMatrix(); this.beams.setMatrixAt(i, o.matrix); }); this.beams.instanceMatrix.needsUpdate = true;
  }
}
