import { useEffect, useState } from "react";
import { roomDef, type Room } from "@/tycoon/model";
import type { ShellDoor } from "@/tycoon/engine/wallPlan";

const levels=[1,2,3] as const;

// A room upgrade and an equipment purchase are independent. Compare the
// three shells with the actual footprint and entrance, without example gear.
export function RoomLevelStrip({room,door}:{room:Room;door?:ShellDoor}){
  const {type,w,h,level}=room;
  const side=door?.side,offset=door?.offset;
  const identity=JSON.stringify([type,w,h,side,offset]);
  const [result,setResult]=useState<{identity:string;images:(string|undefined)[]}>();
  const images=result?.identity===identity?result.images:undefined;
  useEffect(()=>{
    const request=new AbortController();
    const def={...roomDef(type),w,h};
    const entrance=side&&offset!==undefined?{side,offset}:null;
    import("@/tycoon/art/catalogPreviews")
      .then(art=>Promise.all(levels.map(l=>art.roomCatalogPreview(def,false,{level:l,door:entrance},request.signal))))
      .then(views=>{if(!request.signal.aborted)setResult({identity,images:views});})
      .catch(()=>{if(!request.signal.aborted)setResult({identity,images:[]});});
    return ()=>{request.abort();};
  },[type,w,h,side,offset,identity]);
  const showArt=!images||(images.length===levels.length&&images.every(Boolean));
  return <div className="aurelia-level-steps room-level-strip" data-testid="room-level-strip" role="list"
    aria-label={`Aspetto della stanza senza strumenti. Livello attuale ${level} di 3`}>
    {levels.map(lvl=>(
      <div key={lvl} role="listitem" aria-current={lvl===level?"step":undefined}
        className="aurelia-level-step" data-state={lvl<level?"done":lvl===level?"current":"locked"}>
        {showArt&&<span className="room-level-picture" aria-hidden="true">
          {images?.[lvl-1]&&<img src={images[lvl-1]} width="240" height="180" alt="" draggable={false}/>}
        </span>}
        <span>Liv. {lvl}</span>
      </div>
    ))}
  </div>;
}
