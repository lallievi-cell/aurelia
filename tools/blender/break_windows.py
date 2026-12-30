"""B10 · Enamel emblems for the coffee bar, recovery studio and games room."""
from math import sin, cos, pi
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from office_windows import pane
from atelier_parts import colors,badge,block,materials,write_parts

colors.update(wine="76202a",cherry="be3132",paprika="f15a31",jade="075b56",
              lagoon="068a7d",lily="c4eeae",grass="82c867",
              violet="33225b",night="201d48",blueberry="5a48a4",
              pool="10dfed",pop="fc4e75",creamery="fff6da",toffee="fdad51")
for name in colors.keys()-materials.keys():
    materials[name]=bpy.data.materials.new(name)

def disc(x,y,r,z,c):
    badge("Disco",[(r*cos(a*pi/8),r*sin(a*pi/8)) for a in range(16)],c,.012,x,y,z)

def coffee(s):
    disc(.105,-.023,.073,s*.125,"creamery")
    disc(.105,-.023,.047,s*.139,"cherry")
    badge("Tazza",[(-.147,.041),(-.143,-.037),(-.11,-.098),(-.074,-.117),
                   (.035,-.117),(.081,-.084),(.109,-.025),(.109,.041)][::-1],
          "creamery",.012,0,0,s*.152)
    block("Tazzina","toffee",(.268,.024,.016),(-.02,.04,.166*s),.007)
    block("Piattino","creamery",(.382,.028,.016),(0,-.144,.158*s),.007)
    for x in [-.073,.003]:
        badge("Vapore",[(0,0),(.023,.039),(.007,.071),(.035,.117),(.034,.076),(.053,.038),(.027,0)],
              "toffee",.008,x,.072,.155*s)

def lotus(s):
    for d in (-1,1):
        for points,z,c in [
            ([(0,-.111),(.106,-.113),(.184,-.068),(.244,.027),(.14,.016),(.05,-.05)],.124,"lily"),
            ([(.004,-.128),(.094,-.078),(.143,.013),(.152,.136),(.061,.084)],.142,"grass")]:
            vertices=[(x*d,y) for x,y in points]
            badge("Petalo",vertices if d>0 else vertices[::-1],c,.011,0,0,z*s)
    badge("Loto",[(0,-.128),(.066,-.028),(.057,.092),(0,.184),(-.057,.092),(-.066,-.028)],
          "creamery",.013,0,0,.159*s)
    block("Acqua","toffee",(.321,.017,.012),(0,-.158,.156*s),.004)

def pad(s):
    outline=[(-.144,.109),(-.198,.065),(-.236,-.094),(-.185,-.148),(-.132,-.13),
             (-.077,-.063),(.077,-.063),(.132,-.13),(.185,-.148),(.236,-.094),(.198,.065),(.144,.109)]
    badge("Controller",outline,"creamery",.014,0,0,.132*s)
    for a,b in [(.114,.036),(.037,.129)]:
        block("Croce","night",(a,b,.012),(-.123,.013,.152*s))
    disc(.117,-.014,.033,s*.154,"pop")
    disc(.166,.04,.027,s*.154,"blueberry")
    block("Led","pool",(.07,.016,.009),(0,.041,.148*s))

if __name__=="__main__":
    pane("coffeePane","wine","toffee","cherry","paprika",coffee)
    pane("lotusPane","jade","creamery","lagoon","lily",lotus)
    pane("gamePane","night","pool","blueberry","pop",pad)
    write_parts(Path.cwd()/"src/tycoon/art/breakWindows.generated.ts","tools/blender/break_windows.py")
