"""Makes an exported .glb smaller without any decoder: whole-number normals, UVs and colours, and shared pictures kept outside the file.

Positions stay as floats, so nothing moves. Normals use KHR_mesh_quantization, which Three.js reads natively.
"""
import json
import struct
import numpy as np

KIND = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def pack(path, pictures):
    data = open(path, 'rb').read(); n = struct.unpack('<I', data[12:16])[0]; g = json.loads(data[20:20 + n]); bin_ = data[28 + n:]; views = g['bufferViews']; out = bytearray(); new = []; tris = 0
    def read(i): a = g['accessors'][i]; v = views[a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); w = WIDE[a['type']]; t = KIND[a['componentType']]; assert not v.get('byteStride'); return np.frombuffer(bin_, '<' + t, a['count'] * w, o).reshape(a['count'], w)
    def write(b, target): 
        while len(out) % 4: out.append(0)
        new.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(b), 'target': target}); out.extend(b); return len(new) - 1
    done = set()
    for mesh in g.get('meshes', []):
        for p in mesh['primitives']:
            for k, i in p['attributes'].items():
                if i in done: continue
                done.add(i); a = g['accessors'][i]; v = read(i)
                if k == 'NORMAL': b = np.zeros((len(v), 4), 'i1'); b[:, :3] = np.round(v * 127); a.update(componentType=5120, normalized=True, bufferView=write(b.tobytes(), 34962)); new[-1]['byteStride'] = 4
                elif k == 'TEXCOORD_0': a.update(componentType=5123, normalized=True, bufferView=write(np.round(np.clip(v, 0, 1) * 65535).astype('<u2').tobytes(), 34962))
                elif k == 'COLOR_0': f = v / (np.iinfo(v.dtype).max if v.dtype.kind == 'u' else 1); b = np.full((len(v), 4), 255, 'u1'); b[:, :3] = np.round(np.clip(f[:, :3], 0, 1) * 255); a.update(componentType=5121, normalized=True, type='VEC4', bufferView=write(b.tobytes(), 34962))
                else: a['bufferView'] = write(v.tobytes(), 34962)
                a.pop('byteOffset', None)
                if k != 'POSITION': a.pop('min', None); a.pop('max', None)
            i = p['indices']; a = g['accessors'][i]; v = read(i); tris += len(v) // 3
            if i not in done: done.add(i); small = v.max() < 65535; a.update(componentType=5123 if small else 5125, bufferView=write(v.astype('<u2' if small else '<u4').tobytes(), 34963)); a.pop('byteOffset', None)
    for im in g.get('images', []): key = next(k for k in pictures if k in im['name']); im.clear(); im.update(uri=pictures[key], mimeType='image/webp')
    g['bufferViews'] = new; g['buffers'] = [{'byteLength': len(out)}]; 
    for k in ('extensionsUsed', 'extensionsRequired'): g[k] = sorted({*g.get(k, []), 'KHR_mesh_quantization'})
    while len(out) % 4: out.append(0)
    g['buffers'][0]['byteLength'] = len(out); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + out)
    return {'triangles': tris, 'bytes': 28 + len(j) + len(out), 'materials': [m['name'] for m in g.get('materials', [])], 'meshes': len(g.get('meshes', []))}
