"""Rows of real book spines for shelves, from the free Decorative Book Set (Poly Haven, CC0).

The set is 88 books and 112,000 triangles, far too much for ten shelves. Here every book becomes a plain box with a picture of
its own spine on the front, taken from the set. Six rows of about 0.42 m come out, facing +z, standing on the floor.
    python scripts/blender/books.py <folder with set.blend and textures/> <output folder>
"""
import json, os, struct, sys
import bpy, numpy as np
from mathutils import Vector
from PIL import Image

SRC, OUT = sys.argv[-2:]; W, H, SPAN, TALL = 2048, 1024, 1.27, .3175  # two lines of spines, each SPAN metres wide and TALL high
bpy.ops.wm.open_mainfile(filepath=os.path.join(SRC, 'set.blend'), use_scripts=False); bpy.ops.file.find_missing_files(directory=os.path.join(SRC, 'textures')); s = bpy.context.scene
books = []
for o in list(s.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o); continue
    c = [o.matrix_world @ Vector(v) for v in o.bound_box]; books.append((min(p.x for p in c), max(p.x for p in c), max(0, min(p.z for p in c)), max(p.z for p in c)))
books.sort(); s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = False; s.view_settings.view_transform = 'Standard'; s.view_layers[0].use_pass_diffuse_color = True
s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); s.render.resolution_x = W; s.render.resolution_y = H // 2; s.render.resolution_percentage = 100; s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = SPAN; cam.rotation_euler = (np.pi / 2, 0, 0)
sheet = np.zeros((H, W, 3), 'u1'); sheet[:] = (120, 100, 78); half = (books[0][0] + books[-1][1]) / 2; line = [[b for b in books if (b[0] + b[1]) / 2 < half], [b for b in books if (b[0] + b[1]) / 2 >= half]]; starts = [l[0][0] - .004 for l in line]
for i in (0, 1):
    cam.location = (starts[i] + SPAN / 2, -3, TALL / 2 - .004); s.render.filepath = f'/tmp/_books{i}.png'; bpy.ops.render.render(write_still=True); a = np.asarray(Image.open(s.render.filepath)).astype('f4'); k = a[..., 3:] / 255; y = i * (H // 2); sheet[y:y + H // 2] = (a[..., :3] * k + np.array([226, 214, 190]) * (1 - k)).astype('u1')
sheet[:6, :] = (222, 210, 184)  # what the tops show: the edges of pages
rows = []
for i, l in enumerate(line):
    third = [[], [], []]
    for b in l: third[min(2, int((b[0] - starts[i]) / (l[-1][1] - starts[i]) * 3))].append(b)
    rows += [(i, t) for t in third]
P, N, U, I, parts = [], [], [], [], []
def quad(p, n, uv):
    k = len(P) - base; P.extend(p); N.extend([n] * 4); U.extend(uv); I.extend([k, k + 1, k + 2, k, k + 2, k + 3])
for i, t in rows:
    base = len(P); first = len(I); mid = (t[0][0] + t[-1][1]) / 2; r = np.random.default_rng(len(parts))
    for x0, x1, z0, z1 in t:
        a, b = x0 - mid, x1 - mid; f = .1 - r.random() * .012; h = z1 - max(z0, 0); u0, u1 = (x0 - starts[i]) / SPAN, (x1 - starts[i]) / SPAN; top = 1 - .004 / TALL; v = lambda z: (i * .5) + (1 - (z + .004) / TALL) * .5; v0, v1 = v(0), v(z1); e = .15 * (u1 - u0)
        quad([(a, 0, f), (b, 0, f), (b, h, f), (a, h, f)], (0, 0, 1), [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
        quad([(b, 0, f), (b, 0, -.09), (b, h, -.09), (b, h, f)], (1, 0, 0), [(u1 - e, v0), (u1 - e, v0), (u1 - e, v1), (u1 - e, v1)]); quad([(a, 0, -.09), (a, 0, f), (a, h, f), (a, h, -.09)], (-1, 0, 0), [(u0 + e, v0), (u0 + e, v0), (u0 + e, v1), (u0 + e, v1)])
        quad([(a, h, f), (b, h, f), (b, h, -.09), (a, h, -.09)], (0, 1, 0), [(u0, .004)] * 4)
    parts.append((base, len(P), first, len(I), round(t[-1][1] - t[0][0], 3)))
P, N, U, I = np.array(P, '<f4'), np.array(N), np.array(U), np.array(I, '<u2'); blob = bytearray(); views, acc = [], []
def put(b, target, stride=None): 
    while len(blob) % 4: blob.append(0)
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b), 'target': target, **({'byteStride': stride} if stride else {})}); blob.extend(b); return len(views) - 1
n4 = np.zeros((len(N), 4), 'i1'); n4[:, :3] = N * 127; vp, vn, vu, vi = put(P.tobytes(), 34962), put(n4.tobytes(), 34962, 4), put(np.round(np.clip(U, 0, 1) * 65535).astype('<u2').tobytes(), 34962), put(I.tobytes(), 34963); meshes, nodes = [], []
for j, (a, b, c, d, w) in enumerate(parts):
    k = len(acc); acc += [{'bufferView': vp, 'byteOffset': a * 12, 'componentType': 5126, 'count': b - a, 'type': 'VEC3', 'min': P[a:b].min(0).tolist(), 'max': P[a:b].max(0).tolist()}, {'bufferView': vn, 'byteOffset': a * 4, 'componentType': 5120, 'normalized': True, 'count': b - a, 'type': 'VEC3'}, {'bufferView': vu, 'byteOffset': a * 4, 'componentType': 5123, 'normalized': True, 'count': b - a, 'type': 'VEC2'}, {'bufferView': vi, 'byteOffset': c * 2, 'componentType': 5123, 'count': d - c, 'type': 'SCALAR'}]
    meshes.append({'name': f'row_{j}', 'primitives': [{'attributes': {'POSITION': k, 'NORMAL': k + 1, 'TEXCOORD_0': k + 2}, 'indices': k + 3, 'material': 0}]}); nodes.append({'name': f'row_{j}', 'mesh': j})
os.makedirs(OUT, exist_ok=True); made = {}
for lite, px in ((False, W), (True, W // 2)):
    name = 'books-lite' if lite else 'books'; pic = f'{name}_colour_v001.webp'; Image.fromarray(sheet).resize((px, px // 2), Image.LANCZOS).save(f'{OUT}/{pic}', quality=76, method=6)
    g = {'asset': {'version': '2.0', 'generator': 'scripts/blender/books.py', 'copyright': 'James Ray Cock, CC0 1.0, polyhaven.com/a/decorative_book_set_01'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}], 'images': [{'uri': pic, 'mimeType': 'image/webp'}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'textures': [{'source': 0, 'sampler': 0}], 'materials': [{'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .72}}]}
    while len(blob) % 4: blob.append(0)
    g['buffers'][0]['byteLength'] = len(blob); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); data = struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + blob; open(f'{OUT}/{name}_v001.glb', 'wb').write(data)
    made['lite' if lite else 'full'] = {'path': f'interiors/{name}_v001.glb', 'bytes': len(data), 'pictures': os.path.getsize(f'{OUT}/{pic}'), 'triangles': len(I) // 3, 'size': [parts[0][4], round(float(P[:, 1].max()), 3), .19], 'dependencies': [f'interiors/{pic}']}
f = f'{OUT}/made.json'; m = json.load(open(f)) if os.path.exists(f) else {}; m['books'] = made; json.dump(m, open(f, 'w')); print('rows', [p[4] for p in parts], made['full']['bytes'], made['full']['pictures'], made['full']['triangles'])
