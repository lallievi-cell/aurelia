"""Two-sided clinical windows. Leave the piers free for clocks and notices."""
import sys
import math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import bake, badge, block, colors, write_parts

colors.update(plum="34366d",purple="5854ac",lilac="acaefa",red="ff8261")


def heartbeat(z):
    # Small enamel pulse, with an apricot line over deep petrol glass.
    points=[(-.39,0),(-.21,0),(-.15,.087),(-.09,-.035),(-.03,.169),
            (.047,-.147),(.126,.04),(.183,0),(.39,0)]
    for (x,y),(u,v) in zip(points,points[1:]):
        s=.019/math.hypot(u-x,v-y)
        a,b=(v-y)*s,(x-u)*s
        badge("Traccia",[(x+a,y+b),(u+a,v+b),(u-a,v-b),(x-a,y-b)],
              "yellow",.012,0,0,z)
    for x,y in points[1:-1]:
        block("Raccordo","yellow",(.034,.033,.014),(x,y,z))


def bay(ward):
    block("Telaio","petrol" if ward else "plum",(1,.606,.164),(0,0,0),.043)
    for s in (-1,1):
        block("Bordo","aqua" if ward else "lilac",(.946,.53,.012),(0,0,s*.089))
        block("Vetro","sea" if ward else "purple",(.887,.462,.009),(0,0,s*.101))
        for a,b in [(-.42,-.37),(-.346,-.322)]:
            badge("Riflesso",[(a,-.225),(b,-.225),(b+.126,.225),(a+.126,.225)],
                  "teal" if ward else "lilac",.006,0,0,s*.111)
        if ward:
            heartbeat(s*.128)
        else:
            block("Asse","white",(.57,.024,.014),(.017,-.149,s*.127))
            for i,h in enumerate([.116,.194,.154,.289,.227]):
                block("Grafico","red" if i==3 else "mint",(.073,h,.021),
                      ((i-2)*.108+.017,-.115+h*.5,s*.127))
        block("Davanzale","cream" if ward else "mint",(.957,.044,.063),(0,-.262,s*.117),.01)
    bake("pulseWindow" if ward else "chartWindow")


if __name__=="__main__":
    bay(True)
    bay(False)
    write_parts(Path.cwd()/"src/tycoon/art/clinicalWindows.generated.ts","tools/blender/clinical_windows.py")
