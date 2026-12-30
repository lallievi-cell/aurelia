import type { AvenueSession } from "@/tycoon/art/avenueMotion";
import type { StaffTrace } from "@/tycoon/engine/staffJourney";
import { lineRoutes } from "@/tycoon/engine/lineRoutes";
import { LineRoutesCard } from "./atelier/LineRoutesCard";
import React, { useEffect, useRef, useState } from "react";
import { ThreeCampus } from "@/tycoon/threeCampus";
import type { StaffAttire } from "@/tycoon/art/staffAttire";
import type { EquipmentPreview } from "@/tycoon/art/equipmentPreview";
import type { EquipmentMoveDraft } from "@/tycoon/engine/equipmentPlacement";
import type { DecorMoveDraft } from "@/tycoon/engine/decorPlacement";
import {campusNavigation} from "@/tycoon/engine/navigation";
import { campusParcels,parcelPurchaseQuote,type Game, type RoomType, type RoomSize, type RoomResizeDraft, type RoomResizeTarget } from "@/tycoon/model";
import { Box } from "lucide-react";
import { AtelierMapTools, AtelierCameraTools, CAMERA_ZOOM_IN, type CampusOverlay } from "./atelier/AtelierMapTools";

export interface Campus3DProps {
  avenueSession:AvenueSession;
  active?:boolean;
  game: Game;
  selectedRoomId: string | null;
  staffTrace?:StaffTrace|null;
  routeLine?:Game["rooms"][number];
  onCloseRoutes?:()=>void;
  selectedStaffId?:string|null;
  selectedSlot?:number|null;
  equipmentPreview?:EquipmentPreview|null;
  equipmentMoveDraft?:EquipmentMoveDraft|null;
  onEquipmentMovePoint?:(x:number,z:number)=>void;
  onCancelEquipmentMove?:()=>void;
  decorMoveDraft?:DecorMoveDraft|null;
  onDecorMovePoint?:(x:number,z:number)=>void;
  onCancelDecorMove?:()=>void;
  resizeDraft?:RoomResizeDraft|null;
  onBuildTarget?:(target:RoomResizeTarget)=>void;
  onResizeTarget?:(target:RoomResizeTarget)=>void;
  onCancelResize?:()=>void;
  placementMode?:boolean;
  selectedCell: { c: number; r: number } | null;
  movingRoomId: string | null;
  buildPreviewType?: RoomType | null;
  buildTarget?: {c:number;r:number}|null;
  buildSize?: RoomSize;
  showExample?:boolean;
  guideSite?:{c:number;r:number;type:"pilot"|"qc"}|null;
  inspectorOpen?: boolean;
  focusFromService?:boolean;
  playing:boolean;
  speed:1|2|4;
  onRooms:()=>void;
  onSelectRoom: (roomId: string) => void;
  onSelectSlot?:(roomId:string,index:number)=>void;
  onSelectStaff?:(staffId:string)=>void;
  onSelectedAttire?:(value:{id:string;attire:StaffAttire}|null)=>void;
  onSelectTile: (cell: { c: number; r: number }) => void;
  onSelectParcel: (parcelId: string) => void;
  onMoveRoom?: (roomId: string, targetCell: { c: number; r: number }) => void;
  onCancelMove?: () => void;
  onClearSelection:()=>void;
  onDemolishTile?: (cell: { c: number; r: number }) => void;
  onReturnToMenu?: () => void;
}

export const Campus3D: React.FC<Campus3DProps> = ({
  active=true,
  game,avenueSession,
  selectedRoomId,routeLine,onCloseRoutes,staffTrace,
  selectedStaffId,
  selectedSlot,
  equipmentPreview,
  equipmentMoveDraft,onEquipmentMovePoint,onCancelEquipmentMove,decorMoveDraft,onDecorMovePoint,onCancelDecorMove,resizeDraft,onBuildTarget,onResizeTarget,onCancelResize,placementMode=false,
  selectedCell,
  movingRoomId,
  buildPreviewType,
  buildTarget,
  buildSize,showExample,
  guideSite,
  inspectorOpen,
  focusFromService,
  playing,
  speed,
  onRooms,
  onSelectRoom,
  onSelectSlot,
  onSelectStaff,
  onSelectedAttire,
  onSelectTile,
  onSelectParcel,
  onMoveRoom,
  onCancelMove,
  onDemolishTile,onClearSelection,
  onReturnToMenu,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const campusRef = useRef<ThreeCampus | null>(null);
  const [bulldozer, setBulldozer] = useState(false);
  const [overlay, setOverlay] = useState<CampusOverlay>("normal");
  // A manual gesture can release the camera without closing the inspector.
  const [cameraFocus,setCameraFocus]=useState<"staff"|"room"|null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const [destination,setDestination]=useState<string|null>(null);
  const plan=React.useMemo(()=>routeLine?lineRoutes(game,routeLine):null,[game,routeLine]);
  const route=plan?.routes.find(r=>r.otherId===destination)??plan?.routes[0];
  useEffect(()=>{if(!plan)setDestination(null);else setBulldozer(false);},[!!plan]);

  // Initialize ThreeCampus
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let campus: ThreeCampus | null = null;
    try {
      campus = new ThreeCampus(el, {
        avenueSession,
        onCameraFocusChange:setCameraFocus,
        onSelectRoom: (roomId) => {
          onSelectRoom(roomId);
        },
        onSelectSlot:(roomId,index)=>onSelectSlot?.(roomId,index),
        onEquipmentMovePoint:(x,z)=>onEquipmentMovePoint?.(x,z),
        onDecorMovePoint:(x,z)=>onDecorMovePoint?.(x,z),
        onBuildTarget:target=>onBuildTarget?.(target),
        onResizeTarget:target=>onResizeTarget?.(target),
        onSelectStaff:id=>onSelectStaff?.(id),
        onSelectedAttire,
        onSelectTile: (cell) => {
          onSelectTile(cell);
        },
        onSelectParcel: (parcelId) => {
          onSelectParcel(parcelId);
        },
        onMoveRoom: (roomId, targetCell) => {
          onMoveRoom?.(roomId, targetCell);
        },
        onDemolishTile: (cell) => {
          onDemolishTile?.(cell);
        },
      });

      campusRef.current = campus;
      campus.update(game, selectedRoomId, selectedCell);
      if(guideSite&&!selectedRoomId&&!selectedCell&&!selectedStaffId&&!movingRoomId&&!inspectorOpen&&!buildPreviewType&&!equipmentPreview)campus.setGuideSite(guideSite,true);
    } catch (err) {
      console.error("ThreeCampus initialization error:", err);
      setWebglError(err instanceof Error ? err.message : "Inizializzazione grafica 3D fallita");
      return;
    }

    // Store state in ref for keyboard handler
    const handleKeyDown = (e: KeyboardEvent) => {
      if(!stateRef.current.active||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey)return;
      if (e.target instanceof HTMLElement&&(e.target.matches("input,textarea,select")||e.target.isContentEditable)) return;
      if (e.key === "q" || e.key === "Q") {
        campus?.rotateView(-1);
      } else if (e.key === "e" || e.key === "E") {
        campus?.rotateView(1);
      } else if (e.key === "+" || e.key === "-") {
        campus?.setZoom(e.key==="+"?CAMERA_ZOOM_IN:1/CAMERA_ZOOM_IN);
      } else if (e.key === "Escape") {
        if(stateRef.current.resizeDraft)stateRef.current.onCancelResize?.();
        if(stateRef.current.equipmentMoveDraft)stateRef.current.onCancelEquipmentMove?.();
        if(stateRef.current.decorMoveDraft)stateRef.current.onCancelDecorMove?.();
        if (stateRef.current.movingRoomId) stateRef.current.onCancelMove?.();
        if (stateRef.current.bulldozer) setBulldozer(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    // Resize observer
    const ro = new ResizeObserver(() => {
      campus?.resize();
    });
    ro.observe(el);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      ro.disconnect();
      campus?.destroy();
      campusRef.current = null;
    };
  }, []);

  // Update stateRef
  const stateRef = useRef({ movingRoomId, bulldozer, onCancelMove,active,equipmentMoveDraft,onCancelEquipmentMove,decorMoveDraft,onCancelDecorMove,resizeDraft,onCancelResize });
  stateRef.current = { movingRoomId, bulldozer, onCancelMove,active,equipmentMoveDraft,onCancelEquipmentMove,decorMoveDraft,onCancelDecorMove,resizeDraft,onCancelResize };
  useEffect(()=>{
    campusRef.current?.setVisible(active);
    if(!active)setBulldozer(false);
  },[active]);

  // Sync options if callbacks change
  useEffect(() => {
    if (campusRef.current) {
      campusRef.current.setOptions({
        onSelectRoom,
        onSelectSlot,
        onEquipmentMovePoint,
        onDecorMovePoint,
        onBuildTarget,onResizeTarget,
        onSelectStaff,
        onSelectedAttire,
        onSelectTile,
        onSelectParcel,
        onMoveRoom,
        onDemolishTile,
      });
    }
  }, [onSelectRoom, onSelectSlot,onEquipmentMovePoint,onDecorMovePoint,onBuildTarget,onResizeTarget, onSelectStaff,onSelectedAttire,onSelectTile, onSelectParcel, onMoveRoom, onDemolishTile]);

  useEffect(()=>{campusRef.current?.setPlayback(active&&playing,speed);},[active,playing,speed]);

  // Apply the latest simulation snapshot once on return, even after multiple hidden ticks.
  useEffect(() => {
    if (active && campusRef.current) {
      campusRef.current.update(game, selectedRoomId, selectedCell);
    }
  }, [active, game, selectedRoomId, selectedCell]);

  useEffect(()=>{campusRef.current?.setSelectedStaff(movingRoomId||bulldozer||buildPreviewType?null:selectedStaffId??null);},[selectedStaffId,movingRoomId,bulldozer,buildPreviewType]);
  useEffect(()=>{campusRef.current?.setSelectedSlot(movingRoomId||bulldozer||buildPreviewType?null:selectedSlot??null);},[selectedRoomId,selectedSlot,movingRoomId,bulldozer,buildPreviewType]);
  useEffect(()=>{campusRef.current?.setEquipmentPreview(movingRoomId||bulldozer||buildPreviewType?null:equipmentPreview??null);},[game,selectedRoomId,selectedSlot,equipmentPreview,movingRoomId,bulldozer,buildPreviewType]);
  useEffect(()=>{if(buildPreviewType||equipmentPreview||equipmentMoveDraft||decorMoveDraft||resizeDraft)setBulldozer(false);},[buildPreviewType,equipmentPreview,equipmentMoveDraft,decorMoveDraft,resizeDraft]);
  useEffect(()=>{campusRef.current?.setRoomResizePreview(active&&!movingRoomId&&!buildPreviewType?resizeDraft??null:null);},[active,game,resizeDraft,movingRoomId,buildPreviewType]);
  useEffect(()=>{campusRef.current?.setEquipmentMovePreview(active&&!movingRoomId&&!buildPreviewType?equipmentMoveDraft??null:null);},[active,game,equipmentMoveDraft,movingRoomId,buildPreviewType]);
  useEffect(()=>{campusRef.current?.setDecorMovePreview(active&&!movingRoomId&&!buildPreviewType?decorMoveDraft??null:null);},[active,game,decorMoveDraft,movingRoomId,buildPreviewType]);
  useEffect(()=>{campusRef.current?.setBuildPreview(!movingRoomId&&!bulldozer&&selectedCell?buildPreviewType??null:null,buildTarget??selectedCell,buildSize,showExample);},[game,selectedCell,buildTarget,buildSize,showExample,buildPreviewType,movingRoomId,bulldozer]);

  // The guidance footprint is not an interactive preview or a selection.
  useEffect(()=>{
    const unobstructed=!selectedRoomId&&!selectedCell&&!selectedStaffId&&!movingRoomId&&!inspectorOpen&&!bulldozer&&!buildPreviewType&&!equipmentPreview&&overlay==="normal";
    campusRef.current?.setGuideSite(unobstructed?guideSite??null:null);
  },[game,guideSite?.c,guideSite?.r,guideSite?.type,selectedRoomId,selectedCell,selectedStaffId,movingRoomId,inspectorOpen,bulldozer,buildPreviewType,equipmentPreview,overlay]);

  const mapRoute=route??(active&&!bulldozer&&selectedStaffId===staffTrace?.id?staffTrace??null:null);
  useEffect(()=>{campusRef.current?.setMapRoute(mapRoute);},[mapRoute]);

  // An open/collapsed inspector or floating placement dock changes the usable view, not the canvas size.
  useEffect(()=>{
    if(!active)return;
    const stage=containerRef.current?.closest('[data-testid="game-stage"]');
    if(!stage)return;
    const ro=new ResizeObserver(()=>campusRef.current?.refreshFocusLayout());
    for(const selector of ['[data-testid="line-routes"]','[data-testid="campus-inspector"]','[data-testid="campus-tools"]','[data-testid="campus-camera-controls"]']){const el=stage.querySelector(selector);if(el)ro.observe(el);}
    campusRef.current?.refreshFocusLayout();
    return ()=>ro.disconnect();
  },[active,inspectorOpen,selectedRoomId,selectedStaffId,placementMode]);

  // Directory and service links select rooms outside the current view.
  useEffect(()=>{
    if(active&&focusFromService&&selectedRoomId)campusRef.current?.focusSelectedRoom();
  },[active,focusFromService,selectedRoomId]);

  // Automatically frame the active room dead-center when entering move/place/resize mode.
  const prevPlacementMode=useRef(false);
  useEffect(()=>{
    const entering=active&&placementMode&&!prevPlacementMode.current;
    prevPlacementMode.current=active&&placementMode;
    if(entering){
      const frame=requestAnimationFrame(()=>{
        campusRef.current?.refreshFocusLayout();
        campusRef.current?.focusSelectedRoom();
      });
      return ()=>cancelAnimationFrame(frame);
    }
  },[active,placementMode,selectedRoomId]);

  // Entering the campus from a dossier should actually frame the employee.
  // Normal canvas picks happen after mount and leave the player's camera alone.
  useEffect(()=>{
    if(active&&selectedStaffId&&!movingRoomId&&!buildPreviewType)campusRef.current?.focusSelectedStaff();
  },[active]);

  // Frame the training or break room once when opening its sheet, leaving manual pans intact on ticks.
  const serviceRoom=game.rooms.find(r=>r.id===selectedRoomId&&["classroom","lounge","canteen"].includes(r.type))?.id;
  useEffect(()=>{
    if(active&&serviceRoom&&!selectedStaffId&&!movingRoomId&&!buildPreviewType){
      const frame=requestAnimationFrame(()=>campusRef.current?.focusSelectedRoom());
      return ()=>cancelAnimationFrame(frame);
    }
  },[active,serviceRoom,selectedStaffId,movingRoomId,buildPreviewType]);

  // Move and demolition are mutually exclusive interaction modes.
  useEffect(() => {
    if(movingRoomId)setBulldozer(false);
    if (campusRef.current) {
      campusRef.current.setMovingRoom(movingRoomId);
    }
  }, [movingRoomId]);

  // Opening a blocked service from the map leaves the demolition tool.
  useEffect(()=>{if(selectedRoomId)setBulldozer(false);},[selectedRoomId]);

  // Sync bulldozer state
  useEffect(() => {
    if (campusRef.current) {
      campusRef.current.setBulldozerMode(bulldozer);
    }
  }, [bulldozer]);

  // Sync heatmap overlay mode
  useEffect(() => {
    if (campusRef.current) {
      campusRef.current.setOverlayMode(plan?"normal":overlay);
    }
  }, [overlay,!!plan]);

  const totalSlots = game.rooms.reduce((acc, r) => acc + r.slots.length, 0);
  const totalProps = game.rooms.reduce(
    (acc, r) => acc + r.slots.filter((s) => s.item).length,
    0
  );
  const activeRooms = game.rooms.length;
  const movingRoom = game.rooms.find((r) => r.id === movingRoomId);
  const availableLand=campusParcels(game).filter(p=>!game.owned.includes(p.id));
  const openLand=()=>{
    const plot=availableLand.find(p=>!parcelPurchaseQuote(game,p.id)?.block)??availableLand[0];
    if(plot){setBulldozer(false);onSelectParcel(plot.id);}
  };
  const openRoad=()=>{
    const nav=campusNavigation(game);
    const first=nav.reachable.values().next().value??nav.corridors.values().next().value;
    if(!first)return;
    const [c,r]=first.split(",").map(Number);
    setBulldozer(false);
    onSelectTile({c:c!,r:r!});
  };
  const isPlacing=!!buildPreviewType||!!equipmentPreview||!!equipmentMoveDraft||!!decorMoveDraft||!!resizeDraft;

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-paper">
      {/* 3D WebGL Canvas */}
      <div
        data-testid="campus-scene"
        ref={containerRef}
        className={`absolute inset-0 w-full h-full touch-none ${
          bulldozer
            ? "cursor-crosshair"
            : movingRoomId||buildPreviewType||equipmentMoveDraft||decorMoveDraft||resizeDraft
            ? "cursor-copy"
            : "cursor-grab active:cursor-grabbing"
        }`}
      />

      {/* WebGL Error / Mobile GPU Fallback */}
      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-paper/95 z-50 text-center animate-in fade-in">
          <div className="p-5 rounded-3xl bg-card border border-line/80 shadow-2xl max-w-sm flex flex-col items-center gap-2">
            <Box className="h-10 w-10 text-amber mb-1" />
            <h3 className="font-bold text-ink text-base">Accelerazione 3D WebGL richiesta</h3>
            <p className="text-mist text-xs mb-2">
              Questo dispositivo o browser non riesce ad avviare il campus 3D ({webglError}). Attiva l&apos;accelerazione hardware o aggiorna il browser.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-11 py-2.5 px-4 bg-teal text-white rounded-xl font-bold text-xs shadow-md hover:bg-teal/90 active:scale-95 transition-all cursor-pointer"
            >
              Riprova
            </button>
            {onReturnToMenu && (
              <button
                type="button"
                onClick={onReturnToMenu}
                className="w-full min-h-11 py-2.5 px-4 bg-paper text-ink border border-line rounded-xl font-semibold text-xs hover:border-teal transition-all cursor-pointer"
              >
                Torna al menù
              </button>
            )}
          </div>
        </div>
      )}

      {active&&<>
      {plan?<LineRoutesCard plan={plan} route={route} close={()=>onCloseRoutes?.()} select={setDestination} visit={onSelectRoom}/>:
      <AtelierMapTools onRooms={()=>{setBulldozer(false);onRooms();}} placing={isPlacing} movingTool={!!movingRoomId} overlay={overlay} onOverlay={setOverlay} bulldozer={bulldozer}
        onLand={availableLand.length?openLand:undefined} onRoad={game.tiles.some(row=>row.some(t=>t.corridor))?openRoad:undefined}
        onDemolish={()=>{if(isPlacing)return;if(movingRoomId)onCancelMove?.();if(!bulldozer)onClearSelection();setBulldozer(v=>!v);}}
        onEndDemolish={()=>setBulldozer(false)}
        rooms={activeRooms} installed={totalProps} slots={totalSlots}
        moving={false} onCancelMove={onCancelMove}/>}
      <AtelierCameraTools inspector={!!inspectorOpen} target={selectedStaffId?"staff":selectedRoomId?"room":null}
        focus={cameraFocus} route={!!mapRoute}
        onRotate={direction=>campusRef.current?.rotateView(direction)}
        onZoom={factor=>campusRef.current?.setZoom(factor)}
        onFocus={()=>selectedStaffId?campusRef.current?.focusSelectedStaff():campusRef.current?.focusSelectedRoom()} onReset={()=>campusRef.current?.resetView()} onOverview={()=>campusRef.current?.overviewLand()}/>
      </>}
    </div>
  );
};
