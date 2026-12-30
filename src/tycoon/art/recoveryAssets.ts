import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import { recoveryShell, recoverySeat, recoveryBreeze, appointmentBody, appointmentWheel } from "./recovery.generated.ts";

function wheel(k:ProductionKit,name:string,part:typeof recoveryBreeze,x:number,y:number,z:number){
  const rotor=new Group();
  rotor.name=name;
  rotor.position.set(x,y,z);
  k.baked(name,part,rotor);
  k.root.add(rotor);
  return rotor;
}

export function recoveryPod(k:ProductionKit){
  k.baked("recovery-shell",recoveryShell).name="recovery-shell";
  k.baked("recovery-seat",recoverySeat).name="recovery-seat";
  k.dockSignals("postazione-recupero",.573,.422,.541,-.513);
  const fan=wheel(k,"recovery-breeze",recoveryBreeze,-.13,1.56,-.215);
  k.setMotion((state,t)=>{
    if(state==="working")fan.rotation.y=t*1.83;
  });
}

export function appointmentConsole(k:ProductionKit){
  k.base(1.56,1.08);
  k.baked("appointment-body",appointmentBody).name="appointment-body";
  k.dockSignals("console-appuntamenti",0,.461,.447);
  const cards=wheel(k,"appointment-wheel",appointmentWheel,.435,1.055,-.068);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    // One eighth-turn at a time with a short pause to read each card.
    const count=t*1.83,step=Math.floor(count),u=Math.min(1,(count-step)*1.6);
    cards.rotation.y=(step+u*u*(3-2*u))*Math.PI/4;
  });
}
