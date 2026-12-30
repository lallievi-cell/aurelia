import {useEffect,useRef,useState} from "react";
import { Layers, Camera, X, Eye, RotateCcw, RotateCw, ZoomIn, ZoomOut, Trash2, Move, Map, Route, MapPinned } from "lucide-react";
import { AtelierCommand, AtelierIcon, type AtelierGlyph } from "./Atelier";

// Both trays stay open on desktop. On narrow screens the next pointer
// outside a tray dismisses it without consuming a campus gesture.
function useTray(){
 const [open,setOpen]=useState(false);
 const root=useRef<HTMLDivElement>(null);
 const trigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
   if(!open)return;
   const desktop=window.matchMedia("(min-width:1120px) and (min-height:601px)");
   const resize=()=>{if(desktop.matches)setOpen(false);};
   desktop.addEventListener("change",resize);
   const dismiss=(e:PointerEvent)=>{
     if(e.target instanceof Node&&!root.current?.contains(e.target))setOpen(false);
   };
   const key=(e:KeyboardEvent)=>{
     if(e.key==="Escape"){
       e.preventDefault();e.stopImmediatePropagation();
       setOpen(false);trigger.current?.focus();
     }
   };
   document.addEventListener("pointerdown",dismiss,true);
   window.addEventListener("keydown",key,true);
   return ()=>{
     desktop.removeEventListener("change",resize);
     document.removeEventListener("pointerdown",dismiss,true);
     window.removeEventListener("keydown",key,true);
   };
 },[open]);
 return {root,open,trigger,setOpen};
}

export type CampusOverlay="normal"|"power"|"quality"|"staff";
const views:{id:CampusOverlay;label:string;glyph?:AtelierGlyph;legend?:[string,string][]}[]=[
 {id:"normal",label:"Normale"},
 {id:"power",label:"Rete kW",glyph:"utilities",legend:[["#06b6d4","Alimentata"],["#ef4444","Non alimentata"]]},
 {id:"quality",label:"Qualità",glyph:"quality",legend:[["#10b981","Sterile / impianto GMP"],["#f59e0b","Altre stanze"]]},
 {id:"staff",label:"Personale",glyph:"staff",legend:[["#10b981","Assegnato / non richiesto"],["#f59e0b","Ruolo non assegnato"]]},
];
type ToolsProps={onRooms:()=>void;onLand?:()=>void;onRoad?:()=>void;movingTool:boolean;placing?:boolean;overlay:CampusOverlay;onOverlay:(mode:CampusOverlay)=>void;bulldozer:boolean;onDemolish:()=>void;rooms:number;installed:number;slots:number;moving:boolean;onCancelMove?:()=>void;onEndDemolish:()=>void};
export function AtelierMapTools(p:ToolsProps){
 const {open,root,trigger,setOpen}=useTray();
 const current=views.find(v=>v.id===p.overlay)!;
 return <div ref={root} data-expanded={open} data-testid="campus-tools" data-overlay={p.overlay} data-mode={p.placing?"build":p.moving?"move":p.bulldozer?"demolish":"inspect"} className="atelier-map-tools absolute z-10 pointer-events-none">
  <div className="atelier-map-tool-row">
   <button ref={trigger} type="button" className="campus-tray-toggle" data-testid="views-toggle" aria-label="Viste e strumenti" aria-expanded={open} onClick={()=>setOpen(!open)}>
     {open?<X/>:current.glyph?<AtelierIcon name={current.glyph}/>:<Layers/>}<span>{open?"Chiudi":"Strumenti"}</span>
   </button>
   <div className="atelier-map-telemetry"><AtelierIcon name="campus"/><div><strong>Campus</strong><span>{p.rooms} stanze · {p.installed}/{p.slots} strumenti</span></div></div>
   <div className="atelier-tool-tray" role="group" aria-label="Visualizzazioni campus">
    {views.map(v=><AtelierCommand key={v.id} variant="deck" glyph={v.glyph} aria-label={v.label} title={v.label} aria-pressed={p.overlay===v.id} onClick={()=>{p.onOverlay(v.id);setOpen(false);if(open)trigger.current?.focus();}}>{!v.glyph&&<Eye className="atelier-icon"/>}<span className="atelier-map-tool-label">{v.label}</span></AtelierCommand>)}
   </div>
   <div className="atelier-tool-tray atelier-actions-tray" role="group" aria-label="Strumenti campus">
    <AtelierCommand variant="deck" aria-label="Stanze" data-testid="tools-rooms" glyph="campus" disabled={p.placing||p.movingTool} onClick={()=>{setOpen(false);p.onRooms();}}><span className="atelier-map-tool-label">Stanze</span></AtelierCommand>
    <AtelierCommand variant="deck" aria-label="Terreni" data-testid="tools-land" disabled={p.placing||p.movingTool||!p.onLand} onClick={()=>{setOpen(false);p.onLand?.();}}><MapPinned className="atelier-icon"/><span className="atelier-map-tool-label">Terreni</span></AtelierCommand>
    <AtelierCommand variant="deck" aria-label="Corridoi" data-testid="tools-roads" disabled={p.placing||p.movingTool||!p.onRoad} onClick={()=>{setOpen(false);p.onRoad?.();}}><Route className="atelier-icon"/><span className="atelier-map-tool-label">Corridoi</span></AtelierCommand>
    <AtelierCommand variant={p.bulldozer?"danger":"deck"} aria-pressed={p.bulldozer} aria-label={p.bulldozer?"Demolizione Attiva":"Demolisci"} title="Modalità demolizione" disabled={p.placing} onClick={()=>{setOpen(false);p.onDemolish();}}><Trash2 className="atelier-icon"/><span className="atelier-map-tool-label">{p.bulldozer?"Demolizione":"Demolisci"}</span></AtelierCommand>
   </div>
  </div>
  {!p.bulldozer&&current.legend&&<div data-testid="campus-overlay-legend" className="atelier-map-legend" aria-label={"Legenda "+current.label}>
    <strong>{current.label}</strong>{current.legend.map(([color,label])=><span key={label}><i style={{background:color}}/>{label}</span>)}
  </div>}
  {p.moving&&<div data-testid="campus-mode-notice" className="atelier-mode-notice" data-mode="move"><Move className="atelier-icon"/><div><strong>Sposta stanza</strong><span>Tocca una casella libera per spostare la stanza e i suoi strumenti.</span></div><AtelierCommand onClick={p.onCancelMove}>Annulla</AtelierCommand></div>}
  {p.bulldozer&&<div data-testid="campus-mode-notice" className="atelier-mode-notice" data-mode="demolish"><Trash2 className="atelier-icon"/><div><strong>Demolizione attiva</strong><span>Tocca un corridoio o una stanza vuota per verificare il rimborso.</span></div><AtelierCommand onClick={p.onEndDemolish}>Fine</AtelierCommand></div>}
 </div>;
}
export const CAMERA_ZOOM_IN=.85;
type CameraTarget="staff"|"room"|null;
type CameraProps={inspector:boolean;target:CameraTarget;focus:CameraTarget;route:boolean;onRotate:(direction:-1|1)=>void;onZoom:(factor:number)=>void;onFocus:()=>void;onReset:()=>void;onOverview?:()=>void};
export function AtelierCameraTools(p:CameraProps){
 const {open,root,trigger,setOpen}=useTray();
 const focused=!!p.target&&p.focus===p.target;
 const staff=p.target==="staff";
 const status=focused?(p.route?"Percorso inquadrato":staff?"La telecamera segue il dipendente":"Stanza inquadrata"):undefined;
 const frame=(action?:()=>void)=>{
   if(!action)return;
   if(open){
     setOpen(false);
     trigger.current?.focus({preventScroll:true});
   }
   action();
 };
 return <div ref={root} data-expanded={open} data-testid="campus-camera-controls" data-inspector={p.inspector} className="atelier-camera-tray aurelia-camera-controls absolute z-10 pointer-events-auto" role="group" aria-label="Telecamera 3D">
  <button ref={trigger} type="button" className="campus-tray-toggle" data-testid="camera-toggle" aria-expanded={open} aria-label="Comandi telecamera" aria-description={status} data-focused={focused} onClick={()=>setOpen(!open)}>
    {open?<X/>:focused?<AtelierIcon name="focus"/>:<Camera/>}<span>{open?"Chiudi":"Camera"}</span>
  </button>
  <div className="campus-lens">
  <AtelierCommand variant="deck" iconOnly aria-label="Ruota 3D a sinistra" title="Ruota a sinistra (Q)" onClick={()=>p.onRotate(-1)}><RotateCcw/></AtelierCommand>
  <AtelierCommand variant="deck" iconOnly aria-label="Ruota 3D a destra" title="Ruota a destra (E)" onClick={()=>p.onRotate(1)}><RotateCw/></AtelierCommand>
  <AtelierCommand variant="deck" iconOnly aria-label="Zoom avanti 3D" title="Zoom avanti (+)" onClick={()=>p.onZoom(CAMERA_ZOOM_IN)}><ZoomIn/></AtelierCommand>
  <AtelierCommand variant="deck" iconOnly aria-label="Zoom indietro 3D" title="Zoom indietro (−)" onClick={()=>p.onZoom(1/CAMERA_ZOOM_IN)}><ZoomOut/></AtelierCommand>
  {p.target&&<AtelierCommand variant="deck" iconOnly glyph="focus" aria-label={staff?"Inquadra dipendente 3D":"Inquadra stanza 3D"}
    aria-current={focused||undefined} aria-description={status}
    title={status?status+". Trascina la mappa per muoverti liberamente.":p.route?"Inquadra il percorso":staff?"Segui il dipendente":"Inquadra la stanza"}
    onClick={()=>frame(p.onFocus)}/>}
  {p.onOverview&&<AtelierCommand variant="deck" iconOnly aria-label="Panoramica terreni" title="Inquadra tutti i lotti" onClick={()=>frame(p.onOverview)}><Map/></AtelierCommand>}
  <AtelierCommand variant="deck" iconOnly glyph="campus" aria-label="Ricentra vista 3D" title="Ricentra il campus" onClick={()=>frame(p.onReset)}/>
  </div>
 </div>;
}
