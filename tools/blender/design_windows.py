"""A drafting window, a shopfront awning and a shielded porthole."""
import sys
import math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import bake, badge, block, write_parts


def rect(name,c,w,h,d,x,y,z,b=0):
    return block(name,c,(w,h,d),(x,y,z),b if b>=.018 else 0)


def panel(name,case,lip,glass):
    rect("Telaio",case,1,.606,.164,0,0,0,.038)
    for side in (-1,1):
        rect("Guarnizione",lip,.94,.523,.012,0,0,side*.091,.004)
        rect("Vetro",glass,.887,.462,.009,0,0,side*.104)
        for j in range(2):
            x=-.396+.113*j
            w=.059 if j==0 else .024
            badge("Riflesso",[(x,-.225),(x+w,-.225),(x+w+.15,.226),(x+.15,.226)],
                  "mint" if j else "sky",.006,0,0,side*.113)
        if name=="draftPane":
            for j in range(-4,5):
                rect("Scala","frost",.013,.11 if j%2==0 else .056,.007,j*.089,-.151,side*.121)
            rect("Matita","yellow",.31,.064,.03,.203,.098,side*.131)
            rect("Gomma","red",.068,.064,.03,.392,.098,side*.131)
            badge("Punta",[(-.022,.098),(.048,.066),(.048,.130)],"cream",.028,0,0,side*.131)
        elif name=="shopPane":
            for j in range(-4,5):
                c="red" if j%2==0 else "ivory"
                rect("Mantovana",c,.099,.149,.065,.099*j,.179,side*.141,.012)
            rect("Davanzale","sky",.884,.054,.047,0,-.214,side*.127,.01)
        else:
            for j in range(3):
                rect("Indicatore","mint",.037,.044,.014,.235+.063*j,-.144,side*.125)
            rect("Battuta","steel",.036,.441,.014,.205,0,side*.123)
    bake(name)


def shield():
    points=[(0,-.219),(.167,-.084),(.167,.146),(0,.215),(-.167,.146),(-.167,-.084)]
    for i,(r,c) in enumerate([(1,"ink"),(.90,"yellow"),(.78,"petrol")]):
        badge("Scudo",[(x*r,y*r) for x,y in points],c,.011,0,0,i*.012)
    badge("Segno",[(-.024,-.085),(.108,.065),(.078,.095),(-.054,-.055)],"mint",.008,0,0,.035)
    badge("Segno",[(-.115,.006),(-.024,-.085),(.008,-.053),(-.083,.038)],"mint",.009,0,0,.041)
    bake("designShield")


if __name__=="__main__":
    panel("draftPane","petrol","aqua","sea")
    panel("shopPane","navy","sky","blue")
    panel("safetyPane","sea","mint","petrol")
    shield()
    write_parts(Path.cwd()/"src/tycoon/art/designWindows.generated.ts","tools/blender/design_windows.py")
