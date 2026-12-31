import {type ReactNode,useLayoutEffect,useRef} from "react";
import {canRestructure,difficultyProfile,restructureCompany,type Game} from "@/tycoon/model";
import {CampusBadge} from "./CampusBadge";
import {useCampusConfirm} from "./CampusConfirm";

type Props={game:Game;apply:(value:Game|string)=>void};
const amount=(n:number)=>n.toLocaleString("it-IT")+" €";

export function RescueButton({game,apply}:Props){
 const confirm=useCampusConfirm();
 if(!canRestructure(game))return null;
 function review(){
  const next=restructureCompany(game);
  if(typeof next==="string"){apply(next);return;}
  confirm({icon:"finance",title:"Salvare il campus?",amount:next.cash-game.cash,investment:true,
   detail:"Quota di proprietà dal "+(game.finance?.equityOwned??100).toLocaleString("it-IT")+"% al "+next.finance!.equityOwned.toLocaleString("it-IT")+"%. Reputazione "+game.reputation+" → "+next.reputation+". Il debito resta invariato. Puoi farlo una sola volta.",
   action:"Ricapitalizza",balance:next.cash,commit:()=>apply(next)});
 }
 return <button type="button" className="cash-rescue" data-testid="review-rescue" onClick={review}>Salva il campus</button>;
}

const EXPENSE_LABELS:Array<[keyof NonNullable<Game["ledger"]>[number]["expenses"],string]>=[
 ["payroll","Personale"],
 ["upkeep","Strutture"],
 ["materials","Materiali"],
 ["penalties","Penali"],
 ["research","Ricerca"],
 ["interest","Interessi"],
];

function ClosingReport({game,onNew,onMenu,recovery}:{recovery?:ReactNode;game:Game;onNew:()=>void;onMenu:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{
   const el=ref.current!;
   el.showModal();
   el.querySelector("h2")?.focus({preventScroll:true});
   return ()=>el.close();
 },[]);
 const ledger=game.ledger??[];
 const topExpense=ledger.length
  ? EXPENSE_LABELS.map(([k,label])=>({label,sum:ledger.reduce((s,row)=>s+(row.expenses?.[k]??0),0)}))
     .filter(item=>item.sum>0)
     .sort((a,b)=>b.sum-a.sum)[0]??null
  : null;
 return <dialog ref={ref} role="alertdialog" aria-labelledby="closure-title" className="campus-alert-card"
   data-testid="campus-closure" onKeyDown={e=>{e.stopPropagation();if(e.key==="Escape")e.preventDefault();}}
   onCancel={e=>e.preventDefault()} onClose={e=>{const el=e.currentTarget;if(el.isConnected&&!el.open)el.showModal();}}>
  <header><CampusBadge name="finance"/><div><small>Fine partita · Settimana {game.week}</small>
   <h2 id="closure-title" tabIndex={-1}>Insolvenza</h2></div></header>
  <div className="alert-content">
   {recovery}
   <p><strong>{game.name}</strong> ha chiuso dopo {game.distress?.negativeWeeks} settimane consecutive in rosso.</p>
   <div className="alert-recap">
    <div>Lotti consegnati <b>{game.stats.batches}</b></div>
    <div>Dipendenti <b>{game.staff.length}</b></div>
    <div>Cassa finale <b>{amount(game.cash)}</b></div>
   </div>
   {topExpense&&<small data-testid="closure-top-expense">Maggiore voce di spesa osservata: {topExpense.label} ({amount(topExpense.sum)}).</small>}
   {!recovery&&<small>Puoi scegliere dove salvare la prossima azienda. Aprire la configurazione conserva questa partita.</small>}
   <button type="button" data-testid="closure-new" className="alert-primary" onClick={onNew}>Nuova azienda</button>
   <button type="button" data-testid="closure-menu" onClick={onMenu}>Torna al menù</button>
  </div>
 </dialog>;
}

export function CampusDistress({game,apply,onNew,onMenu,finance,guide,recovery}:Props&{recovery?:ReactNode;guide:ReactNode;onNew:()=>void;onMenu:()=>void;finance:()=>void}){
 const weeks=game.distress?.negativeWeeks??0;
 if(game.distress?.bankrupt)return <ClosingReport recovery={recovery} game={game} onMenu={onMenu} onNew={onNew}/>;
 if(game.cash>=0)return null;
 const profile=difficultyProfile(game);
 const left=profile.bankruptcyWeeks-weeks;
 return <div role="alert" data-testid="liquidity-warning" className="aurelia-warning liquidity-warning">
   <div><strong>Cassa · {amount(game.cash)}</strong>
   <small>{!profile.allowBankruptcy?"Sandbox · Nessuna insolvenza":left===1?"Ultima settimana per rientrare":left+" settimane per rientrare"}</small></div>
   {canRestructure(game)?<RescueButton game={game} apply={apply}/>:<button type="button" data-testid="campus-next-action" onClick={finance}>Bilancio</button>}
   {guide}
 </div>;
}
