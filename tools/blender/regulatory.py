"""B8 · An archive of tabbed folios and a hand-operated patent seal.
Run from the root with blender -b --factory-startup -P tools/blender/regulatory.py.
"""
from pathlib import Path
from math import pi, sin, cos, tau
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, write_parts

colors.update(navy="113a59", blue="285a7a", rust="89422b", red="d53e37",
              orange="be7441", gold="f7ae4c", lilac="8baac1")


def piece(c,w,h,d,x,y,z,b=0):
    return block("Intarsio",c,(w,h,d),(x,y,z),min(b,.41*min(w,h,d)))


def lathe(rings,x,y,z,n=16,axis="y"):
    part=bands("Tornitura",rings,n)
    part.location=x,-z,y
    if axis=="x":
        part.rotation_euler.y=pi/2
    if axis=="-z":
        part.rotation_euler.x=-pi/2


def seal(x,y,z,r):
    # A scalloped medallion and two pennants. Faces the outer desk or archive.
    for s in (-1,1):
        ribbon=[(s*a*r,b*r) for a,b in [(.05,-.4),(.45,-1.62),(.63,-1.26),
                                          (.99,-1.44),(.56,-.39)]]
        badge("Nastro",ribbon if s>0 else ribbon[::-1],"red",.014,x,y,z)
    ring=[(cos(tau*i/28)*r*(.89 if i%2 else 1),sin(tau*i/28)*r*(.89 if i%2 else 1)) for i in range(28)]
    badge("Sigillo",ring,"yellow",.018,x,y,z-.015)
    lathe([(.74*r,0,"rust"),(.74*r,.012,"orange"),(.62*r,.02,"gold")],x,y,z-.024,16,"-z")
    star=[(cos(pi/2+tau*i/10)*r*(.22 if i%2 else .53),sin(pi/2+tau*i/10)*r*(.22 if i%2 else .53)) for i in range(10)]
    badge("Stella",star,"white",.012,x,y,z-.05)


def stand():
    piece("navy",1.48,.28,.929,0,.28,0,.052)
    piece("gold",1.55,.064,.963,0,.428,0,.025)
    for s in (-1,1):
        piece("ink",.364,.247,.043,0,.277,.476*s,.018)
        for x in (-.446,.446):
            piece("blue",.412,.18,.022,x,.282,.47*s,.011)
            piece("gold",.03,.14,.026,x-.15,.282,.477*s)
            piece("gold",.03,.14,.026,x+.15,.282,.477*s)
        piece("orange",.034,.137,.66,s*.742,.283,0,.015)


def handle(x,y,z):
    piece("rust",.284,.128,.018,x,y,z,.008)
    piece("gold",.23,.092,.032,x,y,z+.016,.011)
    piece("white",.169,.05,.01,x,y+.012,z+.034)
    piece("ink",.091,.011,.008,x,y+.012,z+.04)
    piece("yellow",.129,.033,.062,x,y-.038,z+.046,.016)


def archive():
    stand()
    piece("ink",1.438,.884,.717,0,.889,-.067,.037)
    piece("blue",1.247,.74,.039,0,.898,-.434,.017)
    # Large embossed certificate on the public-facing back.
    piece("orange",1.06,.617,.022,0,.92,-.461,.011)
    piece("cream",.984,.543,.019,0,.92,-.478,.008)
    seal(-.251,.96,-.497,.134)
    for i,w in enumerate((.479,.341,.413,.27)):
        piece("navy" if i==0 else "orange",w,.041,.013,.124,.92+.09*(1.5-i),-.495)
    for s in (-1,1):
        piece("navy",.148,.876,.851,s*.682,.9,-.027,.049)
        piece("orange",.071,.823,.835,s*.752,.917,-.021,.031)
        piece("gold",.054,.763,.046,s*.695,.908,.399,.018)
        # Small brass catalog index windows on both outer faces.
        piece("rust",.018,.502,.49,s*.794,.876,-.034,.009)
        piece("gold",.013,.172,.34,s*.806,1.001,-.034,.006)
        piece("cream",.012,.094,.247,s*.816,1.001,-.034,.005)
        piece("navy",.009,.03,.127,s*.82,1.001,-.034)
        for y in (.728,.826):
            piece("orange",.02,.049,.34,s*.808,y,-.034,.01)
        for y in (.524,1.23):
            piece("yellow",.034,.037,.83,s*.782,y,-.021,.008)
    piece("orange",1.26,.072,.804,0,.795,-.016,.016)
    piece("gold",1.271,.03,.021,0,.80,.396)
    piece("blue",.586,.24,.135,-.304,.607,.262,.031)
    handle(-.304,.61,.337)
    # Individual leather spines. Every file has a title band and pull hole.
    for i,c in enumerate(["red","orange","gold","cream","teal","sky","blue"]):
        x=(i-3)*.164
        h=(.391,.355,.39,.33,.41,.388,.427)[i]
        piece(c,.153,h,.649,x,.826+h/2,-.019,.018)
        piece("white" if i!=3 else "yellow",.101,.106,.017,x,.826+h-.088,.31,.007)
        piece("ink",.059,.02,.016,x,.826+h-.075,.32)
        piece("navy",.049,.054,.021,x,.915,.311,.01)
    piece("navy",1.612,.133,.986,0,1.338,-.014,.055)
    piece("yellow",1.562,.037,.967,0,1.295,-.014,.016)
    piece("orange",1.466,.043,.818,0,1.391,-.014,.019)
    for d in (-1,1):
        piece("gold",1.293,.004,.025,0,1.414,d*.307-.014)
        piece("gold",.025,.004,.638,d*.646,1.414,-.014)
    bake("dossierBody")

    # Travel is towards the user and includes paper, pull and label holder.
    piece("rust",.575,.066,.401,0,-.076,-.208,.023)
    for i,c in enumerate(["yellow","mint","white"]):
        piece(c,.479,.03,.348,-.012+.011*i,-.028+.031*i,-.211)
    piece("blue",.586,.24,.075,0,0,-.036,.027)
    handle(0,.003,0)
    bake("dossierDrawer",(.304,.607,.327))

    # Additional folios at level two.
    for i,c in enumerate(["teal","red"]):
        x=(-.335,.335)[i]
        piece(c,.623,.136,.716,x,1.461,-.006,.032)
        piece("cream",.512,.083,.719,x,1.463,-.006,.012)
        piece("gold",.174,.036,.734,x,1.465,-.006,.015)
    piece("navy",1.516,.066,.838,0,1.555,-.013,.028)
    bake("dossierTray")

    # Brass crest over a pair of fluted brass rails at level three.
    for z in (-.308,.308):
        for x in (-.637,0,.637):
            piece("orange",.062,.172,.074,x,1.662,z,.018)
        piece("gold",1.422,.071,.082,0,1.731,z,.034)
    piece("red",.564,.176,.262,0,1.667,-.019,.062)
    piece("cream",.396,.058,.274,0,1.665,-.019,.025)
    bake("dossierCrown")


def desk():
    stand()
    piece("rust",1.392,.138,.81,0,.491,0,.041)
    for x in (-.329,.329):
        piece("orange",.619,.095,.044,x,.5,.415,.012)
        piece("yellow",.213,.037,.085,x,.503,.447,.016)
    piece("orange",1.614,.114,.988,0,.603,0,.044)
    piece("navy",1.52,.04,.914,0,.663,0,.017)
    # Lit blotter holding an unrolled document and two brass spindles.
    x=.296
    piece("gold",.697,.036,.64,x,.693,.039,.019)
    piece("ivory",.615,.021,.598,x,.714,.039)
    for z in (-.233,.312):
        lathe([(.052,-.367,"gold"),(.052,-.337,"yellow"),(.029,-.328,"gold"),
               (.029,-.299,"rust"),(.063,-.298,"cream"),(.063,.298,"white"),
               (.029,.299,"rust"),(.029,.328,"gold"),(.052,.337,"yellow"),
               (.052,.367,"gold")],x,.755,z,12,"x")
    for j,w in enumerate([.267,.192,.375]):
        piece("navy",w,.009,.025,x-.218+w/2,.726,-.092+j*.068)
    piece("red",.083,.011,.156,x+.162,.728,.146)
    lathe([(.093,0,"rust"),(.093,.025,"red"),(.079,.037,"gold")],x+.162,.734,.12)
    # Central wax seal base with turned feet, stamp moves independently.
    lathe([(.281,.673,"rust"),(.293,.72,"navy"),(.288,.751,"gold"),
           (.232,.775,"orange"),(.223,.785,"ink")],-.39,0,.146,20)
    piece("cream",.33,.012,.279,-.388,.79,.146,.006)
    lathe([(.089,0,"red"),(.101,.014,"red"),(.067,.029,"red")],-.39,.796,.146)
    # Fixed brass press guide and the moving collar behind the handle.
    lathe([(.099,.677,"navy"),(.105,.914,"navy"),(.103,.95,"gold"),
           (.055,.95,"gold"),(.055,1.073,"cream"),(.061,1.105,"gold")],-.39,0,-.106)
    # Upright framed grant on the reverse side above the low desk.
    piece("navy",.744,.419,.089,-.278,.869,-.358,.041)
    piece("gold",.779,.048,.138,-.278,.693,-.358,.015)
    piece("orange",.694,.37,.025,-.278,.876,-.41,.012)
    piece("cream",.623,.316,.012,-.278,.876,-.43,.004)
    seal(-.433,.908,-.445,.096)
    for j,w in enumerate([.244,.178,.192]):
        piece("navy",w,.022,.012,-.159,.933-j*.061,-.447)
    for i,c in enumerate(["teal","gold","red"]):
        piece(c,.179,.26+.042*i,.015,-.493+.206*i,.828+.021*i,-.309,.006)
        piece("white",.11,.073,.015,-.493+.206*i,.869+.042*i,-.296)
    bake("patentBody",(2,0,0))

    # Spring-loaded wooden stamp with a mushroom cap.
    lathe([(.162,0,"red"),(.166,.035,"red"),(.189,.044,"gold"),
           (.189,.074,"yellow"),(.101,.095,"orange"),(.064,.12,"navy"),
           (.064,.148,"rust"),(.081,.163,"orange"),(.132,.195,"red"),
           (.147,.229,"red"),(.125,.266,"red"),(.079,.287,"orange"),
           (.055,.293,"yellow")],0,0,0,18)
    piece("gold",.103,.054,.299,0,.129,-.152,.018)
    lathe([(.086,.08,"navy"),(.086,.167,"gold"),(.07,.181,"yellow")],0,0,-.252,12)
    bake("patentStamp",(1.61,.919,.146))


if __name__=="__main__":
    archive()
    desk()
    write_parts(Path.cwd()/"src/tycoon/art/regulatory.generated.ts","tools/blender/regulatory.py")
