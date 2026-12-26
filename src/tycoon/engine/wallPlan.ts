import { ROOM_DOOR_WIDTH, ROOM_WALL_THICKNESS } from "./interiorGeometry.ts";

export type RoomSide="N"|"E"|"S"|"W";
export type ShellDoor={side:RoomSide;offset:number};
export const SHELL_SIDES=["N","E","S","W"] as const;
export const DOOR_WIDTH=ROOM_DOOR_WIDTH;
export const WALL_THICKNESS=ROOM_WALL_THICKNESS;
type Span={start:number;end:number};
export function wallSpans(length:number,doorOffset?:number):Span[]{
  if(!Number.isFinite(length)||length<=0)throw new RangeError("Invalid wall length");
  const min=-length/2,max=length/2;
  if(doorOffset===undefined)return [{start:min,end:max}];
  if(!Number.isFinite(doorOffset)||doorOffset-DOOR_WIDTH/2<min||doorOffset+DOOR_WIDTH/2>max)throw new RangeError("Door outside wall");
  return [{start:min,end:doorOffset-DOOR_WIDTH/2},{start:doorOffset+DOOR_WIDTH/2,end:max}].filter(s=>s.end-s.start>1e-6);
}
// Authoritative width of a glazed bay. Keep the remaining solid piers
// available to saved clock and board placements, even on fitted walls.
export const glazedWidth=(bay:number)=>bay*.64;
type Side=RoomSide;
type SignPlan={side:Side;width:number;y:number;inside:number};
export function roomSignPlan(width:number,depth:number,height:number,door?:Side):SignPlan[]{
 if(width<1.6||depth<1.6||height<1.65)return [];
 const sides:Side[]=door==="N"||door==="S"?["E","W"]:["N","S"];
 return sides.map(side=>({side,width:Math.min(1.58,(side==="N"||side==="S"?width:depth)-.30),y:height-.222,inside:side==="N"||side==="E"?1:-1}));
}
