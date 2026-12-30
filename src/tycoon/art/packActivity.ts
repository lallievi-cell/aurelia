import { gearOperational, labPace, type Game, type Room } from "@/tycoon/model";

/**
 * Visual cues only. A successful release is recorded even when the lot goes
 * into stock without a cash payment. The report dates the sale counters too,
 * which have no independent timestamp. A dossier is a live project.
 */
export function packActivity(game:Game,room:Room):readonly string[]{
  if(room.type!=="pack"&&room.type!=="stability")return [];
  const report=game.productionReport?.week===game.week?game.productionReport:undefined;
  const active:string[]=[];
  for(const [index,slot] of room.slots.entries()){
    if(!slot.item)continue;
    const id=slot.item.defId;
    let working=false;
    switch(id){
      case "blister":case "astuccio":
        working=!!report?.deliveries?.length;
        break;
      case "serial":
        working=!!report&&game.products.some(product=>(product.lastSold??0)>0);
        break;
      case "climatica":
        working=(report?.qcUsed??0)>0;
        break;
      case "archivio-stab":
        working=game.pipeline.some(project=>project.stage==="dossier"&&!project.waiting&&labPace(game,project).speed>0);
        break;
    }
    if(working&&gearOperational(game,room.id,index))active.push(id);
  }
  return active;
}
