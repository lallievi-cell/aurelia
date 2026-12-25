import { useRef } from "react";
import { AlertTriangle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Move, RotateCcw, RotateCw } from "lucide-react";
import { moveEquipment,installGear,resetEquipmentLayout,gearDef,euro,type Game,type Room,type MatKey } from "@/tycoon/model";
import { equipmentPose,localRoomBounds,roomDoorReservation,equipmentDraftBlock,equipmentDraftGame,hasManualEquipment,manualFloorDecorObstacles,equipmentCirculationQuote,snapEquipmentPose } from "@/tycoon/engine/equipmentPlacement";
import { campusNavigation } from "@/tycoon/engine/navigation";
import { equipmentFootprint } from "@/tycoon/engine/equipmentFootprints";
import { rotatedFloorBounds,ROOM_TILE_SIZE,type FloorPose } from "@/tycoon/engine/interiorGeometry";
import "./equipmentLayoutEditor.css";

function frontChevronPoints(cx:number,cz:number,turn:FloorPose["turn"],halfW:number,halfD:number){
 const spanX=turn===1||turn===3?halfD:halfW;
 const spanZ=turn===1||turn===3?halfW:halfD;
 const size=.16,tip=.16;
 if(turn===0){const y=cz+spanZ+.02;return `${cx-size},${y} ${cx+size},${y} ${cx},${y+tip}`;}
 if(turn===1){const x=cx-spanX-.02;return `${x},${cz-size} ${x},${cz+size} ${x-tip},${cz}`;}
 if(turn===2){const y=cz-spanZ-.02;return `${cx-size},${y} ${cx+size},${y} ${cx},${y-tip}`;}
 const x=cx+spanX+.02;return `${x},${cz-size} ${x},${cz+size} ${x+tip},${cz}`;
}

export function EquipmentLayoutEditor({game,room,index,apply,draft,onDraft,install}:{game:Game;room:Room;index:number;apply:(v:Game|string)=>void;draft:FloorPose|null;onDraft:(pose:FloorPose|null)=>void;install?:{defId:string;mat?:MatKey}}){
 const dragPointer=useRef<number|null>(null);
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
 const pointToMove=(svg:SVGSVGElement,clientX:number,clientY:number)=>{
  const matrix=svg.getScreenCTM();if(!matrix)return;
  const point=new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse());
  move(point.x,point.y);
 };
 if(!draft)return (
  <div className="aurelia-layout-actions">
   <button type="button" className="aurelia-game-btn is-secondary flex-1" data-testid="start-equipment-move" onClick={()=>onDraft(initial)}>
    <Move className="h-4 w-4 shrink-0" aria-hidden="true"/>
    <span>Sposta attrezzatura</span>
   </button>
   {hasManualEquipment(room)&&(
    <button type="button" className="aurelia-game-btn is-secondary aurelia-btn-compact" data-testid="reset-equipment-layout" onClick={()=>apply(resetEquipmentLayout(game,room.id))}>
     <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true"/>
     <span>Ripristina tutte le postazioni</span>
    </button>
   )}
  </div>
 );
 return (
  <section className="aurelia-equipment-layout" data-testid="equipment-layout-editor" data-valid={String(!block)}>
   <header>
    <div className="aurelia-layout-head">
     <strong>Disposizione · {item?gearDef(item.defId).name:"Attrezzatura"}</strong>
     <span data-testid="equipment-pose-value" className="aurelia-layout-pose-pill">{pose.x.toFixed(1)} · {pose.z.toFixed(1)} · {pose.turn*90}°</span>
    </div>
    <small>Trascina col dito sulla pianta o in 3D. La freccia indica il fronte.{install?` Acquisto · ${euro(gearDef(install.defId).cost)} alla conferma.`:" Spostamento gratuito."}</small>
   </header>
   <svg
    viewBox={`-.2 -.2 ${width+.4} ${depth+.4}`}
    aria-label="Pianta interattiva del laboratorio"
    className="aurelia-equipment-plan"
    onPointerDown={event=>{
     dragPointer.current=event.pointerId;
     try{event.currentTarget.setPointerCapture(event.pointerId);}catch{}
     pointToMove(event.currentTarget,event.clientX,event.clientY);
    }}
    onPointerMove={event=>{
     if(dragPointer.current!==event.pointerId)return;
     pointToMove(event.currentTarget,event.clientX,event.clientY);
    }}
    onPointerUp={event=>{
     if(dragPointer.current!==event.pointerId)return;
     dragPointer.current=null;
     try{event.currentTarget.releasePointerCapture(event.pointerId);}catch{}
    }}
    onPointerCancel={event=>{
     if(dragPointer.current!==event.pointerId)return;
     dragPointer.current=null;
     try{event.currentTarget.releasePointerCapture(event.pointerId);}catch{}
    }}
   >
    <rect x="0" y="0" width={width} height={depth} fill="#e4ece0" stroke="#506f63" strokeWidth=".09" rx=".08"/>
    {Array.from({length:room.w*room.h},(_,i)=><rect key={i} x={i%room.w*ROOM_TILE_SIZE} y={Math.floor(i/room.w)*ROOM_TILE_SIZE} width={ROOM_TILE_SIZE} height={ROOM_TILE_SIZE} fill="none" stroke="#a6bba8" strokeWidth=".028"/>)}
    {door&&<g pointerEvents="none">
     <rect x={door.minX} y={door.minZ} width={door.maxX-door.minX} height={door.maxZ-door.minZ} fill="#ecd092" stroke="#b0873c" strokeWidth=".045" rx=".06"/>
     <text x={(door.minX+door.maxX)/2} y={(door.minZ+door.maxZ)/2+.09} fontSize=".26" fontWeight="700" textAnchor="middle" fill="#6b4b14">Porta</text>
    </g>}
    {route?.routes.map(r=>r.route&&<polyline key={r.id} points={r.route.map(p=>p.x+","+p.z).join(" ")} fill="none" stroke="#228157" strokeWidth=".065" strokeDasharray=".14 .09" strokeLinecap="round" pointerEvents="none"/>)}
    {manualFloorDecorObstacles(room).map(o=><rect key={o.id} x={o.bounds.minX} y={o.bounds.minZ} width={o.bounds.maxX-o.bounds.minX} height={o.bounds.maxZ-o.bounds.minZ} rx=".05" fill="#6f8e70" fillOpacity=".7" stroke="#3f5940" strokeWidth=".035" pointerEvents="none"/>)}
    {previewRoom.slots.map((slot,i)=>{
     const p=i===index?pose:equipmentPose(room,i,navDoor);
     const size=slot.item?equipmentFootprint(slot.item.defId,slot.item.level):{width:1.5,depth:1.5};
     const b=p&&size?rotatedFloorBounds(size,p):null;
     if(!b||!p||!size)return null;
     const active=i===index;
     return (
      <g key={i} pointerEvents="none">
       <rect
        x={b.minX} y={b.minZ}
        width={b.maxX-b.minX} height={b.maxZ-b.minZ}
        rx=".1"
        fill={active?(block?"#c95e58":"#2f9869"):slot.item?"#688886":"#f7f4ea"}
        fillOpacity={slot.item?.96:.65}
        stroke={active?(block?"#7d2824":"#164f36"):"#527268"}
        strokeWidth={active?".075":".048"}
        strokeDasharray={slot.item?undefined:".14 .09"}
       />
       {slot.item&&(
        <polygon
         points={frontChevronPoints(p.x,p.z,p.turn,size.width/2,size.depth/2)}
         fill={active?(block?"#9e3430":"#1b6d49"):"#4f6f68"}
         stroke="#fffdf6"
         strokeWidth=".028"
        />
       )}
       <text x={p.x} y={p.z+.11} fontSize=".34" fontWeight="800" textAnchor="middle" fill={slot.item?"#fff":"#4e6759"}>{slot.item?i+1:"+"}</text>
      </g>
     );
    })}
   </svg>
   <div className="aurelia-layout-pad">
    <div className="aurelia-layout-dpad" role="group" aria-label="Sposta di 0,3 unità">
     <button type="button" className="is-up" aria-label="Su" onClick={()=>move(pose.x,pose.z-.3)}><ArrowUp className="h-4 w-4" aria-hidden="true"/></button>
     <button type="button" className="is-left" aria-label="Sinistra" onClick={()=>move(pose.x-.3,pose.z)}><ArrowLeft className="h-4 w-4" aria-hidden="true"/></button>
     <span className="is-center" aria-hidden="true"><Move className="h-3.5 w-3.5"/></span>
     <button type="button" className="is-right" aria-label="Destra" onClick={()=>move(pose.x+.3,pose.z)}><ArrowRight className="h-4 w-4" aria-hidden="true"/></button>
     <button type="button" className="is-down" aria-label="Giù" onClick={()=>move(pose.x,pose.z+.3)}><ArrowDown className="h-4 w-4" aria-hidden="true"/></button>
    </div>
    <div className="aurelia-layout-pad-side">
     <button type="button" className="aurelia-game-btn is-gold w-full" data-testid="rotate-equipment" onClick={()=>onDraft({...pose,turn:((pose.turn+1)%4) as FloorPose["turn"]})}>
      <RotateCw className="h-4 w-4 shrink-0" aria-hidden="true"/>
      <span>Ruota 90°</span>
     </button>
     <p role="status" data-testid="equipment-move-status" className="aurelia-layout-status" data-valid={String(!block)}>
      {block?<AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true"/>:<Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true"/>}
      <span>{block??"Posizione valida · tutte le postazioni raggiungibili"}</span>
     </p>
    </div>
   </div>
   <div className="aurelia-layout-actions">
    <button type="button" className="aurelia-game-btn is-secondary" onClick={()=>onDraft(null)}>Annulla</button>
    <button type="button" className="aurelia-game-btn is-upgrade flex-1" data-testid="confirm-equipment-move" disabled={!!block} onClick={()=>{const next=install?installGear(game,room.id,index,install.defId,install.mat,pose):moveEquipment(game,room.id,index,pose);apply(next);if(typeof next!=="string")onDraft(null);}}>
     {install?`Acquista · ${euro(gearDef(install.defId).cost)}`:"Conferma posizione"}
    </button>
   </div>
  </section>
 );
}

