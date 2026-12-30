"""G2.4 · original enamel accessories for the six opening benches.
blender -b -t 1 --python-exit-code 1 -P tools/blender/starter_fittings.py
Each pair lives in cabinet and carriage coordinates respectively. The rotor
uses a local pivot, the other five carriages are authored at rest.
"""
import math
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from atelier_parts import block, bake, bands, badge, write_parts, colors

colors.update(petrol="175557", teal="178878", aqua="40bc9a", mint="a1ead2",
              navy="233d66", blue="3477c4", sky="7ac8ec", frost="d9edf3",
              steel="9bbbc2", yellow="ffbf43")


def box(c,w,h,d,x,y,z,r=0):
    return block(c,c,(w,h,d),(x,y,z),r)


def turned(x,y,z,profile,front=False,n=16):
    item=bands("Ghiera",profile,n)
    item.location=(x,-z,y)
    if front:
        item.rotation_euler.x=math.pi/2


# Oversize dial in a turned rim. Pilot faces the aisle, QC faces the camera
# above the balance. A single asymmetrical red hand reads at portrait size.
def dial(x,y,z,front):
    c="petrol" if front else "navy"
    turned(x,y,z,[(.093,-.035,c),(.124,-.012,c),(.124,.016,c),
                  (.111,.03,"yellow"),(.095,.03,"yellow"),(.093,.025,"white")],front,20)
    def mark(u,v,w,h,d,a,col):
        if front:
            obj=box(col,w,h,.008,x+u,y+v,z+d)
            obj.rotation_euler.y=-a
        else:
            obj=box(col,w,.008,h,x+u,y+d,z-v)
            obj.rotation_euler.z=a
    for i in range(-2,3):
        a=i*.68
        mark(-.073*math.sin(a),.073*math.cos(a),.012,.025,.03,a,c)
    mark(.015,.006,.018,.104,.038,-.98,"red")
    turned(x,y,z,[(.021,.031,c),(.021,.048,c)],front,10)


# Gauge pedestal sits to the left of the hand contact stripe on every tier.
box("petrol",.098,.464,.102,-.41,.907,.277,.019)
box("teal",.102,.213,.108,-.41,.876,.277,.013)
box("steel",.073,.092,.225,-.41,1.204,.213,.015)
dial(-.41,1.216,.314,True)
bake("reactorDial")
# Swept, asymmetric vanes turn with the original cap.
for s,col in [(-1,"mint"),(1,"yellow")]:
    blade=box(col,.082,.038,.139,s*.079,0,-s*.057,.014)
    blade.rotation_euler.z=-.42
    box("petrol",.033,.043,.058,s*.102,0,-s*.094,.009)
bake("rotorVanes")

# Flared collars and two contrasting valve wheels framing the pipe bridge.
for x,col in [(-.38,"orange"),(-.04,"sky")]:
    turned(x,1.195,.078,[(.049,-.068,"petrol"),(.046,.016,"petrol"),
                          (.095,.031,col),(.095,.064,col),(.076,.073,"white"),
                          (.039,.074,"petrol"),(.036,.086,"petrol")],True)
    box("yellow",.017,.051,.01,x,1.21,.166).rotation_euler.y=.49
    box("teal",.054,.144,.073,x,1.194,.058,.01)
bake("filterValves")
badge("Indice",[(-.065,.044),(0,-.026),(.065,.044)],"yellow",.028,-.493,.825,.43)
box("white",.024,.055,.014,-.493,.772,.427,.005)
bake("pointer")

# Anchor the floating brass safety rail to both uprights, in front of the
# glass. Reflections, end tabs and horizontal handle follow the sash only.
for s in [-1,1]:
    box("petrol",.121,.122,.054,s*.661,1.346,.515,.018)
    box("yellow",.065,.062,.025,s*.642,1.346,.544,.008)
bake("canopy")
for s in [-1,1]:
    box("yellow",.056,.058,.053,s*.282,1.24,.488,.009)
    box("mint",.216,.028,.023,s*.445,1.241,.491,.007)
for x,h in [(-.477,.19),(-.415,.116),(.457,.14)]:
    box("white",.019,h,.006,x,1.475,.47).rotation_euler.y=.55
bake("sashTrim")

dial(-.4,1.14,.03,False)
box("navy",.133,.176,.058,.5,1.023,-.235,.012)
for i in range(3):
    box("frost",.057,.012,.02,.5,.972+i*.041,-.165)
bake("scaleDial")
turned(.19,1.048,-.23,[(.047,-.045,"navy"),(.073,-.032,"blue"),
                        (.073,.021,"yellow"),(.048,.038,"frost")],n=12)
box("navy",.024,.041,.018,.19,1.041,-.154,.006)
bake("probeGrip")

# A paper docket in a rigid end pocket. Clear of both rows and the push bar.
box("navy",.11,.217,.447,.444,1.071,0,.026)
box("yellow",.118,.035,.444,.444,1.153,0,.009)
box("frost",.085,.113,.351,.444,1.187,0,.012)
box("blue",.083,.095,.291,.447,1.19,0,.008)
box("orange",.091,.056,.12,.445,1.221,.055,.009)
bake("dispatchPocket")
for s in [-1,1]:
    box("blue",.122,.086,.02,s*.267,.685,.318,.008)
    for i in [0,1]:
        box("sky",.018,.052,.009,s*.267+i*.041-.02,.685,.331).rotation_euler.y=-.42
bake("drawerGrips")

# Three broad-shouldered enamel flasks replace the generic vials. The live
# cylindrical caps retain their original height and positions in Three.
for i,col in enumerate(["sky","yellow","aqua"]):
    x=-.47+i*.22
    turned(x,0,-.12,[(.075,1.485,"navy"),(.092,1.501,col),(.092,1.527,col),
                      (.092,1.559,"white"),(.089,1.573,col),(.049,1.601,col),
                      (.048,1.621,"frost")],n=12)
    box("navy",.04,.018,.008,x,1.542,-.028)
bake("bottles")
for s in [-1,1]:
    box("navy",.038,.106,.236,.449+s*.223,1.143,.161,.011)
    box("yellow",.036,.023,.174,.449+s*.223,1.197,.161,.008)
for i in range(4):
    box("navy",.045,.014,.015,.283+i*.11,1.14,.281)
bake("rackGuides")

target=Path(__file__).resolve().parents[2]/"src/tycoon/art/starterFittings.generated.ts"
write_parts(target,"tools/blender/starter_fittings.py")
