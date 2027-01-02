"""Q3 · A lever stamp, a collating bench and the waiting folders.
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/verification.py
"""
from pathlib import Path
from math import pi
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


def chassis(c):
    tile('navy',1.486,.287,.976,0,.283,0,.045)
    tile(c,1.57,.076,1.01,0,.45,0,.029)
    for s in (-1,1):
        tile('ink',.381,.244,.038,0,.283,.48*s,.015)
        for i in (-1,1):
            tile('ink',.428,.12,.038,.47*i,.282,.48*s,.014)
        for j in range(-2,3):
            tile('steel',.031,.162,.063,.75*s,.28,.118*j).rotation_euler.x=.25


def check(x,y,z,k):
    # The two halves meet in the centre of the downstroke.
    for pts in [
        [(-.143,-.003),(-.049,-.102),(-.049,-.033),(-.108,.036)],
        [(-.049,-.102),(.147,.095),(.108,.134),(-.049,-.033)],
    ]:
        badge('Spunta',[(u*k,v*k) for u,v in pts],'cream',.014,x,y,z)


def walls():
    ring('ink',.223,.021,0,0,.011,True,24)
    ring('gold',.206,.021,0,0,.026,True,24)
    ring('petrol',.184,.021,0,0,.04,True,24)
    check(0,-.011,.054,1)
    bake('verificationSeal')
    # The runtime inserts up to three papers behind these pocket lips.
    tile('sea',.436,.354,.04,0,0,.021,.017)
    tile('teal',.41,.32,.026,0,0,.048,.011)
    for i in (-1,0,1):
        x=i*.13
        tile('ink',.116,.245,.018,x,.008,.064,.007)
        tile('yellow',.119,.118,.036,x,-.066,.091,.014)
        tile('rust',.071,.018,.013,x,-.057,.113)
    bake('documentTray',(.6,0,0))


def desk():
    chassis('gold')
    tile('petrol',1.431,.34,.907,0,.629,0,.052)
    tile('teal',1.578,.1,.988,0,.802,0,.039)
    tile('ivory',1.624,.086,1.043,0,.886,0,.033)
    for s in (-1,1):
        tile('navy',.606,.204,.049,s*.336,.615,.451,.016)
        tile('steel',.281,.048,.077,s*.336,.653,.47,.014)
        tile('sea',.392,.143,.045,s*.34,.636,-.455,.017)


def press():
    desk()
    # Broad cheek plates flank the press. The back has a matching enamel seal.
    tile('sea',1.377,.736,.266,0,1.252,-.313,.079)
    tile('aqua',1.408,.15,.32,0,1.483,-.319,.036)
    for s in (-1,1):
        x=.582*s
        tile('petrol',.303,.684,.716,x,1.224,-.095,.073)
        tile('teal',.347,.536,.694,x,1.338,-.094,.068)
        tile('navy',.247,.107,.451,x,1.606,-.04,.027)
        tile('mint',.181,.048,.378,x,1.66,-.04,.014)
        tile('navy',.215,.392,.089,x,1.306,.248,.025)
        for i in range(3):
            tile('yellow' if i==2 else 'aqua',.135,.049,.04,x,1.206+i*.093,.301)
        tile('steel',.066,.419,.439,s*.75,1.321,-.073,.027)
    ring('gold',.255,.062,0,1.294,-.466,True,20)
    ring('petrol',.209,.029,0,1.294,-.506,True,20)
    tile('cream',.186,.17,.024,0,1.294,-.522,.01)
    tile('rust',.091,.041,.028,0,1.294,-.537)
    # A folded case on the pad. Its top surface meets the die at y=1.055.
    tile('navy',.902,.044,.668,0,.946,.181,.02)
    tile('orange',.708,.025,.604,0,.978,.181)
    tile('orange',.217,.025,.08,-.211,.978,.459)
    tile('white',.646,.066,.543,0,1.022,.181,.012)
    for i in range(3):
        tile('teal',.026,.009,.277,.244-.049*i,1.059,.128)
    tile('petrol',.721,.179,.491,0,1.534,-.002,.062)
    tile('gold',.837,.154,.368,0,1.614,.056,.045)
    ring('navy',.223,.074,0,1.688,.157,False,20)
    ring('teal',.165,.036,0,1.545,.261,True,18)
    check(0,1.54,.286,.8)
    bake('pressBody',(0,0,-2))
    # The shaft remains inside the brass guide throughout the stroke.
    bands('Timbro',[(.215,0,'rust'),(.228,.031,'ink'),(.291,.055,'orange'),
         (.291,.115,'gold'),(.255,.148,'yellow'),(.101,.165,'steel'),
         (.101,.692,'steel'),(.146,.717,'red'),(.282,.741,'orange'),
         (.317,.784,'orange'),(.31,.82,'orange'),(.235,.847,'yellow'),
         (.128,.862,'yellow')],20)
    ring('cream',.082,.02,0,.875,0)
    bake('sealStamp',(0,1.261,-1.843))


def bench():
    desk()
    # Staggered folders stand behind the transfer track, tabs visible from above.
    tile('sea',1.461,.491,.132,0,1.161,-.424,.034)
    for i in range(6):
        x=(i-2.5)*.217
        h=[.643,.728,.61][i%3]
        c=['yellow','aqua','orange'][i%3]
        tile('navy',.194,h,.324,x,.919+h/2,-.255,.02)
        tile(c,.115,.105,.278,x,.912+h,-.256,.019)
        tile(c,.172,h-.071,.054,x,.956+h/2,-.088,.015)
        tile('white',.11,.198,.027,x,.797+h,-.05)
        tile('frost',.131,h-.141,.235,x,.895+h/2,-.394)
        for j in range(2):
            tile('ink',.077,.027,.015,x,.829+h-j*.069,-.031)
    tile('teal',1.528,.209,.088,0,.993,-.046,.021)
    tile('sea',1.548,.086,.535,0,.964,.247,.032)
    for s in (-1,1):
        tile('gold',.128,.323,.492,s*.706,1.103,.241,.042)
        tile('steel',1.302,.06,.062,0,1.039,.237+s*.144,.015)
        tile('aqua',.297,.065,.041,s*.477,1.222,-.49)
    bake('resultsBench',(2,0,-2))
    tile('teal',.587,.113,.449,0,0,0,.02)
    tile('gold',.603,.04,.436,0,.057,0,.016)
    tile('yellow',.175,.034,.077,.178,.057,.219)
    tile('white',.528,.069,.361,0,.109,0,.018)
    tile('petrol',.077,.013,.323,-.177,.147,0)
    for i in range(3):
        tile('steel',.254-i*.039,.013,.029,.064-.019*i,.147,-.104+i*.081)
    ring('red',.07,.02,.164,.156,.086)
    bake('resultFolder',(1.675,1.102,-1.763))


walls()
press()
bench()
write_parts(Path(__file__).resolve().parents[2]/'src/tycoon/art/verification.generated.ts',
            'tools/blender/verification.py')
