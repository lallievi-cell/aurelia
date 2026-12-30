import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  doseKiosk, doseParcel, impCabinet, impLift, tmfChest, tmfDrawer,
} from "./clinicalStorage.generated.ts";

function pedestal(k:ProductionKit,id:"unitdose"|"imp"|"tmf"){
  k.base();
  k.dockSignals(id,0,.284,.511);
  for(const z of [-.495,.495]){
    for(const x of [-.446,.446]){
      for(const dx of [-.099,0,.099])k.inset(.068,.048,.016,x+dx,.291,z,"lamp");
    }
  }
}

function ease(value:number){
  const u=Math.min(1,Math.max(0,value));
  return u*u*(3-2*u);
}

export function unitDose(k:ProductionKit){
  pedestal(k,"unitdose");
  k.baked("dose-kiosk",doseKiosk).name="dose-body";
  const parcel=new Group();
  parcel.name="dose-parcel";
  parcel.position.set(.5,.649,0);
  k.baked("dose-parcel",doseParcel,parcel);
  k.root.add(parcel);
  const convey=k.slide(parcel,-.898,0,0);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    // The carrier stops briefly at the edge of the canopy, then at the bumper.
    const beat=t%3.25;
    convey(.58*ease(beat/.79)+.42*ease((beat-.98)/.55)-ease((beat-1.94)/1.07));
  });
}

export function impStore(k:ProductionKit){
  pedestal(k,"imp");
  k.baked("imp-cabinet",impCabinet).name="imp-body";
  for(const z of [-.454,.454])k.inset(1.02,.71,.014,0,.917,z,"glass");
  const lift=new Group();
  lift.name="imp-lift";
  lift.position.set(0,.592,0);
  k.baked("imp-lift",impLift,lift);
  k.root.add(lift);
  const raise=k.slide(lift,0,.246,0);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const beat=t%2.74;
    raise(ease(beat/.89)-ease((beat-1.42)/.92));
  });
}

export function tmfArchive(k:ProductionKit){
  pedestal(k,"tmf");
  k.baked("tmf-chest",tmfChest).name="tmf-body";
  const drawer=new Group();
  drawer.name="tmf-drawer";
  drawer.position.set(0,.706,.201);
  k.baked("tmf-drawer",tmfDrawer,drawer);
  k.root.add(drawer);
  const open=k.slide(drawer,0,0,.242);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const beat=t%3.66;
    // A soft close, with the tabbed folders exposed only while open.
    open(ease(beat/.66)-.81*ease((beat-1.86)/.73)-.19*ease((beat-2.59)/.53));
  });
}
