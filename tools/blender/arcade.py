"""B10 · Officine Riviera. A tabletop race and a two-pilot parcel relay.
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/arcade.py
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, materials, parts, solid, write_parts

for key,value in dict(midnight="211b46",berry="662e69",violet="533885",iris="9868df",
                      coral="fc4c6b",peach="ff9c73",lemon="ffd044",lagoon="13c7db",
                      shadowBlue="1f6496",bright="b4fff3",soda="ffceec",maple="aa5642").items():
    mat=materials["cream"].copy()
    mat.name=key
    mat.diffuse_color=[pow(int(value[i:i+2],16)/255,2.2) for i in (0,2,4)]+[1]
    materials[key]=mat
    colors[key]=value


def box(c,w,h,d,x,y,z,b=0):
    return block("Enamel",c,(w,h,d),(x,y,z),min(b,.41*min(w,h,d)))


def turn(profile,x,y,z,n=12):
    ob=bands("Turning",profile,n)
    ob.location=(x,-z,y)
    return ob


def dot(c,r,x,y,z,normal="z",depth=.012,n=12):
    ob=turn([(r,0,c),(r,depth,c)],x,y,z,n)
    if normal=="z":
        ob.rotation_euler.x=pi/2
    if normal=="-z":
        ob.rotation_euler.x=-pi/2
    if normal=="x":
        ob.rotation_euler.y=pi/2
    if normal=="-x":
        ob.rotation_euler.y=-pi/2


def star(c,r,x,y,z,face="z"):
    points=[]
    for i in range(8):
        radius=r if i%2==0 else r*.39
        points.append((radius*cos(i*pi/4),radius*sin(i*pi/4)))
    if face=="y":
        verts=[(x+u,y+dy,z-v) for dy in (0,.006) for u,v in points]
        faces=[tuple(reversed(range(8))),tuple(range(8,16))]
        for i in range(8):
            j=(i+1)%8
            faces.append((i,j,j+8,i+8))
        solid("Compass",verts,faces,[c]*10)
    else:
        badge("Spark",points,c,.015,x,y,z)


def chair(s,c,edge):
    # Both backs face away from the board. The cushion centre is at z=±.58.
    for i in (-1,1):
        for j in (-1,1):
            x,z=.154*i,s*(.58+.114*j)
            box("midnight",.05,.212,.05,x,.137,z,.008)
            box("gold",.056,.063,.056,x,.0315,z,.011)
        box("midnight",.048,.29,.047,.155*i,.344,s*.702,.012)
    box("midnight",.47,.048,.348,0,.224,s*.57,.019)
    box(edge,.46,.046,.338,0,.253,s*.57,.018)
    box(c,.456,.068,.333,0,.286,s*.57,.029)
    box("midnight",.469,.29,.052,0,.478,s*.731,.023)
    box(c,.433,.237,.051,0,.485,s*.713,.022)
    # Chamfered racing seat in two team colours with a raised headrest.
    badge("Spoiler",[(-.232,-.014),(-.193,-.043),(.193,-.043),(.232,-.014),
                     (.224,.023),(.117,.052),(-.117,.052),(-.224,.023)],
                     edge,.074,0,.599,s*.728)
    for i in (-1,1):
        box(edge,.019,.164,.015,.137*i,.476,s*.683).rotation_euler.y=-i*.35
        box("midnight",.018,.006,.292,.177*i,.316,s*.57)
        box(edge,.031,.006,.293,.156*i,.318,s*.57)
    for i in (-1,1):
        box(c,.066,.132,.011,.147*i,.482,s*.759,.004)
    # A diamond-shaped cut colour on each chair back.
    badge("Gem",[(-.086,0),(0,-.076),(.086,0),(0,.076)],c,.012,0,.486,.757*s)
    star("white",.043,0,.486,.76*s)


def table():
    # Keep the open knee space and both approaches. Inlaid fabric at .670.
    box("midnight",1.313,.087,.577,0,.557,0,.036)
    box("maple",1.38,.078,.69,0,.606,0,.032)
    box("gold",1.37,.024,.685,0,.641,0,.009)
    box("berry",1.349,.03,.671,0,.655,0,.012)
    box("midnight",.822,.02,.49,0,.678,0,.008)
    box("violet",.792,.01,.46,0,.691,0)
    # Staggered tiles wind back to the central prize. Keep hands off the score posts.
    for s,c,edge in ((-1,"lagoon","bright"),(1,"coral","peach")):
        chair(s,c,edge)
        for i in range(6):
            x=s*(.336-.112*i)
            z=s*(.18 if i<4 else .18-.045*(i-3))
            box(c if i%2==0 else edge,.112 if i in (1,2) else .099,.01,.085,x,.697,z)
            if i>=3:
                dot("midnight",.022,x,.702,z,"y",.004,8)
        # Directional pattern on the felt, outside the two pawn tracks.
        for j in (-1,1):
            for i in range(3):
                mark=box(c if i!=1 else edge,.045,.006,.046,
                         j*(.136+i*.082),.698,s*.081)
                mark.rotation_euler.z=pi/4
        box("gold",.76,.04,.021,0,.57,s*.291,.007)
        for i in (-1,1):
            box(c,.134,.047,.028,.485*i,.57,s*.293,.01)
        # A deck of cards and a pair of sculpted point counters occupy each end.
        x=.538*s
        box("midnight",.21,.04,.534,x,.689,0,.016)
        for i in range(3):
            box("cream",.148,.019,.185,x+i*.005*s,.717+i*.021,s*.116,.006)
        box(c,.157,.014,.194,x,.778,s*.116,.005)
        star("white",.061,x,.786,s*.116,"y")
        turn([(.081,.706,"maple"),(.081,.733,"gold"),(.061,.739,"lemon"),
              (.061,.759,"midnight"),(.056,.774,c),(.056,.818,c),(.046,.829,edge),
              (.056,.843,"gold"),(.056,.878,"lemon"),(.036,.9,"lemon")],x,0,-.134*s)
        dot("lemon",.041,.325*s,.697,0,"y",.007)
    dot("midnight",.122,0,.697,0,"y",.007,16)
    dot("gold",.105,0,.703,0,"y",.008,16)
    dot("berry",.088,0,.71,0,"y",.006,16)
    star("lemon",.078,0,.717,0,"y")
    bake("gameBoard")
    # Restore half-millimetre outside planes lost to the common integer export grid.
    xyz=parts["gameBoard"]["xyz"]
    for i in range(2,len(xyz),3):
        if abs(xyz[i])>=767:
            xyz[i]=767.5 if xyz[i]>0 else -767.5
    turn([(.074,0,"midnight"),(.074,.05,"violet"),(.061,.062,"gold"),
          (.05,.101,"maple"),(.042,.139,"maple"),(.057,.398,"berry"),
          (.077,.43,"gold"),(.077,.469,"lemon"),(.071,.49,"midnight"),
          (.071,.529,"violet")],0,0,0)
    bake("boardLeg",(.538,0,.224))
    for key,s,c,edge in (("pawnCyan",-1,"lagoon","bright"),("pawnCoral",1,"coral","peach")):
        turn([(.048,0,"midnight"),(.048,.014,"gold"),(.042,.023,edge),
              (.029,.027,c),(.022,.056,c),(.04,.068,c),(.041,.092,c),
              (.026,.111,edge),(.012,.115,"white")],0,0,0)
        bake(key,(.112*s,.702,.18*s))


def fin(x,width,outline,c):
    # Side cheeks extruded from a custom CRT cabinet profile in the Z/Y plane.
    area=sum(z*v-y*u for (z,y),(u,v) in zip(outline,outline[1:]+outline[:1]))
    if area>0:
        outline=list(reversed(outline))
    verts=[(x+dx,y,z) for dx in (-width/2,width/2) for z,y in outline]
    n=len(outline)
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    for j in range(n):
        k=(j+1)%n
        faces.append((j,k,k+n,j+n))
    solid("Cheek",verts,faces,[c]*len(faces))


def wing(s,c,edge):
    fin(.688*s,.087,[(-.493,.789),(.249,.789),(.335,1.016),(.119,1.149),
                    (.161,1.569),(.287,1.698),(.251,1.836),(-.39,1.836),(-.493,1.705)],"violet")
    # Neon highlight follows the slope around the monitor.
    outline=[(.278,1.013),(.074,1.139),(.117,1.592),(.241,1.71)]
    for (z,y),(u,v) in zip(outline,outline[1:]):
        segment=box(c,.027,.05,hypot(u-z,v-y)+.018,.734*s,(y+v)/2,(z+u)/2,.01)
        segment.rotation_euler.x=-atan2(v-y,u-z)
    normal="x" if s==1 else "-x"
    dot("midnight",.223,.73*s,1.382,-.202,normal,.014,16)
    dot(c,.182,.743*s,1.382,-.202,normal,.012,16)
    dot("berry",.144,.754*s,1.382,-.202,normal,.01,16)
    fin(.766*s,.012,[(-.254,1.341),(-.206,1.341),(-.25,1.26),(-.111,1.403),
                       (-.171,1.403),(-.134,1.497)],"lemon")
    for j in range(3):
        box(edge,.022,.021,.168,.74*s,1.039+.062*j,-.291)


def hatch(x,c):
    box("violet",.446,.486,.048,x,.498,.259,.022)
    box("midnight",.376,.428,.035,x,.5,.285,.014)
    for j in (-1,1):
        box("steel",.036,.095,.028,x-.185,.494+.118*j,.304)
    box(c,.205,.17,.047,x,.544,.318,.017)
    box("midnight",.111,.028,.024,x,.576,.341,.009)
    box("lemon",.079,.047,.034,x,.508,.343,.009)
    for i in range(3):
        box("iris",.226,.016,.024,x,.338+.032*i,.299)


def screen():
    box("midnight",1.342,.72,.554,0,1.389,-.186,.071)
    box("iris",1.294,.554,.076,0,1.402,.096,.033)
    box("ink",1.231,.499,.041,0,1.401,.144,.017)
    box("midnight",1.202,.448,.025,0,1.402,.168,.01)
    # A dotted route between the two independent courier pods.
    for j in range(-4,5):
        dot("iris",.013,.064*j,1.391,.177,"z",.008,8)
    for j in (-1,1):
        star("lemon",.045,.209*j,1.55,.184)
        for i in range(4):
            box("lagoon" if j<0 else "coral",.055,.046,.021,j*(.316+.074*i),1.558,.183)
        for i in range(3):
            box("shadowBlue" if j<0 else "berry",.179,.053+.031*i,.017,
                j*(.114+.183*i),1.212+.0155*i,.183)
        for i in (0,1):
            box("white",.037,.023,.013,j*(.089+.041*i),1.521,.185)
    # Large double chevron on the crown and a three-faceted diamond.
    # A two-player comet motif on the roof is visible from the campus view.
    # Recess the metal cap to keep the yellow centre exactly at y=1.900.
    box("berry",1.469,.197,.751,0,1.7855,-.106,.054)
    box("midnight",1.38,.014,.683,0,1.888,-.106)
    for side,c,edge in ((-1,"lagoon","bright"),(1,"coral","peach")):
        for j in (-1,0,1):
            w=.385-.103*abs(j)
            box(edge if j==0 else c,w,.007,.076,
                side*(.572-w/2),1.896,-.106+.097*j)
        star("lemon",.066,.495*side,1.894,-.336,"y")
        star(edge,.045,.361*side,1.894,.119,"y")
    box("lemon",.223,.007,.223,0,1.896,-.106).rotation_euler.z=pi/4
    box("gold",1.416,.028,.72,0,1.879,-.095,.01)
    box("midnight",1.358,.18,.051,0,1.787,.262,.022)
    for s in (-1,1):
        c="lagoon" if s<0 else "coral"
        for j in range(3):
            box(c,.063,.127,.027,s*(.199+.095*j),1.786,.291).rotation_euler.y=-.37*s
        star("lemon",.059,s*.533,1.786,.294)
    badge("Diamond",[(-.106,.018),(0,-.084),(.106,.018),(.057,.071),(-.057,.071)],
          "lemon",.021,0,1.785,.291)
    badge("Facet",[(0,-.084),(.106,.018),(.018,.017)],"gold",.008,0,1.785,.305)
    badge("Facet",[(-.106,.018),(.017,.017),(-.056,.071)],"white",.008,0,1.785,.305)


def arcade():
    box("midnight",1.56,.10,1.08,0,.09,0,.032)
    for x in (-.608,.608):
        for z in (-.4,.4):
            box("shadow",.12,.05,.12,x,.025,z)
    box("midnight",1.419,.76,.724,0,.523,-.11,.066)
    box("berry",1.452,.116,.777,0,.213,-.11,.047)
    box("gold",1.427,.036,.773,0,.262,-.11,.014)
    box("violet",1.482,.107,.956,0,.885,-.004,.045)
    box("lemon",1.476,.046,.928,0,.941,.008,.019)
    box("midnight",1.496,.078,.584,0,.981,.198,.032)
    box("berry",1.327,.082,.043,0,.873,.473,.015)
    box("violet",.319,.277,.047,0,.516,.263,.02)
    box("violet",.319,.277,.042,0,.516,-.465,.018)
    screen()
    for s,c,edge in ((-1,"lagoon","bright"),(1,"coral","peach")):
        x=.34*s
        hatch(.383*s,c)
        wing(s,c,edge)
        box(c,.623,.023,.222,x,1.018,.369,.009)
        box("violet",.26,.021,.156,x-.168,1.032,.384,.009)
        box("midnight",.144,.012,.08,x-.168,1.044,.395,.005)
        for dx in (.041,.263):
            dot("midnight",.051,x+dx,1.028,.324,"y",.01)
            dot(edge,.039,x+dx,1.036,.324,"y",.023)
        dot("midnight",.06,x+.162,1.028,.395,"y",.006)
        for j in range(4):
            box(c,.082,.046,.022,x-.157+.108*j,.877,.495)
        # Rear panel with matching planetary emblem and cooler slots.
        for j in range(4):
            box("iris",.284,.029,.028,x,.391+j*.071,-.473,.008)
        for j in range(3):
            box(c,.062,.243,.027,s*(.301+j*.091),1.389,-.496,.007).rotation_euler.y=.35*s
    box("violet",1.079,.499,.044,0,1.38,-.47,.019)
    dot("midnight",.21,0,1.39,-.489,"-z",.015,16)
    dot("iris",.164,0,1.39,-.502,"-z",.017,16)
    star("lemon",.141,0,1.39,-.524)
    bake("arcadeBody",(2,0,0))
    for s,key,c,edge in ((-1,"Cyan","lagoon","bright"),(1,"Coral","coral","peach")):
        turn([(.036,0,"midnight"),(.026,.019,"gold"),(.018,.019,"steel"),
              (.018,.068,"steel"),(.042,.081,c),(.051,.099,c),
              (.046,.126,c),(.026,.145,edge),(.011,.148,"white")],0,0,0)
        bake("stick"+key,(2+.34*s-.168,1.037,.395))
        turn([(.048,0,"gold"),(.048,.024,"gold"),(.04,.033,"lemon")],0,0,0)
        bake("button"+key,(2+.34*s+.162,1.028,.395))
        # Pilots face each other. Each visor follows the stick on its own rail.
        box(c,.185,.134,.03,0,0,0,.012)
        box("ink",.132,.073,.018,-.012*s,.006,.02,.007)
        for j in (-1,1):
            box("white",.022,.032,.014,.033*j-.014*s,.011,.032)
            box(edge,.051,.035,.021,.05*j,-.071,0,.006)
        box(edge,.031,.072,.022,.094*s,-.011,0,.008)
        box(c,.013,.043,.018,.056*s,.076,0)
        dot("lemon",.02,.056*s,.1,0)
        bake("pilot"+key,(2+.405*s,1.391,.217))
    badge("Parcel",[(-.06,0),(0,-.065),(.06,0),(0,.065)],"gold",.022,0,0,0)
    star("white",.049,0,0,.016)
    bake("arcadeParcel",(2,1.391,.228))


if __name__=="__main__":
    table()
    arcade()
    write_parts(Path.cwd()/"src/tycoon/art/arcade.generated.ts","tools/blender/arcade.py")
