import {bookedRoomNotice} from "@/tycoon/engine/staffVacancies";
import {stockDestination,type StockRequest} from "@/tycoon/engine/lineSupplies";
import { automationStatus, networkStatus, lessonDesk, gearDef,gearOn,roomOnline,roomDef,staffIn,powerReport,productionStatus,materialReadiness,qcServiceBudget,rapidEligible,loungeSeats,roomProductionCapacity,roomTransferPerformance,type Game,type Room } from "@/tycoon/model";
export type RoomDiagnosticAction={kind:"section";section:"room-connection"|"room-equipment-section"|"room-crew-section";label:string}|{kind:"room";roomId:string;label:string;stock?:StockRequest}|{kind:"workspace";tab:"team"|"deals"|"world"|"tech";label:string};
export type RoomDiagnostic={code:string;severity:"blocked"|"warning"|"advice";title:string;detail:string;action?:RoomDiagnosticAction};
const equipment=(label="Controlla le attrezzature"):RoomDiagnosticAction=>({kind:"section",section:"room-equipment-section",label});
const crewAction:RoomDiagnosticAction={kind:"section",section:"room-crew-section",label:"Controlla il personale"};
const roomAction=(g:Game,type:Room["type"],label:string,fallback:RoomDiagnosticAction):RoomDiagnosticAction=>{
 const room=g.rooms.find(r=>r.type===type);return room?{kind:"room",roomId:room.id,label}:fallback;
};
export function roomDiagnostics(g:Game,room:Room):RoomDiagnostic[]{
 const issues:RoomDiagnostic[]=[];
 const add=(code:string,severity:RoomDiagnostic["severity"],title:string,detail:string,action?:RoomDiagnosticAction)=>issues.push({code,severity,title,detail,action});
 if(!roomOnline(g,room)){
  add("connection","blocked","Stanza scollegata","Serve un percorso di corridoi fino alla direzione.",{kind:"section",section:"room-connection",label:"Ripristina collegamento"});
  return issues;
 }
 if(room.fault)add("fault","blocked","Guasto tecnico","Intervento esterno disponibile. Ripristino gratuito fra "+room.fault+" sett.");
 if(room.halt>0){add("halt","blocked","Stanza in pausa","Riparte tra "+room.halt+" settimane.");return issues;}
 const on=(id:string)=>room.slots.some((s,i)=>s.item?.defId===id&&gearOn(g,room.id,i));
 const campusOn=(id:string)=>g.rooms.some(r=>r.slots.some((s,i)=>s.item?.defId===id&&gearOn(g,r.id,i)));
 const required:Partial<Record<Room["type"],string[]>>={verification:["stazione-specialistica"],automation:["console-automatica","ripetitore-linea"],energycenter:["console-rete","ripartitore"],proto:["banco-prototipi","comparatore"],devstudio:["banco-prove","simulatore-mercato","armadio-campioni"],meeting:["tavolo-negoziale","terminale-accordi"],wellness:["postazione-recupero","console-appuntamenti"],arcade:["tavolo-gioco","cabinato"],cafe:["espresso","banco-rapido"],hr:["colloqui","candidature"],workshop:["banco-riparazioni"],pilot:["reattore"],plant:["reattore-gmp"],sterile:["bioreattore"],qc:["bilancia","hplc","analizzatore-rapido"],discovery:["banco"],canteen:["bancone-mensa"],lounge:["angolo-lettura","poltrona","divano"]};
 if(room.type==="classroom"){
  const missing=["docente","lavagna-aula"].filter(id=>!room.slots.some(s=>s.item?.defId===id));
  const mode=g.staff.find(s=>s.roomId===room.id&&s.course&&!s.course.returning)?.course?.mode;
  if(g.staff.some(s=>s.roomId===room.id&&s.course?.target&&!s.course.returning)&&!on("banco-qualifiche"))missing.push("banco-qualifiche");
  if(mode&&!on(lessonDesk(mode)))missing.push(lessonDesk(mode));
  if(missing.length)add("classroom-gear","blocked","Completa l’aula",missing.map(id=>gearDef(id).name).join(" e ")+".",equipment());
 }
 const needed=required[room.type];
 if(needed&&(room.type==="automation"||room.type==="energycenter"||room.type==="hr"||room.type==="cafe"||room.type==="wellness"||room.type==="meeting")){
   const missing=needed.filter(id=>!room.slots.some(s=>s.item?.defId===id));
   if(missing.length)add("missing-equipment","blocked","Completa il servizio",missing.map(id=>gearDef(id).name).join(" e ")+".",equipment());
 }else if(needed&&!room.slots.some(s=>s.item&&needed.includes(s.item.defId)))add("missing-equipment","blocked","Attrezzatura necessaria mancante",needed.map(id=>gearDef(id).name).join(" oppure ")+".",equipment());
 const off=powerReport(g).off.filter(s=>s.roomId===room.id);
 if(off.length)add("power","warning","Attrezzature senza corrente",off.map(s=>gearDef(room.slots[s.index]!.item!.defId).name).join(", ")+".",roomAction(g,"power","Apri centralina",{kind:"workspace",tab:"tech",label:"Controlla tecnologie"}));
 const role=roomDef(room.type).role,crew=staffIn(g,room.id,role??undefined);
 if(role&&!crew.length){
   const notice=bookedRoomNotice(g,room);
   add("staff","blocked",notice?.title??"Personale mancante",notice?.detail??("Assegna "+roomDef(room.type).roleLabel.toLowerCase()+" alla stanza."),crewAction);
 }
 if(role&&crew.length&&crew.every(s=>g.staffMotion?.[s.id]?.state==="blocked"))add("staff-route","blocked","Personale bloccato","Il percorso verso la stanza non è percorribile.",crewAction);
 else if(room.controlledAccess&&crew.some(s=>g.staffMotion?.[s.id]?.access?.phase==="queue"))add("changing-queue","advice","Coda allo spogliatoio","Il limite di ingressi è condiviso fra i reparti. Controlla la capacità dello spogliatoio.",roomAction(g,"gown","Apri spogliatoio",crewAction));
 else if(role&&crew.length&&crew.every(s=>["walking","blocked"].includes(g.staffMotion?.[s.id]?.state??"")))add("staff-arrival","advice","Personale in arrivo","Attendi il completamento degli spostamenti.",crewAction);
 if(room.type==="automation"&&room.automationTarget&&!issues.length){
   const state=automationStatus(g);
   if(!state.active&&state.line)add("automation-suspended","warning","Supervisione sospesa",state.status,{kind:"room",roomId:state.line.id,label:"Apri linea"});
 }
 if(room.type==="energycenter"&&room.networkEnabled&&!issues.length){
   const network=networkStatus(g);
   if(!network.sharing)add("network-suspended","warning","Condivisione sospesa",network.status,roomAction(g,"power","Apri Centralina",{kind:"workspace",tab:"tech",label:"Vedi la riserva"}));
 }
 if(room.type==="workshop"&&room.coordinated&&!on("terminale-manutenzioni")){
   add("coordination-suspended","warning","Giro doppio sospeso","Installa il Terminale manutenzioni. Il tecnico continua a servire una linea per volta.",equipment());
 }
 if(room.type==="plant"||room.type==="sterile"){
  if(!campusOn("armadietti"))add("gown","blocked","Spogliatoio non disponibile","La linea richiede armadietti in uno spogliatoio collegato.",roomAction(g,"gown","Apri spogliatoio",{kind:"workspace",tab:"tech",label:"Controlla tecnologie"}));
 }
 if(room.type==="sterile"&&!campusOn("pw"))add("water","blocked","Acqua purificata mancante","La suite richiede il loop PW attivo.",roomAction(g,"water","Apri acque",{kind:"workspace",tab:"tech",label:"Controlla tecnologie"}));
 if(room.type==="canteen"&&on("bancone-mensa")&&!loungeSeats(g).some(s=>s.roomId===room.id))add("canteen-seats","blocked","Mancano sedute utilizzabili","Installa un tavolo con sedute.",equipment());
 if(room.type==="qc"){
  const b=qcServiceBudget(g,room),instrument=b.stations.reduce((n,s)=>n+s.left,0),analyst=b.analysts.reduce((n,s)=>n+s.left,0);
  if(b.capacity>0&&b.universalCapacity<=0&&g.jobs.some(j=>!rapidEligible(j))){
   add("qc-specialist-only","warning","Contratti specialistici esclusi","L’Analizzatore rapido non controlla i contratti specialistici. Aggiungi Bilancia o HPLC.",equipment());
  }
  if(instrument>0&&analyst>0&&Math.abs(instrument-analyst)>.01){
   const limited=instrument<analyst;
   add("qc-limit","advice",limited?"Capacità limitata dagli strumenti":"Capacità limitata dagli analisti","Il limite più basso determina la capacità nominale; non implica una coda attiva.",limited?equipment():crewAction);
  }
 }
 if(["pilot","plant","sterile"].includes(room.type)){
  const job=g.jobs.find(j=>j.status==="active"&&j.roomId===room.id);
  if(job){
   const status=productionStatus(g,job);
   if(status.issue==="storage"||status.issue==="manual"||status.issue==="cash"){
    const missing=materialReadiness(g,job).missing;
    const stock=missing&&status.issue!=="cash"?stockDestination(g,room,job,{key:missing.key,units:missing.need}):null;
    const target=stock??{kind:"workspace" as const,tab:"world" as const,label:"Apri bilancio e scorte"};
    const detail=status.issue==="storage"&&missing?.key==="vials"
     ? "Flaconi · "+missing.required+" richiesti, "+missing.capacity+" posti attivi. Controlla i freezer e la corrente."
     :status.detail;
    add("material-"+status.issue,"blocked",status.label,detail,target);
   }else if(status.issue==="qc"||(status.issue==="queue"&&job.step==="rilascio")){
    add("qc-flow",status.blocked?"blocked":"warning",status.label,status.detail,status.roomId&&status.roomId!==room.id?{kind:"room",roomId:status.roomId,label:"Apri laboratorio QC"}:{kind:"workspace",tab:"deals",label:"Controlla commesse"});
   }else if(status.blocked&&!issues.some(i=>i.severity==="blocked"))add("line","blocked",status.label,status.detail,equipment());
  }
  const transfer=roomTransferPerformance(g,room);
  if(transfer?.active&&transfer.factor<.99)add("layout-transfer","advice","Trasferimento reattore → filtro",`La disposizione riduce la velocità di filtrazione del ${Math.round((1-transfer.factor)*100)}%. Avvicina le postazioni mantenendo liberi i passaggi.`,equipment("Rivedi disposizione"));
  const cap=roomProductionCapacity(g,room);
  if(cap.reaction>0&&cap.filtration<cap.reaction*.99){
   const filter=room.type==="pilot"?"filtro-pilota":room.type==="plant"?"filtro":"isolatore";
   if(!on(filter))add("filtration","advice","Filtrazione più lenta della reazione","Il filtro in linea non è operativo. Verifica prima di investire.",equipment());
  }
 }
 const rank={blocked:0,warning:1,advice:2};
 return issues.sort((a,b)=>rank[a.severity]-rank[b.severity]);
}
