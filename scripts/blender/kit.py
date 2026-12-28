"""What every people script shares: the skeleton, skin weights, and turning arrays into Blender meshes and GLB files."""
import json, os
import bpy, numpy as np
import mh

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.environ.get('KK_EXPORTS', os.path.join(ROOT, 'assets', 'exports')); SOURCE = os.path.join(ROOT, 'assets', 'blender')

# The game's skeleton. Each bone starts at a MakeHuman joint and takes in the weights of several MakeHuman bones.
FING = ['thumb', 'index', 'middle', 'ring', 'little']
BONES = [('hips', None, 'hips'), ('spine', 'hips', 'spine04____head'), ('chest', 'spine', 'spine02____head'), ('neck', 'chest', 'neck01____head'), ('head', 'neck', 'head____head')]
TAKES = {'root': 'hips', 'pelvis.L': 'hips', 'pelvis.R': 'hips', 'spine05': 'hips', 'spine04': 'spine', 'spine03': 'spine', 'spine02': 'chest', 'spine01': 'chest', 'breast.L': 'chest', 'breast.R': 'chest', 'neck01': 'neck', 'neck02': 'neck', 'neck03': 'neck', 'head': 'head'}
for s, L in (('L', '.L'), ('R', '.R')):
    BONES += [(f'clav{s}', 'chest', f'clavicle{L}____head'), (f'arm{s}', 'chest', f'upperarm01{L}____head'), (f'fore{s}', f'arm{s}', f'lowerarm01{L}____head'), (f'hand{s}', f'fore{s}', f'wrist{L}____head'),
              (f'leg{s}', 'hips', f'upperleg01{L}____head'), (f'shin{s}', f'leg{s}', f'lowerleg01{L}____head'), (f'foot{s}', f'shin{s}', f'foot{L}____head'), (f'toe{s}', f'foot{s}', f'toe3-1{L}____head')]
    TAKES |= {f'clavicle{L}': f'clav{s}', f'shoulder01{L}': f'clav{s}', f'upperarm01{L}': f'arm{s}', f'upperarm02{L}': f'arm{s}', f'lowerarm01{L}': f'fore{s}', f'lowerarm02{L}': f'fore{s}', f'wrist{L}': f'hand{s}',
              f'upperleg01{L}': f'leg{s}', f'upperleg02{L}': f'leg{s}', f'lowerleg01{L}': f'shin{s}', f'lowerleg02{L}': f'shin{s}', f'foot{L}': f'foot{s}'}
    for i, n in enumerate(FING):
        for j in range(3): BONES.append((f'{n}{j + 1}{s}', f'{n}{j}{s}' if j else f'hand{s}', f'finger{i + 1}-{j + 1}{L}____head')); TAKES[f'finger{i + 1}-{j + 1}{L}'] = f'{n}{j + 1}{s}'
        if i: TAKES[f'metacarpal{i}{L}'] = f'hand{s}'
        for j in range(3): TAKES[f'toe{i + 1}-{j + 1}{L}'] = f'toe{s}'
NAMES = [b[0] for b in BONES]; AT = {n: i for i, n in enumerate(NAMES)}


class Human:
    """The average body in metres, with everything the other scripts measure from."""
    def __init__(self):
        import shapes
        v, self.vt, self.faces, self.uvs, self.groups = mh.base(); raw = v + shapes.base(); self.low = raw[:13380, 1].min(); self.P = (raw - [0, self.low, 0]) / 10
        meta, _ = mh.pack('base.pack'); self.joints = {k: v for k, v in meta['joints'].items()}
        # Hips: between the two leg joints, so that the game's leg bones start level with it.
        self.joints['hips'] = self.joints['upperleg01.L____head'] + self.joints['upperleg01.R____head']
        eye = raw[self.joints['eye.L____head']].mean(0)
        self.shapes = {k: d / 10 for k, d in shapes.shapes(raw, eye).items()}
        W = np.zeros((mh.N, len(NAMES)))
        for bone, pairs in mh.weights().items():
            to = AT[TAKES.get(bone, 'head')]
            for i, w in pairs: W[i, to] += w
        W[W.sum(1) == 0, AT['hips']] = 1; self.W = W / W.sum(1, keepdims=True)

    def joint(self, name, P=None): return (self.P if P is None else P)[self.joints[name]].mean(0)


def four(W):
    """Keeps the four strongest bones of every vertex, which is what the game can use."""
    W = W.copy(); drop = np.argsort(W, 1)[:, :-4]; np.put_along_axis(W, drop, 0, 1); W[W < .01] = 0; return W / W.sum(1, keepdims=True)


up = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)  # Blender has Z up


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, image=None, normal=None, alpha=False, colour=(1, 1, 1, 1), rough=.7, metal=0, double=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; s = n['Principled BSDF']; s.inputs['Base Color'].default_value = colour; s.inputs['Roughness'].default_value = rough; s.inputs['Metallic'].default_value = metal; m.use_backface_culling = not double
    if image:
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(image, check_existing=True); m.node_tree.links.new(t.outputs['Color'], s.inputs['Base Color'])
        if alpha: m.node_tree.links.new(t.outputs['Alpha'], s.inputs['Alpha'])
    if normal:
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(normal, check_existing=True); t.image.colorspace_settings.name = 'Non-Color'; k = n.new('ShaderNodeNormalMap'); m.node_tree.links.new(t.outputs['Color'], k.inputs['Color']); m.node_tree.links.new(k.outputs['Normal'], s.inputs['Normal'])
    return m


def mesh(name, P, faces, uv=None, face_uv=None, mats=(), face_mat=None):
    me = bpy.data.meshes.new(name); me.from_pydata(up(P).tolist(), [], faces); me.update()
    for m in mats: me.materials.append(m)
    if face_mat is not None: me.polygons.foreach_set('material_index', face_mat)
    if uv is not None: L = me.uv_layers.new(name='UV'); L.data.foreach_set('uv', np.asarray(uv)[np.concatenate(face_uv).astype(int)].astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth', [True] * len(faces)); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o


def attribute(o, name, values):
    v = np.asarray(values, np.float32); kind = 'FLOAT' if v.ndim == 1 else 'FLOAT_VECTOR'; a = o.data.attributes.new(name, kind, 'POINT'); a.data.foreach_set('value' if v.ndim == 1 else 'vector', v.ravel())


def armature(h):
    a = bpy.data.armatures.new('Skeleton'); o = bpy.data.objects.new('Skeleton', a); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); at = {n: h.joint(j) for n, _, j in BONES}
    for n, p, j in BONES:
        b = a.edit_bones.new(n); b.head = up(at[n][None])[0]; kids = [m for m, q, _ in BONES if q == n]; key = {'hips': 'spine', 'chest': 'neck', 'handL': 'middle1L', 'handR': 'middle1R'}.get(n, kids[0] if kids else None)
        tail = at[key] if key else at[n] + (at[n] - at[p]) * (.8 if n != 'head' else 2)
        b.tail = up(tail[None])[0]
        if p: b.parent = a.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT'); return o


def skin(o, W, arm):
    W = four(W); groups = [o.vertex_groups.new(name=n) for n in NAMES]
    for j, g in enumerate(groups):
        for i in np.nonzero(W[:, j])[0]: g.add([int(i)], float(W[i, j]), 'REPLACE')
    o.parent = arm; o.modifiers.new('Skeleton', 'ARMATURE').object = arm


def shape_keys(o, P, shapes, least=.0002):
    o.shape_key_add(name='Basis')
    for n, d in shapes.items():
        k = o.shape_key_add(name=n); d = np.where(np.abs(d).max(1, keepdims=True) > least, d, 0); k.data.foreach_set('co', up(P + d).astype(np.float32).ravel())


def save(name, folder):
    """Keeps the .blend and writes the GLB that scripts/assets/pack.js makes the game's file from."""
    os.makedirs(OUT, exist_ok=True); os.makedirs(os.path.join(SOURCE, folder), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SOURCE, folder, name + '.blend'), compress=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', export_yup=True, export_attributes=True, export_extras=True, export_morph=True, export_morph_normal=False, export_try_sparse_sk=True, export_normals=True, export_tangents=False, export_animations=False, export_skins=True, export_all_influences=False, export_image_format='NONE' if os.environ.get('KK_NOIMG', '1') == '1' else 'AUTO')
    print('saved', name, os.path.getsize(os.path.join(OUT, name + '.glb')))
