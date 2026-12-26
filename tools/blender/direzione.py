"""Blender 4.3.2 • original HQ assets. From repo root run
blender -b -t 1 -P tools/blender/direzione.py -- --save
Author at game scale in X/right, Y/up, Z/towards seated staff. Bake bevels
from Blender's evaluated mesh. Only the monitor and small props remain live.
"""
import bpy
import json
import math
from pathlib import Path
import sys

bpy.ops.wm.read_factory_settings(use_empty=True)
palette = ["16393e","28655e","3c9082","d78445","86442c","ffca65",
           "f9eed1","10282d","64d5bf","b96737","316666","f3ae5d"]
ink,leather,sea,oak,nut,gold,cream,shadow,mint,copper,rug,honey = range(12)
materials = []
for hue in palette:
    m = bpy.data.materials.new(hue)
    m.diffuse_color = [pow(int(hue[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials.append(m)


def block(name, color, size, pos, radius=0, tilt=0, turn=0):
    w,h,d = size
    x,y,z = pos
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,-z,y))
    obj = bpy.context.object
    obj.name = name
    obj.scale = w,d,h
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    obj.rotation_euler = (tilt,-turn,0)
    obj.data.materials.append(materials[color])
    if radius:
        bevel = obj.modifiers.new("Smusso","BEVEL")
        bevel.width = radius
        bevel.segments = 2 if radius>.033 else 1
    return obj


def disc(name,color,r1,r2,h,x,y,z):
    bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=r1,radius2=r2,
                                    depth=h,location=(x,-z,y))
    bpy.context.object.name = name
    bpy.context.object.data.materials.append(materials[color])


def export(split=False):
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    xyz,indices,paint = [],[],[]
    for obj in bpy.context.scene.objects:
        if obj.parent or obj.type!="MESH":
            continue
        ev = obj.evaluated_get(deps)
        mesh = ev.to_mesh()
        mesh.calc_loop_triangles()
        cache = {}
        for tri in mesh.loop_triangles:
            face = []
            for v in tri.vertices:
                x,y,z = ev.matrix_world @ mesh.vertices[v].co
                key = tuple(round(axis*1000) for axis in (x,z,-y))
                if key not in cache:
                    cache[key] = len(xyz)//3
                    xyz.extend(key)
                face.append(cache[key])
            if len(set(face))==3:
                indices.extend(face)
                paint.append(palette.index(mesh.materials[tri.material_index].name))
            if split:
                cache.clear()
        ev.to_mesh_clear()
    return dict(palette=palette,xyz=xyz,index=indices,paint=paint)


# Low woven rug with a piping border, solid walnut cabinets and curved ends.
block("Bordo",honey,(1.77,.035,1.42),(0,.018,.02),.015)
block("Tappeto",rug,(1.71,.016,1.36),(0,.042,.02),.007)
for k in [-1,1]:
    x = k*.605
    block("Zoccolo",shadow,(.31,.09,.52),(x,.095,-.21),.02)
    block("Cassettiera",nut,(.37,.52,.57),(x,.39,-.21),.045)
    block("Filetto",gold,(.365,.037,.565),(x,.17,-.21),.013)
    block("Fianco",copper,(.035,.42,.45),(k*.786,.411,-.21),.014)
block("Schiena",leather,(1.21,.38,.064),(0,.45,-.468),.025)
block("Traverso",gold,(1.29,.042,.07),(0,.30,-.471),.014)
block("Piano",oak,(1.71,.14,.78),(0,.711,-.204),.069)
block("Filo in ottone",gold,(1.704,.031,.776),(0,.706,-.204),.015)
block("Sottomano",ink,(.903,.012,.48),(.169,.785,-.106),.005)
# Saddle chair with a raked back, floating cushions and swept arm rests.
disc("Base",ink,.24,.19,.057,.12,.08,.421)
disc("Perno",gold,.058,.058,.26,.12,.222,.421)
block("Seduta",leather,(.558,.146,.436),(.12,.383,.409),.067)
block("Scocca",ink,(.551,.55,.123),(.12,.621,.613),.06,-.13)
block("Imbottitura",sea,(.49,.435,.115),(.12,.663,.555),.056,-.13)
block("Poggiatesta",leather,(.49,.139,.149),(.12,.874,.644),.062,-.13)
block("Marchio",gold,(.205,.04,.018),(.12,.755,.696),.007,-.13)
for x in [-.16,.4]:
    block("Montante",gold,(.038,.21,.057),(x,.48,.394),.01)
    block("Bracciolo",ink,(.072,.066,.288),(x,.583,.421),.027)
# Desk lamp in green enamel, diffuser deliberately opaque.
disc("Base lampada",gold,.093,.083,.031,-.593,.8,-.393)
disc("Stelo",gold,.018,.018,.36,-.593,.982,-.393)
disc("Diffusore",cream,.139,.105,.055,-.593,1.122,-.393)
disc("Paralume",sea,.153,.069,.142,-.593,1.199,-.393)
desk = export()
bpy.ops.object.empty_add(type="PLAIN_AXES")
parent = bpy.context.object
parent.name = "Studio"
for obj in bpy.context.scene.objects:
    if obj!=parent:
        obj.parent = parent

# Brass relief of a flask with three bubbles on a vertically fluted panel.
# Its local positive Z face points into the room.
block("Fondale",ink,(.956,1.018,.04),(0,0,.093),.013)
for k in [-1,1]:
    for j in range(3):
        block("Listello",oak if j!=1 else copper,(.046,1,.038),(k*(.34+.055*j),0,.119),.008)
    block("Profilo",gold,(.022,.98,.014),(k*.295,0,.119))
    block("Collo",gold,(.041,.219,.034),(k*.082,.096,.129))
    block("Spalla",gold,(.044,.33,.034),(k*.147,-.137,.129),0,0,k*.46)
block("Orlo",gold,(.279,.049,.034),(0,.198,.129))
block("Base matraccio",gold,(.46,.054,.034),(0,-.288,.129))
for j in range(3):
    block("Fluido",mint,(.285-j*.047,.044,.024),(0,-.215+.041*j,.127))
for x,y,s in [(-.05,.298,.065),(.058,.383,.052),(.005,-.032,.053)]:
    block("Bolla",cream,(s,s,.036),(x,y,.13),.012,0,.785)
badge = export(True)
parent.location.x = -2
dst = Path(__file__).resolve().parents[2]/"src/tycoon/art/direzione.generated.ts"
data = {"studio":desk,"emblem":badge}
with dst.open("w") as f:
    f.write("// Blender · tools/blender/direzione.py · Y up, coordinates in thousandths.\n")
    for name,obj in data.items():
        print(name,len(obj["paint"]),"triangles")
        f.write("export const "+name+" = "+json.dumps(obj,separators=(',',':'))+";\n")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/"direzione.blend"))
