"""Blender 4.x, from repo root: blender -b -t 1 -P tools/blender/riviera_islets.py
Append -- --save to also write a local editable riviera-islets.blend.
Sculpts Mediterranean stratified islets, craggy sea-stacks, maritime stone pines,
wind-bent Tuscan cypresses, and maquis shrubs into src/tycoon/art/islets.generated.ts
for synchronous merging inside the single Masonry mesh per islet (0 extra draw calls).
"""
import json
import math
import sys
from pathlib import Path
import bpy
import bmesh

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[2] / "src/tycoon/art/islets.generated.ts"

PALETTE = [
    0x369AA6,  # 0: deep turquoise surf edge
    0x4BB7B8,  # 1: mid turquoise shallows
    0x8ADBD0,  # 2: pale aqua foam wash
    0xCFF2E7,  # 3: crisp seafoam crest
    0x5D7678,  # 4: wet slate tide band
    0x7B7F78,  # 5: cool dark limestone lower cliff
    0x9C8C78,  # 6: weathered grey-ochre stratum
    0xBBA88A,  # 7: warm sunlit sandstone stratum
    0xD4C2A2,  # 8: pale travertine brow
    0x5F854D,  # 9: cliff-edge shaded grass
    0x7FA957,  # 10: Mediterranean meadow grass
    0x95BC65,  # 11: sunlit hilltop turf
    0x6F4832,  # 12: maritime bark
    0x205B46,  # 13: deep emerald pine/cypress underside
    0x347850,  # 14: mid Mediterranean pine/cypress
    0x4E9358,  # 15: sunlit pine/cypress
    0x79B264,  # 16: warm olive-green crown highlight
    0xEAFFF6,  # 17: breaking whitecap foam
    0x478152,  # 18: maquis shrub dark
    0x6DA659,  # 19: maquis shrub sunlit
    0xDFCAAA,  # 20: warm limestone pebble
]

# Shared analytic rolling hillside for scoglioWild (Three.js normalized XZ coords).
# Exported verbatim into islets.generated.ts so shoreIslands.ts grounds every tree/shrub flush.
WILD_HILL_COEFFS = {
    "base": 0.96,
    "gx": 0.19,
    "gz": -0.15,
    "c1": 0.12,
    "s1": -0.07,
    "drop": 0.24,
}


def wild_hill_y(nx, nz):
    c = WILD_HILL_COEFFS
    return (
        c["base"]
        + c["gx"] * nx
        + c["gz"] * nz
        + c["c1"] * math.cos(3.1 * nx + 1.3 * nz)
        + c["s1"] * math.sin(2.5 * nz - 1.8 * nx)
        - c["drop"] * (nx * nx + nz * nz)
    )


def add_quad_ring(bm, lower, upper, mat_idx, layer):
    n = len(lower)
    for i in range(n):
        j = (i + 1) % n
        f = bm.faces.new((lower[i], lower[j], upper[j], upper[i]))
        f[layer] = mat_idx


def add_fan(bm, ring_verts, center_vert, mat_idx, layer, flip=False):
    n = len(ring_verts)
    for i in range(n):
        j = (i + 1) % n
        tri = (center_vert, ring_verts[j], ring_verts[i]) if flip else (center_vert, ring_verts[i], ring_verts[j])
        f = bm.faces.new(tri)
        f[layer] = mat_idx


def bake(name, bm, layer, offset_x=0.0):
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location.x = offset_x

    # Read material index back from mesh polygons
    poly_mat = []
    # Note: bm.faces.layers.int becomes a mesh attribute of the same name
    mat_attr = mesh.attributes.get("pal")
    for p in mesh.polygons:
        poly_mat.append(int(mat_attr.data[p.index].value) if mat_attr else 6)

    xyz = []
    for v in mesh.vertices:
        # Blender Z-up -> Three.js Y-up: (x, z, -y) (det = +1, preserves CCW outward normals)
        xyz.extend(round(c * 1000) for c in (v.co.x, v.co.z, -v.co.y))
    index = [int(i) for p in mesh.polygons for i in p.vertices]
    tris = len(index) // 3
    print(f"baked {name}: {len(mesh.vertices)} verts, {tris} tris")
    return {"xyz": xyz, "index": index, "mat": poly_mat}


def cliff_shape(a, phase):
    # Rich multi-harmonic organic limestone silhouette (normalized radius ~0.78..1.05).
    return (
        0.93
        + 0.085 * math.sin(2.0 * a + phase * 0.7)
        + 0.068 * math.cos(3.0 * a - phase * 1.1)
        + 0.042 * math.sin(5.0 * a + phase * 1.9)
    )


def build_wild_islet():
    """Organic stratified limestone coastal islet with a rolling sloped grassy hilltop."""
    bm = bmesh.new()
    pal = bm.faces.layers.int.new("pal")
    n = 14
    phase = 0.65

    def make_ring(scale, y_fn, jitter_y=0.0):
        verts = []
        for i in range(n):
            a = i * math.tau / n
            # Three.js (nx, nz) = (cos(a), -sin(a)) => Blender (bx, by) = (cos(a), sin(a))
            rr = cliff_shape(a, phase) * scale
            nx, nz = math.cos(a) * rr, -math.sin(a) * rr
            # Slight rocky ledge undulation on cliff strata
            ridge = jitter_y * (math.sin(3.0 * a + scale * 7.0) + 0.5 * math.cos(6.0 * a - scale * 5.0))
            bz = y_fn(nx, nz) + ridge
            verts.append(bm.verts.new((nx, -nz, bz)))
        return verts

    # Seafoam collar & stratified cliff bands rising from sea level (bz = 0)
    r_foam_out = make_ring(1.20, lambda x, z: -0.042)
    r_foam_mid = make_ring(1.10, lambda x, z: -0.020)
    r_foam_in = make_ring(1.03, lambda x, z: 0.004)
    r_tide = make_ring(0.99, lambda x, z: 0.025)
    r_wet = make_ring(0.96, lambda x, z: 0.14, 0.03)
    r_low = make_ring(0.86, lambda x, z: 0.42, 0.05)
    r_mid = make_ring(0.76, lambda x, z: 0.66, 0.04)
    r_brow = make_ring(0.67, lambda x, z: wild_hill_y(x, z) - 0.11, 0.025)
    r_turf_out = make_ring(0.58, lambda x, z: wild_hill_y(x, z) - 0.01)
    r_turf_in = make_ring(0.32, lambda x, z: wild_hill_y(x, z))
    peak = bm.verts.new((0.0, 0.0, wild_hill_y(0.0, 0.0)))

    add_quad_ring(bm, r_foam_out, r_foam_mid, 0, pal)
    add_quad_ring(bm, r_foam_mid, r_foam_in, 1, pal)
    add_quad_ring(bm, r_foam_in, r_tide, 2, pal)
    add_quad_ring(bm, r_tide, r_wet, 4, pal)
    add_quad_ring(bm, r_wet, r_low, 5, pal)
    add_quad_ring(bm, r_low, r_mid, 6, pal)
    add_quad_ring(bm, r_mid, r_brow, 7, pal)
    add_quad_ring(bm, r_brow, r_turf_out, 8, pal)
    add_quad_ring(bm, r_turf_out, r_turf_in, 9, pal)
    add_fan(bm, r_turf_in, peak, 11, pal)

    # Selective breaking whitecap accents tucked along the waveward surf collar
    for i in (0, 3, 6, 9, 12):
        j = (i + 1) % n
        v0 = bm.verts.new((r_foam_mid[i].co.x * 0.99, r_foam_mid[i].co.y * 0.99, 0.010))
        v1 = bm.verts.new((r_foam_in[i].co.x * 1.01, r_foam_in[i].co.y * 1.01, 0.014))
        v2 = bm.verts.new((r_foam_out[j].co.x * 0.97, r_foam_out[j].co.y * 0.97, 0.008))
        f = bm.faces.new((v0, v2, v1))
        f[pal] = 17

    # Subtle sunlit grass-slope color grading based on hilltop elevation/aspect
    for f in bm.faces:
        if f[pal] in (9, 11):
            cx = sum(v.co.x for v in f.verts) / len(f.verts)
            cz = sum(v.co.z for v in f.verts) / len(f.verts)
            if cz > 1.02 or (cx > 0.12 and cz > 0.94):
                f[pal] = 11
            elif cz < 0.80:
                f[pal] = 9
            else:
                f[pal] = 10

    return bake("scoglioWild", bm, pal, 0.0)


def build_landmark_islet():
    """Stratified coastal islet with an exact level central plateau (y=1.0, r<=0.48)
    and a carved +Z stairway landing chute so all 13 lighthouse treads stay crystal clear."""
    bm = bmesh.new()
    pal = bm.faces.layers.int.new("pal")
    n = 16
    phase = 1.9

    def landmark_r(a, scale):
        # Three.js (nx, nz) = (cos(a), -sin(a)). +Z landing chute is around a = -pi/2 (nz > 0).
        base = (
            0.91
            + 0.070 * math.sin(2.0 * a + phase)
            + 0.055 * math.cos(3.0 * a - phase * 0.8)
            + 0.032 * math.sin(5.0 * a + 0.5)
        )
        nx, nz = math.cos(a), -math.sin(a)
        # Smoothly pull cliff inward along +Z stair landing chute (nz > 0.72)
        chute = max(0.0, (nz - 0.65) / 0.35)
        chute = chute * chute * (3.0 - 2.0 * chute)
        # Keep plateau edge (scale<=0.56) intact; pinch outer cliff skirts under the treads
        chute_cap = min(base, 0.82 - 0.10 * max(0.0, 1.0 - abs(scale - 0.75) * 2.0))
        eff = base * (1.0 - chute) + chute_cap * chute
        return eff * scale

    def make_ring(scale, z_val, jitter_z=0.0):
        verts = []
        for i in range(n):
            a = i * math.tau / n
            rr = landmark_r(a, scale)
            nx, nz = math.cos(a) * rr, -math.sin(a) * rr
            chute = max(0.0, (-math.sin(a) - 0.60) / 0.40)
            ridge = jitter_z * (1.0 - chute) * (math.sin(3.0 * a + scale * 8.0) + 0.4 * math.cos(5.0 * a))
            verts.append(bm.verts.new((nx, -nz, z_val + ridge)))
        return verts

    r_foam_out = make_ring(1.17, -0.042)
    r_foam_mid = make_ring(1.06, -0.018)
    r_tide = make_ring(0.99, 0.018)
    r_wet = make_ring(0.95, 0.14, 0.028)
    r_low = make_ring(0.84, 0.46, 0.048)
    r_mid = make_ring(0.73, 0.72, 0.036)
    r_brow = make_ring(0.65, 0.91, 0.018)
    r_turf = make_ring(0.56, 1.00)
    center = bm.verts.new((0.0, 0.0, 1.00))

    add_quad_ring(bm, r_foam_out, r_foam_mid, 0, pal)
    add_quad_ring(bm, r_foam_mid, r_tide, 2, pal)
    add_quad_ring(bm, r_tide, r_wet, 4, pal)
    add_quad_ring(bm, r_wet, r_low, 5, pal)
    add_quad_ring(bm, r_low, r_mid, 6, pal)
    add_quad_ring(bm, r_mid, r_brow, 7, pal)
    add_quad_ring(bm, r_brow, r_turf, 9, pal)
    add_fan(bm, r_turf, center, 10, pal)

    # Selective sunlit whitecaps (skip the +Z timber stair chute around index 12)
    for i in (1, 4, 7, 15):
        j = (i + 1) % n
        v0 = bm.verts.new((r_foam_mid[i].co.x * 1.01, r_foam_mid[i].co.y * 1.01, 0.010))
        v1 = bm.verts.new((r_tide[i].co.x * 1.02, r_tide[i].co.y * 1.02, 0.014))
        v2 = bm.verts.new((r_foam_out[j].co.x * 0.97, r_foam_out[j].co.y * 0.97, 0.008))
        f = bm.faces.new((v0, v2, v1))
        f[pal] = 17

    # Sunlit aspect shift on the flat grass shoulder (keep outer edge lush shaded green)
    for f in bm.faces:
        if f[pal] == 10:
            cx = sum(v.co.x for v in f.verts) / len(f.verts)
            cy = sum(v.co.y for v in f.verts) / len(f.verts)
            if cx > 0.05 and cy > -0.1:
                f[pal] = 11

    return bake("scoglioLandmark", bm, pal, 3.0)


def build_sea_stack():
    """Craggy tilted limestone sea-stack with surf collar and weathered ridge."""
    bm = bmesh.new()
    pal = bm.faces.layers.int.new("pal")
    n = 7

    def stack_ring(scale, z_val, ox=0.0, oy=0.0, rough=0.0):
        verts = []
        for i in range(n):
            a = i * math.tau / n + 0.3
            rad = scale * (0.90 + 0.16 * math.sin(2.0 * a + 0.8) + 0.10 * math.cos(3.0 * a - 0.5))
            dz = rough * math.sin(2.0 * a + 1.1)
            verts.append(bm.verts.new((ox + rad * math.cos(a), oy + rad * math.sin(a), z_val + dz)))
        return verts

    r_foam = stack_ring(1.22, -0.03)
    r_base = stack_ring(0.98, 0.02)
    r_notch = stack_ring(0.88, 0.22, 0.04, 0.02, 0.03)
    r_mid = stack_ring(0.68, 0.62, 0.09, -0.03, 0.06)
    r_top = stack_ring(0.36, 0.90, 0.14, -0.06, 0.05)
    apex = bm.verts.new((0.18, -0.08, 1.00))

    add_quad_ring(bm, r_foam, r_base, 2, pal)
    add_quad_ring(bm, r_base, r_notch, 4, pal)
    add_quad_ring(bm, r_notch, r_mid, 6, pal)
    add_quad_ring(bm, r_mid, r_top, 7, pal)
    add_fan(bm, r_top, apex, 8, pal)
    return bake("seaStack", bm, pal, 6.0)


def build_stone_pine():
    """Curved Mediterranean maritime stone pine with 4 broad layered organic fans."""
    bm = bmesh.new()
    pal = bm.faces.layers.int.new("pal")

    # Slightly leaning curved trunk (5 sides, 3 segments)
    t0 = [bm.verts.new((0.14 * math.cos(i * math.tau / 5), 0.14 * math.sin(i * math.tau / 5), -0.06)) for i in range(5)]
    t1 = [bm.verts.new((0.06 + 0.11 * math.cos(i * math.tau / 5), 0.03 + 0.11 * math.sin(i * math.tau / 5), 0.82)) for i in range(5)]
    t2 = [bm.verts.new((0.01 + 0.09 * math.cos(i * math.tau / 5), -0.02 + 0.09 * math.sin(i * math.tau / 5), 1.62)) for i in range(5)]
    add_quad_ring(bm, t0, t1, 12, pal)
    add_quad_ring(bm, t1, t2, 12, pal)

    # 4 overlapping umbrella-pine crown fans (broad, airy, flat-bottomed Mediterranean silhouette)
    fans = [
        (-0.36, 0.10, 1.56, 0.68, 0.42, 13, 14),
        (0.38, 0.16, 1.72, 0.64, 0.40, 13, 15),
        (-0.04, -0.34, 1.64, 0.66, 0.40, 13, 14),
        (0.04, 0.08, 1.94, 0.74, 0.42, 14, 16),
    ]
    for k, (cx, cy, cz, rad, ht, under_mat, top_mat) in enumerate(fans):
        m = 7
        bot = []
        mid = []
        for i in range(m):
            a = i * math.tau / m + k * 0.45
            wob = 1.0 + 0.11 * math.sin(i * 2.4 + k * 1.7)
            bot.append(bm.verts.new((cx + rad * 0.56 * wob * math.cos(a), cy + rad * 0.56 * wob * math.sin(a), cz - ht * 0.22)))
            mid.append(bm.verts.new((cx + rad * wob * math.cos(a), cy + rad * wob * math.sin(a), cz + ht * 0.18)))
        apex = bm.verts.new((cx + 0.04 * math.sin(k), cy + 0.04 * math.cos(k), cz + ht * 0.62))
        floor_c = bm.verts.new((cx, cy, cz - ht * 0.28))
        add_fan(bm, bot, floor_c, under_mat, pal, flip=True)
        add_quad_ring(bm, bot, mid, under_mat, pal)
        add_fan(bm, mid, apex, top_mat, pal)

    return bake("stonePine", bm, pal, 8.8)


def build_coastal_cypress():
    """Wind-bent slender Tuscan cypress matching G3.3 campus_grove.py."""
    bm = bmesh.new()
    pal = bm.faces.layers.int.new("pal")
    n = 7
    # Short trunk anchored slightly below 0 so sloped wild islets never reveal a floating base
    t0 = [bm.verts.new((0.11 * math.cos(i * math.tau / 5), 0.11 * math.sin(i * math.tau / 5), -0.06)) for i in range(5)]
    t1 = [bm.verts.new((0.08 * math.cos(i * math.tau / 5), 0.08 * math.sin(i * math.tau / 5), 0.62)) for i in range(5)]
    add_quad_ring(bm, t0, t1, 12, pal)

    tiers = [
        (0.42, 0.16, 13),
        (0.86, 0.42, 13),
        (1.42, 0.46, 14),
        (2.04, 0.34, 15),
        (2.62, 0.19, 15),
        (3.16, 0.04, 16),
    ]
    prev = None
    for k, (bz, r, mat_idx) in enumerate(tiers):
        ox = 0.14 * ((bz / 3.16) ** 2)
        oy = 0.05 * math.sin(bz * 1.4)
        ring = []
        for i in range(n):
            a = i * math.tau / n + k * 0.25
            flute = 1.0 + 0.12 * math.cos(i * 2.0 + k * 0.9)
            ring.append(bm.verts.new((ox + r * flute * math.cos(a), oy + r * flute * math.sin(a), bz)))
        if prev is not None:
            add_quad_ring(bm, prev, ring, mat_idx, pal)
        else:
            c0 = bm.verts.new((ox, oy, bz - 0.04))
            add_fan(bm, ring, c0, 13, pal, flip=True)
        prev = ring
    tip = bm.verts.new((0.16, 0.0, 3.30))
    add_fan(bm, prev, tip, 16, pal)
    return bake("coastalCypress", bm, pal, 11.2)


def build_maquis_shrub():
    """Compact 3-lobed Mediterranean maquis cushion with a tiny limestone pebble."""
    bm = bmesh.new()
    pal = bm.faces.layers.int.new("pal")
    lobes = [
        (-0.18, 0.08, 0.00, 0.34, 0.32, 18, 19),
        (0.20, -0.06, 0.00, 0.30, 0.27, 18, 19),
        (0.02, 0.10, 0.08, 0.28, 0.34, 18, 16),
    ]
    for k, (cx, cy, cz, rad, ht, under_mat, top_mat) in enumerate(lobes):
        m = 5
        lo = [bm.verts.new((cx + rad * 0.85 * math.cos(i * math.tau / m + k), cy + rad * 0.85 * math.sin(i * math.tau / m + k), cz - 0.06)) for i in range(m)]
        hi = [bm.verts.new((cx + rad * 0.56 * math.cos(i * math.tau / m + k + 0.2), cy + rad * 0.56 * math.sin(i * math.tau / m + k + 0.2), cz + ht * 0.72)) for i in range(m)]
        apex = bm.verts.new((cx, cy, cz + ht))
        add_quad_ring(bm, lo, hi, under_mat, pal)
        add_fan(bm, hi, apex, top_mat, pal)
    return bake("maquisShrub", bm, pal, 13.4)


assets = {
    "scoglioWild": build_wild_islet(),
    "scoglioLandmark": build_landmark_islet(),
    "seaStack": build_sea_stack(),
    "stonePine": build_stone_pine(),
    "coastalCypress": build_coastal_cypress(),
    "maquisShrub": build_maquis_shrub(),
}

header = (
    "// Generated by tools/blender/riviera_islets.py (Blender 4.0.2). "
    "Y up, milliscale integer positions.\n"
)
out.write_text(
    header
    + "export const ISLET_PALETTE = "
    + json.dumps(PALETTE, separators=(",", ":"))
    + " as const;\n"
    + "export const WILD_HILL_COEFFS = "
    + json.dumps(WILD_HILL_COEFFS, separators=(",", ":"))
    + " as const;\n"
    + "export interface BakedIsletAsset { readonly xyz: readonly number[]; readonly index: readonly number[]; readonly mat: readonly number[]; }\n"
    + "export const islets: Record<string, BakedIsletAsset> = "
    + json.dumps(assets, separators=(",", ":"))
    + ";\n"
)
print(f"wrote {out} ({out.stat().st_size} bytes)")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd() / "riviera-islets.blend"))
