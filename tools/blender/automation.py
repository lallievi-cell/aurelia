"""P3–P4 · Industrial automation, with paired luminous route terminals.
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/automation.py
"""
from pathlib import Path
from math import pi, sin, cos
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, write_parts


def tile(c, w, h, d, x, y, z, bevel=0):
    return block('Smalto', c, (w,h,d), (x,y,z), min(bevel, .43*min(w,h,d)))


def ring(c, r, h, x, y, z, front=False, n=16):
    part = bands('Ghiera', [(r, -h/2, c), (r, h*.28, c), (r*.89, h/2, c)], n)
    if front:
        part.rotation_euler.x = pi/2
    part.location = x, -z, y
    return part


def emblem(scale, x, y, z):
    # Two linked stations, surrounded by the three ribs of a pulse.
    for i in range(-1, 2):
        tile('mint', .022*scale, (.17-.07*abs(i))*scale,.012,x+i*.037*scale,y,z)
    for s in (-1, 1):
        tile('aqua', .07*scale, .016*scale, .012, x+s*.084*scale, y, z)
        ring('yellow', .041*scale, .024,x+s*.135*scale,y,z,True,12)
        ring('ink', .022*scale, .018,x+s*.135*scale,y,z+.012,True,10)


def panels():
    ring('ink',.223,.021,0,0,.011,True,24)
    ring('lilac',.206,.021,0,0,.026,True,24)
    ring('plum',.193,.021,0,0,.04,True,24)
    emblem(.94,0,0,.057)
    bake('signalTile')
    tile('plum',.435,.353,.034,0,0,.022,.016)
    tile('lilac',.409,.322,.016,0,0,.044,.007)
    tile('ink',.39,.305,.015,0,0,.058)
    emblem(.79,0,.057,.074)
    for s in (-1, 1):
        tile('steel',.013,.113,.014,s*.11,-.019,.073)
        tile('plum',.127,.093,.021,s*.11,-.082,.078,.008)
        tile('cream',.072,.012,.021,s*.11,-.129,.077)
    bake('signalMap',(.6,0,0))


def chassis(c):
    tile('navy',1.486,.287,.976,0,.283,0,.045)
    tile(c,1.57,.076,1.01,0,.45,0,.029)
    for s in (-1,1):
        tile('ink',.381,.244,.038,0,.283,.48*s,.015)
        for i in (-1,1):
            tile('ink',.428,.12,.038,.47*i,.282,.48*s,.014)
        for j in range(-2,3):
            tile('steel',.031,.162,.063,.75*s,.28,.118*j).rotation_euler.x=.25


def console():
    chassis('lilac')
    # Raised wings of the switchboard wrap around the operator.
    for s in (-1, 1):
        tile('plum',.293,.343,.762,s*.561,.643,0,.045)
        tile('lilac',.232,.065,.781,s*.561,.641,0,.015)
    tile('ink',1.604,.127,1.092,0,.813,0,.042)
    tile('cream',1.649,.092,1.103,0,.902,0,.037)
    tile('plum',1.324,.828,.193,0,1.308,-.385,.085)
    tile('purple',1.56,.749,.213,0,1.441,-.246,.088)
    tile('navy',1.482,.666,.112,0,1.439,-.141,.035)
    tile('ink',1.399,.575,.047,0,1.443,-.092,.019)
    for s in (-1,1):
        x=s*.496
        for j in range(5):
            h=.11+.07*((j*2+s)%5)
            tile('yellow' if j==2 else 'aqua',.05,h,.029,x+(j-2)*.072,1.216+h/2,-.061)
            tile('steel',.246,.052,.052,x,1.197+j*.094,-.481,.009)
        tile('lilac',.349,.035,.031,x,1.663,-.06)
        tile('navy',.235,.104,.453,s*.625,.982,.2,.034)
        for j in range(4):
            tile('mint' if j<2 else 'yellow',.149,.032,.064,s*.625,1.046,.042+.101*j,.011)
    ring('gold',.268,.067,0,1.437,-.051,True,24)
    ring('plum',.239,.04,0,1.437,-.009,True,24)
    emblem(1.175,0,1.437,.023)
    tile('purple',.531,.316,.038,0,1.38,-.489,.017)
    # A recessed keyboard and a near slider. Track matches the contact rig.
    tile('navy',.909,.042,.299,0,.968,.222,.019)
    for i in range(3):
        for j in range(8):
            tile('steel' if i==0 else 'mint' if i==2 else 'lilac',.087,.039,.06,
                 (j-3.5)*.106,1.002,.136+i*.086)
    tile('ink',.842,.021,.104,0,.952,.477)
    bake('controlDesk',(0,0,-2))
    tile('orange',.148,.069,.081,0,0,0,.012)
    tile('yellow',.163,.027,.094,0,.032,0,.01)
    tile('white',.023,.014,.073,0,.049,0)
    bake('controlFader',(-.325,.998,-1.523))


def relay():
    chassis('gold')
    tile('plum',1.453,.238,.924,0,.602,0,.054)
    tile('purple',1.515,.089,.97,0,.711,0,.036)
    # Four antenna fins shield the lifting primary coil.
    for s in (-1,1):
        for j in (-1,1):
            x,z=s*.588,j*.297
            tile('plum',.182,1.057,.223,x,1.154,z,.05)
            tile('yellow',.178,.104,.227,x,1.53,z,.017)
            tile('cream',.162,.251,.195,x,1.705,z,.044)
            for i in range(4):
                tile('aqua',.127,.068,.033,x,.897+.139*i,z+.112*j)
        tile('lilac',.245,.126,.914,s*.588,1.309,0,.034)
    rings=[(.42,.731,'ink'),(.446,.801,'navy'),(.422,.847,'cream'),(.322,.889,'teal'),
           (.296,.91,'white'),(.296,1.548,'aqua'),(.328,1.58,'mint'),(.385,1.631,'plum'),
           (.383,1.754,'navy'),(.34,1.779,'lilac'),(.228,1.784,'ink'),(.216,1.822,'gold'),
           (.134,1.855,'yellow'),(.097,1.868,'white')]
    bands('Avvolgimento',rings,24)
    for i in range(8):
        a=i*pi/4
        tile('mint',.056,.553,.062,.275*cos(a),1.222,.275*sin(a))
    bake('relayBody',(2,0,-2))
    # A hollow ring never intersects the central spindle.
    import bpy
    for y,r,c in [(-.066,.033,'orange'),(0,.058,'yellow'),(.059,.024,'cream')]:
        bpy.ops.mesh.primitive_torus_add(major_radius=.38,minor_radius=r,
            major_segments=24,minor_segments=6,location=(0,0,y))
        from atelier_parts import materials
        bpy.context.object.data.materials.append(materials[c])
    bake('relayCoil',(2,1,-2))


def bench():
    chassis('aqua')
    tile('petrol',1.426,.316,.854,0,.615,0,.046)
    tile('teal',1.588,.105,.961,0,.794,0,.038)
    tile('cream',1.606,.086,1.032,0,.876,0,.036)
    tile('navy',1.288,.075,.682,0,.941,.079,.028)
    # A travelling plotter head above two parallel traces.
    for s in (-1,1):
        tile('ink',.133,.656,.661,s*.708,1.149,.02,.036)
        tile('yellow',.117,.271,.593,s*.708,1.401,.021,.04)
        tile('steel',1.399,.065,.065,0,1.408,s*.201+.028)
        tile('mint',1.194,.022,.167,0,.991,s*.139+.058)
        tile('plum',.445,.269,.147,s*.34,1.127,-.409,.054)
        tile('lilac',.449,.084,.162,s*.34,1.233,-.408,.026)
        for i in range(7):
            tile('ink',.056,.015,.048+.027*((i+int(s))%4),.144*(i-3),1.007,s*.139+.058)
        for j in range(3):
            tile('navy',.052,.081,.197,s*.716,.62,.231*(j-1),.014)
    tile('gold',.656,.071,.031,0,.827,.51,.011)
    bake('plotterBody',(4,0,-2))
    tile('plum',.307,.249,.536,0,0,.024,.065)
    tile('purple',.327,.096,.553,0,.083,.024,.03)
    tile('lilac',.252,.046,.425,0,.148,.024,.017)
    for s in (-1,1):
        ring('steel',.075,.124,0,-.169,s*.139+.058)
        ring('orange',.061,.081,0,-.257,s*.139+.058)
        ring('yellow',.032,.078,0,-.332,s*.139+.058)
    bake('plotterHead',(3.56,1.401,-2))



def order_card(x, y, z, s, k):
    # The round and twin bar magnets can be read independently of colour.
    def sheet(c, w, h, d, i, j, dz):
        tile(c, w*k, h*k, d*k, x+i*k, y+j*k, z+dz*k)
    sheet('cream',.39,.493,.04,0,0,0)
    sheet('white',.36,.445,.014,0,0,.022)
    sheet('mint' if s<0 else 'yellow',.386,.09,.034,0,.178,.018)
    if s<0:
        ring('petrol',.066*k,.035*k,x,y+.199*k,z+.048*k,True,12)
    else:
        for i in (-1,1):
            sheet('rust',.056,.122,.027,i*.054,.195,.048)
    for i in range(3):
        w = .272 if i!=1 else .195
        sheet('sea' if i<2 else 'steel',w,.035,.016,(w-.263)*.5,.061-.092*i,.037)


def selector():
    # Two magnetic job slips, one travelling transfer shuttle. The back
    # supports the same paired routes when the camera turns around.
    chassis('teal')
    tile('petrol',1.473,.296,.878,0,.615,-.028,.059)
    tile('frost',1.59,.162,1.068,0,.813,0,.049)
    tile('ink',1.49,.048,.978,0,.907,0,.022)
    tile('teal',1.398,.785,.234,0,1.303,-.299,.078)
    tile('navy',1.543,.238,.258,0,1.678,-.305,.079)
    for s in (-1,1):
        x=s*.403
        tile('aqua' if s<0 else 'yellow',.62,.854,.30,x,1.418,-.241,.079)
        tile('ink',.537,.704,.151,x,1.399,-.13,.052)
        order_card(x,1.408,-.046,s,1)
        tile('steel',.398,.356,.089,x,1.336,-.418,.026)
        for j in range(3):
            tile('sea',.301,.036,.026,x,1.236+.09*j,-.47)
        tile('teal',.137,.552,.572,s*.713,1.13,.214,.044)
        tile('frost',.146,.124,.603,s*.713,1.289,.214,.028)
        tile('navy',.219,.118,.622,s*.713,1.413,.214,.039)
        tile('sea',.377,.098,.083,x,.621,.384,.029)
        for j in range(4):
            tile('mint' if s<0 else 'gold',.071,.02,.308,s*(.266+.103*j),.941,.214)
        tile('steel',1.478,.069,.072,0,1.083,.214+s*.159,.022)
    tile('navy',.527,.699,.172,0,1.322,-.39,.05)
    ring('ink',.194,.103,0,1.625,-.157,True,24)
    ring('gold',.153,.061,0,1.625,-.094,True,24)
    ring('ink',.122,.027,0,1.625,-.05,True,24)
    for s in (-1,1):
        tile('cream',.101,.031,.018,0,1.625+.038*s,-.031)
        badge('Freccia',[(.095*s,0),(.028*s,.036*s),(.028*s,-.036*s)],
              'cream',.018,0,1.625+.038*s,-.031)
    bake('selectorBody',(6,0,-2))
    tile('orange',.327,.24,.512,0,.069,0,.041)
    tile('yellow',.396,.122,.546,0,.18,0,.032)
    tile('cream',.285,.062,.378,0,.251,0,.029)
    tile('ink',.25,.087,.027,0,.058,.261,.013)
    tile('mint',.149,.039,.023,0,.056,.281)
    for s in (-1,1):
        tile('petrol',.039,.026,.204,s*.049,.286,0)
    bake('selectorShuttle',(5.58,1.083,-1.786))


def order_board():
    tile('sea',.436,.362,.031,0,0,.021,.011)
    tile('aqua',.424,.343,.019,0,0,.043,.008)
    tile('ink',.397,.317,.016,0,0,.058,.007)
    for s in (-1,1):
        order_card(s*.098,.042,.064,s,.412)
        tile('petrol',.143,.063,.018,s*.098,-.107,.073)
    bake('orderBoard',(1.2,0,0))


panels()
selector()
order_board()
console()
relay()
bench()
write_parts(Path(__file__).resolve().parents[2]/'src/tycoon/art/automation.generated.ts',
            'tools/blender/automation.py')
