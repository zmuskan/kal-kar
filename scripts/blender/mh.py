"""Reads the CC0 MakeHuman data that the people of Kal Kar are made from.

MPFB is a clone of https://github.com/makehumancommunity/mpfb2 (data only, no code is used).
PACKS is the unpacked npm package ara3d-data, which carries the CC0 hair, clothes and skin textures.
Every position is in metres, Y up, facing +Z, with the ground at y = 0 for the average body.
"""
import gzip, json, os, struct
import numpy as np

MPFB = os.environ.get('MPFB', '/home/user/makehumancommunity/mpfb2') + '/src/mpfb/data/'
PACKS = os.environ.get('MHPACKS', '/tmp/bl/src/ara3d-data/package') + '/assets/'
N = 19158  # body, helpers (tights, skirt, hair, eyes, teeth) and joint cubes


def base():
    """Vertices, texture coordinates, faces, face texture indices and the group of every face."""
    v, vt, faces, uvs, groups, g = [], [], [], [], [], ''
    for line in open(MPFB + '3dobjs/base.obj'):
        p = line.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f':
            c = [q.split('/') for q in p[1:]]
            faces.append([int(q[0]) - 1 for q in c]); uvs.append([int(q[1]) - 1 for q in c]); groups.append(g)
    return np.array(v, np.float64), np.array(vt, np.float64), faces, uvs, groups


def target(name):
    """One shape target as a full array of offsets, in the file's own units."""
    d = np.zeros((N, 3))
    for line in gzip.open(MPFB + 'targets/' + name + '.target.gz', 'rt'):
        if line[:1] in '#"\n': continue
        p = line.split()
        if len(p) >= 4 and int(p[0]) < N: d[int(p[0])] = [float(x) for x in p[1:4]]
    return d


def both(name):
    """A target that exists once for the left and once for the right."""
    return target(name.replace('*', 'l')) + target(name.replace('*', 'r'))


def weights(): return json.load(open(MPFB + 'rigs/standard/weights.default.json'))['weights']


def pack(name):
    b = gzip.decompress(open(PACKS + name, 'rb').read()); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); o = 8 + n; o += -o % 4; out = {}
    for a in h['arrays']: out[a['name']] = np.frombuffer(b, np.dtype(a['type'].replace('Array', '').lower()), a['length'], o + a['offset'])
    return h['meta'], out


def unpack_faces(r):
    s = r['faceSizes'].astype(int); at = np.concatenate([[0], np.cumsum(s)]); return [r['faceVerts'][a:b].tolist() for a, b in zip(at, at[1:])], [r['faceUVs'][a:b].tolist() for a, b in zip(at, at[1:])]
