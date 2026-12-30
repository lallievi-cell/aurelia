"""LC-MS shell shared by discovery.py and equipment_levels.py."""
from math import pi
from atelier_parts import block, bands


def block_local(label, color, w,h,d, x,y,z, bevel=0):
    return block(label,color,(w,h,d),(x,y,z),bevel)


def spectrometer(compact=False):
    # The upper modules replace the small bevels on the cartridges and
    # cabinet rim. Keep both large concentric bezels at full resolution.
    # Analytical instrument. The cockpit is fitted at three different heights.
    for i in range(3):
        y=.796+i*.204
        block_local("Modulo","navy",.677,.198,.695,-.42,y,-.106,.02)
        block_local("Maschera","frost",.593,.142,.043,-.42,y,.249,0 if compact else .012)
        for j,c in enumerate(["petrol","aqua","orange"]):
            block_local("Spia",c,.055,.059,.017,-.36+.08*j,y,.277)
        block_local("Display","ink",.196,.069,.018,-.565,y,.277)
    block_local("Serbatoio","blue",.622,.114,.566,-.42,1.355,-.106,.028)
    for i in range(3):
        block_local("Tappo","mint",.106,.078,.152,-.605+.18*i,1.438,-.055,0 if compact else .019)
    block_local("Cabina","blue",.83,.728,.775,.341,1.053,-.081,.046 if compact else .059)
    block_local("Portello","sea",.709,.605,.08,.342,1.056,.325,.035)
    for i,(c,r) in enumerate([("gold",.253),("ink",.204),("aqua",.147),("petrol",.086)]):
        n=10 if compact and i>=2 else 12
        o=bands("Oblò",[(r,-.039/2,c),(r,.039/2,c)],n)
        o.rotation_euler.x=pi/2
        o.location=.339,-(.37+.029*i),1.057
    block_local("Cornice","sky",.034,.442,.508,.755,1.045,-.065,0 if compact else .01)
    for j in range(4):
        block_local("Fessura","sea",.015,.221,.034,.773,1.042,-.193+j*.087)
    for side in (-1,1):
        block_local("Fascia","sky",.177,.39,.015,.34+side*.18,1.051,-.471)
