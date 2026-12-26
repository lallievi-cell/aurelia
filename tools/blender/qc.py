"""Banco modulare QC e doppio vetro. Blender 4.3.2, assi runtime X/Y su/Z avanti."""
import bpy
import json
import sys
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
palette = ["1a3358","325592","558ad2","8db9dc","e0eff0","f7f5e9","f7b542",
           "405979","4b91ac","83c7d7","c7faf8","b3cbd6","225478"]
materials = []
for hue in palette:
    m = bpy.data.materials.new(hue)
    m.diffuse_color = [pow(int(hue[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials.append(m)


def block(label, color, size, pos, bevel=0):
    w,h,d = size
    x,y,z = pos
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
    obj = bpy.context.object
    obj.name = label
    obj.scale = w,d,h
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    obj.data.materials.append(materials[color])
    if bevel:
        mod = obj.modifiers.new("Smusso","BEVEL")
        mod.width = bevel
        mod.segments = 2 if bevel>.03 else 1


def bake(label):
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    xyz,indices,paint = [],[],[]
    bpy.ops.object.empty_add(type="PLAIN_AXES")
    group = bpy.context.object
    group.name = label
    for obj in list(bpy.context.scene.objects):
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
        ev.to_mesh_clear()
        obj.parent = group
    group.location.x = -2
    print(label,len(paint),"triangles")
    return dict(palette=palette,xyz=xyz,index=indices,paint=paint)


# Ceramic slab, recessed kickboard, drawer pedestal and cantilever support.
block("Piano",5,(1.6,.084,1.02),(0,.568,0),.035)
block("Gola",0,(1.52,.071,.95),(0,.499,0),.022)
block("Filo",3,(1.50,.027,.02),(0,.498,.479))
block("Armadio",1,(.624,.425,.825),(-.439,.259,0),.039)
block("Piede",0,(.54,.065,.74),(-.439,.033,0),.012)
for i in range(2):
    y = .17+i*.187
    block("Cassetto",2 if i==0 else 4,(.55,.168,.044),(-.439,y,.418),.016)
    block("Presa",0,(.25,.036,.027),(-.439,y+.028,.449),.009)
block("Marchio",6,(.09,.176,.027),(-.748,.282,.237))
block("Spalla",2,(.151,.42,.813),(.637,.257,0),.028)
block("Inserto",4,(.016,.246,.575),(.716,.276,0),.006)
for z in [-.323,.323]:
    block("Piedino",0,(.157,.068,.142),(.637,.034,z),.014)
block("Traversa",7,(.78,.116,.065),(.221,.219,-.359),.013)
for x in [.424,.519,.614]:
    block("Indice",6,(.053,.044,.022),(x,.499,.486))
bench = bake("Banco QC")

# Twin glazed sash with a wide blue gasket. Mount midway through the wall.
block("Telaio",0,(1,.628,.199),(0,0,0),.025)
block("Guarnizione",2,(.966,.578,.216),(0,0,0),.018)
for sign in [-1,1]:
    def face(label,c,w,h,x,y,z):
        block(label,c,(w,h,.006),(x,y,sign*z))
    face("Vetro",8,.902,.499,0,0,.112)
    face("Riflesso",9,.902,.124,0,.165,.119)
    face("Riflesso alto",10,.835,.019,0,.205,.126)
    face("Ombra",12,.902,.112,0,-.191,.119)
    face("Montante",0,.029,.507,0,0,.132)
    for k in [-1,1]:
        face("Maniglia",6,.023,.128,k*.05,-.023,.133)
    face("Banda",10,.67,.023,0,.269,.116)
glass = bake("Vetrata QC")
bpy.context.object.location.x = 0
dst = Path(__file__).resolve().parents[2]/"src/tycoon/art/qc.generated.ts"
with dst.open("w") as f:
    f.write("// Blender · tools/blender/qc.py · Y up, coordinates in thousandths.\n")
    for name,obj in [("qcBench",bench),("qcGlass",glass)]:
        f.write("export const "+name+" = "+json.dumps(obj,separators=(',',':'))+";\n")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/"qc.blend"))
