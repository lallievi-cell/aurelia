import {useLayoutEffect,useRef} from "react";
import {useCampusConfirm} from "./CampusConfirm";
import {hire, hireCost, headroom, campusRoomName, ROLE_LABEL, type Game, type Room, type Staff} from "@/tycoon/model";
import {hireForRoom,roomHireQuote} from "@/tycoon/engine/roomHire";
import {soundCash} from "@/tycoon/audio";
import "./staffDecisions.css";

export const exactPay=(n:number)=>n.toLocaleString("it-IT")+" €";

/** A single offer, regardless of which door the candidate came through. */
export function useHireOffer(game:Game,apply:(value:Game|string)=>void){
 const confirm=useCampusConfirm();
 const current=useRef<Game|null>(null);
 useLayoutEffect(()=>{
   current.current=game;
   return ()=>{current.current=null;};
 },[game]);
 return (person:Staff,done?:()=>void,room?:Room)=>{
   const quote=room ? roomHireQuote(game,person.id,room.id) : null;
   if(typeof quote==="string"){apply(quote);return;}
   const cost=hireCost(person.skill);
   const destination=room ? "Assegnazione immediata · "+campusRoomName(game,room)+"." : "Entrerà in squadra senza assegnazione.";
   const reward=quote?.reward ? " Premio una tantum +"+exactPay(quote.reward)+"." : "";
   let committed=false;
   confirm({
    icon:"staff",title:"Assumere "+person.name+"?",action:room?"Assumi e assegna":"Assumi",purchase:true,
    amount:cost,balance:quote?.balance??game.cash-cost,
    detail:ROLE_LABEL[person.role]+" · Liv. "+person.skill+" · "+exactPay(person.salary)+"/sett. "+destination+" Direzione "+(game.staff.length+1)+"/"+headroom(game)+"."+reward,
    commit:()=>{
      if(committed)return;
      committed=true;
      if(!current.current)return;
      if(current.current!==game){apply("L’offerta è cambiata. Controlla di nuovo il profilo.");return;}
      const next=room ? hireForRoom(game,person.id,room.id) : hire(game,person.id);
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
