"""Pharma Campus · portineria. Blender 4.3.2, metres. Run from repo root.
blender -b -t 1 -P tools/blender/campus_gate.py -- --save
"""
import json
import math
from pathlib import Path
import sys
import bpy
import bmesh

bpy.ops.wm.read_factory_settings(use_empty=True)
OUT = Path(__file__).resolve().parents[2] / "src/tycoon/art/gate.generated.ts"
palette = ["163f48", "11746f", "249e8b", "e5ad4c", "ffefcc", "85dada",
           "407589", "66adb7", "a95834", "dd9052", "6e4931", "f9fcdf"]
ink, deep, jade, gold, cream, glint, glass, sky, cedar, oak, soil, light = range(12)
materials = []
for color in palette:
    m = bpy.data.materials.new(color)
    m.diffuse_color = [pow(int(color[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials.append(m)

positions, triangles, pigments = [], [], []


def part(name, x, h, z, width, height, depth, color, bevel=0, sides=0, tilt=0):
    """Use campus coordinates for dimensions. Model front faces Blender -Y."""
    bm = bmesh.new()
    if sides:
        bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=.5, radius2=.5, depth=1)
    else:
        bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(width, depth, height), verts=list(bm.verts))
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect='EDGES')
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(materials[color])
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = (x, -z, h)
    obj.rotation_euler.y = tilt
    obj.update_tag()
    start = len(positions)//3
    for v in mesh.vertices:
        a, b, c = v.co
        positions.extend(round(k*1000) for k in (x+a*math.cos(tilt)+c*math.sin(tilt),
                                                  h+c*math.cos(tilt)-a*math.sin(tilt), z-b))
    for f in mesh.polygons:
        triangles.extend(start+i for i in f.vertices)
        pigments.append(color)


# Travertine sill, lacquered skirting and wraparound tinted glass.
cx = -1.71
part("Plinto",cx,.23,0,1.98,.18,1.08,ink,.035)
part("Banco",cx,.51,0,1.89,.43,1,cedar,.035)
for i in range(13):
    part("Doghe",cx-.84+.14*i,.51,.51,.085,.38,.035,oak)
for i in range(6):
    part("Fianco",cx+.95,.51,-.4+.16*i,.032,.38,.095,oak)
part("Davanzale",cx,.75,0,2,.085,1.10,cream,.018)
part("Vetri",cx,1.17,0,1.85,.78,.94,glass,.035)
part("Riflesso",cx,1.11,0,1.86,.50,.95,sky)
for dx in [-.895,-.31,.31,.895]:
    part("Montante",cx+dx,1.19,0,.048,.8,1,ink)
for dx in [-.68,.54]:
    part("Luce vetri",cx+dx,1.1,.481,.062,.51,.008,glint,tilt=.32)
part("Listello",cx+.938,1.16,0,.023,.8,.046,ink)
part("Luce ingresso",cx,1.57,0,2.14,.085,1.19,light,.025)
# Tiered roof and jade medallion. Raised ivory plus readable from either side.
part("Pensilina",cx,1.71,0,2.44,.22,1.32,deep,.075)
part("Profilo ottone",cx,1.78,0,2.42,.046,1.33,gold,.018)
part("Tetto",cx,1.85,0,2.28,.115,1.22,ink,.05)
for dx in [-.94,-.79,.79,.94]:
    part("Nervatura",cx+dx,1.918,0,.04,.034,.95,jade)
for radius,y,mat in [(.57,1.93,gold),(.505,1.982,jade)]:
    part("Medaglione",cx,y,0,2*radius,.065,2*radius,mat,.012,24)
part("Croce",cx,2.055,0,.72,.08,.23,light,.014)
for z in [-.236,.236]:
    part("Croce",cx,2.055,z,.23,.08,.25,light,.014)
# Sign back, brass rim and ribs. Lettering stays live on the Three.js plaque.
part("Basamento",1.94,.253,0,2.87,.226,.82,ink,.045)
for i in range(15):
    part("Listelli",.68+i*.18,.50,.24,.125,.31,.06,oak)
part("Insegna",1.94,1.085,0,2.94,1.15,.42,ink,.075)
part("Bordo",1.94,1.085,.206,2.81,.97,.061,gold,.026)
part("Coronamento",1.94,1.68,0,3.04,.105,.57,jade,.035)
for x in [.82,3.06]:
    part("Lampada",x,1.735,0,.30,.055,.16,light,.018)
# Access reader and barrier pedestal.
part("Lettore",-.33,.48,.12,.25,.68,.26,deep,.04)
part("Sensore",-.33,.65,.255,.16,.12,.026,ink)
part("Spia",-.33,.67,.273,.11,.04,.02,glint)
part("Testa",-.33,.85,.12,.30,.15,.29,gold,.032)

data = dict(palette=palette, xyz=positions, index=triangles, paint=pigments)
OUT.write_text("// Blender · tools/blender/campus_gate.py · millimetres, Y up.\nexport const gate = "
               + json.dumps(data,separators=(',',':')) + ";\n")
print(len(pigments), "triangles")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/"campus-gate.blend"))
