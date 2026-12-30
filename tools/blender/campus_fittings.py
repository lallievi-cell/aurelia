"""B12 · Enamel, castings and moving read heads on the original shop equipment.
Run from the root with blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/campus_fittings.py
"""
from math import sin, cos, tau, hypot
from pathlib import Path
import json
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import bake, parts, solid


# Millimetres in the local coordinates of the original Blender models.
# Rounded profiles are cut in one plane only so the tiny marks cost little.
def profile(c,points,back,front,axis="z",edge=None):
    if sum(x*v-y*u for (x,y),(u,v) in zip(points,points[1:]+points[:1]))<0:
        points=list(reversed(points))
    n=len(points)
    verts=[]
    for d in (back,front):
        for a,b in points:
            x,y,z={"z":(a,b,d),"y":(a,d,-b),"x":(d,b,-a)}[axis]
            verts.append((x*.001,y*.001,z*.001))
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    faces.extend((j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n))
    solid("Smalto",verts,faces,[c,c]+[edge or c]*n)


def plate(c,x,y,w,h,back,front,cut=0,axis="z",edge=None):
    a,b=x-w/2,x+w/2
    l,u=y-h/2,y+h/2
    points=[(a,l),(b,l),(b,u),(a,u)]
    if cut:
        points=[(a+cut,l),(b-cut,l),(b,l+cut),(b,u-cut),
                (b-cut,u),(a+cut,u),(a,u-cut),(a,l+cut)]
    profile(c,points,back,front,axis,edge)


def disc(c,x,y,r,back,front,axis="z",edge=None,n=10):
    profile(c,[(x+r*cos(tau*i/n),y+r*sin(tau*i/n)) for i in range(n)],back,front,axis,edge)


def line(c,x,y,x2,y2,w,back,front,axis="z",edge=None):
    k=.5*w/hypot(x2-x,y2-y)
    a,b=(y2-y)*k,(x-x2)*k
    profile(c,[(x+a,y+b),(x2+a,y2+b),(x2-a,y2-b),(x-a,y-b)],back,front,axis,edge)


def part(key):
    # The art board keeps each component separate. This does not move its pivot.
    i=len(parts)
    bake(key,((i%5)*2.1,0,(i//5)*1.58))


# PLANT. A deep sight glass on each service rail of the reactor. Both
# gauges stay well clear of the rotating wheel and all three drum sizes.
for sign in [-1,1]:
    def gauge(c,x,y,w,h,d,f,cut=0):
        plate(c,x,y,w,h,*sorted((sign*d,sign*f)),cut)
    gauge("ink",230,573,152,496,355,425,32)
    gauge("orange",230,573,116,462,421,454,22)
    gauge("sea",230,573,76,377,451,466)
    gauge("mint",230,521,46,242,464,478)
    for y in [446,573,700]:
        gauge("cream",269,y,24,15,452,469)
part("reattore-gmp")

# Split tie rods, a recessed scale and two tapered pressure adjusters.
for sign in [-1,1]:
    def face(c,x,y,w,h,z0,z1,cut=0):
        plate(c,x,y,w,h,*sorted((sign*z0,sign*z1)),cut)
    face("ink",-210,1042,1068,95,368,420,19)
    face("steel",-210,1048,974,44,414,441)
    face("frost",-210,1059,970,12,439,446)
    for x in [-668,256]:
        face("navy",x,1037,136,182,412,456,24)
        disc("orange",x,1037,59,*sorted((sign*452,sign*494)),edge="rust",n=8)
        face("yellow",x,1037,77,18,492,512)
    for i in range(7):
        x=-507+115*i
        face("red",x,1044,27,73,429,462)
        plate("navy",x,sign*169,53,102,1242,1261,0,"y")
        plate("cream",x,sign*169,31,56,1260,1270,0,"y")
part("filtro")

# Twin flanged gauges on a satin metal bridge with orange inspection taps.
plate("ink",-230,602,837,71,125,243,18)
plate("steel",-230,610,802,38,235,260)
for x,side in [(-500,-1),(40,1)]:
    plate("orange",x,576,77,328,228,289,12)
    plate("navy",x,488,145,67,237,308,12)
    disc("sea",x,637,120,227,304,edge="ink",n=14)
    disc("cream",x,637,94,300,318,edge="orange",n=14)
    for i in [-1,0,1]:
        a=i*1.12
        line("red" if i==1 else "navy",x+56*sin(a),637+56*cos(a),
             x+80*sin(a),637+80*cos(a),16,316,323)
    line("red",x,628,x+47*side,677,19,321,330)
    disc("navy",x,637,21,326,337,n=8)
    plate("orange",x,1124,95,73,-299,-209,14)
    plate("shadow",x,895,83,473,-311,-277,12)
    plate("frost",x,884,32,390,-325,-308)
    plate("orange",x,698,95,53,-334,-276)
part("cip")

# Guide comb and nozzle collars above the belt. Route arrows on the
# outside of the moving product lane are legible from the floor view.
for x in [-426,-205,16]:
    plate("steel",x,1154,89,122,128,226,11)
    plate("orange",x,1132,133,49,116,236,12)
    plate("ink",x,1067,62,92,140,214)
for x in [-655,-307,45,401,686]:
    for s in [-1,1]:
        line("orange",x-40,595+s*30,x+16,595,22,448,493)
for x in [-554,144]:
    plate("navy",x,1035,48,223,342,409,12)
    plate("yellow",x,974,62,56,342,420,10)
for x in [325,745]:
    plate("orange",x,1445,34,217,-424,-33,0)
for i in range(3):
    plate("ink",229,1189+74*i,243,57,764,781,9,"x")
    plate("orange",229,1189+74*i,202,26,780,793,0,"x")
part("riempimento")

# Open safety cages with raised ribs leave the swept fan blades exposed.
for x in [-366,366]:
    for i in range(4):
        a=tau*i/4+.7854
        c,s=cos(a),sin(a)
        line("ink",x+93*c,93*s,x+317*c,317*s,50,1430,1458,"y")
        line("steel",x+91*c,91*s,x+311*c,311*s,29,1456,1469,"y")
        line("orange",x+277*c,277*s,x+329*c,329*s,77,1407,1471,"y","rust")
    for s in [-1,1]:
        plate("orange",x,1118,238,47,*sorted((s*434,s*486)),8)
part("hvac")

# Optical slider and chunky side grips. The original sensor hood and
# status window stay in place, the reader travels along the lower bed.
for x in [-691,-155]:
    plate("ink",x,904,53,268,-91,291,11)
    plate("orange",x,923,61,87,268,306,9)
    plate("yellow",x,923,42,38,305,313)
for x in [155,365,575]:
    plate("orange",x,672,135,31,482,503)
part("ipc")
plate("sea",-610,819,81,62,-4,280,8)
plate("mint",-610,819,43,69,-4,293)
part("scan")

# RESEARCH. A bidirectional marker tray and magnetic eraser in two colours.
for s in [-1,1]:
    for i,c in enumerate(["teal","orange","purple"]):
        x=333+90*i
        plate("petrol",x,700,72,111,*sorted((s*109,s*165)),8)
        plate("cream",x,783,56,137,*sorted((s*112,s*152)),7)
        plate(c,x,859,68,60,*sorted((s*105,s*163)),9)
        plate("gold",x,744,78,27,*sorted((s*151,s*175)))
    plate("navy",-448,695,347,74,*sorted((s*107,s*217)),12)
    plate("aqua",-448,739,322,35,*sorted((s*118,s*206)),9)
    for x in [-617,617]:
        plate("gold",x,1757,165,84,*sorted((s*64,s*124)),18)
        plate("ink",x,1757,90,35,*sorted((s*121,s*133)))
part("lavagna-idee")

# Tall fluted dividers, and a raised open book on the exposed outer panel.
for sign in [-1,1]:
    depths=lambda a,b: sorted((sign*a,sign*b))
    plate("sea",52,749,536,615,*depths(787,804),42,"x")
    for s in [-1,1]:
        profile("cream",[(52+s*u,746+v) for u,v in [(11,-135),(209,-78),(209,140),(11,83)]],
                *depths(803,817),"x","gold")
        for j in range(3):
            y=781-j*45
            line("petrol",52+s*50,y,52+s*163,y+32,15,*depths(815,824),"x")
    for x in [-646,646]:
        plate("petrol",x,825,78,1156,*depths(460,536),18)
        for y in [398,963,1349]:
            plate("yellow",x,y,93,65,*depths(526,548),11)
# Flush enamel crest, visible above the aisle as well as on both ends.
plate("petrol",0,8,981,572,1655,1662,74,"y")
for s in [-1,1]:
    profile("cream",[(s*x,y) for x,y in [(17,-205),(350,-142),(350,209),(17,146)]],
            1660,1664,"y")
    for x in [535,621]:
        plate("rust",s*x,8,47,736,1656,1663,0,"y")
part("archivio-ricerca")

# A second notebook with a centrifugal diagram and a clipped pencil.
plate("petrol",235,-373,647,248,687,726,21,"y")
plate("cream",235,-373,577,213,724,740,14,"y")
disc("aqua",92,-374,84,738,747,"y",n=12)
disc("sea",92,-374,55,746,758,"y",n=12)
disc("yellow",92,-374,24,757,766,"y")
for i in range(4):
    plate("sea",307,-305-43*i,184+i*21,17,739,749,0,"y")
line("orange",465,-488,535,-259,36,740,774,"y")
for x in [-735,735]:
    plate("sea",x,964,101,412,141,222,21)
    for j in range(3):
        plate("yellow",x,836+j*93,66,34,221,238)
# Angled rear louvres and a chemical flask stamp next to the roof vents.
plate("petrol",0,976,1291,386,-484,-441,46)
for x in [-349,349]:
    for j in range(4):
        plate("steel",x,868+74*j,497,32,-512,-480)
profile("petrol",[(27,-51),(418,-51),(292,168),(292,283),(153,283),(153,168)],
        1366,1378,"y")
profile("yellow",[(97,-18),(349,-18),(276,96),(168,96)],1375,1382,"y")
plate("petrol",223,295,202,45,1368,1379,0,"y")
part("banco")

# Gold-capped reference cartridges sit behind the reservoirs. Leave
# enough space for all three positions of the adjustable display.
for i in range(3):
    x=-605+180*i
    plate("ink",x,1423,116,89,-299,-132,14)
    plate("petrol",x,1493,106,129,-288,-154,12)
    plate("yellow",x,1557,116,51,-296,-148,12)
    plate("frost",x,1496,72,45,-155,-139)
for i in range(8):
    a=tau*i/8
    line("cream",339+211*cos(a),1057+211*sin(a),339+244*cos(a),1057+244*sin(a),19,381,400)
for y in [796,1000,1204]:
    plate("yellow",-565,y,135,25,284,305)
for y in [796,1000,1204]:
    plate("sea",-420,y,566,136,-481,-441,17)
    plate("gold",-588,y,97,62,-488,-479)
    for x in [-415,-299]:
        plate("frost",x,y,87,27,-488,-479)
part("lcms")

# The arch gets a pair of clamped bypass lines along the side cabinets.
for s in [-1,1]:
    x=639*s
    plate("sea",x,1060,116,483,363,434,16)
    plate("aqua",x,1073,52,412,431,455,9)
    for y in [905,1292]:
        plate("gold",x,y,145,70,363,475,14)
        plate("ivory",x,y,78,25,473,489)
    plate("navy",64,973,407,227,*sorted((s*715,s*747)),18,"x")
    for j in range(4):
        plate("mint",64,910+42*j,313,22,*sorted((s*743,s*763)),0,"x")
for i,c in enumerate(["yellow","mint","aqua"]):
    x=326*(i-1)
    plate("navy",x,1076,243,469,-427,-385,36)
    plate(c,x,1065,93,307,-447,-421)
part("sintetizzatore")

# WAREHOUSE. The side braces span the fixed uprights, outside the cargo
# and well clear of the top gauge. Each level keeps its physical spacing.
for tier in range(3):
    h=1280+tier*180
    for s in [-1,1]:
        depths=lambda a,b: sorted((s*a,s*b))
        for sign in [-1,1]:
            line("steel",-427*sign,332,427*sign,h-36,76,*depths(749,775),"x","shadow")
            line("yellow",-427*sign,332,427*sign,h-36,38,*depths(772,791),"x")
            for y in [335,h-42]:
                plate("navy",420*sign,y,118,123,*depths(754,794),17,"x")
                disc("orange",420*sign,y,31,*depths(790,805),"x",n=8)
        disc("ink",0,(h+296)/2,101,*depths(764,804),"x")
        disc("gold",0,(h+296)/2,80,*depths(800,814),"x")
        for j in range(tier+1):
            plate("navy",(j-tier/2)*39,(h+296)/2,22,78,*depths(812,822),0,"x")
        plate("orange",0,h-11,1207,42,*depths(469,485))
    part("scaffale"+str(tier+1))

# Telescopic reader over the parcel lane, plus a recessed numeric keypad.
for x in [-724,22]:
    plate("navy",x,1297,79,71,-313,434,14)
    plate("steel",x,1337,33,23,-214,396)
    plate("gold",x,1292,94,105,391,458,13)
plate("ink",409,-240,346,208,814,827,17,"y")
for i in [-1,0,1]:
    for j in [-1,0,1]:
        plate("gold" if i==1 else "cream",409+i*97,-240+j*59,73,39,825,846,0,"y")
for x in [-606,-483,-217,-94]:
    plate("navy",x,1335,66,79,-131,-105,10)
part("accettazione")
plate("orange",-351,1288,864,96,-45,45,17)
plate("ink",-351,1278,566,78,-52,55,14)
plate("mint",-351,1280,420,31,53,60)
plate("aqua",-351,1233,508,35,-24,24)
part("reader")

# Tensioned webbing runs along the lid, with a folded parcel ticket and
# twin bright clasps. The terminal and both lamps remain above the lock.
plate("navy",65,-35,461,465,1210,1231,32,"y")
plate("cream",65,-35,404,411,1229,1243,24,"y")
for i in range(7):
    plate("ink",-69+i*44,-102,11+9*(i%3),165,1240,1255,0,"y")
for i in range(2):
    plate("orange" if i==0 else "sea",39,91-i*47,275-i*34,26,1240,1255,0,"y")
for x in [-302,432]:
    for s in [-1,1]:
        plate("navy",x,971,165,127,*sorted((s*440,s*480)),15)
        plate("steel",x,981,117,77,*sorted((s*476,s*489)),10)
        plate("orange",x,979,77,32,*sorted((s*486,s*499)))
    plate("navy",x,-8,140,237,1218,1244,17,"y")
    plate("orange",x,-8,85,154,1242,1268,10,"y")
for s in [-1,1]:
    plate("yellow",-679,1220,123,100,*sorted((s*294,s*433)),13)
part("carrello-compatto")

# Strapped pair of parcels and an orange motor cover with a battery grille.
for x in [-488,-63]:
    for z in [-193,193]:
        plate("navy",x,-z,397,55,787,809,0,"y")
        plate("yellow",x,-z,240,21,808,819,0,"y")
    plate("sea",x+85,0,115,238,785,809,14,"y")
    for j in range(4):
        plate("cream",x+80,-60+j*38,65,21,806,818,0,"y")
for z in [-187,187]:
    plate("navy",494,-z,282,172,624,654,23,"y")
    for j in range(4):
        plate("steel",386+71*j,-z,28,119,650,676,0,"y")
for z in [-115,115]:
    line("gold",539,918,615,1087,54,z-25,z+25)
    plate("orange",618,1146,122,75,z-36,z+36,11)
part("transpallet")

# Clock face, schedule flags and an in-tray on the reverse of the dispatch desk.
for i in range(12):
    a=tau*i/12
    line("orange" if i%3==0 else "navy",455+166*cos(a),1265+166*sin(a),
         455+205*cos(a),1265+205*sin(a),23 if i%3==0 else 14,-133,-112)
disc("orange",455,1265,36,-116,-84)
for i,c in enumerate(["orange","gold","aqua"]):
    x=-548+i*245
    plate("ink",x,1548,144,72,-235,-138,15)
    plate(c,x,1549,92,44,-140,-123)
    plate("navy",x,1265,235,416,-408,-362,11)
    plate(c,x,1321,178,246,-417,-403,10)
    for j in range(3):
        plate("ink",x,1260+j*55,116,26,-425,-415)
    plate("steel",x,1136,194,163,-445,-405,12)
for i in range(3):
    plate("ink",-62,-15-i*40,440,28,772,785,0,"y")
    plate("cream",-101+i*48,-16-i*41,229,13,784,794,0,"y")
part("pianificatore")

target=Path.cwd()/"src/tycoon/art/campusFittings.generated.ts"
with target.open("w") as out:
    out.write("// Blender · tools/blender/campus_fittings.py · Y up, 1/1000 units.\n")
    out.write("export const campusFittings={\n")
    for key,data in parts.items():
        out.write(json.dumps(key)+":"+json.dumps(data,separators=(',',':'))+",\n")
    out.write("};\n")
