"""Acque · twin lagoon bottles and a copper-arched fountain."""
import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, materials, solid, write_parts

for key, value in dict(porcelain="e7f8f6", lagoon="448ff5", pool="24dae0",
                       surf="9bf8ff", ocean="144586", deep="183a58",
                       copper="cf5626", coral="fd6342", cocoa="823a3b",
                       apricot="ff9b48", glass="2280b6", tide="2e648f", honey="ffde8a").items():
    colors[key] = value
    mat = bpy.data.materials.new(key)
    mat.diffuse_color = [pow(int(value[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials[key] = mat


def turn(name, profile, x, y=0, z=0, sides=18, face=False):
    obj = bands(name, profile, sides)
    obj.location = x, -z, y
    if face:
        obj.rotation_euler.x = math.pi/2
    return obj


def dock(body, trim):
    block("Zoccolo", body, (1.51,.273,.938), (0,.271,0), .075)
    block("Vassoio", trim, (1.6,.105,1.005), (0,.439,0), .045)
    block("Battuta", body, (1.504,.061,.936), (0,.49,0), .028)
    for s in (-1,1):
        block("Stato", trim, (.36,.264,.063), (0,.289,s*.47), .03)
        for x in (-.446,.446):
            block("Cornice", trim, (.388,.15,.06), (x,.289,s*.466), .026)
            block("Guida", "ink", (.314,.103,.031), (x,.289,s*.495), .014)


def arch(left, right, y0, y1, top, bend, radius, body, glint):
    # Circular elbows and a continuous stripe of light on the upper edge.
    path = [(left,y0,0)]
    for x,start in [(left+bend,0), (right-bend,5)]:
        for i in range(start,start+6):
            a = math.pi*i/10
            path.append((x-bend*math.cos(a),top-bend+bend*math.sin(a),a))
    path.append((right,y1,math.pi))
    verts,faces,shades = [],[],[]
    n = 12
    for i,(x,y,a) in enumerate(path):
        for j in range(n):
            angle = math.tau*j/n
            r = radius*math.cos(angle)
            verts.append((x+r*math.cos(a),y-r*math.sin(a),-radius*math.sin(angle)))
            if i:
                u,v = (i-1)*n+j,(i-1)*n+(j+1)%n
                faces.append((u,v,v+n,u+n))
                shades.append(glint if j in (5,6) else body)
    solid("Arco",verts,faces,shades)


def drop(x, y, z, radius, trim, tint):
    # Through-coloured enamel faces in both directions.
    turn("Castone",[(r*radius,h,c) for r,h,c in [
        (.84,-.05,"deep"),(1,-.027,trim),(1,.027,trim),(.84,.05,trim)]],
        x,y,z,20,True)
    turn("Smalto",[(radius*.8,-.055,"deep"),(radius*.8,.055,"deep")],x,y,z,20,True)
    points = [(-.42,.02),(-.49,-.18),(-.434,-.39),(-.28,-.55),(0,-.624),
              (.28,-.55),(.434,-.39),(.49,-.18),(.42,.02),(0,.68)]
    badge("Goccia",[(radius*u,radius*v) for u,v in points],tint,.12,x,y,z)
    turn("Riflesso",[(radius*.125,-.064,"white"),(radius*.125,.064,"white")],
         x-radius*.225,y-radius*.215,z,8,True)


def glints(x, r, high, shade):
    # Short rounded streaks on the inside of the glass, covered as water rises.
    for side in (-1,1):
        for j,length,width in [(-2,.162,.038), (-1,.084,.013), (4,.11,.022)]:
            a = math.tau*j/24
            pts = [(-width/2,-length), (width/2,-length), (width,-length+.012),
                   (width,-.008), (-width,-.008), (-width,-length+.012)]
            verts = [(x+side*(r*math.sin(a)+u*math.cos(a)),high+v,
                      side*(r*math.cos(a)-u*math.sin(a))) for u,v in pts]
            solid("Riflesso",verts,[tuple(range(len(verts)))],[shade])


def water(prefix, x, r, level, floor, offset, hot):
    # Raised foam follows the crest around the glass. The lower edge slides
    # inside the foot of the bottle so the surface can move without scaling.
    verts,faces,shades = [],[],[]
    n = 24
    rings = [(r,floor,0,"lagoon"),(r,level-.046,1,"lagoon" if hot else "pool"),
             (r+.007,level-.026,1,"surf"),(r+.007,level,1,"white"),
             (r-.024,level,1,"surf")]
    for i,(radius,h,f,c) in enumerate(rings):
        for j in range(n):
            a = math.tau*j/n
            wave = .043*math.sin(4*a+.6) + .008*math.cos(2*a)
            verts.append((x+radius*math.cos(a),h+f*wave,-radius*math.sin(a)))
            if i:
                u,v = (i-1)*n+j,(i-1)*n+(j+1)%n
                faces.append((u,v,v+n,u+n))
                shades.append(c)
    solid("Onda",verts,faces,shades)
    bake(prefix+"Wave",(offset,0,0))

    # Small unequal, faceted pearls with a baked highlight. Space them around
    # the whole circumference so the moving water reads from every camera.
    for i in range(10):
        a = math.tau*i/10 + .24
        size = [.045,.031,.04,.054,.024][i%5]
        h = level + [.07,-.044,.096,-.012,.11][i%5]
        px,pz = x+(r-.012)*math.cos(a),-(r-.012)*math.sin(a)
        turn("Bolla",[(size*width,size*dy,c) for width,dy,c in [
            (.51,-.85,"lagoon"),(.98,-.25,"surf"),(.91,.42,"porcelain"),(.42,.89,"white")]],
            px,h,pz,8)
    bake(prefix+"Bubbles",(offset,0,0))


def twins():
    dock("deep","aqua")
    x,small = -.309,.398
    turn("Bottiglia",[
        (.334,.5,"deep"),(.382,.529,"teal"),(.387,.588,"porcelain"),
        (.364,.642,"porcelain"),(.331,.652,"deep"),(.331,1.082,"ocean"),
        (.375,1.093,"deep"),(.393,1.123,"aqua"),(.388,1.203,"porcelain"),
        (.348,1.258,"porcelain"),(.269,1.294,"porcelain"),(.149,1.312,"porcelain"),
        (.151,1.341,"deep"),(.135,1.365,"gold")],x,sides=24)
    turn("Borraccia",[
        (.244,.505,"deep"),(.291,.538,"teal"),(.295,.581,"porcelain"),
        (.27,.613,"porcelain"),(.264,.981,"teal"),(.292,.994,"deep"),
        (.297,1.055,"aqua"),(.266,1.119,"porcelain"),(.192,1.163,"porcelain"),
        (.128,1.18,"porcelain"),(.132,1.224,"deep"),(.116,1.257,"gold")],small)
    for s in (-1,1):
        drop(small,.806,s*.272,.195,"yellow","pool")
    arch(x,small,1.294,1.209,1.409,.095,.067,"teal","mint")
    glints(x,.335,1.08,"glass")
    bake("pwBody")
    water("pw",x,.341,.797,.47,0,False)


def fountain():
    dock("cocoa","apricot")
    for s in (-1,1):
        turn("Piedino",[
            (.117,.489,"cocoa"),(.143,.528,"copper"),(.143,.583,"gold"),
            (.121,.63,"cream"),(.117,.693,"cream"),(.117,.74,"cocoa"),
            (.105,.757,"apricot")],s*.664,sides=14)
    arch(-.664,.664,.676,.676,1.391,.303,.085,"copper","apricot")
    for x in (-.664,.664):
        turn("Fascia",[
            (.086,.916,"cocoa"),(.099,.943,"gold"),(.099,.992,"cream"),(.086,1.008,"gold")],x, sides=12)
    turn("Fontana",[
        (.418,.508,"deep"),(.48,.554,"copper"),(.49,.606,"coral"),
        (.473,.66,"cream"),(.427,.675,"cocoa"),(.427,1.014,"tide"),
        (.486,1.029,"cocoa"),(.504,1.08,"apricot"),(.494,1.17,"coral"),
        (.462,1.201,"cream"),(.405,1.251,"cream"),(.303,1.289,"cream"),
        (.236,1.306,"apricot"),(.181,1.311,"gold")],0,sides=24)
    for s in (-1,1):
        drop(0,1.163,s*.468,.169,"gold","coral")
        for x in (-.265,.265):
            z = .395*s
            turn("Borchia",[(.03,-.057,"honey"),(.038,-.042,"gold"),(.038,.042,"gold"),(.03,.057,"honey")],
                 x,1.136,z,8,True)
    glints(0,.432,1.017,"surf")
    bake("wfiBody",(2.25,0,0))
    water("wfi",0,.439,.798,.534,2.25,True)


if __name__=="__main__":
    twins()
    fountain()
    write_parts(Path.cwd()/"src/tycoon/art/water.generated.ts","tools/blender/water.py")
