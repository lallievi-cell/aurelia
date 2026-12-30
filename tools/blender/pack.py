"""Toy-scale packaging trio. The belt plinth and the split ribbon link all three silhouettes."""
from pathlib import Path
import math
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import bake, badge, bands, block, colors, materials, write_parts

for key, value in dict(poppy="eb5428", peach="ff9346", yolk="ffcd44", pool="12b9bc",
                       foam="fcf4db", deep="192e4a", tide="146179", aquafoil="a6e2de").items():
    colors[key] = value
    material = bpy.data.materials.new(key)
    material.diffuse_color = [pow(int(value[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials[key] = material


def box(name, color, w, h, d, x, y, z, bevel=0):
    return block(name, color, (w,h,d), (x,y,z), bevel)


def disk(name, x, y, z, rings, sides=16, face=0):
    obj = bands(name,rings,sides)
    obj.location = x, -z, y
    obj.rotation_euler.x = face*math.pi/2
    return obj


def ribbon(x, y, z, scale, color, highlight):
    # Two folded tails form a little sail. Repeat on the large and small cartons.
    for sign, tint in [(-1,color),(1,highlight)]:
        points = [(-.98,.70),(-.28,.70),(-.02,-.18),(-.37,-.70)]
        badge("Piega",[(sign*u*scale,v*scale) for u,v in (points if sign==-1 else points[::-1])],
              tint,.008,x,y,z)


def belt():
    box("Base", "deep", 1.480,.101,.924,0,.187,0,.023)
    box("Carena", "poppy", 1.447,.333,.923,0,.350,0,.045)
    box("Lama", "deep", 1.566,.089,1.016,0,.524,0,.021)
    box("Piano", "foam", 1.576,.063,1.025,0,.579,0,.019)
    box("Nastro", "navy", 1.568,.037,.528,0,.626,.168)
    for i in range(-6,7):
        box("Giunto", "shadow", .019,.006,.492,i*.118,.645,.168)
    for z in [-.099,.437]:
        box("Sponda", "tide", 1.576,.071,.036,0,.649,z,.01)
    for s in [-1,1]:
        box("Cornice", "deep", .347,.274,.040,0,.339,s*.474,.016)
        for t in [-1,1]:
            box("Sportello", "peach", .443,.218,.019,t*.443,.346,s*.467,.007)
            for i in range(3):
                box("Griglia", "deep", .182,.024,.014,t*.447,.294+i*.051,s*.479)
            box("Maniglia", "foam", .042,.090,.025,t*.600,.363,s*.482,.007)
            box("Piastrina", "yolk", .173,.013,.047,t*.661,.147,s*.525)
            box("Riflettore", "foam", .075,.013,.047,t*.508,.147,s*.525)
        box("Paracolpi", "deep", .086,.318,.924,s*.717,.344,0,.024)
        box("Pannello", "tide", .018,.211,.646,s*.761,.348,0,.007)
        for z in [-.188,0,.188]:
            box("Tratto", "aquafoil", .017,.042,.110,s*.772,.355,z)
        disk("Rullo",s*.754,.624,.439,[(.060,0,"deep"),(.060,.023,"deep"),(.039,.030,"steel"),
                                      (.039,.040,"aquafoil")],12,1)
    bake("ribbonBelt")


def blister():
    # The tall flanged roll is deliberately visible from above and from the rear.
    box("Castello","deep",.648,.499,.288,-.423,.84,-.286,.035)
    box("Montante","peach",.629,.684,.371,.342,.936,-.297,.041)
    box("Spalla","deep",.513,.563,.222,.342,.913,-.192,.037)
    for s in (-1,1):
        disk("Bobina",-.426,1.075,-.222,
             [(.286,.0,"foam"),(.286,.134,"aquafoil"),(.337,.135,"deep"),
              (.337,.164,"deep"),(.316,.18,"pool"),(.286,.186,"mint"),
              (.278,.193,"foam"),(.125,.194,"foam"),(.125,.211,"deep"),
              (.068,.23,"yolk"),(.049,.238,"poppy")],24,s)
        for i in range(5):
            a=math.tau*i/5
            disk("Foro",-.426+math.cos(a)*.194,1.075+math.sin(a)*.194,-.222+s*.194,
                 [(.047,0,"steel"),(.047,.004,"tide"),(.034,.009,"deep")],10,s)
    box("Visiera","deep",.793,.168,.873,.343,1.275,-.011,.036)
    box("Cofano","peach",.777,.103,.834,.343,1.361,-.011,.029)
    box("Targa","poppy",.501,.086,.016,.343,1.276,.428)
    for i in range(3):
        box("Indice","foam",.062,.046,.014,.235+i*.109,1.278,.440)
    for x in (-.409,.343):
        box("Lamiera","steel",.651,.034,.439,x,.670,.168,.011)
        for i in range(3):
            for j in range(2):
                disk("Cupola",x+(i-1)*.201,.685,.065+j*.202,
                     [(.089,0,"tide"),(.087,.012,"pool"),(.078,.025,"foam"),
                      (.065,.053,"white"),(.041,.062,"white")],10)
    box("Quadro posteriore","deep",.512,.384,.031,.335,.917,-.487,.014)
    bake("foilStation")
    # The press moves as one part. The central piston retracts into the hood.
    box("Testa","deep",.652,.095,.430,0,0,0,.02)
    box("Guarnizione","pool",.612,.026,.389,0,-.055,0,.009)
    box("Corsa","yolk",.611,.053,.426,0,.047,0,.012)
    for x in (-.182,.182):
        disk("Perno",x,.056,0,[(.071,0,"deep"),(.071,.081,"tide"),(.046,.089,"aquafoil"),
                              (.046,.327,"steel")],10)
    bake("foilPress")
    # Two distinct top extensions for the purchased level upgrades.
    box("Coperchio","deep",.668,.089,.605,.343,1.445,-.033,.021)
    for x in (.127,.343,.559):
        box("Aletta","pool",.111,.068,.477,x,1.502,-.035,.013)
    bake("foilCrown")
    box("Supporto","tide",.433,.072,.399,.343,1.565,-.033,.019)
    box("Faro","yolk",.361,.116,.274,.343,1.636,-.033,.027)
    box("Cappello","deep",.393,.053,.308,.343,1.704,-.033,.017)
    bake("foilBeacon")


def carton():
    # A dimensional, open parcel crowns the two rounded conveyor hoods.
    for s in (-1,1):
        x=s*.570
        box("Sostegno","tide",.431,.412,.402,x,.818,-.290,.039)
        box("Imbocco","deep",.428,.421,.563,x,.849,.182,.039)
        box("Tettuccio","pool" if s<0 else "peach",.450,.088,.626,x,1.035,.182,.025)
        box("Cornice","ink",.327,.187,.016,x,.822,.464,.007)
        for i in [-1,0,1]:
            box("Tratto","aquafoil",.056,.080,.012,x+i*.09,.829,.477)
    box("Schienale","deep",1.290,.361,.215,0,.792,-.297,.038)
    box("Trave","tide",.855,.086,.305,0,.971,-.295,.017)
    box("Cartone","poppy",.724,.292,.471,-.101,1.132,-.184,.028)
    box("Fondo interno","rust",.685,.018,.432,-.101,1.278,-.184)
    for s in (-1,1):
        x=-.101+s*.350
        box("Bordo","peach",.028,.116,.467,x,1.315,-.184)
        box("Bordo","peach",.693,.116,.031,-.101,1.315,-.184+s*.219)
        leaf=box("Ala","yolk",.255,.033,.441,x+s*.118,1.401,-.184,.006)
        leaf.rotation_euler.y=-s*.195
        flap=box("Ala","peach",.646,.029,.153,-.101,1.400,-.184+s*.286,.006)
        flap.rotation_euler.x=s*.362
    for s in (-1,1):
        box("Fascia","foam",.221,.341,.015,-.101,1.167,-.184+s*.240)
    ribbon(-.101,1.167,.067,.097,"poppy","pool")
    box("Console","deep",.335,.401,.286,.562,1.162,-.242,.042)
    box("Guscio","foam",.338,.065,.290,.562,1.347,-.242,.017)
    for i in range(4):
        box("Scorte","foam" if i%2 else "peach",.249,.026,.309,-.607,1.096+i*.030,.191,.006)
    bake("foldStation")
    # Equally spaced cartons trade places under the hoods at the loop seam.
    for x in (-.543,0):
        box("Astuccio","foam",.272,.204,.331,x,.751,.173,.013)
        box("Fascia","pool",.065,.208,.339,x-.067,.751,.173)
        ribbon(x+.055,.756,.345,.056,"peach","poppy")
        box("Linguetta","poppy",.071,.012,.104,x+.058,.855,.171)
    bake("foldParcels")


def serial():
    # Barcode lintel, little parcels and a very large moving optical eye.
    for s in (-1,1):
        x=s*.655
        box("Piede","deep",.245,.148,.941,x,.673,0,.028)
        box("Spalla","pool",.194,.689,.810,x,1.028,.003,.035)
        box("Spalla interna","tide",.111,.642,.675,x-s*.070,1.042,.006,.021)
        for z in (-.413,.419):
            box("Banda","deep",.126,.537,.029,x,1.04,z,.011)
        for j in range(3):
            box("Riga","deep",.019,.063,.409,x+s*.099,.916+j*.109,0)
    box("Architrave","deep",1.579,.213,.854,0,1.428,0,.054)
    box("Bordo","pool",1.460,.084,.701,0,1.526,0,.028)
    box("Etichetta","foam",1.113,.016,.505,0,1.563,0)
    for x,w in [(-.47,.038),(-.403,.062),(-.318,.032),(-.207,.11),(-.109,.043),(.016,.095),(.109,.033),(.20,.059),(.308,.080),(.404,.023),(.473,.052)]:
        box("Codice","ink",w,.006,.351,x,1.573,0)
    for z in (-.429,.429):
        box("Guida","yolk",1.205,.044,.020,0,1.431,z)
    for x in (-.337,0,.337):
        box("Scatolina","foam",.285,.208,.392,x,.755,.170,.016)
        box("Bordo","peach",.074,.211,.399,x-.078,.755,.170)
        for i,w in enumerate((.018,.009,.026,.011)):
            box("Codice","ink",w,.081,.012,x+.012+i*.034,.753,.369)
    bake("codeArch")
    box("Cursore","peach",.369,.299,.537,0,0,0,.052)
    box("Perno","deep",.148,.146,.168,0,.172,.074,.016)
    box("Lettore","deep",.294,.112,.397,0,-.128,0,.018)
    disk("Occhio",0,.013,.252,[(.139,0,"deep"),(.139,.041,"deep"),(.114,.064,"foam"),
                               (.094,.070,"ink"),(.078,.087,"pool"),(.056,.097,"tide")],18,1)
    disk("Luce",-.026,.043,.346,[(.026,0,"white"),(.026,.010,"white")],10,1)
    bake("codeEye")


if __name__=="__main__":
    belt()
    blister()
    carton()
    serial()
    write_parts(Path.cwd()/"src/tycoon/art/pack.generated.ts","tools/blender/pack.py")
