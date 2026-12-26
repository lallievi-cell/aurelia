"""G4d. Original toy props for the plant. Blender 4.3.2, run from repo root.
Parts use local Y-up game coordinates. Launch with -- --save for the art board.
"""
import bpy
from mathutils import Vector
import json
import math
import sys
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
colors = dict(ink="182c40", navy="283f61", blue="376599", shadow="537287",
              steel="91b2b7", frost="d3eddf", cream="ffefd0", white="fffbea",
              rust="a0442e", red="d65927", orange="fb8831", yellow="ffc64f",
              gold="f7a530", mint="83f3db", aqua="40c8c0", petrol="136778",
              teal="188e96", sea="194866", sky="57adf1")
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
    solid(name,verts,faces,shades+[rings[0][2],rings[-1][2]])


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


# Shared chassis and instrument stand. The faceplate, status light and four
# corner pads are assembled in the game. Both sides have an inset signal.
block("Pattino","ink",(1.65,.124,1.14),(0,.105,0),.044)
block("Profilo","steel",(1.602,.036,1.10),(0,.167,0),.016)
block("Ponte","navy",(1.558,.03,1.052),(0,.191,0),.014)
for side in [-1,1]:
    block("Linea","blue",(1.29,.032,.012),(0,.108,side*.561))
    for j in range(3):
        block("Tacca","yellow",(.073,.032,.011),(.39-.117*j,.108,side*.564))
block("Scarpa","shadow",(.45,.106,.76),(.556,.246,-.014),.028)
block("Base","cream",(.398,.54,.694),(.556,.55,-.03),.045)
block("Bordo","ink",(.419,.052,.697),(.556,.796,-.026),.019)
block("Alzata","navy",(.31,.27,.374),(.556,.898,-.101),.025)
block("Spia dietro","ink",(.345,.296,.052),(.556,.59,-.378),.022)
block("Bocchetta","navy",(.301,.293,.041),(.556,.561,.318),.018)
for i in range(3):
    block("Aletta","steel",(.245,.035,.035),(.556,.478+.082*i,.341))
    block("Intaglio","ink",(.026,.052,.35),(.751,.45+.091*i,-.039),.009)
bake("plantStand")

block("Smusso","ink",(.464,.124,.515),(0,0,0),.044)
block("Smalto","steel",(.437,.035,.493),(0,.069,0),.014)
block("Cornice","navy",(.41,.026,.467),(0,.091,0),.012)
block("Recesso","ink",(.372,.021,.44),(0,.105,0),.009)
panel = bake("plantPanel",(.556,1.007,.064))
panel.rotation_euler.x = -.62

# Short concertina of tangerine fins. Reuse a single casting at seven offsets.
block("Piastra","rust",(.103,.665,.61),(0,.821,0),.03)
block("Costola","orange",(.083,.742,.694),(0,.831,0),.039)
block("Cresta","yellow",(.07,.091,.491),(0,1.202,0),.027)
for side in [-1,1]:
    block("Dente","gold",(.057,.282,.041),(0,.915,side*.348),.016)
    block("Scasso","red",(.061,.108,.028),(0,.61,side*.349))
bake("pressFin",(-.507,0,1.8))

block("Vassoio","shadow",(1.102,.117,.876),(-.21,.273,0),.041)
block("Fondo","ink",(1.039,.035,.771),(-.21,.336,0),.015)
for side in [-1,1]:
    block("Binario","navy",(1.105,.135,.095),(-.213,.453,side*.393),.023)
    block("Riflesso","frost",(1.075,.026,.04),(-.213,.511,side*.433))
    block("Traversa","shadow",(1.116,.061,.052),(-.207,.74,side*.38),.02)
    block("Linguetta","orange",(.1,.197,.038),(-.673,1.042,side*.411),.016)
    block("Piede","ink",(.179,.313,.158),(-.674,.363,side*.364),.021)
    for i in range(4):
        obj=block("Freccia","yellow",(.071,.069,.015),(-.47+i*.144,.443,side*.444))
        obj.rotation_euler.y = -.31*side
block("Testata","navy",(.19,.89,.815),(-.677,.87,0),.054)
block("Cuffia","blue",(.204,.097,.725),(-.677,1.2915,0),.036)
block("Inserto","steel",(.047,.72,.644),(-.774,.87,0),.023)
block("Rosetta","ink",(.017,.424,.469),(-.801,.87,0),.008)
for j in range(3):
    block("Lamella","yellow" if j==1 else "orange",(.018,.28,.078),
          (-.811,.87,.126*(j-1)),.008)
for y in [.571,1.169]:
    for z in [-.239,.239]:
        block("Rivetto","navy",(.022,.056,.056),(-.798,y,z)).rotation_euler.x=math.pi/4
for z in [-.224,.224]:
    block("Fibbia","gold",(.123,.025,.048),(-.677,1.327,z),.008)
block("Coda","navy",(.092,.856,.756),(.272,.847,0),.033)
block("Risalto","gold",(.094,.06,.649),(.272,1.273,0),.022)
block("Spalla","shadow",(.28,.387,.463),(.399,.635,0),.039)
block("Scocca","orange",(.431,.067,.725),(.556,.828,-.027),.025)
bake("pressFrame",(0,0,1.8))

# Turquoise twins. The drop is raised on both faces and visible in reverse.
bands("Flacone",[
    (.196,.202,"navy"),(.236,.213,"shadow"),(.249,.238,"steel"),
    (.234,.282,"navy"),(.18,.304,"shadow"),(.18,.351,"sea"),
    (.213,.387,"aqua"),(.243,.428,"mint"),(.243,.475,"teal"),
    (.224,.494,"petrol"),(.224,.558,"teal"),(.224,.936,"aqua"),
    (.231,.98,"mint"),(.25,1.002,"sea"),(.255,1.053,"navy"),
    (.243,1.079,"sky"),(.22,1.107,"frost"),(.165,1.145,"cream"),
    (.115,1.155,"white"),(.104,1.187,"sea"),(.078,1.206,"gold")
])
outline=[(0,.177),(-.084,.038),(-.108,-.023),(-.099,-.078),
         (-.067,-.122),(0,-.143),(.067,-.122),(.099,-.078),(.108,-.023),(.084,.038)]
for side in [-1,1]:
    badge("Goccia",outline,"sea",.044,0,.755,side*.217)
    badge("Smalto",[(u*.73,v*.73) for u,v in outline],"white",.014,0,.75,side*.242)
    badge("Riflesso",[(0,.037),(-.019,0),(0,-.037),(.019,0)],"sky",.012,.03,.71,side*.249)
    block("Fermo","gold",(.112,.064,.021),(0,1.03,side*.256),.009)
bake("cipTwin",(-.5,0,3.54))

block("Spalla","teal",(.431,.067,.725),(.556,.828,-.027),.025)
block("Gradino","petrol",(1.059,.132,.276),(-.224,.27,.325),.035)
block("Targa","aqua",(.936,.068,.022),(-.224,.28,.463),.008)
for x in [-.5,.04]:
    block("Incavo","ink",(.284,.047,.186),(x,.341,.334),.016)
    for dx in [-.093,0,.093]:
        block("Luce","mint",(.047,.021,.126),(x+dx,.369,.334))
# Rounded turquoise yoke, with two inset catches.
badge("Maniglia",[(-.316,-.029),(.316,-.029),(.316,.002),(.298,.039),
                    (.253,.057),(-.253,.057),(-.298,.039),(-.316,.002)],
      "petrol",.106,-.23,1.321,-.06)
block("Dorso","mint",(.319,.012,.059),(-.23,1.381,-.06))
for x in [-.43,-.03]:
    block("Fibbia","gold",(.041,.096,.118),(x,1.339,-.06),.011)
bake("cipBridge",(0,0,3.6))

# Local pivot of the existing spinner. Its position is defined in Three.
bands("Ghiera",[(.102,-.062,"navy"),(.118,-.04,"sea"),(.118,.004,"aqua"),
                 (.106,.026,"frost"),(.081,.029,"navy")],12)
block("Presa","yellow",(.196,.048,.051),(0,.045,0),.015)
block("Perno","orange",(.042,.027,.049),(.069,.07,0))
bake("cipSpin",(-.23,.439,3.934))

target = Path.cwd()/"src/tycoon/art/plant.generated.ts"
with target.open("w") as out:
    out.write("// Blender · tools/blender/plant.py · Y up, 1/1000 units.\n")
    for name,obj in parts.items():
        out.write("export const "+name+" = "+json.dumps(obj,separators=(',',':'))+";\n")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/"plant.blend"))
