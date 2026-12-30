import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import { espressoBody, espressoHead, quickCounter, serviceTray } from "./coffee.generated.ts";

export function serviceCounter(k:ProductionKit,espresso:boolean){
  const id=espresso?"espresso":"banco-rapido";
  const name=espresso?"espresso-body":"quick-counter";
  k.base();
  k.baked(name,espresso?espressoBody:quickCounter).name=name;
  k.dockSignals(id,0,.457,.43);
  const carriage=new Group();
  carriage.name=espresso?"espresso-head":"quick-tray";
  carriage.position.set(espresso?0:-.23,espresso?1.132:.857,espresso ? .19 : -.013);
  k.baked(carriage.name,espresso?espressoHead:serviceTray,carriage);
  k.root.add(carriage);
  const slide=espresso?k.slide(carriage,0,-.059,0):k.slide(carriage,0,0,.296);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    // The brewer holds pressure longer than the tray waits at the pass.
    const u=Math.min(1,(1-Math.cos(t*(espresso?2.84:2.22)))*(espresso ? .71 : .51));
    slide(u*u*(3-2*u));
  });
}
