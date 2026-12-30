import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  bedChassis, bedLift, bedsideConsole, bedsideSweep, bedsideGrip, bedsideLights,
  apothecary, apothecaryTray,
} from "./phase1.generated.ts";

function dock(k:ProductionKit,id:"monitor-1"|"letti"|"pharmacy"){
  if(id==="pharmacy")k.base();
  else k.base(1.70,1.18);
  k.dockSignals(id,0,.289,.515);
  for(const z of [-.516,.516])for(const x of [-.446,.446]){
    for(const delta of [-.099,0,.099])k.inset(.064,.056,.014,x+delta,.289,z,"lamp");
  }
}

function ease(t:number){
  const u=Math.min(1,Math.max(0,t));
  return u*u*(3-2*u);
}

export function patientMonitor(k:ProductionKit,level:number){
  dock(k,"monitor-1");
  k.baked("bedside-console",bedsideConsole).name="bedside-body";
  if(level>1)k.baked("bedside-grip",bedsideGrip).name="bedside-handle";
  if(level>2)k.baked("bedside-lights",bedsideLights).name="bedside-aerial";
  const cursor=new Group();
  cursor.name="bedside-sweep";
  cursor.position.x=-.534;
  k.baked("bedside-cursor",bedsideSweep,cursor);
  k.root.add(cursor);
  const sweep=k.slide(cursor,.948,0,0);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t*(.39+.079*level)%1;
    // A long smooth sweep followed by a quick return, visible on both faces.
    sweep(phase<.84?ease(phase/.84):1-ease((phase-.84)/.16));
  });
}

export function patientBed(k:ProductionKit){
  dock(k,"letti");
  k.baked("bed-chassis",bedChassis).name="ward-chassis";
  const deck=new Group();
  deck.name="ward-lift";
  k.baked("bed-platform",bedLift,deck);
  k.root.add(deck);
  const lift=k.slide(deck,0,.174,0);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t%3.8;
    lift(ease(Math.min(phase/1.26,(3.51-phase)/1.07)));
  });
}

export function wardPharmacy(k:ProductionKit){
  dock(k,"pharmacy");
  k.baked("apothecary",apothecary).name="pharmacy-body";
  const tray=new Group();
  tray.name="pharmacy-drawer";
  k.baked("apothecary-tray",apothecaryTray,tray);
  k.root.add(tray);
  const draw=k.slide(tray,0,0,.301);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t%3.1;
    draw(ease(Math.min(phase/.85,(2.86-phase)/.76)));
  });
}
