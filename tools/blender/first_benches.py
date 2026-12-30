"""First six stations. Blender 4.3.2, runtime Y up / Z front.
blender -b -t 2 --python-exit-code 1 -P tools/blender/first_benches.py
The existing painted inserts, glazing, signal lights and live dials fit these
shells at runtime. Parts on a carriage are authored at the rest position.
"""
import sys
import math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from atelier_parts import block, bake, bands, write_parts, colors

# Deeply shaded accents beside the light ceramic rims.
colors.update(petrol="175557", teal="178878", aqua="40bc9a", mint="a1ead2",
              white="fff8e6", sky="579bde", blue="345d9f", navy="203b69",
              frost="d9edf3", steel="9bbbc2", yellow="ffbf43")


def b(c,w,h,d,x,y,z,r=0):
    block(c,c,(w,h,d),(x,y,z),min(r,min(w,h,d)*.43))


def lathe(x,z,rings,n=20,y=0,front=False):
    obj=bands("Carena",rings,n)
    obj.location=(x,-z,y)
    if front:
        obj.rotation_euler.x=math.pi/2


def bar(c,r,h,x,y,z,n=16):
    lathe(x,z,[(r,y-h/2,c),(r,y+h/2,c)],n)


def disc(c,r,d,x,y,z,n=16):
    lathe(x,z,[(r,-d/2,c),(r,d/2,c)],n,y,True)


def vents(x,y,z,c,w,count=5):
    for j in range(count):
        b(c,w,.018,.014,x,y+j*.046,z)


def sideplate(x,y,z,h,d,c,accent):
    s=1 if x>0 else -1
    b(c,.03,h,d,x,y,z,.012)
    for i in range(4):
        b(accent,.015,h*.11,d*.62,x+.017*s,y+h*(i-1.5)*.216,z,.005)


# Pilot bench. A sliding drawer pair, locking side cabinet and inset strip.
b("petrol",1.48,.404,.878,0,.281,0,.062)
b("teal",1.42,.061,.836,0,.096,0,.024)
b("ink",1.52,.062,.953,0,.485,0,.023)
b("aqua",1.55,.029,.969,0,.513,0,.013)
b("white",1.58,.089,1.02,0,.5655,0,.036)
b("teal",.533,.332,.056,.418,.279,.441,.024)
b("mint",.05,.157,.041,.246,.296,.485,.018)
vents(.474,.179,.472,"petrol",.244,4)
for i in range(2):
    y=.191+i*.175
    b(["teal","mint"][i],.79,.154,.054,-.281,y,.442,.021)
    b("petrol",.36,.052,.025,-.278,y+.019,.47,.011)
    b("white",.288,.02,.027,-.278,y+.029,.481,.007)
    b("yellow",.064,.041,.019,-.566,y+.013,.47,.006)
for s in [-1,1]:
    sideplate(s*.739,.277,.012,.279,.533,"teal","mint")
    b("white",.049,.14,.08,s*.731,.359,.326,.012)
    b("teal",.648,.256,.025,s*.34,.279,-.443,.011)
    vents(s*.388,.205,-.461,"petrol",.351,4)
bake("pilotCase")

# Recessed rolling pedestal under the open side of the QC bench. Mirrored on HPLC.
b("navy",.585,.377,.744,.212,.254,.023,.042)
b("ink",.494,.069,.635,.21,.066,.028,.017)
for i in range(2):
    y=.174+i*.172
    b(["sky","frost"][i],.524,.147,.05,.214,y,.396,.021)
    b("blue",.226,.05,.03,.214,y+.011,.427,.012)
    b("white",.149,.021,.022,.214,y+.017,.449,.007)
    b("yellow",.041,.048,.019,.018,y+.01,.426,.005)
    b("blue",.038,.021,.581,-.753,.218+i*.089,-.057)
    b("sky",.027,.023,.449,.731,.233+i*.083,0)
for x in [-.44,.211]:
    b("blue",.483,.289,.036,x,.266,-.413,.017)
    vents(x,.19,-.437,"navy",.302,4)
bake("assayCase")

# Pilot mixer. The glass-coloured drum and level ticks are retained from atelier.
lathe(-.23,0,[(.284,.619,"ink"),(.342,.652,"petrol"),(.342,.708,"teal"),
              (.299,.75,"mint"),(.291,.79,"petrol")],24)
b("petrol",.49,.424,.682,.448,.825,-.023,.06)
b("white",.494,.297,.676,.446,.924,-.012,.052)
b("teal",.444,.095,.618,.446,1.07,-.018,.04)
b("petrol",.36,.028,.405,.447,1.12,-.047,.012)
for i in range(5):
    b("mint",.276,.019,.026,.447,1.136,-.178+i*.065,.007)
sideplate(.693,.92,-.024,.207,.399,"teal","petrol")
b("ink",.42,.276,.063,.449,.923,.335,.027)
b("teal",.259,.066,.049,.366,.715,.315,.019)
for i,c in enumerate(["yellow","mint","white"]):
    disc(c,.021,.028,.296+i*.072,.715,.344,12)
# Back service tower and foot switch.
b("petrol",.193,.751,.226,.069,.978,-.288,.041)
b("aqua",.206,.124,.24,.069,1.282,-.288,.032)
b("yellow",.099,.044,.026,.069,1.293,-.412,.009)
vents(.45,.716,-.367,"steel",.269,6)
bake("mixerStand")
for s in [-1,1]:
    b("teal",.119,.04,.075,s*.09,0,0,.017)
    b("yellow" if s==1 else "mint",.045,.043,.082,s*.139,0,0,.014)
bar("petrol",.059,.05,0,0,0)
bake("impeller")

# Filter manifold. The pointer travels horizontally across the entire dial.
b("petrol",1.337,.103,.794,0,.669,-.019,.044)
b("teal",.494,.379,.56,.365,.893,-.066,.061)
b("white",.498,.263,.503,.365,1.098,-.073,.046)
b("petrol",.452,.205,.068,.37,1.109,.192,.03)
b("aqua",.4,.046,.437,.363,1.236,-.083,.019)
for i in range(4):
    b("petrol",.285,.016,.029,.361,1.26,-.172+.065*i,.005)
sideplate(.614,.894,-.076,.233,.374,"mint","teal")
for x in [-.38,-.04]:
    lathe(x,-.08,[(.124,.706,"petrol"),(.157,.746,"teal"),(.155,.774,"mint"),
                    (.126,.802,"white"),(.126,1.092,"white"),(.15,1.122,"mint"),
                    (.15,1.196,"teal"),(.133,1.238,"petrol"),(.075,1.265,"white")])
    b("petrol",.074,.243,.027,x,.945,.057,.012)
    bar("teal",.056,.095,x,1.287,-.08)
    bar("yellow",.063,.033,x,1.278,-.08)
b("teal",.715,.255,.147,-.224,.79,.277,.039)
b("ink",.652,.158,.049,-.224,.81,.354,.022)
for i in range(11):
    b("mint" if i<9 else "yellow",.022,.03 if i%2 else .06,.01,-.492+i*.053,.817,.382)
disc("mint",.119,.068,.36,.79,.238)
disc("petrol",.087,.039,.36,.79,.255)
vents(.36,.79,-.355,"petrol",.284,5)
bake("filterStand")
b("orange",.064,.144,.034,-.493,.807,.405,.016)
b("yellow",.093,.037,.039,-.493,.867,.408,.013)
bake("manifold")

# Sash in a heavy canopy. Corner spines outline the light-filled opening.
b("petrol",1.6,.085,1.022,0,.648,0,.037)
b("mint",1.463,.023,.73,0,.689,-.064,.011)
b("white",1.528,1.018,.078,0,1.177,-.46,.029)
for s in [-1,1]:
    x=.746*s
    b("white",.099,.977,.972,x,1.17,0,.039)
    b("teal",.137,.964,.146,x,1.153,.421,.037)
    b("petrol",.051,.844,.062,x,1.14,.483,.022)
    b("mint",.024,.583,.034,x,1.209,.514,.009)
    b("teal",.038,.689,.582,s*.79,1.159,-.035,.016)
    b("petrol",.029,.568,.486,s*.8,1.187,-.035,.011)
    b("aqua",.007,.143,.486,s*.816,1.32,-.035)
    b("mint",.007,.02,.462,s*.816,1.413,-.035)
    b("teal",.007,.093,.486,s*.816,.974,-.035)
    b("yellow",.049,.081,.031,x,.809,.509,.012)
    b("teal",.536,.366,.031,s*.39,1.371,-.502,.014)
    vents(s*.39,1.28,-.523,"petrol",.392,5)
b("teal",1.629,.222,1.02,0,1.76,0,.06)
b("petrol",1.572,.058,.081,0,1.672,.47,.022)
b("petrol",.434,.165,.075,.429,1.77,.508,.031)
b("mint",1.444,.088,.035,0,.984,-.411,.016)
for x in [-.52,-.17,.18,.53]:
    b("teal",.264,.247,.043,x,1.333,-.398,.02)
    vents(x,1.265,-.368,"petrol",.161,4)
b("teal",.385,.057,.232,.311,.742,.025,.02)
bake("hoodBody")
b("teal",1.36,.052,.058,0,1.239,.456,.023)
b("white",.477,.044,.066,0,1.239,.499,.02)
for s in [-1,1]:
    b("petrol",.048,.116,.061,s*.639,1.271,.453,.019)
bake("sash")

# Analytical balance with separate chamfered plinth and suspended arm.
b("navy",.624,.135,.676,-.408,.675,.029,.048)
b("sky",.619,.066,.661,-.408,.748,.031,.029)
b("frost",.476,.032,.388,-.4,.791,.028,.014)
b("navy",.434,.106,.067,-.412,.705,.367,.023)
for s in [-1,1]:
    b("blue",.039,.247,.346,-.4+s*.217,.919,.024,.016)
    b("sky",.045,.262,.315,-.4+s*.219,.926,.029,.011)
b("navy",.464,.038,.391,-.4,1.05,.031,.015)
b("sky",.197,.025,.034,-.4,1.096,.216,.009)
b("navy",.671,.118,.794,.333,.673,-.014,.042)
b("blue",.644,.18,.313,.337,.789,.204,.039)
b("navy",.355,.138,.046,.224,.802,.359,.018)
b("frost",.222,.048,.214,.538,.886,.198,.018)
bar("blue",.111,.07,.5,.75,-.23)
bar("yellow",.042,.020,.5,1.19,-.23)
bar("sky",.065,.364,.5,.918,-.23)
bar("navy",.075,.045,.5,.861,-.23)
b("blue",.39,.068,.098,.339,1.126,-.23,.023)
b("frost",.261,.074,.259,.195,.754,-.23,.031)
bar("navy",.117,.04,.19,.793,-.23)
b("navy",.318,.023,.04,-.4,.813,.226,.007)
for j in range(4):
    b("yellow" if j==3 else "white",.027,.023,.026,-.454+j*.042,.814,.25,.007)
bake("balanceStand")
bar("blue",.05,.117,.19,1.042,-.23)
bar("frost",.033,.125,.19,.966,-.23)
bar("yellow",.042,.035,.19,.915,-.23)
bake("probe")
b("blue",.479,.207,.19,-.394,.731,-.305,.039)
b("frost",.427,.069,.153,-.394,.841,-.301,.029)
for j in range(4):
    x=-.535+j*.097
    bar("navy",.044,.067,x,.871,-.31)
    bar("yellow",.038,.057,x,.912,-.31)
bake("calibrator")

# Enamel trolley, spindle casters, full-width rails and a pull-out drawer.
for y in [.241,.832]:
    b("navy",1.22,.098,.8,0,y,0,.039)
    b("sky",1.177,.066,.752,0,y+.045,0,.028)
    b("frost",1.093,.028,.682,0,y+.074,0,.013)
for x in [-.519,.519]:
    for z in [-.297,.297]:
        b("navy",.104,.171,.1,x,.137,z,.029)
        b("blue",.109,.546,.102,x,.554,z,.027)
        b("sky",.11,.303,.112,x,.584,z,.026)
        b("yellow",.114,.061,.116,x,.697,z,.017)
    b("navy",.039,.311,.531,x,.476,0,.019)
    sideplate(x*1.044,.492,0,.241,.414,"blue","frost")
for x in [-.233,.233]:
    b("blue",.447,.263,.571,x,.453,0,.034)
    b("frost",.414,.216,.041,x,.454,.287,.018)
    b("navy",.273,.055,.034,x,.513,.313,.015)
    b("sky",.159,.022,.028,x,.523,.336,.007)
    b("sky",.4,.186,.035,x,.445,-.287,.014)
    vents(x,.4,-.314,"navy",.176,3)
b("navy",.919,.177,.293,0,.681,-.195,.023)
for side in [-1,1]:
    b("navy",.038,.177,.356,.442*side,.681,.094,.012)
for z in [-.145,.145]:
    b("blue" if z>0 else "sky",.86,.129,.229,-.07,.973,z,.027)
    b("navy",.82,.028,.197,-.07,1.038,z,.014)
b("blue",.328,.156,.083,-.369,.803,.389,.034)
b("sky",.324,.102,.049,.119,.833,-.391,.02)
bake("trolley")
b("frost",.832,.128,.339,0,.685,.144,.028)
b("navy",.286,.062,.025,0,.687,.318,.011)
b("yellow",.213,.031,.033,0,.696,.333,.011)
bake("bin")

# HPLC. Three recessed cassette fronts with upright rails, and a removable rack.
b("navy",.882,.829,.745,-.25,1.026,-.081,.061)
for i in range(3):
    y=.76+i*.24
    b("frost",.852,.221,.728,-.25,y,-.066,.037)
    b("blue",.696,.177,.038,-.26,y,.294,.015)
    b("navy",.374,.129,.032,-.379,y,.313,.015)
    b("yellow",.068,.048,.017,.089,y+.03,.321,.006)
    b("frost",.068,.022,.017,.089,y-.029,.321,.005)
    sideplate(-.678,y,-.073,.161,.465,"blue","navy")
    vents(-.27,y-.044,-.457,"steel",.469,3)
b("navy",.873,.07,.751,-.25,1.388,-.085,.024)
b("sky",.836,.047,.623,-.25,1.432,-.082,.021)
b("blue",.778,.075,.069,-.25,1.455,.171,.022)
b("yellow",.245,.025,.021,-.251,1.459,.204,.007)
b("navy",.554,.442,.73,.449,.829,-.071,.048)
b("blue",.559,.194,.551,.449,.768,.102,.032)
b("navy",.464,.116,.048,.449,.791,.363,.018)
sideplate(.724,.89,-.035,.243,.398,"sky","navy")
b("frost",.537,.253,.245,.452,1.088,-.282,.044)
b("blue",.454,.132,.04,.452,1.109,-.153,.014)
b("sky",.32,.066,.026,.452,1.11,-.13,.009)
bake("analyzer")
b("blue",.475,.122,.278,.449,1.071,.165,.029)
b("frost",.426,.036,.234,.449,1.135,.166,.014)
b("yellow",.196,.03,.021,.449,1.08,.306,.009)
bake("sampler")
b("navy",.454,.374,.268,.46,1.213,-.272,.047)
b("sky",.445,.114,.253,.46,1.379,-.276,.03)
b("navy",.42,.253,.08,.46,1.274,-.12,.032)
bake("consoleCase")
bar("blue",.099,.232,.46,1.526,-.275)
bar("sky",.116,.046,.46,1.538,-.275)
bar("yellow",.114,.038,.46,1.61,-.275)
bake("analyzerTower")

target=Path(__file__).resolve().parents[2]/"src/tycoon/art/firstBenches.generated.ts"
write_parts(target,"tools/blender/first_benches.py")
