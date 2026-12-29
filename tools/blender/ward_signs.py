"""Small enamel shirt and two-sided glazed bay for the campus dressing rooms."""
from pathlib import Path
import math
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import bake, badge, block, write_parts


def tunic():
    # Mount at the edge of a solid bay. Keep the centre available for wall art.
    for name,color,r,d,z in [("Targhetta","ink",.265,.028,.014),
                             ("Profilo","yellow",.241,.012,.034),
                             ("Fondo","petrol",.221,.01,.045)]:
        badge(name, [(r*math.cos(i*math.pi/12),r*math.sin(i*math.pi/12)) for i in range(24)],
              color,d,0,0,z)
    for sign in (-1, 1):
        sleeve=[(.085,.141),(.157,.11),(.204,.036),(.134,-.01),(.091,.036)]
        badge("Manica", [(sign*x,y) for x,y in (sleeve if sign<0 else sleeve[::-1])],
              "mint", .016, 0, 0, .055)
    block("Casacca", "white", (.231,.306,.02), (0,-.008,.061), .009)
    badge("Collo", [(-.076,.15),(0,.055),(.076,.15)], "petrol", .012, 0,0,.074)
    block("Tasca", "gold", (.065,.052,.009), (.052,-.014,.075))
    bake("tunicPlaque")


def glint(x,y,r):
    # Separate arms stay crisp on shallow angles.
    for i in range(4):
        a=i*math.pi/2
        badge("Riflesso",[(.275*r*math.cos(a-math.pi/4),.275*r*math.sin(a-math.pi/4)),
              (r*math.cos(a),r*math.sin(a)),
              (.275*r*math.cos(a+math.pi/4),.275*r*math.sin(a+math.pi/4))],
              "white",.009,x,y,.067)
    block("Centro", "white", (.39*r,.39*r,.009), (x,y,.067))


def pane():
    # The wall kit scales only X to fit the free space in each bay.
    block("Telaio", "navy", (1.018,.616,.193), (0,0,0), .044)
    for face in [-1,1]:
        block("Guarnizione", "steel", (.962,.553,.012), (0,0,face*.1))
        block("Vetro", "petrol", (.931,.505,.01), (0,0,face*.111))
        block("Cielo", "aqua", (.927,.252,.007), (0,.122,face*.12))
        block("Riga di luce", "mint", (.927,.027,.006), (0,.192,face*.127))
        block("Piantone", "navy", (.041,.512,.031), (-.197,0,face*.121))
        block("Fermo", "gold", (.097,.035,.01), (-.194,-.225,face*.14))
    bake("wardGlass")
    # Keep both highlights separate so their aspect ratio is independent of the window.
    glint(.035,.015,.142)
    glint(-.115,-.079,.054)
    bake("wardGlimmer")


if __name__=="__main__":
    tunic()
    pane()
    write_parts(Path.cwd()/"src/tycoon/art/wardSigns.generated.ts",
                "tools/blender/ward_signs.py")
