// Turns what Blender exported (assets/exports) into the small files the game loads (public/game/assets), with lighter versions for
// people further away, and writes the list of everything in them. Run: node scripts/assets/pack.js [name ...]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier as S } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { read, Writer, short } from './glb.js';
const root = new URL('../../', import.meta.url).pathname, list = JSON.parse(readFileSync(root + 'assets/manifests/sources.json')), only = new Set(process.argv.slice(2)), made = root + 'assets/manifests/people.json';
await S.ready; const out = existsSync(made) ? JSON.parse(readFileSync(made)) : {};

for (const [id, from] of Object.entries(list.assets)) {
  if (only.size && !only.has(id)) continue; const src = read(`${root}assets/exports/${from.export || id}.glb`), J = src.json, tidy = from.lods || [.36, .13];
  const holder = J.nodes.find(n => n.mesh !== undefined && n.skin !== undefined), mesh = J.meshes[holder.mesh], extras = {}; for (const [k, v] of Object.entries(holder.extras || {})) if (typeof v === 'string') try { extras[k] = JSON.parse(v); } catch { extras[k] = v; }
  const w = new Writer(), joints = J.skins[holder.skin].joints.map(i => J.nodes[i].name), names = mesh.extras?.targetNames || [], keep = from.shapes ? names.filter(n => new RegExp(from.shapes).test(n)) : names; let verts = 0; const tris = [0, 0, 0];
  // The skeleton travels along, so that the file opens as a posed, skinned person in any viewer.
  const map = new Map(), copy = i => { const n = J.nodes[i], me = w.json.nodes.length; map.set(i, me); w.json.nodes.push({ name: n.name, ...(n.translation ? { translation: n.translation } : {}), ...(n.rotation ? { rotation: n.rotation } : {}) }); const kids = (n.children || []).filter(c => J.nodes[c].mesh === undefined).map(copy); if (kids.length) w.json.nodes[me].children = kids; return me; };
  w.json.scenes[0].nodes.push(copy(J.nodes.findIndex(n => n.name === 'Skeleton'))); w.json.skins = [{ joints: J.skins[holder.skin].joints.map(i => map.get(i)), inverseBindMatrices: w.add(src.get(J.skins[holder.skin].inverseBindMatrices), 'MAT4') }];
  const levels = [[], [], []];
  for (const p of mesh.primitives) {
    const A = p.attributes, pos = src.get(A.POSITION), idx = Uint32Array.from(src.get(p.indices)), name = J.materials[p.material].name; let mat = w.json.materials.findIndex(m => m.name === name); if (mat < 0) { mat = w.json.materials.length; w.json.materials.push({ name, doubleSided: !!J.materials[p.material].doubleSided }); }
    const at = { POSITION: w.add(short(pos.slice(), 9), 'VEC3', { bounds: true, target: 34962 }) }; verts += pos.length / 3;
    if (A.TEXCOORD_0 !== undefined) at.TEXCOORD_0 = w.add(short(src.get(A.TEXCOORD_0), 10), 'VEC2', { target: 34962 });
    if (A.COLOR_0 !== undefined) at.COLOR_0 = w.add(src.get(A.COLOR_0), J.accessors[A.COLOR_0].type, { normalized: J.accessors[A.COLOR_0].normalized, target: 34962 });
    at.JOINTS_0 = w.add(Uint8Array.from(src.get(A.JOINTS_0)), 'VEC4', { target: 34962 }); const W = src.get(A.WEIGHTS_0), whole = J.accessors[A.WEIGHTS_0].componentType === 5126 ? 1 : 255; { const b = new Uint8Array(W.length); for (let i = 0; i < W.length; i += 4) { let sum = 0, big = 0; for (let k = 0; k < 4; k++) { b[i + k] = Math.round(W[i + k] / whole * 255); sum += b[i + k]; if (b[i + k] > b[i + big]) big = k; } b[i + big] += 255 - sum; } at.WEIGHTS_0 = w.add(b, 'VEC4', { normalized: true, target: 34962 }); }
    for (const k of ['_VID', '_REF']) if (A[k] !== undefined) { const v = src.get(A[k]), n = v.length / (pos.length / 3), pad = n === 3 ? 4 : 2, b = new Uint16Array(pos.length / 3 * pad); for (let i = 0; i < pos.length / 3; i++) for (let q = 0; q < n; q++) b[i * pad + q] = Math.round(v[i * n + q]); at[k] = w.add(b, pad === 4 ? 'VEC4' : 'VEC2', { target: 34962 }); }
    for (const k of ['_WGT', '_OFF']) if (A[k] !== undefined) at[k] = w.add(short(src.get(A[k]), 10), 'VEC3', { target: 34962 });
    const targets = keep.map(n => ({ POSITION: w.sparse(src.get(p.targets[names.indexOf(n)].POSITION), .00015) })), helper = name === 'helper';
    const small = pos.length / 3 < 65536 ? Uint16Array : Uint32Array, put = i => w.add(small.from(i), 'SCALAR', { target: 34963 });
    levels[0].push({ attributes: at, indices: put(idx), material: mat, ...(targets.length ? { targets } : {}) }); tris[0] += helper ? 0 : idx.length / 3;
    if (!helper) for (const l of [1, 2]) { const want = Math.floor(idx.length / 3 * (from.lods?.[l - 1] ?? tidy[l - 1])) * 3; const [i] = S.simplify(idx, pos, 3, want, from.error || .02, from.border ? ['LockBorder'] : []); levels[l].push({ attributes: at, indices: put(i), material: mat, ...(targets.length ? { targets } : {}) }); tris[l] += i.length / 3; }
  }
  levels.forEach((primitives, l) => { if (!primitives.length) return; w.json.meshes.push({ name: `${id}_LOD${l}`, primitives, ...(keep.length ? { extras: { targetNames: keep } } : {}) }); w.json.nodes.push({ name: `${id}_LOD${l}`, mesh: w.json.meshes.length - 1, skin: 0, ...(l ? {} : { extras }) }); w.json.scenes[0].nodes.push(w.json.nodes.length - 1); });
  const dir = `${root}public/game/assets/${from.folder}/`; mkdirSync(dir, { recursive: true }); const all = w.save(`${dir}${id}.glb`), b = w.json.accessors[w.json.meshes[0].primitives[0].attributes.POSITION];
  out[id] = { path: `${from.folder}/${id}.glb`, type: from.type, version: +(id.match(/_v(\d+)$/)?.[1] || 1), source: from.source, scale: 'metres', bounds: [b.min, b.max].map(v => v.map(n => +n.toFixed(3))), lods: tris, vertices: verts, materials: w.json.materials.map(m => m.name), animations: 0, morphTargets: keep.length, rig: `kalkar-${joints.length}`, bytes: all.length, zipped: gzipSync(all).length, mobileSupported: true, qualityTier: 'all', ...(from.textures ? { dependencies: from.textures } : {}) };
  console.log(id.padEnd(30), `${Math.round(all.length / 1024)} KB, ${Math.round(out[id].zipped / 1024)} KB zipped`, 'triangles', tris.join(' / '), 'shapes', keep.length);
}
writeFileSync(made, JSON.stringify(out, null, 1) + '\n');
