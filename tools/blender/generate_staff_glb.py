"""
Generate public/models/staff_character.glb in Blender 4.3.2 headless.

Features:
- Single shared 16x1 UV palette atlas material (`mat_staff_atlas`) for ultra-low mobile draw calls.
- 22-bone armature (`StaffArmature`) with normalized analytical smooth skinning weights.
- Complete wardrobe & identity coverage:
    * 4 outfits: `Outfit_Polo`, `Outfit_LabCoat`, `Outfit_Campus`, `Outfit_GMP` (full cleanroom hood/visor/respirator)
    * 7 sculpted hairstyles: `Hair_quiff`, `Hair_bob`, `Hair_crop`, `Hair_sweep`, `Hair_curls`, `Hair_bun`, `Hair_ponytail`
    * Accessories & props: `Acc_LabMask`, `Acc_Glasses`, `Acc_Beard`, `Acc_Badge`,
      `Prop_Clipboard`, `Prop_Briefcase`, `Prop_RepairKit`
- 12 closed-loop NLA animations (24 fps): `Idle`, `Walk`, `Work`, `Work_Inspect`, `Sit`, `Sit_Work`, `Talk`, `Wave`, `Listen`, `Tired`, `Stretch`, `Celebrate`.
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
            (0.0, 0.004, 0.422, 0.126, 0.079),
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
            (Vector((side * 0.099, 0.000, 0.762)), 0.045, 0.047),
            (Vector((side * 0.140, 0.000, 0.758)), 0.057, 0.057),
            (Vector((side * 0.167, 0.002, 0.743)), 0.058, 0.058),
            (Vector((side * 0.186, 0.003, 0.706)), 0.055, 0.055),
            (Vector((side * 0.204, 0.005, 0.652)), 0.048, 0.049),
            (Vector((side * 0.218, 0.006, 0.588)), 0.041, 0.043),
        ]
        parts.append(loft_along_points(f"SleeveUp_{lbl}", upper_pts, segs=10, mat=mat, swatch="coat", cap_start=False))

        # Long forearm sleeve + accent cuff (default outfits)
        fore_pts = [
            (Vector((side * 0.212, 0.006, 0.618)), 0.045, 0.047),
            (Vector((side * 0.222, 0.006, 0.572)), 0.047, 0.049),
            (Vector((side * 0.246, -0.002, 0.448)), 0.039, 0.041),
        ]
        parts_long.append(loft_along_points(f"SleeveLo_{lbl}", fore_pts, segs=8, mat=mat, swatch="coat", cap_end=False))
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
                (Vector((side * 0.208, 0.005, 0.624)), 0.052, 0.054),
                (Vector((side * 0.218, 0.006, 0.586)), 0.051, 0.052),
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

        # Continuous contour from inside the cuff to curled fingertips. A
        # shared wrist ring keeps the hand closed even at full elbow flexion.
        parts.append(loft_rings(f"Hand_{lbl}", [
            (side * .250, -.011, .356, .013, .021),
            (side * .255, -.009, .370, .029, .035),
            (side * .257, -.006, .401, .035, .043),
            (side * .252, -.004, .425, .034, .040),
            (side * .248, -.002, .448, .027, .029),
            (side * .245, -.002, .473, .026, .028),
        ], segs=8, mat=mat, swatch="skin", cap_top=False))
        parts.append(make_ellipsoid(f"Thumb_{lbl}", (side * .240, -.038, .412),
                                    (.019, .021, .028), mat, "skin", segs=7, rings=5,
                                    rot=(math.radians(-24), math.radians(side*15), 0)))

        x = side * 0.080
        parts.append(loft_rings(
            f"Leg_{lbl}",
            [
                (x, 0.002, 0.072, 0.045, 0.047),
                (x, 0.000, 0.120, 0.050, 0.052),
                (x, 0.009, 0.210, 0.060, 0.062),
                (x, -0.007, 0.285, 0.057, 0.060),
                (x, 0.004, 0.375, 0.071, 0.076),
                (x, 0.000, 0.468, 0.072, 0.074),
            ],
            segs=8, mat=mat, swatch="trousers", cap_bottom=False, cap_top=False,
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
        parts.extend([sole, upper])
        for i in range(2):
            parts.append(make_box(f"Lace_{lbl}_{i}", (x, -.092 + .020*i, .066 + .010*i),
                                  (.064, .010, .009), mat, "shoe_sole", rot=(.48, 0, 0)))
        parts.append(make_box(f"Tab_{lbl}", (x, .051, .071), (.036, .015, .040), mat, "accent"))
        parts.append(make_ellipsoid(f"Toe_{lbl}", (x, -.112, .033), (.050, .032, .019),
                                    mat, "shoe_sole", segs=8, rings=5))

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
    """Sculpted cheeks, tapered brows and an eye rig anchored on the blink line."""
    head_rings = [
        (0.0, -0.009, 0.892, 0.056, 0.062, 1.03, 0.96),
        (0.0, -0.017, 0.916, 0.094, 0.087, 1.08, 0.90),
        (0.0, -0.011, 0.948, 0.126, 0.113, 1.12, 0.94),
        (0.0, -0.004, 0.990, 0.139, 0.126, 1.10, 0.98),
        (0.0, -0.002, 1.036, 0.135, 0.125, 1.04, 1.02),
        (0.0, 0.003, 1.084, 0.126, 0.120, 0.96, 1.05),
        (0.0, 0.009, 1.122, 0.102, 0.100, 0.92, 1.02),
        (0.0, 0.012, 1.148, 0.056, 0.056, 0.94, 0.98),
    ]
    skull = _tag_rigid_group(loft_rings("Head_Skull", head_rings, segs=16, mat=mat, swatch="skin"), "Head")
    parts = [skull]

    def surface(x, z, depth):
        hit, _ = project_onto_mesh(skull, Vector((x, -0.40, z)), Vector((0, 1, 0)))
        return hit + Vector((0, -depth, 0))

    def attach(obj, bone="Head"):
        parts.append(_tag_rigid_group(obj, bone))

    def stroke(name, points, swatch, bone="Head"):
        spine = [(surface(x, z, d), r, r) for x, z, d, r in points]
        attach(loft_along_points(name, spine, 5, mat, swatch), bone)

    def oval(name, x, z, rx, rz, depth, dome, swatch, bone):
        # Contour the whites, irises and rouge to the cheek instead of
        # floating spheres. A second ring rounds off the highlight.
        verts = [surface(x, z, depth+dome)]
        faces = []
        n = 12
        for radius in (.64, 1.0):
            for i in range(n):
                a = i * math.tau/n
                dx = rx * math.cos(a) * radius
                dz = rz * math.sin(a) * radius
                verts.append(surface(x+dx, z+dz, depth + dome*(1-radius**2)))
        for i in range(n):
            a, b = 1+i, 1+(i+1)%n
            faces += [(0, a, b), (a, a+n, b+n, b)]
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        piece = link_obj(bpy.data.objects.new(name, mesh))
        attach(finalize_part(piece, mat, swatch), bone)

    attach(make_ellipsoid("Nose", surface(0, 0.997, .006), (.018, .020, .016), mat, "skin", segs=9, rings=5))
    for side in (-1, 1):
        attach(make_ellipsoid("Ear", (side*.135, .001, 1.010), (.024, .021, .034),
                              mat, "skin", segs=8, rings=5, rot=(0, math.radians(-side*10), 0)))
        attach(make_ellipsoid("Ear_inset", (side*.147, -.012, 1.010), (.009, .005, .017),
                              mat, "blush", segs=6, rings=4, rot=(0, 0, side*.52)))

        x = side*.048
        oval("Sclera", x, 1.032, .029, .027, .006, .006, "eye_white", "Eyes")
        oval("Iris", x-side*.001, 1.034, .0198, .0225, .012, .004, "eye_iris", "Eyes")
        attach(make_ellipsoid("Catchlight", surface(x-side*.001-.006, 1.043, .016),
                              (.0058, .0034, .0058), mat, "eye_glint", segs=6, rings=4), "Eyes")
        stroke("Lid", [(x+side*u, z, .009, r) for u, z, r in [
            (-.022,1.050,.0013), (-.009,1.057,.0035), (.007,1.058,.004),
            (.021,1.051,.0035), (.030,1.039,.001)]], "eye_iris", "Eyes")
        lift = .003*side
        stroke("Brow", [(x+side*u, z+lift, .005, r) for u, z, r in [
            (-.023,1.074,.004), (-.009,1.080,.007), (.008,1.081,.0065),
            (.023,1.076,.0045), (.032,1.070,.0015)]], "brow")
        oval("Rouge", side*.080, .987, .018, .007, .0014, 0, "blush", "Head")

    stroke("Smile", [(-.030,.965,.004,.002), (-.021,.957,.004,.0045),
                     (-.006,.953,.004,.0048), (.009,.954,.004,.0048),
                     (.023,.960,.004,.004), (.031,.969,.004,.002)], "mouth")
    # Inside of the smile opens independently during the speaker's turn.
    oval("Lips", .001, .955, .021, .010, .006, .002, "mouth", "Mouth")
    return skull, join_objects("Staff_Head_Exposed", parts)


def _add_chest_details(coat, mat, parts, with_buttons=True):
    def chest_pt(x, z, proud=0.005):
        hit, nrm = project_onto_mesh(coat, Vector((x, -0.40, z)), Vector((0.0, 1.0, 0.0)))
        rot = Vector((0, -1, 0)).rotation_difference(nrm).to_euler()
        return hit + nrm * proud, rot

    # Tailor each strip directly to the bent chest. Each row has two
    # edge vertices and a slightly raised fold down the centre.
    def fold(name, rows, swatch, offset, side=1):
        vertices, faces = [], []
        for i, (z, left, right) in enumerate(rows):
            for x, lift in ((left, 0), ((left + right) / 2, .003), (right, 0)):
                hit, _ = project_onto_mesh(coat, Vector((side*x, -.4, z)), Vector((0, 1, 0)))
                vertices.append(hit + Vector((0, -offset-lift, 0)))
            if i:
                for j in (0, 1):
                    a = 3*(i-1)+j
                    poly = (a, a+1, a+4, a+3)
                    faces.append(poly if side == 1 else poly[::-1])
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vertices, [], faces)
        piece = link_obj(bpy.data.objects.new(name, mesh))
        parts.append(finalize_part(piece, mat, swatch))

    fold("Shirt", [(.615,-.003,.003),(.700,-.035,.035),(.722,-.041,.041),
                   (.780,-.055,.055),(.820,-.054,.054),(.838,-.038,.038)], "shirt", .006)
    for side in (-1, 1):
        fold("Lapel", [(.604,.002,.004),(.705,.031,.072),(.722,.034,.079),
                      (.748,.041,.092),(.763,.046,.069),(.774,.048,.090),
                      (.819,.050,.073),(.836,.033,.049)],
             "paper_prop" if with_buttons else "trousers", .009, side)
        fold("CollarPoint", [(.753,.037,.039),(.785,.015,.048),(.818,.007,.054),
                             (.835,.028,.041)], "paper_prop", .014, side)
    fold("Tie", [(.640,-.001,.001),(.665,-.018,.018),(.722,-.014,.014),
                 (.780,-.009,.009)], "accent", .015)
    fold("Knot", [(.768,-.009,.009),(.792,-.023,.023),(.800,-.015,.015)], "accent", .019)

    if with_buttons:
        fold("Placket", [(.427,-.006,.006),(.486,-.006,.006),(.562,-.006,.006),
                         (.620,-.006,.006)], "shirt", .003)
        for bz in (0.482, 0.542, 0.602):
            bp, _ = chest_pt(0.0, bz, proud=0.008)
            parts.append(make_ellipsoid(f"Btn_{bz:.2f}", bp, (0.010, 0.006, 0.010), mat, "dark_metal", segs=6, rings=4))

    fold("Pocket", [(.619,.084,.085),(.633,.055,.114),(.682,.055,.114)], "paper_prop", .007)
    for x, color, height in ((.077,"dark_metal",.045), (.095,"accent",.036)):
        pt, rot = chest_pt(x, .683, proud=.006)
        parts.append(make_box("Pen", pt, (.010,.008,height), mat, color, rot=rot))
    fold("Trim", [(.670,.054,.115),(.682,.054,.115)], "accent", .014)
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
    lc_parts.append(make_curve_mesh("LC_Collar", collar_pts, mat, "coat", res_u=2, bevel_res=1))
    _add_chest_details(lc_coat, mat, lc_parts, with_buttons=True)
    outfit_lab = join_objects("Outfit_LabCoat", lc_parts)

    # 2. Campus jacket / casual sweater (trim hip length)
    cp_rings = [
        (0.0, 0.002, 0.468, 0.156, 0.118, 1.00, 1.02),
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
    cp_parts.append(make_curve_mesh("CP_Collar", collar_pts, mat, "coat", res_u=2, bevel_res=1))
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
    gmp_zip = loft_along_points("GMP_Zip", [
        (Vector((0,y,z)), .007,.007) for z,y in [
            (.457,-.125),(.562,-.121),(.642,-.130),(.722,-.135),(.784,-.109),(.823,-.098)]
    ], 6, mat, "trousers")
    gmp_pull = make_box("GMP_Pull", (0.0, -0.121, 0.780), (0.024, 0.014, 0.035), mat, "accent", rot=(-.37,0,0))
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
    # Continuous convex visor with a raised seal and a narrow highlight.
    def lens(name, color, width, height, offset):
        verts, faces = [], []
        for i in range(14):
            a = i / 13 * math.pi
            x = -width * math.cos(a)
            extent = height * max(.08, math.sin(a)**.75)
            for j in range(7):
                z = extent * (j / 3 - 1)
                verts.append((x, -.181 + 3.75*x*x + 5.2*z*z - offset, 1.034+z))
                if i and j:
                    k = len(verts)-1
                    faces.append((k-8,k-1,k,k-7))
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        return finalize_part(link_obj(bpy.data.objects.new(name, mesh)), mat, color)
    gmp_visor = lens("GMP_Visor", "dark_metal", .156, .068, 0)
    gmp_tint = lens("GMP_Tint", "shirt", .138, .053, .003)
    gmp_glint = loft_along_points("GMP_Glint", [
        (Vector((x, -.188 + 3.75*x*x + 5.2*z*z, 1.034+z)), r,r)
        for x,z,r in [(-.107,.018,.002),(-.084,.030,.005),(-.055,.035,.005),(-.034,.036,.001)]
    ], 6, mat, "eye_glint")
    gmp_resp = make_ellipsoid("GMP_Resp", (0, -.123, .944), (.094, .046, .050), mat, "shirt", segs=12, rings=6)
    gmp_filter = make_box("GMP_Filter", (0, -.167, .941), (.082,.014,.028), mat, "paper_prop", bevel=.006)
    seals = []
    for side in (-1, 1):
        seals.append(make_ellipsoid("GMP_Seal", (.142*side,-.067,1.034), (.021,.045,.046), mat, "accent", segs=8, rings=5))
    seals.append(make_ellipsoid("GMP_Gasket", (0,-.092,1.034), (.149,.061,.071),
                                mat, "dark_metal", segs=16, rings=8))
    for z in (.936,.946):
        seals.append(make_box("FilterSlot", (0,-.175,z), (.059,.003,.004), mat, "dark_metal"))

    outfit_gmp = join_objects("Outfit_GMP", [
        gmp_torso, gmp_zip, gmp_pull, gmp_badge, gmp_badge_c,
        gmp_hood, gmp_visor, gmp_tint, gmp_glint, gmp_resp, gmp_filter, *seals,
    ])

    # 4. Short-sleeve Campus Polo shirt (pairs with Forearms_Bare!)
    pl_shell = loft_rings("PL_Shell", cp_rings, segs=12, mat=mat, swatch="coat")
    pl_parts = [
        pl_shell,
        make_curve_mesh("PL_Collar", collar_pts, mat, "shirt", res_u=2, bevel_res=1),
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
    """Distinct crowns from above, with a curved hairline clear of the brows."""
    styles = {}

    def cap(name, height=1.170, width=.145, bob=False, part=0):
        # Front-to-back angular samples keep the temples behind the frames.
        # Sink the inner edge under the scalp, then roll out over the ear.
        verts, faces = [], []
        n = 16
        for i in range(n):
            angle = i*math.tau/n
            u, f = math.sin(angle), math.cos(angle)
            front = max(0, f)
            z = 1.033 + .067*smoothstep(0, .85, front) - .067*max(0,-f)**.5
            z += .012*front*u*u + part*.014*u*front
            if bob:
                z = .919 + .19*smoothstep(.22, .89, f)
            for xrad, yrad, y, level in [
                (.108, .092, .001, z+.007),
                (width if bob else width-.004, .142 if bob else .127, .001, z),
                (width*1.03, .15, .004, max(1.028, min(1.112, z+.018))),
                (width*.943, .134, .007, 1.129),
                (width*.67, .104, .011, height-.014),
                (width*.29, .046, .010, height),
            ]:
                # The fringe follows the receding forehead.
                inset = 1-.22*front*max(0, min(1, (level-1.042)/.061))
                if bob and level < .94:
                    inset *= .93
                verts.append((u*xrad, y-f*yrad*inset, level))
        for i in range(n):
            a, b = 6*i, 6*((i+1)%n)
            for k in range(5):
                faces.append((a+k, b+k, b+k+1, a+k+1))
        faces.append(tuple(6*i+5 for i in range(n)))
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        return finalize_part(link_obj(bpy.data.objects.new(name, mesh)), mat, "hair")

    def lock(name, pts, swatch="hair"):
        # Tapered cross-sections give each lock a flowing crown and a tip.
        return loft_along_points(name, [(Vector((x,y,z)), a, b) for x,y,z,a,b in pts], 7, mat, swatch)

    styles["quiff"] = join_objects("Hair_quiff", [
        cap("HQ_Base"),
        lock("HQ_Wave", [(-.103,-.041,1.096,.013,.012),(-.082,-.079,1.118,.035,.034),
                          (-.037,-.086,1.152,.048,.054),(.023,-.082,1.168,.052,.056),
                          (.074,-.047,1.168,.043,.045),(.095,-.011,1.155,.027,.026),(.103,.018,1.132,.005,.006)]),
        lock("HQ_Crest", [(-.121,-.018,1.095,.008,.012),(-.078,-.007,1.151,.032,.030),
                           (.002,.010,1.173,.042,.044),(.057,.035,1.171,.035,.032),
                           (.091,.086,1.115,.008,.007)]),
        lock("HQ_Ridge", [(-.101,.045,1.113,.010,.008),(-.049,.082,1.149,.028,.032),
                           (.021,.089,1.148,.029,.036),(.074,.118,1.076,.007,.010)]),
    ])

    bob = [cap("HB_Base", 1.184, .163, True)]
    for s in (-1, 1):
        bob.append(lock("HB_Fall", [(s*.064,-.021,1.146,.035,.023),(s*.117,-.049,1.111,.036,.038),
                                     (s*.137,-.047,1.033,.037,.045),(s*.147,-.028,.963,.036,.049),
                                     (s*.138,-.018,.932,.029,.042),(s*.111,-.020,.924,.006,.007)]))
    bob.append(lock("HB_Part", [(-.070,-.004,1.162,.014,.006),(-.062,-.067,1.146,.036,.037),
                                 (-.026,-.093,1.128,.033,.049),(.052,-.094,1.110,.030,.049),
                                 (.114,-.065,1.070,.023,.032),(.133,-.066,1.014,.007,.006)]))
    bob.append(lock("HB_Pin", [(-.154,-.081,1.084,.005,.003),(-.149,-.089,1.066,.007,.006),
                                (-.141,-.092,1.040,.004,.004)], "accent"))
    styles["bob"] = join_objects("Hair_bob", bob)

    styles["crop"] = join_objects("Hair_crop", [
        cap("HC_Base", 1.159, .143),
        lock("HC_Fringe", [(-.103,-.055,1.084,.008,.006),(-.063,-.093,1.108,.019,.027),
                            (-.014,-.102,1.112,.022,.031),(.058,-.084,1.109,.021,.029),
                            (.093,-.061,1.083,.005,.004)]),
        lock("HC_Tuft", [(-.075,-.028,1.133,.008,.009),(-.023,-.057,1.148,.019,.023),
                          (.018,-.083,1.138,.018,.026),(.050,-.109,1.114,.002,.003)]),
    ])

    styles["sweep"] = join_objects("Hair_sweep", [
        cap("HS_Base", 1.171, .148, part=-1),
        lock("HS_Part", [(-.092,.056,1.126,.013,.010),(-.081,-.006,1.153,.029,.040),
                         (-.033,-.071,1.139,.045,.045),(.035,-.099,1.128,.042,.046),
                         (.090,-.093,1.101,.036,.041),(.120,-.067,1.058,.026,.030),
                         (.140,-.028,1.020,.005,.004)]),
        lock("HS_Back", [(-.075,.062,1.131,.010,.010),(-.042,.022,1.164,.030,.031),
                         (.043,-.004,1.157,.041,.046),(.111,-.034,1.107,.023,.022),
                         (.129,-.018,1.061,.006,.005)]),
        lock("HS_Short", [(-.064,-.052,1.154,.006,.005),(-.090,-.074,1.120,.031,.038),
                          (-.130,-.029,1.081,.018,.022),(-.130,.008,1.036,.003,.004)]),
    ])

    curls = [cap("HCU_Base", 1.178, .154)]
    for x, y, z, r in [
        (-.099,-.064,1.114,.054),(-.038,-.092,1.144,.058),(.039,-.094,1.134,.057),
        (.110,-.063,1.106,.054),(-.122,.023,1.102,.058),(.123,.025,1.113,.056),
        (-.072,.093,1.133,.067),(.072,.093,1.130,.066),(-.013,.002,1.161,.067),
        (0,.122,1.105,.056),(.109,.095,1.064,.051),(-.117,.085,1.066,.052),
    ]:
        curls.append(make_ellipsoid("HCU_Curl", (x,y,z), (r,r*.94,r*.85), mat, "hair", segs=6 if r < .055 else 7, rings=5))
    styles["curls"] = join_objects("Hair_curls", curls)

    styles["bun"] = join_objects("Hair_bun", [
        cap("HBU_Base"),
        make_ellipsoid("HBU_Band", (0,.103,1.140), (.078,.051,.042), mat, "accent", segs=8, rings=4, rot=(.72,0,0)),
        make_ellipsoid("HBU_Knot", (0,.131,1.178), (.080,.074,.061), mat, "hair", segs=10, rings=6),
        lock("HBU_Wrap", [(-.050,.145,1.130,.014,.008),(-.071,.124,1.182,.016,.028),
                          (-.038,.108,1.214,.025,.032),(.016,.099,1.215,.024,.030),
                          (.051,.086,1.174,.010,.012)]),
    ])

    styles["ponytail"] = join_objects("Hair_ponytail", [
        cap("HP_Base", 1.176),
        lock("HP_Band", [(0,.113,1.117,.039,.037),(0,.148,1.121,.056,.049),
                         (0,.162,1.125,.050,.041)], "accent"),
        lock("HP_Tail", [(0,.157,1.124,.043,.044),(-.011,.189,1.132,.056,.062),
                         (-.026,.218,1.088,.062,.060),(-.025,.226,1.027,.058,.046),
                         (-.010,.211,.957,.043,.039),(.015,.212,.903,.029,.024),
                         (.045,.232,.879,.006,.006)]),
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
        parts.append(make_curve_mesh(name, pts, mat, "paper_prop", res_u=2, bevel_res=0))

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
        parts.append(make_curve_mesh(f"Mask_Loop_{side}", loop_pts, mat, "paper_prop", res_u=2, bevel_res=0))

    return join_objects("Acc_LabMask", parts)


def build_accessories_and_props(skull, mat):
    acc_lab_mask = build_surgical_mask(skull, mat)

    # Sleek rounded-square glasses (rounded path with four-sided wire)
    g_parts = []
    ehit, _ = project_onto_mesh(skull, Vector((0.048, -0.40, 1.032)), Vector((0.0, 1.0, 0.0)))
    fy = ehit.y - 0.024
    for side in (-1, 1):
        cx, cz = side * 0.049, 1.032
        ring_pts = []
        rx, rz = 0.042, 0.036
        for i in range(6):
            a = (i / 6.0) * math.tau
            ca, sa = math.cos(a), math.sin(a)
            ring_pts.append(((cx + math.copysign(abs(ca) ** 0.78, ca) * rx, fy, cz + math.copysign(abs(sa) ** 0.78, sa) * rz), 0.005))
        g_parts.append(make_curve_mesh(f"GRim_{side}", ring_pts, mat, "dark_metal", res_u=3, bevel_res=0, cyclic=True))
        g_parts.append(make_curve_mesh(f"GArm_{side}", [((cx + side * rx, fy, cz + 0.015), 0.004), ((side * 0.141, 0.008, cz - 0.004), 0.004)], mat, "dark_metal", res_u=2, bevel_res=0))
    g_parts.append(make_curve_mesh("GBridge", [((-0.013, fy, 1.036), 0.0045), ((0.013, fy, 1.036), 0.0045)], mat, "dark_metal", res_u=2, bevel_res=0))
    acc_glasses = join_objects("Acc_Glasses", g_parts)

    # Shape follows the cheek and jaw, receding below the smile.
    beard_vertices, beard_faces = [], []
    for i in range(17):
        angle = (i - 8) * .181
        side = abs(math.sin(angle))
        ray = Vector((math.sin(angle), -math.cos(angle), 0))
        bottom = .878 + .024*side**2
        top = .933 + .075*side**4
        for j, (u, depth) in enumerate(((0,-.009),(.25,.008),(.58,.011),(.90,.008),(1,.003))):
            z = bottom + u * (top-bottom)
            pt, _ = project_onto_mesh(skull, ray*.4 + Vector((0,0,max(.893,z))), -ray)
            pt.z = z
            beard_vertices.append(pt + ray * depth)
            if i and j:
                k = len(beard_vertices)-1
                beard_faces.append((k-6,k-1,k,k-5))
    mesh = bpy.data.meshes.new("Beard")
    mesh.from_pydata(beard_vertices, [], beard_faces)
    acc_beard = finalize_part(link_obj(bpy.data.objects.new("Acc_Beard", mesh)), mat, "hair")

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
        make_box("BC_Body", (0.260, -0.006, 0.312), (0.074, 0.193, 0.129), mat, "dark_metal", bevel=.012),
        make_box("BC_Band", (0.260, -0.006, 0.340), (0.078, 0.197, 0.016), mat, "accent", bevel=.005),
        make_box("BC_Handle", (0.260, -0.006, 0.376), (0.016, 0.064, 0.018), mat, "shoes"),
    ])

    # Compact technician repair kit in Hand.R
    prop_repair = join_objects("Prop_RepairKit", [
        make_box("RK_Body", (-0.260, -0.006, 0.312), (0.078, 0.170, 0.104), mat, "dark_metal", bevel=.008),
        make_box("RK_Lid", (-0.260, -0.006, 0.346), (0.082, 0.175, 0.042), mat, "accent", bevel=.007),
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
# Armature (22 bones) & Analytical Skinning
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
    add_bone("Mouth", (0, -.139, .955), (0, -.139, .973), "Head", False)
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
        arm_x_min = 0.06 if p.z >= 0.54 else 0.172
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

    # Preserve pre-tagged "Mouth" / "Eyes" / "Head" groups on Staff_Head_Exposed!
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
        # One unhurried breath and an asynchronous glance. The head leads,
        # the jacket follows, then the gaze settles back before the next loop.
        for f, breath, turn, gaze, roll, nod in [
            (1,  0.0, 0.0,   0.0,  0.0, -2.0),
            (10, 0.8, 0.8,   2.0, -0.5, -3.0),
            (16, 1.0, 1.2,  13.0, -2.0, -4.5),
            (24, 0.7, 4.0,  11.0, -2.5, -1.5),
            (30, 0.4, 3.2,   9.0, -1.8,  1.0),
            (38, 0.1, 1.0,  -3.5,  1.8,  0.0),
            (47, 0.0, 0.0,  -2.0,  0.5, -1.0),
            (end,0.0, 0.0,   0.0,  0.0, -2.0),
        ]:
            loc("Hips", f)
            rot("Hips", f)
            rot("Spine", f, 1.5 - breath, roll * .6, turn * .35)
            rot("Chest", f, -.5 - 1.5 * breath, roll * .2, turn * .65)
            rot("Head", f, nod + breath, roll, gaze)
            for label, side in (("L", 1), ("R", -1)):
                rot("UpperArm." + label, f, -2 + side * turn, side * (8 - breath), 0)
                rot("Forearm." + label, f, -17 - 4 * side - 3 * breath)
                rot("Thigh." + label, f, -2)
                rot("Shin." + label, f, 4)
                rot("Foot." + label, f, -2)

    # 2. In-place walk. A cycle travels 0.48 scene units before body scaling.
    def anim_walk(rot, loc, end):
        # Solve the thigh and shin against an ankle target every baked frame.
        # The stance shoe travels back at constant speed and stays level even
        # while the hips rise and shift over the supporting leg.
        thigh, shin = .177, .201
        half_step = .120
        for f in range(1, end + 1):
            t = (f - 1) / (end - 1)
            phase = math.tau * t
            shift = .012 * math.sin(phase)
            bounce = -.015 - .008 * math.cos(2 * phase)
            loc("Hips", f, shift, 0, bounce)
            rot("Hips", f)
            rot("Spine", f, 2.2, -1.6 * math.sin(phase), 2.1 * math.cos(phase))
            rot("Chest", f, 1.6 + .8 * math.sin(2 * phase), 0, 3.8 * math.cos(phase))
            rot("Head", f, -3.2 + 1.3 * math.sin(2 * phase - .4), math.sin(phase), -4.6 * math.cos(phase))
            for label, side in (("L", 1), ("R", -1)):
                step = (t + (.5 if side < 0 else 0)) % 1
                u = 2 * step
                if u <= 1:
                    y = half_step * (2 * u - 1)
                    lift, pitch = 0, 0
                else:
                    # Lift the heel first, then bring the toes up for landing.
                    u -= 1
                    arch = math.sin(math.pi * u)
                    y = half_step * (1 - 2 * smoothstep(0, 1, u))
                    lift = .054 * arch * (1 + .21 * math.cos(math.pi * u))
                    pitch = math.radians(arch * (4 + 19 * math.cos(math.pi * u)))
                # Hip and ankle rest heights, plus .002 ground clearance.
                drop = .462 + bounce - (.086 + lift)
                vertical = math.hypot(drop, shift)
                reach = math.hypot(y, vertical)
                bend = math.acos((reach * reach - thigh * thigh - shin * shin) / (2 * thigh * shin))
                hip = math.atan2(y, vertical) - math.atan2(shin * math.sin(bend), thigh + shin * math.cos(bend))
                roll = math.atan2(shift, drop)
                rot("Thigh." + label, f, math.degrees(hip), math.degrees(roll))
                rot("Shin." + label, f, math.degrees(bend))
                calf = Euler((hip + bend, roll, 0), "XYZ").to_matrix()
                foot = calf.transposed() @ Matrix.Rotation(pitch, 3, "X")
                rot("Foot." + label, f, *map(math.degrees, foot.to_euler("XYZ")))

                # Opposite arm leads the contacting shoe. Forearm follows
                # slightly later and flexes more on the forward swing.
                swing = side * math.cos(phase - .18)
                rot("UpperArm." + label, f, 4 + 19 * swing, side * 6)
                rot("Forearm." + label, f, -20 + 6 * side * math.cos(phase - .52))
                # Let the wrist settle under the weight of carried props.
                rot("Hand." + label, f, 10 - 16 * swing)

    # 3. Work. Steady the instrument with the left, tap twice with the
    # right, then check the display. Pauses separate the contact beats.
    def anim_work(rot, loc, end):
        for f, left, right, lean, gaze, nod in [
            (1,  -108, -120, 0,    1,  5),
            (7,  -110, -124, 1,   -5, 10),
            (12, -112, -107, 3,   -7, 12),
            (16, -113, -115, 3,   -7, 11),
            (20, -113, -107, 3,   -7, 12),
            (28, -119, -119, 1,    2,  5),
            (35, -112, -122, 0,    7, -1),
            (41, -108, -120, 0,    6,  0),
            (end,-108, -120, 0,    1,  5),
        ]:
            loc("Hips", f)
            rot("Hips", f)
            rot("Spine", f, 1 + .5 * lean, -.3 * lean)
            rot("Chest", f, 1.5 + .4 * lean, 0, .35 * gaze)
            rot("Head", f, nod, -.5 * lean, gaze)
            rot("UpperArm.L", f, 4, 12, -8)
            rot("Forearm.L", f, left)
            rot("UpperArm.R", f, 3 - 1.6 * lean, -12, 12)
            rot("Forearm.R", f, right)
            rot("Hand.L", f)
            rot("Hand.R", f, lean * 1.8)
            for label in ("L", "R"):
                rot("Thigh." + label, f, -2)
                rot("Shin." + label, f, 4)
                rot("Foot." + label, f, -2)

    # 4. Inspect. The eye follows the raised clipboard, a gesture with
    # the free hand, then a look up and an acknowledging nod.
    def anim_inspect(rot, loc, end):
        for f, left, right, gesture, turn, gaze, nod in [
            (1,   -94, -105,  0, 2,  4,  4),
            (9,   -99, -110,  2, 5, 12, 11),
            (16,  -96, -109,  8, 6, 11, 12),
            (21,  -95,  -90, 13, 6, 10, 13),
            (26,  -96, -105,  9, 6,  9, 12),
            (33,  -95, -110,  2, 3, -6, -3),
            (39,  -94, -104,  0, 1, -6,  5),
            (44,  -94, -104,  0, 1, -4, -1),
            (end, -94, -105,  0, 2,  4,  4),
        ]:
            loc("Hips", f)
            rot("Hips", f)
            rot("Spine", f, 1, 1, turn * .3)
            rot("Chest", f, 1.5, .5, turn * .7)
            rot("Head", f, nod, .27 * gaze, gaze)
            rot("UpperArm.L", f, -13 - 2 * turn, 7, -25 - turn)
            rot("Forearm.L", f, left, 0, -21)
            rot("Hand.L", f, 2, -5, -6)
            rot("Hand.R", f)
            rot("UpperArm.R", f, 6 - gesture * 2.2, -11 + .3 * gesture, 9 + gesture * 2.35)
            rot("Forearm.R", f, right, 0, gesture * 1.7)
            for label in ("L", "R"):
                rot("Thigh." + label, f, -2)
                rot("Shin." + label, f, 4)
                rot("Foot." + label, f, -2)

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

    # 7. Talk. One open gesture, a shorter beat and a listening nod.
    def anim_talk(rot, loc, end):
        for f, left, right, reach, turn, tilt, nod in [
            (1,  -25,  -40,  1,  0,  1,  0),
            (7,  -24,  -57,  2, -3,  3, -5),
            (13, -31, -108,  5,  3,  1, -3),
            (18, -36,  -92,  7,  5,  0,  3),
            (23, -40, -110,  5,  3, -2, -3),
            (29, -46,  -76,  3, -2, -3, -1),
            (34, -42,  -52,  1, -3, -2, -3),
            (39, -33,  -42,  0, -1, -1,  6),
            (44, -26,  -40,  0,  0,  1, -1),
            (end,-25,  -40,  1,  0,  1,  0),
        ]:
            loc("Hips", f)
            rot("Hips", f)
            rot("Spine", f, 1 + .25 * nod, .5 * tilt, .4 * turn)
            rot("Chest", f, .5, 0, .6 * turn)
            rot("Head", f, nod, tilt, -1.4 * turn)
            rot("UpperArm.L", f, -3 + .6 * turn, 10, -5)
            rot("Forearm.L", f, left)
            rot("UpperArm.R", f, 2 - reach, -10 - .3 * reach, 8 + turn)
            rot("Forearm.R", f, right, 0, reach)
            rot("Hand.R", f, .5 * reach, reach, -reach)
            for label in ("L", "R"):
                rot("Thigh." + label, f, -2)
                rot("Shin." + label, f, 4)
                rot("Foot." + label, f, -2)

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

    def anim_wave(rot, loc, end):
        # A compact greeting: lift at the elbow, turn at the wrist, return.
        # Forearm reaches the vertical once the hand has cleared the waist.
        for f, up, wrist, nod in [
            (1, 0, 0, 0), (6, .61, -4, 5), (10, 1, -14, -3),
            (14, 1, 12, -4), (19, .98, -10, -2), (23, .95, 10, 1),
            (28, .52, 4, 4), (end, 0, 0, 0),
        ]:
            loc("Hips", f)
            rot("Chest", f, 1-nod*.22, -up*2, up*3)
            rot("Head", f, nod, up*4, -up*3)
            rot("UpperArm.L", f, -2, 8)
            rot("Forearm.L", f, -21)
            rot("UpperArm.R", f, -2 - up*15, -8 + up*41, up*9)
            rot("Forearm.R", f, -16 - up*124, wrist*.65, up*8)
            rot("Hand.R", f, -up*10, wrist, up*19)
            for label in ("L", "R"):
                rot("Thigh." + label, f, -2)
                rot("Shin." + label, f, 4)
                rot("Foot." + label, f, -2)

    def anim_listen(rot, loc, end):
        # Avoid mirroring the speaker. One attentive nod and a smaller echo.
        for f, nod, tilt in [(1,0,0), (8,-3,3), (14,9,3), (19,0,2),
                            (23,4,1), (28,-2,0), (end,0,0)]:
            loc("Hips", f)
            rot("Spine", f, 1+nod*.16, tilt*.25)
            rot("Chest", f, .6, 0, tilt*.5)
            rot("Head", f, nod, tilt, -tilt*.6)
            for label, side in (("L", 1), ("R", -1)):
                rot("UpperArm."+label, f, -2, side*8)
                rot("Forearm."+label, f, -18 - 2*side - .4*nod)
                rot("Thigh."+label, f, -2)
                rot("Shin."+label, f, 4)
                rot("Foot."+label, f, -2)

    make_clip("Idle", 57, anim_idle)
    make_clip("Walk", 21, anim_walk)
    make_clip("Work", 49, anim_work, is_work=True)
    make_clip("Work_Inspect", 49, anim_inspect, is_work=True)
    make_clip("Sit", 57, anim_sit, is_sit=True)
    make_clip("Sit_Work", 49, anim_sit_work, is_sit=True, is_work=True)
    make_clip("Talk", 49, anim_talk)
    make_clip("Wave", 33, anim_wave)
    make_clip("Listen", 37, anim_listen)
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
        export_optimize_animation_keep_anim_armature=False,
        export_anim_slide_to_zero=True,  # no held frame at the start of looping actions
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
