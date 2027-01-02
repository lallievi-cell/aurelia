import {gearDef,gearOn,hasGear,hasTech,labPace,launchProduct,productShare,ROLE_LABEL,roomDef,roomOnline,staffIn,techDef,techGate,type Game,type Program,type RoomType,type Stage,type TechId} from "@/tycoon/model";
import {withoutFloating} from "@/tycoon/floating";
import {researchDossier} from "@/tycoon/engine/researchDossier";

// A room used while a phase runs is not necessarily required to pay for entry.
// Each item's technology comes from the same catalogue used by the shop.
type Facility={type:RoomType;items:string[]};
const running:Partial<Record<Stage,Facility>>={
 discovery:{type:"discovery",items:["banco"]},
 lead:{type:"discovery",items:["banco"]},
 preclinical:{type:"preclinical",items:["saggi"]},
 phase1:{type:"phase1",items:["pharmacy","letti"]},
 phase2:{type:"phase23",items:["unitdose"]},
 phase3:{type:"phase23",items:["unitdose","tmf"]},
 dossier:{type:"regulatory",items:["dossier"]}
};
const entry:Partial<Record<Stage,Facility>>={
 patent:{type:"phase1",items:["pharmacy"]},
 phase1:{type:"phase23",items:["unitdose"]},
 phase2:{type:"phase23",items:["tmf"]},
 dossier:{type:"regulatory",items:["dossier"]}
};

export type WorkReadiness={
 ready:boolean;
 roomId:string|null;
 roomName:string;
 offline:boolean;
 missingRoom:boolean;
 missingItems:string[];
 unpoweredItems:string[];
 missingStaffRole:string|null;
 delay?:string;
};

function missingFacility(g:Game,facility?:Facility){
 if(!facility)return null;
 const def=roomDef(facility.type),room=g.rooms.find(r=>r.type===facility.type);
 const items=facility.items.filter(id=>!hasGear(g,id)).map(gearDef);
 if(room&&!items.length)return null;
 const tech=[!room&&def.tech,...items.map(i=>i.tech)].find((id):id is TechId=>!!id&&!hasTech(g,id));
 return {roomId:room?.id??null,roomName:def.name,items:items.map(i=>i.name),tech:tech??null};
}

export function workReadiness(g:Game,stage?:Stage):WorkReadiness|null{
 if(!stage)return null;
 const facility=running[stage];
 if(!facility)return null;
 const def=roomDef(facility.type);
 const rooms=g.rooms.filter(r=>r.type===facility.type);
 if(!rooms.length){
  return {
   ready:false,roomId:null,roomName:def.name,offline:false,missingRoom:true,
   missingItems:facility.items.map(id=>gearDef(id).name),unpoweredItems:[],
   missingStaffRole:def.role?ROLE_LABEL[def.role]:null,
  };
 }
 const evaluate=(room:typeof rooms[number]):WorkReadiness=>{
  const offline=!roomOnline(g,room)||room.halt>0||!!room.fault;
  const missingItems:string[]=[];
  const unpoweredItems:string[]=[];
  for(const itemId of facility.items){
   const slots=room.slots.map((s,i)=>({s,i})).filter(({s})=>s.item?.defId===itemId);
   if(!slots.length)missingItems.push(gearDef(itemId).name);
   else if(!slots.some(({i})=>gearOn(g,room.id,i)))unpoweredItems.push(gearDef(itemId).name);
  }
  const missingStaffRole=def.role&&staffIn(g,room.id,def.role).length===0?ROLE_LABEL[def.role]:null;
  const ready=!offline&&!missingItems.length&&!unpoweredItems.length&&!missingStaffRole;
  return {ready,roomId:room.id,roomName:def.name,offline,missingRoom:false,missingItems,unpoweredItems,missingStaffRole};
 };
 const results=rooms.map(evaluate);
 return results.find(r=>r.ready)??results.find(r=>!r.offline)??results[0]!;
}

// Funding a study puts it back into the real queue, in its original pipeline
// position. Preview only the allocation, without spending cash or rolling risk.
function nextWork(g:Game,p:Program,stage:Stage):WorkReadiness|null{
 const facility=workReadiness(g,stage);
 if(!facility?.ready||stage!=="lead")return facility;
 const next={...p,stage,waiting:false,progress:0};
 delete next.deferred;
 const pace=labPace({...g,pipeline:g.pipeline.map(row=>row.id===p.id?next:row)},next);
 if(pace.speed>0)return facility;
 return {...facility,ready:false,delay:g.researchPriority==="knowledge"
   ?"Hai scelto Tecnologie. Passa a Progetti per far avanzare la ricerca."
   :pace.text};
}

export function researchPath(g:Game,p:Program,d=researchDossier(g,p)){
 const terminal=["failed","launched","licensed","approved","review"].includes(p.stage);
 const required=terminal?null:missingFacility(g,p.waiting?entry[p.stage]:running[p.stage]);
 const prepare=!terminal&&p.waiting&&d.step&&!required?missingFacility(g,running[d.step.stage]):null;
 const facility=required??prepare;
 const license=d.canLicense&&!!d.licenseBlock?"licenze":null;
 const fda=p.waiting&&p.stage==="dossier"&&!hasGear(g,"serial")&&!hasTech(g,"lancio")?"lancio":null;
 const nextStageWork=!terminal&&p.waiting&&d.step?nextWork(g,p,d.step.stage):null;
 return {facility,preparation:!!prepare,license,fda,nextStageWork,
   shortfall:p.waiting&&d.step?Math.max(0,d.cost+d.vialCost-g.cash):0} as const;
}

export function researchTechPreview(g:Game,id:TechId){
 const t=techDef(id);
 return {id,name:t.name,cash:t.cash,science:t.sci,reason:techGate(g,id)};
}

export function launchSupplyPreview(g:Game,programId:string){
 // The command uses a cloned game, but launch and goal notifications share a live queue.
 const launched=withoutFloating(()=>launchProduct(g,programId));
 if(launched===g||launched.products.length<=g.products.length)return null;
 const existingIds=new Set(g.products.map(p=>p.id));
 const product=launched.products.find(p=>!existingIds.has(p.id))??launched.products.at(-1)!;
 const competingJobs=g.jobs.filter(j=>j.status==="active"||j.status==="queued").length;
 return {
  mode:product.productionMode==="outsource"?"outsource" as const:"inhouse" as const,
  shareAfterLaunch:launched.playerShare,
  ...(g.portfolioVersion && g.products.length ? {eachShare:productShare(launched)} : {}),
  initialStock:product.stock??0,
  targetStock:product.targetStock??0,
  weeklyDemand:product.weeklyDemand??0,
  competingJobs,
 };
}
