// What Zoya's voice is given. Bulbul reads Hindi best in Devanagari, while the caption stays in Roman letters,
// so the two are checked against each other: she must never say something that isn't on the screen.
const SOUNDS = { 'क': 'k', 'ख': 'k', 'ग': 'g', 'घ': 'g', 'ङ': 'n', 'च': 'C', 'छ': 'C', 'ज': 'j', 'झ': 'j', 'ञ': 'n', 'ट': 't', 'ठ': 't', 'ड': 'd', 'ढ': 'd', 'ण': 'n', 'त': 't', 'थ': 't', 'द': 'd', 'ध': 'd', 'न': 'n', 'प': 'p', 'फ': 'p', 'ब': 'b', 'भ': 'b', 'म': 'm', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 's', 'ष': 's', 'स': 's', 'ं': 'n', 'ँ': 'n' };
// The bare consonants of a line, the same whichever letters it is written in.
export const bones = text => [...text.normalize('NFD').toLowerCase().replace(/ch+/g, 'C').replace(/[a-z]+/gi, w => w.replace(/ph/g, 'p').replace(/x/g, 'ks').replace(/[cq]/g, 'k').replace(/w/g, 'v').replace(/z/g, 'j').replace(/f/g, 'p').replace(/[^bCdgjklmnprstv]/g, ''))]
  .map(c => SOUNDS[c] ?? (/[bCdgjklmnprstv]/.test(c) ? c : '')).join('').replace(/(.)\1+/g, '$1');
const common = (a, b) => { let row = new Array(b.length + 1).fill(0); for (const x of a) { const next = [0]; for (let i = 0; i < b.length; i++) next.push(x === b[i] ? row[i] + 1 : Math.max(row[i + 1], next[i])); row = next; } return row[b.length]; };
// A missing "nahi" or "mat" would turn the meaning round.
const noes = s => (s.normalize('NFC').match(/(?<![\p{L}\p{M}])(nahi+n?|mat|not|never|no|नहीं|नही|मत|नो)(?![\p{L}\p{M}])/giu) || []).length;
export function sameWords(caption, aloud) {
  if (typeof aloud !== 'string' || !/[\u0904-\u0939]/.test(aloud)) return false; const count = s => s.trim().split(/\s+/).length, a = bones(caption), b = bones(aloud);
  return noes(caption) === noes(aloud) && Math.abs(count(caption) - count(aloud)) <= Math.max(2, count(caption) * .2) && a.length > 0 && 2 * common(a, b) / (a.length + b.length) >= .78;
}
// Whole sentences, so that the first can be heard while the next is being made. A very short one stays with its neighbour.
export function sentences(text) {
  const out = []; for (const s of text.trim().split(/(?<=[.!?\u0964\u2026])\s+/)) if (s) { if (out.length && (out.at(-1).length < 24 || out.length >= 5)) out[out.length - 1] += ` ${s}`; else out.push(s); }
  if (out.length > 1 && out.at(-1).length < 12) out.splice(-2, 2, out.slice(-2).join(' ')); return out;
}
