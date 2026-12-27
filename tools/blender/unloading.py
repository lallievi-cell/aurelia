"""G6b. Compact powered carrier, lift and reusable pallet. Blender 4.3.2.
Game Y up, nose along +Z. The fork slides between the runners of the pallet.
"""
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier_parts import block, bake, write_parts

block("Telaio","ink",(.61,.119,.45),(0,.148,-.099),.031)
block("Scocca","orange",(.564,.288,.36),(0,.308,-.137),.043)
block("Testata","yellow",(.572,.092,.369),(0,.446,-.137),.027)
block("Batteria","navy",(.422,.052,.25),(0,.504,-.148),.015)
for j in range(4):
    block("Lamella","steel",(.041,.009,.152),(-.126+.084*j,.532,-.141))
for side in [-1,1]:
    block("Guida","navy",(.059,.656,.077),(.261*side,.447,.072),.012)
    block("Pistone","steel",(.032,.388,.031),(.261*side,.409,.117))
    block("Fanale","mint",(.121,.06,.021),(.159*side,.362,-.321),.009)
    block("Profilo","cream",(.012,.05,.24),(.283*side,.309,-.131))
    block("Riflettore","yellow",(.069,.094,.084),(.261*side,.683,.072),.009)
block("Testa","sea",(.592,.09,.121),(0,.792,.07),.016)
block("Luce","mint",(.355,.039,.127),(0,.793,.07),.012)
block("Sensore","gold",(.122,.073,.091),(0,.871,.07),.021)
bake("carrierBody")

block("Carro","gold",(.59,.125,.061),(0,.098,.132),.012)
for side in [-1,1]:
    block("Forca","steel",(.095,.045,.519),(.162*side,.061,.419),.011)
    block("Punta","yellow",(.094,.045,.054),(.162*side,.061,.698),.009)
bake("lift")

for i in [-1,0,1]:
    block("Pattino","rust",(.061,.098,.552),(.282*i,.049,0),.007)
for j in range(4):
    block("Listello","cream",(.664,.037,.139),(0,.116,-.225+.15*j),.006)
bake("skid",(0,0,.445))

write_parts(Path.cwd()/"src/tycoon/art/unloading.generated.ts","tools/blender/unloading.py")
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/"unloading.blend"))
