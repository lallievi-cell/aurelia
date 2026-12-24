import { moveEquipment,installGear,resetEquipmentLayout,gearDef,euro,type Game,type Room,type MatKey } from "@/tycoon/model";
import { equipmentPose,localRoomBounds,roomDoorReservation,equipmentDraftBlock,equipmentDraftGame,hasManualEquipment,equipmentCirculationQuote,snapEquipmentPose } from "@/tycoon/engine/equipmentPlacement";
import { campusNavigation } from "@/tycoon/engine/navigation";
import { equipmentFootprint } from "@/tycoon/engine/equipmentFootprints";
import { rotatedFloorBounds,ROOM_TILE_SIZE,type FloorPose } from "@/tycoon/engine/interiorGeometry";
import "./equipmentLayoutEditor.css";
export function EquipmentLayoutEditor({game,room,index,apply,draft,onDraft,install}:{game:Game;room:Room;index:number;apply:(v:Game|string)=>void;draft:FloorPose|null;onDraft:(pose:FloorPose|null)=>void;install?:{defId:string;mat?:MatKey}}){
 const navDoor=campusNavigation(game).doors.get(room.id);
 const initial=equipmentPose(room,index,navDoor)!;
 const pose=draft??initial,bounds=localRoomBounds(room),width=bounds.maxX,depth=bounds.maxZ;
 const proposal={roomId:room.id,index,pose,install};
 const previewGame=equipmentDraftGame(game,proposal),previewRoom=previewGame?.rooms.find(r=>r.id===room.id)??room;
 const block=draft?equipmentDraftBlock(game,proposal):null;
 const route=draft&&!block&&previewGame?equipmentCirculationQuote(previewGame,room.id,{index,pose}):null;
 const item=previewRoom.slots[index]?.item;
 const door=roomDoorReservation(room,navDoor);
 const move=(x:number,z:number)=>onDraft(snapEquipmentPose(room,pose,x,z));
 if(!draft)return <div className="aurelia-layout-actions"><button type="button" data-testid="start-equipment-move" onClick={()=>onDraft(initial)}>Sposta attrezzatura</button>{hasManualEquipment(room)&&<button type="button" data-testid="reset-equipment-layout" onClick={()=>apply(resetEquipmentLayout(game,room.id))}>Ripristina tutte le postazioni</button>}</div>;
 return <section className="aurelia-equipment-layout" data-testid="equipment-layout-editor" data-valid={String(!block)}>
  <header><strong>Disposizione · {item?gearDef(item.defId).name:"Attrezzatura"}</strong><small>Trascina sulla scena 3D o tocca la pianta. Verde: accessibile. {install?`Acquisto · ${euro(gearDef(install.defId).cost)}. Nessun addebito fino alla conferma.`:"Conferma per applicare; spostamento gratuito."}</small></header>
  <svg viewBox={`-.2 -.2 ${width+.4} ${depth+.4}`} aria-label="Pianta interattiva del laboratorio" className="aurelia-equipment-plan" onPointerDown={event=>{
   const matrix=event.currentTarget.getScreenCTM();if(!matrix)return;
   const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());move(point.x,point.y);
  }}>
   <rect x="0" y="0" width={width} height={depth} fill="#e0e9da" stroke="#698372" strokeWidth=".08"/>
   {Array.from({length:room.w*room.h},(_,i)=><rect key={i} x={i%room.w*ROOM_TILE_SIZE} y={Math.floor(i/room.w)*ROOM_TILE_SIZE} width={ROOM_TILE_SIZE} height={ROOM_TILE_SIZE} fill="none" stroke="#a3b8a5" strokeWidth=".025"/>)}
   {door&&<rect x={door.minX} y={door.minZ} width={door.maxX-door.minX} height={door.maxZ-door.minZ} fill="#e4c384" stroke="#a88645" strokeWidth=".035"/>}
   {previewRoom.slots.map((slot,i)=>{const p=i===index?pose:equipmentPose(room,i,navDoor);const size=slot.item?equipmentFootprint(slot.item.defId,slot.item.level):{width:1.5,depth:1.5};const b=p&&size?rotatedFloorBounds(size,p):null;if(!b||!p)return null;
    return <g key={i}><rect x={b.minX} y={b.minZ} width={b.maxX-b.minX} height={b.maxZ-b.minZ} rx=".08" fill={i===index?(block?"#bc6864":"#4a9b70"):slot.item?"#718e8c":"#f5f2e7"} fillOpacity={slot.item?1:.6} stroke={i===index?"#315a42":"#597a70"} strokeWidth=".055" strokeDasharray={slot.item?undefined:".14 .09"}/><text x={p.x} y={p.z+.11} fontSize=".32" textAnchor="middle" fill={slot.item?"#fff":"#52685a"}>{slot.item?i+1:"+"}</text></g>;
   })}
   {route?.routes.map(r=>r.route&&<polyline key={r.id} points={r.route.map(p=>p.x+","+p.z).join(" ")} fill="none" stroke="#26784c" strokeWidth=".06" strokeDasharray=".13 .08" pointerEvents="none"/>)}
  </svg>
  <div className="aurelia-layout-coordinates"><span data-testid="equipment-pose-value">{pose.x.toFixed(1)} · {pose.z.toFixed(1)} · {pose.turn*90}°</span><button type="button" data-testid="rotate-equipment" onClick={()=>onDraft({...pose,turn:((pose.turn+1)%4) as FloorPose["turn"]})}>Ruota 90°</button></div>
  <div className="aurelia-layout-nudge" aria-label="Sposta di 0,3 unità">{[[-.3,0,"Sinistra"],[0,-.3,"Su"],[0,.3,"Giù"],[.3,0,"Destra"]].map(([x,z,label])=><button type="button" key={label} aria-label={String(label)} onClick={()=>move(pose.x+Number(x),pose.z+Number(z))}>{label}</button>)}</div>
  <p role="status" data-testid="equipment-move-status">{block??"Posizione valida · tutte le postazioni raggiungibili"}</p>
  <div className="aurelia-layout-actions"><button type="button" onClick={()=>onDraft(null)}>Annulla</button><button type="button" data-testid="confirm-equipment-move" disabled={!!block} onClick={()=>{const next=install?installGear(game,room.id,index,install.defId,install.mat,pose):moveEquipment(game,room.id,index,pose);apply(next);if(typeof next!=="string")onDraft(null);}}>{install?`Acquista · ${euro(gearDef(install.defId).cost)}`:"Conferma posizione"}</button></div>
 </section>;
}
