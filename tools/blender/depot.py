"""G5b/G6a · Lab idea rack, delivery board and warehouse miniatures. Blender 4.3.2."""
from pathlib import Path
import math
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import block, bands, bake, write_parts


def box(name, color, w,h,d, x,y,z, bevel=0):
    return block(name,color,(w,h,d),(x,y,z),bevel)


# Wall signs use the mounting plane as local Z=0. Live marks sit above the inserts.
box("Portaschede","petrol",.436,.376,.052,0,0,.026,.016)
box("Smusso","gold",.404,.343,.017,0,0,.055,.008)
box("Fondo","ink",.383,.322,.016,0,0,.066,.007)
for i,c in enumerate(["teal","mint","cream"]):
    x=-.121+i*.013
    box("Scheda",c,.127,.187,.014,x,.058-.015*i,.081+.013*i,.006)
for i in range(3):
    box("Riga","sea",.084-.009*i,.012,.008,-.099,.091-.032*i,.117)
box("Tasca","teal",.176,.108,.072,-.101,-.093,.109,.009)
box("Labbro","gold",.178,.019,.078,-.101,-.046,.111,.008)
box("Etichetta","ivory",.083,.025,.01,-.101,-.093,.149)
box("Lettore","frost",.18,.285,.025,.093,0,.085,.011)
box("Quadrante","ink",.16,.258,.013,.093,0,.1,.006)
bake("cards")

box("Tabella","navy",.436,.374,.065,0,0,.033,.02)
box("Filetto","gold",.396,.335,.021,0,0,.068,.008)
for i,y in enumerate([.078,-.078]):
    box("Riga","ink",.378,.144,.019,0,y,.084,.008)
    box("Targhetta","steel",.134,.109,.015,-.101,y,.098,.006)
    for j in range(i+1):
        box("Settimana","ink",.026,.072,.013,-.101+(j-i*.5)*.045,y,.111)
    box("Canale","sea",.181,.107,.019,.077,y,.099,.009)
bake("windows",(0,0,1))


# A shallow built-in rack. Boxes stay below the door lintel; no implied inventory.
for side in [-1,1]:
    for face in [-1,1]:
        box("Montante","navy",.062,1.19,.052,.654*side,.595,.187*face,.008)
        box("Paracolpi","gold",.072,.243,.054,.654*side,.122,.187*face)
for j in range(3):
    y=.119+j*.363
    box("Ripiano","steel",1.303,.048,.399,0,y,0,.009)
    for face in [-1,1]:
        box("Bordo","orange",1.282,.044,.023,0,y,.199*face)
    for i,c in enumerate([["teal","teal","teal"],["orange","gold","orange"],["blue","blue","blue"]][j]):
        x=(i-1)*.408
        h=.264-.029*((j+i)%3)
        box("Cassetta",c,.377,h,.323,x,y+.027+h/2,0,.016)
        box("Coperchio","cream",.387,.037,.354,x,y+.036+h,0,.008)
        box("Maniglia","ink",.154,.041,.016,x,y+.062+h/2,.165)
        box("Codice","ivory",.124,.045,.02,x+.073,y+.094,.166)
bake("storeBins",(0,0,2))

# Assemble rack levels independently so all nine level / material combinations
# share the same end caps, trays, corner guards and freight models.
box("Ripiano","navy",1.466,.056,.944,0,0,0,.011)
for sign in [-1,1]:
    box("Sponda","gold",1.466,.083,.045,0,0,.463*sign,.008)
    for i in [-1,0,1]:
        box("Etichetta","ivory",.174,.043,.012,.463*i,0,.489*sign)
    for x in [-.63,.63]:
        box("Gancio","rust",.071,.068,.017,x,0,.484*sign)
bake("dockTray",(0,.26,4))
box("Scatola","orange",.383,.265,.566,0,.133,0,.017)
box("Coperchio","gold",.405,.051,.591,0,.267,0,.009)
box("Fascia","cream",.092,.016,.592,0,.291,0)
for i in [-1,1]:
    box("Etichetta","white",.22,.119,.021,0,.131,i*.28)
    for j in range(4):
        box("Tratto","navy",.017,.075,.011,-.065+.041*j,.128,i*.293)
bake("apiCrate",(0,.29,4))
box("Contenitore","frost",.363,.257,.548,0,.13,0,.031)
box("Coperchio","purple",.392,.057,.575,0,.265,0,.016)
for face in [-1,1]:
    box("Incavo","plum",.171,.051,.031,0,.167,.266*face,.009)
    for i in [-1,1]:
        box("Rilievo","steel",.039,.137,.03,i*.139,.131,.269*face,.008)
bake("powderBin",(.464,.29,4))
bands("Fusto",[(.154,0,"ink"),(.174,.021,"navy"),(.174,.054,"navy"),
               (.154,.066,"mint"),(.154,.222,"aqua"),(.174,.23,"petrol"),
               (.174,.27,"petrol"),(.152,.29,"mint")],12)
box("Banda","cream",.114,.088,.018,0,.144,.151)
bake("liquidDrum",(-.464,.29,4))

# Parcel for both trolleys and the receiving desk.
box("Collo","orange",.391,.32,.49,0,.16,0,.018)
box("Coperchio","gold",.405,.049,.505,0,.32,0,.009)
box("Nastro","ivory",.102,.017,.508,0,.344,0)
for side in [-1,1]:
    box("Nastro","cream",.1,.33,.017,0,.173,.25*side)
    box("Etichetta","white",.19,.112,.02,.036,.16,.265*side)
    for j in range(4):
        box("Codice","ink",.016,.071,.012,-.025+.037*j,.162,.277*side)
bake("parcel",(0,.728,6))

box("Mobile","sea",1.509,.484,.88,0,.387,0,.039)
box("Filetto","gold",1.554,.045,.946,0,.584,0,.011)
box("Piano","frost",1.604,.099,1.032,0,.651,0,.03)
for side in [-1,1]:
    for i in range(3):
        box("Cassetto","blue",.44,.274,.035,(i-1)*.479,.37,.449*side,.016)
        box("Maniglia","steel",.205,.044,.015,(i-1)*.479,.431,.474*side)
    for j in range(4):
        box("Feritoia","ink",.016,.207,.048,side*.758,.397,-.239+j*.117)
box("Rulliera","ink",.786,.097,.933,-.356,.731,0,.011)
for j in range(7):
    box("Rullo","steel",.72,.05,.083,-.356,.781,-.376+.125*j,.017)
for side in [-1,1]:
    box("Supporto","orange",.082,.581,.114,-.35+side*.379,1.018,-.255,.017)
    box("Spia","mint",.081,.072,.118,-.35+side*.379,1.185,-.255)
box("Lettore","gold",.891,.134,.25,-.35,1.332,-.255,.025)
box("Finestra","ink",.497,.065,.016,-.35,1.334,-.123)
box("Luce","aqua",.381,.023,.013,-.35,1.334,-.111)
box("Terminale","navy",.534,.499,.354,.416,.93,-.175,.037)
box("Bilancia","shadow",.478,.086,.34,.409,.737,.242,.018)
box("Piatto","steel",.427,.041,.307,.409,.796,.242,.011)
bake("checkIn",(0,0,6))

# Dispatch desk. A large clock makes it distinct from the scanner at a distance.
box("Scrivania","petrol",1.495,.569,.87,0,.427,0,.034)
for side in [-1,1]:
    for x in [-.366,.366]:
        for y in [.286,.549]:
            box("Cassetto","teal",.688,.227,.032,x,y,.438*side,.012)
            box("Maniglia","cream",.266,.043,.022,x,y+.036,.462*side)
    box("Gamba","navy",.095,.531,.088,.594*side,.894,-.259)
box("Piano","gold",1.6,.089,.982,0,.73,0,.024)
box("Quadro","navy",1.548,.674,.184,0,1.26,-.279,.044)
box("Lavagna","sea",.86,.55,.033,-.266,1.269,-.18,.014)
for j,c in enumerate(["mint","ivory","gold"]):
    y=1.102+j*.168
    box("Riga",c,.727,.118,.021,-.261,y,-.154)
    for i in range(3):
        box("Barra","petrol",.076+i*.014,.047,.015,-.516+i*.167,y,-.139)
o=bands("Orologio",[(.26,0,"gold"),(.26,.053,"gold"),(.217,.068,"white")],20)
o.rotation_euler.x=math.pi/2
o.location=.455,.193,1.265
for angle in [.74,-1.23]:
    box("Lancetta","ink",.028,.168,.02,.455+.068*math.sin(angle),1.265+.068*math.cos(angle),-.108).rotation_euler.y=angle
box("Tastiera","shadow",.701,.032,.271,-.243,.791,.238,.01)
for j in range(3):
    box("Tasti","frost",.55,.015,.04,-.243,.814,.175+j*.062)
box("Tablet","ink",.38,.043,.329,.423,.794,.196,.011)
bake("dispatch",(0,0,8))

# Pallet jack, safety yellow forks and a raked handle.
for side in [-1,1]:
    box("Forca","gold",1.21,.126,.159,-.13,.242,side*.264,.028)
    box("Paraurti","rust",.137,.095,.154,-.671,.247,side*.264,.014)
    box("Pattino","rust",.847,.094,.102,-.279,.347,side*.237)
for j in range(4):
    box("Listello","cream",.184,.062,.784,-.612+.22*j,.413,0,.009)
box("Motore","orange",.422,.394,.69,.492,.409,0,.042)
box("Cofano","gold",.431,.098,.675,.49,.59,0,.029)
box("Timone","navy",.066,.526,.089,.541,.819,0,.012).rotation_euler.y=.25
for i in [-1,1]:
    box("Presa","ink",.08,.182,.056,.62,1.1,i*.176,.018)
box("Manubrio","navy",.111,.084,.44,.62,1.162,0,.024)
box("Pulsante","red",.122,.048,.099,.621,1.17,0,.012)
bake("palletMotor",(0,0,10))

box("Carrello","navy",1.57,.14,1.03,0,.319,0,.044)
box("Bordo","aqua",1.52,.066,1.009,0,.407,0,.017)
for z in [-.36,.36]:
    box("Asta","steel",.088,.976,.091,-.679,.881,z,.017)
box("Maniglia","petrol",.129,.105,.914,-.679,1.366,0,.026)
for j,c in enumerate(["teal","blue"]):
    y=.635+j*.39
    box("Cassa",c,1.122,.357,.848,.065,y,0,.029)
    box("Bordo","mint",1.148,.047,.872,.065,y+.163,0,.014)
    for i in [-1,1]:
        box("Cinghia","gold",.077,.393,.893,.065+i*.367,y+.005,0,.011)
        box("Etichetta","ivory",.342,.15,.022,.065,y,.422*i)
        for k in range(5):
            box("Codice","ink",.018,.088,.017,-.036+.045*k,y,.436*i)
bake("carrier",(0,0,12))

write_parts(Path.cwd()/"src/tycoon/art/depot.generated.ts","tools/blender/depot.py")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/"depot.blend"))
