"""Spogliatoio · a coat on its hanger, a roll-up cubby and a sliding ID gate."""
import math
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import bake, badge, bands, block, write_parts


def box(name, color, w, h, d, x, y, z, bevel=0):
    return block(name, color, (w, h, d), (x, y, z), bevel)


def dot(name, color, radius, depth, x, y, z):
    disk = bands(name, [(radius, -depth/2, color), (radius, depth/2, color)], 14)
    disk.rotation_euler.x = math.pi/2
    disk.location = x, -z, y


def wardrobe():
    # The outer doors have different heights. The middle bay stays open
    # so the jacket identifies the lockers even when nobody is changing.
    box("Zoccolo", "ink", 1.480, .115, .535, 0, .197, -.195)
    box("Schienale", "petrol", 1.562, 1.219, .103, 0, .842, -.408, .032)
    box("Cielo", "sea", 1.595, .125, .660, 0, 1.440, -.145, .041)
    box("Profilo", "gold", 1.535, .049, .620, 0, 1.389, -.154, .011)
    box("Piano", "navy", 1.562, .244, .609, 0, .345, -.158, .031)
    for s in (-1, 1):
        box("Spalla", "cream", .090, 1.180, .606, .742*s, .829, -.158, .024)
        box("Divisorio", "aqua", .048, .932, .566, .282*s, .906, -.147, .008)
        box("Base", "teal", .110, .191, .624, .738*s, .302, -.158, .017)
        for i in range(3):
            box("Feritoia", "shadow", .016, .038, .269, .787*s, 1.057+i*.075, -.172)
        box("Bordo", "teal", .071, .018, .498, .634*s, 1.506, -.144)
        box("Bordo", "ink", .072, 1.094, .046, .578*s, .845, -.480)
        for i in range(4):
            box("Griglia", "sea", .246, .044, .017, .384*s, 1.098+i*.070, -.463)

    # The roof gets a broad hanger glyph for the top-down camera.
    for s in (-1, 1):
        rail = box("Spalla gruccia", "yellow", .470, .030, .057, .195*s, 1.512, -.084, .008)
        rail.rotation_euler.z = -.440*s
    box("Traversa", "yellow", .828, .030, .057, 0, 1.512, .008, .008)
    hook = [(0, -.171), (0, -.209), (.069, -.252), (.069, -.317), (0, -.361), (-.069, -.320)]
    for (x1, z1), (x2, z2) in zip(hook, hook[1:]):
        piece = box("Uncino", "yellow", math.hypot(x2-x1, z2-z1)+.018, .025, .049,
                    (x1+x2)/2, 1.517, (z1+z2)/2)
        piece.rotation_euler.z = -math.atan2(z2-z1, x2-x1)

    # Metal hanging rail with a hanger. The turned-in cuffs and lapels
    # echo the campus staff wardrobe. The back has a larger shirt enamel.
    box("Asta", "steel", .590, .055, .061, 0, 1.308, -.074, .008)
    box("Gancio", "yellow", .042, .089, .045, 0, 1.267, -.074)
    for s in (-1, 1):
        box("Gruccia", "gold", .221, .043, .048, .090*s, 1.199, -.072).rotation_euler.y = .420*s
        box("Manica", "frost", .118, .403, .178, .172*s, .948, -.026, .036).rotation_euler.y = -.113*s
        box("Polsino", "aqua", .115, .066, .185, .191*s, .769, -.026, .015)
    box("Camice", "white", .326, .612, .225, 0, .885, .012, .060)
    box("Cerniera", "teal", .020, .387, .014, 0, .803, .126)
    badge("Collo", [(-.103,.098), (0,-.071), (.103,.098)], "petrol", .022, 0, 1.088, .126)
    for s in (-1, 1):
        box("Risvolto", "aqua", .048, .204, .028, .052*s, 1.098, .144, .009).rotation_euler.y = .523*s
    box("Tessera", "orange", .082, .070, .016, .092, .962, .131)
    box("Nome", "cream", .057, .028, .010, .092, .967, .143)
    box("Piastra", "sea", .698, .661, .052, 0, .869, -.469, .025)
    badge("Maglia", [(-.153,-.211),(.153,-.211),(.153,.032),(.219,-.012),(.293,.121),
                     (.127,.232),(.066,.232),(0,.164),(-.066,.232),(-.127,.232),
                     (-.293,.121),(-.219,-.012),(-.153,.032)], "cream", .022, 0, .877, -.504)
    box("Orlo", "aqua", .302, .036, .015, 0, .703, -.518)

    # The left door slides up the inside of a double-skinned top cupboard.
    box("Anta", "teal", .382, .889, .076, .501, .919, .074, .022)
    box("Anta alta", "teal", .382, .424, .058, -.501, 1.155, .150, .020)
    box("Maniglia", "ink", .081, .173, .037, .395, .868, .125, .014)
    box("Presa", "yellow", .036, .120, .043, .391, .872, .154, .009)
    for x, z in [(-.501, .182), (.501, .115)]:
        box("Etichetta", "cream", .166, .078, .019, x, 1.069, z)
        box("Etichetta", "sea", .089, .022, .012, x, 1.069, z+.012)
        for i in range(3):
            box("Feritoia", "ink", .226, .030, .018, x, 1.179+i*.056, z)
    for i, color in enumerate(("aqua", "white", "yellow")):
        y = .538+i*.126
        box("Divisa piegata", color, .326, .123, .317, -.501, y, -.163, .030)
        box("Piega", "shadow", .202, .016, .013, -.498, y-.009, -.002)

    # A two-slat bench sits directly above the status plate on both sides.
    for s in (-1, 1):
        box("Piede", "sea", .092, .252, .342, .631*s, .265, .301, .012)
        box("Segnalatore", "navy", .360, .279, .099, 0, .289, .458*s, .021)
    for z in (.243, .444):
        box("Panca", "gold" if z < .3 else "yellow", 1.503, .085, .185, 0, .442, z, .023)
    bake("coatLockers")

    box("Serrandina", "aqua", .374, .456, .044, 0, 0, 0, .014)
    for i in range(4):
        box("Fuga", "teal", .352, .014, .009, 0, -.076+i*.074, .024)
    box("Maniglia", "ink", .196, .063, .028, 0, -.159, .032, .007)
    box("Presa", "yellow", .142, .031, .028, 0, -.155, .055)
    bake("cubbyDoor", (-.501, .714, .044))


def entrance():
    # Sliding wing in a generous dark slot, with a large portrait badge
    # on the matching faces of the kiosk. Leave the top view readable.
    box("Tappeto", "petrol", .620, .025, 1.012, .218, .153, 0, .007)
    for s in (-1, 1):
        box("Riga", "yellow", .049, .014, .965, .218+.268*s, .166, 0)
        for z in (-.340, .334):
            box("Freccia", "cream", .218, .013, .070, .218+.080*s, .167, z).rotation_euler.z = -.631*s
        box("Fianco", "teal", .666, .719, .281, -.434, .503, .216*s, .049)
        box("Zoccolo", "ink", .688, .125, .307, -.434, .204, .216*s, .022)
        box("Bordo", "gold", .673, .065, .291, -.434, .277, .216*s, .009)
        box("Cornice lettore", "navy", .426, .181, .088, -.434, .628, .373*s, .031)
        box("Fessura", "ink", .306, .090, .023, -.434, .634, .419*s, .007)
        box("Tastierino", "sea", .256, .081, .028, -.434, .453, .361*s, .011)
        for i in range(3):
            box("Tasto", "mint" if i == 2 else "frost", .039, .033, .018, -.489+i*.055, .451, .382*s)
    box("Fondo", "sea", .044, .640, .212, -.752, .511, 0)
    box("Testata", "ink", .710, .113, .765, -.434, .839, 0, .027)
    box("Tessera", "cream", .696, .484, .440, -.434, 1.119, 0, .067)
    box("Fettuccia", "orange", .226, .104, .475, -.434, 1.354, 0, .023)
    box("Asola", "sea", .122, .021, .171, -.434, 1.409, 0)
    for s in (-1, 1):
        box("Riquadro", "petrol", .310, .328, .044, -.434-.144*s, 1.104, .227*s, .019)
        dot("Ritratto", "cream", .073, .021, -.434-.144*s, 1.155, .251*s)
        box("Spalle", "aqua", .207, .093, .045, -.434-.144*s, 1.015, .255*s, .021)
        for i, (w, color) in enumerate(((.168, "sea"), (.190, "teal"), (.133, "gold"))):
            box("Riga", color, w, .040, .029, -.434+.174*s, 1.186-i*.079, .228*s)
    box("Base", "navy", .303, .169, .687, .649, .231, 0, .035)
    box("Montante", "cream", .235, .757, .488, .649, .652, 0, .038)
    box("Cornice", "teal", .305, .370, .596, .649, .893, 0, .038)
    box("Fascia", "orange", .300, .048, .575, .649, 1.068, 0, .011)
    box("Luce", "navy", .232, .043, .425, .649, 1.108, 0, .011)
    for s in (-1, 1):
        box("Segnalatore", "ink", .322, .262, .044, .649, .896, .305*s, .021)
        box("Paracolpi", "gold", .136, .254, .039, .649, .486, .243*s, .014)
    bake("accessKiosk", (2.12, 0, 0))

    # One rigid, rounded enamel wing disappears inside the left pedestal.
    box("Anta", "orange", .642, .400, .078, 0, 0, 0, .033)
    box("Profilo", "navy", .660, .071, .105, 0, .178, 0, .018)
    box("Bordo", "yellow", .652, .064, .093, 0, -.181, 0, .012)
    for s in (-1, 1):
        for x in (-.178, .006, .190):
            box("Banda", "cream", .081, .260, .012, x, 0, .041*s).rotation_euler.y = .473
    bake("accessWing", (2.31, .586, 0))


if __name__ == "__main__":
    wardrobe()
    entrance()
    write_parts(Path.cwd()/"src/tycoon/art/gown.generated.ts", "tools/blender/gown.py")
