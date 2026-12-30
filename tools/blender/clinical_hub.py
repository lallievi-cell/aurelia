"""B6 · Observatory console, mechanical histogram and the sentry's bell.
Run from project root with blender -b -t 1 -P tools/blender/clinical_hub.py.
"""
from pathlib import Path
from math import atan2, cos, hypot, pi, sin
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, materials, write_parts

for key, value in dict(indigo="5450a7", iris="898ae5", night="30325f",
                       lagoon="52decc", coral="ff8668", amber="ffba45").items():
    colors[key] = value
    material = bpy.data.materials.new(key)
    material.diffuse_color = [pow(int(value[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials[key] = material


def tile(color, w,h,d, x,y,z, bevel=0):
    return block("Enamel", color, (w,h,d), (x,y,z), bevel)


def spindle(color, r,h, x,y,z, front=False):
    disc = bands("Dial", [(r,-h/2,color),(r,h/2,color)], 12)
    disc.location = x,-z,y
    if front:
        disc.rotation_euler.x = pi/2


def console(color):
    tile("night",1.481,.295,.927, 0,.284,0,.043)
    tile("indigo",1.534,.102,.976, 0,.434,0,.036)
    tile(color,1.548,.051,.994, 0,.478,0,.019)
    tile("ivory",1.588,.102,1.033, 0,.541,0,.043)
    for s in (-1,1):
        tile("ink",.375,.268,.044, 0,.284,.474*s,.018)
        for side in (-1,1):
            tile("indigo",.446,.176,.032, side*.462,.284,.467*s)
        tile("iris",.044,.160,.628, .738*s,.284,0,.018)
        for z in (-.174,0,.174):
            tile("night",.018,.115,.068, .763*s,.284,z)


def panel():
    console("lagoon")
    tile("night",1.405,.070,.436, 0,.613,.253,.03)
    tile("indigo",.827,.047,.319, 0,.651,.248,.019)
    for i in range(-2,3):
        for j in range(2):
            col = ("lagoon","coral")[j] if i==2 else ("iris","white")[j]
            tile(col,.118,.043,.082, .15*i,.684,.187+j*.128)
    for side in (-1,1):
        spindle("iris",.123,.042, .544*side,.661,.265)
        spindle("amber" if side<0 else "coral",.084,.092, .544*side,.700,.265)
        tile("ink",.024,.018,.072, .544*side,.748,.224)
        tile("indigo",.142,.633,.248, .399*side,.896,-.273,.043)
    tile("night",1.047,.740,.372, 0,1.030,-.265,.082)
    tile("iris",1.013,.701,.125, 0,1.034,-.110,.056)
    tile("ink",.929,.594,.074, 0,1.037,-.040,.035)
    for y in (.882,1.021,1.160):
        tile("navy",.837,.016,.014, 0,y,.001)
    for x in (-.286,-.143,0,.143,.286):
        tile("navy",.018,.493,.014, x,1.037,.003)
    # A continuous scroll line, with a bright moving shuttle above it.
    points = [(-.405,1.02),(-.302,1.02),(-.215,1.13),(-.123,.949),
              (-.015,1.211),(.104,.884),(.211,1.085),(.283,1.02),(.405,1.02)]
    for (a,b),(c,d) in zip(points,points[1:]):
        tile("mint",hypot(c-a,d-b)+.02,.049,.022,
             (a+c)/2,(b+d)/2,.023).rotation_euler.y = -atan2(d-b,c-a)
    for side in (-1,1):
        for i,col in enumerate(("night","iris","amber")):
            x = side*(.587+i*.073)
            tile(col,.057,.085,.370, x,.623,-.245,.019)
    # Rear cooling flutes and an inset enamel star.
    tile("indigo",.858,.487,.061, 0,1.034,-.451,.029)
    for s in (-1,1):
        for x in (.249,.339):
            tile("night",.038,.295,.028, x*s,1.034,-.483)
    for col,w,z in (("iris",.34,-.478),("lagoon",.230,-.503)):
        tile(col,w,w,.044, 0,1.035,z,.020).rotation_euler.y = pi/4
    bake("hubConsole")

    tile("coral",.041,.499,.024, 0,0,0)
    for sign in (-1,1):
        tile("amber",.098,.068,.046, 0,.221*sign,.016,.017)
    bake("hubScan",(-.374,1.036,.053))

    # Additional wings hug the central screen, angled towards the front.
    for sign in (-1,1):
        def wing(col, w,h,d, u,v,t, bevel=0):
            a = .455
            x = sign*(.637 + u*cos(a)-t*sin(a))
            z = -.201 + t*cos(a)+u*sin(a)
            tile(col,w,h,d,x,v,z,bevel).rotation_euler.z = -a*sign

        wing("indigo",.304,.780,.191,0,1.110,0,.045)
        wing("lagoon",.276,.642,.032,0,1.11,.095)
        wing("night",.226,.596,.027,0,1.11,.116)
        for j in range(4):
            w = (.148,.088,.172,.12)[j]
            col = ("iris","coral","lagoon","amber")[j]
            wing(col,w,.068,.021,w/2-.086,.919+j*.131,.137)
            wing("iris",.17,.045,.011,0,.89+j*.146,-.097)
        tile("night",.213,.152,.181, .592*sign,.75,-.216,.025)
    bake("hubWings")

    # Three enamel lamp housings remain visible even from behind.
    tile("ivory",.985,.100,.314, 0,1.421,-.251,.039)
    for i,col in enumerate(("coral","amber","lagoon")):
        x = .309*(i-1)
        tile("night",.300,.092,.290, x,1.478,-.251,.026)
        tile(col,.267,.116,.255, x,1.542,-.251,.043)
        tile("white",.122,.013,.046, x,1.587,-.167)
    bake("hubCrown")


def histogram():
    console("iris")
    tile("indigo",1.427,.189,.619, 0,.657,-.116,.046)
    tile("ink",1.269,.040,.458, 0,.750,-.109,.015)
    tile("night",1.403,.657,.128, 0,.901,-.424,.037)
    tile("iris",1.409,.065,.185, 0,1.197,-.417,.025)
    for j in range(3):
        tile("iris",1.278,.018,.015, 0,.851+j*.129,-.353)
        tile("lagoon",.064,.045,.021, -.616,.851+j*.129,-.350)
    for i,col in enumerate(("lagoon","amber","coral","iris")):
        x = (i-1.5)*.298
        tile("night",.265,.042,.32, x,.774,-.105,.016)
        tile("ivory",.226,.044,.276, x,.625,.323,.016)
        tile("indigo",.036,.026,.188, x,.651,.323)
        tile(col,.135,.049,.074, x,.679,.325+.05*(-1)**i,.016)
        h = (.217,.285,.169,.337)[i]
        tile(col,.189,h,.042, x,.762+h/2,-.487,.017)
    tile("ivory",1.157,.041,.036, 0,.745,-.497)
    bake("atlasDesk",(2,0,0))

    # The four columns telescope through the recessed rail. Do not scale the
    # baked bevels, so both the highlight bands and caps stay crisp at rest.
    for i,col in enumerate(("lagoon","amber","coral","iris")):
        tile(col,.219,.432,.252, 0,-.216,0,.031)
        tile("night",.229,.029,.272, 0,-.062,0)
        tile("white",.143,.016,.110, 0,0,0)
        bake("atlasPiston"+str(i),(2+(i-1.5)*.298,(.944,1.058,.901,1.168)[i],-.105))


def lookout():
    console("coral")
    tile("night",1.204,.112,.813,0,.620,0,.041)
    tile("indigo",.851,.274,.682,0,.762,-.042,.078)
    # Twin notebook wings. Their coloured index tabs echo the dial.
    for sign in (-1,1):
        for i,c in enumerate(("iris","white","coral")):
            tile(c,.262,.074,.500,.561*sign,.717+.064*i,-.003,.022)
        tile("amber",.118,.036,.113,.538*sign,.891,.012)
        for k in range(3):
            tile("night",.115,.025,.026,.574*sign,.685+k*.064,.248)
    tile("iris",.639,.071,.541,0,.903,-.061,.026)
    spindle("night",.277,.102,0,.945,-.061)
    spindle("amber",.222,.042,0,.998,-.061)
    spindle("night",.059,.104,0,1.057,-.061)
    tile("night",.299,.297,.785,0,.722,0,.047)
    # Enamel escutcheon on both faces.
    crest = [(0,-.296),(.176,-.181),(.254,-.044),(.264,.164),
             (0,.246),(-.264,.164),(-.254,-.044),(-.176,-.181)]
    for side in (-1,1):
        for r,z,col in ((1,.397,"night"),(.91,.423,"ivory"),(.76,.446,"lagoon")):
            badge("Shield",[(x*r,y*r) for x,y in crest],col,.038,0,.731,z*side)
        badge("Mark",[(-.033,-.027),(.033,-.027),(.056,.123),(-.056,.123)],
              "night",.026,0,.727,.470*side)
        spindle("night",.043,.031,0,.635,.471*side,True)
    bake("watchDesk",(4,0,0))

    bands("Chime",[(.288,0,"night"),(.293,.043,"amber"),
                          (.231,.065,"coral"),(.211,.114,"coral"),
                          (.176,.145,"coral"),(.082,.164,"amber"),
                          (.047,.169,"ivory"),(.047,.190,"amber")],20)
    for a in range(6):
        x,z = sin(pi*a/3),cos(pi*a/3)
        tile("ivory",.059,.020,.051,.262*x,.050,.262*z).rotation_euler.z = pi*a/3
    bake("watchBell",(4,1.04,-.061))


if __name__=="__main__":
    panel()
    histogram()
    lookout()
    write_parts(Path.cwd()/"src/tycoon/art/clinicalHub.generated.ts","tools/blender/clinical_hub.py")
