import type {DoorSide} from "@/tycoon/engine/navigation";

/** World-space XZ rectangles. This is pure geometry, not a financial or save action. */
export type FloorBounds={minX:number;maxX:number;minZ:number;maxZ:number};
export type FloorPose={x:number;z:number;turn:0|1|2|3};
export type FloorSize={width:number;depth:number};
export type FloorObstacle={id:string;bounds:FloorBounds};
export const ROOM_TILE_SIZE=2.4;
export const EQUIPMENT_WORLD_SCALE=.82;
export const ROOM_DOOR_WIDTH=1.30;
export const ROOM_WALL_THICKNESS=.16;
export const PERSON_CLEARANCE=.28;
const EPS=1e-8;

export function validBounds(b:FloorBounds){
 return [b.minX,b.maxX,b.minZ,b.maxZ].every(Number.isFinite)&&b.maxX>b.minX&&b.maxZ>b.minZ;
}
/** Strict overlap: touching edges are legal; positive intersection is not. */
export function overlaps(a:FloorBounds,b:FloorBounds){
 return validBounds(a)&&validBounds(b)&&Math.min(a.maxX,b.maxX)-Math.max(a.minX,b.minX)>EPS&&Math.min(a.maxZ,b.maxZ)-Math.max(a.minZ,b.minZ)>EPS;
}
export function contains(outer:FloorBounds,inner:FloorBounds){
 return validBounds(outer)&&validBounds(inner)&&inner.minX>=outer.minX-EPS&&inner.maxX<=outer.maxX+EPS&&inner.minZ>=outer.minZ-EPS&&inner.maxZ<=outer.maxZ+EPS;
}
/** Centered bounding footprint. All four orthogonal rotations are supported. */
export function rotatedFloorBounds(size:FloorSize,pose:FloorPose):FloorBounds|null{
 if(![size.width,size.depth,pose.x,pose.z].every(Number.isFinite)||size.width<=0||size.depth<=0||![0,1,2,3].includes(pose.turn))return null;
 const w=pose.turn%2?size.depth:size.width,d=pose.turn%2?size.width:size.depth;
 const b={minX:pose.x-w/2,maxX:pose.x+w/2,minZ:pose.z-d/2,maxZ:pose.z+d/2};
 return validBounds(b)?b:null;
}
/** Reserve the actual opening width, from the threshold to beyond the first interior tile center.
 * A clear threshold is necessary, not sufficient, for a continuous route to every workstation. */
export function entranceClearance(room:FloorBounds,side:DoorSide,offset:number,width=ROOM_DOOR_WIDTH,depth=ROOM_TILE_SIZE/2+PERSON_CLEARANCE):FloorBounds|null{
 if(!validBounds(room)||!["N","E","S","W"].includes(side)||![offset,width,depth].every(Number.isFinite)||width<=0||depth<=0)return null;
 const horizontal=side==="N"||side==="S",x=(room.minX+room.maxX)/2+offset,z=(room.minZ+room.maxZ)/2+offset;
 const b=horizontal?{minX:x-width/2,maxX:x+width/2,minZ:side==="N"?room.minZ:room.maxZ-depth,maxZ:side==="N"?room.minZ+depth:room.maxZ}:{minX:side==="W"?room.minX:room.maxX-depth,maxX:side==="W"?room.minX+depth:room.maxX,minZ:z-width/2,maxZ:z+width/2};
 return contains(room,b)?b:null;
}
/** Transaction-independent quote for future free placement. Existing object ID is excluded on move.
 * No untrusted invalid rectangles are silently accepted. */
export function floorPlacementQuote(room:FloorBounds,size:FloorSize,pose:FloorPose,obstacles:readonly FloorObstacle[],reserved:readonly FloorObstacle[],movingId?:string){
 const bounds=rotatedFloorBounds(size,pose);
 const invalid=!validBounds(room)||!bounds||[...obstacles,...reserved].some(o=>!validBounds(o.bounds));
 if(invalid)return {bounds,block:"invalid" as const,collisions:[] as string[]};
 const interior={minX:room.minX+ROOM_WALL_THICKNESS,maxX:room.maxX-ROOM_WALL_THICKNESS,minZ:room.minZ+ROOM_WALL_THICKNESS,maxZ:room.maxZ-ROOM_WALL_THICKNESS};
 if(!contains(interior,bounds))return {bounds,block:"outside" as const,collisions:[] as string[]};
 const collisions=obstacles.filter(o=>o.id!==movingId&&overlaps(o.bounds,bounds)).map(o=>o.id);
 if(collisions.length)return {bounds,block:"occupied" as const,collisions};
 const blocked=reserved.filter(o=>overlaps(o.bounds,bounds)).map(o=>o.id);
 if(blocked.length)return {bounds,block:"access" as const,collisions:blocked};
 return {bounds,block:null,collisions:[] as string[]};
}
/** Audit actual mesh bounds without changing legacy simulation eligibility. */
export function entranceAudit(room:FloorBounds,side:DoorSide,offset:number,obstacles:readonly FloorBounds[]){
 const area=entranceClearance(room,side,offset);
 if(!area||obstacles.some(b=>!validBounds(b)))return {area,clear:false,blockers:[] as number[],valid:false};
 const blockers=obstacles.flatMap((b,i)=>overlaps(area,b)?[i]:[]);
 return {area,clear:blockers.length===0,blockers,valid:true};
}
