"""G4g / G5a. Service counters, research equipment and conservatory glass. Blender 4.3.2."""
import bpy
import math
import sys
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import block, bands, solid, badge, bake, write_parts

def slab(label, color, w,h,d, x,y,z, bevel=0):
    return block(label,color,(w,h,d),(x,y,z),bevel)


def roundel(name,x,y,z,r,depth,color):
    o=bands(name,[(r,-depth/2,color),(r,depth/2,color)],12)
    o.rotation_euler.x=math.pi/2
    o.location=x,-z,y


def flask(x,y,z,c):
    o=bands("Ampolla",[(.092,0,c),(.106,.025,c),(.106,.108,c),
                       (.058,.178,"mint"),(.042,.188,"white"),(.042,.244,"frost"),
                       (.056,.244,"navy"),(.056,.282,"navy")],10)
    o.location=x,-z,y


# Low counters sit away from the door and can be seen over the cutaway.
for lab in (False,True):
    trim="petrol" if lab else "blue"
    detail="mint" if lab else "yellow"
    slab("Zoccolo","ink",1.33,.105,.385,0,.053,0,.019)
    slab("Cassone",trim,1.395,.398,.417,0,.285,0,.026)
    slab("Bordo",detail,1.418,.043,.436,0,.471,0,.009)
    slab("Piano","cream",1.42,.067,.448,0,.516,0,.016)
    for side in (-1,1):
        for x in (-.446,0,.446):
            slab("Anta","frost",.418,.318,.017,x,.28,side*.21,.008)
            slab("Maniglia","navy",.22,.04,.019,x,.384,side*.221)
            slab("Indice",trim,.086,.055,.018,x,.216,side*.22)
    if lab:
        for i,c in enumerate(["rust","yellow","aqua","purple","navy"]):
            h=.185+.041*(i%3)
            x=-.574+i*.093
            slab("Quaderno",c,.085,h,.258,x,.549+h/2,-.032)
            slab("Etichetta","ivory",.052,.049,.012,x,.67,.102)
        for i,c in enumerate(["plum","purple","lilac"]):
            slab("Appunti",c,.354,.044,.257,.117,.569+i*.045,.015,.007)
        slab("Vassoio","petrol",.315,.053,.331,.503,.57,0,.015)
        flask(.51,.592,0,"aqua")
    else:
        slab("Terminale","navy",.553,.298,.205,-.31,.689,-.039,.042)
        slab("Cornice","ink",.473,.201,.026,-.31,.696,.068,.011)
        for i,h in enumerate([.043,.096,.063,.133,.107,.079]):
            slab("Livello","aqua" if i<4 else "gold",.042,h,.016,-.48+.068*i,.618+h/2,.085)
        slab("Tastiera","shadow",.47,.038,.108,-.31,.569,.137,.011)
        slab("Base","ink",.541,.073,.343,.318,.58,0,.012)
        for i,c in enumerate(["steel","gold","orange"]):
            slab("Cassetta",c,.15,.15,.272,.144+.174*i,.677,0,.016)
            slab("Fascia","cream",.09,.016,.206,.144+.174*i,.753,0)
    bake("studyCredenza" if lab else "shiftConsole",(0,0,-2 if lab else -4))

# Common plinth with a central pair of status lamps added by the renderer.
slab("Pedana","ink",1.65,.115,1.14,0,.102,0,.036)
slab("Filetto","gold",1.616,.029,1.1,0,.167,0,.01)
slab("Cassettiera","petrol",1.553,.425,.961,0,.385,0,.038)
for side in (-1,1):
    for x in (-.491,.491):
        for y in (.292,.48):
            slab("Cassetto","frost",.46,.163,.044,x,y,side*.484,.012)
            slab("Maniglia","sea",.233,.033,.02,x,y+.027,side*.512)
    slab("Cornice","ink",.408,.325,.043,0,.384,side*.492,.02)
    for i in range(5):
        slab("Feritoia","navy",.018,.205,.048,side*.777,.39,-.23+.115*i)
slab("Battuta","ink",1.612,.062,1.029,0,.598,0,.014)
slab("Quarzo","cream",1.64,.073,1.062,0,.655,0,.018)
bake("studyBase")

# Chemical desk. A hood with an illuminated canopy, three glass colours and a notebook.
slab("Schienale","sea",1.55,.623,.094,0,.997,-.414,.027)
slab("Luce","mint",1.406,.44,.023,0,1.013,-.356)
for side in (-1,1):
    slab("Spalla","petrol",.084,.646,.599,side*.735,1.011,-.115,.023)
    slab("Perno","gold",.086,.092,.057,side*.735,1.175,.181,.009)
slab("Baldacchino","petrol",1.62,.111,.749,0,1.312,-.096,.04)
slab("Listello","gold",1.438,.026,.027,0,1.309,.281)
slab("Tetto","frost",1.4,.025,.572,0,1.36,-.11,.011)
for j in range(5):
    slab("Griglia","sea",.047,.012,.343,-.48+.081*j,1.376,-.123)
slab("Porta ampolle","navy",.85,.068,.398,.23,.725,.046,.019)
for i,c in enumerate(["purple","aqua","orange"]):
    flask(.23+.263*(i-1),.756,.079,c)
slab("Schermo","ink",.413,.35,.196,-.442,.863,-.142,.022)
slab("Agenda","rust",.422,.038,.309,-.398,.713,.281,.011)
for i in [-1,1]:
    slab("Pagina","white",.185,.016,.272,-.398+i*.098,.74,.281)
    for j in range(3):
        slab("Riga","shadow",.124,.009,.021,-.398+i*.098,.752,.207+j*.048)
bake("chemCanopy")

# Analytical instrument. The cockpit is fitted at three different heights.
for i in range(3):
    y=.796+i*.204
    slab("Modulo","navy",.677,.198,.695,-.42,y,-.106,.02)
    slab("Maschera","frost",.593,.142,.043,-.42,y,.249,.012)
    for j,c in enumerate(["petrol","aqua","orange"]):
        slab("Spia",c,.055,.059,.017,-.36+.08*j,y,.277)
    slab("Display","ink",.196,.069,.018,-.565,y,.277)
slab("Serbatoio","blue",.622,.114,.566,-.42,1.355,-.106,.028)
for i in range(3):
    slab("Tappo","mint",.106,.078,.152,-.605+.18*i,1.438,-.055,.019)
slab("Cabina","blue",.83,.728,.775,.341,1.053,-.081,.059)
slab("Portello","sea",.709,.605,.08,.342,1.056,.325,.035)
for i,(c,r) in enumerate([("gold",.253),("ink",.204),("aqua",.147),("petrol",.086)]):
    roundel("Oblò",.339,1.057,.37+.029*i,r,.039,c)
slab("Cornice","sky",.034,.442,.508,.755,1.045,-.065,.01)
for j in range(4):
    slab("Fessura","sea",.015,.221,.034,.773,1.042,-.193+j*.087)
for side in (-1,1):
    slab("Fascia","sky",.177,.39,.015,.34+side*.18,1.051,-.471)
bake("spectrometer",(0,0,2))
slab("Display","ink",.756,.253,.56,.342,1.536,-.107,.026)
slab("Bordo","sky",.647,.04,.43,.342,1.65,-.104,.013)
bake("studyMonitor",(0,0,2))

# Violet arch. Three brightly coloured capsules and a central halo.
slab("Vasca","plum",1.456,.117,.804,0,.746,0,.034)
slab("Interno","purple",1.417,.661,.121,0,1.066,-.341,.025)
for side in (-1,1):
    slab("Portale","purple",.174,.724,.789,.639*side,1.127,-.025,.036)
    slab("Fascia","lilac",.196,.093,.805,.639*side,1.227,-.025,.019)
    slab("Guida","plum",.102,.282,.043,side*.639,1.017,.371,.011)
for i,c in enumerate(["aqua","orange","aqua"]):
    x=.326*(i-1)
    o=bands("Capsula",[(.131,0,"navy"),(.131,.087,"navy"),(.112,.107,"steel"),
                        (.112,.317,c),(.131,.338,"gold"),(.131,.39,"gold"),
                        (.078,.411,"plum"),(.078,.605,"plum")],12)
    o.location=x,-.099,.8
    slab("Riflesso","white",.029,.13,.021,x-.042,1.03,.198)
slab("Arco","plum",1.567,.134,.925,0,1.456,0,.046)
slab("Calotta","lilac",1.423,.087,.804,0,1.551,0,.035)
o=bands("Disco",[(.32,0,"plum"),(.32,.021,"plum"),(.235,.025,"gold"),
                  (.174,.025,"white"),(.174,.03,"purple")],16)
o.location=0,0,1.59
bake("synthesisArch",(0,0,4))

# Archive has its own plinth, not a laboratory countertop.
slab("Pedana","ink",1.65,.115,1.14,0,.102,0,.036)
slab("Bordo","gold",1.593,.055,1.061,0,.178,0,.01)
slab("Corpo","rust",1.556,1.423,.84,0,.882,-.061,.042)
slab("Vano","navy",1.445,1.292,.12,0,.891,.333)
slab("Cimasa","orange",1.63,.105,1.02,0,1.607,-.008,.032)
for y in (.287,.922):
    slab("Ripiano","gold",1.484,.052,.273,0,y,.392)
    for i,c in enumerate(["teal","mint","gold","orange","frost","purple","lilac","aqua","petrol"]):
        if i in (3,4,5) and y<.5:
            continue
        x=(i-4)*.154
        h=.386+.048*(i%3)
        slab("Volume",c,.139,h,.2,x,y+.026+h/2,.407,.009)
        slab("Titolo","white",.093,.059,.011,x,y+.319,.511)
        slab("Collana","navy",.113,.025,.013,x,y+.123,.511)
for side in [-1,1]:
    slab("Cornice","ink",.415,.321,.044,0,.519,.492*side,.019)
    slab("Fianco","orange",.034,1.144,.624,.776*side,.891,-.052,.014)
    for i in range(3):
        slab("Indice","cream",.045,.063,.272,.778*side,1.256-.143*i,-.05)
    slab("Pannello","petrol",.519,1.081,.031,side*.415,.885,-.491,.014)
    slab("Indice","gold",.325,.091,.029,side*.415,1.247,-.509)
bake("studyLibrary",(0,0,6))

# Double-sided brainstorming board: colourful notes connected around a central star.
for side in [-1,1]:
    slab("Piede","sea",.146,.092,1.04,.612*side,.143,0,.022)
    slab("Montante","gold",.07,.71,.084,.612*side,.51,0,.018)
slab("Cornice","petrol",1.63,1.254,.147,0,1.187,0,.044)
for side in [-1,1]:
    slab("Foglio","ivory",1.541,1.137,.034,0,1.196,.08*side,.014)
    for i in [-1,1]:
        for j in [-1,1]:
            x,y=i*.482,1.296+j*.238
            slab("Tratto","shadow",.451,.021,.01,i*.229,1.296+j*.114,side*.101).rotation_euler.y=i*j*.463
            c={(-1,1):"orange",(1,1):"aqua",(-1,-1):"purple",(1,-1):"gold"}[i,j]
            slab("Nota",c,.366,.272,.02,x,y,side*.116,.009)
            for k in range(2):
                slab("Testo","white",.214-.065*k,.029,.015,x-.021*k,y+.025-.071*k,side*.13)
            roundel("Puntina",x,y+.12,side*.139,.033,.019,"navy")
    for i,(r,c) in enumerate([(.188,"petrol"),(.135,"gold")]):
        roundel("Idea",0,1.296,side*(.119+i*.026),r,.034,c)
    slab("Bagliore","white",.121,.121,.023,0,1.296,side*.167).rotation_euler.y=.7854
    slab("Vassoio","sea",1.512,.062,.157,0,.63,side*.141,.011)
    slab("Cornice","navy",.399,.279,.042,0,.794,side*.112,.012)
bake("ideas",(0,0,8))

# Double-sided reading windows, with an amber diamond and a fluted lower band.
slab("Telaio","petrol",1,.686,.155,0,0,0,.026)
for side in [-1,1]:
    slab("Vetro","teal",.928,.564,.016,0,0,side*.082)
    slab("Ombra","sea",.926,.163,.012,0,-.196,side*.095)
    slab("Riflesso","aqua",.926,.088,.012,0,.22,side*.095)
    for j in (-1,1):
        slab("Fermavetro","cream",.024,.557,.02,j*.285,0,.101*side)
    slab("Traversa","gold",.942,.026,.022,0,-.112,side*.104)
    for j in range(7):
        slab("Costa","steel",.018,.118,.016,(j-3)*.131,-.194,side*.105)
    for i,(d,c) in enumerate([(.178,"petrol"),(.117,"yellow")]):
        slab("Losanga",c,d,d,.015,0,.061,side*(.104+i*.016)).rotation_euler.y=math.pi/4
bake("studyGlass",(0,0,10))

write_parts(Path.cwd()/"src/tycoon/art/discovery.generated.ts","tools/blender/discovery.py")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/"discovery.blend"))
