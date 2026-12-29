"""Quarantena · lock-up bay and optical lot ledger. Run from the project root."""
import math
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import bake, bands, block, solid, write_parts


def box(name, color, w, h, d, x, y, z, bevel=0):
    return block(name, color, (w, h, d), (x, y, z), bevel)


def padlock(side):
    # Bent square tube with straight tails. Facing both aisles, independent
    # of the live green/red availability plates on the lintel.
    path = [(0, -.119), (0, 0), *[(math.pi*i/10, 0) for i in range(1, 11)],
            (math.pi, -.119)]
    verts, faces, shades = [], [], []
    for i, (angle, tail) in enumerate(path):
        for radius, z in ((.119, .412), (.184, .412), (.184, .481), (.119, .481)):
            verts.append((radius*math.cos(angle), 1.041+tail+radius*math.sin(angle), z))
        if i:
            for j in range(4):
                a = (i-1)*4+j
                b = (i-1)*4+(j+1) % 4
                faces.append((a, a+4, b+4, b))
                shades.append(("shadow", "frost", "white", "steel")[j])
    shackle = solid("Arco", verts, faces, shades)
    if side < 0:
        shackle.rotation_euler.z = math.pi

    box("Lucchetto", "navy", .535, .410, .110, 0, .793, .460*side, .042)
    box("Smalto", "teal", .472, .349, .056, 0, .793, .511*side, .027)
    box("Bocchetta", "cream", .069, .124, .013, 0, .751, .544*side)
    disc = bands("Chiave", [(.070, -.009, "white"), (.070, .009, "white")], 14)
    disc.rotation_euler.x = side*math.pi/2
    disc.location = 0, -.546*side, .836
    for s in (-1, 1):
        box("Ribattino", "mint", .033, .035, .013, .186*s, .913, .544*side)


def cage():
    # Keep the open roof. The neighbouring warehouse's strapped parcels
    # are instanced by the renderer on this steel platform, at y=.260.
    box("Pedana", "sea", 1.552, .120, .979, 0, .200, 0, .025)
    for s in (-1, 1):
        for f in (-1, 1):
            x, z = .724*s, .403*f
            box("Montante", "yellow", .107, 1.283, .117, x, .866, z, .022)
            box("Piede", "navy", .136, .282, .147, x, .312, z, .022)
            box("Anello", "orange", .130, .081, .144, x, .455, z, .012)
            box("Cantonale", "orange", .138, .170, .152, x, 1.445, z, .019)
            box("Tappo", "ink", .109, .044, .115, x, 1.528, z, .011)
        box("Traversa", "gold", .099, .134, .824, .724*s, 1.446, 0, .016)
        box("Corrente", "navy", .051, .092, .830, .719*s, .763, 0, .009)
        for z in (-.193, 0, .193):
            box("Griglia", "steel", .034, 1.149, .034, .699*s, .820, z)
        box("Rinforzo", "navy", 1.423, .096, .062, 0, .753, .392*s, .010)
        for x in (-.539, -.324, 0, .324, .539):
            box("Griglia", "shadow", .030, 1.151, .029, x, .825, .364*s)
        box("Architrave", "yellow", 1.432, .159, .104, 0, 1.440, .403*s, .018)
        # Diagonal enamel strips remain legible on the top face from above.
        for n in range(-4, 5):
            box("Banda", "ink", .069, .009, .098, .138*n, 1.521, .403*s).rotation_euler.z = -.45
        for n in range(-4, 3):
            box("Banda", "ink", .065, .135, .011, .137*n, 1.440, .459*s).rotation_euler.y = -.45
        box("Segnalatore", "navy", .354, .284, .088, .482, 1.380, .462*s, .026)
        for x in (-.560, .560):
            box("Cerniera", "orange", .103, .134, .067, x, .754, .425*s, .012)
        padlock(s)
    bake("holdingBay")


def ledger():
    # The scanner is on the operator's right. Its swivel and optics leave
    # the giant paper ledger visible, including the seven live read positions.
    box("Base", "ink", 1.435, .105, .856, 0, .193, 0)
    box("Schedario", "petrol", 1.527, .420, .928, 0, .410, 0, .044)
    for s in (-1, 1):
        for x in (-.478, .478):
            for y in (.330, .508):
                box("Cassetto", "teal", .469, .162, .030, x, y, .466*s, .014)
                box("Etichetta", "cream", .217, .070, .016, x, y, .484*s)
                box("Tirante", "sea", .124, .034, .031, x, y-.011, .499*s)
        box("Segnalatore", "navy", .373, .311, .061, 0, .412, .474*s, .026)
        box("Fascia", "navy", .024, .305, .663, .759*s, .405, 0)
        for j in range(4):
            box("Feritoia", "shadow", .016, .034, .406, .775*s, .315+.058*j, 0)
    box("Bordo", "orange", 1.562, .060, .957, 0, .608, 0, .009)
    box("Piano", "cream", 1.609, .094, 1.038, 0, .673, 0, .030)

    # Stepped day-books in a low file cradle. Title strips on both spines.
    box("Vaschetta", "navy", .693, .084, .439, -.412, .754, -.250, .017)
    for i, (color, height) in enumerate((("teal", .509), ("orange", .432), ("blue", .473))):
        x = -.617+.206*i
        box("Faldone", color, .188, height, .396, x, .791+height/2, -.250, .013)
        box("Fogli", "ivory", .130, .022, .333, x, .787+height, -.250)
        for s in (-1, 1):
            box("Titolo", "white", .129, .151, .018, x, .648+height, -.250+.199*s)
            box("Indice", "navy", .078, .028, .009, x, .672+height, -.250+.212*s)
            box("Foro", "ink", .059, .059, .014, x, .887, -.250+.199*s, .006)

    # A cantilever reader over the right-hand page and a built-in display.
    box("Console", "sea", .607, .436, .342, .282, .928, -.264, .037)
    box("Cornice", "yellow", .539, .365, .036, .282, .930, -.091, .016)
    box("Vetro", "ink", .485, .312, .022, .282, .930, -.068, .010)
    box("Dorso", "teal", .465, .297, .030, .282, .930, -.436, .012)
    for j in range(3):
        box("Riga", "frost", .176+j*.054, .034, .014, .218+.027*j, .862+j*.069, -.454)
    # Mount the reader on the console. Keep the screen in sight from the
    # campus camera and leave the right hand free to reach the stamp.
    box("Attacco", "navy", .146, .098, .148, .076, 1.164, -.200, .019)
    box("Braccio", "yellow", .107, .086, .402, .076, 1.225, -.002, .018)
    box("Lettore", "orange", .265, .155, .301, .076, 1.227, .202, .041)
    box("Visore", "navy", .229, .057, .216, .076, 1.135, .202, .015)
    box("Finestrella", "ink", .146, .044, .019, .076, 1.243, .348, .008)

    box("Portatimbro", "sea", .382, .054, .385, .548, .744, .228, .022)
    box("Inchiostro", "ink", .331, .021, .334, .548, .778, .228, .008)
    stamp = bands("Timbro", [(.130, .787, "rust"), (.148, .805, "rust"),
                  (.148, .854, "orange"), (.119, .872, "yellow"), (.056, .880, "cream"),
                  (.054, .915, "rust"), (.069, 1.016, "red"), (.103, 1.073, "red"),
                  (.103, 1.112, "orange"), (.079, 1.141, "orange")], 12)
    stamp.location = .548, -.228, 0

    # Open folio with layered leaves, binding, ribbon and a fat barcode.
    box("Coperta", "sea", 1.039, .052, .495, -.204, .742, .256, .019)
    box("Segnalibro", "red", .079, .012, .123, -.544, .769, .495)
    for x in (-.452, .044):
        box("Pagine", "ivory", .472, .054, .448, x, .793, .253, .012)
        box("Carta", "white", .459, .014, .435, x, .824, .253)
    box("Costa", "gold", .044, .066, .446, -.204, .795, .253, .010)
    for n, length in enumerate((.341, .240, .310, .281)):
        box("Riga", "blue" if n else "teal", length, .009, .031, -.629+length/2, .834, .114+.077*n)
    for offset, width in ((0, .031), (.05, .017), (.101, .043), (.156, .019), (.206, .028), (.256, .040), (.321, .023)):
        box("Codice", "ink", width, .009, .275, -.116+offset, .834, .256)
    bake("ledgerDesk", (2.1, 0, 0))


if __name__ == "__main__":
    cage()
    ledger()
    write_parts(Path.cwd()/"src/tycoon/art/quarantine.generated.ts", "tools/blender/quarantine.py")
