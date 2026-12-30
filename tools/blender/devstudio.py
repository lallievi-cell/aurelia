"""Officina Blu · vintage design lounge, panorama and shop window."""
from pathlib import Path
import math
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import bake, badge, bands, block, colors, materials, solid, write_parts

for key, value in dict(sapphire="285baf", cobalt="203b78", coral="fa6250",
                       candy="ff9972", pearl="fff3d4", ice="76e6f4").items():
    colors[key] = value
    material = bpy.data.materials.new(key)
    material.diffuse_color = [pow(int(value[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials[key] = material


def box(name, color, w, h, d, x, y, z, bevel=0):
    return block(name, color, (w,h,d), (x,y,z), bevel if bevel>=.019 else 0)


def disc(name, color, r, h, x, y, z, tilt=0):
    obj = bands(name, [(r,-h/2,color), (r,h/2,color)], 16)
    obj.location = x,-z,y
    obj.rotation_euler.x = tilt


def plinth(width, depth):
    box("Base", "cobalt", width,.31,depth, 0,.290,0,.044)
    for s in (-1,1):
        box("Plaque", "ink", .364,.268,.044, 0,.289,s*depth/2,.016)
        for x in (-width*.331,width*.331):
            box("Cadre", "sapphire", .37,.15,.032,x,.299,s*depth/2,.015)
            box("Filet", "pearl", .027,.121,.016,x-.15,.299,s*(depth/2+.021))


def counter():
    plinth(1.525,.934)
    for s in (-1,1):
        box("Tiroir", "sapphire", .539,.194,.865, .457*s,.516,0,.037)
        for d in (-1,1):
            box("Poignée", "yellow", .223,.051,.056, .457*s,.516,d*.443,.015)
    box("Plateau", "cobalt", 1.599,.109,1.046, 0,.649,0,.044)
    box("Bord", "coral", 1.553,.044,1.017, 0,.709,0,.018)
    box("Paillasse", "pearl", 1.566,.076,1.03, 0,.764,0,.029)
    box("Tapis", "navy", 1.104,.026,.574, -.136,.811,.140,.009)
    # A row of oversized color swatches, visible through the travelling loupe.
    for i,c in enumerate(("coral","aqua","yellow")):
        x=-.49+i*.354
        box("Nuancier", "pearl", .304,.025,.486, x,.838,.14,.01)
        disc("Pastille", c, .125,.05, x,.876,.082)
        box("Étiquette", c, .162,.009,.038, x,.856,.299)
    box("Carnet","sapphire",.259,.057,.509, .588,.826,.113,.023)
    for z,col in ((-.041,"candy"),(.06,"mint"),(.161,"yellow")):
        box("Marque", col,.178,.017,.05,.588,.858,z)
    # Guide and clip. The top rail sets the fixed height for all positions.
    for x in (-.68,.447):
        box("Montant","cobalt",.116,.623,.155,x,1.106,-.372,.031)
        box("Bouchon","coral",.128,.074,.169,x,1.389,-.372,.022)
        box("Broche","yellow",.061,.446,.013,x,1.095,-.451)
    box("Guide","steel",1.149,.073,.066,-.113,1.319,-.372,.018)
    box("Bannière","sapphire",1.073,.328,.04,-.116,1.042,-.411,.014)
    for i,c in enumerate(("yellow","ice","coral")):
        disc("Sélection",c,.105,.034,-.416+i*.301,1.043,-.446,math.pi/2)
    bake("swatchDesk")

    # Lens frame. Extrude a bevelled annulus, leaving a real opening for the glass.
    verts,faces,shades=[],[],[]
    profile=[(.244,-.044,"ink"),(.306,-.044,"cobalt"),(.331,-.021,"sapphire"),
             (.331,.022,"coral"),(.306,.047,"candy"),(.263,.047,"yellow"),(.244,.03,"pearl")]
    for r,h,_ in profile:
        for i in range(24):
            a=math.tau*i/24
            run=r*math.sin(a)
            verts.append((r*math.cos(a),.6*run+.8*h,-.8*run+.6*h))
    for j in range(len(profile)):
        for i in range(24):
            n=(i+1)%24
            u,v=j*24,(j+1)%len(profile)*24
            faces.append((u+i,u+n,v+n,v+i))
            shades.append(profile[j][2])
    solid("Loupe",verts,faces,shades)
    box("Clip","ink",.18,.148,.142,0,.159,-.44,.028)
    box("Bras","coral",.114,.08,.239,0,.173,-.320,.026)
    for x,h in ((-.138,.145),(-.072,.083)):
        shine=box("Éclat","white",.032,.015,h,x,.071,.001,.004)
        shine.rotation_euler.x=math.asin(.6)
    bake("travellingLoupe",(-.49,1.16,.068))


def arc(name, col, width, lo, hi, thick, z):
    # The panorama wraps toward the player at the edges.
    verts,faces=[],[]
    for i in range(13):
        x=(i/12-.5)*width
        front=z+.285*x*x
        verts.extend([(x,lo,front),(x,hi,front),(x,hi,front-thick),(x,lo,front-thick)])
        if i:
            for j in range(4):
                a,b=(i-1)*4+j,(i-1)*4+(j+1)%4
                faces.append((a,a+4,b+4,b))
    faces.extend([(0,1,2,3),(51,50,49,48)])
    solid(name,verts,faces,[col]*len(faces))


def market():
    plinth(1.44,.862)
    box("Socle","sapphire",1.325,.203,.807,0,.5,0,.052)
    box("Clavier","pearl",1.501,.137,.964,0,.652,-.021,.048)
    box("Platine","navy",.737,.046,.289,-.023,.731,.260,.016)
    for side in (-1,1):
        disc("Cadran","ink",.118,.048,.566*side,.741,.263)
        disc("Bouton","coral" if side<0 else "yellow",.083,.076,.566*side,.783,.263)
        for i in range(2):
            box("Touche","candy" if side>0 else "sky",.089,.039,.127,
                side*(.17+.12*i)-.021,.76,.264,.011)
    arc("Cadre","cobalt",1.548,.674,1.598,.335,-.123)
    arc("Jonc","ice",1.43,.796,1.53,.031,-.103)
    arc("Écran","ink",1.366,.826,1.499,.024,-.085)
    arc("Fronton","sapphire",1.568,1.543,1.635,.39,-.098)
    arc("Baguette","coral",1.467,1.635,1.658,.222,-.176)
    for i,h in enumerate((.11,.275,.167,.326,.216,.354,.459)):
        x=(i-3)*.174
        z=-.076+.285*x*x
        bar=box("Population","sky" if i%2 else "aqua",.129,h,.033,x,.871+h/2,z)
        bar.rotation_euler.z=-math.atan(.57*x)
    box("Tendance","coral",1.048,.042,.026,-.036,1.216,.058,.007).rotation_euler.y=-.402
    badge("Pointe",[(0,-.076),(.129,.038),(-.051,.095)],"yellow",.029,.439,1.418,.062)
    for s in (-1,1):
        x=.715*s
        box("Enjoliveur","sapphire",.082,.77,.227,x,1.166,-.089,.036)
        box("Garniture","yellow",.055,.359,.192,x+.037*s,1.08,-.08,.021)
    for i in range(7):
        x=.164*(i-3)
        box("Grille","ink",.064,.25,.14,x,1.019,-.398+.285*x*x,.013)
    arc("Filet","pearl",1.343,1.323,1.429,.088,-.39)
    bake("marketPanorama",(2,0,0))
    disc("Point","ink",.098,.041,0,0,0,math.pi/2)
    disc("Cible","yellow",.078,.020,0,0,.025,math.pi/2)
    disc("Point","coral",.039,.025,0,0,.038,math.pi/2)
    bake("trendCursor",(1.529,1.031,.109))


def bottle(x, y, z, color):
    obj=bands("Flacon",[(.103,0,"ink"),(.115,.023,color),(.115,.188,color),
                         (.069,.231,color),(.069,.26,"gold"),(.081,.261,"pearl"),
                         (.081,.328,"pearl")],12)
    obj.location=x,-z,y
    box("Étiquette","pearl",.139,.094,.035,x,y+.114,z+.104,.012)
    box("Marque",color,.072,.036,.012,x,y+.114,z+.126)


def cabinet():
    plinth(1.41,.792)
    box("Dos","sapphire",1.409,1.209,.166,0,.995,-.332,.042)
    for s in (-1,1):
        box("Pilier","pearl",.138,1.19,.811,.646*s,.997,.003,.036)
        box("Galon","cobalt",.102,1.172,.023,.646*s,.99,.411,.011)
        box("Filet","gold",.032,1.086,.034,.646*s,.991,.424,.009)
    box("Fond","cobalt",1.221,1.144,.041,0,.987,-.235,.018)
    for y in (.469,.966,1.451):
        box("Étagère","sapphire",1.258,.075,.664,0,y,.031,.024)
        box("Rebord","coral",1.23,.038,.049,0,y,.368,.012)
    for i,col in enumerate(("aqua","coral","lilac")):
        bottle((i-1)*.349,1.008,.065,col)
    box("Auvent","cobalt",1.493,.114,.968,0,1.536,0,.047)
    # Rounded stripes continue over the edge of the awning.
    for i in range(7):
        x=(i-3)*.208
        col="pearl" if i%2 else "coral"
        box("Rayure",col,.207,.092,.969,x,1.600,.001,.024)
        box("Volant",col,.207,.181,.086,x,1.54,.451,.038)
    box("Enseigne","ink",.654,.366,.172,0,1.777,-.063,.083)
    box("Cartouche","sapphire",.603,.312,.194,0,1.774,-.063,.063)
    for side in (-1,1):
        badge("Losange",[(0,-.117),(.085,0),(0,.117),(-.085,0)],"yellow",.022,0,1.779,-.063+side*.099)
        for x in (-.168,.168):
            badge("Étoile",[(0,-.07),(.051,0),(0,.07),(-.051,0)],"ice",.028,x,1.779,-.063+side*.099)
    for s in (-1,1):
        for i,col in enumerate(("sapphire","coral","sapphire")):
            box("Filet latéral",col,.018,.041,.533,.715*s,.609+i*.074,-.021,.007)
        for i,col in enumerate(("sapphire","cobalt","yellow")):
            tile=box("Écusson",col,.036,.347-i*.087,.347-i*.087,
                     s*(.712+i*.013),1.156,-.02,.016)
            tile.rotation_euler.x=math.pi/4
    box("Affiche","pearl",.93,.892,.049,0,.965,-.423,.022)
    for i,col in enumerate(("aqua","coral","yellow")):
        x=(i-1)*.257
        box("Échantillon",col,.196,.39,.042,x,.915,-.456,.020)
        box("Bouchon","cobalt",.138,.116,.046,x,1.164,-.456,.018)
        box("Étiquette","pearl",.202,.101,.047,x,.942,-.462,.014)
    bake("studioWindow",(4,0,0))
    box("Plateau","coral",1.051,.077,.395,0,0,0,.029)
    box("Incrustation","gold",.92,.025,.018,0,0,.201)
    for i,col in enumerate(("lilac","yellow","aqua")):
        bottle((i-1)*.339,.04,0,col)
    bake("bottleTray",(4,.558,.073))


if __name__=="__main__":
    counter()
    market()
    cabinet()
    write_parts(Path.cwd()/"src/tycoon/art/devstudio.generated.ts","tools/blender/devstudio.py")
