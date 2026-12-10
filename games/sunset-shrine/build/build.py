# 落日神殿 资产构建脚本（vitrine-blender 管线）
# 运行: blender -b --factory-startup --python-exit-code 1 --python build.py -- --out ../assets --seed 7
import argparse, math, random, sys
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument('--out', required=True)
ap.add_argument('--seed', type=int, default=7)
args = ap.parse_args(argv)

bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(args.seed)
np_rng = np.random.default_rng(args.seed)
OUT = args.out

# ---------- 材质 ----------
def new_mat(name, color, rough=0.9, metal=0.0, tex=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1.0)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if tex:
        img = bpy.data.images.load(tex)
        t = m.node_tree.nodes.new('ShaderNodeTexImage')
        t.image = img
        m.node_tree.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
    return m

TEX_DIR = OUT  # 纹理与 GLB 同目录
def tex_path(n): return f'{TEX_DIR}/{n}.png'

import os
os.makedirs(OUT, exist_ok=True)

# ---------- 纹理（numpy 程序化，小图 PNG，先于材质生成） ----------
import zlib, struct
def save_png(arr01, path):
    a = (np.clip(arr01, 0, 1) * 255).astype(np.uint8)
    h, w, c = a.shape
    raw = b''.join(b'\x00' + a[i].tobytes() for i in range(h))
    def chunk(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 2 if c == 3 else 6, 0, 0, 0)
    with open(path, 'wb') as fh:
        fh.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(raw, 6)) + chunk(b'IEND', b''))

def fbm(w, h, seed, octaves=4):
    out = np.zeros((h, w))
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        f = 8 * 2 ** o
        r = np.random.default_rng(seed + o)
        g = r.random((f + 1, f + 1))
        img = np.kron(g, np.ones((w // f + 1, h // f + 1)))[:h, :w]
        img = blur2d(img, 9)  # 平滑块状上采样
        out += img * amp; tot += amp; amp *= 0.5
    return out / tot

def blur2d(img, k):
    return _blur(_blur(img, k, 0), k, 1)

def _blur(img, k, ax):
    ker = np.ones(k) / k
    if ax == 0:
        pad = np.pad(img, [(k // 2, k // 2), (0, 0)], mode='wrap')
        return np.stack([np.convolve(pad[:, j], ker, 'valid') for j in range(img.shape[1])], axis=1)
    pad = np.pad(img, [(0, 0), (k // 2, k // 2)], mode='wrap')
    return np.stack([np.convolve(pad[i], ker, 'valid') for i in range(img.shape[0])])

w = h = 512
dune = fbm(w, h, args.seed + 1)
ripples = np.sin((np.linspace(0, 40, w))[None, :] + dune * 6.0) * 0.5 + 0.5
base = np.array([0.86, 0.66, 0.44])
sand = base[None, None, :] * (0.85 + 0.15 * dune[:, :, None]) * (0.92 + 0.08 * ripples[:, :, None])
save_png(sand, tex_path('sand'))
stone_n = fbm(w, h, args.seed + 2, 3)
blocks = (np.sin(np.linspace(0, 44, w))[None, :] ** 2 * 0.02)
sb = np.array([0.84, 0.75, 0.61])
stone = sb[None, None, :] * (0.90 + 0.10 * stone_n[:, :, None]) + blocks[:, :, None] * 0.05
save_png(stone, tex_path('stone'))

MAT_SAND = new_mat('Mat_Sand', (0.82, 0.62, 0.40), 0.95, tex=tex_path('sand'))
MAT_STONE = new_mat('Mat_Sandstone', (0.76, 0.66, 0.52), 0.88, tex=tex_path('stone'))
MAT_BRONZE = new_mat('Mat_Bronze', (0.55, 0.40, 0.20), 0.38, 0.92)
MAT_TRUNK = new_mat('Mat_PalmTrunk', (0.42, 0.30, 0.20), 0.9)
MAT_FROND = new_mat('Mat_Frond', (0.16, 0.34, 0.12), 0.85)
MAT_DARK = new_mat('Mat_DoorDark', (0.02, 0.015, 0.01), 1.0)

# ---------- 网格工具 ----------
def finish(bm, name, mat, closed=True, smooth=False):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-6, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    bad = {'non-manifold': sum(not e.is_manifold and not e.is_boundary for e in bm.edges),
           'zero-area': sum(f.calc_area() < 1e-10 for f in bm.faces)}
    if closed:
        bad['open-boundary'] = sum(e.is_boundary for e in bm.edges)
    problems = ['%d %s' % (n, k) for k, n in bad.items() if n]
    if problems:
        raise RuntimeError('%s: %s' % (name, ', '.join(problems)))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    if smooth:
        mesh.shade_smooth()
    return obj

def box(bm, cx, cy, cz, sx, sy, sz):
    b = bm
    vs = []
    for dx in (-1, 1):
        for dy in (-1, 1):
            for dz in (-1, 1):
                vs.append(b.verts.new((cx + dx * sx / 2, cy + dy * sy / 2, cz + dz * sz / 2)))
    v = lambda i: vs[i]
    # 底/顶/四侧，注意绕向由 recalc 修正
    quad = lambda a, b_, c, d: b.faces.new((v(a), v(b_), v(c), v(d)))
    quad(0, 1, 3, 2); quad(4, 6, 7, 5)
    quad(0, 4, 5, 1); quad(2, 3, 7, 6)
    quad(0, 2, 6, 4); quad(1, 5, 7, 3)

def box_obj(name, cx, cy, cz, sx, sy, sz, mat):
    bm = bpy.data.meshes.new(name)
    import bmesh
    bm = bmesh.new()
    box(bm, cx, cy, cz, sx, sy, sz)
    return finish(bm, name, mat)

def box_uv(obj, repeats_per_m=0.5):
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        ax, ay, az = (abs(c) for c in f.normal)
        for lp in f.loops:
            p = lp.vert.co
            key = (p.x, p.y) if az >= max(ax, ay) else (p.y, p.z) if ax >= ay else (p.x, p.z)
            lp[uv].uv = (key[0] * repeats_per_m, key[1] * repeats_per_m)
    bm.to_mesh(obj.data)
    bm.free()

def bake_ao(obj, rays=24, max_dist=3.0):
    import bmesh
    bm = bmesh.new(); bm.from_mesh(obj.data)
    bm.normal_update()
    bvh = BVHTree.FromBMesh(bm)
    golden = math.pi * (3.0 - math.sqrt(5.0))
    dirs = []
    for i in range(rays):
        z = 0.14 + (i + 0.5) / rays * 0.84
        r = math.sqrt(max(0.0, 1.0 - z * z))
        dirs.append((math.cos(i * golden) * r, math.sin(i * golden) * r, z))
    ao = {}
    for v in bm.verts:
        n = v.normal.normalized() if v.normal.length > 1e-6 else Vector((0, 0, 1))
        t = (Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))).cross(n).normalized()
        b = n.cross(t); o = v.co + n * 0.004
        occ = 0.0
        for dx, dy, dz in dirs:
            hit, _, _, d = bvh.ray_cast(o, (t * dx + b * dy + n * dz).normalized(), max_dist)
            if hit is not None:
                occ += 1.0 - (d / max_dist) * 0.55
        a = max(0.3, 1.0 - occ / rays * 0.72)
        if v.link_edges:
            curv = sum((e.other_vert(v).co - v.co).normalized().dot(n) for e in v.link_edges) / len(v.link_edges)
            a -= curv * 0.24
        ao[v.index] = min(1.0, max(0.28, a))
    layer = bm.loops.layers.float_color.new('AO')
    for f in bm.faces:
        for lp in f.loops:
            c = ao[lp.vert.index]; lp[layer] = (c, c, c, 1.0)
    bm.to_mesh(obj.data)
    obj.data.color_attributes.active_color = obj.data.color_attributes['AO']
    obj.data.color_attributes.render_color_index = obj.data.color_attributes.find('AO')
    bm.free()

# ---------- 地面：沙丘广场 ----------
import bmesh
def build_ground():
    size, seg = 90.0, 96
    bm = bmesh.new()
    grid = {}
    for i in range(seg + 1):
        for j in range(seg + 1):
            x = -size / 2 + size * i / seg
            y = -size / 2 + size * j / seg
            # 广场中心与大道压平，远处起沙丘
            d = max(abs(x), abs(y))
            flat = 1.0 - min(1.0, max(0.0, (d - 14.0) / 20.0))
            hgt = (fbm(64, 64, args.seed + 3)[min(63, int(j / seg * 63)), min(63, int(i / seg * 63))]) * 2.2 * (1 - flat)
            grid[(i, j)] = bm.verts.new((x, y, hgt - 0.05))
    for i in range(seg):
        for j in range(seg):
            bm.faces.new((grid[(i, j)], grid[(i + 1, j)], grid[(i + 1, j + 1)], grid[(i, j + 1)]))
    obj = finish(bm, 'Ground', MAT_SAND, closed=False)
    box_uv(obj, 0.25)
    bake_ao(obj, rays=16, max_dist=2.0)
    return obj

# ---------- 神殿立面（y=+25 处，门朝 -Y 即玩家方向） ----------
def build_temple():
    parts = []
    TY = 25.0
    door_w, door_h = 2.4, 3.4
    wall_w, wall_h, wall_t = 16.0, 7.0, 1.4
    seg = (wall_w - door_w) / 2
    parts.append(box_obj('Temple_WallL', -(door_w / 2 + seg / 2), TY, wall_h / 2, seg, wall_t, wall_h, MAT_STONE))
    parts.append(box_obj('Temple_WallR', (door_w / 2 + seg / 2), TY, wall_h / 2, seg, wall_t, wall_h, MAT_STONE))
    parts.append(box_obj('Temple_Lintel', 0, TY, wall_h + 0.35, wall_w, wall_t, 0.7, MAT_STONE))
    # 门洞内暗盒
    parts.append(box_obj('Temple_DoorVoid', 0, TY + 0.4, door_h / 2, door_w - 0.3, 0.1, door_h, MAT_DARK))
    # 门侧双柱
    for sx in (-1, 1):
        x = sx * (door_w / 2 + 0.9)
        parts.append(box_obj(f'Temple_Column{x:.0f}', x, TY, 0.25, 1.2, 1.2, 0.5, MAT_STONE))
        parts.append(box_obj(f'Temple_ColumnShaft{x:.0f}', x, TY, 3.5, 0.9, 0.9, 6.0, MAT_STONE))
        parts.append(box_obj(f'Temple_ColumnCap{x:.0f}', x, TY, 6.75, 1.3, 1.3, 0.5, MAT_STONE))
    # 山花（三角楣）
    bm = bmesh.new()
    w2, z0, z1 = wall_w / 2, wall_h + 0.7, wall_h + 2.4
    vA = bm.verts.new((-w2, TY - wall_t / 2, z0)); vB = bm.verts.new((w2, TY - wall_t / 2, z0))
    vC = bm.verts.new((w2, TY + wall_t / 2, z0)); vD = bm.verts.new((-w2, TY + wall_t / 2, z0))
    vT1 = bm.verts.new((0, TY - wall_t / 2, z1)); vT2 = bm.verts.new((0, TY + wall_t / 2, z1))
    bm.faces.new((vA, vB, vT1)); bm.faces.new((vC, vT2, vD))
    bm.faces.new((vA, vT1, vT2, vD)); bm.faces.new((vB, vC, vT2, vT1))
    bm.faces.new((vA, vD, vC, vB))
    parts.append(finish(bm, 'Temple_Pediment', MAT_STONE))
    for p in parts:
        box_uv(p, 0.35)
        bake_ao(p, max_dist=4.0)
    return parts

# ---------- 大道断柱 ----------
def column(name, x, y, h, tilt):
    parts = []
    parts.append(box_obj(f'{name}_Base', x, y, 0.25, 1.5, 1.5, 0.5, MAT_STONE))
    import bmesh
    bm = bmesh.new()
    n = 12; r0, r1 = 0.52, 0.44
    rings = []
    for k in range(n):
        a = k / n * math.pi * 2
        rings.append((math.cos(a), math.sin(a)))
    bot = [bm.verts.new((x + c * r0, y + s * r0, 0.5)) for c, s in rings]
    top = [bm.verts.new((x + c * r1, y + s * r1, h)) for c, s in rings]
    for k in range(n):
        k2 = (k + 1) % n
        bm.faces.new((bot[k], bot[k2], top[k2], top[k]))
    bm.faces.new(tuple(reversed(top)))
    bm.faces.new(tuple(bot))
    shaft = finish(bm, f'{name}_Shaft', MAT_STONE)
    parts.append(shaft)
    if h > 5.0:
        parts.append(box_obj(f'{name}_Cap', x, y, h + 0.25, 1.4, 1.4, 0.5, MAT_STONE))
    for p in parts:
        box_uv(p, 0.4)
        bake_ao(p, max_dist=2.5)
    for p in parts:
        p.rotation_euler[0] = tilt[0]; p.rotation_euler[1] = tilt[1]
    return parts

def build_colonnade():
    heights = [6.8, 2.2, 5.4, 1.4, 6.8, 3.0, 4.6, 1.8, 6.2, 2.6]
    k = 0
    for side in (-1, 1):
        for i in range(5):
            y = 18.0 - i * 6.5
            h = heights[k % len(heights)]; k += 1
            tilt = (rng.uniform(-0.02, 0.02), rng.uniform(-0.03, 0.03))
            column(f'Column_{side}_{i}', side * 6.8, y, h, tilt)

# ---------- 浑天仪 ----------
def build_orrery():
    parts = []
    parts.append(box_obj('Orrery_Plinth', 0, 0, 0.45, 2.6, 2.6, 0.9, MAT_STONE))
    parts.append(box_obj('Orrery_PlinthTop', 0, 0, 0.98, 2.2, 2.2, 0.16, MAT_STONE))
    # 支架：四条斜腿 + 中心毂
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        x, y = math.cos(a) * 0.85, math.sin(a) * 0.85
        leg = cylinder_between(f'Orrery_Leg{k}', (x, y, 1.06), (x * 0.25, y * 0.25, 1.78), 0.055, MAT_BRONZE)
        parts.append(leg)
    hub = sphere('Orrery_Hub', (0, 0, 1.82), 0.09, MAT_BRONZE)
    parts.append(hub)
    core = sphere('Orrery_Core', (0, 0, 2.35), 0.34, MAT_BRONZE)
    parts.append(core)
    # 三个环（不同轴向）
    ring_specs = [(1.05, (0, 1, 0), (0, 0, 0)), (0.88, (1, 0, 0), (0.5, 0, 0)), (0.72, (0, 1, 1), (0, 0.6, 0.3))]
    for i, (r, ax, rot) in enumerate(ring_specs):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.035,
                                         rotation=rot, location=(0, 0, 2.35))
        tob = bpy.context.active_object
        tob.name = f'Orrery_Ring{i}'
        tob.data.materials.append(MAT_BRONZE)
        parts.append(tob)
    for p in parts:
        if p.type == 'MESH':
            box_uv(p, 1.2)
            bake_ao(p, rays=20, max_dist=1.2)
    # 环装进一个 Empty，运行时旋转
    emp = bpy.data.objects.new('Orrery_Assembly', None)
    bpy.context.collection.objects.link(emp)
    for p in parts:
        if 'Ring' in p.name or 'Core' in p.name or 'Hub' in p.name:
            p.parent = emp
    return parts

def cylinder_between(name, p0, p1, r, mat):
    import bmesh
    bm = bmesh.new()
    d = Vector(p1) - Vector(p0)
    z = d.normalized()
    up = Vector((0, 0, 1)) if abs(z.z) < 0.9 else Vector((1, 0, 0))
    t = up.cross(z).normalized(); b = z.cross(t)
    n = 8
    bot = [bm.verts.new(Vector(p0) + (t * math.cos(k / n * 2 * math.pi) + b * math.sin(k / n * 2 * math.pi)) * r) for k in range(n)]
    top = [bm.verts.new(Vector(p1) + (t * math.cos(k / n * 2 * math.pi) + b * math.sin(k / n * 2 * math.pi)) * r) for k in range(n)]
    for k in range(n):
        k2 = (k + 1) % n
        bm.faces.new((bot[k], bot[k2], top[k2], top[k]))
    bm.faces.new(tuple(reversed(top)))
    bm.faces.new(tuple(bot))
    return finish(bm, name, mat)

def sphere(name, c, r, mat, subdiv=2):
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    bm.transform(__import__('mathutils').Matrix.Translation(Vector(c)))
    return finish(bm, name, mat)

# ---------- 棕榈 ----------
def palm(name, x, y, s=1.0):
    parts = []
    bend = rng.uniform(-0.25, 0.25)
    segs = 5
    pts = [(x + bend * (i / segs) ** 2 * 2.2, y + rng.uniform(-0.05, 0.05), 0.4 + (i / segs) * 4.6 * s) for i in range(segs + 1)]
    for i in range(segs):
        r = 0.16 * (1 - i / segs * 0.55) * s
        parts.append(cylinder_between(f'{name}_Trunk{i}', pts[i], pts[i + 1], r, MAT_TRUNK))
    top = pts[-1]
    import bmesh
    for f in range(9):
        a = f / 9 * math.pi * 2 + rng.uniform(0, 0.4)
        bm = bmesh.new()
        L, W = 1.7 * s, 0.30 * s
        rows = 5
        gridv = {}
        for r_ in range(rows + 1):
            t = r_ / rows
            droop = -1.1 * t * t
            px, py, pz = top[0] + math.cos(a) * L * t, top[1] + math.sin(a) * L * t, top[2] + droop
            for c_ in (0, 1):
                off = (c_ - 0.5) * W * (1 - t * 0.75)
                tx, ty = -math.sin(a) * off, math.cos(a) * off
                gridv[(r_, c_)] = bm.verts.new((px + tx, py + ty, pz))
        for r_ in range(rows):
            bm.faces.new((gridv[(r_, 0)], gridv[(r_ + 1, 0)], gridv[(r_ + 1, 1)], gridv[(r_, 1)]))
        fr = finish(bm, f'{name}_Frond{f}', MAT_FROND, closed=False)
        parts.append(fr)
    for p in parts:
        box_uv(p, 1.5)
        bake_ao(p, rays=12, max_dist=1.0)
    return parts

def build_palms():
    spots = [(-11.5, 8.0, 1.05), (12.0, 12.5, 0.9), (-14.0, -2.0, 1.15), (10.5, -6.5, 0.85), (-9.0, -12.0, 1.0), (15.0, 2.0, 0.95)]
    for i, (x, y, s) in enumerate(spots):
        palm(f'Palm{i}', x, y, s)

def build_rocks():
    for i in range(12):
        x = rng.uniform(-20, 20); y = rng.uniform(-22, 22)
        if abs(x) < 4 and -2 < y < 2: continue
        r = rng.uniform(0.3, 1.1)
        import bmesh
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
        bm.transform(__import__('mathutils').Matrix.Translation(Vector((x, y, r * 0.35))))
        for v in bm.verts:
            v.co += Vector((rng.uniform(-0.12, 0.12), rng.uniform(-0.12, 0.12), rng.uniform(-0.1, 0.1))) * r
        obj = finish(bm, f'Rock{i}', MAT_STONE)
        box_uv(obj, 0.8)
        bake_ao(obj, rays=12, max_dist=1.0)

print('[build] ground...'); build_ground()
print('[build] temple...'); build_temple()
print('[build] colonnade...'); build_colonnade()
print('[build] orrery...'); build_orrery()
print('[build] palms...'); build_palms()
print('[build] rocks...'); build_rocks()

# ---------- 导出 ----------
from pathlib import Path
Path(OUT).mkdir(parents=True, exist_ok=True)
out_glb = f'{OUT}/sunset-shrine.glb'
props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
kw = dict(filepath=out_glb, export_format='GLB', export_yup=True, export_apply=True,
          export_normals=True, export_texcoords=True, export_tangents=False,
          export_vertex_color='ACTIVE', export_all_vertex_colors=False,
          export_materials='EXPORT', export_image_format='AUTO', export_gpu_instances=True)
if 'draco' in props:
    kw.update(export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
              export_draco_position_quantization=13, export_draco_normal_quantization=10,
              export_draco_texcoord_quantization=10, export_draco_color_quantization=8)
bpy.ops.export_scene.gltf(**kw)
size_mb = Path(out_glb).stat().st_size / 1e6
print(f'[budget] {size_mb:.2f} MB / 6.00 MB')
if size_mb > 6.0:
    sys.exit(1)
print('[done]', out_glb)
