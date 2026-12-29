"""B2 · dispatch gate, indexed tray and paired shipment recorders. Blender 4.3.2."""
from pathlib import Path
import math
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import bake, bands, block, solid, write_parts


def box(name, color, w, h, d, x, y, z, bevel=0):
    return block(name, color, (w, h, d), (x, y, z), bevel)


def arrow(x, y, z, color):
    # Single mitred enamel casting, no overlapping tips. The raised symbol
    # follows the +X exit, including when viewed from behind the portal.
    path = [(-.095, -.173), (-.014, -.173), (.116, 0), (-.014, .173),
            (-.095, .173), (.035, 0)]
    points = [(x+u, y+t, z+v) for t in (-.007, .006) for u, v in path]
    faces = [tuple(range(6)), tuple(reversed(range(6, 12)))]
    for i in range(6):
        j = (i+1) % 6
        faces.append((i, i+6, j+6, j))
    solid("Freccia", points, faces, [color]*len(faces))


def gate():
    """Rotary transfer bed on the left. The right portal is open end to end."""
    box("Zoccolo", "sea", 1.613, .165, 1.113, 0, .222, 0, .039)
    box("Cinghia", "teal", 1.643, .082, 1.144, 0, .300, 0, .025)
    box("Piano", "steel", 1.611, .066, 1.091, 0, .367, 0, .014)
    # Gold edge guards leading the eye out through the two pillars.
    for s in (-1, 1):
        box("Bordo", "ink", 1.520, .078, .116, 0, .427, .455*s, .017)
        box("Paracolpi", "gold", .936, .103, .131, -.286, .449, .455*s, .026)
        for i in range(5):
            box("Inserto", "ink", .067, .016, .090, -.622+i*.166, .500, .455*s)
            box("Catarifrangente", "white", .092, .035, .016, -.622+i*.166, .445, .520*s)
        box("Testata", "ink", .044, .167, .742, .796*s, .333, 0)
    # The transfer deck itself stays stationary. Its centre accepts a
    # low-profile pallet under a sealed temperature-controlled shipping case.
    hub = bands("Ralla", [(.392, .397, "ink"), (.392, .420, "ink"),
                           (.373, .437, "aqua"), (.334, .437, "teal"),
                           (.316, .441, "navy")], 24)
    hub.location.x = -.216
    # Recess for the crosswise rollers supplied by the game.
    box("Rulliera", "ink", .596, .022, .748, .502, .409, 0, .006)
    for s in (-1, 1):
        box("Montante", "petrol", .385, .763, .134, .500, .824, .455*s, .041)
        box("Cartela", "teal", .276, .648, .048, .500, .816, .514*s, .018)
        for i in range(2):
            box("Pista", "ink", .072, .494, .016, .438+i*.124, .824, .539*s)
        box("Scarpa", "orange", .418, .167, .188, .500, .505, .455*s, .025)
        for dx in (-.185, .185):
            box("Binario", "ink", .028, .374, .075, .5+dx, .842, .455*s)
            box("Fotocellula", "mint", .012, .219, .048, .5+dx*1.082, .840, .455*s)
    # Two opposed status indicators are inset into the scanner hood.
    box("Cuffia", "ink", .516, .339, 1.113, .500, 1.273, 0, .048)
    box("Visiera", "orange", .554, .283, 1.048, .500, 1.312, 0, .043)
    box("Targa", "petrol", .451, .037, .796, .500, 1.439, 0, .014)
    for x, color in ((.394, "white"), (.560, "yellow")):
        arrow(x, 1.464, 0, color)
    for x in (.223, .777):
        for i in range(4):
            box("Feritoia", "ink", .014, .053, .091, x, 1.303, -.249+i*.166)
    bake("shippingGate")


def parcel():
    # Keep pivot at the centre of contact. The parcel must clear the rails
    # at every angle, including halfway through a quarter turn.
    box("Slitta", "steel", .566, .040, .402, 0, .020, 0, .012)
    box("Battuta", "rust", .526, .047, .378, 0, .058, 0)
    box("Contenitore", "orange", .504, .332, .354, 0, .231, 0, .022)
    box("Coperchio", "yellow", .521, .059, .368, 0, .391, 0, .011)
    for s in (-1, 1):
        box("Nastro", "teal", .051, .351, .020, -.137, .233, .181*s)
        box("Lettera di vettura", "white", .222, .140, .012, .070, .222, .180*s)
        for i, width in enumerate((.018, .010, .025, .013, .020)):
            box("Codice", "ink", width, .081, .009, .000+i*.035, .233, .189*s)
        box("Presa", "rust", .018, .055, .153, .251*s, .280, 0, .008)
    box("Nastro", "teal", .051, .016, .381, -.137, .420, 0)
    box("Sigillo", "white", .177, .015, .138, .081, .420, .012)
    box("Timbro", "sky", .094, .011, .071, .081, .428, .012)
    bake("shippingParcel", (-.216, .441, 0))


def logger():
    """Large tilting scope, charging well on the right, two portable loggers."""
    box("Piede", "ink", 1.488, .105, .865, 0, .190, 0)
    box("Mobile", "petrol", 1.541, .438, .943, 0, .403, 0, .046)
    for s in (-1, 1):
        box("Cornice", "teal", 1.388, .337, .035, 0, .411, .472*s, .016)
        box("Targa", "ink", .353, .268, .029, 0, .409, .489*s, .012)
        for dx in (-.439, .439):
            for i in range(2):
                box("Cassetto", "frost", .448, .132, .032, dx, .331+i*.156, .495*s, .011)
                box("Maniglia", "sea", .172, .028, .032, dx, .358+i*.156, .519*s)
        box("Pannello", "teal", .037, .316, .784, .762*s, .406, 0, .011)
        for i in range(5):
            box("Griglia", "ink", .015, .142, .069, .782*s, .399, -.226+i*.113)
    box("Guarnizione", "gold", 1.577, .050, .994, 0, .598, 0, .015)
    box("Piano", "white", 1.615, .077, 1.060, 0, .640, 0, .029)
    box("Culla", "navy", .874, .115, .469, -.288, .727, -.152, .035)

    # Tilt the display towards the overhead camera. The two faces of the
    # cartridge share a pivot with the screen in shippingAssets.ts.
    angle = .255
    def scope(name, color, w, h, d, u, v, t, bevel=0):
        c, s = math.cos(angle), math.sin(angle)
        obj = box(name, color, w, h, d, -.288+u, 1.013+v*c+t*s, -.150-v*s+t*c, bevel)
        obj.rotation_euler.x = -angle
    scope("Custodia", "orange", .967, .610, .410, 0, 0, 0, .060)
    scope("Paracolpi", "yellow", .911, .554, .069, 0, .004, .196, .028)
    scope("Schermo", "ink", .853, .495, .046, 0, .004, .224, .018)
    scope("Dorso", "sea", .860, .465, .055, 0, 0, -.197, .018)
    # A horizontal receipt trace on the reverse, legible at any camera turn.
    for i, h in enumerate((.083, .138, .268, .198, .113, .204, .327, .242, .094)):
        scope("Traccia", "aqua" if i!=6 else "yellow", .051, h, .015,
              (i-4)*.078, -.166+h/2, -.225)

    # Three broad keycaps and one oversized physical detent dial.
    box("Comandi", "sea", .911, .070, .310, -.289, .706, .302, .027)
    for i, color in enumerate(("aqua", "sky", "orange")):
        box("Tasto", color, .152, .065, .145, -.610+.175*i, .761, .306, .018)
    dial = bands("Selettore", [(.122, .737, "ink"), (.122, .767, "steel"),
                              (.102, .776, "white"), (.102, .819, "teal"),
                              (.088, .829, "petrol")], 12)
    dial.location = (.001, -.304, 0)
    box("Indice", "white", .021, .010, .063, .001, .830, .248)

    # Asymmetric silhouettes and colour-coded bumpers identify the pair.
    box("Caricatore", "sea", .513, .095, .691, .473, .720, .027, .028)
    for i, x in enumerate((.359, .590)):
        color = "aqua" if i==0 else "gold"
        z = -.127 + i*.233
        y = 1.221 - i*.084
        box("Sede", "ink", .217, .097, .275, x, .789, z, .014)
        box("Palmare", color, .192, y-.803, .199, x, (.803+y)/2, z, .027)
        box("Gomma", "navy", .169, .224, .023, x, y-.148, z+.100, .010)
        box("Tasto", "cream", .076, .034, .019, x, y-.211, z+.114)
        aerial = bands("Antenna", [(.050, y-.004, "ink"), (.050, y+.027, "ink"),
                                    (.031, y+.035, "steel"), (.031, y+.141, "sea"),
                                    (.023, y+.154, color)], 8)
        aerial.location = (x+.023, -z, 0)
    bake("shippingLogger", (2.4, 0, 0))


if __name__ == "__main__":
    gate()
    parcel()
    logger()
    write_parts(Path.cwd()/"src/tycoon/art/shipping.generated.ts", "tools/blender/shipping.py")
