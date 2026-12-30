"""B12 · Six enamel badges for the original wings, Blender 4.3."""
from math import cos, sin, pi
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import colors, materials, block, badge, bake, parts, write_parts

colors.update(cedar="692921",marine="083d45",malachite="046459",cobalt="203965",
              lagoon="16d8c6",lime="ace456",mandarin="ff8129",lemon="ffc24d",
              shell="fff8dd",wave="45ceff",slate="23374e",leaf="124f36")
for c in colors.keys()-materials.keys():
    materials[c]=bpy.data.materials.new(c)


def disc(x,y,r,z,c,n=16):
    badge("Smalto",[(r*cos(2*pi*i/n),r*sin(2*pi*i/n)) for i in range(n)],c,.004,x,y,z)


def stroke(x1,y1,x2,y2,w,z,c):
    dx,dy=x2-x1,y2-y1
    k=w*.5/(dx*dx+dy*dy)**.5
    a,b=-dy*k,dx*k
    badge("Filetto",[(x1-a,y1-b),(x2-a,y2-b),(x2+a,y2+b),(x1+a,y1+b)],c,.004,0,0,z)


def frame(c,accent):
    # The shoulders reach into the window frame. The face is independent of pane length.
    badge("Ali",[(-.35,0),(-.24,-.104),(.24,-.104),(.35,0),(.24,.104),(-.24,.104)],
          c,.020,0,0,.008)
    for d in (-1,1):
        for j in (-1,0,1):
            stroke(d*.188,j*.049,d*(.294-.045*abs(j)),j*.049,.022,.021,accent)
    disc(0,0,.221,.021,accent,20)
    disc(0,0,.196,.026,c,20)


def sunrise():
    frame("marine","lemon")
    for j in range(7):
        a=j*pi/6
        stroke(.11*cos(a),.11*sin(a)-.024,.164*cos(a),.164*sin(a)-.024,.021,.031,"shell")
    disc(0,-.024,.086,.031,"lemon")
    for i,w in enumerate([.289,.232,.149]):
        block("Riflesso","lagoon" if i!=1 else "shell",(w,.023,.005),(0,-.064-.036*i,.038))
    bake("riviera")


def flask():
    frame("malachite","lagoon")
    badge("Vetro",[(-.146,-.121),(.146,-.121),(.039,.046),(-.039,.046)],"shell",.006,0,0,.032)
    block("Collo","shell",(.078,.102,.006),(0,.084,.032))
    block("Bordo","lemon",(.134,.035,.005),(0,.136,.039))
    badge("Liquido",[(-.092,-.088),(.091,-.088),(.044,-.02),(-.044,-.02)],"lagoon",.004,0,0,.039)
    disc(-.025,-.054,.015,.044,"marine",8)
    disc(.094,.082,.026,.034,"lemon",8)
    bake("pilotFlask")


def lens():
    frame("cobalt","wave")
    stroke(.026,-.036,.123,-.13,.061,.031,"lemon")
    disc(-.032,.034,.125,.033,"shell")
    disc(-.032,.034,.093,.037,"cobalt")
    stroke(-.094,.039,-.049,-.006,.032,.042,"lagoon")
    stroke(-.057,-.009,.025,.075,.032,.042,"lagoon")
    bake("qcLens")


def cog():
    frame("slate","mandarin")
    for i in range(8):
        a=i*pi/4
        stroke(.103*cos(a),.103*sin(a),.159*cos(a),.159*sin(a),.063,.031,"shell")
    disc(0,0,.123,.035,"shell")
    disc(0,0,.074,.039,"slate")
    disc(0,0,.043,.043,"mandarin",8)
    bake("plantWheel")


def sparks():
    frame("leaf","lime")
    for x,y,c in [(-.107,-.048,"lagoon"),(.116,-.053,"shell"),(.002,.121,"lemon")]:
        stroke(0,.002,x,y,.028,.032,"shell")
        disc(x,y,.044,.036,c,10)
    disc(0,0,.051,.041,"shell",10)
    bake("studyCluster")


def parcel():
    # The depot has solid walls. A single plate sits to the side of each notice board.
    block("Supporto","slate",(.5,.485,.024),(0,0,.012),.009)
    block("Filo","lemon",(.459,.441,.007),(0,0,.028))
    block("Fondo","slate",(.421,.406,.006),(0,0,.035))
    badge("Collo",[(-.165,.083),(0,.016),(.165,.083),(0,.156)],"shell",.006,0,0,.041)
    badge("Lato",[(-.166,.06),(-.166,-.077),(-.012,-.151),(-.012,-.005)],"lemon",.006,0,0,.041)
    badge("Lato",[(.012,-.151),(.166,-.077),(.166,.06),(.012,-.005)],"mandarin",.006,0,0,.041)
    stroke(-.073,.107,.079,.045,.033,.047,"cedar")
    bake("depotBox")


def enamel(part):
    # The backing is mounted flush. Retain the frame's thickness, but print
    # the small enamel details on its front, without hidden sides and backs.
    xyz, indices, paint = [], [], []
    points = {}
    for i, tint in enumerate(part["paint"]):
        tri = part["index"][3*i:3*i+3]
        a,b,c = [part["xyz"][3*j:3*j+3] for j in tri]
        facing = (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if facing<0 or (not facing and max(v[2] for v in (a,b,c))-min(v[2] for v in (a,b,c))<12):
            continue
        for v in (a,b,c):
            # Preserve the frame's hard side edges and share coplanar corners.
            key = (*v, tint, i if not facing else -1)
            if key not in points:
                points[key] = len(xyz)//3
                xyz.extend(v)
            indices.append(points[key])
        paint.append(tint)
    part.update(xyz=xyz,index=indices,paint=paint)


if __name__=="__main__":
    sunrise()
    flask()
    lens()
    cog()
    sparks()
    parcel()
    for data in parts.values():
        enamel(data)
    write_parts(Path(__file__).resolve().parents[2]/"src/tycoon/art/foundingBadges.generated.ts","tools/blender/founding_badges.py")
