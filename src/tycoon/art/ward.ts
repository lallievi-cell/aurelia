import * as THREE from "three";
import type { Game, Room } from "../model";
import type { Activity } from "../engine/activity";
import { SHELL_SIDES, type RoomSide } from "../engine/wallPlan.ts";

// A command, a saved position and a queued employee all have a current cell.
// Only a crossing during the last tick should open the changing-room gate.
export function wardEntrants(game:Pick<Game,"staffMotion"|"tiles">,room:Pick<Room,"id"|"type">){
  const ids=new Set<string>();
  for(const [id,m] of Object.entries(game.staffMotion??{})){
    if(room.type==="gown"&&(m.access?.stationId!==room.id||m.access.phase!=="cleared"))continue;
    if(room.type==="sterile"&&m.access&&(m.access.roomId!==room.id||m.access.phase!=="cleared"))continue;
    if(m.traversed.some((cell,i)=>{
      if(!i||game.tiles[cell.r]?.[cell.c]?.roomId!==room.id)return false;
      const prev=m.traversed[i-1]!;
      return game.tiles[prev.r]?.[prev.c]?.roomId!==room.id;
    }))ids.add(id);
  }
  return ids;
}

export function wardEntry(game:Pick<Game,"staffMotion"|"tiles">,room:Pick<Room,"id"|"type">){
  return wardEntrants(game,room).size>0;
}

// Preserve the engine's active machine, and drive only the visual companions.
export function wardWorking(id:string,activity:Activity|null,entry:boolean){
  if(activity?.kind==="blocked")return false;
  switch(id){
    case "armadietti":case "badge":case "vestizione":return entry;
    case "hvacb":return activity?.kind==="making";
    case "fill-sterile":return activity?.kind==="making"&&activity.machineIds.includes("isolatore");
    default:return activity?.machineIds.includes(id)??false;
  }
}

/** A single flat inlay with stitched hems in the changing room or a line of
 * points of light in the suite. Stop short of the mat, even for an end door. */
export function wardBorder(room:"sterile"|"gown",width:number,depth:number,door?:RoomSide){
  const vertices:number[]=[],colors:number[]=[];
  const suite=room==="sterile";
  const seam=new THREE.Color(suite?"#295184":"#146863");
  const highlight=new THREE.Color(suite?"#E8FFFF":"#FFFCDA");
  const accent=new THREE.Color(suite?"#128CB4":"#E89728");
  for(const side of SHELL_SIDES){
    if(side===door)continue;
    const horizontal=side==="N"||side==="S",end=(horizontal?width:depth)/2-.67;
    const sign=side==="S"||side==="E"?1:-1;
    const point=(u:number,v:number,tint:THREE.Color)=>{
      const edge=sign*((horizontal?depth:width)/2-v);
      vertices.push(horizontal?u:edge,.164,horizontal?edge:u);
      colors.push(tint.r,tint.g,tint.b);
    };
    function band(lo:number,hi:number,v:number,h:number,tint:THREE.Color){
      point(lo,v,tint);point(hi,v,tint);point(hi,v+h,tint);
      point(hi,v+h,tint);point(lo,v+h,tint);point(lo,v,tint);
    }
    band(-end,end,.278,.047,seam);
    if(suite){
      band(-end,end,.524,.029,highlight);
      const n=Math.max(1,Math.floor(end/.56));
      for(let i=0;i<n;i++){
        const at=(i-(n-1)/2)*1.12;
        for(const s of [-1,1]){
          const a=at+.178*s,b=at+.479*s;
          band(a,b,.392,.05,accent);
          for(const d of [-1,1]){
            point(at,.421,highlight);point(at+.126*s,.421,highlight);point(at,.421+.09*d,highlight);
          }
        }
      }
    }else{
      const count=Math.floor(end*6),pitch=2*end/count;
      for(let i=0;i<count;i++){
        const a=-end+pitch*i;
        band(a,a+pitch*.68,.378,.087,i%3===0?accent:highlight);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.name=room+"-floor-inlay";
  return mesh;
}
