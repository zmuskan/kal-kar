"""Cutting, draping and finishing cloth in Blender."""
import bpy, bmesh, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
import kit, worn
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def islands(p):
    """Which piece of the pattern each face belongs to: faces that share both a point and its place on the picture."""
    f = p['faces']; u = p['face_uv']; e = np.array([[q[i], q[(i + 1) % len(q)]] for q in u for i in range(len(q))]); n = len(p['uv']); _, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False); return np.array([l[q[0]] for q in u])


def pieces_of(p):
    f = p['faces']; e = np.array([[q[i], q[(i + 1) % len(q)]] for q in f for i in range(len(q))]); n = len(p['P']); _, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False); return np.array([l[q[0]] for q in f])


def take(h, p, keep):
    """The chosen faces as a piece of their own, hiding only the skin that they themselves cover."""
    keep = np.asarray(keep, bool); faces = [f for f, k in zip(p['faces'], keep) if k]; use = sorted({i for f in faces for i in f}); to = {v: i for i, v in enumerate(use)}; out = dict(p, faces=[[to[i] for i in f] for f in faces], face_uv=[u for u, k in zip(p['face_uv'], keep) if k])
    for k in ('P', 'refs', 'w', 'off'): out[k] = p[k][use]
    mine = np.zeros(len(p['P']), bool); mine[use] = True; hid = np.array(p['hides'], int)
    if len(hid): _, near = cKDTree(p['P']).query(h.P[hid]); out['hides'] = hid[mine[near]].tolist()
    return out


def joined(*ps):
    out = {k: [] for k in ('P', 'refs', 'w', 'off', 'uv')}; faces, fuv, hides, at, au = [], [], [], 0, 0
    for p in ps:
        faces += [[i + at for i in f] for f in p['faces']]; fuv += [[i + au for i in f] for f in p['face_uv']]; hides += list(p.get('hides', []))
        for k in out: out[k].append(p[k])
        at += len(p['P']); au += len(p['uv'])
    return {k: np.concatenate(v) for k, v in out.items()} | dict(faces=faces, face_uv=fuv, hides=sorted(set(hides)), scale=ps[0].get('scale', worn.SCALE))


def even_edges(P, F, times=14, fixed=None):
    """Turns the staircase left by cutting between faces into a clean line, and eases the rows next to it."""
    from collections import Counter
    c = Counter(tuple(sorted((q[i], q[(i + 1) % len(q)]))) for q in F for i in range(len(q))); rim = {}; P = P.copy()
    for (a, b), n in c.items():
        if n == 1: rim.setdefault(a, []).append(b); rim.setdefault(b, []).append(a)
    ids = np.array([v for v, k in rim.items() if len(k) == 2 and (fixed is None or not fixed[v])]); 
    if not len(ids): return P
    pair = np.array([rim[v] for v in ids]); was = P.copy()
    for _ in range(times): P[ids] = P[ids] * .5 + P[pair].mean(1) * .5
    move = P - was; near = {}
    for q in F:
        for a in q: near.setdefault(a, set()).update(q)
    for share in (.55, .25):
        ring = {b for a in rim for b in near[a]} - set(rim); add = {b: np.mean([move[a] for a in near[b] if a in rim], 0) * share for b in ring}
        for b, d in add.items(): P[b] += d; move[b] = d
        rim = {**rim, **{b: [] for b in ring}}
    return P


def outward(P, F, U=None):
    """Makes every face look away from the body, so that light and shadow fall on the right side."""
    o = to_blender(P, F); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); was = [f.normal.copy() for f in bm.faces]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); flip = [f.normal.dot(n) < 0 for f, n in zip(bm.faces, was)]; bm.free(); bpy.data.objects.remove(o); return [q[::-1] if t else q for q, t in zip(F, flip)], [u[::-1] if t else u for u, t in zip(U, flip)] if U else None


def shell(h, group, keep, ease=.006):
    """A copy of one of the body's smooth outer surfaces, let out by `ease` metres (a number, or a function of the points)."""
    f = [q for q, g in zip(h.faces, h.groups) if g == group and all(keep(h.P[q].mean(0)[None])[0] for _ in [0])]; use = sorted({i for q in f for i in q}); to = {v: i for i, v in enumerate(use)}; P = h.P[use].copy(); F = [[to[i] for i in q] for q in f]; n = vertex_normals(P, F); e = ease(P) if callable(ease) else ease; P = P + n * (np.reshape(e, (-1, 1)) if np.ndim(e) else e); return even_edges(P, F), F


def vertex_normals(P, F):
    n = np.zeros_like(P)
    for q in F: a = np.cross(P[q[2]] - P[q[0]], P[q[-1]] - P[q[1]]); n[q] += a
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def to_blender(P, F, name='Cloth'): return kit.mesh(name, P, F)
def back(o):
    d = bpy.context.evaluated_depsgraph_get(); m = o.evaluated_get(d).to_mesh(); v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); v = v.reshape(-1, 3); return np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1).astype(float), [list(p.vertices) for p in m.polygons]
def apply(o, kind, **kw):
    m = o.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(m, k, v)
    return m


def drape(h, P, F, pinned, frames=24, stiff=12, weight=.25, shrink=0., subdivide=0, gap=.004, press=0.):
    """Lets cloth fall on the body for a moment, which is what gives it real folds. `pinned` is how firmly each point is held, 0 to 1."""
    s = bpy.context.scene; body = [q for q, g in zip(h.faces, h.groups) if g == 'body']; use = np.arange(13380); b = kit.mesh('Body', h.P[use], body); bpy.context.view_layer.objects.active = b; c = b.modifiers.new('Collision', 'COLLISION'); b.collision.thickness_outer = gap; b.collision.cloth_friction = 12
    o = to_blender(P, F, 'Drape'); g = o.vertex_groups.new(name='Pin')
    for i, v in enumerate(pinned):
        if v > .001: g.add([i], float(v), 'REPLACE')
    if subdivide: apply(o, 'SUBSURF', levels=subdivide, render_levels=subdivide)
    m = o.modifiers.new('Cloth', 'CLOTH'); t = m.settings; t.quality = 6; t.mass = weight; t.tension_stiffness = t.compression_stiffness = t.shear_stiffness = stiff; t.bending_stiffness = .35; t.vertex_group_mass = 'Pin'; t.pin_stiffness = 1; t.shrink_min = shrink; t.air_damping = 2
    if press: t.use_pressure = True; t.uniform_pressure_force = press
    m.collision_settings.distance_min = gap; m.collision_settings.collision_quality = 3; m.collision_settings.use_self_collision = False; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames + 1; s.frame_start = 1; s.frame_end = frames + 1
    for f in range(1, frames + 2): s.frame_set(f)
    P2, F2 = back(o)
    for x in (o, b): bpy.data.objects.remove(x)
    return P2, F2


def thicken(P, F, by=.0025, turn=.0):
    """Gives cloth an inside near its edges, so that hems, cuffs and collars show their thickness."""
    o = to_blender(P, F, 'Hem'); bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); edges = [e for e in bm.edges if e.is_boundary]; got = bmesh.ops.extrude_edge_only(bm, edges=edges)['geom']; new = [v for v in got if isinstance(v, bmesh.types.BMVert)]; old = {}
    for v in new:
        near = [e.other_vert(v) for e in v.link_edges if e.other_vert(v) not in new]
        if near:
            a = near[0]; inner = [e.other_vert(a) for e in a.link_edges if not e.is_boundary and e.other_vert(a) not in new and e.other_vert(a) is not v]; d = (sum((q.co for q in inner), a.co * 0) / len(inner) - a.co) if inner else a.co * 0; d = d.normalized() if d.length else d; old[v] = a.co - a.normal * by + d * .012
    for v, c in old.items(): v.co = c
    bm.to_mesh(o.data); bm.free(); P2, F2 = back(o); bpy.data.objects.remove(o); return P2, F2


def flat_uv(P, F, size=.25, seams=None):
    """Cloth laid out in real metres, so that a weave is the same size on every garment. Each face takes the side it faces most."""
    uv, fuv = [], []; n = vertex_normals(P, F)
    for q in F:
        c = P[q].mean(0); m = n[q].mean(0); side = abs(m[0]) > abs(m[2]); at = len(uv)
        for i in q: uv.append([(P[i][2] if side else P[i][0]) / size, P[i][1] / size])
        fuv.append(list(range(at, at + len(q))))
    return np.array(uv), fuv


def round_uv(P, F, size=.25, axis=None):
    """Cloth wrapped round the body or a limb: across is the way round, down is the length."""
    uv, fuv = [], []; ax = axis if axis is not None else np.zeros((len(P), 2)); a = np.arctan2(P[:, 0] - ax[:, 0], P[:, 2] - ax[:, 1]); r = np.hypot(P[:, 0] - ax[:, 0], P[:, 2] - ax[:, 1])
    for q in F:
        k = a[q]; k = np.where(k - k[0] > np.pi, k - 2 * np.pi, np.where(k - k[0] < -np.pi, k + 2 * np.pi, k)); R = max(.05, round(float(r[q].mean()) / .05) * .05); at = len(uv); uv += [[t * .14 / size, P[i][1] / size] for t, i in zip(k, q)]; fuv.append(list(range(at, at + len(q))))
    return np.array(uv), fuv


def covered(h, P, F, reach=.05, inside=.0):
    """Body points that lie just under the cloth, with everything round them covered too."""
    n = vertex_normals(P, F); body = np.arange(13380); d, i = cKDTree(P).query(h.P[body]); under = ((h.P[body] - P[i]) * n[i]).sum(1) < -inside; hid = (d < reach) & under & (h.W[body][:, [i for i, b in enumerate(kit.NAMES) if b[:4] in ('hand', 'head', 'thum', 'inde', 'midd', 'ring', 'litt')]].sum(1) < .3)
    near = [[] for _ in body]
    for q, g in zip(h.faces, h.groups):
        if g == 'body':
            for a in q: near[a] += q
    for _ in range(2): hid = np.array([hid[b] and all(hid[near[b]]) for b in body])  # keep a margin of skin at every edge
    return np.nonzero(hid)[0].tolist()


def piece(h, P, F, uv, fuv, on=('body',), hides=None, **kw):
    refs, w, off = worn.bind(h, P, worn.surface(h, on)); return dict(P=P, faces=F, uv=uv, face_uv=fuv, refs=refs, w=w, off=off, hides=covered(h, P, F) if hides is None else hides, scale=worn.SCALE)


def skirt_weights(h, P):
    """A skirt follows both legs at once: the middle goes with the pair of them, the sides with their own, and the waist with the hips."""
    W = np.zeros((len(P), len(kit.NAMES))); hip = h.P[h.joints['hips']].mean(0)[1]; low = S(hip + .04, hip - .16, P[:, 1]); left = S(-.13, .13, P[:, 0]); knee = h.joint('lowerleg01.L____head')[1]; shin = S(knee + .1, knee - .22, P[:, 1]) * .55
    for s, k in (('L', left), ('R', 1 - left)): W[:, kit.AT['leg' + s]] = low * k * (1 - shin); W[:, kit.AT['shin' + s]] = low * k * shin
    up = S(hip + .08, hip + .2, P[:, 1]); W[:, kit.AT['hips']] = (1 - low) * (1 - up); W[:, kit.AT['spine']] = (1 - low) * up; return W
