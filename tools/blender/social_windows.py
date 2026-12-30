"""B9 · Canteen cloches, open textbooks and a night sky in enamel."""
from pathlib import Path
import sys
from math import sin,cos,pi,tau
sys.path.insert(0,str(Path(__file__).resolve().parent))
from office_windows import pane
from atelier_parts import colors,badge,block,materials,write_parts
import bpy

colors.update(sage="20664d",mint="4ab590",lettuce="91ddac",coral="e84826",
              sky="4182b3",ink="143656",cloud="9bdbeb",dusk="354775",
              moon="ffcb53",peacock="116070",royal="6075a9")

for key in colors.keys()-materials.keys():
    materials[key]=bpy.data.materials.new(key)

def disc(x,y,r,z,c):
    badge("Disco",[(r*cos(a*pi/8),r*sin(a*pi/8)) for a in range(16)],c,.009,x,y,z)

def serve(s):
    disc(0,.132,.029,.127*s,"coral")
    badge("Campana",[(.173*cos(i*pi/12),-.064+.163*sin(i*pi/12)) for i in range(13)],
          "cream",.016,0,0,.142*s)
    block("Piatto","coral",(.411,.045,.02),(0,-.106,s*.14),.008)
    badge("Riflesso",[(-.128,-.029),(-.088,.032),(-.054,.043),(-.099,-.03)],
          "moon",.008,0,0,.159*s)
    block("Manico","gold",(.057,.041,.018),(0,.097,s*.147),.007)

def textbook(s):
    for d in (-1,1):
        for r,z,c in [(1,.133,"ink"),(.846,.156,"cream")]:
            coords=[(d*x*r,y*r) for x,y in [(0,-.132),(.085,-.092),(.207,-.093),(.207,.124),(.088,.122),(0,.074)]]
            badge("Pagina",coords if d>0 else coords[::-1],c,.018,0,0,z*s)
        for i in range(2):
            block("Riga","sky",(.088,.016,.009),(.112*d,.054-i*.047,.172*s))
    block("Dorso","moon",(.027,.222,.015),(0,-.023,s*.168),.006)

def evening(s):
    disc(-.023,.008,.163,.132*s,"moon")
    disc(.032,.046,.128,.145*s,"dusk")
    for x,y,r in [(.094,.021,.082),(-.135,.145,.045),(.153,-.116,.039)]:
        badge("Scintilla",[(r*cos(a*pi/4)*(.33 if a%2 else 1),r*sin(a*pi/4)*(.36 if a%2 else 1)) for a in range(8)],
              "cream",.013,x,y,.164*s)

if __name__=="__main__":
    pane("canteenPane","sage","cream","mint","lettuce",serve)
    pane("classPane","ink","moon","sky","cloud",textbook)
    pane("loungePane","peacock","moon","dusk","royal",evening)
    write_parts(Path.cwd()/"src/tycoon/art/socialWindows.generated.ts","tools/blender/social_windows.py")
