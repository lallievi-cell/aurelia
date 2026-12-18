import type {Game,Room} from "@/tycoon/model";
import {campusNavigation,type Door} from "@/tycoon/engine/navigation";
import {equipmentFootprint} from "@/tycoon/engine/equipmentFootprints";
import {ROOM_TILE_SIZE,entranceClearance,rotatedFloorBounds,floorPlacementQuote,type FloorPose,type FloorBounds,type FloorObstacle} from "@/tycoon/engine/interiorGeometry";

/** Stored poses are relative to the north-west floor corner, in game world units.
 * Logical station index remains unchanged by physical movement. */
export function validEquipmentPose(p:unknown):p is FloorPose{
 if(!p||typeof p!=="object")return false;
 const a=p as FloorPose;
 return Number.isFinite(a.x)&&Number.isFinite(a.z)&&a.x>=0&&a.z>=0&&[0,1,2,3].includes(a.turn);
}
export function localRoomBounds(room:Pick<Room,"w"|"h">):FloorBounds{
 return {minX:0,maxX:room.w*ROOM_TILE_SIZE,minZ:0,maxZ:room.h*ROOM_TILE_SIZE};
}
export function equipmentPose(room:Room,index:number):FloorPose|null{
 if(!Number.isSafeInteger(index)||index<0||index>=room.slots.length||index>=room.w*room.h)return null;
 const stored=room.slots[index]?.item?.floorPose;
 if(validEquipmentPose(stored))return {...stored};
 return {x:(index%room.w+.5)*ROOM_TILE_SIZE,z:(Math.floor(index/room.w)+.5)*ROOM_TILE_SIZE,turn:0};
}
export function roomDoorReservation(room:Room,door:Door|undefined):FloorBounds|null{
 if(!door)return null;
 const offset=door.side==="N"||door.side==="S"?(door.inside.c-room.c+.5-room.w/2)*ROOM_TILE_SIZE:(door.inside.r-room.r+.5-room.h/2)*ROOM_TILE_SIZE;
 return entranceClearance(localRoomBounds(room),door.side,offset);
}
export function stationKey(room:Pick<Room,"id">,index:number){return room.id+":"+index;}
/** Read-only placement quote; current geometry, not a financial or production transaction.
 * Fixed decorative furniture and continuous workstation reachability are not certified here. */
export function equipmentMoveQuote(g:Game,roomId:string,index:number,pose:FloorPose,nextLevel?:number){
 const room=g.rooms.find(r=>r.id===roomId),item=room?.slots[index]?.item;
 if(!room||!Number.isSafeInteger(index)||!item||!validEquipmentPose(pose))return {bounds:null,block:"invalid" as const,collisions:[] as string[]};
 const size=equipmentFootprint(item.defId,nextLevel??item.level);
 if(!size)return {bounds:null,block:"invalid" as const,collisions:[] as string[]};
 const obstacles:FloorObstacle[]=[];
 for(let i=0;i<room.slots.length;i++){
  const other=room.slots[i]?.item;if(!other||i===index)continue;
  const f=equipmentFootprint(other.defId,other.level),p=equipmentPose(room,i);
  const bounds=f&&p?rotatedFloorBounds(f,p):null;
  if(!bounds)return {bounds:null,block:"invalid" as const,collisions:[] as string[]};
  obstacles.push({id:stationKey(room,i),bounds});
 }
 const nav=campusNavigation(g),entry=roomDoorReservation(room,nav.doors.get(roomId));
 const reserved=entry?[{id:"entrance",bounds:entry}]:[];
 return floorPlacementQuote(localRoomBounds(room),size,pose,obstacles,reserved,stationKey(room,index));
}
/** Clean malformed optional data without changing existing items, levels or station indices.
 * An out-of-room pose is discarded, never moved to an arbitrary new valid position. */
export function sanitizeEquipmentPoses(room:Room){
 for(const slot of room.slots){
  const item=slot.item;if(!item||item.floorPose===undefined)continue;
  const p=item.floorPose,f=equipmentFootprint(item.defId,item.level);
  const q=validEquipmentPose(p)&&f?floorPlacementQuote(localRoomBounds(room),f,p,[],[]):null;
  if(!q||q.block)delete item.floorPose;
 }
}
