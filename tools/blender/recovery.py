"""B10 · The jade recovery suite and the rotating appointment index.
Run blender -b --factory-startup -t 2 -P tools/blender/recovery.py.
"""
from pathlib import Path
from math import cos, sin, tau, pi
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from leisure import box, contour, turn
from atelier_parts import badge, bake, colors, write_parts

colors.update(red="d85950", rust="955236", orange="ca8753", cream="ffebbf", gold="f3b35c",
              mint="b5e5bb", teal="188771", petrol="124f55", aqua="40b7a3",
              blue="8bdfcd", sea="175b5d", shadow="549663", white="fff9eb")


def leaf(c,x,y,z,w,h,lean):
    # Pointed petals within the motif on the reverse side of each piece of furniture.
    pts=[(0,0),(.39,.27),(.48,.57),(0,1),(-.48,.57),(-.39,.27)]
    shape=[(u*w+lean*v,v*h) for u,v in pts]
    badge("Petalo",shape,c,.012,x,y,z)


def lotus(x,y,z,r):
    for s in (-1,1):
        leaf("mint",x,y,z,.71*r,.59*r,s*.91*r)
        leaf("gold",x,y,z-.013,.64*r,.94*r,s*.52*r)
    leaf("cream",x,y,z-.026,.623*r,1.14*r,0)


def pillow(c,x,y,z,w,h,d):
    contour(x,y,z,[(0,w-.096,d-.097,.082,c),(.034,w-.024,d-.021,.096,c),
                   (h*.47,w,d,.108,c),(h*.56,w,d,.108,"cream"),
                   (h-.029,w-.02,d-.018,.091,c),(h,w-.084,d-.092,.069,c)])


def pod():
    # A U-shaped plinth. The front opening below the seat lets the guest's
    # feet reach the actual floor rather than disappear into a solid platform.
    x=-.13
    contour(0,0,-.116,[(0,1.466,.837,.176,"rust"),(.056,1.522,.852,.172,"orange"),
                       (.107,1.62,.888,.167,"gold"),(.154,1.619,.886,.166,"cream")])
    for s in (-1,1):
        xx=x+s*.477
        contour(xx,0,.074,[(.073,.161,.78,.073,"orange"),(.16,.196,.865,.081,"gold"),
                             (.364,.19,.782,.088,"cream"),(.483,.182,.765,.086,"mint"),
                             (.512,.153,.666,.072,"teal"),(.534,.11,.547,.051,"aqua")])
        box("orange",.059,.208,.041,xx,.279,.467,.015).rotation_euler.x=-.14
    # Birch acoustic shell, padded lumbar rolls and a high crescent bolster.
    contour(x,0,-.327,[(.106,1.102,.356,.14,"petrol"),(.244,1.141,.387,.156,"teal"),
                      (1.164,1.177,.393,.176,"teal"),(1.334,1.067,.36,.158,"aqua"),
                      (1.416,.92,.294,.13,"gold"),(1.456,.704,.228,.102,"cream")])
    for j in range(3):
        y=.301+j*.194
        contour(x,y,-.178,[(0,.728,.159,.071,"teal"),(.055,.784,.219,.087,"aqua"),
                         (.174,.766,.195,.093,"aqua"),(.216,.73,.147,.072,"blue")])
    pillow("cream",x,.899,-.174,.724,.249,.271)
    for s in (-1,1):
        # The chamfer follows the outside of the back while keeping the shoulders free.
        xx=x+s*.486
        contour(xx,0,-.09,[(.38,.164,.393,.079,"teal"),(.686,.181,.345,.079,"mint"),
                        (1.159,.146,.241,.071,"cream",-.051),(1.251,.096,.178,.044,"gold",-.097)])
        for j in range(3):
            box("orange",.035,.662-.047*j,.056,x+s*(.347+.064*j),.724,-.499,.012)
    lotus(x,.569,-.526,.258)
    # Right-hand service pedestal: a folded towel, its rolled edge and a cup of herbal tea.
    contour(.572,0,.017,[(0,.397,1.054,.129,"rust"),(.082,.454,1.071,.137,"orange"),
                        (.132,.466,1.086,.126,"gold"),(.163,.443,.94,.096,"teal"),
                        (.677,.443,.946,.12,"teal"),(.718,.476,1.008,.13,"gold"),
                        (.76,.468,.981,.135,"cream")])
    for s in (-1,1):
        box("petrol",.369,.299,.03,.573,.422,.492*s+.017,.013)
        box("mint",.332,.251,.021,.573,.422,.514*s+.017,.009)
    for i,c in enumerate(["teal","mint","white"]):
        box(c,.378,.063,.272,.576,.794+i*.065,-.127,.023)
    turn(.573,.927,-.138,[(.087,-.166,"cream"),(.098,-.142,"white"),
                          (.096,.133,"white"),(.089,.145,"gold"),
                          (.065,.158,"cream"),(.048,.159,"orange"),(.034,.166,"white")],12).rotation_euler.y=pi/2
    turn(.581,.757,.266,[(.071,0,"orange"),(.144,.024,"gold"),(.137,.034,"cream"),
                        (.066,.022,"teal"),(.082,.084,"aqua"),(.074,.131,"teal"),
                        (.058,.129,"gold"),(.043,.124,"shadow")],12)
    # Axle sits behind the guest, high above the headrest.
    turn(x,0,-.215,[(.147,1.365,"petrol"),(.143,1.45,"teal"),(.096,1.485,"gold"),
                    (.065,1.504,"cream"),(.047,1.567,"orange")])
    bake("recoveryShell")
    pillow("aqua",x,.154,.094,.788,.166,.556)
    bake("recoverySeat")
    # Broad jade fins attached to a brass spindle, rotating only in service.
    turn(0,0,0,[(.057,-.039,"teal"),(.073,-.015,"gold"),(.062,.035,"yellow"),
                (.044,.068,"cream"),(.02,.076,"gold")])
    for i in range(5):
        a=tau*i/5
        blade=box("mint" if i%2 else "aqua",.113,.046,.069,.102*cos(a),0,-.102*sin(a),.019)
        blade.rotation_euler=(.177,0,a+.3)
    bake("recoveryBreeze")


def appointments():
    # A scalloped reception desk with split bamboo front and rear fascias.
    contour(0,0,0,[(.114,1.408,.785,.184,"rust"),(.21,1.492,.816,.178,"orange"),
                 (.241,1.496,.825,.17,"gold"),(.702,1.483,.808,.171,"teal"),
                 (.741,1.492,.825,.17,"mint")])
    for s in (-1,1):
        box("cream",.374,.294,.034,0,.461,.421*s,.014)
        for dx in (-.403,.403):
            box("orange",.362,.379,.029,dx,.467,.416*s,.012)
            for i in range(-2,3):
                box("cream" if i%2==0 else "gold",.049,.339,.028,dx+.071*i,.466,.437*s,.011)
            box("petrol",.197,.039,.037,dx,.547,.459*s,.014)
    contour(0,0,0,[(.696,1.468,.87,.151,"orange"),(.75,1.548,.952,.162,"gold"),
                 (.808,1.537,.948,.161,"cream"),(.819,1.46,.864,.128,"white")])
    # Upright flip calendar. Solid raised rings and contrasting colour-coded appointments.
    x=-.239
    box("orange",.848,.085,.346,x,.847,-.196,.036)
    box("petrol",.85,.493,.122,x,1.088,-.217,.049)
    box("gold",.801,.416,.038,x,1.091,-.151,.016)
    box("white",.769,.381,.036,x,1.086,-.117,.014)
    box("teal",.772,.098,.021,x,1.231,-.098,.009)
    for i in range(-2,3):
        box("cream",.074,.039,.016,x+.14*i,1.234,-.078,.005)
        turn(x+.14*i,1.305,-.19,[(.029,0,"orange"),(.031,.035,"gold"),
                     (.032,.12,"yellow"),(.031,.158,"orange")],8).rotation_euler.x=pi/2
        for j in range(3):
            c="red" if (i,j)==(1,1) else "aqua" if (i+j)%3==0 else "mint"
            box(c,.111,.058,.013,x+.14*i,1.121-j*.078,-.091,.006)
    for s in (-1,1):
        box("gold",.047,.149,.155,x+s*.274,1.293,-.191,.019)
    box("teal",.718,.329,.017,x,1.098,-.281,.007)
    lotus(x,.991,-.297,.194)
    # The guest signs in on the low tiled pad under the calendar.
    box("teal",.711,.045,.268,x,.837,.217,.022)
    for i in range(-3,4):
        for j in range(2):
            box("gold" if i==3 else "white",.072,.022,.072,x+.092*i,.866,.167+j*.096,.008)
    # Coordinated patient card index and presentation tray.
    turn(.435,0,-.068,[(.205,.817,"ink"),(.222,.851,"petrol"),(.198,.898,"gold"),
                     (.077,.92,"cream"),(.052,.957,"orange"),(.05,1.224,"gold")],16)
    box("gold",.369,.048,.193,.44,.84,.285,.019)
    for j,c in enumerate(["teal","red","cream"]):
        box(c,.263,.025,.146,.431+.018*j,.878+.023*j,.286,.008).rotation_euler.z=.091*j
    box("petrol",.118,.008,.031,.442,.945,.284)
    bake("appointmentBody")

    # Physical index cards fan out around a spindle. The full swept radius
    # stays above the stand, so room rotation cannot introduce a collision.
    turn(0,0,0,[(.106,-.124,"gold"),(.117,-.092,"teal"),(.08,-.088,"petrol"),
                (.08,.071,"teal"),(.1,.085,"gold"),(.09,.111,"cream")])
    for i,c in enumerate(["mint","white","gold","aqua","cream","red","mint","white"]):
        a=tau*i/8
        ob=box(c,.095,.153,.036,.109*cos(a),.006,-.109*sin(a),.012)
        ob.rotation_euler.z=a+.283
    bake("appointmentWheel")


if __name__=="__main__":
    pod()
    appointments()
    write_parts(Path.cwd()/"src/tycoon/art/recovery.generated.ts","tools/blender/recovery.py")
