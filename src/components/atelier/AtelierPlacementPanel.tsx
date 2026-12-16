import { COLS,ROWS,euro,roomDef,type RoomType } from "@/tycoon/model";
import { AtelierCommand,AtelierStatus } from "./Atelier";
import { ArrowUp,ArrowDown,ArrowLeft,ArrowRight } from "lucide-react";
type Props={draft:{type:RoomType;c:number;r:number};block:string|null;onTarget:(c:number,r:number)=>void;onCancel:()=>void;onConfirm:()=>void};
export function AtelierPlacementPanel({draft,block,onTarget,onCancel,onConfirm}:Props){
 const def=roomDef(draft.type);
 const dirs=[{label:"Nord",dc:0,dr:-1,Icon:ArrowUp},{label:"Ovest",dc:-1,dr:0,Icon:ArrowLeft},{label:"Est",dc:1,dr:0,Icon:ArrowRight},{label:"Sud",dc:0,dr:1,Icon:ArrowDown}];
 return <section className="atelier-placement-panel" data-testid="room-placement" data-valid={String(!block)} data-c={draft.c} data-r={draft.r} aria-label="Posiziona stanza">
  <div className="atelier-placement-heading"><div><span>PROGETTO · {def.w} × {def.h}</span><strong>{def.name}</strong></div><AtelierCommand iconOnly glyph="close" aria-label="Annulla costruzione" onClick={onCancel}/></div>
  <div className="atelier-placement-status" role="status"><AtelierStatus tone={block?"blocked":"ready"}>{block??"Posizione disponibile"}</AtelierStatus><small>Casella {draft.c}, {draft.r} · Tocca il terreno o usa le frecce.</small></div>
  <div className="atelier-placement-actions"><div className="atelier-placement-nudge" role="group" aria-label="Sposta anteprima">{dirs.map(({label,dc,dr,Icon})=><AtelierCommand key={label} iconOnly aria-label={"Sposta anteprima "+label} disabled={draft.c+dc<0||draft.c+dc>=COLS||draft.r+dr<0||draft.r+dr>=ROWS} onClick={()=>onTarget(draft.c+dc,draft.r+dr)}><Icon/></AtelierCommand>)}</div><AtelierCommand variant="primary" glyph="build" data-testid="confirm-room-build" disabled={!!block} onClick={onConfirm}>Costruisci · {euro(def.shell)}</AtelierCommand></div>
 </section>;
}
