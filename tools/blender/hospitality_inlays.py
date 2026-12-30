"""B11 · Inlaid furniture for offices, training and break rooms.
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/hospitality_inlays.py
"""
from math import cos, sin, tau, hypot
from pathlib import Path
import json
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import bake, colors, materials, parts, solid

for key,value in dict(bark="603349",brass="ce7933",lemon="ffd166",jade="145b53",
                      cherry="bb3747",coral="ff7966",fern="489058",leaf="88bc68",
                      pearl="ffe9bb",royal="324b8a",cobalt="377fd1").items():
    mat=materials["cream"].copy()
    mat.name=key
    mat.diffuse_color=[pow(int(value[i:i+2],16)/255,2.2) for i in (0,2,4)]+[1]
    materials[key]=mat
    colors[key]=value


def build(name,verts,faces,shades):
    solid(name,[(x/1000,y/1000,z/1000) for x,y,z in verts],faces,shades)


def relief(c,outline,back,front,edge=None,panel=None):
    """Extrude a motif in millimetres. Keep all faces local to their support."""
    n=len(outline)
    area=sum(x*v-y*u for (x,y),(u,v) in zip(outline,outline[1:]+outline[:1]))
    if area<0:
        outline=list(reversed(outline))
    verts=[(x,y,z) for z in (back,front) for x,y in outline]
    if panel:
        px,pz,angle=panel
        verts=[(px+x*cos(angle)+z*sin(angle),y,pz-x*sin(angle)+z*cos(angle)) for x,y,z in verts]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    for j in range(n):
        k=(j+1)%n
        faces.append((j,k,k+n,j+n))
    build("Inlay",verts,faces,[c,c]+[edge or c]*n)


def plate(c,x,y,w,h,back,front,cut=0,edge=None,panel=None):
    a,b=x-w/2,x+w/2
    l,u=y-h/2,y+h/2
    corners=[(a,l),(b,l),(b,u),(a,u)]
    if cut:
        corners=[(a+cut,l),(b-cut,l),(b,l+cut),(b,u-cut),
                 (b-cut,u),(a+cut,u),(a,u-cut),(a,l+cut)]
    relief(c,corners,back,front,edge,panel)


def dot(c,x,y,r,back,front,n=10,edge=None):
    relief(c,[(x+r*cos(tau*j/n),y+r*sin(tau*j/n)) for j in range(n)],back,front,edge)


def stroke(c,x,y,u,v,w,back,front,panel=None):
    k=.5*w/hypot(u-x,v-y)
    a,b=(v-y)*k,(x-u)*k
    relief(c,[(x+a,y+b),(u+a,v+b),(u-a,v-b),(x-a,y-b)],back,front,panel=panel)


def fixings(x,y,z):
    for sx in (-x,x):
        for sy in (-y,y):
            dot("lemon",sx,sy,7,z-2,z+3,8,"brass")


def drawer():
    # Four coloured index tabs and a miniature isometric prototype. Keep the
    # drawer pulls and the running/ready lamp entirely in front of this trim.
    fixings(219,169,56)
    plate("sea",-28,135,308,33,11,22,6,"petrol")
    for x in (-133,68):
        plate("aqua",x,135,75,7,21,26)
    for x in (-68,10):
        dot("lemon",x,135,6,21,27,8)
    relief("white",[(-53,140),(-29,153),(-5,140),(-29,129)],22,32)
    relief("mint",[(-52,136),(-31,126),(-31,110),(-52,121)],22,31)
    relief("sky",[(-27,126),(-6,136),(-6,121),(-27,110)],22,31)
    for i,c in enumerate(("cobalt","coral","teal","lemon")):
        x=-95+190*(i%2)
        y=-65+125*(i//2)
        plate("sea",x,y,172,108,14,34,8)
        plate(c,x-62,y,22,82,49,56,4)
        plate("navy",x+5,y+29,83,14,50,56,3)
        plate("frost",x+1,y+29,56,5,55,59)
        for j in range(i+1):
            plate("shadow",x-24+j*16,y-29,9,13,50,56)
    bake("modelDrawer")


def profiles():
    # The two original header fills and circular indicators still show which
    # strategy is in use. Shapes identify a crowd on the left and a target on the right.
    fixings(229,169,46)
    for x,c in ((-105,"aqua"),(105,"lemon")):
        plate("ink",x,132,161,26,10,19,6)
        for j in (-1,0,1):
            plate(c,x+42*j,132,28,8,18,24,2)
        plate("ink",x,-8,152,74,35,41,9,"navy")
        for s in (-1,1):
            plate("navy",x+s*65,-77,28,8,35,42)
    for i in (-1,1):
        dot("aqua",-105+i*38,4,11,40,47)
        plate("aqua",-105+i*38,-20,32,18,40,47,5)
    dot("white",-105,3,14,41,51)
    plate("white",-105,-23,38,21,41,51,6)
    dot("lemon",105,-8,32,40,45,16)
    dot("navy",105,-8,22,44,49,14)
    dot("coral",105,-8,13,48,53,12)
    stroke("white",104,-8,142,24,6,51,56)
    relief("white",[(128,23),(150,30),(143,11)],52,57)
    bake("profileBoard")


def files():
    fixings(219,169,44)
    for x,y in ((-120,-20),(0,90),(120,-20)):
        # Bindings follow the tilted folders. Their fronts recede by 0.08 per unit of height.
        plate("bark",x-40,y,11,123,42,57)
        for j in range(2):
            plate("royal",x+3,y+15-15*j,54-14*j,6,45,56)
        if x==0:
            plate("lemon",x+38,y+46,14,37,38,53,4,"brass")
        for s in (-1,1):
            stroke("cherry",x+19,y-24,x+19+s*8,y-44,8,51,59)
        dot("brass",x+19,y-21,16,48,61,12)
        dot("lemon",x+19,y-21,11,60,65,10)
    # Two link clasps on the upper rail, clear of the three active folders.
    for x in (-117,117):
        plate("lemon",x,40,47,14,74,79,3,"brass")
        plate("bark",x,40,29,6,78,82)
    plate("bark",0,-60,110,42,11,27,6)
    for x in (-27,0,27):
        dot("pearl",x,-60,7,26,32,8)
    for x in (-170,-84,84,170):
        plate("bark",x,-100,24,14,87,93)
    bake("dossierRack")


def magazines():
    # Reading lifts a different magazine each week. Anchor the illustrations to
    # the fixed lower rail, outside the swept volume of all three moving covers.
    for i,c in enumerate(("jade","royal","bark")):
        x=(i-1)*142
        plate("pearl",x,-72,118,48,91,97,5,"brass")
        plate(c,x,-72,109,41,96,99,4)
        if i==0:
            dot("lemon",x+26,-65,9,98,102)
            relief("aqua",[(x-51,-88),(x-22,-57),(x+7,-88)],98,102)
            relief("white",[(x-18,-88),(x+3,-69),(x+26,-88)],99,103)
        elif i==1:
            for j in (-1,1):
                relief("cream",[(x+3*j,-87),(x+38*j,-79),(x+38*j,-58),(x+3*j,-64)],98,102)
                stroke("teal",x+11*j,-73,x+31*j,-69,4,101,103)
        else:
            for j in (-1,0,1):
                plate("coral",x+27*j,-82+5*(j+1),14,11+10*(j+1),98,102)
            stroke("lemon",x-37,-71,x+12,-56,4,99,103)
        plate("gold",x,-108,66,8,91,102,3)
    for x in (-225,225):
        dot("lemon",x,-72,8,97,103,10)
    bake("magazines")


def badges():
    for s,c,shade in ((-1,"teal","jade"),(1,"cobalt","royal")):
        x=s*105
        plate(shade,x,-14,155,200,23,37,7)
        # Leave the round mint medallion and coral stripe exposed.
        plate(c,x,-32,94,20,47,54,6)
        relief("cream",[(x-11,-23),(x,-38),(x+11,-23)],53,56)
        for i in (-1,1):
            plate(c,x+i*61,2,10,117,47,55)
            dot("lemon",x+i*87,125,7,28,33,8,"brass")
        plate("ink",x,77,32,8,51,56)
        for j,w in enumerate((6,11,4,7,5,10,7)):
            plate("navy",x-48+j*16,-92,w,20,48,54)
        plate("pearl",x,125,12,10,45,54,3,"brass")
    bake("badges")


def booklets():
    for i,c in enumerate(("coral","lemon","aqua")):
        y=88-96*i
        z=32+24*i
        plate("navy",0,y-23,351,49,z+21,z+31,6)
        # A stepped index and a sequence of one, two or three punches identify each shelf.
        for s in (-1,1):
            x=s*133
            plate(c,x,y+34,28,46,z-1,z+14,4)
            plate("white",x,y+41,13,5,z+13,z+17)
            plate(c,x,y-24,67,26,z+29,z+34,4)
            for j in range(i+1):
                dot("navy",x+(j-i/2)*15,y-24,4,z+33,z+37,8)
        plate("sky",-18,y+18,158,6,z+3,z+12)
        plate("pearl",0,y-29,111,10,z+30,z+36,3)
    bake("handouts")


def honours():
    fixings(219,159,46)
    for x in (-132,0,132):
        plate("brass",x,-4,120,222,10,19,6)
        for j in (-1,1):
            dot("white",x+j*44,100,5,36,41,8)
            # Folded ribbon ends under each live seal.
            relief("coral" if x==0 else "teal",[(x+3*j,17),(x+16*j,26),(x+26*j,-27),
                    (x+16*j,-19),(x+8*j,-31)],32,39)
            for k in range(3):
                u=x+(40+2*k)*j
                v=15+15*k
                relief("gold",[(u,v),(u+8*j,v+9),(u+8*j,v+16),(u,v+8)],32,40)
        plate("royal",x,-128,85,12,11,17,3)
        plate("lemon",x,-128,43,5,16,20)
    bake("register")


def vacancy():
    fixings(219,159,42)
    # Recruitment status owns the whole halo. The outer stationery and the
    # enamel lapels do not conceal the colour of the halo or the raised bust.
    for s in (-1,1):
        relief("teal",[(-108+s*5,-11),(-108+s*24,-5),(-108+s*17,-21),(-108+s*4,-29)],51,57)
    relief("coral",[(-108,-11),(-101,-23),(-108,-32),(-115,-23)],53,60)
    for i in range(3):
        y=66-i*56
        x=189
        plate("jade",x,y,26,23,11,18,4)
        stroke("mint",x-9,y,x-3,y-6,5,17,23)
        stroke("white",x-4,y-5,x+8,y+7,5,18,24)
    plate("jade",83,-106,190,52,10,26,10,"teal")
    plate("white",23,-106,30,8,25,31)
    plate("white",23,-106,8,31,26,32)
    plate("lemon",101,-106,99,12,25,32,4)
    for x in (-166,-115,-64):
        dot("brass",x,-102,11,11,20,8)
        dot("lemon",x,-102,6,19,25,8)
    bake("vacancy")


def ring(x,profile,c,n=18):
    """Hollow, turned moulding matched to the taper and facets of the ceramic."""
    verts=[]
    for r,y in profile:
        verts.extend((x+r*sin(tau*i/n),y,68+r*cos(tau*i/n)) for i in range(n))
    faces=[]
    for row in range(len(profile)):
        a=n*row
        b=n*((row+1)%len(profile))
        for i in range(n):
            j=(i+1)%n
            faces.append((a+i,a+j,b+j,b+i))
    build("Glazed band",verts,faces,[c]*len(faces))


def mugs():
    for x,c in ((-145,"jade"),(0,"royal"),(145,"bark")):
        ring(x,[(37,-49),(41,-49),(41,-41),(37,-41)],c)
        ring(x,[(40,33),(45,33),(45,40),(40,40)],"lemon")
        # A small sculpted coffee bean with a diagonal split. The unpainted
        # body and handle still show missed-coffee red or ivory from every side.
        dot(c,x,-5,22,101,111,14,"lemon")
        relief("pearl",[(x-12,-10),(x-11,0),(x-4,9),(x+8,11),(x+3,4),(x-5,-2),(x-9,-14)],110,115)
        relief("lemon",[(x-6,-20),(x-2,-6),(x+7,1),(x+11,8),(x+14,0),(x+11,-12),(x+3,-18)],110,115)
    for x in (-165,165):
        plate("bark",x,-118,29,30,18,26,4)
        dot("lemon",x,-118,7,25,29)
    bake("cups")


def privacy():
    # Project each relief onto its own tilted textile plane. Slats and hinges
    # remain raised above the foliage and the right booking light stays clear.
    for i,panel in enumerate(((-142,36,.28),(0,56,-.26),(142,36,.28))):
        dark="jade" if i==1 else "fern"
        light="pearl" if i==1 else "leaf"
        plate(dark,0,-12,6,250,9,13,panel=panel)
        for j,y in enumerate((-67,0,67)):
            for s in (-1,1):
                c=dark if (j+i)%2==(s==1) else light
                relief(c,[(s*2,y-14),(s*18,y-14),(s*36,y-6),(s*45,y+16),
                          (s*23,y+13),(s*9,y+6)],9,15,panel=panel)
                stroke("brass" if i==1 else "jade",s*3,y-12,s*33,y+5,4,14,17,panel)
        relief("pearl" if i==1 else "coral",[(0,-149),(15,-134),(0,-119),(-15,-134)],9,16,panel=panel)
        if i<2:
            for x in (-16,0,16):
                plate("jade",x,134,8,19 if x else 30,9,15,panel=panel)
    bake("privacyScreen")


def export():
    palette=list(dict.fromkeys(color for data in parts.values() for color in data["palette"]))
    target=Path(__file__).resolve().parents[2]/"src/tycoon/art/hospitalityInlays.generated.ts"
    with target.open("w") as out:
        out.write("// Generated by tools/blender/hospitality_inlays.py · millimetres, Y up.\n")
        out.write("const palette = "+json.dumps(palette)+";\nexport const hospitalityInlays = {\n")
        for key,data in parts.items():
            items={k:data[k] for k in ("xyz","index")}
            items["paint"]=[palette.index(data["palette"][i]) for i in data["paint"]]
            assert 0<len(items["paint"])<=1500,key
            out.write('  "'+key+'": {palette,'+json.dumps(items,separators=(',',':'))[1:]+',\n')
        out.write("};\n")


if __name__=="__main__":
    drawer()
    profiles()
    files()
    magazines()
    badges()
    booklets()
    honours()
    vacancy()
    mugs()
    privacy()
    export()
