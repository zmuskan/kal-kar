"""Box braids, locs and curls: every strand grows from its own spot on the scalp and hangs over the head, neck and shoulders.
Run: python scripts/blender/hair.py [boxbraids|locs|curls ...]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, kit, worn, drape as d
from drape import step
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.ndimage import gaussian_filter as blur
from scipy.spatial import cKDTree

h = kit.Human(); BODY = [f for f, g in zip(h.faces, h.groups) if g == 'body']; TOP = max(h.P[i][1] for f in BODY for i in f); MID = np.array([0, TOP - .1, .045]); SOLID = BVHTree.FromPolygons(h.P.tolist(), [f for f in BODY if abs(h.P[f].mean(0)[0]) < .24 and h.P[f].mean(0)[1] > .8])
SIZE = 1024; ROWS = 8  # the left half of the picture holds eight lengths of strand side by side, the right half the scalp


def line(P):
    """How far above the hairline a point of the head lies: over the brow, round the temples and ears, down to the nape."""
    a = np.degrees(np.abs(np.arctan2(P[:, 0], P[:, 2] - .03))); return P[:, 1] - np.interp(a, [0, 25, 45, 62, 80, 96, 112, 130, 180], TOP - np.array([.048, .049, .053, .064, .096, .1, .13, .158, .165]))


def scalp(lift):
    F = [f for f in BODY if line(h.P[f]).max() > -.012 and h.P[f].mean(0)[1] > TOP - .2]; F = [f for f in F if not (abs(h.P[f].mean(0)[0]) > .078 and h.P[f].mean(0)[1] < TOP - .075)]; use = sorted({i for f in F for i in f}); to = {v: i for i, v in enumerate(use)}; n = d.normals(h.P, BODY)[use]; return h.P[use] + n * lift, [[to[i] for i in f] for f in F], n


def roots(count, rng, P, F, N):
    """Evenly spaced spots inside the hairline."""
    T = np.array([[f[0], f[i], f[i + 1]] for f in F for i in range(1, len(f) - 1)]); area = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); t = T[rng.choice(len(T), 6000, p=area / area.sum())]; w = rng.dirichlet([1, 1, 1], 6000)[..., None]; Q = (P[t] * w).sum(1); M = (N[t] * w).sum(1); ok = line(Q) > .005; Q, M = Q[ok], M[ok]; far = np.full(len(Q), 9.); pick = []
    i = int(np.argmax(Q[:, 1]))
    for _ in range(count): pick.append(i); far = np.minimum(far, np.linalg.norm(Q - Q[i], axis=1)); i = int(np.argmax(far))
    return Q[pick], M[pick] / np.linalg.norm(M[pick], axis=1, keepdims=True)


def grow(p, n, length, r, rng, layer, pieces, stiff=.05, spread=0., lift=.25, fringe=False):
    """A strand leaves the scalp along its slope, falls, and slides over whatever is under it. It is combed away from the face."""
    ds = length / pieces; sub = 4; q = p + n * r * .3; side = np.sign(p[0]) or rng.choice([-1, 1]); front = step(.0, .07, p[2]); out_ = np.array([p[0], 0, min(p[2] - MID[2], 0) - .02]); out_ /= np.linalg.norm(out_); comb = front * (np.array([side * .5, .05, -.6]) if not fringe else np.array([side * .1, .1, .05])) + (1 - front) * (out_ * .8 - [0, .3, 0]); v = n * lift + comb * (1 if p[1] > TOP - .09 else .5); v /= np.linalg.norm(v); out = [q.copy()]; w = rng.normal(size=3) * .1
    for k in range(pieces * sub):
        v = v + (np.array([0, -1., 0]) + w) * ds / sub / stiff; v /= np.linalg.norm(v); q = q + v * ds / sub; gap = r + layer * min(1, k / sub / 3) + .014 * step(1.36, 1.3, q[1]); s, m, _, away = SOLID.find_nearest(Vector(q), .2)
        if s is not None:
            m = np.array(m); s = np.array(s); o = (q - s) @ m
            if o < gap: q = s + m * gap if o < 0 else q + m * (gap - o); v = v - m * min(0, v @ m); v /= max(np.linalg.norm(v), 1e-6)
        if q[2] > .045 and TOP - .25 < q[1] < TOP - (.066 if fringe else .07) and abs(q[0]) < .083 + spread: q[0] = side * (.083 + spread) * .5 + q[0] * .5 if abs(q[0]) < .07 else side * (.083 + spread)
        if k % sub == sub - 1: out.append(q.copy())
    L = np.array(out)
    for _ in range(2): L[1:-1] = (L[:-2] + 2 * L[1:-1] + L[2:]) / 4
    return L


def frames(L):
    t = np.gradient(L, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); a = np.cross(t[0], [0, 0, 1.]); a = a if np.linalg.norm(a) > .1 else np.cross(t[0], [1., 0, 0]); A = []
    for u in t: a = a - u * (a @ u); a /= np.linalg.norm(a); A.append(a)
    A = np.array(A); return t, A, np.cross(t, A)


def tube(L, r, sides, col, rng, taper=.45, knots=0.):
    _, A, B = frames(L); n = len(L); k = np.linspace(0, 1, n); R = r * (1 - (1 - taper) * step(.72, 1, k)) * (1 + knots * rng.normal(size=n)); R[0] *= .8; a = np.linspace(0, 2 * np.pi, sides + 1); P = [L[i] + (A[i] * np.cos(a[j]) + B[i] * np.sin(a[j])) * R[i] for i in range(n) for j in range(sides)]; U = [[(col + .06 + .88 * j / sides) / ROWS * .5, .995 - .99 * k[i]] for i in range(n) for j in range(sides + 1)]; F, G = [], []
    for i in range(n - 1):
        for j in range(sides): F.append([i * sides + j, (i + 1) * sides + j, (i + 1) * sides + (j + 1) % sides, i * sides + (j + 1) % sides]); s = sides + 1; G.append([i * s + j, (i + 1) * s + j, (i + 1) * s + j + 1, i * s + j + 1])
    return np.array(P), F, U, G


def ringlet(L, R, wide, turns, col, rng):
    """A curl: a ribbon of hair wound round the path of the strand, opening from the root and closing at the tip."""
    n = len(L); t, A, B = frames(L); k = np.linspace(0, 1, n); a = rng.uniform(0, 6.3) + k * turns * 2 * np.pi * rng.choice([-1, 1]); r = R * step(-.05, .3, k) * (1 - .35 * step(.8, 1, k)); o = A * np.cos(a)[:, None] + B * np.sin(a)[:, None]; C = L + o * r[:, None]; w = wide * (.55 + .45 * step(0, .25, k)) * (1 - .35 * step(.9, 1, k)); X = t * .93 + o * .3; P = np.stack([C - X * w[:, None] / 2, C + X * w[:, None] / 2], 1).reshape(-1, 3); U = np.array([[(col + .04 + .92 * j) / ROWS * .5, .995 - .99 * q] for q in k for j in (0, 1)]); F = [[2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1] for i in range(n - 1)]; return P, F, U.tolist(), F


# ------ Pictures
def strand_sheet(kind, rng):
    w = SIZE // 2 // ROWS; y, x = np.mgrid[0:SIZE, 0:w]; u = (x + .5) / w; v = y / SIZE; out = []
    for c in range(ROWS):
        n = blur(rng.normal(size=(SIZE, w)), (9, .7)); n /= n.std()
        if kind == 'boxbraids':  # three strands crossing over: a chevron, twice round the braid
            m = 30; z = (u * 2 + c * .37) % 1; s = np.abs(z - .5) * 2; f = (v * m + s * .9 + (z > .5) * .5) % 1; g = np.sin(np.pi * f) ** .55; q = .36 + .4 * g + .05 * n + .05 * np.sin((s * 26 - f * 14)); a = np.ones_like(q)
        elif kind == 'locs':
            m = blur(rng.normal(size=(SIZE, w)), (3, 3), mode='wrap'); m /= m.std(); z = np.sin(2 * np.pi * (v * 34 + u * 1. + .22 * m)); q = .52 + .1 * z + .07 * n + .06 * m; a = np.ones_like(q)
        else:
            q = .56 + .14 * np.sin(2 * np.pi * (u * 5 + .5 * np.sin(v * 9 + c))) + .09 * n; edge = np.minimum(u, 1 - u); a = np.clip((edge - .05 - .07 * (n > .4) - .12 * step(.88, 1, v)) / .04 + .5, 0, 1)
        q = q * (.72 + .28 * step(0, .07, v)); out.append(np.dstack([q, q, q, a]))
    return np.concatenate(out, 1)


def cap_sheet(kind, P, F, uv, seeds, rng):
    A, on = d.paint(SIZE, uv, F, F, P); A = d.spread(A, on); X = A.reshape(-1, 3); m = line(X).reshape(SIZE, SIZE); D, I = cKDTree(seeds).query(X, k=2); gap = (D[:, 1] - D[:, 0]).reshape(SIZE, SIZE); n = blur(rng.normal(size=(SIZE, SIZE)), 1.2); n /= n.std(); fr = blur(rng.normal(size=(SIZE, SIZE)), 2.5); fr /= fr.std(); to = X - seeds[I[:, 0]]; ang = np.arctan2(to @ np.array([1., .3, 0]), to @ np.array([0, .3, 1.])).reshape(SIZE, SIZE); comb = np.sin(ang * 34 + n)
    q = .4 + .05 * comb + .05 * n; a = np.clip((m + .0025 * fr - .001) / .0025, 0, 1)
    if kind != 'curls': part = np.clip((gap - (.0009 if kind == 'boxbraids' else .0005) - .0005 * n) / .0008, 0, 1); a = a * part
    else: q = .4 + .12 * np.sin(blur(rng.normal(size=(SIZE, SIZE)), 4) * 90) + .05 * n
    return np.dstack([q, q, q, a]).astype(np.float32)


KINDS = dict(boxbraids=dict(count=82, r=.0044, length=(.36, .43), pieces=11, sides=4, layers=.02, seed=3), locs=dict(count=62, r=.0062, length=(.25, .31), pieces=11, sides=5, layers=.018, seed=5), curls=dict(count=190, r=.009, length=(.11, .17), pieces=20, sides=0, layers=.03, seed=9))


def make(kind):
    k = KINDS[kind]; rng = np.random.default_rng(k['seed']); name = f'hair_{kind}_01_v001'; CP, CF, CN = scalp(.0022 if kind != 'curls' else .004); S, N = roots(k['count'], rng, CP, CF, CN); order = np.argsort(S[:, 1]); parts = []
    for rank, i in enumerate(order):  # strands from lower down lie underneath, those from the crown on top
        layer = k['layers'] * (rank / len(order) if kind != 'curls' else rng.uniform(0, 1)); short = 1 - .62 * step(.02, .06, S[i][2]) * step(.075, .04, abs(S[i][0])) if kind == 'curls' else 1; L = grow(S[i], N[i], rng.uniform(*k['length']) * short, k['r'], rng, layer, k['pieces'], stiff=.05 if kind != 'curls' else .07, spread=.004 if kind != 'curls' else .0, lift=.25 if kind != 'curls' else .75, fringe=kind == 'curls'); c = int(rng.integers(ROWS)); parts.append(tube(L, k['r'] * rng.uniform(.9, 1.1), k['sides'], c, rng, knots=.07 if kind == 'locs' else 0) if k['sides'] else ringlet(L, k['r'] * rng.uniform(.8, 1.15), .0115, rng.uniform(3., 3.7) * (.5 + .5 * short), c, rng))
    # the scalp laid flat, seen from above and spread out towards the nape
    e = CP - MID; a = np.arctan2(e[:, 0], e[:, 2]); down = np.arccos(np.clip(e[:, 1] / np.linalg.norm(e, axis=1), -1, 1)); down /= down.max(); uv = np.column_stack([.75 + .24 * down * np.sin(a), .5 + .48 * down * np.cos(a)]); pic = cap_sheet(kind, CP, CF, uv, S, rng); pic[:, :SIZE // 2] = strand_sheet(kind, rng); d.keep(name, pic, 80)
    P, F, U, G = list(CP), [list(f) for f in CF], uv.tolist(), [list(f) for f in CF]
    for p, f, u, g in parts: o, q = len(P), len(U); P += list(p); U += list(u); F += [[i + o for i in x] for x in f]; G += [[i + q for i in x] for x in g]
    P = np.array(P); kit.clear(); arm = kit.armature(h); near = [f for f in BODY if h.P[f].mean(0)[1] > .95 and abs(h.P[f].mean(0)[0]) < .2]; tris = np.array([[f[0], f[i], f[i + 1]] for f in near for i in range(1, len(f) - 1)]); refs, w, off = worn.bind(h, P, tris); low = np.clip((h.joint('neck01____head')[1] + .035 - P[:, 1]) / .16, 0, 1)[:, None] * .85; hold = worn.rigid(h, len(P), 'head') * (1 - low) + worn.rigid(h, len(P), 'chest') * low
    worn.build(h, arm, name, dict(P=P, faces=F, uv=np.array(U), face_uv=G, refs=refs, w=w, off=off, hides=[]), [kit.material(name, double=True)], weights=hold); kit.save(name, 'hair'); print(name, 'triangles', sum(len(f) - 2 for f in F))


if __name__ == '__main__':
    for k in sys.argv[1:] or KINDS: make(k)
