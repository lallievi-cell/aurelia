import {useLayoutEffect,useRef} from "react";
import {useCampusConfirm} from "./CampusConfirm";
import {dismissalQuote} from "@/tycoon/engine/staffDismissal";
import {dismiss, hire, hireCost, headroom, campusRoomName, ROLE_LABEL, type Game, type Room, type Staff} from "@/tycoon/model";
import {hireForRoom,roomHireQuote} from "@/tycoon/engine/roomHire";
import {soundCash,soundClick} from "@/tycoon/audio";
import "./staffDecisions.css";

export const exactPay=(n:number)=>n.toLocaleString("it-IT")+" €";

function useCurrentGame(game:Game){
 const current=useRef<Game|null>(null);
 useLayoutEffect(()=>{
   current.current=game;
   return ()=>{current.current=null;};
 },[game]);
 return current;
}

export function useDismissal(game:Game,apply:(value:Game|string)=>void){
 const confirm=useCampusConfirm();
 const current=useCurrentGame(game);
 return (member:Staff)=>{
   const {cost,balance,department,detail}=dismissalQuote(game,member);
   let committed=false;
   confirm({
     title:"Congedare "+member.name+"?",balance,amount:-cost,icon:"staff",action:"Congeda",department,detail,
     commit:()=>{
       if(committed||!current.current)return;
       committed=true;
       if(current.current!==game){apply("La squadra è cambiata. Controlla di nuovo il profilo.");return;}
       soundClick();
       apply(dismiss(game,member.id));
     }
   });
 };
}

/** A single offer, regardless of which door the candidate came through. */
export function useHireOffer(game:Game,apply:(value:Game|string)=>void){
 const confirm=useCampusConfirm();
 const current=useCurrentGame(game);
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
