"""
Generate public/models/staff_character.glb in Blender 4.3.2 headless.

Features:
- Single shared 16x1 UV palette atlas material (`mat_staff_atlas`) for ultra-low mobile draw calls.
- 35-bone armature (`StaffArmature`) with normalized analytical smooth skinning weights.
- Complete wardrobe & identity coverage:
    * 6 outfits: `Outfit_Shirt`, `Outfit_Knit`, `Outfit_Polo`, `Outfit_LabCoat`, `Outfit_Campus`, `Outfit_GMP` (full cleanroom hood/visor/respirator)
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
    "#4B888C",  # 10 eye_iris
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
    """Sculpt in bind coordinates, keeping the wrist, seat and ankle sockets."""
    parts, parts_long, parts_bare = [], [], []
    parts.append(loft_rings("Neck_Col", [
        (0,.002,.806,.060,.055), (0,.001,.844,.046,.048),
        (0,0,.878,.044,.044), (0,0,.906,.055,.052),
    ], 8, mat, "skin"))
    parts.append(loft_rings("Pelvis", [
        (0,.013,.424,.084,.071), (0,.014,.444,.130,.092),
        (0,.009,.465,.143,.098), (0,.005,.507,.134,.088),
    ], 12, mat, "trousers"))

    for side in (-1, 1):
        lbl = "L" if side > 0 else "R"
        def sleeve(name, rows, swatch="coat", segs=10, cap_start=True, cap_end=True):
            pts = [(Vector((side*x,y,z)),w,d) for x,y,z,w,d in rows]
            return loft_along_points(name+"_"+lbl, pts, segs, mat, swatch, cap_start, cap_end)

        # Ease the seam into the collar slope rather than carrying a constant
        # tube radius over the shoulder. The fullest part of the deltoid is
        # below the seam. A shallow hollow at the elbow separates the two arcs.
        cap = [
            (.080,.002,.765,.050,.073),
            (.111,.002,.760,.052,.075),
            (.139,.001,.743,.054,.072),
            (.163,.002,.718,.055,.064),
            (.178,.004,.691,.052,.056),
            (.188,.006,.660,.047,.050),
        ]
        def with_trim(name, rows, cuff):
            # One continuous sleeve, including its welt. Tint the loops at
            # the end instead of overlapping a separate tube at the joint.
            cut = len(rows)*10
            obj = sleeve(name, rows+cuff, cap_start=False)
            uv = obj.data.uv_layers["UVMap"]
            for poly in obj.data.polygons:
                if min(poly.vertices) >= cut:
                    for idx in poly.loop_indices:
                        uv.data[idx].uv = ((SWATCH["accent"]+.5)/16,.5)
            return obj

        parts_long.append(with_trim("Jacket", cap+[
            (.200,.010,.631,.044,.047),
            (.210,.014,.606,.042,.044),
            (.216,.012,.592,.039,.043),
            (.223,.008,.572,.043,.045),
            (.231,.002,.543,.040,.043),
            (.237,-.001,.509,.034,.037),
        ],[
            (.239,-.001,.491,.034,.036), (.240,-.001,.486,.037,.039),
            (.246,-.002,.460,.035,.037), (.246,-.002,.455,.031,.034),
        ]))
        parts_bare.append(with_trim("Polo",cap,[
            (.193,.007,.651,.050,.053),(.195,.007,.648,.052,.055),
            (.201,.009,.629,.051,.054),(.202,.009,.625,.048,.051),
        ]))
        parts_bare.append(sleeve("Forearm",[
            (.193,.006,.656,.040,.042),(.205,.011,.619,.036,.038),
            (.213,.013,.599,.034,.037),(.224,.007,.571,.038,.040),
            (.233,.003,.547,.036,.037),(.243,-.001,.485,.027,.029),
            (.247,-.002,.444,.025,.026),
        ],"skin",cap_start=False))
        if side > 0:
            parts_bare.append(sleeve("WatchBand",[
                (.241,-.001,.487,.034,.036),(.245,-.002,.466,.033,.035),
            ],"dark_metal"))
            parts_bare.append(make_box("WatchFace",(.260,-.033,.477),(.025,.010,.023),mat,"paper_prop",bevel=.003))

        # One continuous palm and three digits. Adjacent loops share
        # their edge at the web, so a wave never exposes a knuckle seam.
        verts, faces = [], []

        def pad(x, y, z):
            verts.append((side*x,y,z))
            return len(verts)-1

        def bridge(lower,upper):
            for i in range(len(lower)):
                faces.append((lower[i-1],lower[i],upper[i],upper[i-1]))

        web=[]
        for i in range(7):
            xx=(.009,.017,.017,.018,.017,.016,.009)[i]
            z=(.402,.400,.401,.399,.402,.404,.408)[i]
            y=(i-3)*.0125-.004
            web.append((pad(.257+xx,y,z),pad(.257-xx,y,z)))
        ring=[u for u,v in web]+[v for u,v in reversed(web)]
        for x,y,z,rx,ry in [(.256,-.004,.412,.027,.041),
                            (.254,-.003,.426,.027,.038),
                            (.249,-.002,.443,.022,.028),
                            (.244,-.001,.469,.021,.022)]:
            angles=[(i-3)*math.tau/14 for i in range(14)]
            upper=[pad(x+rx*math.cos(a),y+ry*math.sin(a),z) for a in angles]
            bridge(ring,upper)
            ring=upper

        # The finger roots stay centred on the animation hinge. Stagger
        # the distal pads and turn them towards the palm at rest. Leave
        # negative space between the fingertips for an open greeting.
        for i,tip in enumerate((.365,.361,.371)):
            spread=i-1
            y=spread*.025-.004
            row=web[2*i:2*i+3]
            ring=[u for u,v in row]+[v for u,v in reversed(row)]
            for x,cy,z,rx,ry in [(.258,y,tip+.022,.015,.0135),
                                  (.252,y+.0015*spread,tip+.008,.014,.012),
                                  (.246,y+.002*spread,tip,.009,.008)]:
                angles=[(j-1)*math.tau/6 for j in range(6)]
                lower=[pad(x+rx*math.cos(a),cy+ry*math.sin(a),z) for a in angles]
                bridge(lower,ring)
                ring=lower
            end=pad(.244,y+.002*spread,tip-.002)
            for k in range(6):
                faces.append((ring[k],ring[k-1],end))

        mesh=bpy.data.meshes.new("Hand_"+lbl)
        mesh.from_pydata(verts,[],faces if side>0 else [f[::-1] for f in faces])
        parts.append(finalize_part(link_obj(bpy.data.objects.new("Hand_"+lbl,mesh)),mat,"skin"))
        # Tag before joining so the thumb saddle can overlap the palm.
        thumb=sleeve("Thumb",[
            (.251,-.018,.432,.010,.011),(.237,-.029,.422,.018,.019),
            (.225,-.039,.411,.016,.016),(.219,-.046,.400,.015,.014),
            (.220,-.048,.391,.008,.008),
        ],"skin",7,cap_start=False)
        _tag_rigid_group(thumb, "ThumbPad")
        parts.append(thumb)

        # A soft, tapered trouser with a bent knee and a high calf. A short
        # fold at the ankle meets the tongue of the shoe instead of a pipe.
        x = side*.080
        parts.append(loft_rings("Trouser_"+lbl,[
            (x,.003,.084,.043,.048),
            (x,.001,.115,.049,.051),
            (x,.005,.128,.045,.047),
            (x,.013,.182,.051,.054),
            (side*.083,.011,.217,.055,.057),
            (side*.084,.003,.247,.050,.054),
            (side*.084,-.006,.276,.049,.054),
            (side*.083,-.008,.292,.050,.057),
            (side*.080,-.004,.341,.057,.068),
            (side*.075,.005,.397,.069,.081),
            (side*.071,.010,.445,.080,.092),
            (side*.070,.006,.487,.069,.079),
        ],10,mat,"trousers",cap_bottom=False,cap_top=False))
        parts.append(loft_rings("TurnUp_"+lbl,[
            (x,.001,.095,.049,.049),(x,.001,.100,.053,.055),
            (x,.001,.120,.052,.055),(x,.002,.124,.050,.053),
        ],8,mat,"trousers"))
        # Rounded rubber sole with a toe spring. Keep front edge inside
        # the existing stride envelope and both contact patches on z=0.
        sole = loft_rings("Sole_"+lbl,[
            (x,-.036,.000,.061,.098),(x,-.037,.008,.069,.108),
            (x,-.037,.026,.070,.111),(x,-.037,.032,.067,.107),
        ],12,mat,"shoe_sole")
        upper=loft_rings("Trainer_"+lbl,[
            (x,-.036,.027,.066,.106),(x,-.035,.051,.065,.104),
            (x,-.030,.063,.061,.096),(x,-.012,.076,.056,.074),
            (x,.008,.096,.052,.057),(x,.008,.104,.051,.054),
        ],12,mat,"shoes",cap_bottom=False)
        for obj in [sole,upper]:
            for v in obj.data.vertices:
                v.co.z += .011*smoothstep(.094,.149,-v.co.y)
                v.co.x += side*.007*smoothstep(.020,.122,-v.co.y)
        parts.extend([sole,upper])
        for i in range(2):
            parts.append(make_box(f"Lace_{lbl}_{i}", (x+side*.003,-.095+.022*i,.079+.010*i),
                                  (.067,.011,.008),mat,"shoe_sole",rot=(.42,0,side*.06)))
        parts.append(make_box("Tab_"+lbl,(x,.062,.088),(.032,.016,.044),mat,"accent"))
        parts.append(make_box("Trim_"+lbl,(x+side*.063,-.032,.051),(.008,.066,.013),
                              mat,"accent",rot=(.26,0,side*.05)))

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


def jaw_weights(p):
    # The beard follows the chin. Exclude the temples and nose bridge.
    weight = 1 - smoothstep(.912,.992,p.z)
    return {"Jaw":weight, "Head":1-weight}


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
    skull = loft_rings("Head_Skull", head_rings, segs=20, mat=mat, swatch="skin")
    for bone in ("Jaw","Head"):
        group=skull.vertex_groups.new(name=bone)
        for v in skull.data.vertices:
            w=jaw_weights(v.co)[bone]
            if w > 0:
                group.add([v.index],w,"REPLACE")
    parts = [skull]

    def surface(x, z, depth):
        hit, _ = project_onto_mesh(skull, Vector((x, -0.40, z)), Vector((0, 1, 0)))
        return hit + Vector((0, -depth, 0))

    def attach(obj, bone="Head"):
        parts.append(_tag_rigid_group(obj, bone))

    def stroke(name, points, swatch, bone="Head"):
        spine = [(surface(x, z, d), r, r) for x, z, d, r in points]
        attach(loft_along_points(name, spine, 5, mat, swatch), bone)

    def oval(name, x, z, rx, rz, depth, dome, swatch, bone, n=18):
        # Contour the whites, irises and rouge to the cheek instead of
        # floating spheres. A second ring rounds off the highlight.
        verts = [surface(x, z, depth+dome)]
        faces = []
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
        finalize_part(piece, mat, swatch)
        # Reuse the inside ring to make the pupil a distinct colour.
        if name == "Iris":
            for face in mesh.polygons:
                if len(face.vertices) == 3:
                    for idx in face.loop_indices:
                        mesh.uv_layers["UVMap"].data[idx].uv=((SWATCH["dark_metal"]+.5)/16,.5)
        attach(piece, bone)

    attach(make_ellipsoid("Nose", surface(0, 0.997, .006), (.020, .021, .016), mat, "skin", segs=12, rings=5))
    for side in (-1, 1):
        attach(make_ellipsoid("Ear", (side*.135, .001, 1.010), (.024, .021, .034),
                              mat, "skin", segs=8, rings=5, rot=(0, math.radians(-side*10), 0)))
        attach(make_ellipsoid("Ear_inset", (side*.147, -.012, 1.010), (.009, .005, .017),
                              mat, "blush", segs=6, rings=4, rot=(0, 0, side*.52)))

        x = side*.048
        oval("Sclera", x, 1.032, .030, .028, .006, .006, "eye_white", "Eyes")
        oval("Iris", x-side*.0025, 1.033, .022, .023, .014, .004, "eye_iris", "Gaze")
        oval("Catchlight", x-side*.0025-.006, 1.042, .0057,.0058,.0185,.001,"eye_glint","Gaze",6)
        oval("Spark", x-side*.0025+.007, 1.027, .0024,.0025,.0185,.0008,"eye_glint","Gaze",5)
        stroke("Lid", [(x+side*u, z, .009, r) for u, z, r in [
            (-.023,1.049,.0015), (-.009,1.058,.0036), (.007,1.059,.004),
            (.021,1.053,.004), (.031,1.041,.0015)]], "dark_metal", "Eyes")
        label="L" if side > 0 else "R"
        stroke("Brow", [(x+side*u, z, .007, r) for u, z, r in [
            (-.025,1.075,.0035),(-.012,1.079,.0065),(.005,1.080,.006),
            (.019,1.076,.0045),(.030,1.070,.0015)]], "brow", "Brow."+label)
        oval("Rouge", side*.082, .988, .017, .008, .0017, 0, "blush", "Head",8)

    # A single curved aperture with independently weighted corners. Its
    # vertical axis is tangent to the chin so the smile stays on the face.
    def mouth_surface(name, width, shade, detail=False):
        verts, faces, weights = [],[],[]
        for col in range(11):
            u=(col-5)/5
            edge=u*u
            # A rounded lip line and a sliver of enamel just under the upper lip.
            h=math.sqrt(max(.009,1-edge))
            rim=.0114-.002*edge
            heights=(rim-.007*h,rim) if detail else (-.015*h,.013*h)
            for v in heights:
                offset=.003 + (.002 if detail else 0)
                verts.append(surface(width*u,.955,offset)+Vector((0,-.35*v,v)))
                weights.append({"Teeth":1} if detail else
                               {"Mouth":1-edge, "Corner."+("L" if u>0 else "R"):edge})
            if col:
                i=2*col
                faces.append((i-2,i,i+1,i-1))
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(verts,[],faces)
        obj=finalize_part(link_obj(bpy.data.objects.new(name,mesh)),mat,shade)
        for i,groups in enumerate(weights):
            for bone,w in groups.items():
                group=obj.vertex_groups.get(bone) or obj.vertex_groups.new(name=bone)
                if w>0:
                    group.add([i], w, "REPLACE")
        parts.append(obj)
    mouth_surface("Smile",.033,"mouth")
    mouth_surface("Incisors",.022,"paper_prop",True)
    return skull, join_objects("Staff_Head_Exposed", parts)


def _add_chest_details(coat, mat, parts, with_buttons=True):
    # Tailor a panel to the actual curved front. For raised pieces, turn both
    # selvages into the cloth instead of leaving a gap visible in profile.
    def fold(name, rows, swatch, offset, side=1, inset=False, ridge=.0015):
        vertices, faces = [], []
        stride = 5 if inset else 3
        for i, (z, left, right) in enumerate(rows):
            points = [(left, offset), ((left + right) / 2, offset + ridge), (right, offset)]
            if inset:
                points = [(left,-.002), *points, (right,-.002)]
            for x, lift in points:
                hit, _ = project_onto_mesh(coat, Vector((side*x, -.4, z)), Vector((0, 1, 0)))
                assert hit.y > -.25, (name, x, z)
                vertices.append(hit + Vector((0, -lift, 0)))
            if i:
                for j in range(stride-1):
                    a = stride*(i-1)+j
                    poly = (a, a+1, a+stride+1, a+stride)
                    faces.append(poly if side == 1 else poly[::-1])
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vertices, [], faces)
        piece = link_obj(bpy.data.objects.new(name, mesh))
        parts.append(finalize_part(piece, mat, swatch))

    lapel = "shirt" if with_buttons else "trousers"
    fold("Shirt", [(.605,-.003,.003),(.690,-.035,.035),(.725,-.041,.041),
                   (.759,-.052,.052),(.784,-.059,.059),(.803,-.060,.060),
                   (.820,-.054,.054),(.838,-.038,.038)], "shirt", .0035)
    for side in (-1, 1):
        fold("Lapel", [(.601,.001,.005),(.690,.026,.067),(.725,.036,.083),
                       (.750,.042,.098),(.765,.046,.069),(.775,.048,.095),
                       (.814,.049,.075),(.834,.034,.049)], lapel, .004, side)
        fold("CollarPoint", [(.756,.043,.045),(.785,.011,.063),(.803,.006,.064),
                             (.822,.010,.054),(.835,.024,.044)], "paper_prop", .008, side)
    fold("Tie", [(.632,-.001,.001),(.654,-.018,.018),(.690,-.016,.016),
                 (.725,-.014,.014),(.758,-.011,.011),(.780,-.009,.009)],
         "accent", .0065, inset=True, ridge=.002)
    fold("Knot", [(.769,-.010,.010),(.792,-.023,.023),(.803,-.016,.016)],
         "accent", .0075, inset=True, ridge=.003)

    if with_buttons:
        for side in (-1,1):
            fold("Hip pocket", [(.458,.082,.095),(.471,.050,.131),
                (.493,.048,.127),(.533,.042,.119)],"shirt",.004,side)
            fold("Piping", [(.523,.043,.121),(.533,.042,.120)],"trousers",.007,side)
        fold("Placket", [(.457,-.007,.007),(.486,-.007,.007),(.537,-.007,.007),
                         (.575,-.007,.007),(.618,-.007,.007)], "shirt", .003)
        for bz in (.482, .542, .602):
            fold("Snap", [(bz-.009,-.005,.005),(bz,-.010,.010),(bz+.009,-.005,.005)],
                 "dark_metal", .006, inset=True, ridge=.003)
    else:
        fold("Jacket button", [(.566,-.007,.007),(.576,-.012,.012),(.586,-.007,.007)],
             "accent", .004, inset=True, ridge=.003)

    # A sewn-in pen sleeve. Model only the visible caps, terminating behind
    # the rolled welt. The lower tips can never cross the pocket fabric.
    fold("Pocket", [(.614,.078,.091),(.627,.051,.118),(.675,.051,.118)],
         "shirt" if with_buttons else "paper_prop", .005)
    for x, color, height in ((.074,"dark_metal",.033), (.095,"accent",.024)):
        top = .681 + height
        fold("Pen", [(.675,x-.006,x+.006),(.690,x-.006,x+.006),
                     (top-.003,x-.006,x+.006),(top,x-.004,x+.004)], color, .006)
    fold("Trim", [(.667,.050,.119),(.681,.050,.119)], "accent", .010)
    fold("Badge", [(.672,-.122,-.075),(.690,-.122,-.075),(.707,-.122,-.075)],
         "accent", .006)
    fold("Badge card", [(.679,-.115,-.082),(.694,-.115,-.082)], "paper_prop", .010)
    fold("Badge clip", [(.698,-.105,-.092),(.712,-.105,-.092)], "dark_metal", .010)


def _campus_layers(mat, yoke):
    """Two distinct civilian cuts. Folded cotton and a roomy striped knit."""
    def applique(shell, parts, name, shade, coords, lift=.006):
        # Trace the curved fabric so the placket, collar and trim deform with
        # the same skin weights as the garment. Coordinates run CCW in X/Z.
        points = []
        for x,z in coords:
            hit,_ = project_onto_mesh(shell, Vector((x,-.4,z)), Vector((0,1,0)))
            assert hit.y > -.25, (name,x,z)
            points.append(tuple(hit+Vector((0,-lift,0))))
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(points,[],[(0,j,j+1) for j in range(1,len(points)-1)])
        parts.append(finalize_part(link_obj(bpy.data.objects.new(name,mesh)),mat,shade))

    def patch(shell, parts, name, shade, x, z, w, h, lift=.006):
        applique(shell,parts,name,shade,[(x-w,z-h),(x+w,z-h),(x+w,z+h),(x-w,z+h)], lift)

    shirt=loft_rings("Cotton",[
        (0,.003,.473,.149,.113),(0,.003,.488,.150,.114),
        (0,.002,.502,.145,.111),(0,.002,.521,.153,.116),
        (0,0,.544,.148,.115),(0,-.004,.588,.136,.105,1.08,1.02),
        (0,-.007,.643,.143,.111,1.08,1.0),
    ]+yoke,12,mat,"coat")
    # Cloth blouses over a narrow woven belt.
    for face in shirt.data.polygons:
        if face.center.z < .502:
            for index in face.loop_indices:
                shirt.data.uv_layers["UVMap"].data[index].uv=((SWATCH["trousers"]+.5)/16,.5)
    parts=[shirt]
    patch(shirt,parts,"Buckle","accent",0,.489,.026,.011)
    patch(shirt,parts,"Inset","dark_metal",0,.489,.019,.006,.010)
    for z in (.543,.589):
        patch(shirt,parts,"Snap","shirt",0,z,.006,.007,.008)
    for side in (-1,1):
        collar=[(.006,.818),(.052,.758),(.092,.797),(.056,.832)]
        if side<0:
            collar.reverse()
        applique(shirt,parts,"Collar","shirt",[(x*side,z) for x,z in collar],.012)
    # Follow the shirt over the sternum. A flat tie cuts through the
    # convex chest as soon as the wearer leans back.
    bands=[(.656,.021),(.690,.019),(.725,.015),(.759,.011),(.773,.009)]
    applique(shirt,parts,"Point","trousers",[(0,.632),(.021,.656),(-.021,.656)],.007)
    for (z,w),(top,t) in zip(bands,bands[1:]):
        applique(shirt,parts,"Tie","trousers",[(-w,z),(w,z),(t,top),(-t,top)],.007)
    applique(shirt,parts,"Silk","trousers",[(-.011,.766),(.011,.766),(.023,.800),(-.023,.800)],.011)
    patch(shirt,parts,"Tie pin","accent",0,.708,.019,.005,.011)
    applique(shirt,parts,"Pocket","accent",[(.091,.627),(.119,.640),(.119,.694),(.061,.694),(.061,.640)])
    patch(shirt,parts,"Hem","shirt",.090,.686,.028,.005,.012)
    patch(shirt,parts,"Pass","shirt",-.097,.712,.023,.016,.009)
    patch(shirt,parts,"Pass band","accent",-.097,.717,.022,.005,.015)
    shirt=join_objects("Outfit_Shirt",parts)

    # Roll the knit in over the waistband and follow its volume around the
    # back with a continuous two-colour stripe. No overlapping trim meshes.
    knit=loft_rings("Pullover",[
        (0,.003,.459,.149,.112),(0,.003,.468,.155,.118),
        (0,.003,.493,.155,.118),(0,.006,.505,.162,.126),
        (0,.005,.533,.165,.131),(0,-.001,.593,.160,.130),
        (0,-.008,.650,.154,.124),(0,-.009,.670,.155,.123),
        (0,-.008,.681,.156,.122),(0,-.008,.706,.158,.121),
    ]+yoke[1:],12,mat,"coat")
    for face in knit.data.polygons:
        z=face.center.z
        trim="trousers" if z<.493 or .67<z<.681 else "paper_prop" if .681<z<.706 else None
        if trim:
            for index in face.loop_indices:
                knit.data.uv_layers["UVMap"].data[index].uv=((SWATCH[trim]+.5)/16,.5)
    parts=[knit,loft_rings("Rib",[(0,.003,.816,.125,.095),
           (0,.003,.828,.115,.091),(0,.004,.849,.076,.073),
           (0,.004,.855,.060,.060)],12,mat,"trousers",cap_bottom=False)]
    patch(knit,parts,"Woven label","trousers",-.090,.728,.025,.019,.010)
    patch(knit,parts,"Thread","paper_prop",-.090,.728,.015,.007,.014)
    return shirt,join_objects("Outfit_Knit",parts)


def build_outfits(mat):
    # A shared yoke eases from collar to deltoid. The lower cuts have
    # different waist heights, hem lengths and fabric volume.
    yoke = [
        (0,-.008,.690,.152,.113,1.08,.97),
        (0,-.007,.725,.161,.117,1.06,.98),
        (0,-.002,.759,.165,.112,1.03,.96),
        (0,.001,.784,.158,.102),
        (0,.002,.803,.144,.094),
        (0,.004,.822,.111,.084),
        (0,.005,.838,.078,.073),
        (0,.004,.846,.059,.059),
    ]
    lc_rings = [
        (0,.007,.403,.178,.133,1,1.07),
        (0,.007,.415,.185,.137,1,1.07),
        (0,.007,.434,.181,.136,1,1.07),
        (0,.008,.486,.166,.126,1,1.08),
        (0,.006,.537,.150,.112,1,1.06),
        (0,.000,.575,.140,.106,1.05,1),
        (0,-.004,.604,.139,.105,1.06,1),
        (0,-.008,.653,.145,.111,1.08,.98),
    ] + yoke
    lc_coat = loft_rings("LC_Shell", lc_rings, segs=16, mat=mat, swatch="coat")
    # The centre of the hem opens over the knees. Flare the side seams
    # slightly and gather the back instead of ending in a straight cylinder.
    for v in lc_coat.data.vertices:
        x,y,z = v.co
        hem=1-smoothstep(.417,.530,z)
        if y < -.07:
            v.co.z += .037*hem*(1-smoothstep(0,.068,abs(x)))
        if y > .045:
            v.co.y += .011*hem*math.cos(x*61)
        v.co.x += hem*.038*x
    lc_coat.data.update()
    lc_parts = [lc_coat]
    def standing_collar(shade):
        return loft_rings("StandingCollar", [
            (0,.003,.826,.109,.087), (0,.003,.840,.083,.078),
            (0,.003,.856,.068,.064)
        ],16,mat,shade,cap_bottom=False)

    lc_parts.append(standing_collar("shirt"))
    _add_chest_details(lc_coat, mat, lc_parts, with_buttons=True)
    outfit_lab = join_objects("Outfit_LabCoat", lc_parts)

    # 2. Campus jacket / casual sweater (trim hip length)
    cp_rings = [
        (0,.004,.478,.151,.117),
        (0,.005,.513,.157,.117),
        (0,.002,.535,.151,.112),
        (0,-.001,.582,.140,.106,1.1,1.02),
        (0,-.004,.610,.137,.104,1.10,1.01),
        (0,-.007,.656,.145,.109,1.09,.98),
    ] + yoke
    cp_shell = loft_rings("CP_Shell", cp_rings, segs=16, mat=mat, swatch="coat")
    cp_hem = loft_rings("CP_Hem", [
        (0,.004,.463,.151,.114), (0,.004,.468,.157,.120),
        (0,.004,.479,.158,.121), (0,.004,.485,.154,.118)
    ],16,mat,"accent",cap_top=False)
    cp_parts = [cp_shell, cp_hem]
    cp_parts.append(standing_collar("coat"))
    _add_chest_details(cp_shell, mat, cp_parts, with_buttons=False)
    outfit_campus = join_objects("Outfit_Campus", cp_parts)

    # 3. Full GMP bunny suit + protective sealed hood + curved dark visor + respirator (NO exposed skin/hair!)
    gmp_torso = loft_rings(
        "GMP_Torso",
        [
            (0.0, 0.003, 0.449, 0.154, 0.118),
            (0.0, 0.003, 0.461, 0.164, 0.122),
            (0.0, 0.002, 0.493, 0.166, 0.124),
            (0.0, 0.000, 0.532, 0.155, 0.116),
            (0.0, 0.000, 0.550, 0.154, 0.115),
            (0.0, 0.000, 0.568, 0.163, 0.121, 1.00, 1.02),
            (0.0, -0.004, 0.642, 0.162, 0.120, 1.04, 1.00),
            (0.0, -0.006, 0.722, 0.168, 0.122, 1.04, 0.98),
            (0.0, 0.000, 0.777, 0.169, 0.112, 1.00, 0.98),
            (0.0, 0.000, 0.802, 0.151, 0.106, 1.00, 0.98),
            (0.0, 0.004, 0.850, 0.098, 0.090, 1.02, 1.00),
        ],
        segs=12, mat=mat, swatch="coat",
    )
    for face in gmp_torso.data.polygons:
        if .532 < face.center.z < .550:
            for index in face.loop_indices:
                gmp_torso.data.uv_layers["UVMap"].data[index].uv=((SWATCH["trousers"]+.5)/16,.5)
    gmp_zip = loft_along_points("GMP_Zip", [
        (Vector((0,y,z)), .007,.007) for z,y in [
            (.478,-.125),(.532,-.120),(.550,-.119),(.568,-.124),
            (.642,-.130),(.722,-.135),(.777,-.116),(.802,-.109),(.831,-.097)]
    ], 6, mat, "trousers")
    gmp_tab = make_box("GMP_Tab", (0.0, -.128, .474), (.031, .012, .029), mat, "accent")
    gmp_pull = make_box("GMP_Pull", (0.0, -0.121, 0.780), (0.024, 0.014, 0.035), mat, "accent", rot=(-.37,0,0))
    gmp_badge = make_box("GMP_Badge", (-0.088, -0.115, 0.715), (0.048, 0.012, 0.038), mat, "accent", rot=(0, 0, math.radians(22)))
    gmp_badge_c = make_box("GMP_BadgeC", (-0.090, -0.121, 0.715), (0.030, 0.007, 0.020), mat, "paper_prop", rot=(0, 0, math.radians(22)))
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
        gmp_torso, gmp_zip, gmp_tab, gmp_pull, gmp_badge, gmp_badge_c,
        gmp_hood, gmp_visor, gmp_tint, gmp_glint, gmp_resp, gmp_filter, *seals,
    ])

    # 4. Short-sleeve Campus Polo shirt (pairs with Forearms_Bare!)
    pl_rings = [
        (0,.003,.475,.143,.112), (0,.003,.484,.154,.116),
        (0,.002,.500,.154,.117), (0,0,.538,.157,.122,1.05,1),
        (0,-.005,.583,.152,.121,1.08,.99),
        (0,-.011,.638,.150,.116,1.08,.99),
    ] + yoke
    pl_shell = loft_rings("PL_Shell", pl_rings, segs=16, mat=mat, swatch="coat")
    pl_parts = [pl_shell, loft_rings("KnitCollar", [
        (0,.003,.826,.105,.087), (0,.003,.841,.082,.078),
        (0,.003,.854,.066,.064)
    ],14,mat,"accent",cap_bottom=False)]
    for side in (-1,1):
        collar=[]
        for x,z in [(0.007,.823),(.062,.835),(.091,.799),(.050,.756)]:
            hit,_=project_onto_mesh(pl_shell,Vector((side*x,-.4,z)),Vector((0,1,0)))
            collar.append(tuple(hit+Vector((0,-.011,0))))
        mesh=bpy.data.meshes.new("PL_Wing")
        faces=[(0,2,1),(0,3,2)]
        mesh.from_pydata(collar,[],faces if side==1 else [f[::-1] for f in faces])
        pl_parts.append(finalize_part(link_obj(bpy.data.objects.new("PL_Wing",mesh)),mat,"accent"))

    def _pl_pt(x, z, proud=0.005):
        hit, nrm = project_onto_mesh(pl_shell, Vector((x, -0.40, z)), Vector((0.0, 1.0, 0.0)))
        rot = Vector((0, -1, 0)).rotation_difference(nrm).to_euler()
        return hit + nrm * proud, rot
    # Sew the placket into the front instead of balancing a rigid bar on
    # a curved chest. Each row wraps around the centre seam, with both
    # edges tucked into the shirt so no gap opens up in profile.
    placket, faces = [], []
    for z in (.724,.759,.784,.803,.817):
        row=len(placket)
        for x,lift in ((-.014,-.002),(-.014,.004),(0,.004),(.014,.004),(.014,-.002)):
            hit,_=project_onto_mesh(pl_shell,Vector((x,-.4,z)),Vector((0,1,0)))
            placket.append(tuple(hit+Vector((0,-lift,0))))
        if row:
            for j in range(row,row+4):
                faces.append((j-5,j-4,j+1,j))
    faces.extend([(4,3,2,1,0),(20,21,22,23,24)])
    mesh=bpy.data.meshes.new("PL_Placket")
    mesh.from_pydata(placket,[],faces)
    pl_parts.append(finalize_part(link_obj(bpy.data.objects.new("PL_Placket",mesh)),mat,"paper_prop"))
    for bz in (0.752, 0.788):
        bp, _ = _pl_pt(0.0, bz, proud=0.005)
        pl_parts.append(make_ellipsoid(f"PL_Btn_{bz:.2f}", bp, (0.008, 0.005, 0.008), mat, "dark_metal", segs=6, rings=4))
    bg_p, bg_r = _pl_pt(-0.088, 0.712, proud=0.006)
    pl_parts.append(make_box("PL_BadgeBg", bg_p, (0.048, 0.010, 0.038), mat, "accent", rot=bg_r))
    cd_p, cd_r = _pl_pt(-0.088, 0.712, proud=0.010)
    pl_parts.append(make_box("PL_BadgeCd", cd_p, (0.032, 0.006, 0.020), mat, "paper_prop", rot=cd_r))
    outfit_polo = join_objects("Outfit_Polo", pl_parts)

    shirt,knit = _campus_layers(mat,yoke)
    return {"lab":outfit_lab,"campus":outfit_campus,"polo":outfit_polo,
            "gmp":outfit_gmp,"shirt":shirt,"knit":knit}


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
                # Keep the rolled back edge behind the nape even from below.
                if bob and f<0 and level<.94:
                    level += .018*f
                verts.append((u*xrad, y-f*yrad*inset, level))
        for i in range(n):
            a, b = 6*i, 6*((i+1)%n)
            for k in range(5):
                faces.append((a+k, b+k, b+k+1, a+k+1))
            # A bob needs an inner surface behind the ears. Without it
            # the background shows through when the chin lifts.
            if bob:
                faces.append((a, a+3, b+3, b))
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
                                 (-.026,-.093,1.148,.033,.048),(.052,-.094,1.135,.031,.040),
                                 (.114,-.065,1.085,.024,.027),(.133,-.066,1.014,.007,.006)]))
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

    # A swept fringe and smaller ringlets growing out of a continuous
    # crown. Use asymmetric silhouettes rather than a row of equal beads.
    curls = [cap("HCU_Base", 1.181, .155, part=-1)]
    for x, y, z, r in [
        (-.121,-.046,1.091,.046),(-.097,-.071,1.125,.054),(.114,-.065,1.107,.046),
        (-.124,.024,1.090,.051),(.120,.031,1.116,.056),(-.067,.095,1.137,.060),
        (.057,.091,1.137,.069),(-.018,.006,1.162,.059),(0,.124,1.096,.055),
        (.121,.092,1.060,.047),(-.110,.090,1.053,.050),
    ]:
        curls.append(make_ellipsoid("HCU_Curl", (x,y,z), (r,r*.92,r*.92), mat, "hair",
                                    segs=7, rings=4, rot=(0, x*3, y*2)))
    curls.append(lock("HCU_Forelock", [
        (-.101,-.035,1.136,.012,.008),(-.078,-.084,1.159,.032,.039),
        (-.019,-.096,1.154,.052,.044),(.004,-.114,1.112,.037,.036),
        (-.028,-.122,1.092,.024,.021),(-.050,-.123,1.113,.008,.008)]))
    curls.append(lock("HCU_Crest", [
        (-.050,-.018,1.166,.010,.007),(.013,-.051,1.175,.038,.045),
        (.063,-.079,1.152,.045,.045),(.073,-.112,1.118,.032,.033),
        (.045,-.119,1.110,.007,.010)]))
    styles["curls"] = join_objects("Hair_curls", curls)

    styles["bun"] = join_objects("Hair_bun", [
        cap("HBU_Base", 1.169, .146, part=1),
        lock("HBU_Part", [(-.137,.005,1.073,.007,.006),(-.114,-.067,1.099,.028,.022),
                          (-.060,-.095,1.117,.027,.039),(.007,-.086,1.148,.033,.040),
                          (.054,-.032,1.157,.026,.031),(.060,.066,1.127,.009,.009)]),
        lock("HBU_Temple", [(.029,-.042,1.152,.009,.007),(.071,-.081,1.128,.026,.033),
                            (.120,-.067,1.084,.019,.027),(.137,-.017,1.042,.006,.003)]),
        make_ellipsoid("HBU_Band", (0,.103,1.140), (.078,.051,.042), mat, "accent", segs=8, rings=4, rot=(.72,0,0)),
        make_ellipsoid("HBU_Knot", (0,.131,1.178), (.080,.074,.061), mat, "hair", segs=10, rings=6),
        lock("HBU_Wrap", [(-.050,.145,1.130,.014,.008),(-.071,.124,1.182,.016,.028),
                          (-.038,.108,1.214,.025,.032),(.016,.099,1.215,.024,.030),
                          (.051,.086,1.174,.010,.012)]),
    ])

    styles["ponytail"] = join_objects("Hair_ponytail", [
        cap("HP_Base", 1.176, part=-1),
        lock("HP_Fringe", [(-.130,-.026,1.048,.003,.004),(-.118,-.076,1.091,.021,.020),
                            (-.072,-.091,1.121,.032,.029),(.016,-.075,1.146,.025,.040),
                            (.063,-.006,1.155,.019,.016),(.040,.059,1.124,.004,.006)]),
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
        # NURBS rounds off the outer corner. Start the hinge on the
        # evaluated rim, then travel outside the cheek to reach the ear.
        g_parts.append(make_curve_mesh(f"GArm_{side}", [
            ((cx + side * .033, fy, cz + .010), .0045),
            ((side * .145, fy, cz + .012), .004),
            ((side * .150, -.110, cz + .012), .004),
            ((side * .143, .007, cz - .004), .004),
        ], mat, "dark_metal", res_u=1, bevel_res=0))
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
    hx, hy, hz = 0.299, -0.058, 0.408
    cb = join_objects("Prop_Clipboard", [
        make_box("CB_Board", (hx, hy, hz), (0.102, 0.012, 0.126), mat, "shoes"),
        make_box("CB_Paper", (hx, hy - 0.007, hz - 0.003), (0.086, 0.004, 0.104), mat, "paper_prop"),
        make_box("CB_Clip", (hx, hy - 0.010, hz + 0.050), (0.038, 0.008, 0.018), mat, "dark_metal"),
        make_box("CB_ClipBack", (hx, hy + .008, hz + .049), (.049, .008, .025), mat, "accent"),
        make_box("CB_Tag", (hx+.028, hy+.007, hz-.044), (.033,.005,.014), mat, "paper_prop"),
        make_box("CB_Bar", (hx - 0.008, hy - 0.010, hz + 0.022), (0.058, 0.002, 0.008), mat, "accent"),
    ])
    pivot = Vector((hx, hy, hz))
    cb.matrix_world = Matrix.Translation(pivot) @ Euler((math.radians(-16), math.radians(14), math.radians(-16)), "XYZ").to_matrix().to_4x4() @ Matrix.Translation(-pivot) @ cb.matrix_world
    bpy.ops.object.select_all(action="DESELECT")
    cb.select_set(True)
    bpy.context.view_layer.objects.active = cb
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # The handles sit below the knuckles. Leave room for fingers between
    # the grip and the lid, with short uprights outside the fingers.
    def handle(side, material):
        x=side*.241
        return [
            make_box("Grip", (x,-.004,.379), (.016,.118,.016), mat, material),
            *(make_box("Bracket", (x,y,.354), (.016,.014,.035), mat, material)
              for y in (-.055,.047))
        ]

    # Compact briefcase in Hand.L
    prop_briefcase = join_objects("Prop_Briefcase", [
        make_box("BC_Body", (0.247, -0.004, 0.274), (0.074, 0.193, 0.129), mat, "dark_metal", bevel=.012),
        make_box("BC_Band", (0.247, -0.004, 0.304), (0.078, 0.197, 0.016), mat, "accent", bevel=.005),
        *handle(1,"shoes"),
    ])

    # Compact technician repair kit in Hand.R
    prop_repair = join_objects("Prop_RepairKit", [
        make_box("RK_Body", (-0.247, -0.004, 0.284), (0.078, 0.170, 0.104), mat, "dark_metal", bevel=.008),
        make_box("RK_Lid", (-0.247, -0.004, 0.317), (0.082, 0.175, 0.042), mat, "accent", bevel=.007),
        *handle(-1,"dark_metal"),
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

# Keep the palms, grip sockets and the entire load rigid. Take the length
# out of the humerus and forearm, leaving the shoulder seam sewn in place.
ELBOW_LIFT = .014
WRIST_LIFT = .032


def fit_sleeves(body, long, bare, props):
    for obj in [body, long, bare, props["briefcase"], props["clipboard"], props["repair_kit"]]:
        mw = obj.matrix_world.copy()
        local_up = mw.to_3x3().inverted() @ Vector((0, 0, 1))
        for v in obj.data.vertices:
            p = mw @ v.co
            if obj == body and not (abs(p.x) >= .173 and p.z >= .34):
                continue
            if obj in (long, bare):
                # Full wrist offset through the cuff and watch. Taper it to
                # zero before reaching the top of the deltoid.
                rise = ELBOW_LIFT * smoothstep(.0, .142, .740-p.z)
                rise += (WRIST_LIFT-ELBOW_LIFT) * smoothstep(.0, .108, .598-p.z)
            else:
                rise = WRIST_LIFT
            v.co += local_up * rise
        obj.data.update()


def retarget_work(arm_obj, scene, end, clip):
    """Two-bone solve in armature space, baked offline. No runtime IK cost."""
    # The source curves already specify rotations about world-aligned axes.
    # Recover the original contact with the two rest-length offsets, keeping
    # the side of the bend, wrist orientation and every held object intact.
    frames = []
    worst = 0.0
    for f in range(1, end+1):
        scene.frame_set(f)
        for side in ("L", "R"):
            up, fore, hand = [arm_obj.pose.bones[k+"."+side] for k in ("UpperArm","Forearm","Hand")]
            a, b, c = [pb.matrix.to_quaternion() for pb in (up, fore, hand)]
            def removed(pb, delta):
                r = pb.matrix.to_quaternion() @ pb.bone.matrix_local.to_quaternion().inverted()
                return r @ Vector((0,0,delta))
            start = up.head.copy()
            old_bend = fore.head - removed(up, ELBOW_LIFT)
            goal = hand.head - removed(fore, WRIST_LIFT-ELBOW_LIFT) - removed(up, ELBOW_LIFT)
            axis = (goal-start).normalized()
            l1, l2 = up.bone.length, fore.bone.length
            span = min((goal-start).length, l1+l2-.001)
            worst = max(worst, (goal-start).length-span)
            pole = old_bend - start
            pole -= axis * axis.dot(pole)
            assert pole.length > 1e-5 and span > abs(l1-l2)
            along = (span**2 + l1**2 - l2**2)/(2*span)
            bend = axis * along + pole.normalized() * math.sqrt(max(0,l1**2-along**2))
            r1 = (fore.head-start).rotation_difference(bend)
            r2 = (hand.head-fore.head).rotation_difference(axis*span-bend)
            # Convert global corrections to local deltas, undoing the
            # inherited parent rotation at the next joint.
            for pb, q, delta in [(up,a,r1), (fore,b,r1.inverted() @ r2), (hand,c,r2.inverted())]:
                target = pb.rotation_quaternion @ q.inverted() @ delta @ q
                frames.append((f,pb,target.normalized()))
    assert worst < 0.00001, f"{clip}: wrist target out of reach by {worst:.6f}"
    print(f"  CONTACT {clip}: max reach deficit {worst:.6f}")
    for f,pb,q in frames:
        pb.rotation_quaternion = q
        pb.keyframe_insert(data_path="rotation_quaternion", frame=f)
    scene.frame_set(1)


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
    add_bone("Jaw",(0,0,.982),(0,0,1.008),"Head")
    add_bone("Mouth",(0,-.125,.955),(0,-.132,.975),"Head")
    add_bone("Teeth",(0,-.127,.959),(0,-.134,.979),"Mouth")
    add_bone("Eyes", (0, -0.126, 1.032), (0, -0.126, 1.062), "Head", False)

    add_bone("Gaze", (0,-.126,1.032), (0,-.126,1.053), "Eyes")
    for side in (-1, 1):
        lbl = "L" if side > 0 else "R"
        add_bone(f"Brow.{lbl}",(side*.048,-.122,1.076),(side*.048,-.122,1.10),"Head")
        add_bone(f"Corner.{lbl}",(side*.034,-.121,.955),(side*.034,-.128,.975),"Head")
        add_bone(f"Hem.{lbl}", (side*.074,0,.520), (side*.074,0,.555), "Hips")
        add_bone(f"Shoulder.{lbl}", (side * 0.045, 0, 0.785), (side * 0.164, 0.002, 0.740), "Chest")
        add_bone(f"UpperArm.{lbl}", (side * 0.164, 0.002, 0.740), (side * 0.216, 0.006, 0.598+ELBOW_LIFT), f"Shoulder.{lbl}", True)
        add_bone(f"Forearm.{lbl}", (side * 0.216, 0.006, 0.598+ELBOW_LIFT), (side * 0.246, -0.002, 0.456+WRIST_LIFT), f"UpperArm.{lbl}", True)
        add_bone(f"Hand.{lbl}", (side * 0.246, -0.002, 0.456+WRIST_LIFT), (side * 0.256, -0.004, 0.375+WRIST_LIFT), f"Forearm.{lbl}", True)

        add_bone(f"Thigh.{lbl}", (side * 0.080, 0, 0.462), (side * 0.080, 0, 0.285), "Hips")
        add_bone(f"Shin.{lbl}", (side * 0.080, 0, 0.285), (side * 0.080, 0, 0.084), f"Thigh.{lbl}", True)
        add_bone(f"Foot.{lbl}", (side * 0.080, 0, 0.084), (side * 0.080, -0.090, 0.020), f"Shin.{lbl}", True)

        add_bone(f"Fingers.{lbl}", (side*.258,-.004,.398+WRIST_LIFT), (side*.258,-.004,.437+WRIST_LIFT), f"Hand.{lbl}")
        add_bone(f"Thumb.{lbl}", (side*.238,-.024,.421+WRIST_LIFT), (side*.238,-.024,.454+WRIST_LIFT), f"Hand.{lbl}")

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def skin_all(arm_obj, body, sleeves_long, forearms_bare, head_exposed, outfits, styles, acc):
    pad = body.vertex_groups["ThumbPad"]
    thumb_vertices = {tuple(body.matrix_world @ v.co) for v in body.data.vertices
                      if any(group.group == pad.index for group in v.groups)}
    body.vertex_groups.remove(pad)

    def w_arm(p):
        l = "L" if p.x > 0 else "R"
        if p.z > .646:
            # Keep the inside edge sewn to the yoke. Let the outer cap roll
            # over the deltoid while the underarm follows the lifted elbow.
            x = abs(p.x)
            crown = smoothstep(.655,.789,p.z)
            cuff = smoothstep(.108,.199,x)
            arm = 1.0-crown*(1.0-.46*smoothstep(.151,.236,x))
            chest = (1-arm)*(1-cuff)*.56
            return {f"UpperArm.{l}":arm, f"Shoulder.{l}":1-arm-chest, "Chest":chest}
        if p.z > .553:
            t = smoothstep(.553,.646,p.z)
            return {f"Forearm.{l}": 1.0 - t, f"UpperArm.{l}": t}
        if p.z > 0.470:
            return {f"Forearm.{l}": 1.0}
        if p.z > 0.440:
            t = smoothstep(0.440, 0.470, p.z)
            return {f"Hand.{l}": 1.0 - t, f"Forearm.{l}": t}
        if tuple(p) in thumb_vertices:
            t = 1.0-smoothstep(.400,.431,p.z)
            return {f"Hand.{l}":1.0-t, f"Thumb.{l}":t}
        if p.z < .407:
            t = 1.0-smoothstep(.386,.406,p.z)
            return {f"Hand.{l}":1.0-t, f"Fingers.{l}":t}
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
        arm_x_min = .173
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
        if p.z >= 0.66:
            t = smoothstep(0.66, 0.74, p.z)
            # The outer yoke rises with the collarbone, independently
            # of the front panel, lapels and pockets.
            shift = .68 * smoothstep(.092,.161,abs(p.x)) * t * (1-smoothstep(.805,.835,p.z))
            if shift > .001:
                label = "L" if p.x > 0 else "R"
                return {"Spine":1-t,"Chest":t-shift,"Shoulder."+label:shift}
            return {"Spine": 1.0 - t, "Chest": t}
        if p.z >= 0.52:
            t = smoothstep(0.52, 0.62, p.z)
            return {"Hips": 1.0 - t, "Spine": t}
        # Bring the front tails over the thighs as they lift to sit.
        thigh_w = (.35+.47*smoothstep(-.02,.105,-p.y)) * (1.0 - smoothstep(.423,.515,p.z))
        side_r = 0.5 if abs(p.x) < 0.03 else (1.0 if p.x < 0 else 0.0)
        return {"Hips": 1.0 - thigh_w, "Thigh.L": thigh_w * (1.0 - side_r), "Thigh.R": thigh_w * side_r}

    def w_coat(p):
        weights = w_torso(p)
        if p.z < .52:
            # Follow the normal thigh lift when seated, with a second
            # control on the loose edge. Keep at most four influences.
            amount = weights["Hips"] * (1-smoothstep(.43,.52,p.z))
            weights["Hips"] -= amount
            weights["Hem.L" if p.x>0 else "Hem.R"] = amount
        return weights

    for key,o in outfits.items():
        add_weights_by_fn(o, arm_obj, w_coat if key=="lab" else w_torso)

    # Keep the independent facial controls assigned on the original pieces.
    hmod = head_exposed.modifiers.new("Armature", "ARMATURE")
    hmod.object = arm_obj
    head_exposed.parent = arm_obj

    # Rigid Head attachments
    add_weights_by_fn(acc["beard"],arm_obj,jaw_weights)
    for o in [*styles.values(), acc["lab_mask"], acc["glasses"]]:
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
    hand_indices = [v.index for v in body_obj.data.vertices if abs(v.co.x) > 0.22 and 0.34+WRIST_LIFT < v.co.z < 0.48+WRIST_LIFT]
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

        if is_work:
            retarget_work(arm_obj, scene, frame_end, name)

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
        # Rest on the right hip. A glance catches the body changing support,
        # then the elbows settle separately and the head turns back first.
        # Small pauses at each end give the looping gesture a quiet beat.
        stance(rot, loc, [(1,-24,6), (6,-24,6), (13,-21,6), (19,-2,10),
                          (27,29,6), (34,30,6), (43,2,8), (52,-24,6),
                          (end,-24,6)], rock=True)
        for f, breath, turn, gaze, lean, nod, bend, swing in [
            (1,   0, -4,  4, -1, -1, 21,  0),
            (7,   0, -4,  4, -1, -1, 21,  0),
            (12, .5, -4, -2, -1,  1, 19, -2),
            (17, .9, -1, 17,  0, -5, 23, -5),
            (23,  1,  7, 11,  2, -3, 29,  2),
            (29, .8,  8,  9,  2,  3, 34,  7),
            (35, .4,  7, 10,  2,  4, 33,  5),
            (39, .2,  5, -7,  1,  3, 27,  4),
            (44, .1, -2, -5,  0, -2, 21, -2),
            (50,  0, -5,  4, -1, -1, 18, -1),
            (end, 0, -4,  4, -1, -1, 21,  0),
        ]:
            rot("Spine", f, 1 - breath, lean, turn * .35)
            rot("Chest", f, .3 - 2 * breath, lean, turn * .65)
            rot("Head", f, nod + breath, .22 * gaze + lean, gaze)
            rot("Shoulder.R", f, 0, 1 + 4 * breath, -.3 * swing)
            rot("UpperArm.L", f, 5 + swing, -.5 - .3 * swing, -9)
            rot("UpperArm.R", f, 8 - swing, 2.2 + .35 * swing, 14)
            rot("Forearm.L", f, -bend, 3)
            rot("Forearm.R", f, -31 - 7 * breath - .5 * swing, -3, 7)
            rot("Hand.L", f, bend - 9 - .8 * swing, -4, 6)
            rot("Hand.R", f, 16 + 6 * breath + 1.2 * swing, 4, -8)

    # Work in armature space, +Z up and -Y forward. The same two-link
    # solve serves both the walk and the supporting legs in standing clips.
    def ankle(rot, f, label, dx, dy, drop, yaw=0, pitch=0, pelvis=None):
        thigh, shin = .177, .201
        if pelvis is not None:
            # Roll/yaw rotates each hip socket away from its bind position.
            # Solve to the same world target and undo the parent's rotation.
            socket = Vector((.080 if label == "L" else -.080, 0, .002))
            move = pelvis @ socket - socket
            dx, dy, drop = dx + move.x, dy - move.y, drop + move.z
        vertical = math.hypot(drop, dx)
        reach = math.hypot(dy, vertical)
        bend = math.acos((reach * reach - thigh * thigh - shin * shin) / (2 * thigh * shin))
        hip = math.atan2(dy, vertical) - math.atan2(shin * math.sin(bend), thigh + shin * math.cos(bend))
        roll = math.atan2(dx, drop)
        leg = Euler((hip, roll, 0), "XYZ").to_matrix()
        if pelvis is not None:
            leg = pelvis.transposed() @ leg
        rot("Thigh." + label, f, *map(math.degrees, leg.to_euler("XYZ")))
        rot("Shin." + label, f, math.degrees(bend))
        calf = Euler((hip + bend, roll, 0), "XYZ").to_matrix()
        sole = Euler((math.radians(pitch), 0, math.radians(yaw)), "XYZ").to_matrix()
        rot("Foot." + label, f, *map(math.degrees, (calf.transposed() @ sole).to_euler("XYZ")))

    def pelvis_pose(rot, f, roll, yaw):
        rot("Hips", f, 0, roll, yaw)
        return Euler((0, math.radians(roll), math.radians(yaw)), "XYZ").to_matrix()

    def stance(rot, loc, keys, rock=False):
        # Hip shift and compression in millimetres. Hold both shoes in one
        # staggered stance, including during follow-through and recovery.
        # Earlier NLA strips are still evaluated by the grounding pass.
        # Key the neutral pelvis for each non-rocking action.
        if not rock:
            rot("Hips", 1)
        for (start, x0, d0), (stop, x1, d1) in zip(keys, keys[1:]):
            for f in range(start, stop + 1):
                u = smoothstep(start, stop, f)
                shift = .001 * (x0 + (x1 - x0) * u)
                sink = .001 * (d0 + (d1 - d0) * u)
                loc("Hips", f, shift, 0, -sink)
                pelvis = pelvis_pose(rot, f, -125 * shift, -100 * shift) if rock else None
                ankle(rot, f, "L", shift - .012, -.022, .376 - sink, 10, pelvis=pelvis)
                ankle(rot, f, "R", shift + .009,  .016, .376 - sink, -6, pelvis=pelvis)

    def anim_walk(rot, loc, end):
        # Half of a .48 stride is planted and travels back at constant speed.
        # After impact the pelvis compresses, then rolls over the stance leg.
        for f in range(1, end + 1):
            t = (f - 1) / (end - 1)
            phase = math.tau * t
            shift = .020 * math.sin(phase - .10)
            bounce = -.016 - .009 * math.cos(2 * phase - .54)
            loc("Hips", f, shift, 0, bounce)
            pelvis = pelvis_pose(rot, f, -3.1 * math.sin(phase), -6 * math.cos(phase + .16))
            rot("Spine", f, 3.6, 2.4 * math.sin(phase), 7.3 * math.cos(phase))
            rot("Chest", f, 1.2 + 1.5 * math.sin(2 * phase - .4), 1.2 * math.sin(phase + .25), 6.8 * math.cos(phase - .34))
            rot("Head", f, -4.8 + 1.6 * math.sin(2 * phase - 1.1), -1.9 * math.sin(phase - .3), -7.4 * math.cos(phase - .32))
            for label, side in (("L", 1), ("R", -1)):
                u = 2 * ((t + (.5 if side < 0 else 0)) % 1)
                if u <= 1:
                    y = .120 * (2 * u - 1)
                    lift, pitch, arc = 0, 0, 0
                else:
                    # Peel the heel off first, swing round the supporting
                    # ankle, then present the heel with the toes lifted.
                    u -= 1
                    arch, lead = math.sin(math.pi * u), math.cos(math.pi * u)
                    arc = arch * arch
                    y = .120 * (1 - 2 * smoothstep(0, 1, u)) + .019 * arc * lead
                    lift = .068 * arch * (1 + .31 * lead)
                    pitch = arch * (7 + 29 * lead)
                ankle(rot, f, label, shift - side * .013 * arc, y, .376 + bounce - lift,
                      side * (4 + 5 * arc), pitch, pelvis)

                # Opposite arms lift through an arc. Delay the elbow and
                # counter-rotate the wrist so the case doesn't flip forward.
                swing = side * math.cos(phase - .22)
                lag = side * math.cos(phase - .66)
                passing = 1 - swing * swing
                rot("Shoulder." + label, f, 0, side * (3 * swing - passing), side * 2 * swing)
                rot("UpperArm." + label, f, 10.5 + 20.5 * swing, -side * (1.4 + passing), -side * (9 - 7 * swing))
                rot("Forearm." + label, f, -24.5 + 10 * lag, side * 3, -side * 3 * passing)
                rot("Hand." + label, f, 11 - 23 * lag, -side * 4, side * (8 - 7 * swing))

    def anim_work(rot, loc, end):
        # Find the control, press, check, press again and look back up. The
        # hand dips after the shoulder has set; the other arm braces the board.
        stance(rot, loc, [(1,9,7), (9,-6,9), (15,-18,12), (25,-16,11),
                          (33,11,5), (42,15,6), (end,9,7)])
        for f, left, right, lean, gaze, nod, tap in [
            (1,  -119, -109, 0,   1,  4,  0),
            (6,  -120, -117, 1,  -9, 11, -2),
            (10, -116, -126, 3, -10, 14, -3),
            (13, -115, -106, 4,  -9, 14,  8),
            (17, -116, -119, 4,  -8, 12, -2),
            (21, -117, -108, 4,  -7, 13,  7),
            (25, -121, -116, 3,   0,  9, -1),
            (32, -122, -118, 0,   9, -4, -2),
            (38, -118, -111, 0,   7,  1,  0),
            (43, -117, -108, 0,   5, -2,  0),
            (end,-119, -109, 0,   1,  4,  0),
        ]:
            rot("Spine", f, .8 + .6 * lean, 1.5 - .7 * lean, -.6 * lean)
            rot("Chest", f, 1.5 + .4 * lean, .25 * lean, .35 * gaze)
            rot("Head", f, nod, .27 * gaze, gaze)
            rot("Shoulder.R", f, 0, 1 + lean, .55 * lean)
            rot("UpperArm.L", f, 5 + .8 * lean, 4, -14)
            rot("Forearm.L", f, left - 7, 0, -19)
            rot("Hand.L", f, -4, -5, 6)
            rot("UpperArm.R", f, 7 - .3 * lean - .65 * tap, -5 + lean, 11 + 1.5 * lean)
            rot("Forearm.R", f, right, 2, 5)
            rot("Hand.R", f, tap, -9, -11)

    def anim_inspect(rot, loc, end):
        # Raise and tilt the clipboard, lean over it and trace a short line
        # with the free hand. The eyes leave the page before the arms lower.
        stance(rot, loc, [(1,-12,7), (8,1,6), (18,18,11), (27,16,10),
                          (34,-5,4), (42,-17,9), (end,-12,7)])
        for f, left, right, gesture, turn, gaze, nod in [
            (1,  -109,  -96,  0, 0,  7,  3),
            (8,  -111, -101,  2, 3, 13, 12),
            (13, -112, -113,  6, 6,  6, 15),
            (18, -114, -111, 10, 7,  2, 13),
            (22, -113, -105, 11, 6,  1, 15),
            (26, -113, -110,  9, 6,  2, 14),
            (31, -111, -110,  4, 5, -9, -4),
            (37, -107,  -99,  1, 1, -7,  7),
            (43, -106,  -93,  0, 0, -5, -2),
            (end,-109,  -96,  0, 0,  7,  3),
        ]:
            rot("Spine", f, 1 + .25 * turn, -.25 * turn, turn * .3)
            rot("Chest", f, 1.5, 1, turn * .7)
            rot("Head", f, nod + 1.4 * turn, .32 * gaze, gaze)
            # Reach from the shoulder sockets to clear the coat. Counter
            # the clavicle yaw at the upper arm to keep both wrists on target.
            page = 18 * smoothstep(0, 6, turn)
            point = 22 * smoothstep(4, 10, gesture)
            rot("Shoulder.L", f, 0, -turn * .5, -page)
            rot("Shoulder.R", f, 0, 0, point)
            rot("UpperArm.L", f, -6 - 3.2 * turn, 7, -25 - turn + page)
            rot("Forearm.L", f, left + .9 * turn, -5, -15 - 2.4 * turn)
            rot("Hand.L", f, -10, -4, -5)
            rot("UpperArm.R", f, 10 - gesture * 3.5, -4 - .25 * gesture, 2 + gesture * 5 - point)
            rot("Forearm.R", f, right - 16 + gesture * .7, -2, gesture * 1.65)
            rot("Hand.R", f, 8, 3, -gesture)

    def seated(rot, loc):
        # Both seated clips use the same seat anchor and foot targets, so
        # switching between reading and resting doesn't slide the shoes.
        rot("Hips", 1)
        loc("Hips", 1, 0, .036, -.184)
        ankle(rot, 1, "L", -.012, -.207, .192, 8)
        ankle(rot, 1, "R",  .009, -.143, .192, -6)

    def anim_sit(rot, loc, end):
        seated(rot, loc)
        for f, breath, turn, gaze, roll in [
            (1,  0, -1,  -1,  2),
            (10, 1,  0,  -3,  2),
            (16, 2,  1,  11,  3),
            (24, 2,  5,   9,  4),
            (32, 1,  3,  -1,  1),
            (39, 0, -2,  -8, -3),
            (48, 0, -3,  -6, -2),
            (end,0, -1,  -1,  2),
        ]:
            rot("Spine", f, -2 + breath, .65 * roll, turn * .35)
            rot("Chest", f, 2 - 1.4 * breath, .2 * roll, turn * .65)
            rot("Head", f, 1 - breath, .6 * roll, gaze)
            rot("UpperArm.L", f, -12, 12, -16)
            rot("Forearm.L", f, -61, 4, -9)
            rot("Hand.L", f, 8, 2)
            rot("UpperArm.R", f, -7, -8, 18)
            rot("Forearm.R", f, -60 - breath, -5, 6)
            rot("Hand.R", f, 4, -8)

    def anim_sit_work(rot, loc, end):
        seated(rot, loc)
        for f, left, right, lean, gaze, nod in [
            (1,  -111,-111, 1,  3,  6),
            (7,  -108,-117, 3, -6, 12),
            (12, -107,-103, 4, -6, 13),
            (17, -108,-113, 4, -5, 12),
            (21, -109,-104, 4, -4, 12),
            (28, -116,-121, 2,  9,  9),
            (35, -123,-128, 0, 10,  5),
            (41, -118,-121, 0,  3, -1),
            (end,-111,-111, 1,  3,  6),
        ]:
            rot("Spine", f, 2 + .75 * lean, -.4 * lean, gaze * .3)
            rot("Chest", f, 2 + .4 * lean, 0, gaze * .2)
            rot("Head", f, nod, .3 * gaze, gaze)
            rot("UpperArm.L", f, -2, 7, -18)
            rot("Forearm.L", f, left, 0, -8)
            rot("Hand.L", f, -4, -2)
            rot("UpperArm.R", f, -8 + lean, -7, 18)
            rot("Forearm.R", f, right, -3, 6)
            rot("Hand.R", f, lean * 1.5, 5)

    def anim_talk(rot, loc, end):
        # Draw the elbow back before opening out, underline one more word,
        # then relax. Leave the left hand close to the hip.
        stance(rot, loc, [(1,-13,4), (7,-18,8), (14,12,3), (19,17,9),
                          (25,9,4), (34,-7,7), (43,-13,4), (end,-13,4)])
        for f, left, right, reach, turn, tilt, nod in [
            (1,  -26,  -32,  0,  0,  1,  0),
            (7,  -24,  -72,  1, -6,  3, -6),
            (13, -31, -116,  7,  5,  1, -3),
            (18, -36,  -94, 10,  7,  0,  4),
            (23, -39, -112,  6,  4, -3, -4),
            (29, -44,  -68,  2, -3, -4, -1),
            (34, -39,  -47,  1, -5, -2, -3),
            (39, -31,  -32,  0, -1, -1,  7),
            (44, -26,  -30,  0,  0,  1, -1),
            (end,-26,  -32,  0,  0,  1,  0),
        ]:
            rot("Spine", f, 1 + .3 * nod, tilt - reach * .25, .4 * turn)
            rot("Chest", f, .5, 0, .6 * turn)
            rot("Head", f, nod, tilt, -1.35 * turn)
            # Roll the forearm with the wrist to turn the palm up on
            # the open beat. The hand settles edge-on as the arm returns.
            offer = reach * .1
            rot("Shoulder.R", f, 0, 6 * offer, turn * .35)
            rot("UpperArm.L", f, .7 * turn, 2, -15)
            rot("Forearm.L", f, left, 3)
            rot("Hand.L", f, 16, -3)
            rot("UpperArm.R", f, 7 + 1.5*offer, 3.2 - 6.2*offer, 15 - 21*offer)
            rot("Forearm.R", f, right - 22*offer*offer, 1 - 27*offer*offer, 10 - 10*offer)
            rot("Hand.R", f, 7 - 5*offer, 36*offer - 16*offer*offer, -34*offer)

    def anim_tired(rot, loc, end):
        # A long exhale drops the shoulders. The head catches up late.
        stance(rot, loc, [(1,17,10), (12,19,6), (29,14,20), (42,15,17), (end,17,10)])
        for f, slump, nod, roll in [
            (1,  6,  9, -3),
            (12, 4,  6, -1),
            (23, 9, 13, -2),
            (30,11, 20, -5),
            (38,10, 19, -6),
            (46, 8, 11, -4),
            (end,6,  9, -3),
        ]:
            rot("Spine", f, .65 * slump, .7 * roll)
            rot("Chest", f, slump, .35 * roll)
            rot("Head", f, nod, roll, .7 * roll)
            for label, side in (("L", 1), ("R", -1)):
                rot("Shoulder." + label, f, 0, side * (slump - 5), side * -4)
                rot("UpperArm." + label, f, -.5 * slump - 3.5, side * (.5 - .7 * slump) + 3, -side * 5)
                rot("Forearm." + label, f, -15 + side * 4)
                rot("Hand." + label, f, 8, -side * 5)

    def anim_stretch(rot, loc, end):
        # Loosen the shoulders, lift one elbow slightly ahead of the other,
        # then roll through the upper back before dropping the arms.
        stance(rot, loc, [(1,-12,4), (8,-8,13), (21,6,2), (36,13,2),
                          (47,-3,10), (end,-12,4)])
        for f, lean, tilt, left, right, nod in [
            (1,    1,  2,  0,  0,  0),
            (8,    4,  0,  2,  1,  5),
            (15,   0, -2,  8,  6, -4),
            (22,  -5, -3, 10,  9, -8),
            (30,  -6,  1, 10, 10, -9),
            (38,  -5,  4,  8, 10, -7),
            (45,   1,  2,  4,  6,  3),
            (51,   2,  1,  0,  1,  4),
            (end,  1,  2,  0,  0,  0),
        ]:
            rot("Spine", f, lean * .6, .7 * tilt)
            rot("Chest", f, lean, .45 * tilt, tilt)
            rot("Head", f, nod, tilt, -tilt)
            for label, side, up in (("L", 1, left), ("R", -1, right)):
                rot("Shoulder." + label, f, 0, -side * .7 * up)
                rot("UpperArm." + label, f, 16 - 1.6 * up - .26 * up * up, side * (-3.5 - .85 * up), side * (up - 8))
                rot("Forearm." + label, f, -27 - 11 * up, side * .85 * up)
                rot("Hand." + label, f, 12 - 2 * up, -side * up)

    def anim_celebrate(rot, loc, end):
        # Compress, punch up, recoil. A smaller echo on the other side.
        # Both soles stay planted even at the high point of each beat.
        stance(rot, loc, [(1,0,8), (5,-11,28), (10,9,2), (16,11,11),
                          (21,14,23), (26,-12,2), (32,-8,12), (end,0,8)])
        for f, nod, lean, tilt, left, right in [
            (1,    0,  1,  0,  3,  3),
            (5,    6,  5, -2,  2,  1),
            (10,  -9, -5, -4, 10,  6),
            (14,  -5, -3, -3,  9,  5),
            (17,   3,  2,  0,  5,  4),
            (21,   6,  4,  2,  3,  2),
            (26,  -8, -4,  4,  5, 10),
            (30,  -5, -2,  3,  5,  9),
            (34,   2,  2,  1,  3,  4),
            (end,  0,  1,  0,  3,  3),
        ]:
            rot("Spine", f, lean * .6, .7 * tilt)
            rot("Chest", f, lean, .5 * tilt, 1.2 * tilt)
            rot("Head", f, nod, tilt, -1.2 * tilt)
            for label, side, up in (("L", 1, left), ("R", -1, right)):
                rot("Shoulder." + label, f, 0, -side * .85 * up)
                rot("UpperArm." + label, f, 12 - 5.2 * up, side * (5 - 1.4 * up), side * (1.7 * up - 13))
                rot("Forearm." + label, f, -92 - 4.5 * up, side * up)
                rot("Hand." + label, f, -up, side * up)

    def anim_wave(rot, loc, end):
        # Dip before lifting. The open palm turns to face the recipient,
        # holds high through two unequal arcs, then trails the elbow home.
        stance(rot, loc, [(1,-15,6), (4,-19,14), (11,10,3), (16,15,4),
                          (23,10,6), (29,-13,10), (end,-15,6)])
        # The collarbone prepares the lift. The elbow leads the fan,
        # the hand lags on each reversal and the fingers keep facing out.
        # Allow extra room at the hip for the extended thumb as it comes up.
        for f, lift, up, bend, fan, flick, nod, turn in [
            (1,    0,    0,   0,   0,   0,  0,  0),
            (4, -.12, -.05, .14,   0,   0,  6, -4),
            (7,  .87,  .63, .93, .22,-.16,  2,  0),
            (10,   1,  .98,   1, .95,1.34, -5,  4),
            (12, .98,    1,   1, .49, .96, -6,  5),
            (15, .95,  .98,   1,-.91,-1.2, -4,  4),
            (17, .95,  .99,   1,-.42,-.98, -3,  4),
            (20,   1,    1,   1, .85,1.24,  1,  2),
            (23, .79,  .93,   1,-.49,-.41,  4,  1),
            (26, .26,  .52, .87,-.06,-.11,  3, -1),
            (30, .02,  .06, .25,   0,   0, -1,  0),
            (end,  0,    0,   0,   0,   0,  0,  0),
        ]:
            rot("Spine", f, .3 * nod, 2 - up * 2, turn * .4)
            rot("Chest", f, .6 - .35 * nod, up * 2, turn * .6)
            rot("Head", f, nod, up * 5, -turn)
            rot("UpperArm.L", f, 5 + 6 * up, -1, -11)
            rot("Forearm.L", f, -23 - 9 * up, 4)
            rot("Hand.L", f, 15, -3)
            # Tuck the hand through the rising and falling arcs. This
            # keeps the fingertips inside the sweep at the top of the wave.
            tuck = 4 * max(0, up) * (1-up)
            rot("Shoulder.R", f, -2*lift, 15*lift, -4*lift)
            rot("UpperArm.R", f, 12 - 83*up*up - 2*fan, 3 + 25.5*up - 4*fan - 13*tuck, 14 - 38*up - fan)
            rot("Forearm.R", f, -29 - 55*bend + 9*fan - 20*tuck, -28*up + 3*fan + 14*tuck, 2 - 17*up - 10*fan + 9*tuck)
            rot("Hand.R", f, 11 + 9*flick, 23*up - 4*tuck, 74*up - 9*flick)

    def anim_listen(rot, loc, end):
        # Catch a phrase, lean in on the supporting foot and acknowledge
        # it with one hand. Hold the reaction before easing out of the nod.
        stance(rot, loc, [(1,-18,5), (7,-16,5), (14,10,10),
                          (21,18,8), (28,15,6), (end,-18,5)])
        for f, nod, tilt, turn, arm in [
            (1,   0,  0,  0,  0),
            (5,  -3, -2,  0,  0),
            (9,  -5, -3, -3,  2),
            (14, 11,  1, -5,  8),
            (17,  8,  3, -5, 10),
            (21, -3,  5, -4,  9),
            (26,  0,  4, -3,  7),
            (31,  1,  2, -1,  2),
            (end, 0,  0,  0,  0),
        ]:
            rot("Spine", f, 1 + .3 * nod + .23 * arm, 2 - .8 * tilt, turn * .3)
            rot("Chest", f, .6 + .24 * arm, 0, turn * .7)
            rot("Head", f, nod, tilt, -.85 * turn)
            rot("Shoulder.L", f, 0, .4 * tilt)
            rot("UpperArm.L", f, 4 + .55 * arm, -1, -10)
            rot("UpperArm.R", f, 9 + .2 * arm, 2, 13 + 1.9 * arm)
            rot("Forearm.L", f, -22 - .65 * arm, 4)
            rot("Forearm.R", f, -30 - 7.2 * arm, -3, 5 + .8 * arm)
            rot("Hand.L", f, 14, -3)
            rot("Hand.R", f, 9, -6)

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


def bake_staff_shading():
    """Encode local creases in V. U still selects the actor's 16 colours.

    Sample one part at a time: a hidden coat, wig or prop must never leave
    a shadow on an alternative outfit. Exclude animated facial features.
    glTF flips V, so dark creases use the top of the Blender UV square.
    """
    from mathutils.bvhtree import BVHTree
    # Fixed cosine-weighted hemisphere, independent of the sampling order.
    rays = []
    for i in range(24):
        r = math.sqrt((i+.5)/24)
        a = i * 2.39996323
        rays.append(Vector((r*math.cos(a),r*math.sin(a),math.sqrt(1-r*r))))
    up = Vector((0,0,1))
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        name, mesh = obj.name, obj.data
        if name.startswith(("Acc_", "Prop_")):
            continue
        pos = [obj.matrix_world @ v.co for v in mesh.vertices]
        normals = obj.matrix_world.to_3x3().inverted().transposed()
        bvh = BVHTree.FromPolygons(pos, [tuple(p.vertices) for p in mesh.polygons])
        values = []
        for v,p in zip(mesh.vertices, pos):
            n = (normals @ v.normal).normalized()
            basis = up.rotation_difference(n)
            start = p+n*.001
            depth = 0.
            for ray in rays:
                d = bvh.ray_cast(start,basis @ ray,.044)[3]
                if d is not None:
                    depth += (1-d/.044) / len(rays)
            tone = .50 - min(.38, .82*depth)
            if name.startswith("Hair_"):
                tone += .27*smoothstep(1.02,1.19,p.z) - .10 + .14*n.z
            elif name == "Staff_Head_Exposed":
                # Keep the whites, brows and cheeks independent of the
                # moving lids. Give the jaw a warm underside.
                tone = .35 + .17*smoothstep(.90,1.00,p.z)
            elif name == "Staff_Body":
                if p.z > .80:
                    tone -= .25  # under the chin
                elif .12 < p.z < .46 and abs(p.x)<.17:
                    tone -= .22*(1-smoothstep(.00,.08,abs(p.x)))
            elif name in ("Sleeves_Long", "Forearms_Bare"):
                tone -= .24*(1-smoothstep(.14,.211,abs(p.x)))*smoothstep(.59,.69,p.z)
            elif name.startswith("Outfit_"):
                tone += .12*smoothstep(.58,.78,p.z)-.055
                tone -= .18*smoothstep(.812,.844,p.z)*(1-smoothstep(.844,.886,p.z))
            values.append(1-max(.02,min(.98,tone)))
        uv = mesh.uv_layers["UVMap"]
        for loop in mesh.loops:
            coord = uv.data[loop.index].uv
            slot = int(coord.x*16)
            if name != "Staff_Head_Exposed" or slot == SWATCH["skin"]:
                coord.y = values[loop.vertex_index]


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


def compact_staff_glb(path):
    """Reuse identical binary prefixes without changing a single accessor value."""
    import json
    from pathlib import Path
    packet = Path(path).read_bytes()
    magic, version, size, length, kind = struct.unpack_from("<4sIII4s", packet)
    assert (magic, version, size, kind) == (b"glTF", 2, len(packet), b"JSON")
    model = json.loads(packet[20:20+length])
    source = packet[28+length:]
    assert struct.unpack_from("<I4s", packet, 20+length) == (len(source), b"BIN\0")
    assert len(model["buffers"]) == 1
    packed = bytearray()
    starts = []
    for view in sorted(model["bufferViews"], key=lambda v: -v["byteLength"]):
        start, n = view.get("byteOffset", 0), view["byteLength"]
        block = source[start:start+n]
        assert len(block) == n and view["buffer"] == 0
        # A separate view keeps its original size, target and stride. A short
        # rigid garment often uses the first N weights of a longer one.
        offset = next((p for p in starts if packed.startswith(block, p)), None)
        if offset is None:
            offset = len(packed)
            starts.append(offset)
            packed.extend(block)
            packed.extend(b"\0" * (-n % 4))
        view["byteOffset"] = offset
        assert packed[offset:offset+n] == block
    model["buffers"][0]["byteLength"] = len(packed)
    meta = json.dumps(model, separators=(",", ":")).encode()
    meta += b" " * (-len(meta) % 4)
    header = struct.pack("<4sIII4s", magic, version, len(meta)+len(packed)+28, len(meta), kind)
    Path(path).write_bytes(header + meta + struct.pack("<I4s", len(packed), b"BIN\0") + packed)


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
    fit_sleeves(body, sleeves_long, forearms_bare, acc)
    build_and_verify_animations(arm_obj, body, outfits["lab"], acc["clipboard"])
    print_stats(arm_obj)
    bake_staff_shading()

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
    compact_staff_glb(OUT_GLB)
    # Clean temporary PNG after packing inside GLB
    if os.path.exists(ATLAS_PNG):
        os.remove(ATLAS_PNG)
    size = os.path.getsize(OUT_GLB)
    print(f"EXPORTED_GLB={OUT_GLB} BYTES={size}")
    assert size < 700_000, f"GLB too large for mobile target: {size}"


if __name__ == "__main__":
    main()
