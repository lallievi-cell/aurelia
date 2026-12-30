"""B8 · Enamel emblems on glass with independent, two-sided brass reveals."""
import sys
from pathlib import Path
from math import cos,sin,pi,tau
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import badge,bake,block,colors,write_parts

colors.update(navy="113a59",sea="285a7a",rust="844632",red="fa674c",
              petrol="14525a",teal="1a8b8b",purple="794674",plum="49283e")


def medallion(s):
    for d in (-1,1):
        outline=[(d*a,b) for a,b in [(.008,0),(.066,-.196),(.095,-.162),
                                       (.146,-.179),(.08,0)]]
        badge("Nastro",outline if d>0 else outline[::-1],"red",.011,0,0,s*.119)
    edge=[(cos(i*tau/24)*(.105 if i%2 else .126),sin(i*tau/24)*(.105 if i%2 else .126)) for i in range(24)]
    badge("Sigillo",edge,"yellow",.014,0,.047,s*.133)
    star=[(cos(pi/2+i*tau/10)*(.032 if i%2 else .073),sin(pi/2+i*tau/10)*(.032 if i%2 else .073)) for i in range(10)]
    badge("Stella",star,"navy",.01,0,.047,s*.147)


def heart(s):
    shape=[(0,-.17),(.134,.018),(.128,.098),(.084,.153),(.027,.149),(0,.1),
           (-.027,.149),(-.084,.153),(-.128,.098),(-.134,.018)]
    for scale,z,c in [(1.13,.124,"cream"),(1,.141,"red")]:
        badge("Cuore",[(a*scale,b*scale) for a,b in shape],c,.013,0,0,s*z)
    badge("Riflesso",[(-.096,.051),(-.073,.107),(-.045,.106),(-.08,.031)],"white",.01,0,0,s*.154)


def conversation(s):
    for d in (-1,1):
        x,y,z=d*.055,-d*.062,.151+.020*d
        c="cream" if d>0 else "lilac"
        block("Dialogo",c,(.225,.17,.036),(x,y,s*z),.013)
        badge("Voce",[(-.04,-.094),(.034,-.058),(.045,0),(-.04,0)] if d<0 else
              [(-.022,-.079),(.036,-.1),(.025,0),(-.039,0)],c,.012,x+d*.058,y-.057,s*(z+.006))
        for i in (-1,0,1):
            block("Pausa","plum",(.031,.041,.009),(x+i*.056,y,s*(z+.022)))


def pane(name,paint,metal,tint,glint,emblem):
    block("Telaio",paint,(1,.606,.164),(0,0,0),.044)
    for s in (-1,1):
        block("Filetto",metal,(.946,.53,.012),(0,0,s*.089))
        block("Vetro",tint,(.887,.462,.009),(0,0,s*.101))
        for a,b in [(-.429,-.346),(-.313,-.287),(.211,.244)]:
            badge("Riflesso",[(a,-.225),(b,-.225),(b+.127,.225),(a+.127,.225)],glint,.006,0,0,s*.111)
        block("Davanzale",metal,(.956,.043,.059),(0,-.262,s*.112),.012)
        emblem(s)
    bake(name)


if __name__=="__main__":
    pane("sealWindow","navy","gold","sea","blue",medallion)
    pane("heartWindow","petrol","cream","teal","aqua",heart)
    pane("talkWindow","plum","yellow","purple","lilac",conversation)
    write_parts(Path.cwd()/"src/tycoon/art/officeWindows.generated.ts","tools/blender/office_windows.py")
