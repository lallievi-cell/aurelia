import { campusNavigation, doorRoute, type Cell } from "@/tycoon/engine/navigation";
import { verificationStatus, researchArrival, automationStatus, networkStatus, wellnessService, meetingService, prototypeService, devStudioService, marketStudyStatus, serviceBlock, lessonDesk, classroomService, gearOn, gearOperational, qcRack, productionStatus, qcRoomCapacity, roomOnline, researchPlan, staffIn, labPace, type Game, type Room, type Staff } from "@/tycoon/model";
import { welfareCapacity, type LoungeVisit } from "@/tycoon/engine/staffNeeds";
import { roomIssue } from "@/tycoon/engine/guidance";
export type Activity = {kind:"idle"|"making"|"checking"|"waiting"|"blocked";label:string;machineIds:string[];crewWorking:boolean};
const productionRooms = ["pilot","plant","sterile"];
// An accelerated course can finish on the very tick the student arrives.
// Keep that last lesson visible for its own report, never for a later week.
export function showLesson(g:Game,student:Staff){
  const course=student.course;
  if(!course||course.returning)return false;
  return course.modules<2||(g.productionReport?.week===g.week&&(g.productionReport.staffWorkTime?.[student.id]??0)>0);
}

// A recorded visit may outlive a sold seat or a replacement with fewer places.
export function validVisitSeat(room:Room,visit:LoungeVisit){
  return visit.roomId===room.id&&Number.isInteger(visit.stationIndex)&&Number.isInteger(visit.seat)&&
    visit.seat>=0&&visit.seat<welfareCapacity(room.slots[visit.stationIndex]?.item?.defId);
}

/** A visit requires a current seat. A match also needs its reciprocal
 * booking in the other seat of the very same table or cabinet. */
export function presentVisit(g:Game,room:Room,id:string,v:LoungeVisit){
  if(!validVisitSeat(room,v))return false;
  if(room.type!=="arcade"&&room.type!=="cafe")return true;
  if(g.productionReport?.week!==g.week||room.fault||room.halt>0||!gearOn(g,room.id,v.stationIndex))return false;
  if(room.type==="cafe")return !!v.quick&&!serviceBlock(g,room);
  const partner=v.partnerId&&g.productionReport.staffLoungeVisits?.[v.partnerId];
  return !!(v.social&&partner&&partner.social&&partner.partnerId===id&&partner.seat!==v.seat&&
    partner.stationIndex===v.stationIndex&&validVisitSeat(room,partner));
}

export function roomActivity(g:Game,room:Room):Activity|null{
  const idle:Activity={kind:"idle",label:"Pronta",machineIds:[],crewWorking:false};
  if(room.fault)return {...idle,kind:"blocked",label:"Guasto tecnico"};
  if(room.type==="warehouse"&&(room.inbound||room.receipt?.week===g.week)){
    if(room.receipt?.week===g.week&&!room.receipt.issue)return {kind:"making",label:"Scarico completato",machineIds:["pianificatore","accettazione"],crewWorking:false};
    if(room.inbound)return {...idle,label:"Scarico · sett. "+room.inbound.due,kind:"waiting"};
  }
  if(room.type==="regulatory"){
    if(room.halt>0||!roomOnline(g,room))return {...idle,kind:"blocked",label:room.halt>0?"In pausa":"Stanza scollegata"};
    const filed=room.patentWeek===g.week;
    const dossier=g.pipeline.find(p=>p.stage==="dossier"&&!p.waiting);
    if(!filed&&!dossier)return g.pipeline.some(p=>p.stage==="dossier")
      ?{...idle,kind:"waiting",label:"Scegli l’autorità"}:idle;
    const crew=staffIn(g,room.id,"regulatory").filter(s=>!s.course&&!s.recovery);
    if(!crew.length)return {...idle,kind:"blocked",label:"Assegna un regolatorio"};
    if(!crew.some(s=>g.staffMotion?.[s.id]?.state==="arrived"))return {...idle,kind:"waiting",label:"In attesa del personale"};
    // A filing can coincide with a different programme's dossier. Check each desk independently.
    const active=(id:string)=>room.slots.some((s,i)=>s.item?.defId===id&&gearOn(g,room.id,i));
    const patent=filed&&active("brevetti-desk");
    const writing=dossier&&active("dossier")&&labPace(g,dossier).speed>0;
    const machineIds=[];
    if(patent)machineIds.push("brevetti-desk");
    if(writing)machineIds.push("dossier");
    if(!machineIds.length)return {...idle,kind:"blocked",label:dossier?"Serve l’archivio dossier attivo":"Banco brevetti non attivo"};
    const label=patent?(writing?"Brevetto e dossier":"Brevetto depositato"):"Dossier · "+dossier?.code;
    return {kind:"making",label,machineIds,crewWorking:true};
  }
  if(room.type==="meeting"){
    const svc=meetingService(g,room);
    if(!svc.ready)return {...idle,kind:"blocked",label:svc.reason??"Sala non pronta"};
    if(svc.active)return {kind:"making",label:"Accordo · "+svc.active.delivered+"/"+svc.active.targetBatches,machineIds:["tavolo-negoziale","terminale-accordi"],crewWorking:true};
    return {...idle,label:"Pronta a negoziare"};
  }
  if(room.type==="proto"||room.type==="devstudio"){
    const proto=room.type==="proto";
    if(!proto&&g.marketStudy?.roomId===room.id){
      const {block}=marketStudyStatus(g);
      if(block)return {...idle,kind:"blocked",label:block};
      return {kind:"making",label:"Confronto prezzi",machineIds:["proiettore-comparativo","simulatore-mercato"],crewWorking:true};
    }
    const svc=proto?prototypeService(g,room):devStudioService(g,room);
    if(!svc.ready)return {...idle,kind:"blocked",label:svc.reason??(proto?"Laboratorio non pronto":"Studio non pronto")};
    const study=svc.study;
    if(!study)return {...idle,label:proto?"Pronto al confronto":"Pronto alla valutazione"};
    // Pending choices reserve no station. A paused study can resume in a later week.
    if(study.done)return {...idle,kind:"waiting",label:(proto?"Preventivi pronti · ":"Scelta profilo · ")+study.programCode};
    if(study.startWeek>g.week||!g.pipeline.some(p=>p.id===study.programId&&!["failed","launched","licensed"].includes(p.stage)))return idle;
    const machineIds=proto?["banco-prototipi","comparatore"]:["banco-prove","simulatore-mercato","armadio-campioni"];
    return {kind:"making",label:(proto?"Prototipi · ":"Profilo · ")+study.programCode,machineIds,crewWorking:true};
  }
  if(room.type==="phase1"||room.type==="phase23"){
    const first=room.type==="phase1";
    if(room.halt>0||!roomOnline(g,room))return {...idle,kind:"blocked",label:room.halt>0?"In pausa":"Stanza scollegata"};
    const studies=g.pipeline.filter(p=>first?p.stage==="phase1":p.stage==="phase2"||p.stage==="phase3");
    if(!studies.length)return idle;
    const pending=studies.filter(p=>!p.waiting);
    if(!pending.length)return {...idle,kind:"waiting",label:"In attesa di una scelta"};
    const crew=staffIn(g,room.id,"clinical").filter(s=>!s.course&&!s.recovery);
    if(!crew.length)return {...idle,kind:"blocked",label:"Assegna un clinico"};
    if(!crew.some(s=>g.staffMotion?.[s.id]?.state==="arrived"))return {...idle,kind:"waiting",label:"In attesa del personale"};
    const ids=room.slots.flatMap(({item},i)=>item&&gearOn(g,room.id,i)?[item.defId]:[]);
    if(first?(!ids.includes("pharmacy")||!ids.includes("letti")):!ids.includes("unitdose")){
      return {...idle,kind:"blocked",label:first?"Servono farmacia e letti attivi":"Attiva il Dosatore"};
    }
    // A blocked phase III must not hide an independent phase II in the same unit.
    const plan=researchPlan(g);
    const live=pending.filter(p=>(p.stage!=="phase3"||ids.includes("tmf"))&&labPace(g,p,plan).speed>0);
    if(!live.length)return {...idle,kind:"blocked",label:!first&&!ids.includes("tmf")?"Serve l’archivio TMF attivo":"Studio sospeso"};
    const third=live.some(p=>p.stage==="phase3");
    const label=first?"Fase I":third?(live.some(p=>p.stage==="phase2")?"Fasi II e III":"Fase III"):"Fase II";
    return {kind:"making",label:label+" · "+live[0].code,machineIds:ids.filter(id=>id!=="tmf"||third),crewWorking:true};
  }
  if(room.type==="preclinical"){
    if(!staffIn(g,room.id,"scientist").some(s=>!s.course&&!s.recovery&&g.staffMotion?.[s.id]?.state==="arrived"))return idle;
    if(!g.pipeline.some(p=>p.stage==="preclinical"&&!p.waiting&&labPace(g,p).speed>0))return idle;
    // The sample freezer follows the lab. It has no separate job or stock counter.
    const machineIds=room.slots.flatMap(({item},index)=>
      item&&["saggi","toss","freezer-campioni"].includes(item.defId)&&gearOperational(g,room.id,index)?[item.defId]:[]);
    if(!machineIds.includes("saggi"))return idle;
    return {kind:"making",label:"Studio preclinico",machineIds,crewWorking:true};
  }
  if(room.type==="wellness"){
    const {guest,block,returnWeek}=wellnessService(g,room);
    if(block)return {...idle,kind:"blocked",label:block};
    if(!guest)return {...idle,label:"Centro pronto"};
    if(guest.recovery?.returning)return {...idle,label:"Rientro in reparto"};
    const trip=g.staffMotion?.[guest.id];
    if(trip?.state!=="arrived"||g.tiles[trip.cell.r]?.[trip.cell.c]?.roomId!==room.id)
      return {...idle,kind:"waiting",label:"Ospite in arrivo"};
    return {kind:"making",label:"Recupero · sett. "+returnWeek,machineIds:["postazione-recupero","console-appuntamenti"],crewWorking:true};
  }
  if(room.type==="canteen"||room.type==="lounge"){
    if(!roomOnline(g,room)||room.halt>0)return {...idle,kind:"blocked",label:room.halt>0?"In pausa":"Stanza scollegata"};
    const visits=g.productionReport?.week===g.week?Object.values(g.productionReport.staffLoungeVisits??{}):[];
    if(!visits.some(v=>validVisitSeat(room,v)&&gearOn(g,room.id,v.stationIndex)))return idle;
    const meal=room.type==="canteen",station=meal?"bancone-mensa":"caffe";
    const on=room.slots.some((s,i)=>s.item?.defId===station&&gearOn(g,room.id,i));
    return {kind:"making",label:meal?"Pausa pranzo":"In pausa",machineIds:on?[station]:[],crewWorking:false};
  }
  if(room.type==="arcade"){
    if(!roomOnline(g,room)||room.halt>0)return {...idle,kind:"blocked",label:room.halt>0?"In pausa":"Stanza scollegata"};
    const activeIds=new Set<string>();
    const visits=g.productionReport?.week===g.week?g.productionReport.staffLoungeVisits??{}:{};
    for(const [id,v] of Object.entries(visits)){
      if(presentVisit(g,room,id,v)){
        const defId=room.slots[v.stationIndex]?.item?.defId;
        if(defId)activeIds.add(defId);
      }
    }
    if(activeIds.size)return {kind:"making",label:"Partita in coppia",machineIds:[...activeIds],crewWorking:true};
    const hasStation=room.slots.some((s,i)=>(s.item?.defId==="tavolo-gioco"||s.item?.defId==="cabinato")&&gearOn(g,room.id,i));
    return hasStation?{...idle,label:"Sala pronta"}:{...idle,kind:"blocked",label:"Installa un gioco"};
  }
  if(room.type==="hr"||room.type==="cafe"){
    const block=serviceBlock(g,room);
    if(block)return {...idle,kind:"blocked",label:block};
    const active=room.type==="hr"?room.vacancy||room.interviewWeek===g.week:Object.entries(g.productionReport?.staffLoungeVisits??{}).some(([id,v])=>presentVisit(g,room,id,v));
    return active?{kind:"making",label:room.type==="hr"?"Colloqui":"Espresso",machineIds:room.type==="hr"?["colloqui","candidature"]:["espresso","banco-rapido"],crewWorking:true}:idle;
  }
  if(room.type==="verification"){
    const state=verificationStatus(g);
    if(!state.active)return {...idle,kind:state.enabled?"blocked":"idle",label:state.block!};
    const worked=state.used>0&&g.productionReport?.work?.some(w=>w.roomId===room.id&&w.staffId===state.analyst?.id&&w.stationIndex===state.station&&w.phase==="rilascio");
    if(worked)return {kind:"checking",label:"Verifica specialistica",machineIds:["stazione-specialistica",...(state.desk?["banco-esiti"]:[])],crewWorking:true};
    return state.waiting.length?{...idle,kind:"waiting",label:"Verifica in attesa"}:idle;
  }
  if(room.type==="automation"){
    const state=automationStatus(g);
    if(!state.active)return {...idle,kind:room.automationTarget?"blocked":"idle",label:state.status};
    const work=g.productionReport?.week===g.week?g.productionReport.supervision:undefined;
    if(work?.centerId!==room.id||work.lineId!==state.line?.id||work.staffId!==state.operator?.id)return {...idle,label:"In attesa della linea"};
    return {kind:"making",label:"Supervisione · +"+Math.round(100*work.bonus)+"%",machineIds:["console-automatica","ripetitore-linea",...(state.bank?["banco-supervisione"]:[])],crewWorking:true};
  }
  if(room.type==="energycenter"){
    const state=networkStatus(g);
    if(!state.sharing)return {...idle,kind:state.enabled?"blocked":"idle",label:state.status};
    const flow=state.lastAllocations.length?state.lastAllocations:state.allocations;
    if(!flow.length)return {...idle,label:state.status};
    return {kind:"making",label:"Riserva · "+flow.reduce((sum,a)=>sum+a.kw,0)+" kW",machineIds:["console-rete","ripartitore"],crewWorking:true};
  }
  if(room.type==="workshop"){
    if(!room.slots.some((s,i)=>s.item?.defId==="banco-riparazioni"&&gearOperational(g,room.id,i)))return {...idle,kind:"blocked",label:"Servono banco e tecnico"};
    if(room.serviceLog?.week===g.week)return {kind:"making",label:room.serviceLog.secondTarget?"Due riparazioni":"Intervento · "+room.serviceLog.target,machineIds:["banco-riparazioni",...(room.serviceLog.secondTarget?["terminale-manutenzioni"]:[]),...(room.serviceLog.spares?["armadio-ricambi"]:[]),...(room.serviceLog.cart?["carrello-diagnostico"]:[])],crewWorking:true};
    return {...idle,label:"Tecnico disponibile"};
  }
  if(room.type==="classroom"){
    const {block,student,rate,mode,partner}=classroomService(g,room);
    if(block)return {...idle,kind:"blocked",label:"Aula non pronta"};
    if(!student)return {...idle,label:"Aula libera"};
    if(!showLesson(g,student))return {...idle,label:"Rientro in reparto"};
    if(g.staffMotion?.[student.id]?.state!=="arrived"||partner&&g.staffMotion?.[partner.id]?.state!=="arrived")return {...idle,kind:"waiting",label:"In attesa"};
    return {kind:"making",label:"Lezione in corso",machineIds:["docente","lavagna-aula",...(student.course?.target?["banco-qualifiche"]:mode?[lessonDesk(mode)]:rate===2?["simulatore"]:[])],crewWorking:true};
  }
  if(!productionRooms.includes(room.type)&&room.type!=="qc"&&room.type!=="discovery")return null;
  const issue=roomIssue(g,room);
  if(room.type==="discovery"){
    const arrival=researchArrival(g,room);
    if(arrival&&issue.title===arrival.title)return {...idle,kind:arrival.blocked?"blocked":"waiting",label:arrival.title};
    const lab=researchPlan(g,"now").labs.find(l=>l.roomId===room.id);
    if(!lab)return {...idle,kind:"blocked",label:issue.title};
    if(lab.ideating)return {kind:"making",label:"Ideazione",machineIds:["lavagna-idee"],crewWorking:true};
    return {kind:"making",label:lab.projectId?"Ricerca progetto":"Nuove conoscenze",machineIds:room.slots.filter((s,i)=>s.item&&["banco","lcms","sintetizzatore"].includes(s.item.defId)&&gearOperational(g,room.id,i)).map(s=>s.item!.defId),crewWorking:true};
  }
  if(room.type==="qc"){
    const ready=qcRoomCapacity(g,room)>0;
    if(!ready)return {kind:"blocked",label:issue.title==="Stanza operativa"?"Controllo non pronto":issue.title,machineIds:[],crewWorking:false};
    const crew=g.staff.filter(s=>s.roomId===room.id&&s.role==="qa");
    if(crew.length&&crew.every(s=>g.staffMotion?.[s.id]?.state==="blocked"))return {...idle,kind:"blocked",label:"Analisti bloccati"};
    if(crew.length&&crew.every(s=>["walking","blocked"].includes(g.staffMotion?.[s.id]?.state??"")))return {...idle,kind:"waiting",label:"Analista in arrivo"};
    const report=g.productionReport;
    const worked=report?.week===g.week&&(report.qcByRoom?.[room.id]??0)>1e-9;
    const selfCheck=report?.week===g.week?report.selfChecks?.[room.id]:undefined;
    if(worked||selfCheck){
      // Older saves lack work entries: preserve the old visual fallback. Current
      // reports identify the exact QC station and worker, not every powered machine.
      const indices=report?.work?new Set(report.work.filter(w=>w.roomId===room.id&&w.phase==="rilascio"&&g.staff.some(s=>s.id===w.staffId&&s.roomId===room.id&&s.role==="qa")).map(w=>w.stationIndex)):null;
      const machineIds=worked?room.slots.filter((s,i)=>s.item&&["bilancia","hplc","analizzatore-rapido"].includes(s.item.defId)&&gearOn(g,room.id,i)&&(!indices||indices.has(i))).map(s=>s.item!.defId):[];
      const staged=worked&&qcRack(room)?.prep?.week===g.week;
      if(staged)machineIds.push("portacampioni");
      if(selfCheck)machineIds.push("autoverifica");
      const rapidOnly=worked&&(report?.rapidByRoom?.[room.id]??0)>1e-9&&(report?.rapidByRoom?.[room.id]??0)>=(report?.qcByRoom?.[room.id]??0)-1e-6;
      const label=selfCheck&&!worked?"Autoverifica QC":staged?"Campione pronto":rapidOnly?"Corsia rapida":"Controlli in corso";
      if(machineIds.length)return {kind:"checking",label,machineIds,crewWorking:true};
    }
    const waiting=g.jobs.some(j=>j.status==="active"&&j.step==="rilascio"&&productionStatus(g,j).roomId===room.id);
    return waiting?{...idle,kind:"waiting",label:"Lotti in attesa"}:idle;
  }
  const job=g.jobs.find(j=>j.status==="active"&&j.roomId===room.id);
  if(!job)return issue.tone==="warning"?{...idle,kind:"blocked",label:issue.title}:idle;
  const state=productionStatus(g,job);
  if(job.step==="rilascio")return {...idle,kind:"waiting",label:state.blocked?state.label:"Al controllo"};
  if(state.blocked||!roomOnline(g,room)||room.halt>0)return {...idle,kind:"blocked",label:state.label};
  if(state.issue==="queue")return {...idle,kind:"waiting",label:state.label};
  if(job.switchSetup&&job.delegatedSetup&&room.slots.some((slot,i)=>slot.item?.defId==="selettore-linea"&&gearOperational(g,room.id,i)))
    return {kind:"making",label:"Cambio · "+job.client,machineIds:["selettore-linea"],crewWorking:true};
  const reactor=room.type==="pilot"?"reattore":room.type==="plant"?"reattore-gmp":"bioreattore";
  const filter=room.type==="pilot"?"filtro-pilota":room.type==="plant"?"filtro":"isolatore";
  const equipped=room.slots.some((s,i)=>s.item?.defId===filter&&gearOn(g,room.id,i));
  return {kind:"making",label:"Produzione",machineIds:[job.step==="filtro"&&equipped?filter:reactor],crewWorking:true};
}
export function corridorRoute(g:Game,from:Room,to:Room):Cell[]{return doorRoute(campusNavigation(g),from.id,to.id);}
