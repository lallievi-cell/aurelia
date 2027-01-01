import {createContext,useContext,useLayoutEffect,useRef} from "react";
import {CampusBadge} from "./CampusBadge";

export type CampusChoice={
 title:string;detail:string;department?:string;action:string;amount:number;notice?:string;investment?:boolean;purchase?:boolean;free?:boolean;balance?:number;
 icon:"finance"|"campus"|"staff"|"research";commit:()=>void;
};
export const CampusConfirmation=createContext<(choice:CampusChoice)=>void>(()=>{throw Error("Missing campus confirmation provider")});
export const useCampusConfirm=()=>useContext(CampusConfirmation);

/** Keep the original panel mounted. Native modal focus also blocks map input. */
export function CampusConfirm({choice,close}:{choice:CampusChoice;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{
   const el=ref.current!;
   el.showModal();
   return ()=>el.close();
 },[]);
 return <dialog ref={ref} className="campus-confirm" data-purchase={!!choice.purchase||!!choice.free||!!choice.investment} data-testid="campus-confirm" aria-labelledby="confirm-title"
   onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>e.stopPropagation()}>
   <header><CampusBadge name={choice.icon}/><h2 id="confirm-title">{choice.title}</h2></header>
   {choice.department&&<p className="staff-dismiss-department">{choice.department}</p>}
   {choice.detail&&<p>{choice.detail}</p>}
   <strong>{choice.notice??(choice.investment?"Capitale +"+choice.amount.toLocaleString("it-IT")+" €":choice.free?"Nessun costo":choice.purchase?"Costo −"+Math.abs(choice.amount).toLocaleString("it-IT")+" €":choice.amount===0?"Nessun rimborso":(choice.amount>0?"Rimborso +":"Liquidazione −")+Math.abs(choice.amount).toLocaleString("it-IT")+" €")}</strong>
   {choice.balance!==undefined&&<p className="choice-balance">Cassa dopo · {choice.balance.toLocaleString("it-IT")} €</p>}
   <footer><button type="button" onClick={close}>Annulla</button>
    <button type="button" data-testid="confirm-campus-action" onClick={()=>{close();choice.commit();}}>{choice.action}</button>
   </footer>
 </dialog>;
}
