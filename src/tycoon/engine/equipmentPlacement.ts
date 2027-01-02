import {auditInteriorCirculation,walkSegmentClear,WALK_WALL_MARGIN,type WalkPoint} from "@/tycoon/engine/interiorCirculation";
import {canInstall,type Game,type Room,type MatKey} from "@/tycoon/model";
import {campusNavigation,type Door} from "@/tycoon/engine/navigation";
import {equipmentFootprint} from "@/tycoon/engine/equipmentFootprints";
import {floorDecorSize,isFloorDecorPose,validDecorPose} from "@/tycoon/engine/decorPlan";
import type {RoomDecorId} from "@/tycoon/engine/roomComfort";
import {ROOM_TILE_SIZE,entranceClearance,rotatedFloorBounds,floorPlacementQuote,overlaps,type FloorPose,type FloorBounds,type FloorObstacle} from "@/tycoon/engine/interiorGeometry";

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
export function equipmentPose(room:Room,index:number,door?:Door):FloorPose|null{
 if(!Number.isSafeInteger(index)||index<0||index>=room.slots.length||index>=room.w*room.h)return null;
 const stored=room.slots[index]?.item?.floorPose;
 if(validEquipmentPose(stored))return {...stored};
 // The first row contains possible entrance cells. Keep both automatic lounge
 // pads between the first two rows, clear of the door centre on all four sides.
 if(room.type==="lounge"&&room.h>=2)return {x:(index+.5)*ROOM_TILE_SIZE,z:ROOM_TILE_SIZE,turn:0};
 // Unlocking the projector must not move a single pre-existing pad, including
 // stations that were automatically shifted to the second row by a door.
 const studio=room.type==="devstudio"&&room.slots.length===4;
 const oldCount=studio?3:room.slots.length;
 if(studio&&index===3)return fourthStudioPose(room,door);
 let tileIdx=index;
 if(door&&room.w*room.h>oldCount){
  const dc=door.inside.c-room.c,dr=door.inside.r-room.r;
  const doorIdx=dr>=0&&dr<room.h&&dc>=0&&dc<room.w?dr*room.w+dc:-1;
  if(doorIdx===index){
   const manualObstacles=room.slots.flatMap((s,i)=>{
    if(i>=oldCount||i===index||!s.item?.floorPose||!validEquipmentPose(s.item.floorPose))return [];
    const f=equipmentFootprint(s.item.defId,s.item.level);
    const b=f?rotatedFloorBounds(f,s.item.floorPose):null;
    return b?[b]:[];
   });
   const spares:number[]=[];
   for(let t=oldCount;t<room.w*room.h;t++)if(t!==doorIdx)spares.push(t);
   if(spares.length){
    spares.sort((a,b)=>{
     const poseA={x:(a%room.w+.5)*ROOM_TILE_SIZE,z:(Math.floor(a/room.w)+.5)*ROOM_TILE_SIZE,turn:0 as const};
     const poseB={x:(b%room.w+.5)*ROOM_TILE_SIZE,z:(Math.floor(b/room.w)+.5)*ROOM_TILE_SIZE,turn:0 as const};
     const boundsA=rotatedFloorBounds({width:1.5,depth:1.5},poseA);
     const boundsB=rotatedFloorBounds({width:1.5,depth:1.5},poseB);
     const clearA=boundsA&&manualObstacles.every(o=>!overlaps(boundsA,o))?1:0;
     const clearB=boundsB&&manualObstacles.every(o=>!overlaps(boundsB,o))?1:0;
     if(clearA!==clearB)return clearB-clearA;
     const distA=Math.abs(a%room.w-dc)+Math.abs(Math.floor(a/room.w)-dr);
     const distB=Math.abs(b%room.w-dc)+Math.abs(Math.floor(b/room.w)-dr);
     if(distA!==distB)return distB-distA;
     return a-b;
    });
    tileIdx=spares[0]!;
   }
  }
 }
 return {x:(tileIdx%room.w+.5)*ROOM_TILE_SIZE,z:(Math.floor(tileIdx/room.w)+.5)*ROOM_TILE_SIZE,turn:0};
}
// The fourth pad is chosen last. A player may already have moved equipment
// or furniture onto that tile in a three-station save. Never overwrite it.
function fourthStudioPose(room:Room,door?:Door):FloorPose|null{
 const obstacles=manualFloorDecorObstacles(room).map(o=>o.bounds);
 const entry=roomDoorReservation(room,door);
 if(entry)obstacles.push(entry);
 const pad={width:1.5,depth:1.5};
 for(let i=0;i<3;i++){
  const item=room.slots[i]?.item,pose=equipmentPose(room,i,door);
  const size=item?equipmentFootprint(item.defId,item.level):pad;
  const bounds=pose&&size&&rotatedFloorBounds(size,pose);
  if(bounds)obstacles.push(bounds);
 }
 const gear=room.slots[3]?.item;
 const size=gear?equipmentFootprint(gear.defId,gear.level):pad;
 if(!size)return null;
 for(let i=0;i<room.w*room.h;i++){
  const tile=(i+3)%(room.w*room.h);
  const pose={x:(tile%room.w+.5)*ROOM_TILE_SIZE,z:(Math.floor(tile/room.w)+.5)*ROOM_TILE_SIZE,turn:0 as const};
  const bounds=rotatedFloorBounds(size,pose);
  if(bounds&&obstacles.every(other=>!overlaps(bounds,other)))return pose;
 }
 // A crowded custom layout can still be edited without a fourth reservation.
 return null;
}
export function roomDoorReservation(room:Room,door:Door|undefined):FloorBounds|null{
 if(!door)return null;
 const offset=door.side==="N"||door.side==="S"?(door.inside.c-room.c+.5-room.w/2)*ROOM_TILE_SIZE:(door.inside.r-room.r+.5-room.h/2)*ROOM_TILE_SIZE;
 return entranceClearance(localRoomBounds(room),door.side,offset);
}
export function stationKey(room:Pick<Room,"id">,index:number){return room.id+":"+index;}
export function manualFloorDecorObstacles(room:Room,excludeDecorIndex?:number):FloorObstacle[]{
 if(!room.decor?.length||!room.decorPoses)return [];
 const out:FloorObstacle[]=[];
 for(let i=0;i<room.decor.length;i++){
  if(i===excludeDecorIndex)continue;
  const id=room.decor[i],pose=room.decorPoses[i];
  if(!id||!isFloorDecorPose(pose))continue;
  const size=floorDecorSize(id),bounds=size&&rotatedFloorBounds(size,pose);
  if(bounds)out.push({id:"decor:"+room.id+":"+i,bounds});
 }
 return out;
}
export function hasManualFloorDecor(room:Room){return manualFloorDecorObstacles(room).length>0;}
export function hasManualDecor(room:Room){return !!(room.decor&&room.decorPoses&&room.decor.some((_,i)=>validDecorPose(room.decorPoses?.[i])));}

/** Read-only placement quote; current geometry, not a financial or production transaction.
 * Continuous workstation reachability is checked in equipmentCirculationQuote. */
export function equipmentMoveQuote(g:Game,roomId:string,index:number,pose:FloorPose,nextLevel?:number){
 const room=g.rooms.find(r=>r.id===roomId),item=room?.slots[index]?.item;
 if(!room||!Number.isSafeInteger(index)||!item||!validEquipmentPose(pose))return {bounds:null,block:"invalid" as const,collisions:[] as string[]};
 const size=equipmentFootprint(item.defId,nextLevel??item.level);
 if(!size)return {bounds:null,block:"invalid" as const,collisions:[] as string[]};
 const nav=campusNavigation(g),door=nav.doors.get(roomId);
 const obstacles:FloorObstacle[]=[];
 for(let i=0;i<room.slots.length;i++){
  const other=room.slots[i]?.item;if(!other||i===index)continue;
  const f=equipmentFootprint(other.defId,other.level),p=equipmentPose(room,i,door);
  const bounds=f&&p?rotatedFloorBounds(f,p):null;
  if(!bounds)return {bounds:null,block:"invalid" as const,collisions:[] as string[]};
  obstacles.push({id:stationKey(room,i),bounds});
 }
 obstacles.push(...manualFloorDecorObstacles(room));
 const entry=roomDoorReservation(room,door);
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

/** Preview all reachable station approaches after a proposed edit. No mutation.
 * Manually placed floor decor items are treated as fixed obstacles. */
export function equipmentCirculationQuote(
 g:Game,
 roomId:string,
 edit?:{index:number;pose:FloorPose;level?:number},
 decorEdit?:{index:number;id:RoomDecorId;pose:FloorPose},
){
 const room=g.rooms.find(r=>r.id===roomId);
 if(!room)return null;
 const nav=campusNavigation(g),door=nav.doors.get(roomId);
 if(!door||!nav.rooms.has(roomId))return null;
 const bounds=localRoomBounds(room),margin=WALK_WALL_MARGIN;
 const x=(door.inside.c-room.c+.5)*ROOM_TILE_SIZE,z=(door.inside.r-room.r+.5)*ROOM_TILE_SIZE;
 const start:WalkPoint={x:door.side==="W"?bounds.minX+margin:door.side==="E"?bounds.maxX-margin:x,z:door.side==="N"?bounds.minZ+margin:door.side==="S"?bounds.maxZ-margin:z};
 if(edit&&equipmentMoveQuote(g,roomId,edit.index,edit.pose,edit.level).block)return null;
 const stations:FloorObstacle[]=[];
 for(let index=0;index<room.slots.length;index++){
  const item=room.slots[index]?.item;if(!item)continue;
  const pose=edit?.index===index?edit.pose:equipmentPose(room,index,door);
  const size=equipmentFootprint(item.defId,edit?.index===index?(edit.level??item.level):item.level);
  const footprint=pose&&size?rotatedFloorBounds(size,pose):null;
  if(!footprint)return null;
  stations.push({id:stationKey(room,index),bounds:footprint});
 }
 const fixedDecor=manualFloorDecorObstacles(room,decorEdit?.index);
 if(decorEdit){
  const size=floorDecorSize(decorEdit.id),b=size&&rotatedFloorBounds(size,decorEdit.pose);
  if(!b)return null;
  fixedDecor.push({id:"decor:"+room.id+":"+decorEdit.index,bounds:b});
 }
 const allObstacles=[...stations,...fixedDecor];
 // Manual layouts must also keep the authoritative door tile center reachable.
 // The existing corridor playback enters/exits at that center.
 if(edit||decorEdit||checkedEquipmentLayout(room)){
  const entry=roomDoorReservation(room,door);
  if(!entry||allObstacles.some(s=>overlaps(entry,s.bounds))||!walkSegmentClear(bounds,allObstacles,start,{x,z}))return null;
 }
 return auditInteriorCirculation(bounds,start,stations,fixedDecor);
}

export function manualEquipmentRoom(g:Game,room:Room){return g.layoutVersion===2&&room.slots.length>0;}
export function hasManualEquipment(room:Room){return room.slots.some(s=>!!s.item?.floorPose);}
export function checkedEquipmentLayout(room:Room){return !!room.qcFlexibleStations||hasManualEquipment(room)||hasManualFloorDecor(room); }
/** Initial editor preserves the installation pads of empty legacy slots.
 * New installs must still go through their normal research/cost transaction. */
export function manualMoveBlock(g:Game,roomId:string,index:number,pose:FloorPose):string|null{
 const room=g.rooms.find(r=>r.id===roomId);
 if(!room||!manualEquipmentRoom(g,room))return "Disposizione manuale non disponibile in questa stanza.";
 const quote=equipmentMoveQuote(g,roomId,index,pose);
 if(quote.block){
  if(quote.block==="occupied"&&quote.collisions.every(c=>c.startsWith("decor:")))return "Sovrapposizione con un arredo.";
  return {invalid:"Posizione non valida.",outside:"Troppo vicino alla parete.",occupied:"Sovrapposizione con un'attrezzatura.",access:"Lascia libero l'ingresso."}[quote.block];
 }
 const item=room.slots[index]?.item,size=item&&equipmentFootprint(item.defId,item.level);
 if(!size)return "Attrezzatura non disponibile.";
 const door=campusNavigation(g).doors.get(roomId);
 const emptyPads:FloorObstacle[]=room.slots.flatMap((s,i)=>{
  if(s.item||i===index)return [];
  const p=equipmentPose(room,i,door),bounds=p&&rotatedFloorBounds({width:1.5,depth:1.5},p);
  return bounds?[{id:stationKey(room,i),bounds}]:[];
 });
 if(floorPlacementQuote(localRoomBounds(room),size,pose,emptyPads,[]).block)return "Lascia libera la postazione per nuove installazioni.";
 if(!equipmentCirculationQuote(g,roomId,{index,pose})?.clear)return "Non tutte le postazioni sono raggiungibili.";
 return null;
}
/** Subsequent changes must keep every manual object valid. Legacy fixed items
 * keep existing automatic placement; they are not silently migrated. */
export function manualLayoutBlock(g:Game,roomId:string):string|null{
 const room=g.rooms.find(r=>r.id===roomId);if(!room||!checkedEquipmentLayout(room))return null;
 const nav=campusNavigation(g);
 if(!nav.rooms.has(roomId))return "Collega la stanza alla direzione.";
 const door=nav.doors.get(roomId);
 for(let i=0;i<room.slots.length;i++){
  const item=room.slots[i]?.item,pose=item?(item.floorPose??(room.qcFlexibleStations?equipmentPose(room,i,door):null)):null;
  if(pose){const block=manualMoveBlock(g,roomId,i,pose);if(block)return block;}
 }
 if(hasManualFloorDecor(room)&&room.decor&&room.decorPoses){
  const entry=roomDoorReservation(room,door);
  const reserved=entry?[{id:"entrance",bounds:entry}]:[];
  const roomBounds=localRoomBounds(room);
  const gearObstacles:FloorObstacle[]=room.slots.flatMap((s,i)=>{
   if(!s.item)return [];
   const p=equipmentPose(room,i,door),f=equipmentFootprint(s.item.defId,s.item.level);
   const b=p&&f?rotatedFloorBounds(f,p):null;
   return b?[{id:stationKey(room,i),bounds:b}]:[];
  });
  const emptyPads:FloorObstacle[]=room.slots.flatMap((s,i)=>{
   if(s.item)return [];
   const p=equipmentPose(room,i,door),b=p&&rotatedFloorBounds({width:1.5,depth:1.5},p);
   return b?[{id:stationKey(room,i),bounds:b}]:[];
  });
  for(let i=0;i<room.decor.length;i++){
   const id=room.decor[i],pose=room.decorPoses[i];
   if(!id||!isFloorDecorPose(pose))continue;
   const size=floorDecorSize(id);
   if(!size)return "Posizione arredo non valida.";
   const otherDecor=manualFloorDecorObstacles(room,i);
   const q=floorPlacementQuote(roomBounds,size,pose,[...gearObstacles,...otherDecor],reserved,"decor:"+room.id+":"+i);
   if(q.block)return {invalid:"Posizione arredo non valida.",outside:"Un arredo è troppo vicino alla parete.",occupied:"Sovrapposizione con un arredo.",access:"Un arredo blocca l'ingresso."}[q.block];
   if(floorPlacementQuote(roomBounds,size,pose,emptyPads,[]).block)return "Un arredo occupa una postazione libera.";
  }
  if(!equipmentCirculationQuote(g,roomId)?.clear)return "Un arredo ostruisce il passaggio del personale.";
 }
 return null;
}

/** A campus topology edit must not change a manual room to an unusable door.
 * Skip unrelated topology edits, and preserve historical automatic layouts. */
export function manualTopologyBlock(before:Game,after:Game):string|null{
 const rooms=after.rooms.filter(checkedEquipmentLayout);if(!rooms.length)return null;
 const a=campusNavigation(before),b=campusNavigation(after);
 for(const room of rooms){
  const old=a.doors.get(room.id),next=b.doors.get(room.id);
  if(a.rooms.has(room.id)===b.rooms.has(room.id)&&JSON.stringify(old)===JSON.stringify(next))continue;
  const block=manualLayoutBlock(after,room.id);
  if(block)return "Il collegamento di una stanza arredata manualmente non sarebbe più valido. "+block;
 }
 return null;
}

export type EquipmentMoveDraft={roomId:string;index:number;pose:FloorPose;install?:{defId:string;mat?:MatKey}};
/** Preview clone is never committed, charged or used to advance a lot. */
export function equipmentDraftGame(g:Game,draft:EquipmentMoveDraft):Game|null{
 if(!draft.install)return g;
 const room=g.rooms.find(r=>r.id===draft.roomId);
 if(!room||!Number.isSafeInteger(draft.index)||!room.slots[draft.index]||room.slots[draft.index]!.item)return null;
 const next=structuredClone(g);
 next.rooms.find(r=>r.id===draft.roomId)!.slots[draft.index]!.item={defId:draft.install.defId,level:1,mat:draft.install.mat};
 return next;
}
export function equipmentDraftBlock(g:Game,draft:EquipmentMoveDraft){
 return draft.install?canInstall(g,draft.roomId,draft.index,draft.install.defId,draft.install.mat,draft.pose):manualMoveBlock(g,draft.roomId,draft.index,draft.pose);
}
/** Both scene picking and schematic editing use the same snap/clamp rule. */
export function snapEquipmentPose(room:Pick<Room,"w"|"h">,pose:FloorPose,x:number,z:number):FloorPose{
 if(!Number.isFinite(x)||!Number.isFinite(z))return pose;
 return {...pose,x:Math.round(Math.max(0,Math.min(room.w*ROOM_TILE_SIZE,x))*10)/10,z:Math.round(Math.max(0,Math.min(room.h*ROOM_TILE_SIZE,z))*10)/10};
}
