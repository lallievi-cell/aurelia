"""R7 · Two demand paths across a curved panel and their wall file.
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/market_projector.py
"""
from pathlib import Path
from math import pi
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import bake, bands, block, solid, write_parts


def tile(c, w, h, d, x, y, z, bevel=0):
    return block('Smalto', c, (w,h,d), (x,y,z), min(bevel, .43*min(w,h,d)))


def ring(c, r, h, x, y, z, front=False):
    part = bands('Lente', [(r, -h/2, c), (r, h*.28, c), (r*.89, h/2, c)], 16)
    if front:
        part.rotation_euler.x = pi/2
    part.location = x, -z, y


def arc(x):
    return -.292 + .34*x*x


def ribbon(color, path, h, z, depth):
    # Every cross section follows the same parabola as the screen.
    verts, faces = [], [(3,2,1,0)]
    for i, (x, y) in enumerate(path):
        for dy, dz in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            verts.append((x,y+dy*h/2,arc(x)+z+dz*depth/2))
        if i:
            for side in range(4):
                a = (i-1)*4+side
                b = (i-1)*4+(side+1)%4
                faces.append((a,b,b+4,a+4))
    faces.append(tuple(range(len(verts)-4,len(verts))))
    solid('Nastro',verts,faces,[color]*len(faces))


def screen():
    for c, w, h, y, z, depth in [
        ('blue',.86,.936,1.464,-.084,.149),
        ('yellow',.842,.91,1.464,-.033,.077),
        ('navy',.821,.88,1.464,-.001,.052),
        ('ink',.775,.768,1.464,.023,.016),
        ('sea',.752,.012,1.65,.034,.008),
        ('sea',.752,.012,1.28,.034,.008),
        ('blue',.752,.014,1.464,.035,.009),
        ('gold',.818,.067,1.729,-.161,.016),
    ]:
        ribbon(c,[(i*w/10,y) for i in range(-10,11)],h,z,depth)
    for j in range(-3,4):
        x=j*.195
        tile('sea',.013,.715,.01,x,1.464,arc(x)+.034)
    # Self-supporting rear shell and hinge, visible from the opposite camera.
    tile('ink',.403,.655,.107,0,1.224,-.43,.034)
    tile('blue',.293,.495,.05,0,1.221,-.491,.021)
    for j in range(3):
        tile('sky',.184,.031,.024,0,1.281+j*.049,-.518)
    for s in [-1,1]:
        tile('gold',.051,.837,.167,.854*s,1.464,-.125,.021).rotation_euler.z=.51*s
        tile('navy',.189,.171,.246,.607*s,1.006,-.232,.042)
        ring('yellow',.059,.029,.607*s,1.01,-.111,True)


def desk():
    tile('navy',1.486,.287,.976,0,.283,0,.045)
    tile('gold',1.573,.067,1.013,0,.446,0,.026)
    tile('blue',1.507,.351,.927,0,.619,0,.045)
    tile('frost',1.624,.142,1.055,0,.851,0,.047)
    tile('navy',1.493,.037,.573,0,.931,.199,.015)
    for s in [-1,1]:
        tile('ink',.381,.244,.038,0,.283,.48*s,.015)
        for i in [-1,1]:
            tile('ink',.428,.12,.038,.47*i,.282,.48*s,.014)
        for j in range(-2,3):
            tile('shadow',.028,.167,.068,.756*s,.28,.118*j).rotation_euler.x=.25
        tile('navy',.629,.241,.043,.357*s,.629,.469,.016)
        tile('steel',.29,.044,.067,.357*s,.677,.491,.014)
        tile('ink',.41,.137,.044,.422*s,.628,-.461,.013)
        tile('ink',.045,.174,.547,.753*s,.613,0,.014)
        for j in range(-2,3):
            tile('sky',.019,.096,.043,.78*s,.611,.096*j)
        # Paired consoles use the same two colours as the chart.
        tile('steel',.409,.049,.36,.457*s,.966,.228,.02)
        tile('ink',.369,.041,.328,.457*s,.988,.228,.017)
        tile('mint' if s<0 else 'yellow',.299,.024,.123,.457*s,1.018,.16,.009)
        for j in [-1,0,1]:
            tile('cream',.075,.033,.072,.457*s+j*.11,1.02,.306,.013)
    for y,r,c in [(.973,.203,'ink'),(1.013,.185,'yellow'),(1.052,.15,'teal'),(1.083,.115,'aqua')]:
        ring(c,r,.05,0,y,.237)
    screen()
    bake('projectorBody')


def graph(key, c, path):
    # The origin lies on the central axis. Animate the height, never the Z
    # coordinates, so the two forecasts stay attached to the curved glass.
    points=[(-.674 + j*.112, (.11 if y > 0 else -.11) + .62*y) for j,y in enumerate(path)]
    ribbon(c,points,.052,.061,.024)
    for x,y in [points[0],points[-1]]:
        ring(c,.053,.028,x,y,arc(x)+.066,True)
        ring('white',.026,.012,x,y,arc(x)+.084,True)
    bake(key,(0,1.464,0))


def archive():
    tile('blue',.434,.352,.048,0,0,.024,.019)
    tile('navy',.401,.322,.018,0,0,.053,.007)
    for s in [-1,1]:
        x=.096*s
        tile('ink',.164,.264,.016,x,.002,.068,.006)
        tile('teal' if s<0 else 'gold',.168,.129,.026,x,-.071,.09,.015)
        tile('cream',.084,.034,.008,x,-.067,.107,.004)
        tile('navy',.049,.012,.006,x,-.067,.114)
    tile('yellow',.409,.021,.033,0,-.158,.061,.007)
    bake('scenarioArchive',(1.2,1.45,0))


desk()
graph('forecastHigh','mint',[.043,.059,.141,.112,.079,.136,.203,.177,.144,.16,.215,.269,.266])
graph('forecastLow','yellow',[-.048,-.092,-.071,-.066,-.141,-.189,-.152,-.122,-.179,-.253,-.231,-.219,-.256])
archive()
write_parts(Path(__file__).resolve().parents[2]/'src/tycoon/art/marketProjector.generated.ts',
            'tools/blender/market_projector.py')
