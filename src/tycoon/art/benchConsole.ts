import * as THREE from "three";
import { entranceClearance, overlaps, rotatedFloorBounds, type FloorSize, type FloorPose } from "../engine/interiorGeometry.ts";
import type { ShellDoor } from "../engine/wallPlan.ts";
import { roomCharacter } from "./roomProfile.ts";
import { wallBuilder, wallFinish } from "./wallBatch.ts";

type Bench={x:number;z:number;width:number;depth:number};
type Station={size:FloorSize;pose:FloorPose};
type Plan={width:number;depth:number;roomType:string;door?:ShellDoor};

// Starter rooms, production and discovery already use dedicated furniture.
// The six social spaces have no automatic work terminal.
export function allowsBenchConsole(type:string){
  return !["cafe","wellness","arcade","canteen","lounge","classroom"].includes(type);
}

/** Keep the optional counter inside its original reservation. If a changed
 * corridor now leads into the reservation, retain only the usable section.
 * The terminal is supported by the counter, never by a cut-away wall. */
export function benchConsole(plan:Plan,b:Bench,online:boolean,stations:readonly Station[]=[]){
  const halfX=plan.width/2,halfZ=plan.depth/2;
  const room={minX:-halfX,maxX:halfX,minZ:-halfZ,maxZ:halfZ};
  const clearance=plan.door&&entranceClearance(room,plan.door.side,plan.door.offset);
  const bounds={minX:b.x-b.width/2,maxX:b.x+b.width/2,minZ:b.z-b.depth/2,maxZ:b.z+b.depth/2};
  if(clearance&&overlaps(clearance,bounds)){
    const left=clearance.minX-bounds.minX,right=bounds.maxX-clearance.maxX;
    if(left>right)bounds.maxX=clearance.minX-.04;
    else bounds.minX=clearance.maxX+.04;
  }
  // Room furnishings are optional. A station can rotate or move up to
  // the north wall. Shorten the counter from the front within its reserved
  // area, and omit it when there is no longer room to support the display.
  for(const {size,pose} of stations){
    const footprint=rotatedFloorBounds(size,{x:pose.x-halfX,z:pose.z-halfZ,turn:pose.turn});
    if(footprint&&overlaps(footprint,bounds))bounds.maxZ=Math.min(bounds.maxZ,footprint.minZ-.025);
  }
  const w=bounds.maxX-bounds.minX,d=bounds.maxZ-bounds.minZ;
  if(w<.48||d<.23)return null;
  const group=new THREE.Group();
  group.name="aurelia-bench-console";
  group.position.set((bounds.minX+bounds.maxX)/2,.16,(bounds.minZ+bounds.maxZ)/2);
  const {box,flush}=wallBuilder();
  const family=roomCharacter(plan.roomType)?.family;
  const warm=family==="office",industrial=family==="utility"||family==="logistics";
  const body=wallFinish(warm?"#945030":industrial?"#3E606A":"#8BB2B5");
  const trim=wallFinish(warm?"#D18B50":industrial?"#E8AD41":"#EDF4E5");
  const ink=wallFinish("#183E48"),top=wallFinish("#FFF3D6");
  const screen=wallFinish(online?"#43BAAC":"#B85239");
  box(group,w-.10,.087,d-.06,0,.0435,0,ink,0);
  box(group,w-.04,.392,d-.04,0,.278,0,body,0);
  box(group,w,.059,d,0,.498,0,top,.013);
  const panels=w>.82?3:1;
  for(let i=0;i<panels;i++){
    const pitch=(w-.08)/panels,x=pitch*(i-(panels-1)/2);
    box(group,pitch-.027,.29,.016,x,.277,d/2-.015,trim,0);
    box(group,.095,.023,.02,x,.368,d/2-.01,ink,0);
  }
  const x=w<.8?0:-w*.216;
  box(group,.28,.022,.14,x,.535,0,ink,0);
  box(group,.072,.113,.054,x,.595,0,body,0);
  box(group,.38,.237,.061,x,.74,0,ink,.012);
  box(group,.309,.163,.012,x,.74,.032,screen,0);
  for(const k of [-1,0,1])box(group,.05,.043+(k+1)*.025,.008,x+k*.075,.705+(k+1)*.0125,.04,top,0);
  if(w>.8&&d>=.34)box(group,.32,.021,.081,x,.536,Math.min(.129,d/2-.05),body,0);
  flush();
  return group;
}
