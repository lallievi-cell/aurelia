import {useCampusConfirm} from "./CampusConfirm";
import {hire, hireCost, headroom, ROLE_LABEL, type Game, type Staff} from "@/tycoon/model";
import {soundCash} from "@/tycoon/audio";
import "./staffDecisions.css";

export const exactPay=(n:number)=>n.toLocaleString("it-IT")+" €";

/** A single offer, regardless of which door the candidate came through. */
export function useHireOffer(game:Game,apply:(value:Game|string)=>void){
 const confirm=useCampusConfirm();
 return (person:Staff,done?:()=>void)=>{
   const cost=hireCost(person.skill);
   confirm({
    icon:"staff",title:"Assumere "+person.name+"?",action:"Assumi",purchase:true,
    amount:cost,balance:game.cash-cost,
    detail:ROLE_LABEL[person.role]+" · Liv. "+person.skill+" · "+exactPay(person.salary)+"/sett. Entrerà in squadra senza assegnazione. Direzione "+(game.staff.length+1)+"/"+headroom(game)+".",
    commit:()=>{
      const next=hire(game,person.id);
      if(typeof next!=="string"&&next!==game){soundCash();done?.();}
      apply(next);
    }
   });
 };
}

export function OfficeLimit({game,open}:{game:Game;open:(id:string)=>void}){
 const office=game.rooms.find(r=>r.type==="hq");
 if(!office||game.staff.length<headroom(game))return null;
 return <button type="button" className="office-limit is-gold" data-testid="staff-open-office" onClick={()=>open(office.id)}>
   <span>Direzione piena · {game.staff.length}/{headroom(game)}</span>
   <b>{office.level<3?"Amplia":"Livello massimo"} →</b>
 </button>;
}
