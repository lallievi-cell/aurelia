import { roomDecorLayout, type Game, type Room } from "@/tycoon/model";
import { campusNavigation } from "@/tycoon/engine/navigation";
import { equipmentPose } from "@/tycoon/engine/equipmentPlacement";
import { equipmentFootprint } from "@/tycoon/engine/equipmentFootprints";
import type { FloorPose } from "@/tycoon/engine/interiorGeometry";
import type { PreviewOptions } from "./roomPreviewAsset";

/** Keep the game and transient status indicators out of the preview queue.
 * Only the static layout, fittings and installed models affect this image. */
export function ownedRoomView(game:Game,room:Room){
  const {options:{door,occupied,extraDecor,manualPoses},furniture}=roomDecorLayout(game,room);
  const entry=campusNavigation(game).doors.get(room.id);
  const automatic:FloorPose[]=[];
  const stations=room.slots.flatMap(({item},index)=>{
    const pose=equipmentPose(room,index,entry);
    if(!pose)return [];
    // The service counter also avoids unfilled automatic slots on the map.
    if(!item?.floorPose&&(room.type==="plant"||room.type==="discovery"))automatic.push(pose);
    if(!item)return [];
    const {defId:id,level,mat}=item;
    const footprint=equipmentFootprint(id,level);
    if(!footprint)return [];
    const {width,depth}=footprint;
    return [{id,level,mat,pose,size:{width,depth}}];
  });
  return {door:door??null,level:room.level,
    installed:{occupied,extraDecor,manualPoses,furniture,stations,automatic}} satisfies PreviewOptions;
}
