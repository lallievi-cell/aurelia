"""Cella frigo · modular insulated freezer and temperature monitor, Blender 4.3.2."""
from pathlib import Path
import math
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import block, bands, bake, write_parts


def box(name, color, w,h,d, x,y,z, bevel=0):
    return block(name,color,(w,h,d),(x,y,z),bevel)


def ice(x,y,z,scale):
    # Six engraved spokes and fork tips. Legible on each door without text.
    for i in range(6):
        a = i * math.pi/3
        dx, dy = math.sin(a), math.cos(a)
        for t in (0,-1,1):
            u,v = (.0,.071) if not t else (.023*t,.097)
            spoke = box("Fiocco","white",.022*scale,(.067 if t else .145)*scale,.012,
                        x+scale*(dx*v+dy*u),y+scale*(dy*v-dx*u),z)
            spoke.rotation_euler.y = a+t*.84


def cabinet():
    box("Isolante","frost",1.56,1.12,.922,0,.699,0,.063)
    box("Guarnizione","ink",1.491,.946,.044,0,.746,.454,.020)
    box("Zoccolo","sea",1.514,.170,.061,0,.235,.444,.018)
    for s in (-1,1):
        x=.366*s
        box("Controporta","steel",.716,.896,.055,x,.757,.473,.021)
        box("Cornice","petrol",.696,.876,.059,x,.757,.492,.022)
        box("Portello","teal",.656,.832,.042,x,.757,.510,.018)
        box("Piastrella","blue",.398,.410,.016,.411*s,.815,.531)
        ice(.411*s,.815,.545,1.08)
        for i in range(7):
            box("Griglia","ink",.052,.093,.017,x+(i-3)*.080,.231,.479)
        box("Cerniera","steel",.072,.768,.024,.712*s,.760,.516)
        for dy in (-.162,.162):
            box("Attacco","navy",.095,.079,.047,.130*s,.757+dy,.527)
        # Recessed side louvres and a rear service hatch.
        box("Pannello","sea",.020,.807,.669,.778*s,.752,0)
        box("Coibente","steel",.016,.711,.603,.789*s,.760,0)
        for i in range(4):
            box("Feritoia","navy",.012,.025,.413,.800*s,.502+i*.066,-.012)
        box("Pannello","navy",.678,.816,.027,x,.759,-.466)
        box("Serpentina","blue",.577,.744,.021,x,.760,-.483)
        for i in range(5):
            box("Profilo","steel",.472,.024,.022,x,.535+i*.106,-.499)
    bake("coldBody")


def shelf():
    # One extra insulated module per upgrade, not a count of vials.
    box("Modulo","navy",1.55,.17,.914,0,.085,0,.031)
    for s in (-1,1):
        box("Cassetto","sky",.710,.124,.050,.368*s,.085,.462,.015)
        box("Incavo","sea",.384,.068,.019,.368*s,.082,.493)
        box("Presa","frost",.282,.032,.031,.368*s,.089,.500)
        box("Giunto","aqua",.025,.069,.826,.775*s,.085,0)
    bake("coldShelf",(3,0,0))


def crown():
    box("Calotta","white",1.608,.266,.992,0,.133,0,.053)
    box("Cruscotto","sea",1.491,.185,.054,0,.129,.476,.018)
    for side in (-1,1):
        x=.368*side
        box("Alloggio","ink",.574,.148,.037,x,.128,.502)
        box("Linea","aqua",.042,.190,.862,.761*side,.151,-.025)
        # The top is the primary reading surface in the isometric view.
        fan=bands("Ventola",[(.327,.255,"ink"),(.327,.271,"steel"),
                               (.290,.292,"petrol"),(.264,.297,"sea"),
                               (.240,.296,"ink")],16)
        fan.location.x=x
        hub=bands("Rotore",[(.088,.296,"teal"),(.088,.311,"aqua"),(.069,.318,"frost")],12)
        hub.location.x=x
    # Keep the original overall height (1.52 plus 0.17 per upgrade).
    bake("coldCrown",(0,0,2))

    # A single shared six-blade impeller. Each fan spins around its own hub.
    for j in range(6):
        a=math.tau*j/6
        vane=box("Paletta","shadow",.099,.010,.161,
                 .148*math.sin(a),.300,.148*math.cos(a))
        vane.rotation_euler.z=a+.39
    bake("coldImpeller",(3,0,2))


if __name__=="__main__":
    cabinet()
    shelf()
    crown()
    from cold_alarm import build_alarm
    build_alarm()
    write_parts(Path.cwd()/"src/tycoon/art/cold.generated.ts","tools/blender/cold.py")
