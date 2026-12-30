import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  ribbonBelt, foilStation, foilPress, foilCrown, foilBeacon,
  foldStation, foldParcels, codeArch, codeEye,
} from "./pack.generated.ts";

function conveyor(k:ProductionKit, id:"blister"|"astuccio"|"serial"){
  k.base();
  k.baked("ribbon-belt",ribbonBelt).name=id+"-belt";
  k.dockSignals(id,0,.339,.505);
  for(const z of [-.511,.511]){
    for(const x of [-.668,-.545,.545,.668])k.inset(.086,.042,.014,x,.523,z,"lamp");
  }
}

function ease(t:number){
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
}

export function blisterLine(k:ProductionKit,level:number){
  conveyor(k,"blister");
  k.baked("foil-station",foilStation).name="blister-body";
  k.inset(.462,.268,.012,.335,.917,-.509,"screen").rotation.y=Math.PI;
  if(level>=2)k.baked("foil-crown",foilCrown).name="blister-crown";
  if(level>=3){
    k.baked("foil-beacon",foilBeacon).name="blister-beacon";
    for(const z of [-.171,.105])k.inset(.252,.065,.016,.343,1.635,z,"lamp");
  }
  const press=new Group();
  press.name="blister-press";
  press.position.set(.343,1.015,.168);
  k.baked("foil-press",foilPress,press);
  k.root.add(press);
  const close=k.slide(press,0,-.188,0);
  // Pause with the press down, then lift. Upgrades keep the same travel.
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t*(.65+.15*level)%1;
    close(ease(Math.min(phase/.37,(.86-phase)/.31)));
  });
}

export function cartoner(k:ProductionKit){
  conveyor(k,"astuccio");
  k.baked("fold-station",foldStation).name="astuccio-body";
  for(const face of [-1,1]){
    k.inset(.253,.178,.018,.562,1.202,-.242+face*.146,"screen").rotation.y=face<0?Math.PI:0;
  }
  const batch=new Group();
  batch.name="astuccio-cartons";
  k.baked("fold-parcels",foldParcels,batch);
  k.root.add(batch);
  const forward=k.slide(batch,.543,0,0);
  // The left and right cartons exchange places inside opaque end hoods.
  k.setMotion((state,t)=>{
    if(state==="working")forward(ease((t%1.35)/1.07));
  });
}

export function serialization(k:ProductionKit){
  conveyor(k,"serial");
  k.baked("code-arch",codeArch).name="serial-body";
  for(const x of [-.655,.655])for(const z of [-.435,.440]){
    for(const y of [.873,.963,1.053,1.143,1.233])k.inset(.080,.041,.013,x,y,z,"lamp");
  }
  const eye=new Group();
  eye.name="serial-scanner";
  eye.position.set(-.333,1.123,.164);
  k.baked("code-eye",codeEye,eye);
  k.box(.239,.022,.316,0,-.191,0,"lamp",eye);
  k.root.add(eye);
  const scan=k.slide(eye,.666,0,0);
  // Rest briefly at each of the three carton centres.
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t%2.8/.7;
    const target=phase<2?phase:4-phase;
    const whole=Math.floor(target);
    scan(.5*(whole+ease((target-whole-.14)/.72)));
  });
}
