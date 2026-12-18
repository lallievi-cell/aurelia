import { Eye, Layers, RotateCcw, RotateCw, ZoomIn, ZoomOut, Trash2, Move, Map } from "lucide-react";
import { AtelierCommand, AtelierIcon, type AtelierGlyph } from "./Atelier";

export type CampusOverlay="normal"|"power"|"quality"|"staff";
const views:{id:CampusOverlay;label:string;glyph?:AtelierGlyph;legend?:[string,string][]}[]=[
 {id:"normal",label:"Normale"},
 {id:"power",label:"Rete kW",glyph:"utilities",legend:[["#06b6d4","Alimentata"],["#ef4444","Non alimentata"]]},
 {id:"quality",label:"Qualità",glyph:"quality",legend:[["#10b981","Sterile / impianto GMP"],["#f59e0b","Altre stanze"]]},
 {id:"staff",label:"Personale",glyph:"staff",legend:[["#10b981","Assegnato / non richiesto"],["#f59e0b","Ruolo non assegnato"]]},
];
type ToolsProps={placing?:boolean;overlay:CampusOverlay;onOverlay:(mode:CampusOverlay)=>void;bulldozer:boolean;onDemolish:()=>void;onToggle2D?:()=>void;rooms:number;installed:number;slots:number;moving:boolean;onCancelMove?:()=>void;onEndDemolish:()=>void};
export function AtelierMapTools(p:ToolsProps){
 const current=views.find(v=>v.id===p.overlay)!;
 return <div data-testid="campus-tools" data-overlay={p.overlay} data-mode={p.placing?"build":p.moving?"move":p.bulldozer?"demolish":"inspect"} className="atelier-map-tools absolute z-10 pointer-events-none">
  <div className="atelier-map-tool-row">
   <div className="atelier-map-telemetry"><AtelierIcon name="campus"/><div><strong>Campus 3D</strong><span>{p.rooms} stanze · {p.installed}/{p.slots} strumenti</span></div></div>
   <div className="atelier-tool-tray" role="group" aria-label="Visualizzazioni campus">
    {views.map(v=><AtelierCommand key={v.id} variant="deck" glyph={v.glyph} aria-label={v.label} title={v.label} aria-pressed={p.overlay===v.id} onClick={()=>p.onOverlay(v.id)}>{!v.glyph&&<Eye className="atelier-icon"/>}<span className="atelier-map-tool-label">{v.label}</span></AtelierCommand>)}
   </div>
   <div className="atelier-tool-tray atelier-actions-tray" role="group" aria-label="Strumenti campus">
    <AtelierCommand variant={p.bulldozer?"danger":"deck"} aria-pressed={p.bulldozer} aria-label={p.bulldozer?"Demolizione Attiva":"Demolisci"} title="Modalità demolizione" disabled={p.placing} onClick={p.onDemolish}><Trash2 className="atelier-icon"/><span className="atelier-map-tool-label">{p.bulldozer?"Demolizione":"Demolisci"}</span></AtelierCommand>
    {p.onToggle2D&&<AtelierCommand variant="deck" aria-label="Vista 2D" title="Vista planimetrica" onClick={p.onToggle2D}><Layers className="atelier-icon"/><span className="atelier-map-tool-label">2D</span></AtelierCommand>}
   </div>
  </div>
  {current.legend&&<div data-testid="campus-overlay-legend" className="atelier-map-legend" aria-label={"Legenda "+current.label}>
    <strong>{current.label}</strong>{current.legend.map(([color,label])=><span key={label}><i style={{background:color}}/>{label}</span>)}
  </div>}
  {p.moving&&<div data-testid="campus-mode-notice" className="atelier-mode-notice" data-mode="move"><Move className="atelier-icon"/><div><strong>Sposta stanza</strong><span>Tocca una casella libera per spostare la stanza e i suoi strumenti.</span></div><AtelierCommand onClick={p.onCancelMove}>Annulla</AtelierCommand></div>}
  {p.bulldozer&&<div data-testid="campus-mode-notice" className="atelier-mode-notice" data-mode="demolish"><Trash2 className="atelier-icon"/><div><strong>Demolizione attiva</strong><span>Tocca un corridoio o una stanza vuota per rimuoverli con rimborso.</span></div><AtelierCommand onClick={p.onEndDemolish}>Fine</AtelierCommand></div>}
 </div>;
}
type CameraProps={inspector:boolean;selected:boolean;staffSelected?:boolean;onRotate:(direction:-1|1)=>void;onZoom:(factor:number)=>void;onFocus:()=>void;onReset:()=>void;onOverview?:()=>void};
export function AtelierCameraTools(p:CameraProps){
 return <div data-testid="campus-camera-controls" data-inspector={p.inspector} className="atelier-camera-tray aurelia-camera-controls absolute z-10 pointer-events-auto" role="group" aria-label="Telecamera 3D">
  <AtelierCommand variant="deck" iconOnly aria-label="Ruota 3D a sinistra" title="Ruota a sinistra (Q)" onClick={()=>p.onRotate(-1)}><RotateCcw/></AtelierCommand>
  <AtelierCommand variant="deck" iconOnly aria-label="Ruota 3D a destra" title="Ruota a destra (E)" onClick={()=>p.onRotate(1)}><RotateCw/></AtelierCommand>
  <AtelierCommand variant="deck" iconOnly aria-label="Zoom avanti 3D" title="Zoom avanti" onClick={()=>p.onZoom(.85)}><ZoomIn/></AtelierCommand>
  <AtelierCommand variant="deck" iconOnly aria-label="Zoom indietro 3D" title="Zoom indietro" onClick={()=>p.onZoom(1.15)}><ZoomOut/></AtelierCommand>
  {p.selected&&<AtelierCommand variant="deck" iconOnly glyph="focus" aria-label={p.staffSelected?"Inquadra dipendente 3D":"Inquadra stanza 3D"} title={p.staffSelected?"Inquadra il dipendente":"Inquadra la stanza"} onClick={p.onFocus}/>}
  {p.onOverview&&<AtelierCommand variant="deck" iconOnly aria-label="Panoramica terreni" title="Inquadra tutti i lotti" onClick={p.onOverview}><Map/></AtelierCommand>}
  <AtelierCommand variant="deck" iconOnly glyph="campus" aria-label="Ricentra vista 3D" title="Ricentra il campus" onClick={p.onReset}/>
 </div>;
}
