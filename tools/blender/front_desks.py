"""B12 · Directorate, pilot service stations and QC.
Run blender -b --factory-startup -t 2 -P tools/blender/front_desks.py.
Dimensions are in local metres. The G4b accessories in atelier.py stay independent.
"""
import bpy
import sys
from pathlib import Path
from math import cos, sin, tau, pi
sys.path.insert(0,str(Path(__file__).resolve().parent))
from leisure import box, contour, turn, tuft
from atelier_parts import badge, bake, colors, parts, solid, write_parts

colors.update(ink="152c42", navy="193e6c", blue="3379b6", sky="67bbef",
              frost="d6edeb", white="fff9eb", cream="ffebca", rust="783c25",
              orange="be6f39", gold="f7b14c", yellow="ffce63", teal="148377",
              petrol="124850", aqua="40c8b0", mint="88e4c4", red="d14e36")


def finish(name):
    group=bake(name)
    assert len(parts[name]["paint"])<=5750,name
    # Free completed geometry before evaluating the next set of modifiers.
    for obj in list(group.children)+[group]:
        bpy.data.objects.remove(obj,do_unlink=True)


def signal_frame(x,y,depth,s,c="gold",bevel=True):
    box(c,.354,.273,.036,x,y,depth-.029*s,.014 if bevel else 0)
    box("ink",.308,.235,.022,x,y,depth-.018*s,.008 if bevel else 0)


def plaque(x,y,z,rear=None,c="gold",bevel=True):
    signal_frame(x,y,z,1,c,bevel)
    signal_frame(x,y,rear if rear is not None else -z,-1,c,bevel)


def rug(w=1.65,d=1.14):
    contour(0,0,0,[(0,w-.048,d-.04,.119,"rust"),(.021,w,d,.14,"gold"),
                   (.035,w-.041,d-.041,.119,"petrol")])
    for s in (-1,1):
        for f in (-1,1):
            box("gold",.051,.004,.051,s*(w/2-.117),.036,f*(d/2-.115)).rotation_euler.z=pi/4
        box("orange",w-.332,.006,.014,0,.037,s*(d/2-.115))


def handle(x,y,z):
    box("rust",.223,.071,.032,x,y,z)
    box("gold",.138,.027,.059,x,y,z+.021)


def executive():
    rug()
    # Solid walnut partners' desk, one pull-out stationery drawer.
    for s in (-1,1):
        x=.572*s
        contour(x,0,-.106,[(.034,.292,.491,.078,"rust"),(.108,.376,.569,.08,"orange"),
                  (.139,.361,.552,.08,"gold"),(.663,.376,.564,.08,"rust")],2)
        for i in range(3):
            if s<0 and i==2:
                continue
            y=.223+i*.168
            box("orange",.314,.155,.052,x,y,.164,.016)
            handle(x,y+.017,.199)
        for z in (-.299,-.119,.061):
            box("gold",.029,.401,.034,s*.755,.399,z)
    box("petrol",1.366,.424,.09,0,.433,-.393,.037)
    for x in (-.561,-.409,-.267,.267,.409,.561):
        box("gold",.026,.288,.022,x,.427,-.439)
    contour(0,0,-.148,[(.643,1.51,.627,.134,"rust"),(.683,1.599,.721,.161,"orange"),
                     (.712,1.617,.744,.173,"gold"),(.754,1.614,.742,.165,"rust"),
                     (.783,1.558,.695,.149,"orange")])
    box("petrol",.937,.011,.507,.121,.786,-.126)
    # Live monitor aperture, keyboard and mouse.
    x=.104
    box("gold",.31,.027,.174,x,.804,-.241)
    box("rust",.077,.158,.073,x,.877,-.298)
    box("ink",.773,.36,.076,x,1.03,-.284,.031)
    box("gold",.724,.312,.019,x,1.033,-.241)
    box("petrol",.583,.257,.027,x,1.031,-.331)
    for j in range(4):
        box("gold",.362,.018,.009,x,1.103-.045*j,-.347)
    box("ink",.433,.026,.172,x,.804,.048)
    # Key legends only need the upward face of the inset keyboard.
    for i in range(8):
        for j in range(3):
            cx,cz=x-.168+i*.048,.006+j*.04
            solid("Tasto",[(cx+dx,.821,cz+dz) for dx,dz in [
                (-.019,.014),(.019,.014),(.019,-.014),(-.019,-.014)]],
                [(0,1,2,3)],["gold" if i==7 else "cream"])
    box("white",.086,.034,.116,.428,.809,.043,.014)
    # Open ledger. The ruled pages and brass pen holder are the original inlay.
    for x in (-.627,-.46):
        box("petrol",.176,.024,.266,x,.794,-.016)
        box("cream",.155,.023,.24,x,.816,-.016)
    box("gold",.019,.016,.222,-.35,.8,.03).rotation_euler.z=-.064
    # Counterweighted banker's lamp, luminous cream underside and rolled green shade.
    turn(-.586,0,-.322,[(.116,.783,"rust"),(.122,.806,"gold"),(.075,.821,"orange"),
                     (.023,.839,"gold"),(.021,1.066,"yellow"),(.04,1.099,"orange")],8)
    contour(-.586,0,-.285,[(1.019,.342,.152,.069,"cream"),(1.039,.365,.198,.087,"gold"),
                       (1.135,.338,.167,.081,"teal"),(1.164,.266,.091,.04,"mint")],2)
    signal_frame(0,.581,-.47,-1,bevel=False)
    finish("executiveBody")
    # Channel-back chair. The outward face carries the front status plate.
    turn(0,0,.316,[(.199,.035,"ink"),(.213,.065,"petrol"),(.126,.099,"gold"),
                   (.049,.114,"rust"),(.051,.29,"gold")])
    # Keep the front lip behind the shins when the cushion is loaded.
    contour(0,.27,.35,[(0,.46,.294,.067,"teal"),(.042,.567,.344,.071,"teal"),
                       (.052,.567,.344,.071,"gold"),(.097,.46,.294,.067,"teal")],2)
    contour(0,0,.465,[(.308,.492,.113,.044,"rust"),(.727,.56,.154,.075,"petrol"),
                       (.775,.544,.137,.063,"gold"),(.806,.497,.101,.049,"teal")],2)
    for s in (-1,1):
        box("orange",.049,.178,.099,s*.262,.426,.372)
        box("gold",.067,.049,.297,s*.262,.518,.343,.02)
    signal_frame(0,.581,.55,1,bevel=False)
    finish("executiveChair")
    box("rust",.294,.099,.302,0,-.021,-.153,.016)
    # The exposed section of the open drawer carries the stationery.
    box("petrol",.244,.009,.246,0,.032,-.15)
    box("gold",.009,.026,.242,.029,.047,-.15)
    box("teal",.123,.013,.147,-.053,.042,-.111,.004)
    box("cream",.115,.012,.139,-.053,.053,-.111,.003)
    box("rust",.011,.008,.141,-.085,.062,-.111)
    for i,c in enumerate(["yellow","red","mint"]):
        x=.052+i*.029
        box(c,.016,.017,.155,x,.046,-.131,.004)
        box("gold",.016,.017,.017,x,.046,-.045)
    box("orange",.314,.155,.052,0,0,0,.016)
    handle(0,.017,.035)
    finish("executiveDrawer")


def agenda():
    rug()
    for x in (-.61,.61):
        box("rust",.183,.613,.665,x,.355,.015,.037)
        box("gold",.212,.066,.697,x,.102,.018,.022)
        box("orange",.134,.304,.028,x,.349,.354,.012)
    box("petrol",1.34,.392,.086,0,.453,-.215,.034)
    for x in (-.42,-.295,.295,.42):
        box("gold",.026,.304,.032,x,.45,-.26)
    box("rust",.402,.313,.367,0,.452,-.027,.023)
    plaque(0,.451,.183,-.298)
    contour(0,0,0,[(.632,1.542,.818,.125,"rust"),(.687,1.593,.875,.145,"gold"),
                  (.733,1.576,.865,.143,"orange")])
    # Seven visible columns. The marker slides along the top row only.
    box("rust",1.474,.857,.137,0,1.156,-.31,.048)
    box("petrol",1.393,.757,.058,0,1.174,-.218,.023)
    for i in range(7):
        x=(i-3)*.182
        box("gold",.076,.125,.151,x,1.557,-.275,.034)
        box("cream",.124,.024,.031,x,1.499,-.179)
        for j in range(3):
            y=1.368-j*.171
            box("gold" if (i+j*2)%5==0 else "cream",.155,.147,.036,x,y,-.178,.009)
            box("red" if i>4 else "teal",.096,.027,.009,x,y+.027,-.156)
            box("rust",.061,.014,.009,x-.016,y-.023,-.156)
    # Reverse filing slots and indexed correspondence.
    box("petrol",1.341,.64,.046,0,1.134,-.398,.019)
    for j in range(5):
        x=(j-2)*.24
        box("cream",.206,.318,.04,x,1.199-.056*(j%2),-.431,.015)
        box("gold",.134,.059,.02,x,1.301-.056*(j%2),-.46)
    box("orange",1.278,.226,.059,0,1.04,-.468,.022)
    box("gold",1.307,.028,.077,0,1.141,-.467)
    for s in (-1,1):
        x=.163*s
        box("rust",.32,.031,.376,x,.763,.131,.013)
        box("white",.297,.043,.352,x,.794,.131,.016)
        for j in range(4):
            box("teal",.223-.026*j,.006,.017,x,.817,.029+.058*j)
    turn(.561,.747,.171,[(.08,0,"rust"),(.107,.025,"gold"),(.098,.165,"cream"),
                        (.095,.17,"gold")])
    finish("agendaBody")
    box("red",.151,.053,.044,0,0,0,.015)
    badge("Indice",[(-.037,-.017),(.002,-.071),(.035,-.017)],"yellow",.028,0,0,.017)
    finish("agendaMarker")


def contracts():
    rug(1.7,1.32)
    for x in (-.415,.415):
        contour(x,0,0,[(.036,.159,.372,.06,"rust"),(.094,.151,.363,.067,"gold"),
                        (.136,.117,.259,.054,"orange"),(.648,.152,.314,.065,"rust")])
    box("petrol",.804,.358,.239,0,.427,0,.045)
    plaque(0,.429,.153)
    contour(0,0,0,[(.607,1.086,.486,.131,"rust"),(.646,1.211,.55,.124,"gold"),
                   (.692,1.223,.574,.126,"orange"),(.742,1.179,.548,.123,"rust")])
    for x in (-.32,.32):
        for s in (-1,1):
            box("cream",.193,.026,.151,x,.765,.137*s,.009)
            box("red",.048,.013,.028,x-.06,.784,.177*s)
    # Brass signing rails flank the shared terminal.
    for x in (-.107,.107):
        box("gold",.023,.022,.457,x,.764,0,.009)
    finish("contractsBody")
    turn(0,0,0,[(.134,.034,"ink"),(.13,.068,"rust"),(.054,.103,"gold"),
              (.037,.265,"orange"),(.068,.306,"gold")],10)
    tuft(0,.293,0,.349,.12,.324,"teal","gold")
    contour(0,0,.119,[(.332,.323,.093,.044,"rust"),(.632,.359,.119,.052,"petrol"),
                       (.699,.352,.098,.045,"teal"),(.731,.308,.066,.031,"gold")],2)
    for x in (-.092,0,.092):
        box("aqua",.074,.159,.055,x,.576,.074,.022)
    finish("contractsChair")
    box("ink",.182,.033,.164,0,0,0,.014)
    box("mint",.149,.014,.126,0,.022,0,.005)
    for x in (-.041,0,.041):
        box("petrol",.026,.007,.084,x,.031,0)
    finish("contractsPad")


def shift():
    for s in (-1,1):
        x=.68*s
        box("petrol",.155,.095,1.04,x,.053,0,.043)
        box("frost",.089,1.134,.099,x,.614,0,.033)
        for z in (-.41,.41):
            box("aqua",.175,.037,.141,x,.092,z,.014)
    box("teal",1.446,.134,.119,0,.469,0,.027)
    box("petrol",.431,.294,.166,0,.452,0,.026)
    plaque(0,.45,.112,c="mint")
    # Weekly planning surface. The five column heads retain their day pins.
    box("teal",1.63,1.088,.146,0,1.146,0,.066)
    box("white",1.524,.914,.032,0,1.134,.078,.013)
    box("petrol",1.577,.109,.264,0,.63,.074,.036)
    for i in range(5):
        x=(i-2)*.29
        box("petrol",.266,.128,.034,x,1.51,.112,.014)
        for j in range(3):
            y=1.30-j*.235
            color=["mint","frost","gold","mint","frost"][(i+2*j)%5]
            box(color,.246,.191,.043,x,y,.113,.016)
            box("ink",.166,.026,.008,x,y+.034,.137)
            box("teal",.096,.021,.009,x-.033,y-.026,.137)
    # Large analog clock and reserve magnets on the reverse.
    turn(0,1.146,-.061,[(.415,0,"petrol"),(.425,.062,"gold"),(.378,.071,"white")],28).rotation_euler.x=-pi/2
    for i in range(12):
        a=tau*i/12
        box("teal",.038,.074,.015,.322*sin(a),1.146+.322*cos(a),-.14).rotation_euler.y=a
    box("ink",.045,.243,.023,-.082,1.233,-.151,.009).rotation_euler.y=.734
    box("red",.031,.312,.019,.079,1.262,-.166,.008).rotation_euler.y=-.571
    turn(0,1.146,-.144,[(.064,0,"gold"),(.054,.048,"yellow")]).rotation_euler.x=-pi/2
    for s in (-1,1):
        for i in range(4):
            box("cream" if i%2 else "aqua",.197,.126,.033,s*.592,.85+.185*i,-.087,.012)
    finish("shiftBody")
    box("red",.236,.051,.041,0,0,0,.015)
    badge("Indice",[(-.049,-.018),(0,-.071),(.049,-.018)],"yellow",.018,0,0,.019)
    finish("shiftMarker")


def cart():
    for s in (-1,1):
        for z in (-.38,.38):
            x=s*.61
            turn(x,.124,z,[(.058,-.068,"gold"),(.082,-.065,"steel"),(.123,-.047,"ink"),
                          (.123,.047,"petrol"),(.081,.064,"steel"),(.058,.068,"gold")]).rotation_euler.x=pi/2
            box("steel",.076,.994,.067,x,.686,z,.024)
            for y in (.402,.903):
                box("teal",.123,.111,.115,x,y,z,.041)
    for y in (.231,.992):
        contour(0,y,0,[(0,1.407,.963,.123,"petrol"),(.049,1.48,1.02,.148,"teal"),
                       (.084,1.48,1.02,.148,"aqua"),(.113,1.449,.991,.138,"frost")])
    box("petrol",1.075,.64,.809,-.04,.662,0,.041)
    for s in (-1,1):
        for j,c in enumerate(["mint","white","gold"]):
            y=.46+.2*j
            box(c,1.03,.181,.044,-.04,y,.412*s,.016)
            if j!=1:
                box("teal",.372,.06,.053,-.055,y+.023,.445*s,.019)
        box("steel",.092,.378,.087,.711,1.181,.374*s,.03)
    plaque(-.075,.66,.458,c="teal")
    box("petrol",.121,.099,.847,.709,1.375,0,.043)
    for x in (-.44,-.06,.32):
        box("white",.316,.214,.615,x,1.205,-.05,.043)
        box("teal",.329,.081,.651,x,1.32,-.05,.029)
        box("ink",.234,.137,.033,x,1.208,.261,.014)
        box("gold",.179,.053,.044,x,1.194,-.369,.017)
    # Sliding reader travels along the labels, leaving the lid clips exposed.
    box("steel",1.146,.035,.038,-.049,1.132,.328,.016)
    finish("modularBody")
    box("petrol",.132,.226,.069,0,0,0,.02)
    box("gold",.107,.046,.032,0,.078,.031,.011)
    box("mint",.077,.066,.029,0,-.026,.03,.013)
    finish("modularReader")


def qc_base(w,d,top):
    # Recessed plinth, coved cabinet corners, stainless working edge and
    # low shared indicators. The two sides can be read from either aisle.
    contour(0,0,0,[(0,w-.12,d-.176,.115,"ink"),(.043,w,d,.149,"navy"),
                   (.113,w,d,.15,"blue"),(.14,w-.061,d-.088,.122,"steel")])
    contour(0,0,0,[(.132,1.396,.792,.098,"ink"),(.176,1.474,.801,.104,"navy"),
                  (top-.081,1.474,.801,.104,"navy"),(top-.056,1.51,.886,.117,"sky"),
                  (top-.026,w-.023,d-.097,.129,"steel"),(top,w-.042,d-.116,.125,"white")])
    for s in (-1,1):
        for x in (-.439,.439):
            box("frost",.47,top-.328,.044,x,(top+.075)/2,s*.406,.017)
            box("blue",.342,.057,.035,x,top-.205,.439*s,.016)
            box("steel",.209,.033,.044,x,top-.193,.46*s,.011)
        box("navy",.025,.194,.488,.737*s,.364,0,.011)
        for i in range(3):
            box("sky",.016,.026,.354,.754*s,.303+i*.06,0)
    plaque(0,.388,.438,c="blue")


def vial(x,y,z,c,r=.061,h=.19):
    turn(x,y,z,[(r*.74,0,"steel"),(r,.017,"white"),(r,h*.64,"frost"),
                (r*.68,h*.76,"steel"),(r*1.12,h*.79,c),(r*1.12,h*.96,c),
                (r*.89,h,"white")],8)


def sorter():
    qc_base(1.65,1.14,.873)
    contour(0,0,-.353,[(.844,1.376,.288,.128,"ink"),(.967,1.411,.324,.133,"blue"),
        (1.508,1.411,.324,.129,"navy"),(1.55,1.489,.354,.131,"sky"),(1.627,1.491,.373,.122,"white")])
    for s in (-1,1):
        x=.38*s
        box("steel",.666,.098,.782,x,.926,.16,.026)
        box("blue",.381,.126,.112,x,.411,.468,.032)
        for i in (-1,0,1):
            for z in (.04,.29):
                vial(x+i*.182,1.007,z,"gold" if s<0 else "teal",.065,.228)
        # Direction chevrons above each bay.
        for sign in (-1,1):
            box("gold" if s<0 else "sky",.121,.038,.033,.531*s+.043*sign,1.353,-.183,.011).rotation_euler.y=sign*.59
        box("blue",.215,.372,.03,.572*s,1.263,-.516,.011)
        for i in range(4):
            box("white",.163,.031,.016,.572*s,1.151+.071*i,-.531)
    box("ink",.656,.297,.034,0,1.311,-.185,.014)
    box("frost",.737,.292,.061,0,1.194,-.509,.017)
    for i,c in enumerate(["gold","orange","teal","mint","sky"]):
        box(c,.089,.101+.027*i,.023,.13*(i-2),1.188,-.545,.007)
    # A gantry over both rows. The travelling head scans every rack.
    for x in (-.696,.696):
        box("blue",.084,.141,.373,x,1.528,.014,.028)
    box("steel",1.471,.064,.091,0,1.528,.165,.019)
    finish("sorterBody")
    box("navy",.199,.178,.134,0,0,0,.023)
    box("sky",.148,.069,.021,0,.025,.069,.009)
    turn(0,0,0,[(.039,-.237,"gold"),(.051,-.162,"orange"),(.079,-.157,"white"),
                (.086,-.071,"frost")])
    finish("sorterProbe")


def spin():
    turn(0,0,0,[(.089,-.026,"blue"),(.143,.003,"navy"),(.134,.052,"sky"),
                (.063,.063,"yellow"),(.051,.094,"gold")],16)
    for i in range(4):
        a=tau*i/4
        box("white" if i else "orange",.116,.046,.069,.141*cos(a),.038,-.141*sin(a),.015).rotation_euler.z=a+.145
    finish("qcWheel")


def rapid():
    qc_base(1.62,1.12,.781)
    x=-.36
    box("navy",.66,.541,.116,x,1.041,-.279,.033)
    for s in (-1,1):
        box("white",.089,.51,.613,x+s*.299,1.051,-.042,.035)
        box("sky",.049,.44,.066,x+s*.295,1.055,.248,.021)
        box("navy",.044,.43,.089,.361+.235*s,.996,-.249,.013)
    contour(x,0,-.05,[(1.279,.643,.634,.105,"navy"),(1.325,.714,.705,.128,"blue"),
                     (1.383,.714,.705,.128,"sky"),(1.416,.643,.634,.104,"white")])
    turn(x,0,-.061,[(.155,1.446,"sky"),(.126,1.483,"navy"),(.087,1.511,"gold")])
    box("navy",.693,.086,.416,.358,.818,.135,.026)
    for z in (-.054,.325):
        box("gold",.72,.071,.061,.356,.859,z,.021)
    for i in range(4):
        vial(.124+.154*i,.858,.124,"gold",.054,.218)
    box("navy",.655,.417,.093,.357,1.259,-.259,.033)
    box("white",.596,.345,.034,.357,1.259,-.209,.013)
    for i in range(3):
        box("gold" if i==2 else "blue",.084,.076+.049*i,.014,.22+.14*i,1.213+.024*i,-.161)
    box("blue",.452,.174,.031,.356,1.26,-.311,.014)
    for i in range(3):
        box("white",.068,.053+i*.034,.016,.241+.108*i,1.237+i*.017,-.329)
    finish("rapidBody")


def auto_check():
    qc_base(1.56,1.08,.798)
    # Enclosed reference chamber and stepped cylindrical reference weights.
    for x in (-.64,-.12):
        box("steel",.066,.683,.064,x,1.173,.24,.02)
        box("frost",.077,.683,.454,x,1.173,-.027,.023)
    box("petrol",.565,.709,.073,-.38,1.181,-.225,.024)
    for y,c in [(.837,"navy"),(1.52,"blue")]:
        box(c,.616,.108,.592,-.38,y,0,.044)
        box("sky",.598,.033,.598,-.38,y+.046,0,.011)
    for i in range(3):
        h=.137+.106*i
        turn(-.54+.161*i,.891,.012,[(.067,0,"navy"),(.071,.044,"steel"),
                   (.049,.057,"white"),(.049,h,"steel"),(.062,h+.016,"gold"),(.053,h+.051,"yellow")])
    turn(-.38,0,0,[(.134,1.618,"navy"),(.138,1.642,"gold"),(.099,1.69,"white")])
    contour(.362,0,-.106,[(.785,.601,.546,.111,"navy"),(.864,.64,.59,.117,"sky"),
         (.933,.631,.582,.112,"blue"),(1.55,.631,.582,.112,"blue"),(1.613,.589,.543,.098,"white")])
    box("ink",.573,.425,.078,.36,1.317,.222,.03)
    for i in range(4):
        box("white" if i<3 else "yellow",.078,.064+.047*i,.018,.193+.108*i,1.239+.024*i,.292,.006)
    box("navy",.471,.159,.055,.36,1.015,.167,.021)
    box("steel",.469,.086,.236,.361,.839,.287,.026)
    for i in range(3):
        box("navy",.107,.046,.072,.227+.13*i,.892,.325,.017)
        box("white",.391,.044,.036,.362,1.083+i*.137,-.401,.011)
    finish("selfCheckBody")


def micro():
    qc_base(1.65,1.14,.697)
    # Compound microscope with a curved arm, split eyepieces, polished focus wheel and slide.
    x=.36
    contour(x,0,.069,[(.693,.47,.441,.12,"navy"),(.739,.463,.432,.119,"blue"),
                      (.77,.391,.377,.097,"white")])
    contour(.516,0,-.03,[(.762,.136,.171,.061,"navy"),(.991,.145,.164,.068,"white",-.095),
                       (1.151,.168,.143,.062,"frost",-.061),(1.187,.164,.146,.069,"blue",-.011)])
    box("steel",.332,.042,.244,.359,.919,.104,.015)
    turn(.359,.928,.103,[(.067,0,"blue"),(.072,.023,"mint"),(.05,.037,"frost")])
    box("navy",.367,.102,.164,.394,1.177,.038,.038)
    for i in (-1,1):
        turn(.343+i*.066,1.18,.042,[(.052,0,"steel"),(.052,.13,"white"),(.058,.142,"navy"),
              (.057,.182,"ink"),(.037,.193,"sky")]).rotation_euler.x=.486
    turn(.516,1.016,-.097,[(.093,0,"navy"),(.09,.084,"sky"),(.06,.099,"gold")]).rotation_euler.x=pi/2
    box("blue",.067,.81,.069,.487,1.098,-.314,.022)
    finish("microBody")
    turn(0,0,0,[(.042,-.067,"navy"),(.052,-.038,"yellow"),(.05,.009,"steel"),
                 (.089,.04,"ink"),(.094,.088,"steel"),(.076,.124,"blue")])
    finish("microFocus")
    for level in range(3):
        h=1.38+.10*level
        x=-.4
        box("navy",.747,h-.69,.133,x,(h+.69)/2,-.33,.039)
        for sign in (-1,1):
            box("frost",.112,h-.707,.665,x+.311*sign,(h+.694)/2,-.067,.037)
        box("navy",.737,.097,.71,x,.762,-.06,.023)
        box("white",.736,.215,.725,x,h-.115,-.074,.039)
        # Extra shelves are physical and visible through the glazed front at each upgrade.
        for i in range(2+level):
            y=.838+.135*i
            box("steel",.529,.039,.423,x,y,.048,.013)
            for dx in (-.13,.13):
                turn(x+dx,y+.016,.121,[(.097,0,"blue"),(.104,.032,"mint"),(.099,.053,"white"),
                             (.089,.068,"gold" if dx>0 else "sky")])
        for j in range(3):
            box("blue",.443,.038,.037,x,.895+.086*j,-.405,.012)
        finish("incubator"+str(level+1))
    box("navy",.439,.299,.105,0,0,0,.033)
    box("white",.391,.226,.041,0,0,.049,.016)
    finish("microDisplay")


if __name__=="__main__":
    executive()
    agenda()
    contracts()
    shift()
    cart()
    sorter()
    spin()
    rapid()
    auto_check()
    micro()
    write_parts(Path.cwd()/"src/tycoon/art/frontDesks.generated.ts","tools/blender/front_desks.py")
