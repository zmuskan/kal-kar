// What a surface has been through. The pictures in materials.js say what something is made of; this says how old it is,
// how wet it is, and which way each grain of it faces. Everything here is worked out from the place in the city, so no two walls match.
import * as THREE from 'three';

// Noise for shaders: value noise, layers of it, cells, and layers bent by other layers.
export const NOISE = `
float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * n3(p); p = p * 2.03 + 11.7; a *= .5; } return s / .9375; }
float worley(vec3 p) { vec3 i = floor(p), f = fract(p); float d = 1.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 o = vec3(x, y, z), q = o + vec3(h3(i + o), h3(i + o + 19.1), h3(i + o + 47.3)) - f; d = min(d, dot(q, q)); } return sqrt(d); }
float warped(vec3 p) { return fbm(p + 1.7 * vec3(n3(p + 3.1), n3(p + 7.7), n3(p + 13.3))); }
vec3 raised(vec3 p, vec3 n, float h) { vec3 a = dFdx(p), b = dFdy(p), r = cross(b, n), s = cross(n, a); float d = dot(a, r); return normalize(abs(d) * n - sign(d) * (dFdx(h) * r + dFdy(h) * s) + 1e-7 * n); }`;

// A map of which way a painted surface faces, read from its lights and darks. It wraps round, like the picture it comes from.
export function reliefOf(c, strength = 2) {
  const w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h).data, L = new Float32Array(w * h), out = document.createElement('canvas'); out.width = w; out.height = h; const g = out.getContext('2d'), img = g.createImageData(w, h), D = img.data;
  for (let i = 0; i < L.length; i++) L[i] = (src[i * 4] * .3 + src[i * 4 + 1] * .59 + src[i * 4 + 2] * .11) / 255;
  for (let y = 0, i = 0; y < h; y++) { const u = ((y + h - 1) % h) * w, d = ((y + 1) % h) * w, m = y * w; for (let x = 0; x < w; x++, i += 4) { const l = (x + w - 1) % w, r = (x + 1) % w, dx = (L[m + l] - L[m + r]) * strength, dy = (L[d + x] - L[u + x]) * strength, k = 127.5 / Math.sqrt(dx * dx + dy * dy + 1); D[i] = 127.5 + dx * k; D[i + 1] = 127.5 + dy * k; D[i + 2] = 127.5 + k; D[i + 3] = 255; } }
  g.putImageData(img, 0, 0); return out;
}

// Shared by every surface that rain can reach. `mirror` is a picture of the street upside down, made in reflect.js.
export const wetness = () => ({ uWet: { value: 0 }, uTime: { value: 0 }, tMirror: { value: null }, uMirror: { value: 0 }, uMirrorAt: { value: new THREE.Matrix4() } });

/* Ages a material. All amounts are 0 to 1, and what is left out costs nothing.
     vary    broad differences in tone        grime   dirt along the ground
     grain   shine that follows the picture   runs    dark marks where rain comes down a wall
     fallen  plaster off, brick showing       cracks  hairlines
     rust    on metal outdoors                wet     'ground' for puddles and reflections, 'wall' for damp */
export function aged(m, { vary = .16, grime = 0, grain = 0, runs = 0, fallen = 0, cracks = 0, rust = 0, wet, rain } = {}) {
  const key = `aged${[vary, grime, grain, runs, fallen, cracks, rust, wet]}`, f = v => Number(v).toFixed(3); m.customProgramCacheKey = () => key;
  m.onBeforeCompile = s => {
    if (rain) Object.assign(s.uniforms, rain);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = mat3(modelMatrix) * normal;');
    const outside = 'step(vW.x, 300.)'; // rooms stand well away from the city, and no rain falls in them
    let colour = `float wz = n3(vW * .23) * .6 + n3(vW * vec3(1.3, .5, 1.3)) * .4, side = 1. - smoothstep(.5, .8, abs(normalize(vWN).y)), age = 0., aRough = 0., aHigh = 0.; diffuseColor.rgb *= 1. + (wz - .5) * ${f(vary * 2)};`;
    if (grime) colour += `{ float g = exp(-max(vW.y - .14, 0.) * 1.6) * (.6 + .8 * n3(vW * vec3(2.4, 1.1, 2.4))); diffuseColor.rgb *= 1. - ${f(grime)} * g * (1. - .7 * step(300., vW.x)); }`;
    if (fallen) colour += `{ float where = smoothstep(.42, .7, n3(vec3(vW.x, 3., vW.z) * .045)), q = warped(vW * vec3(.62, .8, .62)) + smoothstep(1.6, .1, vW.y) * .07, edge = .70 - where * ${f(fallen * .12)}; float gone = smoothstep(edge, edge + .008, q) * side * ${outside}; age = gone; float lip = smoothstep(edge - .02, edge, q) * (1. - gone) * side * ${outside};
  vec2 b = (abs(vWN.x) > abs(vWN.z) ? vW.zy : vW.xy) / vec2(.23, .076); b.x += .5 * mod(floor(b.y), 2.); vec2 c = fract(b); float joint = max(smoothstep(.42, .48, abs(c.x - .5)), smoothstep(.36, .46, abs(c.y - .5))); vec3 brick = mix(vec3(.20, .078, .046) * (.55 + .8 * h3(vec3(floor(b), 1.))), vec3(.19, .172, .15), joint);
  diffuseColor.rgb = mix(diffuseColor.rgb * (1. - lip * .22), brick, gone); aHigh -= gone * (.008 + joint * .005); }`;
    if (cracks) colour += `{ float line = abs(n3(vW * vec3(.7, 1.1, .7) + 1.1 * n3(vW * 2.3) + .5 * n3(vW * 9.) + .22 * n3(vW * 27.)) - .5), c = (1. - smoothstep(.0, .007 + fwidth(line), line)) * smoothstep(.60, .74, n3(vW * .45 + 40.)) * smoothstep(.35, .6, n3(vW * 1.3 + 9.)) * ${outside} * (1. - age); diffuseColor.rgb *= 1. - c * ${f(cracks * .6)}; aHigh -= c * .002; }`;
    if (runs) colour += `{ float r = smoothstep(.5, .82, n3(vec3(vW.x * 2.1, vW.y * .13, vW.z * 2.1))) * (.45 + .55 * n3(vW * vec3(11., .5, 11.))) * side * ${outside}; diffuseColor.rgb *= mix(vec3(1.), vec3(.60, .59, .55), r * ${f(runs)}); }`;
    if (rust) colour += `{ float r = smoothstep(.62, .73, fbm(vW * 5.3) + smoothstep(1., 0., vW.y) * .05) * ${outside} * ${f(rust)}; diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.20, .065, .024), vec3(.32, .125, .04), n3(vW * 31.)), r); age = r; aRough += r * .5; aHigh += r * .0006 * n3(vW * 90.); }`;
    if (grain) colour += `
#ifdef USE_MAP
aRough += (.78 - dot(sampledDiffuseColor.rgb, vec3(.333))) * ${f(grain)};
#endif
`;
    if (wet) colour += `float damp = uWet * ${outside}, pool = 0.;${wet === 'ground' ? ` float lies = smoothstep(.9, .98, normalize(vWN).y) * damp; pool = smoothstep(.55, .60, fbm(vec3(vW.xz * .34, 2.)) + (damp - 1.) * .1) * lies;` : ' damp *= .5 + .5 * smoothstep(6., 0., vW.y);'} diffuseColor.rgb *= 1. - damp * ${wet === 'ground' ? '.36' : '.24'} - pool * .16;`;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vWN;${wet ? ' uniform float uWet, uTime, uMirror; uniform sampler2D tMirror; uniform mat4 uMirrorAt;' : ''}${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${colour}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + aRough, .04, 1.);${wet ? ` roughnessFactor = mix(roughnessFactor, ${wet === 'ground' ? '.34' : '.55'}, damp * .8); roughnessFactor = mix(roughnessFactor, .05, pool);` : ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${rust ? 'metalnessFactor *= 1. - age;' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${fallen || cracks || rust ? 'normal = raised(-vViewPosition, normal, aHigh);' : ''}${wet === 'ground' ? `
if (lies > .01) { vec2 q = vW.xz * 7.; vec2 i = floor(q), c = fract(q) - .5; float k = h3(vec3(i, 4.)), t = fract(uTime * .9 + k), d = length(c - (vec2(h3(vec3(i, 9.)), k) - .5) * .4), ring = sin((d - t * .5) * 42.) * smoothstep(.09, .0, abs(d - t * .5)) * (1. - t); vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); normal = normalize(mix(normal, up, pool * .97) + (viewMatrix * vec4(c.x, 0., c.y, 0.)).xyz * ring * .5 * pool); }` : ''}`);
    if (wet === 'ground') s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
if (uMirror > .01 && lies > .01) { vec4 at = uMirrorAt * vec4(vW, 1.); vec2 q = at.xy / at.w; vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), eye = normalize(vViewPosition); q += (normal - up).xy * mix(.10, .05, pool); vec3 r = vec3(0.); float spread = mix(.05, .002, pool), start = h3(vec3(gl_FragCoord.xy, 1.)); for (int i = 0; i < 6; i++) { float o = (float(i) + start) / 6. - .5; r += min(texture2D(tMirror, q + vec2(o * spread * .15, o * spread)).rgb, vec3(8.)); } r /= 6.;
  float face = clamp(dot(up, eye), 0., 1.), k = (.03 + .97 * pow(1. - face, 4.)) * mix(.42, .95, pool) * lies * uMirror; outgoingLight = mix(outgoingLight, r, clamp(k + pool * .12, 0., 1.)); }
#include <opaque_fragment>`);
  }; return m;
}
