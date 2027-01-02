import {GEAR,ROOMS,campusParcels,TECH,roomDef,roomInitialPlaces,hasTech,DECOR_CATALOG,type Game,type TechId} from "@/tycoon/model";
import type {DecorZone} from "@/tycoon/engine/roomComfort";

const DECOR_ZONE_LABEL: Record<DecorZone, string> = {
 all: "Idoneo GMP e laboratori",
 office: "Uffici e aree comuni",
 utility: "Locali tecnici (Centralina, Centro gestione energetica, Centro di automazione, Officina, Acque)",
 qc: "Laboratorio QC",
 verification: "Sala verifiche",
 wellness: "Centro benessere",
 arcade: "Sala giochi",
 warehouse: "Magazzino",
 hq: "Direzione",
 meeting: "Sala incontri",
 hr: "Ufficio personale",
 cafe: "Caffetteria",
 pilot: "Locale pilota",
 plant: "Impianto GMP",
 classroom: "Aula di formazione",
 energycenter: "Centro gestione energetica",
 automation: "Centro di automazione",
 power: "Centralina",
 workshop: "Officina manutenzione",
 lounge: "Sala relax",
 discovery: "Laboratorio di ricerca",
 proto: "Laboratorio di prototipazione",
 devstudio: "Studio sviluppo prodotti",
};

export type TechnologyUnlock={id:string;kind:"parcel"|"room"|"equipment"|"upgrade"|"decor";name:string;detail:string;cost:number|null;assetId?:string;level?:number;roomType?:typeof ROOMS[number]["type"]};
export function technologyDossier(g:Game,id:TechId){
 const tech=TECH.find(t=>t.id===id)!;
 const unlocks:TechnologyUnlock[]=[];
 for(const p of campusParcels(g))if(p.tech===id)unlocks.push({id:"parcel-"+p.id,kind:"parcel",name:p.name,detail:(p.c1-p.c0)+" × "+(p.r1-p.r0)+" caselle",cost:p.cost});
 for(const r of ROOMS)if(r.tech===id){
  const places=roomInitialPlaces(g,r);
  unlocks.push({id:"room-"+r.type,kind:"room",name:r.name,detail:r.w+" × "+r.h+" caselle · "+places+" postazioni",cost:r.shell,roomType:r.type});
 }
 for(const gear of GEAR){
  if(gear.tech===id)unlocks.push({id:"gear-"+gear.id,kind:"equipment",name:gear.name,detail:roomDef(gear.room).name,cost:gear.cost,assetId:gear.id,roomType:gear.room});
  for(const [level,required] of Object.entries(gear.levelTech??{}))if(required===id)unlocks.push({id:"upgrade-"+gear.id+"-"+level,kind:"upgrade",level:Number(level),name:gear.id==="reattore"?(level==="2"?"Reattore 50 L":"Reattore 200 L"):gear.name+" liv. "+level,detail:roomDef(gear.room).name+" · livello "+level,cost:null,assetId:gear.id,roomType:gear.room});
 }
 for(const d of DECOR_CATALOG)if(d.tech===id)unlocks.push({id:"decor-"+d.id,kind:"decor",name:d.name,detail:DECOR_ZONE_LABEL[d.zone],cost:d.cost});
 return {tech,unlocks,prerequisites:tech.need.map(id=>({id,name:TECH.find(t=>t.id===id)!.name,owned:hasTech(g,id)})),successors:TECH.filter(t=>t.need.includes(id)).map(t=>({id:t.id,name:t.name})),cash:tech.cash,science:tech.sci};
}
