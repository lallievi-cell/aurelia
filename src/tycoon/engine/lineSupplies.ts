import { capOf,matPrice,orderMat,previewLineTurn,type LineTurn,campusRoomName,MAT_LABEL,materialReadiness,roomOnline,type Game,type Job,type Room } from "@/tycoon/model";
import { supplyPlan } from "@/tycoon/engine/supplyRoutes";

export type StockRequest={key:keyof typeof MAT_LABEL;units:number;lineId?:string;jobId?:string};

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
 return target?{kind:"room" as const,roomId:target.id,stock:{...request,lineId:line.id,jobId:job.id},label:"Controlla "+MAT_LABEL[request.key]}:null;
}

// Compare each material independently. A depot may keep serving the line
// even when just one of its shelves loses the route to a closer supplier.
export function changedSuppliers(game:Game,preview:Game,line:Room){
 const job=game.jobs.find(j=>j.status==="active"&&j.roomId===line.id);
 const routes=(g:Game)=>supplyPlan(g,g.rooms.find(r=>r.id===line.id)!,job).routes;
 const before=routes(game),after=routes(preview);
 return before.flatMap(from=>from.materials.flatMap(key=>{
   const to=after.find(r=>r.materials.includes(key));
   if(!to||to.sourceId===from.sourceId)return [];
   const label=(id:string)=>campusRoomName(game,game.rooms.find(r=>r.id===id)!);
   return [{key,from:label(from.sourceId),to:label(to.sourceId),stepsBefore:from.steps,stepsAfter:to.steps}];
 }));
}

// A purchase adds to campus stock. With two initially blocked jobs, buying
// only the displayed shortage may unblock the earlier order instead.
export function lotPurchaseUnits(game:Game,turn:LineTurn,job:Job,key:keyof typeof MAT_LABEL){
 const missing=(forecast:LineTurn)=>forecast.materials.get(job.id)?.shortages.find(s=>s.key===key)?.need;
 let units=missing(turn)??0;
 if(!units||game.jobs.length<2)return units;
 const space=capOf(game,key)-game[key],price=matPrice(game,key);
 // Only probe while an earlier job can absorb the units. Re-evaluate the real
 // receipts and balance rather than assuming a pending delivery always arrives.
 while(units<=space&&units*price<=game.cash){
   const bought=orderMat(game,key,units);
   if(bought===game)return units;
   const left=missing(previewLineTurn(bought));
   if(!left)break;
   units+=left;
 }
 return units;
}

// A booking is neither stock nor an expense until its delivery succeeds.
export function stockAvailability(game: Game, key: StockRequest["key"]) {
  const capacity = capOf(game, key);
  const stock = game[key];
  const space = Math.max(0, capacity - stock);
  const arrivals = game.rooms.flatMap(({inbound}) => inbound?.key === key ? [inbound] : [])
    .sort((a,b) => a.due - b.due);
  const inbound = arrivals.reduce((sum, slot) => sum + slot.units, 0);
  return {stock, capacity, space, arrivals, inbound, safeSpace: Math.max(0, space - inbound)};
}

/** A manual order arrives now. Warn if it leaves too little room for a scheduled delivery. */
export function stockPurchase(game: Game, key: StockRequest["key"], units: number) {
  const {space, arrivals} = stockAvailability(game, key);
  const cost = units * matPrice(game, key);
  const cashAfter = game.cash - cost;
  const valid = Number.isSafeInteger(units) && units > 0;
  const blocked = !valid || units > space || cashAfter < 0;
  let free = space - units;
  const conflict = blocked ? undefined : arrivals.find(slot => {
    free -= slot.units;
    return free < 0;
  });
  return {cost, cashAfter, blocked, conflict};
}
