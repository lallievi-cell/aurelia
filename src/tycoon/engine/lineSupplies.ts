import { MAT_LABEL,materialReadiness,roomOnline,type Game,type Job,type Room } from "@/tycoon/model";
import { supplyPlan } from "@/tycoon/engine/supplyRoutes";

export type StockRequest={key:keyof typeof MAT_LABEL;units:number};

// A batch has already consumed its inputs at the start of reaction. Its stock
// must never be subtracted a second time when reviewing an active order.
export function lotRequirements(game:Game,job:Job){
 const lot=job.done+(job.materialsReserved?2:1);
 if(lot>job.batches)return null;
 const plan=materialReadiness(game,job);
 return {lot,upcoming:!!job.materialsReserved,plan,materials:plan.shortages.filter(m=>m.required>0)};
}

export function stockDestination(game:Game,line:Room,job:Job,request:StockRequest){
 const cold=request.key==="vials";
 const route=cold?undefined:supplyPlan(game,line,job).routes.find(r=>r.materials.some(k=>k===request.key));
 const stores=game.rooms.filter(r=>r.type===(cold?"cold":"warehouse"));
 const target=stores.find(r=>r.id===route?.sourceId)??stores.find(r=>roomOnline(game,r)&&!r.halt&&!r.fault)??stores[0];
 return target?{kind:"room" as const,roomId:target.id,stock:request,label:"Controlla "+MAT_LABEL[request.key]}:null;
}
