import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  coilBody, coilPulse, coilCrown, coilBridge, gensetBody, gensetRotor,
  gensetTurbo, gensetStack, gridBody, gridCursor, reserveBody, reserveLevel,
} from "./power.generated.ts";

type PowerId="trasformatore"|"generatore"|"quadro-consumi"|"accumulatore";

function pedestal(k:ProductionKit,id:PowerId){
  if(id==="accumulatore")k.base(1.64,1.24);
  else k.base();
  k.dockSignals(id,0,.284,.507);
  for(const z of [-.487,.487])for(const x of [-.461,.461]){
    for(const dx of [-.087,.087])k.inset(.131,.064,.016,x+dx,.284,z,"lamp");
  }
}

function movingPart(k:ProductionKit,name:string,part:typeof coilPulse,x:number,y:number,z:number){
  const group=new Group();
  group.name=name;
  group.position.set(x,y,z);
  k.baked(name,part,group);
  k.root.add(group);
  return group;
}

export function transformer(k:ProductionKit,level:number){
  pedestal(k,"trasformatore");
  k.baked("coil-body",coilBody).name="coil-body";
  if(level>1)k.baked("coil-crown",coilCrown).name="coil-crown";
  if(level>2)k.baked("coil-bridge",coilBridge).name="coil-bridge";
  const lift=k.slide(movingPart(k,"coil-pulse",coilPulse,0,.674,0),0,.394,0);
  k.setMotion((state,t)=>{
    if(state==="working")lift(.5-.5*Math.cos(t*(2.37+.32*level)));
  });
}

export function generator(k:ProductionKit,level:number){
  pedestal(k,"generatore");
  k.baked("genset-body",gensetBody).name="genset-body";
  if(level>1)k.baked("genset-turbo",gensetTurbo).name="genset-turbo";
  if(level>2)k.baked("genset-stack",gensetStack).name="genset-stack";
  const fan=movingPart(k,"genset-rotor",gensetRotor,-.322,1.234,0);
  k.setMotion((state,t)=>{
    if(state==="working")fan.rotation.y=t*(3.25+.67*level);
  });
}

export function switchboard(k:ProductionKit){
  pedestal(k,"quadro-consumi");
  k.baked("grid-body",gridBody).name="grid-body";
  const read=k.slide(movingPart(k,"grid-cursor",gridCursor,-.475,1.365,.503),.95,0,0);
  k.setMotion((state,t)=>{
    if(state==="working")read(.52-.36*Math.cos(2.1*t)-.105*Math.cos(5.8*t));
  });
}

export type ReserveDisplay={ratio:number;flow:-1|0|1};
export function batteryReserve(k:ProductionKit,reserve?:ReserveDisplay){
  pedestal(k,"accumulatore");
  k.baked("reserve-body",reserveBody).name="reserve-body";
  const charge=k.slide(movingPart(k,"reserve-level",reserveLevel,0,.686,.565),0,.556,0);
  if(reserve){
    // On campus, point to the true charge. Travel only towards the next
    // tick during transfer. An idle, full or disconnected bank stays put.
    const {ratio,flow}=reserve;
    charge(ratio);
    k.setMotion((state,t)=>{
      const pulse=state==="working"?.045*(1-Math.cos(t*3)):0;
      charge(Math.max(0,Math.min(1,ratio+flow*pulse)));
    });
    return;
  }
  // One stop at each cell on the way up, then one continuous return.
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t%3.2;
    const step=phase/.56;
    const u=phase<2.24?Math.min(1,(step%1)*1.6):Math.max(0,(phase-2.52)/.68);
    const eased=u*u*(3-2*u);
    charge(phase<2.24?(Math.floor(step)+eased)/4:1-eased);
  });
}
