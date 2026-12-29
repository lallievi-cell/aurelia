"""Cella frigo · flush fan cassette for the insulated wall bays. Blender 4.3.2."""
import math
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import badge, bands, bake, block, write_parts


def cassette():
    # Positive depth faces the room. Keep the flange within the skirting profile.
    block("Guarnizione", "sea", (.516, .516, .016), (0, 0, .006), .007)
    block("Cornice", "white", (.494, .494, .017), (0, 0, .014), .008)
    for x in (-.211, .211):
        for y in (-.211, .211):
            block("Fermo", "blue", (.038, .038, .008), (x, y, .024))
    shell = bands("Bocchetta", [
        (.222, .021, "sea"), (.222, .033, "steel"), (.212, .040, "frost"),
        (.184, .040, "sea"), (.173, .034, "teal"), (.173, .024, "ink"),
    ], 16)
    shell.rotation_euler.x = math.pi / 2
    for i in range(5):
        angle = math.tau * i / 5
        c, s = math.cos(angle), math.sin(angle)
        outline = [(.026, -.021), (.134, -.074), (.161, -.034),
                   (.157, .014), (.075, .032), (.026, .016)]
        badge("Pala", [(x*c-y*s, x*s+y*c) for x, y in outline], "sky", .006, 0, 0, .029)
    hub = bands("Mozzo", [(.063, .025, "sea"), (.063, .035, "navy"),
                           (.051, .042, "aqua"), (.035, .043, "yellow")], 10)
    hub.rotation_euler.x = math.pi / 2
    bake("coldVent")


if __name__ == "__main__":
    cassette()
    write_parts(Path.cwd()/"src/tycoon/art/coldVent.generated.ts", "tools/blender/cold_vent.py")
