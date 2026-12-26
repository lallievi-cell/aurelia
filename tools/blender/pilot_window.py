"""Blender 4.3.2. Double-faced, bevelled inspection panel for modular pilot walls.
blender -b -t 1 -P tools/blender/pilot_window.py -- --save
Coordinates are Y up in the export, Z up in Blender. Only X stretches in-game.
"""
import bpy
import json
from pathlib import Path
import sys

bpy.ops.wm.read_factory_settings(use_empty=True)
xyz, indices, paint = [], [], []
palette = ["1a4049","285965","327988","489da8","8ad7d5","ddf8e9",
           "93bdba","5eadaa","79c0bf","347685","ecc260"]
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


for side in [-1,1]:
    # Shell, enamel surround, bevel, inset gasket and deep reveal.
    loops = [ring(.5,.336,.054,0),ring(.5,.336,.054,.091),
             ring(.488,.321,.05,.106),ring(.456,.283,.045,.106),
             ring(.44,.268,.044,.089),ring(.44,.268,.044,.032)]
    for a,b,color in zip(loops,loops[1:],[0,6,1,0,2]):
        for i in range(8):
            face([a[i-1],a[i],b[i],b[i-1]],color,side)
    face(loops[-1],3,side)
    # Graduated surface, short diagonal glints, brass handle and reflected light strip.
    def strip(x0,x1,y0,y1,depth,color,shift=0):
        face([(x0,y0,depth),(x1,y0,depth),(x1+shift,y1,depth),(x0+shift,y1,depth)],color,side)
    strip(-.439,.439,-.22,-.07,.034,2)
    strip(-.439,.439,.09,.221,.034,7)
    strip(-.368,-.300,-.219,.221,.037,8,.164)
    strip(-.277,-.253,-.219,.221,.037,8,.164)
    strip(-.401,.401,.186,.211,.039,4)
    strip(.337,.357,-.217,.22,.041,1)
    strip(.363,.397,-.065,.047,.044,10)
    strip(-.31,.31,.294,.31,.108,5)

mesh = bpy.data.meshes.new("Oblò PD")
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
obj = bpy.data.objects.new("Finestra pilota",mesh)
bpy.context.collection.objects.link(obj)
dst = Path(__file__).resolve().parents[2] / "src/tycoon/art/pilotWindow.generated.ts"
data = dict(palette=palette,xyz=xyz,index=indices,paint=paint)
dst.write_text("// Blender · tools/blender/pilot_window.py · Y up, 1/1000 units.\nexport const pilotWindow = "
               + json.dumps(data,separators=(',',':')) + ";\n")
print(len(faces),"triangles")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/"pilot-window.blend"))
