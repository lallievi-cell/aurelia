"""B7 · The power house. From the project root run
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/power.py
"""
from math import cos, sin, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, write_parts


def tile(color, w,h,d, x,y,z, bevel=0):
    return block("Enamel", color, (w,h,d), (x,y,z), bevel)


def turned(rings, x=0,y=0,z=0, axis="y", n=16):
    part = bands("Lathe", rings, n)
    part.location = x,-z,y
    if axis=="x":
        part.rotation_euler.y = pi/2
    if axis in ("z","-z"):
        part.rotation_euler.x = pi/2 if axis=="z" else -pi/2


def bolt(x,y,z,scale):
    # A cut-out enamel lightning flash on the curved casing.
    outline = [(-.1,.16),(-.142,-.029),(-.018,-.029),(-.086,-.217),
               (.154,.041),(.025,.041),(.099,.16)]
    badge("Flash",[(a*scale,b*scale) for a,b in outline],"yellow",.021,x,y,z)


def base():
    tile("navy",1.513,.287,.933, 0,.283,0,.056)
    tile("gold",1.569,.077,.982, 0,.424,0,.026)
    tile("ink",1.582,.051,1.005, 0,.460,0,.023)
    for side in (-1,1):
        tile("ink",.374,.253,.056, 0,.284,.468*side,.026)
        for x in (-.461,.461):
            tile("ink",.449,.145,.045, x,.284,.461*side,.021)
        # Recessed cooling louvres on the narrow ends.
        for i in range(-2,3):
            tile("steel",.036,.14,.05, side*.758,.283,i*.134).rotation_euler.x = .27


def transformer():
    base()
    # Two tall windings share a laminated core. Each winding is a single
    # turned profile so copper recesses follow the silhouette at every angle.
    winding = [(.329,.476,"ink"),(.362,.509,"navy"),(.362,.563,"blue"),
               (.323,.589,"steel"),(.268,.589,"ink")]
    for j in range(4):
        h = .60+j*.136
        winding += [(.283,h,"rust"),(.332,h+.029,"orange"),(.334,h+.086,"gold"),
                    (.295,h+.118,"yellow"),(.273,h+.12,"orange")]
    winding += [(.321,1.14,"ink"),(.366,1.17,"steel"),(.366,1.233,"navy"),
                (.311,1.263,"blue"),(.179,1.263,"ink"),(.179,1.309,"cream"),
                (.118,1.328,"white"),(.164,1.339,"cream"),(.164,1.378,"cream"),
                (.101,1.398,"white"),(.101,1.446,"rust"),(.087,1.463,"gold")]
    for x in (-.385,.385):
        turned(winding,x)
    tile("ink",.238,.755,.533,0,.857,0,.028)
    tile("navy",.375,.681,.763,0,.860,0,.071)
    for side in (-1,1):
        turned([(.222,-.04,"ink"),(.241,-.012,"navy"),(.241,.03,"cream"),
                (.218,.043,"white"),(.198,.043,"navy"),(.19,.049,"sea")],
               0,.859,.378*side,"z" if side>0 else "-z")
        bolt(0,.859,.433*side,.85)
    bake("coilBody")

    # A travelling pair of bright insulated pickup rings.
    for x in (-.385,.385):
        turned([(.343,-.046,"petrol"),(.351,-.033,"aqua"),(.351,.026,"mint"),
                (.337,.043,"white")],x)
    bake("coilPulse",(0,.674,0))

    # Additional bus and porcelain terminals. Keep the connection to the
    # first pair of terminals visible under the raised crossbeam.
    tile("navy",1.318,.134,.328,0,1.491,0,.055)
    tile("cream",1.344,.079,.367,0,1.559,0,.035)
    for x in (-.385,.385):
        tile("gold",.191,.191,.381,x,1.524,0,.036)
        tile("ink",.115,.044,.022,x,1.504,.195)
        tile("ink",.115,.044,.022,x,1.504,-.195)
    tile("blue",.506,.064,.276,0,1.614,0,.029)
    bake("coilCrown")

    for x in (-.424,0,.424):
        turned([(.118,1.616,"petrol"),(.158,1.662,"aqua"),(.157,1.691,"mint"),
                (.107,1.707,"frost"),(.139,1.734,"aqua"),(.139,1.767,"mint"),
                (.083,1.779,"white"),(.083,1.816,"rust"),(.069,1.829,"yellow")],x,n=12)
    bake("coilBridge")


def generator():
    base()
    # The long barrel crosses the chassis horizontally. Its end cap and
    # the upright exhaust stay legible in the reverse camera too.
    barrel = [(.24,-.782,"ink"),(.314,-.75,"blue"),(.356,-.704,"navy"),
              (.356,-.658,"blue"),(.342,-.641,"steel"),(.342,-.609,"cream"),
              (.361,-.588,"orange"),(.374,-.561,"gold"),(.374,-.531,"yellow"),
              (.383,-.525,"rust"),(.383,-.483,"orange"),(.374,-.478,"gold"),
              (.374,-.060,"yellow"),(.383,-.054,"rust"),(.383,-.012,"orange"),
              (.374,-.006,"gold"),(.374,.023,"yellow"),
              (.346,.055,"gold"),(.346,.08,"cream"),(.365,.105,"navy"),
              (.365,.156,"blue"),(.29,.194,"navy"),(.237,.25,"ink")]
    turned(barrel,0,.825,0,"x",20)
    for x in (-.557,.022):
        tile("navy",.155,.17,.788, x,.544,0,.044)
    for j in range(-2,3):
        tile("steel",.023,.036,.375-abs(j)*.051,-.786,.825+.082*j,0,.009)
    for side in (-1,1):
        tile("navy",.392,.38,.064, -.279,.833,.373*side,.031).rotation_euler.y = pi/4
        bolt(-.279,.836,.412*side,.84)
    tile("navy",.632,.764,.849,.447,.840,0,.123)
    tile("blue",.631,.114,.86,.447,1.157,0,.048)
    for side in (-1,1):
        tile("ink",.475,.415,.053,.438,.849,.425*side,.026)
        for j in range(4):
            tile("aqua" if j==3 else "steel",.369,.044,.084,
                 .438,.723+.087*j,.448*side,.012).rotation_euler.x = -.35*side
    tile("ink",.061,.433,.595,.75,.853,0,.029)
    for i in range(-2,3):
        tile("gold",.065,.317,.044,.779,.851,i*.103,.016)
    turned([(.197,1.194,"ink"),(.21,1.237,"blue"),(.21,1.261,"steel"),
            (.157,1.278,"cream"),(.157,1.33,"gold"),(.134,1.354,"yellow"),
            (.106,1.354,"cream"),(.102,1.309,"ink")],.453,0,-.116)
    # Raised intake lip around the working horizontal fan.
    turned([(.292,1.017,"navy"),(.349,1.129,"navy"),(.349,1.208,"blue"),
            (.328,1.239,"cream"),(.269,1.239,"white"),(.269,1.205,"navy"),
            (.257,1.196,"ink")],-.322,n=24)
    bake("gensetBody",(2,0,0))

    # The fan's pivot and blades fit the entire swept disk within the base.
    for i in range(5):
        a = i*2*pi/5
        blade = tile("mint",.189,.048,.095,.15*cos(a),0,.15*sin(a),.019)
        blade.rotation_euler = (.36,0,-a)
    turned([(.09,-.025,"ink"),(.093,.031,"navy"),(.08,.053,"gold"),
            (.064,.066,"yellow")])
    bake("gensetRotor",(1.678,1.234,0))

    tile("cream",.556,.155,.252,.438,1.275,.237,.068)
    for x in (.287,.577):
        tile("orange",.067,.168,.261,x,1.277,.237,.031)
    turned([(.124,1.336,"ink"),(.19,1.357,"blue"),(.192,1.41,"navy"),
            (.181,1.436,"gold"),(.181,1.473,"orange"),(.157,1.488,"yellow"),
            (.12,1.488,"white"),(.119,1.451,"ink")],.453,0,-.116)
    bake("gensetTurbo",(2,0,0))

    # An upper silencer with paired exhaust bells replaces the single outlet.
    tile("blue",.652,.131,.366,.438,1.497,-.116,.053)
    for x in (.282,.595):
        turned([(.106,1.538,"navy"),(.125,1.582,"cream"),(.125,1.607,"gold"),
                (.114,1.622,"yellow"),(.085,1.622,"white"),(.079,1.574,"ink")],
               x,0,-.116)
        tile("navy",.191,.128,.169,x,1.407,.236,.037)
        tile("mint",.142,.042,.154,x,1.479,.236,.017)
    bake("gensetStack",(2,0,0))


def switchboard():
    base()
    tile("navy",1.477,1.281,.811,0,1.085,-.024,.13)
    tile("cream",1.565,.709,.873,0,1.369,-.017,.124)
    tile("blue",1.447,.626,.146,0,1.361,.364,.072)
    tile("ink",1.356,.516,.095,0,1.363,.411,.043)
    # Continuous gauge. The central reading changes in response to activity.
    for j,col in enumerate(("aqua","mint","mint","yellow","orange")):
        tile(col,.228,.119,.021,(j-2)*.24,1.434,.463,.009)
        for k in (-1,0,1):
            h = .078 if k else .144
            tile("white",.022,h,.021,(j-2)*.24+.079*k,1.34-h/2,.463)
    for x,col in ((-.456,"aqua"),(0,"gold"),(.456,"orange")):
        tile("blue",.401,.41,.126,x,.774,.365,.058)
        tile("ink",.288,.314,.065,x,.767,.422,.031)
        tile("steel",.122,.194,.073,x,.766,.457,.026).rotation_euler.x = -.3
        tile(col,.292,.112,.129,x,.829,.494,.046)
        tile("cream",.159,.028,.013,x,.839,.555)
        tile(col,.158,.041,.018,x,.658,.463)
    for s in (-1,1):
        for j in range(4):
            tile("steel",.051,.275,.064,s*.742,.762,-.203+j*.122,.021)
        tile("navy",.043,.394,.508,s*.778,1.38,-.019,.02)
        gauge_x = s*.795
        for j,h in enumerate((.094,.139,.256,.195)):
            tile("mint" if j<3 else "yellow",.025,h,.067,
                 gauge_x,1.25+h/2,-.18+j*.108)
    # Rear grille and a yellow carry bar over the crown.
    tile("blue",1.341,.499,.074,0,1.381,-.456,.034)
    for j in (-1,0,1):
        for s in (-1,1):
            tile("ink",.349,.06,.021,s*.39,1.38+.112*j,-.495,.009)
    bolt(0,1.39,-.503,.99)
    for x in (-.475,0,.475):
        tile("ink",.372,.321,.071,x,.77,-.416,.034)
        tile("gold",.198,.195,.093,x,.77,-.445,.029).rotation_euler.y = pi/4
    for s in (-1,1):
        tile("navy",.178,.175,.332,s*.458,1.765,-.028,.054)
    tile("gold",1.068,.104,.161,0,1.814,-.028,.049)
    bake("gridBody",(4,0,0))

    tile("red",.064,.384,.057,0,0,0,.022)
    tile("white",.019,.285,.025,0,0,.027)
    badge("Needle",[(-.11,.196),(0,.068),(.11,.196)],"orange",.067,0,0,.021)
    tile("gold",.167,.076,.067,0,-.165,.021,.028)
    bake("gridCursor",(3.525,1.365,.503))


def battery():
    base()
    # Paired canisters with oversized, colour-keyed terminals. Polarity is
    # marked in relief for the elevated game camera and on the rear faces.
    for s,col in ((-1,"orange"),(1,"aqua")):
        x = s*.363
        turned([(.322,.477,"navy"),(.398,.531,"ink"),(.398,.593,"steel"),
                (.369,.619,"white"),(.369,1.305,"blue"),(.4,1.331,"navy"),
                (.4,1.428,"cream"),(.371,1.454,"white"),(.34,1.462,"navy"),
                (.34,1.512,"blue"),(.287,1.548,"navy"),(.231,1.548,"ink"),
                (.231,1.612,col),(.196,1.631,"cream"),(.196,1.71,col),
                (.172,1.743,col)],x,n=20)
        for h in (.766,.968,1.17):
            tile(col,.123,.07,.307,.707*s,h,0,.031)
        tile("white",.221,.023,.065,x,1.744,0,.01)
        tile("navy",.387,.376,.095,x,.965,-.36,.047)
        tile(col,.22,.07,.046,x,.966,-.42,.022)
        if s<0:
            tile("white",.065,.024,.223,x,1.744,0,.01)
            tile(col,.07,.22,.047,x,.966,-.42,.021)
    tile("ink",.229,.973,.769,0,.965,-.08,.073)
    tile("cream",1.181,.929,.313,0,.965,.335,.106)
    tile("navy",1.075,.826,.139,0,.963,.448,.064)
    for i,col in enumerate(("petrol","aqua","aqua","mint","mint")):
        tile(col,.675,.111,.063,0,.686+i*.139,.523,.029)
    for s in (-1,1):
        tile("ink",.082,.681,.03,.441*s,.964,.518,.014)
    bake("reserveBody",(6,0,0))

    for s in (-1,1):
        tile("gold",.125,.134,.072,.44*s,0,0,.035)
        badge("Charge",[(-.112*s,0),(.025,-.051*s),(.025,.051*s)],"yellow",
              .048,.437*s,0,.031)
    bake("reserveLevel",(6,.686,.565))


if __name__=="__main__":
    transformer()
    generator()
    switchboard()
    battery()
    write_parts(Path.cwd()/"src/tycoon/art/power.generated.ts","tools/blender/power.py")
