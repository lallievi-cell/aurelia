"""Fase I · padded bed, bedside trolley and striped apothecary counter."""
import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, materials, solid, write_parts

for key, value in dict(porcelain="e6f8f2", pool="77deed", skyglass="a9f1fb", lagoon="248eab",
                       marine="105568", amber="ffb435", melon="ff734b", corn="ffe475").items():
    colors[key] = value
    mat = bpy.data.materials.new(key)
    mat.diffuse_color = [pow(int(value[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
    materials[key] = mat


def box(name, color, w, h, d, x, y, z, bevel=0):
    return block(name, color, (w,h,d), (x,y,z), min(.47*min(w,h,d),bevel))


def turn(name, rings, x, y, z, face=False, sides=14):
    obj = bands(name,rings,sides)
    obj.location = x,-z,y
    if face:
        obj.rotation_euler.x = math.pi/2
    return obj


def disc(color, r, depth, x, y, z, face=False, sides=14):
    return turn("Bottone",[(r,-depth/2,color),(r,depth/2,color)],x,y,z,face,sides)


def strip(name, color, x0, y0, x1, y1, width, depth, z):
    length = math.hypot(x1-x0,y1-y0)
    obj = box(name,color,length+width*.48,width,depth,(x1+x0)/2,(y1+y0)/2,z)
    obj.rotation_euler.y = -math.atan2(y1-y0,x1-x0)


def running_lights(body):
    for side in (-1,1):
        for x in (-.446,.446):
            box("Cornice",body,.392,.15,.06,x,.289,side*.466,.024)
            box("Guida","ink",.318,.101,.031,x,.289,side*.495,.013)
        box("Stato",body,.355,.258,.066,0,.289,side*.47,.029)


def upholstered(name, sections, z=0):
    # Loft the folded cloth along the bed. The elliptical section gives soft
    # shoulders and the seam follows the curved edge instead of floating above.
    verts,faces,shades = [],[],[]
    n = 16
    def rounded(u):
        return math.copysign(abs(u)**.46,u)
    for i,(x,y,half_h,half_d,c) in enumerate(sections):
        for j in range(n):
            angle = j*math.tau/n
            verts.append((x,y+half_h*rounded(math.cos(angle)),z+half_d*rounded(math.sin(angle))))
            if i:
                a,b=(i-1)*n+j,(i-1)*n+(j+1)%n
                faces.append((a,b,b+n,a+n))
                shades.append(c)
    faces += [tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))]
    solid(name,verts,faces,shades+[sections[0][-1],sections[-1][-1]])


def bed():
    for s in (-1,1):
        for x in (-.71,.71):
            z=s*.393
            turn("Ruota",[(.091,-.057,"ink"),(.112,-.039,"ink"),(.112,.039,"marine"),
                          (.092,.057,"ink")],x,.252,z,True)
            disc("amber",.064,.13,x,.252,z,True)
            disc("marine",.024,.139,x,.252,z,True,10)
    box("Longherone","marine",1.477,.121,.81,0,.365,0,.042)
    box("Sottoscocca","ink",1.07,.20,.946,0,.283,0,.044)
    running_lights("porcelain")
    box("Stantuffo","lagoon",.49,.141,.557,0,.471,0,.038)
    box("Gola","amber",.532,.051,.591,0,.525,0,.021)
    # A two-sided heart call light stays on the chassis as the deck rises.
    box("Piantana","marine",.069,.833,.067,-.623,.814,-.515,.022)
    box("Fermo","lagoon",.163,.118,.254,-.623,.419,-.426,.029)
    disc("marine",.181,.097,-.623,1.199,-.516,True,20)
    disc("corn",.147,.11,-.623,1.199,-.516,True,20)
    heart=[(0,-.091),(.092,.005),(.091,.059),(.06,.087),(.029,.086),(0,.055),
           (-.029,.086),(-.06,.087),(-.091,.059),(-.092,.005)]
    badge("Cuore",heart,"melon",.118,-.623,1.199,-.516)
    bake("bedChassis")

    box("Pistone","steel",.382,.26,.467,0,.456,0,.036)
    box("Telaio","marine",1.563,.108,.893,0,.605,0,.039)
    box("Giroletto","pool",1.531,.067,.865,0,.659,0,.031)
    upholstered("Materasso",[
        (-.708,.819,.066,.36,"porcelain"),(-.648,.836,.095,.412,"porcelain"),
        (-.281,.73,.079,.412,"porcelain"),(.62,.73,.079,.412,"porcelain"),
        (.698,.731,.057,.36,"porcelain")])
    upholstered("Guanciale",[
        (-.708,.971,.041,.271,"white"),(-.67,.975,.082,.326,"white"),
        (-.581,.958,.097,.359,"white"),(-.474,.921,.102,.354,"white"),
        (-.375,.897,.083,.327,"white"),(-.336,.883,.043,.249,"white")])
    upholstered("Coperta",[
        (-.287,.799,.076,.409,"white"),(-.261,.812,.114,.449,"porcelain"),
        (-.155,.814,.117,.452,"white"),(-.119,.793,.105,.437,"porcelain"),
        (-.073,.791,.099,.441,"pool"),(.286,.786,.091,.439,"pool"),
        (.338,.789,.093,.438,"lagoon"),(.367,.79,.095,.441,"white"),
        (.492,.795,.098,.441,"amber"),(.518,.795,.097,.441,"white"),
        (.572,.789,.092,.441,"lagoon"),(.638,.771,.079,.429,"pool"),
        (.678,.753,.054,.394,"pool")])
    for s in (-1,1):
        x=s*.748
        y=.789 if s<0 else .707
        box("Sponda","porcelain",.106,.416,.882,x,y,0,.049)
        box("Bordo","lagoon",.113,.089,.892,x,y+.211,0,.04)
        box("Impugnatura","marine",.034,.095,.51,x+s*.045,y+.062,0,.014)
        box("Presa","amber",.045,.047,.298,x+s*.051,y+.063,0,.019)
        for u in (-.166,.177):
            box("Piedino","steel",.051,.193,.054,u,.73,.454*s,.019)
        box("Corrimano","marine",.558,.07,.07,0,.846,.454*s,.032)
        box("Rivestimento","amber",.327,.082,.082,0,.846,.454*s,.037)
    bake("bedLift")


def monitor():
    box("Carrello","marine",1.478,.257,.924,0,.271,0,.055)
    running_lights("pool")
    box("Guscio","porcelain",1.533,.139,.964,0,.47,0,.052)
    box("Vassoio","lagoon",1.481,.073,.899,0,.556,0,.036)
    for s in (-1,1):
        box("Paracolpi","amber",.098,.213,.748,s*.762,.338,0,.033)
        box("Tirante","steel",.106,.412,.192,s*.431,.708,-.164,.036)
        box("Guida","marine",.172,.145,.246,s*.431,.64,-.164,.036)
        disc("marine",.104,.052,s*.477,.611,.283)
        disc("amber",.087,.083,s*.477,.67,.283)
        box("Tacca","marine",.025,.016,.058,s*.477,.711,.26)
    box("Pulsantiera","ink",.687,.085,.272,0,.621,.24,.039)
    for i in range(5):
        box("Tasto","melon" if i==0 else "pool",.095,.044,.127,(i-2)*.127,.68,.246,.018)
    # Both sides of the chunky display get a trace and the same sweep.
    box("Televisore","porcelain",1.441,.767,.51,0,1.18,-.147,.107)
    box("Dorso","lagoon",1.477,.789,.227,0,1.18,-.147,.105)
    for s in (-1,1):
        def z(d):
            return -.147+d*s
        box("Cornice","marine",1.343,.699,.109,0,1.18,z(.247),.051)
        box("Vetro","ink",1.152,.576,.06,-.059,1.18,z(.287),.028)
        for h in (1.045,1.174,1.303):
            box("Griglia","sea",.981,.012,.014,-.058,h,z(.317))
        points=[(-.535,1.155),(-.392,1.155),(-.315,1.244),(-.216,1.098),
                (-.094,1.376),(-.008,.995),(.109,1.206),(.162,1.155),(.414,1.155)]
        for a,b in zip(points,points[1:]):
            strip("Traccia","mint",*a,*b,.036,.024,z(.331))
        for i,col in enumerate(("melon","amber","pool")):
            disc(col,.049,.043,.574,1.017+i*.164,z(.306),True,12)
        disc("marine",.145,.049,.737*s,1.177,-.147).rotation_euler.y=math.pi/2
        disc("amber",.09,.061,.74*s,1.177,-.147).rotation_euler.y=math.pi/2
    bake("bedsideConsole",(2.25,0,0))
    for s in (-1,1):
        box("Cursore","corn",.028,.432,.019,0,1.18,-.147+.358*s)
        badge("Punta",[(-.068,.038),(0,-.04),(.068,.038)],"amber",.028,0,1.395,-.147+.36*s)
    bake("bedsideSweep",(1.714,0,0))

    for s in (-1,1):
        box("Montante","marine",.099,.158,.171,s*.457,1.588,-.147,.031)
        box("Modulo","marine",.199,.311,.296,.688*s,.745,.185,.041)
        for i in range(3):
            box("Livello","amber" if i==2 else "pool",.137,.045,.02,.688*s,.669+.076*i,.341)
    box("Manico","amber",1.011,.086,.165,0,1.632,-.147,.039)
    bake("bedsideGrip",(2.25,0,0))
    for s in (-1,1):
        turn("Faro",[(.107,1.515,"marine"),(.124,1.551,"marine"),(.124,1.612,"amber"),
                     (.094,1.625,"marine"),(.094,1.742,"pool"),(.052,1.775,"skyglass")],
             s*.578,0,-.147)
        box("Secondo schermo","marine",.358,.218,.145,.186*s,.794,.063,.032)
        for i in range(5):
            box("Riga","mint" if i<3 else "amber",.045,.043+.022*i,.025,
                (.06+.061*i)*s,.754+.011*i,.143)
    bake("bedsideLights",(2.25,0,0))


def pharmacy():
    box("Bancone","marine",1.528,.32,.939,0,.311,0,.049)
    running_lights("pool")
    box("Piano","porcelain",1.597,.088,1.024,0,.492,0,.041)
    box("Dorso","lagoon",1.507,.654,.208,0,.838,-.377,.046)
    for s in (-1,1):
        box("Spalla","marine",.416,.63,.684,.534*s,.834,-.101,.039)
        box("Profilo","amber",.078,.617,.587,.746*s,.84,-.09,.033)
        for i in range(3):
            y=.639+.198*i
            box("Cassetto","skyglass",.367,.161,.117,.534*s,y,.261,.029)
            box("Maniglia","marine",.183,.048,.057,.534*s,y,.332,.019)
            box("Ripiano","marine",.346,.096,.028,.521*s,y,-.485,.011)
            box("Etichetta","corn",.144,.047,.021,.521*s,y,-.509)
    box("Nicchia","ink",.661,.621,.119,0,.837,-.259,.031)
    box("Guida","teal",.581,.056,.644,0,.558,.043,.019)
    box("Ripiano","porcelain",.651,.055,.473,0,1.006,-.035,.021)
    for i,c in enumerate(("melon","amber","aqua")):
        x=(i-1)*.177
        box("Scatolina",c,.147,.112,.227,x,1.086,.034,.014)
        box("Sigillo","white",.042,.082,.019,x,1.084,.15)
    box("Tetto","marine",1.597,.129,.905,0,1.186,-.014,.045)
    # Alternating round scallops, raised in the centre by a porcelain crest.
    for i in range(9):
        x=(i-4)*.174
        c="porcelain" if i%2 else "pool"
        box("Tenda",c,.173,.108,.787,x,1.253,.034,.016).rotation_euler.x=.125
        edge=[(-.087,.079)]
        edge += [(-.087*math.cos(j*math.pi/8),-.087*math.sin(j*math.pi/8)) for j in range(9)]
        edge.append((.087,.079))
        badge("Festoni",edge,c,.088,x,1.159,.414)
    for z in (-.474,.482):
        disc("marine",.21,.094,0,1.215,z,True,24)
        disc("amber",.177,.113,0,1.215,z,True,24)
        for s in (-1,1):
            c="porcelain" if s==1 else "melon"
            disc(c,.061,.131,.071*s,1.268 if s==1 else 1.162,z,True,12)
            box("Capsula",c,.089,.122,.133,.035*s,1.215+.026*s,z).rotation_euler.y=-.642
    bake("apothecary",(4.5,0,0))
    box("Vassoio","marine",.561,.069,.407,0,.619,-.018,.027)
    box("Cassetto","pool",.579,.165,.068,0,.657,.165,.029)
    box("Tiro","amber",.233,.053,.064,0,.666,.218,.019)
    for i,c in enumerate(("melon","corn","mint")):
        x=(i-1)*.177
        turn("Flacone",[(.061,.649,c),(.077,.668,c),(.077,.704,c),(.077,.786,"porcelain"),
                        (.077,.832,c),(.047,.86,c),(.053,.863,"marine"),(.053,.919,"marine")],
             x,0,-.008,sides=12)
    bake("apothecaryTray",(4.5,0,0))


if __name__=="__main__":
    bed()
    monitor()
    pharmacy()
    write_parts(Path.cwd()/"src/tycoon/art/phase1.generated.ts","tools/blender/phase1.py")
