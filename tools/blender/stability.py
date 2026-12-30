"""Solstizio · day and night cabinet, filing chest and pop-up calendar."""
import math
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import bake, badge, bands, block, write_parts


def box(name, color, w, h, d, x, y, z, bevel=0):
    return block(name, color, (w, h, d), (x, y, z), bevel)


def dot(name, color, r, h, x, y, z, sides=18):
    disc = bands(name, [(r, -h/2, color), (r, h/2, color)], sides)
    disc.location = x, -z, y
    return disc


def sun(x, y, z):
    # Large roof symbol for the foreshortened campus camera.
    dot("Bagliore", "orange", .168, .027, x, y, z)
    dot("Sole", "yellow", .140, .028, x, y+.014, z)
    for i in range(8):
        a = i * math.pi / 4
        ray = box("Raggio", "yellow", .104, .028, .043,
                  x+.261*math.cos(a), y, z+.261*math.sin(a), .009)
        ray.rotation_euler.z = -a


def crescent(x, y, z):
    # Small studs and a crescent on the opposite face of the chamber.
    dot("Luna", "cream", .241, .019, x, y, z).rotation_euler.x = math.pi/2
    dot("Ombra", "navy", .209, .022, x-.095, y+.057, z-.017).rotation_euler.x = math.pi/2
    for u,v,r in ((-.23,-.086,.053),(-.115,.115,.074),(.237,.154,.052)):
        badge("Stella", [(0,-r),(.66*r,0),(0,r),(-.66*r,0)], "mint", .013,
              x+u,y+v,z-.036)


def chamber():
    # Build the cabinet around an actual recessed stage. Two rails flank
    # the lift. The pane is a separate transparent material in the game.
    box("Zoccolo", "ink", 1.53,.298,.985, 0,.289,0, .044)
    box("Guarnizione", "purple", 1.557,.067,1.005, 0,.439,0, .018)
    box("Scocca", "ivory", 1.529,1.105,.634, 0,.938,-.164, .095)
    box("Interno", "navy", 1.042,.958,.093, -.223,.938,.168, .027)
    box("Cielo", "sea", .943,.851,.028, -.223,.934,.223, .010)
    for i in range(3):
        box("Gradiente", ("petrol","teal","aqua")[i], .874,.105,.012, -.223,1.07+i*.103,.242)
    for x in (-.626,.18):
        box("Guida", "steel", .042,.801,.045, x,.929,.269)
        box("Rotaia", "ink", .022,.791,.027, x,.928,.294)

    # Padded door rim with a solid hinge and a rounded copper pull.
    for s in (-1,1):
        x=-.223+.507*s
        box("Spalla", "purple", .115,1.041,.411, x,.943,.303, .038)
        box("Bordo", "plum", .096,1.004,.037, x,.943,.514, .015)
        box("Profilo", "ink", 1.082,.089,.415, -.223,.943+.46*s,.309, .020)
        box("Bordo", "lilac", 1.050,.048,.036, -.223,.943+.473*s,.517, .009)
        box("Cerniera", "lilac", .097,.141,.064, -.731,.94+.263*s,.517, .014)
        box("Perno", "ink", .087,.060,.094, .283,.943+.141*s,.521, .014)
    box("Maniglia", "gold", .061,.362,.063, .283,.943,.551, .015)
    for i in range(2):
        shine = box("Luce sul vetro", "mint", .035,.121-i*.032,.010,
                    -.537+i*.061,1.285+i*.013,.509)
        shine.rotation_euler.y = .544

    # A violet control tower with an exaggerated thermometer on top.
    box("Torre", "lilac", .419,1.108,.412, .558,.937,.289, .065)
    box("Cornice", "plum", .368,.781,.053, .556,1.043,.493, .025)
    box("Scala", "ink", .303,.724,.025, .556,1.045,.525, .011)
    box("Tubo", "cream", .076,.491,.014, .51,1.091,.543, .006)
    box("Colonna", "orange", .046,.292,.010, .51,1.004,.553)
    dot("Bulbo", "yellow", .086,.032,.51,.851,.546).rotation_euler.x = math.pi/2
    for i in range(5):
        box("Indice", "mint" if i < 3 else "yellow", .051+i%2*.036,.027,.014,
            .622,1.01+i*.073,.543)
    box("Pulsantiera", "plum", .319,.126,.041, .557,.570,.495,.019)
    box("Cappello", "purple", 1.592,.161,1.012, 0,1.448,0,.065)
    box("Piastra cielo", "navy", .835,.042,.801,-.221,1.529,0,.016)
    sun(-.221,1.548,0)
    box("Condotto", "plum", .362,.04,.74, .508,1.525,0,.014)
    for i in range(5):
        box("Aletta", "lilac", .288,.038,.058, .508,1.549,(i-2)*.128,.012)

    # Side and rear remain identifiable after a camera turn.
    for sign in (-1,1):
        box("Targa", "navy", .350,.273,.074, 0,.283,.509*sign,.029)
        for side in (-1,1):
            box("Feritoia", "shadow", .317,.078,.031,.435*side,.289,.491*sign,.013)
        for i in range(4):
            box("Presa", "purple", .034,.051,.365, sign*.764,.625+i*.092,-.136,.014)
    box("Targa notte", "navy", .788,.777,.076, .215,.967,-.489,.036)
    crescent(.215,.967,-.538)
    for i in range(6):
        box("Radiatore", "plum", .312,.044,.051,-.471,.707+i*.092,-.491,.009)
    bake("climateCabinet")

    # The lift travels as one rigid piece fully behind the glass.
    box("Culla", "aqua", .847,.088,.205,0,0,0,.023)
    box("Bordo", "mint", .810,.028,.019,0,.015,.106)
    for i,col in enumerate(("orange","aqua","lilac")):
        x=(i-1)*.247
        box("Blocco", col, .181,.226,.166,x,.159,.006,.035)
        box("Fascia", "cream", .169,.076,.031,x,.156,.081,.013)
        box("Tappo", "yellow" if i==0 else "white", .159,.048,.156,x,.287,.005,.013)
    bake("climateCarrier",(-.223,.602,.369))


def handle(x, y, z, col):
    box("Portacartellino", "ink", .274,.11,.022,x,y,z,.009)
    box("Cartellino", "cream", .196,.061,.014,x,y,z+.016)
    box("Segnalibro", col, .052,.062,.015,x-.072,y,z+.025)


def archive():
    # Low card catalogue, two drawer banks and a freestanding flip date.
    box("Pedana", "plum", 1.544,.289,.677, 0,.286,-.138,.038)
    box("Fondo", "ink", 1.489,.618,.061, 0,.671,-.438,.019)
    for sign in (-1,1):
        box("Spalla", "ivory", .085,.624,.684, .718*sign,.668,-.128,.028)
        box("Rivetto", "gold", .038,.129,.367,.756*sign,.676,-.140,.013)
        box("Piastra", "navy", .369,.268,.298,0,.286,.341*sign,.031)
        box("Piedino", "lilac", .106,.155,.184,.619*sign,.278,.219,.027)
    box("Poggiapiedi", "ink", 1.523,.104,.329,0,.199,.341,.021)
    for s in (-1,1):
        for x in (-.442,.442):
            box("Binario di stato", "navy", .367,.105,.049, x,.285,.484*s,.015)
    box("Montante", "purple", .060,.563,.589,0,.669,-.096,.013)
    for y in (.393,.663):
        box("Binario", "ink", 1.416,.041,.641,0,y,-.101,.009)
    for x,y,col,mark in [(-.351,.529,"teal","gold"),(.351,.529,"purple","mint"),
                          (.351,.797,"orange","ink")]:
        box("Cassetto", col, .623,.240,.613,x,y,-.072,.026)
        handle(x,y,.237,mark)

    box("Ripiano", "navy",1.592,.104,.783,0,.972,-.114,.035)
    box("Profilo", "gold",1.542,.033,.739,0,1.024,-.114,.011)
    for i,(col,height) in enumerate((("purple",.333),("lilac",.379),("teal",.316),
                                      ("orange",.381),("cream",.342))):
        x=.106+i*.133
        y=1.039+height/2
        box("Faldone",col,.123,height,.400,x,y,-.142,.014)
        for s in (-1,1):
            box("Adesivo","ivory" if i!=4 else "plum",.075,.114,.019,x,y+.035,-.142+.202*s)
            box("Codice","ink",.059,.024,.016,x,y-.086,-.142+.206*s)
    for i,col in enumerate(("ink","sky","white")):
        box("Scheda",col,.549,.035,.157,.370,1.057+i*.035,.163,.012)

    # Flip date reads as a calendar even at a three-quarter view.
    box("Cavalletto","plum",.710,.431,.229,-.364,1.243,-.137,.030)
    box("Copertina","purple",.746,.427,.118,-.364,1.253,.011,.036)
    box("Pagina","cream",.664,.314,.033,-.364,1.212,.079,.014)
    box("Fascia","orange",.676,.094,.048,-.364,1.401,.078,.012)
    for x in (-.565,-.163):
        box("Anello","ink",.067,.154,.205,x,1.426,.029,.026)
    for r in range(2):
        for c in range(3):
            box("Giorno","yellow" if r+c==1 else "purple",.065,.071,.013,
                -.61+c*.104,1.155+r*.121,.102,.006)
    for w,x,y,a in ((.126,-.209,1.173,.71),(.212,-.114,1.224,-.93)):
        box("Spunta","teal",w,.056,.024,x,y,.109,.009).rotation_euler.y=a

    box("Scheda posteriore","lilac",1.321,.449,.028,0,.697,-.474,.008)
    for side in (-1,1):
        box("Raccoglitore","purple",.532,.223,.026,.316*side,.660,-.511,.012)
        box("Linguetta","purple",.204,.083,.027,.412*side,.801,-.510,.010)
        box("Nome","cream",.251,.051,.021,.316*side,.674,-.531)
    bake("dateCabinet",(2.25,0,0))

    # Open file drawer and staggered tabs are all one sliding mesh.
    box("Fondo","navy", .603,.041,.599,0,-.093,-.296,.014)
    for s in (-1,1):
        box("Fianco","purple", .028,.144,.575,s*.287,-.033,-.287,.008)
    for i,col in enumerate(("cream","aqua","yellow","lilac")):
        z=-.083-.118*i
        box("Fascicolo",col,.504,.162,.042,0,.006,z,.009)
        box("Linguetta",col,.144,.044,.045,(-.139 if i%2 else .139),.093,z,.008)
    box("Maschera","lilac",.623,.240,.053,0,0,0,.020)
    handle(0,0,.031,"orange")
    bake("dateDrawer",(1.899,.797,.207))


if __name__ == "__main__":
    chamber()
    archive()
    write_parts(Path.cwd()/"src/tycoon/art/stability.generated.ts","tools/blender/stability.py")
