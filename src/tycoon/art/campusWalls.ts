import type { Object3D } from "three";
import type { RoomType } from "../model";
import { createRoomEnvelope, type RoomEnvelope } from "./roomEnvelope.ts";
import { attachWallDecor, type RoomDecorOptions } from "./roomDecor.ts";
import { addRoomSignage } from "./roomSignage.ts";
import { ROOM_ART } from "./direction.ts";

type WallEntry={signature:string;envelope:RoomEnvelope};

/** One shell per live room, scoped to a single ThreeCampus. Detach before
 * disposing the old floors and instruments. Retire a removed room in the same
 * rebuild, including its sign texture and instanced detail. */
export class CampusWalls {
  private entries=new Map<string,WallEntry>();
  private readonly release:(root:Object3D)=>void;
  constructor(release:(root:Object3D)=>void){this.release=release;}

  detach(){
    for(const {envelope} of this.entries.values())envelope.root.removeFromParent();
  }

  mount(parent:Object3D,id:string,type:RoomType,level:number,online:boolean,accent:string|number,options:RoomDecorOptions){
    // Include all dynamic wall indicators (booking, deliveries, reserve,
    // service, etc.) as well as manual mounts and the door. Never key by
    // mutable references, occupants or room ID alone.
    const signature=JSON.stringify([type,level,online,accent,options]);
    let entry=this.entries.get(id);
    if(!entry||entry.signature!==signature){
      if(entry)this.release(entry.envelope.root);
      const {width,depth,height,door,windows}=options;
      const envelope=createRoomEnvelope({width,depth,height,door,windows,level,accent,online,roomType:type});
      addRoomSignage(envelope.root,type,width,depth,height,door?.side,ROOM_ART[type]?.trim??"#64928C");
      attachWallDecor(envelope.root,options);
      envelope.root.userData.roomId=id;
      entry={signature,envelope};
      this.entries.set(id,entry);
    }
    const {envelope}=entry;
    delete envelope.root.userData.entranceClearance;
    delete envelope.root.userData.placedDecor;
    parent.add(envelope.root);
    return envelope;
  }

  prune(){
    for(const [id,{envelope}] of this.entries){
      if(envelope.root.parent)continue;
      this.release(envelope.root);
      this.entries.delete(id);
    }
  }

  clear(){
    this.detach();
    this.prune();
  }
}
