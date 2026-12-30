"""B3 · Four toy-scale pieces for the ice-blue suite. Blender 4.3.2."""
from pathlib import Path
import math
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, materials, solid, write_parts


# Local swatches keep this suite recognisable beside the warm warehouse.
for key, value in dict(indigo="27365f", ice="ecf8ff", pool="31c6e8",
                       polar="9adcea", sapphire="16649c", dusk="3a5584").items():
    colors[key] = value
    material = bpy.data.materials.new(key)
    material.diffuse_color = [pow(int(value[i:i+2], 16)/255, 2.2) for i in (0, 2, 4)] + [1]
    materials[key] = material


def box(name, color, w, h, d, x, y, z, bevel=0):
    return block(name, color, (w, h, d), (x, y, z), bevel)


def roundel(name, x, y, z, rings, sides=16, face=0):
    obj = bands(name, rings, sides)
    obj.location = x, -z, y
    obj.rotation_euler.x = face*math.pi/2
    return obj


def socket(x, y, z):
    for side in (-1, 1):
        box("Sede luminosa", "ink", .345, .266, .044, x, y, z*side, .017)


def corners():
    # Embedded tabs on the upper lip of both plinth widths.
    for side in (-1, 1):
        for x in (-.653, .653):
            box("Paraspigolo", "yellow", .127, .016, .037, x, .147, side*.535)
            box("Bordo", "ice", .051, .016, .037, x*.822, .147, side*.535)


def console():
    corners()
    # The two low consoles share the same dock and rear service plate.
    box("Zoccolo", "indigo", 1.510, .117, .905, 0, .195, 0, .018)
    box("Corpo", "ice", 1.592, .412, .955, 0, .398, 0, .045)
    box("Collare", "pool", 1.616, .066, .967, 0, .583, 0, .017)
    box("Piano", "indigo", 1.654, .068, 1.019, 0, .632, 0, .025)
    socket(0, .397, .483)
    for s in (-1, 1):
        for x in (-.459, .459):
            box("Sportello", "polar", .442, .292, .037, x, .397, s*.477, .015)
            box("Presa", "sapphire", .224, .062, .043, x, .465, s*.499, .015)
            for i in range(3):
                box("Taglio", "dusk", .059, .037, .015, x+(i-1)*.091, .330, s*.499)
        box("Spalla", "dusk", .031, .253, .579, .795*s, .387, 0, .012)
        for z in (-.153, 0, .153):
            box("Feritoia", "ink", .014, .145, .074, .815*s, .399, z)


def isolator():
    console()
    # Chubby diving-bell silhouette, with a pair of enamel portholes
    # large enough to recognise even behind the blue screen highlights.
    box("Scocca", "sapphire", 1.539, .975, .852, 0, 1.132, 0, .131)
    box("Cintura", "pool", 1.603, .086, .924, 0, .687, 0, .024)
    for sx in (-1, 1):
        box("Costola", "ice", .153, .857, .878, .707*sx, 1.116, 0, .068)
        box("Guarnizione", "indigo", .034, .557, .573, .780*sx, 1.082, 0, .015)
        box("Fianco", "sapphire", .020, .474, .502, .800*sx, 1.082, 0)
        box("Staffa", "orange", .040, .344, .089, .815*sx, 1.079, 0, .015)
        for z in (-.165, .165):
            box("Rilievo", "pool", .014, .261, .048, .811*sx, 1.083, z)
    for face in (-1, 1):
        box("Bordo", "indigo", 1.346, .706, .085, 0, 1.090, .421*face, .039)
        box("Vetro", "sapphire", 1.265, .613, .043, 0, 1.090, .453*face, .018)
        for x in (-.470, .467):
            box("Riflesso", "pool", .226, .038, .008, x, 1.333, .476*face)
        if face == 1:
            for x in (-.306, .306):
                roundel("Oblò", x, 1.057, .470, [
                    (.244, 0, "indigo"), (.244, .021, "indigo"), (.216, .038, "ice"),
                    (.181, .039, "polar"), (.154, .054, "orange"), (.135, .055, "yellow"),
                    (.131, .036, "rust"), (.103, .049, "indigo"),
                    (.068, .059, "dusk")], 18, face)
                box("Luce", "polar", .070, .024, .011, x-.032, 1.090, .528, .004)
        else:
            box("Pannello", "pool", 1.13, .412, .026, 0, 1.061, -.482, .010)
            for x in (-.414, .414):
                for i in range(4):
                    box("Asole", "indigo", .167, .031, .015, x, .944+i*.076, -.502)
            box("Schermo", "ink", .558, .354, .048, 0, 1.060, -.501, .016)
    box("Cupola", "ice", 1.618, .263, 1.014, 0, 1.524, 0, .097)
    box("Sottotetto", "indigo", 1.139, .094, .046, 0, 1.499, .498, .021)
    box("Binario", "indigo", 1.225, .094, .647, 0, 1.660, 0, .038)
    box("Vetrocamera", "pool", 1.137, .045, .567, 0, 1.705, 0, .018)
    for x in (-.393, .393):
        box("Banda", "ice", .051, .027, .582, x, 1.730, 0, .007)
    for i in range(5):
        box("Luce zenitale", "sapphire", .087, .016, .408, (i-2)*.139, 1.732, 0)
    bake("polarCabinet")


def line():
    console()
    # The cantilever deliberately leaves the front and both sides of the
    # little carousel open to the game camera. No transparent sorting.
    roundel("Piatto", -.279, .665, 0, [(.435, 0, "ink"), (.435, .044, "sapphire"),
             (.402, .062, "pool"), (.350, .062, "ice"), (.327, .071, "indigo")], 24)
    for x in (-.650, .092):
        box("Segno", "yellow", .064, .028, .077, x, .732, 0, .009)
    box("Montante", "ice", .497, .942, .856, .504, 1.097, 0, .069)
    box("Cuffia", "indigo", .545, .420, .933, .505, 1.345, 0, .065)
    box("Telaio", "pool", .502, .083, .874, .506, 1.090, 0, .027)
    box("Avambraccio", "indigo", .942, .253, .365, .089, 1.438, 0, .046)
    for s in (-1, 1):
        box("Maschera", "sapphire", .367, .293, .063, .508, 1.336, .451*s, .025)
        box("Quadrante", "ink", .315, .229, .035, .508, 1.340, .486*s, .013)
        for x in (.418, .508, .598):
            box("Tasto", "orange" if x==.598 else "pool",
                .057, .067, .039, x, .967, .426*s, .014)
        box("Inserto", "ice", .752, .095, .023, .087, 1.440, .184*s, .010)
    for i in range(5):
        box("Griglia", "dusk", .022, .049, .543, .750, .766+i*.065, 0)
    roundel("Testa", -.279, 0, 0, [(.101, 1.173, "mint"), (.134, 1.211, "pool"),
             (.178, 1.220, "indigo"), (.189, 1.289, "dusk"), (.217, 1.314, "yellow"),
             (.217, 1.522, "orange"), (.166, 1.564, "yellow"), (.132, 1.576, "indigo"),
             (.113, 1.633, "ice"), (.088, 1.641, "polar")], 16)
    box("Tetto", "pool", .466, .109, .774, .501, 1.570, 0, .037)
    for i in range(3):
        box("Spia", "indigo", .250, .094, .092, .509, 1.661, (i-1)*.177, .021)
    bake("polarPress", (2.4, 0, 0))


def wheel():
    # A toy candy wheel rotating as one mesh. Outer radius is deliberately
    # small so even a conservative swept AABB lies inside the registered dock.
    roundel("Giostra", 0, 0, 0, [(.251, 0, "indigo"), (.270, .024, "sapphire"),
            (.270, .067, "pool"), (.246, .083, "ice")], 20)
    roundel("Mozzo", 0, 0, 0, [(.097, .082, "ink"), (.097, .112, "orange"),
            (.072, .153, "yellow"), (.058, .171, "ice")], 10)
    for i in range(5):
        t = i*math.tau/5
        x, z = math.sin(t)*.187, math.cos(t)*.187
        color = "yellow" if i == 0 else "polar"
        roundel("Caramella", x, 0, z, [(.079, .081, "indigo"), (.079, .114, "indigo"),
                (.070, .117, "sapphire"), (.070, .235, color), (.050, .257, "ice"),
                (.064, .267, "indigo"), (.064, .310, "orange" if i == 0 else "pool"),
                (.046, .324, "ice")], 8)
    bake("polarCarousel", (2.121, .736, 0))


def gust(side):
    # Rolled ends on two thick gusts, visible on the cabinet's short side.
    verts, faces, shades = [], [], []
    y = .730 + .092*side
    path = [(0, .282), (0, 0)] + [(i*math.pi/12, 0) for i in range(1, 17)]
    for i, (angle, lead) in enumerate(path):
        for x, radius in ((.784, .118), (.804, .118), (.804, .066), (.784, .066)):
            verts.append((x, y + side*(.092-radius*math.cos(angle)),
                          -.108+lead-radius*math.sin(angle)))
        if i:
            for j in range(4):
                a, b = 4*(i-1)+j, 4*(i-1)+(j+1)%4
                faces.append((a,b,b+4,a+4))
                shades.append("ice" if j == 1 else "polar")
    faces.extend([(3,2,1,0),tuple(range(len(verts)-4,len(verts)))])
    if side > 0:
        faces = [tuple(reversed(f)) for f in faces]
    solid("Soffio", verts, faces, shades+["polar"]*2)


def air():
    corners()
    # A twin-height tower, large scoops on both sides, a turbine clearly
    # visible from overhead. The side cabinet stays low to reveal the lip.
    box("Basamento", "indigo", 1.545, .135, .991, 0, .203, 0, .040)
    box("Fascia", "pool", 1.570, .073, 1.013, 0, .286, 0, .020)
    box("Torre", "ice", .961, 1.256, .988, -.284, .935, 0, .110)
    box("Cabina", "sapphire", .611, 1.014, .923, .469, .787, 0, .061)
    box("Spalla", "indigo", .619, .236, .945, .465, 1.254, 0, .038)
    box("Cielo", "ice", .584, .072, .884, .465, 1.385, 0, .025)
    socket(.474, 1.245, .476)
    for s in (-1, 1):
        box("Presa", "indigo", .688, 1.009, .049, -.285, .907, s*.489, .023)
        for i in range(6):
            y = .533+i*.147
            box("Aletta", "pool" if i in (0, 5) else "polar",
                .579, .066, .061, -.285, y, s*.526, .014).rotation_euler.x = s*.34
        box("Maniglia", "orange", .063, .574, .063, .726, .712, s*.458, .017)
        box("Porta", "ice", .389, .672, .058, .436, .724, s*.462, .022)
        box("Scanalatura", "indigo", .297, .530, .024, .436, .729, s*.495, .008)
        gust(s)
    box("Insegna", "indigo", .033, .742, .684, .773, .738, 0, .014)
    box("Filo", "yellow", .019, .040, .327, .795, .730, .091, .009)
    for i in range(4):
        box("Incavo", "sapphire", .316, .015, .068, .495, 1.425, -.250+.166*i)
    for i in range(4):
        box("Intaglio", "dusk", .028, .656, .076, -.758, .904, -.287+i*.191, .009)
    roundel("Turbina", -.284, 0, 0, [(.462, 1.512, "indigo"), (.467, 1.591, "indigo"),
             (.478, 1.618, "pool"), (.478, 1.683, "sapphire"), (.439, 1.719, "ice"),
             (.386, 1.719, "polar"), (.365, 1.685, "indigo"), (.306, 1.684, "pool"),
             (.286, 1.642, "sapphire")], 28)
    bake("polarTower", (4.8, 0, 0))


def fan():
    for i in range(5):
        t = math.tau*i/5
        c, s = math.cos(t), math.sin(t)
        outline = [(.064, -.048), (.164, -.087), (.251, -.046),
                   (.250, .028), (.153, .047), (.064, .035)]
        pts = [(c*x-s*z, y+z*.31, s*x+c*z) for y in (.022, .051) for x,z in outline]
        faces = [tuple(range(6)), tuple(reversed(range(6, 12)))]
        for j in range(6):
            k = (j+1) % 6
            faces.append((j,j+6,k+6,k))
        solid("Pala", pts, faces, ["sapphire", "pool" if i == 0 else "ice"]+["polar"]*6)
    roundel("Testa", 0, 0, 0, [(.092, 0, "navy"), (.099, .061, "indigo"),
            (.083, .098, "orange"), (.063, .112, "yellow"), (.028, .112, "ice")], 12)
    bake("polarImpeller", (4.516, 1.668, 0))


def tunic(s):
    # A cut-out jacket with short sleeves and a V-neck above the bench.
    outline = [(-.174, -.198), (.174, -.198), (.174, .042), (.256, -.001),
               (.307, .125), (.122, .222), (.054, .165), (-.054, .165),
               (-.122, .222), (-.307, .125), (-.256, -.001), (-.174, .042)]
    z = -.280+s*.188
    badge("Casacca", outline, "ice", .045, 0, .894, z)
    box("Cerniera", "sapphire", .021, .348, .012, 0, .877, z+s*.024)
    box("Tasca", "pool", .089, .079, .012, -.084*s, .907, z+s*.024)
    box("Etichetta", "gold", .093, .033, .013, -.084*s, .943, z+s*.028)
    for sx in (-1, 1):
        box("Colletto", "polar", .069, .124, .019, sx*.074, 1.038,
            z+s*.026).rotation_euler.y = sx*.619


def bench():
    corners()
    box("Cassa", "indigo", 1.524, .329, .954, 0, .304, 0, .041)
    socket(0, .310, .481)
    for x in (-.462, .462):
        for s in (-1, 1):
            box("Scomparto", "sapphire", .486, .234, .033, x, .312, .479*s, .012)
            box("Cassetto", "polar", .422, .174, .028, x, .302, .492*s, .012)
            box("Presa", "dusk", .188, .049, .028, x, .351, .507*s, .011)
    box("Panca", "ice", 1.578, .113, 1.009, 0, .495, 0, .042)
    box("Seduta", "pool", 1.294, .115, .495, 0, .576, .235, .053)
    for x in (-.702, .702):
        box("Angolare", "orange", .108, .143, .514, x, .570, .235, .038)
        box("Bordo", "ice", .057, .642, .365, x, .860, -.280, .016)
    box("Schienale", "indigo", 1.417, .636, .340, 0, .864, -.280, .033)
    box("Cornice", "pool", 1.506, .083, .415, 0, 1.181, -.280, .025)
    for s in (-1, 1):
        tunic(s)
        for x in (-.488, .488):
            for i, tint in enumerate(("polar", "ice", "yellow" if x>0 else "pool")):
                if i == 2 and x > 0 and s > 0:
                    continue  # This folded kit moves on its own shelf.
                box("Pieghe", tint, .306, .104, .216, x, .637+i*.120,
                    -.280+.131*s, .029)
            box("Mensola", "ice", .343, .042, .239, x, .943, -.280+.135*s, .009)
            box("Targhetta", "dusk", .266, .129, .064, x, 1.055, -.280+.167*s, .018)
    bake("polarBench", (7.2, 0, 0))


if __name__ == "__main__":
    isolator()
    line()
    wheel()
    air()
    fan()
    bench()
    write_parts(Path.cwd()/"src/tycoon/art/sterile.generated.ts", "tools/blender/sterile.py")
