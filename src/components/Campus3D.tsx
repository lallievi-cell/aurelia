import React, { useEffect, useRef, useState } from "react";
import { ThreeCampus } from "@/tycoon/threeCampus";
import { type Game,type RoomType } from "@/tycoon/model";
import { Box } from "lucide-react";
import { AtelierMapTools, AtelierCameraTools, type CampusOverlay } from "./atelier/AtelierMapTools";

export interface Campus3DProps {
  game: Game;
  selectedRoomId: string | null;
  selectedCell: { c: number; r: number } | null;
  movingRoomId: string | null;
  inspectorOpen?: boolean;
  buildDraft?:{type:RoomType;c:number;r:number;valid:boolean}|null;
  onBuildTarget?:(cell:{c:number;r:number})=>void;
  playing:boolean;
  speed:1|2|4;
  onSelectRoom: (roomId: string) => void;
  onSelectTile: (cell: { c: number; r: number }) => void;
  onSelectParcel: (parcelId: string) => void;
  onMoveRoom?: (roomId: string, targetCell: { c: number; r: number }) => void;
  onCancelMove?: () => void;
  onDemolishTile?: (cell: { c: number; r: number }) => void;
  onToggle2D?: () => void;
}

export const Campus3D: React.FC<Campus3DProps> = ({
  game,
  selectedRoomId,
  selectedCell,
  movingRoomId,
  inspectorOpen,
  buildDraft,onBuildTarget,
  playing,
  speed,
  onSelectRoom,
  onSelectTile,
  onSelectParcel,
  onMoveRoom,
  onCancelMove,
  onDemolishTile,
  onToggle2D,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const campusRef = useRef<ThreeCampus | null>(null);
  const [bulldozer, setBulldozer] = useState(false);
  const [overlay, setOverlay] = useState<CampusOverlay>("normal");
  const [webglError, setWebglError] = useState<string | null>(null);

  // Initialize ThreeCampus
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let campus: ThreeCampus | null = null;
    try {
      campus = new ThreeCampus(el, {
        onSelectRoom: (roomId) => {
          onSelectRoom(roomId);
        },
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
        onBuildTarget:cell=>onBuildTarget?.(cell),
      });

      campusRef.current = campus;
      campus.update(game, selectedRoomId, selectedCell);
    } catch (err) {
      console.error("ThreeCampus initialization error:", err);
      setWebglError(err instanceof Error ? err.message : "Inizializzazione grafica 3D fallita");
      onToggle2D?.();
      return;
    }

    // Store state in ref for keyboard handler
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement&&(e.target.matches("input,textarea,select")||e.target.isContentEditable)) return;
      if (e.key === "q" || e.key === "Q") {
        campus?.rotateView(-1);
      } else if (e.key === "e" || e.key === "E") {
        campus?.rotateView(1);
      } else if (e.key === "Escape") {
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
  const stateRef = useRef({ movingRoomId, bulldozer, onCancelMove });
  stateRef.current = { movingRoomId, bulldozer, onCancelMove };

  // Sync options if callbacks change
  useEffect(() => {
    if (campusRef.current) {
      campusRef.current.setOptions({
        onSelectRoom,
        onSelectTile,
        onSelectParcel,
        onMoveRoom,
        onDemolishTile,onBuildTarget,
      });
    }
  }, [onSelectRoom, onSelectTile, onSelectParcel, onMoveRoom, onDemolishTile,onBuildTarget]);
  useEffect(()=>{if(buildDraft){setBulldozer(false);campusRef.current?.setBulldozerMode(false);}campusRef.current?.setBuildDraft(buildDraft??null);},[buildDraft?.type,buildDraft?.c,buildDraft?.r,buildDraft?.valid]);

  useEffect(()=>{campusRef.current?.setPlayback(playing,speed);},[playing,speed]);

  // Sync game & selection
  useEffect(() => {
    if (campusRef.current) {
      campusRef.current.update(game, selectedRoomId, selectedCell);
    }
  }, [game, selectedRoomId, selectedCell]);

  // An open/collapsed inspector changes the usable view, not the canvas size.
  useEffect(()=>{
    const stage=containerRef.current?.closest('[data-testid="game-stage"]');
    if(!stage)return;
    const ro=new ResizeObserver(()=>campusRef.current?.refreshFocusLayout());
    for(const selector of ['[data-testid="campus-inspector"]','[data-testid="campus-tools"]','[data-testid="campus-camera-controls"]']){const el=stage.querySelector(selector);if(el)ro.observe(el);}
    campusRef.current?.refreshFocusLayout();
    return ()=>ro.disconnect();
  },[inspectorOpen,selectedRoomId]);

  // Move and demolition are mutually exclusive interaction modes.
  useEffect(() => {
    if(movingRoomId)setBulldozer(false);
    if (campusRef.current) {
      campusRef.current.setMovingRoom(movingRoomId);
    }
  }, [movingRoomId]);

  // Sync bulldozer state
  useEffect(() => {
    if (campusRef.current) {
      campusRef.current.setBulldozerMode(bulldozer);
    }
  }, [bulldozer]);

  // Sync heatmap overlay mode
  useEffect(() => {
    if (campusRef.current) {
      campusRef.current.setOverlayMode(overlay);
    }
  }, [overlay]);

  const totalSlots = game.rooms.reduce((acc, r) => acc + r.slots.length, 0);
  const totalProps = game.rooms.reduce(
    (acc, r) => acc + r.slots.filter((s) => s.item).length,
    0
  );
  const activeRooms = game.rooms.length;
  const movingRoom = game.rooms.find((r) => r.id === movingRoomId);

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-paper">
      {/* 3D WebGL Canvas */}
      <div
        data-testid="campus-scene"
        ref={containerRef}
        className={`absolute inset-0 w-full h-full touch-none ${
          bulldozer
            ? "cursor-crosshair"
            : movingRoomId||buildDraft
            ? "cursor-copy"
            : "cursor-grab active:cursor-grabbing"
        }`}
      />

      {/* WebGL Error / Mobile GPU Fallback */}
      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-paper/95 z-50 text-center animate-in fade-in">
          <div className="p-4 rounded-3xl bg-card border border-line/80 shadow-2xl max-w-sm flex flex-col items-center">
            <Box className="h-10 w-10 text-amber mb-3" />
            <h3 className="font-bold text-ink text-base mb-1">Accelerazione 3D non disponibile</h3>
            <p className="text-mist text-xs mb-4">
              La scheda grafica o il browser del tuo dispositivo non consentono il rendering 3D ({webglError}).
            </p>
            {onToggle2D && (
              <button
                type="button"
                onClick={onToggle2D}
                className="w-full py-2.5 px-4 bg-teal text-white rounded-xl font-bold text-xs shadow-md hover:bg-teal/90 active:scale-95 transition-all cursor-pointer"
              >
                Passa alla Vista Planimetrica 2D
              </button>
            )}
          </div>
        </div>
      )}

      <AtelierMapTools overlay={overlay} onOverlay={setOverlay} bulldozer={bulldozer}
        onDemolish={()=>{if(buildDraft)return;if(movingRoomId)onCancelMove?.();setBulldozer(v=>!v);}}
        onEndDemolish={()=>setBulldozer(false)} onToggle2D={onToggle2D}
        rooms={activeRooms} installed={totalProps} slots={totalSlots}
        moving={!!movingRoomId&&!!movingRoom} onCancelMove={onCancelMove}/>
      <AtelierCameraTools inspector={!!inspectorOpen} selected={!!selectedRoomId}
        onRotate={direction=>campusRef.current?.rotateView(direction)}
        onZoom={factor=>campusRef.current?.setZoom(factor)}
        onFocus={()=>campusRef.current?.focusSelectedRoom()} onReset={()=>campusRef.current?.resetView()}/>
    </div>
  );
};
