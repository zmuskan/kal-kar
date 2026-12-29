// The models people are made of. Each file is fetched once and shared by everyone who uses it.
import * as THREE from 'three';
import { readGLB } from './glb.js';
import { loadPicture } from '../pictures.js';
export const HOME = '/game/assets/', files = new Map(), pictures = new Map(), images = new Map();
let read = async path => { const r = await fetch(HOME + path); if (!r.ok) throw new Error(`${path} could not be loaded (${r.status})`); return r.arrayBuffer(); };
export const readWith = f => { read = f; }; // the tests read from the disk
// On Light, pictures are kept at half size, which is a quarter of the memory. Up close it shows a little; a phone that runs out of memory shows nothing at all.
let half = false; export const lighter = on => { half = on; };
const halved = t => { const i = t.image, c = document.createElement('canvas'); c.width = Math.max(1, i.width >> 1); c.height = Math.max(1, i.height >> 1); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; };
// Two points at the same place share one normal, so that the join in a texture never shows as a crease.
const weld = p => { const seen = new Map(), to = p.weld = new Uint16Array(p.count); for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.pos[i * 3] * 2e4)},${Math.round(p.pos[i * 3 + 1] * 2e4)},${Math.round(p.pos[i * 3 + 2] * 2e4)}`; if (!seen.has(k)) seen.set(k, i); to[i] = seen.get(k); } return p; };
export const model = path => { if (!files.has(path)) { const job = { ready: read(path).then(b => { const m = readGLB(b); m.parts.forEach(weld); job.model = m; return m; }) }; job.ready.catch(() => files.delete(path)); files.set(path, job); } return files.get(path); };
export const have = path => files.get(path)?.model;
export const picture = (name, { colour = true, wrap = false } = {}) => { const key = `${name}${colour}${wrap}`; if (!pictures.has(key)) { const t = loadPicture(`${HOME}textures/${name}.webp`, { after: half ? halved : undefined }); t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; t.anisotropy = 4; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; pictures.set(key, t); } return pictures.get(key); };
export const image = name => { if (!images.has(name)) images.set(name, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(`${name} could not be loaded`)); i.src = `${HOME}textures/${name}.webp`; })); return images.get(name); };
