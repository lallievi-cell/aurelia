"""Blender 4.3.2. G4f. Two-sided picture window for the modular production room.
blender -b -t 1 -P tools/blender/plant_window.py -- --save
Coordinates are Y up in the export, Z up in Blender. Only X stretches in-game.
"""
import bpy
import json
from pathlib import Path
import sys

bpy.ops.wm.read_factory_settings(use_empty=True)
xyz, indices, paint = [], [], []
palette = ["162d49","214864","275772","367d96","aaf4ea","ecfff0",
           "93bdcd","509db3","68b8c5","2a617d","f6ae45","e27436"]
faces, vertices, materials = [], [], []
for hue in palette:
    m = bpy.data.materials.new(hue)
    m.diffuse_color = [pow(int(hue[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials.append(m)


def ring(w, h, bevel, depth):
    return [(-w+bevel,-h,depth), (w-bevel,-h,depth), (w,-h+bevel,depth),
            (w,h-bevel,depth), (w-bevel,h,depth), (-w+bevel,h,depth),
            (-w,h-bevel,depth), (-w,-h+bevel,depth)]


def face(points, color, side):
    base = len(vertices)
    for x, y, z in points:
        vertices.append((side*x, -side*z, y))
    for j in range(1,len(points)-1):
        faces.append((base,base+j,base+j+1))
        paint.append(color)



# A navy reveal, broad chamfered sill and brass locking rail. Every face
# has its own normals so that stretching a bay leaves the highlights sharp.
for side in [-1,1]:
    loops = [ring(.5,.344,.046,0),ring(.5,.344,.046,.09),
             ring(.488,.332,.038,.113),ring(.454,.295,.032,.113),
             ring(.44,.278,.027,.093),ring(.44,.278,.027,.034)]
    for a,b,color in zip(loops,loops[1:],[0,6,0,1,2]):
        for i in range(8):
            face([a[i-1],a[i],b[i],b[i-1]],color,side)
    face(loops[-1],3,side)

    def stripe(x0,x1,y0,y1,d,color,shift=0):
        face([(x0,y0,d),(x1,y0,d),(x1+shift,y1,d),(x0+shift,y1,d)],color,side)

    stripe(-.438,.438,-.248,-.115,.037,2)
    stripe(-.438,.438,.08,.249,.037,7)
    stripe(-.42,-.33,-.246,.245,.04,8,.164)
    stripe(-.304,-.278,-.246,.245,.04,8,.164)
    stripe(.112,.182,-.246,.245,.04,8,.164)
    stripe(-.411,.411,.209,.242,.043,4)
    stripe(-.438,.438,-.131,-.109,.045,6)
    stripe(-.026,.026,-.283,.283,.068,0)
    stripe(-.015,.015,-.283,.283,.072,6)
    stripe(-.047,.047,-.075,.061,.084,0)
    stripe(-.033,.033,-.048,.038,.088,10)
    stripe(-.392,.392,-.327,-.302,.116,10)
    stripe(-.309,.309,.302,.325,.116,5)
    for x in [-.47,.47]:
        stripe(x-.012,x+.012,-.124,.124,.116,10)

mesh = bpy.data.meshes.new("Vetrata GMP")
mesh.from_pydata(vertices,[],faces)
mesh.update()
assert not mesh.validate()
for mat in materials:
    mesh.materials.append(mat)
for f, pigment in zip(mesh.polygons,paint):
    f.material_index = pigment
    indices.extend(f.vertices)
for v in mesh.vertices:
    x,y,z = v.co
    xyz.extend(round(axis*1000) for axis in (x,z,-y))
obj = bpy.data.objects.new("Vetrata Produzione",mesh)
bpy.context.collection.objects.link(obj)
dst = Path(__file__).resolve().parents[2] / "src/tycoon/art/plantWindow.generated.ts"
data = dict(palette=palette,xyz=xyz,index=indices,paint=paint)
dst.write_text("// Blender · tools/blender/plant_window.py · Y up, 1/1000 units.\nexport const plantWindow = "
               + json.dumps(data,separators=(',',':')) + ";\n")
print(len(faces),"triangles")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/"plant-window.blend"))
