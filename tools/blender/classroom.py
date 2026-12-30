"""B9 · Aula di formazione. Run from the repository root.
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/classroom.py
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, materials, parts, write_parts

for key,value in dict(birch="ffd38b",oak="ae6237",slate="11574f",chalk="82e2da",
                      corn="ffc440",azure="328dc2",deep="22395e",leaf="7bc891",
                      cloud="a4def7",poppy="ed5345").items():
    mat=materials["cream"].copy()
    mat.name=key
    mat.diffuse_color=[pow(int(value[i:i+2],16)/255,2.2) for i in (0,2,4)]+[1]
    materials[key]=mat
    colors[key]=value


def box(c,w,h,d,x,y,z,b=0):
    return block("Joinery",c,(w,h,d),(x,y,z),min(b,.42*min(w,h,d)))


def turn(profile,x,y,z,s=0,n=12):
    obj=bands("Turning",profile,n)
    obj.location=(x,-z,y)
    obj.rotation_euler.x=s*pi/2
    return obj


def dot(c,r,x,y,z,s=1,d=.014):
    turn([(r,0,c),(r,d,c)],x,y,z,s)


def stroke(c,x,y,u,v,z,w=.025,d=.012):
    line=box(c,hypot(u-x,v-y)+.005,w,d,(x+u)/2,(y+v)/2,z)
    line.rotation_euler.y=-atan2(v-y,u-x)


def cap(x,y,z,s=1,r=1):
    """Gold tassel and mortarboard, repeated on the back of the classroom furniture."""
    box("azure",.28*r,.11*r,.026,x,y-.067*r,z,.024)
    badge("Mortarboard",[(u*r,v*r) for u,v in ((-.27,0),(0,-.089),(.27,0),(0,.089))],
          "corn",.024,x,y,z+s*.022)
    box("cream",.016,.134*r,.013,x+.181*r,y-.061*r,z+s*.039)
    dot("corn",.029*r,x+.181*r,y-.135*r,z+s*.042,s)


def books(x,y,z):
    for i,c in enumerate(("azure","poppy","corn")):
        v=y+i*.057
        u=x+.019*(i%2)
        box(c,.286,.055,.198,u,v+.028,z,.008)
        box("cream",.264,.031,.199,u,v+.028,z+.008)
        box(c,.051,.041,.218,u-.112,v+.028,z,.007)


def seat(x,teacher,tutor):
    # Shared desk cushion centres x=±.4,z=.48. Teacher on the .14 platform.
    z=.36 if teacher else .48
    top=.473 if teacher else .32
    cloth="corn" if teacher or (tutor and x>0) else "azure" if x<0 else "aqua"
    if teacher:
        turn([(.171,.14,"deep"),(.171,.166,"blue"),(.066,.2,"deep"),
              (.044,.2,"gold"),(.044,.377,"steel")],x,0,z)
    else:
        for i in (-1,1):
            for j in (-1,1):
                u=x+.16*i
                v=z+.13*j
                box("deep",.046,.23,.046,u,.136,v,.009)
                box("steel",.054,.042,.054,u,.024,v,.008)
    w=.35 if teacher else .46
    d=.275 if teacher else .337
    back=.517 if teacher else .648
    box("deep",w,.063,d,x,top-.082,z,.024)
    box(cloth,w-.008,.079,d,x,top-.0395,z,.034)
    for i in (-1,1):
        box("deep",.038,.232,.054,x+i*w*.34,top+.018,back-.032,.008)
    box("deep",w+.01,.267,.071,x,top+.19,back-.001,.032)
    box(cloth,w-.025,.216,.047,x,top+.195,back-.029,.022)
    box("birch",w-.095,.149,.032,x,top+.19,back+.015,.014)
    box("oak",.129,.032,.011,x,top+.203,back+.029,.005)


def qualifications():
    for s in (-1,1):
        x=.55*s
        box("deep",.353,.618,.799,x,.445,0,.044)
        box("azure",.365,.044,.807,x,.181,0,.015)
        for i in range(3):
            y=.293+i*.174
            box("blue",.31,.155,.05,x,y,.411,.02)
            box("gold",.157,.046,.039,x,y+.015,.444,.011)
            box("cream",.093,.025,.014,x,y-.038,.442)
            box("steel",.235,.028,.022,x,y,-.398)
        box("gold",.034,.6,.068,s*.696,1.158,-.421,.013)
    box("deep",.782,.417,.81,0,.532,0,.03)
    box("oak",1.529,.067,.88,0,.769,0,.025)
    box("birch",1.57,.062,.928,0,.804,0,.026)
    box("deep",1.50,.675,.114,0,1.1675,-.4,.043)
    box("gold",1.414,.037,.119,0,1.471,-.4,.014)
    for x in (-.48,0,.48):
        trim="corn" if not x else "oak"
        box(trim,.423,.521,.063,x,1.161,-.324,.02)
        box("white",.37,.47,.02,x,1.161,-.289,.008)
        box("blue",.252,.038,.012,x,1.323,-.275)
        for i in range(3):
            box("shadow",.237-.041*i,.015,.013,x,1.253-i*.043,-.274)
        for s in (-1,1):
            stroke("poppy",x,1.076,x+.037*s,.97,-.265,.042)
        dot("gold",.069,x,1.072,-.255)
        dot("corn",.044,x,1.072,-.239)
    cap(0,1.19,-.467,-1,1.69)
    for i in (-1,1):
        for j in range(3):
            box("azure",.026,.255-j*.053,.015,i*(.524+.064*j),1.156,-.462)
    books(-.557,.836,-.076)
    box("blue",.596,.016,.363,-.141,.842,.17,.009)
    box("white",.511,.012,.332,-.16,.855,.18)
    for j in range(3):
        box("sky",.31-.04*j,.006,.019,-.176,.863,.099+.054*j)
    # A linked paper strip runs under the stamping head.
    box("deep",.428,.041,.26,.267,.855,.19,.012)
    box("cream",.427,.009,.213,.266,.88,.19)
    dot("poppy",.063,.24,.884,.19,0,.006)
    box("deep",.258,.284,.297,.583,.978,.021,.034)
    box("azure",.212,.163,.025,.583,1.005,.177,.011)
    stroke("cream",.509,1.013,.55,.967,.193,.026)
    stroke("cream",.55,.967,.644,1.05,.193,.026)
    # Guide and crosshead keep the seal attached during its full stroke.
    box("deep",.133,.203,.133,.583,1.203,.107,.023)
    box("gold",.449,.067,.145,.419,1.304,.159,.025)
    turn([(.079,0,"blue"),(.079,.067,"blue"),(.058,.093,"deep")],.24,1.269,.19)
    bake("certificateBody")
    turn([(.085,0,"poppy"),(.091,.018,"deep"),(.091,.054,"deep"),(.038,.08,"gold"),
          (.033,.136,"oak"),(.074,.176,"oak"),(.074,.231,"poppy"),(.048,.254,"poppy"),
          (.026,.254,"steel"),(.026,.451,"steel")],0,0,0)
    bake("certificateStamp",(.24,.89,.19))


def shared(tutor):
    for s in (-1,1):
        x=.4*s
        seat(x,False,tutor)
        box("deep",.098,.539,.414,.7*s,.315,-.272,.022)
        box("blue",.153,.068,.676,.7*s,.037,-.271,.023)
        box("corn",.11,.105,.424,.7*s,.172,-.272,.013)
        for i in (-1,1):
            box("steel",.134,.043,.097,.7*s,.024,-.272+.275*i,.009)
        # Spiral notebooks just beneath the hands, with colour-coded covers.
        box("poppy" if s<0 else "azure",.426,.018,.318,x,.678,.018,.008)
        box("white",.393,.014,.294,x,.692,.018,.006)
        for i in range(4):
            box("deep",.03,.024,.021,x-.191,.692,-.083+i*.065,.005)
            box("steel",.219-.023*i,.005,.014,x-.008,.701,-.057+i*.05)
        pencil=box("gold",.027,.023,.249,x+.166,.711,.024,.006)
        pencil.rotation_euler.z=.099*s
        box("deep",.083,.383,.074,x,.841,-.516,.014)
        box("azure",.226,.036,.142,x,.683,-.519,.012)
    for x in (-.45,.45):
        box("deep",.584,.192,.053,x,.492,-.28,.012)
    box("deep",.325,.327,.134,0,.436,.112,.03)
    box("deep",.342,.286,.107,0,.407,-.553,.025)
    box("blue",.112,.095,.591,0,.410,-.217,.017)
    box("oak" if tutor else "azure",1.608,.068,.819,0,.607,-.214,.023)
    box("birch" if tutor else "cloud",1.63,.061,.842,0,.6385,-.214,.024)
    box("corn",1.536,.032,.027,0,.603,.194,.009)
    if tutor:
        box("oak",1.44,.69,.068,0,1.15,-.538,.043)
        box("slate",1.375,.617,.032,0,1.15,-.488,.013)
        cap(0,1.167,-.576,-1,1.44)
        # A magnetic pointer traverses the three stages of a lesson.
        for i,c in enumerate(("chalk","corn","poppy")):
            x=(i-1)*.434
            dot(c,.116,x,1.244,-.473)
            dot("slate",.081,x,1.244,-.458)
            stroke("white",x-.05,1.25,x-.012,1.211,-.437)
            stroke("white",x-.012,1.211,x+.049,1.281,-.437)
            box("chalk",.249,.025,.015,x,1.087,-.466)
            box("white",.184,.02,.016,x,1.041,-.466)
            if i<2:
                box("chalk",.154,.025,.017,x+.217,1.244,-.462)
        box("deep",1.19,.043,.044,0,.897,-.459,.009)
        bake("tutorBody",(2,0,0))
        box("gold",.18,.056,.064,0,0,0,.012)
        badge("Pointer",[(-.067,.014),(.067,.014),(0,.112)],"corn",.036,0,0,.016)
        bake("tutorPointer",(1.566,.897,-.418))
    else:
        for s in (-1,1):
            x=.4*s
            box("deep",.69,.418,.116,x,1.156,-.482,.042)
            box("sea",.617,.332,.031,x,1.166,-.414,.012)
            box("azure",.297,.14,.025,x,1.161,-.54,.011)
            for i in range(3):
                box("cloud",.183,.017,.021,x,1.206-.043*i,-.552)
            for i,c in enumerate(("corn","mint","poppy")):
                dot(c,.05,x+(i-1)*.177,1.214,-.4)
                box("cloud",.111,.014,.016,x+(i-1)*.177,1.122,-.394)
            box("blue",.491,.019,.016,x,1.066,-.393)
        bake("pairsBody",(4,0,0))
        for x in (-.4,.4):
            badge("Cursor",[(-.04,-.04),(.05,-.023),(-.035,.051)],"white",.022,x,0,0)
        bake("pairsCursors",(3.823,1.072,-.37))


def lecturer():
    seat(0,True,False)
    for s in (-1,1):
        x=s*.581
        box("deep",.235,.527,.439,x,.431,-.013,.051)
        box("blue",.272,.054,.498,x,.178,-.013,.021)
        box("corn",.268,.038,.467,x,.639,-.013,.011)
        box("blue",.179,.197,.043,x,.524,-.251,.014)
        for j in range(3):
            box("steel",.117,.021,.022,x,.576-j*.055,-.279)
    box("deep",1.456,.411,.061,0,.495,-.388,.026)
    box("blue",.318,.245,.031,.581,.434,-.423,.012)
    box("blue",.318,.245,.031,.581,.434,.207,.012)
    cap(0,.526,-.424,-1,1.08)
    box("oak",1.431,.074,.701,0,.711,-.12,.025)
    box("birch",1.48,.058,.72,0,.751,-.12,.023)
    box("blue",.496,.047,.232,0,.8,-.304,.019)
    box("steel",.131,.224,.103,0,.891,-.301,.014)
    box("deep",1.17,.648,.147,0,1.216,-.313,.057)
    box("cloud",1.064,.526,.035,0,1.228,-.23,.014)
    # A classroom presentation, with a large pie chart, list and playhead.
    dot("azure",.176,-.275,1.255,-.214,1,.022)
    badge("Quarter",[(0,0),(.181,0),(.168,.069),(.129,.129),(.069,.168),(0,.181)],
          "gold",.02,-.286,1.245,-.183)
    dot("cloud",.078,-.275,1.255,-.174)
    for i,c in enumerate(("azure","poppy","blue")):
        y=1.392-i*.112
        dot(c,.038,.023,y,-.211)
        box("blue",.315-i*.066,.028,.018,.273-i*.033,y,-.206)
        box("steel",.227-i*.047,.016,.018,.229-i*.023,y-.039,-.206)
    box("deep",.871,.032,.02,0,1.031,-.209,.011)
    box("blue",.536,.4,.074,0,1.211,-.4,.035)
    cap(0,1.237,-.442,-1,.88)
    for s in (-1,1):
        for i in range(4):
            box("steel",.142,.018,.016,.42*s,1.272-.056*i,-.388)
    books(-.507,.781,.049)
    box("deep",.489,.034,.18,0,.797,.07,.017)
    for j in range(3):
        for x in (-.148,0,.148):
            box("cream",.117,.008,.031,x,.816,.019+.048*j,.003)
    box("blue",.121,.054,.154,.367,.802,.066,.016)
    box("gold",.023,.008,.042,.367,.833,.022,.003)
    # A little goose-neck microphone points back at the speaker.
    dot("deep",.074,.607,.78,.073,0,.05)
    stroke("deep",.607,.812,.602,.988,.073,.03,.032)
    stroke("deep",.602,.988,.507,1.042,.073,.03,.032)
    box("ink",.082,.078,.073,.495,1.053,.073,.032)
    box("gold",.076,.016,.077,.495,1.055,.073,.006)
    bake("lecternBody",(6,0,0))
    dot("gold",.044,0,0,0,1,.032)
    dot("poppy",.03,0,0,.03,1,.012)
    bake("lecternSlider",(5.603,1.031,-.195))


def board():
    for s in (-1,1):
        x=s*.639
        box("deep",.092,1.557,.093,x,.9215,0,.028)
        box("blue",.148,.091,1.03,x,.14,0,.031)
        box("corn",.175,.07,.226,x,.201,0,.015)
        for j in (-1,1):
            dot("ink",.078,x,.078,j*.367,j,.078)
            dot("steel",.045,x,.078,j*.444,j,.013)
            dot("corn",.026,x,.078,j*.455,j,.009)
        box("corn",.108,.118,.112,x,.61,0,.023)
    box("deep",1.334,.071,.089,0,.483,0,.018)
    box("blue",.373,.282,.122,0,.484,0,.044)
    box("oak",1.73,1.02,.105,0,1.18,0,.036)
    box("birch",1.625,.044,.155,0,1.667,0,.017)
    for s in (-1,1):
        box("slate",1.629,.922,.027,0,1.18,.065*s,.011)
        for i in (-1,1):
            dot("corn",.045,.814*i,1.195,s*.054,s,.032)
        if s==1:
            # Atom mark and a worked chart in coloured chalk, visible across the room.
            for j in range(3):
                a=j*pi/3
                for i in range(18):
                    def pt(k):
                        u,v=.291*cos(k*pi/9),.121*sin(k*pi/9)
                        return -.405+u*cos(a)-v*sin(a),1.275+u*sin(a)+v*cos(a)
                    stroke("chalk",*pt(i),*pt(i+1),.084,.018,.01)
            dot("corn",.071,-.405,1.275,.088)
            for x,y in [(-.679,1.301),(-.239,1.502),(-.338,1.04)]:
                dot("white",.035,x,y,.091)
            for j,y in enumerate((1.523,1.443)):
                box("cream",.457-j*.112,.031,.013,.342-j*.056,y,.084)
            box("chalk",.628,.024,.014,.366,1.015,.084)
            for j,h in enumerate((.143,.211,.157,.304)):
                box("corn" if j==3 else "chalk",.096,h,.015,.153+j*.146,1.055+h/2,.084)
            for j in range(4):
                box("white",.231-j*.015,.022,.013,-.536+.342*j,.895,.084)
        else:
            cap(0,1.265,-.088,-1,1.67)
            for j in (-1,1):
                for i in range(3):
                    box("chalk",.052,.171-.041*i,.012,j*(.539+.073*i),1.231,-.083)
            for j in range(2):
                box("white",.903-j*.378,.026,.014,0,.973-j*.086,-.083)
    box("birch",1.56,.055,.22,0,.69,.08,.019)
    for j,c in enumerate(("corn","poppy","white")):
        box(c,.129,.027,.039,-.673+.161*j,.731,.14,.006)
    box("oak",1.361,.033,.049,0,.792,.092,.012)
    bake("chalkboardBody",(8,0,0))
    box("ink",.243,.158,.037,0,0,0,.014)
    box("gold",.221,.133,.067,0,0,.046,.023)
    for i in (-1,0,1):
        box("oak",.022,.094,.021,.048*i,0,.079,.009)
    bake("chalkboardEraser",(8.459,.884,.11))


def simulation():
    box("deep",1.49,.602,.827,0,.437,0,.068)
    box("azure",1.496,.074,.889,0,.207,0,.026)
    box("gold",1.522,.042,.909,0,.705,0,.015)
    box("cloud",1.58,.116,.957,0,.782,0,.043)
    box("blue",1.403,.697,.228,0,1.1865,-.285,.066)
    box("deep",1.281,.577,.041,0,1.216,-.17,.017)
    box("deep",1.176,.446,.059,0,1.219,-.415,.024)
    cap(0,1.239,-.45,-1,1.15)
    for s in (-1,1):
        x=s*.33
        box("corn",.069,.473,.235,.698*s,1.201,-.287,.025)
        for j in range(4):
            box("blue",.132,.033,.035,x*1.257,1.319-.074*j,-.45,.009)
        box("sea",.564,.461,.037,x,1.222,-.143,.015)
        # Twin radar horizons and linked target reticles.
        dot("azure",.194,x,1.23,-.126)
        dot("deep",.17,x,1.23,-.111)
        dot("azure",.114,x,1.23,-.098)
        dot("sea",.093,x,1.23,-.087)
        box("cloud",.488,.018,.01,x,1.23,-.072)
        box("cloud",.018,.386,.01,x,1.23,-.072)
        for j in (-1,1):
            for i in range(3):
                box("corn" if i==0 else "mint",.052,.025,.018,x+j*.228,1.389-.047*i,-.116)
        box("deep",.431,.032,.454,x,.849,.182,.014)
        turn([(.112,0,"blue"),(.112,.034,"blue"),(.092,.034,"gold"),
              (.092,.054,"deep"),(.045,.088,"shadow"),(.026,.088,"steel"),
              (.026,.176,"steel"),(.052,.176,"poppy"),(.074,.197,"poppy"),
              (.071,.238,"poppy"),(.047,.256,"corn")],x,.864,.27,0,16)
        for i,c in enumerate(("azure","mint","corn")):
            box(c,.082,.041,.087,x-.113+i*.113,.88,.06,.015)
        for j in (-1,1):
            box("blue",.396,.336,.049,x*1.29,.463,j*.418,.019)
            for i in range(4):
                box("ink",.316,.035,.038,x*1.29,.363+i*.065,j*.449,.008)
        box("deep",.358,.296,.054,0,.471,s*.415,.022)
        box("azure",.079,.062,.371,.689*s,.85,.144,.019)
        for j in range(4):
            box("corn" if j==3 else "white",.044,.01,.054,.689*s,.885,.013+.086*j,.004)
    bake("simulatorBody",(10,0,0))
    for x in (-.33,.33):
        dot("poppy" if x<0 else "corn",.064,x,0,0)
        dot("cream",.031,x,0,.014)
    bake("simulatorTargets",(9.874,1.166,-.062))


if __name__=="__main__":
    qualifications()
    shared(True)
    shared(False)
    lecturer()
    board()
    simulation()
    # Several historical contact planes fall between the millimetre grid points.
    # Preserve the half-step locally, so the top of each cushion remains exact.
    for key in ("tutorBody","pairsBody"):
        xyz=parts[key]["xyz"]
        planes={2:2.5,3:2.5,669:668.5,699:698.5}
        for i in range(0,len(xyz),3):
            xyz[i+1]=planes.get(xyz[i+1],xyz[i+1])
            if xyz[i+2]==683:
                xyz[i+2]=682.5
    xyz=parts["lecternBody"]["xyz"]
    for i in range(1,len(xyz),3):
        if xyz[i]==473:
            xyz[i]=472.5
    write_parts(Path.cwd()/"src/tycoon/art/classroom.generated.ts","tools/blender/classroom.py")
