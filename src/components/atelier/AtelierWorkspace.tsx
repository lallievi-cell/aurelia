import type { ReactNode } from "react";
import { AtelierCommand, AtelierIcon, type AtelierGlyph } from "./Atelier";

export type ManagementWorkspace="deals"|"research"|"tech"|"team"|"world";
const WORKSPACES:Record<ManagementWorkspace,{title:string;glyph:AtelierGlyph;area:string}>={
 deals:{title:"Contratti",glyph:"contracts",area:"Operazioni"},
 research:{title:"Ricerca",glyph:"research",area:"Sviluppo"},
 tech:{title:"Tecnologie",glyph:"tech",area:"Sviluppo"},
 team:{title:"Personale",glyph:"staff",area:"Organizzazione"},
 world:{title:"Bilancio",glyph:"finance",area:"Direzione"},
};

/** Persistent command strip; only the content region scrolls. A tab change
 * remounts the workspace deliberately, while a simulation tick does not. */
export function AtelierWorkspace({id,onBack,children}:{id:ManagementWorkspace;onBack:()=>void;children:ReactNode}){
 const config=WORKSPACES[id];
 return <section className="atelier-workspace" data-testid="workspace-frame" aria-label={config.title}>
   <header className="atelier-workspace-bar" data-testid="workspace-bar">
     <div className="atelier-workspace-identity"><AtelierIcon name={config.glyph}/><div><span>{config.area}</span><strong>{config.title}</strong></div></div>
     <AtelierCommand variant="deck" glyph="campus" aria-label="Torna al campus" onClick={onBack}>Campus</AtelierCommand>
   </header>
   <div data-testid="management-workspace" data-workspace={id} className="atelier-workspace-scroll" tabIndex={0} role="region" aria-label={"Contenuto "+config.title}>
     {children}
   </div>
 </section>;
}
