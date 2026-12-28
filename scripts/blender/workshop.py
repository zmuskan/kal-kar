"""Modelling tools on top of Blender's own mesh editing, for vehicles and furniture.

Everything is written in the game's axes: metres, x across, y up, +z forward. Blender's z-up is handled in one place, `finish`,
and the glTF exporter turns it back. A Model holds named nodes (body, wheels, steering); each node becomes one Blender object.
"""
import math
import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

TAU = math.tau


def srgb(c):
    if not isinstance(c, str): return tuple(c)
    c = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)


def curve(points, rows):
    """A smooth line through points (centripetal Catmull-Rom), sampled evenly in parameter."""
    P = [np.array(p, float) for p in points]
    if len(P) == 2: return [P[0] + (P[1] - P[0]) * i / rows for i in range(rows + 1)]
    P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []; spans = len(P) - 3
    for i in range(rows + 1):
        q = min(i / rows * spans, spans - 1e-9); k = int(q); u = q - k; a, b, c, d = P[k:k + 4]
        t = [0]; [t.append(t[-1] + max(1e-6, np.linalg.norm(y - x)) ** .5) for x, y in ((a, b), (b, c), (c, d))]; s = t[1] + (t[2] - t[1]) * u
        A = a * (t[1] - s) / (t[1] - t[0]) + b * (s - t[0]) / (t[1] - t[0]); B = b * (t[2] - s) / (t[2] - t[1]) + c * (s - t[1]) / (t[2] - t[1]); C = c * (t[3] - s) / (t[3] - t[2]) + d * (s - t[2]) / (t[3] - t[2])
        D = A * (t[2] - s) / (t[2] - t[0]) + B * (s - t[0]) / (t[2] - t[0]); E = B * (t[3] - s) / (t[3] - t[1]) + C * (s - t[1]) / (t[3] - t[1]); out.append(D * (t[2] - s) / (t[2] - t[1]) + E * (s - t[1]) / (t[2] - t[1]))
    return out


def rounded(poly, r, seg=4):
    """A polygon with its corners rounded. r is one radius or one per corner."""
    n = len(poly); out = []; r = r if isinstance(r, (list, tuple)) else [r] * n
    for i, p in enumerate(poly):
        p = np.array(p, float); a = np.array(poly[i - 1], float) - p; b = np.array(poly[(i + 1) % n], float) - p; la, lb = np.linalg.norm(a), np.linalg.norm(b); a /= la; b /= lb
        d = min(r[i], la * .48, lb * .48)
        if d < 1e-5: out.append(tuple(p)); continue
        for k in range(seg + 1): t = k / seg; out.append(tuple(p + a * d * (1 - t) ** 2 + b * d * t ** 2))
    return out


def disc(cx, cy, r, n=24, a0=0): return [(cx + math.cos(a0 + i / n * TAU) * r, cy + math.sin(a0 + i / n * TAU) * r) for i in range(n)]


class Shell:
    """A smooth body that is then cut: windows, arches, lamps and shut lines are sliced out of the surface, so they follow its curve."""

    def __init__(self, rings, tone='#ffffff', region='paint', cap=(True, True)):
        self.bm = bm = bmesh.new(); self.nl = bm.verts.layers.float_vector.new('n'); self.fl = bm.faces.layers.int.new('look'); self.own = bm.faces.layers.int.new('own'); self.uv = bm.loops.layers.uv.new('uv'); self.looks = [(region, srgb(tone))]
        V = [[bm.verts.new(p) for p in r] for r in rings]; M = len(rings[0])
        for a, b in zip(V, V[1:]):
            for i in range(M): bm.faces.new((a[i], a[(i + 1) % M], b[(i + 1) % M], b[i]))
        if cap[0]: bm.faces.new(V[0][::-1])
        if cap[1]: bm.faces.new(V[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update()
        for v in bm.verts: v[self.nl] = v.normal

    def look(self, region, tone='#ffffff'):
        t = (region, srgb(tone))
        if t not in self.looks: self.looks.append(t)
        return self.looks.index(t)

    def dress(self, faces, region, tone='#ffffff', own=False):
        k = self.look(region, tone)
        for f in faces: f[self.fl] = k; f[self.own] = int(own)

    def cut(self, poly, axis='x', side=1, region=None, tone='#ffffff', lean=.12, only=None, uv=None, until=None):
        """Slices the outline into the surface, seen along `axis` from `side`, and returns the faces inside. The outline must be convex.
        `until` stops it at a depth along the axis, so that a lamp only wraps so far round a corner."""
        bm = self.bm; I = {'x': (2, 1), 'z': (0, 1), 'y': (0, 2)}[axis]; K = 'xyz'.index(axis); P = [Vector(p) for p in poly]
        if sum(a.x * b.y - b.x * a.y for a, b in zip(P, P[1:] + P[:1])) < 0: P.reverse()
        lo, hi = [min(p[i] for p in P) for i in (0, 1)], [max(p[i] for p in P) for i in (0, 1)]; S = []
        for f in bm.faces:
            if f[self.own] or f.normal[K] * side < lean or (only is not None and f[self.fl] not in only): continue
            a = [min(v.co[i] for v in f.verts) for i in I]; b = [max(v.co[i] for v in f.verts) for i in I]
            if a[0] < hi[0] and b[0] > lo[0] and a[1] < hi[1] and b[1] > lo[1]: S.append(f)
        planes = [((p.x, p.y), (q.y - p.y, p.x - q.x)) for p, q in zip(P, P[1:] + P[:1]) if (q - p).length > 1e-6]
        for at, out in planes + ([(None, None)] if until is not None else []):
            if not S: break
            no, co = Vector((0, 0, 0)), Vector((0, 0, 0))
            if at is None: no[K], co[K] = -side, until
            else: no[I[0]], no[I[1]] = out; co[I[0]], co[I[1]] = at
            no.normalize()
            g = list({x for f in S for x in (*f.verts, *f.edges)}) + S; r = bmesh.ops.bisect_plane(bm, geom=g, dist=1e-5, plane_co=co, plane_no=no); S = [x for x in r['geom'] if isinstance(x, bmesh.types.BMFace) and (x.calc_center_median() - co).dot(no) < 0]
        S = [f for f in S if f.is_valid]
        if region: self.dress(S, region, tone)
        U = uv or (lo[0], lo[1], hi[0], hi[1])
        if uv is not False:
            flip = side if axis == 'z' else -side
            for f in S:
                for l in f.loops: a = (l.vert.co[I[0]] - U[0]) / (U[2] - U[0]); l[self.uv].uv = (a if flip > 0 else 1 - a, (l.vert.co[I[1]] - U[1]) / (U[3] - U[1]))
        return S

    def sink(self, faces, width, depth, region=None, tone='#ffffff'):
        """Insets a set of faces and pushes them in (or out, if depth is positive). Returns the rim."""
        if not faces: return []
        r = bmesh.ops.inset_region(self.bm, faces=faces, thickness=width, depth=depth, use_even_offset=False, use_boundary=True)['faces']
        if region: self.dress(r, region, tone, True)
        else:
            for f in r: f[self.own] = 1
        return r

    def shut(self, poly, axis='x', side=1, width=.006, depth=-.007, **k):
        """A shut line: the thin dark gap round a door, a bonnet or a hatch."""
        S = self.cut(poly, axis, side, uv=False, **k); self.sink(S, width, depth, 'gap'); return S

    def window(self, poly, axis='x', side=1, seal=.016, deep=-.007, region='glass', rim='rubber', **k):
        S = self.cut(poly, axis, side, region, **k); self.sink(S, seal, deep, rim); return S

    def hole(self, poly, axis='x', side=1, to=.4, lip=.022, flare=.008, region='under', tone=None, floor=.2):
        """A wheel arch: a rolled lip, and a liner that runs inwards to `to`."""
        K = 'xyz'.index(axis); S = self.cut(poly, axis, side, uv=False)
        if lip: self.sink(S, lip, flare, *( ('paint', tone) if tone else ()))
        I = {'x': (2, 1), 'z': (0, 1), 'y': (0, 2)}[axis]; mid = Vector((0, 0, 0)); mid[I[0]], mid[I[1]] = sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly); S = set(S); edges = [e for e in {e for f in S for e in f.edges} if len(e.link_faces) == 2 and len([f for f in e.link_faces if f in S]) == 1]
        bmesh.ops.delete(self.bm, geom=list(S), context='FACES_ONLY'); r = bmesh.ops.extrude_edge_only(self.bm, edges=edges)['geom']
        for v in r:
            if isinstance(v, bmesh.types.BMVert): v.co[K] = side * to
        liner = [f for f in r if isinstance(f, bmesh.types.BMFace)]; self.dress(liner, region, own=True); self.bm.normal_update()
        for f in liner:
            d = mid - f.calc_center_median(); d[K] = 0
            if f.normal.dot(d) < 0: f.normal_flip()
        back = []  # and a wall behind the wheel, or you would see straight through the car
        for p in poly: c = [0, 0, 0]; c[I[0]], c[I[1]], c[K] = p[0], max(p[1], floor), side * to; back.append(self.bm.verts.new(c))
        f = self.bm.faces.new(back); f.normal_update(); self.dress([f], region, own=True)
        if f.normal[K] * side < 0: f.normal_flip()

    def drop(self, test): bmesh.ops.delete(self.bm, geom=[f for f in self.bm.faces if test(f)], context='FACES_ONLY')


class Model:
    def __init__(self, name): self.name = name; self.nodes = {}; self.copies = {}; self.free = set(); self.casts = True; self.far = False; self.at = 'body'; self.m = Matrix(); self.pivots = {'body': ((0, 0, 0), None)}

    # Which node the next pieces belong to. In the far version everything is one piece.
    def node(self, name, pivot=None, parent='body'):
        self.at = 'far' if self.far else name
        if self.far: self.pivots.setdefault('far', ((0, 0, 0), None))
        elif pivot: self.pivots[name] = (tuple(pivot), parent)
        return self
    # A node that is the same as another one, turned round. The far version has no nodes, so there it says no and the piece is drawn again.
    def twin(self, name, source, pivot, parent='body', turned=True):
        if self.far: return False
        self.copies[name] = (source, tuple(pivot), parent, turned); return True
    def seg(self, near, far=None): return (far if far is not None else max(3, round(near * .4))) if self.far else near

    def within(self, matrix): m = self; old = m.m.copy(); m.m = old @ matrix; return _Back(m, old)
    def place(self, x=0, y=0, z=0, rx=0, ry=0, rz=0): return self.within(Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z'))

    def raw(self, V, F, region, uv=None, tone='#ffffff', smooth=38, normals=None, wind=False):
        """verts, faces (index lists), and either one uv per face corner or none, in which case it is laid out by box projection."""
        V = np.asarray(V, float).reshape(-1, 3)
        F = [list(f) for f in F]
        if wind:  # let Blender work out which way is out
            bm = bmesh.new(); vs = [bm.verts.new(v) for v in V]
            for f in F: bm.faces.new([vs[i] for i in f])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.faces.ensure_lookup_table(); bm.verts.index_update()
            for i, f in enumerate(bm.faces):
                g = [v.index for v in f.verts]
                if g != F[i] and uv is not None: look = dict(zip(F[i], uv[i])); uv[i] = [look[j] for j in g]
                F[i] = g
            bm.free()
        fn = np.zeros((len(F), 3))
        for i, f in enumerate(F):
            p = V[f]; q = np.roll(p, -1, 0); a = np.cross(p, q).sum(0); fn[i] = a
        area = np.linalg.norm(fn, axis=1, keepdims=True); un = fn / np.maximum(area, 1e-12)
        if normals is None:
            by = {}
            key = [tuple(k) for k in np.round(V, 5)]
            for i, f in enumerate(F):
                for j in f: by.setdefault(key[j], []).append(i)
            c = math.cos(math.radians(smooth)); normals = []
            for i, f in enumerate(F):
                row = []
                for j in f: near = [k for k in by[key[j]] if un[k] @ un[i] >= c]; n = fn[near].sum(0); l = np.linalg.norm(n); row.append(n / l if l > 1e-12 else un[i])
                normals.append(row)
        if uv is None and region not in ('paint', 'glass'):
            size = max(.04, float((V.max(0) - V.min(0)).max())); o = V.min(0); uv = []
            for i, f in enumerate(F): a = np.abs(un[i]); k = int(a.argmax()); I = [(2, 1), (0, 2), (0, 1)][k]; uv.append([((V[j][I[0]] - o[I[0]]) / size, (V[j][I[1]] - o[I[1]]) / size) for j in f])
        M = np.array(self.m); R = M[:3, :3]; W = V @ R.T + M[:3, 3]; t = srgb(tone); flip = np.linalg.det(R) < 0; RN = np.linalg.inv(R).T; out = self.nodes.setdefault('far' if self.far else self.at, [])
        for i, f in enumerate(F):
            if area[i] < 1e-10: continue
            n = np.asarray(normals[i]) @ RN.T; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); u = np.clip(np.asarray(uv[i] if uv is not None else [(0, 0)] * len(f), float), 0, 1); p = W[f]
            if flip: p, n, u = p[::-1], n[::-1], u[::-1]
            out.append((p, n, u, region, t))
            if not self.casts: self.free.add(id(p))

    def shell(self, s):
        bm = s.bm; bm.normal_update(); groups = {}
        for f in bm.faces: groups.setdefault((f[s.fl], f[s.own]), []).append(f)
        for (look, own), faces in groups.items():
            idx = {}; V = []; F = []; N = []; U = []
            for f in faces:
                row = []
                for v in f.verts:
                    if v not in idx: idx[v] = len(V); V.append(tuple(v.co))
                    row.append(idx[v])
                F.append(row); N.append([tuple(Vector(v[s.nl]).normalized()) for v in f.verts]); U.append([tuple(l[s.uv].uv) for l in f.loops])
            region, tone = s.looks[look]; flat = all(u == (0, 0) for r in U for u in r); self.raw(V, F, region, None if flat or own else U, tone, normals=None if own else N, smooth=50)
        bm.free()

    # ——— Pieces ———
    def box(self, x, y, z, w, h, d, region, r=.01, seg=2, tone='#ffffff', turn=None):
        """A box centred on (x, y, z) with bevelled edges."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, h, d), verts=bm.verts); r = min(r, min(w, h, d) * .49)
        if r > 0 and not self.far: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=r, segments=seg, profile=.5, affect='EDGES')
        self._bm(bm, region, tone, (Matrix.Translation((x, y, z)) @ (turn or Matrix())), 62 if not self.far else 30)

    def _bm(self, bm, region, tone, matrix=None, smooth=38):
        bm.verts.index_update(); V = [tuple(v.co) for v in bm.verts]; F = [[v.index for v in f.verts] for f in bm.faces]; bm.free()
        with self.within(matrix or Matrix()): self.raw(V, F, region, None, tone, smooth)

    def slab(self, poly, axis, at, thick, region, r=.008, seg=2, tone='#ffffff', smooth=40):
        """An outline pushed out along an axis, centred on `at`, with bevelled rims. Concave outlines are fine."""
        I = {'x': (2, 1, 0), 'z': (0, 1, 2), 'y': (0, 2, 1)}[axis]; bm = bmesh.new(); vs = []
        for p in poly: c = [0, 0, 0]; c[I[0]], c[I[1]], c[I[2]] = p[0], p[1], at - thick / 2; vs.append(bm.verts.new(c))
        f = bm.faces.new(vs); e = bmesh.ops.extrude_face_region(bm, geom=[f])['geom']; d = [0, 0, 0]; d[I[2]] = thick; bmesh.ops.translate(bm, vec=d, verts=[v for v in e if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        r = min(r, thick * .49)
        if r > 0 and not self.far:
            caps = [f for f in bm.faces if abs(f.normal[I[2]]) > .9]; bmesh.ops.bevel(bm, geom=list({e for f in caps for e in f.edges}), offset=r, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); self._bm(bm, region, tone, None, smooth)

    def tube(self, points, r, region, seg=10, rows=None, tone='#ffffff', cap=True, squash=1):
        rows = rows or max(1, (len(points) - 1) * (5 if len(points) > 2 else 1)); rows = max(len(points) - 1, round(rows * .5)) if self.far else rows; seg = self.seg(seg, 4 if seg > 4 else 3); C = curve(points, rows); n = len(C); R = r if callable(r) else (lambda t: r) if not isinstance(r, (list, tuple)) else (lambda t: float(np.interp(t, np.linspace(0, 1, len(r)), r)))
        T = [(C[min(i + 1, n - 1)] - C[max(i - 1, 0)]) for i in range(n)]; T = [t / max(1e-9, np.linalg.norm(t)) for t in T]; up = np.array((0, 1, 0)) if abs(T[0][1]) < .9 else np.array((0, 0, 1)); V = []; F = []; U = []
        for i in range(n):
            a = np.cross(up, T[i]); a /= np.linalg.norm(a); b = np.cross(T[i], a); up = b
            for k in range(seg): q = k / seg * TAU; V.append(C[i] + (a * math.cos(q) + b * math.sin(q) * squash) * R(i / (n - 1)))
        for i in range(n - 1):
            for k in range(seg): j = (k + 1) % seg; F.append((i * seg + k, i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k)); u, v = [(min(k, seg - k) * 2 / seg) for k in (k, k + 1)], [i / (n - 1), (i + 1) / (n - 1)]; U.append([(u[0], v[0]), (u[1], v[0]), (u[1], v[1]), (u[0], v[1])])
        if cap: F += [tuple(range(seg))[::-1], tuple((n - 1) * seg + k for k in range(seg))]; U += [[(.5 + .4 * math.cos(k / seg * TAU), .5 + .4 * math.sin(k / seg * TAU)) for k in range(seg)][::-1], [(.5 + .4 * math.cos(k / seg * TAU), .5 + .4 * math.sin(k / seg * TAU)) for k in range(seg)]]
        self.raw(V, F, region, U, tone, 50 if seg > 5 else 75)

    def lathe(self, profile, region, origin=(0, 0, 0), axis='y', seg=20, tone='#ffffff', smooth=38, face=False, repeat=8, sweep=TAU):
        """[radius, height] pairs turned round an axis. face=True lays the picture flat on it, as for a lamp or a dial."""
        seg = self.seg(seg); n = len(profile); V = []; F = []; U = []; R = max(p[0] for p in profile); L = np.cumsum([0] + [math.dist(a, b) for a, b in zip(profile, profile[1:])]); full = abs(sweep - TAU) < 1e-6; cols = seg if full else seg + 1
        for r, h in profile:
            for k in range(cols): a = k / seg * sweep; V.append({'y': (r * math.sin(a), h, r * math.cos(a)), 'z': (r * math.cos(a), r * math.sin(a), h), 'x': (h, r * math.cos(a), r * math.sin(a))}[axis])
        for i in range(n - 1):
            for k in range(seg):
                j = (k + 1) % cols; f = [i * cols + k, i * cols + j, (i + 1) * cols + j, (i + 1) * cols + k]
                if not face and region not in ('tyre', 'fins', 'seat', 'canvas'): w = None
                elif face: w = [(.5 + .5 * profile[i + (c > 1)][0] / R * math.cos((k + (c in (1, 2))) / seg * TAU), .5 + .5 * profile[i + (c > 1)][0] / R * math.sin((k + (c in (1, 2))) / seg * TAU)) for c in range(4)]
                else: a = (k * repeat / seg) % 1; b = a + repeat / seg; w = [(a, L[i] / L[-1]), (b, L[i] / L[-1]), (b, L[i + 1] / L[-1]), (a, L[i + 1] / L[-1])]
                if profile[i][0] < 1e-6: f, w = [f[0], f[2], f[3]], w and [w[0], w[2], w[3]]
                elif profile[i + 1][0] < 1e-6: f, w = f[:3], w and w[:3]
                F.append(f); U.append(w)
        with self.within(Matrix.Translation(origin)): self.raw(V, F, region, None if None in U else U, tone, smooth)

    def hull(self, stations, region, seg=20, rows=None, tone='#ffffff', axis='z', smooth=60, power=2.4):
        """A body swept along an axis: each station is (z, y, half width, half height[, power]). Good for tanks, seats and mudguards."""
        S = [tuple(s) + ((power,) if len(s) == 4 else ()) for s in stations]; rows = rows or (len(S) - 1) * 3; C = curve([s for s in S], max(len(S) - 1, rows // 3) if self.far else rows); seg = self.seg(seg, 6); V = []; F = []; U = []
        for z, y, w, h, p in C:
            w, h = max(w, .0008), max(h, .0008)
            for k in range(seg): a = k / seg * TAU; c, s = math.cos(a), math.sin(a); V.append((math.copysign(abs(c) ** (2 / p), c) * w, y + math.copysign(abs(s) ** (2 / p), s) * h, z))
        n = len(C)
        for i in range(n - 1):
            for k in range(seg): j = (k + 1) % seg; F.append((i * seg + k, i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k)); a = (k / seg + .25) % 1; b = a + 1 / seg; U.append([(a, i / (n - 1)), (b, i / (n - 1)), (b, (i + 1) / (n - 1)), (a, (i + 1) / (n - 1))])  # the seam is underneath
        e = len(F); F += [tuple(range(seg))[::-1], tuple((n - 1) * seg + k for k in range(seg))]
        if region == 'seat': U += [[(.5 + V[q][0], .5 + V[q][1] - C[0][1]) for q in f] for f in F[e:]]
        self.raw(V, F, region, U if region == 'seat' else None, tone, smooth, wind=C[-1][0] < C[0][0])

    def quad(self, a, b, c, d, region, tone='#ffffff'): self.raw([a, b, c, d], [(0, 1, 2, 3)], region, [[(0, 0), (1, 0), (1, 1), (0, 1)]], tone)

    # A square-section arc hugging a wheel: mudguards. Angles in degrees, 0 is forward, 90 is up.
    def guard(self, z, y, r, a0, a1, half, region='paint', tone='#ffffff', thick=.006, crown=.018, rows=16, seg=6, x=0, lip=.03):
        rows, seg = self.seg(rows, 6), self.seg(seg, 2); V = []; F = []; pr = [(-half, -lip)] + [(half * (2 * k / seg - 1), crown * (1 - (2 * k / seg - 1) ** 2)) for k in range(seg + 1)] + [(half, -lip)]; pr = pr + [(p[0] * (1 - thick / half), p[1] - thick) for p in pr[::-1]]; M = len(pr)
        for i in range(rows + 1):
            a = math.radians(a0 + (a1 - a0) * i / rows)
            for q, h in pr: V.append((x + q, y + math.sin(a) * (r + h), z + math.cos(a) * (r + h)))
        for i in range(rows):
            for k in range(M): j = (k + 1) % M; F.append((i * M + k, i * M + j, (i + 1) * M + j, (i + 1) * M + k))
        F += [tuple(range(M)), tuple(rows * M + k for k in range(M))[::-1]]; self.raw(V, F, region, None, tone, 45, wind=True)

    def tyre(self, x, y, z, r, half, rim, seg=36):
        """Turned round x: sidewall, shoulder, tread and back, with the tread picture running round it."""
        s = r - rim; pr = [(rim, -half * .74), (rim + s * .3, -half * .98), (rim + s * .62, -half), (r - s * .16, -half * .86), (r - s * .03, -half * .56), (r, -half * .2), (r, half * .2), (r - s * .03, half * .56), (r - s * .16, half * .86), (rim + s * .62, half), (rim + s * .3, half * .98), (rim, half * .74)]
        if self.far: pr = [(rim, -half * .8), (r * .97, -half * .9), (r, 0), (r * .97, half * .9), (rim, half * .8)]
        self.lathe(pr, 'tyre', (x, y, z), 'x', seg, smooth=55, repeat=4)

    # ——— Finishing ———
    def shade(self, dirt=.0, reach=.55, rays=28, ground=True):
        """Bakes how much sky each corner can see into the vertex colours, and a little road dust low down."""
        for group in ([n for n in self.nodes if n != 'far'], ['far']):
            polys = [f for n in group for f in self.nodes.get(n, [])]
            if not polys: continue
            V = [tuple(p) for f in polys for p in f[0]]; F = []; k = 0
            for f in polys:
                if id(f[0]) not in self.free: F.append(tuple(range(k, k + len(f[0]))))  # a mirror held away from the door leaves no smudge on it
                k += len(f[0])
            if ground: V += [(-9, -.002, -9), (-9, -.002, 9), (9, -.002, 9), (9, -.002, -9)]; F.append((k, k + 1, k + 2, k + 3))
            tree = BVHTree.FromPolygons(V, F); g = np.arange(rays) + .5; ph = np.arccos(1 - g / rays); th = np.pi * (1 + 5 ** .5) * g; D = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1); seen = {}
            for n in group:
                for i, (p, nn, u, region, t) in enumerate(self.nodes.get(n, [])):
                    c = []
                    for q, m in zip(p, nn):
                        key = (*np.round(q, 3), *np.round(m, 1))
                        if key not in seen:
                            a = np.array((0, 1, 0)) if abs(m[1]) < .9 else np.array((1, 0, 0)); s = np.cross(a, m); s /= np.linalg.norm(s); b = np.cross(m, s); o = Vector(q + m * .006); hit = 0
                            for d in D:
                                h = tree.ray_cast(o, Vector(s * d[0] + b * d[1] + m * d[2]), reach)
                                if h[3] is not None: hit += d[2] * (1 - (h[3] / reach) ** 1.5)
                            seen[key] = max(.16, 1 - hit / D[:, 2].sum() * 1.05)
                        k = seen[key]; e = dirt * max(0, 1 - q[1] / .55) ** 1.5 if region == 'paint' else 0; c.append([t[j] * k * (1 - e) + e * k * (.23, .17, .11)[j] for j in range(3)])
                    self.nodes[n][i] = (p, nn, u, region, c)

    def finish(self, regions, size, materials, collection):
        """Makes real Blender objects: one mesh per node, with UVs, vertex colours, custom normals and material slots."""
        root = bpy.data.objects.new(self.name, None); collection.objects.link(root); made = {}; stats = {}
        for node, polys in self.nodes.items():
            pivot = np.array(self.pivots[node][0]); idx = {}; V = []; F = []; N = []; U = []; C = []; mats = []; slot = []; seen = set()
            for p, n, u, region, c in polys:
                mat, _, reg = region.partition(':'); mat, reg = (mat, reg or None) if mat in materials else ('sheet', mat)
                if node == 'far' and mat == 'glass': mat, reg = 'sheet', 'frame'
                if mat not in mats: mats.append(mat)
                slot.append(mats.index(mat)); row = []
                for q in p - pivot: key = tuple(np.round((q[0], -q[2], q[1]), 5)); row.append(idx.setdefault(key, len(V))); V.append(key) if idx[key] == len(V) else None
                if len(set(row)) < 3 or (mat, frozenset(row)) in seen: slot.pop(); continue
                seen.add((mat, frozenset(row)))
                keep = [i for i in range(len(row)) if row[i] != row[i - 1]]; F.append([row[i] for i in keep]); N += [(n[i][0], -n[i][2], n[i][1]) for i in keep]; C += [c[i] for i in keep]
                if reg: x, y, w, h = regions[reg]; e = .035; U += [((x + w * (e + u[i][0] * (1 - 2 * e))) / size, 1 - (y + h * (e + (1 - u[i][1]) * (1 - 2 * e))) / size) for i in keep]
                else: U += [(0, 0)] * len(keep)
            me = bpy.data.meshes.new(f'{self.name}_{node}'); me.from_pydata(V, [], F)
            if len(me.loops) != len(U): raise RuntimeError(f'{self.name} {node}: a face was lost')
            me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array(U, 'float32').ravel()); a = me.color_attributes.new('Shade', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.hstack([np.array(C, 'float32'), np.ones((len(C), 1), 'float32')]).ravel()); me.color_attributes.active_color = a
            for k in mats: me.materials.append(materials[k])
            me.polygons.foreach_set('material_index', slot); me.polygons.foreach_set('use_smooth', [True] * len(F)); me.update(); me.normals_split_custom_set(N)
            ob = bpy.data.objects.new(node, me); collection.objects.link(ob); made[node] = ob; stats[node] = sum(len(f) - 2 for f in F)
        for node, ob in made.items():
            p, parent = self.pivots[node]; q = self.pivots[parent][0] if parent in made else (0, 0, 0); ob.parent = made.get(parent) or root; ob.location = (p[0] - q[0], -(p[2] - q[2]), p[1] - q[1])
        for node, (source, p, parent, turned) in self.copies.items():  # the same wheel, turned to face the other way
            e = bpy.data.objects.new(node, None); o = bpy.data.objects.new(f'{node}_mesh', made[source].data); q = self.pivots[parent][0] if parent in made else (0, 0, 0)
            for ob in (e, o): collection.objects.link(ob)
            e.parent = made.get(parent) or root; e.location = (p[0] - q[0], -(p[2] - q[2]), p[1] - q[1]); o.parent = e; o.rotation_euler = (0, 0, math.pi if turned else 0)
        for node, (p, parent) in self.pivots.items():
            if node not in made and node != 'body': e = bpy.data.objects.new(node, None); collection.objects.link(e); e.parent = root; e.location = (p[0], -p[2], p[1])
        return root, stats


class _Back:
    def __init__(self, model, old): self.model, self.old = model, old
    def __enter__(self): return self.model
    def __exit__(self, *_): self.model.m = self.old


def skin(m, grid, region, thick=.01, tone='#ffffff', smooth=50, inside=None):
    """A thin panel through a grid of points, with a front, a back and closed edges."""
    G = np.array(grid, float)
    if m.far: G = G[np.unique(np.linspace(0, len(G) - 1, max(3, len(G) // 2)).astype(int))][:, np.unique(np.linspace(0, G.shape[1] - 1, max(3, G.shape[1] // 2)).astype(int))]
    a, b = G.shape[:2]; du = np.gradient(G, axis=0); dv = np.gradient(G, axis=1); n = np.cross(dv, du); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9); B = G - n * thick; id_ = lambda i, j: i * b + j
    F = [(id_(i, j), id_(i, j + 1), id_(i + 1, j + 1), id_(i + 1, j)) for i in range(a - 1) for j in range(b - 1)]; U = [[(q % b / (b - 1), 1 - q // b / (a - 1)) for q in f] for f in F]
    m.raw(G.reshape(-1, 3), F, region, U, tone, smooth); m.raw(B.reshape(-1, 3), [f[::-1] for f in F], inside or region, [u[::-1] for u in U], tone, smooth)
    rim = [(i, 0) for i in range(a)] + [(a - 1, j) for j in range(1, b)] + [(i, b - 1) for i in range(a - 2, -1, -1)] + [(0, j) for j in range(b - 2, 0, -1)]; k = len(rim); V = [G[r] for r in rim] + [B[r] for r in rim]
    m.raw(V, [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)], region, None, tone, 30)
