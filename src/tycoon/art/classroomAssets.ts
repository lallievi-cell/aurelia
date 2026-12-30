import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  certificateBody, certificateStamp, tutorBody, tutorPointer, pairsBody, pairsCursors,
  lecternBody, lecternSlider, chalkboardBody, chalkboardEraser, simulatorBody, simulatorTargets,
} from "./classroom.generated.ts";

function body(k:ProductionKit,key:string,data:typeof certificateBody){
  const name=key+"-body";
  const mesh=k.baked(name,data);
  mesh.name=name;
}

function carriage(k:ProductionKit,key:string,data:typeof certificateStamp,x:number,y:number,z:number){
  const group=new Group();
  group.name=key;
  group.position.set(x,y,z);
  k.baked(key,data,group);
  k.root.add(group);
  return group;
}

export function certificateDesk(k:ProductionKit){
  k.base();
  body(k,"certificate",certificateBody);
  k.dockSignals("banco-qualifiche",0,.48,.416);
  const stamp=k.slide(carriage(k,"certificate-stamp",certificateStamp,.24,.89,.19),0,.144,0);
  k.setMotion((state,t)=>{
    if(state==="working"){
      const rise=.5-.5*Math.cos(t*3.5);
      stamp(1-(1-rise)**3);
    }
  });
}

export function sharedDesk(k:ProductionKit,tutor:boolean){
  body(k,tutor?"tutor":"pairs",tutor?tutorBody:pairsBody);
  k.dockSignals(tutor?"postazione-tutor":"banco-coppie",0,.407,.19,-.617);
  const track=tutor
    ?k.slide(carriage(k,"tutor-pointer",tutorPointer,-.434,.897,-.418),.868,0,0)
    :k.slide(carriage(k,"pairs-cursors",pairsCursors,-.177,1.072,-.37),.354,0,0);
  k.setMotion((state,t)=>{
    if(state==="working"){
      // Pause briefly at the middle exercise before moving on.
      const phase=t*(tutor?2.16:2.86);
      track(.5-.5*Math.cos(phase+.42*Math.sin(2*phase)));
    }
  });
}

export function lectern(k:ProductionKit){
  k.base();
  body(k,"lectern",lecternBody);
  k.dockSignals("docente",.581,.434,.232,-.449);
  const play=k.slide(carriage(k,"lectern-slider",lecternSlider,-.397,1.031,-.195),.794,0,0);
  k.setMotion((state,t)=>{
    if(state==="working")play(.5-.5*Math.cos(t*2.37));
  });
}

export function chalkboard(k:ProductionKit){
  body(k,"chalkboard",chalkboardBody);
  k.dockSignals("lavagna-aula",0,.484,.073);
  const erase=k.slide(carriage(k,"chalkboard-eraser",chalkboardEraser,.459,.884,.11),-1.024,0,0);
  k.setMotion((state,t)=>{
    if(state==="working")erase(.5-.418*Math.cos(t*2.51)-.082*Math.cos(t*12.55));
  });
}

export function simulator(k:ProductionKit){
  k.base();
  body(k,"simulator",simulatorBody);
  k.dockSignals("simulatore",0,.471,.452);
  const track=k.slide(carriage(k,"simulator-targets",simulatorTargets,-.126,1.166,-.062),.252,.128,0);
  k.setMotion((state,t)=>{
    if(state==="working")track(.5-.5*Math.cos(t*3.2));
  });
}
