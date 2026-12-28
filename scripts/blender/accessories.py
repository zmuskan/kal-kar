"""Things people wear besides clothes: glasses, jewellery, hats and bags. Each is laid out here from measurements of the head and body,
then given its thickness and its rounded edges by Blender's own modifiers. Run with names as arguments to make only those."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, kit, worn, sew
from sew import S
h = kit.Human(); only = set(sys.argv[1:]); PI = np.pi; B = h.P[:13380]; HEAD = h.W[:13380, kit.AT['head']] > .6; J = h.joint; ON = worn.surface(h)
eye = J('eye.L____head'); face = B[HEAD]; top = face[:, 1].max(); back = face[:, 2].min(); mid = (face[:, 2].max() + back) / 2 - .012
ears = face[(np.abs(face[:, 0]) > np.abs(face[:, 0]).max() - .02) & (np.abs(face[:, 1] - eye[1]) < .05) & (face[:, 0] > 0)]; ear = ears.mean(0); lobe = ears[ears[:, 1] < ears[:, 1].min() + .006].mean(0); lobe[0] += .003
nose = face[(np.abs(face[:, 0]) < .004) & (face[:, 1] < eye[1]) & (face[:, 1] > eye[1] - .06)]; nose = nose[nose[:, 2].argmax()]; NECK = J('neck01____head'); CHEST = J('spine02____head'); WAIST = J('spine04____head')
print('eye', eye.round(3), 'ear', ear.round(3), 'lobe', lobe.round(3), 'nose', nose.round(3), 'top', round(top, 3), 'back', round(back, 3))


def tube(path, r, seg=8, closed=False, flat=1.0, up=(0, 1, 0)):
    """A rod or a band along a line. `flat` squeezes it, so that a strap is wide one way and thin the other."""
    X = np.array(path, float); n = len(X); T = np.roll(X, -1, 0) - np.roll(X, 1, 0) if closed else np.gradient(X, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); r = np.broadcast_to(r, n); P, F = [], []; U = np.broadcast_to(np.array(up, float), (n, 3))
    for x, t, k, u in zip(X, T, r, U): a = np.cross(t, u); a /= max(np.linalg.norm(a), 1e-6); b = np.cross(a, t); P += [x + a * np.cos(q) * k * flat + b * np.sin(q) * k for q in np.arange(seg) / seg * 2 * PI]
    for i in range(n if closed else n - 1):
        for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; c, d = ((i + 1) % n) * seg + j, ((i + 1) % n) * seg + (j + 1) % seg; F.append([a, b, d, c])
    if not closed: F += [list(range(seg))[::-1], [(n - 1) * seg + j for j in range(seg)]]
    return np.array(P), F
def lathe(rows, at, seg=16, axis='y', power=2.0):
    """A turned shape: rows of (height, width, depth), rounder or squarer by `power`."""
    P, F = [], []; pw = lambda v: np.sign(v) * np.abs(v) ** (2 / power)
    for y, a, b in rows:
        for t in np.arange(seg) / seg * 2 * PI: q = [pw(np.sin(t)) * a, y, pw(np.cos(t)) * b]; P.append(q if axis == 'y' else [q[0], q[2], q[1]] if axis == 'z' else [q[1], q[0], q[2]])
    for i in range(len(rows) - 1):
        for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; F.append([a, b, b + seg, a + seg])
    F += [list(range(seg))[::-1], [(len(rows) - 1) * seg + j for j in range(seg)]]; return np.array(P) + at, F
def soft(P, F, levels=1): o = sew.to_blender(P, F); sew.apply(o, 'SUBSURF', levels=levels, render_levels=levels); q = sew.back(o); sew.bpy.data.objects.remove(o); return q
def solid(P, F, by): o = sew.to_blender(P, F); sew.apply(o, 'SOLIDIFY', thickness=by, offset=1); sew.apply(o, 'BEVEL', width=by * .3, segments=2, limit_method='ANGLE'); q = sew.back(o); sew.bpy.data.objects.remove(o); return q
def mirror(P, F): return P * [-1, 1, 1], [q[::-1] for q in F]
def onto(P, gap, flat=None):
    """Lays a line on the body, `gap` metres off the skin."""
    P = np.array(P, float); r, w, off = worn.bind(h, P, ON); base = P - off; n = sew.vertex_normals(B, [q for q, g in zip(h.faces, h.groups) if g == 'body']); m = (n[r] * w[..., None]).sum(1); return base + m / np.linalg.norm(m, axis=1, keepdims=True) * np.reshape(gap, (-1, 1))
def smooth_path(P, n=40):
    from scipy.interpolate import CubicSpline
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return CubicSpline(d, P)(np.linspace(0, d[-1], n))
def save(name, parts, bone='head', anchor=None, weights=None):
    """`parts`: (material, P, F). Things on the head keep their shape: every point hangs from the same three points of the skull."""
    out, mats, fm = [], [], []
    for i, (m, P, F, *more) in enumerate(parts):
        a = more[0] if more else anchor; F = sew.outward(P, F)[0]; uv, fuv = sew.flat_uv(P, F, .22); q = sew.piece(h, P, F, uv, fuv, hides=[])
        if a is not None: ids = np.argsort(np.linalg.norm(B - a, axis=1))[:3]; q['refs'] = np.tile(ids, (len(P), 1)); q['w'] = np.full((len(P), 3), 1 / 3); q['off'] = P - B[ids].mean(0)
        out.append(q); mats += [m] if m not in mats else []; fm += [mats.index(m)] * len(F)
    p = sew.joined(*out); kit.clear(); arm = kit.armature(h); W = weights(p['P']) if weights else worn.rigid(h, len(p['P']), bone) if bone else None; worn.build(h, arm, name, p, [kit.material(m) for m in mats], fm, W); kit.save(name, 'accessories')
def wants(n): return not only or n in only
GLASS = [eye * [0, 1, 1]]


def rim(w, ht, power): t = np.arange(36) / 36 * 2 * PI; pw = lambda v: np.sign(v) * np.abs(v) ** (2 / power); return np.stack([pw(np.cos(t)) * w, pw(np.sin(t)) * ht, 0 * t], 1)
for name, w, ht, power, thick, tint in (('acc_glasses_01_v001', .0245, .0195, 2.6, .0017, None), ('acc_sunglasses_01_v001', .027, .0215, 3.0, .0024, 'c_15161a')):
    if not wants(name): continue
    front = max(nose[2] - .017, eye[2] + .026); parts = []; tip = np.array([ear[0] - .006, eye[1] + .012, ear[2] + .012])
    for d in (1, -1):
        turn = lambda P: np.stack([P[:, 0], P[:, 1] - .004 * (P[:, 0] > 0) * 0, -np.abs(P[:, 0]) * .16 - P[:, 1] * .1], 1); c = np.array([eye[0] + .002, eye[1] - .004, front]); R = turn(rim(w, ht, power)) + c; hinge = R[np.argmax(R[:, 0] + R[:, 1] * .6)]; arm = smooth_path([hinge, hinge + [.006, .001, -.006], [tip[0] + .003, tip[1], (hinge[2] + tip[2]) / 2], tip, tip + [-.001, -.014, -.022], tip + [-.004, -.03, -.03]], 26)
        P, F = tube(R, thick, 8, True, 1.3, (0, 0, 1)); Q, G = tube(arm, thick * .85, 8, False, .7)
        if d < 0: P, F = mirror(P, F); Q, G = mirror(Q, G)
        parts += [('main', P, F), ('main', Q, G)]
        if tint: rings = np.concatenate([R * [1, 1, 1] * k + c * (1 - k) + [0, 0, .002 * (1 - k * k)] for k in (1, .7, .35)] + [(c + [0, 0, .002])[None]]); f = [[i * 36 + j, i * 36 + (j + 1) % 36, (i + 1) * 36 + (j + 1) % 36, (i + 1) * 36 + j] for i in range(2) for j in range(36)] + [[72 + j, 72 + (j + 1) % 36, 108] for j in range(36)]; L = (rings, f) if d > 0 else mirror(rings, f); parts.append((tint, *L))
    a = c + [-w - .0, .004, .003]; parts.append(('main', *tube(smooth_path([a, a * [.4, 1, 1] + [0, .003, .003], a * [-.4, 1, 1] + [0, .003, .003], a * [-1, 1, 1]], 12), thick, 8))); save(name, parts, anchor=nose * [0, 1, 1] + [0, .028, -.012])

ring = lambda c, r, thick, n=28: tube([c + [0, np.cos(t) * r, np.sin(t) * r] for t in np.arange(n) / n * 2 * PI], thick, 8, True, 1, (1, 0, 0))
both = lambda P, F, at, m='main': [(m, P, F, at), (m, *mirror(P, F), at * [-1, 1, 1])]
if wants('acc_earrings_01_v001'): save('acc_earrings_01_v001', both(*ring(lobe + [.002, -.012, 0], .0125, .0011), lobe))
if wants('acc_jhumkas_01_v001'):
    c = lobe + [.003, -.002, 0]; parts = both(*lathe([(.005, .0008, .0008), (.004, .004, .004), (0, .0048, .0048), (-.004, .004, .004), (-.005, .001, .001), (-.013, .0009, .0009), (-.0135, .003, .003), (-.018, .0075, .0075), (-.024, .0108, .0108), (-.027, .0118, .0118), (-.0285, .0112, .0112), (-.028, .009, .009)], c, 20), lobe)
    for i in range(9): a = i / 9 * 2 * PI; q = c + [np.sin(a) * .0104, -.031, np.cos(a) * .0104]; parts += both(*lathe([(.0026, .0004, .0004), (.0018, .0019, .0019), (0, .0024, .0024), (-.0018, .0019, .0019), (-.0026, .0004, .0004)], q, 8), lobe, 'c_efe6d2')
    save('acc_jhumkas_01_v001', parts)
if wants('acc_nosepin_01_v001'): c = onto([nose + [.0135, -.001, -.014]], .0004)[0]; save('acc_nosepin_01_v001', [('main', *lathe([(-.001, .0008, .0008), (0, .0019, .0019), (.0011, .0016, .0016), (.0018, .0006, .0006)], c, 10, 'x'), c)])
if wants('acc_bindi_01_v001'): c = onto([[0, eye[1] + .026, nose[2]]], .0001)[0]; save('acc_bindi_01_v001', [('main', *lathe([(0, .0036, .0036), (.0006, .0034, .0034), (.001, .0018, .0018), (.0011, .0003, .0003)], c, 16, 'z'), c)])

# Hats follow the skull itself, so they sit properly on every head. `line` is the height of the edge at each point, front to back.
def dome(line, ease, end, seg=44, rows=16):
    """A smooth cap over the skull: measured from the skull all round, at even steps from the edge up to the crown."""
    from scipy.spatial import cKDTree
    c = np.array([0, eye[1] + .02, mid]); D = B[HEAD] - c; L = np.linalg.norm(D, axis=1); tree = cKDTree(D / L[:, None]); P, F = [], []
    for i in range(rows + 1):
        for j in range(seg):
            t = j / seg * 2 * PI; lo = np.arcsin(np.clip((line(np.array([[np.sin(t) * .1, 0, mid + np.cos(t) * .1]]))[0] - c[1]) / .1, -.9, .9)); a = lo + (PI / 2 - .04 - lo) * i / rows; d = np.array([np.sin(t) * np.cos(a), np.sin(a), np.cos(t) * np.cos(a)]); q, k = tree.query(d, k=12); keep = np.abs(D[k][:, 0]) < .082; w = keep / (q + .02) + 1e-9; r = (L[k] * w).sum() / w.sum(); P.append(c + d * (r + ease(i / rows, t)))
    for i in range(rows):
        for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; F.append([a, b, b + seg, a + seg])
    F.append([rows * seg + j for j in range(seg)]); P, F = np.array(P), F; o = sew.to_blender(P, F); sew.apply(o, 'SMOOTH', factor=.5, iterations=4); q = sew.back(o); sew.bpy.data.objects.remove(o); return q
def level(front, rear): return lambda P: np.interp(P[:, 2], [mid - .1, mid + .1], [eye[1] + rear, eye[1] + front])
def edge(line, out, seg=60):
    P, _ = dome(line, lambda v, t: out, 0, seg, 16); return P[:seg]
if wants('acc_beanie_01_v001'):
    L = level(.052, -.012); P, F = dome(L, lambda v, t: .016 + .012 * np.sin(v * PI * .8) + .014 * S(.7, 1, v) + .0012 * np.cos(t * 44), 0, 88, 20); E = edge(level(.066, .002), .0195, 88); fold = tube(E, .0165, 10, True, .34, (0, 1, 0)); k = np.arange(len(fold[0])) // 10; fold[0][:] += (fold[0] - E[k]) * (.12 * np.cos(k / 88 * 2 * PI * 44))[:, None]; save('acc_beanie_01_v001', [('main', *solid(P, F, .002)), ('main', *fold)], anchor=np.array([0, top, mid]))
if wants('acc_cap_01_v001'):
    L = level(.05, .012); P, F = dome(L, lambda v, t: .017 + .008 * np.sin(v * PI * .75) - .0016 * np.exp(-((((t * 6 / 2 / PI) + .5) % 1 - .5) * 12) ** 2) * (v < .93), 0, 72, 18); E = edge(L, .0175, 72); u, r = np.meshgrid(np.linspace(-1, 1, 25), np.linspace(0, 1, 9)); ang = u * 1.02; base = np.stack([np.interp(ang.ravel(), np.unwrap(np.arctan2(E[:, 0], E[:, 2] - mid)[np.argsort(np.arctan2(E[:, 0], E[:, 2] - mid))]), E[np.argsort(np.arctan2(E[:, 0], E[:, 2] - mid))][:, k]) for k in range(3)], 1)
    long = .066 * np.cos(u.ravel() * PI / 2) ** .5; R = r.ravel(); V = base + np.stack([np.sin(ang.ravel()) * long * R * .55, -.010 * R - .012 * (u.ravel() ** 2) * R + .003, long * R + 0 * R], 1); G = [[i * 25 + j, i * 25 + j + 1, (i + 1) * 25 + j + 1, (i + 1) * 25 + j] for i in range(8) for j in range(24)]
    save('acc_cap_01_v001', [('main', *solid(P, F, .002)), ('main', *solid(V, G, .0028)), ('main', *lathe([(-.002, .008, .008), (.003, .0075, .0075), (.005, .003, .003)], P[-72:].mean(0) + [0, .003, 0], 14))], anchor=np.array([0, top, mid]))
if wants('acc_hairband_01_v001'):
    t = np.linspace(-1.75, 1.75, 41); L = lambda P: np.full(len(P), eye[1] - .02); D, _ = dome(L, lambda v, q: .0165, 0, 72, 24); from scipy.spatial import cKDTree
    c = np.array([0, eye[1] + .02, mid]); d = np.stack([np.sin(t), np.cos(t), .16 + 0 * t], 1); d /= np.linalg.norm(d, axis=1, keepdims=True); q = D - c; r = np.linalg.norm(q, axis=1); k = cKDTree(q / r[:, None]).query(d, k=6)[1]; X = smooth_path(c + d * r[k].mean(1)[:, None], 44); save('acc_hairband_01_v001', [('main', *tube(X, .0032, 10, False, 2.8, d[np.linspace(0, 40, 44).astype(int)]))], anchor=np.array([0, top, mid]))
if wants('acc_gajra_01_v001'):
    rng = np.random.default_rng(4); parts = []; c = np.array([0, eye[1] + .045, back - .012])
    for row, (r, z) in enumerate(((.046, 0), (.053, -.007))):
        for i in range(30): a = (i + row * .5) / 30 * 2 * PI; p = c + [np.cos(a) * r, np.sin(a) * r * .8, z + .012 * np.sin(a) + rng.normal() * .0012]; g = rng.uniform(.85, 1.15); P, F = lathe([(-.005 * g, .0006, .0006), (-.002, .0036 * g, .0036 * g), (.002, .0052 * g, .0052 * g), (.0045 * g, .0044, .0044), (.0052 * g, .0008, .0008)], [0, 0, 0], 7, 'x' if i % 2 else 'y'); P = P @ np.linalg.qr(rng.normal(size=(3, 3)))[0]; parts.append(('main' if i % 7 else 'c_9db07c', P + p, F))
    save('acc_gajra_01_v001', parts, anchor=np.array([0, eye[1] + .03, back]))

# Round the neck.
def near(P): r, w, _ = worn.bind(h, P, ON); W = (h.W[r] * w[..., None]).sum(1); keep = [kit.AT[n] for n in ('spine', 'chest', 'neck')]; M = np.zeros_like(W); M[:, keep] = W[:, keep]; M[:, kit.AT['chest']] += 1 - M.sum(1); return M
neck = lambda r, y, z, lift=0, drop=0: np.array([[np.sin(t) * r, y + lift * -np.cos(t) - drop * S(.2, 1, np.cos(t)), NECK[2] + z + np.cos(t) * r] for t in np.arange(56) / 56 * 2 * PI])
if wants('acc_necklace_01_v001'):
    X = onto(neck(.075, NECK[1] + .015, .0, .03, .055), .02); 
    for _ in range(3): X = (np.roll(X, 1, 0) + X * 2 + np.roll(X, -1, 0)) / 4
    parts = [('main', *tube(X, .0014, 6, True, 1, (0, 1, .3)))]; low = X[0]
    parts.append(('main', *lathe([(.007, .0006, .0006), (.005, .003, .0016), (-.002, .0075, .0026), (-.011, .0066, .0024), (-.017, .0024, .0012), (-.0185, .0004, .0004)], low + [0, -.009, .0015], 16))); parts.append(('c_8f1d2c', *lathe([(.0045, .0005, .0005), (.003, .003, .0016), (-.001, .0038, .002), (-.005, .003, .0016), (-.0065, .0004, .0004)], low + [0, -.0125, .0036], 12))); save('acc_necklace_01_v001', parts, None, weights=lambda P: near(P))
if wants('acc_headphones_01_v001'):
    t = np.linspace(-2.45, 2.45, 34); X = onto(np.stack([np.sin(t + PI) * .085, NECK[1] + .025 - .035 * S(1.2, 2.45, np.abs(t)), NECK[2] + np.cos(t + PI) * .085], 1), .027); X = smooth_path(X[::4], 40); parts = [('main', *tube(X, .0045, 8, False, 2.1))]
    for e, d in ((X[0], 1), (X[-1], -1)):
        at = e + [0, -.012, .012]; out = np.array([np.sign(e[0]) * .55, .25, .8]); out /= np.linalg.norm(out); P, F = lathe([(-.017, .02, .02), (-.016, .031, .031), (-.006, .034, .034), (.004, .034, .034), (.011, .03, .03), (.013, .016, .016)], [0, 0, 0], 24); Q, G = lathe([(-.027, .012, .012), (-.027, .024, .024), (-.023, .031, .031), (-.017, .031, .031), (-.016, .02, .02)], [0, 0, 0], 24); a = np.cross(out, [0, 1, 0]); a /= np.linalg.norm(a); R = np.stack([a, out, np.cross(a, out)]); parts += [('main', P @ R + at, F, at - [0, 0, .04]), ('c_2a2320', Q @ R + at, G, at - [0, 0, .04])]
    save('acc_headphones_01_v001', parts, None, weights=near)
if wants('acc_scarf_01_v001'):
    seg, rows = 48, 14; P, F = [], []
    for i in range(rows + 1):
        v = i / rows; y = NECK[1] + .062 - .085 * v; r = .0
        for j in range(seg): t = j / seg * 2 * PI; P.append([np.sin(t) * .11, y - .02 * np.cos(t) * v, NECK[2] + .004 + np.cos(t) * .11])
    P = np.array(P); V = np.repeat(np.arange(rows + 1) / rows, seg); T = np.tile(np.arange(seg) / seg * 2 * PI, rows + 1); X = onto(P, .013 + .022 * np.sin(V * PI) ** .6 + .0045 * np.sin(V * 17 + 1.6 * np.sin(T * 2) + T) + .002 * np.sin(T * 9 + V * 20)); F = [[i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j][::-1] for i in range(rows) for j in range(seg)]; X, F = sew.smoothed(X, F) if hasattr(sew, 'smoothed') else (X, F); parts = [('main', *solid(X, F, .003))]
    save('acc_scarf_01_v001', parts, None, weights=near)

# On the wrist.
def wrist(d, up): a, b = J('lowerarm01.L____head'), J('wrist.L____head'); t = (b - a) / np.linalg.norm(b - a); c = b - t * up; near_ = B[(np.abs((B - c) @ t) < .008) & (np.linalg.norm(B - c, axis=1) < .06)]; m = near_.mean(0); m = m - t * ((m - c) @ t); u = np.cross(t, [0, 0, 1]); u /= np.linalg.norm(u); v = np.cross(t, u); q = near_ - m; return m, t, u, v, np.abs(q @ u).max(), np.abs(q @ v).max()
def loop(up, gap, n=36, wave=0, tilt=0): m, t, u, v, a, b = wrist(1, up); return np.array([m + u * np.cos(q) * (a + gap) + v * np.sin(q) * (b + gap) + t * wave * np.sin(q * 2 + tilt) for q in np.arange(n) / n * 2 * PI]), t
if wants('acc_watch_01_v001'):
    X, t = loop(.03, .0032); m, _, u, v, a, b = wrist(1, .03); strap = tube(X, .0017, 8, True, 5.2, t); strap = tube(X, .0088, 8, True, .2, t); side = -v if (-v)[1] > v[1] else v; side = u if abs(u[1]) > .5 else side; side = side * np.sign(side[1] or 1) if abs(side[1]) > .3 else side; r = a if side is u or np.allclose(np.abs(side), np.abs(u)) else b; R = np.stack([t, side, np.cross(t, side)])
    case = lathe([(-.002, .012, .012), (0, .0165, .0165), (.005, .017, .017), (.0065, .0155, .0155), (.006, .0142, .0142)], [0, 0, 0], 28); dial = lathe([(.0052, .0143, .0143), (.0056, .0143, .0143)], [0, 0, 0], 28); hand1 = tube([[0, .0062, 0], [.006, .0062, .004]], .0005, 5); hand2 = tube([[0, .0062, 0], [-.002, .0062, .0105]], .0004, 5); pin = tube([[0, .002, .0165], [0, .002, .0195]], .0014, 8); at = m + side * (r + .003); save('acc_watch_01_v001', [('c_2a2320', *strap), *[(k, P @ R + at, F) for k, (P, F) in (('main', case), ('c_efe8d8', dial), ('c_1d1b1c', hand1), ('c_1d1b1c', hand2), ('main', pin))]], 'foreL')
if wants('acc_bangles_01_v001'):
    parts = []; W = []
    for s, d in (('L', 1), ('R', -1)):
        for i in range(6): X, t = loop(.012 + i * .0075, .006, 32, .0012, i); P, F = tube(X, .0021, 8, True, .8, t); P, F = (P, F) if d > 0 else mirror(P, F); parts.append(('main' if i % 2 == 0 else 'c_8f1d2c', P, F))
    save('acc_bangles_01_v001', parts, None, weights=lambda P: np.where(P[:, :1] > 0, worn.rigid(h, len(P), 'foreL'), worn.rigid(h, len(P), 'foreR')))

# Bags. Straps lie on the shoulder a little off the skin, to leave room for a jacket.
SH = J('upperarm01.L____head')
if wants('acc_backpack_01_v001'):
    y = CHEST[1] + .045; rear = B[(np.abs(B[:, 0]) < .1) & (np.abs(B[:, 1] - y) < .12)][:, 2].min() - .026; box = lambda rows, at, seg=32, pw=4.2: soft(*lathe(rows, at, seg, 'y', pw)); main = box([(.2, .05, .02), (.195, .105, .045), (.17, .135, .06), (.06, .146, .072), (-.12, .15, .078), (-.185, .145, .074), (-.2, .11, .05)], [0, y, rear - .066]); pocket = box([(.03, .06, .006), (.026, .1, .018), (-.02, .112, .03), (-.13, .115, .034), (-.16, .1, .026), (-.166, .06, .01)], [0, y - .012, rear - .143]); flap = tube([[np.sin(a) * .128, y + .075 - .012 * np.cos(a * 2), rear - .066 - np.cos(a) * .078] for a in np.linspace(-1.45, 1.45, 24)], .0028, 6); grip = tube(smooth_path([[-.03, y + .19, rear - .03], [-.022, y + .225, rear - .03], [.022, y + .225, rear - .03], [.03, y + .19, rear - .03]], 14), .0045, 8); parts = [('main', *main), ('main', *pocket), ('c_c8b48c', *flap), ('c_2f3130', *grip)]
    way = np.array([[.075, y + .15, rear + .01], [.082, SH[1] + .035, NECK[2] - .045], [.09, SH[1] + .06, NECK[2] + .01], [.1, SH[1] - .005, NECK[2] + .07], [.118, CHEST[1] + .05, .2], [.142, CHEST[1] - .04, .12], [.155, CHEST[1] - .085, .02]]); X = smooth_path(way, 40); L = onto(X[4:], .02); L[:, :] = (L + np.roll(L, 1, 0) + np.roll(L, -1, 0)) / 3 if False else L; X = np.concatenate([[[.07, y + .16, rear - .01]], L[1:], [[.12, y - .13, rear - .01]]]); X = smooth_path(X[::3], 44); out = X - onto(X, 0); out /= np.linalg.norm(out, axis=1, keepdims=True); P, F = tube(X, .0042, 10, False, 4.4, out); parts += [('main', P, F), ('main', *mirror(P, F))]; save('acc_backpack_01_v001', parts, None, weights=lambda P: worn.rigid(h, len(P), 'chest'))
if wants('acc_tote_01_v001'):
    hip = J('upperleg01.L____head')[1]; x = -(np.abs(B[np.abs(B[:, 1] - hip) < .05][:, 0]).max() + .035); x = max(x, -.24); y = hip - .03; P, F = lathe([(.15, .012, .15), (.14, .018, .155), (.0, .034, .16), (-.13, .036, .16), (-.17, .026, .15), (-.175, .01, .12)], [x, y, NECK[2]], 36, 'y', 5); parts = [('main', *soft(P, F))]; shy = SH[1] + .075
    for z in (-.06, .06): X = smooth_path([[x + np.sign(z) * .0 + .008, y + .07, NECK[2] + z], [x + .012, y + .17, NECK[2] + z], [-.185, CHEST[1] + .05, NECK[2] + z * .9], [-.16, SH[1] + .05, NECK[2] + z * .55], [-.135, shy, NECK[2] + z * .1]], 30); parts.append(('c_8a6a44', *tube(X, .0026, 8, False, 4.5, (0, .1, 1))))
    save('acc_tote_01_v001', parts, None, weights=lambda P: (lambda k: worn.rigid(h, len(P), 'chest') * k + worn.rigid(h, len(P), 'spine') * (1 - k))(S(CHEST[1] - .05, CHEST[1] + .15, P[:, 1])[:, None]))
