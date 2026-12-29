"""Small enamel medallions recessed between notice boards, in local wall axes."""
from pathlib import Path
import math
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import bake, badge, block, write_parts


def octagon(radius):
    return [(radius * math.cos((i + .5) * math.pi / 4),
             radius * math.sin((i + .5) * math.pi / 4)) for i in range(8)]


def plate(rim, inner):
    badge("Guarnizione", octagon(.283), "ink", .022, 0, 0, .009)
    badge("Smaltatura", octagon(.268), rim, .011, 0, 0, .025)
    badge("Fondo", octagon(.232), inner, .010, 0, 0, .035)
    for x in [-.232, .232]:
        block("Fissaggio", "ink", (.018, .035, .006), (x, 0, .033))


def held():
    plate("yellow", "ink")
    # Half-round shackle, body and keyhole.
    for i in range(8):
        a, b = math.pi*i/8, math.pi*(i+1)/8
        badge("Arco", [(r * math.cos(t), .042 + r * math.sin(t))
                       for r,t in ((.09,a),(.09,b),(.053,b),(.053,a))],
              "cream", .012, 0, 0, .045)
    for x in [-.072, .072]:
        block("Gambo", "cream", (.037, .046, .012), (x, .019, .045))
    block("Lucchetto", "yellow", (.245, .156, .022), (0, -.048, .050), .01)
    badge("Chiave", octagon(.032), "ink", .006, 0, -.035, .063)
    badge("Toppa", [(-.022,-.09),(.022,-.09),(.009,-.047),(-.009,-.047)],
          "ink", .006, 0, 0, .064)
    bake("holdingPlate")


def outbound():
    plate("aqua", "sea")
    # Two folded arrows, legible from a distance.
    for x, color in ((-.143, "orange"), (.018, "white")):
        for dy in (-1, 1):
            points = [(0,.123*dy),(.09,0),(.173,0),(.083,.123*dy)]
            badge("Uscita", points if dy==1 else points[::-1], color,
                  .014, x, 0, .046)
    bake("dispatchPlate")


if __name__ == "__main__":
    held()
    outbound()
    write_parts(Path.cwd()/"src/tycoon/art/logisticsSigns.generated.ts",
                "tools/blender/logistics_signs.py")
