"""B11 · Wall fittings for the utility wing and paired arcade play.
blender -b --factory-startup -t 2 -P tools/blender/operations_inlays.py
"""
from math import cos, sin, tau, pi
from pathlib import Path
import json
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, parts, solid

colors.update(ink="122439", navy="284465", blue="376599", shadow="52686e",
              steel="a7c3ca", frost="dcf3ea", cream="ffebba", white="fffce9",
              rust="884526", red="be3527", orange="eb7028", yellow="ffcc5e",
              gold="efa33b", mint="83f3db", aqua="40c8c0", petrol="194659",
              teal="167876", sea="23617d", sky="72c8f0", plum="642436")

# Local drawing dimensions are millimetres. Positive z points away from
# the wall. Existing indicators, needles and removable tools stay in Three.
def slab(c,x,y,w,h,near,far,angle=0):
    ob=block("Listello",c,(w/1000,h/1000,(far-near)/1000),
             (x/1000,y/1000,(near+far)/2000))
    ob.rotation_euler.y=-angle


def relief(c,points,near,far,x=0,y=0):
    if sum(u*v1-v*u1 for (u,v),(u1,v1) in zip(points,points[1:]+points[:1]))<0:
        points=points[::-1]
    badge("Smalto",[(round(u)/1000,round(v)/1000) for u,v in points],c,(far-near)/1000,
          x/1000,y/1000,(near+far)/2000)


def stud(c,x,y,r,near,far,n=8):
    ob=bands("Ribattino",[(r/1000,near/1000,c),(r*.00085,far/1000,c)],n)
    ob.location=x/1000,0,y/1000
    ob.rotation_euler.x=pi/2


def bezel(c,x,y,ri,ro,near,far,n=20):
    points,faces=[],[]
    for i in range(n):
        a=tau*i/n
        for r,z in [(ri,near),(ro,near),(ro,far),(ri,far)]:
            points.append(((x+r*cos(a))/1000,(y+r*sin(a))/1000,z/1000))
        for j in range(4):
            k=(j+1)%4
            next_ring=4*((i+1)%n)
            faces.append((4*i+j,next_ring+j,next_ring+k,4*i+k))
    solid("Ghiera",points,faces,[c]*len(faces))


def ray(c,angle,radius,w,h,near,far):
    slab(c,radius*sin(angle),radius*cos(angle),w,h,near,far,-angle)


def bolt(c,x,y,s,near,far):
    relief(c,[(s*.03,s),(-s*.65,-s*.13),(-s*.11,-s*.13),(-s*.37,-s),
              (s*.62,s*.16),(s*.11,s*.16),(s*.53,s)],near,far,x,y)


def reserve():
    # The five charge cells occupy x=-150..110. Outline the battery and
    # index the cells on the left without adding any permanent charge colours.
    for x in (-161,121):
        slab("steel",x,-12,9,249,10,26)
    slab("steel",-20,-139,291,9,10,25)
    for i in range(5):
        slab("cream" if i%2==0 else "steel",-180,-110+54*i,17 if i%2==0 else 10,8,11,24)
    slab("navy",-20,135,156,23,31,37)
    for x in (-69,-20,29):
        slab("cream",x,135,14,20,36,41,-.49)
    slab("ink",151,135,26,6,33,42)
    slab("ink",151,135,6,22,32,43)
    slab("ink",-151,135,25,6,33,42)
    # Brass terminals with slot heads, separated by the discharge symbol.
    for y in (-80,80):
        stud("gold",140,y,15,34,41)
        slab("ink",140,y,18,5,39,45,.59)
    bolt("yellow",157,0,43,11,37)
    for s in (-1,1):
        for t in (-1,1):
            stud("navy",s*208,t*177,7,45,51)
        slab("navy",s*208,0,12,116,43,52)
        slab("yellow",s*208,0,7,42,51,55)
    bake("reserveGauge")


def grid():
    # The three breaker lamps have 24 mm radius lenses and change state
    # independently. Ferrules and insulators surround their wiring.
    for x in (-140,0,140):
        bezel("gold",x,-88,35,43,14,32,16)
        stud("ink",x,48,16,24,35)
        stud("yellow",x,48,9,34,41)
        slab("orange",x,-8,24,54,24,33)
        for y in (-26,-8,10):
            slab("cream",x,y,35,8,30,39)
    bolt("ink",0,98,28,37,44)
    for s in (-1,1):
        slab("petrol",s*126,101,109,41,10,22)
        for i in range(-1,2):
            slab("yellow",s*(126+i*29),101,14,31,18,31,-.5)
        for j in range(3):
            slab("steel",s*70,-93+17*j,36,6,10,21)
        for t in (-1,1):
            stud("navy",s*217,t*157,8,50,57)
    bake("gridPanel")


def tools():
    # All four projected spanner silhouettes remain clear even when the
    # originals leave the pegboard during a repair.
    for x in (-193,-96,0,96,193):
        for i in range(5):
            stud("rust",x,-87+i*42,8,10,16,6)
    for x in (-145,-48,48,145):
        slab("ink",x,-131,72,21,10,21)
        for j in (-1,0,1):
            slab("cream",x+19*j,-131,9,15,17,26,-.53)
        slab("rust",x,134,48,9,10,18)
    for s in (-1,1):
        for t in (-1,1):
            x=s*215
            y=t*155
            plate=[(s*u,t*v) for u,v in [(-40,10),(10,10),(10,-31),(-8,-31),(-40,-8)]]
            relief("steel",plate,35,45,x,y)
            stud("ink",x,y,8,41,50,6)
        slab("orange",220*s,0,11,151,36,45)
    bake("toolWall")


def cog():
    # Brass spokes and inspection recesses in the cast-iron core. The
    # original hexagonal axle nut projects beyond both retaining rings.
    bezel("rust",0,0,113,123,45,54,24)
    bezel("yellow",0,0,103,114,52,63,24)
    bezel("yellow",0,0,40,52,75,82,16)
    for i in range(12):
        a=tau*i/12
        ray("cream" if i%2==0 else "gold",a,162,28,20,45,54)
        if i%2==0:
            # Tapered ribs, with a bright edge on the leading side.
            ribs=[(-19,54),(18,54),(14,103),(-12,103)]
            relief("gold",[(u*cos(a)+v*sin(a),v*cos(a)-u*sin(a)) for u,v in ribs],54,66)
            ray("cream",a,82,11,39,65,69)
        else:
            stud("ink",84*sin(a),84*cos(a),15,56,62)
            stud("steel",84*sin(a),84*cos(a),9,61,68,6)
    bake("cog")


def enamel():
    # A two-colour enamel border with folded racing pennants. Leave the
    # porcelain chevrons and the original corner bolts visible.
    for s in (-1,1):
        slab("plum",0,91*s,321,11,33,39)
        slab("cream",0,91*s,273,5,38,43)
        for t in (-1,1):
            x=t*190
            y=s*80
            slab("plum",x,y,15,4,40,45,.55)
            relief("cream",[(t*u,s*v) for u,v in [(154,84),(171,84),(171,61),
                   (201,61),(201,47),(163,47),(154,57)]],32,42)
        for j in (-1,0,1):
            w=38 if j==0 else 21
            slab("cream",179*s,j*26,w,11,34,44)
    for x in (-95,0,95):
        # Dark undercuts give each pale arrow the depth of a pressed sign.
        for s in (-1,1):
            slab("plum",x-16,34*s,16,93,33,38,.72*s)
    bake("enamel")


def patent():
    # Cutaway drive diagrams on a cyanotype. Cyan dimensions and engraved
    # teeth fit around the existing pair of ivory rings and their bridge.
    for i in range(-3,4):
        slab("sea",i*42,47,3,200,10,14)
    for j in range(-1,4):
        slab("sea",0,j*42,280,3,11,15)
    for x in (-74,74):
        for i in range(10):
            a=tau*i/10
            if (i==2 and x<0) or (i==8 and x>0):
                continue
            slab("sky",x+57*sin(a),38+57*cos(a),13,14,15,25,-a)
        for i in range(4):
            a=pi*.25+i*pi*.5
            slab("steel",x+27*sin(a),38+27*cos(a),8,23,14,23,-a)
        slab("cream",x,132,5,27,13,22)
    slab("cream",0,137,139,4,15,24)
    for s in (-1,1):
        relief("cream",[(s*70,137),(s*51,145),(s*51,129)],22,26)
        slab("gold",s*132,148,19,6,13,31)
        slab("gold",s*139,142,5,15,13,30)
        slab("sky",s*131,-44,17,5,13,20)
    # Drafting title block, index mark and amber approval seal.
    for i,w in enumerate((126,96)):
        slab("steel",-120+w/2,-149-i*16,w,6,10,18)
    for x in (-92,-46,0,46):
        slab("ink",x,-118,23,9,28,36)
    stud("rust",106,-131,28,16,33,12)
    stud("yellow",106,-131,22,31,37,12)
    slab("white",106,-131,22,22,35,41,.785)
    bake("patent")


def clock():
    # The dial and its hands are left untouched. Ornament is
    # confined to the minute scale, toothed rim and lower maker's cartouche.
    bezel("gold",0,0,129,140,51,61,24)
    for i in range(12):
        a=tau*i/12
        if i%3:
            ray("petrol",a,110,11,17,62,68)
        ray("steel",a,164,23,17,45,53)
        for j in range(1,5):
            ray("shadow",a+tau*j/60,119,4,7,61,66)
    for i in range(4):
        a=tau*i/4
        stud("yellow",148*sin(a),148*cos(a),9,52,61)
    slab("petrol",0,-64,74,19,61,67)
    for i in (-1,0,1):
        slab("cream",i*18,-64,9,10,65,71,-.43)
    bake("factoryClock")


def cage():
    # Two spun copper caps, strap clamps and an uninterrupted amber diffuser.
    for s in (-1,1):
        rings=[(66,109,"rust"),(64,118,"gold"),(58,126,"orange"),
               (45,135,"gold"),(32,141,"yellow"),(26,144,"rust")]
        if s<0:
            rings.reverse()
        cap=bands("Calotta",[(r/1000,s*h/1000,c) for r,h,c in rings],16)
        cap.location=0,-.06,0
        for y in (-78,78):
            slab("gold",s*64,y,18,23,111,126)
            stud("cream",s*64,y,6,125,130)
        # Heavy brass wall-mount lugs on each side.
        slab("rust",s*93,0,24,94,14,34)
        for y in (-32,32):
            stud("yellow",s*94,y,11,32,41,6)
            slab("ink",s*94,y,11,4,39,45,.56)
    for y in (-80,0,80):
        slab("orange",0,y,18,22,140,149)
        stud("yellow",0,y,7,147,153,6)
    bake("cageLight")


def scoreboard():
    # Pair indicators occupy x = ±145 and the live centre bar can grow
    # to 200 mm. Recessed lane stripes and side markers stay outside these.
    for i in range(4):
        y=52-62*i
        for s,c in [(-1,"aqua"),(1,"red")]:
            slab(c,s*179,y,10,30,23,32)
            slab("steel",s*113,y,4,19,23,31)
        slab("petrol",0,y+16,195,5,25,30)
    # A winged cup and two stars distinguish the scoreboard from a control panel.
    for s in (-1,1):
        for j in range(3):
            w=79-12*j
            slab("ink",s*(45+w/2),139-14*j,w,8,32,45)
        star=[]
        for i in range(10):
            a=pi/2+i*tau/10
            r=22 if i%2==0 else 10
            star.append((s*155+r*cos(a),125+r*sin(a)))
        relief("cream",star,33,43)
        slab("gold",217*s,0,13,245,45,52)
        for j in (-1,1):
            stud("cream",217*s,j*153,8,44,55)
    relief("ink",[(-39,153),(39,153),(39,97),(-39,97)],32,46)
    relief("yellow",[(-27,145),(27,145),(19,123),(5,116),(5,109),(20,109),
                    (20,103),(-20,103),(-20,109),(-5,109),(-5,116),(-19,123)],43,51)
    for s in (-1,1):
        slab("cream",s*16,135,6,13,48,55,.26*s)
    bake("scoreboard")


def export():
    palette=list(dict.fromkeys(tint for item in parts.values() for tint in item["palette"]))
    target=Path(__file__).resolve().parents[2]/"src/tycoon/art/operationsInlays.generated.ts"
    with target.open("w") as out:
        out.write("// Generated by tools/blender/operations_inlays.py · millimetres, Y up.\n")
        out.write("const palette = "+json.dumps(palette)+";\nexport const operationsInlays = {\n")
        for key,item in parts.items():
            local=item.pop("palette")
            item["paint"]=[palette.index(local[i]) for i in item["paint"]]
            assert 0<len(item["paint"])<=1500,key
            out.write('  "'+key+'": {palette,'+json.dumps(item,separators=(',',':'))[1:]+',\n')
        out.write("};\n")


if __name__=="__main__":
    reserve()
    grid()
    tools()
    cog()
    enamel()
    patent()
    clock()
    cage()
    scoreboard()
    export()
