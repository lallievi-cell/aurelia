"""G4a. Stylised, non-functional game prop. Blender 4.3.2.
Run from project root. Export X right, Y up, Z forward in thousandths.
The showpiece, pedestal and control cabinet share one palette and material.
"""
import bpy
import json
import math
import sys
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
palette = ["17313e","205460","147978","34a39a","82ddd2","c3fff4","faf6df",
           "93acaf","c9d6d3","ef8b31","ffd367","33608c","407fac","103d46"]
ink,deep,teal,jade,aqua,shine,cream,steel,silver,orange,gold,navy,azure,rubber = range(14)
mats = []
for hue in palette:
    m = bpy.data.materials.new(hue)
    m.diffuse_color = [pow(int(hue[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    mats.append(m)


def block(label, color, size, pos, bevel=0):
    w,h,d = size
    x,y,z = pos
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
    obj = bpy.context.object
    obj.name = label
    obj.scale = w,d,h
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    obj.data.materials.append(mats[color])
    if bevel:
        mod = obj.modifiers.new("Smusso","BEVEL")
        mod.width = bevel
        mod.segments = 2 if bevel>.041 else 1


def turned(name, rings, sides=20):
    # Each ring carries the tint of the side immediately below it.
    points,faces,colors = [],[],[]
    for i,(r,h,c) in enumerate(rings):
        for j in range(sides):
            a = math.tau*j/sides
            points.append((r*math.cos(a),r*math.sin(a),h))
            if i:
                a0 = sides*(i-1)+j
                b0 = sides*(i-1)+(j+1)%sides
                faces.append((a0,b0,b0+sides,a0+sides))
                colors.append(c)
    faces.append(tuple(reversed(range(sides))))
    faces.append(tuple(range(len(points)-sides,len(points))))
    colors.extend([rings[0][2],rings[-1][2]])
    data = bpy.data.meshes.new(name)
    data.from_pydata(points,[],faces)
    data.update()
    assert not data.validate()
    for m in mats:
        data.materials.append(m)
    for poly,color in zip(data.polygons,colors):
        poly.material_index = color
    obj = bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)


def bake(label,shift):
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    xyz,indices,paint = [],[],[]
    objs = [o for o in bpy.context.scene.objects if o.type=="MESH" and not o.parent]
    for obj in objs:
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
            assert len(set(face))==3
            indices.extend(face)
            paint.append(palette.index(mesh.materials[tri.material_index].name))
        ev.to_mesh_clear()
    bpy.ops.object.empty_add(type="PLAIN_AXES")
    group = bpy.context.object
    group.name = label
    for obj in objs:
        obj.parent = group
    group.location.x = shift
    print(label,len(paint),"triangles")
    return dict(palette=palette,xyz=xyz,index=indices,paint=paint)


block("Battuta",ink,(1.65,.119,1.14),(0,.105,0),.047)
block("Bordo",steel,(1.603,.032,1.096),(0,.163,0),.015)
block("Pedana",deep,(1.564,.03,1.056),(0,.19,0),.013)
for x in [-.663,.663]:
    for z in [-.415,.415]:
        block("Piede",rubber,(.201,.067,.175),(x,.034,z),.017)
for z in [-.56,.56]:
    block("Riga ambra",orange,(.97,.036,.019),(-.145,.106,z))
block("Zoccolo",ink,(.458,.13,.635),(.505,.253,-.088),.025)
block("Armadio",cream,(.447,.633,.606),(.505,.603,-.088),.055)
block("Spalla",steel,(.037,.51,.404),(.72,.593,-.088),.017)
for y in [.49,.55,.61,.67]:
    block("Feritoia",deep,(.019,.025,.253),(.746,y,-.088))
block("Pannello",ink,(.367,.516,.047),(.505,.613,.221),.022)
block("Retro",teal,(.344,.437,.035),(.505,.61,-.389),.016)
base = bake("Pedana",0)

turned("Corpo",[
 (.354,.205,ink),(.39,.244,deep),(.39,.314,ink),(.377,.345,steel),
 (.366,.362,silver),(.366,.428,teal),(.344,.449,cream),
 (.311,.462,deep),(.322,.543,jade),(.322,.902,aqua),
 (.321,.953,shine),(.315,1.027,silver),(.308,1.082,steel),
 (.352,1.094,ink),(.364,1.114,silver),(.364,1.176,cream),
 (.339,1.199,steel),(.334,1.221,teal),(.295,1.264,jade),
 (.217,1.296,aqua),(.161,1.301,silver),(.152,1.353,ink)
],24)
for x in [-.326,.326]:
    block("Costa",deep,(.057,.702,.117),(x,.757,0),.016)
    block("Profilo",silver,(.032,.658,.07),(x*1.065,.759,0),.012)
for k in [-1,1]:
    block("Inserto",ink,(.097,.44,.038),(0,.706,k*.322),.017)
    block("Vetro",shine,(.038,.362,.014),(0,.706,k*.346))
    block("Riflesso",shine,(.032,.326,.018),(-.132,.737,k*.294))
    for j in range(3):
        block("Tacca",deep,(.063,.017,.023),(.087,.627+j*.088,k*.314))
tank = bake("Corpo centrale",-.307)

block("Cornice",ink,(.524,.134,.647),(0,0,0),.053)
block("Ghiera",steel,(.493,.03,.609),(0,.064,0),.014)
block("Fascia",deep,(.418,.025,.556),(0,.079,0),.012)
panel = bake("Console",.505)
bpy.context.object.location.y = .088
bpy.context.object.location.z = 1.05
dst=Path(__file__).resolve().parents[2]/"src/tycoon/art/bioreactor.generated.ts"
data=dict(skirt=base,vessel=tank,deck=panel)
with dst.open("w") as f:
    f.write("// Blender · tools/blender/bioreattore.py · Y up, 1/1000 units.\n")
    for name,obj in data.items():
        f.write("export const "+name+" = "+json.dumps(obj,separators=(',',':'))+";\n")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/"bioreattore.blend"))
