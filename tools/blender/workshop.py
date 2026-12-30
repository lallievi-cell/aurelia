"""Officina · hand tools, a parts chest and a mobile fault finder.

Each removable assembly is modelled in its guide's local coordinates.
The three mechanisms stay inside the original floor envelopes.
"""
import math
from pathlib import Path
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, materials, solid, write_parts

for key, value in dict(pop="ee482c", vermilion="b82b23", pine="164655", lagoon="0b8291",
                       oak="dc7933", maple="ffb957", brass="f39b17", citrus="ffd458").items():
    colors[key] = value
    mat = bpy.data.materials.new(key)
    mat.diffuse_color = [pow(int(value[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials[key] = mat


def box(name, color, w,h,d, x,y,z, edge=0):
    return block(name,color,(w,h,d),(x,y,z),min(edge,.45*min(w,h,d)))


def mount(obj, x,y,z, axis="y"):
    obj.location = x,-z,y
    if axis=="z":
        obj.rotation_euler.x=math.pi/2
    if axis=="x":
        obj.rotation_euler.y=math.pi/2
    return obj


def pin(color, a, b, r, sides=10):
    start,end = [Vector((x,-z,y)) for x,y,z in (a,b)]
    v=end-start
    obj=bands("Asse",[(r,0,color),(r,v.length,color)],sides)
    obj.location=start
    obj.rotation_mode='QUATERNION'
    obj.rotation_quaternion=v.to_track_quat("Z","Y")
    return obj


def cog(color, x,y,z, radius, depth, axis="y", teeth=8):
    # Radial profile with open bore, straight flanks and chamfered tooth tips.
    verts,faces,shades=[],[],[]
    n=4*teeth
    for i in range(n):
        angle=math.tau*i/n
        c,s=math.cos(angle),-math.sin(angle)
        outer=radius*(1 if i%4 in (0,1) else .79)
        for r,h in ((.33*radius,0),(outer,0),(outer,.78*depth),(.96*outer,depth),(.33*radius,depth)):
            verts.append((c*r,h,s*r))
    for i in range(n):
        a,b=i*5,((i+1)%n)*5
        for j in range(5):
            k=(j+1)%5
            faces.append((a+j,b+j,b+k,a+k))
            shades.append(color if j!=4 else "shadow")
    mount(solid("Ingranaggio",verts,faces,shades),x,y,z,axis)


def fascia(w,y,z):
    # Recessed windows for paired state glyphs and three pilot lights per side.
    box("Traversa","pine",w,.282,2*z-.076,0,y,0,.043)
    for sz in (-1,1):
        box("Stato","ink",.347,.254,.045,0,y,(z-.03)*sz,.019)
        for sx in (-1,1):
            box("Spie","ink",.314,.108,.045,sx*.395,y,(z-.03)*sz,.018)


def spanner(x,y,z,slant,length):
    def at(u,v):
        c,s=math.cos(slant),math.sin(slant)
        return x+c*u+s*v,y+c*v-s*u,z
    box("Chiave","frost",.071,length,.054,*at(0,-length/2),.019).rotation_euler.y=slant
    # Open end embraces a hexagon. The ring below hangs from the board.
    fork=[(-.036,-.018),(.036,-.018),(.103,.051),(.103,.125),(.068,.167),(.052,.167),
          (.052,.087),(0,.056),(-.052,.087),(-.052,.167),(-.068,.167),(-.103,.125),(-.103,.051)]
    badge("Forcella",[at(a,b)[:2] for a,b in fork],"frost",.069,0,0,z)
    u,v,_=at(0,-length)
    pin("steel",(u,v,z-.035),(u,v,z+.035),.064)
    pin("ink",(u,v,z-.07),(u,v,z+.045),.029)


def bench():
    fascia(1.471,.581,.453)
    for sx in (-1,1):
        x=.516*sx
        box("Cassonetto","petrol",.455,.341,.855,x,.299,0,.043)
        for sz in (-1,1):
            box("Cassetto","lagoon",.413,.217,.06,x,.298,sz*.436,.023)
            box("Presa","ink",.248,.092,.03,x,.298,sz*.47,.012)
            box("Maniglia","steel",.203,.048,.045,x,.324,sz*.491,.019)
            box("Spigolo","orange",.067,.236,.065,.69*sx,.578,sz*.416,.023)
        box("Montante","lagoon",.126,.795,.193,.704*sx,1.203,-.389,.046)
        box("Gomma","pine",.143,.136,.207,.704*sx,.904,-.39,.041)
    box("Legno","oak",1.631,.117,1.046,0,.752,0,.04)
    for i in range(4):
        box("Asse","maple" if i%2 else "gold",1.614,.054,.25,0,.807,.387-.258*i,.018)

    box("Parete","pine",1.39,.753,.119,0,1.212,-.417,.043)
    box("Telaio","petrol",1.536,.142,.258,0,1.589,-.392,.057)
    box("Lampada","cream",1.245,.066,.059,0,1.579,-.265,.025)
    for i in range(11):
        for y in (.964,1.196,1.427):
            box("Foro","ink",.039,.039,.013,(i-5)*.117,y,-.355)
    spanner(-.468,1.304,-.307,-.18,.278)
    spanner(-.171,1.303,-.307,-.18,.191)
    pin("steel",(.171,1.416,-.386),(.171,1.416,-.258),.032)
    box("Manico","maple",.078,.447,.072,.135,1.213,-.307,.028).rotation_euler.y=.17
    box("Martello","steel",.316,.124,.119,.172,1.416,-.303,.042).rotation_euler.y=.17
    box("Battente","pop",.076,.152,.127,.306,1.393,-.3,.021).rotation_euler.y=.17
    for i,color in enumerate(("pop","citrus")):
        x=.436+i*.136
        pin("steel",(x,1.064,-.302),(x,1.466,-.302),.021,8)
        box("Cacciavite",color,.092,.204,.082,x,1.116,-.301,.034)
    box("Rack","lagoon",.288,.057,.127,.505,1.227,-.304,.019)
    box("Targa","lagoon",1.18,.493,.045,0,1.205,-.48,.019)
    for i in range(6):
        box("Presa d'aria","pine",.049,.248,.021,-.51+.088*i,1.205,-.51).rotation_euler.y=.26
    cog("citrus",.274,1.206,-.544,.207,.05,"z")

    # A red bench vise, with an oversized brass hex nut clamped between the jaws.
    mount(bands("Basamento",[(.244,0,"vermilion"),(.251,.032,"pop"),(.216,.084,"pop"),
                             (.179,.09,"steel")]),-.367,.834,.137)
    box("Corpo","pop",.487,.143,.271,-.354,.985,.137,.049)
    box("Mandrino","vermilion",.15,.22,.306,-.536,1.052,.137,.041)
    box("Ganascia","steel",.15,.093,.34,-.517,1.143,.137,.031)
    cog("brass",-.353,1.054,.137,.091,.143,teeth=6)
    # A round oil can with a long brass spout.
    mount(bands("Oliatore",[(.129,0,"vermilion"),(.154,.037,"pop"),(.154,.153,"pop"),
                             (.113,.213,"pop"),(.065,.238,"citrus"),(.065,.274,"brass")]),
          .508,.835,.046)
    pin("brass",(.508,1.102,.046),(.341,1.28,.046),.022)
    pin("ink",(.353,1.268,.046),(.306,1.318,.046),.029)
    for p,q in (((.603,.882,.044),(.726,.916,.044)),((.726,.916,.044),(.726,1.026,.044)),
                ((.726,1.026,.044),(.596,1.027,.044))):
        pin("vermilion",p,q,.023,8)
    bake("benchBody")

    pin("steel",(-.299,0,0),(.07,0,0),.049,12)
    box("Carrello","pop",.143,.231,.291,0,.066,0,.046)
    box("Ganascia mobile","steel",.155,.095,.34,-.021,.16,0,.031)
    pin("shadow",(.061,0,0),(.16,0,0),.067,12)
    pin("steel",(.128,-.105,-.134),(.128,.105,.134),.023)
    for s in (-1,1):
        box("Pomello","ink",.069,.074,.074,.128,.105*s,.134*s,.031)
    bake("benchJaw",(-.021,.984,.137))


def chest():
    fascia(1.532,.286,.503)
    box("Zoccolo","orange",1.563,.076,.984,0,.446,0,.031)
    box("Armadio","pine",1.524,.506,.815,0,.708,-.071,.041)
    box("Fondo","petrol",1.516,.532,.11,0,1.161,-.414,.031)
    box("Cornice","ink",1.548,.081,.619,0,.958,-.143,.031)
    box("Vaschetta","lagoon",1.604,.117,.639,0,1.386,-.171,.051)
    box("Piano","pine",1.482,.032,.519,0,1.456,-.171,.013)
    # The drawer can run through the cutaway. Stationary cheeks only at the ends.
    for s in (-1,1):
        x=.703*s
        box("Fianco","petrol",.155,.909,.681,x,.937,-.131,.064)
        box("Bordo","orange",.11,.876,.123,.739*s,.906,.201,.043)
        box("Rotaia","shadow",.099,.054,.767,.566*s,1.014,.078,.017)
        box("Protezione","lagoon",.06,.699,.457,.782*s,.911,-.135,.024)
        for j in range(4):
            box("Aletta","pine",.017,.043,.31,.811*s,.815+.08*j,-.131)
        for j in range(2):
            box("Cassetto",("vermilion","pop")[j],.599,.217,.123,.314*s,.597+.233*j,.38,.032)
            box("Cornice","ink",.4,.109,.04,.314*s,.597+.233*j,.448,.015)
            box("Maniglia","steel",.358,.049,.043,.314*s,.627+.233*j,.473,.015)
        box("Sportello","lagoon",.61,.812,.062,.322*s,.892,-.473,.026)
        box("Cartellino","cream",.244,.079,.014,.346*s,1.169,-.505)
        box("Maniglia","ink",.067,.316,.071,.089*s,.896,-.517,.024)
        for y in (.576,1.213):
            box("Cerniera","steel",.075,.127,.056,.615*s,y,-.492,.021)
        # Strap handle and spare fittings nested on the lid.
        box("Innesto","orange",.138,.102,.164,.366*s,1.503,-.163,.031)
        box("Supporto","steel",.091,.161,.104,.366*s,1.589,-.163,.033)
        for j in (-1,1):
            mount(bands("Raccordo",[(.092,0,"steel"),(.092,.077,"steel"),(.061,.08,"shadow"),
                                    (.061,.136,"frost")],8),s*.583,1.47,-.163+.122*j)
    box("Presa","ink",.828,.122,.151,0,1.646,-.163,.042)
    box("Guaina","orange",.537,.148,.182,0,1.646,-.163,.055)
    bake("sparesBody",(2.25,0,0))

    box("Fondo","ink",1.213,.072,.44,0,0,-.222,.025)
    box("Frontale","orange",1.226,.19,.075,0,.062,0,.031)
    box("Presa","vermilion",.55,.124,.052,0,.054,.041,.018)
    box("Maniglia","cream",.421,.065,.067,0,.074,.076,.024)
    for s in (-1,1):
        box("Sponda","brass",.041,.12,.438,.589*s,.039,-.223,.012)
    for i,c in enumerate(("frost","citrus","steel")):
        x=(i-1)*.369
        cog(c,x,.036,-.236,.176,.116)
        pin("shadow",(x,.035,-.236),(x,.122,-.236),.041,8)
    bake("sparesDrawer",(2.25,1.077,.095))


def trolley():
    # Four balloon tyres and enamel hubs, no fixed ground plate.
    for sx in (-1,1):
        for sz in (-1,1):
            x=.527*sx
            obj=mount(bands("Ruota",[(.091,-.086,"shadow"),(.142,-.068,"ink"),(.163,-.041,"ink"),
                                      (.163,.052,"ink"),(.141,.084,"ink"),(.107,.084,"shadow"),
                                      (.097,.105,"orange"),(.051,.105,"orange"),
                                      (.048,.117,"frost")],16),x,.163,.377*sz)
            obj.rotation_euler.x=sz*math.pi/2
            box("Forcella","steel",.123,.207,.086,x,.246,.273*sz,.029)
    box("Pianale","petrol",1.51,.124,1.01,0,.362,0,.056)
    fascia(1.367,.546,.433)
    box("Bordo","orange",1.422,.076,.918,0,.705,0,.031)
    box("Piano","frost",1.45,.078,.934,0,.759,0,.033)
    for s in (-1,1):
        for j in (-1,1):
            box("Paracolpi","lagoon",.149,.258,.139,.649*s,.55,.393*j,.055)
        box("Coperchio","lagoon",.043,.171,.484,.684*s,.548,0,.017)
        pin("steel",(-.682,.744,.325*s),(-.682,1.039,.325*s),.033)
    pin("ink",(-.682,1.036,-.344),(-.682,1.036,.344),.046)
    pin("orange",(-.682,1.036,-.214),(-.682,1.036,.214),.051)

    # A tiny CRT with a raised oscilloscope trace.
    box("Piede","pine",.457,.114,.394,-.307,.837,-.073,.04)
    box("Oscilloscopio","orange",.585,.473,.476,-.307,1.105,-.077,.087)
    box("Cornice","pine",.519,.389,.072,-.307,1.107,.159,.031)
    box("Vetro","ink",.441,.298,.059,-.307,1.107,.18,.026)
    wave=[(-.495,1.075),(-.402,1.075),(-.37,1.15),(-.321,1.004),
          (-.291,1.004),(-.252,1.112),(-.221,1.075),(-.119,1.075),
          (-.119,1.109),(-.205,1.109),(-.244,1.162),(-.273,1.162),
          (-.306,1.065),(-.355,1.215),(-.385,1.215),(-.431,1.109),(-.495,1.109)]
    badge("Traccia",wave,"mint",.016,0,0,.212)
    for i in range(4):
        box("Griglia","pine",.049,.19,.015,-.456+i*.099,1.128,-.315)
    box("Console","petrol",.564,.106,.217,-.305,.833,.288,.039)
    for i,c in enumerate(("pop","mint","citrus")):
        x=-.461+.147*i
        pin(c,(x,.883,.288),(x,.935,.288),.053,12)

    # Scanner traverses a rail on two chunky end posts.
    for sz in (-1,1):
        box("Montante","lagoon",.127,.422,.111,.593,.992,.385*sz,.042)
        box("Boccola","pine",.165,.146,.119,.593,1.161,.385*sz,.041)
    pin("steel",(.593,1.161,-.412),(.593,1.161,.412),.035)
    box("Tappetino","pine",.483,.046,.712,.253,.818,0,.021)
    for i in (-1,0,1):
        z=.218*i
        mount(bands("Dado",[(.089,0,"shadow"),(.089,.052,"steel"),
                            (.072,.066,"frost"),(.041,.066,"ink")],6),.256,.839,z)
    bake("cartBody",(4.5,0,0))

    box("Cursore","pop",.163,.175,.184,.337,0,0,.063)
    pin("pine",(.111,0,0),(.324,0,0),.059,12)
    pin("brass",(.176,0,0),(.238,0,0),.076,12)
    mount(bands("Obiettivo",[(.079,-.191,"mint"),(.098,-.178,"petrol"),(.099,-.145,"ink"),
                              (.121,-.134,"steel"),(.121,-.084,"frost"),(.141,-.063,"pop"),
                              (.155,.008,"pop"),(.141,.081,"pop"),(.103,.111,"orange"),
                              (.059,.124,"citrus")]),0,0,0)
    pin("ink",(0,.005,.126),(0,.005,.167),.079,14)
    pin("aqua",(0,.005,.165),(0,.005,.182),.056,14)
    pin("white",(-.014,.019,.182),(-.014,.019,.188),.021,8)
    bake("cartScanner",(4.756,1.161,-.218))


if __name__=="__main__":
    bench()
    chest()
    trolley()
    write_parts(Path.cwd()/"src/tycoon/art/workshop.generated.ts","tools/blender/workshop.py")
