"""Officina delle idee. Two display pistons and a mechanical quote meter."""
from pathlib import Path
import math
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import bake, badge, bands, block, write_parts


def box(color,w,h,d,x,y,z,b=.012):
    return block("Scocca",color,(w,h,d),(x,y,z),b if b>=.019 else 0)


def cylinder(x,z,rows,n=20):
    obj=bands("Tornitura",rows,n)
    obj.location=(x,-z,0)


def circle(radius,n=20):
    return [(radius*math.cos(math.tau*i/n),radius*math.sin(math.tau*i/n)) for i in range(n)]


def table():
    box("petrol",1.58,.476,.938,0,.378,0,.067)
    for s in [-1,1]:
        box("ink",1.436,.336,.042,0,.364,s*.462,.018)
        for side in [-1,1]:
            x=side*.473
            box("teal" if side<0 else "gold",.458,.263,.051,x,.365,s*.492,.02)
            box("ink",.238,.052,.022,x,.408,s*.52,.009)
            for dx in [-.087,0,.087]:
                box("sea",.048,.033,.016,x+dx,.306,s*.524,.006)
        for z in [-.235,-.083,.069,.221]:
            box("aqua",.026,.156,.085,s*.789,.37,z,.008)
    box("ink",1.626,.141,1.103,0,.629,0,.042)
    box("cream",1.639,.092,1.133,0,.723,0,.028)
    box("petrol",1.569,.044,1.048,0,.783,0,.017)
    for j in range(17):
        box("white" if j%4 else "yellow",.028,.01,.111 if j%4==0 else .058,
            .086*(j-8),.809,.446,0)
    # A pencil and a folded ruler across the back apron.
    for x,w,c in [(-.62,.132,"red"),(-.511,.079,"steel"),(.049,1.041,"yellow"),(.623,.105,"cream"),(.699,.046,"ink")]:
        box(c,w,.075,.078,x,.843,-.429,.011)
    for s in [-1,1]:
        x=s*.375
        cylinder(x,-.018,[(.319,.802,"ink"),(.334,.839,"ink"),(.334,.889,"ink"),
                          (.312,.908,"steel"),(.256,.908,"frost"),(.233,.918,"sea")])
        cylinder(x,-.018,[(.126,.905,"navy"),(.126,1.073,"steel"),(.107,1.083,"cream")])
    bake("ideaTable")
    for s,key,shade,trim in [(-1,"frugalModel","teal","mint"),(1,"swiftModel","gold","yellow")]:
        cylinder(0,0,[(.231,0,"ink"),(.248,.025,"petrol"),(.248,.074,shade),
                       (.226,.1,trim),(.171,.106,"cream"),(.166,.128,"sea"),
                       (.159,.212,shade),(.146,.246,trim),(.121,.273,trim),(.084,.293,trim),
                       (.046,.299,"cream")])
        if s<0:
            # Raised coin on the frugal design.
            for j,(r,c) in enumerate([(.111,"ink"),(.093,"yellow"),(.065,"gold")]):
                badge("Gettone",circle(r,16),c,.021,0,.143,.163+j*.019)
            box("cream",.031,.076,.012,0,.143,.214,.005)
        else:
            badge("Saetta", [(-.086,.0),(-.012,.12),(.063,.12),(.009,.014)],"cream",.021,0,.145,.173)
            badge("Saetta", [(-.038,-.121),(-.005,-.004),(.082,.029)],"cream",.021,0,.145,.173)
        bake(key)


def sector(name,r,low,high,x,y,z,d,c):
    rim=[(r*math.cos(low+(high-low)*i/28),r*math.sin(low+(high-low)*i/28)) for i in range(29)]
    badge(name,[(0,0)]+rim,c,d,x,y,z)


def comparator():
    box("sea",1.398,.585,.908,0,.418,0,.055)
    box("ink",1.447,.146,.981,0,.689,0,.04)
    box("cream",1.43,.107,.975,0,.793,0,.034)
    for s in [-1,1]:
        box("ink",1.292,.344,.052,0,.399,s*.449,.021)
        for side in [-1,1]:
            box("teal" if side<0 else "gold",.362,.231,.034,side*.389,.403,s*.483,.016)
            for j in range(3):
                box("ink",.202,.028,.017,side*.389,.341+.063*j,s*.503,0)
        box("aqua",.042,.307,.69,s*.697,.4,0,.018)
        box("petrol",.038,.21,.56,s*.715,.4,0,.009)
        for j in range(4):
            box("cream",.021,.096,.043,s*.735,.4,(j-1.5)*.11,.005)
    # An oversized fan dial. Both sides work when the player turns the desk.
    y=1.114
    sector("Arco",.69,0,math.pi,0,y,-.089,.451,"ink")
    box("ink",1.38,.276,.451,0,.986,-.089,.014)
    for face in [-1,1]:
        for r,z,c in [(.65,.231,"teal"),(.586,.245,"cream"),(.534,.257,"petrol")]:
            sector("Cadrante",r,0,math.pi,0,y,-.089+face*z,.017,c)
        for i in range(11):
            a=.21+i*(math.pi-.42)/10
            c="cream" if i==5 else "yellow" if i<5 else "mint"
            scale=.136 if i%2==0 else .078
            obj=box(c,scale,.039,.013,.413*math.cos(a),y+.413*math.sin(a),-.089+face*.274,0)
            obj.rotation_euler.y=-a
        for s in [-1,1]:
            badge("Alternativa",circle(.083), "gold" if s==1 else "mint",.016,s*.217,y+.139,-.089+face*.272)
        box("ivory",1.24,.185,.021,0,1.024,-.089+face*.243,.009)
        box("sea",1.145,.07,.022,0,1.025,-.089+face*.267,.009)
    for side in [-1,1]:
        cylinder(.464*side,.317,[(.134,.846,"ink"),(.134,.87,"navy"),(.122,.894,"ink"),
                                 (.114,.924,"gold" if side>0 else "aqua")])
    box("ink",.504,.061,.18,0,.868,.341,.018)
    bake("comparisonDial")
    for face in [-1,1]:
        z=-.089+face*.302
        box("rust",.093,.218,.026,0,1.021,z,.012)
        badge("Cursore",[(-.091,.028),(.091,.028),(0,.212)],"orange",.016,0,1.008,z+face*.026)
        badge("Rivetto",circle(.037,12),"white",.012,0,.981,z+face*.026)
    bake("costPointer")


if __name__=="__main__":
    table()
    comparator()
    write_parts(Path.cwd()/"src/tycoon/art/prototype.generated.ts","tools/blender/prototype.py")
