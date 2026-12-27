// What stops you, and what stops the camera. Everything solid is an upright box.
const near = (v, a, b) => Math.max(a, Math.min(b, v));

function overlaps(p, b, r, y) { if (y + .3 > b.y1 || y + 1.7 < b.y0) return false; const x = b.round ? (b.x0 + b.x1) / 2 : near(p.x, b.x0, b.x1), z = b.round ? (b.z0 + b.z1) / 2 : near(p.z, b.z0, b.z1); return Math.hypot(p.x - x, p.z - z) < r + (b.round ? (b.x1 - b.x0) / 2 : 0) - 1e-4; }
// Moves a round body of radius r and slides it along anything it touches. Solids are boxes, or circles when `round` is set.
// `touched(nx, nz, solid)` is told the way out of each thing it met.
export function slide(p, dx, dz, r, solids, y = 0, touched) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * .6))); let free = { x: p.x, z: p.z };
  for (let s = 0; s < steps; s++) {
    p.x += dx / steps; p.z += dz / steps; let hit = false;
    for (let pass = 0; pass < 5; pass++) { hit = false;
      for (const b of solids) {
        if (p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r || y + .3 > b.y1 || y + 1.7 < b.y0) continue;
        if (b.round) { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, R = (b.x1 - b.x0) / 2 + r, ox = p.x - cx, oz = p.z - cz, d = Math.hypot(ox, oz); if (d >= R - 1e-6) continue; hit = true; const nx = d > 1e-6 ? ox / d : 1, nz = d > 1e-6 ? oz / d : 0; p.x = cx + nx * R; p.z = cz + nz * R; touched?.(nx, nz, b); continue; }
        const cx = near(p.x, b.x0, b.x1), cz = near(p.z, b.z0, b.z1), ox = p.x - cx, oz = p.z - cz, d = Math.hypot(ox, oz);
        if (d >= r - 1e-6) continue; hit = true;
        if (d > 1e-6) { p.x = cx + ox / d * r; p.z = cz + oz / d * r; touched?.(ox / d, oz / d, b); }
        else { const out = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.z - b.z0, 0, -1], [b.z1 - p.z, 0, 1]].sort((a, c) => a[0] - c[0])[0]; p.x += out[1] * (out[0] + r); p.z += out[2] * (out[0] + r); touched?.(out[1], out[2], b); }
      }
      if (!hit) break;
    }
    // Squeezed between two things that both push back: stay where there was still room, instead of trembling or slipping through.
    if (!hit) free = { x: p.x, z: p.z }; else { if (s || !solids.some(b => overlaps(free, b, r, y))) { p.x = free.x; p.z = free.z; } break; }
  }
  return p;
}
// What something is made of, for the sound of walking into it.
export const madeOf = b => b.kind || (b.y1 - b.y0 > 1.9 ? 'wall' : 'wood');

// How far a ray gets before it meets something solid. `pad` keeps the camera off the walls.
export function reach(o, d, max, solids, pad = .22) {
  let best = max;
  for (const b of solids) {
    let t0 = 0, t1 = best;
    for (const [c, v, lo, hi] of [[o.x, d.x, b.x0 - pad, b.x1 + pad], [o.y, d.y, b.y0 - pad, b.y1 + pad], [o.z, d.z, b.z0 - pad, b.z1 + pad]]) {
      if (Math.abs(v) < 1e-7) { if (c < lo || c > hi) { t1 = -1; break; } continue; }
      const a = (lo - c) / v, e = (hi - c) / v; t0 = Math.max(t0, Math.min(a, e)); t1 = Math.min(t1, Math.max(a, e)); if (t0 > t1) break;
    }
    if (t0 <= t1 && t0 < best && t0 > 0) best = t0;
  }
  return best;
}
export const turnTo = (from, to) => { let d = (to - from) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
