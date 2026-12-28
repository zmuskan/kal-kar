"""Things fitted to a person: hair, clothes, shoes, brows, lashes, eyes and teeth.

Every vertex remembers three body vertices, how much it follows each, and how far it stands off them. The game uses that to
fit the same piece to any body, so one shirt follows every slider.
"""
import json, numpy as np
import kit, mh

SCALE = [[5399, 11998], [791, 881], [962, 5320]]


def spans(P, scale=SCALE): return np.array([abs(P[a][i] - P[b][i]) for i, (a, b) in enumerate(scale)])


def from_makehuman(h, file):
    """A MakeHuman piece as (positions, faces, uv, face_uv, refs, weights, offsets in metres on the average body, hidden body vertices)."""
    meta, r = mh.pack(file); refs = r['refs'].reshape(-1, 3).astype(int); w = r['weights'].reshape(-1, 3).astype(float); off = r['offsets'].reshape(-1, 3).astype(float); sc = meta.get('scale') or [None] * 3
    k = np.array([abs(h.P[s[0]][i] - h.P[s[1]][i]) * 10 / s[2] if s else 1 for i, s in enumerate(sc)]); off = off * k / 10
    F, U = mh.unpack_faces(r); return dict(P=(h.P[refs] * w[..., None]).sum(1) + off, faces=F, uv=r['uvs'].reshape(-1, 2), face_uv=U, refs=refs, w=w, off=off, scale=[s[:2] if s else SCALE[i] for i, s in enumerate(sc)], hides=r['deleteVerts'].tolist(), meta=meta)


def surface(h, helpers=('body',)):
    """Triangles of the body (and any helper surfaces named) to bind new pieces to."""
    T = []
    for f, g in zip(h.faces, h.groups):
        if g in helpers: T += [[f[0], f[i], f[i + 1]] for i in range(1, len(f) - 1)]
    return np.array(T)


def bind(h, P, tris, near=48):
    """The closest point on the surface for every vertex, as three body vertices and their shares, and the way out from there."""
    from scipy.spatial import cKDTree
    A, B, C = (h.P[tris[:, i]] for i in range(3)); tree = cKDTree((A + B + C) / 3); _, idx = tree.query(P, k=min(near, len(tris))); best = np.full(len(P), 1e9); refs = np.zeros((len(P), 3), int); w = np.zeros((len(P), 3))
    for j in range(idx.shape[1]):
        t = idx[:, j]; a, b, c = A[t], B[t], C[t]; ab, ac, ap = b - a, c - a, P - a; d00 = (ab * ab).sum(1); d01 = (ab * ac).sum(1); d11 = (ac * ac).sum(1); d20 = (ap * ab).sum(1); d21 = (ap * ac).sum(1); den = np.maximum(d00 * d11 - d01 ** 2, 1e-16)
        v = (d11 * d20 - d01 * d21) / den; u = (d00 * d21 - d01 * d20) / den; q = np.clip(np.stack([1 - v - u, v, u], 1), 0, 1); q /= q.sum(1, keepdims=True); p = a * q[:, :1] + b * q[:, 1:2] + c * q[:, 2:]; d = ((P - p) ** 2).sum(1); m = d < best; best[m] = d[m]; refs[m] = tris[t[m]]; w[m] = q[m]
    return refs, w, P - (h.P[refs] * w[..., None]).sum(1)


def build(h, arm, name, piece, mats, face_mat=None, weights=None):
    """One fitted piece as a Blender object, carrying its fitting data."""
    o = kit.mesh(name, piece['P'], piece['faces'], piece['uv'], piece['face_uv'], mats, face_mat)
    kit.attribute(o, '_REF', piece['refs']); kit.attribute(o, '_WGT', piece['w']); kit.attribute(o, '_OFF', piece['off'])
    W = weights if weights is not None else (h.W[piece['refs']] * piece['w'][..., None]).sum(1); W = np.maximum(W, 0); kit.skin(o, W / W.sum(1, keepdims=True), arm)
    o['fit'] = json.dumps({'scale': piece.get('scale', SCALE), 'hides': [int(i) for i in piece.get('hides', [])]}); return o


def rigid(h, n, bone):
    W = np.zeros((n, len(kit.NAMES))); W[:, kit.AT[bone]] = 1; return W
