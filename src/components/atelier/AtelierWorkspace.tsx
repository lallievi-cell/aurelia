import { useRef, type ReactNode } from "react";
import { AtelierCommand } from "./Atelier";
import "./workspaceIdentity.css";
import { CampusBadge } from "./CampusBadge";

export type ManagementWorkspace="deals"|"research"|"tech"|"team"|"world";
const WORKSPACES:Record<ManagementWorkspace,{title:string;glyph:Parameters<typeof CampusBadge>[0]["name"];area:string}>={
 deals:{title:"Contratti",glyph:"contracts",area:"Operazioni"},
 research:{title:"Ricerca",glyph:"research",area:"Sviluppo"},
 tech:{title:"Tecnologie",glyph:"tech",area:"Sviluppo"},
 team:{title:"Personale",glyph:"staff",area:"Organizzazione"},
 world:{title:"Bilancio",glyph:"finance",area:"Direzione"},
};

/** Persistent command strip; only the content region scrolls. A tab change
 * remounts the workspace deliberately, while a simulation tick does not. */
export function AtelierWorkspace({id,onBack,children,objective}:{id:ManagementWorkspace;objective:ReactNode;onBack:()=>void;children:ReactNode}){
 const config=WORKSPACES[id];
 const start=useRef<{x:number;y:number;id:number}|null>(null);
 return <section className="atelier-workspace" data-department={id} data-testid="workspace-frame" aria-label={config.title}>
   <header className="atelier-workspace-bar" data-testid="workspace-bar">
     <AtelierCommand variant="deck" glyph="arrow" iconOnly aria-label="Torna al campus" title="Torna al campus" onClick={onBack}/>
     <div className="atelier-workspace-identity"
       onPointerDown={e=>{
         if(!e.isPrimary||e.pointerType==="mouse")return;
         start.current={x:e.clientX,y:e.clientY,id:e.pointerId};
         e.currentTarget.setPointerCapture(e.pointerId);
       }}
       onPointerCancel={()=>{start.current=null;}}
       onPointerUp={e=>{
         const origin=start.current;
         start.current=null;
         if(origin?.id===e.pointerId&&e.clientX-origin.x>55&&e.clientX-origin.x>Math.abs(e.clientY-origin.y)*1.6)onBack();
       }}><span className="atelier-department-emblem" aria-hidden="true"><CampusBadge name={config.glyph}/></span><div><span>{config.area}</span><strong>{config.title}</strong></div></div>
     {objective}
   </header>
   <div data-testid="management-workspace" data-workspace={id} className="atelier-workspace-scroll" tabIndex={0} role="region" aria-label={"Contenuto "+config.title}>
     {children}
   </div>
 </section>;
}
