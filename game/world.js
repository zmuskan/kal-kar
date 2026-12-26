// Light, sky and air: a warm evening a little before the lamps take over.
import * as THREE from 'three';

export const SUN = new THREE.Vector3(-.78, .34, -.46).normalize();
const HAZE = new THREE.Color('#a88f7c');
// A film-like finish: soft highlights, then a little more contrast and colour.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { vec3 c = AgXToneMapping( color ); c = pow( max( c, 0. ), vec3( 1.32 ) ) * 1.1; float l = dot( c, vec3( .2126, .7152, .0722 ) ); return clamp( mix( vec3( l ), c, 1.02 ), 0., 1. ); }');

function sky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN }, haze: { value: HAZE }, uT: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 sun, haze; uniform float uT; varying vec3 d;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*n(p); p = p*2.03+7.1; a *= .5; } return s; }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.), s = max(dot(v, sun), 0.);
        vec3 c = mix(haze, vec3(.40,.44,.50), smoothstep(.0, .34, y)); c = mix(c, vec3(.19,.235,.31), smoothstep(.25, 1., y));
        c += vec3(1., .55, .25) * (pow(s, 5.) * .26 + pow(s, 42.) * .6) + vec3(1.,.8,.55) * smoothstep(.9994, .9997, s) * 6.;
        vec2 q = v.xz / (v.y + .16) * 1.15; float k = fbm(q * vec2(1., 2.1) + uT * .004), e = smoothstep(.5, .78, k) * smoothstep(.02, .22, v.y);
        c = mix(c, mix(vec3(.47,.44,.45), vec3(1.25,.82,.55), pow(s, 2.) * .8 + .12), e * .62);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m); s.scale.setScalar(10); s.frustumCulled = false; s.renderOrder = -1; return s;
}

export class World {
  constructor(renderer, scene, quality) {
    this.scene = scene; this.quality = quality; const high = quality !== 'low'; this.reach = high ? 62 : 36;
    renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1.42; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    this.sky = sky(); scene.add(this.sky); scene.fog = new THREE.FogExp2(HAZE, .0044);
    const env = new THREE.Scene(), dome = sky(); dome.material.toneMapped = false; env.add(dome); const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4c4640' })); floor.position.y = -.6; env.add(floor);
    const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(env, .02).texture; scene.environmentIntensity = .62; p.dispose();
    scene.add(new THREE.HemisphereLight('#a9b4c4', '#7b6654', .95));
    const s = this.sun = new THREE.DirectionalLight('#ffb878', 4.3), r = high ? 38 : 24; s.castShadow = true; s.shadow.mapSize.setScalar(high ? 2048 : 1024); s.shadow.normalBias = .035; s.shadow.bias = -.0004; s.shadow.radius = 3; Object.assign(s.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 190 }); scene.add(s, s.target); this.texel = r * 2 / s.shadow.mapSize.x;
    // Only the nearest lamps are real lights. The rest are a glow and a pool painted on the ground.
    this.bulbs = Array.from({ length: high ? 4 : 2 }, () => { const l = new THREE.PointLight('#ffb468', 0, 13, 1.6); scene.add(l); return l; });
  }
  lamps(list) {
    this.list = list; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,214,150,1)'); q.addColorStop(.2, 'rgba(255,186,110,.42)'); q.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    const geo = new THREE.BufferGeometry().setFromPoints(list), m = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 2.1, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: '#c08a55' }); this.halo = new THREE.Points(geo, m); this.scene.add(this.halo);
  }
  // Indoors only the room is drawn; outdoors only the city.
  inside(room, meshes) { this.meshes = meshes; const on = !!room, z = room === 'flat' ? 'room|' : `room-${room}|`; for (const m of meshes) m.visible = on ? m.name.startsWith(z) : !m.name.startsWith('room'); this.scene.fog.density = on ? .0015 : .0044; this.indoors = on; if (this.halo) this.halo.visible = !on; }
  update(t, focus) {
    this.sky.material.uniforms.uT.value = t; const s = this.sun, k = this.texel * 8, x = Math.round(focus.x / k) * k, z = Math.round(focus.z / k) * k; s.target.position.set(x, 0, z); s.position.set(x, 0, z).addScaledVector(SUN, 95);
    // Small things a long way off are not worth drawing.
    if (!this.indoors && this.meshes && (this.pass = (this.pass || 0) + 1) % 20 === 1) for (const m of this.meshes) if (m.userData.small) { const b = m.geometry.boundingSphere; if (b) m.visible = Math.hypot(b.center.x - focus.x, b.center.z - focus.z) - b.radius < this.reach && !m.name.startsWith('room'); }
    if (this.list) { const near = this.list.map(p => [p.distanceToSquared(focus), p]).sort((a, b) => a[0] - b[0]); this.bulbs.forEach((l, i) => { const [d, p] = near[i]; l.position.copy(p); l.intensity = (this.indoors ? 9 : 26) * THREE.MathUtils.clamp(1.6 - Math.sqrt(d) / 20, 0, 1); }); }
  }
}
