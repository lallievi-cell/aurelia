"""B9 · Canteen and lounge. Run blender -b --factory-startup -t 2 -P tools/blender/leisure.py."""
from math import cos, sin, tau, pi
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, solid, write_parts

colors.update(cream="ffedbd", orange="ca7439", rust="843b22", gold="f7ad4a",
              mint="9ed288", teal="28896d", sea="114564", petrol="086177",
              aqua="229aa5", blue="4ac1c4", red="ed442c", sky="558cac",
              frost="e3f6eb", shadow="769e38", plum="543046", yellow="ffcb4a")


def box(c,w,h,d,x,y,z,b=0):
    return block("Modanatura",c,(w,h,d),(x,y,z),min(b,.36*min(w,h,d)))


def turn(x,y,z,rings,n=12):
    ob=bands("Tornitura",rings,n)
    ob.location=x,-z,y
    return ob


def contour(x,y,z,rings,m=3):
    """Loft rounded horizontal sections. Height, width, depth, corner, colour, optional setback."""
    points,faces,paint=[],[],[]
    n=4*(m+1)
    for i,(h,w,d,r,c,*dz) in enumerate(rings):
        for k,(sx,sz) in enumerate([(1,-1),(-1,-1),(-1,1),(1,1)]):
            for j in range(m+1):
                a=(k+j/m)*pi/2
                points.append((x+sx*(w/2-r)+cos(a)*r,y+h,z+sz*(d/2-r)-sin(a)*r+sum(dz)))
        if i:
            for j in range(n):
                a=n*(i-1)+j
                b=n*(i-1)+(j+1)%n
                faces.append((a,b,b+n,a+n))
                paint.append(c)
    faces.extend((tuple(reversed(range(n))),tuple(range(len(points)-n,len(points)))))
    return solid("Profilo",points,faces,paint+[rings[0][4],rings[-1][4]])


def tuft(x,y,z,w,h,d,c,edge):
    # Exposed welt between the rounded halves of a cushion.
    return contour(x,y,z,[(h*a,w*b,d*b,min(w,d)*.19,mat) for a,b,mat in [
        (0,.79,c),(.15,.95,c),(.39,.99,c),(.47,1,edge),(.54,1,edge),
        (.62,.99,c),(.85,.95,c),(1,.79,c)]])


def lozenge(x,y,z,w,h,c,thickness=.008):
    badge("Intarsio",[(-w,0),(0,-h),(w,0),(0,h)],c,thickness,x,y,z)


def upholstery():
    # Keep one flat bearing surface at exactly .32 for each seat.
    tuft(0,.176,.058,.776,.144,.664,"gold","cream")
    bake("loungeSeat")
    tuft(0,.17,.036,.685,.15,.667,"aqua","blue")
    bake("sofaSeat")
    # Turned walnut legs and brass shoes reused across the two suites.
    turn(0,0,0,[(.033,0,"rust"),(.036,.04,"gold"),(.038,.044,"yellow"),
                (.054,.132,"rust"),(.058,.148,"orange")],10)
    bake("loungeFoot")
    # Upright ochre cushions tuck against the back, behind the sitter.
    tuft(0,0,0,.276,.16,.264,"gold","cream").rotation_euler.x=1.28
    # Four embroidered petals sit flush on the tilted cushion face.
    for side in (-1,1):
        for row in (-1,1):
            petal=box("cream",.043,.009,.043,side*.046,.164,row*.042)
            petal.location.y=-.164*sin(1.28)+row*.042*cos(1.28)
            petal.location.z=.164*cos(1.28)+row*.042*sin(1.28)
            petal.rotation_euler=(1.28,0,0)
            petal.rotation_euler.rotate_axis("Z",pi/4)
    turn(0,0,.159,[(.022,0,"rust"),(.026,.013,"orange"),(.017,.02,"cream")],10).rotation_euler.x=pi/2
    bake("loungePillow")

    for arm in [True,False]:
        w=1.016 if arm else 1.7
        contour(0,0,0,[(.117,w-.045,.721,.122,"rust"),(.165,w,.797,.145,"orange"),
                       (.187,w,.797,.145,"gold"),(.223,w-.028,.779,.137,"sea")])
        top=1.04 if arm else .81
        depth=-.339 if arm else -.305
        contour(0,0,depth,[(.176,w-.158,.196,.085,"sea",.045),
                           (top-.115,w-.116,.238,.106,"petrol"),
                           (top-.063,w-.132,.221,.095,"aqua"),
                           (top-.024,w-.17,.177,.077,"blue"),
                           (top,w-.221,.097,.04,"aqua")])
        # Tailored reverse seam and a little leather maker's tag.
        seam=depth-.106
        box("aqua",w-.359,.029,.012,0,top-.24,seam,.005).rotation_euler.x=-.063
        box("orange",.148,.079,.008,0,top-.24,seam-.006,.003)
        box("gold",.072,.022,.004,0,top-.24,seam-.011,.001)
        # Fan-shaped central channels with contrasting piping. The outer
        # channels curve down into the wings, leaving the original seat free.
        for side in (-1,1):
            for i in range(3):
                lozenge(side*(.127+.068*i),top-.24,seam-.008,.027,.039-.006*i,"cream")
        for i in range(-2,3) if arm else range(-3,4):
            span=.148 if arm else .21
            h=top-.27-(.031 if arm else .014)*i*i
            panel=("blue","aqua","petrol") if arm else ("aqua","blue","aqua","petrol")
            fabric=panel[abs(i)]
            contour(span*i,.265,depth+.127,[(0,span-.02,.13,.05,"petrol",.052),
                    (h*.66,span,.17,.068,fabric),(h*.81,span,.168,.066,fabric),
                    (h*.85,span-.002,.165,.066,"cream" if arm else "gold"),
                    (h*.93,span-.007,.157,.063,fabric),
                    (h,span-.041,.099,.042,fabric)],2)
            if abs(i)==(2 if arm else 3):
                continue
            turn(span*i,.617 if arm else .536,depth+.221,
                 [(.021,0,"petrol"),(.022,.012,"gold"),(.014,.019,"yellow")],8).rotation_euler.x=pi/2
        for sign in (-1,1):
            x=sign*(.436 if arm else .759)
            # Sweeping side wings, arched elbow rolls and inset leather straps.
            if arm:
                contour(sign*.394,0,-.196,[(.432,.142,.28,.061,"sea"),(.811,.224,.358,.103,"petrol"),
                        (.951,.19,.319,.09,"aqua"),(1.007,.122,.226,.059,"blue")])
            y=.58 if arm else .447
            contour(x,0,-.004,[(.186,.144,.692,.066,"sea"),(y,.179,.8,.087,"petrol"),
                    (y+.029,.182,.808,.085,"gold"),(y+.086,.165,.798,.081,"aqua"),
                    (y+.119,.081,.701,.039,"blue")])
            # A broad walnut inset with a brass marquetry diamond on each arm.
            for i in (-1,0,1):
                a=x+sign*(.086 if arm else .082)
                obj=box("gold" if i==0 else "orange",.016,.12 if i==0 else .077,
                        .12 if i==0 else .077,a,y-.139,.15+i*.132)
                obj.rotation_euler.x=pi/4
            box("orange",.058,y-.202,.018,x,(y+.232)/2,.396,.008)
            for yy in (.299,y-.036):
                turn(x,yy,.402,[(.021,0,"orange"),(.022,.012,"gold"),(.015,.021,"yellow")],8).rotation_euler.x=pi/2
        bake("wingFrame" if arm else "sofaFrame")


def reading():
    # Fluted skirt, brass rim and finial on the floor lamp.
    x,z=-.716,-.154
    turn(x,0,z,[(.136,0,"rust"),(.156,.026,"orange"),(.151,.046,"gold"),(.058,.073,"rust"),
              (.023,.124,"gold"),(.018,.904,"gold"),(.047,.969,"orange"),(.03,1.158,"gold")],16)
    turn(x,0,z,[(.184,1.092,"yellow"),(.184,1.115,"orange"),(.171,1.12,"yellow"),
                (.158,1.16,"red"),(.153,1.176,"gold"),
                (.125,1.252,"cream"),(.12,1.268,"gold"),(.106,1.305,"red"),(.11,1.321,"gold"),(.032,1.324,"yellow"),(.018,1.35,"orange")],20)
    for i in range(12):
        a=tau*i/12
        rib=box("yellow",.012,.195,.012,x+.14*cos(a),1.212,z-.14*sin(a))
        rib.rotation_euler=(0,-.34,a)
    turn(x+.097,0,z+.061,[(.013,.938,"gold"),(.018,.96,"orange"),(.006,.98,"gold"),(.006,1.101,"gold")],8)
    # Freestanding book caddy with reverse-facing magazine pocket.
    x=.724
    box("rust",.338,.101,.541,x,.054,0,.034)
    for y in (.109,.548):
        box("orange",.379,.06,.562,x,y,0,.023)
    for dx in (-.166,.166):
        box("orange",.034,.407,.54,x+dx,.316,0,.011)
    box("rust",.321,.412,.037,x,.319,-.09,.013)
    for i,c in enumerate(["red","teal","yellow","aqua","sea"]):
        xx=x+.056*(i-2)
        h=(.32,.366,.29,.298,.36)[i]
        box(c,.053,h,.307,xx,.139+h/2,.095,.011)
        box("cream",.036,.068,.009,xx,.139+h-.069,.248)
        box("gold",.05,.021,.014,xx,.19,.248)
    for i,c in enumerate(("blue","red","yellow")):
        box(c,.29,.078,.199,x,.18+i*.081,-.213,.016)
        box("white",.271,.052,.016,x,.18+i*.081,-.311)
    box("gold",.389,.04,.57,x,.584,0,.016)
    box("petrol",.389,.043,.561,x,.624,0,.017)
    # Readable page blocks, printed lines, illustration and cloth bookmark.
    for s in (-1,1):
        for y,c in [(.663,"red"),(.684,"cream"),(.702,"white")]:
            box(c,.186,.018,.357,x+.092*s,y,.031).rotation_euler.y=.18*s
        for i in range(5):
            if s==1 and i<3:
                continue
            box("sea",.102 if i==4 else .135,.006,.014,x+.092*s,.716,-.078+i*.05).rotation_euler.y=.18*s
    box("blue",.13,.006,.131,x+.092,.716,-.033).rotation_euler.y=.18
    # Folded-paper landscape on the bound pages.
    for dx,dz,r,c in ((.127,-.07,.018,"yellow"),(.067,-.007,.036,"teal"),(.116,.005,.023,"mint")):
        tile=box(c,r,.004,r,x+dx,.722+(dx-.092)*.18,dz)
        tile.rotation_euler.y=.18
        tile.rotation_euler.rotate_axis("Z",pi/4)
    box("red",.022,.013,.224,x,.702,.148)
    box("red",.023,.072,.012,x,.67,.26)
    bake("readingNook")


def food(x,y,z,size,c):
    ob=turn(x,y,z,[(.8*size,0,c),(size,.45*size,c),(.77*size,1.16*size,c),(.32*size,1.43*size,c)],8)
    return ob


def dish(x,y,z):
    turn(x,y,z,[(.072,0,"frost"),(.089,.009,"white"),(.117,.032,"white"),
            (.118,.039,"teal"),(.107,.042,"white"),(.085,.028,"white")],16)


def dining():
    contour(0,0,0,[(.598,1.294,.579,.081,"rust"),(.649,1.361,.63,.079,"teal"),
                    (.668,1.4,.66,.086,"orange"),(.698,1.4,.66,.086,"gold")])
    for s in (-1,1):
        x=s*.502
        box("teal",.087,.565,.26,x,.322,0,.032)
        # Leave space for the toes of the two opposite diners.
        box("rust",.185,.08,.274,x,.043,0,.031)
        box("gold",.107,.046,.338,x,.16,0,.014)
    # Hand-painted corner checks, opposite the places for elbows.
    for sx in (-1,1):
        for sz in (-1,1):
            for i in range(3):
                box("teal" if i%2 else "cream",.038,.004,.038,sx*.641,.699,sz*(.261-i*.072)).rotation_euler.z=pi/4
    box("teal",.166,.006,.651,0,.701,0)
    for xx in (-.069,.069):
        box("mint",.013,.003,.65,xx,.706,0)
    for i in (-1,1):
        # Two cruets in the centre of the runner. Preserve the full silhouette.
        turn(0,.707,.068*i,[(.043,0,"cream"),(.045,.018,"teal"),(.049,.121,"white"),
            (.03,.156,"teal" if i>0 else "red"),(.017,.168,"gold"),(.017,.209,"gold"),
            (.023,.219,"rust"),(.019,.243,"gold")],10)
    bake("canteenTable")
    # Recess the padded lip and front legs behind the diner's shins.
    contour(0,0,.022,[(.211,.401,.272,.091,"orange"),(.248,.463,.304,.092,"gold"),
                       (.268,.457,.301,.093,"teal"),(.281,.456,.299,.094,"cream"),
                       (.304,.449,.293,.096,"teal"),(.32,.411,.272,.091,"mint")])
    for sx in (-1,1):
        for sz in (-1,1):
            leg=turn(.154*sx,.002,.022+.096*sz,[(.021,0,"rust"),(.025,.051,"gold"),(.034,.225,"teal")],8)
            leg.rotation_euler.y=-sx*.095
        box("orange",.04,.351,.044,.159*sx,.407,.157,.013)
    contour(0,0,.171,[(.422,.382,.063,.029,"petrol"),(.579,.455,.069,.032,"teal"),
                      (.636,.436,.082,.039,"mint"),(.658,.347,.071,.032,"gold")])
    # A two-sided poppy inlay on a recessed back. Keep the outside plane
    # at .212 and the inside face behind the seated guest.
    for side in (-1,1):
        for sign in (-1,1):
            lozenge(sign*.108,.526,.171+.036*side,.052,.026,"mint",.006)
        lozenge(0,.531,.171+.036*side,.072,.062,"cream",.005)
        lozenge(0,.531,.171+.039*side,.037,.034,"red",.004)
    bake("canteenChair")
    for salad in (False,True):
        box("teal" if salad else "red",.473,.008,.288,0,.004,.004,.004)
        for side in (-1,1):
            box("cream",.453,.003,.012,0,.009,.004+.13*side)
        dish(0,.009,0)
        if salad:
            for i,c in enumerate(("shadow","teal","shadow","mint","shadow","mint")):
                a=tau*i/6
                food(.058*cos(a),.036,.054*sin(a),.039,c)
            for i,c in enumerate(("red","white","red")):
                food(.032*(i-1),.065,.017*(-1)**i,.029,c)
        else:
            turn(0,.036,0,[(.078,0,"orange"),(.089,.019,"red"),(.059,.035,"red")])
            turn(-.011,.063,0,[(.067,0,"cream"),(.059,.016,"white")])
            food(-.013,.077,0,.034,"yellow")
            food(.062,.063,-.034,.023,"teal")
        # Napkin, fork, knife, juice in a fluted tumbler.
        box("cream",.067,.006,.202,-.172,.012,0)
        for dx in (-.171,.153):
            box("steel",.016,.009,.176,dx,.022,.03)
        box("ink",.029,.013,.068,.153,.022,-.038)
        box("steel",.036,.012,.049,-.171,.022,-.064)
        turn(.195,.008,-.081,[(.03,0,"white"),(.041,.02,"frost"),(.043,.111,"yellow" if salad else "mint"),
                                (.043,.122,"white"),(.032,.119,"orange" if salad else "teal")],10)
        bake("tomatoSalad" if salad else "sunnyEgg")


def counter():
    # Oak tambour doors in a sage green enamel case. Central porcelain bezels front and back.
    contour(0,0,0,[(0,1.467,.56,.11,"rust"),(.072,1.48,.57,.11,"orange"),
                   (.128,1.632,.65,.11,"mint"),(.703,1.632,.65,.11,"teal"),(.766,1.65,.664,.103,"mint")])
    for s in (-1,1):
        box("cream",.398,.31,.025,0,.459,.322*s,.012)
        for x in (-.48,.48):
            box("rust",.489,.484,.017,x,.421,.327*s,.008)
            for i in range(-2,3):
                box("orange" if i%2 else "gold",.091,.465,.023,x+i*.096,.421,.342*s,.008)
            box("teal",.206,.061,.027,x,.579,.352*s,.012)
            box("cream",.145,.021,.036,x,.58,.374*s,.008)
    contour(0,0,0,[(.742,1.62,.686,.114,"orange"),(.772,1.71,.73,.11,"red"),
                  (.809,1.71,.73,.11,"white"),(.831,1.676,.697,.103,"cream")])
    # Ribbed tray rails under the moving trolley.
    box("ink",.422,.018,.625,0,.833,.019)
    for s in (-1,1):
        box("steel",.036,.025,.631,.162*s,.848,.019,.009)
        # Recessed serving pans. A clear front and narrow canopy preserve the view from above.
        x=.478*s
        box("steel",.438,.074,.498,x,.856,.051,.026)
        box("cream",.398,.039,.461,x,.89,.051,.016)
        box("shadow" if s<0 else "orange",.361,.027,.421,x,.907,.051,.011)
        if s<0:
            for i in range(3):
                for j in range(3):
                    food(x+(i-1)*.101,.914,.046+(j-1)*.113,.069,("mint","shadow","teal")[(i+2*j)%3])
            for i in (-1,1):
                food(x+.036*i,.982,.042-.094*i,.05,"red")
                food(x-.092*i,.969,.066+.084*i,.04,"white")
        else:
            for j in range(3):
                z=.044+.126*(j-1)
                loaf=food(x,.914,z,.069,"gold")
                loaf.scale.x=2.19
                for i in (-1,0,1):
                    box("cream",.024,.012,.069,x+.064*i,1.011-.009*abs(i),z,.004).rotation_euler.z=.44
        # Turned supports at the two ends carry the bistro canopy.
        turn(s*.765,0,-.224,[(.048,.831,"teal"),(.047,.883,"teal"),(.023,.896,"gold"),
                             (.023,1.1,"orange"),(.05,1.11,"gold"),(.05,1.144,"teal")])
    box("teal",1.663,.075,.216,0,1.168,-.216,.025)
    for i in range(-6,7):
        box("red" if i%2==0 else "cream",.127,.074,.212,.127*i,1.173,-.22,.014)
        # Scalloped edge cut into each strip of the awning. Above the tray.
        profile=[(-.063,.043),(-.063,-.032)]
        profile.extend((.063*cos(a*pi/6),-.032-.056*sin(a*pi/6)) for a in range(5,-1,-1))
        profile.append((.063,.043))
        badge("Mantovana",profile,"red" if i%2==0 else "cream",.054,.127*i,1.154,-.116)
        lozenge(.127*i,1.128,-.086,.034,.033,"cream" if i%2==0 else "gold",.009)
    bake("canteenCounter")

    # A full porcelain platter, tomato garnish and a brioche bun ride together.
    box("teal",.428,.037,.348,0,.017,0,.011)
    box("mint",.404,.014,.323,0,.04,0,.005)
    turn(0,.044,0,[(.107,0,"frost"),(.15,.024,"white"),(.137,.033,"cream")],16)
    turn(0,.073,0,[(.084,0,"rust"),(.103,.016,"orange"),(.098,.042,"gold"),(.118,.05,"shadow"),
                  (.094,.062,"teal"),(.105,.078,"rust"),(.109,.088,"red"),(.09,.097,"cream"),
                  (.098,.116,"gold"),(.087,.146,"orange"),(.056,.166,"gold")],16)
    for x,z in [(0,.032),(.037,-.029),(-.025,-.022)]:
        box("white",.028,.009,.012,x,.241,z).rotation_euler.z=6*x
    for s in (-1,1):
        box("gold",.037,.045,.147,s*.211,.047,0,.013)
    bake("canteenTray")


def coffee():
    # Rounded peacock enamel housing on a raised drip tray.
    contour(0,0,0,[(0,.699,.502,.098,"ink"),(.06,.746,.51,.104,"petrol"),
                   (.127,.785,.52,.117,"aqua"),(.807,.785,.52,.117,"petrol"),
                   (.836,.799,.52,.117,"gold"),(.872,.775,.494,.111,"aqua"),
                   (.89,.714,.438,.116,"blue")])
    contour(0,0,.343,[(.077,.673,.34,.104,"sea"),(.113,.722,.414,.129,"ink"),
                      (.152,.718,.407,.124,"gold"),(.181,.661,.389,.121,"white")])
    box("ink",.533,.016,.274,0,.184,.365,.006)
    for i in range(-6,7):
        box("steel",.015,.009,.223,i*.037,.194,.363)
    box("ink",.522,.476,.064,0,.339,.244,.022)
    box("sea",.43,.335,.04,0,.357,.272,.016)
    for s in (-1,1):
        box("teal" if s<0 else "ink",.367,.282,.043,0,.704,.259*s,.014)
        # Cup warmer flutes on each shoulder and an enamel surround for the indicators.
        box("cream",.347,.253,.023,0,.704,.267*s,.01)
        for y in (.18,.247,.607,.674):
            box("sea",.024,.049,.281,s*.388,y,-.009,.014)
        for j,c in enumerate(["gold","red"]):
            knob=turn(.251*s,.649+.107*j,.231,[(.051,0,"rust"),(.05,.05,"gold"),(.038,.063,c)],12)
            knob.rotation_euler.x=pi/2
        # Sides of the brew channel.
        box("gold",.041,.306,.06,s*.225,.369,.295,.015)
        # Copper sunrise stamped into the side panel of the little brewer.
        for disk,r,c in ((.39,.14,"gold"),(.393,.119,"sea"),(.396,.073,"yellow")):
            turn(disk*s,.427,.011,[(r,0,c),(r,.003,c)],16).rotation_euler.y=pi/2*s
        for j in range(3):
            box("cream",.009,.016,.196-.034*j,.395*s,.422-.033*j,.011)
    for i in range(-2,3):
        box("sea",.363,.015,.028,0,.883,-.022+i*.059,.005)
    # Back service hatch with repeated copper slats.
    box("sea",.537,.346,.044,0,.332,-.271,.018)
    for j in range(4):
        box("orange",.376,.019,.018,0,.228+j*.065,-.299,.005)
    box("rust",.175,.032,.221,0,.54,.351,.012)
    turn(0,0,.395,[(.061,.509,"gold"),(.079,.522,"gold"),(.079,.55,"orange")])
    # Saucer, porcelain cup with a loop handle, crema and a milk-foam heart.
    turn(0,.197,.395,[(.088,0,"teal"),(.144,.022,"cream"),(.132,.029,"white"),(.084,.016,"frost"),
                     (.06,.016,"white"),(.061,.035,"white"),(.093,.071,"cream"),(.103,.14,"white"),
                     (.102,.157,"gold"),(.087,.156,"white"),(.085,.146,"orange")],20)
    handle=[(.098+.058*cos(i*pi/12),.043*sin(i*pi/12)) for i in range(-6,7)]
    handle.extend((.098+.034*cos(i*pi/12),.026*sin(i*pi/12)) for i in range(6,-7,-1))
    badge("Manico",handle,"white",.022,0,.296,.396)
    for s in (-1,1):
        turn(s*.021,.343,.383,[(.027,0,"cream"),(.026,.004,"white")],10)
    box("white",.055,.004,.055,0,.345,.406).rotation_euler.z=pi/4
    bake("coffeeKiosk")
    # The spring-loaded spout telescopes down to the waiting cup.
    box("ink",.301,.074,.164,0,.065,-.033,.026)
    turn(0,0,0,[(.036,0,"rust"),(.037,.038,"orange"),(.098,.051,"gold"),(.105,.079,"rust"),
                 (.097,.105,"orange"),(.054,.124,"gold"),(.048,.181,"steel")],16)
    bake("coffeeCarriage")


if __name__=="__main__":
    upholstery()
    reading()
    dining()
    counter()
    coffee()
    write_parts(Path.cwd()/"src/tycoon/art/leisure.generated.ts","tools/blender/leisure.py")
