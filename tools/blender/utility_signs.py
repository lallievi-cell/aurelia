"""Small enamel medallions for the solid service-room piers. Units in metres."""
import sys
import math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import bake, badge, block, write_parts


def frame(color):
    block("Guarnizione","ink",(.514,.538,.036),(0,0,.018),.017)
    block("Smalto",color,(.474,.498,.024),(0,0,.047),.011)
    for x in (-.187,.187):
        block("Rivetto","cream",(.032,.032,.011),(x,.196,.064))


def sign(name, points, color="cream", depth=.068):
    badge(name,points,color,.014,0,0,depth)


def power():
    frame("yellow")
    sign("Saetta",[(-.144,-.027),(-.036,.203),(.099,.203),(-.006,-.027)],"navy")
    sign("Lampo",[(-.048,-.207),(.157,.038),(.0,.038)],"navy",.084)
    bake("boltTile")


def water():
    frame("petrol")
    pts=[(.139*math.cos(i*math.pi/10),-.036+.147*math.sin(i*math.pi/10)) for i in range(9,22)]
    sign("Goccia",[*pts,(0,.207)],"mint")
    sign("Luce",[(-.104,-.041),(-.063,.043),(-.033,.061),(-.053,-.04),(-.085,-.073)],"white",.084)
    bake("dropTile")


def workshop():
    frame("orange")
    sign("Chiave",[(-.18,-.116),(.005,.069),(.068,.006),(-.116,-.18)])
    sign("Base",[(.012,.003),(.112,-.013),(.055,.107),(-.012,.112)])
    sign("Braccio",[(.012,.003),(.064,.079),(.064,.189),(-.012,.112)],"cream",.083)
    sign("Ganascia",[(.112,-.013),(.189,.064),(.071,.064),(.012,.003)],"cream",.083)
    block("Attacco","navy",(.036,.036,.014),(-.122,-.122,.087))
    bake("wrenchTile")


if __name__=="__main__":
    power()
    water()
    workshop()
    write_parts(Path.cwd()/"src/tycoon/art/utilitySigns.generated.ts","tools/blender/utility_signs.py")
