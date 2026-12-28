import {gearDef,hasGear,hasTech,roomDef,techDef,techGate,type Game,type Program,type RoomType,type Stage,type TechId} from "@/tycoon/model";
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

function missingFacility(g:Game,facility?:Facility){
 if(!facility)return null;
 const def=roomDef(facility.type),room=g.rooms.find(r=>r.type===facility.type);
 const items=facility.items.filter(id=>!hasGear(g,id)).map(gearDef);
 if(room&&!items.length)return null;
 const tech=[!room&&def.tech,...items.map(i=>i.tech)].find((id):id is TechId=>!!id&&!hasTech(g,id));
 return {roomId:room?.id??null,roomName:def.name,items:items.map(i=>i.name),tech:tech??null};
}

export function researchPath(g:Game,p:Program,d=researchDossier(g,p)){
 const terminal=["failed","launched","licensed","approved","review"].includes(p.stage);
 const required=terminal?null:missingFacility(g,p.waiting?entry[p.stage]:running[p.stage]);
 const prepare=!terminal&&p.waiting&&d.step&&!required?missingFacility(g,running[d.step.stage]):null;
 const facility=required??prepare;
 const license=d.canLicense&&!!d.licenseBlock?"licenze":null;
 const fda=p.waiting&&p.stage==="dossier"&&!hasGear(g,"serial")&&!hasTech(g,"lancio")?"lancio":null;
 return {facility,preparation:!!prepare,license,fda,
   shortfall:p.waiting&&d.step?Math.max(0,d.cost+d.vialCost-g.cash):0} as const;
}

export function researchTechPreview(g:Game,id:TechId){
 const t=techDef(id);
 return {id,name:t.name,cash:t.cash,science:t.sci,reason:techGate(g,id)};
}
