"""B8 · Interview furniture and partnership office, exported in Y-up local space.

blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/conversations.py
"""
from math import pi
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import badge, bake, bands, block, colors, materials, write_parts

# Extend the studio palette locally, retaining distinct swatches in the Blender scene.
for name,hex_value in dict(rose="ef6158",peach="ffb182",birch="ffda91",
                           walnut="723445",cherry="b65836",brass="efab49",
                           grape="402853",velvet="874878",fern="228775").items():
    mat=materials["cream"].copy()
    mat.name=name
    mat.diffuse_color=[pow(int(hex_value[i:i+2],16)/255,2.2) for i in (0,2,4)]+[1]
    materials[name]=mat
    colors[name]=hex_value


def bar(c,w,h,d,x,y,z,b=0):
    return block("Joinery",c,(w,h,d),(x,y,z),min(b,.41*min(w,h,d)))


def lathe(rings,x,y,z,n=16,face=0):
    obj=bands("Profile",rings,n)
    obj.location=(x,-z,y)
    if face:
        obj.rotation_euler.x=face*pi/2
    return obj


def disk(c,r,x,y,z,s,d=.014):
    lathe([(r,0,c),(r,d,c)],x,y,z,16,s)


def chip(c,x,y,z,s):
    badge("Chat tail",[(-.119,-.115),(-.084,-.198),(.022,-.115)],c,.04,x,y,z)
    bar(c,.424,.288,.061,x,y,z,.030)
    for dx in (-.108,0,.108):
        disk("white",.033,x+dx,y,z+s*.03,s)


def seat(s,meeting):
    # Contact in local space: floor y=.14, cushion y=.417, guest at z=±.49.
    shell,cloth,band=("grape","velvet","brass") if meeting else ("sea","aqua","birch")
    if meeting:
        for i in (-1,1):
            for j in (-1,1):
                bar(shell,.052,.22,.059,i*.182,.246,s*(.49+j*.118),.011)
                bar(band,.058,.045,.064,i*.182,.17,s*(.49+j*.118),.007)
    else:
        lathe([(.13,.14,"ink"),(.13,.163,"sea"),(.095,.18,"petrol"),
               (.041,.18,band),(.041,.291,"steel"),(.072,.317,"sea")],0,0,s*.49)
    bar(shell,.463,.058,.273,0,.334,s*.476,.024)
    bar(cloth,.455,.072,.274,0,.381,s*.477,.032)
    if meeting:
        # Rounded fan-back with two bright buttons and a centre pleat.
        bar(shell,.497,.427,.105,0,.548,s*.655,.052)
        bar(band,.453,.374,.058,0,.553,s*.689,.028)
        bar(cloth,.418,.341,.061,0,.557,s*.706,.030)
        bar(shell,.044,.088,.087,0,.692,s*.706,.014)
        for x in (-.101,.101):
            disk("brass",.023,x,.589,s*.736,s,.017)
        bar(cloth,.422,.322,.059,0,.555,s*.621,.029)
    else:
        # A slim curved pad sits behind the visitor’s jacket. Preserve the
        # outer edge of the chair, pedestal, cushion and both inlaid stripes.
        bar(shell,.465,.356,.026,0,.506,s*.609,.012)
        bar(cloth,.4,.275,.012,0,.536,s*.591,.005)
        bar("mint",.255,.049,.015,0,.571,s*.619,.007)
        bar("rose",.165,.046,.017,0,.488,s*.618,.007)


def table(meeting):
    dark,wood,edge=("grape","cherry","brass") if meeting else ("petrol","birch","peach")
    # Keep the central area clear for legs and hands on both sides.
    for s in (-1,1):
        seat(s,meeting)
        x=s*.581
        bar(dark,.384,.062,.431,x,.173,0,.026)
        bar("walnut" if meeting else "sea",.34,.457,.393,x,.415,0,.043)
        bar(edge,.369,.052,.4,x,.577,0,.016)
        if s==1:
            for j in (-1,1):
                for i in range(2):
                    y=.29+i*.155
                    bar(dark,.294,.136,.047,x,y,j*.209,.016)
                    bar(edge,.15,.029,.03,x,y,j*.243,.01)
        else:
            for j in (-1,1):
                bar("ink",.329,.257,.049,x,.4,j*.213,.023)
    bar(dark,1.56,.078,.469,0,.622,0,.03)
    bar(edge if meeting else "rose",1.58,.045,.488,0,.676,0,.018)
    bar(wood,1.611,.066,.51,0,.707,0,.029)
    for s in (-1,1):
        bar("walnut" if meeting else "peach",.058,.01,.445,.758*s,.737,0)


def interview():
    table(False)
    # Double-sided conversation sign. Keep the centre line free for faces.
    lathe([(.117,.74,"sea"),(.117,.767,"petrol"),(.056,.793,"aqua"),
           (.032,.794,"brass"),(.032,1.169,"brass")],-.56,0,0)
    bar("petrol",.494,.346,.134,-.56,1.207,0,.06)
    for s in (-1,1):
        chip("rose",-.56,1.216,s*.09,s)
    # Files rise in a coral organiser on the other end of the desk.
    x=.555
    bar("petrol",.359,.041,.33,x,.765,0,.016)
    for s in (-1,1):
        bar("rose",.337,.18,.055,x,.86,.116*s,.021)
        bar("white",.16,.048,.011,x,.871,.148*s)
        bar("rust",.039,.176,.255,x+.149*s,.85,0,.014)
    bake("interviewBody")
    bar("birch",.25,.214,.06,0,0,0,.018)
    bar("yellow",.087,.028,.052,-.07,.113,0,.012)
    for s in (-1,1):
        bar("white",.215,.164,.015,0,.004,.032*s,.006)
        disk("petrol",.032,-.049,.029,.039*s,s)
        bar("teal",.094,.036,.011,-.049,-.029,.045*s,.005)
        for y in (.037,-.009):
            bar("sea",.059,.018,.012,.05,y,.042*s)
    bake("interviewCard",(.555,.921,0))


def terminal_base(meeting):
    rim,case=("brass","grape") if meeting else ("rose","petrol")
    bar("ink",1.48,.085,.977,0,.186,0,.036)
    bar(case,1.45,.324,.954,0,.349,0,.065)
    bar(rim,1.496,.07,.987,0,.478,0,.031)
    bar("walnut" if meeting else "sea",1.515,.056,1,0,.531,0,.024)
    for s in (-1,1):
        bar("ink",.35,.248,.041,0,.33,s*.467,.019)
        for x in (-.454,.454):
            bar("ink",.471,.164,.039,x,.336,s*.469,.018)
        for i in range(4):
            bar("ink",.024,.127,.046,s*.726,.34,(i-1.5)*.11,.008)


def candidate():
    terminal_base(False)
    # Two headshots and matching folders on a rounded aqua terminal.
    bar("frost",1.414,.739,.537,0,.95,-.178,.12)
    bar("petrol",1.355,.677,.236,0,.958,-.003,.094)
    bar("ink",1.281,.59,.125,0,.962,.085,.059)
    for s in (-1,1):
        x=.313*s
        tone="rose" if s<0 else "aqua"
        bar("white",.562,.51,.069,x,.96,.148,.032)
        bar(tone,.54,.082,.047,x,1.153,.171,.02)
        bar("peach" if s<0 else "mint",.239,.284,.035,x-.128,.933,.187,.016)
        disk("petrol" if s<0 else "grape",.072,x-.126,.973,.206,1)
        bar(tone,.185,.092,.057,x-.128,.842,.201,.026)
        for i,w in enumerate((.143,.203,.186)):
            bar("sea" if i==0 else "steel",w,.031,.023,x+.065+w/2,.854+i*.079,.192)
        # Rear casing grille, plus a raised correspondence icon.
        for j in range(4):
            bar("sea",.033,.162,.024,s*(.383+j*.058),.963,-.45,.01)
        bar("rose",.141,.559,.321,s*.685,.944,-.137,.07)
    bar("petrol",.574,.379,.052,0,.965,-.453,.026)
    bar("white",.461,.278,.033,0,.967,-.487,.015)
    badge("Envelope",[(-.226,.115),(0,-.041),(.226,.115)],"rose",.023,0,.965,-.506)
    bar("teal",.918,.069,.175,-.124,.586,.369,.031)
    for x in range(8):
        bar("cream",.083,.026,.097,-.482+x*.1,.624,.37,.01)
    lathe([(.092,.56,"ink"),(.092,.603,"sea"),(.07,.608,"rose"),
           (.07,.628,"rose"),(.045,.645,"peach")],.512,0,.363)
    bake("candidateBody",(2,0,0))
    bar("yellow",1.26,.025,.02,0,0,0)
    for s in (-1,1):
        bar("gold",.072,.081,.162,s*.636,0,-.059,.033)
    bake("candidateScan",(2,.76,.26))


def negotiation():
    table(True)
    # A ribbed lamp to one side of the document. Open sight line between guests.
    lathe([(.129,.74,"ink"),(.129,.765,"brass"),(.116,.784,"yellow"),
           (.088,.797,"walnut"),(.034,.816,"brass"),(.034,1.15,"brass"),
           (.076,1.17,"yellow"),(.076,1.205,"brass"),
           (.193,1.19,"cream"),(.19,1.226,"brass"),(.164,1.36,"fern"),
           (.119,1.408,"teal"),(.049,1.416,"brass"),(.049,1.465,"brass"),
           (.024,1.49,"yellow")],-.593,0,0,24)
    for s in (-1,1):
        bar("grape",.585,.008,.121,-.011,.743,s*.161)
        bar("brass",.539,.005,.009,-.011,.749,s*.19)
    bar("walnut",.346,.017,.399,.555,.75,0,.008)
    bar("white",.295,.013,.33,.557,.764,0,.006)
    for i,w in enumerate((.185,.239,.21)):
        bar("shadow",w,.006,.014,.438+w/2,.773,-.102+i*.048)
    lathe([(.042,.772,"rust"),(.043,.778,"rose"),(.035,.787,"red")],.638,0,.125)
    bake("negotiationBody",(4,0,0))
    # A brass nib draws an angled signature on the right-hand folio.
    pen=lathe([(.009,0,"ink"),(.024,.061,"brass"),(.023,.107,"yellow"),
               (.026,.112,"ink"),(.026,.298,"grape"),(.031,.305,"brass"),
               (.031,.347,"brass"),(.02,.356,"cream")],0,0,0,8)
    pen.rotation_euler.y=.37
    bake("negotiationPen",(4.451,.775,.112))


def agreements():
    terminal_base(True)
    # Twin columns and a travelling brass seal above the agreement.
    for s in (-1,1):
        x=.563*s
        lathe([(.163,.558,"walnut"),(.16,.612,"brass"),(.132,.626,"yellow"),
               (.113,.677,"grape"),(.113,1.302,"velvet"),(.122,1.304,"brass"),
               (.122,1.343,"brass"),(.148,1.358,"grape")],x,0,-.049)
        for i in (-1,1):
            bar("brass",.035,.432,.019,x,.99,i*.115-.049,.008)
    bar("walnut",1.449,.246,.433,0,1.393,-.049,.079)
    bar("brass",1.474,.062,.467,0,1.381,-.049,.027)
    bar("grape",1.325,.124,.38,0,1.502,-.049,.055)
    lathe([(.306,1.531,"walnut"),(.317,1.583,"brass"),(.289,1.611,"yellow"),
           (.234,1.615,"velvet"),(.208,1.69,"velvet"),(.186,1.722,"rose")],0,0,-.049,24)
    for s in (-1,1):
        lathe([(.167,0,"walnut"),(.165,.042,"brass"),(.136,.05,"yellow"),
               (.119,.054,"grape")],0,1.415,-.049+s*.211,24,s)
        badge("Seal",[(-.075,.008),(0,-.083),(.075,.008),(0,.087)],"yellow",
              .018,0,1.415,-.049+s*.269)
    bar("grape",.745,.057,.878,0,.586,.041,.027)
    bar("brass",.691,.021,.841,0,.626,.04,.01)
    bar("cream",.597,.038,.811,0,.65,.051,.014)
    for i in range(3):
        bar("walnut",.422-i*.068,.007,.021,-.024-i*.034,.672,.2+i*.064)
    for x in (-.094,.094):
        bar("rose",.071,.013,.194,x,.672,.42,.004)
    bake("agreementsBody",(6,0,0))
    lathe([(.144,0,"red"),(.162,.027,"rose"),(.193,.029,"walnut"),
           (.215,.06,"brass"),(.215,.116,"yellow"),(.178,.144,"brass"),
           (.104,.153,"grape"),(.104,.204,"velvet"),(.065,.204,"brass"),
           (.065,.605,"brass")],0,0,0,20)
    bake("agreementsSeal",(6,.967,-.049))


if __name__=="__main__":
    interview()
    candidate()
    negotiation()
    agreements()
    write_parts(Path.cwd()/"src/tycoon/art/conversations.generated.ts","tools/blender/conversations.py")
