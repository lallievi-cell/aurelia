"""G4a and G4c. Stylised, non-functional game props. Blender 4.3.2.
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

# G4c. A separate, non-functional, toy industrial silhouette. Keep the original
# G4a output byte-for-byte identical. The spinning cap has a local origin.
for old in list(bpy.context.scene.objects):
    bpy.data.objects.remove(old,do_unlink=True)
palette=palette+["263756","40618a","d65932","ffc354","f6edd1","62879a","86b3be"]
night,cobalt,oxide,honey,ivory,slate,mist=range(14,21)
for hue in palette[14:]:
    m=bpy.data.materials.new(hue)
    m.diffuse_color=[pow(int(hue[i:i+2],16)/255,2.2) for i in (0,2,4)]+[1]
    mats.append(m)


def cap(name,color,pos,r,h,front=False,n=12):
    x,y,z=pos
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,
        location=(x,-z,y),rotation=(math.pi/2 if front else 0,0,0))
    bpy.context.object.name=name
    bpy.context.object.data.materials.append(mats[color])


def rib(label,color,angle,r,h,width,height,depth,bevel=.008):
    block(label,color,(width,height,depth),(r*math.sin(angle),h,r*math.cos(angle)),bevel)
    bpy.context.object.rotation_euler.z=angle


# Perimeter plinth, chamfered footsteps, cabinet with an asymmetric side grille.
block("Slitta",ink,(1.65,.116,1.12),(0,.093,0),.04)
block("Battuta",mist,(1.598,.033,1.087),(0,.153,0),.015)
block("Pedana",night,(1.56,.036,1.047),(0,.179,0),.016)
for x in [-.628,.628]:
    for z in [-.44,.44]:
        block("Piedino",rubber,(.222,.062,.157),(x,.031,z),0)
for side in [-1,1]:
    block("Fascia",oxide,(1.29,.047,.008),(0,.095,side*.562))
    for j in range(3):
        block("Tratto",honey,(.086,.047,.006),(-.46+j*.14,.095,side*.567))
block("Piede leggio",slate,(.51,.121,.81),(.508,.248,-.025),.029)
block("Armadio",ivory,(.462,.526,.71),(.508,.554,-.048),.04)
block("Bordo",orange,(.48,.06,.742),(.508,.796,-.048),.026)
block("Incasso",night,(.371,.341,.044),(.508,.556,.302),.018)
block("Porta",cobalt,(.315,.264,.039),(.508,.556,.322),.016)
for j in range(3):
    block("Feritoia",ink,(.028,.051,.365),(.74,.455+.088*j,-.076),0)
block("Posteriore",night,(.37,.317,.045),(.508,.568,-.404),.018)
block("Piantone",night,(.32,.37,.31),(.508,.938,-.121),.029)
# Coloured chevrons on the narrow side are visible at the standard game angle.
for z in [-.188,-.066,.056]:
    block("Chevron",honey,(.016,.057,.086),(.747,.721,z))
    bpy.context.object.rotation_euler.x=.30
gmpBase=bake("Impianto",0)

# Two-tone steel shell and large jewel-like badge. The stations share this
# mesh at all levels. Only this central section changes scale in the game.
turned("Tamburo",[
 (.354,.194,night),(.388,.217,slate),(.394,.258,cobalt),(.355,.293,night),
 (.295,.30,steel),(.303,.381,slate),(.364,.428,steel),
 (.391,.441,ink),(.407,.466,orange),(.407,.514,honey),(.389,.53,oxide),
 (.372,.547,night),(.368,.632,slate),(.368,.956,silver),
 (.366,1.036,mist),(.382,1.057,steel),(.408,1.072,ink),
 (.421,1.09,oxide),(.421,1.148,orange),(.401,1.166,honey),
 (.39,1.185,night),(.346,1.238,silver),(.263,1.286,ivory),
 (.214,1.298,mist),(.182,1.319,slate),(.164,1.358,night)
],20)
for side in [-1,1]:
    # Badges on opposing faces. Flat jewel facets catch the studio rim light.
    for r,z,c in [(.159,.359,night),(.137,.386,honey),(.109,.411,ink),(.081,.426,jade)]:
        cap("Oblò",c,(0,.798,side*z),r,.034,True)
    block("Scintilla",shine,(.056,.056,.017),(0,.811,side*.447),0)
    bpy.context.object.rotation_euler.y=.7854
    for j in range(3):
        block("Indice",night,(.061,.026,.026),(.203*side,.731+j*.069,.304*side))
for i in range(6):
    a=math.tau*(i+.5)/6
    rib("Gancio",night,a,.405,1.106,.084,.144,.045,0)
    rib("Inserto",silver,a,.43,1.107,.046,.069,.018,0)
for a in [math.pi/2,-math.pi/2]:
    rib("Nervatura",cobalt,a,.364,.798,.147,.51,.052,0)
    rib("Luce",aqua,a,.393,.798,.046,.363,.012,0)
gmpDrum=bake("Guscio",-.282)

# Sloping console. Front display, lit symbols and level bars remain dynamic.
block("Bumper",night,(.545,.124,.58),(0,0,0),.04)
block("Smusso",orange,(.51,.04,.555),(0,.064,0),.019)
block("Bordo smalto",honey,(.471,.026,.516),(0,.083,0),.011)
block("Incavo",ink,(.422,.022,.482),(0,.099,0),.01)
gmpHead=bake("Leggio",.508)
bpy.context.object.location.y=-.018
bpy.context.object.location.z=1.009
bpy.context.object.rotation_euler.x=-.67

# Off-centre orange grip makes the rotation legible even in a small preview.
turned("Volantino",[(.123,-.047,night),(.141,-.031,cobalt),(.141,.012,orange),
                     (.126,.023,honey),(.098,.024,ink)],16)
for j in range(3):
    rib("Razze",honey if not j else steel,j*math.tau/3,.075,.025,.042,.022,.121,0)
cap("Centro",silver,(0,.032,0),.044,.028,n=12)
gmpWheel=bake("Ruota",-.282)
bpy.context.object.location.z=1.58

# The second stage adds upright fins. The third fits a broad toothed collar.
for a in [math.pi/4,-math.pi/4,3*math.pi/4,-3*math.pi/4]:
    rib("Montante",night,a,.409,.775,.124,.936,.066,.021)
    rib("Smalto",teal,a,.444,.789,.085,.758,.051,0)
    for h in [.455,1.086]:
        rib("Morsetto",silver,a,.454,h,.131,.068,.071,0)
    rib("Linea",shine,a,.471,.784,.033,.42,.012,0)
gmpFins=bake("Telaio",-.282)
bpy.context.object.location.y=1.7

turned("Corona",[(.363,1.199,ink),(.487,1.201,night),(.506,1.23,oxide),
                  (.506,1.306,orange),(.479,1.337,honey),(.442,1.349,ivory),
                  (.349,1.369,cobalt),(.26,1.405,night),(.223,1.423,slate)],20)
for j in range(10):
    a=math.tau*j/10
    rib("Dente",night,a,.489,1.26,.092,.146,.069,0)
    rib("Perno",gold,a,.452,1.347,.056,.034,.096,0)
gmpCrown=bake("Corona",-.282)
bpy.context.object.location.y=3.4

gmpParts=dict(gmpBase=gmpBase,gmpDrum=gmpDrum,gmpHead=gmpHead,
              gmpWheel=gmpWheel,gmpFins=gmpFins,gmpCrown=gmpCrown)
with dst.with_name("gmp.generated.ts").open("w") as f:
    f.write("// Blender · tools/blender/bioreattore.py · Y up, 1/1000 units.\n")
    for name,obj in gmpParts.items():
        f.write("export const "+name+" = "+json.dumps(obj,separators=(',',':'))+";\n")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/"gmp.blend"))
