"""M5b.1 · Dispatch desk, splitter, call terminal and wall fittings.
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/campus_network.py
"""
from pathlib import Path
from math import pi
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import bake, bands, block, write_parts


def tile(color,w,h,d,x,y,z,b=0):
    return block("Smalto",color,(w,h,d),(x,y,z),min(b,.43*min(w,h,d)))


def stud(color,r,h,x,y,z,n=12):
    ob=bands("Ghiera",[(r,-h/2,color),(r,h*.28,color),(r*.85,h/2,color)],n)
    ob.rotation_euler.x=pi/2
    ob.location=x,-z,y


def bus(x,y,z,scale):
    # Three enamel terminals and a gold feed rising from a single brass pivot.
    def line(w,h,a,b,c="mint"):
        tile(c,w*scale,h*scale,.012,a*scale+x,b*scale+y,z)
    line(.29,.012,0,.017)
    line(.012,.098,0,-.038)
    for sx in (-1,0,1):
        line(.012,.055,sx*.143,.049)
        stud("cream",.036*scale,.017,x+sx*.143,y+.083*scale,z+.007)
        stud("teal",.026*scale,.019,x+sx*.143,y+.083*scale,z+.012)
    stud("gold",.05*scale,.023,x,y-.085*scale,z+.01)
    stud("yellow",.031*scale,.022,x,y-.085*scale,z+.018)


def fittings():
    tile("navy",.431,.342,.038,0,0,.022,.018)
    tile("aqua",.407,.317,.017,0,0,.043,.008)
    tile("ink",.388,.294,.012,0,0,.055)
    bus(0,0,.067,1)
    bake("networkMap")

    tile("petrol",.419,.305,.048,0,0,.027,.02)
    tile("yellow",.43,.037,.093,0,.15,.051,.011)
    tile("cream",.361,.042,.016,0,.095,.056)
    for s in (-1,1):
        x=.093*s
        tile("ink",.116,.182,.014,x,-.036,.056,.006)
        tile("steel",.068,.022,.057,x,.044,.079,.007)
        tile("red" if s<0 else "teal",.114,.024,.016,x,.095,.068)
    bake("serviceKeys",(.6,0,0))

    # A separate medallion for the room wall, clear of the decor slot.
    stud("ink",.223,.022,0,0,.011,20)
    stud("aqua",.203,.022,0,0,.026,20)
    stud("navy",.189,.022,0,0,.04,20)
    bus(0,0,.057,.88)
    bake("networkTile",(1.2,0,0))


def chassis(color):
    tile("navy",1.497,.296,.966,0,.284,0,.042)
    tile(color,1.576,.063,1.011,0,.433,0,.027)
    for side in (-1,1):
        tile("ink",.361,.244,.041,0,.283,.479*side,.019)
        for s in (-1,1):
            tile("ink",.414,.122,.043,.465*s,.282,.482*side,.017)
        for i in range(-2,3):
            tile("steel",.027,.158,.057,.754*side,.278,.139*i).rotation_euler.x=.27


def console():
    chassis("aqua")
    for s in (-1,1):
        tile("petrol",.298,.327,.833,.565*s,.622,0,.042)
        tile("yellow",.22,.04,.021,.565*s,.663,.416)
    tile("ink",1.579,.128,1.083,0,.817,0,.039)
    tile("cream",1.628,.094,1.086,0,.902,0,.04)
    tile("navy",1.321,.565,.129,0,1.199,-.343,.05)
    tile("aqua",1.457,.655,.19,0,1.322,-.267,.085)
    tile("petrol",1.387,.57,.125,0,1.32,-.181,.055)
    tile("ink",1.298,.496,.046,0,1.324,-.11,.02)
    bus(0,1.324,-.079,1.64)
    for side in (-1,1):
        x=.49*side
        for j in range(5):
            h=.163+.049*((2*j+side)%4)
            tile("mint" if j<3 else "yellow",.031,h,.021,x+(j-2)*.049,1.165+h/2,-.073)
        tile("teal",.296,.036,.021,x,1.515,-.073)
        for i in range(4):
            tile("steel",.212,.03,.046,x,1.18+.075*i,-.41,.008)
        tile("petrol",.227,.079,.381,.619*side,.982,.219,.032)
        for i in range(3):
            tile("orange" if i==0 else "mint",.149,.043,.071,.619*side,1.04,.111+i*.103,.012)
    tile("ink",.878,.053,.376,0,.972,.226,.018)
    for i in range(3):
        for j in range(8):
            tile("steel" if i else "aqua",.084,.026,.067,(j-3.5)*.099,1.009,.12+i*.103)
    tile("gold",.823,.063,.039,0,.804,.544,.012)
    tile("cream",.49,.304,.049,0,1.293,-.433,.018)
    tile("petrol",.427,.252,.024,0,1.293,-.469,.01)
    bus(0,1.284,-.492,.8)
    bake("networkDesk",(0,0,-2))

    # Mechanical set-point slider on the control desk.
    tile("gold",.145,.044,.062,0,0,0,.018)
    tile("white",.026,.018,.052,0,.026,0)
    bake("networkSlide",(-.325,.975,.477-2))


def splitter():
    chassis("gold")
    tile("petrol",1.501,.168,.886,0,.539,0,.061)
    for x in (-.48,0,.48):
        rings=[(.214,.596,"ink"),(.22,.668,"blue"),(.194,.694,"cream"),
               (.165,.702,"teal"),(.156,.731,"mint"),(.156,1.315,"aqua"),
               (.17,1.321,"white"),(.205,1.334,"cream"),(.204,1.417,"navy"),
               (.148,1.445,"petrol"),(.095,1.458,"gold"),(.095,1.554,"orange")]
        tube=bands("Fusibile",rings,16)
        tube.location.x=x
        for side in (-1,1):
            tile("navy",.078,.584,.038,x,1.01,side*.155)
            for i in range(4):
                tile("mint",.049,.079,.026,x,.824+i*.12,side*.18)
    for s in (-1,1):
        tile("navy",.126,.942,.185,.695*s,1.083,0,.047)
        tile("cream",.138,.108,.216,.695*s,1.211,0,.041)
    tile("orange",1.544,.134,.277,0,1.543,0,.046)
    tile("yellow",1.427,.058,.241,0,1.63,0,.028)
    tile("ink",.64,.063,.152,0,1.677,0,.023)
    for x in (-.18,0,.18):
        tile("mint",.103,.016,.085,x,1.716,0,.006)
    bake("splitterBody",(2,0,-2))
    for x in (-.48,0,.48):
        ring=bands("Contatto",[(.18,-.045,"navy"),(.214,-.036,"gold"),(.214,.034,"yellow"),
                                 (.187,.046,"white"),(.172,.046,"ink")],16)
        ring.location.x=x
    tile("blue",1.282,.064,.035,0,0,-.212,.012)
    bake("splitterCollars",(2,.772,-2))


def terminal():
    chassis("orange")
    tile("petrol",1.342,.362,.859,0,.631,0,.07)
    tile("orange",1.485,.471,.929,0,.935,0,.092)
    tile("yellow",1.531,.067,.971,0,1.042,0,.032)
    for side in (-1,1):
        tile("ink",.847,.176,.052,-.177,.872,side*.459,.022)
        tile("cream",.706,.031,.027,-.177,.894,side*.49)
        tile("red",.255,.238,.052,.455,.876,side*.461,.024)
        stud("cream",.084,.057,.455,.876,side*.498)
        tile("petrol",.073,.024,.018,.455,.876,side*.533)
        tile("petrol",.024,.073,.018,.455,.876,side*.533)
        tile("navy",.171,.729,.293,side*.582,1.4,-.203,.041)
        for i in range(3):
            tile("steel",.051,.095,.171,.731*side,.829,.2*i-.203,.015)
    tile("cream",1.482,.609,.3,0,1.584,-.185,.104)
    tile("navy",1.376,.534,.183,0,1.579,-.077,.063)
    tile("ink",1.213,.399,.034,0,1.583,.028,.011)
    tile("yellow",.611,.052,.021,0,1.578,.051)
    for s in (-1,1):
        x=s*.367
        stud("teal" if s<0 else "orange",.177,.056,x,1.581,.061,18)
        for i in range(1 if s<0 else 2):
            tile("white",.065,.205,.032,x+(i-.5)*.117 if s>0 else x,1.58,.103,.015)
        for j in range(4):
            tile("navy",.376,.038,.053,s*.338,1.459+j*.074,-.327,.011)
        tile("ink",.488,.097,.225,s*.399,1.168,.233,.042)
        tile("aqua" if s<0 else "yellow",.381,.074,.158,s*.399,1.231,.233,.027)
    tile("ink",.328,.073,.168,0,1.895,-.185,.029)
    bake("dispatchBody",(4,0,-2))
    tile("ivory",.525,.029,.225,0,0,0,.012)
    tile("gold",.049,.018,.187,-.202,.018,0)
    for i in range(3):
        tile("navy",.224-.037*i,.016,.02,.027,.018,.051*i-.054)
    bake("dispatchTicket",(3.823,.842,-1.53))


fittings()
console()
splitter()
terminal()
write_parts(Path(__file__).resolve().parents[2]/"src/tycoon/art/campusNetwork.generated.ts",
            "tools/blender/campus_network.py")
