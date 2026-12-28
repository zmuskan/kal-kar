"""Indian clothes, each cut, draped and finished here. Run: python scripts/blender/indian.py [name ...]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, kit, worn, drape as d
from scipy.spatial import cKDTree
from drape import Cloth, step
from scipy.ndimage import gaussian_filter as blur

h = kit.Human(); S, E, W = d.arm_axis(h); RNG = np.random.default_rng(7); MIDZ = .025
arm_dir = (E - S) / np.linalg.norm(E - S); fore = (W - E) / np.linalg.norm(W - E); mirror = lambda v: np.array([-v[0], v[1], v[2]])
SHOULDER = S + np.array([.012, 0, 0]); OUT = np.array([np.cos(.5), -np.sin(.5) * .55, 0]); OUT /= np.linalg.norm(OUT)


def along(P):
    """How far down the arm: 0 at the shoulder, 1 at the elbow, 2 at the wrist. Only means something for points of a sleeve."""
    Q = np.abs(P[:, :1]) * [1, 0, 0] + P * [0, 1, 1]; a = ((Q - S) @ arm_dir) / np.linalg.norm(E - S); b = ((Q - E) @ fore) / np.linalg.norm(W - E); return np.where(b > 0, 1 + b, np.minimum(a, 1))
def is_arm(P): Q = np.abs(P[:, :1]) * [1, 0, 0] + P * [0, 1, 1]; return ((Q - SHOULDER) @ OUT > 0) & (Q[:, 1] > .9) & (Q[:, 0] > .155 + .3 * np.clip(1.25 - Q[:, 1], 0, 1))


def body_top(sleeve=1.9, waist=.93, let=None, ease=.012, arm_ease=.014, flare=0.):
    """The upper half of a garment: torso and sleeves, cut clean at the wrist, the armhole and the waist."""
    def out(P):
        a = is_arm(P); t = np.clip(along(P), 0, 2); return np.where(a, arm_ease + flare * t, ease)
    c = Cloth(h, lambda m: m[1] > .8 and (abs(m[0]) > .2 or m[1] > waist - .06), let=let or out)
    for s in (1, -1):
        f = (lambda v: v) if s > 0 else mirror; o = lambda m, s=s: m[0] * s > .1
        if sleeve > 1: at, way = E + fore * np.linalg.norm(W - E) * (sleeve - 1), fore
        else: at, way = S + arm_dir * np.linalg.norm(E - S) * sleeve, arm_dir
        c.cut(f(at), f(way), keep=False, where=lambda m, s=s: m[0] * s > .19 or (sleeve < .5 and m[0] * s > .12)); c.cut(f(SHOULDER), f(OUT), where=lambda m, s=s: m[0] * s > .08)
    c.cut([0, waist, 0], [0, -1, 0], keep=False, where=lambda m: abs(m[0]) < .22); return c


def straighten(c, top, wide):
    """Below the chest the cloth hangs straight instead of following the waist. wide(y) -> half width, front and back depth."""
    def f(P):
        a = is_arm(P); y = P[:, 1]; rx, rf, rb = (np.broadcast_to(v, y.shape) for v in wide(y)); x, z = P[:, 0], P[:, 2] - MIDZ; rz = np.where(z > 0, rf, rb); r = np.sqrt((x / rx) ** 2 + (z / rz) ** 2); k = np.maximum(1, 1 / np.maximum(r, .05)); k = 1 + (k - 1) * step(top + .03, top - .2, y) * ~a; Q = P.copy(); Q[:, 0] *= k; Q[:, 2] = MIDZ + z * k; return Q
    c.move(f)


def sleeve_pin(P, k=.12, cuff=.6): t = along(P); return np.where(is_arm(P), k + (cuff - k) * step(1.6, 1.88, t), .02 * (P[:, 1] > 1.))


def skirt_rows(y0, y1, n, shape, wave=None):
    """Rows from the open lower edge down to y1. shape(t) -> half width, front, back at that height, t from 0 to 1."""
    rows = []
    for k in range(1, n + 1):
        t = k / n
        def row(B, t=t):
            rx, rf, rb = shape(t); x, z = B[:, 0], B[:, 2] - MIDZ; a = np.arctan2(z / np.where(z > 0, shape(0)[1], shape(0)[2]), x / shape(0)[0]); r0 = np.hypot(x, z); e = np.stack([np.cos(a) * rx, np.sin(a) * np.where(z > 0, rf, rb)], 1); g = np.stack([x, z], 1); m = min(1, t * 3); q = g * (1 - m) + e * m; k2 = wave(a, t) if wave else 0; q = q * (1 + np.asarray(k2)[..., None] if wave else 1); return np.column_stack([q[:, 0], np.full(len(B), y0 + (y1 - y0) * t) + (B[:, 1] - y0) * (1 - t), q[:, 1] + MIDZ])
        rows.append(row)
    return rows


def sides(rings):
    """The columns of points down the left and the right side."""
    x = [v.co.x for v in rings[0]]; return [[r[i] for r in rings] for i in (int(np.argmax(x)), int(np.argmin(x)))]


def weave(size, px=2.6, k=.05, slub=.018):
    yy, xx = np.mgrid[0:size, 0:size]; a = np.sin(xx * 2 * np.pi / px) * np.sin(yy * 2 * np.pi / px); n = RNG.normal(size=(size, size)).astype(np.float32); s = blur(n, (.5, 4)); q = blur(n[::-1], (4, .5)); return 1 + a * k * .5 + (s / s.std() + q / q.std()) * slub * .5


def strip(line, across, width, F, P, lift=.0016, thick=.0016, tail=0):
    """A band of cloth laid on another: line is its middle, across the way its width goes. It is pressed onto the cloth below."""
    from mathutils import Vector; from mathutils.bvhtree import BVHTree
    t = BVHTree.FromPolygons(P.tolist(), F); n = len(line); V, G, U = [], [], []
    for i, p in enumerate(line):
        for j, s in enumerate((-1, -.96, 0, .96, 1)):
            q = p + across[i] * s * width / 2; hit = t.ray_cast(Vector(q), Vector((0, 0, -1)), 1.); hit = hit if hit[0] is not None else t.find_nearest(Vector(q)); m = np.array(hit[1]); m = m if m @ (q - [0, q[1], MIDZ - .03]) > 0 else -m; V.append(np.array(hit[0]) + m * (lift + (thick if 0 < j < 4 else 0) - (.001 if j in (0, 4) else 0)))
    for i in range(n - 1):
        for j in range(4): G.append([i * 5 + j, i * 5 + j + 1, (i + 1) * 5 + j + 1, (i + 1) * 5 + j])
    V = np.array(V); k = d.normals(V, G); 
    if (k * (V - [0, 0, MIDZ - .02]) * [1, 0, 1]).sum() < 0: G = [g[::-1] for g in G]
    return V, G


def discs(at, normal, r=.0052, high=.0024, n=10):
    V, G = [], []
    for p, m in zip(at, normal):
        m = m / np.linalg.norm(m); a = np.cross(m, [0, 1, 0]); a /= np.linalg.norm(a); b = np.cross(m, a); o = len(V)
        for rr, z in ((1, 0), (1, .6), (.72, 1), (.4, .82)):
            for i in range(n): t = i / n * 2 * np.pi; V.append(p + (a * np.cos(t) + b * np.sin(t)) * r * rr + m * high * z)
        V.append(p + m * high * .8)
        for k in range(3):
            for i in range(n): G.append([o + k * n + i, o + k * n + (i + 1) % n, o + (k + 1) * n + (i + 1) % n, o + (k + 1) * n + i])
        for i in range(n): G.append([o + 3 * n + i, o + 3 * n + (i + 1) % n, o + 4 * n])
    V = np.array(V); f = G[0]; c = np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]); 
    if c @ (V[f[0]] - at[0]) < 0: G = [g[::-1] for g in G]
    return V, G


def collar(P, F, ring, tall=.03, lean=.0, gap=.004, rows=3, thick=.0022, open_front=.0):
    """A standing band collar on the neckline. ring: indices round the neck. Its two ends meet at the front."""
    R = P[ring]; c = R.mean(0); a = np.arctan2(R[:, 0], R[:, 2] - c[2]); o = np.argsort(a); R = R[o]; a = a[o]; n = 40; t = np.linspace(-np.pi + 0, np.pi, n + 1)[:-1]; g = open_front; u = np.linspace(g, 2 * np.pi - g, n); w = lambda i: np.interp((u + np.pi) % (2 * np.pi) - np.pi, np.r_[a[-1] - 2 * np.pi, a, a[0] + 2 * np.pi], np.r_[R[-1, i], R[:, i], R[0, i]])
    L = np.stack([w(0), w(1), w(2)], 1); 
    for _ in range(6): L[1:-1] = (L[:-2] + L[2:] + 2 * L[1:-1]) / 4
    way = L - [0, 0, c[2]]; way[:, 1] = 0; way /= np.linalg.norm(way, axis=1, keepdims=True); V = []
    prof = [(-.004, .0005), (0, thick)] + [(tall * k / rows, thick - lean * k / rows) for k in range(1, rows + 1)] + [(tall + .0012, thick * .4 - lean), (tall, -thick * .4 - lean), (0, -thick * .5)]
    for y, r in prof: V.append(L + [0, y, 0] + way * r)
    V = np.concatenate(V); G = []
    for k in range(len(prof) - 1):
        for i in range(n - 1): G.append([k * n + i, k * n + i + 1, (k + 1) * n + i + 1, (k + 1) * n + i])
    for e in (0, n - 1): q = [k * n + e for k in range(1, len(prof))]; G.append(q[::-1] if e else q)
    m = d.normals(V, G); mid = n * 2 + n // 4
    if m[mid] @ way[n // 4] < 0: G = [g[::-1] for g in G]
    return V, G, L


def finish(name, low, F, fine, times, label, tint, extras=(), size=1024, bind=('helper-tights', 'helper-skirt'), hides=None, tex=None, deep=1., weights=None, band=None, hide=True, uvs=None):
    """Bakes the folds, turns the hems under, adds the sewn-on parts and saves the piece."""
    label = d.vote(F, label); uv, fuv = uvs(label) if uvs else d.flat(low, F, label); uv = uv * [1, .86] + [0, .14]; F1 = d.finer(low, F, times)[1]; N0 = d.normals(low, F); N1 = d.normals(fine, F1); A, on, (U, G, at) = d.folds(size, low, N0, fine, N1, uv, fuv, F, times); n = A[..., :3]; n /= np.linalg.norm(n, axis=-1, keepdims=True); d.keep(name + '_n', n * .5 + .5, 84)
    shade = np.clip(1 + A[..., 3] * 22 * deep, .55, 1.12); T, on2 = d.paint(size, U, G, G, (fine if tex is None else tex)[at]); T = d.spread(T, on2); T = tint(T.reshape(-1, 3)).reshape(size, size, -1).astype(np.float32); T = np.repeat(T, 3, 2) if T.shape[2] == 1 else T
    pic = (.86 * shade * weave(size))[..., None] * T[..., :3]; pic[int(size * .862):] = (.86 * weave(size)[int(size * .862):])[..., None]
    P, F2, n0 = d.hem(low, F); uv2 = list(uv); f2 = [list(u) for u in fuv]; back = {}
    for f, u in zip(F, fuv):
        for i, j in zip(f, u): back[i] = j
    # the turned-under edge takes the colour of the cloth beside it
    near = cKDTree(low).query(P[len(low):])[1] if len(P) > len(low) else []; 
    for k, i in enumerate(near): back[len(low) + k] = back[int(i)]
    f2 += [[back[i] for i in f] for f in F2[n0:]]; mats = [0] * len(F2)
    if band: rest = tex[:len(low)]; mats[:len(F)] = [int(q) for q in band(np.array([rest[f].mean(0) for f in F]))]; mid = np.array([low[f].mean(0) for f in F]); mats[len(F):] = [mats[int(q)] for q in cKDTree(mid).query(np.array([P[f].mean(0) for f in F2[n0:]]))[1]]
    P = list(P)
    for V, G2, slot in extras:
        o, q = len(P), len(uv2); P += list(V); F2 = F2 + [[i + o for i in g] for g in G2]; lo, hi = V.min(0), V.max(0); s = np.maximum(hi - lo, 1e-6); uv2 += list(np.column_stack([.02 + .96 * (V[:, 0] - lo[0]) / s[0] * .4, .01 + .11 * (V[:, 1] - lo[1]) / s[1]])); f2 += [[i + q for i in g] for g in G2]; mats += [slot] * len(G2)
    n[int(size * .862):] = [0, 0, 1]; d.keep(name + '_n', n * .5 + .5, 84); d.keep(name, pic, 82); P = np.array(P); kit.clear(); arm = kit.armature(h); tris = worn.surface(h, bind); refs, w, off = worn.bind(h, P, tris)
    piece = dict(P=P, faces=F2, uv=np.array(uv2), face_uv=f2, refs=refs, w=w, off=off, hides=(d.covered(h, low, F) if hide else []) if hides is None else hides); slots = max(mats) + 1; ms = [kit.material(name + ('' if i == 0 else f'_trim{i}'), double=True) for i in range(slots)]
    WT = weights(P) if weights else (h.W[refs] * w[..., None]).sum(1)
    if not weights: m = len(low); WT[:m] = d.calm(WT[:m], F, 5, .5); near2 = cKDTree(low).query(P[m:])[1]; WT[m:] = WT[near2]
    worn.build(h, arm, name, piece, ms, mats, WT); kit.save(name, 'clothing'); print(name, 'triangles', sum(len(f) - 2 for f in F2), 'hides', len(piece['hides']))


def halves(P, F):
    """Front and back of the body and of each sleeve, as labels for the seams."""
    c = np.array([P[f].mean(0) for f in F]); a = is_arm(c); s = np.sign(c[:, 0]); z = c[:, 2] - np.where(a, S[2] + (E[2] - S[2]) * np.clip(along(c), 0, 1) + (W[2] - E[2]) * np.clip(along(c) - 1, 0, 1), MIDZ); return [(int(q) if b else 0, bool(k > 0)) for q, b, k in zip(s, a, z)]


UP = np.array([0, 1., 0])
def seam_at_arm(Q): return np.abs((np.abs(Q[:, :1]) * [1, 0, 0] + Q * [0, 1, 1] - SHOULDER) @ OUT)
def lines(v, at, w=.0011, dark=.88): 
    """Rows of stitching: a slightly darker line wherever v is close to one of the given values."""
    r = np.ones(len(v))
    for a in at: r *= 1 - (1 - dark) * np.exp(-((v - a) / w) ** 2)
    return r
def band_ring(F, P, low=1.33): return max([r for r in open_rings(F) if P[r][:, 1].mean() > low], key=len)
def label_parts(F, lab):
    """Loose parts never share a piece of the picture."""
    lead = {}; 
    def find(a):
        while lead.setdefault(a, a) != a: lead[a] = lead[lead[a]]; a = lead[a]
        return a
    for f in F:
        for i in f[1:]: lead[find(i)] = find(f[0])
    return [(find(f[0]), l) for f, l in zip(F, lab)]
def join(*parts):
    P, F, n = [], [], 0
    for p, f in parts: P.append(p); F += [[i + n for i in g] for g in f]; n += len(p)
    return np.concatenate(P), F
def tube(angles, rows, centre=MIDZ):
    """A skirt as rings of points. rows: (height, f(angle) -> x, z)."""
    n = len(angles); P = np.concatenate([np.column_stack([x, np.full(n, y) if np.isscalar(y) else y, z + centre]) for y, x, z in rows]); return P, [[r * n + i, (r + 1) * n + i, (r + 1) * n + (i + 1) % n, r * n + (i + 1) % n] for r in range(len(rows) - 1) for i in range(n)]
def oval(a, rx, rf, rb): return np.cos(a) * rx, np.sin(a) * np.where(np.sin(a) > 0, rf, rb)
def outward(P, F):
    c = P[[f[0] for f in F]]; n = d.normals(P, F)[[f[0] for f in F]]; return F if ((c - [0, 0, MIDZ]) * n * [1, 0, 1]).sum() > 0 else [f[::-1] for f in F]


def front_band(low, F, y0, y1, width, buttons, shift=0., n=30, r=.0052, high=.0024):
    """A button band down the front, straight, with its buttons."""
    y = np.linspace(y0, y1, n); line = np.column_stack([np.full(n, shift), y, np.full(n, .32)]); front = [f for f in F if low[f].mean(0)[2] > .03 and abs(low[f].mean(0)[0]) < .1]; sv, sg = strip(line, np.tile([1., 0, 0], (n, 1)), width, front, low)
    m = np.tile([0, .12, 1.], (n, 1)); w = np.linspace(1.5, (n - 1) * .97, buttons).round().astype(int); g = m[w]; at = sv[2::5][w]; dv, dg = discs(at + [0, 0, .0004], g, r, high); return (sv, sg), (dv, dg)


WORN = os.path.join(d.ROOT, 'assets', 'exports', 'salwar_shape.npz')
def trousers():
    """The salwar as it hangs, so that a kurta is draped over it and not through it. Make the salwar first."""
    z = np.load(WORN); return z['P'], [list(dict.fromkeys(f.tolist())) for f in z['F']]


def pattern(Q, F, label):
    """The flat pattern of a coat, as a tailor draws it: front, back and the halves of the sleeves, all upright, so that the weave runs straight."""
    uv, out, seen = [], [], {}; lo, hi = Q[:, 1].min(), Q[:, 1].max(); ang = np.arctan2(Q[:, 0], Q[:, 2] - MIDZ); t = along(Q); A = np.abs(Q[:, :1]) * [1, 0, 0] + Q * [0, 1, 1]; c = S + np.clip(t, None, 1)[:, None] * (E - S) + np.clip(t - 1, 0, None)[:, None] * (W - E); side = np.cross(arm_dir, [0, 0, 1.]); ar = np.arctan2((A - c) @ side, A[:, 2] - c[:, 2])
    for f, l in zip(F, label):
        r = []
        for i in f:
            k = (i, l)
            if k not in seen:
                seen[k] = len(uv); arm, front = l; g = ang[i] if arm == 0 else ar[i]; g = g if front else (g - np.pi if g > 0 else g + np.pi); g = np.clip(g / np.pi, -.62, .62)
                if arm == 0: uv.append([(.16 if front else .5) + g * .27, .015 + .97 * (Q[i][1] - lo) / (hi - lo)])
                else: uv.append([(.745 if front else .915) + g * .125, (.02 if arm > 0 else .52) + .46 * np.clip((2.02 - t[i]) / 2.6, 0, 1)])
            r.append(seen[k])
        out.append(r)
    return np.array(uv), out


def coat(name, sleeve, length, ease, arm, wide, sheet, collar_tall, band, slits, tint, cloth, start=.93, slot=0, neck=1.355, extra=None):
    """Kurtas, sherwanis and jackets: a body with sleeves, straight below the chest, a standing collar and a button band."""
    c = body_top(sleeve=sleeve, ease=ease, arm_ease=arm[0], flare=arm[1], waist=start)
    if not sleeve: c.drop(lambda m: is_arm(np.array([m]))[0])
    straighten(c, 1.12, lambda y: wide); ring = c.ring(lambda m: m[1] < start + .02 and abs(m[0]) < .1); rows = c.grow(ring, skirt_rows(start, length, sheet[0], lambda t: tuple(a + (b - a) * t for a, b in zip(wide, sheet[1]))))
    if 'sides' in slits:
        for col in sides(rows): c.slit(col[slits['sides']:])
    if 'front' in slits: x = np.array([v.co.x + (0 if v.co.z > 0 else 9) for v in rows[0]]); i = int(np.argmin(np.abs(x))); c.slit([r[i] for r in rows][slits['front']:])
    low0, F = c.arrays(); P, F1 = d.finer(low0, F, 1); pin = np.where((P[:, 1] > neck) & (np.abs(P[:, 0]) < .11), 1., np.where(is_arm(P), .3, .02 * (P[:, 1] > 1.)))
    fine = d.settle(h, P, F1, pin, cloth.get('frames', 50), loose=cloth['loose'], stiff=cloth['stiff'], bend=cloth['bend'], air=2.5, gap=cloth.get('gap', .004), over=trousers()); fine = d.neat(d.calm(fine, F1, 3, .4), F1); q = d.calm(fine, F1, 12, .5); k = (np.exp(-((P[:, 1] - start) / .035) ** 2) * ~is_arm(P))[:, None]; fine = fine * (1 - k) + q * k; fine = d.clear_of(h, fine, ease * .5); leg = P[:, 1] < 1.02; leg &= ~is_arm(P); fine[leg] = d.clear_of(h, fine[leg], .005, under=trousers()); k2 = np.where(leg, 0., 1.); q = d.calm(fine, F1, 6, .5, k2); fine = q + np.where(leg[:, None], d.normals(q, F1) * .002, 0); low = fine[:len(low0)]
    col, cg, L = collar(low, F, band_ring(F, fine), tall=collar_tall, lean=.004, open_front=.05); top = L[0][1]; (sv, sg), (dv, dg) = front_band(low, F, top - .001, top - band['long'], band['wide'], band['buttons'], band.get('shift', 0), band.get('n', 26), band.get('r', .0052), band.get('high', .0024)); more = extra(low, F) if extra else []
    finish(name, low, F, fine, 1, halves(low, F), tint, [(col, cg, slot), (sv, sg, slot), (dv, dg, 1)] + more, tex=P, uvs=lambda l: pattern(low0, F, l))


def plain_tint(length, cuff, dark=.88):
    def f(Q):
        a = is_arm(Q); return (np.where(a, lines(along(Q), [cuff - .07], .008, dark), lines(Q[:, 1], [length + .022, length + .026], .0011, dark)) * np.where(Q[:, 1] > 1.05, 1 - .15 * np.exp(-(seam_at_arm(Q) / .0025) ** 2), 1))[:, None]
    return f


def kurta(): coat('cloth_kurta_01_v001', 1.93, .4, .014, (.016, .005), (.16, .14, .125), (17, (.22, .19, .175)), .024, dict(long=.27, wide=.03, buttons=4), dict(sides=7), plain_tint(.4, 1.93), dict(loose=.01, stiff=12, bend=.3))


def buti(Q, step_=.05, r=.011):
    """Small woven flowers in staggered rows. Gives 0..1 where the thread lies."""
    u = np.where(is_arm(Q), along(Q) * .27, Q[:, 1]) / step_; v = np.where(is_arm(Q), Q[:, 2], np.arctan2(Q[:, 0], np.abs(Q[:, 2] - MIDZ) + .02) * .15) / step_; row = np.floor(u); x = (v + .5 * (row % 2)) % 1 - .5; y = u % 1 - .5; a = np.arctan2(y, x); q = np.hypot(x, y) * step_; petal = r * (.62 + .38 * np.cos(5 * a)); return np.clip((petal - q) / .0012, 0, 1) * (1 - .6 * np.exp(-(q / .0022) ** 2))
def vine(u, v, w):
    """A running vine for borders: u along, v across from 0 to w."""
    s = np.sin(u * 2 * np.pi / (w * 1.6)); stem = np.exp(-((v / w - .5 - .22 * s) / .05) ** 2); k = (u / (w * .8)) % 1 - .5; side = np.where(np.floor(u / (w * .8)) % 2 > 0, .72, .28); leaf = np.clip((.2 - np.hypot(k * .8, (v / w - side) * 1.1)) / .06, 0, 1); edge = np.exp(-((v / w - .07) / .035) ** 2) + np.exp(-((v / w - .93) / .035) ** 2); return np.clip(stem + leaf + edge, 0, 1)
def round_(Q): return np.arctan2(Q[:, 0], Q[:, 2] - MIDZ) * .2


def sherwani():
    base = plain_tint(.37, 1.95, .9)
    def tint(Q):
        a = is_arm(Q); t = along(Q); w = np.where(a, np.clip((t - 1.78) / .17, 0, 1), np.clip((Q[:, 1] - .37) / .045, 0, 1)); on = np.where(a, t > 1.78, Q[:, 1] < .415); edge = vine(np.where(a, Q[:, 2] - Q[:, 0], round_(Q)) / .045, w, 1.)
        return base(Q) * (.84 + .3 * np.where(on, edge, buti(Q)))[:, None]
    coat('cloth_sherwani_01_v001', 1.95, .37, .02, (.019, .003), (.168, .15, .128), (17, (.225, .2, .18)), .036, dict(long=.5, wide=.034, buttons=8, n=40, r=.0062, high=.004), dict(front=5, sides=9), tint, dict(loose=.004, stiff=25, bend=3.), slot=2)


def legs(ease, y0, y1):
    """Both legs of a pair of trousers from the close-fitting shell, let out."""
    return Cloth(h, lambda m: y1 < m[1] < y0 and not (abs(m[0]) > .2 and m[1] > .75), let=ease)


def salwar():
    def let(P): y = P[:, 1]; return .005 + .036 * step(.74, .38, y) * step(.02, .2, y)
    c = legs(let, .98, .05); c.cut([0, .955, 0], [0, 1, 0], keep=False); c.cut([0, .085, 0], [0, -1, 0], keep=False)
    def apart(P): Q = P.copy(); y = Q[:, 1]; k = step(.76, .7, y); s = np.sign(h_side(Q)); Q[:, 0] = np.where((k > 0) & (Q[:, 0] * s < .006), s * .006 * k + Q[:, 0] * (1 - k), Q[:, 0]); return Q
    c.move(apart); low0, F = c.arrays(); P, F1 = d.finer(low0, F, 1); y = P[:, 1]; pin = np.where(y > .93, 1., np.where(y < .105, 1., 0)); fine = d.settle(h, P, F1, pin, 55, loose=.02, stiff=8, bend=.12, air=2., self_gap=0); fine = d.neat(d.calm(fine, F1, 2, .4), F1); fine = d.clear_of(h, fine, .004); low = fine[:len(low0)]; cuffs = []
    for s in (1, -1):
        r = low[[i for i in max([q for q in open_rings(F) if low[q][:, 1].mean() < .2 and low[q][:, 0].mean() * s > 0], key=len)]]; m = r.mean(0); b = np.linspace(0, 2 * np.pi, 25)[:-1]; rx = np.abs(r[:, 0] - m[0]).max(); rz = np.abs(r[:, 2] - m[2]).max(); V, G = tube(b, [(m[1] + dy, np.cos(b) * (rx + g), np.sin(b) * (rz + g)) for dy, g in ((.022, -.003), (.021, .0015), (0, .002), (-.012, .0015), (-.013, -.003))], m[2]); V = V + [m[0], 0, 0]; nn = d.normals(V, G); G = G if ((V - m) * nn * [1, 0, 1]).sum() > 0 else [g[::-1] for g in G]; cuffs.append((V, G, 0))
    lab = [(int(np.sign(q[0]) or 1), bool(q[2] > (MIDZ if q[1] > .75 else 0))) for q in (low0[f].mean(0) for f in F)]
    np.savez(WORN, P=low, F=np.array([(list(f) + [f[-1]] * 9)[:9] for f in F])); finish('cloth_salwar_01_v001', low, F, fine, 1, lab, lambda Q: lines(Q[:, 1], [.935, .93], .0012)[:, None], cuffs, tex=P)
def h_side(P): return np.where(P[:, 0] >= 0, 1., -1.)


def spline(K, n):
    from scipy.interpolate import CubicSpline, PchipInterpolator
    K = np.array(K, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(K, axis=0), axis=1))]; return PchipInterpolator(t / t[-1], K)(np.linspace(0, 1, n))
def sheet(A, B, n, m, pleat, under, gap=.007):
    """A length of cloth between two edges, n long and m wide, laid over whatever is under it. pleat(t) -> how deep its folds are there."""
    from mathutils import Vector; from mathutils.bvhtree import BVHTree
    a, b = spline(A, n), spline(B, n); u = np.linspace(0, 1, m); P = np.concatenate([a[i] + (b[i] - a[i]) * u[:, None] for i in range(n)]); t = BVHTree.FromPolygons(under[0].tolist(), under[1]); out = np.zeros_like(P)
    for i, p in enumerate(P):
        k = float(step(1.12, 1.3, p[1])); c = np.array([p[0] * .85 * k, min(p[1], 1.32) - .12 * k, MIDZ - .01 - .02 * k]); w = p - c; w = w / max(np.linalg.norm(w), 1e-6); far = Vector(c + w * .8); hit = t.ray_cast(far, Vector(-w), .8); r = np.linalg.norm(p - c); q = .8 - hit[3] + gap if hit[0] is not None else r; P[i] = c + w * (max(r, q) * (1 - k) + (q if hit[0] is not None else r) * k); out[i] = w
    T = np.repeat(np.linspace(0, 1, n), m); U = np.tile(u, n); P += out * (pleat(T, U))[:, None]; F = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(n - 1) for j in range(m - 1)]; nn = d.normals(P, F); return P, F if (nn * out).sum() > 0 else [f[::-1] for f in F], T, U


def paisley(u, v, s=.05):
    x = (u / s) % 1 - .5; y = (v / s) % 1 - .5; y2 = y + .1; x2 = x - .25 * np.clip(y2, 0, 1) ** 1.4 * 1.6; r = np.hypot(x2, y2 * .8) / (.27 - .22 * np.clip(y2, 0, .6)); return np.clip(np.exp(-((r - 1) / .13) ** 2) + np.exp(-(r / .33) ** 2), 0, 1)


def biggest(P, F):
    part = [a for a, _ in label_parts(F, [0] * len(F))]; b = max(set(part), key=part.count); F = [f for f, q in zip(F, part) if q == b]; use = sorted({i for f in F for i in f}); to = {v: i for i, v in enumerate(use)}; return P[use], [[to[i] for i in f] for f in F]
def trunk(): return [q for q, g in zip(h.faces, h.groups) if g == 'body' and not is_arm(h.P[q].mean(0)[None])[0] and abs(h.P[q].mean(0)[0]) < .22]
def sari():
    # the skirt of the drape: tucked at the waist, seven pleats in front, down to the feet
    f = np.linspace(-1, 1, 57); front = np.pi / 2 + f * .62; rest = np.linspace(np.pi / 2 + .62, np.pi / 2 - .62 + 2 * np.pi, 49)[1:-1]; a = np.r_[front, rest]; n = len(a); rows = []; y0, y1 = .955, .045; g = np.r_[f, np.full(len(rest), 9.)]; within = np.abs(g) <= 1
    for k in range(17):
        t = k / 16; x, z = oval(a, .15 + .07 * step(0, .25, t) + .035 * t, .13 + .045 * step(0, .3, t) + .07 * t, .118 + .07 * step(0, .25, t) + .02 * t); saw = np.where(within, ((g * 3.5) % 1), 0); depth = (.012 + .03 * t) * np.where(within, np.minimum(1, (1 - np.abs(g)) * 6), 0); w = 1 + depth * (np.where(saw < .72, saw / .72, (1 - saw) / .28) - .3) / .14; rows.append((y0 + (y1 - y0) * t, x * w, z * w))
    sk = tube(a, rows); sk = sk[0], outward(*sk)
    c = body_top(sleeve=.55, ease=.0065, arm_ease=.008, waist=1.075); c.drop(lambda m: np.hypot(m[0], (m[1] - 1.33) * .62) < .075 and m[2] > .015); c.drop(lambda m: np.hypot(m[0], (m[1] - 1.36) * .8) < .07 and m[2] < .02); bl = biggest(*c.arrays()); bl = d.neat(bl[0], bl[1], 60, -2), bl[1]
    P1, G1 = d.finer(*sk, 1); pin = np.where(P1[:, 1] > .94, 1., .0); skf = d.settle(h, P1, G1, pin, 45, stiff=14, bend=.5, air=2.5, loose=0); skf = d.clear_of(h, d.neat(d.calm(skf, G1, 1, .3), G1), .006)
    body = (h.P, trunk()); bt = [f for f in bl[1] if abs(bl[0][f].mean(0)[0]) < .2]; under = join(body, (bl[0], bt), (skf[:len(sk[0])], sk[1]))
    lowE = [(-.15, .93, .03), (-.05, .925, .17), (.09, .97, .155), (.165, 1.08, .07), (.165, 1.2, .07), (.13, 1.33, .03), (.13, 1.32, -.05), (.19, 1.1, -.12), (.2, .8, -.18), (.2, .5, -.2)]
    upE = [(-.15, .995, .03), (-.11, 1.03, .13), (-.04, 1.13, .17), (.02, 1.24, .15), (.06, 1.32, .09), (.075, 1.365, .02), (.07, 1.33, -.06), (-.02, 1.1, -.13), (-.06, .8, -.19), (-.07, .5, -.2)]
    fold = lambda T, U: .0045 * np.sin(U * 2 * np.pi * 5) * np.clip(1.2 - np.abs(T - .55) * 2, .25, 1); pl, pf, T, U = sheet(upE, lowE, 46, 21, fold, under, .009); P2, G2 = d.finer(pl, pf, 1); T2 = d.finer(np.column_stack([T, U, U]), pf, 1)[0]; pin = np.where((np.abs(T2[:, 0] - .56) < .07) & (T2[:, 1] < .7), .9, np.where(T2[:, 0] < .06, 1., np.where(T2[:, 0] < .5, .25, 0.)))
    plf = d.settle(h, P2, G2, pin, 40, stiff=12, bend=.2, air=2.5, loose=.01, over=(under[0][len(h.P):], [[i - len(h.P) for i in q] for q in under[1] if q[0] >= len(h.P)]), gap=.005); plf = d.neat(d.calm(plf, G2, 1, .4), G2); plf = d.clear_of(h, plf, .009, under=(under[0], under[1]))
    # everything together; the pallu keeps its own flat coordinates so that its border and end panel are woven straight
    blf, B1 = d.finer(*bl, 1); low0, F = join(sk, bl, (pl, pf)); nl = [len(sk[0]), len(bl[0]), len(pl)]; one = np.concatenate; low = one([skf[:nl[0]], bl[0], plf[:nl[2]]]); P, F1 = d.finer(low, F, 1); flat_T = one([np.column_stack([(sk[0][:, 0]) * 0 + np.tile(np.arange(n), 17) / n * 3, sk[0][:, 1], np.full(nl[0], 10.)]), bl[0], np.column_stack([T * 2, U, np.full(nl[2], 20.)])]); 
    tex, _ = d.finer(flat_T, F, 1); fine = P.copy(); idx = {}
    hi = one([skf, blf, plf]); mark = one([np.full(len(skf), 10.), blf[:, 2], np.full(len(plf), 20.)]); src = one([d.finer(flat_T[:nl[0]], sk[1], 1)[0], blf, d.finer(flat_T[-nl[2]:], pf, 1)[0]]); fine = hi[cKDTree(src).query(tex)[1]]
    def tint(Q):
        s = np.abs(Q[:, 2] - 10) < 1; p = np.abs(Q[:, 2] - 20) < 1; v = np.full(len(Q), .9); u = Q[:, 0]; y = Q[:, 1]; b = vine(u / .06, np.clip((y - .045) / .06, 0, 1), 1.); v = np.where(s, np.where(y < .105, .72 + .42 * b, .88 + .18 * buti_flat(u, y)), v); w = Q[:, 1] * .3; e = np.minimum(w, .3 - w); q = np.where(e < .03, .72 + .42 * vine(u / .03, np.clip(e / .03, 0, 1), 1.), np.where(u > 1.72, .7 + .45 * paisley(u, w), .88 + .18 * buti_flat(u, w))); v = np.where(p, q, v); return np.where(s | p, v, .92 * lines(Q[:, 1], [1.084], .0014, .8))[:, None]
    lab = [('s', bool(np.sin(a[i % n]) > 0)) for i in range(0)] or [(0 if f_[0] < nl[0] else 2 if f_[0] >= nl[0] + nl[1] else 1, (low0[f_].mean(0)[2] > MIDZ) if f_[0] < nl[0] else halves(low, [f_])[0] if f_[0] < nl[0] + nl[1] else 0) for f_ in F]
    def band(c): return np.where(np.abs(c[:, 2] - 10) < 1, (c[:, 1] < .1) * 1, np.where(np.abs(c[:, 2] - 20) < 1, ((c[:, 1] < .1) | (c[:, 1] > .9) | (c[:, 0] > 1.72)) * 1, 2))
    finish('cloth_sari_01_v001', low, F, fine, 1, lab, tint, tex=tex, band=band)
def buti_flat(u, v, s=.055, r=.009): row = np.floor(v / s); x = (u / s + .5 * (row % 2)) % 1 - .5; y = v / s % 1 - .5; q = np.hypot(x, y) * s; return np.clip((r * (.6 + .4 * np.cos(5 * np.arctan2(y, x))) - q) / .0012, 0, 1)


def dupatta():
    body = (h.P + d.normals(h.P, [f for f, g in zip(h.faces, h.groups) if g == 'body']) * .022, [f for f, g in zip(h.faces, h.groups) if g == 'body']); arms = [f for f in trunk() if h.P[f].mean(0)[1] < 1.33]; under = (body[0], arms)
    side = lambda s: [(s * .15, .62, -.2), (s * .15, .95, -.17), (s * .15, 1.2, -.12), (s * .118, 1.33, -.04)]; inner = lambda s: [(s * .02, .62, -.2), (s * .03, .95, -.17), (s * .04, 1.2, -.12), (s * .082, 1.35, -.03)]
    lowE = side(1) + [(.112, 1.28, .08), (.07, 1.1, .16), (0, 1.03, .17), (-.07, 1.1, .16), (-.112, 1.28, .08)] + side(-1)[::-1]; upE = inner(1) + [(.08, 1.32, .06), (.045, 1.25, .11), (0, 1.21, .125), (-.045, 1.25, .11), (-.08, 1.32, .06)] + inner(-1)[::-1]
    fold = lambda T, U: .005 * np.sin(U * 2 * np.pi * 4); low0, F, T, U = sheet(upE, lowE, 84, 17, fold, under, .012); P, F1 = d.finer(low0, F, 1); tex = d.finer(np.column_stack([T * 2.3, U, U]), F, 1)[0]; t = tex[:, 0] / 2.3; pin = np.where((np.abs(t - .3) < .05) | (np.abs(t - .7) < .05), np.where(tex[:, 1] < .5, .9, .2), np.where((t > .3) & (t < .7), .12, 0)); fine = d.settle(h, P, F1, pin, 40, stiff=8, bend=.08, air=3, loose=.02, gap=.016); fine = d.neat(d.calm(fine, F1, 1, .4), F1); fine = d.clear_of(h, fine, .02); low = fine[:len(low0)]
    def tint(Q): u, w = Q[:, 0], Q[:, 1] * .4; e = np.minimum(w, .4 - w); f = np.minimum(u, 2.3 - u); return np.where(e < .022, .75 + .4 * vine(u / .022, np.clip(e / .022, 0, 1), 1.), np.where(f < .09, .75 + .4 * vine(w / .09, np.clip(f / .09, 0, 1), 1.), .9 + .15 * buti_flat(u, w, .07, .008)))[:, None]
    finish('cloth_dupatta_01_v001', low, F, fine, 1, [0] * len(F), tint, tex=tex, band=lambda c: (np.minimum(c[:, 1], 1 - c[:, 1]) < .06) | (np.minimum(c[:, 0], 2.3 - c[:, 0]) < .1), hide=False)


def head_rows(c, dirs, gap, low=1.2):
    """Where rays from the middle of the head leave it, let out by gap."""
    from mathutils import Vector; from mathutils.bvhtree import BVHTree
    t = BVHTree.FromPolygons(h.P.tolist(), [q for q, g in zip(h.faces, h.groups) if g == 'body' and h.P[q].mean(0)[1] > low]); out = []
    for w, g in zip(dirs, gap): w = w / np.linalg.norm(w); hit = t.ray_cast(Vector(c + w * .5), Vector(-w), .5); out.append(c + w * ((.5 - hit[3] if hit[0] is not None else .09) + g))
    return np.array(out)


def turban():
    """A long cloth wound round the head: a smooth cap and overlapping bands that cross above the brow, with the tail tucked at the side."""
    top = h.P[[i for q, g in zip(h.faces, h.groups) if g == 'body' for i in q]]; hy = top[:, 1].max(); near = top[top[:, 1] > hy - .12]; c = np.array([0, hy - .1, (near[:, 2].max() + near[:, 2].min()) / 2]); parts, tex = [], []
    n, m = 44, 6; a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    def lay(el, g): D = np.column_stack([np.cos(el) * np.sin(a), np.sin(el), np.cos(el) * np.cos(a)]); return head_rows(c, D, g)
    P = np.concatenate([lay(np.full(n, e), np.full(n, .02)) for e in np.linspace(.35, 1.5, m)]); F = [[r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i] for r in range(m - 1) for i in range(n)] + [[(m - 1) * n + i for i in range(n)]]; F = F[:-1] + [[(m - 1) * n + i, (m - 1) * n + (i + 1) % n, len(P)] for i in range(n)]; P = np.vstack([P, lay(np.full(n, 1.57), np.full(n, .02)).mean(0)]); parts.append((P, F)); tex.append(np.column_stack([np.zeros(len(P)), P[:, 1], P[:, 0]]))
    wide = 7
    for k in range(7):  # each turn sits higher and a little further in; even turns fall to the left of the brow, odd ones to the right
        s = 1 if k % 2 else -1; base = .02 + .155 * k; tilt = (.3 - .025 * k) * s; fr = np.cos(a); el0 = base + tilt * np.sin(a) * (.5 + .5 * np.clip(fr + .6, 0, 1)) + .16 * np.clip(fr, 0, 1) ** 2 - .3 * np.clip(-fr, 0, 1) * (1 - k / 7); rows = []
        for j in range(wide): u = j / (wide - 1); puff = np.sin(np.pi * np.clip(u * .96 + .02, 0, 1)) ** .6; crease = .0014 * np.sin(u * np.pi * 4 + a * 1.0 * s); rows.append(lay(el0 + u * .46, .008 + (.021 - .0012 * k) * puff + crease * puff + .002 * (k % 2)))
        P = np.concatenate(rows); F = [[r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i] for r in range(wide - 1) for i in range(n)]; parts.append((P, F)); tex.append(np.column_stack([np.tile(a * .1, wide), np.repeat(np.linspace(0, 1, wide), n), np.full(len(P), k + 1.)]))
    low, F = join(*parts); T = np.concatenate(tex); fine, F1 = d.finer(low, F, 1); fine = d.calm(fine, F1, 1, .5); q = d.finer(T, F, 1)[0]; u = q[:, 1]; nn = d.normals(fine, F1); w = q[:, 2] > .9; fine = fine + nn * (w * .0006 * np.sin(u * np.pi * 5 + np.sin(q[:, 0] * 25) * 1.2))[:, None]
    finish('cloth_turban_01_v001', low, F, fine, 1, [(int(T[f[0]][2]) if f[0] >= len(parts[0][0]) else 0, bool(np.arctan2(low[f].mean(0)[0], low[f].mean(0)[2] - c[2]) > 0)) for f in F], lambda Q: (.94 + .02 * np.sin(Q[:, 1] * np.pi * 5))[:, None], tex=q, bind=('body',), hides=cap(low, c), weights=lambda P: worn.rigid(h, len(P), 'head'))
def cap(low, c):
    """The scalp under a turban or a scarf, but not the ears, brow or neck."""
    use = np.unique(np.concatenate([q for q, g in zip(h.faces, h.groups) if g == 'body'])); P = h.P[use]; return use[(P[:, 1] > c[1] + .05) & (P[:, 2] < c[2] + .03)].tolist()


def hijab():
    """A scarf round the face, close under the chin, crossed in front and lying over the shoulders and chest."""
    top = h.P[[i for q, g in zip(h.faces, h.groups) if g == 'body' for i in q]]; hy = top[:, 1].max(); near = top[top[:, 1] > hy - .12]; c = np.array([0, hy - .105, (near[:, 2].max() + near[:, 2].min()) / 2]); chin = min((h.P[i] for q, g in zip(h.faces, h.groups) if g == 'body' for i in q if abs(h.P[i][0]) < .012 and h.P[i][2] > c[2] + .055 and h.P[i][1] > hy - .26), key=lambda v: v[1]); print('chin', chin, c, hy); n = 64; a = np.linspace(-1, 1, n); parts = []
    # rings that open round the face: a goes from one cheek, behind the head, to the other
    rows = []
    face = np.array([np.sin(np.linspace(0, 2 * np.pi, n, endpoint=False)), np.cos(np.linspace(0, 2 * np.pi, n, endpoint=False))]).T
    R = []
    from scipy.ndimage import maximum_filter
    k = np.linspace(0, 1, 15); ang = (.74 + 2.3 * k)[:, None]; sy = np.where(face[:, 1] < 0, 1.05 + .45 * (1 - k[:, None]) ** 1.5, 1.05); D = np.stack([face[:, 0] * np.sin(ang), face[:, 1] * np.sin(ang) * sy, np.cos(ang) * np.ones(n)], 2); D /= np.linalg.norm(D, axis=2, keepdims=True)
    # how far the head reaches that way, with the ears and the jaw smoothed over as cloth would do
    far = np.linalg.norm(head_rows(c, D.reshape(-1, 3), np.zeros(15 * n), chin[1] - .05) - c, axis=1).reshape(15, n); wide = blur(maximum_filter(far, (3, 7), mode=('nearest', 'wrap')), (1.1, 2.6), mode=('nearest', 'wrap')); far = np.maximum(wide, far + .003) + .006; far[0] = blur(np.linalg.norm(head_rows(c, D[0], np.zeros(n), chin[1] - .05) - c, axis=1), 1.5, mode='wrap') + .004; far[1] = (far[1] + far[0]) / 2 + .003; R = list(c + D * far[..., None])
    P = np.concatenate(R); F = [[r * n + i, (r + 1) * n + i, (r + 1) * n + (i + 1) % n, r * n + (i + 1) % n] for r in range(14) for i in range(n)] + [[14 * n + i, len(P), 14 * n + (i + 1) % n] for i in range(n)]; P = np.vstack([P, R[14].mean(0)]); nn = d.normals(P, F); F = F if ((P - c) * nn).sum() > 0 else [f[::-1] for f in F]; F = [f for f in F if P[f].mean(0)[1] > chin[1] - .06]; use = sorted({i for f in F for i in f}); to = {v: i for i, v in enumerate(use)}; hood = P[use], [[to[i] for i in f] for f in F]
    # the drape: from under the jaw, out over the shoulders, longer in front and behind
    m = 72; b = np.linspace(0, 2 * np.pi, m, endpoint=False); X, Z = np.sin(b), np.cos(b); neck = np.array([0, chin[1] + .004, h.joint(d.JOINT['neck'])[2] + .012]); y_end = 1.215 - .1 * np.clip(Z, 0, 1) - .03 * np.clip(-Z, 0, 1) + .02 * np.abs(X); rows = []
    for j in range(16): k = j / 15; e = k ** 1.25; rx = .078 + .125 * step(.1, .75, k) + .008 * k; rf = .078 + .09 * step(.05, .9, k); rb = .074 + .085 * step(.1, .8, k); rows.append(((neck[1] + .045 * np.clip(.35 - Z, 0, 1)) * (1 - e) + y_end * e, X * rx, Z * np.where(Z > 0, rf, rb)))
    P = np.concatenate([np.column_stack([x, y, z + neck[2]]) for y, x, z in rows]); F = [[r * m + i, (r + 1) * m + i, (r + 1) * m + (i + 1) % m, r * m + (i + 1) % m] for r in range(15) for i in range(m)]; P = d.clear_of(h, P, .03); from mathutils.bvhtree import BVHTree; from mathutils import Vector; ht = BVHTree.FromPolygons(hood[0].tolist(), hood[1])
    for i in range(4 * m):  # the top of the drape lies just outside the hood
        u = np.array([np.sin(b[i % m]), 0, np.cos(b[i % m])]); o = np.array([0, max(P[i][1], chin[1] - .045), neck[2]]); hit = ht.ray_cast(Vector(o + u * .3), Vector(-u), .3)
        if hit[0] is not None: g = .3 - hit[3] + .006 + .002 * (i // m); P[i] = o + u * max(g, np.linalg.norm((P[i] - o) * [1, 0, 1]))
    w = np.repeat(np.linspace(0, 1, 16), m); bb = np.tile(b, 16); radial = np.column_stack([np.sin(bb), 0 * bb, np.cos(bb)]); swag = np.sin(w * 13 + 2.2 * np.cos(bb) + .6 * np.sin(2 * bb)) * .0075 * np.sin(np.pi * np.clip(w * 1.3, 0, 1)); P += radial * swag[:, None]; drape = P, outward(P, F)
    low0, F = join(hood, drape); q, F1 = d.finer(low0, F, 1); fine = q; fine = d.neat(d.calm(fine, F1, 2, .5), F1, 30, -2); body_ = np.arange(len(fine)); sh = fine[:, 1] < neck[1] - .06; fine[sh] = d.clear_of(h, fine[sh], .026); low = fine[:len(low0)]; nh = len(hood[0])
    finish('cloth_hijab_01_v001', low, F, fine, 1, [(int(f[0] >= nh), bool(low[f].mean(0)[0] > 0) if f[0] < nh else bool(low[f].mean(0)[2] > neck[2])) for f in F], lambda Q: np.full((len(Q), 1), .95), tex=q, bind=('body', 'helper-tights'), hides=cap(low, c))


def open_rings(F):
    E = {}
    for f in F:
        for i in range(len(f)): E.setdefault(frozenset((f[i], f[(i + 1) % len(f)])), []).append(1)
    near = {}
    for k, v in E.items():
        if len(v) == 1: a, b = k; near.setdefault(a, []).append(b); near.setdefault(b, []).append(a)
    out, seen = [], set()
    for s in near:
        if s in seen: continue
        r, v = [], s
        while v is not None and v not in seen: seen.add(v); r.append(v); v = next((w for w in near[v] if w not in seen), None)
        out.append(r)
    return out


if __name__ == '__main__':
    import time
    ALL = {k: v for k, v in globals().items() if k in ('kurta', 'salwar', 'dupatta', 'sari', 'sherwani', 'turban', 'hijab')}
    for k in sys.argv[1:] or ALL: t = time.time(); ALL[k](); print(k, round(time.time() - t), 's')
