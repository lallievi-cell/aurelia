"""Reparto indaco · a parcel shuttle, a glazed lift and a file cabinet.

All moving pieces are exported with their own local origin. The matching
TypeScript mounts them on linear guides inside the original floor outline.
"""
import math
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, materials, write_parts

for key, value in dict(indigo="5450a7", iris="8b91ef", pool="52decc", coral="ff8668",
                       midnight="282961", mango="ffbf4c", aquaInk="137683").items():
    colors[key] = value
    mat = bpy.data.materials.new(key)
    mat.diffuse_color = [pow(int(value[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials[key] = mat


def box(name, color, w, h, d, x, y, z, edge=0):
    return block(name, color, (w,h,d), (x,y,z), min(edge, .44*min(w,h,d)))


def button(color, x, y, z, r, depth, sides=12):
    obj = bands("Bottone", [(r,-depth/2,color), (r,depth/2,color)], sides)
    obj.rotation_euler.x = math.pi/2
    obj.location = x, -z, y


def plinth(trim):
    box("Scocca", "midnight", 1.542,.327,.938, 0,.296,0, .068)
    box("Fascia", trim, 1.571,.055,.962, 0,.447,0, .024)
    for s in (-1,1):
        box("Stato", "ink", .345,.244,.056, 0,.284,.469*s,.022)
        for x in (-.446,.446):
            box("Finestrino", "ink", .381,.119,.052, x,.291,.467*s,.022)
        for z in (-.344,.344):
            box("Paracolpi", "iris", .113,.207,.19, .743*s,.282,z,.044)
        for i in (-1,0,1):
            box("Presa", trim, .021,.082,.061, .771*s,.289,.118*i)


def shuttle():
    plinth("coral")
    box("Piano", "iris", 1.604,.112,.998, 0,.517,0,.043)
    box("Letto", "midnight", 1.548,.092,.715, 0,.582,0,.037)
    for i in range(12):
        box("Rullo", "steel", .089,.037,.578, -.687+.125*i,.63,0,.013)
    for s in (-1,1):
        box("Guida", "pool", 1.528,.061,.053, 0,.653,.319*s,.022)
        box("Pannello", "indigo", .887,.116,.127, .331,.595,.426*s,.03)
        for i in range(4):
            box("Tacca", "mint" if i<3 else "mango", .089,.048,.025,
                .037+.155*i,.593,.49*s).rotation_euler.y=-.37*s

        # A tiny arched kiosk straddles the path of the parcel.
        box("Pila", "indigo", .626,.48,.201, -.443,.779,.412*s,.067)
        box("Finestrella", "midnight", .442,.255,.045, -.443,.782,.508*s,.036)
        for i,c in enumerate(("pool","coral","mango")):
            button(c,-.565+.122*i,.789,.533*s,.044,.027)
        box("Riga", "ivory", .313,.024,.016, -.443,.703,.534*s)
        box("Angolare", "iris", .076,.347,.154, -.139,.778,.41*s,.03)
        box("Ferma pacco", "indigo", .093,.155,.137,.709,.675,.282*s,.034)
    box("Tetto", "ivory", .698,.17,1.036, -.443,1.018,0,.069)
    box("Visiera", "indigo", .691,.083,1.028, -.443,1.089,0,.035)
    box("Fermo", "coral", .065,.116,.533,.723,.679,0,.028)
    box("Sostegno", "midnight", .218,.13,.228, -.443,1.134,0,.029)
    # Large enamel capsule tilted on the roof. Both ends are rounded.
    mark = bands("Insegna", [(.031,-.251,"ivory"),(.061,-.238,"ivory"),
                  (.105,-.194,"ivory"),(.121,-.133,"ivory"),(.121,-.011,"ivory"),
                  (.115,-.009,"midnight"),(.115,.009,"midnight"),(.124,.012,"coral"),
                  (.124,.133,"coral"),(.107,.195,"coral"),(.062,.240,"coral"),
                  (.031,.253,"coral")],16)
    mark.location = -.443,0,1.236
    mark.rotation_euler.y = math.pi/3
    mark.rotation_euler.z = .39
    bake("doseKiosk")

    box("Pattino", "aquaInk", .362,.043,.481, 0,.022,0,.019)
    box("Pacco", "mango", .291,.153,.391, 0,.111,0,.028)
    box("Coperchio", "ivory", .326,.057,.415, 0,.19,0,.021)
    box("Nastro", "coral", .11,.025,.423, 0,.22,0)
    for s in (-1,1):
        box("Nastro", "coral", .11,.166,.027, 0,.131,.199*s)
        box("Etichetta", "ivory", .015,.069,.203, .145*s,.104,0)
    bake("doseParcel",(.5,.649,0))


def lift():
    plinth("pool")
    box("Fondo", "indigo", 1.582,.092,.968, 0,.497,0,.038)
    bands("Pedana",[(.491,.534,"midnight"),(.469,.572,"aquaInk"),
                    (.404,.572,"pool"),(.396,.589,"midnight")],24)
    for s in (-1,1):
        box("Montante", "ivory", .262,.811,.768, .644*s,.89,0,.074)
        box("Manicotto", "indigo", .091,.765,.643,.746*s,.9,0,.042)
        box("Griglia", "midnight", .04,.489,.452,.785*s,.907,0,.019)
        for i in range(4):
            box("Aletta", "iris", .028,.043,.326,.807*s,.763+.094*i,0)
        box("Rotaia", "midnight", .079,.777,.283,.508*s,.901,0,.031)
        box("Visiera", "indigo", .328,.137,.843, .644*s,1.263,0,.055)
        box("Corona", "pool", .245,.068,.627, .64*s,1.344,0,.031)
        for t in (-1,1):
            x=.645*s
            box("Comando", "midnight", .178,.541,.041, x,.899,.388*t,.021)
            button("mango", x,.733,.414*t,.054,.03)
            for y in (.924,1.043):
                for d in (-1,1):
                    box("Salita","mint",.086,.034,.022,x+d*.032,y,.414*t).rotation_euler.y=.656*d
            box("Bordo", "pool", .044,.714,.097,.526*s,.892,.402*t,.018)
        box("Veletta", "pool", 1.095,.071,.104,0,1.292,.428*s,.031)
        box("Battuta", "pool", 1.095,.052,.095,0,.551,.431*s,.021)

    # An oversized parcel labels the lift from above the glass canopy.
    bands("Cupola",[(.389,1.284,"midnight"),(.436,1.311,"indigo"),
                    (.445,1.348,"indigo"),(.431,1.371,"iris"),
                    (.402,1.392,"iris"),(.398,1.395,"midnight"),
                    (.348,1.416,"aquaInk")],24)
    box("Scatola", "ivory", .409,.068,.34,0,1.44,0,.027)
    box("Nodo", "coral", .102,.062,.357,0,1.469,0,.017)
    bake("impCabinet",(2.25,0,0))

    bands("Pistone",[(.105,-.264,"steel"),(.105,.026,"steel")],12)
    bands("Piatto",[(.387,0,"ink"),(.433,.027,"aquaInk"),
                    (.433,.075,"pool"),(.405,.092,"mint")],20)
    for i,c in enumerate(("mango","coral","iris")):
        x,h=(i-1)*.233,(.172,.218,.193)[i]
        box("Pacco", c, .203,h,.334, x,.09+h/2,0,.021)
        box("Sigillo", "ivory", .212,.043,.349, x,.087+h,0,.018)
        for s in (-1,1):
            box("Bollo", "ivory", .13,.06,.021,x,.101+h/2,.165*s)
    bake("impLift",(2.25,.592,0))


def archive():
    plinth("mango")
    box("Sponda", "indigo", 1.568,.542,.638,0,.705,-.178,.054)
    box("Vano", "midnight",1.381,.393,.061,0,.708,.144,.024)
    for s in (-1,1):
        box("Guida", "iris",.096,.399,.647,.731*s,.708,-.133,.033)
        box("Cerniera", "midnight",.061,.158,.516,.78*s,.706,-.122,.021)
        box("Colore", "pool",.031,.061,.34,.805*s,.704,-.12)
        box("Cartella", "iris",.69,.374,.058,.361*s,.715,-.496,.025)
        box("Etichetta", "ivory",.316,.088,.024,.361*s,.787,-.535)
        box("Maniglia", "midnight",.266,.072,.054,.361*s,.647,-.531,.023)
    box("Ripiano", "mango",1.604,.095,.747,0,.969,-.157,.041)

    # The exposed page edges, thumb holes and staggered dividers keep the
    # cabinet legible from the back and in the overhead room preview.
    for i,c in enumerate(("aquaInk","coral","indigo","pool","iris")):
        x,h=-.655+.171*i,(.391,.441,.48,.448,.423)[i]
        box("Raccoglitore",c,.158,h,.611,x,1.012+h/2,-.164,.021)
        box("Pagine","ivory",.116,.056,.523,x,.991+h,-.164)
        for s in (-1,1):
            z=-.164+.304*s
            box("Cartellino","white",.115,.133,.023,x,.895+h,z)
            box("Indice","midnight",.076,.023,.02,x,.919+h,z+.014*s)
            button("midnight",x,1.101,z,.043,.024)

    for i,c in enumerate(("indigo","coral","mango")):
        x,y=.435+.018*(i%2),1.021+.126*i
        box("Coperta",c,.553,.118,.549,x,y+.056,-.164,.022)
        box("Carta","ivory",.519,.063,.563,x,y+.058,-.159)
        box("Segnalibro","pool",.074,.039,.123,x-.099,y+.073,.135)
    for s in (-1,1):
        box("Binario", "midnight", .137,.057,.345,.651*s,.493,.305,.021)
        box("Corsa", "steel", .063,.031,.283,.651*s,.528,.299)
    bake("tmfChest",(4.5,0,0))

    box("Cassettino","midnight",1.236,.237,.567,0,-.045,-.298,.031)
    box("Fronte","iris",1.327,.299,.087,0,-.017,0,.039)
    box("Cornice","midnight",.489,.206,.038,0,0,.044,.018)
    box("Etichetta","ivory",.356,.058,.028,0,.043,.068)
    box("Maniglia","mango",.32,.068,.074,0,-.047,.082,.025)
    for i,c in enumerate(("pool","mango","coral","ivory")):
        z=-.096-.102*i
        box("Scheda",c,1.155,.109,.092,0,.09,z,.012)
        box("Linguetta",c,.253,.061,.043,-.402+.268*i,.154,z+.022,.016)
    bake("tmfDrawer",(4.5,.706,.201))


if __name__=="__main__":
    shuttle()
    lift()
    archive()
    write_parts(Path.cwd()/"src/tycoon/art/clinicalStorage.generated.ts","tools/blender/clinical_storage.py")
