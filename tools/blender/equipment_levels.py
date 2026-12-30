"""G2.7 · Sculpted upgrades inside the original instrument envelopes.
Run blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/equipment_levels.py
"""
from pathlib import Path
import sys
import bpy
import json
from math import atan2, hypot, pi

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import block, bands, bake, parts
from spectrometer import spectrometer


# Local millimetres. Keep small trim flat so adjacent bevels stay legible.
# Each row is baked onto a named static component.
# The rotating, sliding and luminous children keep their own geometry.
def b(color, w,h,d, x,y,z, bevel=0):
    return block("Insert",color,(w*.001,h*.001,d*.001),
                 (x*.001,y*.001,z*.001),bevel*.001 if bevel>=14 else 0)


def lathe(x,z,spec,y=0,front=False,n=12):
    o=bands("Turning",[(r*.001,h*.001,c) for r,h,c in spec],n)
    o.location=(x*.001,-z*.001,y*.001)
    if front:
        o.rotation_euler.x=pi/2


def bar(c,w,h,x0,y0,x1,y1,z):
    o=b(c,hypot(x1-x0,y1-y0)+w,w,h,(x1+x0)*.5,(y1+y0)*.5,z)
    o.rotation_euler.y=-atan2(y1-y0,x1-x0)


def pilot(level):
    # Reinforced drive and braces over the changing lid diameter.
    top=1410+110*(level-1)
    lathe(-230,0,[(151,top+3,"navy"),(160,top+35,"teal"),(160,top+72,"aqua"),
                  (137,top+89,"mint"),(122,top+89,"navy")],n=16)
    for s in (-1,1):
        for d in (-1,1):
            x=-230+s*(194+12*(level-2))
            b("petrol",64,113,97,x,top+9,165*d,13)
            b("yellow",76,39,109,x,top+48,165*d,12)
    # Protective rail along the outer side of the control bay.
    b("navy",53,457,374,694,868,-30,11)
    b("mint",67,310,49,702,858,93,12)
    if level==3:
        # A stronger silhouette on the right, clear of the impeller.
        lathe(567,-206,[(135,1431,"navy"),(137,1499,"sea"),(124,1521,"frost"),
                        (109,1532,"gold"),(109,1584,"yellow"),(72,1594,"cream")])
        for z in (-198,-81,36):
            b("yellow",58,48,53,702,1014,z,8)
        b("teal",245,67,86,453,1379,-210,18)
        b("mint",97,44,74,340,1375,-207,9)
    else:
        for i in range(3):
            b("aqua",41,37,184,712,772+i*89,-65,8)


def balance(_):
    # Tall shield and a spanning calibration bar. Leave the weighing dish,
    # centre dial and travelling probe uncovered on the two-level machine.
    for s in (-1,1):
        x=-400+s*239
        b("blue",58,452,391,x,934,23,19)
        b("yellow",49,376,53,x,975,219)
        b("navy",67,82,407,x,1138,23,16)
        b("frost",69,24,280,x,1182,-14)
    b("sky",488,56,133,-400,1145,-162,12)
    b("yellow",282,24,90,-400,1177,-163)


def hplc(level):
    # A cantilevered console pod and right-hand service cartridges.
    b("blue",526,85,348,462,1418,-257,23)
    b("aqua",436,27,42,462,1427,-81,11)
    for i in range(level-1):
        z=-129+197*i
        lathe(738,z,[(55,703,"ink"),(63,753,"navy"),(63,1010,"sky"),
                     (63,1070,"frost"),(53,1100,"gold")])
        b("navy",120,55,83,676,1031,z,14)
    if level==3:
        # The rail straddles the three upright caps.
        for x in (-624,107):
            b("navy",76,167,342,x,1527,-146,22)
            b("gold",78,80,74,x,1582,13,16)
        b("blue",736,100,123,-256,1577,-312,21)
        b("aqua",492,32,86,-256,1622,-310,10)
        b("gold",42,581,49,144,1034,305,11)
    else:
        b("navy",287,43,207,462,1465,-260,13)
        for i in (-1,0,1):
            b("frost",49,21,155,462+81*i,1487,-260)


def gmp(level):
    # 60 triangles even at the last tier. Expose both rails of the raised
    # shell over the line where its changing radius meets the stationary skid.
    for s in (-1,1):
        z=s*(483+20*(level-2))
        b("sea",421,77,74,-282,264,z)
        b("aqua" if level==2 else "yellow",283,43,73,-282,316,z)
    b("mint" if level==2 else "gold",64,489,494,777,539,-42)


def vessel(level):
    top=1220+(level-1)*100
    # Cast drive ring and two strong vertical jaws, with a dial at the top.
    lathe(-307,0,[(203,top+58,"navy"),(215,top+77,"petrol"),
                  (211,top+103,"aqua"),(152,top+116,"mint")],n=16)
    for s in (-1,1):
        b("petrol",109,638,105,-550,797,327*s,22)
        b("mint",57,431,119,-550,805,328*s,13)
        b("yellow",119,97,111,-548,1094,317*s,20)
    if level==3:
        for s in (-1,1):
            b("sea",152,109,91,-79,1226,334*s,19)
            b("yellow",113,71,103,-79,1226,335*s,14)
        lathe(-526,309,[(84,-47,"navy"),(88,8,"sea"),(68,25,"frost"),
                       (59,28,"teal")],1158,True)


def lcms(level):
    # Fluted coupling on the raised observation port, against the new head.
    for x in (11,673):
        b("blue",62,581,73,x,1065,374,16 if level==2 else 8)
        b("aqua",50,280,76,x,1057,398,11)
    for s in (-1,1):
        b("navy",135,92,108,341+251*s,1347,337,9)
        b("yellow",71,49,81,341+251*s,1357,367,11)
    # Secondary enclosure on the module stack.
    h=109+(level-2)*87
    b("navy",669,h,265,-422,1404+h/2,-294,27)
    for i in range(level+1):
        x=-422+155*(i-level*.5)
        b("teal" if level==2 else "gold",114,h-7,229,x,1429+h/2,-290,21 if level==2 and i!=1 else 10)
    if level==3:
        for z in (-244,115):
            b("gold",58,476,57,788,1066,z,13)
            b("white",60,86,59,788,1233,z,8)
        bar("mint",43,43,-735,1465,-655,1565,177)
        b("sea",61,317,71,-744,1319,177,12)
        b("navy",357,65,123,-501,1565,186,15)


def micro(level):
    h=1380+100*(level-1)
    b("navy",729,103,712,-400,h+2,-66,32)
    b("mint",571,41,38,-400,h+11,294,12)
    # Handled rack on top of the case. Number of vent pairs grows with it.
    for i in range(level):
        x=-400+192*(i-(level-1)/2)
        b("sky" if level==2 else "teal",158,76,487,x,h+73,-67,19)
        b("frost",92,41,334,x,h+95,-70,15)
    for s in (-1,1):
        x=-400+332*s
        b("blue",65,h-756,58,x,(h+755)/2,266,16)
        b("yellow",72,113,70,x,h-124,273,15)
    if level==3:
        for i in range(3):
            b("gold",112,46,89,-400+147*(i-1),h-131,292,11)


def assay(level):
    b("sea",338,74,547,569,1522,-35,23)
    b("mint",279,46,49,569,1528,237,14)
    for i in (-1,1):
        x=562+92*i
        b("teal",121,88,469,x,1576,-44,23)
        b("yellow",81,37,232,x,1618,-60,12)
    if level==3:
        for i in (-1,1):
            x=-164+201*i
            b("navy",89,117,127,x,1607,325,20)
            b("gold",61,57,134,x,1603,338,14)
        for z in (-212,-53,106):
            b("aqua",92,124,99,704,1442,z,19)


def rack(level):
    # Applied on the instanced edge of each shelf. Leave centre and gauge clear.
    for s in (-1,1):
        for z in (-507,507):
            b("teal" if level==2 else "orange",369,65,47,413*s,0,z,12)
            b("cream",217,29,25,413*s,3,z*1.043)
        if level==3:
            b("yellow",65,72,418,727*s,0,0,15)


def cold(level):
    # Drawer handles, side vents and locks. Preserve fan clearance.
    for s in (-1,1):
        for x in (105,624):
            b("sea",122,133,66,s*x,84,493,19)
            b("mint" if level==2 else "yellow",76,73,56,s*x,83,516,13)
        b("teal",48,115,739,s*788,85,0,12)
        if level==3:
            for z in (-212,0,212):
                b("frost",31,82,97,s*802,85,z,8)


def transformer(level):
    # Bus stiffeners above the moving pairs of windings. Side brackets
    # stand outside the swept radius of the pickup rings.
    for s in (-1,1):
        x=s*778
        b("navy",76,880,243,x,888,0,20)
        b("orange",80,510,174,x,959,0,16)
        bar("teal",76,242,s*752,1294,s*601,1506,0)
        b("gold",148,87,268,s*687,1456,0,19)
    if level==3:
        for d in (-1,1):
            b("teal",507,83,78,0,1519,174*d,17)
            for x in (-159,0,159):
                b("mint",83,102,92,x,1519,178*d,16)


def generator(level):
    # A fan grille with a central badge. All fixed ribs clear the swept fan.
    for s in (-1,1):
        b("navy",91,147,114,-322+s*284,1285,0,20)
    for i in (-1,0,1):
        b("teal" if level==2 else "gold",610 if i==0 else 484,46,53,
          -322,1361,i*143,15)
    for s in (-1,1):
        b("blue",61,53,358,-322+s*228,1360,0,18)
    lathe(-322,0,[(102,1372,"sea"),(103,1419,"navy"),
                  (73,1432,"mint"),(44,1447,"gold")])
    if level==3:
        for s in (-1,1):
            b("orange",455,111,85,434,1124,439*s,24)
            b("cream",255,55,89,434,1125,449*s,16)


def blister(level):
    # Frame the roll without covering the viewing apertures or pressing die.
    b("navy",725,115,136,-405,1422,-220,23)
    b("teal",504,68,142,-402,1476,-218,19)
    b("mint",304,44,149,-402,1493,-217,16)
    for s in (-1,1):
        b("gold",81,241,141,-406+s*327,1351,-225,19)
    b("teal",92,493,227,707,976,-270,22)
    if level==3:
        b("teal",273,178,246,-122,1509,-145,27)
        lathe(-125,-145,[(108,1586,"navy"),(120,1660,"sea"),
                         (108,1676,"gold"),(90,1695,"yellow")])
        for z in (-333,-199):
            b("yellow",51,356,64,762,979,z,12)


def bedside(level):
    # Forward visor above the cursor tips. The rear scan stays unobstructed.
    b("navy",1377,79,206,0,1557,129,22)
    b("aqua",831,57,79,0,1563,214,17)
    for s in (-1,1):
        x=s*678
        b("sea",97,581,134,x,1209,124,23)
        b("mint",56,193,78,x,1196,188,11)
        if level==3:
            b("blue",246,132,215,552*s,1604,108,28)
            for j in (-1,1):
                b("yellow",67,81,224,552*s+j*51,1614,112,21)


def hub(level):
    b("navy",1010,95,297,0,1378,-54,19)
    b("frost",642,38,53,0,1385,91,12)
    for s in (-1,1):
        x=s*653
        b("teal",298,101,319,x,1435,-178,21)
        b("mint",123,54,112,x,1467,-42,17)
        if level==3:
            b("gold",276,69,279,x,1513,-153,18)
            b("white",169,52,153,x,1555,-162,14)


def archive(level):
    # Rolled metal bookends and hinged index tabs on each folio.
    for s in (-1,1):
        b("teal",107,186,807,s*696,1467,-8,17)
        b("gold",111,77,591,s*696,1473,-10)
        b("navy",531,89,72,s*347,1509,370,12)
        b("cream",354,47,38,s*347,1510,406)
        if level==3:
            for z in (-125,121):
                b("orange",216,104,121,s*474,1627,z,16)
                b("yellow",128,58,87,s*474,1688,z)


# Keep the part key tied to the geometry cache of the original kit.
rows = {
    "reattore": ("pilotCase",pilot), "bilancia": ("calibrator",balance),
    "hplc": ("consoleCase",hplc), "reattore-gmp": ("gmp-base",gmp),
    "bioreattore": ("skirt",vessel), "lcms": ("spectrometer",lcms),
    "micro": ("atelier",micro), "saggi": ("assay-bench",assay),
    "scaffale": ("tray",rack), "freezer": ("cold-shelf",cold),
    "trasformatore": ("coil-body",transformer), "generatore": ("genset-body",generator),
    "blister": ("foil-station",blister), "monitor-1": ("bedside-console",bedside),
    "monitor-2": ("hub-console",hub), "dossier": ("dossier-body",archive),
}
target=Path("src/tycoon/art/equipmentLevels.generated.ts")
temporary=target.with_suffix(".tmp")
with temporary.open("w") as out:
    out.write("// Blender · tools/blender/equipment_levels.py · Y up, 1/1000 units.\n")
    spectrometer(compact=True)
    shell=bake("compactSpectrometer")
    bpy.data.batch_remove((*shell.children,shell))
    housing=parts["compactSpectrometer"]
    assert len(housing["paint"])==724
    out.write("export const compactSpectrometer="+json.dumps(housing,separators=(",",":"))+";\n")
    out.write("export const levelParts={\n")
    for item,(host,build) in rows.items():
        data=[]
        for level in ([2] if item=="bilancia" else [2,3]):
            build(level)
            key=item+str(level)
            section=bake(key)
            # Keep only the exported tables between independent variants.
            bpy.data.batch_remove((*section.children,section))
            if item=="lcms":
                # A fixed triangle budget per instrument, including its upgrades.
                assert len(housing["paint"])+len(parts[key]["paint"])==1028
            data.append(parts[key])
        out.write(json.dumps(item)+":"+json.dumps(dict(host=host,levels=data),separators=(",",":"))+",\n")
    out.write("};\n")
temporary.replace(target)
