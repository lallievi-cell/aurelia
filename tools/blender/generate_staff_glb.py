"""
Generate public/models/staff_character.glb in Blender 4.0.2 headless.

Features:
- Single shared 16x1 UV palette atlas material (`mat_staff_atlas`) for ultra-low mobile draw calls.
- 20-bone armature (`StaffArmature`) with normalized analytical smooth skinning weights.
- Complete wardrobe & identity coverage:
    * 3 outfits: `Outfit_LabCoat`, `Outfit_Campus`, `Outfit_GMP` (full cleanroom hood/visor/respirator)
    * 7 sculpted hairstyles: `Hair_quiff`, `Hair_bob`, `Hair_crop`, `Hair_sweep`, `Hair_curls`, `Hair_bun`, `Hair_ponytail`
    * Accessories & props: `Acc_LabMask`, `Acc_Glasses`, `Acc_Beard`, `Acc_Badge`,
      `Prop_Clipboard`, `Prop_Briefcase`, `Prop_RepairKit`
- 8 closed-loop NLA animations (24 fps): `Idle`, `Walk`, `Work`, `Work_Inspect`, `Sit`, `Sit_Work`, `Talk`, `Tired`.
- Automated per-frame floor-grounding post-pass + collision envelope assertions:
    * Zero shoe soles below Z = 0.0 on any frame of any clip.
    * Forward reach below Z = 0.64m strictly bounded inside PERSON_CLEARANCE (0.28m).
    * Working hands elevated cleanly to avoid dipping into benches/desks/equipment.
"""

import bpy
import bmesh
import math
import os
import struct
import zlib
from mathutils import Vector, Matrix, Euler, Quaternion

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
OUT_GLB = os.path.join(REPO_ROOT, "public", "models", "staff_character.glb")
ATLAS_PNG = os.path.join(SCRIPT_DIR, "_staff_palette_atlas.png")

# Palette swatch indices (16x1 RGBA texture)
SWATCH = {
    "skin": 0,
    "blush": 1,
    "hair": 2,
    "coat": 3,
    "shirt": 4,
    "trousers": 5,
    "shoes": 6,
    "shoe_sole": 7,
    "accent": 8,
    "eye_white": 9,
    "eye_iris": 10,
    "eye_glint": 11,
    "brow": 12,
    "mouth": 13,
    "dark_metal": 14,
    "paper_prop": 15,
}

DEFAULT_HEX = [
    "#EAB48D",  # 0 skin
    "#E58A7D",  # 1 blush
    "#4E3020",  # 2 hair
    "#F5F2EA",  # 3 coat
    "#CBE6EC",  # 4 shirt
    "#355568",  # 5 trousers
    "#304450",  # 6 shoes
    "#F1EDE2",  # 7 shoe_sole
    "#26A88D",  # 8 accent
    "#FCFBF8",  # 9 eye_white
    "#1D303C",  # 10 eye_iris
    "#FFFFFF",  # 11 eye_glint
    "#382218",  # 12 brow
    "#9F4840",  # 13 mouth
    "#263742",  # 14 dark_metal
    "#F6F2E8",  # 15 paper_prop
]


# ---------------------------------------------------------------------------
# Pure-Python 16x1 PNG generator & single atlas material
# ---------------------------------------------------------------------------

def write_png_rgba(path: str, width: int, height: int, pixels_rgba: list[tuple[int, int, int, int]]):
    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    raw = bytearray()
    for y in range(height):
        raw.append(0)  # filter none
        for x in range(width):
            r, g, b, a = pixels_rgba[y * width + x]
            raw.extend((r, g, b, a))

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), level=9)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def hex_to_rgb8(h: str) -> tuple[int, int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def create_atlas_material():
    pixels = [hex_to_rgb8(c) for c in DEFAULT_HEX]
    write_png_rgba(ATLAS_PNG, 16, 1, pixels)

    img = bpy.data.images.load(ATLAS_PNG)
    img.name = "staff_palette_atlas"
    img.pack()

    mat = bpy.data.materials.new(name="mat_staff_atlas")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.interpolation = "Closest"
    tex.extension = "EXTEND"
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.72
    bsdf.inputs["Metallic"].default_value = 0.04
    return mat


def paint_uv_swatch(obj, swatch_name: str):
    slot = SWATCH[swatch_name]
    u = (slot + 0.5) / 16.0
    v = 0.5
    mesh = obj.data
    uv_layer = mesh.uv_layers.get("UVMap")
    if uv_layer is None:
        uv_layer = mesh.uv_layers.new(name="UVMap")
    for loop in uv_layer.data:
        loop.uv = (u, v)


def finalize_part(obj, mat, swatch_name: str, smooth=True):
    if len(obj.data.materials) == 0:
        obj.data.materials.append(mat)
    else:
        obj.data.materials[0] = mat
    mesh = obj.data
    mesh.polygons.foreach_set("use_smooth", [smooth] * len(mesh.polygons))
    mesh.update()
    paint_uv_swatch(obj, swatch_name)
    return obj


def link_obj(obj):
    if obj.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(obj)
    return obj


def loft_rings(name, rings, segs=12, mat=None, swatch="coat", cap_bottom=True, cap_top=True):
    bm = bmesh.new()
    verts_rings = []
    for ring in rings:
        cx, cy, cz, rx, ry = ring[0], ring[1], ring[2], ring[3], ring[4]
        front_s = ring[5] if len(ring) > 5 else 1.0
        back_s = ring[6] if len(ring) > 6 else 1.0
        vr = []
        for i in range(segs):
            a = (i / segs) * math.tau
            x = math.cos(a) * rx
            y = math.sin(a) * ry
            y *= front_s if y < 0 else back_s
            vr.append(bm.verts.new((cx + x, cy + y, cz)))
        verts_rings.append(vr)

    for r in range(len(verts_rings) - 1):
        r0, r1 = verts_rings[r], verts_rings[r + 1]
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((r0[i], r0[j], r1[j], r1[i]))

    if cap_bottom:
        c = rings[0]
        cv = bm.verts.new((c[0], c[1], c[2] - 0.001))
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((verts_rings[0][j], verts_rings[0][i], cv))

    if cap_top:
        c = rings[-1]
        cv = bm.verts.new((c[0], c[1], c[2] + 0.001))
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((verts_rings[-1][i], verts_rings[-1][j], cv))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    link_obj(obj)
    return finalize_part(obj, mat, swatch, smooth=True)


def loft_along_points(name, spine_pts, segs=8, mat=None, swatch="coat", cap_start=True, cap_end=True):
    bm = bmesh.new()
    n = len(spine_pts)
    tangents = []
    for i in range(n):
        if i == 0:
            t = (spine_pts[1][0] - spine_pts[0][0]).normalized()
        elif i == n - 1:
            t = (spine_pts[-1][0] - spine_pts[-2][0]).normalized()
        else:
            t = (spine_pts[i + 1][0] - spine_pts[i - 1][0]).normalized()
        tangents.append(t)

    up_hint = Vector((0, -1, 0))
    if abs(tangents[0].dot(up_hint)) > 0.92:
        up_hint = Vector((1, 0, 0))
    nrm = (up_hint - tangents[0] * up_hint.dot(tangents[0])).normalized()
    binrm = tangents[0].cross(nrm).normalized()

    verts_rings = []
    for i in range(n):
        p, rx, ry = spine_pts[i]
        t = tangents[i]
        if i > 0:
            rot = tangents[i - 1].rotation_difference(t)
            nrm = (rot @ nrm).normalized()
            binrm = t.cross(nrm).normalized()
        vr = []
        for s in range(segs):
            a = (s / segs) * math.tau
            vr.append(bm.verts.new(p + binrm * (math.cos(a) * rx) + nrm * (math.sin(a) * ry)))
        verts_rings.append(vr)

    for r in range(n - 1):
        r0, r1 = verts_rings[r], verts_rings[r + 1]
        for s in range(segs):
            s2 = (s + 1) % segs
            bm.faces.new((r0[s], r0[s2], r1[s2], r1[s]))

    if cap_start:
        p0 = spine_pts[0][0] - tangents[0] * min(spine_pts[0][1], spine_pts[0][2]) * 0.3
        cv = bm.verts.new(p0)
        for s in range(segs):
            s2 = (s + 1) % segs
            bm.faces.new((verts_rings[0][s2], verts_rings[0][s], cv))

    if cap_end:
        p1 = spine_pts[-1][0] + tangents[-1] * min(spine_pts[-1][1], spine_pts[-1][2]) * 0.3
        cv = bm.verts.new(p1)
        for s in range(segs):
            s2 = (s + 1) % segs
            bm.faces.new((verts_rings[-1][s], verts_rings[-1][s2], cv))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    link_obj(obj)
    return finalize_part(obj, mat, swatch, smooth=True)


def make_curve_mesh(name, pts_radii, mat, swatch, res_u=4, bevel_res=1, cyclic=False):
    curve_data = bpy.data.curves.new(name + "_c", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = res_u
    curve_data.bevel_depth = 1.0
    curve_data.bevel_resolution = bevel_res
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new(type="NURBS")
    spline.points.add(len(pts_radii) - 1)
    for idx, (pt, rad) in enumerate(pts_radii):
        spline.points[idx].co = (pt[0], pt[1], pt[2], 1.0)
        spline.points[idx].radius = rad
    spline.use_endpoint_u = not cyclic
    spline.use_cyclic_u = cyclic
    spline.order_u = min(4, len(pts_radii))

    obj = bpy.data.objects.new(name, curve_data)
    link_obj(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    res = bpy.context.view_layer.objects.active
    return finalize_part(res, mat, swatch, smooth=True)


def make_box(name, loc, scale, mat, swatch, bevel=0.0, rot=(0, 0, 0), smooth=True):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.view_layer.objects.active
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 1
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return finalize_part(obj, mat, swatch, smooth=smooth)


def make_ellipsoid(name, loc, scale, mat, swatch, segs=8, rings=6, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=1.0, location=loc, rotation=rot)
    obj = bpy.context.view_layer.objects.active
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return finalize_part(obj, mat, swatch, smooth=True)


def join_objects(name, objs):
    objs = [o for o in objs if o is not None]
    if not objs:
        return None
    if len(objs) == 1:
        objs[0].name = name
        return objs[0]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    res = bpy.context.view_layer.objects.active
    res.name = name
    return res


def smoothstep(edge0, edge1, x):
    if edge1 == edge0:
        return 0.0 if x < edge0 else 1.0
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def project_onto_mesh(target_obj, origin, direction):
    deps = bpy.context.evaluated_depsgraph_get()
    eval_obj = target_obj.evaluated_get(deps)
    inv = eval_obj.matrix_world.inverted()
    orig_l = inv @ origin
    dir_l = (inv.to_3x3() @ direction).normalized()
    hit, loc, norm, _ = eval_obj.ray_cast(orig_l, dir_l)
    if hit:
        return eval_obj.matrix_world @ loc, (eval_obj.matrix_world.to_3x3() @ norm).normalized()
    return origin, -direction.normalized()


def add_weights_by_fn(obj, arm_obj, weight_fn):
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    obj.parent = arm_obj

    bone_names = [b.name for b in arm_obj.data.bones]
    vgroups = {bn: obj.vertex_groups.new(name=bn) for bn in bone_names}
    mw = obj.matrix_world

    for v in obj.data.vertices:
        p = mw @ v.co
        ws = weight_fn(p)
        total = sum(val for val in ws.values() if val > 1e-4)
        if total <= 1e-6:
            ws = {"Hips": 1.0}
            total = 1.0
        for bn, val in ws.items():
            if val > 1e-4:
                vgroups[bn].add([v.index], val / total, "REPLACE")


# ---------------------------------------------------------------------------
# Body, Head, Outfits, 7 Hairstyles, Accessories & Props
# ---------------------------------------------------------------------------

def build_body(mat):
    """Shared body: neck, continuous arms/hands, pelvis, legs, chunky sneakers (soles at Z=0.000)."""
    parts = []
    # Neck tucked inside collar
    parts.append(loft_rings(
        "Neck_Col",
        [
            (0.0, 0.006, 0.818, 0.050, 0.050),
            (0.0, 0.003, 0.862, 0.047, 0.047),
            (0.0, 0.000, 0.902, 0.052, 0.050),
        ],
        segs=8, mat=mat, swatch="skin",
    ))

    # Pelvis plug tucked inside torso hem
    parts.append(loft_rings(
        "Pelvis",
        [
            (0.0, 0.004, 0.422, 0.136, 0.096),
            (0.0, 0.002, 0.495, 0.144, 0.102),
        ],
        segs=10, mat=mat, swatch="trousers",
    ))

    parts_long = []
    parts_bare = []

    for side in (-1, 1):
        lbl = "L" if side > 0 else "R"
        # Upper-arm sleeve stays on Staff_Body for both long-sleeve & short-sleeve polo
        upper_pts = [
            (Vector((side * 0.128, 0.000, 0.758)), 0.045, 0.047),
            (Vector((side * 0.164, 0.002, 0.740)), 0.049, 0.051),
            (Vector((side * 0.194, 0.004, 0.672)), 0.045, 0.047),
            (Vector((side * 0.216, 0.006, 0.598)), 0.043, 0.045),
        ]
        parts.append(loft_along_points(f"SleeveUp_{lbl}", upper_pts, segs=8, mat=mat, swatch="coat"))

        # Long forearm sleeve + accent cuff (default outfits)
        fore_pts = [
            (Vector((side * 0.214, 0.006, 0.606)), 0.043, 0.045),
            (Vector((side * 0.234, 0.002, 0.520)), 0.042, 0.044),
            (Vector((side * 0.246, -0.002, 0.456)), 0.041, 0.043),
        ]
        parts_long.append(loft_along_points(f"SleeveLo_{lbl}", fore_pts, segs=8, mat=mat, swatch="coat"))
        parts_long.append(loft_along_points(
            f"Cuff_{lbl}",
            [
                (Vector((side * 0.241, 0.000, 0.486)), 0.047, 0.049),
                (Vector((side * 0.248, -0.002, 0.452)), 0.046, 0.048),
            ],
            segs=8, mat=mat, swatch="accent",
        ))

        # Short-sleeve cuff trim + bare skin forearm (for campus polo!)
        parts_bare.append(loft_along_points(
            f"ShortCuff_{lbl}",
            [
                (Vector((side * 0.208, 0.005, 0.624)), 0.049, 0.051),
                (Vector((side * 0.218, 0.006, 0.594)), 0.048, 0.050),
            ],
            segs=8, mat=mat, swatch="accent",
        ))
        parts_bare.append(loft_along_points(
            f"ForeBare_{lbl}",
            [
                (Vector((side * 0.214, 0.006, 0.602)), 0.036, 0.038),
                (Vector((side * 0.234, 0.002, 0.520)), 0.034, 0.036),
                (Vector((side * 0.246, -0.002, 0.452)), 0.032, 0.034),
            ],
            segs=8, mat=mat, swatch="skin",
        ))
        if side > 0:
            # Neat wristwatch on left bare wrist
            parts_bare.append(loft_along_points(
                "WatchBand",
                [
                    (Vector((0.242, -0.001, 0.482)), 0.037, 0.039),
                    (Vector((0.245, -0.002, 0.464)), 0.037, 0.039),
                ],
                segs=8, mat=mat, swatch="dark_metal",
            ))
            parts_bare.append(make_box("WatchFace", (0.258, -0.034, 0.473), (0.024, 0.010, 0.022), mat, "paper_prop"))

        wrist = Vector((side * 0.248, -0.002, 0.448))
        parts.append(make_ellipsoid(f"Palm_{lbl}", wrist + Vector((side * 0.006, -0.002, -0.036)), (0.028, 0.035, 0.038), mat, "skin", segs=8, rings=5, rot=(0, math.radians(-side * 10), 0)))
        parts.append(make_ellipsoid(f"Fingers_{lbl}", wrist + Vector((side * 0.008, -0.004, -0.064)), (0.022, 0.027, 0.029), mat, "skin", segs=7, rings=5))
        parts.append(make_ellipsoid(f"Thumb_{lbl}", wrist + Vector((side * 0.002, -0.030, -0.028)), (0.014, 0.018, 0.022), mat, "skin", segs=6, rings=5, rot=(math.radians(26), 0, math.radians(side * 12))))

        x = side * 0.080
        parts.append(loft_rings(
            f"Leg_{lbl}",
            [
                (x, 0.002, 0.072, 0.045, 0.047),
                (x, 0.000, 0.120, 0.050, 0.052),
                (x, 0.002, 0.210, 0.056, 0.058),
                (x, 0.000, 0.285, 0.059, 0.061),
                (x, 0.000, 0.375, 0.066, 0.070),
                (x, 0.000, 0.468, 0.072, 0.074),
            ],
            segs=8, mat=mat, swatch="trousers",
        ))
        parts.append(loft_rings(
            f"Hem_{lbl}",
            [(x, 0.001, 0.088, 0.054, 0.056), (x, 0.001, 0.112, 0.055, 0.057)],
            segs=8, mat=mat, swatch="trousers",
        ))
        sole = loft_rings(
            f"Sole_{lbl}",
            [(x, -0.038, 0.000, 0.061, 0.106, 1.04, 0.90), (x, -0.038, 0.026, 0.064, 0.110, 1.04, 0.92)],
            segs=10, mat=mat, swatch="shoe_sole",
        )
        upper = loft_rings(
            f"Upper_{lbl}",
            [(x, -0.034, 0.022, 0.057, 0.098, 1.02, 0.90), (x, -0.026, 0.054, 0.054, 0.088, 0.94, 0.88), (x, -0.006, 0.086, 0.050, 0.060, 0.86, 0.92)],
            segs=10, mat=mat, swatch="shoes",
        )
        laces = make_box(f"Laces_{lbl}", (x, -0.054, 0.066), (0.042, 0.036, 0.011), mat, "shoe_sole", rot=(math.radians(24), 0, 0))
        toecap = make_ellipsoid(f"Toe_{lbl}", (x, -0.108, 0.034), (0.049, 0.032, 0.022), mat, "shoe_sole", segs=8, rings=5)
        parts.extend([sole, upper, laces, toecap])

    body = join_objects("Staff_Body", parts)
    sleeves_long = join_objects("Sleeves_Long", parts_long)
    forearms_bare = join_objects("Forearms_Bare", parts_bare)
    # Clamp lowest vertex strictly to Z = 0.000
    min_z = min((body.matrix_world @ v.co).z for v in body.data.vertices)
    body.location.z -= min_z
    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.transform_apply(location=True)
    return body, sleeves_long, forearms_bare


def _tag_rigid_group(obj, group_name: str):
    vg = obj.vertex_groups.new(name=group_name)
    vg.add([v.index for v in obj.data.vertices], 1.0, "REPLACE")
    return obj


def build_head_exposed(mat):
    """Smooth sculpted Two Point head + ears + nose + eyes (Eyes bone) + brows + blush + smile."""
    head_rings = [
        (0.0, -0.004, 0.892, 0.060, 0.056, 1.02, 0.96),
        (0.0, -0.012, 0.916, 0.094, 0.084, 1.06, 0.90),
        (0.0, -0.008, 0.948, 0.126, 0.114, 1.12, 0.94),
        (0.0, -0.003, 0.990, 0.138, 0.126, 1.10, 0.98),
        (0.0, 0.000, 1.036, 0.135, 0.125, 1.04, 1.02),
        (0.0, 0.006, 1.084, 0.126, 0.120, 0.96, 1.05),
        (0.0, 0.012, 1.122, 0.102, 0.100, 0.92, 1.02),
        (0.0, 0.014, 1.148, 0.056, 0.056, 0.94, 0.98),
    ]
    skull = _tag_rigid_group(loft_rings("Head_Skull", head_rings, segs=14, mat=mat, swatch="skin"), "Head")
    parts = [skull]

    for side in (-1, 1):
        parts.append(_tag_rigid_group(make_ellipsoid(
            f"Ear_{side}", (side * 0.135, 0.004, 1.012), (0.023, 0.020, 0.034),
            mat, "skin", segs=7, rings=5, rot=(0, math.radians(-side * 10), math.radians(side * 12)),
        ), "Head"))

    n_hit, n_nrm = project_onto_mesh(skull, Vector((0.0, -0.40, 1.000)), Vector((0.0, 1.0, 0.0)))
    parts.append(_tag_rigid_group(make_ellipsoid("Nose", n_hit + n_nrm * 0.010, (0.020, 0.022, 0.019), mat, "skin", segs=8, rings=5), "Head"))

    for side in (-1, 1):
        ex, ez = side * 0.048, 1.032
        ehit, enorm = project_onto_mesh(skull, Vector((ex, -0.40, ez)), Vector((0.0, 1.0, 0.0)))
        e_rot = Vector((0, -1, 0)).rotation_difference(enorm).to_euler()
        parts.append(_tag_rigid_group(make_ellipsoid(f"EyeW_{side}", ehit + enorm * 0.004, (0.027, 0.011, 0.032), mat, "eye_white", segs=8, rings=5, rot=e_rot), "Eyes"))
        iris_p = ehit + enorm * 0.012 + Vector((-side * 0.002, 0, -0.002))
        parts.append(_tag_rigid_group(make_ellipsoid(f"EyeI_{side}", iris_p, (0.018, 0.008, 0.021), mat, "eye_iris", segs=8, rings=5, rot=e_rot), "Eyes"))
        parts.append(_tag_rigid_group(make_ellipsoid(f"EyeG_{side}", iris_p + enorm * 0.006 + Vector((-0.006, 0, 0.007)), (0.0065, 0.0045, 0.007), mat, "eye_glint", segs=6, rings=4, rot=e_rot), "Eyes"))

        brow_pts = []
        for dx, dz, rad in [(-0.020, 0.001, 0.0055), (0.0, 0.009, 0.0072), (0.020, 0.0, 0.0048)]:
            bhit, bnorm = project_onto_mesh(skull, Vector((ex + dx * side, -0.40, 1.078 + dz)), Vector((0.0, 1.0, 0.0)))
            brow_pts.append((bhit + bnorm * 0.008, rad))
        parts.append(_tag_rigid_group(make_curve_mesh(f"Brow_{side}", brow_pts, mat, "brow", res_u=3, bevel_res=1), "Head"))

        chit, cnorm = project_onto_mesh(skull, Vector((side * 0.078, -0.40, 0.985)), Vector((0.0, 1.0, 0.0)))
        c_rot = Vector((0, -1, 0)).rotation_difference(cnorm).to_euler()
        parts.append(_tag_rigid_group(make_ellipsoid(f"Blush_{side}", chit + cnorm * 0.002, (0.022, 0.005, 0.012), mat, "blush", segs=7, rings=4, rot=c_rot), "Head"))

    smile_pts = []
    for sx, sz, rad in [(-0.028, 0.963, 0.004), (-0.011, 0.953, 0.0054), (0.011, 0.953, 0.0054), (0.028, 0.963, 0.004)]:
        shit, snorm = project_onto_mesh(skull, Vector((sx, -0.40, sz)), Vector((0.0, 1.0, 0.0)))
        smile_pts.append((shit + snorm * 0.007, rad))
    parts.append(_tag_rigid_group(make_curve_mesh("Smile", smile_pts, mat, "mouth", res_u=4, bevel_res=1), "Head"))

    return skull, join_objects("Staff_Head_Exposed", parts)


def _add_chest_details(coat, mat, parts, with_buttons=True):
    def chest_pt(x, z, proud=0.005):
        hit, nrm = project_onto_mesh(coat, Vector((x, -0.40, z)), Vector((0.0, 1.0, 0.0)))
        rot = Vector((0, -1, 0)).rotation_difference(nrm).to_euler()
        return hit + nrm * proud, rot

    # Inner shirt V-inset flush on front chest
    shirt_rings = []
    for z, rx in [(0.628, 0.032), (0.700, 0.048), (0.768, 0.054), (0.816, 0.046)]:
        sp, _ = chest_pt(0.0, z, proud=-0.004)
        shirt_rings.append((0.0, sp.y, z, rx, 0.018, 1.0, 0.4))
    parts.append(loft_rings("ShirtV", shirt_rings, segs=8, mat=mat, swatch="shirt"))

    # Slim tapered V-collar lapel flaps hugging the shirt V cleanly (never blocky suspenders!)
    for side in (-1, 1):
        lp_pts = []
        for x, z, rad in [
            (side * 0.052, 0.816, 0.012),
            (side * 0.058, 0.760, 0.014),
            (side * 0.032, 0.668, 0.011),
        ]:
            hit, nrm = project_onto_mesh(coat, Vector((x, -0.40, z)), Vector((0.0, 1.0, 0.0)))
            lp_pts.append((hit + nrm * 0.004, rad))
        parts.append(make_curve_mesh(f"Lapel_{side}", lp_pts, mat, "coat", res_u=3, bevel_res=1))

    # Crisp flat accent tie & knot
    tp, trot = chest_pt(0.0, 0.714, proud=0.015)
    parts.append(make_box("TieB", tp, (0.022, 0.008, 0.118), mat, "accent", rot=trot))
    kp, krot = chest_pt(0.0, 0.780, proud=0.016)
    parts.append(make_box("TieK", kp, (0.024, 0.010, 0.024), mat, "accent", rot=(krot.x, math.radians(45), krot.z)))

    if with_buttons:
        sp, srot = chest_pt(0.0, 0.530, proud=0.004)
        parts.append(make_box("Placket", sp, (0.014, 0.008, 0.185), mat, "paper_prop", rot=srot))
        for bz in (0.482, 0.542, 0.602):
            bp, _ = chest_pt(0.0, bz, proud=0.008)
            parts.append(make_ellipsoid(f"Btn_{bz:.2f}", bp, (0.010, 0.006, 0.010), mat, "dark_metal", segs=6, rings=4))

    # Left pocket + pen cap
    pkp, pkrot = chest_pt(0.088, 0.684, proud=0.005)
    parts.append(make_box("Pocket", pkp, (0.050, 0.011, 0.048), mat, "paper_prop", rot=pkrot))
    trp, trrot = chest_pt(0.088, 0.708, proud=0.007)
    parts.append(make_box("PocketTrim", trp, (0.052, 0.012, 0.010), mat, "accent", rot=trrot))
    # Right role ID badge
    bgp, bgrot = chest_pt(-0.088, 0.712, proud=0.006)
    parts.append(make_box("BadgeBg", bgp, (0.048, 0.010, 0.038), mat, "accent", rot=bgrot))
    cdp, cdrot = chest_pt(-0.088, 0.712, proud=0.010)
    parts.append(make_box("BadgeCd", cdp, (0.032, 0.006, 0.020), mat, "paper_prop", rot=cdrot))


def build_outfits(mat):
    # 1. Lab coat (flared A-line skirt)
    lc_rings = [
        (0.0, 0.004, 0.422, 0.184, 0.136, 1.02, 1.06),
        (0.0, 0.002, 0.486, 0.172, 0.128, 1.00, 1.04),
        (0.0, 0.000, 0.562, 0.154, 0.116, 0.98, 1.02),
        (0.0, -0.004, 0.642, 0.158, 0.118, 1.04, 1.00),
        (0.0, -0.006, 0.722, 0.166, 0.120, 1.06, 0.98),
        (0.0, 0.000, 0.782, 0.150, 0.104, 1.00, 0.98),
        (0.0, 0.004, 0.824, 0.100, 0.084, 0.98, 1.00),
        (0.0, 0.006, 0.846, 0.066, 0.064, 0.98, 1.00),
    ]
    lc_coat = loft_rings("LC_Shell", lc_rings, segs=12, mat=mat, swatch="coat")
    lc_parts = [lc_coat]
    collar_pts = [
        ((-0.052, -0.062, 0.820), 0.015),
        ((-0.068, -0.012, 0.838), 0.016),
        ((0.000, 0.074, 0.850), 0.018),
        ((0.068, -0.012, 0.838), 0.016),
        ((0.052, -0.062, 0.820), 0.015),
    ]
    lc_parts.append(make_curve_mesh("LC_Collar", collar_pts, mat, "coat", res_u=4, bevel_res=1))
    _add_chest_details(lc_coat, mat, lc_parts, with_buttons=True)
    outfit_lab = join_objects("Outfit_LabCoat", lc_parts)

    # 2. Campus jacket / casual sweater (trim hip length)
    cp_rings = [
        (0.0, 0.002, 0.482, 0.156, 0.118, 1.00, 1.02),
        (0.0, 0.000, 0.562, 0.152, 0.114, 0.98, 1.02),
        (0.0, -0.004, 0.642, 0.158, 0.118, 1.04, 1.00),
        (0.0, -0.006, 0.722, 0.166, 0.120, 1.06, 0.98),
        (0.0, 0.000, 0.782, 0.150, 0.104, 1.00, 0.98),
        (0.0, 0.004, 0.824, 0.100, 0.084, 0.98, 1.00),
        (0.0, 0.006, 0.846, 0.066, 0.064, 0.98, 1.00),
    ]
    cp_shell = loft_rings("CP_Shell", cp_rings, segs=12, mat=mat, swatch="coat")
    cp_hem = loft_rings("CP_Hem", [(0.0, 0.002, 0.474, 0.160, 0.122), (0.0, 0.002, 0.506, 0.159, 0.121)], segs=12, mat=mat, swatch="accent")
    cp_parts = [cp_shell, cp_hem]
    cp_parts.append(make_curve_mesh("CP_Collar", collar_pts, mat, "coat", res_u=4, bevel_res=1))
    _add_chest_details(cp_shell, mat, cp_parts, with_buttons=False)
    outfit_campus = join_objects("Outfit_Campus", cp_parts)

    # 3. Full GMP bunny suit + protective sealed hood + curved dark visor + respirator (NO exposed skin/hair!)
    gmp_torso = loft_rings(
        "GMP_Torso",
        [
            (0.0, 0.002, 0.452, 0.164, 0.122, 1.02, 1.02),
            (0.0, 0.000, 0.562, 0.158, 0.118, 1.00, 1.02),
            (0.0, -0.004, 0.642, 0.162, 0.120, 1.04, 1.00),
            (0.0, -0.006, 0.722, 0.168, 0.122, 1.04, 0.98),
            (0.0, 0.000, 0.784, 0.152, 0.106, 1.00, 0.98),
            (0.0, 0.004, 0.850, 0.098, 0.090, 1.02, 1.00),
        ],
        segs=12, mat=mat, swatch="coat",
    )
    gmp_zip = make_box("GMP_Zip", (0.0, -0.125, 0.640), (0.015, 0.012, 0.340), mat, "dark_metal")
    gmp_pull = make_box("GMP_Pull", (0.0, -0.132, 0.790), (0.024, 0.014, 0.030), mat, "accent")
    gmp_badge = make_box("GMP_Badge", (-0.088, -0.118, 0.715), (0.048, 0.012, 0.038), mat, "accent", rot=(0, 0, math.radians(22)))
    gmp_badge_c = make_box("GMP_BadgeC", (-0.090, -0.124, 0.715), (0.030, 0.007, 0.020), mat, "paper_prop", rot=(0, 0, math.radians(22)))
    # Sealed hood covering entire head & neck
    gmp_hood = loft_rings(
        "GMP_Hood",
        [
            (0.0, 0.002, 0.840, 0.110, 0.102, 1.04, 1.02),
            (0.0, -0.004, 0.916, 0.136, 0.126, 1.08, 1.02),
            (0.0, 0.000, 0.992, 0.152, 0.142, 1.06, 1.06),
            (0.0, 0.004, 1.068, 0.148, 0.140, 1.02, 1.06),
            (0.0, 0.010, 1.132, 0.118, 0.116, 0.98, 1.02),
            (0.0, 0.012, 1.162, 0.064, 0.064, 0.98, 0.98),
        ],
        segs=14, mat=mat, swatch="coat",
    )
    gmp_visor = make_ellipsoid("GMP_Visor", (0.0, -0.126, 1.036), (0.112, 0.038, 0.046), mat, "dark_metal", segs=12, rings=6)
    gmp_tint = make_ellipsoid("GMP_VisorTint", (0.0, -0.154, 1.038), (0.096, 0.014, 0.032), mat, "accent", segs=10, rings=5)
    gmp_glint = make_box("GMP_Glint", (-0.046, -0.165, 1.048), (0.034, 0.006, 0.010), mat, "paper_prop", rot=(0, 0, math.radians(-10)))
    gmp_resp = make_ellipsoid("GMP_Resp", (0.0, -0.126, 0.956), (0.094, 0.036, 0.042), mat, "shirt", segs=10, rings=6)
    gmp_filter = make_box("GMP_Filter", (0.0, -0.160, 0.954), (0.068, 0.012, 0.018), mat, "paper_prop")

    outfit_gmp = join_objects("Outfit_GMP", [
        gmp_torso, gmp_zip, gmp_pull, gmp_badge, gmp_badge_c,
        gmp_hood, gmp_visor, gmp_tint, gmp_glint, gmp_resp, gmp_filter,
    ])

    # 4. Short-sleeve Campus Polo shirt (pairs with Forearms_Bare!)
    pl_shell = loft_rings("PL_Shell", cp_rings, segs=12, mat=mat, swatch="coat")
    pl_parts = [
        pl_shell,
        make_curve_mesh("PL_Collar", collar_pts, mat, "shirt", res_u=4, bevel_res=1),
    ]
    def _pl_pt(x, z, proud=0.005):
        hit, nrm = project_onto_mesh(pl_shell, Vector((x, -0.40, z)), Vector((0.0, 1.0, 0.0)))
        rot = Vector((0, -1, 0)).rotation_difference(nrm).to_euler()
        return hit + nrm * proud, rot
    pl_p, pl_r = _pl_pt(0.0, 0.770, proud=0.006)
    pl_parts.append(make_box("PL_Placket", pl_p, (0.026, 0.010, 0.092), mat, "paper_prop", rot=pl_r))
    for bz in (0.752, 0.788):
        bp, _ = _pl_pt(0.0, bz, proud=0.012)
        pl_parts.append(make_ellipsoid(f"PL_Btn_{bz:.2f}", bp, (0.008, 0.005, 0.008), mat, "dark_metal", segs=6, rings=4))
    bg_p, bg_r = _pl_pt(-0.088, 0.712, proud=0.006)
    pl_parts.append(make_box("PL_BadgeBg", bg_p, (0.048, 0.010, 0.038), mat, "accent", rot=bg_r))
    cd_p, cd_r = _pl_pt(-0.088, 0.712, proud=0.010)
    pl_parts.append(make_box("PL_BadgeCd", cd_p, (0.032, 0.006, 0.020), mat, "paper_prop", rot=cd_r))
    outfit_polo = join_objects("Outfit_Polo", pl_parts)

    return {"lab": outfit_lab, "campus": outfit_campus, "polo": outfit_polo, "gmp": outfit_gmp}


def build_hairstyles(mat):
    styles = {}

    def base_cap(name, low_z=0.960, flared=False):
        r = [
            (0.0, 0.026, low_z, 0.162 if flared else 0.128, 0.138 if flared else 0.114, 0.62 if flared else 0.42, 1.16 if flared else 1.12),
            (0.0, 0.020, 1.012, 0.168 if flared else 0.145, 0.150 if flared else 0.132, 0.68 if flared else 0.50, 1.16 if flared else 1.14),
            (0.0, 0.012, 1.068, 0.162 if flared else 0.145, 0.148 if flared else 0.136, 0.78 if flared else 0.86, 1.14),
            (0.0, 0.006, 1.116, 0.148 if flared else 0.135, 0.140 if flared else 0.128, 1.04, 1.10),
            (0.0, 0.010, 1.156, 0.108 if flared else 0.098, 0.106 if flared else 0.096, 1.04, 1.04),
            (0.0, 0.012, 1.170, 0.056 if flared else 0.044, 0.056 if flared else 0.044, 1.00, 1.00),
        ]
        return loft_rings(name, r, segs=12, mat=mat, swatch="hair")

    # 1. Quiff
    styles["quiff"] = join_objects("Hair_quiff", [
        base_cap("HQ_Base"),
        make_curve_mesh("HQ_Wave", [((-0.072, -0.088, 1.106), 0.036), ((-0.026, -0.114, 1.152), 0.052), ((0.034, -0.100, 1.168), 0.052), ((0.092, -0.044, 1.142), 0.038)], mat, "hair", res_u=4, bevel_res=2),
        make_curve_mesh("HQ_Top", [((-0.052, -0.026, 1.146), 0.044), ((0.005, -0.038, 1.180), 0.050), ((0.070, -0.002, 1.162), 0.042)], mat, "hair", res_u=4, bevel_res=2),
    ])

    # 2. Bob
    styles["bob"] = join_objects("Hair_bob", [
        base_cap("HB_Base", low_z=0.922, flared=True),
        make_curve_mesh("HB_Bang", [((-0.094, -0.056, 1.112), 0.036), ((-0.044, -0.106, 1.108), 0.044), ((0.024, -0.116, 1.092), 0.038), ((0.082, -0.090, 1.080), 0.026)], mat, "hair", res_u=4, bevel_res=2),
        make_curve_mesh("HB_L", [((0.112, -0.048, 1.094), 0.034), ((0.140, -0.032, 1.028), 0.042), ((0.140, -0.026, 0.960), 0.040), ((0.120, -0.032, 0.926), 0.030)], mat, "hair", res_u=4, bevel_res=2),
        make_curve_mesh("HB_R", [((-0.112, -0.048, 1.094), 0.034), ((-0.140, -0.032, 1.028), 0.042), ((-0.140, -0.026, 0.960), 0.040), ((-0.120, -0.032, 0.926), 0.030)], mat, "hair", res_u=4, bevel_res=2),
    ])

    # 3. Crop
    styles["crop"] = join_objects("Hair_crop", [
        base_cap("HC_Base", low_z=0.972),
        make_curve_mesh("HC_Fringe", [((-0.082, -0.072, 1.108), 0.028), ((0.0, -0.112, 1.104), 0.034), ((0.082, -0.072, 1.108), 0.028)], mat, "hair", res_u=4, bevel_res=1),
    ])

    # 4. Sweep
    styles["sweep"] = join_objects("Hair_sweep", [
        base_cap("HS_Base", low_z=0.962),
        make_curve_mesh("HS_Side", [((-0.092, -0.056, 1.116), 0.034), ((-0.020, -0.112, 1.132), 0.046), ((0.076, -0.082, 1.102), 0.038), ((0.122, -0.024, 1.058), 0.028)], mat, "hair", res_u=4, bevel_res=2),
    ])

    # 5. Curls
    curl_parts = [base_cap("HCU_Base", low_z=0.962)]
    for cx, cy, cz, rad in [
        (-0.082, -0.068, 1.124, 0.052), (-0.012, -0.090, 1.150, 0.058), (0.064, -0.072, 1.136, 0.054),
        (-0.118, 0.010, 1.110, 0.052), (0.118, 0.010, 1.110, 0.052), (0.0, 0.060, 1.156, 0.062),
    ]:
        curl_parts.append(make_ellipsoid("HCU_Puff", (cx, cy, cz), (rad, rad * 0.92, rad * 0.86), mat, "hair", segs=8, rings=5))
    styles["curls"] = join_objects("Hair_curls", curl_parts)

    # 6. Bun
    styles["bun"] = join_objects("Hair_bun", [
        base_cap("HBU_Base", low_z=0.966),
        make_ellipsoid("HBU_Knot", (0.0, 0.146, 1.092), (0.062, 0.058, 0.058), mat, "hair", segs=9, rings=6),
    ])

    # 7. Ponytail
    styles["ponytail"] = join_objects("Hair_ponytail", [
        base_cap("HP_Base", low_z=0.966),
        make_curve_mesh("HP_Tail", [((0.0, 0.132, 1.078), 0.042), ((0.0, 0.172, 1.008), 0.048), ((0.0, 0.168, 0.916), 0.036), ((0.0, 0.152, 0.870), 0.018)], mat, "hair", res_u=4, bevel_res=2),
    ])

    return styles


def build_surgical_mask(skull, mat):
    """Thin contoured pleated surgical face mask hugging cheeks & chin with nose/mouth clearance and ear loops."""
    bm = bmesh.new()
    xs = [-0.088, -0.062, -0.038, -0.018, 0.0, 0.018, 0.038, 0.062, 0.088]
    zs = [0.922, 0.946, 0.970, 0.992, 1.006]

    def mask_point(x, z_norm, extra=0.0):
        """Return world point on mask front contour for normalized row t in [0,1]."""
        t_x = abs(x) / 0.088
        # Bottom curves neatly under chin; top rises subtly over nose bridge between eyes (never covers eyes!)
        z_bot = 0.920 + 0.014 * (t_x * t_x)
        nose_arch = math.exp(-((x / 0.028) ** 2))
        z_top = 0.990 + 0.022 * nose_arch
        z_adj = z_bot + (z_top - z_bot) * z_norm

        angle = (x / 0.088) * 0.58
        orig = Vector((math.sin(angle) * 0.42, -math.cos(angle) * 0.42, z_adj))
        direction = Vector((-math.sin(angle), math.cos(angle), 0.0))
        hit, nrm = project_onto_mesh(skull, orig, direction)

        # Smooth center tent clears smile (+0.0124 at z=0.953..0.963) & nose (+0.032 at x=0, z=1.000)
        # while pulling snugly onto the cheeks (|x|=0.088).
        center_falloff = max(0.0, 1.0 - t_x * t_x)
        mouth_tent = 0.010 * (center_falloff ** 0.7) * (0.45 + 0.55 * math.sin(z_norm * math.pi))
        nose_bump = 0.020 * math.exp(-((x / 0.036) ** 2)) * math.exp(-(((z_adj - 1.000) / 0.028) ** 2))
        base = 0.0085 + mouth_tent + nose_bump
        return hit + nrm * (base + extra), nrm

    grid_front = []
    grid_back = []
    for rz in range(len(zs)):
        z_norm = rz / (len(zs) - 1)
        pleat = 0.0022 if rz in (1, 2) else 0.0004
        rf = []
        rb = []
        for x in xs:
            pf, nrm = mask_point(x, z_norm, extra=pleat + 0.0030)
            pb, _ = mask_point(x, z_norm, extra=pleat - 0.0022)
            rf.append(bm.verts.new(pf))
            rb.append(bm.verts.new(pb))
        grid_front.append(rf)
        grid_back.append(rb)

    rows, cols = len(zs), len(xs)
    for r in range(rows - 1):
        for c in range(cols - 1):
            bm.faces.new((grid_front[r][c], grid_front[r][c + 1], grid_front[r + 1][c + 1], grid_front[r + 1][c]))
            bm.faces.new((grid_back[r][c + 1], grid_back[r][c], grid_back[r + 1][c], grid_back[r + 1][c + 1]))
    # Stitch rim edges
    for c in range(cols - 1):
        bm.faces.new((grid_back[0][c], grid_back[0][c + 1], grid_front[0][c + 1], grid_front[0][c]))
        bm.faces.new((grid_front[rows - 1][c], grid_front[rows - 1][c + 1], grid_back[rows - 1][c + 1], grid_back[rows - 1][c]))
    for r in range(rows - 1):
        bm.faces.new((grid_back[r][0], grid_front[r][0], grid_front[r + 1][0], grid_back[r + 1][0]))
        bm.faces.new((grid_front[r][cols - 1], grid_back[r][cols - 1], grid_back[r + 1][cols - 1], grid_front[r + 1][cols - 1]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Mask_Shield")
    bm.to_mesh(mesh)
    bm.free()
    shield = bpy.data.objects.new("Mask_Shield", mesh)
    link_obj(shield)
    finalize_part(shield, mat, "shirt", smooth=True)

    parts = [shield]

    # Top nose-wire trim & two crisp horizontal surgical pleats hugging the shield surface
    for name, z_norm, rad, extra in [
        ("Mask_TopWire", 1.0, 0.0032, 0.0038),
        ("Mask_Pleat1", 0.62, 0.0024, 0.0046),
        ("Mask_Pleat2", 0.30, 0.0024, 0.0046),
    ]:
        pts = []
        for x in (-0.082, -0.052, -0.022, 0.0, 0.022, 0.052, 0.082):
            p, _ = mask_point(x, z_norm, extra=extra)
            pts.append((p, rad))
        parts.append(make_curve_mesh(name, pts, mat, "paper_prop", res_u=3, bevel_res=1))

    # Left & right thin elastic ear loops tucked around ears!
    for side in (-1, 1):
        top_p, _ = mask_point(side * 0.088, 0.88, extra=0.0005)
        bot_p, _ = mask_point(side * 0.088, 0.16, extra=0.0005)
        ear_top = (side * 0.136, 0.016, 1.032)
        ear_mid = (side * 0.144, 0.026, 1.008)
        ear_bot = (side * 0.136, 0.016, 0.986)
        loop_pts = [
            (top_p, 0.0028),
            ((side * 0.118, -0.048, 1.016), 0.0028),
            (ear_top, 0.0028),
            (ear_mid, 0.0028),
            (ear_bot, 0.0028),
            ((side * 0.118, -0.052, 0.960), 0.0028),
            (bot_p, 0.0028),
        ]
        parts.append(make_curve_mesh(f"Mask_Loop_{side}", loop_pts, mat, "paper_prop", res_u=2, bevel_res=1))

    return join_objects("Acc_LabMask", parts)


def build_accessories_and_props(skull, mat):
    acc_lab_mask = build_surgical_mask(skull, mat)

    # Sleek rounded-square glasses (ultra-lean bevel_res=1)
    g_parts = []
    ehit, _ = project_onto_mesh(skull, Vector((0.048, -0.40, 1.032)), Vector((0.0, 1.0, 0.0)))
    fy = ehit.y - 0.018
    for side in (-1, 1):
        cx, cz = side * 0.049, 1.032
        ring_pts = []
        rx, rz = 0.038, 0.032
        for i in range(6):
            a = (i / 6.0) * math.tau
            ca, sa = math.cos(a), math.sin(a)
            ring_pts.append(((cx + math.copysign(abs(ca) ** 0.78, ca) * rx, fy, cz + math.copysign(abs(sa) ** 0.78, sa) * rz), 0.005))
        g_parts.append(make_curve_mesh(f"GRim_{side}", ring_pts, mat, "dark_metal", res_u=3, bevel_res=1, cyclic=True))
        g_parts.append(make_curve_mesh(f"GArm_{side}", [((cx + side * rx, fy, cz + 0.007), 0.004), ((side * 0.132, 0.008, cz - 0.002), 0.004)], mat, "dark_metal", res_u=2, bevel_res=1))
    g_parts.append(make_curve_mesh("GBridge", [((-0.013, fy, 1.036), 0.0045), ((0.013, fy, 1.036), 0.0045)], mat, "dark_metal", res_u=2, bevel_res=1))
    acc_glasses = join_objects("Acc_Glasses", g_parts)

    # Stylized cartoon beard
    acc_beard = make_ellipsoid("Acc_Beard", (0.0, -0.072, 0.928), (0.088, 0.056, 0.038), mat, "hair", segs=9, rings=5)

    # Qualification enamel diamond badge on left chest
    acc_badge = join_objects("Acc_Badge", [
        make_box("QB_Bg", (0.078, -0.128, 0.742), (0.044, 0.010, 0.044), mat, "dark_metal", rot=(0, math.radians(45), math.radians(-16))),
        make_box("QB_En", (0.080, -0.134, 0.742), (0.032, 0.008, 0.032), mat, "accent", rot=(0, math.radians(45), math.radians(-16))),
    ])

    # Compact clipboard held neatly against Hand.L (minimal protrusion!)
    hx, hy, hz = 0.258, -0.032, 0.402
    cb = join_objects("Prop_Clipboard", [
        make_box("CB_Board", (hx, hy, hz), (0.106, 0.012, 0.140), mat, "shoes"),
        make_box("CB_Paper", (hx, hy - 0.007, hz - 0.003), (0.088, 0.004, 0.114), mat, "paper_prop"),
        make_box("CB_Clip", (hx, hy - 0.010, hz + 0.056), (0.038, 0.008, 0.018), mat, "dark_metal"),
        make_box("CB_Bar", (hx - 0.008, hy - 0.010, hz + 0.022), (0.058, 0.002, 0.008), mat, "accent"),
    ])
    pivot = Vector((hx, hy, hz))
    cb.matrix_world = Matrix.Translation(pivot) @ Euler((math.radians(-16), math.radians(14), math.radians(-16)), "XYZ").to_matrix().to_4x4() @ Matrix.Translation(-pivot) @ cb.matrix_world
    bpy.ops.object.select_all(action="DESELECT")
    cb.select_set(True)
    bpy.context.view_layer.objects.active = cb
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Compact briefcase in Hand.L
    prop_briefcase = join_objects("Prop_Briefcase", [
        make_box("BC_Body", (0.260, -0.006, 0.312), (0.064, 0.148, 0.114), mat, "dark_metal"),
        make_box("BC_Band", (0.260, -0.006, 0.340), (0.068, 0.152, 0.022), mat, "accent"),
        make_box("BC_Handle", (0.260, -0.006, 0.376), (0.016, 0.064, 0.018), mat, "shoes"),
    ])

    # Compact technician repair kit in Hand.R
    prop_repair = join_objects("Prop_RepairKit", [
        make_box("RK_Body", (-0.260, -0.006, 0.312), (0.078, 0.158, 0.104), mat, "dark_metal"),
        make_box("RK_Lid", (-0.260, -0.006, 0.346), (0.082, 0.164, 0.042), mat, "accent"),
        make_box("RK_Handle", (-0.260, -0.006, 0.374), (0.018, 0.070, 0.018), mat, "dark_metal"),
    ])

    return {
        "lab_mask": acc_lab_mask,
        "glasses": acc_glasses,
        "beard": acc_beard,
        "badge": acc_badge,
        "clipboard": cb,
        "briefcase": prop_briefcase,
        "repair_kit": prop_repair,
    }


# ---------------------------------------------------------------------------
# Armature (20 bones) & Analytical Skinning
# ---------------------------------------------------------------------------

def build_armature():
    arm_data = bpy.data.armatures.new("StaffArmatureData")
    arm_obj = bpy.data.objects.new("StaffArmature", arm_data)
    link_obj(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    def add_bone(name, head, tail, parent_name=None, connect=False):
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        if parent_name:
            b.parent = eb[parent_name]
            b.use_connect = connect
        return b

    add_bone("Root", (0, 0, 0.00), (0, 0, 0.12))
    add_bone("Hips", (0, 0, 0.46), (0, 0, 0.56), "Root")
    add_bone("Spine", (0, 0, 0.56), (0, 0, 0.70), "Hips", True)
    add_bone("Chest", (0, 0, 0.70), (0, 0, 0.84), "Spine", True)
    add_bone("Neck", (0, 0, 0.84), (0, 0, 0.90), "Chest", True)
    add_bone("Head", (0, 0, 0.90), (0, 0, 1.15), "Neck", True)
    # Eyes bone anchored at eye midline so runtime scale.y drives crisp eye blinking
    add_bone("Eyes", (0, -0.126, 1.032), (0, -0.126, 1.062), "Head", False)

    for side in (-1, 1):
        lbl = "L" if side > 0 else "R"
        add_bone(f"Shoulder.{lbl}", (side * 0.045, 0, 0.785), (side * 0.164, 0.002, 0.740), "Chest")
        add_bone(f"UpperArm.{lbl}", (side * 0.164, 0.002, 0.740), (side * 0.216, 0.006, 0.598), f"Shoulder.{lbl}", True)
        add_bone(f"Forearm.{lbl}", (side * 0.216, 0.006, 0.598), (side * 0.246, -0.002, 0.456), f"UpperArm.{lbl}", True)
        add_bone(f"Hand.{lbl}", (side * 0.246, -0.002, 0.456), (side * 0.256, -0.004, 0.375), f"Forearm.{lbl}", True)

        add_bone(f"Thigh.{lbl}", (side * 0.080, 0, 0.462), (side * 0.080, 0, 0.285), "Hips")
        add_bone(f"Shin.{lbl}", (side * 0.080, 0, 0.285), (side * 0.080, 0, 0.084), f"Thigh.{lbl}", True)
        add_bone(f"Foot.{lbl}", (side * 0.080, 0, 0.084), (side * 0.080, -0.090, 0.020), f"Shin.{lbl}", True)

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def skin_all(arm_obj, body, sleeves_long, forearms_bare, head_exposed, outfits, styles, acc):
    def w_arm(p):
        l = "L" if p.x > 0 else "R"
        if p.z > 0.745:
            t = smoothstep(0.735, 0.775, p.z)
            return {f"UpperArm.{l}": 1.0 - t, f"Shoulder.{l}": t}
        if p.z > 0.620:
            return {f"UpperArm.{l}": 1.0}
        if p.z > 0.576:
            t = smoothstep(0.576, 0.620, p.z)
            return {f"Forearm.{l}": 1.0 - t, f"UpperArm.{l}": t}
        if p.z > 0.470:
            return {f"Forearm.{l}": 1.0}
        if p.z > 0.440:
            t = smoothstep(0.440, 0.470, p.z)
            return {f"Hand.{l}": 1.0 - t, f"Forearm.{l}": t}
        return {f"Hand.{l}": 1.0}

    # Combined Staff_Body weight function (by rest coordinates)
    def w_body(p):
        if p.z > 0.80 and abs(p.x) < 0.09:
            if p.z >= 0.895:
                return {"Head": 1.0}
            if p.z <= 0.830:
                return {"Chest": 1.0}
            t = smoothstep(0.830, 0.885, p.z)
            return {"Chest": 1.0 - t, "Neck": t}
        arm_x_min = 0.122 if p.z >= 0.70 else 0.172
        if abs(p.x) >= arm_x_min and p.z >= 0.34:
            return w_arm(p)
        if p.z > 0.448:
            if abs(p.x) < 0.04 or p.z > 0.472:
                return {"Hips": 1.0}
            l = "L" if p.x > 0 else "R"
            t = smoothstep(0.448, 0.472, p.z)
            return {f"Thigh.{l}": 1.0 - t, "Hips": t}
        l = "L" if p.x > 0 else "R"
        if p.z > 0.310:
            return {f"Thigh.{l}": 1.0}
        if p.z > 0.258:
            t = smoothstep(0.258, 0.310, p.z)
            return {f"Shin.{l}": 1.0 - t, f"Thigh.{l}": t}
        if p.z > 0.102:
            return {f"Shin.{l}": 1.0}
        if p.z > 0.072:
            t = smoothstep(0.072, 0.102, p.z)
            return {f"Foot.{l}": 1.0 - t, f"Shin.{l}": t}
        return {f"Foot.{l}": 1.0}

    add_weights_by_fn(body, arm_obj, w_body)
    add_weights_by_fn(sleeves_long, arm_obj, w_arm)
    add_weights_by_fn(forearms_bare, arm_obj, w_arm)

    # Torso outfits (smooth spine/chest/hip/thigh blend; GMP hood rigid Head!)
    def w_torso(p):
        if p.z >= 0.875:
            return {"Head": 1.0}
        if p.z >= 0.835:
            t = smoothstep(0.835, 0.875, p.z)
            return {"Chest": 1.0 - t, "Head": t}
        if p.z >= 0.72:
            t = smoothstep(0.66, 0.74, p.z)
            return {"Spine": 1.0 - t, "Chest": t}
        if p.z >= 0.56:
            t = smoothstep(0.52, 0.62, p.z)
            return {"Hips": 1.0 - t, "Spine": t}
        thigh_w = 0.42 * (1.0 - smoothstep(0.42, 0.52, p.z))
        side_r = 0.5 if abs(p.x) < 0.03 else (1.0 if p.x < 0 else 0.0)
        return {"Hips": 1.0 - thigh_w, "Thigh.L": thigh_w * (1.0 - side_r), "Thigh.R": thigh_w * side_r}

    for o in outfits.values():
        add_weights_by_fn(o, arm_obj, w_torso)

    # Preserve pre-tagged "Eyes" / "Head" groups on Staff_Head_Exposed!
    hmod = head_exposed.modifiers.new("Armature", "ARMATURE")
    hmod.object = arm_obj
    head_exposed.parent = arm_obj

    # Rigid Head attachments
    for o in [*styles.values(), acc["lab_mask"], acc["glasses"], acc["beard"]]:
        add_weights_by_fn(o, arm_obj, lambda p: {"Head": 1.0})

    add_weights_by_fn(acc["badge"], arm_obj, lambda p: {"Chest": 1.0})
    add_weights_by_fn(acc["clipboard"], arm_obj, lambda p: {"Hand.L": 1.0})
    add_weights_by_fn(acc["briefcase"], arm_obj, lambda p: {"Hand.L": 1.0})
    add_weights_by_fn(acc["repair_kit"], arm_obj, lambda p: {"Hand.R": 1.0})


# ---------------------------------------------------------------------------
# Animations + Automated Floor Grounding & Anti-Clipping Verification
# ---------------------------------------------------------------------------

def world_euler_to_bone_quat(arm_obj, bone_name, rx_deg=0.0, ry_deg=0.0, rz_deg=0.0):
    rest = arm_obj.data.bones[bone_name].matrix_local.to_3x3()
    r_arm = Euler((math.radians(rx_deg), math.radians(ry_deg), math.radians(rz_deg)), "XYZ").to_matrix()
    return (rest.inverted() @ r_arm @ rest).to_quaternion()


def world_offset_to_bone_loc(arm_obj, bone_name, dx=0.0, dy=0.0, dz=0.0):
    rest = arm_obj.data.bones[bone_name].matrix_local.to_3x3()
    return rest.inverted() @ Vector((dx, dy, dz))


def evaluate_mesh_verts(obj):
    deps = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(deps)
    mesh = ev.to_mesh()
    mw = ev.matrix_world
    pts = [mw @ v.co for v in mesh.vertices]
    ev.to_mesh_clear()
    return pts


def build_and_verify_animations(arm_obj, body_obj, outfit_lab, prop_clipboard):
    arm_obj.animation_data_create()
    shoe_indices = [v.index for v in body_obj.data.vertices if v.co.z < 0.088]
    hand_indices = [v.index for v in body_obj.data.vertices if abs(v.co.x) > 0.22 and 0.34 < v.co.z < 0.48]
    scene = bpy.context.scene

    def make_clip(name, frame_end, keyframe_fn, is_sit=False, is_work=False):
        action = bpy.data.actions.new(name=name)
        arm_obj.animation_data.action = action
        for pb in arm_obj.pose.bones:
            pb.rotation_mode = "QUATERNION"
            pb.rotation_quaternion = Quaternion((1, 0, 0, 0))
            pb.location = Vector((0, 0, 0))
            pb.scale = Vector((1, 1, 1))

        def set_rot(bone_name, frame, rx=0.0, ry=0.0, rz=0.0):
            pb = arm_obj.pose.bones[bone_name]
            pb.rotation_quaternion = world_euler_to_bone_quat(arm_obj, bone_name, rx, ry, rz)
            pb.keyframe_insert(data_path="rotation_quaternion", frame=frame)

        def set_loc(bone_name, frame, dx=0.0, dy=0.0, dz=0.0):
            pb = arm_obj.pose.bones[bone_name]
            pb.location = world_offset_to_bone_loc(arm_obj, bone_name, dx, dy, dz)
            pb.keyframe_insert(data_path="location", frame=frame)

        keyframe_fn(set_rot, set_loc, frame_end)

        for fc in action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
                kp.handle_left_type = "AUTO_CLAMPED"
                kp.handle_right_type = "AUTO_CLAMPED"

        # Automated per-frame floor-grounding post-pass: ensure soles NEVER sink below Z = +0.002!
        hips_pb = arm_obj.pose.bones["Hips"]
        hips_rest = arm_obj.data.bones["Hips"].matrix_local.to_3x3()
        hips_rest_inv = hips_rest.inverted()

        for f in range(1, frame_end + 1):
            scene.frame_set(f)
            bpy.context.view_layer.update()
            pts = evaluate_mesh_verts(body_obj)
            min_z = min(pts[i].z for i in shoe_indices)
            # In standing/sitting/work clips keep lowest sole tightly at +0.002m; in Walk only lift dips!
            if min_z < 0.002 or (not name == "Walk" and min_z > 0.008):
                # For Walk only lift dips below +0.002; for others seat cleanly on +0.002
                target_dz = (0.002 - min_z)
                if name == "Walk" and target_dz < 0:
                    continue
                world_loc = hips_rest @ hips_pb.location
                world_loc.z += target_dz
                hips_pb.location = hips_rest_inv @ world_loc
                hips_pb.keyframe_insert(data_path="location", frame=f)

        # Keep Hips.location linear to guarantee zero bezier overshoot below floor
        for fc in action.fcurves:
            if fc.data_path == 'pose.bones["Hips"].location':
                for kp in fc.keyframe_points:
                    kp.interpolation = "LINEAR"

        # Mandatory anti-clipping verification audit across EVERY frame of the clip!
        worst_min_z = 999.0
        worst_low_fwd = 0.0
        worst_work_fwd = 0.0
        min_hand_z = 999.0
        for f in range(1, frame_end + 1):
            scene.frame_set(f)
            bpy.context.view_layer.update()
            b_pts = evaluate_mesh_verts(body_obj)
            o_pts = evaluate_mesh_verts(outfit_lab)
            c_pts = evaluate_mesh_verts(prop_clipboard)
            fz = min(b_pts[i].z for i in shoe_indices)
            worst_min_z = min(worst_min_z, fz)

            if not is_sit:
                low_fwd = max((-p.y for p in b_pts + o_pts if p.z < 0.64), default=0.0)
                worst_low_fwd = max(worst_low_fwd, low_fwd)
                if is_work:
                    h_fwd = max((-b_pts[i].y for i in hand_indices), default=0.0)
                    c_fwd = max((-p.y for p in c_pts), default=0.0)
                    worst_work_fwd = max(worst_work_fwd, h_fwd, c_fwd)
                    hz = min(b_pts[i].z for i in hand_indices)
                    min_hand_z = min(min_hand_z, hz)

        print(f"  AUDIT {name:13s}: min_z={worst_min_z:+.4f}  low_fwd={worst_low_fwd:.3f}  work_fwd={worst_work_fwd:.3f}  min_hand_z={min_hand_z:.3f}")
        assert worst_min_z >= -0.001, f"{name}: shoe sole sank below floor ({worst_min_z})"
        if not is_sit:
            assert worst_low_fwd <= 0.275, f"{name}: lower body forward reach {worst_low_fwd:.3f} exceeds safe clearance!"
        if is_work:
            assert worst_work_fwd <= 0.278, f"{name}: hand/prop forward reach {worst_work_fwd:.3f} exceeds bench clearance!"

        track = arm_obj.animation_data.nla_tracks.new()
        track.name = name
        strip = track.strips.new(name, 1, action)
        strip.action_frame_start = 1
        strip.action_frame_end = frame_end
        arm_obj.animation_data.action = None

    # 1. Idle (gentle breathing & cheerful look)
    def anim_idle(rot, loc, end):
        for f, zb, sw, hy, cp, asw in [
            (1,  0.000,  0.000,  0.0, 0.0,  0.0),
            (15, 0.006,  0.006,  6.0, 2.0,  2.5),
            (29, 0.000,  0.000,  0.0, 0.0,  0.0),
            (43, 0.006, -0.006, -6.0, 2.0, -2.5),
            (57, 0.000,  0.000,  0.0, 0.0,  0.0),
        ]:
            loc("Hips", f, sw, 0.0, zb)
            rot("Hips", f, 0.0, sw * 140.0, 0.0)
            rot("Spine", f, cp * 0.5, -sw * 110.0, 0.0)
            rot("Chest", f, cp, 0.0, hy * 0.25)
            rot("Head", f, -cp * 0.4, 0.0, hy)
            rot("UpperArm.L", f, -4.0 + asw, 12.0, 0.0)
            rot("Forearm.L", f, -16.0, 2.0, 0.0)
            rot("UpperArm.R", f, -4.0 - asw, -12.0, 0.0)
            rot("Forearm.R", f, -16.0, -2.0, 0.0)
            rot("Thigh.L", f, -1.0, 0.0, 2.0)
            rot("Shin.L", f, 2.0, 0.0, 0.0)
            rot("Thigh.R", f, -1.0, 0.0, -2.0)
            rot("Shin.R", f, 2.0, 0.0, 0.0)

    # 2. Walk (jaunty compact stride strictly inside clearance envelope)
    def anim_walk(rot, loc, end):
        frames = [
            (1,  -0.014,  6.0, -22.0,  8.0, 10.0,  16.0, 20.0,  8.0,  18.0, -24.0, -20.0, -20.0, 4.0),
            (6,   0.014,  0.0,  -3.0, 12.0,  0.0,  -6.0, 38.0, 14.0,   0.0, -26.0,   0.0, -26.0, 2.5),
            (11, -0.014, -6.0,  16.0, 20.0,  8.0, -22.0,  8.0, 10.0, -20.0, -20.0,  18.0, -24.0, 4.0),
            (16,  0.014,  0.0,  -6.0, 38.0, 14.0,  -3.0, 12.0,  0.0,   0.0, -26.0,   0.0, -26.0, 2.5),
            (21, -0.014,  6.0, -22.0,  8.0, 10.0,  16.0, 20.0,  8.0,  18.0, -24.0, -20.0, -20.0, 4.0),
        ]
        for (f, hz, hyaw, tl, sl, fl, tr, sr, fr, al, f_l, ar, f_r, cp) in frames:
            loc("Hips", f, 0.0, 0.0, hz)
            rot("Hips", f, 1.5, hyaw * 0.3, hyaw)
            rot("Spine", f, cp * 0.4, -hyaw * 0.2, -hyaw * 0.5)
            rot("Chest", f, cp * 0.6, 0.0, -hyaw * 0.5)
            rot("Head", f, -cp * 0.5, 0.0, hyaw * 0.2)
            rot("Thigh.L", f, tl, 0.0, 0.0)
            rot("Shin.L", f, sl, 0.0, 0.0)
            rot("Foot.L", f, fl, 0.0, 0.0)
            rot("Thigh.R", f, tr, 0.0, 0.0)
            rot("Shin.R", f, sr, 0.0, 0.0)
            rot("Foot.R", f, fr, 0.0, 0.0)
            rot("UpperArm.L", f, al, 12.0, 0.0)
            rot("Forearm.L", f, f_l, 0.0, 0.0)
            rot("UpperArm.R", f, ar, -12.0, 0.0)
            rot("Forearm.R", f, f_r, 0.0, 0.0)

    # 3. Work (elevated compact bench interaction — hands stay inside clearance envelope!)
    def anim_work(rot, loc, end):
        for f, al, fl, ar, fr, hyaw, hp in [
            (1,   0.0, -106.0,  2.0, -110.0,  0.0, 6.0),
            (13, -4.0, -112.0, -2.0, -100.0,  4.0, 8.0),
            (25,  2.0, -100.0, -6.0, -114.0, -4.0, 6.0),
            (37, -3.0, -110.0,  0.0, -104.0,  3.0, 7.0),
            (49,  0.0, -106.0,  2.0, -110.0,  0.0, 6.0),
        ]:
            loc("Hips", f, 0.0, 0.0, 0.0)
            rot("Spine", f, 1.0, 0.0, hyaw * 0.2)
            rot("Chest", f, 1.5, 0.0, hyaw * 0.2)
            rot("Head", f, hp, 0.0, hyaw)
            rot("UpperArm.L", f, al, 14.0, -6.0)
            rot("Forearm.L", f, fl, 0.0, 0.0)
            rot("UpperArm.R", f, ar, -14.0, 6.0)
            rot("Forearm.R", f, fr, 0.0, 0.0)
            rot("Thigh.L", f, -2.0, 0.0, 2.0)
            rot("Shin.L", f, 3.0, 0.0, 0.0)
            rot("Thigh.R", f, -2.0, 0.0, -2.0)
            rot("Shin.R", f, 3.0, 0.0, 0.0)

    # 4. Work_Inspect (clipboard raised near chest, right hand gesturing/checking!)
    def anim_inspect(rot, loc, end):
        for f, r_arm, r_fore, hyaw, hp in [
            (1,   0.0, -108.0,  5.0, 8.0),
            (13, -5.0, -116.0,  8.0, 10.0),
            (25,  2.0, -100.0,  3.0, 6.0),
            (37, -4.0, -114.0,  7.0, 9.0),
            (49,  0.0, -108.0,  5.0, 8.0),
        ]:
            loc("Hips", f, 0.0, 0.0, 0.0)
            rot("Spine", f, 1.0, 0.0, 0.0)
            rot("Chest", f, 1.5, 0.0, 4.0)
            rot("Head", f, hp, 0.0, hyaw)
            rot("UpperArm.L", f, 2.0, 14.0, -10.0)
            rot("Forearm.L", f, -108.0, 0.0, 0.0)
            rot("UpperArm.R", f, r_arm, -14.0, 8.0)
            rot("Forearm.R", f, r_fore, 0.0, 0.0)
            rot("Hips", f, 0.0, 0.0, 0.0)
            rot("Thigh.L", f, -1.0, 0.0, 2.0)
            rot("Shin.L", f, 2.0, 0.0, 0.0)
            rot("Foot.L", f, 0.0, 0.0, 0.0)
            rot("Thigh.R", f, -1.0, 0.0, -2.0)
            rot("Shin.R", f, 2.0, 0.0, 0.0)
            rot("Foot.R", f, 0.0, 0.0, 0.0)

    # 5. Sit (matches WELFARE_SEAT_TOP * SCALE = 0.262m with soles flat at Z=+0.002m!)
    def anim_sit(rot, loc, end):
        for f, br, hyaw, tilt in [
            (1,  0.0,  0.0,  0.0),
            (15, 2.0,  6.0,  2.5),
            (29, 0.0,  0.0,  0.0),
            (43, 2.0, -6.0, -2.5),
            (57, 0.0,  0.0,  0.0),
        ]:
            loc("Hips", f, 0.0, 0.036, -0.184)
            rot("Hips", f, -3.0, 0.0, 0.0)
            rot("Spine", f, 2.0 + br * 0.4, 0.0, 0.0)
            rot("Chest", f, 2.0 + br, 0.0, hyaw * 0.2)
            rot("Head", f, -1.0, tilt, hyaw)
            rot("Thigh.L", f, -84.0, 0.0, 6.0)
            rot("Shin.L", f, 84.0, 0.0, 0.0)
            rot("Foot.L", f, 0.0, 0.0, 0.0)
            rot("Thigh.R", f, -84.0, 0.0, -6.0)
            rot("Shin.R", f, 84.0, 0.0, 0.0)
            rot("Foot.R", f, 0.0, 0.0, 0.0)
            rot("UpperArm.L", f, -16.0, 14.0, 0.0)
            rot("Forearm.L", f, -52.0, 4.0, 0.0)
            rot("UpperArm.R", f, -16.0, -14.0, 0.0)
            rot("Forearm.R", f, -52.0, -4.0, 0.0)

    # 6. Sit_Work (seated studying/eating with hands raised cleanly above tabletop!)
    def anim_sit_work(rot, loc, end):
        for f, l_f, r_f, hp in [
            (1,  -104.0, -108.0, 8.0),
            (13, -112.0, -98.0, 10.0),
            (25, -98.0, -112.0, 7.0),
            (37, -110.0, -100.0, 9.0),
            (49, -104.0, -108.0, 8.0),
        ]:
            loc("Hips", f, 0.0, 0.036, -0.184)
            rot("Hips", f, 1.0, 0.0, 0.0)
            rot("Spine", f, 2.0, 0.0, 0.0)
            rot("Chest", f, 2.5, 0.0, 0.0)
            rot("Head", f, hp, 0.0, 0.0)
            rot("Thigh.L", f, -84.0, 0.0, 6.0)
            rot("Shin.L", f, 84.0, 0.0, 0.0)
            rot("Foot.L", f, 0.0, 0.0, 0.0)
            rot("Thigh.R", f, -84.0, 0.0, -6.0)
            rot("Shin.R", f, 84.0, 0.0, 0.0)
            rot("Foot.R", f, 0.0, 0.0, 0.0)
            rot("UpperArm.L", f, 2.0, 14.0, -6.0)
            rot("Forearm.L", f, l_f, 0.0, 0.0)
            rot("UpperArm.R", f, 2.0, -14.0, 6.0)
            rot("Forearm.R", f, r_f, 0.0, 0.0)

    # 7. Talk (warm conversational gestures)
    def anim_talk(rot, loc, end):
        for f, al, fl, ar, fr, hyaw, tilt in [
            (1,   2.0,  -98.0,  2.0,  -94.0,  0.0,  0.0),
            (13, -2.0, -110.0,  2.0,  -98.0,  6.0,  3.0),
            (25,  2.0,  -92.0, -2.0, -108.0, -5.0, -2.0),
            (37,  0.0, -104.0,  2.0,  -96.0,  5.0,  2.0),
            (49,  2.0,  -98.0,  2.0,  -94.0,  0.0,  0.0),
        ]:
            loc("Hips", f, 0.0, 0.0, 0.0)
            rot("Hips", f, 0.0, 0.0, 0.0)
            rot("Spine", f, 1.0, 0.0, 0.0)
            rot("Chest", f, 1.5, 0.0, hyaw * 0.35)
            rot("Head", f, 0.0, tilt, hyaw)
            rot("UpperArm.L", f, al, 14.0, -6.0)
            rot("Forearm.L", f, fl, 0.0, 0.0)
            rot("UpperArm.R", f, ar, -14.0, 6.0)
            rot("Forearm.R", f, fr, 0.0, 0.0)
            rot("Thigh.L", f, -1.0, 0.0, 2.0)
            rot("Shin.L", f, 2.0, 0.0, 0.0)
            rot("Foot.L", f, 0.0, 0.0, 0.0)
            rot("Thigh.R", f, -1.0, 0.0, -2.0)
            rot("Shin.R", f, 2.0, 0.0, 0.0)
            rot("Foot.R", f, 0.0, 0.0, 0.0)

    # 8. Tired (gentle low-energy slump & slow breath)
    def anim_tired(rot, loc, end):
        for f, cp, hp, zb in [
            (1,  7.0, 12.0, -0.004),
            (29, 10.0, 16.0, -0.008),
            (57, 7.0, 12.0, -0.004),
        ]:
            loc("Hips", f, 0.0, 0.0, zb)
            rot("Hips", f, 0.0, 0.0, 0.0)
            rot("Spine", f, cp * 0.5, 0.0, 0.0)
            rot("Chest", f, cp, 0.0, 0.0)
            rot("Head", f, hp, 3.0, 0.0)
            rot("UpperArm.L", f, -6.0, 12.0, 0.0)
            rot("Forearm.L", f, -22.0, 0.0, 0.0)
            rot("UpperArm.R", f, -6.0, -12.0, 0.0)
            rot("Forearm.R", f, -22.0, 0.0, 0.0)
            rot("Thigh.L", f, -1.0, 0.0, 2.0)
            rot("Shin.L", f, 2.0, 0.0, 0.0)
            rot("Foot.L", f, 0.0, 0.0, 0.0)
            rot("Thigh.R", f, -1.0, 0.0, -2.0)
            rot("Shin.R", f, 2.0, 0.0, 0.0)
            rot("Foot.R", f, 0.0, 0.0, 0.0)

    # 9. Stretch (gentle upright refresh stretch strictly inside clearance envelope)
    def anim_stretch(rot, loc, end):
        for f, zb, cp, hp, a_x, a_y, f_x in [
            (1,  0.000,  0.0,   0.0,  -4.0,  12.0, -16.0),
            (20, 0.006, -5.0,  -9.0,  -4.0, -14.0, -124.0),
            (38, 0.008, -6.0, -10.0,  -6.0, -16.0, -126.0),
            (57, 0.000,  0.0,   0.0,  -4.0,  12.0, -16.0),
        ]:
            loc("Hips", f, 0.0, 0.0, zb)
            rot("Hips", f, 0.0, 0.0, 0.0)
            rot("Spine", f, cp * 0.5, 0.0, 0.0)
            rot("Chest", f, cp, 0.0, 0.0)
            rot("Head", f, hp, 0.0, 0.0)
            rot("UpperArm.L", f, a_x, a_y, 0.0)
            rot("Forearm.L", f, f_x, 0.0, 0.0)
            rot("UpperArm.R", f, a_x, -a_y, 0.0)
            rot("Forearm.R", f, f_x, 0.0, 0.0)
            rot("Thigh.L", f, -1.0, 0.0, 2.0)
            rot("Shin.L", f, 2.0, 0.0, 0.0)
            rot("Foot.L", f, 0.0, 0.0, 0.0)
            rot("Thigh.R", f, -1.0, 0.0, -2.0)
            rot("Shin.R", f, 2.0, 0.0, 0.0)
            rot("Foot.R", f, 0.0, 0.0, 0.0)

    # 10. Celebrate (upbeat two-beat happy bounce & fist pumps)
    def anim_celebrate(rot, loc, end):
        for f, zb, hp, cp, al, fl, ar, fr in [
            (1,  0.000,  0.0,  0.0,  -2.0,  -96.0,  -2.0,  -96.0),
            (10, 0.028, -8.0, -4.0, -10.0, -126.0,  -6.0, -120.0),
            (19, 0.000,  2.0,  2.0,  -2.0,  -96.0,  -2.0,  -96.0),
            (28, 0.028, -8.0, -4.0,  -6.0, -120.0, -10.0, -126.0),
            (37, 0.000,  0.0,  0.0,  -2.0,  -96.0,  -2.0,  -96.0),
        ]:
            loc("Hips", f, 0.0, 0.0, zb)
            rot("Hips", f, 0.0, 0.0, 0.0)
            rot("Spine", f, cp * 0.4, 0.0, 0.0)
            rot("Chest", f, cp, 0.0, 0.0)
            rot("Head", f, hp, 0.0, 0.0)
            rot("UpperArm.L", f, al, -4.0, -4.0)
            rot("Forearm.L", f, fl, 0.0, 0.0)
            rot("UpperArm.R", f, ar, 4.0, 4.0)
            rot("Forearm.R", f, fr, 0.0, 0.0)
            rot("Thigh.L", f, -2.0 if zb > 0.01 else -1.0, 0.0, 2.0)
            rot("Shin.L", f, 6.0 if zb > 0.01 else 2.0, 0.0, 0.0)
            rot("Foot.L", f, 0.0, 0.0, 0.0)
            rot("Thigh.R", f, -2.0 if zb > 0.01 else -1.0, 0.0, -2.0)
            rot("Shin.R", f, 6.0 if zb > 0.01 else 2.0, 0.0, 0.0)
            rot("Foot.R", f, 0.0, 0.0, 0.0)

    make_clip("Idle", 57, anim_idle)
    make_clip("Walk", 21, anim_walk)
    make_clip("Work", 49, anim_work, is_work=True)
    make_clip("Work_Inspect", 49, anim_inspect, is_work=True)
    make_clip("Sit", 57, anim_sit, is_sit=True)
    make_clip("Sit_Work", 49, anim_sit_work, is_sit=True, is_work=True)
    make_clip("Talk", 49, anim_talk)
    make_clip("Tired", 57, anim_tired)
    make_clip("Stretch", 57, anim_stretch)
    make_clip("Celebrate", 37, anim_celebrate)


def print_stats(arm_obj):
    deps = bpy.context.evaluated_depsgraph_get()
    counts = {}
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            ev = obj.evaluated_get(deps)
            m = ev.to_mesh()
            m.calc_loop_triangles()
            counts[obj.name] = len(m.loop_triangles)
            print(f"  MESH {obj.name:22s}: tris={len(m.loop_triangles):4d}")
            ev.to_mesh_clear()

    active_sample = (
        counts["Staff_Body"]
        + counts["Sleeves_Long"]
        + counts["Staff_Head_Exposed"]
        + counts["Outfit_LabCoat"]
        + counts["Hair_quiff"]
        + counts["Acc_Glasses"]
        + counts["Acc_Badge"]
        + counts["Prop_Clipboard"]
    )
    print(f"ACTIVE_SAMPLE_TRIS={active_sample}  ALL_TRIS={sum(counts.values())}  MATERIALS={len(bpy.data.materials)}  BONES={len(arm_obj.data.bones)}")
    assert len(bpy.data.materials) == 1, f"Expected 1 shared material, got {len(bpy.data.materials)}"
    assert active_sample <= 5500, f"Active triangle budget exceeded: {active_sample}"


def main():
    clear_scene()
    mat = create_atlas_material()
    body, sleeves_long, forearms_bare = build_body(mat)
    skull, head_exposed = build_head_exposed(mat)
    outfits = build_outfits(mat)
    styles = build_hairstyles(mat)
    acc = build_accessories_and_props(skull, mat)

    arm_obj = build_armature()
    skin_all(arm_obj, body, sleeves_long, forearms_bare, head_exposed, outfits, styles, acc)
    build_and_verify_animations(arm_obj, body, outfits["lab"], acc["clipboard"])
    print_stats(arm_obj)

    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.context.scene.render.fps = 24
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_animations=True,
        export_nla_strips=True,
        export_def_bones=True,
        export_materials="EXPORT",
    )
    # Clean temporary PNG after packing inside GLB
    if os.path.exists(ATLAS_PNG):
        os.remove(ATLAS_PNG)
    size = os.path.getsize(OUT_GLB)
    print(f"EXPORTED_GLB={OUT_GLB} BYTES={size}")
    assert size < 700_000, f"GLB too large for mobile target: {size}"


if __name__ == "__main__":
    main()
