"""Small enamel shipping box, hourglass and bevelled windows for B4."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, block, write_parts


def outline(w, h, r):
    # Small corner arcs. Flat edges remain parallel when stretched to fit a bay.
    return [(x+r*math.cos(i*math.pi/4), y+r*math.sin(i*math.pi/4))
            for n, (x, y) in enumerate([(w-r, h-r), (r-w, h-r), (r-w, r-h), (w-r, r-h)])
            for i in range(2*n, 2*n+3)]


def carton():
    badge("Profilo", outline(.293, .278, .08), "ink", .026, 0, 0, .013)
    badge("Bordo", outline(.272, .257, .066), "orange", .011, 0, 0, .031)
    badge("Smalto", outline(.249, .234, .063), "navy", .012, 0, 0, .042)
    badge("Scatola sinistra", [(-.178, -.092), (-.009, -.188), (-.009, -.012),
                               (-.178, .078)], "gold", .012, 0, 0, .053)
    badge("Scatola destra", [(.009,-.188),(.178,-.092),(.178,.078),(.009,-.012)],
          "orange", .012, 0, 0, .053)
    badge("Coperchio", [(0, .004),(.175, .097),(0, .191),(-.175,.097)],
          "cream", .012, 0, 0, .053)
    badge("Nastro", [(-.117,.067),(-.071,.041),(.106,.133),(.058,.16)],
          "teal", .007, 0, 0, .063)
    badge("Sigillo", [(-.117,-.027),(-.071,-.051),(-.071,.042),(-.117,.068)],
          "petrol", .007, 0, 0, .063)
    bake("cartonSign")


def timer():
    edge=[(.226*math.cos(j*math.pi/10), .226*math.sin(j*math.pi/10)) for j in range(20)]
    badge("Medaglia", edge, "plum", .01, 0, 0, .005)
    badge("Quadrante", [(x*.90,y*.90) for x,y in edge], "purple", .007, 0, 0, .014)
    for sign in [-1,1]:
        block("Barra", "yellow", (.25,.035,.02), (0,.145*sign,.025), .006)
        shape=[(-.024,.002),(.024,.002),(.111,.092),(.111,.12),(-.111,.12),(-.111,.092)]
        badge("Clessidra", [(x,y*sign) for x,y in (shape if sign>0 else shape[::-1])],
              "ivory", .008, 0, 0, .023)
    badge("Sabbia alta", [(0,.012),(.073,.087),(-.073,.087)], "gold", .006, 0,0,.03)
    badge("Sabbia bassa", [(-.086,-.108),(.086,-.108),(0,-.041)], "orange", .006,0,0,.03)
    bake("timerSign")


def glass():
    # Normalized width. Both faces are visible through the room cutaway.
    block("Telaio", "plum", (1.014,.632,.17), (0,0,0), .044)
    for face in [-1,1]:
        badge("Cerchio", outline(.475,.288,.08), "lilac", .012, 0, 0, face*.091)
        badge("Battuta", outline(.449,.257,.081), "navy", .012, 0, 0, face*.103)
        badge("Vetro", outline(.423,.227,.072), "blue", .008, 0, 0, face*.113)
        badge("Riflesso", [(-.337,-.19),(-.266,-.19),(-.091,.19),(-.162,.19)],
              "sky", .006, 0, 0, face*.12)
        badge("Luce", [(-.224,-.19),(-.196,-.19),(-.021,.19),(-.049,.19)],
              "frost", .006, 0, 0, face*.12)
        block("Etichetta", "yellow", (.122,.048,.013), (.28,-.131,face*.122))
    bake("timeWindow")


if __name__=="__main__":
    carton()
    timer()
    glass()
    write_parts(Path.cwd()/"src/tycoon/art/finishingSigns.generated.ts",
                "tools/blender/finishing_signs.py")
