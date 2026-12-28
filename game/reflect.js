// Things you can see yourself in: rain on the road, and the mirrors at home. Each is the city drawn a second time from the other side
// of the surface, so only what is near and in view is ever drawn, and a phone does without the wet road.
import * as THREE from 'three';

const up = new THREE.Vector3(), eye = new THREE.Vector3(), to = new THREE.Vector3(), at = new THREE.Vector3(), rot = new THREE.Matrix4(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
// Puts camera `v` where `camera` would be if it were behind the glass, and cuts away everything on this side of it.
export function behind(v, camera, point, normal) {
  eye.setFromMatrixPosition(camera.matrixWorld); rot.extractRotation(camera.matrixWorld); to.set(0, 0, -1).applyMatrix4(rot).add(eye); up.set(0, 1, 0).applyMatrix4(rot).reflect(normal);
  at.subVectors(point, eye).reflect(normal).negate().add(point); v.position.copy(at); v.up.copy(up); at.subVectors(point, to).reflect(normal).negate().add(point); v.lookAt(at); v.near = camera.near; v.far = camera.far; v.updateMatrixWorld(); v.projectionMatrix.copy(camera.projectionMatrix);
  plane.setFromNormalAndCoplanarPoint(normal, point).applyMatrix4(v.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const P = v.projectionMatrix, e = P.elements;
  q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - .003; e[14] = clip.w; v.projectionMatrixInverse.copy(P).invert(); return v;
}
const HALF = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), target = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 0 });
const GLASS = { vertexShader: 'uniform mat4 uAt; varying vec4 vP; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = uAt * w; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform sampler2D tMap; uniform float uSteam, uSeen; uniform vec2 uBig; varying vec4 vP; varying vec2 vUv;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() { vec2 m = vUv * uBig, e = min(m, uBig - m); float worn = smoothstep(.03, .0, min(e.x, e.y) + (n(m * 26.) - .5) * .035), film = .05 + .09 * n(m * vec2(6., 9.)) * n(m * 34.) + .10 * smoothstep(.3, 0., m.y) * n(m * vec2(70., 24.)), fogged = uSteam * smoothstep(.1, .8, n(vUv * 4.) * .5 + .6);
  vec2 q = vP.xy / vP.w; vec3 c = texture2D(tMap, q).rgb; if (fogged > .01) { for (int i = 0; i < 8; i++) { float a = float(i) * .785; c += texture2D(tMap, q + vec2(cos(a), sin(a)) * .02 * fogged).rgb; } c /= 9.; } c = mix(vec3(.16, .17, .17), c * vec3(.90, .93, .92), uSeen); c = mix(c, vec3(.42, .42, .40), film + fogged * .55); c = mix(c, vec3(.05, .042, .035), worn * .8);
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` };

export class Reflections {
  constructor(renderer, scene, { rain, meshes, mirrors = [], tier = 'standard' }) {
    this.r = renderer; this.scene = scene; this.rain = rain; this.tier = tier; this.eye = new THREE.PerspectiveCamera(); this.eye.matrixAutoUpdate = true; this.size = new THREE.Vector2(); this.box = new THREE.Frustum(); this.pv = new THREE.Matrix4(); this.n = 0;
    this.flat = meshes.filter(m => /\|(ground|paving|grass|pool|paint)$/.test(m.name) || m.userData.small); // the road does not show itself, nor small things
    this.mirrors = mirrors.map(o => { const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), new THREE.ShaderMaterial({ ...GLASS, uniforms: { tMap: { value: null }, uAt: { value: new THREE.Matrix4() }, uSteam: { value: 0 }, uSeen: { value: 0 }, uBig: { value: new THREE.Vector2(o.w, o.h) } } })); m.position.set(o.x, o.y, o.z); m.rotation.y = o.turn; m.updateMatrixWorld(); m.name = `${o.zone}|mirror`; scene.add(m); meshes.push(m); return { ...o, mesh: m, normal: new THREE.Vector3(Math.sin(o.turn), 0, Math.cos(o.turn)) }; });
  }
  get wetRoad() { return this.tier !== 'low'; }
  #shoot(camera, point, normal, to2, at2) { const r = this.r, was = r.getRenderTarget(); behind(this.eye, camera, point, normal); at2.copy(HALF).multiply(this.eye.projectionMatrix).multiply(this.eye.matrixWorldInverse); r.setRenderTarget(to2); r.clear(); r.render(this.scene, this.eye); r.setRenderTarget(was); }
  // Before each frame. `show` are things to draw in a mirror even while the camera is too close to draw them itself.
  update(camera, { indoors, wet = 0, show = [], steam = 0 } = {}) {
    this.n++; const R = this.rain; camera.updateMatrixWorld();
    if (!indoors && wet > .05 && this.wetRoad) {
      const s = this.r.getDrawingBufferSize(this.size), k = this.tier === 'high' ? .5 : .3, w = Math.round(s.x * k), h = Math.round(s.y * k); if (!this.road || this.road.width !== w || this.road.height !== h) { this.road?.dispose(); this.road = target(w, h); }
      const off = this.flat.filter(m => m.visible); for (const m of off) m.visible = false; R.tMirror.value = null; const on = R.uMirror.value; R.uMirror.value = 0; this.#shoot(camera, this.p0 ??= new THREE.Vector3(0, .05, 0), this.n0 ??= new THREE.Vector3(0, 1, 0), this.road, R.uMirrorAt.value); for (const m of off) m.visible = true; R.uMirror.value = on; R.tMirror.value = this.road.texture; R.uMirror.value = Math.min(1, wet * 1.4);
    } else { R.uMirror.value = 0; if (this.road) { this.road.dispose(); this.road = null; R.tMirror.value = null; } }
    if (!indoors) { for (const m of this.mirrors) if (m.t) { m.t.dispose(); m.t = null; m.mesh.material.uniforms.uSeen.value = 0; } return; }
    this.box.setFromProjectionMatrix(this.pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); eye.setFromMatrixPosition(camera.matrixWorld);
    for (const m of this.mirrors) {
      const u = m.mesh.material.uniforms, d = at.copy(eye).sub(m.mesh.position).dot(m.normal), far = eye.distanceTo(m.mesh.position); u.uSteam.value = m.steams ? steam : 0; if (!m.mesh.visible || d < .02 || far > 5 + m.w || !this.box.intersectsObject(m.mesh) || (this.tier === 'low' && this.n % 2 && m.t)) continue;
      const k = this.tier === 'high' ? 1 : this.tier === 'standard' ? .7 : .45, s = this.r.getDrawingBufferSize(this.size), w = Math.round(s.x * k * .7), h = Math.round(s.y * k * .7); if (!m.t || m.t.width !== w || m.t.height !== h) { m.t?.dispose(); m.t = target(w, h); u.tMap.value = m.t.texture; }
      const hid = show.filter(g => !g.visible); for (const g of hid) g.visible = true; for (const o of this.mirrors) o.mesh.visible = false; this.#shoot(camera, m.mesh.position, m.normal, m.t, u.uAt.value); for (const o of this.mirrors) o.mesh.visible = true; for (const g of hid) g.visible = false; u.uSeen.value = 1;
    }
  }
  dispose() { this.road?.dispose(); for (const m of this.mirrors) { m.t?.dispose(); m.mesh.geometry.dispose(); m.mesh.material.dispose(); } }
}
