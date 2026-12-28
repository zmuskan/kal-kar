// Turns the free models listed in furniture.json into what the game loads: one shape for each material, few triangles,
// and small pictures kept beside the file, so that the browser needs no decoder. Nothing here runs in the game.
//   npm i --prefix /tmp/conv @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
//   node scripts/models/furniture.mjs /tmp/conv <fitout-assets folder> <Poly Haven folder> [kind …]
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';

const [tools, fitout, haven, ...only] = process.argv.slice(2), need = createRequire(path.join(path.resolve(tools), 'x.js')), get = async n => import(pathToFileURL(need.resolve(n)));
const { NodeIO, Logger } = await get('@gltf-transform/core'), { ALL_EXTENSIONS } = await get('@gltf-transform/extensions'), F = await get('@gltf-transform/functions'), { MeshoptDecoder, MeshoptSimplifier } = await get('meshoptimizer'), sharp = (await get('sharp')).default;
const here = path.dirname(fileURLToPath(import.meta.url)), list = JSON.parse(readFileSync(path.join(here, 'furniture.json'))), out = process.env.OUT || path.join(here, '../../public/game/assets/interiors'); mkdirSync(out, { recursive: true });
await MeshoptDecoder.ready; await MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setLogger(new Logger(Logger.Verbosity.ERROR)).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

// The package keeps its models as text inside a script. The script is read, never run.
const open = o => { if (o.from === 'polyhaven') return io.read(path.join(haven, o.id, `${o.id}.gltf`)); const m = /^export default "([A-Za-z0-9+/=]+)";?\s*$/.exec(readFileSync(path.join(fitout, 'models', `${o.file}.js`), 'utf8')); if (!m) throw new Error(`${o.file} is not what was expected`); return io.readBinary(new Uint8Array(Buffer.from(m[1], 'base64'))); };
const count = d => d.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0);

async function make(kind, o, lite) {
  const doc = await open(o), root = doc.getRoot(); for (const e of root.listExtensionsUsed()) if (/meshopt|draco/i.test(e.extensionName)) e.dispose(); const name = lite ? `${kind}-lite` : kind, want = lite ? o.lite : o.tris; for (const n of root.listNodes()) if (o.drop?.some(d => n.getName().includes(d))) n.dispose();
  for (const a of root.listAnimations()) a.dispose(); for (const m of root.listMaterials()) { m.setEmissiveTexture(null); m.setOcclusionTexture(null); for (const e of m.listExtensions()) m.setExtension(e.extensionName, null); if (lite) { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setMetallicFactor(o.metal ? .7 : 0); m.setRoughnessFactor(o.metal ? .45 : .8); } }
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) if (!['POSITION', 'NORMAL', 'TEXCOORD_0'].includes(s)) p.setAttribute(s, null);
  await doc.transform(F.dequantize(), F.unweld(), F.flatten(), F.join({ keepNamed: false }), F.weld(), F.dedup(), F.prune({ keepAttributes: false }));
  let n = count(doc); for (const error of [.002, .006, .02, .05]) { if (n <= want * 1.05) break; await doc.transform(F.simplify({ simplifier: MeshoptSimplifier, ratio: want / n, error, lockBorder: false })); n = count(doc); }
  // Some models are cut into so many islands that the careful way gets nowhere. This one may cross the seams and drop small pieces.
  if (n > want * 1.3) for (const p of root.listMeshes().flatMap(m => m.listPrimitives())) { const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), c = P.getCount(), side = new Float32Array(c * 5); for (let i = 0, v = []; i < c; i++) { N.getElement(i, v); side.set(v, i * 5); U.getElement(i, v); side.set(v.slice(0, 2), i * 5 + 3); } const I = p.getIndices(), [less] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(I.getArray()), new Float32Array(P.getArray()), 3, side, 5, [.4, .4, .4, .6, .6], null, Math.floor(I.getCount() / 3 * want / n) * 3, .05, ['Permissive', 'Prune']); I.setArray(less); }
  await doc.transform(F.weld(), F.prune({ keepAttributes: false }));
  // Stand it on the floor, in the middle, facing +z.
  const scene = root.listScenes()[0], turn = o.turn || 0, tops = scene.listChildren(); { const c = Math.cos(turn), s = Math.sin(turn); for (const t of tops) { const m = t.getMatrix(); const r = [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1], q = Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) q[j * 4 + i] += r[k * 4 + i] * m[j * 4 + k]; t.setMatrix(q); } }
  for (const t of tops) F.clearNodeTransform(t); let { min, max } = F.getBounds(scene); const mid = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2]; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'), v = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); a.setElement(i, [v[0] - mid[0], v[1] - mid[1], v[2] - mid[2]]); } }
  ({ min, max } = F.getBounds(scene)); await doc.transform(F.prune({ keepAttributes: false }), F.quantize({ quantizeNormal: 8, quantizeTexcoord: 14, pattern: /^(NORMAL|TEXCOORD_0)$/ }));
  const files = [], textures = root.listTextures(), sizes = [o.size || 1024, o.fine || 512];
  for (const [i, t] of textures.entries()) { const slots = F.listTextureSlots(t), what = slots[0] === 'normalTexture' ? 'normal' : slots[0] === 'metallicRoughnessTexture' ? 'orm' : 'colour', px = lite ? 256 : what === 'colour' ? sizes[0] : sizes[1], b = await sharp(Buffer.from(t.getImage())).resize(px, px, { fit: 'inside', withoutEnlargement: true }).webp({ quality: what === 'normal' ? 82 : 78, effort: 6 }).toBuffer(), f = `${name}_${what}${files.some(([f]) => f.startsWith(`${name}_${what}`)) ? i : ''}_v001.webp`; writeFileSync(path.join(out, f), b); files.push([f, b.length]); t.setImage(new Uint8Array(b)).setMimeType('image/webp').setURI(f); }
  for (const [i, m] of root.listMaterials().entries()) m.setName(`${name}${i || ''}`);
  // One buffer inside the file, pictures outside it.
  const { json, resources } = await io.writeJSON(doc); const bin = Buffer.from(resources[json.buffers[0].uri]), pad = b => Buffer.concat([b, Buffer.alloc(-b.length & 3, 32)]); delete json.buffers[0].uri; for (const im of json.images || []) { im.mimeType = 'image/webp'; if (!files.some(([f]) => f === im.uri)) throw new Error(im.uri); }
  for (const t of json.textures || []) if (t.extensions?.EXT_texture_webp) { t.source = t.extensions.EXT_texture_webp.source; delete t.extensions; } for (const k of ['extensionsUsed', 'extensionsRequired']) if (json[k]) { json[k] = json[k].filter(e => e !== 'EXT_texture_webp'); if (!json[k].length) delete json[k]; } for (const k of ['extensionsUsed', 'extensionsRequired']) json[k] = [...new Set([...(json[k] || []), 'KHR_mesh_quantization'])];
  json.asset = { version: '2.0', generator: 'scripts/models/furniture.mjs', copyright: `${o.author}, CC0 1.0, polyhaven.com/a/${o.id}` }; const j = pad(Buffer.from(JSON.stringify(json))), body = Buffer.concat([bin, Buffer.alloc(-bin.length & 3)]), head = Buffer.alloc(20), mid2 = Buffer.alloc(8); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + j.length + body.length, 8); head.writeUInt32LE(j.length, 12); head.write('JSON', 16); mid2.writeUInt32LE(body.length, 0); mid2.write('BIN\0', 4); const glb = Buffer.concat([head, j, mid2, body]); writeFileSync(path.join(out, `${name}_v001.glb`), glb);
  return { path: `interiors/${name}_v001.glb`, bytes: glb.length, pictures: files.reduce((a, f) => a + f[1], 0), triangles: Math.round(count(doc)), size: max.map((v, i) => +(v - min[i]).toFixed(3)), dependencies: files.map(f => `interiors/${f[0]}`), ext: json.extensionsRequired, parts: root.listMeshes().flatMap(m => m.listPrimitives()).length };
}
const made = existsSync(path.join(out, 'made.json')) ? JSON.parse(readFileSync(path.join(out, 'made.json'))) : {};
for (const [kind, o] of Object.entries(list)) if (!only.length || only.includes(kind)) { const full = await make(kind, o, false), lite = await make(kind, o, true); made[kind] = { full, lite }; console.log(kind, full.triangles, lite.triangles, full.bytes, full.pictures, lite.bytes + lite.pictures, full.size.join('x'), full.parts, full.ext || ''); }
writeFileSync(path.join(out, 'made.json'), JSON.stringify(made));
