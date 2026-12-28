// Reading and writing .glb files: just the parts the asset scripts need.
import { readFileSync, writeFileSync } from 'node:fs';
export const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const code = a => +Object.keys(TYPES).find(k => a instanceof TYPES[k]);

export function read(file) {
  const b = readFileSync(file); if (b.toString('latin1', 0, 4) !== 'glTF') throw new Error(`${file} is not a GLB`);
  const n = b.readUInt32LE(12), json = JSON.parse(b.toString('utf8', 20, 20 + n)), bin = b.subarray(28 + n);
  const view = (v, off, T, len) => { const start = (json.bufferViews[v].byteOffset || 0) + (off || 0), s = bin.subarray(start, start + len * T.BYTES_PER_ELEMENT); return new T(s.buffer.slice(s.byteOffset, s.byteOffset + s.byteLength)); };
  const get = i => {
    const a = json.accessors[i], k = SIZE[a.type], T = TYPES[a.componentType]; let out;
    if (a.bufferView === undefined) out = new T(a.count * k); else { const stride = json.bufferViews[a.bufferView].byteStride, tight = k * T.BYTES_PER_ELEMENT; if (stride && stride !== tight) { out = new T(a.count * k); for (let q = 0; q < a.count; q++) out.set(view(a.bufferView, (a.byteOffset || 0) + q * stride, T, k), q * k); } else out = view(a.bufferView, a.byteOffset, T, a.count * k); }
    if (a.sparse) { const { count, indices: I, values: V } = a.sparse, at = view(I.bufferView, I.byteOffset, TYPES[I.componentType], count), v = view(V.bufferView, V.byteOffset, T, count * k); for (let q = 0; q < count; q++) out.set(v.subarray(q * k, q * k + k), at[q] * k); }
    return out;
  };
  return { json, get };
}

export class Writer {
  constructor(extras) { this.parts = []; this.size = 0; this.json = { asset: { version: '2.0', generator: 'Blender, then Kal Kar scripts/assets/pack.js' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], accessors: [], bufferViews: [], materials: [], ...(extras ? { extras } : {}) }; }
  view(a, target) { while (this.size % 4) { this.parts.push(Buffer.alloc(1)); this.size++; } this.json.bufferViews.push({ buffer: 0, byteOffset: this.size, byteLength: a.byteLength, ...(target ? { target } : {}) }); this.parts.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); this.size += a.byteLength; return this.json.bufferViews.length - 1; }
  add(a, type, { normalized, bounds, target } = {}) {
    const k = SIZE[type], o = { bufferView: this.view(a, target), componentType: code(a), count: a.length / k, type, ...(normalized ? { normalized } : {}) };
    if (bounds) { o.min = Array(k).fill(Infinity); o.max = Array(k).fill(-Infinity); for (let i = 0; i < a.length; i++) { o.min[i % k] = Math.min(o.min[i % k], a[i]); o.max[i % k] = Math.max(o.max[i % k], a[i]); } } this.json.accessors.push(o); return this.json.accessors.length - 1;
  }
  // Offsets that are zero almost everywhere are stored as a short list instead.
  sparse(a, least) {
    const at = [], v = [], min = [0, 0, 0], max = [0, 0, 0]; for (let i = 0; i < a.length; i += 3) if (Math.max(Math.abs(a[i]), Math.abs(a[i + 1]), Math.abs(a[i + 2])) > least) { at.push(i / 3); for (let k = 0; k < 3; k++) { v.push(a[i + k]); min[k] = Math.min(min[k], a[i + k]); max[k] = Math.max(max[k], a[i + k]); } }
    const o = { componentType: 5126, count: a.length / 3, type: 'VEC3', min, max }; if (at.length) o.sparse = { count: at.length, indices: { bufferView: this.view(Uint16Array.from(at)), componentType: 5123 }, values: { bufferView: this.view(short(Float32Array.from(v), 12)) } }; this.json.accessors.push(o); return this.json.accessors.length - 1;
  }
  save(file) {
    while (this.size % 4) { this.parts.push(Buffer.alloc(1)); this.size++; } this.json.buffers = [{ byteLength: this.size }]; let j = Buffer.from(JSON.stringify(this.json)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]);
    const head = Buffer.alloc(20); head.write('glTF', 0, 'latin1'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + j.length + this.size, 8); head.writeUInt32LE(j.length, 12); head.write('JSON', 16, 'latin1'); const mid = Buffer.alloc(8); mid.writeUInt32LE(this.size, 0); mid.write('BIN\0', 4, 'latin1');
    const all = Buffer.concat([head, j, mid, ...this.parts]); writeFileSync(file, all); return all;
  }
}
// Drops the last binary digits of each number. Nothing visible changes (under a hundredth of a millimetre) and the file packs much smaller.
export function short(a, bits) { const u = new Uint32Array(a.buffer, a.byteOffset, a.length), half = 1 << (bits - 1), mask = ~((1 << bits) - 1) >>> 0; for (let i = 0; i < u.length; i++) u[i] = u[i] ? ((u[i] + half) & mask) >>> 0 : 0; return a; }
