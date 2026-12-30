"""Preclinico · large enamel icons, a bobbing lens and a frosted sliding hatch."""
import math
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, materials, write_parts

for key, value in dict(pine="0d514d", leaf="599d34", lime="a9dc45", lemon="ffda46",
                       ice="9beafa", pool="24aaca", lagoon="206493", poppy="f66f47").items():
    colors[key] = value
    material = bpy.data.materials.new(key)
    material.diffuse_color = [pow(int(value[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials[key] = material


def box(name, color, w, h, d, x, y, z, bevel=0):
    return block(name, color, (w,h,d), (x,y,z), min(bevel,.43*min(w,h,d)) if bevel>=.022 else 0)


def turned(name, rings, x, y, z, n=20, vertical=False):
    obj = bands(name,rings,n)
    obj.location = x,-z,y
    if vertical:
        obj.rotation_euler.x = math.pi/2
    return obj


def disc(color, r, h, x, y, z, front=False, n=18):
    return turned("Bottone", [(r,-h/2,color),(r,h/2,color)], x,y,z,n,front)


def foundation(trim):
    box("Zoccolo","pine",1.523,.35,.927,0,.303,0,.056)
    box("Profilo",trim,1.56,.066,.969,0,.46,0,.021)
    for s in (-1,1):
        for x in (-.449,.449):
            box("Spia","ink",.394,.138,.059,x,.294,.468*s,.021)
        box("Stato","ink",.351,.255,.057,0,.284,.47*s,.025)
        for z in (-.386,.386):
            box("Paraurti",trim,.084,.162,.116,.756*s,.31,z,.024)
            box("Rivetto","lemon",.098,.041,.018,.667*s,.19,z*1.212,.007)


def assay():
    # The outsized focusing lens stays tethered to the cantilever at either end.
    foundation("lime")
    box("Piattello","frost",1.602,.097,1.012,0,.527,0,.044)
    box("Vassoio","pine",1.040,.095,.705,-.164,.614,.112,.040)
    box("Smalto","ink",.967,.036,.637,-.164,.663,.112,.012)
    for i, color in enumerate(("lemon","poppy","lime","pool","purple","aqua")):
        x,z = -.164+(i%3-1)*.29, .112+(-.144 if i<3 else .144)
        turned("Gettone",[(.12,0,"frost"),(.12,.037,"frost"),(.099,.051,color),
                           (.088,.058,color)],x,.679,z,14)
    box("Montante","pine",.316,.783,.701,.573,.923,-.126,.074)
    box("Bordo","leaf",.282,.685,.163,.574,.94,.229,.05)
    box("Scala","ink",.202,.562,.051,.572,.945,.318,.017)
    for i in range(4):
        box("Tacca","cream",.092+i*.019,.042,.024,.57,.772+i*.067,.347)
    disc("lemon",.076,.034,.57,1.126,.369,True)
    box("Arco","pine",.965,.185,.516,.2,1.305,-.121,.064)
    box("Verde","lime",1.025,.144,.498,.199,1.41,-.126,.053)
    box("Linea","gold",.511,.043,.041,.086,1.345,-.385,.012)
    for i in range(3):
        box("Raffreddamento","mint",.037,.053,.286,.731,.76+.113*i,-.168,.014)
    turned("Lente superiore",[(.296,1.317,"ink"),(.338,1.349,"pine"),(.338,1.484,"lime"),
                              (.297,1.52,"lime"),(.251,1.52,"pine"),(.251,1.55,"ink")],
           -.164,0,.112,24)
    disc("mint",.184,.011,-.164,1.549,.112)
    disc("white",.059,.008,-.226,1.55,.061,n=12)
    box("Connettore","ink",.29,.115,.177,-.598,.621,-.349,.023)
    for i,col in enumerate(("lime","gold","mint")):
        box("Tasto",col,.059,.044,.094,-.686+.088*i,.676,-.349,.012)
    bake("assayBench")

    turned("Soffietto",[(.129,-.211,"pool"),(.167,-.195,"ice"),(.173,-.136,"ink"),
                         (.236,-.126,"pine"),(.254,-.1,"gold"),(.254,.022,"lemon"),
                         (.219,.056,"pine"),(.178,.061,"steel"),(.177,.37,"steel")],0,0,0,24)
    for i in range(3):
        disc("pine",.198,.029,0,.105+i*.074,0)
    bake("assayFocus",(-.164,1.177,.112))

    turned("Secondo anello",[(.248,1.546,"ink"),(.269,1.567,"pool"),(.266,1.619,"ice"),
                              (.220,1.647,"pine"),(.142,1.647,"ice")],-.164,0,.112,24)
    for i in range(3):
        box("Tasto","lemon",.083,.062,.357,.33+i*.123,1.502,-.127,.016)
    bake("assayCrown")
    box("Ponte","pine",.645,.087,.286,-.164,1.68,.112,.037)
    for x in (-.328,0):
        turned("Binocolo",[(.123,1.697,"ink"),(.14,1.716,"lemon"),
                            (.12,1.756,"gold"),(.087,1.756,"pine")],x,0,.112,16)
    bake("assayOptics")


def crest(x,y,z,scale,sign):
    points=[(0,-.418),(.178,-.31),(.311,-.167),(.37,.006),(.37,.301),
            (0,.418),(-.37,.301),(-.37,.006),(-.311,-.167),(-.178,-.31)]
    if sign==1:
        badge("Scudo",points,"pine",.274,x,y,-.319)
    for i,(r,col) in enumerate(((.885,"lemon"),(.742,"leaf")),1):
        badge("Scudo",[(u*r*scale,v*r*scale) for u,v in points],col,.038,x,y,z+i*.034*sign)
    for w,u,v,a in ((.196,-.094,-.064,.755),(.358,.053,.006,-.846)):
        box("Spunta","white",w*scale,.079*scale,.031,x+u*scale*sign,y+v*scale,z+.098*sign,.011).rotation_euler.y=a*sign


def shield():
    foundation("lemon")
    box("Scocca","lime",1.573,.379,.983,0,.662,0,.077)
    box("Battuta","pine",1.505,.057,.917,0,.863,0,.027)
    box("Sfondo","pine",1.313,.481,.196,0,1.073,-.33,.061)
    for s in (-1,1):
        box("Ala","frost",.193,.438,.437,.693*s,1.025,-.256,.057)
        box("Aletta","pine",.217,.073,.441,.693*s,1.243,-.256,.034)
        box("Smeraldo","lime",.153,.076,.336,.693*s,1.303,-.256,.022)
        box("Fianco","pine",.032,.223,.62,.787*s,.665,.023,.013)
        for i in range(3):
            box("Goccia","cream",.017,.122,.082,.803*s,.662,-.167+.172*i,.004)
        box("Pannello","pine",1.309,.212,.047,0,.67,.491*s,.024)
        box("Spalle","ink",.186,.322,.032,.488*s,1.086,-.229,.015)
        for i in range(3):
            box("Indicatore","gold" if i==2 else "ice",.105,.056,.023,.486*s,.999+.089*i,-.206)
    # A two-sided seal floats above the rounded shoulders of the cabinet.
    crest(0,1.168,-.201,1,1)
    crest(0,1.168,-.437,1,-1)
    box("Pista","ink",1.35,.052,.372,0,.906,.237,.022)
    for i,c in enumerate(("poppy","orange","lemon","lime","mint")):
        box("Smalto",c,.227,.03,.282,.252*(i-2),.943,.237,.014)
        for s in (-1,1):
            box("Riflesso",c,.195,.105,.023,.232*(i-2),.673,.517*s,.011)
    for s in (-1,1):
        box("Sponda","frost",.137,.172,.489,.718*s,.934,.228,.027)
    bake("shieldPod",(2.25,0,0))

    for z in (-.174,.174):
        box("Pattino","steel",.147,.064,.082,0,-.054,z,.021)
        box("Perno","pine",.087,.135,.071,0,.013,z,.023)
    box("Freccia","white",.139,.083,.417,0,.101,0,.031)
    box("Cresta","lemon",.088,.065,.253,0,.162,0,.022)
    badge("Punta",[(-.086,.026),(0,-.077),(.086,.026)],"pine",.038,0,.049,.223)
    bake("shieldCursor",(1.746,.987,.237))


def snowflake(x,y,z,r,roof):
    for i in range(6):
        a = i * math.pi/3
        for sign in (-1,0,1):
            length = r*(.33 if sign else .91)
            v = r*sign*.096
            u = r*(.656 if sign else .484)
            dx,dz = u*math.cos(a)-v*math.sin(a), u*math.sin(a)+v*math.cos(a)
            angle = a+sign*.82
            if roof:
                box("Stella","white",length,.019,r*.127,x+dx,y+(.003 if sign else 0),z+dz,.006).rotation_euler.z=-angle
            else:
                box("Stella","ice",length,r*.149,.019,x+dx,y+dz,z+math.copysign(.003 if sign else 0,z),.006).rotation_euler.y=-angle


def chest():
    foundation("ice")
    box("Cella","frost",1.542,.599,.962,0,.766,0,.067)
    for s in (-1,1):
        box("Isolamento","pool",.083,.579,.914,.752*s,.757,0,.037)
        box("Cintura","lagoon",.048,.221,.923,.785*s,.788,0,.022)
        box("Scudo","lagoon",1.305,.434,.062,0,.766,.47*s,.044)
        for i in range(4):
            box("Aria","ice",.274,.036,.022,.415,.645+i*.075,.504*s,.011)
    snowflake(-.253,.763,-.519,.199,False)
    box("Presa","ink",.386,.214,.043,.005,.767,.506,.02)
    box("Fermo","lemon",.289,.083,.047,.005,.766,.538,.016)
    snowflake(-.408,.766,.522,.177,False)
    box("Vano","lagoon",1.552,.075,.968,0,1.082,0,.027)
    for i, c in enumerate(("lemon","mint","poppy","ice")):
        x=(i-1.5)*.242
        box("Ghiaccio",c,.196,.059,.252,x,1.144,.225,.028)
        box("Banda","white",.111,.016,.052,x,1.174,.242,.005)
    for s in (-1,1):
        box("Guida","ice",.112,.104,.903,.695*s,1.167,0,.029)
        box("Rotaia","pine",.072,.061,.874,.708*s,1.225,0,.013)
        box("Fondello","pine",.123,.421,.186,.691*s,1.288,-.378,.037)
    box("Monitor","pine",1.527,.377,.207,0,1.383,-.39,.051)
    box("Calotta","lime",1.537,.084,.244,0,1.544,-.391,.039)
    for z in (-.491,-.289):
        box("Display","ink",.804,.199,.051,-.195,1.362,z,.022)
        for i in range(5):
            box("Tasto","lemon" if i==0 else "ice",.089,.041+i*.022,.022,
                -.419+i*.13,1.309+i*.011,z+(.032 if z>-.39 else -.032))
    disc("lemon",.132,.306,.477,1.359,-.397,True)
    disc("pine",.09,.312,.477,1.359,-.397,True)
    bake("snowConsole",(4.5,0,0))

    box("Sportello","pool",1.269,.083,.451,0,0,0,.036)
    box("Oblò","lagoon",.866,.035,.422,0,.042,0,.016)
    snowflake(0,.067,0,.209,True)
    for s in (-1,1):
        box("Maniglia","ice",.076,.085,.342,.533*s,.066,0,.031)
    bake("snowHatch",(4.5,1.236,.237))


if __name__=="__main__":
    assay()
    shield()
    chest()
    write_parts(Path.cwd()/"src/tycoon/art/preclinical.generated.ts","tools/blender/preclinical.py")
