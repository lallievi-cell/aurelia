"""B10 · Cherry enamel espresso bar and pastry service.
Run blender -b --factory-startup -t 2 -P tools/blender/coffee.py.
"""
from pathlib import Path
from math import cos, sin, pi
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from leisure import box, contour, turn
from atelier_parts import badge, bake, colors, write_parts

colors.update(red="c22732", plum="751e32", rust="613327", orange="b66739",
              gold="e69c48", yellow="ffcb64", cream="ffebbd", white="fff8ed",
              petrol="234454", teal="13857b", mint="73d9a8", aqua="54bcb5")


def bar():
    # The repeated fan mouldings and fluted feet are visible from either aisle.
    contour(0,0,0,[(.128,1.386,.708,.15,"rust"),(.218,1.492,.774,.156,"plum"),
                  (.239,1.501,.774,.151,"gold"),(.668,1.501,.774,.151,"red"),
                  (.695,1.526,.803,.157,"gold"),(.745,1.503,.785,.145,"plum")])
    for s in (-1,1):
        box("rust",.408,.318,.041,0,.457,.391*s,.018)
        box("gold",.351,.271,.024,0,.457,.409*s,.009)
        for x in (-.413,.413):
            box("plum",.383,.38,.034,x,.456,.391*s,.013)
            for i in range(-2,3):
                h=.311-.061*abs(i)
                box("gold" if i%2==0 else "cream",.036,h,.016,
                    x+.062*i,.454,.415*s).rotation_euler.y=-i*.108
            box("rust",.258,.032,.024,x,.293,.414*s)
        for y in (.324,.581):
            box("gold",.024,.027,.441,.755*s,y,0,.009)
        # Porcelain cup and rising steam, framed on both ends of the bar.
        for r,pos,c in ((.126,.747,"plum"),(.111,.752,"gold"),(.098,.757,"petrol")):
            turn(s*pos,.452,0,[(r,0,c),(r,.005,c)],12).rotation_euler.y=s*pi/2
        cup=turn(s*.763,.409,0,[(.039,0,"cream"),(.062,.057,"white")])
        cup.scale.x=.08
        box("cream",.007,.009,.128,.763*s,.402,0)
        for i in (-1,0,1):
            box("yellow",.006,.052-.01*abs(i),.013,.763*s,.508,i*.03).rotation_euler.x=.27
    contour(0,0,0,[(.702,1.491,.827,.134,"rust"),(.731,1.596,.972,.169,"orange"),
                   (.778,1.609,.973,.163,"gold"),(.796,1.605,.968,.163,"white"),
                   (.826,1.551,.93,.153,"cream")])


def cup(x,y,z,latte):
    turn(x,y,z,[(.078,0,"cream"),(.127,.017,"white"),(.124,.026,"gold"),(.07,.015,"white"),
                (.06,.016,"cream"),(.059,.034,"cream"),(.086,.054,"white"),(.099,.127,"white"),
                (.095,.138,"gold"),(.083,.138,"white"),(.08,.127,"orange" if latte else "rust")])
    handle=[(.085+.056*cos(i*pi/10),.043*sin(i*pi/10)) for i in range(-5,6)]
    handle.extend((.085+.034*cos(i*pi/10),.022*sin(i*pi/10)) for i in range(5,-6,-1))
    badge("Manico",handle,"white",.022,x,y+.086,z)
    if latte:
        for i in range(3):
            box("cream",.092-.017*i,.006,.014,x,y+.129,z+.029*(i-1)).rotation_euler.z=.16
    else:
        turn(x,y+.127,z,[(.072,0,"orange"),(.065,.003,"orange"),(.046,.004,"rust")])


def espresso():
    bar()
    # Copper rails on the drip well. The group heads slide directly over the cups.
    contour(0,0,.01,[(.826,1.31,.739,.146,"plum"),(.86,1.322,.751,.146,"red"),
                      (.892,1.268,.712,.129,"gold")])
    box("ink",.922,.033,.362,0,.894,.186,.012)
    for i in range(-9,10):
        box("steel",.019,.008,.28,i*.046,.911,.189)
    contour(0,0,-.213,[(.873,1.23,.351,.135,"plum"),(1.34,1.293,.381,.139,"red")])
    box("petrol",.967,.317,.045,0,1.062,-.026,.018)
    for s in (-1,1):
        x=.23*s
        cup(x,.916,.19,s<0)
        # Knurled steam valves with ridged porcelain handles.
        turn(s*.527,.89,.073,[(.079,0,"orange"),(.084,.043,"gold"),(.041,.075,"cream"),
                             (.041,.261,"white"),(.081,.282,"yellow"),(.081,.324,"gold")])
        turn(s*.531,1.086,.072,[(.031,0,"orange"),(.033,.087,"yellow"),
                    (.061,.101,"rust"),(.063,.151,"plum"),(.047,.172,"red")]).rotation_euler.x=pi/2
        # Horizontal louvres on the reverse boiler casing.
        for j in range(4):
            box("plum",.296,.027,.033,.373*s,.949+.059*j,-.396)
    contour(0,0,-.015,[(1.187,1.205,.639,.161,"ink"),(1.225,1.36,.706,.157,"gold"),
                        (1.266,1.382,.711,.155,"cream"),(1.402,1.382,.711,.155,"red"),
                        (1.439,1.338,.676,.139,"plum"),(1.454,1.261,.592,.091,"yellow")])
    # Porcelain racing stripes on the two outer flanks of the boiler.
    for sign in (-1,1):
        for j in range(3):
            box("cream" if j==1 else "gold",.019,.022,.376-.065*j,
                sign*.69,1.37-.036*j,-.012)
    # Boiler dial, illuminated buttons on each side and a brass crest on the back.
    turn(0,1.325,.323,[(.123,0,"orange"),(.122,.032,"gold"),(.105,.044,"cream"),
                       (.084,.047,"white")],16).rotation_euler.x=pi/2
    box("plum",.022,.094,.013,-.009,1.344,.379).rotation_euler.y=-.55
    for s in (-1,1):
        for i,c in enumerate(["cream","mint","yellow"]):
            turn(s*(.226+.117*i),1.324,.327,[(.047,0,"rust"),(.041,.033,c)],10).rotation_euler.x=pi/2
    turn(0,1.257,-.382,[(.154,-.02,"rust"),(.147,.044,"gold"),(.122,.051,"cream")],16).rotation_euler.x=-pi/2
    for s in (-1,1):
        bean=turn(.032*s,1.259+.019*s,-.435,[(.04,0,"rust"),(.031,.01,"orange")])
        bean.rotation_euler=(pi/-2,.13,.47)
        bean.scale.y=1.72
    # Inverted cups on the warming shelf reach the original 1.61 m silhouette.
    for i in range(-2,3):
        x=.196*i
        turn(x,1.454,-.033,[(.086,0,"cream"),(.088,.032,"gold"),(.072,.103,"teal" if i%2 else "white"),
                             (.069,.114,"yellow"),(.064,.132,"teal" if i%2 else "white"),
                             (.047,.135,"white"),(.046,.156,"cream")],10)
    bake("espressoBody")

    for s in (-1,1):
        turn(s*.23,0,0,[(.027,0,"rust"),(.029,.032,"gold"),(.09,.044,"orange"),
                      (.108,.078,"gold"),(.108,.105,"orange"),(.058,.109,"steel"),
                      (.058,.194,"steel")])
        box("rust",.154,.039,.058,s*.341,.076,.008,.013)
    bake("espressoHead")


def quick():
    bar()
    # Slotted tracks and a raised stop channel for the service tray.
    box("plum",.897,.013,.674,-.23,.829,.047,.004)
    for s in (-1,1):
        box("gold",.047,.023,.673,-.23+.334*s,.845,.047,.008)
    # A slim pastry stand. Two rows of iced tartlets face the opposite aisles.
    for x in (-.655,.194):
        turn(x,.822,-.346,[(.057,0,"plum"),(.054,.068,"red"),(.025,.079,"yellow"),
                          (.025,.307,"gold"),(.044,.334,"yellow")])
    # Rolled cherry-and-cream cake stand with a scalloped skirt.
    for j in range(-4,5):
        badge("Frangia",[(-.051,.025),(-.051,-.017),(-.028,-.043),(.028,-.043),
                         (.051,-.017),(.051,.025)],"cream" if j%2 else "red",
              .198,-.23+.102*j,1.087,-.34)
    box("plum",.943,.043,.194,-.23,1.114,-.34,.017)
    box("cream",.91,.039,.19,-.23,1.143,-.34,.015)
    for i,c in enumerate(["orange","red","teal","red"]):
        x=-.543+.209*i
        turn(x,1.163,-.344,[(.061,0,"rust"),(.087,.054,"gold"),(.083,.07,c),
                            (.061,.098,"white"),(.034,.12,"cream"),(.026,.144,"red")],10)
    # Cherry till with a brass foot and a large contactless pad.
    contour(.468,0,.023,[(.826,.441,.547,.081,"plum"),(.875,.443,.54,.085,"red"),
                         (.933,.399,.52,.081,"gold")])
    box("red",.346,.291,.124,.47,1.061,-.133,.043)
    box("plum",.456,.293,.092,.47,1.168,-.113,.036)
    box("mint",.369,.202,.036,.47,1.17,-.053,.014)
    # Raised paper slip at the till. Keep it below the display surround.
    box("rust",.196,.024,.021,.47,1.063,.01)
    slip=box("white",.159,.013,.141,.47,1.035,.069)
    slip.rotation_euler.x=.37
    for i in range(-1,2):
        box("plum",.112 if i<1 else .056,.005,.009,.47,1.044-.011*i,.072+.028*i).rotation_euler.x=.37
    for i in range(3):
        box("petrol",.037,.04+.037*i,.011,.381+i*.091,1.125+.018*i,-.029)
    box("gold",.341,.14,.016,.47,1.172,-.164,.007)
    for i in (-1,0,1):
        for j in (-1,0,1):
            box("red" if i==j==1 else "cream",.071,.029,.054,.47+.094*i,.947,.13+.074*j,.012)
    bake("quickCounter")

    contour(0,0,0,[(0,.826,.403,.073,"plum"),(.019,.861,.409,.071,"red"),
                   (.048,.851,.399,.063,"gold"),(.049,.809,.352,.06,"white")])
    for s in (-1,1):
        cup(.265*s,.049,-.009,s>0)
    # Brioche with a toasted centre and two curled tips on a red saucer.
    turn(0,.049,0,[(.079,0,"red"),(.121,.024,"red"),(.099,.028,"cream")],12)
    for s in (-1,1):
        ob=turn(.069*s,.074,.022,[(.038,0,"orange"),(.044,.035,"gold"),(.021,.051,"cream")],10)
        ob.scale.y=1.54
        ob.rotation_euler.z=.491*s
    box("orange",.127,.074,.105,0,.112,-.022,.036)
    box("gold",.087,.086,.117,0,.117,-.027,.039)
    bake("serviceTray")


if __name__=="__main__":
    espresso()
    quick()
    write_parts(Path.cwd()/"src/tycoon/art/coffee.generated.ts","tools/blender/coffee.py")
