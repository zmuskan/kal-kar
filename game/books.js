// A row of books on a shelf, from x0 to x1. The model has six rows of real spines, each about .42 m, and they are never in the same order twice.
const ROW = [.434, .409, .419, .442, .403, .406], COLOURS = ['#8d4a38', '#c9b48c', '#4f6160', '#7b7a52', '#d9cbb0', '#3f4750', '#a0764a'];
export function books(k, x0, x1, y, z, r, d = .2) {
  const n = Math.max(1, Math.round((x1 - x0) / .419)); let x = x0, part = Math.floor(r() * 6);
  for (let i = 0; i < n; i++) { const w = Math.min(ROW[part], (x1 - x0) / n), at = x + w / 2; k.put('books', { x: at, y, z, size: [w / ROW[part], 1, d / .2], part }, k => plain(k, at - w / 2, at + w / 2, y, z, r, d)); x += w; part = (part + 1 + Math.floor(r() * 5)) % 6; }
}
const plain = (k, x0, x1, y, z, r, d) => { let x = x0; while (x < x1 - .02) { const b = Math.min(x1 - x, .024 + r() * .034), h = .2 + r() * .1; k.box('trim', x + b / 2, y, z, b * .94, h, d, COLOURS[Math.floor(r() * 7)], { skip: 'u' }); x += b; } };
