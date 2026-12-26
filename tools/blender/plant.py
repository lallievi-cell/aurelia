"""G4d and G4e. Original toy props for the plant. Blender 4.3.2, run from repo root.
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

# G4e · Three companions for the G4d plant. Use one casting per repeated
# part. The assembly, controls and powered state live in productionAssets.ts.
def plinth(w,d):
    block("Pattino","ink",(w,.112,d),(0,.1,0),.04)
    block("Profilo","steel",(w-.044,.031,d-.046),(0,.154,0),.012)
    block("Ponte","navy",(w-.079,.034,d-.09),(0,.18,0),.014)
    for side in [-1,1]:
        block("Taglio","blue",(1.314,.038,.016),(0,.1,side*(d/2-.006)))
        for j in range(3):
            block("Tacca","yellow",(.069,.038,.014),(.409-j*.108,.1,side*(d/2-.003)))


# Feet and corner studs use two scales of the same steel casting.
bands("Borchia",[(.079,0,"ink"),(.079,.045,"shadow"),(.062,.066,"steel")],8)
bake("plantStud",(0,0,-1.2))

# A bright coral arch and an uninterrupted, dark horizontal belt.
plinth(1.70,1.112)
for x in [-.54,.54]:
    block("Gamba","shadow",(.229,.429,.7),(x,.393,0),.034)
    block("Scarpa","ink",(.287,.107,.78),(x,.237,0),.03)
    for side in [-1,1]:
        block("Smalto","red",(.146,.241,.047),(x,.417,side*.347),.016)
block("Sottoscocca","rust",(1.535,.125,.86),(0,.554,0),.03)
block("Pedana","cream",(1.657,.123,.952),(0,.636,0),.043)
block("Nastro","ink",(1.628,.063,.409),(0,.722,.17),.025)
block("Spina","shadow",(1.588,.032,.271),(0,.754,.17),.012)
for z in [-.054,.398]:
    block("Guide","navy",(1.64,.077,.046),(0,.757,z),.02)
    block("Bordo","gold",(1.516,.02,.026),(0,.792,z),.009)
for x in [-.554,.144]:
    block("Montante","navy",(.115,.746,.223),(x,1.042,-.205),.026)
    block("Cerniera","orange",(.077,.478,.025),(x,1.014,-.322),.01)
    block("Profilo","steel",(.044,.202,.059),(x,1.215,.369),.013)
block("Arco","red",(.854,.206,.812),(-.205,1.383,.05),.067)
block("Visiera","orange",(.816,.093,.779),(-.205,1.477,.05),.035)
block("Fregio","cream",(.598,.048,.522),(-.205,1.514,.05),.023)
block("Ombra","navy",(.754,.08,.652),(-.205,1.288,.081),.026)
for x in [-.426,-.205,.016]:
    for side in [-1,1]:
        bar = block("Freccia","orange",(.072,.028,.205),(x,1.542,side*.074+.05),.011)
        bar.rotation_euler.z = -.585*side
    block("Luce","mint",(.109,.049,.153),(x,1.232,.177),.017)
for z in [-.347,.456]:
    block("Sorriso","ink",(.546,.066,.023),(-.205,1.371,z),.009)
    block("Luce","yellow",(.435,.028,.021),(-.205,1.37,z+.011*(1 if z>0 else -1)))
block("Porta","shadow",(.396,.75,.326),(.535,1.056,-.243),.032)
block("Torretta","ink",(.48,.493,.393),(.535,1.292,-.235),.044)
block("Cielo","red",(.468,.063,.387),(.535,1.5385,-.235),.022)
for i in range(3):
    block("Feritoia","steel",(.021,.036,.189),(.774,1.189+.074*i,-.229))
block("Sportello","navy",(.432,.497,.07),(.535,1.211,-.4),.024)
for x in [-.554,.144]:
    block("Fermo","navy",(.104,.066,.094),(x,1.135,.369),.019)
bake("lineFrame",(0,0,5.4))

# Repeating little turquoise parcels, with a bright shoulder and a dark rim.
bands("Flacone",[(.058,0,"ink"),(.076,.024,"teal"),(.076,.131,"aqua"),
                  (.055,.162,"mint"),(.055,.175,"navy"),(.066,.184,"gold"),
                  (.066,.218,"yellow")],10)
for side in [-1,1]:
    block("Etichetta","white",(.082,.069,.015),(0,.082,.074*side))
bake("lineParcel",(-.67,.77,5.57))

# A cobalt air cabinet. Two large roof fans define it from a distance.
plinth(1.65,1.132)
block("Piede","shadow",(1.432,.146,.894),(0,.258,0),.033)
block("Cassa","frost",(1.414,.869,.865),(0,.723,0),.06)
block("Giunto","sea",(1.471,.124,.932),(0,1.129,0),.032)
block("Calotta","blue",(1.511,.088,.962),(0,1.201,0),.038)
for side in [-1,1]:
    block("Porta","navy",(.367,.782,.088),(0,.723,side*.438),.031)
    block("Cornice","sky",(.34,.056,.046),(0,.423,side*.477),.022)
    block("Cerniera","steel",(.232,.111,.034),(0,.977,side*.481),.014)
    for x in [-.439,.439]:
        block("Bocca","blue",(.442,.703,.073),(x,.719,side*.434),.03)
        block("Incavo","ink",(.383,.571,.037),(x,.715,side*.466),.016)
        for i in range(5):
            vane=block("Aletta","sky" if i%2==0 else "steel",
                       (.347,.047,.067),(x,.508+i*.104,side*.496))
            vane.rotation_euler.x=.31*side
    block("Pannello","navy",(.044,.625,.606),(side*.703,.71,0),.018)
    block("Pannello","blue",(.031,.553,.546),(side*.727,.71,0),.014)
    for i in range(3):
        block("Fessura","frost",(.031,.039,.384),(side*.746,.61+i*.1,0))
    block("Fibbia","yellow",(.039,.099,.149),(side*.737,1.123,0),.016)
bake("airCabinet",(0,0,7.2))

bands("Turbina",[(.278,1.226,"ink"),(.329,1.251,"navy"),(.337,1.302,"blue"),
                 (.337,1.386,"sea"),(.325,1.418,"steel"),(.289,1.436,"frost"),
                 (.271,1.417,"shadow"),(.27,1.383,"ink")],20)
for i in range(6):
    # Swept blades. Top faces sit above the recessed fan well.
    a=math.tau*i/6
    section=[(-.034,.073),(-.024,.173),(.013,.233),(.059,.25),
             (.118,.209),(.10,.169),(.038,.139),(.013,.074)]
    verts=[(x*math.cos(a)+z*math.sin(a),h,z*math.cos(a)-x*math.sin(a))
           for h in [1.393,1.425] for x,z in section]
    faces=[tuple(reversed(range(8))),tuple(range(8,16))]
    for j in range(8):
        k=(j+1)%8
        faces.append((j,k,k+8,j+8))
    solid("Pala",verts,faces,["sea","mint" if i%2 else "sky"]+["blue"]*8)
bands("Mozzo",[(.103,1.377,"ink"),(.114,1.441,"shadow"),(.1,1.471,"navy"),
               (.079,1.481,"orange"),(.064,1.509,"gold"),(.038,1.535,"yellow")],12)
bake("airFan",(-.366,0,7.2))

# Compact inspection desk. Plum scanner hood, a broad monitor and a row of
# bright sample chips give the IPC desk a different outline from the line.
plinth(1.65,1.132)
for x in [-.513,.513]:
    block("Cassettiera","cream",(.416,.435,.777),(x,.401,-.016),.036)
    block("Zoccolo","shadow",(.431,.092,.777),(x,.232,-.016),.021)
    for side in [-1,1]:
        for y in [.362,.498]:
            block("Cassetto","plum",(.346,.105,.028),(x,y,-.016+side*.389))
            block("Presa","frost",(.179,.028,.032),(x,y+.014,-.016+side*.406))
block("Battuta","ink",(1.546,.072,.939),(0,.601,0),.026)
block("Top","ivory",(1.61,.086,.972),(0,.651,0),.032)
block("Tappeto","purple",(.765,.027,.461),(.37,.7,.198),.012)
block("Lettore","plum",(.609,.089,.709),(-.423,.724,-.012),.029)
block("Piano","mint",(.491,.027,.348),(-.423,.775,.124),.01)
block("Braccio","navy",(.39,.509,.209),(-.423,.976,-.23),.038)
block("Mirino","purple",(.631,.266,.63),(-.423,1.211,-.041),.058)
block("Paraluce","plum",(.506,.063,.366),(-.423,1.075,.063),.023)
block("Lume","mint",(.378,.034,.206),(-.423,1.041,.083),.014)
block("Segno","lilac",(.401,.041,.396),(-.423,1.3595,-.041),.019)
for side in [-1,1]:
    block("Spia","ink",(.361,.253,.046),(-.423,1.211,-.041+side*.315),.018)
    block("Tasto","yellow",(.023,.055,.169),(-.423+side*.313,1.211,-.041),.009)
block("Montante","shadow",(.154,.488,.123),(.36,.918,-.229))
block("Schermo","ink",(.702,.382,.131),(.36,1.146,-.226),.04)
block("Bordo","plum",(.678,.041,.138),(.36,1.32,-.226),.019)
block("Schienale","purple",(.444,.316,.158),(.36,1.113,-.349),.031)
for i in range(3):
    block("Linea","lilac",(.293,.032,.02),(.36,1.047+.066*i,-.432))
for i,c in enumerate(["gold","mint","orange"]):
    block("Tasto",c,(.102,.024,.044),(.193+i*.161,.72,.359))
bake("ipcDesk",(0,0,9))

block("Chip","navy",(.15,.089,.178),(0,.043,0),.021)
block("Cupola","aqua",(.119,.079,.13),(0,.118,0),.029)
block("Luce","white",(.061,.012,.066),(0,.157,0))
bake("ipcChip",(.168,.713,9.146))


target = Path.cwd()/"src/tycoon/art/plant.generated.ts"
with target.open("w") as out:
    out.write("// Blender · tools/blender/plant.py · Y up, 1/1000 units.\n")
    for name,obj in parts.items():
        out.write("export const "+name+" = "+json.dumps(obj,separators=(',',':'))+";\n")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/"plant.blend"))
