import { MathUtils, Vector3, type Object3D } from "three";
import type { Game } from "../model";
import { bindWardStroke } from "./gownAssets.ts";
import { wardEntrants } from "./ward.ts";

type Actor={
  id:string;
  group:Object3D;
  rig:{root:Object3D;arms:readonly {end:Object3D}[]};
};
type Mechanism={
  root:Object3D;
  kind:"armadietti"|"vestizione"|"badge";
  entrants:Set<string>;
  stroke:NonNullable<ReturnType<typeof bindWardStroke>>;
  fraction:number;
  grip?:{id:string;side:number};
};

/** The simulation authorizes an entry, but its route may never visit the
 * furniture. Read the rendered staff positions, never the end-of-tick tile.
 * Nothing here can move a worker or change their clearance. */
export class WardAccess{
  private devices=new Map<string,Mechanism>();
  private week?:number;
  private readonly body=new Vector3();
  private readonly hand=new Vector3();

  sync(game:Pick<Game,"rooms"|"tiles"|"staffMotion"|"week">,models:ReadonlyMap<string,Object3D>){
    const next=new Map<string,Mechanism>();
    for(const room of game.rooms){
      if(room.type!=="gown"&&room.type!=="sterile")continue;
      const entrants=wardEntrants(game,room);
      room.slots.forEach(({item},i)=>{
        const kind=item?.defId;
        if(kind!=="armadietti"&&kind!=="vestizione"&&kind!=="badge")return;
        const key=room.id+":"+i,root=models.get(key);
        if(!root)return;
        const stroke=bindWardStroke(root);
        if(!stroke)return;
        const previous=this.devices.get(key);
        root.updateWorldMatrix(true,false);
        const resume=this.week===game.week&&previous?.kind===kind&&previous.root.matrixWorld.equals(root.matrixWorld)
          &&stroke.working&&!root.userData.unavailable&&[...entrants].some(id=>previous.entrants.has(id));
        const fraction=resume?previous.fraction:0;
        stroke.move(fraction);
        if(entrants.size)next.set(key,{root,kind,entrants,stroke,fraction,grip:resume?previous.grip:undefined});
      });
    }
    this.week=game.week;
    this.devices=next;
  }

  advance(actors:readonly Actor[],dt:number,reduced:boolean){
    if(!(dt>0))return;
    for(const d of this.devices.values()){
      if(reduced||d.root.userData.unavailable||!d.stroke.working){
        d.grip=undefined;
        d.fraction=0;
        d.stroke.move(0);
        continue;
      }
      let target=0,held=false;
      for(const actor of actors){
        if(!d.entrants.has(actor.id))continue;
        const p=d.root.worldToLocal(actor.group.getWorldPosition(this.body));
        if(d.kind==="badge"){
          // The two readers look along +/-Z. The stripe runs down x=.218.
          // Open before a fast walker reaches the wing, stay clear until
          // the last authorized person has left, then ease back into place.
          if(Math.abs(p.x-.218)<.31)target=Math.max(target,1-MathUtils.smoothstep(Math.abs(p.z),.49,1.19));
        }else if(d.kind==="vestizione"){
          // A powered shelf presents its kit only on the dispensing side.
          if(p.z>.43&&p.z<1.12&&Math.abs(p.x-.488)<.39)target=1;
        }else{
          // A manual shutter follows one hand on the yellow pull. Walking
          // by, reaching across the bench or brushing the back can't lift it.
          if(p.z<.54||p.z>1.08||Math.abs(p.x+.501)>.54||actor.rig.root.userData.pose!=="working")continue;
          if(!d.grip&&d.fraction>0)continue; // let a released shutter settle
          for(const [side,arm] of actor.rig.arms.entries()){
            if(d.grip&&(actor.id!==d.grip.id||side!==d.grip.side))continue;
            const h=d.root.worldToLocal(arm.end.getWorldPosition(this.hand));
            const gap=Math.abs(h.y-(.559+d.fraction*.42));
            if(Math.hypot(h.x+.501,h.z-.099)>.105||gap>(d.grip ? .11 : .04))continue;
            d.grip??={id:actor.id,side};
            target=MathUtils.clamp((h.y-.559)/.42,0,1);
            held=true;
            break;
          }
          if(held)break;
        }
      }
      if(!held)d.grip=undefined;
      const step=dt/(d.kind==="badge" ? .4 : .45);
      const follow=held||(d.kind==="badge"&&target>d.fraction);
      d.fraction=follow ? target : d.fraction+MathUtils.clamp(target-d.fraction,-step,step);
      d.stroke.move(d.fraction);
    }
  }
}
