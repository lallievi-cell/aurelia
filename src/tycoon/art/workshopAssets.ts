import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  benchBody, benchJaw, sparesBody, sparesDrawer, cartBody, cartScanner,
} from "./workshop.generated.ts";

function signals(k:ProductionKit,id:"banco-riparazioni"|"armadio-ricambi"|"carrello-diagnostico",y:number,z:number){
  k.dockSignals(id,0,y,z);
  for(const side of [-1,1])for(const x of [-.395,.395]){
    for(const dx of [-.088,0,.088])k.inset(.057,.048,.016,x+dx,y,side*z,"lamp");
  }
}

function ease(value:number){
  const u=Math.min(1,Math.max(0,value));
  return u*u*(3-2*u);
}

export function repairBench(k:ProductionKit){
  k.base();
  signals(k,"banco-riparazioni",.581,.453);
  k.baked("bench-body",benchBody).name="bench-body";
  const jaw=new Group();
  jaw.name="bench-jaw";
  jaw.position.set(-.021,.984,.137);
  k.baked("bench-jaw",benchJaw,jaw);
  k.root.add(jaw);
  const clamp=k.slide(jaw,-.142,0,0);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    // Quick approach, one short tightening stroke, then release.
    const beat=t%2.6;
    clamp(.87*ease(beat/.61)+.13*ease((beat-.76)/.29)-ease((beat-1.54)/.73));
  });
}

export function spares(k:ProductionKit){
  k.base();
  signals(k,"armadio-ricambi",.286,.503);
  k.baked("spares-body",sparesBody).name="spares-body";
  const drawer=new Group();
  drawer.name="spares-drawer";
  drawer.position.set(0,1.077,.095);
  k.baked("spares-drawer",sparesDrawer,drawer);
  k.root.add(drawer);
  const pull=k.slide(drawer,0,0,.34);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const beat=t%3.37;
    pull(ease(beat/.72)-ease((beat-1.95)/1.08));
  });
}

export function diagnosticCart(k:ProductionKit){
  signals(k,"carrello-diagnostico",.546,.433);
  k.baked("cart-body",cartBody).name="cart-body";
  const scanner=new Group();
  scanner.name="cart-scanner";
  scanner.position.set(.256,1.161,-.218);
  k.baked("cart-scanner",cartScanner,scanner);
  k.root.add(scanner);
  const scan=k.slide(scanner,0,0,.436);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    // Pause on each fitting, then traverse back to the first one.
    const beat=t%2.68;
    scan(.5*ease(beat/.55)+.5*ease((beat-.88)/.56)-ease((beat-1.91)/.66));
  });
}
