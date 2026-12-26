"""Common Blender scene, palette and export for the plant and research assets."""
import bpy
from mathutils import Vector
import json
import math

bpy.ops.wm.read_factory_settings(use_empty=True)
colors = dict(ink="182c40", navy="283f61", blue="376599", shadow="537287",
              steel="91b2b7", frost="d3eddf", cream="ffefd0", white="fffbea",
              rust="a0442e", red="d65927", orange="fb8831", yellow="ffc64f",
              gold="f7a530", mint="83f3db", aqua="40c8c0", petrol="136778",
              teal="188e96", sea="194866", sky="57adf1",
              plum="482f65", purple="8455b7", lilac="cda6ff", ivory="fff3d4")
materials = {}
for key, value in colors.items():
    mat = bpy.data.materials.new(key)
    mat.diffuse_color = [pow(int(value[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials[key] = mat
parts = {}


def block(name, color, size, pos, bevel=0):
    x,y,z = pos
    w,h,d = size
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,-z,y))
    obj = bpy.context.object
    obj.name = name
    obj.scale = w,d,h
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    obj.data.materials.append(materials[color])
    if bevel:
        mod = obj.modifiers.new("Smusso","BEVEL")
        mod.width = bevel
        mod.segments = 2 if bevel>.047 else 1
    return obj


def solid(name, verts, faces, shades):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x,-z,y) for x,y,z in verts],[],faces)
    mesh.update()
    assert not mesh.validate(), name
    keys = list(dict.fromkeys(shades))
    for key in keys:
        mesh.materials.append(materials[key])
    for poly,key in zip(mesh.polygons,shades,strict=True):
        poly.material_index = keys.index(key)
    obj = bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def bands(name, rings, sides=16):
    # Each ring tints the edge from its predecessor.
    verts,faces,shades = [],[],[]
    for i,(r,h,c) in enumerate(rings):
        for j in range(sides):
            a = math.tau*j/sides
            verts.append((r*math.cos(a),h,-r*math.sin(a)))
            if i:
                a0 = sides*(i-1)+j
                b0 = sides*(i-1)+(j+1)%sides
                faces.append((a0,b0,b0+sides,a0+sides))
                shades.append(c)
    faces += [tuple(reversed(range(sides))),tuple(range(len(verts)-sides,len(verts)))]
    return solid(name,verts,faces,shades+[rings[0][2],rings[-1][2]])


def badge(name, points, color, depth, x, y, z):
    # Convex enamel inlay on a vertical face. CCW outline viewed from +Z.
    n = len(points)
    verts = [(x+u,y+v,z+dz) for dz in [-depth/2,depth/2] for u,v in points]
    faces = [tuple(reversed(range(n))),tuple(range(n,2*n))]
    for j in range(n):
        k = (j+1)%n
        faces.append((j,k,k+n,j+n))
    solid(name,verts,faces,[color]*len(faces))


def bake(key, pos=(0,0,0)):
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    xyz,indices,paint,palette = [],[],[],[]
    objs = [o for o in bpy.context.scene.objects if o.type=="MESH" and not o.parent]
    for obj in objs:
        ev = obj.evaluated_get(deps)
        mesh = ev.to_mesh()
        mesh.calc_loop_triangles()
        offset = len(xyz)//3
        for vertex in mesh.vertices:
            x,y,z = ev.matrix_world @ vertex.co
            xyz.extend(round(axis*1000) for axis in (x,z,-y))
        # Test after rounding. A bevel smaller than the export grid can
        # otherwise collapse into coincident vertices with undefined normals.
        points = [Vector(xyz[i:i+3]) for i in range(3*offset,len(xyz),3)]
        for tri in mesh.loop_triangles:
            a,b,c = (points[i] for i in tri.vertices)
            assert (b-a).cross(c-a).length_squared>0, obj.name
            shade = colors[mesh.materials[tri.material_index].name]
            if shade not in palette:
                palette.append(shade)
            paint.append(palette.index(shade))
            indices.extend(offset+v for v in tri.vertices)
        ev.to_mesh_clear()
    assert len(indices)==len(paint)*3 and max(indices)<len(xyz)//3
    parts[key] = dict(palette=palette,xyz=xyz,index=indices,paint=paint)
    bpy.ops.object.empty_add(type="PLAIN_AXES")
    group = bpy.context.object
    group.name = key
    for obj in objs:
        obj.parent = group
    x,y,z = pos
    group.location = (x,-z,y)
    print(key,len(paint),"triangles")
    return group


def write_parts(target, source):
    with target.open("w") as out:
        out.write(f"// Blender · {source} · Y up, 1/1000 units.\n")
        for name,obj in parts.items():
            out.write("export const "+name+" = "+json.dumps(obj,separators=(',',':'))+";\n")
