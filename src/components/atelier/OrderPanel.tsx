import {useLayoutEffect,useRef,type ReactNode} from "react";
import {AtelierCommand,AtelierIcon} from "./Atelier";
import {euro} from "@/tycoon/model";
import "./roomOrders.css";

/** Keep the quote and explicit transaction outside the scrolling options.
 * The caller supplies the same eligibility result used for the 3D preview. */
export function OrderPanel({kind,title,backLabel,back,children,price,upkeep,balance,reason,notice,warning=false,confirm,manual}:{
 kind:"room"|"gear";title:string;backLabel:string;back:()=>void;children:ReactNode;
 price:number;upkeep:number;balance:number;reason?:string|null;notice:string;
 warning?:boolean;confirm:()=>void;manual?:{blocked:boolean;place:()=>void};
}){
 const room=kind==="room";
 const host=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
   host.current?.focus({preventScroll:true});
 },[]);
 return <div ref={host} tabIndex={-1} data-testid={room?"room-build-detail":"gear-install-detail"}
   className={"campus-order "+(room?"atelier-build-detail":"atelier-gear-detail")}>
   <header className="order-top">
     <AtelierCommand iconOnly aria-label={backLabel} title={backLabel} glyph="arrow" onClick={back}/>
     <div><h3>{title}</h3><span>{euro(upkeep)} a settimana</span></div>
     <div className="order-balance">
       <span title={room?"Cassa dopo la costruzione, prima di eventuali premi":"Cassa dopo l’acquisto, prima di eventuali premi"}>Cassa senza premi</span>
       <strong>{euro(balance)}</strong>
     </div>
   </header>
   <div className="order-options" role="region" aria-label={"Dettagli "+title} tabIndex={0}>{children}</div>
   <footer className="order-actions">
     <div data-testid={room?"build-connection":"gear-eligibility"} className="order-notice"
       data-state={reason?"blocked":warning?"warning":"ready"} role="status">
       <AtelierIcon name={reason?"blocked":warning?"warning":"check"}/>{reason||notice}
     </div>
     <div className="order-buttons">
       {manual&&<AtelierCommand data-testid="place-gear-manually" glyph="build" disabled={manual.blocked} onClick={manual.place}>Posiziona</AtelierCommand>}
       <AtelierCommand data-testid={room?"confirm-room-build":"confirm-gear-install"} variant="primary"
         glyph={room?"build":"check"} disabled={!!reason} onClick={confirm}>
         {room?"Costruisci":"Installa"} · {euro(price)}
       </AtelierCommand>
     </div>
   </footer>
 </div>;
}
