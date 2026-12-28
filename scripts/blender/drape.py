"""Tailoring for the Indian clothes: a pattern cut from the body's close-fitting shell, let out, extended, draped by Blender's cloth
simulation and thickened at the hems. The fine folds of the draped cloth are baked into pictures for the light mesh the game loads."""
import json, os
import bpy, bmesh, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import kit, worn

ROOT = kit.ROOT; PICTURES = os.environ.get('KK_PICTURES', os.path.join(ROOT, 'public', 'game', 'assets', 'textures'))
down = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)  # Blender's Z up, back to the game's Y up
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
JOINT = {n: j for n, _, j in kit.BONES}
def arm_axis(h, s=1):
    k = 'L' if s > 0 else 'R'; return [h.joint(JOINT[f'{b}{k}']) for b in ('arm', 'fore', 'hand')]


class Cloth:
    """Faces of a garment as plain lists, in metres, Y up, before and after draping."""
    def __init__(self, h, faces=None, group='helper-tights', let=None):
        self.h = h; F = [f for f, g in zip(h.faces, h.groups) if g == group]; n = np.zeros_like(h.P)
        for f in F:
            c = np.cross(h.P[f[2]] - h.P[f[0]], h.P[f[3]] - h.P[f[1]]); n[f] += c
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); P = h.P + n * (let(h.P)[:, None] if let else .01)
        F = [f for f in F if faces is None or faces(h.P[f].mean(0))]; use = sorted({i for f in F for i in f}); to = {v: i for i, v in enumerate(use)}
        self.bm = bm = bmesh.new(); vs = [bm.verts.new(p) for p in P[use]]
        for f in F: bm.faces.new([vs[to[i]] for i in f])
        self.tidy()
    def tidy(self): self.bm.verts.ensure_lookup_table(); self.bm.edges.ensure_lookup_table(); self.bm.faces.ensure_lookup_table(); self.bm.verts.index_update()
    def cut(self, at, normal, keep=True, where=None):
        """A straight cut. With keep=False the side the normal points to falls away."""
        bm = self.bm; fs = [f for f in bm.faces if where is None or where(np.array(f.calc_center_median()))]; geom = list({v for f in fs for v in f.verts}) + list({e for f in fs for e in f.edges}) + fs
        bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-4, plane_co=Vector(at), plane_no=Vector(normal), clear_outer=not keep); bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if abs((v.co - Vector(at)).dot(Vector(normal).normalized())) < .009 and (where is None or any(where(np.array(f.calc_center_median())) for f in v.link_faces))], dist=.007); loose = [v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm, geom=loose, context='VERTS'); self.tidy()
    def drop(self, test): bmesh.ops.delete(self.bm, geom=[f for f in self.bm.faces if test(np.array(f.calc_center_median()))], context='FACES'); self.tidy()
    def loops(self):
        """Every open edge of the cloth as an ordered ring of points."""
        E = {}; 
        for e in self.bm.edges:
            if e.is_boundary: a, b = e.verts; E.setdefault(a, []).append(b); E.setdefault(b, []).append(a)
        out, seen = [], set()
        for s in E:
            if s in seen: continue
            ring, prev, v = [], None, s
            while v not in seen:
                seen.add(v); ring.append(v); nxt = [w for w in E[v] if w is not prev and w not in seen]; prev = v
                if not nxt: break
                v = nxt[0]
            out.append(ring)
        return out
    def ring(self, test): return max((r for r in self.loops() if test(np.mean([v.co for v in r], axis=0))), key=len)
    def move(self, f):
        P = np.array([v.co for v in self.bm.verts]); Q = f(P)
        for v, q in zip(self.bm.verts, Q): v.co = q
    def even(self, ring, n):
        """Same number of points, spread evenly along the ring."""
        return ring
    def grow(self, ring, rows, open_at=()):
        """New rows of cloth from an open edge. rows: functions from the ring's points to the next row. open_at: columns left unsewn after the first given row."""
        bm = self.bm; base = np.array([v.co for v in ring]); last = ring; n = len(ring); f0 = ring[0].link_edges; made = [ring]
        # which way round, so that the new faces look out like the old ones
        e = bm.edges.get((ring[0], ring[1])); f = e.link_faces[0]; vs = list(f.verts); i = vs.index(ring[0]); ahead = vs[(i + 1) % len(vs)] is ring[1]
        for k, row in enumerate(rows):
            Q = row(base); new = [bm.verts.new(q) for q in Q]; made.append(new)
            for j in range(n):
                a, b, c, d = last[j], last[(j + 1) % n], new[(j + 1) % n], new[j]; bm.faces.new([b, a, d, c] if ahead else [a, b, c, d])
            last = new
        self.tidy(); return made
    def slit(self, columns): bmesh.ops.split_edges(self.bm, edges=[self.bm.edges.get((a, b)) for a, b in zip(columns, columns[1:])]); self.tidy()
    def arrays(self):
        self.tidy(); return np.array([v.co for v in self.bm.verts]), [[v.index for v in f.verts] for f in self.bm.faces]


def finer(P, F, times=1):
    """Each side halved. The first points stay the first points, so the light mesh is always the start of the fine one."""
    for _ in range(times):
        bm = bmesh.new(); vs = [bm.verts.new(p) for p in P]
        for f in F: bm.faces.new([vs[i] for i in f])
        bm.verts.index_update(); mid = {}
        for e in bm.edges: mid[frozenset(v.index for v in e.verts)] = None
        Q = list(map(np.array, P)); G = []
        for k in mid: a, b = k; mid[k] = len(Q); Q.append((P[a] + P[b]) / 2)
        for f in F:
            c = len(Q); Q.append(np.mean([P[i] for i in f], axis=0)); m = [mid[frozenset((f[i], f[(i + 1) % len(f)]))] for i in range(len(f))]
            for i in range(len(f)): G.append([f[i], m[i], c, m[i - 1]])
        bm.free(); P, F = np.array(Q), G
    return P, F


def points(name, P, F):
    me = bpy.data.meshes.new(name); me.from_pydata(kit.up(P).tolist(), [], F); me.update(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def read(o, dg=None):
    e = o.evaluated_get(dg) if dg else o; me = e.data; a = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); return down(a.reshape(-1, 3)).astype(float)


def settle(h, P, F, pin, frames=45, loose=0., stiff=12, bend=.4, mass=.25, gap=.004, self_gap=0, over=None, air=1., rest=None, drag=5, wind=None):
    """Lets the cloth hang on the body under gravity. pin: 0..1 for every point. loose: how much longer than drawn the cloth is, which gives it folds."""
    kit.clear(); sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames
    B = [f for f, g in zip(h.faces, h.groups) if g == 'body']; body = points('Body', h.P, B); body.modifiers.new('c', 'COLLISION'); body.collision.thickness_outer = gap; body.collision.thickness_inner = .02; body.collision.cloth_friction = drag
    if over: q = points('Under', *over); q.modifiers.new('c', 'COLLISION'); q.collision.thickness_outer = gap; q.collision.thickness_inner = .006; q.collision.cloth_friction = drag
    o = points('Cloth', P, F); g = o.vertex_groups.new(name='pin')
    for i in np.nonzero(pin > 0)[0]: g.add([int(i)], float(pin[i]), 'REPLACE')
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.vertex_group_mass = 'pin'; s.quality = 8; s.mass = mass; s.air_damping = air; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * .5; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = 5; s.shear_damping = 5; s.bending_damping = .5; s.shrink_min = -loose; s.pin_stiffness = 1.5
    c = m.collision_settings; c.collision_quality = 3; c.distance_min = gap; c.use_self_collision = self_gap > 0; c.self_distance_min = self_gap or .003
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    return read(o, bpy.context.evaluated_depsgraph_get())


def calm(P, F, times=1, k=.5, hold=None):
    """Evens out small bumps. hold: 1 where a point must stay."""
    n = len(P); a = np.array([(f[i], f[(i + 1) % len(f)]) for f in F for i in range(len(f))]); a = np.unique(np.sort(a, 1), axis=0); deg = np.bincount(a.ravel(), minlength=n); keep = np.zeros(n) if hold is None else hold; P = P.copy()
    for _ in range(times):
        s = np.zeros_like(P); np.add.at(s, a[:, 0], P[a[:, 1]]); np.add.at(s, a[:, 1], P[a[:, 0]]); P += (s / np.maximum(deg, 1)[:, None] - P) * (k * (1 - keep))[:, None]
    return P
def neat(P, F, times=14, sharp=.55):
    """Makes every open edge a clean line, as a sewn hem is, and lets the cloth beside it follow. Corners stay corners."""
    E = {}
    for f in F:
        for i in range(len(f)): E.setdefault(frozenset((f[i], f[(i + 1) % len(f)])), []).append(1)
    near = {}
    for k, v in E.items():
        if len(v) == 1: a, b = k; near.setdefault(a, []).append(b); near.setdefault(b, []).append(a)
    ids = [i for i, q in near.items() if len(q) == 2]; Q = P.copy(); soft = []
    for i in ids:
        a, b = near[i]; u, w = P[i] - P[a], P[b] - P[i]
        if u @ w > sharp * np.linalg.norm(u) * np.linalg.norm(w): soft.append((i, a, b))
    if not soft: return P
    I, A, B = np.array(soft).T
    for _ in range(times):  # out and back in again, so that a cuff does not shrink
        for k in (.6, -.62): Q[I] += ((Q[A] + Q[B]) / 2 - Q[I]) * k
    move = Q - P; hold = np.zeros(len(P)); hold[list(near)] = 1; m = move.copy()
    for _ in range(4): m = calm(m, F, 1, .5, hold)
    return P + m
def normals(P, F, weld=None):
    n = np.zeros_like(P); w = np.arange(len(P)) if weld is None else weld
    for k in {len(f) for f in F}:
        A = np.array([f for f in F if len(f) == k]); c = np.cross(P[A[:, 1]] - P[A[:, 0]], P[A[:, 2]] - P[A[:, 0]]) if k == 3 else np.cross(P[A[:, 2]] - P[A[:, 0]], P[A[:, 3]] - P[A[:, 1]])
        for j in range(k): np.add.at(n, w[A[:, j]], c)
    n = n[w]; return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def clear_of(h, P, gap=.004, under=None):
    """Pushes any point that ended up inside the body back out."""
    B = [f for f, g in zip(h.faces, h.groups) if g == 'body']; t = BVHTree.FromPolygons(h.P.tolist(), B); P = P.copy(); trees = [t] + ([BVHTree.FromPolygons(under[0].tolist(), under[1])] if under else [])
    for t in trees:
        for i, p in enumerate(P):
            q, n, _, d = t.find_nearest(Vector(p), .06)
            if q is None: continue
            s = (Vector(p) - q).dot(n)
            if s < gap and d < .05: P[i] = np.array(q + n * gap) if s < 0 else p + np.array(n) * (gap - s)
    return P


# ------ Texture coordinates
def flat(P, F, label):
    """Opens the cloth flat along its seams (where the label changes) and packs the pieces into one square. Gives uv, face_uv."""
    kit.clear(); o = points('uv', P, F); bpy.context.view_layer.objects.active = o; o.select_set(True); me = o.data; lab = {}
    for f, l in zip(F, label):
        for i in range(len(f)): lab.setdefault(frozenset((f[i], f[(i + 1) % len(f)])), []).append(l)
    for e in me.edges: q = lab[frozenset(e.vertices)]; e.use_seam = len(set(q)) > 1
    me.uv_layers.new(name='UV'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.004); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=False, margin=.006); bpy.ops.object.mode_set(mode='OBJECT')
    a = np.zeros(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', a); a = a.reshape(-1, 2); uv, face_uv, seen, k = [], [], {}, 0
    for f in F:
        r = []
        for i in f:
            q = (i, round(float(a[k][0]), 5), round(float(a[k][1]), 5)); 
            if q not in seen: seen[q] = len(uv); uv.append(a[k])
            r.append(seen[q]); k += 1
        face_uv.append(r)
    return np.clip(np.array(uv), 0, 1), face_uv
def vote(F, label, times=6):
    """Lets each face agree with its neighbours, so that a seam is a clean line."""
    E = {}
    for k, f in enumerate(F):
        for i in range(len(f)): E.setdefault(frozenset((f[i], f[(i + 1) % len(f)])), []).append(k)
    near = [[] for _ in F]
    for q in E.values():
        if len(q) == 2: near[q[0]].append(q[1]); near[q[1]].append(q[0])
    L = list(label)
    for _ in range(times):
        M = L[:]
        for k, q in enumerate(near):
            v = [L[j] for j in q]
            if v: b = max(set(v), key=v.count); M[k] = b if v.count(b) > len(q) / 2 and v.count(b) > v.count(L[k]) + 1 else L[k]
        L = M
    return L


def paint(size, uv, face_uv, F, values):
    """Spreads values given for each point over the picture. Returns the picture and a mask of what is covered."""
    out = np.zeros((size, size, values.shape[1]), np.float32); on = np.zeros((size, size), bool); T = [(f[0], f[i], f[i + 1], u[0], u[i], u[i + 1]) for f, u in zip(F, face_uv) for i in range(1, len(f) - 1)]; X = uv * [size, -size] + [0, size]
    for a, b, c, i, j, k in T:
        p, q, r = X[i], X[j], X[k]; lo = np.maximum(np.floor(np.minimum(np.minimum(p, q), r) - 1.5), 0).astype(int); hi = np.minimum(np.ceil(np.maximum(np.maximum(p, q), r) + 1.5), size - 1).astype(int); d = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])
        if abs(d) < 1e-9 or (hi < lo).any(): continue
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1) + .5, np.arange(lo[1], hi[1] + 1) + .5); v = ((x - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (y - p[1])) / d; w = ((q[0] - p[0]) * (y - p[1]) - (x - p[0]) * (q[1] - p[1])) / d; u = 1 - v - w; e = 1.2 / max(np.sqrt(abs(d)), 1); m = (u >= -e) & (v >= -e) & (w >= -e); inside = (u >= 0) & (v >= 0) & (w >= 0)
        yy, xx = np.nonzero(m); Y, Z = yy + lo[1], xx + lo[0]; fresh = inside[yy, xx] | ~on[Y, Z]; yy, xx, Y, Z = yy[fresh], xx[fresh], Y[fresh], Z[fresh]; out[Y, Z] = values[a] * u[yy, xx, None] + values[b] * v[yy, xx, None] + values[c] * w[yy, xx, None]; on[Y, Z] |= inside[yy, xx]; on[Y, Z] = True
    return out, on
def spread(a, on, n=12):
    """Carries the colours a little past the edge of every piece, so that no gap shows when the picture is made smaller."""
    from scipy.ndimage import distance_transform_edt
    i = distance_transform_edt(~on, return_distances=False, return_indices=True); return a[i[0], i[1]]
def keep(name, a, q=82):
    from PIL import Image
    os.makedirs(PICTURES, exist_ok=True); f = os.path.join(PICTURES, name + '.webp'); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f, quality=q, method=6); print(name, a.shape[:2], os.path.getsize(f) // 1024, 'KB')


def folds(size, low, lowN, fine, fineN, uv, face_uv, F, times):
    """What the fine cloth has and the light one does not, as a normal picture, and how deep in a fold each spot lies."""
    # the light surface, spread to the fine points, with the directions of the picture on it
    P1, F1 = finer(low, F, times); N1, _ = finer(lowN, F, times); N1 /= np.maximum(np.linalg.norm(N1, axis=1, keepdims=True), 1e-9)
    # texture coordinates of the fine mesh: the same halving, done on the texture points
    U, G = finer(np.column_stack([uv, np.zeros(len(uv))]), face_uv, times); U = U[:, :2]; at = np.zeros(len(U), int)
    for f, g in zip(F1, G): at[g] = f
    T = np.zeros((len(U), 3)); B = np.zeros((len(U), 3))
    for f, g in zip(F1, G):
        for i in range(1, len(f) - 1):
            a, b, c = f[0], f[i], f[i + 1]; x, y, z = g[0], g[i], g[i + 1]; e, d = P1[b] - P1[a], P1[c] - P1[a]; u, v = U[y] - U[x], U[z] - U[x]; r = u[0] * v[1] - v[0] * u[1]
            if abs(r) < 1e-12: continue
            t = (e * v[1] - d * u[1]) * np.sign(r); w = (d * u[0] - e * v[0]) * np.sign(r)
            for q in (x, y, z): T[q] += t; B[q] += w
    n = N1[at]; T -= n * (T * n).sum(1, keepdims=True); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-12); B -= n * (B * n).sum(1, keepdims=True) + T * (B * T).sum(1, keepdims=True); B /= np.maximum(np.linalg.norm(B, axis=1, keepdims=True), 1e-12)
    m = fineN[at]; d = np.stack([(m * T).sum(1), (m * B).sum(1), np.maximum((m * n).sum(1), .2)], 1)
    soft = calm(fine, F1, 14, .5); deep = ((fine - soft) * normals(soft, F1)).sum(1); A, on = paint(size, U, G, G, np.column_stack([d, deep[at]])); return spread(A, on), on, (U, G, at)


def hem(P, F, ring_test=None, inward=.0022, tuck=.012):
    """Turns every open edge under, so that the cloth has a thickness you can see."""
    E = {}
    for f in F:
        for i in range(len(f)): E.setdefault(frozenset((f[i], f[(i + 1) % len(f)])), []).append((f[i], f[(i + 1) % len(f)]))
    edge = [v[0] for v in E.values() if len(v) == 1]; edge = [(a, b) for a, b in edge if ring_test is None or ring_test((P[a] + P[b]) / 2)]; N = normals(P, F); inn = {}
    for a, b in edge:  # into the cloth: across the edge, along the surface
        for i in (a, b): inn.setdefault(i, []).append(np.cross((N[a] + N[b]) / 2, P[b] - P[a]))
    Q = list(P); one, two = {}, {}
    for i, d in inn.items(): d = np.sum(d, 0); d /= max(np.linalg.norm(d), 1e-9); one[i] = len(Q); Q.append(P[i] - N[i] * inward); two[i] = len(Q); Q.append(P[i] - N[i] * inward * 1.4 + d * tuck)
    G = [list(f) for f in F]; src = list(range(len(F)))
    for a, b in edge: G.append([b, a, one[a], one[b]]); G.append([one[b], one[a], two[a], two[b]])
    return np.array(Q), G, len(F)


def covered(h, P, F, reach=.09, near=.03, low=.16, floor=.8):
    """Body points the cloth hides from every side. Skin near an opening stays; under a skirt, more of it does, because you can look in."""
    from scipy.spatial import cKDTree
    t = BVHTree.FromPolygons(P.tolist(), F); B = [f for f, g in zip(h.faces, h.groups) if g == 'body']; n = normals(h.P, B); use = np.unique(np.concatenate(B)); hit = np.zeros(len(h.P), bool); E = {}
    for f in F:
        for i in range(len(f)): k = frozenset((f[i], f[(i + 1) % len(f)])); E[k] = E.get(k, 0) + 1
    rim = np.array(sorted({i for k, v in E.items() if v == 1 for i in k})); away = cKDTree(P[rim]).query(h.P)[0]
    for i in use:
        if away[i] < (low if h.P[i][1] < floor and abs(h.P[i][0]) < .25 else near): continue
        hit[i] = t.ray_cast(Vector(h.P[i] - n[i] * .004), Vector(n[i]), reach)[0] is not None or t.find_nearest(Vector(h.P[i]), .028)[0] is not None
    return np.nonzero(hit)[0].tolist()
