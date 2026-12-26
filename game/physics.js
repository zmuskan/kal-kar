// What stops you, and what stops the camera. Everything solid is an upright box.
const near = (v, a, b) => Math.max(a, Math.min(b, v));

// Moves a round body of radius r and slides it along anything it touches.
export function slide(p, dx, dz, r, solids, y = 0) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * .6)));
  for (let s = 0; s < steps; s++) {
    p.x += dx / steps; p.z += dz / steps;
    for (let pass = 0; pass < 3; pass++) { let hit = false;
      for (const b of solids) {
        if (p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r || y + .3 > b.y1 || y + 1.7 < b.y0) continue;
        const cx = near(p.x, b.x0, b.x1), cz = near(p.z, b.z0, b.z1), ox = p.x - cx, oz = p.z - cz, d = Math.hypot(ox, oz);
        if (d >= r - 1e-6) continue; hit = true;
        if (d > 1e-6) { p.x = cx + ox / d * r; p.z = cz + oz / d * r; }
        else { const out = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.z - b.z0, 0, -1], [b.z1 - p.z, 0, 1]].sort((a, c) => a[0] - c[0])[0]; p.x += out[1] * (out[0] + r); p.z += out[2] * (out[0] + r); }
      }
      if (!hit) break;
    }
  }
  return p;
}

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
