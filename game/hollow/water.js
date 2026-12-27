// Water. `Tide` knows how high it stands and how deep it is where you are; `Sea` draws it. The first needs no screen.
import * as THREE from 'three';

export class Tide {
  // level: the flood that the pumps bring down. deep: the water over the drowned stairs, which nobody can pump.
  constructor(plan, { level = -.1, deep = -.35 } = {}) { this.plan = plan; this.level = this.want = level; this.deep = deep; this.rings = []; }
  height(x, z) { const r = this.plan.at(x, z); return r?.wet === 'deep' ? this.deep : r?.wet || this.plan.ground(x, z) < -.01 && r?.id !== 'down' ? this.level : -99; }
  depth(p) { return Math.max(0, this.height(p.x, p.z) - this.plan.ground(p.x, p.z)); }
  under(p) { return this.plan.at(p.x, p.z)?.wet === 'deep' && p.y < this.deep; }
  // It goes down slowly enough to watch.
  tick(dt) { this.level += Math.max(-dt * .05, Math.min(dt * .05, this.want - this.level)); }
  ring(x, z, t, size = 1) { if (this.height(x, z) < -9) return; this.rings.push({ x, z, t, size }); if (this.rings.length > 12) this.rings.shift(); }
}

const VERT = 'attribute vec3 lamp; uniform mat4 M; varying vec4 vP; varying vec3 vW, vL; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vL = lamp; vP = M * w; gl_Position = projectionMatrix * viewMatrix * w; }';
const FRAG = `uniform sampler2D tex; uniform float time, seen, bed, thick; uniform vec3 fogc; uniform vec4 rings[12]; varying vec4 vP; varying vec3 vW, vL;
vec2 wave(vec2 p, float t){ vec2 g = vec2(0.); vec2 d = vec2(1., .3); float f = 1.7, a = .05; for (int i = 0; i < 5; i++) { float s = dot(p, d) * f + t * (.5 + f * .16); g += d * cos(s + sin(s * .5 + float(i))) * a; d = mat2(.32, .95, -.95, .32) * d; f *= 1.7; a *= .72; } return g; }
void main(){ vec2 g = wave(vW.xz, time); for (int i = 0; i < 12; i++) { float age = time - rings[i].z; if (age < 0. || age > 4. || rings[i].w == 0.) continue; vec2 d = vW.xz - rings[i].xy; float r = length(d) + .001, q = r - age * .85; g += d / r * cos(q * 17.) * exp(-q * q * 11.) * exp(-age * 1.1) * .32 * rings[i].w; }
  vec3 V = cameraPosition - vW; float far = length(V); V /= far; vec3 N = normalize(vec3(-g.x, 1., -g.y)); float up = abs(V.y), f = .09 + .91 * pow(1. - clamp(abs(dot(N, V)), 0., 1.), 3.2), path = max(0., vW.y - bed) / max(.16, up);
  vec2 s = vP.xy / vP.w + N.xz * vec2(.09, .16); vec3 mirror = mix(vec3(.02, .035, .035) + vL * .06, texture2D(tex, clamp(s, .003, .997)).rgb, seen), murk = vec3(.009, .021, .019) * (.35 + vL * 2.2);
  float film = smoothstep(.55, 1., sin(vW.x * 1.1 + sin(vW.z * .9 + time * .05) * 2.) * sin(vW.z * 1.3 + sin(vW.x * .7) * 2.)); vec3 c = mix(murk, mirror, f) + vL * film * vec3(.02, .025, .012); float a = clamp(max(f, 1. - exp(-path * 1.5)), .18, .97);
  c = mix(fogc, c, exp(-far * far * thick * thick)); gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export class Sea {
  constructor(renderer, scene, tide, { high = true, calm = false, light, fog } = {}) {
    Object.assign(this, { r: renderer, scene, tide, high, calm }); this.group = new THREE.Group(); scene.add(this.group); this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = false; this.cam.layers.enable(1); this.M = { value: new THREE.Matrix4() }; this.time = { value: 0 }; this.rings = { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }; this.target = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType }); this.n = 0;
    const P = tide.plan, sheet = (wet, y, bed) => { const pos = [], lamp = [], idx = [], at = new Map(), pt = (x, z) => { const k = `${x},${z}`; if (!at.has(k)) { at.set(k, pos.length / 3); pos.push(x, 0, z); lamp.push(...light(x, y + .05, z)); } return at.get(k); }; for (let z = 0; z < P.d; z++) for (let x = 0; x < P.w; x++) { const r = P.at(x + .5, z + .5); if (!r || !(r.wet === wet)) continue; if (wet === 'deep' && r.h < y) continue; const a = pt(x, z), b = pt(x + 1, z), c = pt(x + 1, z + 1), d = pt(x, z + 1); idx.push(a, d, c, a, c, b); } if (!idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lamp', new THREE.Float32BufferAttribute(lamp, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { tex: { value: this.target.texture }, M: this.M, time: this.time, rings: this.rings, seen: { value: wet === 'deep' ? 0 : 1 }, bed: { value: bed }, thick: { value: fog.density }, fogc: { value: fog.color } } })); m.position.y = y; this.group.add(m); return m; };
    this.pool = sheet('pool', tide.level, -.6); this.well = sheet('deep', tide.deep, -3.2);
  }
  // The room, upside down, in the water. Only when some of it can be seen.
  draw(camera, now) {
    const y = this.tide.level, w = this.pool; this.time.value = this.calm ? now * .35 : now; this.tide.rings.forEach((q, i) => this.rings.value[i].set(q.x, q.z, this.calm ? q.t * .35 : q.t, q.size)); if (!w) return; w.position.y = y; w.visible = y > -.585; w.updateMatrixWorld(); if (!w.visible || camera.position.y < y + .02) return; const box = new THREE.Box3().setFromObject(w), f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (!f.intersectsBox(box)) return; if (!this.high && this.n++ % 2) return;
    const size = this.r.getDrawingBufferSize(new THREE.Vector2()), k = this.high ? .55 : .4, W = Math.max(64, Math.round(size.x * k)), H = Math.max(64, Math.round(size.y * k)); if (this.target.width !== W || this.target.height !== H) this.target.setSize(W, H);
    const R = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1), c = this.cam, X = R.multiply(camera.matrixWorld).multiply(new THREE.Matrix4().makeScale(-1, 1, 1)); c.projectionMatrix.copy(camera.projectionMatrix); c.matrix.copy(X); c.matrixWorld.copy(X); c.matrixWorldInverse.copy(X).invert(); c.position.setFromMatrixPosition(X); this.M.value.set(-.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); this.M.value.premultiply(new THREE.Matrix4().set(-1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1));
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y).applyMatrix4(c.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant + .02), e = c.projectionMatrix.elements, v = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(v)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const shadows = this.r.shadowMap.needsUpdate, target = this.r.getRenderTarget(), auto = c.matrixWorldAutoUpdate, tone = this.r.toneMapping; this.r.shadowMap.needsUpdate = false; c.matrixWorldAutoUpdate = false; this.r.toneMapping = THREE.NoToneMapping; this.group.visible = false; this.r.setRenderTarget(this.target); this.r.clear(); this.r.render(this.scene, c); this.r.setRenderTarget(target); this.group.visible = true; this.r.toneMapping = tone; this.r.shadowMap.needsUpdate = shadows; c.matrixWorldAutoUpdate = auto;
  }
  dispose() { this.target.dispose(); for (const m of [this.pool, this.well]) if (m) { m.geometry.dispose(); m.material.dispose(); } this.group.removeFromParent(); }
}
