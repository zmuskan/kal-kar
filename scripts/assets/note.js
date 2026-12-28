// Adds models that arrived ready-made (already packed, with their lighter versions inside) to the list in assets/manifests/people.json.
// Run: node scripts/assets/note.js cloth_sari_01_v001 [more ...]
import { readFileSync, writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import { read } from './glb.js';
const root = new URL('../../', import.meta.url).pathname, made = `${root}assets/manifests/people.json`, out = JSON.parse(readFileSync(made)), list = JSON.parse(readFileSync(`${root}assets/manifests/sources.json`)).assets;
for (const id of process.argv.slice(2)) {
  const from = list[id], path = `${from.folder}/${id}.glb`, file = `${root}public/game/assets/${path}`, J = read(file).json, raw = readFileSync(file), levels = J.nodes.filter(n => n.mesh !== undefined).map(n => J.meshes[n.mesh]), parts = levels[0].primitives, box = parts.map(p => J.accessors[p.attributes.POSITION]), joints = J.skins[0].joints.length;
  out[id] = { path, type: from.type, version: +(id.match(/_v(\d+)$/)?.[1] || 1), source: from.source, scale: 'metres', bounds: [Math.min, Math.max].map((f, k) => [0, 1, 2].map(i => +f(...box.map(b => (k ? b.max : b.min)[i])).toFixed(3))), lods: levels.map(l => l.primitives.reduce((n, p) => n + J.accessors[p.indices].count / 3, 0)), vertices: box.reduce((n, b) => n + b.count, 0), materials: J.materials.map(m => m.name), animations: 0, morphTargets: 0, rig: `kalkar-${joints}`, bytes: raw.length, zipped: gzipSync(raw).length, mobileSupported: true, qualityTier: 'all' };
  console.log(id, out[id].lods.join(' / '));
}
writeFileSync(made, JSON.stringify(out, null, 1) + '\n');
