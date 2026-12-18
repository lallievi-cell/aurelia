import type { FloorPose } from "@/tycoon/engine/interiorGeometry";
import type { Game } from "@/tycoon/model";
export type EquipmentEvent={roomId:string;index:number;defId:string;kind:"install"|"upgrade"|"remove";level:number;floorPose?:FloorPose};
/** Existing rooms only: a new shell, load, or simulation tick is not an equipment purchase. */
export function equipmentEvents(previous:Game,next:Game):EquipmentEvent[]{
 if(previous===next||previous.week!==next.week||previous.name!==next.name||previous.focus!==next.focus)return [];
 const events:EquipmentEvent[]=[];
 for(const room of next.rooms){
  const before=previous.rooms.find(r=>r.id===room.id);if(!before)continue;
  room.slots.forEach((slot,index)=>{
   const a=before.slots[index]?.item,b=slot.item;
   if(!a&&b)events.push({roomId:room.id,index,defId:b.defId,kind:"install",level:b.level});
   else if(a&&!b)events.push({roomId:room.id,index,defId:a.defId,kind:"remove",level:a.level,...(a.floorPose?{floorPose:a.floorPose}:{})});
   else if(a&&b&&a.defId===b.defId&&b.level>a.level)events.push({roomId:room.id,index,defId:b.defId,kind:"upgrade",level:b.level});
  });
 }
 return events;
}
