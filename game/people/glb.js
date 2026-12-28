// Reads a .glb made by scripts/assets/pack.js. The shapes of a body are nearly all zeros, so they are kept as the short lists the
// file holds them in: three.js's own loader would unpack every one of them, which is 150 MB for one person.
const TYPES = { 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

export function readGLB(buffer) {
  const d = new DataView(buffer); if (d.getUint32(0, true) !== 0x46546c67) throw new Error('This is not a model file'); const n = d.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, n))), bin = 28 + n;
  const raw = (v, off, T, len) => { const at = bin + (json.bufferViews[v].byteOffset || 0) + (off || 0); return at % T.BYTES_PER_ELEMENT ? new T(buffer.slice(at, at + len * T.BYTES_PER_ELEMENT)) : new T(buffer, at, len); };
  const get = i => { const a = json.accessors[i]; return raw(a.bufferView, a.byteOffset, TYPES[a.componentType], a.count * SIZE[a.type]); }, width = i => SIZE[json.accessors[i].type];
  const list = i => { const s = json.accessors[i].sparse; return s ? { at: raw(s.indices.bufferView, 0, TYPES[s.indices.componentType], s.count), v: raw(s.values.bufferView, 0, Float32Array, s.count * 3) } : { at: new Uint16Array(0), v: new Float32Array(0) }; };
  const levels = json.nodes.filter(q => q.mesh !== undefined), first = levels[0], joints = json.skins[0].joints.map(i => json.nodes[i].name);
  const parts = json.meshes[first.mesh].primitives.map((p, i) => {
    const A = p.attributes, name = json.materials[p.material].name, part = { name, count: json.accessors[A.POSITION].count, pos: get(A.POSITION), uv: get(A.TEXCOORD_0), joints: get(A.JOINTS_0), weights: get(A.WEIGHTS_0), shapes: {}, lods: [get(p.indices)] };
    for (const [key, to] of [['_VID', 'vid'], ['_REF', 'ref']]) if (A[key] !== undefined) { const v = get(A[key]), w = width(A[key]), keep = key === '_VID' ? 1 : 3, out = part[to] = new Uint16Array(part.count * keep); for (let q = 0; q < part.count; q++) for (let k = 0; k < keep; k++) out[q * keep + k] = v[q * w + k]; }
    if (A._WGT !== undefined) { part.share = get(A._WGT); part.off = get(A._OFF); } if (A.COLOR_0 !== undefined) { part.colour = get(A.COLOR_0); part.colourSize = width(A.COLOR_0); }
    (json.meshes[first.mesh].extras?.targetNames || []).forEach((t, q) => { part.shapes[t] = list(p.targets[q].POSITION); });
    for (const l of levels.slice(1)) { const same = json.meshes[l.mesh].primitives.find(q => q.attributes.POSITION === A.POSITION && q.material === p.material); if (same) part.lods.push(get(same.indices)); }
    return part;
  });
  return { joints, parts, extras: first.extras || {} };
}
